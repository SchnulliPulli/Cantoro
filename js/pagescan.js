// Finding a sheet of paper in a camera picture, setting it straight (perspective), judging sharpness and
// light, and deciding when the automatic shutter fires. Pure computing: no dialog, no network.
// quad: corners as fractions of the picture, in the order top left, top right, bottom right, bottom left.

const sizeOf = (s) => [s.naturalWidth || s.videoWidth || s.displayWidth || s.width, s.naturalHeight || s.videoHeight || s.displayHeight || s.height];
const canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// small grey copy (long side max px); canvases are used again, this runs several times per second
const pool = {};
export function smallGray(src, max = 320) {
  const [W, H] = sizeOf(src), k = Math.min(1, max / Math.max(W, H)), w = Math.max(8, Math.round(W * k)), h = Math.max(8, Math.round(H * k));
  const get = (n, a, b) => { const c = pool[n] || (pool[n] = canvasOf(a, b)); if (c.width !== a || c.height !== b) { c.width = a; c.height = b; } return c; };
  let s = src;
  if (k < 0.45) { const m = get('m' + max, w * 2, h * 2), g = m.getContext('2d'); g.imageSmoothingQuality = 'medium'; g.drawImage(src, 0, 0, w * 2, h * 2); s = m; }
  const c = get('s' + max, w, h), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(s, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data, gray = new Uint8ClampedArray(w * h);
  for (let i = 0, j = 0; i < gray.length; i++, j += 4) gray[i] = (d[j] * 77 + d[j + 1] * 151 + d[j + 2] * 28) >> 8;
  return { gray, w, h };
}

function integral({ gray, w, h }) {
  const I = new Float64Array((w + 1) * (h + 1)), W = w + 1;
  for (let y = 0; y < h; y++) { let r = 0; for (let x = 0; x < w; x++) { r += gray[y * w + x]; I[(y + 1) * W + x + 1] = I[y * W + x + 1] + r; } }
  return { I, W, mean: (x0, y0, x1, y1) => { x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(w, x1); y1 = Math.min(h, y1); const n = (x1 - x0) * (y1 - y0); return n > 0 ? (I[y1 * W + x1] - I[y0 * W + x1] - I[y1 * W + x0] + I[y0 * W + x0]) / n : 0; } };
}

// The outline of the sheet. Each side is a long line with the brighter side inside. Staves do not disturb:
// both sides of a staff line are equally bright when a few pixels are averaged.
export function findPage(im) {
  const { w, h } = im, S = integral(im), R = 5, B = 2;
  const gx = new Float32Array(w * h), gy = new Float32Array(w * h);
  for (let y = 3; y < h - 3; y++) for (let x = 3; x < w - 3; x++) {
    const i = y * w + x;
    gx[i] = S.mean(x + 1, y - B, x + 1 + R, y + B + 1) - S.mean(x - R, y - B, x, y + B + 1);
    gy[i] = S.mean(x - B, y + 1, x + B + 1, y + 1 + R) - S.mean(x - B, y - R, x + B + 1, y);
  }
  const light = S.mean(0, 0, w, h), thr = Math.max(4.5, light * 0.04);
  // four families of lines: top (brighter below), bottom, left (brighter to the right), right
  const A = 36, step = Math.PI / 180, D = w + h, NB = Math.ceil(D / 1.5) + 2;
  const tan = Array.from({ length: 2 * A + 1 }, (_, i) => Math.tan((i - A) * step)), cos = tan.map((t) => 1 / Math.hypot(1, t));
  const fam = [0, 1, 2, 3].map(() => new Float32Array((2 * A + 1) * NB));
  for (let y = 4; y < h - 4; y++) for (let x = 4; x < w - 4; x++) {
    const i = y * w + x, a = gx[i], b = gy[i], ax = Math.abs(a), ay = Math.abs(b);
    if (ay > thr && ay * 1.35 >= ax && ay >= Math.abs(gy[i - w]) && ay > Math.abs(gy[i + w])) vote(fam[b > 0 ? 0 : 1], -a / b, x - w / 2, y, ay);
    if (ax > thr && ax * 1.35 >= ay && ax >= Math.abs(gx[i - 1]) && ax > Math.abs(gx[i + 1])) vote(fam[a > 0 ? 2 : 3], -b / a, y - h / 2, x, ax);
  }
  // line: v = c + t * u (u along the side, measured from the middle of the picture)
  function vote(H, slope, u, v, g) {
    const at = Math.round(Math.atan(slope) / step) + A, s = Math.min(g, 45) ** 0.5;
    for (let k = Math.max(0, at - 7); k <= Math.min(2 * A, at + 7); k++) { const c = (v - tan[k] * u + D * 0.25) / 1.5; if (c >= 1 && c < NB - 2) { const j = c | 0, f = c - j; H[k * NB + j] += s * (1 - f); H[k * NB + j + 1] += s * f; } }
  }
  const lines = fam.map((H) => {
    const L = [];
    for (let n = 0; n < 9; n++) {
      let b = 0, bi = -1; for (let i = 0; i < H.length; i++) if (H[i] > b) { b = H[i]; bi = i; }
      if (bi < 0 || (L.length && b < L[0].v * 0.12)) break;
      const k = Math.floor(bi / NB), j = bi % NB; L.push({ t: tan[k], c: j * 1.5 - D * 0.25, v: b });
      for (let q = Math.max(0, k - 5); q <= Math.min(2 * A, k + 5); q++) for (let r = Math.max(0, j - 4); r <= Math.min(NB - 1, j + 4); r++) H[q * NB + r] = 0;
    }
    return L;
  });
  if (lines.some((l) => !l.length)) return null;
  const cross = (hz, vt) => { // y = c + t(x - w/2), x = C + T(y - h/2)
    const x = (vt.c + vt.t * (hz.c - hz.t * (w / 2) - h / 2)) / (1 - vt.t * hz.t); return [x, hz.c + hz.t * (x - w / 2)];
  };
  // share of a side along which the brightness really changes, and by how much
  const side = (p, q, F, sg) => {
    const n = 36, vert = F === gx; let s = 0, sum = 0;
    for (let i = 1; i < n; i++) {
      const x = p[0] + ((q[0] - p[0]) * i) / n, y = p[1] + ((q[1] - p[1]) * i) / n; let b = 0;
      for (let d = -2; d <= 2; d++) { const X = Math.round(vert ? x + d : x), Y = Math.round(vert ? y : y + d); if (X > 2 && Y > 2 && X < w - 3 && Y < h - 3) b = Math.max(b, sg * F[Y * w + X]); }
      if (b > thr) { s++; sum += b; }
    }
    return [s / (n - 1), sum / Math.max(1, s)];
  };
  // a real sheet ends at its corners: where two sides run on beyond them, the end is missing in the picture
  const on = (p, q, F, sg) => { // continuation from q away from p
    const l = dist(p, q), dx = (q[0] - p[0]) / l, dy = (q[1] - p[1]) / l, vert = F === gx; let s = 0, n = 0;
    for (let d = 7; d < 7 + l * 0.12; d++) {
      const x = q[0] + dx * d, y = q[1] + dy * d; if (x < 5 || y < 5 || x > w - 6 || y > h - 6) break; n++;
      let b = 0; for (let e = -2; e <= 2; e++) b = Math.max(b, sg * F[Math.round(vert ? y : y + e) * w + Math.round(vert ? x + e : x)] || 0); if (b > thr) s++;
    }
    return n < 5 ? null : s / n;
  };
  const runsOn = (q) => {
    const e = [[on(q[3], q[0], gx, 1), on(q[2], q[1], gx, -1)], [on(q[0], q[3], gx, 1), on(q[1], q[2], gx, -1)], [on(q[1], q[0], gy, 1), on(q[2], q[3], gy, -1)], [on(q[0], q[1], gy, 1), on(q[3], q[2], gy, -1)]];
    // … and beyond the end it is as bright as on the sheet
    const lum = (i, d) => { // side i (0 top, 1 bottom, 2 left, 3 right), d pixels outwards
      const [a, b, sx, sy] = [[q[0], q[1], 0, -1], [q[3], q[2], 0, 1], [q[0], q[3], -1, 0], [q[1], q[2], 1, 0]][i], v = [];
      for (let t = 0.1; t < 0.91; t += 0.04) for (const e of [d, d * 1.5]) { const x = a[0] + (b[0] - a[0]) * t + sx * e, y = a[1] + (b[1] - a[1]) * t + sy * e; if (x > 2 && y > 2 && x < w - 3 && y < h - 3) v.push(S.mean(x - 1 | 0, y - 1 | 0, (x + 2) | 0, (y + 2) | 0)); }
      return v.length < 8 ? null : v.sort((m, n) => m - n)[(v.length * 0.75) | 0];
    };
    return e.some(([a, b], i) => { if (!((a ?? b ?? 0) > 0.55 && (b ?? a ?? 0) > 0.55)) return false; const o = lum(i, 9), n = lum(i, -9); return o != null && n != null && o > n * 0.9; });
  };
  let best = null;
  const M = 2, inside = (p) => p[0] > -M && p[1] > -M && p[0] < w + M && p[1] < h + M;
  for (const T of lines[0]) for (const Bt of lines[1]) {
    if (Bt.c - T.c < h * 0.25) continue;
    for (const L of lines[2]) for (const Rt of lines[3]) {
      if (Rt.c - L.c < w * 0.25) continue;
      const q = [cross(T, L), cross(T, Rt), cross(Bt, Rt), cross(Bt, L)];
      if (!q.every(inside) || !shapeOk(q)) continue;
      const area = areaOf(q) / (w * h); if (area < 0.12) continue;
      const s = [side(q[0], q[1], gy, 1), side(q[3], q[2], gy, -1), side(q[0], q[3], gx, 1), side(q[1], q[2], gx, -1)];
      const min = Math.min(...s.map((x) => x[0])); if (min < 0.55) continue;
      const mean = s.reduce((a, x) => a + x[0], 0) / 4, con = Math.min(1, s.reduce((a, x) => a + x[1], 0) / 4 / 40);
      const v = (min * 0.5 + mean * 0.5) * (0.55 + 0.45 * Math.sqrt(area)) * (0.8 + 0.2 * con);
      if (!best || v > best.v) best = { v, q, min, mean, area };
    }
  }
  if (!best || best.mean < 0.72 || runsOn(best.q)) return null;
  return { quad: best.q.map(([x, y]) => [clamp01(x / w), clamp01(y / h)]), score: best.min * 0.5 + best.mean * 0.5, area: best.area };
}
const clamp01 = (v) => Math.max(0, Math.min(1, v));
export const areaOf = (q) => Math.abs(q.reduce((a, p, i) => { const n = q[(i + 1) % 4]; return a + p[0] * n[1] - n[0] * p[1]; }, 0)) / 2;
// convex, corners between 50° and 130°, opposite sides not too different
export function shapeOk(q) {
  for (let i = 0; i < 4; i++) {
    const a = q[(i + 3) % 4], b = q[i], c = q[(i + 1) % 4], u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]], l = Math.hypot(...u) * Math.hypot(...v);
    if (!l || Math.abs((u[0] * v[0] + u[1] * v[1]) / l) > 0.64 || v[0] * u[1] - v[1] * u[0] <= 0) return false;
  }
  const r = (a, b) => Math.min(a, b) / Math.max(a, b);
  return r(dist(q[0], q[1]), dist(q[3], q[2])) > 0.45 && r(dist(q[0], q[3]), dist(q[1], q[2])) > 0.45;
}

