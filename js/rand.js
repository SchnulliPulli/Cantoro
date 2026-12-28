// What of a page is worth showing: finds the paper, on it the lines of notes, and what belongs to them (titles, names, verses).
// The table around a photo, the shadow at the fold, dirt of the copier and a footer far below do not count.
// Pure: L = brightness (0..255) of a small picture (about 420 px wide). Test: node tests/rand.test.mjs

const B = 10; // blocks of the paper map

/** all connected spots of a mask: [x0, y0, x1, y1, number of points of ink in it] */
function spots(M, w, h, ink) {
  const id = new Int32Array(w * h), st = new Int32Array(w * h), out = [];
  for (let s = 0; s < M.length; s++) {
    if (!M[s] || id[s]) continue; const k = out.length + 1, b = [w, h, 0, 0, 0]; let n = 0; st[n++] = s; id[s] = k;
    while (n) {
      const p = st[--n], x = p % w, y = (p / w) | 0; if (!ink || ink[p]) { if (x < b[0]) b[0] = x; if (x > b[2]) b[2] = x; if (y < b[1]) b[1] = y; if (y > b[3]) b[3] = y; b[4]++; }
      if (x && M[p - 1] && !id[p - 1]) { id[p - 1] = k; st[n++] = p - 1; } if (x < w - 1 && M[p + 1] && !id[p + 1]) { id[p + 1] = k; st[n++] = p + 1; }
      if (y && M[p - w] && !id[p - w]) { id[p - w] = k; st[n++] = p - w; } if (y < h - 1 && M[p + w] && !id[p + w]) { id[p + w] = k; st[n++] = p + w; }
    }
    out.push(b);
  }
  return out;
}

/** brightness of the paper block by block; 0 where there is no paper. Paper may get darker slowly (shadow), but not at once (edge) */
function paper(L, w, h) {
  const bw = Math.ceil(w / B), bh = Math.ceil(h / B), V = new Float32Array(bw * bh), H = new Uint16Array(256);
  for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) {
    H.fill(0); let n = 0; for (let y = j * B; y < Math.min(h, j * B + B); y++) for (let x = i * B; x < Math.min(w, i * B + B); x++) { H[L[y * w + x]]++; n++; }
    let v = 255; for (let k = n * 0.12; v > 0 && (k -= H[v]) > 0;) v--; V[j * bw + i] = v;
  }
  // ink that fills a whole block must not look like the edge of the paper: a block takes the brightest of its neighbours if it is small and alone
  const top = [...V].sort((a, b) => b - a)[Math.floor(V.length * 0.1)], P = new Float32Array(V.length), st = [];
  for (let k = 0; k < V.length; k++) if (V[k] >= top * 0.93) { P[k] = V[k]; st.push(k); }
  while (st.length) { const k = st.pop(), i = k % bw, j = (k / bw) | 0; for (const [a, b] of [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]]) { if (a < 0 || b < 0 || a >= bw || b >= bh) continue; const q = b * bw + a; if (!P[q] && V[q] > P[k] * 0.72 && V[q] > top * 0.18) { P[q] = V[q]; st.push(q); } } }
  // holes inside the paper are heavy print
  for (const s of holes(P, bw, bh)) for (const k of s) { const i = k % bw, j = (k / bw) | 0; let m = 0; for (let r = 1; !m && r < 9; r++) for (let b = j - r; b <= j + r; b++) for (let a = i - r; a <= i + r; a++) if (a >= 0 && b >= 0 && a < bw && b < bh && !s.has(b * bw + a)) m = Math.max(m, P[b * bw + a]); P[k] = m; }
  return { P, bw, bh };
}
function holes(P, bw, bh) {
  const seen = new Uint8Array(P.length), out = [];
  for (let s = 0; s < P.length; s++) {
    if (P[s] || seen[s]) continue; const set = new Set([s]), st = [s]; let edge = false; seen[s] = 1;
    while (st.length) { const k = st.pop(), i = k % bw, j = (k / bw) | 0; if (!i || !j || i === bw - 1 || j === bh - 1) edge = true; for (const [a, b] of [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]]) { if (a < 0 || b < 0 || a >= bw || b >= bh) continue; const q = b * bw + a; if (!P[q] && !seen[q]) { seen[q] = 1; set.add(q); st.push(q); } } }
    if (!edge && set.size < P.length * 0.12) out.push(set);
  }
  return out;
}

