// Cantoro: nimmt berichtigte Takte für das Training der Erkennung an (Cloudflare Worker, kostenloser Tarif).
//
// Nötig sind im Worker unter „Einstellungen → Bindungen“ bzw. „Variablen und Geheimnisse“:
//   PAARE       KV-Namespace, in dem alles liegt
//   SCHLUESSEL  Geheimnis (Secret), ein langes Passwort. Nur damit lassen sich die Daten abholen und löschen.
// Nur für den Knopf „Mit Google anmelden“ (Abgleich über Google Drive):
//   GOOGLE_ID          Client-ID von Google
//   GOOGLE_GEHEIMNIS   Geheimnis (Secret), der Clientschlüssel von Google
//
// Hochladen darf jeder ohne Anmeldung, aber nur in genau einer Form: kleine Notenausschnitte als PNG und dazu Zahlen und
// kurze Kürzel. Alles andere wird abgelehnt. Es wird nichts so gespeichert, wie es ankommt: Die Angaben werden Feld für Feld
// neu aufgebaut, vom PNG bleiben nur die reinen Bilddaten. IP-Adressen werden nicht gespeichert.

const HERKUNFT = ['https://cantoro.de']; // nur von hier nimmt der Browser Antworten an
const MAX_BYTE = 3_000_000, MAX_PAARE = 40, MAX_BILD = 400_000, MAX_SEITE = 6000, JE_MINUTE = 20;

