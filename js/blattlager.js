// Engraved sheets for "Singen", kept on the device: the same piece in the same setting opens the next time without being
// laid out again. Only a copy: when something is missing or old, the sheet is simply made anew.
const MOST = 24; let P = null;
const db = () => P || (P = new Promise((ok, no) => {
  const r = indexedDB.open('cantoro-blatt', 1); r.onupgradeneeded = () => r.result.createObjectStore('s', { keyPath: 'id' });
  r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); P = null; }; ok(r.result); }; r.onerror = () => no(r.error);
}).catch((e) => { P = null; throw e; }));
const tx = async (mode, fn) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction('s', mode), r = fn(t.objectStore('s')); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error); }); };
const zip = (text) => new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).blob(), unzip = (b) => new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).text();
/** short name of a long text */
export function idOf(text) { let a = 0x811c9dc5, b = 5381; for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = (Math.imul(b, 33) + c) | 0; } return `${text.length}-${(a >>> 0).toString(36)}-${(b >>> 0).toString(36)}`; }
export async function take(id) {
  try { const r = await tx('readonly', (s) => s.get(id)); if (!r) return null; tx('readwrite', (s) => s.put({ ...r, at: Date.now() })).catch(() => {}); return { pages: r.pages.map((p) => ({ w: p.w, h: p.h, svg: () => unzip(p.z) })), geo: r.geo }; } catch (e) { return null; }
}
export async function put(id, pages, geo) {
  try {
    const l = []; for (const p of pages) l.push({ w: p.w, h: p.h, z: await zip(p.svg) }); await tx('readwrite', (s) => s.put({ id, at: Date.now(), pages: l, geo }));
    const all = await tx('readonly', (s) => s.getAllKeys()); if (all.length <= MOST) return;
    const old = []; for (const k of all) { const r = await tx('readonly', (s) => s.get(k)); if (r) old.push([r.at, k]); } old.sort((a, b) => a[0] - b[0]); for (const [, k] of old.slice(0, all.length - MOST)) await tx('readwrite', (s) => s.delete(k));
  } catch (e) { /* no room, private mode: made anew next time */ }
}