/** the part of a page with notes and text: [l, t, r, b] as shares of the page with a small margin, or null when nothing is worth cutting */
export function printed(L, w, h) {
  const { P, bw } = paper(L, w, h), I = new Uint8Array(w * h), at = (x, y) => P[((y / B) | 0) * bw + ((x / B) | 0)];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = at(x, y); if (!p || L[y * w + x] > p * 0.86) continue;
    if (x > 3 && !at(x - 4, y) || x < w - 4 && !at(x + 4, y) || y > 3 && !at(x, y - 4) || y < h - 4 && !at(x, y + 4)) continue; // the edge of the paper itself
    I[y * w + x] = 1;
  }
  // points that stand close together are one spot
  const rx = Math.max(3, Math.round(w * 0.012)), ry = Math.max(2, Math.round(w * 0.008)), T = new Uint8Array(w * h), M = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) { let last = -99; for (let x = 0; x < w; x++) { if (I[y * w + x]) { for (let k = Math.max(last + 1, x - rx); k <= x; k++) T[y * w + k] = 1; last = x; } else if (x - last <= rx) T[y * w + x] = 1; } }
  for (let x = 0; x < w; x++) { let last = -99; for (let y = 0; y < h; y++) { if (T[y * w + x]) { for (let k = Math.max(last + 1, y - ry); k <= y; k++) M[k * w + x] = 1; last = y; } else if (y - last <= ry) M[y * w + x] = 1; } }
  const S = spots(M, w, h, I).filter((s) => s[4] > 14), W = (s) => s[2] - s[0] + 1, D = (s) => s[3] - s[1] + 1, rim = (s) => s[0] < 3 || s[1] < 3 || s[2] > w - 4 || s[3] > h - 4;
  // lines of notes are wide and well filled
  const full = (s) => s[4] / (W(s) * D(s)), bar = (s) => W(s) > w * 0.2 && full(s) > 0.7, A = S.filter((s) => !bar(s) && W(s) > w * 0.28 && D(s) > w * 0.028 && full(s) > 0.05), box = (l) => l.reduce((a, s) => [Math.min(a[0], s[0]), Math.min(a[1], s[1]), Math.max(a[2], s[2]), Math.max(a[3], s[3])], [w, h, 0, 0]);
  let q; const word = (s) => !bar(s) && s[4] > 24 && W(s) > w * 0.018 && D(s) > 3 && full(s) > (W(s) > w * 0.06 ? 0.05 : 0.1) && !(rim(s) && (D(s) > W(s) || D(s) < 6)) && !(D(s) > W(s) * 2.5);
  // lines that run straight into the dark go on there (a hard shadow, the other half of a book): then nothing is cut at all
  const dark = (x0, y0, x1, y1) => { let n = 0, d = 0; for (let y = y0; y <= y1; y += 3) for (let x = x0; x <= x1; x += 3) { n++; if (!at(x, y)) d++; } return n > 3 && d > n * 0.5; }, G = 14, inside = (x, y) => x >= w * 0.04 && x < w * 0.96 && y >= h * 0.03 && y < h * 0.97;
  for (const s of A) { const mx = (s[0] + s[2]) >> 1, my = (s[1] + s[3]) >> 1; if (inside(s[0] - G, my) && dark(s[0] - G, s[1], s[0] - G, s[3]) || inside(s[2] + G, my) && dark(s[2] + G, s[1], s[2] + G, s[3]) || inside(mx, s[1] - G) && dark(s[0], s[1] - G, s[2], s[1] - G) || inside(mx, s[3] + G) && dark(s[0], s[3] + G, s[2], s[3] + G)) return null; }
  if (A.length) {
    q = box(A);
    // beside them: names of the voices, a brace; never a stripe along the edge
    for (const s of S) if (!A.includes(s) && word(s) && s[3] > q[1] && s[1] < q[3] && !(rim(s) && W(s) < w * 0.05)) { q[0] = Math.min(q[0], s[0]); q[2] = Math.max(q[2], s[2]); q[1] = Math.min(q[1], s[1]); q[3] = Math.max(q[3], s[3]); }
    // above and below, line by line outwards. A lonely page number and a one-line footer far away stay out
    const step = (dir) => {
      for (;;) {
        const l = S.filter((s) => word(s) && (dir < 0 ? s[1] < q[1] - 1 : s[3] > q[3] + 1)); if (!l.length) return;
        l.sort((a, b) => (dir < 0 ? b[3] - a[3] : a[1] - b[1])); const f = l[0], row = l.filter((s) => (dir < 0 ? s[3] > f[1] : s[1] < f[3])), r = box(row), gap = dir < 0 ? q[1] - r[3] : r[1] - q[3], more = l.length > row.length, wide = row.reduce((a, s) => a + W(s), 0);
        const last = dir < 0 ? r[3] < h * 0.09 : r[1] > h * 0.86, thin = r[3] - r[1] < w * 0.045;
        if (!more && thin && last && gap > w * 0.03 && (dir > 0 || wide < w * 0.12)) return;
        q = [Math.min(q[0], r[0]), Math.min(q[1], r[1]), Math.max(q[2], r[2]), Math.max(q[3], r[3])];
      }
    };
    step(-1); step(1);
  } else { const l = S.filter(word); if (!l.length) return null; q = box(l); if (q[2] - q[0] < w * 0.2 || q[3] - q[1] < h * 0.05) return null; }
  const c = [Math.max(0, q[0] / w - 0.014), Math.max(0, q[1] / h - 0.011), Math.min(1, (q[2] + 1) / w + 0.014), Math.min(1, (q[3] + 1) / h + 0.011)];
  for (const [i, min] of [[0, 0.6], [1, 0.35]]) { const d = min - (c[i + 2] - c[i]); if (d > 0) { c[i] = Math.max(0, Math.min(1 - min, c[i] - d / 2)); c[i + 2] = c[i] + min; } } // a page with few signs does not become huge
  const r = c.map((v) => +v.toFixed(4)); return (r[2] - r[0]) * (r[3] - r[1]) > 0.97 ? null : r;
}