// the exact outline in a photo: found small, then every side fitted again in a larger copy
export function findPageIn(src) {
  const f = findPage(smallGray(src, 320)); if (!f) return null;
  const im = smallGray(src, 1200), { w, h } = im, S = integral(im), P = f.quad.map(([x, y]) => [x * w, y * h]), rng = Math.ceil(Math.max(w, h) / 320) * 2 + 3;
  const fit = (p, q, vert, sg) => {
    const pts = [];
    for (let i = 2; i < 58; i++) {
      const x = Math.round(p[0] + ((q[0] - p[0]) * i) / 59), y = Math.round(p[1] + ((q[1] - p[1]) * i) / 59); let b = 0, at = null;
      for (let d = -rng; d <= rng; d++) {
        const X = vert ? x + d : x, Y = vert ? y : y + d; if (X < 8 || Y < 8 || X > w - 9 || Y > h - 9) continue;
        const g = sg * (vert ? S.mean(X, Y - 3, X + 7, Y + 4) - S.mean(X - 7, Y - 3, X, Y + 4) : S.mean(X - 3, Y, X + 4, Y + 7) - S.mean(X - 3, Y - 7, X + 4, Y)); if (g > b) { b = g; at = vert ? [Y, X] : [X, Y]; }
      }
      if (at && b > 5) pts.push(at);
    }
    let use = pts, L = null;
    for (let r = 0; r < 4 && use.length >= 8; r++) {
      const n = use.length, mu = use.reduce((a, t) => a + t[0], 0) / n, mv = use.reduce((a, t) => a + t[1], 0) / n;
      let c = 0, v = 0; for (const t of use) { c += (t[0] - mu) * (t[1] - mv); v += (t[0] - mu) ** 2; }
      const m = v ? c / v : 0; L = { m, c: mv - m * mu };
      const e = pts.map((t) => Math.abs(t[1] - L.c - L.m * t[0])), lim = Math.max(1.5, [...e].sort((a, b) => a - b)[e.length >> 1] * 2); use = pts.filter((_, i) => e[i] <= lim);
    }
    if (L) return L;
    const [a, b] = vert ? [[p[1], p[0]], [q[1], q[0]]] : [p, q], m = (b[1] - a[1]) / (b[0] - a[0] || 1); return { m, c: a[1] - m * a[0] };
  };
  const T = fit(P[0], P[1], false, 1), B = fit(P[3], P[2], false, -1), L = fit(P[0], P[3], true, 1), R = fit(P[1], P[2], true, -1);
  const X = (hz, vt) => { const x = (vt.c + vt.m * hz.c) / (1 - vt.m * hz.m); return [x, hz.c + hz.m * x]; };
  const q = [X(T, L), X(T, R), X(B, R), X(B, L)];
  if (shapeOk(q) && q.every((p, i) => dist(p, P[i]) < Math.max(w, h) * 0.04)) f.quad = q.map(([x, y]) => [clamp01(x / w), clamp01(y / h)]);
  return f;
}

