// Photos of a sheet become pages like from a good scanner: light and shadows evened out, the edge of the table and
// fingers gone, staves level, ink black and sharp, white margins cut to the same measure on all pages.
// Pure computing: no dialog, no network.

export const LOOKS = [['sw', 'Schwarz-Weiß'], ['grau', 'Grau'], ['farbe', 'Farbe'], ['foto', 'Original']];
const sizeOf = (s) => [s.naturalWidth || s.width, s.naturalHeight || s.height];
const canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/** how far the staves lean, in degrees: the angle at which the rows of ink are sharpest */
export function leaning(src) {
  const [W, H] = sizeOf(src), k = 700 / Math.max(W, H), w = Math.round(W * k), h = Math.round(H * k), c = canvasOf(w, h), g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data, P = []; c.width = 0;
  const x0 = Math.round(w * 0.12), x1 = Math.round(w * 0.88), y0 = Math.round(h * 0.06), y1 = Math.round(h * 0.94), L = (x, y) => d[(y * w + x) * 4 + 1];
  // only thin things count (darker than what is above and below), so shadows and pictures say nothing
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x += 2) { const v = Math.min(L(x, y - 3), L(x, y + 3)) - L(x, y); if (v > 14) P.push(x - w / 2, y, Math.min(v, 60)); }
  if (P.length < 900) return 0; const R = new Float64Array(h * 2 + 200);
  const sharp = (deg) => { const t = Math.tan((deg * Math.PI) / 180); R.fill(0); let all = 0; for (let i = 0; i < P.length; i += 3) { const v = (P[i + 1] - P[i] * t) * 2 + 90, j = v | 0; if (j < 0 || j > R.length - 2) continue; R[j] += P[i + 2] * (1 - v + j); R[j + 1] += P[i + 2] * (v - j); all += P[i + 2]; } let s = 0; for (const v of R) s += v * v; return s / (all * all); };
  let at = 0, best = sharp(0) * 1.02; const all = [];
  for (let a = -14; a <= 14; a += 0.25) { const s = sharp(a); all.push(s); if (s > best) { best = s; at = a; } } const flat = all.sort((a, b) => a - b)[all.length >> 1]; const mid = at; for (let a = mid - 0.2; a <= mid + 0.21; a += 0.05) { const s = sharp(a); if (s > best) { best = s; at = a; } }
  return best < flat * 1.4 || Math.abs(at) < 0.12 ? 0 : +at.toFixed(2);
}

const smooth = (A, w, h, r, f) => { const o = new Float32Array(A.length), v = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { v.length = 0; for (let b = Math.max(0, y - r); b <= Math.min(h - 1, y + r); b++) for (let a = Math.max(0, x - r); a <= Math.min(w - 1, x + r); a++) v.push(A[b * w + a]); o[y * w + x] = f(v); } return o; };
const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length, rank = (q) => (v) => v.sort((a, b) => a - b)[Math.min(v.length - 1, (v.length * q) | 0)];

