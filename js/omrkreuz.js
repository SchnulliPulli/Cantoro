// Cross-shaped note heads (spoken or shouted words, cymbals of a drum kit). The network was never taught them: the picture itself
// tells, by two diagonals that meet, with white paper between them
import { stemEnd, beamDepth } from './omrbalken.js';
export const CROSS = { on: true, sure: 0.49 };
const at = (img, x, y) => { const a = Math.floor(x), b = Math.floor(y); if (a < 0 || b < 0 || a + 1 >= img.w || b + 1 >= img.h) return 255; const p = x - a, q = y - b, k = b * img.w + a, g = img.gray; return g[k] * (1 - p) * (1 - q) + g[k + 1] * p * (1 - q) + g[k + img.w] * (1 - p) * q + g[k + img.w + 1] * p * q; };
/** how much a place looks like a cross: 0 … 1. s: space of the staff, line(y): how far the next staff line is */
export function crossAt(img, x, y, s, line, dark, paper) {
  const span = Math.max(20, paper - dark), ink = (u, v) => Math.max(0, Math.min(1, (paper - at(img, x + u * s, y + v * s)) / span));
  let worst = 1, sum = 0, n = 0;
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { let m = 0, k = 0; for (const r of [0.16, 0.26, 0.36, 0.44]) { if (Math.abs(line(y + b * r * s)) < s * 0.13) continue; m += ink(a * r, b * r); k++; } if (!k) return 0; m /= k; worst = Math.min(worst, m); sum += m; n++; }
  if (worst < 0.3) return 0;
  // the four fields between the arms are white, except for a staff line and the stem at the side
  const F = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => { let m = 0, k = 0; for (const r of [0.34, 0.44, 0.54]) for (const t of [-0.12, 0, 0.12]) { const u = a * r + (a ? 0 : t), v = b * r + (b ? 0 : t); if (Math.abs(line(y + v * s)) < s * 0.17) continue; m += ink(u, v); k++; } return k ? m / k : null; });
  const G = F.filter((f) => f != null).sort((p, q) => p - q); if (G.length < 2) return 0;
  const white = 1 - (G.length > 2 ? (G[0] + G[1] + G[2]) / 3 : (G[0] + G[1]) / 2);
  return Math.max(0, (sum / n) * 0.5 + worst * 0.5 - (1 - white) * 1.1);
}
/** every cross on the staves of a page: [{ st, x, y, pos, v }] */
export function crosses(img, staves) {
  const out = []; if (!CROSS.on) return out;
  for (const st of staves) {
    const s = st.s, x0 = Math.max(2, Math.round(st.left + s * 3)), x1 = Math.min(img.w - 3, Math.round(st.right)), v = []; for (let x = x0; x < x1; x += 7) for (let y = Math.round(st.topAt(x)); y < st.botAt(x); y += 3) v.push(img.gray[y * img.w + x]); if (v.length < 50) continue; v.sort((a, b) => a - b); const paper = v[Math.floor(v.length * 0.7)], dark = v[Math.floor(v.length * 0.02)], L = [];
    for (let x = x0; x < x1; x++) { const t = st.topAt(x), h = (st.botAt(x) - t) / 8, line = (y) => { const q = (y - t) / (2 * h), r = Math.round(q); return r < 0 || r > 4 ? s : (q - r) * 2 * h; };
      for (let pos = -5; pos <= 13; pos++) for (const d of [-0.12, 0, 0.12]) { const y = t + pos * h + d * s, c = crossAt(img, x, y, s, line, dark, paper); if (c > CROSS.sure * 0.7) L.push({ st, x, y, pos, v: c }); } }
    L.sort((a, b) => b.v - a.v); const K = []; for (const o of L) if (!K.some((q) => Math.abs(q.x - o.x) < s * 0.8 && Math.abs(q.y - o.y) < s * 0.8)) K.push(o);
    out.push(...K.filter((o) => o.v > CROSS.sure));
  }
  return out;
}
/** puts them among the heads of their staff. Only what has a stem, up or down: letters, figures and barlines look like a cross now and then */
export function addCrosses(img, staves) {
  const add = [];
  for (const o of crosses(img, staves)) {
    const { st } = o, s = st.s, close = (q, d = 0.9) => Math.abs(q.x - o.x) < s * d && Math.abs(q.y - o.y) < s * d, old = st.H.filter((h) => close(h)); if (st.H.some((h) => h.v > 0.45 && !close(h) && Math.abs(h.x - o.x) < s * 1.1 && Math.abs(h.y - o.y) < s * 7)) continue; // between the heads of a chord
    if (old.some((h) => h.v > 0.6 || h.k === 'grace')) continue;
    if (st.A.some((a) => close(a, 0.6) && a.v > (o.v > 0.56 ? 0.5 : 0.25) && a.k !== 'dsharp') || st.C.some((c) => Math.abs(c.x - o.x) < s * 2) || (st.D || []).some((d) => Math.abs(d.x - o.x) < s * 1.2)) continue;
    if ((st.bars || []).some((x) => Math.abs(x - o.x) < s * 1.1)) continue;
    if (st.cand && st.cand.some((q) => q.v > 0.45 && Math.abs(q.x - o.x) < s * 0.8)) continue;
    const S = [-1, 1].map((d) => stemEnd(img, o, s, d)); if (!S[0] === !S[1]) continue; if ((S[0] || S[1]).n < s * 2.6) continue; const d = S[0] ? -1 : 1, b = beamDepth(img, o, s, d).depth, k = b > 1.95 ? 't' : b > 1.15 ? 's' : b > 0.28 ? 'e' : 'q';
    const p = { w: 0, h: 0, q: 0.03, e: 0.03, s: 0.02, t: 0, grace: 0 }; p[k] = 0.92;
    add.push({ o, st, s, old, d, k, p });
  }
  // whoever writes shouts writes several of them on a page, and most are clear. Flats, naturals, rests and barlines of a bad copy
  // come close to a cross now and then: never more than one clear one on a page (measured on 50 pages without any cross)
  if (add.length < 3 || add.filter((q) => q.o.v > 0.63).length < 2) return 0;
  for (const { o, st, s, old, d, k, p } of add) {
    const close = (q, z = 0.9) => Math.abs(q.x - o.x) < s * z && Math.abs(q.y - o.y) < s * z;
    st.A = st.A.filter((a) => a.k !== 'dsharp' || !close(a, 0.6)); // a double sharp has no stem
    st.H = st.H.filter((h) => !old.includes(h)); st.R = st.R.filter((r) => !close(r) || r.v > 0.6);
    const posF = st.posAt(o.x, o.y); st.H.push({ x: o.x, y: o.y, v: 0.9, k, p, attr: { dot: 0, up: d < 0 ? 1 : 0, down: d < 0 ? 0 : 1, trip: 0, tie: 0 }, posF, pos: Math.round(posF), hd: 'x' });
  }
  return add.length;
}