// width : height of the real sheet, worked out from the perspective; close to A4 it is A4
export function aspectOf(quad, W, H) {
  const P = quad.map(([x, y]) => [x * W - W / 2, y * H - H / 2, 1]), [m1, m2, m4, m3] = P;
  const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const plain = (dist(m1, m2) + dist(m3, m4)) / (dist(m1, m3) + dist(m2, m4)); let r = plain;
  const k2 = dt(cr(m1, m4), m3) / dt(cr(m2, m4), m3), k3 = dt(cr(m1, m4), m2) / dt(cr(m3, m4), m2);
  const n2 = m2.map((v, i) => k2 * v - m1[i]), n3 = m3.map((v, i) => k3 * v - m1[i]);
  if (Math.abs(n2[2]) > 0.02 && Math.abs(n3[2]) > 0.02) {
    const f2 = -(n2[0] * n3[0] + n2[1] * n3[1]) / (n2[2] * n3[2]);
    if (f2 > (0.4 * Math.max(W, H)) ** 2 && f2 < (4 * Math.max(W, H)) ** 2) r = Math.sqrt(((n2[0] ** 2 + n2[1] ** 2) / f2 + n2[2] ** 2) / ((n3[0] ** 2 + n3[1] ** 2) / f2 + n3[2] ** 2));
  }
  if (!(r > plain * 0.7 && r < plain * 1.45)) r = plain;
  for (const a of [Math.SQRT1_2, Math.SQRT2]) if (Math.abs(r / a - 1) < 0.09) return a;
  return r;
}
// unit square -> quad (pixels)
function homography([[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
  const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, d = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / d, h = (dx1 * sy - sx * dy1) / d;
  return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h];
}
// cut out and straightened; half 0 / 1 = left / right page of an open book
export function warpPage(src, quad, { max = 3200, half = null } = {}) {
  const [W0, H0] = sizeOf(src), full = [[0, 0], [1, 0], [1, 1], [0, 1]], Q = quad || full;
  // the corners in real pixels tell how large the result may be
  const px = Q.map(([x, y]) => [x * W0, y * H0]), long = Math.max(dist(px[0], px[1]), dist(px[3], px[2]), dist(px[0], px[3]), dist(px[1], px[2]));
  const asp = quad ? aspectOf(Q, W0, H0) : W0 / H0; let h = asp > 1 ? long / asp : long, w = h * asp; const k = Math.min(1, max / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k);
  const s = Math.min(1, k * 1.35), W = Math.round(W0 * s), H = Math.round(H0 * s), c = canvasOf(W, H), g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, W, H);
  const a = new Uint32Array(g.getImageData(0, 0, W, H).data.buffer); c.width = 0;
  const x0 = half === 1 ? w >> 1 : 0, ow = half == null ? w : half ? w - (w >> 1) : w >> 1, o = canvasOf(ow, h), og = o.getContext('2d'), id = og.createImageData(ow, h), out = new Uint32Array(id.data.buffer);
  const M = homography(Q.map(([x, y]) => [x * (W - 1), y * (H - 1)]));
  for (let y = 0; y < h; y++) {
    const v = (y + 0.5) / h;
    for (let x = 0; x < ow; x++) {
      const u = (x + x0 + 0.5) / w, z = 1 / (M[6] * u + M[7] * v + 1), X = Math.max(0, Math.min(W - 1.001, (M[0] * u + M[1] * v + M[2]) * z)), Y = Math.max(0, Math.min(H - 1.001, (M[3] * u + M[4] * v + M[5]) * z));
      const i = X | 0, j = Y | 0, fx = ((X - i) * 256) | 0, fy = ((Y - j) * 256) | 0, p = j * W + i, A = a[p], B = a[p + 1], C = a[p + W], E = a[p + W + 1];
      const wa = (256 - fx) * (256 - fy), wb = fx * (256 - fy), wc = (256 - fx) * fy, we = fx * fy;
      const r = ((A & 255) * wa + (B & 255) * wb + (C & 255) * wc + (E & 255) * we) >>> 16, gr = (((A >> 8) & 255) * wa + ((B >> 8) & 255) * wb + ((C >> 8) & 255) * wc + ((E >> 8) & 255) * we) >>> 16, bl = (((A >> 16) & 255) * wa + ((B >> 16) & 255) * wb + ((C >> 16) & 255) * wc + ((E >> 16) & 255) * we) >>> 16;
      out[y * ow + x] = (255 << 24) | (bl << 16) | (gr << 8) | r;
    }
  }
  og.putImageData(id, 0, 0);
  return o;
}

