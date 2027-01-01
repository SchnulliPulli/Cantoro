// Scans under way are kept on the device page by page (own IndexedDB): the files, the order of the pages and what was
// read so far. After a crash or a closed tab reading goes on with the next page. Also the pictures of finished scans,
// so that the check can show the sheet later on.
import { staveAt } from './omrnet.js';
let dbp = null;
const db = () => dbp || (dbp = new Promise((ok, no) => {
  const r = indexedDB.open('cantoro-scan', 3);
  r.onupgradeneeded = () => ['jobs', 'files', 'pages', 'pics', 'scans', 'lern'].forEach((n) => { if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n, { keyPath: 'id' }); });
  r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); dbp = null; }; ok(r.result); };
  r.onerror = () => { dbp = null; no(r.error); };
}));
const run = async (names, mode, fn) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction(names, mode), r = fn(...names.map((n) => t.objectStore(n))); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error); }); };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7), KEEP = 3, PICS = 8, OLD = 21 * 864e5;

// ----- a page that was read, without everything that is only needed while reading: every sign holds on to the maps
// of the network (dozens of megabytes a page), and the picture is kept compressed -----
export function pack(x, seen = new Map()) {
  if (typeof x === 'function') return undefined;
  if (!x || typeof x !== 'object' || ArrayBuffer.isView(x) || x instanceof Blob) return x;
  const o = seen.get(x); if (o) return o;
  const n = Array.isArray(x) ? new Array(x.length) : {}; seen.set(x, n);
  for (const k of Object.keys(x)) { const v = x[k]; if (typeof v !== 'function') n[k] = pack(v, seen); }
  return n;
}
export const unpack = (r) => { (r.staves || []).forEach((st) => { if (st.pts && !st.topAt) staveAt(st); }); return r; };
export async function picture({ gray, w, h, blob }) {
  if (blob) return { w, h, blob };
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), d = g.createImageData(w, h), q = new Uint32Array(d.data.buffer);
  for (let i = 0; i < gray.length; i++) q[i] = 0xff000000 | (gray[i] * 0x010101);
  g.putImageData(d, 0, 0); const b = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.85)); c.width = c.height = 0; return b ? { w, h, blob: b } : { w, h, gray };
}

// ----- scans under way -----
// job: { id, at, title, busy: page that is being read, soft: a crash happened, pages: [{ key, file, page, photo, quad, half, turn, blur, thumb, done }] }
export const newJob = () => ({ id: uid(), at: Date.now(), title: '', pages: [], files: new Map() });
const saved = new WeakMap(); // blob -> id in this database
export async function saveJob(job, pages, title) {
  const files = [], P = [];
  for (const p of pages) {
    if (!p.from) return false; if (!p.key) p.key = job.id + ':' + uid();
    let f = saved.get(p.from.blob); if (!f || !f.startsWith(job.id)) { f = job.id + ':' + uid(); saved.set(p.from.blob, f); files.push({ id: f, blob: p.from.blob }); }
    if (p.thumb && p.small !== p.thumb) { p.small = p.thumb; p.tb = await new Promise((ok) => p.thumb.toBlob(ok, 'image/jpeg', 0.8)); }
    P.push({ thumb: p.tb || null, key: p.key, file: f, page: p.from.page ?? null, photo: p.photo, quad: p.quad, half: p.half, turn: p.turn, blur: !!p.blur, skip: !!p.skip, done: !!p.res });
  }
  await run(['files', 'jobs'], 'readwrite', (F, J) => { files.forEach((f) => F.put(f)); J.put({ id: job.id, at: Date.now(), title, busy: job.busy || null, soft: !!job.soft, live: job.live || null, plain: !!job.plain, src: job.src || '', pages: P }); });
  return true;
}
export const savePage = (p) => run(['pages'], 'readwrite', (S) => { S.put({ id: p.key, res: p.res }); });
export async function dropJob(id) {
  const R = IDBKeyRange.bound(id + ':', id + ':\uffff'); await run(['jobs', 'files', 'pages'], 'readwrite', (J, F, P) => { J.delete(id); F.delete(R); P.delete(R); });
}
export async function openJobs(not = null) {
  const L = (await run(['jobs'], 'readonly', (J) => J.getAll())).filter((j) => j.id !== not).sort((a, b) => b.at - a.at), good = L.filter((j, i) => i < KEEP && Date.now() - j.at < OLD && j.pages.length);
  for (const j of L) if (!good.includes(j)) await dropJob(j.id).catch(() => {});
  return good;
}
// the pages of a kept scan: [{ ...page, blob, res }]
export async function loadJob(j) {
  const F = new Map(), out = [];
  for (const p of j.pages) {
    if (!F.has(p.file)) { const f = await run(['files'], 'readonly', (S) => S.get(p.file)); if (f) { F.set(p.file, f.blob); saved.set(f.blob, p.file); } }
    const r = p.done ? await run(['pages'], 'readonly', (S) => S.get(p.key)) : null; if (F.has(p.file)) out.push({ ...p, blob: F.get(p.file), res: r ? r.res : null });
  }
  return out;
}

