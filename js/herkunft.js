// Where a file comes from: every exported file says in its metadata that it was made with Cantoro. Only the name of the app and its
// address, nothing about the person. Pure functions on bytes (test: tests/herkunft.test.mjs)
export const MADE = 'Cantoro', SITE = 'https://cantoro.de', FULL = `${MADE} (${SITE})`;
const enc = new TextEncoder(), be = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255], le = (n) => be(n).reverse();
const join = (...p) => { const L = p.map((x) => (x instanceof Uint8Array ? x : Uint8Array.from(x))), o = new Uint8Array(L.reduce((a, x) => a + x.length, 0)); let i = 0; for (const x of L) { o.set(x, i); i += x.length; } return o; };
const crc = (u) => { let c = 0xffffffff; for (const b of u) { c ^= b; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; } return (c ^ 0xffffffff) >>> 0; };
const says = (u, i, t) => [...t].every((c, k) => u[i + k] === c.charCodeAt(0));

/** PNG: a text chunk „Software“ right after the head */
export function markPng(u) {
  if (u[0] !== 0x89 || !says(u, 12, 'IHDR')) return u; const b = enc.encode(`tEXtSoftware\0${FULL}`); return join(u.subarray(0, 33), be(b.length - 4), b, be(crc(b)), u.subarray(33));
}
/** JPEG: a comment behind the first segment */
export function markJpg(u) {
  if (u[0] !== 0xff || u[1] !== 0xd8) return u; const at = u[2] === 0xff && u[3] === 0xe0 ? 4 + u[4] * 256 + u[5] : 2, b = enc.encode(FULL); return join(u.subarray(0, at), [0xff, 0xfe, (b.length + 2) >> 8, (b.length + 2) & 255], b, u.subarray(at));
}
/** SVG: <metadata> as the first element */
export const markSvg = (t) => t.replace(/(<svg\b[^>]*>)/, `$1<metadata>${FULL}</metadata>`);
/** WAV: the list „INFO“ at the end, as audio programs write it */
export function markWav(u, title = '') {
  if (!says(u, 0, 'RIFF') || !says(u, 8, 'WAVE')) return u; const tag = (id, t) => { const b = [...enc.encode(t), 0]; return [...enc.encode(id), ...le(b.length), ...b, ...(b.length % 2 ? [0] : [])]; }, L = [...enc.encode('INFO'), ...tag('ISFT', FULL), ...(title ? tag('INAM', title) : [])], pad = u.length % 2 ? [0] : [];
  const o = join(u, pad, enc.encode('LIST'), le(L.length), L); o.set(le(o.length - 8), 4); return o;
}
/** MP3: what stands in front of the sound (ID3 2.3) */
export function tagMp3(title = '') {
  const f = (id, t, u16) => { const b = u16 ? [1, 0xff, 0xfe, ...[...t].flatMap((c) => [...Array(c.length).keys()].flatMap((i) => [c.charCodeAt(i) & 255, c.charCodeAt(i) >> 8]))] : [0, ...enc.encode(t)]; return [...enc.encode(id), ...be(b.length), 0, 0, ...b]; };
  const L = [...(title ? f('TIT2', title, true) : []), ...f('TSSE', FULL), ...f('TENC', MADE)], n = L.length; return Uint8Array.from([0x49, 0x44, 0x33, 3, 0, 0, (n >> 21) & 127, (n >> 14) & 127, (n >> 7) & 127, n & 127, ...L]);
}
/** a text for the facts of a PDF: letters beyond ASCII as UTF-16 */
export const pdfText = (t) => { t = String(t || ''); return /^[\x20-\x7e]*$/.test(t) ? `(${t.replace(/[\\()]/g, '\\$&')})` : `<FEFF${[...Array(t.length).keys()].map((i) => t.charCodeAt(i).toString(16).padStart(4, '0')).join('')}>`; };
/** a finished file as a Blob, marked by its kind; anything else stays as it is */
export async function mark(blob, title = '') {
  const F = { 'image/png': markPng, 'image/jpeg': markJpg, 'audio/wav': markWav }[blob.type]; return F ? new Blob([F(new Uint8Array(await blob.arrayBuffer()), title)], { type: blob.type }) : blob;
}
