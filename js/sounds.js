// Sound store: the instruments that come with the app (folder sounds/, kept offline in their own
// cache) and SoundFonts of the user (kept on the device in IndexedDB).
import { openFont } from './sf2.js';

export const BUNDLED = ['epiano', 'organ', 'harpsichord', 'strings', 'guitar', 'choir', 'ooh', 'violin', 'cello', 'bass', 'flute', 'oboe', 'clarinet', 'trumpet', 'horn', 'viola', 'contrabass', 'pizz', 'tremstrings', 'harp', 'timpani', 'trombone', 'tuba', 'altosax', 'tenorsax', 'englishhorn', 'bassoon', 'piccolo', 'recorder', 'glocken', 'marimba', 'xylophone', 'accordion', 'mutetrumpet'];
export const DRUMKITS = ['drums', 'drums-brush', 'drums-808'];
const CACHE = 'webpiano-sounds-1';
const NAMES = ['C', 'Cs', 'D', 'Ds', 'E', 'F', 'Fs', 'G', 'Gs', 'A', 'As', 'B'];
export const grandUrl = (m) => `sounds/grand/${NAMES[m % 12]}${Math.floor(m / 12) - 1}.mp3`;
// the same grand piano, struck softer and harder (steps of 16; the single files are step 8)
export const packUrl = (n) => `sounds/grand-${n}.pack`;
export const PACKS = [5, 12, 2, 16];
export const allUrls = () => [...PACKS.map(packUrl), ...[...BUNDLED, ...DRUMKITS].map((id) => `sounds/${id}.snd`), ...Array.from({ length: 30 }, (_, i) => grandUrl(21 + i * 3))];

export async function readPack(n) {
  const b = await soundBytes(packUrl(n)), len = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, len)));
  let at = 4 + len;
  return { rate: h.rate, notes: h.notes.map(([m, l]) => { const d = b.slice(at, at + l); at += l; return [m, d]; }) };
}

