// Jump marks on a printed page: segno, coda (one sign or two next to each other), "To Coda", "2nd time to 𝄌", "D.S. al 𝄌𝄌", "D.C. al Fine", "Fine".
// The network does not know the signs. They are found by their shape: a coda is a ring with a cross (four holes), a segno an S with a slash.
import { navOfWords } from './navorder.js';

/** connected dark signs of a gray picture, each with its own small map */
export function parts(g, w, h, T) {
  const lab = new Int32Array(w * h), st = new Int32Array(w * h), C = [];
  for (let i0 = 0; i0 < w * h; i0++) {
    if (lab[i0] || g[i0] > T) continue; const id = C.length + 1, o = { id, x0: w, x1: 0, y0: h, y1: 0, n: 0 }; let n = 0; st[n++] = i0; lab[i0] = id;
    while (n) { const q = st[--n], x = q % w, y = (q - x) / w; o.n++; if (x < o.x0) o.x0 = x; if (x > o.x1) o.x1 = x; if (y < o.y0) o.y0 = y; if (y > o.y1) o.y1 = y; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const X = x + a, Y = y + b, r = Y * w + X; if (X >= 0 && Y >= 0 && X < w && Y < h && !lab[r] && g[r] <= T) { lab[r] = id; st[n++] = r; } } }
    o.w = o.x1 - o.x0 + 1; o.h = o.y1 - o.y0 + 1; C.push(o);
  }
  return { C, lab };
}
/** the closed white places inside a sign: [{ x, y (0 … 1 of the sign), a (share of its area) }] */
export function holes(on, w, h) {
  const W = w + 2, H = h + 2, G = new Uint8Array(W * H), at = (x, y) => x > 0 && y > 0 && x <= w && y <= h && on(x - 1, y - 1), st = [], R = [];
  const fill = (s) => { let n = 0, sx = 0, sy = 0; st.push(s); G[s] = 1; while (st.length) { const p = st.pop(), x = p % W, y = (p - x) / W; n++; sx += x; sy += y; for (const [X, Y] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) if (X >= 0 && Y >= 0 && X < W && Y < H && !G[Y * W + X] && !at(X, Y)) { G[Y * W + X] = 1; st.push(Y * W + X); } } return { x: (sx / n - 0.5) / w, y: (sy / n - 0.5) / h, a: n / (w * h) }; };
  fill(0); for (let p = 0; p < W * H; p++) if (!G[p] && !at(p % W, (p - (p % W)) / W)) R.push(fill(p)); return R;
}
/** how many coda signs a sign is: 0, 1 or 2 (two of them that touch) */
export function codas(on, w, h) {
  const r = w / h, k = r > 1.3 && r < 2.7 ? 2 : r > 0.45 && r <= 1.3 ? 1 : 0; if (!k) return 0; const L = holes(on, w, h).filter((q) => q.a > 0.01 / k); let n = 0;
  for (let i = 0; i < k; i++) {
    // the strokes of the cross may be longer on one side: what counts is how the four lie to each other
    const q = L.filter((o) => o.x >= i / k && o.x < (i + 1) / k).map((o) => ({ x: o.x * w, y: o.y * h, a: o.a * w * h })); if (q.length !== 4) return 0;
    const cx = q.reduce((a, o) => a + o.x, 0) / 4, cy = q.reduce((a, o) => a + o.y, 0) / 4, A = q.map((o) => o.a); if (Math.max(...A) > Math.min(...A) * 2.8 || Math.abs(cy / h - 0.5) > 0.16 || Math.abs((cx / w) * k - i - 0.5) > 0.16) return 0;
    if (new Set(q.map((o) => (o.x > cx ? 1 : 0) + (o.y > cy ? 2 : 0))).size < 4) return 0; const dx = q.map((o) => Math.abs(o.x - cx)), dy = q.map((o) => Math.abs(o.y - cy)), all = [...dx, ...dy];
    if (Math.max(...dx) > Math.min(...dx) * 1.9 || Math.max(...dy) > Math.min(...dy) * 1.9 || Math.max(...dy) > Math.max(...dx) * 2.4 || Math.max(...dx) > Math.max(...dy) * 1.6 || Math.max(...all) * 2 < (h / 2) * 0.28) return 0; n++;
  }
  return n;
}
/** a sign as a grid of 12 × 16 places: how much of each is ink (0 … 1) */
export function grid(on, w, h) { const G = []; for (let j = 0; j < 16; j++) for (let i = 0; i < 12; i++) { let n = 0, k = 0; const x0 = Math.floor((i * w) / 12), x1 = Math.max(x0 + 1, Math.ceil(((i + 1) * w) / 12)), y0 = Math.floor((j * h) / 16), y1 = Math.max(y0 + 1, Math.ceil(((j + 1) * h) / 16)); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { k++; if (on(x, y)) n++; } G.push(n / k); } return G; }
const SEGNO = [
  '015541000281178998100660661799304820950387118400982010058100798520283000289997860000038999984000001599999820000068899981000383136996000750110388004812882058018405995055067002898661183000255300',
  '169850000000696694000000830187000250700198000750710056003810561000017400178300058000016974394000000258983000000006989300000049414830000398000482000793000045000940001727000300001989000000000795',
  '003899610000028546710000067000000000059000000000039500000000006940000366001994015730000499674000000069940000001754982000156200498000530000049200000000018200000022039200000399698000000169861000',
  '037785000047383018400283870018800740981018604600895001028100399630174000049997660000003999961000000169999300000056799940000471037993001822200797005518700299047129700078283005710483540000677730',
  '028985000015274699300066550069500461570002003710494000018400179510164000039984670000004999960000000069998300000075489820000550015970004700000593028200200185173005960064750004995471510000599720',
  '000000000016000000100053000027861440000175795500000550135100000760053000000793340000000599810000000049982000000054697000000450069100002600029100006140028000054497573000450278720000610001000000',
].map((t) => [...t].map((c) => +c / 9));
/** an S with a stroke through it from the lower left to the upper right, compared with the signs of several fonts: 0 … 1 */
export function segno(on, w, h) {
  const r = w / h; if (r < 0.45 || r > 1.2) return 0; const G = grid(on, w, h), m = G.reduce((a, b) => a + b, 0) / G.length; if (m < 0.1 || m > 0.6) return 0; let best = 0;
  for (const T of SEGNO) { const t = T.reduce((a, b) => a + b, 0) / T.length; let c = 0, p = 0, q = 0; for (let i = 0; i < G.length; i++) { c += (G[i] - m) * (T[i] - t); p += (G[i] - m) ** 2; q += (T[i] - t) ** 2; } best = Math.max(best, c / Math.sqrt(p * q || 1)); }
  return best;
}
/** jump signs and words above every system. words: what was read on the page (pixels of res.img); read(x0, y0, x1, y1) → text of a small place (pixels of full)
 *  → [{ sys, x, x0, k }], k as in js/navorder.js, 'word' = only the word "Coda" */
