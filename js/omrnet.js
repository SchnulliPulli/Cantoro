// Note recognition with a small neural network of our own (vendor/omr/model.bin, TensorFlow.js).
// The network looks at the page in tiles and marks every symbol (note heads with their value, stems,
// dots, accidentals, rests, clefs, digits) and the lines (staves, barlines, system lines). The code
// below follows the – possibly bent – staves and puts the symbols on them. Everything stays on the device.
import { smallClefs, CLEFS } from './omrclef.js';
import { crossBeams } from './omrquer.js';
import { between, equalSign, wiggle } from './omrkopf.js';
import { fourBeams, beamLinks, beamValues, twoDots } from './omrbalken.js';
import { addCrosses } from './omrkreuz.js';
import { drumStaves, rhythmLines, rhythmSigns } from './omrtrommel.js';
import { wedges, inRows, shortHairs } from './omrart.js';
import { imageToGray } from './omr.js';
import { mend } from './omrbild.js';
import { without, entries, pencil, atStaff } from './handnotiz.js';
import { load, runTile, M, handheld, breath, patience, gpuName } from './omrcore.js';

const P = ['w', 'h', 'q', 'e', 's', 't', 'grace', 'dot', 'up', 'down', 'trip', 'tie', 'sharp', 'flat', 'nat', 'dsharp', 'ksharp', 'kflat', 'G', 'F', 'C', 'G8', 'Rw', 'Rh', 'Rq', 'Re', 'Rs', 'Rt', 'd1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8', 'd9', 'tC', 'tcut', 'repS', 'repE', 'top', 'bot', 'bar', 'sys',
  'dp', 'df', 'dm', 'ds', 'dz', 'dr', 'stac', 'acc', 'ten', 'ferm', 'slL', 'slR', 'hA', 'hO', 'slur', 'hair'];
const CH = Object.fromEntries(P.map((n, i) => [n, i]));
const NC = P.length;
const T = 512; // tile size in pixels on the graphics chip
const SPACE = 10.5; // staff space the network likes best

// ----- picture preparation -----
const canvas = (w, h) => { if (typeof document === 'undefined') return new OffscreenCanvas(w, h); const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function resizeGray(img, k) {
  // box filter for reductions, bilinear for enlargements
  const w = Math.max(16, Math.round(img.w * k)), h = Math.max(16, Math.round(img.h * k));
  if (Math.abs(k - 1) < 0.02) return img;
  const src = canvas(img.w, img.h);
  const id = new ImageData(img.w, img.h);
  for (let i = 0, j = 0; i < img.gray.length; i++, j += 4) { id.data[j] = id.data[j + 1] = id.data[j + 2] = img.gray[i]; id.data[j + 3] = 255; }
  src.getContext('2d').putImageData(id, 0, 0);
  let cur = src;
  while (cur.width * 0.5 > w) { const d = canvas(cur.width >> 1, cur.height >> 1); const g = d.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(cur, 0, 0, d.width, d.height); cur = d; }
  const c = canvas(w, h);
  const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(cur, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data, gray = new Uint8ClampedArray(w * h);
  for (let i = 0; i < gray.length; i++) gray[i] = d[i * 4];
  return { gray, w, h };
}
// local paper / ink level (2nd and 85th percentile of 320 px windows), interpolated between the windows
const levels = new WeakMap(); // several steps need the same picture
function normalise(img) { let n = levels.get(img); if (!n) levels.set(img, (n = normalise1(img))); return n; }
export const inkOf = (img) => normalise1(img); // paper 0, ink 1
function normalise1({ gray, w, h }) {
  const St = 160, nx = Math.max(1, Math.ceil(w / St)), ny = Math.max(1, Math.ceil(h / St));
  const lo = new Float32Array(nx * ny), hi = new Float32Array(nx * ny), H = new Uint32Array(256);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    H.fill(0);
    const cx = Math.min(w - 1, (i + 0.5) * St), cy = Math.min(h - 1, (j + 0.5) * St);
    const x0 = Math.max(0, Math.round(cx - 160)), x1 = Math.min(w, x0 + 320), y0 = Math.max(0, Math.round(cy - 160)), y1 = Math.min(h, y0 + 320);
    let n = 0;
    for (let y = y0; y < y1; y += 2) for (let x = x0; x < x1; x += 2) { H[gray[y * w + x]]++; n++; }
    let a = 0, l = 0, u = 255, gotL = false;
    for (let v = 0; v < 256; v++) { a += H[v]; if (!gotL && a >= n * 0.02) { l = v; gotL = true; } if (a >= n * 0.85) { u = v; break; } }
    lo[j * nx + i] = l / 255; hi[j * nx + i] = u / 255;
  }
  const out = new Float32Array(w * h), I0 = new Int32Array(w), I1 = new Int32Array(w), AX = new Float64Array(w), L = new Float64Array(nx), U = new Float64Array(nx);
  for (let x = 0; x < w; x++) { const fx = Math.max(0, Math.min(nx - 1, x / St - 0.5)); I0[x] = Math.floor(fx); I1[x] = Math.min(nx - 1, I0[x] + 1); AX[x] = fx - I0[x]; }
  for (let y = 0; y < h; y++) {
    const fy = Math.max(0, Math.min(ny - 1, y / St - 0.5)), j0 = Math.floor(fy), j1 = Math.min(ny - 1, j0 + 1), ay = fy - j0;
    for (let i = 0; i < nx; i++) { L[i] = lo[j0 * nx + i] * (1 - ay) + lo[j1 * nx + i] * ay; U[i] = hi[j0 * nx + i] * (1 - ay) + hi[j1 * nx + i] * ay; }
    for (let x = 0, p = y * w; x < w; x++, p++) {
      const i0 = I0[x], i1 = I1[x], ax = AX[x], b = U[i0] * (1 - ax) + U[i1] * ax, a = L[i0] * (1 - ax) + L[i1] * ax, d = b - a, v = (b - gray[p] / 255) / (d > 0.12 ? d : 0.12);
      out[p] = v < -0.5 ? -0.5 : v > 1.5 ? 1.5 : v;
    }
  }
  return out;
}
// staff space: the most frequent sum of a dark and the following light run in the columns
export function guessSpace(img) {
  const { w, h } = img, n = normalise(img), votes = new Float32Array(120);
  for (let x = 3; x < w; x += 3) {
    let prev = 0, start = -1, hist = [];
    for (let y = 0; y < h; y++) {
      const d = n[y * w + x] > 0.5 ? 1 : 0;
      if (d && !prev) { if (start >= 0) hist.push(y - start); start = y; }
      prev = d;
    }
    // only even series count: three equal distances in a row
    for (let i = 0; i + 2 < hist.length; i++) { const a = hist[i], m = Math.max(1, a * 0.12); if (a >= 4 && a < 118 && Math.abs(hist[i + 1] - a) <= m && Math.abs(hist[i + 2] - a) <= m) { votes[a] += 2; votes[a - 1]++; votes[a + 1]++; } }
  }
  let b = 0; for (let i = 4; i < 119; i++) if (votes[i] > votes[b]) b = i;
  return votes[b] >= w / 25 ? b : 0;
}

// the same for dark, grainy photos: strips averaged in width, then the regular distance of the five lines
// (autocorrelation with peaks at 1–4 spaces and valleys between them)
export function guessSpaceSoft(img) {
  const { w, h } = img, n = normalise(img), B = 14, D = Math.min(120, h >> 2), ac = new Float64Array(D * 4 + 4), p = new Float32Array(h), q = new Float32Array(h);
  for (let x0 = Math.round(w * 0.06); x0 + B < w * 0.94; x0 += B) {
    let e = 0;
    for (let y = 0; y < h; y++) { let a = 0; for (let x = x0; x < x0 + B; x++) a += n[y * w + x]; p[y] = Math.max(0, Math.min(1, a / B)); }
    let run = 0; const R = 20; // take the slow part away
    for (let y = -R; y < h; y++) { if (y + R < h) run += p[y + R]; if (y - R - 1 >= 0) run -= p[y - R - 1]; if (y >= 0) { q[y] = Math.min(0.35, p[y] - run / (Math.min(h - 1, y + R) - Math.max(0, y - R) + 1)); e += q[y] * q[y]; } }
    if (e < 1e-3) continue;
    for (let d = 2; d < ac.length && d < h; d++) { let c = 0; for (let y = d; y < h; y++) c += q[y] * q[y - d]; ac[d] += c / h; }
  }
  const at = (d) => { const i = Math.floor(d), f = d - i; return (ac[i] || 0) * (1 - f) + (ac[i + 1] || 0) * f; };
  const score = (d) => at(d) + at(2 * d) * 0.8 + at(3 * d) * 0.6 - at(d * 0.5) - at(d * 1.5) * 0.8 - at(d * 2.5) * 0.6;
  let b = 0, bs = 0;
  for (let d = 5; d < D; d += 0.25) { const s = score(d); if (s > bs) { bs = s; b = d; } }
  // multiples of the space fit as well: take the smallest one that does
  for (const k of [9, 7, 5, 3]) { let c = 0, cs = 0; for (let d = b / k - 0.75; d <= b / k + 0.75; d += 0.25) if (d >= 5 && score(d) > cs) { cs = score(d); c = d; } if (cs > bs * 0.12) return c; }
  return b;
}

// ----- the network over the whole page -----
// without a graphics chip: several processor cores, each with a network of its own
let pool = null, slowGpu = false, used = false;
let many = 0; export const how = () => (used || (pool && pool.length) ? 'Prozessor' + (many ? `, ${many} ${many > 1 ? 'Kerne' : 'Kern'}` : '') : gpuName() || 'Grafikchip');
export const gentle = { on: false, lost: false }; // after a crash: one core only, slower but with the least memory. lost: a core was closed by the system
async function cores() {
  if (pool) return pool;
  const hc = navigator.hardwareConcurrency || 2, mem = navigator.deviceMemory || (handheld ? 4 : 8);
  const n = gentle.on ? 1 : handheld ? (hc < 2 ? 0 : mem >= 8 && hc >= 8 ? 3 : mem >= 4 && hc >= 4 ? 2 : 1) : mem < 3 || hc < 3 ? 0 : Math.min(hc >= 12 && mem >= 8 ? 6 : 4, hc - 1); if (!n || typeof Worker === 'undefined') return (pool = []);
  const W = []; let no = 0;
  for (let i = 0; i < n; i++) {
    const w = new Worker(new URL('./omrworker.js', import.meta.url), { type: 'module' }), wait = new Map();
    const end = (e) => { for (const [, q] of wait) q[1](new Error(e)); wait.clear(); };
    w.onmessage = ({ data }) => { const q = wait.get(data.id); wait.delete(data.id); if (q) if (data.e) q[1](new Error(data.e)); else q[0](data); };
    w.onerror = (e) => end(e.message || 'Worker');
    W.push({ w, ask: (d, tr) => patience(new Promise((a, b) => { d.id = ++no; wait.set(d.id, [a, b]); w.postMessage(d, tr || []); }), d.f ? 45 : 90, 'Rechenkern'), stop: () => { w.terminate(); end('Worker beendet'); } });
  }
  try { const ok = await Promise.all(W.map((w) => w.ask({}))); if (!ok.every((q) => q.ok)) throw new Error('kein WebAssembly'); pool = W; many = n; } catch (e) { console.warn('Prozessorkerne:', e); W.forEach((w) => w.stop()); pool = []; }
  return pool;
}
let rest = 0; // the cores give their memory back after a while
function free(ms = 60000) { clearTimeout(rest); rest = setTimeout(() => { if (pool && pool.length) { pool.forEach((w) => w.stop()); pool = null; warming = null; } }, ms); }

// start and size of the tiles along one side so that they cover a..b with their inner parts
export function cover(a, b, fixed, most = 704) {
  const n = Math.max(1, Math.ceil((b - a) / ((fixed || most) - 2 * M))), size = fixed || Math.min(most, Math.max(128 + 2 * M, Math.ceil((b - a) / n + 2 * M + 1)) + 31 & ~31), step = size - 2 * M, at = [];
  const over = n * step - (b - a), x0 = a - M - (over >> 2) * 2; // what is too much goes to both sides, on even pixels
  for (let i = 0; i < n; i++) at.push(x0 + i * step);
  return { at, size };
}
// whoever is using the page comes first: while the mouse or the keys move, half of the cores and the second tile of the graphics chip wait
let touched = -1e9; if (typeof document !== 'undefined') for (const k of ['pointermove', 'pointerdown', 'wheel', 'keydown']) addEventListener(k, () => { touched = performance.now(); }, { passive: true, capture: true });
const inUse = () => performance.now() - touched < 1200, frame = () => new Promise((ok) => { const t = setTimeout(ok, 60); requestAnimationFrame(() => { clearTimeout(t); setTimeout(ok); }); });
async function infer(img, progress, live, kind) {
  if (warming) await warming;
  const G = await calculator(), { cores: W, gpu } = G, m = W.length ? null : await load(false, kind);
  const { w, h } = img, n = normalise(img);
  const W2 = Math.ceil(w / 2), H2 = Math.ceil(h / 2);
  const hm = P.map(() => new Uint8Array(W2 * H2));
  // only the printed part of the page
  let l = w, r = 0, t = h, b = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (n[y * w + x] > 0.5) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; }
  if (r <= l || b <= t) return { hm, w: W2, h: H2 };
  const most = handheld ? 512 : 704, even = (v) => Math.max(0, v) & ~1, X = cover(even(l - 12), Math.min(w, r + 13), gpu && T, most), Y = cover(even(t - 12), Math.min(h, b + 13), gpu && T, most), tw = X.size, th = Y.size;
  const tiles = Y.at.flatMap((y) => X.at.map((x) => [x, y]));
  let done = 0, next = 0;
  const share = W.length ? Math.max(1, W.length >> 1) : 1;
  const work = async (core, no = 0) => {
    while (next < tiles.length) {
      while (no >= share && inUse()) { await new Promise((ok) => setTimeout(ok, 120)); live(); if (next >= tiles.length) return; }
      live(); if (gpu && inUse()) await frame(); if (next >= tiles.length) return; const [tx, ty] = tiles[next++], f = new Float32Array(tw * th); let ink = 0;
      for (let y = Math.max(0, -ty); y < th && ty + y < h; y++) for (let x = Math.max(0, -tx); x < tw && tx + x < w; x++) { const v = n[(ty + y) * w + tx + x]; f[y * tw + x] = v; if (v > 0.5) ink++; }
      if (ink >= 60) {
        const o = core ? (await core.ask({ f, tw, th, kind }, [f.buffer])).o : await runTile(m, f, tw, th);
        const a = M / 2, iw = tw / 2 - M, ih = th / 2 - M, nc = NC;
        for (let y = 0; y < ih; y++) {
          const yy = ty / 2 + a + y; if (yy < 0 || yy >= H2) continue;
          for (let x = 0; x < iw; x++) { const xx = tx / 2 + a + x; if (xx < 0 || xx >= W2) continue; const p = (y * iw + x) * nc, q = yy * W2 + xx; for (let c = 0; c < nc; c++) hm[c][q] = o[p + c]; }
        }
      }
      done++; if (progress) progress(done / tiles.length);
    }
  };
  try {
    // the graphics chip gets its next tile while the last one is read back
    await Promise.all(W.length ? W.map((c, i) => work(c, i)) : gpu && !handheld ? [work(null, 0), work(null, 1)] : [work()]);
  } catch (e) {
    try { live(); } catch (h) { await G.end(); throw h; }
    if (!W.length) throw e;
    console.warn('Prozessorkerne:', e); W.forEach((c) => c.stop()); if (gentle.on) pool = []; else { gentle.on = gentle.lost = true; pool = null; } await G.end(); // once more with a single core
    return infer(img, progress, live, kind);
  }
  await G.end();
  return { hm, w: W2, h: H2 };
}