// ----- the sheets of finished scans -----
export async function savePics(id, imgs) {
  await run(['pics'], 'readwrite', (S) => { S.put({ id, at: Date.now(), imgs }); });
  // pictures of a scan on the list of scans stay until it is deleted there; of older ones the last few
  const own = new Set(await run(['scans'], 'readonly', (S) => S.getAllKeys())), L = (await run(['pics'], 'readonly', (S) => S.getAll())).filter((q) => !own.has(q.id)); L.sort((a, b) => b.at - a.at); if (L.length > PICS) await run(['pics'], 'readwrite', (S) => { L.slice(PICS).forEach((q) => S.delete(q.id)); });
}
export const loadPics = (id) => run(['pics'], 'readonly', (S) => S.get(id)).then((q) => (q ? q.imgs : null));

// scans that were opened as a piece, with the original files, kept until they are deleted by hand:
// { id: as in score.scan.id, at, title, pages, size, thumb, files: [Blob], first: score right after the scan, now: the last known state, scan: its bars }
const tell = () => { try { window.dispatchEvent(new CustomEvent('cantoro-data', { detail: { store: 'scans' } })); } catch (e) { /* in a worker */ } };
export const putScan = (r) => run(['scans'], 'readwrite', (S) => { S.put(r); }).then(tell);
export const getScan = (id) => run(['scans'], 'readonly', (S) => S.get(id));
export const allScans = () => run(['scans'], 'readonly', (S) => S.getAll()).then((l) => l.filter((r) => r.now).sort((a, b) => b.at - a.at)); // without "now" it is still on its way from another device
const wipe = (id) => run(['scans', 'pics'], 'readwrite', (S, P) => { S.delete(id); P.delete(id); });
export const dropScan = (id) => wipe(id).then(tell);

