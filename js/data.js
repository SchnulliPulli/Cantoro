// Cantoro data layer: notation editor tabs in IndexedDB (with an in-memory cache so the UI can
// read them synchronously), one-time moves of older data, persistent storage, the complete
// backup (ZIP with plain MusicXML / original files + versioned JSON), a mirror into a folder
// of the user's choice (desktop Chrome / Edge) and the backup reminder.
import { store, sig } from './tools.js';
import { SCHEMA, FORMATS, migrateScore, migrateRecord, migrateRecording, projectObj, readProjectObj, manifest, checkManifest, safeName } from './schema.js';
import { toMusicXML, hasTrans, scoreInView } from './editor.js';
import { zip, crc32 } from './export.js';
import { scanParts, takePart, losePart, blobSig } from './scanstore.js';
import { unzip } from './zip.js';
import { hashItem, canon, kindOf, tooMany } from './syncore.js';
import { inApp, appKnown, appReady, appPick, appForget, appDir, appInfo } from './appdir.js';

const enc = new TextEncoder();
const LS_DATA_V = 'cantoro-data-v';
const OLD_DOCS = 'cantoro-docs';
const OLD_DOC = 'cantoro-doc-';
let idb = true;
const docCache = new Map();
let docsIndex = null;
const pending = new Map(); // id -> timer
let ixTimer = 0;
let ctx = { getFolders: () => [], setFolders: () => {}, toast: () => {}, appVersion: '', scans: () => true, autoFolder: () => true };
export function configureData(c) { ctx = { ...ctx, ...c }; }

// ---------- start-up: move old data, load the editor tabs ----------
export async function initData() {
  try {
    const ver = +(localStorage.getItem(LS_DATA_V) || 0);
    if (ver < 1) await moveV0();
    for (const d of await store.all('docs')) {
      try { docCache.set(d.id, migrateScore(d.sc)); } catch (e) { console.warn('Tab unlesbar', d.id, e); }
    }
    const ix = await store.get('kv', 'docs');
    docsIndex = ix ? ix.val : null;
    localStorage.setItem(LS_DATA_V, String(SCHEMA));
  } catch (e) {
    // no IndexedDB (very old / locked-down browser): keep working from localStorage as before
    console.warn('IndexedDB nicht verfügbar – Notensatz-Tabs bleiben im kleinen Speicher', e);
    idb = false;
    try { docsIndex = JSON.parse(localStorage.getItem(OLD_DOCS) || 'null'); } catch (err) { docsIndex = null; }
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(OLD_DOC)) try { docCache.set(k.slice(OLD_DOC.length), migrateScore(JSON.parse(localStorage.getItem(k)))); } catch (err) { /* skip */ }
    }
  }
  addEventListener('pagehide', flushData);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flushData(); });
  return { idb };
}
// format 0: tabs in localStorage, unversioned library entries / recordings
async function moveV0() {
  const keys = [];
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(OLD_DOC)) keys.push(k); }
  for (const k of keys) {
    try { await store.put('docs', { id: k.slice(OLD_DOC.length), sc: migrateScore(JSON.parse(localStorage.getItem(k))), updated: Date.now() }); } catch (e) { console.warn('Tab nicht übernommen', k, e); }
  }
  let ix = null;
  try { ix = JSON.parse(localStorage.getItem(OLD_DOCS) || 'null'); } catch (e) { ix = null; }
  if (ix) await store.put('kv', { k: 'docs', val: ix });
  for (const l of await store.list()) if (!l.v) try { await store.put('scores', migrateRecord(await store.full(l))); } catch (e) { /* keep as is */ }
  for (const r of await store.all('recordings')) if (!r.v) try { await store.put('recordings', migrateRecording(r)); } catch (e) { /* keep as is */ }
  // only now – everything is safely in IndexedDB – free the small storage
  keys.forEach((k) => localStorage.removeItem(k));
  localStorage.removeItem(OLD_DOCS);
}

// ---------- editor tabs ----------
export const docGet = (id) => docCache.get(id) || null;
export const docIds = () => [...docCache.keys()];
export function docPut(id, sc) {
  docCache.set(id, sc);
  clearTimeout(pending.get(id));
  pending.set(id, setTimeout(() => writeDoc(id), 350));
}
function writeDoc(id) {
  pending.delete(id);
  const sc = docCache.get(id);
  if (!sc) return;
  if (!idb) { try { localStorage.setItem(OLD_DOC + id, JSON.stringify(sc)); } catch (e) { ctx.toast('Speicher voll – bitte Tabs schließen.', 4000); } return; }
  store.put('docs', { id, sc: { ...sc, v: SCHEMA }, updated: Date.now() }).catch((e) => ctx.toast('Speichern fehlgeschlagen: ' + e.message, 4000));
}
export function docDel(id) {
  clearTimeout(pending.get(id)); pending.delete(id);
  docCache.delete(id);
  if (!idb) { localStorage.removeItem(OLD_DOC + id); return; }
  store.del('docs', id).catch(() => {});
}
export const docsIndexGet = () => docsIndex;
export function docsIndexSet(ix) {
  docsIndex = ix;
  clearTimeout(ixTimer);
  ixTimer = setTimeout(writeIndex, 250);
}
function writeIndex() {
  ixTimer = 0;
  if (!idb) { try { localStorage.setItem(OLD_DOCS, JSON.stringify(docsIndex)); } catch (e) { /* full */ } return; }
  store.put('kv', { k: 'docs', val: docsIndex }).catch(() => {});
  try { window.dispatchEvent(new CustomEvent('cantoro-data', { detail: { store: 'docs', id: null } })); } catch (e) { /* ignore */ }
}
export function flushData() {
  for (const [id, t] of pending) { clearTimeout(t); writeDoc(id); }
  if (ixTimer) { clearTimeout(ixTimer); writeIndex(); }
}

