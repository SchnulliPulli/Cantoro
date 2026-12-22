// Version history of a piece in the notation editor: snapshots on this device (own IndexedDB, compressed),
// thinned out with age; comparing two states bar by bar.
import { DIV, VKEY, evLen, layout } from './editor.js';

let dbp = null;
const db = () => dbp || (dbp = new Promise((res, rej) => {
  const r = indexedDB.open('cantoro-versions', 1);
  r.onupgradeneeded = () => { const s = r.result.createObjectStore('versions', { keyPath: 'id' }); s.createIndex('doc', 'doc'); s.createIndex('piece', 'piece'); };
  r.onsuccess = () => res(r.result);
  r.onerror = () => { dbp = null; rej(r.error); };
}));
const run = async (mode, fn) => {
  const d = await db();
  return new Promise((res, rej) => { const t = d.transaction('versions', mode), r = fn(t.objectStore('versions')); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); });
};
const pack = async (s) => (typeof CompressionStream === 'undefined' ? s : new Uint8Array(await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()));
const unpack = async (d) => (typeof d === 'string' ? d : new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) ^ s.charCodeAt(i)) | 0; return h.toString(36) + s.length; };
const hasNotes = (sc) => sc.parts.some((p) => p.staves.some((s) => VKEY.some((k) => (s[k] || []).some((e) => !e.rest))));

// ref: { doc, piece } – a piece keeps its history when it is opened in another tab later
export async function list({ doc, piece }) {
  const a = await run('readonly', (s) => s.index('doc').getAll(doc));
  const b = piece ? await run('readonly', (s) => s.index('piece').getAll(piece)) : [];
  const m = new Map(); [...a, ...b].forEach((v) => m.set(v.id, v));
  return [...m.values()].sort((x, y) => y.at - x.at);
}
let chain = Promise.resolve();
// kind: 'auto' | 'saved' (library) | 'named' | 'before' (before restoring)
export function save(ref, sc, kind = 'auto', name = '') {
  const s = JSON.stringify(sc);
  const info = { bars: layout(sc).nMeas, notes: sc.parts.reduce((n, p) => n + p.staves.reduce((k, st) => k + VKEY.reduce((q, v) => q + (st[v] || []).filter((e) => !e.rest && !e.gr).length, 0), 0), 0), title: sc.title || '' };
  const job = async () => {
    if (!hasNotes(sc) && kind === 'auto') return null;
    const old = await list(ref), h = hash(JSON.stringify({ ...sc, v: undefined }, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).filter(([, y]) => y != null && y !== false && y !== 0).sort(([p], [q]) => (p < q ? -1 : 1))) : x)));
    if (old[0] && old[0].h === h) { // nothing changed: at most the label
      if (kind === 'named' || (kind === 'saved' && old[0].kind === 'auto')) { old[0].kind = kind; if (name) old[0].name = name; await run('readwrite', (st) => st.put(old[0])); }
      return old[0];
    }
    const v = { id: 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), doc: ref.doc, piece: ref.piece || '', at: Date.now(), kind, name, h, ...info, data: await pack(s) };
    await run('readwrite', (st) => st.put(v));
    const gone = thin([v, ...old]);
    if (gone.length) await run('readwrite', (st) => gone.forEach((x) => st.delete(x.id)));
    return v;
  };
  const p = chain.then(job);
  chain = p.catch(() => {});
  return p;
}
// everything of the last two hours, then one per hour (a day), one per day (two months), one per month; named ones stay
export function thin(all, now = Date.now()) {
  const seen = new Set(), gone = [];
  let n = 0;
  for (const v of all) {
    if (v.kind === 'named') continue;
    const age = now - v.at, d = new Date(v.at);
    const slot = age < 72e5 ? v.id : age < 864e5 ? 'h' + Math.floor(v.at / 36e5) : age < 60 * 864e5 ? `d${d.getFullYear()}-${d.getMonth()}-${d.getDate()}` : `m${d.getFullYear()}-${d.getMonth()}`;
    if (seen.has(slot) || n >= 120) gone.push(v); else { seen.add(slot); n++; }
  }
  return gone;
}
export const read = async (v) => JSON.parse(await unpack(v.data));
export const remove = (id) => run('readwrite', (s) => s.delete(id));
export async function rename(id, name) { const v = await run('readonly', (s) => s.get(id)); if (!v) return; v.name = name; v.kind = name ? 'named' : 'auto'; await run('readwrite', (s) => s.put(v)); }