// how sharp the printing is: the steepest changes from one pixel to the next, compared with the contrast
// between paper and ink (about 1 = a sharp edge in one pixel). Judged in the middle part of the sheet.
export function sharpness(im, quad = null) {
  const { gray, w, h } = im, q = quad || [[0, 0], [1, 0], [1, 1], [0, 1]], xs = q.map((p) => p[0]), ys = q.map((p) => p[1]);
  const mx = (Math.max(...xs) - Math.min(...xs)) * 0.12, my = (Math.max(...ys) - Math.min(...ys)) * 0.1;
  const X0 = Math.max(2, Math.round((Math.min(...xs) + mx) * w)), X1 = Math.min(w - 2, Math.round((Math.max(...xs) - mx) * w)), Y0 = Math.max(2, Math.round((Math.min(...ys) + my) * h)), Y1 = Math.min(h - 2, Math.round((Math.max(...ys) - my) * h));
  const G = new Uint32Array(256), V = new Uint32Array(256); let n = 0;
  for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) { const i = y * w + x; G[Math.max(Math.abs(gray[i + 1] - gray[i]), Math.abs(gray[i + w] - gray[i]))]++; V[gray[i]]++; n++; }
  const pct = (H, f) => { let c = n * f; for (let v = 0; v < 256; v++) { c -= H[v]; if (c <= 0) return v; } return 255; };
  const paper = pct(V, 0.7), ink = pct(V, 0.01);
  return { sharp: pct(G, 0.992) / Math.max(12, paper - ink), paper, contrast: paper - ink };
}

