// Drum staves. The network knows neither the clef with two thick strokes nor heads that are crosses: both are looked for in the
// picture itself. On such a staff there are no accidentals and no key, and a head tells the drum by its place and shape.
import { stemEnd, beamDepth } from './omrbalken.js';
import { drumFrom } from './drums.js';

const px = (img, x, y) => { const a = Math.round(x), b = Math.round(y); return a < 0 || b < 0 || a >= img.w || b >= img.h ? 255 : img.gray[b * img.w + a]; };
function levels(img, st) {
  const v = [], x0 = Math.max(2, Math.round(st.left)), x1 = Math.min(img.w - 3, Math.round(st.right)); for (let x = x0; x < x1; x += 7) for (let y = Math.round(st.topAt(x)); y < st.botAt(x); y += 3) v.push(px(img, x, y));
  v.sort((a, b) => a - b); return v.length < 50 ? null : { paper: v[Math.floor(v.length * 0.7)], dark: v[Math.floor(v.length * 0.02)] };
}
/** the percussion clef at the start of a staff: two thick strokes over the two middle spaces, white above, below and between. → x or null */
export function drumClef(img, st) {
  const L = levels(img, st); if (!L) return null; const s = st.s, mid = (L.paper + L.dark) / 2, on = (x, y) => px(img, x, y) < mid;
  const x0 = Math.max(2, Math.round(st.left - s * 2.5)), x1 = Math.round(Math.min(st.right, st.left + s * 6.5)), col = [];
  for (let x = x0; x < x1; x++) {
    const t = st.topAt(x); let n = 0, k = 0, o = 0, q = 0; for (let r = 1.15; r <= 2.86; r += 0.09) { k++; if (on(x, t + r * s)) n++; }
    for (const r of [0.35, 0.5, 0.65, 3.35, 3.5, 3.65]) { q++; if (on(x, t + r * s)) o++; }
    col.push(n >= k * 0.93 && o <= q * 0.34);
  }
  const R = []; col.forEach((c, i) => { if (!c) return; const l = R[R.length - 1]; if (l && i - l[1] <= 1) l[1] = i; else R.push([i, i]); });
  for (let i = 0; i + 1 < R.length; i++) { const [a, b] = [R[i], R[i + 1]], w1 = (a[1] - a[0] + 1) / s, w2 = (b[1] - b[0] + 1) / s, g = (b[0] - a[1] - 1) / s; if (w1 > 0.24 && w1 < 1 && w2 > 0.24 && w2 < 1 && Math.abs(w1 - w2) < 0.3 && g > 0.12 && g < 1) return x0 + (a[0] + b[1]) / 2; }
  return null;
}
// like crossAt in js/omrkreuz.js, but also for thin and flat crosses: the arms may lie a little higher or lower
const bil = (img, x, y) => { const a = Math.floor(x), b = Math.floor(y); if (a < 0 || b < 0 || a + 1 >= img.w || b + 1 >= img.h) return 255; const p = x - a, q = y - b, k = b * img.w + a, g = img.gray; return g[k] * (1 - p) * (1 - q) + g[k + 1] * p * (1 - q) + g[k + img.w] * (1 - p) * q + g[k + img.w + 1] * p * q; };
export function thinCross(img, x, y, s, line, dark, paper) {
  const span = Math.max(20, paper - dark), ink = (u, v) => Math.max(0, Math.min(1, (paper - bil(img, x + u * s, y + v * s)) / span)), arm = (u, v) => Math.max(ink(u, v), ink(u, v - 0.06), ink(u, v + 0.06)); let best = 0;
  let w = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => { let m = 0, k = 0; for (const r of [0.3, 0.38, 0.46]) for (const t of [-0.08, 0, 0.08]) { const u = a * r + (a ? 0 : t), v = b * r + (b ? 0 : t); if (Math.abs(line(y + v * s)) < s * 0.15) continue; m += ink(u, v); k++; } return k ? m / k : null; }).filter((f) => f != null).sort((p, q) => p - q);
  if (w.length < 2) return 0; if (w.length > 2) w = w.slice(0, 3); const grey = w.reduce((p, q) => p + q, 0) / w.length; if (grey > 0.4) return 0;
  for (const k of [1, 0.82]) {
    let worst = 1, sum = 0, ok = true;
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { let m = 0, n = 0; for (const r of [0.14, 0.22, 0.3, 0.38]) { if (Math.abs(line(y + b * r * k * s)) < s * 0.11) continue; m += arm(a * r, b * r * k); n++; } if (!n) { ok = false; break; } m /= n; worst = Math.min(worst, m); sum += m / 4; }
    if (ok && worst > 0.4) best = Math.max(best, sum * 0.5 + worst * 0.5 - grey * 1.1);
  }
  return best;
}
/** a cross in a ring (open hi-hat, china, crash in some prints): 0 … 1 */
export function ringAt(img, x, y, s, line, dark, paper) {
  const span = Math.max(20, paper - dark), ink = (u, v) => Math.max(0, Math.min(1, (paper - px(img, x + u * s, y + v * s)) / span)), off = (v) => Math.abs(line(y + v * s)) >= s * 0.13;
  let worst = 1, sum = 0, n = 0;
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { let m = 0, k = 0; for (const r of [0.1, 0.18, 0.26, 0.32]) if (off(b * r)) { m += ink(a * r, b * r); k++; } if (!k) return 0; m /= k; worst = Math.min(worst, m); sum += m; n++; }
  if (worst < 0.3) return 0;
  let white = 0, w = 0, ring = 0, g = 0;
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { for (const r of [0.22, 0.3]) if (off(b * r)) { white += ink(a * r, b * r); w++; } let z = 0; for (let r = 0.36; r <= 0.66; r += 0.04) z = Math.max(z, ink(a * r, b * r)); if (b && !off(b * 0.5)) continue; ring += z; g++; }
  if (!w || g < 2) return 0;
  return Math.max(0, ((sum / n) * 0.5 + worst * 0.5) * 0.5 + (ring / g) * 0.5 - (white / w) * 1.1);
}
/** how much of the place of a head is ink: a cross about a third, a black head nearly all */
export function cover(img, x, y, s, line, dark, paper) {
  const mid = (dark + paper) / 2; let n = 0, k = 0;
  for (let u = -0.45; u <= 0.46; u += 0.09) for (let v = -0.36; v <= 0.37; v += 0.09) { if (Math.abs(line(y + v * s)) < s * 0.14) continue; k++; if (px(img, x + u * s, y + v * s) < mid) n++; }
  return k ? n / k : 1;
}
/** crosses, with and without a ring, on one staff: [{ x, y, pos, v, hd }] */
export function drumHeads(img, st, from) {
  const lv = levels(img, st); if (!lv) return []; const s = st.s, L = [], x1 = Math.min(img.w - 3, Math.round(st.right));
  // where the network is not sure what kind of head it is, less will do
  const hint = st.H.filter((h) => h.k === 'h' || h.k === 'w' || h.v < 0.6);
  for (let x = Math.round(from); x < x1; x++) {
    const t = st.topAt(x), h = (st.botAt(x) - t) / 8, line = (y) => { const q = (y - t) / (2 * h), r = Math.round(q); return r < lo || r > hi ? s : (q - r) * 2 * h; }; let lo = 0, hi = 4;
    for (let pos = -5; pos <= 10; pos++) for (const d of [-0.14, -0.05, 0.05, 0.14]) { lo = Math.min(0, Math.ceil(pos / 2)); hi = Math.max(4, Math.floor(pos / 2)); /* ledger lines */ const y = t + pos * h + d * s, c = thinCross(img, x, y, s, line, lv.dark, lv.paper), r = ringAt(img, x, y, s, line, lv.dark, lv.paper); const w = hint.some((q) => Math.abs(q.x - x) < s * 0.7 && Math.abs(q.y - y) < s * 0.7) ? 0.45 : 0.62; if (c <= w && r <= 0.52) continue; const f = cover(img, x, y, s, line, lv.dark, lv.paper); if (f > 0.62) continue; if (c > w && r <= 0.52) L.push({ x, y, pos, v: c, f, c, r, hd: 'x' }); if (r > 0.52) L.push({ x, y, pos, v: r + 0.12, f, c, r, hd: 'circle-x' }); }
  }
  L.sort((a, b) => b.v - a.v); const K = []; for (const o of L) if (!K.some((q) => Math.abs(q.x - o.x) < s * 0.8 && Math.abs(q.y - o.y) < s * 0.8)) K.push(o);
  return K;
}
/** finds the drum staves of a page and reads their heads. Returns how many staves there are */
export function drumStaves(img, staves) {
  let n = 0;
  for (const st of staves) {
    const x = drumClef(img, st); if (x == null) continue; n++;
    const s = st.s; st.perc = true; st.A = []; st.c0 = { x, y: st.topAt(x) + 2 * s, k: 'perc', v: 1, p: { perc: 1 }, pos: 4 }; st.C = [st.c0]; st.clef = 'perc';
    const close = (q, o, z = 0.9) => Math.abs(q.x - o.x) < s * z && Math.abs(q.y - o.y) < s * z, dg = (st.D || []).filter((d) => d.x < x + s * 6 && d.v > 0.4), from = Math.max(x + s, ...dg.map((d) => d.x + s)); st.H = st.H.filter((h) => h.x > from - s * 0.2);
    for (const o of drumHeads(img, st, from)) {
      if (st.cand && st.cand.some((q) => q.v > 0.45 && Math.abs(q.x - o.x) < s * 0.7)) continue;
      const S = [-1, 1].map((d) => stemEnd(img, o, s, d)), old = st.H.filter((h) => close(h, o)); if (o.pos <= -3 && !S[0]) continue; // where a stem ends in its beam
      if (!S[0] && !S[1] && (o.pos < -3 || o.pos > 9 || !(old.length || o.v > 0.66))) continue; // a stem that is hardly to be seen
      const mate = st.H.find((h) => !old.includes(h) && h.v > 0.5 && Math.abs(h.x - o.x) < s * 0.55 && Math.abs(h.y - o.y) < s * 6 && (h.attr.up > 0.5 ? !!S[0] || !S[1] : !!S[1] || !S[0]));
      let up = S[0] && S[1] ? S[0].n >= S[1].n : S[0] || S[1] ? !!S[0] : old.length ? old[0].attr.up > 0.5 : o.pos < 6, p; if (mate) { up = mate.attr.up > 0.5; p = { ...mate.p, w: 0, h: 0 }; } else { const b = beamDepth(img, o, s, up ? -1 : 1).depth, k = b > 1.95 ? 't' : b > 1.15 ? 's' : b > 0.28 || old.some((h) => (h.p.e || 0) + (h.p.s || 0) > 0.35) ? 'e' : 'q'; p = { w: 0, h: 0, q: 0.03, e: 0.03, s: 0.02, t: 0, grace: 0 }; p[k] = 0.92; }
      const k = Object.entries(p).sort((a, b) => b[1] - a[1])[0][0]; st.H = st.H.filter((h) => !old.includes(h)); st.R = st.R.filter((r) => !close(r, o) || r.v > 0.75);
      const posF = st.posAt(o.x, o.y); st.H.push({ x: o.x, y: o.y, v: 0.9, k, p, attr: { dot: mate ? mate.attr.dot : 0, up: up ? 1 : 0, down: up ? 0 : 1, trip: Math.max(mate ? mate.attr.trip : 0, ...old.map((h) => h.attr.trip)), tie: 0 }, posF, pos: Math.round(posF), hd: o.hd });
    }
  }
  return n;
}
/** place and shape → drum. Two customs exist for cymbals: closed hi-hat on the top line space (ride above it), or above the staff */
export function drumsOf(heads) {
  const X = {}; heads.forEach((h) => { if (h.hd === 'x') X[h.pos] = (X[h.pos] || 0) + 1; }); const low = (X[1] || 0) > (X[-1] || 0) && (X[1] || 0) >= 3;
  return (h) => {
    const i = 38 - h.pos, step = 'CDEFGAB'[((i % 7) + 7) % 7], oct = Math.floor(i / 7) , hd = h.hd || 'normal';
    if (low && hd === 'x') { if (h.pos === 1) return 42; if (h.pos === -1 || h.pos === 0) return 51; }
    if (low && hd === 'circle-x' && h.pos === 1) return 46; if (hd === 'x' && h.pos === 1) return 42; if (hd === 'circle-x' && h.pos <= -2) return 49;
    if (hd === 'x' && h.pos <= -3) return 49; if (hd === 'x' && h.pos >= 8) return 44;
    if (hd === 'normal') return { 0: 50, 1: 50, 2: 47, 3: 38, 4: 47, 5: 43, 6: 43, 7: 36, 8: 36, 9: 36 }[h.pos] ?? drumFrom(step, oct, hd);
    return drumFrom(step, oct, hd);
  };
}