// ----- staves: pairs of top and bottom line followed from left to right -----
function traceStaves(R, S) {
  const { hm, w, h } = R, top = hm[CH.top], bot = hm[CH.bot], st = 4, sp = S / 2; // cells
  const col = (A, x) => {
    const o = [];
    let a = 0, b = 0, c = 0;
    const v = (y) => (y < 0 || y >= h ? 0 : Math.max(A[y * w + x], A[y * w + Math.min(w - 1, x + 1)]));
    a = 0; b = v(0);
    for (let y = 0; y < h; y++) { c = v(y + 1); if (b > 70 && b >= a && b > c) { const s = a + b + c; o.push({ y: y + (c - a) / s, v: b }); } a = b; b = c; }
    return o;
  };
  const tracks = []; let act = [];
  for (let x = 0; x < w - 1; x += st) {
    const ts = col(top, x), bs = col(bot, x), pairs = [];
    for (const t of ts) for (const b of bs) { const d = b.y - t.y; if (d > sp * 2.9 && d < sp * 5.3) pairs.push({ x, t: t.y, b: b.y, v: t.v + b.v - Math.abs(d / sp - 4) * 40 }); }
    pairs.sort((a, b) => b.v - a.v);
    const used = new Set();
    for (const p of pairs) {
      let best = null, bd = 2.2;
      for (const k of act) {
        if (used.has(k)) continue;
        const L = k.p[k.p.length - 1], F = k.p[Math.max(0, k.p.length - 10)], m = L.x > F.x ? (L.t - F.t) / (L.x - F.x) : 0, dx = p.x - L.x;
        const e = Math.max(Math.abs(L.t + m * dx - p.t), Math.abs(L.b + m * dx - p.b)) - Math.min(1, dx * 0.02) + (k.p.length > 5 ? Math.max(0, Math.abs(p.b - p.t - k.d) - 0.6) * 1.2 : 0);
        if (e < bd) { bd = e; best = k; }
      }
      if (best) { best.p.push(p); best.d += (p.b - p.t - best.d) * (best.p.length < 10 ? 0.3 : 0.06); used.add(best); continue; }
      if ([...used].some((k) => { const L = k.p[k.p.length - 1]; return p.t < L.b && p.b > L.t; })) continue;
      const k = { p: [p], d: p.b - p.t }; tracks.push(k); act.push(k); used.add(k);
    }
    // only one of the two lines seen here (beams, ledger lines): the staff height is known by now
    for (const k of act) {
      if (used.has(k) || k.p.length < 6) continue;
      const L = k.p[k.p.length - 1], F = k.p[Math.max(0, k.p.length - 10)], m = (L.t - F.t) / Math.max(1, L.x - F.x), dx = x - L.x, a = ts.find((q) => Math.abs(q.y - L.t - m * dx) < 1.2), b = bs.find((q) => Math.abs(q.y - L.b - m * dx) < 1.2);
      if (a) k.p.push({ x, t: a.y, b: a.y + k.d }); else if (b) k.p.push({ x, t: b.y - k.d, b: b.y });
    }
    act = act.filter((k) => x - k.p[k.p.length - 1].x < sp * 9);
  }
  let good = tracks.filter((k) => k.p.length >= 6 && k.p[k.p.length - 1].x - k.p[0].x > sp * 7);
  // pieces of the same staff
  good.sort((a, b) => a.p[0].x - b.p[0].x);
  const line = (pts, x, key) => { let n = 0, sx = 0, sy = 0, xx = 0, xy = 0; for (const p of pts) { n++; sx += p.x; sy += p[key]; xx += p.x * p.x; xy += p.x * p[key]; } const m = n * xx - sx * sx ? (n * xy - sx * sy) / (n * xx - sx * sx) : 0; return sy / n + m * (x - sx / n); };
  for (let i = 0; i < good.length; i++) for (let j = i + 1; j < good.length; j++) {
    const a = good[i], b = good[j]; if (!a || !b) continue;
    const L = a.p[a.p.length - 1], F = b.p[0]; if (F.x - L.x < -sp * 12 || F.x - L.x > sp * 60 || b.p[b.p.length - 1].x <= L.x) continue;
    const xm = (L.x + F.x) / 2;
    if (Math.abs(line(a.p.slice(-25), xm, 't') - line(b.p.slice(0, 25), xm, 't')) < sp * 0.9) { const cutAt = Math.min(L.x, Math.max(xm, F.x)); a.p = a.p.filter((q) => q.x <= cutAt).concat(b.p.filter((q) => q.x > cutAt)); good.splice(j, 1); j = i; }
  }
  good.sort((a, b) => b.p.length - a.p.length);
  const keep = [];
  for (const k of good) {
    const xm = (k.p[0].x + k.p[k.p.length - 1].x) / 2, y = line(k.p, xm, 't');
    if (keep.some((q) => { const x0 = q.p[0].x, x1 = q.p[q.p.length - 1].x; return xm > x0 - sp * 4 && xm < x1 + sp * 4 && Math.abs(line(q.p, xm, 't') - y) < sp * 4.4; })) continue;
    keep.push(k);
  }
  return keep.map((k) => {
    // smoothed, outliers removed
    const p = k.p, out = [];
    for (let i = 0; i < p.length; i++) { const a = p.slice(Math.max(0, i - 4), i + 5); const md = (key) => { const s = a.map((q) => q[key]).sort((x, y) => x - y); return s[s.length >> 1]; }; out.push({ x: p[i].x, t: md('t'), b: md('b') }); }
    return out;
  });
}
const interp = (pts, x, key) => {
  const n = pts.length; let i = 0, j = n - 1;
  if (x <= pts[0].x) { i = 0; j = Math.min(n - 1, 12); } else if (x >= pts[n - 1].x) { j = n - 1; i = Math.max(0, n - 13); } else { while (j - i > 1) { const m = (i + j) >> 1; if (pts[m].x <= x) i = m; else j = m; } }
  const a = pts[i], b = pts[j]; return b.x === a.x ? a[key] : a[key] + ((b[key] - a[key]) * (x - a.x)) / (b.x - a.x);
};

// the heights of a staff at every place, from its traced points (they are left out when a page is put away, js/scanstore.js)
export const staveAt = (st) => { const p = st.pts; st.topAt = (x) => interp(p, x, 't'); st.botAt = (x) => interp(p, x, 'b'); st.posAt = (x, y) => { const t = st.topAt(x), b = st.botAt(x); return ((y - t) / (b - t)) * 8; }; return st; };

// local maxima of a group of classes; overlapping finds keep the strongest
function peaks(R, names, thr, dx, dy) {
  const { hm, w, h } = R, cs = names.map((n) => CH[n]), out = [], X = new Uint8Array(w * h);
  for (const c of cs) { const A = hm[c]; for (let i = 0; i < X.length; i++) if (A[i] > X[i]) X[i] = A[i]; }
  const t = thr * 255;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x, v = X[i];
    if (v < t || v < X[i - 1] || v < X[i + 1] || v < X[i - w] || v < X[i + w] || v < X[i - w - 1] || v < X[i - w + 1] || v < X[i + w - 1] || v < X[i + w + 1]) continue;
    let sx = 0, sy = 0, s = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const q = X[i + b * w + a]; s += q; sx += q * a; sy += q * b; }
    out.push({ cx: x + sx / s, cy: y + sy / s, ix: x, iy: y, v: v / 255 });
  }
  out.sort((a, b) => b.v - a.v);
  const keep = [];
  for (const p of out) if (!keep.some((q) => Math.abs(q.cx - p.cx) < dx && Math.abs(q.cy - p.cy) < dy)) keep.push(p);
  const near = (c, p) => { let m = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) m = Math.max(m, hm[c][(p.iy + b) * w + p.ix + a] || 0); return m / 255; };
  for (const p of keep) { p.p = Object.fromEntries(names.map((n) => [n, near(CH[n], p)])); p.k = names.reduce((a, b) => (p.p[b] > p.p[a] ? b : a)); p.near = (n) => near(CH[n], p); p.x = p.cx * 2 + 0.5; p.y = p.cy * 2 + 0.5; }
  return keep;
}

// how far the page is turned (radians, positive = the lines rise to the right): the angle at which the
// rows of a small picture differ most – staff lines are the longest straight things on the page
const smalls = new WeakMap(); // the page about 1000 pixels high, needed several times
const smallOf = (full) => { let s = smalls.get(full); if (!s) { s = resizeGray(full, Math.min(1, 1000 / Math.max(full.w, full.h))); smalls.set(full, s); } return s; };
export function skewOf(full, lim = 16) {
  const im = smallOf(full), { w, h } = im, n = normalise(im), D = new Float32Array(w * h);
  // thin dark lines only: darker than the paper 3 pixels above and below
  for (let y = 3; y < h - 3; y++) for (let x = 0; x < w; x++) { const v = n[y * w + x]; D[y * w + x] = Math.max(0, Math.min(0.6, v - Math.max(n[(y - 3) * w + x], n[(y + 3) * w + x]))); }
  const score = (a) => {
    const t = Math.tan(a), H = new Float32Array(h + w), off = w / 2; let s = 0;
    for (let x = 2; x < w - 2; x += 2) { const d = t * (x - w / 2) + off; for (let y = 3; y < h - 3; y++) { const v = D[y * w + x]; if (v > 0.06) { const q = y + d, i = q | 0, f = q - i; H[i] += v * (1 - f); H[i + 1] += v * f; } } }
    for (let i = 1; i < H.length; i++) s += (H[i] - H[i - 1]) ** 2;
    return s;
  };
  const G = Math.PI / 180; let b = 0, bs = 0; const base = score(0);
  for (let d = -lim; d <= lim; d += 0.5) { const q = score(d * G); if (q > bs) { bs = q; b = d; } }
  for (let d = b - 0.4; d <= b + 0.41; d += 0.1) { const q = score(d * G); if (q > bs) { bs = q; b = d; } }
  skewOf.sharp = bs / (w * h); // how clearly there are long level lines at all
  return bs > base * 1.12 ? b * G : 0;
}
// quarter turns to the right: 1 = 90°, 2 = upside down, 3 = 270°
export function turnGray({ gray, w, h }, q) {
  q = ((q % 4) + 4) % 4; if (!q) return { gray, w, h };
  const W = q % 2 ? h : w, H = q % 2 ? w : h, o = new Uint8ClampedArray(W * H);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = q === 1 ? h - 1 - y : q === 2 ? w - 1 - x : y, Y = q === 1 ? x : q === 2 ? h - 1 - y : w - 1 - x; o[Y * W + X] = gray[y * w + x]; }
  return { gray: o, w: W, h: H };
}
// clefs at the left end of the traced staves, per staff: near 1 on a page that is the right way up
function clefsAt(R, traces) {
  if (!traces.length) return 0;
  const C = peaks(R, ['G', 'F', 'C', 'G8'], 0.35, 6, 6); let n = 0;
  for (const t of traces) { const a = t[0], l = t[t.length - 1].x - a.x; if (C.some((c) => c.cx > a.x - 12 && c.cx < a.x + Math.max(40, l * 0.12) && c.cy > a.t - 14 && c.cy < a.b + 14)) n++; }
  return n / traces.length;
}
// how far bar lines and stems still lean when the staves are level (the camera looked from the side)
function leanOf(full, a) {
  const im = smallOf(full), r = a ? rotateGray(im, a) : im, t = new Uint8ClampedArray(r.w * r.h);
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) t[x * r.h + y] = r.gray[y * r.w + x];
  return skewOf({ gray: t, w: r.h, h: r.w }, 8);
}
// turn the page by the angle a around its middle (no corner is cut off) and set leaning bar lines upright
function rotateGray(img, a, lean = 0) {
  const { gray, w, h } = img, c = Math.cos(a), s = Math.sin(a), sh = Math.tan(lean), W = Math.round(w * Math.abs(c) + h * (Math.abs(s) + Math.abs(sh))), H = Math.round(h * Math.abs(c) + w * Math.abs(s)), out = new Uint8ClampedArray(W * H);
  const some = []; for (let i = 0; i < gray.length; i += 997) some.push(gray[i]);
  some.sort((p, q) => p - q); out.fill(some[some.length >> 1]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dy = y - H / 2, dx = x - W / 2 - sh * dy;
    const u = c * dx + s * dy + w / 2, v = -s * dx + c * dy + h / 2;
    if (u < 0 || v < 0 || u > w - 1.001 || v > h - 1.001) continue;
    const i = u | 0, j = v | 0, fx = u - i, fy = v - j, p = j * w + i;
    out[y * W + x] = (gray[p] * (1 - fx) + gray[p + 1] * fx) * (1 - fy) + (gray[p + w] * (1 - fx) + gray[p + w + 1] * fx) * fy;
  }
  return { gray: out, w: W, h: H };
}