// a tiny picture of the sheet itself, to notice whether another page lies there
export function signature(im, quad) {
  const N = 28, M = 40, o = new Float32Array(N * M), P = homography(quad.map(([x, y]) => [x * (im.w - 1), y * (im.h - 1)]));
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { let s = 0; for (let q = 0; q < 9; q++) { const u = 0.05 + (0.9 * (i + (q % 3) / 3)) / N, v = 0.05 + (0.9 * (j + ((q / 3) | 0) / 3)) / M, z = 1 / (P[6] * u + P[7] * v + 1); s += im.gray[Math.round((P[3] * u + P[4] * v + P[5]) * z) * im.w + Math.round((P[0] * u + P[1] * v + P[2]) * z)]; } o[j * N + i] = s / 9; }
  // without the light: compared with the neighbourhood
  const S = integral({ gray: o, w: N, h: M }), r = o.map((v, i) => { const x = i % N, y = (i / N) | 0; return v - S.mean(x - 4, y - 4, x + 5, y + 5); });
  const l = Math.sqrt(r.reduce((a, v) => a + v * v, 0)) || 1; return r.map((v) => v / l);
}
// 1 = the same page (it may have moved a little)
export function sameness(a, b) {
  let best = -1; const N = 28, M = 40;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { let s = 0; for (let y = 1; y < M - 1; y++) for (let x = 1; x < N - 1; x++) s += a[y * N + x] * b[(y + dy) * N + x + dx]; best = Math.max(best, s); }
  return best;
}