const kopf = (herkunft) => ({ 'Access-Control-Allow-Origin': HERKUNFT.includes(herkunft) ? herkunft : HERKUNFT[0], Vary: 'Origin', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' });
const antwort = (o, status, herkunft) => new Response(JSON.stringify(o), { status, headers: { ...kopf(herkunft), 'Content-Type': 'application/json; charset=utf-8', 'Content-Security-Policy': "default-src 'none'" } });

// ----- prüfen -----
class Falsch extends Error {}
const muss = (ok, was) => { if (!ok) throw new Falsch(was); };
const zahl = (v, a, b, was) => { muss(typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b, was); return Math.round(v * 1000) / 1000; };
const eins = (v, l, was) => { muss(l.includes(v), was); return v; };
const WERTE = ['w', 'h', 'q', 'e', 's', 't', 'x'], SCHLUESSELNAMEN = ['G', 'G8', 'G8a', 'F', 'F8', 'C1', 'C2', 'C3', 'C4', 'C5', 'P'];

function note(e) {
  muss(e && typeof e === 'object' && !Array.isArray(e), 'note'); const o = { d: eins(e.d, WERTE, 'd') };
  if (e.dots) o.dots = zahl(e.dots, 1, 3, 'dots');
  if (e.tup) o.tup = e.tup === true ? true : Array.isArray(e.tup) ? e.tup.slice(0, 2).map((n) => zahl(n, 1, 32, 'tup')) : zahl(e.tup, 1, 32, 'tup');
  for (const k of ['gr', 'tie']) if (e[k]) o[k] = 1;
  if (e.x != null) o.x = zahl(e.x, -2000, MAX_SEITE, 'x');
  if (e.rest) o.rest = 1; else { muss(Array.isArray(e.n) && e.n.length <= 12, 'n'); o.n = e.n.map((n) => { muss(Array.isArray(n) && n.length >= 2, 'ton'); return [zahl(n[0], 0, 127, 'ton'), zahl(n[1], -20, 90, 'stufe')]; }); }
  return o;
}
const stimmen = (l, was) => { muss(Array.isArray(l) && l.length <= 8, was); return l.map((v) => { muss(Array.isArray(v) && v.length <= 200, was); return v.map(note); }); };
const strecke = (l, was) => { muss(Array.isArray(l) && l.length === 2, was); return l.map((v) => zahl(v, -MAX_SEITE, MAX_SEITE, was)); };

const TAFEL = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const pruefsumme = (b, von, bis) => { let c = 0xffffffff; for (let i = von; i < bis; i++) c = TAFEL[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
/** ein PNG nur aus Kopf, Palette und Bilddaten; Texte, Anhänge und alles nach dem Ende fallen weg */
export function reinesPng(b) {
  const zeichen = [137, 80, 78, 71, 13, 10, 26, 10]; muss(b.length > 57 && b.length <= MAX_BILD && zeichen.every((v, i) => b[i] === v), 'kein PNG');
  const D = new DataView(b.buffer, b.byteOffset, b.byteLength), teile = [b.subarray(0, 8)]; let p = 8, w = 0, h = 0, daten = false, ende = false;
  while (p + 12 <= b.length && !ende) {
    const n = D.getUint32(p), bis = p + 12 + n, art = String.fromCharCode(b[p + 4], b[p + 5], b[p + 6], b[p + 7]); muss(n <= b.length && bis <= b.length, 'PNG abgeschnitten');
    if (p === 8) { muss(art === 'IHDR' && n === 13, 'PNG-Kopf'); w = D.getUint32(16); h = D.getUint32(20); muss(w > 0 && h > 0 && w <= MAX_SEITE && h <= MAX_SEITE && w * h <= 12_000_000, 'PNG-Größe'); }
    if (['IHDR', 'PLTE', 'tRNS', 'IDAT', 'IEND'].includes(art)) { muss(pruefsumme(b, p + 4, p + 8 + n) === D.getUint32(p + 8 + n), 'PNG-Prüfsumme'); teile.push(b.subarray(p, bis)); }
    if (art === 'IDAT') daten = true; if (art === 'IEND') ende = true; p = bis;
  }
  muss(daten && ende, 'PNG unvollständig'); const o = new Uint8Array(teile.reduce((a, t) => a + t.length, 0)); let q = 0; for (const t of teile) { o.set(t, q); q += t.length; } return { b: o, w, h };
}
const aus64 = (s) => { muss(typeof s === 'string' && s.length <= MAX_BILD * 1.4 && /^[A-Za-z0-9+/]+={0,2}$/.test(s), 'Bild'); let t; try { t = atob(s); } catch (e) { throw new Falsch('Bild'); } return Uint8Array.from(t, (c) => c.charCodeAt(0)); };
const in64 = (b) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };

/** aus dem, was ankommt, wird ein neues, geprüftes Paar */
export function paar(r) {
  muss(r && typeof r === 'object', 'Paar'); muss(typeof r.id === 'string' && /^[a-f0-9]{24}$/.test(r.id), 'id'); const png = reinesPng(aus64(r.png));
  return { id: r.id, at: zahl(r.at, 1.6e12, 4e12, 'at'), how: eins(r.how, ['fix', 'ok'], 'how'), ...(r.by != null ? { by: eins(r.by, ['ki'], 'by') } : {}), ...(r.hand ? { hand: 1 } : {}), w: png.w, h: png.h, bar: strecke(r.bar, 'bar'), staff: strecke(r.staff, 'staff'), clef: eins(r.clef, SCHLUESSELNAMEN, 'clef'), fifths: zahl(r.fifths, -7, 7, 'fifths'),
    beats: zahl(r.beats, 1, 64, 'beats'), beatType: zahl(r.beatType, 1, 64, 'beatType'), len: zahl(r.len, 0, 5000, 'len'), ev: stimmen(r.ev, 'ev'), old: r.old ? stimmen(r.old, 'old') : null, png: in64(png.b) };
}

// ----- Bremse: so viele Pakete je Minute und Anschluss, nur im Arbeitsspeicher -----
const zuletzt = new Map();
function zuViel(ip) { const t = Date.now(), l = (zuletzt.get(ip) || []).filter((x) => t - x < 60_000); l.push(t); zuletzt.set(ip, l); if (zuletzt.size > 2000) zuletzt.clear(); return l.length > JE_MINUTE; }
async function darf(req, env) {
  const a = (req.headers.get('Authorization') || '').replace(/^Bearer /, ''); if (!env.SCHLUESSEL || env.SCHLUESSEL.length < 16) return false;
  const h = async (s) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))), [x, y] = [await h(a), await h(env.SCHLUESSEL)]; let d = 0; for (let i = 0; i < 32; i++) d |= x[i] ^ y[i]; return d === 0;
}