// ---------- persistent storage ----------
export async function storageInfo() {
  const s = navigator.storage;
  const out = { persisted: null, usage: null, quota: null };
  if (!s) return out;
  try { out.persisted = s.persisted ? await s.persisted() : null; } catch (e) { /* ignore */ }
  try { const e = s.estimate ? await s.estimate() : null; if (e) { out.usage = e.usage; out.quota = e.quota; } } catch (e) { /* ignore */ }
  return out;
}
export async function requestPersist() {
  try { return navigator.storage && navigator.storage.persist ? await navigator.storage.persist() : false; } catch (e) { return false; }
}

// ---------- everything as files (backup ZIP and folder mirror share this layout) ----------
// Cantoro/
//   manifest.json                      format, version, counts
//   LIESMICH.txt
//   Bibliothek/<Ordner>/<Datei>        the original files (MusicXML, capella, MIDI …)
//   Bibliothek/bibliothek.json         folders, favourites, tempo, mixer … per piece
//   Notensatz/<Titel> [id].cantoro.json + .musicxml
//   Notensatz/tabs.json                open tabs, order, recently closed
//   Aufnahmen/<Name>.<ext> / .json     + Aufnahmen/aufnahmen.json
//   Scans/<Titel> [id]/scan.json + Original.pdf + Seite 01.jpg …
//   App/einstellungen.json             settings, practice statistics …
const APP_KEY = (k) => (k.startsWith('webpiano-') || k.startsWith('cantoro-')) && !k.startsWith(OLD_DOC) && k !== OLD_DOCS && k !== LS_DATA_V;
const AUDIO_EXT = { 'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/mp4': 'm4a', 'audio/mpeg': 'mp3', 'audio/wav': 'wav' };
function folderPath(folders, id) {
  const out = [];
  let f = folders.find((x) => x.id === id), guard = 0;
  while (f && guard++ < 30) { out.unshift(safeName(f.name, 60)); f = folders.find((x) => x.id === f.parent); }
  return out.join('/');
}
const unique = (used, path) => {
  if (!used.has(path)) { used.add(path); return path; }
  const m = /^(.*?)(\.[^./]+(?:\.json)?)?$/.exec(path);
  for (let i = 2; ; i++) { const p = `${m[1]} (${i})${m[2] || ''}`; if (!used.has(p)) { used.add(p); return p; } }
};
// ---------- one folder per song (Einstellungen → Daten & Speicherort) ----------
// Lieder/<Ordner>/<Titel>/  the original file · "<Titel> (Notensatz)".cantoro.json, .musicxml and .pdf (when one was made) ·
//                           Scan/ with original, pages and scan.json · the sound tracks of the piece
// Everything that carries the same title belongs together. The lists (bibliothek.json, tabs.json …) stay where they are and
// name the paths, so both layouts are read in the same way. The choice is synced: all devices use the same layout.
const LS_SONGS = 'cantoro-songdirs';
export const songDirs = () => localStorage.getItem(LS_SONGS) === '1';
export function setSongDirs(on) { localStorage.setItem(LS_SONGS, on ? '1' : '0'); }
const plainName = (t) => String(t || '').replace(/ \((PDF|Notensatz)\)$/, '').trim();
const GENERATED = /\/Scan( \d+)?\/|\(Notensatz\)( \(\d+\))?\.(musicxml|pdf|cantoro\.json)$/i;
function songPlan(recs, folders) {
  if (!songDirs()) return null;
  const front = new Map(recs.map((r) => [r.id, r])), byName = new Map(), rec = new Map(), snd = new Map(), used = new Set(), scan = new Map(), low = (t) => t.toLowerCase();
  const dirFor = (title, folder = '') => { const n = safeName(plainName(title) || 'Ohne Titel', 60), f = folderPath(folders, folder); return 'Lieder/' + (f ? f + '/' : '') + n; };
  const known = new Map(), same = (d) => { const k = low(d); if (!known.has(k)) known.set(k, d); return known.get(k); }; // no "Ave Maria" beside "ave maria"
  for (const r of recs) {
    const d = same(dirFor((front.get(r.mp) || r).song || (front.get(r.mp) || r).name, r.folder)), n = low(plainName(r.name)); rec.set(r.id, d); if (!byName.has(n)) byName.set(n, d);
    for (const a of [r.view && r.view.audio, ...((r.view && r.view.tracks) || []).map((t) => t && t.id)]) if (a && !snd.has(a)) snd.set(a, d);
  }
  const byTitle = (t) => byName.get(low(plainName(t))) || same(dirFor(t));
  const P = {
    used, put: (path) => { const m = /^(.*?)(\.[^./]+(?:\.json)?)?$/.exec(path); let p = path; for (let i = 2; used.has(low(p)); i++) p = `${m[1]} (${i})${m[2] || ''}`; used.add(low(p)); return p; },
    rec: (r) => P.put(rec.get(r.id) + '/' + safeName(r.file || r.name)),
    dirOf: (id) => rec.get(id),
    doc: (id, sc) => { const m = (docsIndex && docsIndex.meta && docsIndex.meta[id]) || {}, d = (m.piece && rec.get(m.piece)) || byTitle(sc.title), s = sc.scan && sc.scan.id; if (s && !scan.has(s)) scan.set(s, d); return d; },
    sound: (id) => snd.get(id),
    scan: (path) => { const m = /^Scans\/(.*) \[([^\]]+)\]\/([^/]+)$/.exec(path); if (!m) return path; const id = m[2]; let e = scan.get(id); if (!e || !e.dir) { const d = e || byTitle(m[1]); let n = 'Scan'; for (let i = 2; used.has(low(d + '/' + n + '/')); i++) n = 'Scan ' + i; used.add(low(d + '/' + n + '/')); e = { dir: d + '/' + n }; scan.set(id, e); } return P.put(e.dir + '/' + m[3]); },
  };
  return P;
}
// ---------- PDFs made from a tab or a piece: kept so that they can lie in the folder of the song ----------
const pdfIx = async () => ((await store.get('kv', 'xpdfs').catch(() => null)) || { val: {} }).val || {};
export async function keepPdf(id, title, blob) {
  if (!songDirs() || !id || !blob) return; const ix = await pdfIx(); await store.put('kv', { k: 'xpdf:' + id, val: await blob.arrayBuffer() }); ix[id] = { title, at: Date.now() };
  await store.put('kv', { k: 'xpdfs', val: ix }); window.dispatchEvent(new CustomEvent('cantoro-data', { detail: { store: 'docs', id } }));
}
export async function collectFiles({ musicxml = true, scans = ctx.scans() } = {}) {
  flushData();
  const files = [];
  const used = new Set();
  const folders = ctx.getFolders() || [];
  // library
  const recs = await store.list();
  const plan = songPlan(recs, folders), pieces = [];
  for (const r0 of recs) {
    const r = migrateRecord(r0);
    const dir = folderPath(folders, r.folder);
    const path = plan ? plan.rec(r) : unique(used, 'Bibliothek/' + (dir ? dir + '/' : '') + safeName(r.file || r.name));
    const { data, ...meta } = r;
    pieces.push({ ...meta, path });
    if (data) files.push({ name: path, sig: data.sig, size: data.byteLength, load: async () => new Uint8Array(((await store.get('scores', r.id)) || { data: new ArrayBuffer(0) }).data), kind: 'piece', id: r.id }); // read only when it is written
  }
  files.push({ name: 'Bibliothek/bibliothek.json', data: JSON.stringify({ format: FORMATS.library, v: SCHEMA, folders, pieces }, null, 1) });
  // notation editor tabs
  const ix = docsIndex || { order: [], meta: {} };
  const tabs = [];
  const ids = [...new Set([...(ix.order || []), ...docCache.keys()])];
  for (const id of ids) {
    const sc = docCache.get(id);
    if (!sc) continue;
    const song = plan && !blankDoc(sc) ? plan.doc(id, sc) + `/${safeName(plainName(sc.title), 60)} (Notensatz)` : '';
    const base = song ? plan.put(song + '.cantoro.json').slice(0, -13) : unique(used, `Notensatz/${safeName(sc.title, 60)} [${id}]`);
    tabs.push(song ? { id, path: base + '.cantoro.json' } : { id, file: base.slice(10) + '.cantoro.json' });
    files.push({ name: base + '.cantoro.json', data: JSON.stringify(projectObj(sc, ctx.appVersion), null, 1), kind: 'doc', id });
    if (musicxml) try { files.push({ name: base + '.musicxml', data: toMusicXML(hasTrans(sc) ? scoreInView(sc, true) : sc) }); } catch (e) { /* the project file has it all */ }
  }
  const pdfs = []; if (plan) for (const [id, x] of Object.entries(await pdfIx())) {
    const sc = docCache.get(id), d = sc ? plan.doc(id, sc) : plan.dirOf(id), q = d && (await store.get('kv', 'xpdf:' + id)); if (!q) { if (!d && Date.now() - x.at > 2592e6) { const l = await pdfIx(); delete l[id]; await store.del('kv', 'xpdf:' + id); await store.put('kv', { k: 'xpdfs', val: l }); } continue; } // its piece is gone
    const path = plan.put(`${d}/${safeName(plainName(x.title), 60)} (Notensatz).pdf`); pdfs.push({ id, ...x, path }); files.push({ name: path, data: new Uint8Array(q.val) });
  }
  files.push({ name: 'Notensatz/tabs.json', data: JSON.stringify({ v: SCHEMA, order: ix.order || [], active: ix.active || null, meta: ix.meta || {}, closed: (ix.closed || []).map((c) => ({ ...c, sc: c.sc ? migrateScore(c.sc) : c.sc })), tabs, ...(pdfs.length ? { pdfs } : {}) }, null, 1) });
  // recordings
  const recMeta = [];
  for (const r0 of await store.all('recordings')) {
    const r = migrateRecording(r0);
    if (r.kind === 'audio' && r.blob) {
      const ext = AUDIO_EXT[(r.mime || '').split(';')[0]] || 'webm';
      const own = plan && plan.sound(r.id), path = own ? plan.put(`${own}/${safeName(r.name)}.${ext}`) : unique(used, `Aufnahmen/${safeName(r.name)}.${ext}`);
      const { blob, ...meta } = r;
      recMeta.push({ ...meta, path });
      files.push({ name: path, data: new Uint8Array(await blob.arrayBuffer()) });
    } else {
      const path = unique(used, `Aufnahmen/${safeName(r.name)}.json`);
      recMeta.push({ id: r.id, kind: r.kind, name: r.name, created: r.created, v: r.v, path });
      files.push({ name: path, data: JSON.stringify(r) });
    }
  }
  files.push({ name: 'Aufnahmen/aufnahmen.json', data: JSON.stringify({ v: SCHEMA, recordings: recMeta }, null, 1) });
  // scans: the originals, the pages and what was read
  const S = scans ? await scanParts(safeName).catch((e) => { console.warn('Scans', e); return []; }) : [], P = [];
  for (const p of S) { const path = plan ? plan.scan(p.path) : unique(used, p.path); P.push({ key: p.key, meta: p.meta, path }); files.push({ name: path, data: p.blob || p.text, sig: p.sig }); }
  if (P.length) files.push({ name: 'Scans/scans.json', data: JSON.stringify({ v: 1, parts: P }, null, 1) });
  // app data
  const app = {};
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && APP_KEY(k)) app[k] = localStorage.getItem(k); }
  files.push({ name: 'App/einstellungen.json', data: JSON.stringify({ v: SCHEMA, localStorage: app }, null, 1) });
  files.push({ name: 'LIESMICH.txt', data: README });
  files.push({ name: 'manifest.json', data: JSON.stringify(manifest({ app: ctx.appVersion, pieces: pieces.length, folders: folders.length, tabs: tabs.length, recordings: recMeta.length }), null, 1) });
  return files.map((f) => ({ ...f, data: typeof f.data === 'string' ? enc.encode(f.data) : f.data }));
}
const README = `Cantoro – Sicherung / Datenordner
==================================

Bibliothek/   Deine Stücke als Originaldateien (MusicXML, capella, MIDI …) in deinen Ordnern.
              Diese Dateien öffnen auch MuseScore, Finale, Sibelius, capella usw.
              bibliothek.json: Ordner, Favoriten, Tempo, Mixer je Stück.
Notensatz/    Deine Notensatz-Tabs: .cantoro.json = verlustfreies Projekt, .musicxml = für andere Programme.
Lieder/       Nur mit der Einstellung „Ein Ordner je Lied“ (statt Bibliothek/, Scans/ und Notensatz/):
              je Lied ein Ordner mit Originaldatei, Notensatz, erstelltem PDF, Scan und Tonspuren.
Aufnahmen/    Aufnahmen (Audio bzw. Tastenfolgen als JSON).
Scans/        Gescannte Noten: je Scan ein Ordner mit Original, Seiten und gelesenen Noten (scan.json).
              Bilder enden auf .jpg.scan, damit sie nicht in der Galerie des Handys auftauchen.
              Zum Ansehen am PC das .scan am Ende entfernen.
App/          Einstellungen, Übe-Statistik usw.
manifest.json Formatversion dieser Daten – neuere Cantoro-Versionen lesen ältere Formate immer weiter.

Wiederherstellen: Cantoro → Noten → Bibliothek → „Laden“ und diese ZIP-Datei wählen.
`;