// a sound file: from the offline cache, else from the site (and then kept)
export async function soundBytes(url) {
  let c = null;
  try { c = await caches.open(CACHE); const hit = await c.match(url); if (hit) return await hit.arrayBuffer(); } catch (e) { /* no cache here (private mode) */ }
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Klang nicht erreichbar (${res.status})`);
  if (c) { try { await c.put(url, res.clone()); } catch (e) { /* storage full */ } }
  return res.arrayBuffer();
}
export async function offlineState() {
  const all = allUrls();
  try { const c = await caches.open(CACHE); const have = new Set((await c.keys()).map((r) => new URL(r.url).pathname)); return { have: all.filter((u) => have.has(new URL(u, location.href).pathname)).length, all: all.length }; } catch (e) { return { have: 0, all: all.length, off: true }; }
}
export async function keepAll(onProgress) {
  const c = await caches.open(CACHE); const q = allUrls(), n = q.length; let done = 0, bad = 0;
  await Promise.all([0, 1, 2].map(async () => {
    while (q.length) { const u = q.shift(); try { if (!(await c.match(u))) { const r = await fetch(u); if (!r.ok) throw new Error(r.status); await c.put(u, r); } } catch (e) { bad++; } done++; if (onProgress) onProgress(done, n); }
  }));
  return { done: n - bad, all: n };
}

// ---------- SoundFonts of the user ----------
let dbp = null;
const db = () => (dbp = dbp || new Promise((ok, err) => {
  const r = indexedDB.open('cantoro-fonts', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('meta', { keyPath: 'id' }); r.result.createObjectStore('blobs', { keyPath: 'id' }); };
  r.onsuccess = () => ok(r.result); r.onerror = () => { dbp = null; err(r.error); };
}));
const run = async (stores, mode, fn) => { const d = await db(); return new Promise((ok, err) => { const t = d.transaction(stores, mode); const r = fn(t); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => err(t.error || new Error('Speichern nicht möglich')); }); };

export const listFonts = () => run(['meta'], 'readonly', (t) => t.objectStore('meta').getAll()).then((l) => l.sort((a, b) => a.added - b.added));
export async function addFont(file) {
  const f = await openFont(file);
  if (!f.presets.length) throw new Error('In der Datei sind keine Klänge.');
  const id = Date.now().toString(36);
  const all = f.presets.map((p) => ({ i: p.i, name: p.name, bank: p.bank, prog: p.prog }));
  const meta = { id, name: f.name || file.name.replace(/\.sf[23]$/i, ''), file: file.name, size: file.size, added: Date.now(), all, use: all.length <= 8 ? all.map((p) => p.i) : [] };
  try { await run(['meta', 'blobs'], 'readwrite', (t) => { t.objectStore('blobs').put({ id, blob: file }); t.objectStore('meta').put(meta); }); } catch (e) {
    throw new Error(/quota/i.test(`${e && e.name} ${e && e.message}`) ? 'Dafür reicht der Speicherplatz des Browsers nicht.' : `Speichern nicht möglich (${(e && e.message) || e}).`);
  }
  return meta;
}
export const saveFont = (meta) => run(['meta'], 'readwrite', (t) => t.objectStore('meta').put(meta));
export const removeFont = (id) => run(['meta', 'blobs'], 'readwrite', (t) => { t.objectStore('meta').delete(id); t.objectStore('blobs').delete(id); });

const open = new Map();
// zones and sample bytes of a sound id: 'choir' (comes with the app) or 'sf:<font>:<preset>'
export async function soundSource(id) {
  if (!id.startsWith('sf:')) {
    const buf = await soundBytes(`sounds/${id}.snd`), n = new DataView(buf).getUint32(0, true);
    const { zones } = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
    return { zones, bytes: async (s) => buf.slice(4 + n + s.a, 4 + n + s.b) };
  }
  const [, fid, pi] = id.split(':');
  if (!open.has(fid)) {
    const rec = await run(['blobs'], 'readonly', (t) => t.objectStore('blobs').get(fid));
    if (!rec) throw new Error('Dieser SoundFont ist nicht mehr gespeichert.');
    open.set(fid, await openFont(rec.blob));
  }
  const f = open.get(fid), p = f.presets.find((x) => x.i === +pi);
  if (!p) throw new Error('Diesen Klang gibt es im SoundFont nicht.');
  return { zones: f.zones(p), bytes: f.bytes };
}

// which sound a part gets by its name ("Violine 1", "Oboe", "Tenor", "Klavier")
const BY_NAME = [
  [/klavier|piano(?!forte.*chor)|flügel|pno|keyboard/i, 'grand'], [/cembalo|harpsi|clavecin/i, 'harpsichord'], [/akkordeon|accordion|bandoneon/i, 'accordion'], [/orgel|organ|harmonium|continuo/i, 'organ'],
  [/e-?bass|bass ?git|zupfbass|jazz ?bass/i, 'bass'], [/kontrabass|contrabb?ass|contrebasse|double ?bass|violone|^(kb|cb|db)\b/i, 'contrabass'], [/cell[oi]\b|gamb[ea]|^(vc|vlc)\b/i, 'cello'],
  [/streicher|strings|orchester/i, 'strings'], [/viol[ae]\b|bratsche|^(va|vla|br)\b/i, 'viola'], [/violin|geige|fiddle|^(vl|vln|viol)\b/i, 'violin'],
  [/fagott|bassoon|basson\b|^(fg|fag|bsn)\b/i, 'bassoon'], [/englischhorn|english horn|corno inglese|cor anglais|^eh\b/i, 'englishhorn'], [/obo[ei]|hautbois|^ob\b/i, 'oboe'], [/tenor-?sax|bariton-?sax|baritone sax/i, 'tenorsax'], [/sax/i, 'altosax'],
  [/klarinette|clarinet|^(kl|cl|klar)\b/i, 'clarinet'], [/pi[ck]{1,2}olo|ottavino|^picc?\b/i, 'piccolo'], [/blockflöte|recorder/i, 'recorder'], [/flöte|flute|flût|flaut[oi]|^fl\b/i, 'flute'],
  [/posaune|trombon[ei]?|^(pos|trb|tbn)\b/i, 'trombone'], [/tromp|trumpet|tromb[ae]\b|clarino|kornett|cornet|flügelhorn|^(trp|tpt|tr)\b/i, 'trumpet'], [/tuba|sousaphon|ophikle/i, 'tuba'], [/horn|corn[oi]\b|euphon|^(hr|hn|cor)\b/i, 'horn'],
  [/pauke|timpan|^(pk|timp)\b/i, 'timpani'], [/harfe|harp|\barpa/i, 'harp'], [/git|guit|ukulele|mandol|laute|banjo/i, 'guitar'], [/glockenspiel|celesta/i, 'glocken'], [/xylo/i, 'xylophone'], [/marimba/i, 'marimba'], [/vibra|glocken/i, 'vibes'],
  [/sopran|soprano|mezzo|\balt|alto|tenor|bariton|\bbass|basso|gesang|stimme|voice|vocal|chor|choir|solo|frauen|männer|kinder|^[satb]\s?\d?$/i, 'choir'],
];
export const soundFor = (name) => { const n = String(name || '').trim(); if (/^stimme\s*\d*$/i.test(n)) return null; if (/e-?piano|rhodes/i.test(n)) return 'epiano'; if (/flügelhorn/i.test(n)) return 'trumpet'; const h = BY_NAME.find(([re]) => re.test(n)); return h ? h[1] : null; };