export async function jumps(full, res, k, S, words, read) {
  const st = res.staves, S0 = res.S, out = [], up = (si) => { const r = (res.rhythm || []).find((q) => q.sys === si && q.above === res.systems[si].staves[0]); return r ? Math.max(0, st[res.systems[si].staves[0]].topAt((r.left + r.right) / 2) - r.y) / k : 0; }, Y = res.systems.map((sy) => ({ t: st[sy.staves[0]], b: st[sy.staves[sy.staves.length - 1]] }));
  for (const [si, sy] of Y.entries()) {
    const s = sy.t, x0 = Math.max(0, Math.round((s.left - S0 * 5) / k)), x1 = Math.min(full.w, Math.round((s.right + S0 * 4) / k)), tops = s.pts.map((p) => p.t / k), lo = Math.min(full.h, Math.round(Math.max(...tops) - S * 0.4));
    const before = Y.filter((o) => o !== sy && o.b.pts[0].b < s.pts[0].t).map((o) => Math.max(...o.b.pts.map((p) => p.b)) / k), hi = Math.max(0, Math.round(Math.max(Math.min(...tops) - S * 13 - up(si), ...(before.length ? [Math.max(...before) + S * 0.5] : [0])))), w = x1 - x0, h = lo - hi; if (w < 40 || h < S * 2) continue;
    const g = new Uint8ClampedArray(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const Yy = y + hi; g[y * w + x] = Yy > s.topAt((x + x0) * k) / k - S * 0.4 ? 255 : full.gray[Yy * full.w + x + x0]; }
    const sort = g.slice().filter((_, i) => i % 37 === 0).sort(), paper = sort[sort.length >> 1] || 255, { C, lab } = parts(g, w, h, paper * 0.62), F = [];
    for (const o of C) {
      if (o.h < S * 1.25 || o.h > S * 5 || o.w < S * 0.9 || o.w > S * 8 || o.n < o.w * o.h * 0.1) continue; const on = (x, y) => lab[(y + o.y0) * w + x + o.x0] === o.id, n = codas(on, o.w, o.h);
      if (n) { F.push({ o, k: 'coda', n }); continue; } if (o.h > S * 1.6 && segno(on, o.w, o.h) > 0.6) F.push({ o, k: 'segno', n: 1 });
    }
    // two codas next to each other are one mark
    F.sort((a, b) => a.o.x0 - b.o.x0); for (let i = 0; i + 1 < F.length; i++) for (let j = i + 1; j < F.length; j++) { const a = F[i], b = F[j]; if (a.k === 'coda' && b.k === 'coda' && a.n + b.n === 2 && b.o.x0 - a.o.x1 < a.o.w * 0.45 && Math.abs(b.o.y0 - a.o.y0) < a.o.h * 0.35) { a.o = { ...a.o, x1: b.o.x1, w: b.o.x1 - a.o.x0 + 1 }; a.n = 2; F.splice(j, 1); j--; } }
    for (const f of F) {
      const o = f.o, X0 = (o.x0 + x0) * k, X1 = (o.x1 + x0) * k, put = (kind) => out.push({ sys: si, x: X1, x0: X0, k: kind + (f.n > 1 ? '2' : ''), y: o.y0 + hi, v: 1 }); if (f.k === 'segno') { put('segno'); continue; }
      // is there writing right in front of it? Then it tells where to go, otherwise it is the place itself
      const row = C.filter((q) => q !== o && q.x1 < o.x0 && q.x1 > o.x0 - S * 14 && q.y1 > o.y0 && q.y0 < o.y1 && q.h < S * 4 && q.w < S * 8 && q.n > S * S * 0.03).sort((a, b) => b.x1 - a.x1); let l = o.x0; for (const q of row) { if (l - q.x1 > S * 1.9) break; l = Math.min(l, q.x0); }
      if (o.x0 - l < S * 0.9) { put('coda'); continue; }
      const t = (await read(l + x0 - S * 0.4, o.y0 + hi - S * 0.35, o.x0 + x0 - 1, o.y1 + hi + S * 0.35)).replace(/\s+/g, ' ').trim();
      put(/d\W{0,2}\s*[s5§]\b|segno/i.test(t) ? 'dscoda' : /d\W{0,2}\s*[c(]\b|capo/i.test(t) ? 'dccoda' : /\bt[o0]\b|time|zur?\b|mal\b|al\b/i.test(t) ? 'tocoda' : 'coda');
    }
  }
  // words alone: "D.C. al Fine", "Fine", "D.S. al Coda", "To Coda", above or below a system
  const W = words.filter((q) => q.c > 35).sort((a, b) => a.y0 - b.y0), rows = [];
  for (const q of W) { const m = (q.y0 + q.y1) / 2, r = rows.find((l) => Math.abs(l.y - m) < S0 * 0.7); if (r) { r.w.push(q); } else rows.push({ y: m, w: [q] }); }
  for (const r of rows) {
    r.w.sort((a, b) => a.x0 - b.x0); const seg = []; for (const q of r.w) { const l = seg[seg.length - 1]; if (l && q.x0 - l.x1 < S0 * 1.8) { l.t += ' ' + q.t; l.x1 = q.x1; l.h = Math.max(l.h, q.y1 - q.y0); } else seg.push({ t: q.t, x0: q.x0, x1: q.x1, h: q.y1 - q.y0 }); }
    for (const q of seg) {
      const t = q.t.replace(/[()[\]|]/g, '').trim(); if (t.length > 34) continue; const kind = /^coda$/i.test(t) ? 'word' : /^[fF]ine[.,]?$/.test(t) ? 'fine' : /^fine\b.{4,}|\bfine\b.*\bfine\b/i.test(t) ? null : navOfWords(t.replace(/\bD\s*[.,]?\s*S\s*[.,]?(?=\s|$)/, 'D.S.').replace(/\bD\s*[.,]?\s*C\s*[.,]?(?=\s|$)/, 'D.C.')); if (!kind || (kind === 'fine' && !/^F/.test(t))) continue;
      let b = null; for (const [si, sy] of Y.entries()) { const x = Math.max(sy.t.left, Math.min(sy.t.right, q.x1)), up = sy.t.topAt(x) - r.y, dn = r.y - sy.b.botAt(x), d = up > 0 ? up : dn > 0 ? dn * 1.2 : 0; if (d > 0 && d < S0 * 12 + up(si) * k && q.x0 > sy.t.left - S0 * 6 && (!b || d < b.d)) b = { si, d }; }
      if (!b) continue; if (out.some((o) => o.sys === b.si && Math.abs(o.x - q.x1) < S0 * 7 && (o.k.replace('2', '') === kind.replace('2', '') || /^(ds|dc|tocoda)/.test(o.k) && !/^coda/.test(o.k)))) continue;
      if (/^(ds|dc)$/.test(kind) && !/\./.test(t)) continue; // "DC" could be anything
      out.push({ sys: b.si, x: q.x1, x0: q.x0, k: kind, v: 0.8 });
    }
  }
  return out;
}
/** put the marks of the pages on the bars. L: [{ q (mark), a, b (index of the first and one behind the last bar of its system), x (left edges of these bars, and the right end) }] */
export function placeJumps(L, MA, addNav) {
  const start = (e) => { let b = 0; e.x.slice(0, -1).forEach((x, i) => { if (Math.abs(x - e.q.x0) < Math.abs(e.x[b] - e.q.x0)) b = i; }); return e.a + b; }, end = (e) => { let b = 1; e.x.forEach((x, i) => { if (i && Math.abs(x - e.q.x) < Math.abs(e.x[b] - e.q.x)) b = i; }); return e.a + b - 1; };
  const has = (rx) => L.some((e) => rx.test(e.q.k)), al = has(/^d[sc]coda/), sign = has(/^coda/); let n = 0;
  for (const e of L.filter((o) => /^(segno|coda)/.test(o.q.k))) { MA(start(e)).nav = e.q.k; n++; }
  if (al && !sign) for (const e of L.filter((o) => o.q.k === 'word')) { const m = start(e); if (!MA(m).nav) { MA(m).nav = 'coda'; n++; } }
  for (const e of L.filter((o) => !/^(segno|coda|word)/.test(o.q.k))) { addNav(MA(end(e)), e.q.k); n++; }
  return n;
}
