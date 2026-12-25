// Clef changes in the middle of a line: the small clefs often look different from what the network has learnt, and then
// whole bars get the wrong pitch. Every sheet brings its own pattern along: the big clefs at the start of the lines.
// They are laid over the staff in the size of a small clef, on the line they belong to. Staff lines are left out.
const BOX = { G: { line: 3, x: [-1.35, 1.35], y: [-4.2, 2.6] }, F: { line: 1, x: [-1.45, 1.6], y: [-1.05, 2.3] } };
const STEP = 0.16, SIZES = [0.64, 0.7, 0.76, 0.82, 0.88];
export const CLEFS = { on: 0.66 };

const grid = (B) => { const g = []; for (let v = B.y[0]; v <= B.y[1]; v += STEP) for (let u = B.x[0]; u <= B.x[1]; u += STEP) g.push([u, v]); return g; };
const onLine = (y) => { const r = Math.round(y); return r >= 0 && r <= 4 && Math.abs(y - r) < 0.15; };
function ink(img, x, y) { // bilinear, dark = 1
  const i = Math.floor(x), j = Math.floor(y); if (i < 0 || j < 0 || i + 1 >= img.w || j + 1 >= img.h) return 0; const a = x - i, b = y - j, p = j * img.w + i, g = img.gray;
  return 1 - (g[p] * (1 - a) * (1 - b) + g[p + 1] * a * (1 - b) + g[p + img.w] * (1 - a) * b + g[p + img.w + 1] * a * b) / 255;
}
const at = (img, st, B, x, z, u, v) => { const X = x + u * z * st.s, t = st.topAt(X), s = (st.botAt(X) - t) / 4; return ink(img, X, t + (B.line + v * z) * s); };
function match(img, st, B, T, x, z) {
  let n = 0, sa = 0, sb = 0, aa = 0, bb = 0, ab = 0;
  for (const [u, v, a] of T[z]) { const b = at(img, st, B, x, z, u, v); n++; sa += a; sb += b; aa += a * a; bb += b * b; ab += a * b; }
  const va = aa - (sa * sa) / n, vb = bb - (sb * sb) / n; return va > 0 && vb > n * 0.01 ? (ab - (sa * sb) / n) / Math.sqrt(va * vb) : 0;
}
/** All places where a small clef may stand: [{st, x, k, v}], the best first. */
export function smallClefs(img, staves, S) {
  const out = [];
  for (const k of ['G', 'F']) {
    const B = BOX[k], g = grid(B), src = staves.filter((st) => st.c0 && !st.c0.pale && st.c0.k[0] === k && st.c0.v > 0.6).sort((a, b) => b.c0.v - a.c0.v).slice(0, 6); if (!src.length) continue;
    // the pattern: the clefs of the line starts, laid on top of each other
    const one = (st, x) => g.map(([u, v]) => (onLine(B.line + v) ? -1 : at(img, st, B, x, 1, u, v))); let sum = one(src[0], src[0].c0.x), n = 1;
    for (const st of src.slice(1)) {
      let b = null, bv = 0; for (let d = -S * 0.6; d <= S * 0.6; d += 1) { const p = one(st, st.c0.x + d); let v = 0; p.forEach((q, i) => { if (q >= 0) v -= (q - sum[i] / n) ** 2; }); if (!b || v > bv) { b = p; bv = v; } }
      sum = sum.map((q, i) => (q < 0 ? q : q + b[i])); n++;
    }
    const T = {}; for (const z of SIZES) T[z] = g.map(([u, v], i) => [u, v, sum[i] / n, v]).filter(([, v, a]) => a >= 0 && !onLine(B.line + v * z));
    const C = {}; for (const z of [0.7, 0.82]) C[z] = T[z].filter((_, i) => i % 4 === 0); // a quick look first
    for (const st of staves) {
      const L = []; for (let x = st.left + S * 6; x < st.right - S * 0.5; x += 3) { let best = 0, bz = 0; for (const z of [0.7, 0.82]) { const v = match(img, st, B, C, x, z); if (v > best) { best = v; bz = z; } } L.push({ x, v: best, z: bz }); }
      L.forEach((q, i) => {
        if (q.v < 0.45 || L.some((o, j) => j !== i && Math.abs(j - i) * 3 < S * 1.5 && (o.v > q.v || (o.v === q.v && j < i)))) return;
        let b = { x: q.x, v: 0, z: 1 }; for (let x = q.x - 3; x <= q.x + 3; x += 1.5) for (const z of SIZES) { const v = match(img, st, B, T, x, z); if (v > b.v) b = { x, v, z }; }
        out.push({ st, k, ...b });
      });
    }
  }
  return out.sort((a, b) => b.v - a.v);
}