// ----- scans as files, for the folder, the ZIP and the sync between devices (js/data.js): one description, the original
// files and the pages. Files of a scan never change, so size, beginning and end are enough to tell them apart -----
const sum = (u8, h = 0x811c9dc5) => { for (let i = 0; i < u8.length; i++) { h ^= u8[i]; h = Math.imul(h, 0x01000193); } return h >>> 0; };
export async function blobSig(b) { const a = new Uint8Array(await b.slice(0, 32768).arrayBuffer()), z = new Uint8Array(await b.slice(Math.max(0, b.size - 32768)).arrayBuffer()); return 'b' + b.size + ':' + sum(z, sum(a)).toString(36); }
// The gallery of a phone collects every file that ends like a picture, also from the backup folder and from synchronised
// folders. So pictures get a second ending there: "Seite 01.jpg.scan". The content is the plain picture.
const noPic = (e) => (e === 'pdf' ? e : e + '.scan');
const EXT = { 'application/pdf': 'pdf', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic', 'image/gif': 'gif' }, dirs = new Map(), sigs = new Map();
const url64 = async (b) => { const u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return `data:${b.type || 'image/jpeg'};base64,${btoa(s)}`; };
const from64 = (d) => { const [h, s] = d.split(','), a = atob(s), u = new Uint8Array(a.length); for (let i = 0; i < a.length; i++) u[i] = a.charCodeAt(i); return new Blob([u], { type: h.slice(5).split(';')[0] }); };
const part = (r) => Object.fromEntries(['piece', 'no', 'next', 'of'].filter((k) => r[k] != null).map((k) => [k, r[k]])); // the scan of one part of a stack (js/teilen.js)
const two = (n) => String(n + 1).padStart(2, '0');
// [{ key, path, meta, type, blob | text }]; the folder keeps the first title, so that a new title does not move everything
export async function scanParts(safe) {
  const out = [], ids = await run(['scans'], 'readonly', (S) => S.getAllKeys());
  for (const id of ids) {
    const r = await getScan(id); if (!r) continue; const pics = (await loadPics(id)) || [];
    if (r.now && !dirs.has(id)) { let t = ''; try { t = JSON.parse(r.first).title; } catch (e) { /* the present title */ } dirs.set(id, `Scans/${safe(t || r.title || 'Scan', 60)} [${id}]`); }
    const dir = dirs.get(id) || `Scans/Scan [${id}]`;
    if (r.now) out.push({ key: 's:' + id, path: dir + '/scan.json', meta: null, type: 'application/json', text: JSON.stringify({ format: 'cantoro-scan', v: 1, id, at: r.at, title: r.title, pages: r.pages, size: r.size, thumb: r.thumb ? await url64(r.thumb) : null, ...part(r), first: JSON.parse(r.first), now: JSON.parse(r.now) }) });
    const add = async (key, path, blob, meta) => { const k = key + blob.size; if (!sigs.has(k)) sigs.set(k, await blobSig(blob)); out.push({ key, path, meta, type: blob.type, blob, sig: sigs.get(k) }); }, F = r.files || [];
    for (let i = 0; i < F.length; i++) if (F[i]) await add(`so:${id}:${i}`, `${dir}/Original${F.length > 1 ? ' ' + two(i) : ''}.${noPic(EXT[F[i].type] || 'jpg')}`, F[i], { name: F[i].name || '', type: F[i].type });
    for (let i = 0; i < pics.length; i++) if (pics[i] && pics[i].blob) { const { blob, gray, ...m } = pics[i]; await add(`sp:${id}:${i}`, `${dir}/Seite ${two(i)}.${noPic('jpg')}`, blob, { ...m, type: blob.type }); }
  }
  return out;
}
// one part from the storage or a backup; they may arrive in any order
export async function takePart(key, meta, bytes) {
  const [kind, id, n] = key.split(':'); if (!bytes) return; const r = (await getScan(id)) || { id, at: 0, title: 'Scan', pages: 0, size: 0, files: [] };
  if (kind === 's') { const j = JSON.parse(new TextDecoder().decode(bytes)); if (j.format !== 'cantoro-scan') throw new Error('Kein Scan'); await run(['scans'], 'readwrite', (S) => { S.put({ ...r, at: j.at, title: j.title, pages: j.pages, size: j.size, thumb: j.thumb ? from64(j.thumb) : null, ...part(j), first: JSON.stringify(j.first), now: JSON.stringify(j.now) }); }); return; }
  const { name, type, ...m } = meta || {};
  if (kind === 'so') { r.files = [...(r.files || [])]; r.files[+n] = name ? new File([bytes], name, { type }) : new Blob([bytes], { type }); }
  else { const imgs = [...((await loadPics(id)) || [])]; imgs[+n] = { ...m, blob: new Blob([bytes], { type: type || 'image/jpeg' }) }; await run(['pics'], 'readwrite', (P) => { P.put({ id, at: r.at || Date.now(), imgs }); }); }
  await run(['scans'], 'readwrite', (S) => { S.put(r); });
}
export const losePart = (key) => (key.startsWith('s:') ? wipe(key.slice(2)) : Promise.resolve()); // the pages go together with their scan
// the piece was changed: the comparison shows the last state, also when its tab is closed later on
export async function noteScan(sc) {
  const id = sc && sc.scan && sc.scan.id, r = id && (await getScan(id)); if (!r) return; const s = JSON.stringify(sc); if (s !== r.now) await putScan({ ...r, now: s, title: sc.title || r.title });
}

// bars that were checked by hand, for training the recognition (js/lern.js)
export const putLern = (l) => run(['lern'], 'readwrite', (S) => { l.forEach((r) => S.put(r)); });
export const dropLern = (ids) => run(['lern'], 'readwrite', (S) => { if (ids) ids.forEach((id) => S.delete(id)); else S.clear(); });
export const allLern = () => run(['lern'], 'readonly', (S) => S.getAll());
export const countLern = () => run(['lern'], 'readonly', (S) => S.count());

// ----- the piece from the pages: in a worker, a long score takes a phone up to a minute -----
let W = null, no = 0, bye = null; const wait = new Map();
export function inWorker(kind, data) {
  return new Promise((ok, bad) => {
    if (!W) { W = new Worker(new URL('./scanwork.js', import.meta.url), { type: 'module' }); W.onmessage = ({ data: d }) => { const q = wait.get(d.id); wait.delete(d.id); if (q) if (d.e) q[1](new Error(d.e)); else q[0](d.o); }; W.onerror = (e) => { const l = [...wait.values()]; wait.clear(); W = null; l.forEach((q) => q[1](new Error(e.message || 'Worker'))); }; }
    const id = ++no; wait.set(id, [ok, bad]); W.postMessage({ id, kind, data });
    clearTimeout(bye); const rest = () => { bye = setTimeout(() => { if (wait.size) rest(); else if (W) { W.terminate(); W = null; } }, 30000); }; rest();
  });
}