// ----- Noten suchen: IMSLP erlaubt anderen Seiten keine Abfrage aus dem Browser, darum fragt der Worker -----
// Nur Suche und Liste der Ausgaben. Die Noten selbst lädt jeder auf imslp.org, wo die Bedingungen zu bestätigen sind.
const IMSLP = 'https://imslp.org/api.php';
const klar = (s) => s.replace(/<[^>]*>/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Math.min(+n, 0x10ffff))).replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
async function imslp(p, sekunden) {
  const u = new URL(IMSLP); for (const [k, v] of Object.entries({ ...p, format: 'json' })) u.searchParams.set(k, v);
  const r = await fetch(u, { headers: { 'User-Agent': 'Cantoro-Notensuche/1.0', Accept: 'application/json' }, cf: { cacheEverything: true, cacheTtl: sekunden } }); if (!r.ok) throw new Error('IMSLP ' + r.status); return r.json();
}
/** aus der Seite eines Werks die Noten zum Laden: Überschrift, Name, Größe, Seiten, Nummer */
export function ausgaben(html) {
  const l = []; let kopf = [], noten = false;
  for (const m of html.matchAll(/<h([2-6])[^>]*>([\s\S]*?)<\/h\1>|Special:ImagefromIndex\/(\d+)"([\s\S]*?)<\/b>([\s\S]*?)<\/p>/g)) {
    if (m[1]) { const t = klar(m[2]), h = +m[1]; kopf = kopf.filter((q) => q.h < h); kopf.push({ h, t }); if (/^Sheet Music$/i.test(t)) noten = true; else if (/^(Performances|General Information)$/i.test(t)) noten = false; continue; }
    const info = klar(m[5]), g = /([\d.]+) ?MB/.exec(info), s = /(\d+) ?pp?\./.exec(info), datei = /title="File:([^"]+)"/.exec(m[5]); if (!s || (datei && !/\.pdf$/i.test(klar(datei[1])))) continue;
    l.push({ nr: +m[3], name: klar(m[4].replace(/^[^>]*>/, '')).slice(0, 160), mb: g ? +g[1] : 0, seiten: +s[1], teil: kopf.filter((q) => !/^Sheet Music$/i.test(q.t)).map((q) => q.t).join(' · ').slice(0, 160) }); if (l.length >= 300) break;
  }
  return l;
}