// the automatic shutter: fires when the whole sheet lies still and sharp in the picture, then waits for another page
export class AutoShot {
  constructor({ hold = 900 } = {}) { this.hold = hold; this.last = null; this.reset(); }
  reset() { this.q = null; this.since = 0; this.top = 0; this.lost = 0; }
  // f: { quad, area, sharp, paper, sig } of one video frame, t in ms -> { hint, p: 0…1, fire }
  update(f, t) {
    if (!f || !f.quad) {
      if (++this.lost > 2) { this.q = null; this.since = 0; }
      return { hint: 'search', p: 0 };
    }
    this.lost = 0;
    const move = this.q ? Math.max(...f.quad.map((p, i) => dist(p, this.q[i]))) : 1;
    // follow slowly, so that a slow drift also counts as movement
    if (move > 0.018) { this.q = f.quad; this.since = t; } else this.q = this.q.map((p, i) => [p[0] * 0.8 + f.quad[i][0] * 0.2, p[1] * 0.8 + f.quad[i][1] * 0.2]);
    this.top = Math.max(this.top * 0.985, f.sharp);
    if (f.paper < 55) { this.since = t; return { hint: 'dark', p: 0 }; }
    if (f.area < 0.3) { this.since = t; return { hint: 'near', p: 0 }; }
    if (this.last && sameness(this.last, f.sig) > 0.72) { this.since = t; return { hint: 'done', p: 0 }; }
    if (f.sharp < this.top * 0.72) { this.since = t; return { hint: 'focus', p: 0 }; }
    const p = Math.min(1, (t - this.since) / this.hold);
    return { hint: 'hold', p, fire: p >= 1 };
  }
  taken(sig) { this.last = sig || null; this.reset(); }
}

// a page as it leaves a copier: shadows gone, paper white, ink dark
export function cleanPage(src, max = 2400) {
  const [W0, H0] = sizeOf(src), k = Math.min(1, max / Math.max(W0, H0)), w = Math.round(W0 * k), h = Math.round(H0 * k), c = canvasOf(w, h), g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, w, h);
  const id = g.getImageData(0, 0, w, h), d = id.data, n = 24, cw = Math.ceil(w / n), ch = Math.ceil(h / n), bg = new Float32Array(cw * ch);
  // paper brightness per cell: a high value of the cell, then the brightest neighbours, smoothed
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const H = new Uint16Array(256); let m = 0; for (let j = y * n; j < Math.min(h, (y + 1) * n); j += 2) for (let i = x * n; i < Math.min(w, (x + 1) * n); i += 2) { const p = (j * w + i) * 4; H[(d[p] * 77 + d[p + 1] * 151 + d[p + 2] * 28) >> 8]++; m++; } let q = m * 0.2, v = 255; for (; v > 0; v--) { q -= H[v]; if (q <= 0) break; } bg[y * cw + x] = v; }
  const pass = (A, r, f) => A.map((_, i) => { const x = i % cw, y = (i / cw) | 0, v = []; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (x + a >= 0 && y + b >= 0 && x + a < cw && y + b < ch) v.push(A[(y + b) * cw + x + a]); return f(v); });
  const B = pass(pass(bg, 1, (v) => v.sort((a, b) => a - b)[(v.length * 0.7) | 0]), 1, (v) => v.reduce((a, b) => a + b, 0) / v.length);
  for (let y = 0; y < h; y++) {
    const Y = Math.max(0, Math.min(ch - 1.001, y / n - 0.5)), j = Y | 0, fy = Y - j, j1 = Math.min(ch - 1, j + 1);
    for (let x = 0; x < w; x++) {
      const X = Math.max(0, Math.min(cw - 1.001, x / n - 0.5)), i = X | 0, fx = X - i, i1 = Math.min(cw - 1, i + 1);
      const b = Math.max(30, (B[j * cw + i] * (1 - fx) + B[j * cw + i1] * fx) * (1 - fy) + (B[j1 * cw + i] * (1 - fx) + B[j1 * cw + i1] * fx) * fy);
      const p = (y * w + x) * 4; for (let q = 0; q < 3; q++) { const v = (d[p + q] / b - 0.28) / 0.6; d[p + q] = v >= 1 ? 255 : v <= 0 ? 0 : v * 255; }
    }
  }
  g.putImageData(id, 0, 0);
  return c;
}