// one page: scale the picture so that the staff space suits the network, find staves and symbols
// turn: quarter turns chosen by hand, otherwise the page is turned the right way up by itself
// a piece of the picture
function cropGray({ gray, w, h }, x0, y0, x1, y1) {
  x0 = Math.max(0, Math.round(x0)); y0 = Math.max(0, Math.round(y0)); x1 = Math.min(w, Math.round(x1)); y1 = Math.min(h, Math.round(y1));
  const W = Math.max(1, x1 - x0), H = Math.max(1, y1 - y0), g = new Uint8ClampedArray(W * H);
  for (let y = 0; y < H; y++) g.set(gray.subarray((y0 + y) * w + x0, (y0 + y) * w + x0 + W), y * W);
  return { gray: g, w: W, h: H };
}
// are there really five lines along this trace? Dark lines with light between them, in most stretches (rows of text have none)
function lined(im, p) {
  let good = 0, all = 0; const at = (x, y) => { y = Math.round(y); return y < 0 || y >= im.h ? 255 : im.gray[y * im.w + x]; };
  for (let i = 0; i + 8 <= p.length; i += 8) {
    const q = p.slice(i, i + 8), L = [0, 0, 0, 0, 0].map(() => [0, 0, 0]), G = [0, 0, 0, 0]; let n = 0;
    for (const o of q) for (let d = 0; d < 8; d += 2) {
      const x = Math.min(im.w - 1, o.x * 2 + d), t = o.t * 2 + 0.5, s = ((o.b - o.t) * 2) / 4; n++;
      for (let k = 0; k < 5; k++) for (let j = 0; j < 3; j++) L[k][j] += at(x, t + k * s + j - 1);
      for (let k = 0; k < 4; k++) G[k] += at(x, t + (k + 0.5) * s);
    }
    const g = G.map((v) => v / n), l = L.map((v) => Math.min(...v) / n); all++;
    if (l.filter((v, k) => v < Math.min(g[Math.max(0, k - 1)], g[Math.min(3, k)]) - 8).length >= 4) good++;
  }
  return all ? good / all : 0;
}
// Everything before the network: which way up, how far turned, how large, bleached ink filled again. Only arithmetic, but seconds
// of it: done in a worker of its own (js/omrvor.js), so the page stays quick; without one here, in steps
export async function ready(full, hand, breath) {
  // the sheet lies on its side: the staff lines run from top to bottom
  await breath();
  let turn = hand || 0, skew = null; if (hand) full = turnGray(full, hand);
  if (hand == null) { smallOf(full); await breath(); skew = skewOf(full); const a = skewOf.sharp; await breath(); skewOf(turnGray(smallOf(full), 1)); if (skewOf.sharp > a * 1.3) { full = turnGray(full, 1); turn = 1; skew = null; } await breath(); }
  if (skew == null) skew = skewOf(full); await breath();
  const lean = leanOf(full, skew); await breath();
  const turned = Math.abs(skew) > 0.012 || Math.abs(lean) > 0.02; if (turned) full = rotateGray(full, skew, lean);
  await breath(); const g0 = guessSpace(full); await breath(); const g1 = guessSpaceSoft(full), same = g0 && g1 && Math.abs(g0 / g1 - 1) < 0.2, g = same || (g0 >= 6 && g1 / g0 > 2.3) ? g0 : g1 || g0, g2 = g === g0 ? g1 : g0;
  if (g) { await breath(); full = mend(full, g); await breath(); }
  return { full, turn, g, g2, same, way: [turn, turned ? skew : 0, turned ? lean : 0] };
}
// the same way for another picture of the page as it came in (js/handnotiz.js): turned, straightened, as large as the picture that was read
export function along(way, im, to) {
  if (way[0]) im = turnGray(im, way[0]); if (way[1] || way[2]) im = rotateGray(im, way[1], way[2]); if (way[3]) im = turnGray(im, 2);
  return im.w === to.w && im.h === to.h ? im : resizeGray(im, to.w / im.w);
}
export const sized = (full, k) => { const im = resizeGray(full, k); return { im, n: normalise(im) }; };
let W = null, wNo = 0, wT = 0; const wAsk = new Map(); let at = null; // at: the page the worker still has
function vorStop() { clearTimeout(wT); if (W && W !== 'none') W.terminate(); if (W !== 'none') W = null; at = null; for (const q of wAsk.values()) q[1](new Error('Angehalten')); wAsk.clear(); }
function vor(kind, data) {
  clearTimeout(wT); if (W === 'none' || typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return Promise.resolve(null);
  if (!W) { W = new Worker(new URL('./omrvor.js', import.meta.url), { type: 'module' }); W.onmessage = ({ data: d }) => { const q = wAsk.get(d.id); wAsk.delete(d.id); if (q) if (d.e) q[1](new Error(d.e)); else q[0](d.o); if (!wAsk.size) { clearTimeout(wT); wT = setTimeout(vorStop, 30000); } }; W.onerror = () => { const l = [...wAsk.values()]; wAsk.clear(); W.terminate(); W = 'none'; at = null; l.forEach((q) => q[1](new Error('Vorbereitung'))); }; }
  const id = ++wNo; return patience(new Promise((a, b) => { wAsk.set(id, [a, b]); W.postMessage({ id, kind, data }); }), 60, 'Vorbereitung').catch((e) => { console.warn('Bild vorbereiten:', e.message); if (wAsk.has(id)) { wAsk.delete(id); vorStop(); } return null; });
}
// hand: quarter turns chosen by the user. kind: which network reads ('' print, 'hand' handwriting)
export async function readPage(src, progress, hand, kind = '') {
  const live = watch(), breath = async () => { await pause(); live(); };
  // the bar only goes forward, however often the page has to be looked at: every step gets a share of what is left
  let far = 0; const leg = (f) => { const a = far, d = (1 - a) * f; return (x) => { const v = a + d * x; if (v > far) { far = v; if (progress) progress(v); } }; };
  let full = src.gray ? src : imageToGray(src, 3200), pen = null; const asked = { w: full.w, h: full.h };
  // somebody has written into the print with a coloured pen: read without it, its strokes are looked at afterwards
  if (kind !== 'hand' && full.pen) { pen = full.pen; full = without(full, pen); }
  await breath(); const V = await vor('ready', { full: { gray: full.gray, w: full.w, h: full.h }, hand }); live(); if (V) at = V.full;
  let turn, g, g2, same, way; ({ full, turn, g, g2, same, way } = V || await ready(full, hand, breath));
  let S = 0, img, R, st = [];
  const tries = g ? [SPACE / g, ...(same || !g2 ? [] : [SPACE / g2])] : [900 / full.w, 1300 / full.w, 1900 / full.w];
  let bestLen = 0, best = null;
  const run = async (k, piece) => {
    if (full.w * k * full.h * k > 9e6) k = Math.sqrt(9e6 / (full.w * full.h));
    await breath(); const Z = full === at ? await vor('sized', { k }) : null; live(); if (Z) levels.set(Z.im, Z.n); let im = Z ? Z.im : resizeGray(full, k); if (piece) im = piece(im); await breath();
    const r = await infer(im, leg(piece ? 0.08 : 0.85), live, kind); live();
    // the space is not known exactly yet: look for staves of several sizes
    let res = null;
    for (const s of [10.5, 8, 13.5]) { const t = traceStaves(r, s), len = t.reduce((a, p) => a + (p[p.length - 1].x - p[0].x) * (lined(im, p) > 0.4 ? 1 : 0.3), 0); if (!res || len > res.len * 1.15) res = { t, len }; }
    const d = res.t.flatMap((p) => p.filter((_, i) => i % 4 === 0).map((q) => (q.b - q.t) / 2)).sort((a, b) => a - b);
    return { k, im, r, t: res.t, len: res.len / im.w, s: d.length ? d[d.length >> 1] : 0 };
  };
  // the size is not certain: try it on a piece from the middle of the page, that takes a fraction of the time
  if (tries.length > 1) {
    const mid = (im) => cropGray(im, im.w * 0.5 - 300, im.h * 0.45 - 450, im.w * 0.5 + 300, im.h * 0.45 + 450); let b = null;
    for (const k of tries) { const o = await run(k, mid); if (o.t.length && (!b || o.len > b.len * 1.1)) b = o; }
    if (b && b.len > 0.8) tries.unshift(b.s < 8.6 || b.s > 13.2 ? (b.k * SPACE) / b.s : b.k);
  }
  for (const k of tries) { if (best && (bestLen > 2.5 || k === best.k)) break; const o = await run(k); if (o.len > bestLen) { bestLen = o.len; best = o; } }
  if (!best && g) for (const k of [900 / full.w, 1300 / full.w, 1900 / full.w]) { const o = await run(k); if (o.len > bestLen) { bestLen = o.len; best = o; } }
  if (!best) return { staves: [], systems: [], fifths: 0, angle: 0, img: resizeGray(full, Math.min(1, 1600 / full.w)), net: true };
  if (best.s < 8.6 || best.s > 13.2) { const o = await run((best.k * SPACE) / best.s); if (o.len > bestLen * 0.8) best = o; }
  // hardly any clef on the left: perhaps the sheet stands on its head
  const c0 = clefsAt(best.r, best.t);
  if (c0 < 0.5 && hand == null) {
    // the strip where the clefs would be then
    const keep = full, l = best.im.w - 2 * Math.max(...best.t.map((p) => p[p.length - 1].x)); full = turnGray(full, 2); full.mended = keep.mended; if (keep.raw) full.raw = turnGray({ ...keep, gray: keep.raw }, 2).gray;
    const s = await run(best.k, (im) => cropGray(im, l - 40, 0, l + 376, im.h)), o = clefsAt(s.r, s.t) > c0 + 0.2 ? await run(best.k) : null;
    if (o && clefsAt(o.r, o.t) > c0 + 0.2) { best = o; bestLen = o.len; turn += 2; way = [...way.slice(0, 3), true]; } else full = keep;
  }
  ({ im: img, r: R, t: st, s: S } = best);
  // putting the signs together takes a second or more for a dense page: away from the page itself, otherwise clicks hang
  await breath(); let res = handheld && (navigator.deviceMemory || 4) < 8 ? null : await vor('assemble', { R: { hm: R.hm, w: R.w, h: R.h }, img: { gray: img.gray, w: img.w, h: img.h }, st, S, kind }); live();
  if (res) { res.staves.forEach(staveAt); res.img = img; } else res = await assemble(R, img, st, S, kind);
  res.turn = turn; res.way = way; res.asked = asked;
  if (kind !== 'hand' && res.staves.length) try {
    await breath(); const E = pen ? drawnOn(res, pen) : []; await breath(); res.ink = [...E, ...pencil(normalise(img), img.w, img.h, res.staves, S)]; if (!res.ink.length) delete res.ink;
  } catch (e) { live(); console.warn('Handschrift im Blatt:', e); }
  // turned by itself, and hardly a staff with a clef: a photo with little music, where other lines (a table, a wall) misled. Upright once more
  if (hand == null && turn === 1 && src.w !== 0) {
    const sum = (r) => r.staves.reduce((a, s) => a + ((s.right - s.left) / r.S) * (s.C.some((c) => c.v > 0.5 && c.x < s.left + r.S * 8) ? 1 : 0.2), 0), v = sum(res);
    if (v < 150) { const o = await readPage(src, null, 0, kind); if (o.staves.length && sum(o) > v * 1.3) return o; }
  }
  if (full.mended) res.mended = true;
  res.full = full; // for the text recognition (js/omrtext.js), dropped afterwards
  return res;
}

/** strokes over the page as it came in (0/1 per point, as large as r.asked) -> entries at their places in the picture that was read */
export function drawnOn(r, mask) {
  const { w, h } = r.asked, im = along(r.way, { gray: new Uint8ClampedArray(mask).map((v) => (v ? 0 : 255)), w, h }, r.img), m = new Uint8Array(im.w * im.h); for (let i = 0; i < m.length; i++) if (im.gray[i] < 190) m[i] = 1;
  return entries(m, im.w, im.h, r.S).filter((e) => atStaff({ x0: e.x, y0: e.y, x1: e.x + e.w, y1: e.y + e.h }, r.staves, r.S));
}
// how far the ink of a treble clef reaches below the staff (in spaces, small gaps bridged): with the
// small 8 of a tenor clef it reaches further than the other treble clefs of the page
function clefTail(img, st, x, S) {
  const { gray, w, h } = img, b = st.botAt(x), rows = [];
  const X0 = Math.max(0, Math.round(x - S * 1.3)), X1 = Math.min(w - 1, Math.round(x + S * 1.1));
  for (let y = Math.round(b + S * 0.3); y < b + S * 5 && y < h; y++) { let m = 255; for (let i = X0; i <= X1; i++) m = Math.min(m, gray[y * w + i]); rows.push(m); }
  const paper = Math.max(...rows), ink = Math.min(...rows), th = paper - (paper - ink) * 0.4;
  if (paper - ink < 60) return 0;
  let z = -1; for (let i = 0; i < rows.length; i++) { if (rows[i] < th) z = i; else if (i - z > S * 0.35) break; }
  return z < 0 ? 0 : z / S + 0.3;
}

// Slurs and ties whose ends the net saw badly: between neighbouring notes, along every likely arc, the picture of the curves
// is looked at again. Staff lines answer too, so only the part of an arc that runs clear of them counts.
export const BOW = { on: 0.45, low: 0.2, line: 0.28 };
export function moreBows({ w, h, slur }, staves, slurs, S) {
  // the curve's brightness at a place, looked up one cell up and down, but never on a staff line
  const V = (x, y, t, g) => {
    const i = Math.round(x / 2), j = Math.round(y / 2); if (i < 0 || i >= w || j < 1 || j >= h - 1) return 0; let v = -1;
    for (let d = -1; d <= 1; d++) { const k = ((j + d) * 2 - t) / g, r = Math.round(k); if (r >= 0 && r <= 4 && Math.abs(k - r) < BOW.line) continue; const q = slur[(j + d) * w + i]; if (q > v) v = q; }
    return v / 255; // below 0: only staff line here
  };
  const out = [], K = 14;
  for (const st of staves) {
    const H = [...st.H].filter((q) => q.k !== 'grace').sort((a, b) => a.x - b.x), col = [];
    for (const q of H) { const c = col[col.length - 1]; if (c && q.x - c.x < S * 0.75) c.h.push(q); else col.push({ x: q.x, h: [q] }); }
    const T = new Map(), at = (x) => { const k = Math.round(x / 4); let q = T.get(k); if (!q) { const t = st.topAt(k * 4); T.set(k, q = [t, (st.botAt(k * 4) - t) / 4]); } return q; };
    for (let i = 0; i < col.length; i++) for (let j = i + 1; j <= i + 3 && j < col.length; j++) for (const side of [-1, 1]) {
      const far = (c) => c.h.reduce((a, b) => ((b.y - a.y) * side > 0 ? b : a)), a = far(col[i]), b = far(col[j]), dx = b.x - a.x; if (dx > S * 26 || dx < S * 1.2 || Math.abs(a.y - b.y) > S * 5) continue;
      let best = null;
      for (const oa of [0.55, 0.9, 1.3, 1.8]) for (const ob of [0.55, 0.9, 1.3, 1.8]) for (const bow of [0.35, 0.6, 0.95, 1.4]) for (const inn of [0.05, 0.6]) {
        const x0 = a.x + inn * S, x1 = b.x - inn * S, y0 = a.y + side * oa * S, y1 = b.y + side * ob * S; if (x1 - x0 < S * 0.8) continue;
        const P = (t) => { const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t + side * bow * S * 4 * t * (1 - t), q = at(x); return V(x, y, q[0], q[1]); };
        const p1 = P(0.35), p2 = P(0.5), p3 = P(0.65); if (Math.max(p1, 0) + Math.max(p2, 0) + Math.max(p3, 0) < 0.3) continue;
        let s = 0, n = 0; const l = []; for (let k = 0; k <= K; k++) { const v = P(k / K); if (v >= 0) { s += v; n++; l.push(v); } }
        if (n < K * 0.5) continue; l.sort((p, q) => p - q); const m = s / n, low = l[Math.floor(n * 0.2)];
        if (m > BOW.on && low > BOW.low && (!best || m + low > best.m + best.low)) best = { x0, y0, x1, y1, m, low, v: m, side, n: j - i, guided: true };
      }
      if (best) out.push(best);
    }
  }
  out.sort((p, q) => q.m + q.low + q.n * 0.05 - p.m - p.low - p.n * 0.05);
  const keep = [], over = (p, q) => (Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0)) / Math.min(p.x1 - p.x0, q.x1 - q.x0) > 0.3 && Math.abs((p.y0 + p.y1 - q.y0 - q.y1) / 2) < S * 2.6;
  for (const p of out) if (!keep.some((q) => over(p, q)) && !slurs.some((q) => !(q.loose && p.x1 - p.x0 > (q.x1 - q.x0) * 0.9) && over(p, q))) keep.push(p);
  return [...slurs.filter((q) => !(q.loose && keep.some((p) => over(p, q)))), ...keep];
}
// ----- dynamics, hairpins, slurs, articulations -----
const DYN = ['ppp', 'pp', 'p', 'mp', 'mf', 'f', 'ff', 'fff', 'sf', 'sfz', 'fp'], DYN_AS = { fz: 'sf', sff: 'sf', rf: 'sf', rfz: 'sfz', sffz: 'sfz', sfp: 'fp', pppp: 'ppp', ffff: 'fff', m: 'mf', sz: 'sfz', mpp: 'mp', mff: 'mf', pf: 'p' };
function marksOf(R, S) {
  const { hm, w, h } = R, c2 = S / 2, H = (c, x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : hm[c][y * w + x] / 255);
  // letters that stand together are one sign
  const L = peaks(R, ['dp', 'df', 'dm', 'ds', 'dz', 'dr'], 0.15, c2 * 0.5, c2 * 0.9).sort((a, b) => a.x - b.x), dyn = [];
  for (const q of L) { const g = dyn.find((d) => Math.min(q.v, d.v) > Math.max(q.v, d.v) * 0.4 && q.x - d.x1 < S * 1.9 && Math.abs(q.y - d.y) < S * 0.6); if (g) { g.t += q.k[1]; g.x1 = q.x; g.v = Math.max(g.v, q.v); } else dyn.push({ t: q.k[1], x: q.x, x1: q.x, y: q.y, v: q.v }); }
  const Dw = dyn.map((d) => ({ ...d, t: DYN.includes(d.t) ? d.t : DYN_AS[d.t] })).filter((d) => d.t);
  // choirs and orchestras: the same sign in several staves at one place, so weak ones are believed together
  // and one that was taken for another letter follows the others
  const mates = (d) => Dw.filter((e) => e !== d && Math.abs(e.x - d.x) < S * 2.5 && Math.abs(e.y - d.y) > S * 5 && Math.abs(e.y - d.y) < S * 60);
  const D = []; for (const d of Dw) {
    const M = [d, ...mates(d)], sum = {}, top = {}, cnt = {}; M.forEach((e) => { sum[e.t] = (sum[e.t] || 0) + e.v; top[e.t] = Math.max(top[e.t] || 0, e.v); cnt[e.t] = (cnt[e.t] || 0) + 1; });
    const b = Object.keys(sum).reduce((x, y) => (sum[y] > sum[x] ? y : x)), sure = cnt[b] > 1 && sum[b] > 0.9 && top[b] > 0.32;
    if (d.v < 0.6 && b !== d.t && sure && cnt[b] > cnt[d.t] && sum[b] > sum[d.t] * 1.6) D.push({ ...d, t: b });
    else if (d.v > 0.45 || (d.v > 0.18 && b === d.t && sure)) D.push(d);
  }
  // hairpins: the point and the open end, with two lines between them
  const A = peaks(R, ['hA'], 0.25, c2 * 1.5, c2 * 0.8), O = peaks(R, ['hO'], 0.25, c2 * 1.5, c2 * 0.8), pairs = [];
  for (const a of A) for (const o of O) {
    const dx = o.cx - a.cx, n = Math.abs(dx); if (n < c2 * 1.8 || n > w * 0.7 || Math.abs(o.cy - a.cy) > c2 * 1.2 + n * 0.03) continue;
    let s = 0, m = 0; for (let k = 1; k < 24; k++) { const x = Math.round(a.cx + (dx * k) / 24), y = a.cy + ((o.cy - a.cy) * k) / 24, r = Math.ceil(c2 * 0.9 * (k / 24) + 1.5); let up = 0, dn = 0; for (let j = 0; j <= r; j++) { up = Math.max(up, H(CH.hair, x, Math.round(y - j))); dn = Math.max(dn, H(CH.hair, x, Math.round(y + j))); } s += (up + dn) / 2; m++; }
    s /= m; if (s > 0.42) pairs.push({ a, o, s: s - (n / w) * 0.2, x0: Math.min(a.x, o.x), x1: Math.max(a.x, o.x), y: (a.y + o.y) / 2, type: dx > 0 ? 'cresc' : 'dim' });
  }
  pairs.sort((p, q) => q.s - p.s); const hair = []; for (const p of pairs) if (!hair.some((q) => q.a === p.a || q.o === p.o || (Math.abs(q.y - p.y) < S && q.x0 < p.x1 - S * 0.5 && q.x1 > p.x0 + S * 0.5))) hair.push(p);
  // slurs and ties: from the left end along the curve to the right end
  const L0 = peaks(R, ['slL'], 0.22, c2 * 0.7, c2 * 0.7), R0 = peaks(R, ['slR'], 0.22, c2 * 0.7, c2 * 0.7), slurs = [], C = CH.slur;
  const trace = (p, dir, ends) => {
    let x = p.ix, y = p.iy, m = 0, miss = 0, last = { x, y }; const hits = [];
    for (let k = 0; k < w; k++) {
      x += dir; let bv = 0, by = y + m; const r = k < c2 ? Math.max(2, c2 * 0.6) : 1.6;
      for (let j = -Math.ceil(r); j <= Math.ceil(r); j++) { const yy = Math.round(y + m) + j, v = H(C, x, yy) - Math.abs(j) * 0.04; if (v > bv) { bv = v; by = yy; } }
      if (bv > 0.22) { m = Math.max(-2.2, Math.min(2.2, m * 0.8 + (by - y) * 0.2)); y = by; miss = 0; last = { x, y }; } else { y += m; if (++miss > c2 * 1.6) break; }
      for (const e of ends) if (Math.abs(e.ix - x) <= 1 && Math.abs(e.iy - y) < c2 * 0.9 && k > c2 * 0.8) hits.push(e);
    }
    return { hits, last };
  };
  const usedR = new Set();
  for (const p of L0) { const { hits, last } = trace(p, 1, R0); const e = hits.filter((q) => !usedR.has(q)).sort((a, b) => b.cx - a.cx)[0]; if (e) { usedR.add(e); slurs.push({ x0: p.x, y0: p.y, x1: e.x, y1: e.y, v: Math.min(p.v, e.v) }); } else if (p.v > 0.4 && last.x - p.ix > c2 * 1.6) slurs.push({ x0: p.x, y0: p.y, x1: last.x * 2, y1: last.y * 2, v: p.v * 0.6, loose: true, from: 'L' }); }
  for (const p of R0) if (!usedR.has(p) && p.v > 0.4) { const { last } = trace(p, -1, []); if (p.ix - last.x > c2 * 1.6 && !slurs.some((q) => Math.abs(q.x1 - p.x) < S && Math.abs(q.y1 - p.y) < S)) slurs.push({ x0: last.x * 2, y0: last.y * 2, x1: p.x, y1: p.y, v: p.v * 0.6, loose: true, from: 'R' }); }
  const arts = peaks(R, ['stac', 'acc', 'ten', 'ferm'], 0.4, c2 * 0.6, c2 * 0.5).map((q) => ({ x: q.x, y: q.y, k: { stac: 'staccato', acc: 'accent', ten: 'tenuto', ferm: 'fermata' }[q.k], v: q.v }));
  // a dash together with an accent or a dot is close to the other sign and seen more faintly
  for (const k of ['ten', 'stac']) for (const q of peaks(R, [k], 0.16, c2 * 0.6, c2 * 0.4)) { const nm = k === 'ten' ? 'tenuto' : 'staccato'; if (arts.some((a) => a.k === nm && Math.abs(a.x - q.x) < S * 0.6 && Math.abs(a.y - q.y) < S * 0.6)) continue; if (arts.some((a) => !a.weak && a.k !== nm && a.k !== 'fermata' && a.v > 0.5 && Math.abs(a.x - q.x) < S * 0.5 && Math.abs(a.y - q.y) > S * 0.35 && Math.abs(a.y - q.y) < S * 1.5)) arts.push({ x: q.x, y: q.y, k: nm, v: 0.81, weak: true }); }
  // a single weak dot or dash on a whole page is a speck of dirt
  const some = (k) => arts.filter((q) => q.k === k).length;
  return { dyn: D, hair, slurs, arts: arts.filter((q) => q.v > 0.8 || !/staccato|tenuto/.test(q.k) || some(q.k) > 5) };
}