/** one page. look: sw, grau, farbe, foto; power 0…1: how black; turn: quarter turns by hand. Returns a canvas */
export function refine(src, { look = 'sw', power = 0.5, turn = 0, max = 2800, lean = null } = {}) {
  const [W0, H0] = sizeOf(src), k = Math.min(1, max / Math.max(W0, H0)), sw = Math.round(W0 * k), sh = Math.round(H0 * k), q = turn % 2, w = q ? sh : sw, h = q ? sw : sh, c = canvasOf(w, h), g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high'; g.translate(w / 2, h / 2); g.rotate((turn * Math.PI) / 2); g.drawImage(src, -sw / 2, -sh / 2, sw, sh); g.setTransform(1, 0, 0, 1, 0, 0);
  const deg = look === 'foto' ? 0 : lean ?? leaning(c);
  if (deg) { // levelled; the empty corners stay transparent and are left out below
    const o = canvasOf(w, h), og = o.getContext('2d', { willReadFrequently: true }), t = (-deg * Math.PI) / 180; og.imageSmoothingQuality = 'high'; og.translate(w / 2, h / 2); og.rotate(t); og.drawImage(c, -w / 2, -h / 2); g.clearRect(0, 0, w, h); g.drawImage(o, 0, 0); o.width = 0;
  }
  if (look === 'foto') return c;
  const id = g.getImageData(0, 0, w, h), d = id.data, N = w * h, n = Math.max(12, Math.round(Math.max(w, h) / 110)), cw = Math.ceil(w / n), ch = Math.ceil(h / n), C = cw * ch;
  // the paper: a high value per cell and colour
  let B = [0, 1, 2].map(() => new Float32Array(C));
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) for (let z = 0; z < 3; z++) {
    const H = new Uint16Array(256); let m = 0; for (let j = y * n; j < Math.min(h, (y + 1) * n); j += 2) for (let i = x * n; i < Math.min(w, (x + 1) * n); i += 2) { const p = (j * w + i) * 4; if (d[p + 3] < 250) continue; H[d[p + z]]++; m++; }
    if (m < n) { B[z][y * cw + x] = 0; continue; } let r = m * 0.12, v = 255; for (; v > 0; v--) if ((r -= H[v]) <= 0) break; B[z][y * cw + x] = v;
  }
  // cells at the edge that are not paper: table, fingers, the next sheet
  const lum = new Float32Array(C).map((_, i) => B[0][i] * 0.3 + B[1][i] * 0.59 + B[2][i] * 0.11), wide = smooth(lum, cw, ch, 1, rank(0.7)), S = [...lum].sort((a, b) => a - b), paper = S[(C * 0.6) | 0], inner = []; for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) if (x > cw * 0.25 && x < cw * 0.75 && y > ch * 0.25 && y < ch * 0.75) inner.push((B[0][y * cw + x] - B[2][y * cw + x]) / Math.max(20, lum[y * cw + x])); const tint = rank(0.5)(inner);
  const strange = (i) => wide[i] < paper * 0.42 || (B[0][i] - B[2][i]) / Math.max(20, lum[i]) > tint + 0.3, out = new Uint8Array(C), Q = [], deep = Math.round(Math.min(cw, ch) * 0.22), see = (x, y) => { if (x < 0 || y < 0 || x >= cw || y >= ch || Math.min(x, y, cw - 1 - x, ch - 1 - y) > deep) return; const i = y * cw + x; if (!out[i] && strange(i)) { out[i] = 1; Q.push(i); } };
  for (let x = 0; x < cw; x++) { see(x, 0); see(x, ch - 1); } for (let y = 0; y < ch; y++) { see(0, y); see(cw - 1, y); }
  while (Q.length) { const i = Q.pop(), x = i % cw, y = (i / cw) | 0; see(x - 1, y); see(x + 1, y); see(x, y - 1); see(x, y + 1); }
  // there the paper goes on as beside it
  B = B.map((A) => { let o = A; for (let r = 0; r < deep + 2; r++) { let left = 0; const p = o.slice(); for (let i = 0; i < C; i++) if (out[i] && !(out[i] === 2)) { const x = i % cw, y = (i / cw) | 0, v = []; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const j = (y + b) * cw + x + a; if (x + a >= 0 && x + a < cw && y + b >= 0 && y + b < ch && (!out[j] || p[j] < 0)) v.push(Math.abs(o[j])); } if (v.length) p[i] = -mean(v); else left++; } o = p; if (!left) break; } return smooth(smooth(o.map(Math.abs), cw, ch, 1, rank(0.7)), cw, ch, 1, mean); });
  // brightness of every pixel compared with its paper
  const V = new Uint8Array(N), P = look === 'farbe' ? [new Uint8Array(N), new Uint8Array(N), new Uint8Array(N)] : null, row = [0, 1, 2].map(() => new Float32Array(cw));
  for (let y = 0; y < h; y++) {
    const Y = Math.max(0, Math.min(ch - 1.001, y / n - 0.5)), j = Y | 0, fy = Y - j, j1 = Math.min(ch - 1, j + 1); for (let z = 0; z < 3; z++) for (let x = 0; x < cw; x++) row[z][x] = 235 / Math.max(24, B[z][j * cw + x] * (1 - fy) + B[z][j1 * cw + x] * fy);
    const oy = ((y / n) | 0) * cw;
    for (let x = 0, p = y * w * 4, i = y * w; x < w; x++, p += 4, i++) {
      if (d[p + 3] < 250 || out[oy + ((x / n) | 0)]) { V[i] = 0; d[p + 3] = 0; continue; } // dark for now, so that what hangs together with it goes, too
      const X = Math.max(0, Math.min(cw - 1.001, x / n - 0.5)), a = X | 0, fx = X - a, b = Math.min(cw - 1, a + 1), r = Math.min(255, d[p] * (row[0][a] * (1 - fx) + row[0][b] * fx)), gr = Math.min(255, d[p + 1] * (row[1][a] * (1 - fx) + row[1][b] * fx)), bl = Math.min(255, d[p + 2] * (row[2][a] * (1 - fx) + row[2][b] * fx));
      V[i] = r * 0.3 + gr * 0.59 + bl * 0.11; if (P) { P[0][i] = r; P[1][i] = gr; P[2][i] = bl; }
    }
  }
  // remains of what lies at the edge: thick dark things that touch it
  rim(V, w, h, P); for (let i = 0; i < N; i++) if (!d[i * 4 + 3]) { V[i] = 255; d[i * 4 + 3] = 255; if (P) P[0][i] = P[1][i] = P[2][i] = 255; }
  // how dark the ink is around here: faint print is made as black as strong print
  const m = n * 4, iw = Math.ceil(w / m), ih = Math.ceil(h / m), I = new Float32Array(iw * ih), G = new Uint32Array(256); for (let i = 0; i < N; i += 3) G[V[i]]++;
  const low = (H, part) => { let s = 0; for (let v = 0; v < 190; v++) s += H[v]; if (s < 25) return -1; let r = s * part; for (let v = 0; v < 190; v++) if ((r -= H[v]) <= 0) return v; return 190; }, all = Math.max(0, low(G, 0.25));
  for (let y = 0; y < ih; y++) for (let x = 0; x < iw; x++) { const H = new Uint32Array(256); for (let j = y * m; j < Math.min(h, (y + 1) * m); j += 2) for (let i = x * m; i < Math.min(w, (x + 1) * m); i += 2) H[V[j * w + i]]++; const v = low(H, 0.25); I[y * iw + x] = v < 0 ? all : Math.min(150, Math.max(all * 0.6, Math.min(v, all + 45))); }
  const J = smooth(I, iw, ih, 1, mean), hard = look === 'sw', amount = hard ? 1.1 + power * 0.8 : 0.8, white = 212 - (hard ? power * 4 : 0), lift = hard ? 0.62 - power * 0.5 : 0; // below `lift` of the way from paper to ink nothing is seen, above it all is black
  const lo = hard ? 0.1 + (1 - power) * 0.12 : 0.03, hi = hard ? 0.32 + lift * 0.75 : 1.02 - power * 0.35;
  const curve = (t) => { t = (t - lo) / (hi - lo); return t <= 0 ? 0 : t >= 1 ? 1 : hard ? t * t * (3 - 2 * t) : t; };
  // staff lines: thin in a photo and easily broken. Averaged along the row they stand out clearly, and where they go on
  // to the left and to the right they are filled up again (so nothing grows out of letters and dashes)
  const F = new Uint8Array(N), far = Math.max(12, Math.round(w / 45)), gap = Math.max(2, Math.round(h / 800));
  for (let y = 0; y < h; y++) { const o = y * w, e = o + w - 1; let sum = 0; for (let x = 0; x < far; x++) sum += V[Math.min(e, o + x)]; for (let x = 0; x < w; x++) { F[o + x] = sum / far; sum += V[Math.min(e, o + x + far)] - V[o + x]; } }
  for (let y = 0; y < h; y++) {
    const Y = Math.max(0, Math.min(ih - 1.001, y / m - 0.5)), j = Y | 0, fy = Y - j, j1 = Math.min(ih - 1, j + 1), up = Math.max(0, y - 2) * w, dn = Math.min(h - 1, y + 2) * w;
    for (let x = 0, i = y * w, p = i * 4; x < w; x++, i++, p += 4) {
      const ua = Math.max(0, y - gap) * w + x, da = Math.min(h - 1, y + gap) * w + x, bk = Math.min(x, far - 1), line = Math.min(Math.min(F[ua], F[da]) - F[i], Math.min(F[ua - bk], F[da - bk]) - F[i - bk]), v = V[i] - (line > 9 ? Math.min(70, (line - 9) * 2.6) : 0); if (v > 236) { d[p] = d[p + 1] = d[p + 2] = 255; continue; }
      const X = Math.max(0, Math.min(iw - 1.001, x / m - 0.5)), a = X | 0, fx = X - a, b = Math.min(iw - 1, a + 1), ink = (J[j * iw + a] * (1 - fx) + J[j * iw + b] * fx) * (1 - fy) + (J[j1 * iw + a] * (1 - fx) + J[j1 * iw + b] * fx) * fy;
      const l = x > 1 ? x - 2 : 0, r = x < w - 2 ? x + 2 : w - 1, blur = (V[y * w + l] + V[y * w + r] + V[up + x] + V[dn + x]) / 4, s = v + (v - blur) * amount * 0.6, t = curve((white - s) / Math.max(40, white - ink));
      if (P) { const u = Math.max(P[0][i], P[1][i], P[2][i]) - Math.min(P[0][i], P[1][i], P[2][i]), f = Math.min(1, Math.max(0, (u - 26) / 40)); for (let z = 0; z < 3; z++) { const o = 255 * (1 - t); d[p + z] = o * (1 - f) + Math.min(255, Math.max(0, (P[z][i] - 25) * 1.18)) * f; } } else d[p] = d[p + 1] = d[p + 2] = 255 * (1 - t);
    }
  }
  g.putImageData(id, 0, 0); return c;
}
/** thick dark shapes that touch the edge become paper; staves, slurs and brackets are far too thin to be meant */
function rim(V, w, h, P) {
  const s = Math.max(2, Math.round(Math.max(w, h) / 350)), a = Math.floor(w / s), b = Math.floor(h / s), M = new Uint8Array(a * b); // a small mask, dark where nearly the whole cell is dark
  for (let y = 0; y < b; y++) for (let x = 0; x < a; x++) { let t = 0; for (let j = 0; j < s; j += 2) for (let i = 0; i < s; i += 2) t += V[(y * s + j) * w + x * s + i] < 165; M[y * a + x] = t >= Math.ceil(s / 2) ** 2 * 0.7 ? 1 : 0; }
  const K = new Uint8Array(a * b), R = 1; for (let y = R; y < b - R; y++) for (let x = R; x < a - R; x++) { let all = 1; for (let j = -R; j <= R && all; j++) for (let i = -R; i <= R; i++) if (!M[(y + j) * a + x + i]) { all = 0; break; } K[y * a + x] = all; }
  const deep = Math.round(Math.min(a, b) * 0.2), seen = new Uint8Array(a * b), Q = [], see = (x, y) => { if (x < R || y < R || x >= a - R || y >= b - R || Math.min(x, y, a - 1 - x, b - 1 - y) > deep) return; const i = y * a + x; if (K[i] && !seen[i]) { seen[i] = 1; Q.push(i); } };
  for (let e = R; e < R + 3; e++) { for (let x = 0; x < a; x++) { see(x, e); see(x, b - 1 - e); } for (let y = 0; y < b; y++) { see(e, y); see(a - 1 - e, y); } }
  while (Q.length) { const i = Q.pop(), x = i % a, y = (i / a) | 0; see(x - 1, y); see(x + 1, y); see(x, y - 1); see(x, y + 1); }
  for (let y = 0; y < b; y++) for (let x = 0; x < a; x++) if (seen[y * a + x]) for (let j = Math.max(0, (y - 3) * s); j < Math.min(h, (y + 4) * s); j++) { const f = Math.max(0, (x - 3) * s), t = Math.min(w, (x + 4) * s); V.fill(255, j * w + f, j * w + t); if (P) for (const p of P) p.fill(255, j * w + f, j * w + t); }
}