export async function backupBlob() {
  const files = await collectFiles();
  const out = []; for (const f of files) { const u = f.load ? await f.load() : null, data = u ? new Blob([u]) : f.data; out.push({ name: 'Cantoro/' + f.name, data, ...(data instanceof Blob ? { crc: crc32(u || new Uint8Array(await data.arrayBuffer())) } : {}) }); } // one file at a time in memory
  return zip(out);
}
export const backupName = () => `Cantoro-Sicherung-${new Date().toISOString().slice(0, 10)}.zip`;

// ---------- restore a backup ZIP (any version up to the current one) ----------
export function isCantoroBackup(names) { return names.some((n) => /(^|\/)manifest\.json$/.test(n)) && names.some((n) => /(^|\/)Bibliothek\/bibliothek\.json$/.test(n)); }
export async function restoreBackup(buf) {
  const z = unzip(buf);
  const root = (z.find((n) => /(^|\/)manifest\.json$/.test(n)) || '').replace(/manifest\.json$/, '');
  const read = (p) => z.read(root + p);
  const text = (p) => z.text(root + p);
  const has = (p) => z.names.includes(root + p);
  const m = checkManifest(JSON.parse(await text('manifest.json')));
  const out = { pieces: 0, tabs: 0, recordings: 0, scans: 0, settings: 0, newer: m.newer };
  // library
  const lib = JSON.parse(await text('Bibliothek/bibliothek.json'));
  const folders = ctx.getFolders() || [];
  for (const f of lib.folders || []) if (!folders.some((x) => x.id === f.id)) folders.push(f);
  ctx.setFolders(folders);
  for (const p of lib.pieces || []) {
    if (!p.path || !has(p.path)) continue;
    const bytes = await read(p.path);
    const { path, ...meta } = p;
    await store.put('scores', migrateRecord({ ...meta, data: bytes.slice().buffer }));
    out.pieces++;
  }
  // notation editor tabs (added to the open ones; same id = newer content)
  if (has('Notensatz/tabs.json')) {
    const t = JSON.parse(await text('Notensatz/tabs.json'));
    const ix = docsIndex || { order: [], active: null, meta: {}, closed: [] };
    ix.meta = ix.meta || {}; ix.closed = ix.closed || [];
    for (const tab of t.tabs || []) {
      const f = tab.path || 'Notensatz/' + tab.file;
      if (!has(f)) continue;
      try {
        const sc = readProjectObj(JSON.parse(await text(f)));
        docCache.set(tab.id, sc);
        if (idb) await store.put('docs', { id: tab.id, sc, updated: Date.now() }); else writeDoc(tab.id);
        if (!ix.order.includes(tab.id)) ix.order.push(tab.id);
        ix.meta[tab.id] = { ...(t.meta || {})[tab.id], ...(ix.meta[tab.id] || {}) };
        out.tabs++;
      } catch (e) { console.warn('Tab nicht lesbar', f, e); }
    }
    { const ix2 = await pdfIx(); let n = 0; for (const x of t.pdfs || []) if (has(x.path)) { await store.put('kv', { k: 'xpdf:' + x.id, val: (await read(x.path)).slice().buffer }); ix2[x.id] = { title: x.title, at: x.at }; n++; } if (n) await store.put('kv', { k: 'xpdfs', val: ix2 }); }
    // tabs that only point to a library file / exercise
    for (const id of t.order || []) {
      const m = (t.meta || {})[id];
      if (m && m.ref && !ix.order.includes(id)) { ix.order.push(id); ix.meta[id] = m; }
    }
    ix.closed = [...ix.closed, ...(t.closed || [])].slice(0, 8);
    if (!ix.active) ix.active = ix.order[0] || null;
    docsIndex = ix; writeIndex();
  }
  // recordings
  if (has('Aufnahmen/aufnahmen.json')) {
    const a = JSON.parse(await text('Aufnahmen/aufnahmen.json'));
    for (const r of a.recordings || []) {
      if (!r.path || !has(r.path)) continue;
      try {
        if (r.kind === 'audio') { const { path, ...meta } = r; await store.put('recordings', migrateRecording({ ...meta, blob: new Blob([await read(r.path)], { type: r.mime || 'audio/webm' }) })); }
        else await store.put('recordings', migrateRecording(JSON.parse(await text(r.path))));
        out.recordings++;
      } catch (e) { console.warn('Aufnahme nicht lesbar', r.path, e); }
    }
  }
  // scans
  if (has('Scans/scans.json')) for (const p of JSON.parse(await text('Scans/scans.json')).parts || []) {
    if (!has(p.path)) continue;
    try { await takePart(p.key, p.meta, await read(p.path)); if (p.key.startsWith('s:')) out.scans++; } catch (e) { console.warn('Scan nicht lesbar', p.path, e); }
  }
  // settings & statistics
  if (has('App/einstellungen.json')) {
    const a = JSON.parse(await text('App/einstellungen.json'));
    for (const [k, v] of Object.entries(a.localStorage || {})) if (APP_KEY(k) && k !== 'cantoro-folders') { try { localStorage.setItem(k, v); out.settings++; } catch (e) { /* full */ } }
  }
  return out;
}

