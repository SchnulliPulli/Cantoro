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
    const x = drumClef(img, st); if (x == null) continue;
    // drums are rare: any clef the network has seen here wins. On real drum staves it never was surer than 0.09
    if ((st.C || []).some((c) => c !== st.c0 && c.k !== 'perc' && c.v > 0.3 && Math.abs(c.x - x) < st.s * 3.5) || (st.c0 && st.c0.k !== 'perc' && st.c0.v > 0.3)) continue;
    n++;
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

// ----- rhythm on one single line (clapping, tambourine), above a system or above single staves of it -----
/** where such a line runs: [{ above (index of the staff below it), st (a staff of five lines around it, only the middle one is there) }] */
export function rhythmLines(img, staves, systems, S) {
  const out = [];
  for (const [k, sy] of systems.entries()) for (const [n, i] of sy.staves.entries()) {
    const s = staves[i], lv = levels(img, s); if (!lv) continue; const up = n ? staves[sy.staves[n - 1]] : null, x0 = s.left + S * 2, x1 = s.right - S * 1.5, W = x1 - x0; if (W < S * 20) continue;
    const lim = lv.paper - (lv.paper - lv.dark) * 0.22, on = (x, y) => Math.min(px(img, x, y - 1), px(img, x, y), px(img, x, y + 1)) < lim, off = (x, y) => px(img, x, y) > lim;
    const most = up ? Math.min(...[0.1, 0.5, 0.9].map((f) => s.topAt(x0 + W * f) - up.botAt(x0 + W * f))) / S - 1.6 : 13; let best = null;
    const rate = (d, e, step) => { let a = 0, c = 0, m = 0; for (let x = x0; x < x1; x += step) { const y = s.topAt(x) - (d + (e * (x - x0)) / W) * S; m++; if (on(x, y)) { a++; if (off(x, y - S * 0.45) && off(x, y + S * 0.45)) c++; } } return m ? [a / m, c / m] : [0, 0]; };
    for (let d = 2.3; d < most; d += 0.12) for (const e of [-0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6]) { let r = rate(d, e, 23); if (r[0] < 0.8) continue; r = rate(d, e, 5); if (r[0] < 0.86 || r[1] < 0.55) continue; const v = r[0] + r[1] * 0.3; if (!best || v > best.v) best = { d, e, v }; }
    if (!best) continue;
    // follow it exactly
    const P = []; let y = null; for (let x = s.left; x <= s.right; x += 8) { const g = s.topAt(x) - (best.d + (best.e * (x - x0)) / W) * S; let m = null; for (let q = -S * 0.4; q <= S * 0.4; q += 0.5) { const v = px(img, x, g + q) + px(img, x + 2, g + q) + px(img, x - 2, g + q) + Math.abs(q) * 3 + (y == null ? 0 : Math.abs(g + q - y) * 12); if (m == null || v < m[0]) m = [v, g + q]; } y = m[1]; P.push({ x, y }); }
    const Q = P.map((p, i) => { const l = P.slice(Math.max(0, i - 3), i + 4).map((q) => q.y).sort((a, b) => a - b); return { x: p.x, y: l[l.length >> 1] }; }), at = (x) => { const i = Math.max(0, Math.min(Q.length - 2, Math.floor((x - Q[0].x) / 8))), a = Q[i], b = Q[i + 1], f = Math.max(0, Math.min(1, (x - a.x) / 8)); return a.y + (b.y - a.y) * f; };
    // the barlines of the system cross it
    const bars = (sy.bars || []).map((b) => b.at[n]).filter((x) => x < s.right - S * 1.5), tick = bars.filter((x) => { for (let q = -S * 0.8; q <= S * 0.8; q++) { let c = 0; for (const v of [-0.55, -0.4, 0.4, 0.55]) if (on(x + q, at(x + q) + v * S)) c++; if (c === 4) return true; } return false; }).length; if (!bars.length || tick < bars.length * 0.75) continue; // no barlines, no line to clap: else it may be a row of words
    // the line of another staff is none either
    if (staves.some((o) => [0.2, 0.5, 0.8].filter((f) => { const x = x0 + W * f, y = at(x); return x > o.left && x < o.right && y > o.topAt(x) - S * 0.7 && y < o.botAt(x) + S * 0.7; }).length > 1)) continue;
    out.push({ sys: k, above: i, st: { left: s.left, right: s.right, s: S, sys: k, topAt: (x) => at(x) - 2 * S, botAt: (x) => at(x) + 2 * S, posAt: (x, y) => ((y - at(x)) / S) * 2 + 4, lineAt: at, bars: (sy.bars || []).map((b) => b.at[n]), H: [], R: [], W: [], lv } });
  }
  return out;
}
/** what stands on such lines: [{ sys, above, left, right, bars, T: [{ x, h (a stroke) or not (a rest), p (how likely each value is), v }] }] */
export function rhythmSigns(img, L, heads, rests) {
  const R = L.map(({ sys, above, st }) => {
    const s = st.s, near = (q, d) => q.x > st.left + s * 0.5 && q.x < st.right - s * 0.5 && Math.abs(q.y - st.lineAt(q.x)) < s * d, T = [];
    st.H = heads.filter((h) => near(h, 0.6)).map((h) => ({ x: h.x, y: h.y, v: h.v, k: h.k, p: h.p }));
    const X = drumHeads(img, st, st.left + s).filter((o) => near(o, 0.5) && (o.v > 0.62 || st.H.some((h) => Math.abs(h.x - o.x) < s * 0.7)));
    for (const h of st.H) if (h.v > 0.5 && (h.p.q || 0) + (h.p.e || 0) + (h.p.s || 0) + (h.p.h || 0) > 0.5 && !X.some((o) => Math.abs(o.x - h.x) < s * 0.8)) X.push({ x: h.x, y: h.y, v: h.v, hd: 'normal' });
    for (const o of X) {
      const E = [-1, 1].map((d) => stemEnd(img, o, s, d)); if (!E[0] && !E[1] && o.v < 0.7) continue; const up = E[0] && E[1] ? E[0].n >= E[1].n : !!E[0], old = st.H.find((h) => Math.abs(h.x - o.x) < s * 0.7 && h.v > 0.5), b = E[0] || E[1] ? beamDepth(img, o, s, up ? -1 : 1).depth : 0, k = b > 1.95 ? 't' : b > 1.15 ? 's' : b > 0.28 ? 'e' : 'q', p = { h: 0.03, q: 0.06, e: 0.06, s: 0.03, t: 0.01 };
      p[k] = 0.85; if (old && o.hd === 'normal') for (const q of Object.keys(p)) p[q] = (p[q] + (old.p[q] || 0)) / 2; T.push({ x: o.x, h: o.hd === 'normal' ? 'n' : 'x', p, v: o.v, up });
    }
    for (const r of rests) if (near(r, 1.4) && !T.some((o) => Math.abs(o.x - r.x) < s * (o.h ? 0.8 : 0.9) && (o.h || o.v >= r.v))) { for (let i = T.length - 1; i >= 0; i--) if (!T[i].h && Math.abs(T[i].x - r.x) < s * 0.9) T.splice(i, 1); T.push({ x: r.x, p: { w: r.p.Rw || 0, h: r.p.Rh || 0, q: r.p.Rq || 0, e: r.p.Re || 0, s: r.p.Rs || 0 }, v: r.v }); }
    T.sort((a, b) => a.x - b.x); return { sys, above, left: st.left, right: st.right, S: s, y: st.lineAt((st.left + st.right) / 2), bars: st.bars, T };
  });
  // somebody claps more than once or twice: else nothing at all on this page
  return R.reduce((a, r) => a + r.T.filter((t) => t.h && t.v > 0.6).length, 0) < 4 ? [] : R;
}
const DV = { w: 192, h: 96, q: 48, e: 24, s: 12, t: 6 };
/** the values of the signs of one bar, so that they fill it exactly: → [{ d, dots, h, x }] or null. at(x): the time the other lines have at this place (or null) */
export function rhythmBar(T, len, at = () => null) {
  if (!T.some((t) => t.h)) return []; // nothing but rests
  let S = new Map([[0, { c: 0, l: null }]]);
  // a rest that was overlooked costs more than a doubtful sign
  const gaps = () => { for (const [k, q] of [...S].sort((a, b) => a[0] - b[0])) for (const d of ['h', 'q', 'e']) { const n = k + DV[d], c = q.c + (d === 'q' ? 2.6 : 3) + 0.6 * (q.g ? 1 : 0); if (!q.g && n <= len && (!S.has(n) || S.get(n).c > c)) S.set(n, { c, l: q, t: { h: null, x: null }, d, dots: 0, g: 1 }); } };
  for (const t of T) {
    gaps(); const N = new Map(), put = (k, v) => { if (k <= len && (!N.has(k) || N.get(k).c > v.c)) N.set(k, v); }, a = at(t.x), top = Math.max(...Object.values(t.p), 0.01);
    for (const [k, q] of S) {
      put(k, { ...q, c: q.c + (t.h ? 7 : 0.8 + 3 * t.v) }); const miss = a == null ? 0 : Math.min(3, Math.abs(a - k) / 16);
      for (const [d, v] of Object.entries(DV)) { const p = (t.p[d] || 0) / top, c = q.c + Math.min(5, -Math.log(Math.max(0.006, p))) + miss; if (c > 40) continue; put(k + v, { c, l: q, t, d, dots: 0 }); if (d !== 't') put(k + v * 1.5, { c: c + (t.h ? 2.4 : 3), l: q, t, d, dots: 1 }); }
    }
    S = N;
  }
  gaps(); const e = S.get(len); if (!e || e.c > 4 + T.length * 1.3) return null; const out = []; out.c = e.c; for (let q = e; q && q.t; q = q.l) out.unshift({ d: q.d, dots: q.dots, h: q.t.h || null, x: q.t.x }); return out;
}
/** clapping goes on in the same way: a doubtful bar with as many strokes takes the rhythm that its line has all the time. bars: results of rhythmBar */
export function rhythmSame(bars) {
  const key = (b) => b.map((e) => (e.h ? 'x' : 'r') + e.d + '.'.repeat(e.dots)).join(' '), N = new Map(); for (const b of bars) if (b && b.length) { const k = key(b), q = N.get(k) || { n: 0, c: 0, b }; q.n++; q.c += b.c; if (b.c < q.b.c) q.b = b; N.set(k, q); }
  const len = (b) => b.reduce((a, e) => a + DV[e.d] * (e.dots ? 1.5 : 1), 0), hits = (b) => b.filter((e) => e.h);
  return bars.map((b) => { if (!b || !b.length || b.c < 0.8 || N.get(key(b)).n > 3) return b; const o = [...N.values()].filter((q) => q.n > Math.max(2, N.get(key(b)).n * 2) && (b.c > 2 || q.n > 5) && len(q.b) === len(b) && (hits(q.b).length === hits(b).length || (q.n > 5 && Math.abs(hits(q.b).length - hits(b).length) === 1))).sort((x, y) => y.n - x.n)[0]; if (!o) return b; const X = hits(b); let i = 0; return o.b.map((e) => ({ ...e, x: e.h ? (X[i++] || { x: null }).x : null })); });
}