// ---------- comparing ----------
function bars(sc) {
  const L = layout(sc), n = L.nMeas;
  const out = Array.from({ length: n }, (_, m) => ({ m, sig: '', st: new Map() }));
  L.staves.forEach(({ s }, gi) => VKEY.forEach((k, v) => {
    let t = 0;
    (s[k] || []).forEach((e, i) => {
      const m = Math.min(n - 1, L.measAt(t)), key = gi + ':' + v, b = out[m];
      if (!b) return;
      if (!b.st.has(key)) b.st.set(key, []);
      const { sl, ...c } = e; void sl;
      b.st.get(key).push({ i, o: t - L.mStart[m], s: JSON.stringify(c.rest ? { ...c, n: [] } : { ...c, n: c.n.map((x) => [x.m, x.p || 0]) }) });
      t += evLen(e);
    });
  }));
  out.forEach((b) => { b.sig = JSON.stringify([...b.st].map(([k, l]) => [k, l.map((x) => x.s)])) + JSON.stringify((sc.meas || {})[b.m] || {}); });
  return out;
}
// -> { changed: [[mOld, mNew]], added: [mNew], removed: [mOld], marksA, marksB, meta: [text], spots: [[mOld, mNew]] }
export function compare(a, b) {
  const A = bars(a), B = bars(b), n = A.length, m = B.length;
  const W = m + 1, T = new Uint16Array((n + 1) * W);
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) T[i * W + j] = A[i].sig === B[j].sig ? T[(i + 1) * W + j + 1] + 1 : Math.max(T[(i + 1) * W + j], T[i * W + j + 1]);
  const changed = [], added = [], removed = [], spots = [];
  let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && A[i].sig === B[j].sig) { i++; j++; continue; }
    const i0 = i, j0 = j;
    while (i < n && (j >= m || T[(i + 1) * W + j] >= T[i * W + j + 1]) && !(j < m && A[i].sig === B[j].sig)) i++;
    while (j < m && !(i < n && A[i].sig === B[j].sig) && (i >= n || T[i * W + j + 1] === T[i * W + j])) j++;
    if (i === i0 && j === j0) { if (i < n) i++; if (j < m) j++; }
    const k = Math.min(i - i0, j - j0);
    for (let x = 0; x < k; x++) changed.push([i0 + x, j0 + x]);
    for (let x = i0 + k; x < i; x++) removed.push(x);
    for (let x = j0 + k; x < j; x++) added.push(x);
    spots.push([i0, j0]);
  }
  const marksA = [], marksB = [], RED = '#d23b3b', GREEN = '#128a4a';
  const mark = (list, bar, color, keep = () => false) => bar.st.forEach((l, key) => { const [gi, v] = key.split(':').map(Number); l.forEach((x) => { if (!keep(key, x)) list.push({ gi, ei: x.i, v, color }); }); });
  const same = (bar) => (key, x) => (bar.st.get(key) || []).some((y) => y.o === x.o && y.s === x.s);
  changed.forEach(([x, y]) => { mark(marksA, A[x], RED, same(B[y])); mark(marksB, B[y], GREEN, same(A[x])); });
  removed.forEach((x) => mark(marksA, A[x], RED));
  added.forEach((y) => mark(marksB, B[y], GREEN));
  const meta = [];
  const F = [['title', 'Titel'], ['composer', 'Komponist'], ['fifths', 'Tonart'], ['mode', 'Dur/Moll'], ['tempo', 'Tempo'], ['beats', 'Taktart'], ['beatType', 'Taktart'], ['pickup', 'Auftakt'], ['swing', 'Swing'], ['layout', 'Seitenlayout']];
  F.forEach(([k, nm]) => { if (JSON.stringify(a[k] || '') !== JSON.stringify(b[k] || '') && !meta.includes(nm)) meta.push(nm); });
  const parts = (s) => s.parts.map((p) => `${p.name}/${p.staves.length}`).join('|');
  if (parts(a) !== parts(b)) meta.push('Instrumente');
  return { changed, added, removed, marksA, marksB, meta, spots, pickup: [!!a.pickup, !!b.pickup] };
}

// bars m0..m1 (0-based, inclusive) as a score of its own, with the clef, key, time and tempo in force there
export function crop(sc, m0, m1, marks = []) {
  const L = layout(sc);
  m0 = Math.max(0, m0); m1 = Math.min(L.nMeas - 1, m1);
  const from = L.mStart[m0], to = L.mStart[m1] + L.mLen[m1];
  const c = { ...sc, parts: [], meas: {}, title: sc.title };
  const outM = [];
  let gi = 0;
  c.parts = sc.parts.map((p) => ({ ...p, staves: p.staves.map((s) => {
    const o = { ...s }; let clef = s.clef;
    VKEY.forEach((k, v) => {
      if (!s[k]) return;
      let t = 0; const list = [];
      s[k].forEach((e, i) => {
        if (e.clef && t < from && !v) clef = e.clef;
        if (t >= from && t < to) { marks.forEach((x) => { if (x.gi === gi && x.v === v && x.ei === i) outM.push({ ...x, ei: list.length }); }); list.push(e); }
        t += evLen(e);
      });
      if (list.length || !v) o[k] = list; else delete o[k];
    });
    o.clef = clef;
    gi++;
    return o;
  }) }));
  if (m0 > 0) {
    delete c.pickup; delete c.tempoText;
    if (L.mTime[m0]) [c.beats, c.beatType] = L.mTime[m0];
    if (L.mKey[m0] != null) c.fifths = L.mKey[m0];
    for (let m = 1; m <= m0; m++) if (sc.meas && sc.meas[m] && sc.meas[m].tempo) c.tempo = sc.meas[m].tempo;
  }
  Object.entries(sc.meas || {}).forEach(([m, a]) => { if (+m >= m0 && +m <= m1) c.meas[m - m0] = { ...a }; });
  if (m0 > 0 && c.meas[0]) { delete c.meas[0].time; delete c.meas[0].key; delete c.meas[0].tempo; }
  return { sc: c, marks: outM };
}
void DIV;