// ---------- folder mirror (File System Access API: Chrome / Edge; in the Android app the folder of the app, js/appdir.js) ----------
export const folderSupported = () => appKnown() || typeof window.showDirectoryPicker === 'function';
export const folderInApp = () => appKnown();
let STATE = 'dirState'; // what was written to which folder; the app has its own
let dir = null, syncT = 0, syncing = false, syncAgain = false;
const fsState = { status: 'none', name: '', last: 0, error: '' }; // none | needs-permission | ok | error
export const folderState = () => ({ ...fsState });
const emit = () => { try { window.dispatchEvent(new CustomEvent('cantoro-folder', { detail: folderState() })); } catch (e) { /* ignore */ } };
export async function folderInit() {
  if (!folderSupported()) return folderState();
  addEventListener('cantoro-data', () => { if (fsState.status === 'ok' && ctx.autoFolder()) scheduleSync(); });
  addEventListener('cantoro-appdir', () => appInit(false).catch((e) => console.warn('App-Ordner', e))); // also after the app was started anew
  // after a reload the app is often quicker than this file: its message is over, nobody would connect the folder
  if (appInfo()) { try { return await appInit(false); } catch (e) { console.warn('App-Ordner', e); return folderState(); } }
  if (inApp() && await appReady(appKnown() ? 20000 : 6000)) return folderState();
  if (appKnown()) { fsState.status = 'none'; return folderState(); } // the folder of the browser would ask each time
  try {
    const h = await store.get('kv', 'dir');
    if (!h || !h.val || appKnown()) return folderState();
    dir = h.val; fsState.name = dir.name;
    const st = await store.get('kv', 'dirState');
    fsState.last = (st && st.val && st.val.time) || 0;
    const perm = await dir.queryPermission({ mode: 'readwrite' });
    fsState.status = perm === 'granted' ? 'ok' : 'needs-permission';
    emit();
    if (fsState.status === 'ok' && ctx.autoFolder()) scheduleSync(1500);
  } catch (e) { fsState.status = 'error'; fsState.error = e.message; emit(); }
  return folderState();
}
// the folder of the app: chosen once, then it is simply there
async function appInit(chosen) {
  const root = appDir(), old = await store.get('kv', 'dir'), had = old && old.val; STATE = 'dirState:app';
  if (!root) {
    // so far the browser's folder was used, or the chosen one is gone: ask once for a folder
    dir = null; Object.assign(fsState, { status: had || (await store.get('kv', STATE)) ? 'needs-permission' : 'none', name: had ? had.name : '', error: '' });
    emit(); return folderState();
  }
  const id = appInfo().id; let st = await store.get('kv', STATE);
  dir = root.name === 'Cantoro' ? root : await root.getDirectoryHandle('Cantoro', { create: true });
  fsState.name = (dir === root ? '' : root.name + '/') + 'Cantoro';
  if (!st || !st.val || st.val.id !== id) {
    // probably the folder the browser wrote to: what it knows about files that are still there stays valid
    const was = await store.get('kv', 'dirState'), paths = {}, know = (st && st.val && st.val.paths) || (was && was.val && was.val.paths) || {};
    if (Object.keys(know).length) for await (const { path } of walk(dir)) if (know[path]) paths[path] = know[path];
    st = { k: STATE, val: { id, paths, time: (st && st.val && st.val.time) || (was && was.val && was.val.time) || 0 } }; await store.put('kv', st);
  }
  fsState.last = st.val.time || 0; fsState.status = 'ok'; fsState.error = ''; emit();
  if (!chosen && ctx.autoFolder()) scheduleSync(1500);
  return folderState();
}
// must run from a click: choose the folder (a "Cantoro" folder is created inside it)
export async function folderChoose() {
  if (appKnown()) { await appPick(); await appInit(true); return syncNow(); }
  const parent = await window.showDirectoryPicker({ id: 'cantoro', mode: 'readwrite', startIn: 'documents' });
  dir = parent.name === 'Cantoro' ? parent : await parent.getDirectoryHandle('Cantoro', { create: true });
  await store.put('kv', { k: 'dir', val: dir });
  await store.put('kv', { k: 'dirState', val: { paths: {}, time: 0 } });
  fsState.name = (parent.name === 'Cantoro' ? '' : parent.name + '/') + 'Cantoro'; fsState.status = 'ok'; fsState.error = '';
  emit();
  return syncNow();
}
export async function folderReconnect() {
  if (appKnown()) { if (!appDir()) await appPick(); await appInit(true); await syncNow(); return fsState.status === 'ok'; }
  if (!dir) return false;
  const p = await dir.requestPermission({ mode: 'readwrite' });
  fsState.status = p === 'granted' ? 'ok' : 'needs-permission';
  emit();
  if (fsState.status === 'ok') await syncNow();
  return fsState.status === 'ok';
}
export async function folderForget() {
  dir = null; if (appKnown()) await appForget().catch(() => {}); await store.del('kv', 'dir'); await store.del('kv', 'dirState'); await store.del('kv', 'dirState:app');
  Object.assign(fsState, { status: 'none', name: '', last: 0, error: '' }); emit();
}
/** a piece is on the stand: nothing heavy may run beside it */
export const onStage = () => !!document.querySelector('#app.sing-stage') && !document.hidden;
export function scheduleSync(ms = 4000) { clearTimeout(syncT); syncT = setTimeout(() => (onStage() ? scheduleSync(20000) : syncNow().catch(() => {})), ms); }
async function fileAt(root, path, create) {
  const parts = path.split('/');
  let d = root;
  for (const p of parts.slice(0, -1)) d = await d.getDirectoryHandle(p, { create });
  return d.getFileHandle(parts[parts.length - 1], { create });
}
const KNOWN = /\.(musicxml|xml|mxl|capx|mid|midi|mscz|mscx|abc|pdf|png|jpe?g|webp|gif)$/i;
async function* walk(d, base = '') {
  for await (const [name, h] of d.entries()) {
    if (h.kind === 'directory') yield* walk(h, base + name + '/');
    else yield { path: base + name, h };
  }
}
// 1) take over files the user put into / changed in Bibliothek/, 2) write everything that changed
// gone: what to do when many pieces have disappeared from the app at once (see tooMany in syncore.js): 'delete' or 'keep'
export async function syncNow(gone) {
  if (!dir || fsState.status !== 'ok') return null;
  if (syncing) { syncAgain = true; return null; }
  syncing = true;
  const res = { imported: 0, updated: 0, written: 0, removed: 0 };
  try {
    const stRec = await store.get('kv', STATE);
    const state = (stRec && stRec.val) || { paths: {}, time: 0 };
    state.paths = state.paths || {};
    if (state.ids && gone !== 'delete') {
      const has = new Set((await store.list()).map((r) => r.id)), lost = state.ids.filter((id) => !has.has(id));
      if (gone === 'keep' && lost.length) { // the files are still in the folder, with everything that belongs to them
        const L = new Set(lost), lib = JSON.parse(await (await (await fileAt(dir, 'Bibliothek/bibliothek.json', false)).getFile()).text()), F = ctx.getFolders() || [];
        for (const f of lib.folders || []) if (!F.some((x) => x.id === f.id)) F.push(f); ctx.setFolders(F);
        for (const { path, ...meta } of lib.pieces || []) if (path && L.has(meta.id)) try { await store.put('scores', migrateRecord({ ...meta, data: await (await (await fileAt(dir, path, false)).getFile()).arrayBuffer() })); res.imported++; } catch (e) { console.warn('Zurückholen', path, e); }
      } else if (tooMany(lost.length, state.ids.length)) { if (ctx.onMany) ctx.onMany(lost.length, 0); throw new Error('Angehalten: Auf einmal fehlen viele Stücke'); }
    }
    // ---- read: new or changed files in Bibliothek/ and Lieder/
    let before = null, sums = null; const mine = songDirs() ? 'Lieder' : 'Bibliothek'; state.twins = state.twins || {};
    for (const top of ['Bibliothek', 'Lieder']) {
      let lib = null;
      try { lib = await dir.getDirectoryHandle(top); } catch (e) { continue; }
      before = before || (await collectFiles({ musicxml: false, scans: false })).filter((f) => f.kind === 'piece');
      const byPath = new Map(before.map((f) => [f.name, f]));
      for await (const { path, h } of walk(lib, top + '/')) {
        if (!KNOWN.test(path) || (top === 'Lieder' && GENERATED.test(path))) continue;
        const known = byPath.get(path); if (top !== mine && state.paths[path]) continue; // written before the layout was changed: removed below
        const file = await h.getFile();
        if (state.twins[path] === file.lastModified) continue;
        if (known && state.paths[path] && file.lastModified <= (state.time || 0)) continue;
        const u8 = new Uint8Array(await file.arrayBuffer());
        const s = sig(u8);
        if (known && (state.paths[path] === s || known.sig === s)) { state.paths[path] = s; continue; }
        if (known) {
          // edited outside Cantoro: take the new content
          const r = await store.get('scores', known.id);
          if (r) { r.data = u8.buffer; r.opened = Date.now(); await store.put('scores', migrateRecord(r)); res.updated++; }
        } else if (!state.paths[path]) {
          // left over from the other layout: the library has it already
          if (top !== mine) { sums = sums || new Set(before.map((f) => f.sig)); if (sums.has(s)) { state.twins[path] = file.lastModified; continue; } }
          // a new file: into the library, in the folder of the same name; below Lieder/ the last folder is the song
          const segs = path.split('/').slice(1, -1), name = path.split('/').pop(); let song = '';
          if (top === 'Lieder' && segs.length && !isFolder(segs)) song = segs.pop();
          const folder = ensureFolders(segs);
          await store.put('scores', migrateRecord({ id: 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: name.replace(/\.[^.]+$/, ''), ...(song && song !== name.replace(/\.[^.]+$/, '') ? { song } : {}), file: name, data: u8.buffer, folder, added: Date.now(), opened: 0 }));
          res.imported++;
        }
        state.paths[path] = s;
      }
    }
    // an empty .nomedia keeps the galleries of Android away from these folders (not every browser may write such a name)
    if (/Android/.test(navigator.userAgent) && state.nomedia !== mine) {
      for (const p of mine === 'Lieder' ? ['Lieder'] : ['Bibliothek', 'Scans']) try { await (await (await fileAt(dir, p + '/.nomedia', true)).createWritable()).close(); } catch (e) { /* the endings of the scans do it, too */ }
      state.nomedia = mine;
    }
    // ---- write: everything that differs from the last write
    const files = await collectFiles();
    const now = new Set();
    for (const f of files) {
      now.add(f.name);
      const s = f.sig || sig(f.data);
      if (state.paths[f.name] === s) continue;
      const fh = await fileAt(dir, f.name, true);
      const w = await fh.createWritable();
      await w.write(f.load ? await f.load() : f.data); await w.close();
      state.paths[f.name] = s; res.written++;
    }
    // ---- files Cantoro wrote before that are gone now (deleted piece / tab): remove them if unchanged
    for (const p of Object.keys(state.paths)) {
      if (now.has(p) || (!ctx.scans() && /^Scans\/|^Lieder\/.*\/Scan( \d+)?\//.test(p))) continue; // switched off: what is there stays
      try {
        const fh = await fileAt(dir, p, false);
        const old = await fh.getFile();
        if ((state.paths[p][0] === 'b' ? await blobSig(old.blob ? await old.blob() : old) : sig(new Uint8Array(await old.arrayBuffer()))) === state.paths[p]) {
          const parts = p.split('/');
          let d = dir; for (const x of parts.slice(0, -1)) d = await d.getDirectoryHandle(x);
          await d.removeEntry(parts[parts.length - 1]); res.removed++;
          // folders that are empty now go, too (a folder with something in it refuses)
          if (parts[0] === 'Scans' || parts[0] === 'Lieder' || mine === 'Lieder') try { for (let n = parts.length - 2; n > 0; n--) { let q = dir; for (const x of parts.slice(0, n)) q = await q.getDirectoryHandle(x); let any = false; for await (const e of q.entries ? (await q.getDirectoryHandle(parts[n])).entries() : []) { any = !!e; break; } if (any) break; await q.removeEntry(parts[n]); } } catch (e) { /* not empty yet */ }
        }
      } catch (e) { /* already gone */ }
      delete state.paths[p];
    }
    state.time = Date.now(); state.ids = (await store.list()).map((r) => r.id);
    await store.put('kv', { k: STATE, val: state });
    fsState.last = state.time; fsState.error = '';
    localStorage.setItem('cantoro-lastbackup', String(state.time));
  } catch (e) {
    fsState.error = e.message;
    if (e.name === 'NotAllowedError' || e.name === 'SecurityError') fsState.status = 'needs-permission';
    console.warn('Ordner-Abgleich', e);
  } finally {
    syncing = false;
    emit();
    if (syncAgain) { syncAgain = false; scheduleSync(800); }
  }
  if (res.imported || res.updated) ctx.onImported && ctx.onImported(res);
  return res;
}
const isFolder = (segs) => { const F = ctx.getFolders() || []; let parent = null; for (const name of segs) { const f = F.find((x) => (x.parent || null) === parent && safeName(x.name, 60) === name); if (!f) return false; parent = f.id; } return true; };
function ensureFolders(segs) {
  const folders = ctx.getFolders() || [];
  let parent = null, changed = false;
  for (const name of segs) {
    let f = folders.find((x) => (x.parent || null) === parent && safeName(x.name, 60) === name);
    if (!f) { f = { id: 'fo' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name, parent }; folders.push(f); changed = true; }
    parent = f.id;
  }
  if (changed) ctx.setFolders(folders);
  return parent || '';
}

// ---------- backup reminder (devices without folder access) ----------
const DAYS = { daily: 1, weekly: 7, monthly: 30 };
export function markChanged() { localStorage.setItem('cantoro-changed', String(Date.now())); }
export function backupDue(every) {
  const d = DAYS[every];
  if (!d) return false;
  if (fsState.status === 'ok' && ctx.autoFolder()) return false;
  const last = +(localStorage.getItem('cantoro-lastbackup') || 0);
  const changed = +(localStorage.getItem('cantoro-changed') || 0);
  const snooze = +(localStorage.getItem('cantoro-backup-snooze') || 0);
  if (Date.now() < snooze || changed <= last) return false;
  return Date.now() - last >= d * 864e5;
}
export function backupDone() { localStorage.setItem('cantoro-lastbackup', String(Date.now())); }
export function backupSnooze(days = 1) { localStorage.setItem('cantoro-backup-snooze', String(Date.now() + days * 864e5)); }

// ---------- this device's data as sync items (see syncore.js / cloudsync.js) ----------
// p:<id> library piece (original file + metadata) · folders · d:<id> notation tab · tabs (tab list)
// r:<id> recording · ls:<key> statistics and other app data (settings of this device stay local)
const LOCAL_ONLY = new Set(['webpiano-settings', 'webpiano-session', 'cantoro-folders', 'cantoro-libsel', 'cantoro-libsort', 'cantoro-ed-view', 'cantoro-ed-piece', 'cantoro-ed-hint', 'cantoro-last', 'cantoro-lastbackup', 'cantoro-changed', 'cantoro-backup-snooze', 'cantoro-persist-asked', 'cantoro-scan-bye', 'cantoro-folder-no', 'cantoro-clip', 'cantoro-cmd-recent']);
// an untouched "Neues Stück" tab stays on its device
const blankDoc = (sc) => !sc || (sc.title === 'Neues Stück' && (sc.parts || []).every((p) => (p.staves || []).every((st) => !(st.ev || []).length && !(st.v2 || []).length && !(st.v3 || []).length && !(st.v4 || []).length)));
const syncKey = (k) => APP_KEY(k) && !LOCAL_ONLY.has(k) && !k.startsWith('cantoro-sync');
const recSig = new Map(); // id → [size, sig] (audio is hashed once)
const mimeOf = (p) => (/\.(musicxml|xml)$/i.test(p) ? 'application/xml' : /\.json$/i.test(p) ? 'application/json' : 'application/octet-stream');
export const syncLocal = {
  async items() {
    flushData();
    const m = new Map();
    const add = (k, meta, bytes, path, dh, load = null) => {
      const d = bytes || load ? dh || sig(bytes) : undefined;
      m.set(k, { meta, dh: d, h: hashItem(meta, d), path, type: path && mimeOf(path), getData: load || (async () => bytes) });
    };
    const folders = ctx.getFolders() || [];
    add('folders', folders);
    const recs = await store.list(), plan = songPlan(recs, folders);
    for (const r0 of recs) {
      const r = migrateRecord(r0);
      const { data, ...meta } = r;
      const dir = folderPath(folders, r.folder);
      add('p:' + r.id, meta, null, data ? plan ? plan.rec(r) : 'Bibliothek/' + (dir ? dir + '/' : '') + safeName(r.file || r.name) : undefined, data ? data.sig : undefined, data ? async () => new Uint8Array(((await store.get('scores', r.id)) || { data: new ArrayBuffer(0) }).data) : null);
    }
    for (const [id, sc] of docCache) {
      if (blankDoc(sc)) continue;
      const json = canon(sc);
      add('d:' + id, null, enc.encode(JSON.stringify(projectObj(sc, ctx.appVersion), null, 1)), plan ? plan.put(`${plan.doc(id, sc)}/${safeName(plainName(sc.title), 60)} (Notensatz).cantoro.json`) : `Notensatz/${safeName(sc.title, 60)} [${id}].cantoro.json`, sig(enc.encode(json)));
    }
    if (docsIndex) {
      const keep = (id) => docCache.has(id) ? !blankDoc(docCache.get(id)) : !!(docsIndex.meta && docsIndex.meta[id] && docsIndex.meta[id].ref);
      const order = (docsIndex.order || []).filter(keep), meta = {};
      for (const id of order) if (docsIndex.meta && docsIndex.meta[id]) meta[id] = docsIndex.meta[id];
      add('tabs', { order, meta, closed: docsIndex.closed || [] });
    }
    for (const r0 of await store.all('recordings')) {
      const r = migrateRecording(r0);
      if (r.kind === 'audio' && r.blob) {
        const { blob, ...meta } = r;
        let c = recSig.get(r.id), bytes = null;
        if (!c || c[0] !== blob.size) { bytes = new Uint8Array(await blob.arrayBuffer()); c = [blob.size, sig(bytes)]; recSig.set(r.id, c); }
        const ext = AUDIO_EXT[(r.mime || '').split(';')[0]] || 'webm';
        const it = { meta, dh: c[1], h: hashItem(meta, c[1]), path: plan && plan.sound(r.id) ? plan.put(`${plan.sound(r.id)}/${safeName(r.name)}.${ext}`) : `Aufnahmen/${safeName(r.name)} [${r.id}].${ext}`, type: r.mime || 'audio/webm', getData: async () => bytes || new Uint8Array(await blob.arrayBuffer()) };
        m.set('r:' + r.id, it);
      } else add('r:' + r.id, r);
    }
    if (ctx.scans()) for (const p of await scanParts(safeName)) {
      if (plan) p.path = plan.scan(p.path);
      if (p.text != null) add(p.key, p.meta, enc.encode(p.text), p.path);
      else m.set(p.key, { meta: p.meta, dh: p.sig, h: hashItem(p.meta, p.sig), path: p.path, type: p.type, getData: async () => new Uint8Array(await p.blob.arrayBuffer()) });
    }
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && syncKey(k)) add('ls:' + k, localStorage.getItem(k)); }
    return m;
  },
  skip: (k) => kindOf(k) === 'scan' && !ctx.scans(),
  async apply(k, R, bytes, l) {
    const kind = kindOf(k), id = k.slice(k.indexOf(':') + 1);
    if (kind === 'folders') ctx.setFolders(Array.isArray(R.meta) ? R.meta : []);
    else if (kind === 'piece') {
      let data = bytes ? bytes.slice().buffer : null;
      if (!data) { const cur = await store.get('scores', id); data = cur ? cur.data : null; }
      await store.put('scores', migrateRecord({ ...R.meta, data }));
    } else if (kind === 'doc') {
      const sc = readProjectObj(JSON.parse(new TextDecoder().decode(bytes)));
      docCache.set(id, sc);
      if (idb) await store.put('docs', { id, sc, updated: Date.now() }); else writeDoc(id);
    } else if (kind === 'tabs') {
      const cur = docsIndex || {};
      const order = (R.meta.order || []).filter((x) => docCache.has(x) || (R.meta.meta && R.meta.meta[x] && R.meta.meta[x].ref));
      const meta = { ...(R.meta.meta || {}) };
      // this device's untouched new tabs stay
      for (const x of cur.order || []) if (!order.includes(x) && docCache.has(x) && blankDoc(docCache.get(x))) { order.push(x); if (cur.meta && cur.meta[x]) meta[x] = cur.meta[x]; }
      // in place: the app holds the same object
      const next = { order, meta, closed: R.meta.closed || [], active: order.includes(cur.active) ? cur.active : order[0] || null };
      if (docsIndex) Object.assign(docsIndex, next); else docsIndex = next;
      writeIndex();
    } else if (kind === 'rec') {
      if (bytes) await store.put('recordings', migrateRecording({ ...R.meta, blob: new Blob([bytes], { type: R.meta.mime || 'audio/webm' }) }));
      else if (R.meta && R.meta.kind === 'audio') { const cur = await store.get('recordings', id); if (cur) await store.put('recordings', migrateRecording({ ...R.meta, blob: cur.blob })); }
      else await store.put('recordings', migrateRecording(R.meta));
    } else if (kind === 'scan') await takePart(k, R.meta, bytes);
    else if (kind === 'ls') localStorage.setItem(id, R.meta);
  },
  async remove(k) {
    const kind = kindOf(k), id = k.slice(k.indexOf(':') + 1);
    if (kind === 'piece') await store.del('scores', id);
    else if (kind === 'doc') docDel(id);
    else if (kind === 'rec') await store.del('recordings', id);
    else if (kind === 'scan') await losePart(k);
    else if (kind === 'ls') localStorage.removeItem(id);
  },
  // lists: entries of both sides are kept
  merge(k, l, R) {
    if (k === 'folders') {
      const out = [...(R.meta || [])];
      for (const f of l.meta || []) if (!out.some((x) => x.id === f.id)) out.push(f);
      return out;
    }
    if (k === 'tabs') {
      const a = l.meta || {}, b = R.meta || {};
      const order = [...new Set([...(b.order || []), ...(a.order || [])])];
      const seen = new Set();
      const closed = [...(a.closed || []), ...(b.closed || [])].filter((c) => { const key = c && (c.id || JSON.stringify(c).slice(0, 200)); if (seen.has(key)) return false; seen.add(key); return true; }).slice(0, 8);
      return { order, meta: { ...(a.meta || {}), ...(b.meta || {}) }, closed };
    }
    return null;
  },
};
