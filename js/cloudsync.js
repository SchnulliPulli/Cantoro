// Sync with Google Drive or a NAS (WebDAV or Synology DSM / File Station), straight from the browser.
// Access data (tokens, NAS password) stay in this browser's IndexedDB and are never synced or backed up.
// The sync itself (what goes where) is in syncore.js; this device's data in data.js (syncLocal).
import { ZIEL } from './spende.js';
import { store } from './tools.js';
import { syncLocal, flushData, onStage } from './data.js';
import { syncRun } from './syncore.js';

export const cloud = { cfg: null, busy: false, last: 0, error: '', needLogin: false, devices: {}, rev: 0, device: null };
let ctx = { onApplied: () => {} };
export function configureCloud(c) { ctx = { ...ctx, ...c }; }
const emit = () => { try { window.dispatchEvent(new CustomEvent('cantoro-cloud', { detail: cloudState() })); } catch (e) { /* ignore */ } };
export const cloudState = () => ({ mode: cloud.cfg && cloud.cfg.mode, account: cloud.cfg && (cloud.cfg.account || cloud.cfg.user), host: cloud.cfg && (cloud.cfg.host || cloud.cfg.url), folder: cloud.cfg && cloud.cfg.folder, auto: !cloud.cfg || cloud.cfg.auto !== false, busy: cloud.busy, last: cloud.last, error: cloud.error, needLogin: cloud.needLogin, devices: cloud.devices, rev: cloud.rev, device: cloud.device, connected: connected() });
const kvGet = async (k, d = null) => { try { const r = await store.get('kv', k); return r ? r.val : d; } catch (e) { return d; } };
const kvSet = (k, val) => store.put('kv', { k, val });
const saveCfg = () => kvSet('cloud', cloud.cfg);
export const MODES = { gdrive: 'Google Drive', webdav: 'WebDAV (NAS, Nextcloud …)', dsm: 'Synology-NAS' };
export const modeName = (m) => ({ gdrive: 'Google Drive', webdav: 'WebDAV', dsm: 'Synology-NAS' })[m] || 'Cloud';
function connected() {
  const c = cloud.cfg;
  if (!c) return false;
  return c.mode === 'gdrive' ? !!(c.refresh || c.access) : c.mode === 'dsm' ? !!c.host : !!c.url;
}
const fail = async (r, what) => { let m = ''; try { const j = await r.clone().json(); m = (j.error && (j.error.message || j.error)) || j.error_description || ''; } catch (e) { /* ignore */ } throw new Error(`${what}: HTTP ${r.status}${m ? ' – ' + m : ''}`); };

