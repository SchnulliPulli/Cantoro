// Repair of the picture before the notes are read. Old prints, photocopies and hard scans often lose the ink inside
// of everything thick: heads and beams are only an outline with grey specks. The network then sees half notes without
// a beam. Such pages are recognised by the specks (the inside of a real half note is clean paper) and filled again.
import { inkOf } from './omrnet.js';

export const BILD = { on: true, close: 0.26, edge: 0.13, speck: 0.15, page: 0.16, spot: 0.1, clean: 0.12, most: 6, thick: 0.34, core: 0.2, solid: 0.26, sharp: 0.3, small: 0.4, line: 0.93, pale: 0.13, full: 0.6 };
// distance to the next marked pixel, in thirds of a pixel (3-4 chamfer), up to max
export function dist(at, w, h, max) {
  const d = new Uint8Array(w * h); for (let i = 0; i < d.length; i++) d[i] = at(i) ? 0 : max;
  for (let y = 0; y < h; y++) for (let x = 0, p = y * w; x < w; x++, p++) {
    let v = d[p]; if (!v) continue;
    if (x && d[p - 1] + 3 < v) v = d[p - 1] + 3;
    if (y) { const q = p - w; if (d[q] + 3 < v) v = d[q] + 3; if (x && d[q - 1] + 4 < v) v = d[q - 1] + 4; if (x < w - 1 && d[q + 1] + 4 < v) v = d[q + 1] + 4; }
    d[p] = v;
  }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1, p = y * w + x; x >= 0; x--, p--) {
    let v = d[p]; if (!v) continue;
    if (x < w - 1 && d[p + 1] + 3 < v) v = d[p + 1] + 3;
    if (y < h - 1) { const q = p + w; if (d[q] + 3 < v) v = d[q] + 3; if (x && d[q - 1] + 4 < v) v = d[q - 1] + 4; if (x < w - 1 && d[q + 1] + 4 < v) v = d[q + 1] + 4; }
    d[p] = v;
  }
  return d;
}
// everything thick on the page: its size, how much of it is light and how grey the light part is
function blobs(img, S) {
  const { w, h } = img, k = inkOf(img), r = Math.max(3, Math.round(BILD.close * S * 1.5)), e = Math.max(3, Math.round(BILD.edge * S * 3)), top = 250;
  const a = dist((i) => k[i] > 0.5, w, h, top), c = dist((i) => a[i] > r, w, h, top), B = (i) => c[i] > r; // small gaps closed
  const f = dist((i) => !B(i), w, h, top), L = new Int32Array(w * h), list = [null], stack = [];
  for (let s = 0; s < L.length; s++) {
    if (L[s] || f[s] <= e) continue;
    const id = list.length, o = { n: 0, li: 0, g: 0, ink: 0, m: 0 }; L[s] = id; stack.push(s);
    while (stack.length) {
      const p = stack.pop(), x = p % w, v = k[p]; o.n++; if (v < 0.5) { o.li++; o.g += Math.max(0, v); } else { o.ink += img.gray[p]; o.m++; }
      for (let dy = -w; dy <= w; dy += w) for (let dx = -1; dx <= 1; dx++) { const q = p + dy + dx; if (q >= 0 && q < L.length && !L[q] && f[q] > e && x + dx >= 0 && x + dx < w) { L[q] = id; stack.push(q); } }
    }
    list.push(o);
  }
  return { k, L, list, B, e, f, min: 0.1 * S * S };
}
/** How bleached the thick signs are: middle grey of their light parts, 0 if enough of them are solid (then a grey photo or real half notes only look like it). */
export function bleached(img, S, log) {
  // a piece from the middle is enough
  const W = Math.min(img.w, Math.round(S * 60)), H = Math.min(img.h, Math.round(S * 60)), x0 = (img.w - W) >> 1, y0 = (img.h - H) >> 1, g = new Uint8ClampedArray(W * H);
  for (let y = 0; y < H; y++) g.set(img.gray.subarray((y0 + y) * img.w + x0, (y0 + y) * img.w + x0 + W), y * W);
  const b = blobs({ gray: g, w: W, h: H }, S), l = b.list.filter((o) => o && o.n > b.min), li = l.filter((o) => o.li > o.n * 0.15);
  // how much of the thick places is really black right through
  const at = BILD.core * S * 3, d = dist((i) => b.k[i] < 0.45, W, H, 250); let all = 0, full = 0; for (let i = 0; i < d.length; i++) if (b.f[i] > at) { all++; if (d[i] > at) full++; }
  const solid = full / Math.max(1, all), v = li.map((o) => o.g / o.li).sort((x, y) => x - y), grey = v[v.length >> 1] || 0; if (log) Object.assign(log, { n: l.length, li: li.length, solid, grey });
  return li.length < 20 || li.length < l.length * 0.3 || solid > (S >= 12 ? BILD.sharp : S < 9 ? BILD.small : BILD.solid) ? 0 : grey;
}
/** The milder form: everything thick is only dark grey inside, while the lines and the rims are black. Normally thick signs are the
blackest of all. Returns how much is missing in the middle, 0 if nothing is. */
export function pale(img, S, log) {
  if (S < 7) return 0;
  const W = Math.min(img.w, Math.round(S * 140)), H = Math.min(img.h, Math.round(S * 100)), x0 = (img.w - W) >> 1, y0 = (img.h - H) >> 1, g = new Uint8ClampedArray(W * H);
  for (let y = 0; y < H; y++) g.set(img.gray.subarray((y0 + y) * img.w + x0, (y0 + y) * img.w + x0 + W), y * W);
  const k = inkOf({ gray: g, w: W, h: H }), d = dist((i) => k[i] < 0.35, W, H, 250), deep = 0.9 * S, wide = 1.6 * S, core = [], line = [];
  for (let y = 2; y < H - 2; y++) for (let x = 2, i = y * W + 2; x < W - 2; x++, i++) {
    if (d[i] > deep) { if (d[i] < wide) core.push(k[i]); } else if (d[i] >= 3 && d[i] <= 6) { let m = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const v = k[i + b * W + a]; if (v > m) m = v; } line.push(m); }
  }
  const at = (l, f) => l.sort((a, b) => a - b)[Math.floor(l.length * f)] || 0, c = at(core, 0.25), l = at(line, 0.5); if (log) Object.assign(log, { n: core.length / S / S, core: c, line: l });
  return core.length > 15 * S * S && l > BILD.line && c < 0.82 && l - c > BILD.pale ? l - c : 0;
}
// what is nearly black becomes black, light grey gets darker by the same share
function darken(img) {
  const k = inkOf(img), gray = new Uint8ClampedArray(img.gray), H = new Uint32Array(256); let n = 0, ink = 0;
  for (const v of gray) H[v]++; while (ink < 255 && (n += H[ink]) < gray.length * 0.02) ink++;
  for (let i = 0; i < gray.length; i++) { const v = k[i]; if (gray[i] < ink) gray[i] = ink; /* no blacker rim either */ else if (v > 0.05 && v < 1 && gray[i] > ink) gray[i] -= (gray[i] - ink) * ((Math.min(1, v / BILD.full) - v) / (1 - v)); }
  return gray;
}
/** The page with its bleached signs filled, or the same picture if it is fine. S: staff space in pixels. */
export function mend(img, S) {
  if (!BILD.on || !(S >= 5)) return img;
  const how = bleached(img, S); if (how < BILD.page) { const p = pale(img, S); return p ? { gray: darken(img), w: img.w, h: img.h, mended: p } : img; }
  const { w, h } = img, b = blobs(img, S), fill = b.list.map((o) => !!o && o.li > o.n * 0.04 && o.g / o.li > BILD.speck);
  const d = dist((i) => fill[b.L[i]], w, h, 250), gray = new Uint8ClampedArray(img.gray), dark = b.list.reduce((s, o) => (o && o.m ? [s[0] + o.ink, s[1] + o.m] : s), [0, 0]), ink = Math.round(dark[0] / (dark[1] || 1));
  for (let i = 0; i < gray.length; i++) if (gray[i] > ink && d[i] <= b.e + 1 && b.B(i)) gray[i] = ink;
  // second step: what is still light and shut in by ink. Tiny spots and grey ones are filled, clean paper stays (half notes, the space between two beams)
  const k = b.k, done = new Uint8Array(w * h), q = [], tiny = BILD.spot * S * S, most = BILD.most * S * S;
  for (let i = 0; i < k.length; i++) if (gray[i] === ink && img.gray[i] > ink) k[i] = 1;
  const deep = dist((i) => k[i] >= 0.5, w, h, 250), lim = BILD.thick * S * 3, rim = Math.max(3, 0.07 * S * 3);
  for (let s = 0; s < k.length; s++) {
    if (done[s] || k[s] >= 0.5) continue;
    q.length = 0; q.push(s); done[s] = 1; let g = 0, c = 0, open = false; // open: reaches the edge or is wider than a head, as between two staff lines
    for (let j = 0; j < q.length; j++) {
      const i = q[j], x = i % w; if (deep[i] > rim) { g += Math.max(0, k[i]); c++; } // the blurred rim does not count
      if (!x || x === w - 1 || i < w || i >= k.length - w || deep[i] > lim) { open = true; continue; }
      for (const o of [i - 1, i + 1, i - w, i + w]) if (!done[o] && k[o] < 0.5) { done[o] = 1; q.push(o); }
    }
    if (!open && q.length < most && (q.length < tiny || (c && g / c > BILD.clean))) for (const i of q) gray[i] = ink;
  }
  return { gray, w, h, mended: how, raw: img.gray }; // raw: letters are small and hollow, too, they are read from the picture as it was
}