// two separate lines through the whole staff near x: their distance, else 0
function twoLines(img, st, x, S) {
  const { gray, w, h } = img, R = Math.ceil(S * 1.25), n = 2 * R + 1, x0 = Math.round(x) - R; if (x0 < 2 || x0 + n + 2 >= w) return 0;
  const col = new Float32Array(n), top = st.topAt(x), bot = st.botAt(x), rows = [];
  for (let k = 0; k < 8; k++) rows.push(Math.round(top + ((bot - top) * (k + (k % 2 ? 0.2 : 0.8) * 0.5 + 0.25)) / 8)); // between the lines
  if (rows[0] < 1 || rows[7] >= h - 1) return 0;
  const bg = rows.map((y) => { const v = []; for (let i = 0; i < n; i++) v.push(gray[y * w + x0 + i]); return v.sort((p, q) => p - q)[Math.floor(n * 0.8)]; });
  for (let i = 0; i < n; i++) { const v = rows.map((y, k) => bg[k] - Math.min(gray[y * w + x0 + i - 1], gray[y * w + x0 + i], gray[y * w + x0 + i + 1])).sort((p, q) => p - q); col[i] = v[1]; }
  const max = Math.max(...col); if (max < 25) return 0;
  const P = []; for (let i = 0; i < n;) { if (col[i] < max * 0.5) { i++; continue; } let j = i; while (j + 1 < n && col[j + 1] >= max * 0.5) j++; P.push([i, j]); i = j + 1; }
  for (let i = 1; i < P.length; i++) { const d = (P[i][0] + P[i][1] - P[i - 1][0] - P[i - 1][1]) / 2; if (d > S * 0.3 && d < S * 1.05 && P[i - 1][1] - P[i - 1][0] < S * 0.6) return d; }
  return 0;
}
// A photo of an open book: a strip of the page next to it is in the picture. Its staves stand beside those of the page and are
// cut off by the edge of the picture. They go, and where the page ends is remembered for the words
function sidePage(staves, img, S) {
  const G = []; for (const st of [...staves].sort((a, b) => a.left - b.left)) { const g = G.find((q) => q.some((o) => Math.min(o.right, st.right) - Math.max(o.left, st.left) > Math.min(o.right - o.left, st.right - st.left) * 0.4)); if (g) g.push(st); else G.push([st]); }
  if (G.length < 2) return null; const wide = (g) => { const l = g.map((s) => s.right - s.left).sort((a, b) => a - b); return l[l.length >> 1]; }, main = G.reduce((a, g) => (wide(g) * Math.min(3, g.length) ** 0.3 > wide(a) * Math.min(3, a.length) ** 0.3 ? g : a)), W = wide(main), out = { drop: new Set() };
  for (const g of G) {
    if (g === main) continue; const right = g[0].left > main[0].left, cut = g.filter((s) => (right ? s.right > img.w - S * 6 : s.left < S * 6)).length; if (cut < g.length * 0.6 || wide(g) > W * 0.85) continue;
    // the line between both pages: as far from the one as from the other
    let best = null; const at = (s, r) => { const x = r ? s.right : s.left; return [x, (s.topAt(x) + s.botAt(x)) / 2]; }, A = main.map((s) => at(s, right)), B = g.map((s) => at(s, !right)), d = right ? 1 : -1;
    for (let b = -0.3; b <= 0.301; b += 0.02) { const a = Math.max(...A.map(([x, y]) => d * (x - b * y))), c = Math.min(...B.map(([x, y]) => d * (x - b * y))), v = c - a - Math.abs(b) * S * 6; if (!best || v > best.v) best = { v, b, x: d * (a * 0.15 + c * 0.85) }; }
    if (best.v < -S * 6) continue; g.forEach((s) => out.drop.add(s)); out[right ? 'r' : 'l'] = [best.x, best.b];
  }
  return out.drop.size ? out : null;
}
// what a worker can hand over: without functions, the picture stays where it is
const bare = (x, seen = new Map()) => { if (!x || typeof x !== 'object' || ArrayBuffer.isView(x)) return x; const o = seen.get(x); if (o) return o; const n = Array.isArray(x) ? new Array(x.length) : {}; seen.set(x, n); for (const k of Object.keys(x)) if (typeof x[k] !== 'function') n[k] = bare(x[k], seen); return n; };
export async function assembled({ R, img, st, S, kind }) { const r = await assemble(R, img, st, S, kind); r.img = null; return bare(r); }
async function assemble(R, img, traces, S, net) {
  const { hm, w } = R, c2 = S / 2;
  const heat = (c, x, y) => { x = Math.round(x); y = Math.round(y); return x < 0 || y < 0 || x >= w || y >= R.h ? 0 : hm[c][y * w + x] / 255; };
  let staves = traces.map((pts) => {
    const px = pts.map((p) => ({ x: p.x * 2 + 0.5, t: p.t * 2 + 0.5, b: p.b * 2 + 0.5 })), x0 = px[0].x, x1 = px[px.length - 1].x;
    const st = staveAt({ pts: px, left: x0, right: x1 });
    const xm = (x0 + x1) / 2; st.top = st.topAt(xm); st.bottom = st.botAt(xm); st.s = (st.bottom - st.top) / 4;
    st.slope = (st.topAt(x1) - st.topAt(x0)) / Math.max(1, x1 - x0);
    return st;
  });
  // are there really five lines? In small steps: dark at the three inner lines, light between them.
  // Headings drop out, and ends that run on over the edge of the page are cut off
  let tc = { st: null }; // the upper line over this stretch, the same for all rows and all trials
  const five = (st, xa, xb, o = 0, dk = 0, wob = 1) => {
    const r0 = Math.round(xa); if (tc.st !== st || tc.xa !== xa || tc.xb !== xb) { const v = []; for (let x = r0; x < xb; x++) v.push(st.topAt(x)); tc = { st, xa, xb, v }; } const tv = tc.v;
    const row = (pos, j) => { let a = 0, c = 0; for (let x = r0; x < xb; x++) { const y = Math.round(tv[x - r0] + o + pos * (st.s + dk) + j); if (y > 0 && y < img.h && x > 0 && x < img.w) { a += img.gray[y * img.w + x]; c++; } } return c ? a / c : 255; };
    let e = 0;
    for (let k = 0; k < 5; k++) e -= (wob ? Math.min(row(k, -1.5), row(k, -0.75), row(k, 0), row(k, 0.75), row(k, 1.5)) : row(k, 0)) / 5;
    for (let k = 0; k < 4; k++) e += row(k + 0.5, 0) / 4;
    return e; // grey levels: spaces minus lines
  };
  // how much darker line k is than what lies half a space above and below it
  const lineDark = (st, k, xa, xb) => { const at = (o) => { let a = 0, c = 0; for (let x = Math.round(xa); x < xb; x++) { const y = Math.round(st.topAt(x) + (k + o) * st.s); if (x >= 0 && x < img.w && y >= 0 && y < img.h) { a += img.gray[y * img.w + x]; c++; } } return c ? a / c : 255; }; return (at(-0.5) + at(0.5)) / 2 - Math.min(at(-0.12), at(0), at(0.12)); };
  // a staff traced with a wrong distance of the lines (lyrics pulled at it): look for the five lines near by
  const whole = (st, o, k) => { let e = 0, n = 0; for (let x = st.left + S; x < st.right - S; x += S * 6) { e += five(st, x, x + S * 3, o, k); n++; } return n ? e / n : 0; };
  staves.forEach((st) => {
    if (Math.abs(st.s / S - 1) < 0.12 || st.right - st.left < S * 20) return;
    let b = { e: whole(st, 0, 0) * 1.5, o: 0, k: 0 };
    for (const f of [0.9, 0.95, 1, 1.05, 1.1]) for (let o = -1.5; o <= 1.5; o += 0.1) { const e = whole(st, o * S, S * f - st.s); if (e > b.e) b = { e, o: o * S, k: S * f - st.s }; }
    if (!b.k) return;
    st.pts.forEach((p) => { p.t += b.o; p.b = p.t + (st.s + b.k) * 4; }); st.s += b.k; tc = { st: null };
  });
  // the trace jumped to the next line, or half of the way, within a few letters' width (a bow lies along the top line): of the two sides the one is moved
  // that then has five dark lines and not only four
  const unjump = (st) => {
    const P = st.pts, n = P.length, w = Math.max(3, Math.round((S * 3) / Math.max(1, (st.right - st.left) / n))), m = (a, b) => { const v = P.slice(Math.max(0, a), Math.min(n, b)).map((p) => p.t).sort((x, y) => x - y); return v.length > 1 ? v[v.length >> 1] : null; };
    for (let i = w, last = -1e9; i < n - w; i++) {
      const g = w >> 1, a = m(i - g - w, i - g), b = m(i + g, i + g + w); if (a == null || b == null || i - last < w * 2) continue; const d = b - a - st.slope * (P[Math.min(n - 1, i + g + (w >> 1))].x - P[Math.max(0, i - g - (w >> 1))].x); if (Math.abs(d) < S * 0.33 || Math.abs(d) > S * 1.35) continue;
      // how well five lines fit on a side when it is moved: towards the other side, or nearly not at all
      const xl = P[i].x, side = (x0, x1, sg) => { let far = [0, 0], near = 0; if (x1 - x0 < S * 3) return { g: 0 }; for (let o = -0.3; o < 1.3; o += 0.1) { let e = 0, k = 0; for (let x = x0; x < x1 - S; x += S * 3) { e += five(st, x, Math.min(x1, x + S * 3), sg * o * S, 0, 0); k++; } e /= k || 1; if (o < 0.29) near = Math.max(near, e); else if (e > far[0]) far = [e, sg * o * S]; } return { g: far[0] / Math.max(4, near), o: far[1] }; };
      const L = side(st.left, xl - S * 2, Math.sign(d)), R1 = side(xl + S * 2, st.right, -Math.sign(d)); last = i;
      if (Math.max(L.g, R1.g) < 1.06) continue; P.forEach((p) => { const f = Math.max(0, Math.min(1, (p.x - xl) / (S * 2) + 0.5)); const q = L.g >= R1.g ? L.o * (1 - f) : R1.o * f; p.t += q; p.b += q; }); tc = { st: null };
    }
  };
  staves.forEach(unjump);
  // the traced lines may run a quarter of a space beside the printed ones: move them where the five lines
  // are really dark
  for (const st of staves) {
    await breath();
    const W = S * 4, at = [];
    // the network is in doubt between two rows for the lowest or topmost line and jumps to and fro: the height of a staff
    // changes only evenly along the line
    let P = st.pts, hgt = null;
    for (let r = 0; r < 3 && P.length > 5; r++) {
      let n = 0, sx = 0, sy = 0, xx = 0, xy = 0; for (const p of P) { const d = p.b - p.t; n++; sx += p.x; sy += d; xx += p.x * p.x; xy += p.x * d; }
      const v = n * xx - sx * sx, m = v ? (n * xy - sx * sy) / v : 0, c = (sy - m * sx) / n; hgt = (x) => c + m * x; P = st.pts.filter((p) => Math.abs(p.b - p.t - hgt(p.x)) < S * 0.3);
    }
    if (hgt && P.length > st.pts.length * 0.8) P.forEach((p) => { p.b = p.t + hgt(p.x); }); else hgt = null;
    for (let x = st.left; x < st.right - W * 0.5; x += W) {
      const xa = x, xb = Math.min(st.right, x + W), E = [];
      for (let o = -0.45; o <= 0.46; o += 0.075) for (const k of [-0.05, -0.025, 0, 0.025, 0.05]) E.push({ e: five(st, xa, xb, (o - k * 2) * S, k * S + (hgt ? hgt((xa + xb) / 2) / 4 - st.s : 0), 0), o, k });
      // the middle of everything that fits nearly as well as the best (lines are thick)
      const top = Math.max(...E.map((q) => q.e)), good = E.filter((q) => q.e > top * 0.93), avg = (f) => good.reduce((a, q) => a + q[f], 0) / good.length, k = avg('k');
      const b = top > 4 ? { o: (avg('o') - k * 2) * S, k: k * S } : { o: 0, k: 0 };
      at.push({ x: (xa + xb) / 2, ...b });
    }
    if (at.length < 4) continue;
    const med = (i, f) => { const q = at.slice(Math.max(0, i - 1), i + 2).map((p) => p[f]).sort((a, b) => a - b); return q[q.length >> 1]; };
    const m = at.map((p, i) => ({ x: p.x, o: med(i, 'o'), k: med(i, 'k') }));
    st.pts.forEach((p) => {
      let i = m.findIndex((q) => q.x > p.x); if (i < 0) i = m.length;
      const a = m[Math.max(0, i - 1)], b = m[Math.min(m.length - 1, i)], f = b.x > a.x ? Math.max(0, Math.min(1, (p.x - a.x) / (b.x - a.x))) : 0;
      const o = a.o + (b.o - a.o) * f, k = a.k + (b.k - a.k) * f; p.t += o; p.b += o + k * 4;
    });
    tc = { st: null };
  }

  staves = staves.filter((st) => {
    const W = S * 2.5, segs = [];
    for (let x = st.left; x < st.right - W * 0.5; x += W) segs.push({ x, e: five(st, x, Math.min(st.right, x + W)) });
    const top = segs.map((q) => q.e).sort((a, b) => b - a)[Math.floor(segs.length * 0.3)] || 0, ok = (q) => q.e > Math.max(4, top * 0.3);
    st.lineE = top;
    let a = 0, b = segs.length - 1; const run = (i, d) => ok(segs[i]) && (!segs[i + d] || ok(segs[i + d]) || (segs[i + 2 * d] && ok(segs[i + 2 * d])));
    while (a < b && !run(a, 1)) a++; while (b > a && !run(b, -1)) b--;
    if (b - a > 3) { if (a > 0) st.left = segs[a].x; if (b < segs.length - 1) st.right = segs[b].x + W; }
    return true;
  });
  const es = staves.filter((st) => st.right - st.left > S * 20).map((st) => st.lineE).sort((a, b) => b - a), em = es[es.length >> 2] || 0;
  // one single dark line and nothing where the other four should be: a line to clap on, or a rule. It is no staff (js/omrtrommel.js looks for it)
  const single = (st) => { const D = [0, 0, 0, 0, 0]; let n = 0, lone = 0; for (let x = st.left + S; x < st.right - S * 2; x += S * 3) { const v = []; for (let k = 0; k < 5; k++) v.push(lineDark(st, k, x, x + S * 3)); v.forEach((d, k) => { D[k] += d; }); n++; const w = [...v].sort((a, b) => b - a); if (w[0] > 25 && w[1] < w[0] * 0.35) lone++; } if (n < 2) return false; const q = [...D].sort((a, b) => b - a); return (q[0] / n > 25 && q[1] < q[0] * 0.3) || (n > 5 && lone > n * 0.6); }; // the line may also run from one place to the next where the staff was laid askew
  staves = staves.filter((st) => st.lineE > em * 0.2 && !(st.lineE < em * 0.45 && single(st)));
  staves.sort((a, b) => a.top + (a.slope * (img.w / 2 - (a.left + a.right) / 2)) - (b.top + b.slope * (img.w / 2 - (b.left + b.right) / 2)));
  // symbols
  const heads = peaks(R, ['w', 'h', 'q', 'e', 's', 't', 'grace'], 0.2, c2 * 0.62, c2 * 0.36).filter((q) => q.v > 0.3 || q.p.q + q.p.h + q.p.e + q.p.s + q.p.t > 0.48); // a head is there, only its kind is unsure
  const clefs = peaks(R, ['G', 'F', 'C', 'G8'], 0.2, c2 * 1.5, c2 * 2).filter((c) => c.v > 0.35 || c.p.G + c.p.G8 > 0.38); // undecided between G and G8 is still a clef
  // a staff whose lines were lost on one side: continue it beside its neighbour, if notes stand there
  for (const st of staves) for (const side of [-1, 1]) {
    const end = side < 0 ? st.left : st.right, mid = (x) => (st.topAt(x) + st.botAt(x)) / 2;
    const nb = staves.filter((q) => q !== st && (side < 0 ? q.left < end - S * 4 : q.right > end + S * 4) && Math.min(q.right, st.right) - Math.max(q.left, st.left) > S * 12)
      .map((q) => ({ q, d: Math.abs((q.topAt(end) + q.botAt(end)) / 2 - mid(end)) })).sort((x, y) => x.d - y.d)[0];
    if (!nb || nb.d > S * 24) continue;
    const q = nb.q, to = side < 0 ? q.left : q.right, xb = side < 0 ? Math.min(st.right, q.right, end + S * 60) : Math.max(st.left, q.left, end - S * 60);
    const o1 = st.topAt(end) - q.topAt(end), o2 = st.topAt(xb) - q.topAt(xb), m = Math.max(-0.03, Math.min(0.03, (o1 - o2) / (end - xb || 1)));
    const at = (x) => { const t = q.topAt(x) + o1 + m * (x - end); return { x, t, b: t + st.s * 4 }; };
    if (staves.some((o) => o !== st && o !== q && (side < 0 ? o.left < end - S * 4 && o.right > to : o.right > end + S * 4 && o.left < to) && Math.abs(o.topAt((to + end) / 2) - at((to + end) / 2).t) < S * 5)) continue;
    const n = heads.filter((h) => (side < 0 ? h.x < end - S && h.x > to : h.x > end + S && h.x < to) && (() => { const p = at(h.x); return h.y > p.t - S && h.y < p.b + S; })()).length;
    const own = side < 0 && clefs.some((c) => c.v > 0.5 && c.x > end - S && c.x < end + S * 8 && c.y > st.topAt(c.x) && c.y < st.botAt(c.x)); // it begins properly: what stands further left are the old clefs before the bracket
    if (!n && !(side < 0 && !own && clefs.some((c) => c.v > 0.5 && c.x < end - S && c.x > to - S && (() => { const p = at(c.x); return c.y > p.t && c.y < p.b; })()))) continue;
    const add = []; for (let x = end + side * 8; side < 0 ? x > to : x < to; x += side * 8) add.push(at(x));
    add.push(at(to));
    if (side < 0) st.pts.unshift(...add.reverse()); else st.pts.push(...add);
    if (side < 0) st.left = to; else st.right = to; tc = { st: null }; unjump(st);
  }
  const accs = peaks(R, ['sharp', 'flat', 'nat', 'dsharp', 'ksharp', 'kflat'], 0.12, c2 * 0.6, c2 * 0.6)
    .filter((q) => q.v > 0.3 || heads.some((h) => h.v > 0.3 && h.x - q.x > S * 0.8 && h.x - q.x < S * 2.3 && Math.abs(h.y - q.y) < S * 0.45)) // faint ones only right before a note of the same height
    .filter((q) => q.k !== 'dsharp' || q.v > 0.25) // real double sharps are found with more than 0.7
    .filter((q) => q.v > 0.2 || !wiggle(img, q, S)); // real signs can look like that too (beams, slurs), they are found with more than 0.3
  const rests = peaks(R, ['Rw', 'Rh', 'Rq', 'Re', 'Rs', 'Rt'], 0.3, c2 * 0.8, c2 * 1.2);
  // a quarter rest looks a little like a sharp
  for (let i = accs.length - 1; i >= 0; i--) if (rests.some((r) => r.v > accs[i].v && Math.abs(r.x - accs[i].x) < S * 0.7 && Math.abs(r.y - accs[i].y) < S * 1.3)) accs.splice(i, 1);
  // nearly seen: the second network (js/omrnach.js) looks at these places again when a bar does not work out
  const far = (q, l, dx, dy) => !l.some((o) => Math.abs(o.x - q.x) < S * dx && Math.abs(o.y - q.y) < S * dy);
  const weak = peaks(R, ['Rw', 'Rh', 'Rq', 'Re', 'Rs', 'Rt'], 0.08, c2 * 0.8, c2 * 1.2).filter((q) => far(q, heads, 0.62, 0.4) && far(q, rests, 0.7, 1));
  const pale = peaks(R, ['G', 'F', 'C', 'G8'], 0.05, c2 * 1.5, c2 * 2); // only for staves without any clef, see below
  const digits = peaks(R, ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8', 'd9', 'tC', 'tcut'], 0.4, c2 * 0.7, c2 * 1);
  const reps = peaks(R, ['repS', 'repE'], 0.4, c2 * 0.7, c2 * 1.5);
  // the C of common time is no whole note
  for (let i = heads.length - 1; i >= 0; i--) { const q = heads[i]; if ((q.k === 'w' || q.k === 'h') && digits.some((d) => d.k[0] === 't' && Math.abs(d.x - q.x) < S * 0.9 && Math.abs(d.y - q.y) < S * 1.2 && d.p[d.k] > 0.5)) heads.splice(i, 1); }
  for (let i = rests.length - 1; i >= 0; i--) if (digits.some((d) => d.k[0] === 't' && Math.abs(d.x - rests[i].x) < S * 1.5 && Math.abs(d.y - rests[i].y) < S * 1.5)) rests.splice(i, 1);
  const own = (p, lim) => { // nearest staff
    let b = null, bd = lim * S;
    for (const st of staves) { if (p.x < st.left - S * 2 || p.x > st.right + S * 2) continue; const t = st.topAt(p.x), u = st.botAt(p.x), d = p.y < t ? t - p.y : p.y > u ? p.y - u : 0; if (d < bd) { bd = d; b = st; } }
    return b;
  };
  staves.forEach((st) => { st.H = []; st.A = []; st.R = []; st.C = []; st.D = []; st.P = []; st.W = []; });
  for (const h of heads) { const st = own(h, 6.5); if (st) { h.attr = { dot: h.near('dot'), up: h.near('up'), down: h.near('down'), trip: h.near('trip'), tie: h.near('tie') }; h.posF = st.posAt(h.x, h.y); h.pos = Math.round(h.posF); st.H.push(h); } }
  const ownLine = between(img, staves, S), notThat = new Map(); // between two staves: the ledger lines say where a head belongs
  if (net !== 'hand') for (const st of staves) for (const h of [...st.H]) { const o = ownLine(h, st); if (!o) continue; st.H.splice(st.H.indexOf(h), 1); h.posF = o.posAt(h.x, h.y); h.pos = Math.round(h.posF); o.H.push(h); notThat.set(h, { st, o }); }
  staves.forEach((st) => { st.H = st.H.filter((h) => !(h.posF < -0.4 && equalSign(img, h, S, st))); }); // the note of a metronome mark
  // text above and below the staff: a head out there needs its ledger lines (or a stem that says it is one)
  const ledger = (h, st) => {
    const dy = st.s, t = st.topAt(h.x), b = st.botAt(h.x), n = h.y < t ? Math.floor((t - h.y) / dy + 0.3) : Math.floor((h.y - b) / dy + 0.3);
    if (n < 1) return 1;
    const y = h.y < t ? t - n * dy : b + n * dy, px = (x, y) => { const i = Math.round(y) * img.w + Math.round(x); return i >= 0 && i < img.gray.length ? img.gray[i] : 255; };
    // the line sticks out left and right of the head: dark there, paper above and below it
    const side = (d) => { let best = 0; for (let j = -dy * 0.3; j <= dy * 0.3; j += 1) { let e = 0; for (const q of [0.78, 0.86, 0.94]) { const x = h.x + d * q * dy; e += Math.min(px(x, y + j - dy * 0.32), px(x, y + j + dy * 0.32)) - px(x, y + j); } best = Math.max(best, e / 3); } return best; };
    return (side(-1) + side(1)) / 2 / Math.max(8, st.lineE);
  };
  staves.forEach((st) => { st.H = st.H.filter((h) => (h.posF > -1.6 && h.posF < 9.6) || h.v > 0.8 || ledger(h, st) > 0.35); });
  // thick final bar lines are no notes
  staves.forEach((st) => { st.H = st.H.filter((h) => h.x < st.right - S * 1.2 || h.v > 0.6); });
  for (const h of accs) { let st = own(h, 6.5); if (st) { for (const [n, m] of notThat) if (m.st === st && n.x - h.x > S * 0.7 && n.x - h.x < S * 3 && Math.abs(n.y - h.y) < S * 0.5) { st = m.o; break; } h.posF = st.posAt(h.x, h.y); st.A.push(h); } }
  for (const h of rests) { const st = own(h, 1.2); if (st && !heads.some((q) => q.v > h.v * 0.8 && Math.abs(q.x - h.x) < S * 0.9 && Math.abs(q.y - h.y) < S * 1.3)) { h.attr = { dot: h.near('dot') }; h.pos = st.posAt(h.x, h.y); st.R.push(h); } }
  // two voices in one staff push the rests far out: above a note whose stem goes down, below one whose stem goes up, or in a row with such a rest
  const out = rests.filter((h) => h.v > 0.7 && !own(h, 1.2) && !heads.some((q) => q.v > h.v * 0.8 && Math.abs(q.x - h.x) < S * 0.9 && Math.abs(q.y - h.y) < S * 1.3)), apart = [];
  for (const again of [false, true]) for (const h of out) {
    if (h.st) continue; const near = staves.filter((st) => h.x > st.left && h.x < st.right).map((st) => { const t = st.topAt(h.x), b = st.botAt(h.x); return { st, up: h.y < t, d: (h.y < t ? t - h.y : h.y - b) / S }; }).filter((q) => q.d > 0 && q.d < 4.5).sort((a, b) => a.d - b.d);
    const q = near.find(({ st, up, d }) => (again ? apart.some((o) => o.st === st && o.up === up && Math.abs(o.x - h.x) < S * 30 && Math.abs(o.d - d) < 0.6)
      : st.H.some((n) => n.k !== 'grace' && Math.abs(n.x - h.x) < S * 0.9 && (up ? n.y > h.y && n.attr.down > 0.5 && n.attr.up < 0.3 : h.v > 0.85 && n.y < h.y && n.attr.up > 0.5 && n.attr.down < 0.3))));
    if (q) { h.st = q.st; if (!again) apart.push({ ...q, x: h.x }); }
  }
  for (const h of out) if (h.st) { h.attr = { dot: h.near('dot') }; h.pos = h.st.posAt(h.x, h.y); h.st.R.push(h); delete h.st; }
  for (const h of weak) { const st = own(h, h.k[0] === 'R' ? 1.2 : 4); if (st) st.W.push(h); }
  for (const h of clefs) { const st = own(h, 1.5); if (st) { h.pos = st.posAt(h.x, h.y); st.C.push(h); } }
  for (const h of digits) { const st = own(h, 0.6); if (st) { h.pos = st.posAt(h.x, h.y); st.D.push(h); } }
  for (const h of reps) { const st = own(h, 0.3); if (st) st.P.push(h); }
  // lines that are no staves (tables, headings) carry no clef at the left; short and crooked ones neither
  const mlen = staves.map((st) => st.right - st.left).sort((a, b) => b - a)[staves.length >> 1] || 0;
  const hasClef = (st) => st.C.some((c) => c.v > 0.5 && c.x < st.left + S * 8), most = staves.filter(hasClef).length >= staves.length * 0.65;
  staves = staves.filter((st) => {
    const clef = hasClef(st), len = st.right - st.left;
    if (clef || (st.lineE > em * 0.5 && len > mlen * 0.6)) return true;
    // crooked: not along an even curve (the page of a book bulges)
    const n = st.pts.length, xm = (st.left + st.right) / 2, u = st.pts.map((p) => (2 * (p.x - xm)) / len), M = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
    st.pts.forEach((p, i) => { const f = [1, u[i], u[i] * u[i]]; for (let a = 0; a < 3; a++) { for (let b = 0; b < 3; b++) M[a][b] += f[a] * f[b]; M[a][3] += f[a] * p.t; } });
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (b !== a && M[a][a]) { const q = M[b][a] / M[a][a]; for (let c = a; c < 4; c++) M[b][c] -= q * M[a][c]; }
    const e = M.map((l, a) => (l[a] ? l[3] / l[a] : 0)); let dev = 0, line = 0; st.pts.forEach((p, i) => { line = Math.max(line, Math.abs(p.t - (st.topAt(st.left) + st.slope * (p.x - st.left)))); if (n > 5) dev = Math.max(dev, Math.abs(p.t - e[0] - e[1] * u[i] - e[2] * u[i] * u[i])); }); if (n <= 5 || line < dev) dev = line;
    return len > mlen * (most ? 0.85 : 0.5) && dev < S * 1.5 && st.H.length + st.R.length >= 3;
  });
  // every staff begins with a clef: where none was seen, the best trace of one counts
  staves.forEach((st) => {
    if (st.C.some((c) => c.x < st.left + S * 7)) return;
    const h0 = Math.min(...st.H.map((h) => h.x), ...st.A.map((h) => h.x + S), 1e9), c = pale.filter((q) => q.x > st.left - S && q.x < Math.min(st.left + S * 5, h0) && own(q, 1) === st).sort((p, q) => q.v - p.v)[0];
    if (c) { c.pos = st.posAt(c.x, c.y); c.pale = true; st.C.push(c); }
  });

  const side = sidePage(staves, img, S); if (side) staves = staves.filter((st) => !side.drop.has(st));

  // systems
  const ridge = (c, xa, ya, xb, yb) => { let s = 0, n = 0; const N = Math.max(4, Math.round(Math.abs(yb - ya) / 3)); for (let i = 0; i <= N; i++) { const x = (xa + ((xb - xa) * i) / N) / 2, y = (ya + ((yb - ya) * i) / N) / 2; s += Math.max(heat(c, x, y), heat(c, x - 1, y), heat(c, x + 1, y)); n++; } return s / n; };
  // barline candidates of every staff
  staves.forEach((st) => {
    const prof = [];
    for (let x = st.left - S; x <= st.right + S * 1.2; x += 2) { const t = st.topAt(x), b = st.botAt(x), m = (st.slope * (b - t)) / 2; prof.push({ x, v: ridge(CH.bar, x + m, t + 2, x - m, b - 2) }); }
    st.cand = [];
    for (let i = 1; i + 1 < prof.length; i++) if (prof[i].v > 0.28 && prof[i].v >= prof[i - 1].v && prof[i].v > prof[i + 1].v) st.cand.push({ ...prof[i] });
  });
  // the line at the left end that holds a system together, looked for in the picture: dark all the way from one staff to the
  // next. The network misses it next to thick brackets
  // dark means darker than the paper beside it: in a photo with a shadow the paper itself is grey
  const paper = (p) => Math.max(...[-1.4, -0.8, 0.8, 1.4].map((f) => img.gray[p + Math.round(S * f)] || 0));
  const inked = (a, b) => {
    const l = Math.min(a.left, b.left), r = Math.max(a.left, b.left); let best = 0;
    if (r - l > S * 12) return 0;
    for (let x = l - S * 2.2; x <= r + S * 0.8; x++) for (let d = -S * 0.75; d <= S * 0.76; d += S * 0.15) { // a page that bulges leans here
      const ya = a.botAt(x) + 2, yb = b.topAt(x) - 2; if (yb - ya < S * 1.5) return 0;
      let n = 0, k = 0, run = 0, hole = 0;
      for (let y = ya; y <= yb; y++) {
        const X = Math.round(x + d * ((y - ya) / (yb - ya) - 0.5) * 2), Y = Math.round(y); if (X < 2 || X >= img.w - 2 || Y < 0 || Y >= img.h) break; k++;
        const p = Y * img.w + X, v = Math.min(img.gray[p - 1], img.gray[p], img.gray[p + 1]); if (v < 165 && v < paper(p) * 0.8) { n++; run = 0; } else hole = Math.max(hole, ++run);
      }
      if (k && hole < S * 0.5) best = Math.max(best, n / k);
    }
    return best;
  };
  const link = [0];
  for (let i = 1; i < staves.length; i++) {
    const a = staves[i - 1], b = staves[i];
    let v = 0;
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0 && b.top - a.bottom < S * 22) {
      const l = Math.min(a.left, b.left);
      for (const c of [CH.sys, CH.bar]) for (let x = l - S * 1.6; x <= Math.max(a.left, b.left) + S * 1.6; x += 1.5) for (const d of [-2, 0, 2]) v = Math.max(v, ridge(c, x + d, a.botAt(x) + 3, x - d, b.topAt(x) - 3) - (Math.abs(a.left - b.left) > S * 4 ? 0.2 : 0));
      const thr = a.cand.filter((q) => q.v > 0.5).map((q) => b.cand.filter((r) => Math.abs(r.x - q.x) < S * 1.2).reduce((m, r) => Math.max(m, ridge(CH.bar, q.x, a.botAt(q.x) + 3, r.x, b.topAt(r.x) - 3)), 0));
      if (thr.filter((q) => q > 0.5).length >= 2) v = Math.max(v, 0.9);
    }
    if (v < 0.9 && b.top - a.bottom < S * 22 && inked(a, b) > 0.95) v = 0.9;
    link.push(v);
  }
  // the network only suspects a connection and the picture shows none, although the line can be seen clearly elsewhere
  { const ink = link.map((v, i) => (i ? inked(staves[i - 1], staves[i]) : 0)), on = link.map((v, i) => i).filter((i) => i && link[i] > 0.32);
    if (on.filter((i) => ink[i] > 0.9).length >= Math.max(2, on.length * 0.25)) on.forEach((i) => { if (link[i] < 0.75 && ink[i] < 0.5) link[i] = 0.1; }); }
  // the fold of a book is as dark as a system line, but it goes on above the first and below the last staff
  if (side) {
    const fold = (st, up) => { const y0 = up ? st.topAt(st.left) - S * 3.5 : st.botAt(st.left) + S * 0.7, y1 = y0 + S * 2.8; for (let x = st.left - S * 2.4; x <= st.left + S * 0.8; x++) for (let d = -S * 0.45; d <= S * 0.46; d += S * 0.15) { let n = 0, k = 0; for (let y = y0; y < y1; y++) { const X = Math.round(x + d * (((y - y0) / (y1 - y0)) * 2 - 1)), Y = Math.round(y); if (X < 2 || Y < 0 || Y >= img.h || X >= img.w - 2) continue; const p = Y * img.w + X, v = Math.min(img.gray[p - 1], img.gray[p], img.gray[p + 1]); k++; if (v < 165 && v < paper(p) * 0.85) n++; } if (k > S && n / k > 0.9) return true; } return false; };
    for (let i = 1; i < staves.length;) { let j = i; while (j < staves.length && link[j] > 0.32) j++; if (j > i && fold(staves[i - 1], true) && fold(staves[j - 1], false)) for (let q = i; q < j; q++) link[q] = 0; i = Math.max(j, i) + 1; }
  }
  // the left end of a staff was not seen, so there is no line to look for: in a choir the barlines of one system stand exactly
  // below each other, and the staves are no further apart than the others
  { const dist = (i) => { const a = staves[i - 1], b = staves[i], x = (Math.max(a.left, b.left) + Math.min(a.right, b.right)) / 2; return b.topAt(x) - a.botAt(x); }, tied = link.map((v, i) => i).filter((i) => i && link[i] > 0.32), g = tied.map(dist).sort((a, b) => a - b), mg = g[g.length >> 1];
    if (tied.some((i) => tied.includes(i + 1))) for (let i = 1; i < staves.length; i++) {
      if (link[i] > 0.32 || dist(i) > mg * 1.3) continue;
      const B = [staves[i - 1], staves[i]].map((st) => st.cand.filter((q) => q.v > 0.5 && q.x > Math.max(staves[i - 1].left, staves[i].left) + S * 3).map((q) => q.x)), hit = B[0].filter((x) => B[1].some((y) => Math.abs(x - y) < S * 1.2)).length;
      if (hit >= 3 && hit >= Math.max(B[0].length, B[1].length) * 0.8) link[i] = 0.5;
    } }
  let sys = [];
  staves.forEach((st, i) => { if (i && link[i] > 0.32) sys[sys.length - 1].push(i); else sys.push([i]); });
  // a system line that was not seen: two neighbours together have as many staves as the others
  const cnt = {}; sys.forEach((s) => { cnt[s.length] = (cnt[s.length] || 0) + 1; });
  const N = Math.max(...Object.keys(cnt).map(Number).filter((n) => cnt[n] >= 2 || sys.length <= 2), 0);
  for (let i = 0; i + 1 < sys.length; i++) if (N > 1 && sys[i].length < N && sys[i].length + sys[i + 1].length === N && link[sys[i + 1][0]] > 0.15) { sys[i].push(...sys[i + 1]); sys.splice(i + 1, 1); i = -1; }
  const gap = (i) => { const a = staves[i - 1], b = staves[i], x = Math.max(a.left, b.left) + S * 4; return b.topAt(x) - a.botAt(x); };
  const kind = (idx) => idx.map((i) => { const c = staves[i].C.filter((q) => q.x < staves[i].left + S * 8)[0]; return c ? c.k : '?'; });
  for (const big of [...sys].sort((a, b) => b.length - a.length)) {
    if (big.length < 2) continue;
    // where the line of this system can be seen, it has to be there for the others too
    const seen = big.slice(1).every((q) => inked(staves[q - 1], staves[q]) > 0.9);
    const kb = kind(big), gm = Math.max(...big.slice(1).map(gap));
    for (let i = 0; i + 1 < sys.length; i++) {
      if (sys[i].length >= big.length) continue;
      let j = i, idx = [...sys[i]]; while (idx.length < big.length && sys[j + 1]) idx = idx.concat(sys[++j]);
      if (idx.length !== big.length || kind(idx).some((k, q) => k !== '?' && kb[q] !== '?' && k !== kb[q])) continue;
      const joints = sys.slice(i + 1, j + 1).map((s) => s[0]);
      if (joints.every((q) => link[q] > 0.12 && gap(q) < gm * 1.5 && (!seen || inked(staves[q - 1], staves[q]) > 0.6))) { sys.splice(i, j - i + 1, idx); }
    }
  }
  // handwriting: brackets and strokes at the margin tie neighbours together that do not belong together. Systems of different
  // size are rare there: an even division is taken if it explains the barlines (one below the other within a system only) better
  if (net === 'hand' && new Set(sys.map((s) => s.length)).size > 1) {
    const cx = (st) => st.cand.filter((q) => q.v > 0.4 && q.x > st.left + S * 8 && q.x < st.right - S * 2).map((q) => q.x), hit = (A, B) => A.filter((x) => B.some((y) => Math.abs(x - y) < S * 1.3)).length;
    const line = link.map((_, i) => { if (!i) return 0; const A = cx(staves[i - 1]), B = cx(staves[i]), n = A.length + B.length; return Math.min(A.length, B.length) < 3 ? 0 : ((hit(A, B) + hit(B, A)) / n - 0.5) * 3; });
    const worth = (cut) => link.reduce((s, v, i) => { if (!i) return 0; const q = Math.min(0.9, v) - 0.45 + line[i]; return s + (cut(i) ? -q : q); }, 0);
    let best = null; for (let n = 2; n <= staves.length; n++) if (staves.length % n === 0) { const w = worth((i) => i % n === 0); if (!best || w > best.w) best = { n, w }; }
    const heads = new Set(sys.map((s) => s[0])); if (best && best.w > worth((i) => heads.has(i))) sys = Array.from({ length: staves.length / best.n }, (_, k) => Array.from({ length: best.n }, (_, i) => k * best.n + i));
  }
  const systems = sys.map((idx) => ({ staves: idx }));
  systems.forEach((sy, k) => {
    const sts = sy.staves.map((i) => staves[i]); sts.forEach((st) => { st.sys = k; });
    // how many barlines run through the gap below every line: the two staves of a piano, not those of singers
    if (sts.length > 1) sy.join = sts.slice(1).map((lo, i) => { const up = sts[i], xs = up.cand.filter((q) => q.v > 0.45 && q.x > up.left + S * 6 && lo.cand.some((o) => Math.abs(o.x - q.x) < S && o.v > 0.3)); return xs.length ? xs.filter((q) => ridge(CH.bar, q.x, up.botAt(q.x) + 3, q.x, lo.topAt(q.x) - 3) > 0.45).length / xs.length : 0; });
    if (sts.length === 2) { const xs = sts[0].cand.filter((q) => q.v > 0.45); const con = xs.filter((q) => ridge(CH.bar, q.x, sts[0].botAt(q.x) + 3, q.x, sts[1].topAt(q.x) - 3) > 0.45); sy.brace = xs.length > 1 && con.length >= xs.length * 0.5; }
    // barlines: seen in enough staves of the system, double lines become one
    // a page that was copied askew: the barlines of a tall system lean, although every staff lies level. u: the place without this lean
    const cl = [], ys = sts.map((st) => st.topAt((st.left + st.right) / 2)), y0 = (ys[0] + ys[ys.length - 1]) / 2, all = sts.flatMap((st, i) => st.cand.map((c) => ({ ...c, st, dy: ys[i] - y0, i })));
    let lean = () => 0; if (sts.length > 2) { // more so at one side than at the other, when the sheet lay in a slope
      const Q = all.filter((q) => q.v > 0.5), xm = (sts[0].left + sts[0].right) / 2, hw = Math.max(S, (sts[0].right - sts[0].left) / 2), pairs = []; for (const a of Q) for (const b of Q) if (b.i > a.i && Math.abs(a.x - b.x) < S * 4) pairs.push([a.x - b.x, a.dy - b.dy, ((a.x + b.x) / 2 - xm) / hw]);
      const score = (l, g) => { let n = 0; for (const [d, y, x] of pairs) if (Math.abs(d - (l + g * x) * y) < S * 0.4) n++; return n; }, zero = score(0, 0); let top = zero * 1.12 + 1;
      for (let g = -4; g <= 4; g++) for (let l = -15; l <= 15; l++) { const n = score(l * 0.004, g * 0.006) - Math.abs(g) * zero * 0.01; if (n > top) { top = n; lean = (x) => l * 0.004 + (g * 0.006 * (x - xm)) / hw; } }
    }
    for (const q of all) q.u = q.x - lean(q.x) * q.dy;
    for (const q of all.sort((a, b) => b.v - a.v)) { const c = cl.find((k2) => Math.abs(k2.x - q.u) < S * 0.8 && !k2.m.some((m) => m.st === q.st)); if (c) { c.m.push(q); c.x = c.m.reduce((a, m) => a + m.u, 0) / c.m.length; } else cl.push({ x: q.u, m: [q] }); }
    let bars = cl.map((c) => ({ x: c.x, all: c.m.length >= sts.length * 0.7, v: c.m.reduce((a, m) => a + m.v, 0) / sts.length, at: sts.map((st) => { const m = c.m.find((q) => q.st === st); return m ? m.x : c.x + lean(c.x) * (ys[sts.indexOf(st)] - y0); }) })).filter((c) => c.v > (sts.length > 1 ? 0.4 : 0.45)).sort((a, b) => a.x - b.x);
    const left = Math.max(...sts.map((st) => st.left)), merged = [];
    // a second line has to be there in nearly all staves, else it is the same line seen twice
    for (const b of bars) { const L = merged[merged.length - 1]; if (L && b.x - L.x2 < S * 1.35) { if (L.all && b.all) { L.x2 = b.x; L.n++; L.w = b.x - L.x; L.at2 = b.at; } else if (b.v > L.v) Object.assign(L, { ...b, x2: b.x, at2: b.at }); } else merged.push({ ...b, x2: b.x, at2: b.at, n: 1 }); }
    bars = merged.filter((b) => b.x > left + S * 2);
    // the picture decides about double lines: the network often sees only one
    for (const b of bars) { const D = sts.map((st, i) => twoLines(img, st, b.at[i], S)).filter(Boolean); if (D.length >= Math.max(1, sts.length * 0.7)) { b.n = Math.max(b.n, 2); b.w = Math.max(b.w || 0, D.sort((x, y) => x - y)[D.length >> 1]); } else if (b.n > 1 && !D.length && b.w < S * 0.5) b.n = 1; }
    sy.bars = bars;
    sts.forEach((st, i) => { st.bars = bars.map((b) => b.at[i]); st.bars2 = bars.map((b) => b.at2[i]); });
    // repeat dots
    const rp = sts.flatMap((st) => st.P);
    bars.forEach((b) => { const f = (k2) => { const n = rp.filter((p) => p.k === k2 && Math.abs(p.x - (b.x + b.x2) / 2) < S * 2.2).length; return n >= Math.max(1, sts.length * 0.4) && (b.n > 1 || sts.length < 2 || n >= sts.length * 0.75); }; // dots at a single line, in one staff only: dirt of the copy
      b.repE = f('repE'); b.repS = f('repS'); });
    sy.repS0 = rp.filter((p) => p.k === 'repS' && p.x < left + S * 16 && (!bars[0] || p.x < bars[0].x - S * 3)).length >= Math.max(1, sts.length * 0.4);
  });
  // old editions print the old clef before the bracket (a C clef), the valid one follows without a note between them
  for (const st of staves) { const [a, b] = st.C.filter((c) => c.x < st.left + S * 11).sort((p, q) => p.x - q.x); if (a && b && a.k === 'C' && b.k !== 'C' && b.v > 0.5 && b.x - a.x < S * 8 && !st.H.some((h) => h.x > a.x - S && h.x < b.x)) st.C = st.C.filter((c) => c.x > b.x - S); }
  // tenor clefs: the small 8 is easy to miss for the network
  const gs = staves.map((st) => ({ st, c: st.C.filter((c) => c.x < st.left + S * 7).sort((p, q) => p.x - q.x)[0] })).filter((q) => q.c && q.c.k[0] === 'G').map((q) => ({ ...q, z: clefTail(img, q.st, q.c.x, S) }));
  const zs = gs.map((q) => q.z).filter((z) => z > 0.7).sort((x, y) => x - y), zn = zs[zs.length >> 2];
  if (zn < 1.9) gs.forEach((q) => { if (q.c.k === 'G' && q.c.p.G8 > 0.12 && q.z > zn + 0.45 && q.z < zn + 1.8) q.c.k = 'G8'; });
  else gs.forEach((q) => { if (q.z > 1.9 && q.z < 3.4) q.c.k = 'G8'; }); // tenor clefs only
  // what the dialog shows
  staves.forEach((st) => {
    const c0 = st.C.filter((c) => c.x < st.left + S * 7).sort((a, b) => a.x - b.x)[0];
    st.clef = c0 ? clefOf(c0) : null; st.c0 = c0;
  });
  // small clefs within the line that the network has missed
  if (net === 'hand') { beamValues(img, staves); await breath(); }
  if (net !== 'hand') { const drums = drumStaves(img, staves); await breath(); addCrosses(img, drums ? staves.filter((st) => !st.perc) : staves); await breath(); }
  // clapping and the like on one single line: beside the staves, not one of them
  const one = net === 'hand' ? [] : rhythmLines(img, staves, systems, S), rhythm = one.length ? rhythmSigns(img, one, heads, [...rests, ...weak.filter((q) => q.k[0] === 'R')]) : null; await breath();
  for (const l of one) { const on = (h) => h.x > l.st.left && h.x < l.st.right && Math.abs(h.y - l.st.lineAt(h.x)) < S * 0.8; for (const st of staves) { st.H = st.H.filter((h) => !on(h)); st.R = st.R.filter((h) => !on(h)); } } // they are no notes far above a staff
  fourBeams(img, staves); await breath(); beamLinks(img, staves); twoDots(img, staves); await breath(); crossBeams(img, staves, systems);
  await breath(); for (const c of smallClefs(img, staves.filter((st) => !st.perc), S)) if (c.v > CLEFS.on && !c.st.C.some((q) => Math.abs(q.x - c.x) < S * 2)) c.st.C.push({ x: c.x, y: c.st.topAt(c.x) + c.st.s * (c.k === 'G' ? 3 : 1), k: c.k, v: c.v, p: { [c.k]: c.v }, pos: c.k === 'G' ? 6 : 2, small: true });
  staves.forEach((st) => {
    st.heads = st.H.map((h) => ({ x: h.x, y: h.y, filled: !(h.k === 'w' || h.k === 'h'), k: h.k }));
    st.rests = st.R.map((r) => ({ x: r.x, y: r.y, d: r.k }));
    st.lines = [];
  });
  const sl = staves.map((st) => st.slope).sort((a, b) => a - b)[staves.length >> 1] || 0;
  await breath(); const marks = marksOf(R, S); marks.slurs = moreBows({ w: R.w, h: R.h, slur: R.hm[CH.slur] }, staves, marks.slurs, S); shortHairs(marks, staves, S); await breath();
  const wedge = inRows(wedges(img, staves)).filter((o) => net !== 'hand' || o.k !== 'strong-accent'); // written flags and loops look like a ^
  marks.arts = [...marks.arts.filter((a) => !wedge.some((o) => Math.abs(o.x - a.x) < S * 0.6 && Math.abs(o.y - a.y) < S * 0.45)), ...wedge];
  const res = { marks, staves, systems, S, angle: +((Math.atan(sl) * 180) / Math.PI).toFixed(1), img, net: true, fifths: 0 };
  if (rhythm && rhythm.length) res.rhythm = rhythm;
  if (side) res.edge = { l: side.l, r: side.r };
  return res;
}
export const clefOf = (c) => (c.k === 'C' ? (Math.abs(c.pos - 2) < 1 ? 'C4' : 'C3') : c.k);
// get everything ready while the scan window is open: load the network, build the programs of the graphics chip
let warming = null;
export const omrReady = () => (handheld ? Promise.resolve() : warming || (warming = (async () => {
  const m = await load(), { tf } = m;
  if (m.backend !== 'webgl') { if ((await cores()).length) free(180000); return; }
  const before = tf.getBackend(); if (before !== 'webgl') await tf.setBackend('webgl');
  const f = new Float32Array(T * T); await runTile(m, f, T, T);
  // some phones have several quick processor cores and a slow graphics chip: whoever is faster does the work
  const t0 = performance.now(); await runTile(m, f, T, T); const tG = performance.now() - t0;
  if (tf.getBackend() !== before) await tf.setBackend(before);
  if (tG > 350) {
    const W = await cores(), one = () => Promise.all(W.map((c) => { const g = new Float32Array(T * T); return c.ask({ f: g, tw: T, th: T }, [g.buffer]); }));
    if (W.length) { await one(); const t1 = performance.now(); await one(); const tC = (performance.now() - t1) / W.length; slowGpu = tC < tG * 0.8; if (slowGpu) free(180000); else { W.forEach((c) => c.stop()); pool = null; } }
  }
})().catch((e) => { console.warn('Vorbereitung:', e); })));
// who calculates, for both networks: workers on the processor cores, or the graphics chip (else WebAssembly) in this thread
export async function calculator() {
  clearTimeout(rest);
  // on phones and tablets the page itself never loads the network
  const W = handheld ? await cores() : []; if (W.length) return { cores: W, gpu: false, end: async () => { if (pool) free(); } };
  const m = await load(), { tf } = m, gpu = m.backend === 'webgl' && !slowGpu, w = gpu ? [] : await cores(); clearTimeout(rest);
  const before = tf.getBackend(); if (before !== m.backend) await tf.setBackend(m.backend); // the audio recognition keeps its own
  return { cores: w, gpu, tf, m, end: async () => { if (pool && pool.length) free(); if (tf.getBackend() !== before) await tf.setBackend(before); } };
}
// all pages are read: give the memory back now
// reading is given up: whatever is still being calculated stops at the next step and its cores are closed at once
const pause = breath; let era = 0; export const halt = () => { era++; omrStop(); };
/** () => throws as soon as halt() was called after this moment */
export const watch = () => { const my = era; return () => { if (my !== era) throw Object.assign(new Error('Angehalten'), { halted: true }); }; };
export function omrStop() { vorStop(); clearTimeout(rest); if (pool && pool.length) { used = true; pool.forEach((w) => w.stop()); pool = null; warming = null; } }