/* ---------- Google Drive (OAuth with PKCE; folder "Cantoro" in "My Drive", only files the app created) ---------- */
const G_AUTH = 'https://accounts.google.com/o/oauth2/v2/auth', G_TOKEN = 'https://oauth2.googleapis.com/token';
const G_SCOPE = 'https://www.googleapis.com/auth/drive.file';
export const redirectUri = () => location.origin + location.pathname.replace(/index\.html$/, '');
const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const rnd = (n) => b64url(crypto.getRandomValues(new Uint8Array(n)));
// One button: Cantoro's own client. Its secret stays with the worker (cloudflare/worker.js), which only adds it and passes the answer on.
const viaUrl = (p) => ZIEL.replace(/\/$/, '') + p;
export async function googleLogin() {
  let id = '';
  if (ZIEL) {
    let r; try { r = await fetch(viaUrl('/google'), { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(12000) }); } catch (e) { throw new Error('Keine Verbindung – bitte später noch einmal versuchen'); }
    if (r.status === 429 || r.status >= 500) throw new Error('Gerade nicht möglich – bitte in einer Minute noch einmal versuchen');
    if (r.ok) id = (await r.json().catch(() => ({}))).id || '';
  }
  if (!id) { const e = new Error('Die Anmeldung mit einem Knopf ist noch nicht eingerichtet. Mit eigener Client-ID geht es schon.'); e.setup = true; throw e; }
  await googleGo(id, '', true);
}
export async function googleConnect(clientId, secret) {
  if (!clientId) throw new Error('Bitte zuerst die Client-ID eintragen');
  if (!secret) throw new Error('Google verlangt zusätzlich den Clientschlüssel (Client-Secret)');
  await kvSet('cloudApp', { clientId, secret }); await googleGo(clientId, secret, false);
}
async function googleGo(clientId, secret, via) {
  const verifier = rnd(48), challenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))), state = 'ct-' + rnd(12);
  sessionStorage.setItem('cantoroOAuth', JSON.stringify({ clientId, secret, via, verifier, state }));
  flushData();
  const q = new URLSearchParams({ client_id: clientId, response_type: 'code', redirect_uri: redirectUri(), state, code_challenge: challenge, code_challenge_method: 'S256', scope: G_SCOPE, access_type: 'offline', prompt: 'select_account consent' });
  location.href = G_AUTH + '?' + q;
}
export const cloudApp = () => kvGet('cloudApp', {});
// back from Google: exchange the code; returns a message, or null if the address is not ours
export async function finishRedirect() {
  const q = new URLSearchParams(location.search), st = q.get('state') || '';
  if (!st.startsWith('ct-')) return null;
  const pend = JSON.parse(sessionStorage.getItem('cantoroOAuth') || 'null');
  sessionStorage.removeItem('cantoroOAuth');
  history.replaceState(null, '', location.pathname + location.hash);
  if (!pend || pend.state !== st) throw new Error('Anmeldung abgebrochen (Sitzung abgelaufen) – bitte erneut verbinden');
  if (q.get('error') === 'access_denied') throw new Error('Anmeldung bei Google abgebrochen');
  if (q.get('error')) throw new Error('Google: ' + (q.get('error_description') || q.get('error')));
  const cfg = { mode: 'gdrive', clientId: pend.clientId, secret: pend.secret, ...(pend.via ? { via: 1 } : {}), auto: true };
  await gToken(cfg, { grant_type: 'authorization_code', code: q.get('code'), redirect_uri: redirectUri(), code_verifier: pend.verifier });
  try { const r = await gFetch(cfg)('https://www.googleapis.com/drive/v3/about?fields=user(displayName,emailAddress)'); const j = await r.json(); cfg.account = (j.user && (j.user.displayName || j.user.emailAddress)) || ''; } catch (e) { /* name is optional */ }
  await setCfg(cfg);
  return 'Google Drive verbunden' + (cfg.account ? ': ' + cfg.account : '');
}
async function gToken(cfg, params) {
  const r = cfg.via
    ? await fetch(viaUrl('/google/token'), { method: 'POST', headers: { 'Content-Type': 'text/plain' }, credentials: 'omit', referrerPolicy: 'no-referrer', body: JSON.stringify(params.code ? { code: params.code, verifier: params.code_verifier } : { refresh: params.refresh_token }) })
    : await fetch(G_TOKEN, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: cfg.clientId, client_secret: cfg.secret || '', ...params }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) { const e = new Error('Google: ' + (j.error_description || j.error || 'Anmeldung fehlgeschlagen (HTTP ' + r.status + ')')); e.login = r.status !== 429 && r.status < 500; throw e; } // busy: the login itself is still good
  cfg.access = j.access_token; cfg.exp = Date.now() + (j.expires_in || 3600) * 1000;
  if (j.refresh_token) cfg.refresh = j.refresh_token;
}
async function gFresh(cfg) {
  if (cfg.access && cfg.exp - 90000 > Date.now()) return;
  if (!cfg.refresh) { const e = new Error('Google-Anmeldung abgelaufen – bitte neu verbinden'); e.login = true; throw e; }
  await gToken(cfg, { grant_type: 'refresh_token', refresh_token: cfg.refresh });
  if (cfg === cloud.cfg) await saveCfg();
}
function gFetch(cfg) {
  return async function af(url, opt = {}, retry = true) {
    await gFresh(cfg);
    const r = await fetch(url, { ...opt, headers: { Authorization: 'Bearer ' + cfg.access, ...(opt.headers || {}) } });
    if (r.status === 401 && retry && cfg.refresh) { cfg.exp = 0; return af(url, opt, false); }
    if (r.status === 401) { const e = new Error('Google-Anmeldung abgelaufen – bitte neu verbinden'); e.login = true; throw e; }
    return r;
  };
}
const GD = 'https://www.googleapis.com/drive/v3/files', GU = 'https://www.googleapis.com/upload/drive/v3/files', FOLDER = 'application/vnd.google-apps.folder';
const gq = (s) => "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
function gdrive(cfg) {
  const af = gFetch(cfg), ids = new Map(); // "a/b/" → folder id, "a/b/c.xml" → file id
  const find = async (q) => {
    const out = []; let tok = '';
    do {
      const r = await af(`${GD}?${new URLSearchParams({ q, fields: 'nextPageToken,files(id,name)', pageSize: '1000', spaces: 'drive', ...(tok ? { pageToken: tok } : {}) })}`);
      if (!r.ok) await fail(r, 'Google Drive');
      const j = await r.json(); out.push(...j.files); tok = j.nextPageToken;
    } while (tok);
    return out;
  };
  const mkFolder = async (name, parent) => {
    const r = await af(GD + '?fields=id', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, mimeType: FOLDER, parents: [parent] }) });
    if (!r.ok) await fail(r, 'Ordner ' + name);
    return (await r.json()).id;
  };
  const rootId = async () => {
    if (ids.has('')) return ids.get('');
    let id = cfg.rootId;
    if (!id) {
      const f = await find(`name=${gq('Cantoro')} and mimeType=${gq(FOLDER)} and 'root' in parents and trashed=false`);
      id = (f[0] && f[0].id) || await mkFolder('Cantoro', 'root');
      cfg.rootId = id; if (cfg === cloud.cfg) await saveCfg();
    }
    ids.set('', id); return id;
  };
  const dirId = async (dir, create) => {
    if (!dir) return rootId();
    const k = dir + '/';
    if (ids.has(k)) return ids.get(k);
    const i = dir.lastIndexOf('/'), parent = await dirId(i < 0 ? '' : dir.slice(0, i), create);
    if (!parent) return null;
    const name = dir.slice(i + 1), f = await find(`name=${gq(name)} and mimeType=${gq(FOLDER)} and ${gq(parent)} in parents and trashed=false`);
    const id = (f[0] && f[0].id) || (create ? await mkFolder(name, parent) : null);
    if (id) ids.set(k, id);
    return id;
  };
  const split = (p) => { const i = p.lastIndexOf('/'); return [i < 0 ? '' : p.slice(0, i), p.slice(i + 1)]; };
  const fileId = async (p) => {
    if (ids.has(p)) return ids.get(p);
    const [dir, name] = split(p), d = await dirId(dir, false);
    if (!d) return null;
    const f = await find(`name=${gq(name)} and ${gq(d)} in parents and trashed=false`);
    const id = (f[0] && f[0].id) || null;
    if (id) ids.set(p, id);
    return id;
  };
  return {
    async put(p, body, type) {
      const id = await fileId(p);
      if (id) {
        const r = await af(`${GU}/${id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': type || 'application/octet-stream' }, body });
        if (r.status === 404) ids.delete(p); else { if (!r.ok) await fail(r, p); return; }
      }
      const [dir, name] = split(p), parent = await dirId(dir, true), bd = 'ct' + rnd(9);
      const data = new Blob([`--${bd}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name, parents: [parent] })}\r\n--${bd}\r\nContent-Type: ${type || 'application/octet-stream'}\r\n\r\n`, body, `\r\n--${bd}--`]);
      const r = await af(`${GU}?uploadType=multipart&fields=id`, { method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${bd}` }, body: data });
      if (!r.ok) await fail(r, p);
      ids.set(p, (await r.json()).id);
    },
    async get(p) {
      const id = await fileId(p);
      if (!id) return null;
      const r = await af(`${GD}/${id}?alt=media`);
      if (r.status === 404) { ids.delete(p); return null; }
      if (!r.ok) await fail(r, p);
      return r.blob();
    },
    async del(p) {
      const id = await fileId(p);
      if (!id) return;
      const r = await af(`${GD}/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: '{"trashed":true}' }); // into the bin of the Drive, where it can be fetched back for 30 days
      ids.delete(p);
      if (!r.ok && r.status !== 404) await fail(r, 'Löschen ' + p);
    },
  };
}

/* ---------- WebDAV (NAS, Nextcloud, ownCloud …) ---------- */
const b64 = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
const encPath = (p) => p.split('/').map(encodeURIComponent).join('/');
function webdav(cfg) {
  let base = cfg.url.trim(); if (!base.endsWith('/')) base += '/';
  const made = new Set();
  const dav = (method, p, body, headers = {}) => fetch(base + encPath(p), { method, body, headers: { Authorization: 'Basic ' + b64(cfg.user + ':' + cfg.pass), ...headers }, cache: 'no-store' });
  const ok = async (r, what) => { if (!r.ok && r.status !== 207) throw new Error(`${what}: HTTP ${r.status}${r.status === 401 ? ' (Benutzer oder Passwort falsch)' : r.status === 404 || r.status === 409 ? ' (Ordner nicht gefunden)' : ''}`); return r; };
  const mkdirs = async (p) => {
    if (!made.has('')) {
      // the folder itself (e.g. …/Cantoro/) may not exist yet
      const r = await fetch(base, { method: 'MKCOL', headers: { Authorization: 'Basic ' + b64(cfg.user + ':' + cfg.pass) }, cache: 'no-store' });
      if (!(r.ok || r.status === 405 || r.status === 301)) throw new Error(`Ordner anlegen: HTTP ${r.status}${r.status === 409 ? ' (übergeordneter Ordner fehlt)' : ''}`);
      made.add('');
    }
    const parts = p.split('/').slice(0, -1);
    for (let i = 1; i <= parts.length; i++) {
      const d = parts.slice(0, i).join('/');
      if (made.has(d)) continue;
      const r = await dav('MKCOL', d + '/');
      if (!(r.ok || r.status === 405 || r.status === 301)) throw new Error(`Ordner ${d} anlegen: HTTP ${r.status}`);
      made.add(d);
    }
  };
  return {
    async put(p, body, type) {
      let r = await dav('PUT', p, body, { 'Content-Type': type || 'application/octet-stream' });
      if (r.status === 409 || r.status === 404) { await mkdirs(p); r = await dav('PUT', p, body, { 'Content-Type': type || 'application/octet-stream' }); }
      await ok(r, p);
    },
    async get(p) { const r = await dav('GET', p); if (r.status === 404) return null; await ok(r, p); return r.blob(); },
    async del(p) { const r = await dav('DELETE', p); if (!r.ok && r.status !== 404) await ok(r, 'Löschen ' + p); },
  };
}

/* ---------- Synology DSM (File Station API, account with optional 2-step verification) ---------- */
const DSM_ERR = { 400: 'Benutzername oder Passwort falsch', 401: 'Konto deaktiviert', 402: 'Keine Berechtigung', 403: '2FA-Code nötig', 404: '2FA-Code falsch', 406: 'Für dieses Konto muss erst 2FA eingerichtet werden', 407: 'IP-Adresse gesperrt (zu viele Fehlversuche)', 408: 'Ordner oder Datei nicht gefunden', 119: 'Anmeldung abgelaufen', 106: 'Anmeldung abgelaufen', 105: 'Keine Berechtigung für diesen Ordner', 1100: 'Ordner konnte nicht angelegt werden' };
export class DsmError extends Error { constructor(code) { super(DSM_ERR[code] || 'DSM-Fehler ' + code); this.code = code; } }
const jsonParam = (v) => (typeof v === 'string' ? v : JSON.stringify(v));
export function normalizeHost(v) {
  let s = String(v || '').trim();
  if (!s) return s;
  if (!/^[a-z]+:\/\//i.test(s)) s = 'https://' + s;
  if (location.protocol === 'https:') s = s.replace(/^http:\/\//i, 'https://');
  try { const u = new URL(s); if (u.port === '443' && u.protocol === 'https:') u.port = ''; return (u.origin + u.pathname).replace(/\/+$/, ''); } catch (e) { return s.replace(/\/+$/, ''); }
}
function dsmApi(cfg) {
  const base = () => cfg.host.replace(/\/+$/, '') + '/webapi/entry.cgi';
  const call = async (params, { post = false, body = null } = {}) => {
    const q = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, jsonParam(v)]));
    if (cfg.sid) q.set('_sid', cfg.sid);
    return post ? fetch(base() + (body ? '?' + q : ''), { method: 'POST', body: body || q, cache: 'no-store' }) : fetch(base() + '?' + q, { cache: 'no-store' });
  };
  const json = async (params, opt) => {
    const r = await call(params, opt), j = await r.json().catch(() => null);
    if (!j) throw new Error('Unerwartete Antwort vom NAS (HTTP ' + r.status + ')');
    if (!j.success) { const c = j.error && j.error.code; if (c === 119 || c === 106 || c === 107) { cfg.sid = null; } throw new DsmError(c); }
    return j.data || {};
  };
  return { call, json };
}
// login; with 2-step verification first without code (error 403), then with the code. "Remember device" skips the code later.
export async function dsmLogin({ host, folder, user, pass, otp, remember }) {
  const prev = cloud.cfg && cloud.cfg.mode === 'dsm' ? cloud.cfg : {};
  host = normalizeHost(host);
  const cfg = { mode: 'dsm', host, folder: '/' + String(folder || 'Cantoro').trim().replace(/^\/+|\/+$/g, ''), user: user.trim(), auto: prev.auto !== false, did: prev.host === host ? prev.did : null, sid: null };
  const p = { api: 'SYNO.API.Auth', version: '6', method: 'login', account: cfg.user, passwd: pass, session: 'FileStation', format: 'sid', enable_device_token: 'yes', device_name: 'Cantoro' };
  if (otp) p.otp_code = String(otp).trim();
  if (cfg.did) p.device_id = cfg.did;
  const d = await dsmApi(cfg).json(p, { post: true });
  cfg.sid = d.sid;
  if (d.did || d.device_id) cfg.did = d.did || d.device_id;
  if (remember) cfg.pass = pass; // only on request: renews expired sessions without asking
  await setCfg(cfg);
  return true;
}
async function dsmSid(cfg) {
  if (cfg.sid) return;
  if (cfg.pass) { await dsmLogin({ ...cfg, pass: cfg.pass, remember: true }); Object.assign(cfg, cloud.cfg); return; }
  const e = new Error('Bitte beim NAS neu anmelden'); e.login = true; throw e;
}
function dsm(cfg) {
  const api = dsmApi(cfg);
  const join = (p) => (cfg.folder + '/' + p).replace(/\/+/g, '/');
  const relogin = async (fn) => { try { return await fn(); } catch (e) { if (e.code === 119 || e.code === 106 || e.code === 107) { cfg.sid = null; await dsmSid(cfg); return fn(); } throw e; } };
  return {
    put: (p, body, type) => relogin(async () => {
      const full = join(p), i = full.lastIndexOf('/');
      const fd = new FormData();
      fd.append('path', full.slice(0, i)); fd.append('create_parents', 'true'); fd.append('overwrite', 'true');
      fd.append('file', body instanceof Blob ? body : new Blob([body], { type: type || 'application/octet-stream' }), full.slice(i + 1));
      await api.json({ api: 'SYNO.FileStation.Upload', version: '2', method: 'upload' }, { post: true, body: fd });
    }),
    get: (p) => relogin(async () => {
      const r = await api.call({ api: 'SYNO.FileStation.Download', version: '2', method: 'download', path: [join(p)], mode: 'open' });
      if (!r.ok) return null;
      const b = await r.blob();
      // errors come back as a small JSON
      if (b.size < 200) {
        let j = null;
        try { j = JSON.parse(await b.text()); } catch (e) { j = null; }
        if (j && j.success === false) { const c = j.error && j.error.code; if (c === 408) return null; if (c === 119 || c === 106) cfg.sid = null; throw new DsmError(c); }
      }
      return b;
    }),
    del: (p) => relogin(async () => { try { await api.json({ api: 'SYNO.FileStation.Delete', version: '2', method: 'start', path: [join(p)] }); } catch (e) { if (e.code === 119 || e.code === 106) throw e; } }),
  };
}

/* ---------- connection ---------- */
const backends = new WeakMap();
function backend() {
  const c = cloud.cfg;
  let b = backends.get(c);
  if (!b) { b = c.mode === 'gdrive' ? gdrive(c) : c.mode === 'dsm' ? dsm(c) : webdav(c); backends.set(c, b); }
  return b;
}
const storageId = (c) => (c ? c.mode + '|' + (c.mode === 'gdrive' ? c.clientId + '|' + (c.account || '') : c.mode === 'dsm' ? c.host + c.folder : c.url) : '');
async function setCfg(cfg) {
  const before = storageId(cloud.cfg);
  cloud.cfg = cfg;
  if (cfg) await saveCfg(); else await store.del('kv', 'cloud');
  // another storage: the next sync starts as a first sync (takes everything over, deletes nothing)
  if (storageId(cfg) !== before) await store.del('kv', 'cloudBase');
  cloud.needLogin = false; cloud.error = '';
  emit();
}
export async function webdavConnect({ url, user, pass }) {
  url = normalizeHost(url);
  if (!/^https?:\/\//.test(url)) throw new Error('Bitte eine vollständige Adresse mit https:// eingeben');
  if (location.protocol === 'https:' && url.startsWith('http:')) throw new Error('Die App läuft über https – das NAS muss auch über https erreichbar sein');
  const cfg = { mode: 'webdav', url, user: user.trim(), pass, auto: true };
  await testBackend(webdav(cfg));
  await setCfg(cfg);
}
// write, read back and remove a small test file
async function testBackend(B) {
  try {
    await B.put('.cantoro-test', 'ok', 'text/plain');
    const b = await B.get('.cantoro-test');
    if (!b || (await b.text()).trim() !== 'ok') throw new Error('Testdatei ließ sich nicht zurücklesen');
    await B.del('.cantoro-test');
  } catch (e) { throw new Error(e.message === 'Failed to fetch' ? 'Nicht erreichbar oder Zugriff nicht freigegeben (CORS, siehe Einrichtung)' : e.message); }
}
export async function cloudTest() { await prep(); await testBackend(backend()); }
export async function cloudDisconnect() {
  const c = cloud.cfg;
  if (c && c.mode === 'dsm' && c.sid) try { await dsmApi(c).json({ api: 'SYNO.API.Auth', version: '6', method: 'logout', session: 'FileStation' }); } catch (e) { /* ignore */ }
  await setCfg(null);
  cloud.last = 0; cloud.devices = {}; cloud.rev = 0;
  await store.del('kv', 'cloudMeta');
  emit();
}
export async function setAuto(on) { if (!cloud.cfg) return; cloud.cfg.auto = !!on; await saveCfg(); emit(); }
export async function renameDevice(name) { cloud.device.name = String(name || '').trim().slice(0, 40) || defaultDeviceName(); await kvSet('cloudDevice', cloud.device); emit(); scheduleCloud(500); }
function defaultDeviceName() {
  const ua = navigator.userAgent;
  const os = /Android/.test(ua) ? 'Android' : /iPhone/.test(ua) ? 'iPhone' : /iPad|Macintosh.*Mobile/.test(ua) ? 'iPad' : /Windows/.test(ua) ? 'Windows-PC' : /Mac/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'Gerät';
  const br = /Edg\//.test(ua) ? 'Edge' : /Firefox/.test(ua) ? 'Firefox' : /Chrome/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : '';
  return br ? `${os} (${br})` : os;
}
async function prep() {
  const c = cloud.cfg;
  try {
    if (c.mode === 'dsm') await dsmSid(c);
    else if (c.mode === 'gdrive') await gFresh(c);
  } catch (e) { if (e.login) { cloud.needLogin = true; emit(); } throw e; }
}

/* ---------- running the sync ---------- */
let timer = 0, again = false, firstDone = false;
export async function cloudInit() {
  cloud.cfg = await kvGet('cloud');
  cloud.device = await kvGet('cloudDevice');
  if (!cloud.device) { cloud.device = { id: 'dev-' + rnd(8), name: defaultDeviceName() }; await kvSet('cloudDevice', cloud.device); }
  const meta = await kvGet('cloudMeta', {});
  cloud.last = meta.last || 0; cloud.devices = meta.devices || {}; cloud.rev = meta.rev || 0;
  addEventListener('cantoro-data', () => { if (auto()) scheduleCloud(); });
  document.addEventListener('visibilitychange', () => { if (!auto()) return; scheduleCloud(document.hidden ? 300 : 1500); });
  setInterval(() => { if (auto() && !document.hidden) scheduleCloud(100); }, 3 * 60000);
  emit();
  return cloudState();
}
const auto = () => connected() && cloud.cfg.auto !== false && !cloud.needLogin;
export function scheduleCloud(ms = 5000) { clearTimeout(timer); timer = setTimeout(() => (onStage() ? scheduleCloud(20000) : cloudSync().catch(() => {})), ms); }
// one sync run; returns the result or null (not connected / already running)
export async function cloudSync(gone) {
  if (!connected()) return null;
  if (cloud.busy) { again = true; return null; }
  cloud.busy = true; emit();
  let out = null;
  const changed0 = localStorage.getItem('cantoro-changed');
  try {
    await prep();
    for (let attempt = 0; ; attempt++) {
      const base = await kvGet('cloudBase');
      try {
        out = await syncRun({ backend: backend(), local: syncLocal, skip: syncLocal.skip, gone, base, device: cloud.device, localChangedAt: +(localStorage.getItem('cantoro-changed') || 0) });
        break;
      } catch (e) { if (!e.retry || attempt >= 2) throw e; await new Promise((r) => setTimeout(r, 1500 + Math.random() * 1500)); }
    }
    await kvSet('cloudBase', out.base);
    cloud.last = Date.now(); cloud.devices = out.devices || {}; cloud.rev = out.rev || 0;
    cloud.error = out.res.errors.length ? out.res.errors.slice(0, 2).join(' · ') : '';
    await kvSet('cloudMeta', { last: cloud.last, devices: cloud.devices, rev: cloud.rev });
    localStorage.setItem('cantoro-lastbackup', String(cloud.last));
    const r = out.res;
    // what came from the storage is no change of this device
    if (changed0 != null) localStorage.setItem('cantoro-changed', changed0);
    if (r.pulled || r.removedHere) ctx.onApplied(r, !firstDone);
  } catch (e) {
    cloud.error = e.message === 'Failed to fetch' ? 'Speicher nicht erreichbar (offline oder Zugriff nicht freigegeben)' : e.message;
    if (e.login) cloud.needLogin = true;
    if (e.many && ctx.onMany) ctx.onMany(e.many.here, e.many.there);
    console.warn('Cloud-Abgleich', e);
  } finally {
    cloud.busy = false; firstDone = true;
    emit();
    if (again) { again = false; scheduleCloud(1000); }
  }
  return out && out.res;
}