/** everything printed, also the footer, because here the rest is gone for good (for showing pages: js/rand.js): [l, t, r, b] with a small margin, or null when nothing is worth cutting */
function inkBox(cv) {
  const w = cv.width, h = cv.height, d = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, L = new Uint8Array(w * h), H = new Uint32Array(256), col = new Uint16Array(w), row = new Uint16Array(h);
  for (let i = 0, k = 0; k < L.length; i += 4, k++) H[(L[k] = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11)]++;
  let paper = 255; for (let n = 0; paper > 0; paper--) if ((n += H[paper]) > L.length * 0.5) break; const ink = paper - 45; if (paper < 110) return null; // a dark photo stays whole
  for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k++) if (L[k] < ink) { col[x]++; row[y]++; }
  const rim = (a, len) => { const m = Math.round(a.length * 0.015), max = Math.round(a.length * 0.06), side = (g) => { let i = 0; while (i < max && a[g(i)] > len * 0.45) i++; return i ? i + 2 : m; }; return [side((i) => i), a.length - 1 - side((i) => a.length - 1 - i)]; };
  const [x0, x1] = rim(col, h), [y0, y1] = rim(row, w); col.fill(0); row.fill(0); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (L[y * w + x] < ink) { col[x]++; row[y]++; }
  const l = col.findIndex((n) => n > 1), t = row.findIndex((n) => n > 1); let r = w - 1, b = h - 1; while (r > 0 && col[r] < 2) r--; while (b > 0 && row[b] < 2) b--; if (l < 0 || t < 0 || r - l < w * 0.2 || b - t < h * 0.05) return null;
  const q = [Math.max(0, l / w - 0.015), Math.max(0, t / h - 0.012), Math.min(1, (r + 1) / w + 0.015), Math.min(1, (b + 1) / h + 0.012)];
  for (const [i, min] of [[0, 0.6], [1, 0.35]]) { const d = min - (q[i + 2] - q[i]); if (d > 0) { q[i] = Math.max(0, Math.min(1 - min, q[i] - d / 2)); q[i + 2] = q[i] + min; } } // a page with few signs does not become huge
  const c = q.map((v) => +v.toFixed(4)); return (c[2] - c[0]) * (c[3] - c[1]) > 0.97 ? null : c;
}