// ----- Google Drive: Anmelden mit einem Knopf. Google verlangt dafür den Clientschlüssel, der nicht in die öffentliche App darf. -----
// Der Worker setzt ihn nur ein und reicht die Antwort weiter. Er speichert und protokolliert nichts; die Noten laufen nie über ihn.
const googleDa = (env) => !!(env.GOOGLE_ID && env.GOOGLE_GEHEIMNIS);
async function google(j, env, von) {
  const text = (v, l, was) => { muss(typeof v === 'string' && v.length > 0 && v.length <= l, was); return v; }, p = new URLSearchParams({ client_id: env.GOOGLE_ID.trim(), client_secret: env.GOOGLE_GEHEIMNIS.trim() });
  muss(j && typeof j === 'object', 'Form');
  if (j.code) { p.set('grant_type', 'authorization_code'); p.set('code', text(j.code, 2000, 'code')); p.set('code_verifier', text(j.verifier, 128, 'verifier')); p.set('redirect_uri', von + '/'); }
  else { p.set('grant_type', 'refresh_token'); p.set('refresh_token', text(j.refresh, 2000, 'refresh')); }
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: p }), a = await r.json().catch(() => ({}));
  if (r.ok && a.access_token) return antwort({ access_token: a.access_token, expires_in: a.expires_in, ...(a.refresh_token ? { refresh_token: a.refresh_token } : {}) }, 200, von);
  return antwort({ error: String(a.error || 'fehler').slice(0, 60), error_description: String(a.error_description || '').slice(0, 200) }, r.status >= 500 || r.status === 429 ? 503 : 400, von);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), von = req.headers.get('Origin') || '';
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...kopf(von), 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' } });
    try {
      if (url.pathname === '/paare' && req.method === 'POST') {
        if (!HERKUNFT.includes(von)) return antwort({ fehler: 'Herkunft' }, 403, von);
        if (zuViel(req.headers.get('CF-Connecting-IP') || '')) return antwort({ fehler: 'zu viel auf einmal' }, 429, von);
        if (+(req.headers.get('Content-Length') || 0) > MAX_BYTE) return antwort({ fehler: 'zu groß' }, 413, von);
        const text = await req.text(); if (text.length > MAX_BYTE) return antwort({ fehler: 'zu groß' }, 413, von);
        let j; try { j = JSON.parse(text); } catch (e) { throw new Falsch('kein JSON'); }
        muss(j && j.format === 'cantoro-paare' && j.v === 1 && Array.isArray(j.paare) && j.paare.length > 0 && j.paare.length <= MAX_PAARE, 'Form');
        const gut = [], schlecht = []; j.paare.forEach((r, i) => { try { gut.push(paar(r)); } catch (e) { if (!(e instanceof Falsch)) throw e; schlecht.push(i); } });
        if (gut.length) await env.PAARE.put(`p/${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}`, JSON.stringify({ format: 'cantoro-paare', v: 1, paare: gut }), { metadata: { n: gut.length } });
        return antwort({ ok: gut.length, abgelehnt: schlecht }, 200, von);
      }
      if (url.pathname === '/noten' || url.pathname === '/noten/werk') {
        if (req.method !== 'GET' || !HERKUNFT.includes(von)) return antwort({ fehler: 'Herkunft' }, 403, von);
        if (zuViel('n' + (req.headers.get('CF-Connecting-IP') || ''))) return antwort({ fehler: 'zu viel auf einmal' }, 429, von);
        const q = (url.searchParams.get('q') || '').trim(); muss(q.length > 0 && q.length <= 200, 'Suchwort');
        if (url.pathname === '/noten') { const j = await imslp({ action: 'query', list: 'search', srsearch: q, srnamespace: '0', srlimit: '50' }, 86400); return antwort({ werke: ((j.query && j.query.search) || []).filter((w) => !/^#(REDIRECT|WEITERLEITUNG)/i.test(klar(String(w.snippet || '')))).map((w) => String(w.title).slice(0, 250)) }, 200, von); }
        const j = await imslp({ action: 'parse', page: q, prop: 'text', redirects: '1' }, 86400); return antwort({ ausgaben: ausgaben(String((j.parse && j.parse.text && j.parse.text['*']) || '')) }, 200, von);
      }
      if (url.pathname === '/google' || url.pathname === '/google/token') {
        if (!HERKUNFT.includes(von)) return antwort({ fehler: 'Herkunft' }, 403, von);
        if (zuViel('g' + (req.headers.get('CF-Connecting-IP') || ''))) return antwort({ fehler: 'zu viel auf einmal' }, 429, von);
        if (url.pathname === '/google' && req.method === 'GET') return antwort({ id: googleDa(env) ? env.GOOGLE_ID.trim() : '' }, 200, von);
        if (url.pathname === '/google/token' && req.method === 'POST') {
          if (!googleDa(env)) return antwort({ fehler: 'nicht eingerichtet' }, 404, von);
          const text = await req.text(); muss(text.length <= 6000, 'zu groß'); let j; try { j = JSON.parse(text); } catch (e) { throw new Falsch('kein JSON'); } return await google(j, env, von);
        }
      }
      if (url.pathname.startsWith('/holen')) { // nur für training/holen.py
        if (!(await darf(req, env))) return antwort({ fehler: 'Schlüssel' }, 401, von); const k = decodeURIComponent(url.pathname.slice('/holen/'.length));
        if (req.method === 'GET' && !k) { const l = await env.PAARE.list({ prefix: 'p/', cursor: url.searchParams.get('ab') || undefined }); return antwort({ pakete: l.keys.map((q) => ({ name: q.name, n: (q.metadata || {}).n || 0 })), weiter: l.list_complete ? null : l.cursor }, 200, von); }
        muss(/^p\/\d{4}-\d\d-\d\d\/[a-f0-9-]{36}$/.test(k), 'Name');
        if (req.method === 'DELETE') { await env.PAARE.delete(k); return antwort({ ok: 1 }, 200, von); }
        if (req.method === 'GET') { const t = await env.PAARE.get(k); return t == null ? antwort({ fehler: 'nicht da' }, 404, von) : new Response(t, { headers: { ...kopf(von), 'Content-Type': 'application/json; charset=utf-8', 'Content-Disposition': 'attachment' } }); }
      }
      if (url.pathname === '/' && req.method === 'GET') return antwort({ cantoro: 'bereit', speicher: !!env.PAARE, schluessel: !!env.SCHLUESSEL && env.SCHLUESSEL.length >= 16, google: googleDa(env), ki: true, hand: true }, 200, von);
      return antwort({ fehler: 'gibt es nicht' }, 404, von);
    } catch (e) {
      if (e instanceof Falsch) return antwort({ fehler: e.message }, 400, von);
      console.error(e); return antwort({ fehler: 'gerade nicht möglich' }, 503, von); // z. B. Tagesgrenze erreicht: Die App versucht es später noch einmal
    }
  },
};