/** what is printed on the finished page, as fractions; null: leave the page whole */
export function boxOf(c) {
  const k = 640 / Math.max(c.width, c.height), s = canvasOf(Math.round(c.width * k), Math.round(c.height * k)), g = s.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, s.width, s.height); const b = inkBox(s); s.width = 0; return b;
}
/** the parts to cut out, in pixels. P: [{ w, h, box }]. Pages of nearly the same size get exactly the same one, so nothing jumps while turning */
export function cuts(P) {
  const L = P.map(({ w, h, box }) => { const b = box || [0, 0, 1, 1], m = box ? Math.max(w, h) * 0.012 : 0, x = Math.max(0, b[0] * w - m), y = Math.max(0, b[1] * h - m); return { x, y, w: Math.min(w, b[2] * w + m) - x, h: Math.min(h, b[3] * h + m) - y, W: w, H: h }; });
  // measured in widths of the page, because two photos of the same paper never have the same number of pixels
  const rw = L.map((c) => c.w / c.W), rh = L.map((c) => c.h / c.W), mw = Math.max(...rw), mh = Math.max(...rh);
  return L.map((c, i) => {
    const same = L.every((o) => Math.abs(o.H / o.W - c.H / c.W) < 0.04), tw = same && rw[i] > mw * 0.8 ? mw * c.W : c.w, th = same && rh[i] > mh * 0.8 ? Math.min(c.H, mh * c.W) : c.h;
    const x = Math.max(0, Math.min(c.W - tw, c.x - (tw - c.w) / 2)), y = Math.max(0, Math.min(c.H - th, c.y)); return { x: Math.round(x), y: Math.round(y), w: Math.round(Math.min(tw, c.W)), h: Math.round(Math.min(th, c.H)) };
  });
}
