// Cantoro note recognition (OMR) from photos, scans and PDF pages – runs fully in the browser.
// Pipeline: grey image -> adaptive threshold -> deskew -> staff lines -> systems (staves joined by the
// system line, piano braces) -> line removal -> connected components -> per staff: clef, key signature,
// time signature zone, note heads (filled / hollow), stems, beams/flags, dots, accidentals, rests,
// barlines -> measures (lengths checked against the most common bar length) -> a full score
// (parts, clefs, key, metre, pickup, up to two voices per staff).
// Designed for printed music; handwriting and very dense piano music are beyond it.
import { colourInk } from './handnotiz.js';
import { DIV, STEPS, STEP_PC, keyAlter, decompose } from './editor.js';
import { readPage, omrReady, watch } from './omrnet.js';
export { omrReady };
import { toScoreNet } from './omrscore.js';
import { readAgain } from './omrnach.js';
import { hardly, surer } from './lesbar.js';

// The neural network reads the page; the classic method below is only used when it cannot run
// (no memory, model not loaded offline).
// kind: '' finds out by itself, 'print', 'hand' (handwriting, with a network of its own)
export async function recogniseSmart(src, progress, turn, kind = '') {
  const live = watch();
  try {
    let far = 0; const show = progress && ((x) => { if (x > far) progress(far = x); });
    let r = await readPage(src, show && ((x) => show(x * (kind === 'hand' ? 1 : 0.93))), turn, kind === 'hand' ? 'hand' : '');
    if (kind === 'hand') { r.hand = true; live(); return r; }
    // print hardly to be read looks like handwriting: the other network has a look, and the one that is surer is believed
    if (!kind && hardly(r) === 'hand') try {
      const h = await readPage(src, show && ((x) => show(0.93 + 0.07 * x)), turn ?? null, 'hand'); if (surer(h, r)) { h.hand = true; live(); return h; }
    } catch (e) { live(); console.warn('Handschrift-Netz:', e); }
    if (progress) progress(0.93);
    try { await readAgain(r, progress && ((x) => progress(0.93 + 0.07 * x))); } catch (e) { live(); console.warn('Nachlesen:', e); } // the first reading stays
    live(); return r;
  } catch (e) { live(); console.warn('OMR-Netz:', e); const r = recognise(src.gray ? src : imageToGray(src)); r.classic = String(e.message || e); return r; }
}

// diatonic index (oct*7+step) of the top staff line
const TOP_LINE = { G: 38, G8: 31, G8a: 45, F: 26, C3: 32, C4: 30 };

export function imageToGray(src, maxW = 2000) {
  const w0 = src.videoWidth || src.naturalWidth || src.width, h0 = src.videoHeight || src.naturalHeight || src.height;
  const sc = Math.min(1, maxW / w0);
  const w = Math.round(w0 * sc), h = Math.round(h0 * sc);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
  g.drawImage(src, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data;
  const gray = new Uint8ClampedArray(w * h);
  for (let i = 0, j = 0; i < gray.length; i++, j += 4) gray[i] = (d[j] * 77 + d[j + 1] * 150 + d[j + 2] * 29) >> 8;
  const pen = maxW > 2000 ? colourInk(d, w, h) : null; return pen ? { gray, w, h, pen: pen.mask } : { gray, w, h }; // coloured strokes somebody wrote into the print
}
function rotateGray(img, deg) {
  if (!deg) return img;
  const { gray, w, h } = img;
  const out = new Uint8ClampedArray(w * h).fill(255);
  const a = (deg * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
  const cx = w / 2, cy = h / 2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const fx = ca * (x - cx) - sa * (y - cy) + cx, fy = sa * (x - cx) + ca * (y - cy) + cy;
    const x0 = Math.floor(fx), y0 = Math.floor(fy);
    if (x0 < 0 || y0 < 0 || x0 + 1 >= w || y0 + 1 >= h) continue;
    const ax = fx - x0, ay = fy - y0, i = y0 * w + x0;
    out[y * w + x] = (gray[i] * (1 - ax) + gray[i + 1] * ax) * (1 - ay) + (gray[i + w] * (1 - ax) + gray[i + w + 1] * ax) * ay;
  }
  return { gray: out, w, h };
}
// adaptive threshold (Bradley) with an integral image; a global Otsu limit keeps grey paper white
export function binarize({ gray, w, h }, k = 0.16) {
  const I = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) { row += gray[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + row; }
  }
  const hist = new Float64Array(256);
  for (let i = 0; i < gray.length; i++) hist[gray[i]]++;
  let sum = 0; for (let i = 0; i < 256; i++) sum += i * hist[i];
  let sB = 0, wB = 0, best = 0, otsu = 160;
  for (let t = 0; t < 256; t++) {
    wB += hist[t]; if (!wB) continue;
    const wF = gray.length - wB; if (!wF) break;
    sB += t * hist[t];
    const mB = sB / wB, mF = (sum - sB) / wF, v = wB * wF * (mB - mF) ** 2;
    if (v > best) { best = v; otsu = t; }
  }
  const limit = Math.min(215, otsu + 40);
  const r = Math.max(8, Math.round(w / 45));
  const b = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1);
      const s = I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0];
      const mean = s / ((x1 - x0) * (y1 - y0));
      const g = gray[y * w + x];
      b[y * w + x] = g < mean * (1 - k) && g < limit ? 1 : 0;
    }
  }
  return { b, w, h };
}
// skew angle: maximise the variance of the horizontal projection (staff lines become sharp peaks)
export function skewAngle(bin) {
  const { b, w, h } = bin;
  const pts = [];
  for (let y = 0; y < h; y++) for (let x = (y % 3); x < w; x += 3) if (b[y * w + x]) pts.push(x, y);
  let best = 0, bs = -1;
  const score = (deg) => {
    const t = Math.tan((deg * Math.PI) / 180);
    const hist = new Float64Array(h + w);
    for (let i = 0; i < pts.length; i += 2) { const yy = Math.round(pts[i + 1] - pts[i] * t + w * 0.5); if (yy >= 0 && yy < hist.length) hist[yy]++; }
    let s = 0; for (const v of hist) s += v * v; return s;
  };
  for (let d = -6; d <= 6; d += 0.5) { const s = score(d); if (s > bs) { bs = s; best = d; } }
  for (let d = best - 0.4; d <= best + 0.4; d += 0.1) { const s = score(d); if (s > bs) { bs = s; best = d; } }
  for (let d = best - 0.08; d <= best + 0.08; d += 0.02) { const s = score(d); if (s > bs) { bs = s; best = d; } }
  return Math.round(best * 100) / 100;
}
// staff lines -> groups of five equidistant lines
export function findStaves(bin) {
  const { b, w, h } = bin;
  // only thin strokes count as staff lines: beams, note heads and text that touch or lie near a line
  // would shift it or look like one. The line width is the most frequent height of a dark run.
  const hist = new Float64Array(64);
  const runs = (f) => { for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) { if (!b[y * w + x]) continue; const y0 = y; while (y + 1 < h && b[(y + 1) * w + x]) y++; f(x, y0, y); } };
  runs((x, y0, y1) => { hist[Math.min(63, y1 - y0 + 1)]++; });
  let lw = 1; for (let k = 2; k < 40; k++) if (hist[k] > hist[lw]) lw = k;
  const maxTh = Math.max(3, Math.round(lw * 1.7 + 1));
  const proj = new Float64Array(h);
  runs((x, y0, y1) => { if (y1 - y0 < maxTh) for (let y = y0; y <= y1; y++) proj[y]++; });
  const max = Math.max(...proj);
  const thr = Math.max(w * 0.15, max * 0.35);
  const lines = [];
  for (let y = 0; y < h; y++) {
    if (proj[y] < thr) continue;
    let y1 = y; while (y1 + 1 < h && proj[y1 + 1] >= thr) y1++;
    lines.push({ y: (y + y1) / 2, y0: y, y1, th: y1 - y + 1 });
    y = y1;
  }
  // five lines at equal distance; a beam or a text line in between is skipped
  const chainAt = (i) => {
    let best = null;
    for (let j = i + 1; j <= Math.min(i + 3, lines.length - 1); j++) {
      const s0 = lines[j].y - lines[i].y;
      // a staff space is a few line widths, never a page gap
      if (s0 < 4 || s0 > 14 * Math.max(1.5, lines[i].th, lines[j].th) || s0 > h / 12) continue;
      const g = [i, j];
      let dev = 0, ok = true;
      for (let k = 2; k < 5 && ok; k++) {
        const want = lines[i].y + k * s0;
        let bm = -1;
        for (let m = g[k - 1] + 1; m < lines.length && lines[m].y < want + s0 * 0.3; m++) if (Math.abs(lines[m].y - want) <= s0 * 0.22 && (bm < 0 || Math.abs(lines[m].y - want) < Math.abs(lines[bm].y - want))) bm = m;
        if (bm < 0) ok = false; else { g.push(bm); dev += Math.abs(lines[bm].y - want); }
      }
      if (ok) {
        // the spacing from the outer lines (more exact than the first gap)
        const sp = (lines[g[4]].y - lines[i].y) / 4;
        dev = g.reduce((a, k, n) => a + Math.abs(lines[k].y - lines[i].y - n * sp), 0);
        if (!best || dev < best.dev) best = { g, dev };
      }
    }
    return best;
  };
  const staves = [];
  const used = new Set();
  for (let i = 0; i + 4 < lines.length; i++) {
    if (used.has(i)) continue;
    const c0 = chainAt(i);
    if (!c0) continue;
    // a beam just above the staff can start a chain one line too high: a better chain starting at the next line wins
    let better = false;
    for (let k = i + 1; k <= i + 2 && k < lines.length && !better; k++) {
      const c1 = chainAt(k);
      if (c1 && c1.dev + 1 < c0.dev && lines[c1.g[0]].y < lines[c0.g[4]].y) better = true;
    }
    if (better) continue;
    const found = c0.g;
    const s = (lines[found[4]].y - lines[found[0]].y) / 4;
    for (let k = found[0]; k <= found[4]; k++) used.add(k);
    // a line merged with a beam is off centre: put it back on the grid
    const g = found.map((k, n) => { const l = lines[k], y = lines[found[0]].y + n * s; return Math.abs(l.y - y) > Math.max(1.5, l.th * 0.6) ? { ...l, y, y0: Math.round(y - 0.5), y1: Math.round(y + 0.5), th: 1 } : l; });
    staves.push({ lines: g, top: g[0].y, bottom: g[4].y, s, th: Math.max(1, Math.round(g.reduce((a, l) => a + l.th, 0) / 5)) });
  }
  // horizontal extent: where at least four of the five lines are dark
  for (const st of staves) {
    const ys = st.lines.map((l) => Math.round(l.y));
    const darkAt = (x) => ys.filter((y) => b[y * w + x] || (y > 0 && b[(y - 1) * w + x]) || (y + 1 < h && b[(y + 1) * w + x])).length >= 4;
    let bestL = 0, bestR = 0, runL = -1, gap = 0;
    for (let x = 0; x < w; x++) {
      if (darkAt(x)) { if (runL < 0) runL = x; gap = 0; if (x - runL > bestR - bestL) { bestL = runL; bestR = x; } }
      else if (runL >= 0 && ++gap > st.s) { runL = -1; gap = 0; }
    }
    st.left = bestL; st.right = bestR;
  }
  return staves.filter((st) => st.right - st.left > w * 0.25);
}
function removeLines(bin, staves) {
  const { b, w, h } = bin;
  const c = new Uint8Array(b);
  for (const st of staves) {
    // ledger lines too: the positions above and below the staff
    const ys = st.lines.map((l) => l.y);
    for (let k = 1; k <= 4; k++) { ys.push(st.top - k * st.s); ys.push(st.bottom + k * st.s); }
    const tol = st.th * 0.5 + Math.max(1.5, st.s * 0.07); // a slightly tilted line wanders a pixel or two
    const maxLen = st.th + 1; // a symbol touching the line makes the run taller
    for (const yc of ys) {
      const isStaff = yc >= st.top - 1 && yc <= st.bottom + 1;
      const lo = Math.max(1, Math.round(yc - tol)), hi = Math.min(h - 2, Math.round(yc + tol));
      for (let x = Math.max(0, st.left - 2); x <= Math.min(w - 1, st.right + 2); x++) {
        // every thin vertical run in the window is line (a note head, stem or beam is taller)
        let y = lo;
        while (y <= hi) {
          if (!b[y * w + x]) { y++; continue; }
          let t = y; while (t > 0 && b[(t - 1) * w + x]) t--;
          let e = y; while (e + 1 < h && b[(e + 1) * w + x]) e++;
          if (e - t + 1 <= maxLen) {
            if (!isStaff) {
              // ledger: only short horizontal runs (a long line here is a beam)
              let run = 0; for (let xx = x; xx < Math.min(w, x + st.s * 3); xx++) { let d = false; for (let yy = t; yy <= e; yy++) if (b[yy * w + xx]) d = true; if (!d) break; run++; }
              if (run > st.s * 2.8) { y = e + 1; continue; }
            }
            for (let yy = t; yy <= e; yy++) c[yy * w + x] = 0;
          }
          y = e + 1;
        }
      }
    }
  }
  // system lines over several staves: they would glue clefs and braces together
  const maxRun = staves.length ? Math.min(...staves.map((st) => st.s)) * 5.5 : 1e9;
  for (let x = 0; x < w; x++) {
    let y0 = -1;
    for (let y = 0; y <= h; y++) {
      const d = y < h && c[y * w + x];
      if (d && y0 < 0) y0 = y;
      if (!d && y0 >= 0) {
        if (y - y0 > maxRun) {
          // only thin lines: the neighbours left and right are not dark over the same length
          let thin = 0;
          for (let yy = y0; yy < y; yy += 3) if (!(x > 2 && c[yy * w + x - 3]) || !(x + 3 < w && c[yy * w + x + 3])) thin++;
          // left of the staves (braces, brackets) every long run goes, elsewhere only thin lines
          const leftZone = staves.some((st) => x < st.left + st.s * 0.25 && y0 < st.bottom + st.s * 6 && y > st.top - st.s * 6);
          if (leftZone || thin > (y - y0) / 3 * 0.8) for (let yy = y0; yy < y; yy++) c[yy * w + x] = 0;
        }
        y0 = -1;
      }
    }
  }
  return { b: c, w, h };
}
function integral({ b, w, h }) {
  const I = new Int32Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) { let row = 0; for (let x = 0; x < w; x++) { row += b[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + row; } }
  return (x0, y0, x1, y1) => {
    x0 = Math.max(0, Math.min(w, Math.round(x0))); x1 = Math.max(0, Math.min(w, Math.round(x1)));
    y0 = Math.max(0, Math.min(h, Math.round(y0))); y1 = Math.max(0, Math.min(h, Math.round(y1)));
    const a = (x1 - x0) * (y1 - y0);
    if (a <= 0) return 0;
    return (I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0]) / a;
  };
}
// connected components (8-neighbourhood) with bounding boxes
function components(bin) {
  const { b, w, h } = bin;
  const lab = new Int32Array(w * h);
  const par = [0];
  const find = (a) => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; };
  const uni = (a, c) => { a = find(a); c = find(c); if (a !== c) par[Math.max(a, c)] = Math.min(a, c); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (!b[i]) continue;
    const n = [];
    if (x > 0 && lab[i - 1]) n.push(lab[i - 1]);
    if (y > 0) { if (lab[i - w]) n.push(lab[i - w]); if (x > 0 && lab[i - w - 1]) n.push(lab[i - w - 1]); if (x + 1 < w && lab[i - w + 1]) n.push(lab[i - w + 1]); }
    if (!n.length) { par.push(par.length); lab[i] = par.length - 1; } else { lab[i] = n[0]; for (let k = 1; k < n.length; k++) uni(n[0], n[k]); }
  }
  const map = new Int32Array(par.length);
  const comps = [];
  for (let l = 1; l < par.length; l++) { const r = find(l); if (!map[r]) { comps.push({ id: comps.length + 1, x0: w, y0: h, x1: -1, y1: -1, n: 0 }); map[r] = comps.length; } map[l] = map[r]; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (!lab[i]) continue;
    const c = comps[(lab[i] = map[lab[i]]) - 1];
    if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x; if (y < c.y0) c.y0 = y; if (y > c.y1) c.y1 = y; c.n++;
  }
  comps.forEach((c) => { c.w = c.x1 - c.x0 + 1; c.h = c.y1 - c.y0 + 1; c.cx = (c.x0 + c.x1) / 2; c.cy = (c.y0 + c.y1) / 2; c.fill = c.n / (c.w * c.h); });
  return { lab, comps, w, h };
}
// vertical strokes of a component (columns where it is at least `frac` of its height tall)
function strokes(C, c, frac = 0.5) {
  const { lab, w } = C;
  const cols = [];
  for (let x = c.x0; x <= c.x1; x++) {
    let top = -1, bot = -1, n = 0;
    for (let y = c.y0; y <= c.y1; y++) if (lab[y * w + x] === c.id) { if (top < 0) top = y; bot = y; n++; }
    cols.push({ x, top, bot, n });
  }
  const out = [];
  let cur = null;
  for (const col of cols) {
    const tall = col.n >= c.h * frac;
    if (tall) { if (!cur) out.push((cur = { x0: col.x, x1: col.x, top: col.top, bot: col.bot })); else { cur.x1 = col.x; cur.top = Math.min(cur.top, col.top); cur.bot = Math.max(cur.bot, col.bot); } } else cur = null;
  }
  return out;
}
// sharp / flat / natural from the shape of a component
function accKind(C, c, s) {
  if (c.h < s * 1.5 || c.h > s * 3.8 || c.w < s * 0.35 || c.w > s * 1.5) return null;
  const st = strokes(C, c, 0.5);
  if (st.length === 1) {
    const mid = (st[0].x0 + st[0].x1) / 2;
    if (mid < c.x0 + c.w * 0.45 && c.w > s * 0.45 && c.w < s * 1.1) {
      // bowl in the lower part on the right, nothing in the upper right
      const { lab, w } = C;
      let up = 0, lo = 0;
      for (let y = c.y0; y <= c.y1; y++) for (let x = st[0].x1 + 1; x <= c.x1; x++) if (lab[y * w + x] === c.id) { if (y < c.y0 + c.h * 0.45) up++; else lo++; }
      if (lo > up * 2.5 && lo > 3) return 'flat';
    }
    return null;
  }
  if (st.length >= 2) {
    const a = st[0], b = st[st.length - 1];
    if (b.x0 - a.x1 < s * 0.12) return null;
    const dt = (b.top - a.top) / c.h, db = (b.bot - a.bot) / c.h;
    if (dt > 0.2 && db > 0.15) return 'natural';
    return 'sharp';
  }
  return null;
}
function vrun(bin, x, y, dir, maxLen) {
  const { b, w, h } = bin;
  let n = 0, miss = 0;
  for (let k = 1; k <= maxLen; k++) {
    const yy = y + dir * k;
    if (yy < 0 || yy >= h) break;
    const dark = b[yy * w + x] || (x > 0 && b[yy * w + x - 1]) || (x + 1 < w && b[yy * w + x + 1]);
    if (dark) { n = k; miss = 0; } else if (++miss > 2) break;
  }
  return n;
}
function detectHeads(bin, D, st, x0) {
  const s = st.s;
  const hw = s * 0.62, hh = s * 0.44; // half sizes of a note head
  const cands = [];
  const yA = st.top - 3.6 * s, yB = st.bottom + 3.6 * s;
  const stepY = Math.max(1, s / 8), stepX = Math.max(1, s / 8);
  for (let y = Math.max(hh, yA); y < Math.min(bin.h - hh, yB); y += stepY) {
    for (let x = x0; x < st.right - hw * 0.5; x += stepX) {
      const d = D(x - hw, y - hh, x + hw, y + hh);
      if (d < 0.3) continue;
      const c = D(x - hw * 0.35, y - hh * 0.3, x + hw * 0.35, y + hh * 0.3);
      const l = D(x - 2.6 * hw, y - hh * 0.5, x - 1.45 * hw, y + hh * 0.5), r = D(x + 1.45 * hw, y - hh * 0.5, x + 2.6 * hw, y + hh * 0.5);
      const u = D(x - hw * 0.7, y - 3 * hh, x + hw * 0.7, y - 1.5 * hh), dn = D(x - hw * 0.7, y + 1.5 * hh, x + hw * 0.7, y + 3 * hh);
      if (l > 0.55 || r > 0.55 || (u > 0.55 && dn > 0.55)) continue;
      // a (slanted) beam goes on to both sides
      if (D(x - 2.6 * hw, y - hh * 1.2, x - 1.45 * hw, y + hh * 1.2) > 0.4 && D(x + 1.45 * hw, y - hh * 1.2, x + 2.6 * hw, y + hh * 1.2) > 0.4) continue;
      if (d > 0.6 && c > 0.72) { cands.push({ x, y, d, filled: true }); continue; }
      // whole note: an ellipse as wide as almost two staff spaces with thick sides and a small, slanted hole
      if (c < 0.6 && l < 0.45 && r < 0.45) {
        const W = s * 0.84, wd = D(x - W, y - hh, x + W, y + hh);
        if (wd > 0.42 && wd < 0.85) {
          const eL = D(x - W * 0.86, y - hh * 0.4, x - W * 0.5, y + hh * 0.4), eR = D(x + W * 0.5, y - hh * 0.4, x + W * 0.86, y + hh * 0.4);
          const oL = D(x - W * 1.45, y - hh * 0.6, x - W * 1.12, y + hh * 0.6), oR = D(x + W * 1.12, y - hh * 0.6, x + W * 1.45, y + hh * 0.6);
          const oT = D(x - W * 0.7, y - hh * 2.1, x + W * 0.7, y - hh * 1.35), oB = D(x - W * 0.7, y + hh * 1.35, x + W * 0.7, y + hh * 2.1);
          const k = 0.3, co = (D(x - W, y - hh, x - W * (1 - k), y - hh * (1 - k)) + D(x + W * (1 - k), y - hh, x + W, y - hh * (1 - k)) + D(x - W, y + hh * (1 - k), x - W * (1 - k), y + hh) + D(x + W * (1 - k), y + hh * (1 - k), x + W, y + hh)) / 4;
          const tT = D(x - W * 0.35, y - hh, x + W * 0.35, y - hh * 0.62), tB = D(x - W * 0.35, y + hh * 0.62, x + W * 0.35, y + hh);
          if (Math.min(eL, eR) > 0.72 && Math.max(oL, oR) < 0.15 && oT < 0.3 && oB < 0.3 && co < 0.35 && Math.min(tT, tB) > 0.2 && tT + tB > 0.5) { cands.push({ x, y, d: 0.5 + Math.min(eL, eR) * 0.4 - co * 0.2, filled: false, whole: true }); continue; }
        }
      }
      if (c < 0.42 && d < 0.8) {
        // hollow head: dark ring, light centre
        const ringL = D(x - hw, y - hh * 0.45, x - hw * 0.5, y + hh * 0.45), ringR = D(x + hw * 0.5, y - hh * 0.45, x + hw, y + hh * 0.45);
        const ringT = D(x - hw * 0.4, y - hh, x + hw * 0.4, y - hh * 0.5), ringB = D(x - hw * 0.4, y + hh * 0.5, x + hw * 0.4, y + hh);
        // beside the ring the paper is white again (a pair of beams is dark there too)
        const outL = D(x - hw * 1.55, y - hh * 0.2, x - hw * 1.08, y + hh * 0.2), outR = D(x + hw * 1.08, y - hh * 0.2, x + hw * 1.55, y + hh * 0.2);
        const k = 0.38, cTL = D(x - hw, y - hh, x - hw * (1 - k), y - hh * (1 - k)), cTR = D(x + hw * (1 - k), y - hh, x + hw, y - hh * (1 - k));
        const cBL = D(x - hw, y + hh * (1 - k), x - hw * (1 - k), y + hh), cBR = D(x + hw * (1 - k), y + hh * (1 - k), x + hw, y + hh);
        const corners = Math.min(cTL + cBR, cTR + cBL) / 2;
        if (Math.min(ringL, ringR) > 0.38 && Math.min(ringT, ringB) > 0.32 && outL < 0.35 && outR < 0.35 && corners < 0.4) cands.push({ x, y, d: 0.45 + Math.min(ringL, ringR, ringT, ringB) * 0.4, filled: false });
      }
    }
  }
  cands.sort((a, b) => b.d - a.d);
  const heads = [];
  for (const c of cands) if (!heads.some((h) => Math.abs(h.x - c.x) < hw * 1.5 && Math.abs(h.y - c.y) < hh * 1.6)) heads.push(c);
  // equally good neighbours: the middle of them is the middle of the head
  heads.forEach((h) => { const near = cands.filter((c) => c.filled === h.filled && c.whole === h.whole && c.d >= h.d - 0.03 && Math.abs(c.x - h.x) < hw * 0.8 && Math.abs(c.y - h.y) < hh * 0.8); h.cx = near.reduce((a, c) => a + c.x, 0) / near.length; });
  heads.forEach((h) => { h.x = h.cx; delete h.cx; });
  // snap to the nearest line / space
  heads.forEach((h) => { h.pos = Math.round((h.y - st.top) / (s / 2)); h.y = st.top + (h.pos * s) / 2; });
  return heads.filter((h) => h.pos >= -8 && h.pos <= 16);
}
function analyseHead(bin, D, st, hd) {
  const s = st.s, hw = s * 0.62;
  let best = { len: 0 };
  const tries = [];
  for (const o of [-1, 0, 1, -2, -3, -4, 2]) { const q = o * Math.max(1, s / 20); tries.push([hw + q, -1], [-hw - q, 1]); }
  for (const o of [-1, 0, -2]) { const q = o * Math.max(1, s / 20); tries.push([-hw - q, -1], [hw + q, 1]); }
  for (const [dx, dir] of tries) {
    const x = Math.round(hd.x + dx);
    if (x < 0 || x >= bin.w) continue;
    const len = vrun(bin, x, Math.round(hd.y), dir, Math.round(s * 5));
    if (len > best.len) best = { len, x, dir };
  }
  hd.stem = best.len >= s * 2.2 ? best : null;
  hd.flags = 0;
  if (hd.stem) {
    const yEnd = hd.y + hd.stem.dir * hd.stem.len;
    let bands = 0;
    for (const side of [1, -1]) {
      const x0 = hd.stem.x + side * s * 0.14, x1 = hd.stem.x + side * s * 0.5;
      // dark bands along the stem end: a band must be thick enough, gaps between bands clear
      let n = 0, run = 0, gap = 99;
      const minRun = Math.max(2, s * 0.2), minGap = Math.max(1, s * 0.1);
      for (let k = 0; k < s * 2; k += 1) {
        const y = yEnd - hd.stem.dir * k;
        const dark = D(Math.min(x0, x1), y - 0.5, Math.max(x0, x1), y + 0.5) > 0.5;
        if (dark) { run++; if (run === Math.ceil(minRun) && gap >= minGap) n++; if (run >= minRun) gap = 0; }
        else { if (run > 0 && run < minRun) { /* too thin: no band */ } run = 0; gap++; }
      }
      bands = Math.max(bands, n);
    }
    hd.flags = Math.min(3, bands);
  }
  // augmentation dot: right of the head, in its space (a head on a line has the dot in the space above)
  const dx0 = hd.x + hw + s * 0.12;
  const dys = hd.pos % 2 === 0 ? [hd.y - s / 2, hd.y + s / 2] : [hd.y];
  let dot = false;
  for (let x = dx0; x < dx0 + s * 0.9 && !dot; x += 1) {
    const r = s * 0.17;
    for (const yy of dys) if (D(x - r, yy - r, x + r, yy + r) > 0.7 && D(x - r * 3, yy - r * 3, x + r * 3, yy + r * 3) < 0.3) dot = true;
  }
  hd.dot = dot;
  return hd;
}
// a hollow head has a closed hole of head size in its middle
function enclosed(orig, st, hd) {
  const s = st.s, hw = s * (hd.whole ? 0.84 : 0.62), hh = s * 0.44, { b, w } = orig;
  const bx0 = Math.round(hd.x - hw * 0.95), bx1 = Math.round(hd.x + hw * 0.95), by0 = Math.round(hd.y - hh * 1.05), by1 = Math.round(hd.y + hh * 1.05);
  // start at the lightest pixel near the centre
  let sx = -1, sy = -1;
  for (let r = 0; r <= Math.round(hh * 0.5) && sx < 0; r++) for (const [dx, dy] of [[0, r], [0, -r], [r, 0], [-r, 0], [r, r], [-r, -r]]) {
    const x = Math.round(hd.x) + dx, y = Math.round(hd.y) + dy;
    if (!b[y * w + x]) { sx = x; sy = y; break; }
  }
  if (sx < 0) return false;
  // staff lines may cross the hole: treat line rows inside the head as light
  const lineRow = new Set();
  for (const l of st.lines) for (let y = Math.round(l.y0); y <= Math.round(l.y1); y++) lineRow.add(y);
  const seen = new Set([sy * w + sx]), q = [[sx, sy]];
  let n = 0;
  while (q.length) {
    const [x, y] = q.pop(); n++;
    if (x <= bx0 || x >= bx1 || y <= by0 || y >= by1 || n > hw * hh * 4) return false;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const xx = x + dx, yy = y + dy, i = yy * w + xx;
      if (seen.has(i)) continue;
      if (b[i] && !(lineRow.has(yy) && Math.abs(xx - hd.x) < hw * 0.55)) continue;
      seen.add(i); q.push([xx, yy]);
    }
  }
  return n >= Math.max(3, s * s * 0.04);
}
function lightMiddle({ gray, w, h }, hd, s) {
  const at = (x, y) => { let a = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) a += gray[Math.max(0, Math.min(h - 1, y + j)) * w + Math.max(0, Math.min(w - 1, x + i))]; return a / 9; };
  const X = Math.round(hd.x), Y = Math.round(hd.y), hw = s * 0.62, hh = s * 0.44;
  let mid = 0, dark = 255, paper = 0;
  for (let y = -Math.round(hh * 0.3); y <= hh * 0.3; y++) for (let x = -Math.round(hw * 0.4); x <= hw * 0.4; x++) mid = Math.max(mid, at(X + x, Y + y));
  for (let y = -Math.round(hh); y <= hh; y++) for (let x = -Math.round(hw); x <= hw; x++) dark = Math.min(dark, at(X + x, Y + y));
  for (let x = -3; x <= 3; x += 0.5) for (let y = -1.5; y <= 1.5; y += 0.5) paper = Math.max(paper, at(Math.round(X + x * s), Math.round(Y + y * s)));
  return paper - dark > 40 && (mid - dark) / (paper - dark) > 0.4;
}
// plausibility of a head: filled heads need a stem, heads above / below the staff need ledger lines,
// a flat block (whole / half rest) or a slice of text is no head
function headOk(orig, D, st, hd) {
  const s = st.s, hw = s * 0.62, hh = s * 0.44;
  if (hd.filled && !hd.stem) return false;
  if (hd.filled) {
    const up = D(hd.x - hw * 0.25, hd.y - hh * 0.95, hd.x + hw * 0.25, hd.y - hh * 0.55), dn = D(hd.x - hw * 0.25, hd.y + hh * 0.55, hd.x + hw * 0.25, hd.y + hh * 0.95);
    if (Math.min(up, dn) < 0.35) return false;
  }
  const { b, w } = orig;
  const ledger = (p) => {
    const yc = st.top + (p * s) / 2;
    const x0 = Math.round(hd.x - hw * 1.12), x1 = Math.round(hd.x + hw * 1.12);
    for (let y = Math.round(yc - st.th - 1); y <= Math.round(yc + st.th + 1); y++) {
      let n = 0;
      for (let x = x0; x <= x1; x++) if (b[y * w + x]) n++;
      if (n >= (x1 - x0 + 1) * 0.9) return true;
    }
    return false;
  };
  if (hd.whole && hd.stem) return false;
  if (!hd.filled && !enclosed(orig, st, hd)) return false;
  if (hd.pos <= -2 && !ledger(-2)) return false;
  if (hd.pos >= 10 && !ledger(10)) return false;
  if (hd.pos <= -4 && !ledger(-4)) return false;
  if (hd.pos >= 12 && !ledger(12)) return false;
  return true;
}
const hitComp = (C, x, y) => { x = Math.round(x); y = Math.round(y); return x >= 0 && y >= 0 && x < C.w && y < C.h ? C.lab[y * C.w + x] : 0; };
// an "8": three dark runs down the middle column (top loop, waist, bottom loop)
function eightLike(C, o) {
  const { lab, w } = C, x = Math.round(o.cx);
  let runs = 0, prev = false;
  for (let y = o.y0; y <= o.y1; y++) { const d = lab[y * w + x] === o.id || lab[y * w + x - 1] === o.id; if (d && !prev) runs++; prev = d; }
  if (runs < 3) return false;
  // both loops: two dark runs across the upper and the lower quarter (a 6 or a 9 has one loop only)
  const across = (y) => { let r = 0, p = false; for (let xx = o.x0; xx <= o.x1; xx++) { const d = lab[y * w + xx] === o.id; if (d && !p) r++; p = d; } return r; };
  return across(Math.round(o.y0 + o.h * 0.27)) >= 2 && across(Math.round(o.y0 + o.h * 0.73)) >= 2;
}
// clef from the biggest symbol at the start of the staff
function findClef(C, st, comps) {
  const s = st.s;
  const cand = comps.filter((c) => c.x0 >= st.left - s * 0.3 && c.x0 < st.left + s * 4.5 && c.h >= s * 2.4 && c.w >= s * 0.9 && c.w <= s * 3.6 && c.h <= s * 9 && c.cy > st.top - s * 2 && c.cy < st.bottom + s * 2);
  if (!cand.length) return { clef: null, x1: st.left + s * 0.5 };
  const c = cand.sort((a, b) => b.h * b.w - a.h * a.w)[0];
  let clef = 'G';
  // pieces cut off by the line removal (the ball of the G clef, a small 8) belong to the clef
  const y0 = c.y0;
  let y1 = c.y1;
  for (let k = 0; k < 3; k++) for (const o of comps) {
    if (o === c || o.w > s * 1.6 || o.h > s * 2.2 || Math.abs(o.cx - c.cx) > s * 1.2) continue;
    if (o.y1 > y1 && o.y0 < y1 + s * 0.6 && o.y0 > c.y0 + c.h * 0.5) y1 = o.y1;
  }
  const relTop = (y0 - st.top) / s, relBot = (y1 - st.top) / s;
  if (c.h >= s * 5.2 && relTop < -0.3 && relBot > 4.3) {
    clef = 'G';
    // small "8" below / above
    const eight = comps.find((o) => o !== c && o.h < s * 1.6 && o.h > s * 0.5 && o.w < s * 1.1 && Math.abs(o.cx - c.cx) < s * (o.cy > c.cy ? 1.1 : 0.6) && (o.cy > c.cy || (eightLike(C, o) && !comps.some((d) => d !== o && d !== c && Math.abs(d.cy - o.cy) < s * 0.3 && Math.abs(d.h - o.h) < s * 0.3 && Math.min(Math.abs(d.x0 - o.x1), Math.abs(o.x0 - d.x1)) < s * 0.4))) && ((o.y0 > c.y1 - s * 0.4 && o.y0 < c.y1 + s * 0.6) || (o.y1 < c.y0 + s * 0.4 && o.y1 > c.y0 - s * 0.5)));
    if (eight) clef = eight.y0 > c.cy ? 'G8' : 'G8a';
    else if (relBot > 5.9) clef = 'G8'; // the small 8 touches the clef
    else if (relTop < -1.9) clef = 'G8a';
  } else if (relTop > -0.6 && relBot < 4.6 && c.h >= s * 3.6 && c.h <= s * 4.8) {
    const mid = (c.cy - st.top) / (s / 2);
    clef = mid > 3 ? 'C3' : 'C4';
  } else if (relTop > -0.7 && relTop < 0.8 && c.h <= s * 3.8) clef = 'F';
  // the F clef's dots and the C clef belong to the clef zone too
  const x1 = Math.max(c.x1, ...comps.filter((o) => o.x0 >= c.x1 - s * 0.2 && o.x0 < c.x1 + s * 0.9 && o.h < s * 0.7 && o.cy > st.top && o.cy < st.top + 2.5 * s).map((o) => o.x1));
  return { clef, x1, comp: c };
}
// key signature (sharps / flats right after the clef) and time signature (two stacked digits / C)
function findKeyTime(C, st, comps, x1, heads) {
  const s = st.s;
  const glyphs = comps.filter((c) => c.x0 > x1 - s * 0.2 && c.x0 < x1 + s * 11 && c.cy > st.top - s * 1.6 && c.cy < st.bottom + s * 1.2).sort((a, b) => a.x0 - b.x0);
  let x = x1, sharps = 0, flats = 0, used = [];
  const isHead = (c) => heads.some((h) => h.x >= c.x0 - s * 0.3 && h.x <= c.x1 + s * 0.3 && h.y >= c.y0 - s * 0.3 && h.y <= c.y1 + s * 0.3);
  const nextHeadDist = (c) => { const hs = heads.filter((h) => h.x > c.x1 && Math.abs(h.y - c.cy) < s * 1.6); return hs.length ? Math.min(...hs.map((h) => h.x - c.x1)) : 1e9; };
  for (const c of glyphs) {
    if (c.x0 > x + s * 1.8) break;
    if (c.w < s * 0.3 && c.h < s * 0.6) continue;
    if (isHead(c)) break;
    const k = accKind(C, c, s);
    if (!k || k === 'natural' || nextHeadDist(c) < s * 1.3) break;
    if (k === 'sharp') sharps++; else flats++;
    used.push(c); x = c.x1;
  }
  const fifths = sharps > flats ? Math.min(7, sharps) : -Math.min(7, flats);
  // time signature: two digits stacked in the upper and lower half (or a single C / alla-breve sign)
  let tx = x, timeSig = null;
  const mid = (st.top + st.bottom) / 2;
  const near = glyphs.filter((c) => c.x0 > x - s * 0.2 && c.x0 < x + s * 2.4 && !used.includes(c));
  const dig = near.filter((c) => c.h >= s * 1.2 && c.h <= s * 2.4 && c.w >= s * 0.5 && c.w <= s * 2.4);
  for (const a of dig) {
    if (a.cy > mid) continue;
    const bs = dig.filter((b) => b !== a && b.cy > mid && Math.abs(b.cx - a.cx) < s * 0.7);
    if (!bs.length) continue;
    const parts = [a, ...bs, ...dig.filter((c) => c !== a && !bs.includes(c) && c.cy < mid && Math.abs(c.x0 - a.x1) < s * 0.4)];
    for (const c of parts) { used.push(c); tx = Math.max(tx, c.x1); }
    timeSig = { top: a, bottom: bs[0] };
    break;
  }
  if (!timeSig) {
    const c = near.find((c) => c.h >= s * 1.6 && c.h <= s * 3.2 && c.w >= s * 1.0 && c.w <= s * 2.1 && Math.abs(c.cy - mid) < s * 0.5 && c.fill < 0.5 && !isHead(c));
    if (c && nextHeadDist(c) > s * 0.8) { used.push(c); tx = c.x1; timeSig = { c: true }; }
  }
  return { fifths, sharps, flats, xEnd: Math.max(x, tx), timeSig: !!timeSig, used };
}
// barlines: thin vertical lines over the whole staff height that do not belong to a note head
function findBarlines(bin, st, heads, x0) {
  const { b, w } = bin, s = st.s;
  const cover = (x) => { let n = 0; const y0 = Math.round(st.top), y1 = Math.round(st.bottom); for (let y = y0; y <= y1; y++) if (b[y * w + x] || (x > 0 && b[y * w + x - 1])) n++; return n / (y1 - y0 + 1); };
  const xs = [];
  for (let x = Math.round(x0); x <= Math.min(w - 2, Math.round(st.right + 1)); x++) {
    if (cover(x) < 0.96) continue;
    const l = Math.round(x - s * 0.75), r = Math.round(x + s * 0.75);
    if (l >= 0 && r < w && (cover(l) > 0.5 && cover(r) > 0.5)) continue; // a solid block (clef, beam), not a line
    if (heads.some((h) => Math.abs(h.x - x) < s * 1.0 && h.y > st.top - s * 4 && h.y < st.bottom + s * 4 && h.stem && Math.abs(h.stem.x - x) < s * 0.35)) continue;
    xs.push(x);
  }
  const out = [];
  for (const x of xs) { const last = out[out.length - 1]; if (last && x - last.x1 <= s * 1.2) last.x1 = x; else out.push({ x0: x, x1: x }); }
  return out.map((o) => (o.x0 + o.x1) / 2).filter((x) => x > x0 + s * 0.8 || x >= st.right - s);
}
// rests from the leftover symbols inside the staff
function findRests(C, st, comps, usedIds, x0) {
  const s = st.s, out = [];
  for (const c of comps) {
    if (usedIds.has(c.id) || c.x0 < x0 || c.x1 > st.right + s * 0.5) continue;
    if (c.cy < st.top - s * 0.5 || c.cy > st.bottom + s * 0.5) continue;
    const relT = (c.y0 - st.top) / s, relB = (c.y1 - st.top) / s;
    let d = null;
    if (c.fill > 0.72 && c.w >= s * 0.8 && c.w <= s * 1.7 && c.h >= s * 0.3 && c.h <= s * 0.75) {
      // whole rest hangs from the 2nd line, half rest sits on the middle line
      if (Math.abs(relT - 1) < 0.35) d = 'w'; else if (Math.abs(relB - 2) < 0.35) d = 'h';
    } else if (c.h >= s * 2.2 && c.h <= s * 3.4 && c.w >= s * 0.55 && c.w <= s * 1.3 && c.fill > 0.25 && c.fill < 0.7 && relT > -0.3 && relB < 4.3) {
      d = c.w > s * 1.05 && c.fill < 0.4 ? 's' : 'q';
    } else if (c.h >= s * 1.3 && c.h < s * 2.2 && c.w >= s * 0.6 && c.w <= s * 1.25 && c.fill > 0.2 && c.fill < 0.65 && relT > 0.3 && relB < 3.6) d = 'e';
    if (d) out.push({ x: c.cx, y: c.cy, d, rest: true, comp: c });
  }
  return out;
}
// main entry: staves (with heads, clef, key …) and systems
export function recognise(img) {
  let bin = binarize(img);
  const ang = skewAngle(bin);
  if (Math.abs(ang) >= 0.08) { img = rotateGray(img, ang); bin = binarize(img); }
  const staves = findStaves(bin);
  const clean = removeLines(bin, staves);
  const D = integral(clean);
  const C = components(clean);
  // components belong to the nearest staff
  const per = staves.map(() => []);
  for (const c of C.comps) {
    if (c.n < 3) continue;
    let bi = -1, bd = 1e9;
    staves.forEach((st, i) => { const d = c.cy < st.top ? st.top - c.cy : c.cy > st.bottom ? c.cy - st.bottom : 0; if (d < bd && c.x1 >= st.left - st.s * 3 && c.x0 <= st.right + st.s) { bd = d; bi = i; } });
    if (bi >= 0 && bd < staves[bi].s * 5) per[bi].push(c);
  }
  // systems: staves joined by the system line on the left
  const systems = [];
  staves.forEach((st, i) => {
    const prev = staves[i - 1];
    let joined = false;
    if (prev && st.top - prev.bottom < st.s * 14) {
      for (let x = Math.round(Math.min(prev.left, st.left) - st.s * 0.6); x <= Math.round(Math.max(prev.left, st.left) + st.s * 2.5) && !joined; x++) {
        let n = 0; const y0 = Math.round(prev.bottom), y1 = Math.round(st.top);
        for (let y = y0; y <= y1; y++) if (bin.b[y * bin.w + x]) n++;
        if (n >= (y1 - y0 + 1) * 0.9) joined = true;
      }
    }
    if (joined) systems[systems.length - 1].staves.push(i); else systems.push({ staves: [i] });
    st.sys = systems.length - 1;
  });
  // piano braces: a tall curly symbol left of a two-staff system
  systems.forEach((sy) => {
    if (sy.staves.length !== 2) return;
    const a = staves[sy.staves[0]], b = staves[sy.staves[1]];
    sy.brace = C.comps.some((c) => c.x1 < a.left + a.s * 0.3 && c.x1 > a.left - a.s * 3 && c.y0 < a.top + a.s && c.y1 > b.bottom - a.s && c.w > a.s * 0.5);
  });
  staves.forEach((st, i) => {
    const s = st.s;
    const comps = per[i];
    const cl = findClef(C, st, comps);
    st.clef = cl.clef;
    // note heads after the clef (the key/time zone is cut off below once it is known)
    let heads = detectHeads(clean, D, st, cl.x1 + s * 0.4);
      const kt = findKeyTime(C, st, comps, cl.x1, heads);
    st.fifths = kt.fifths; st.keyCount = kt.sharps + kt.flats; st.timeSig = kt.timeSig;
    st.startX = kt.xEnd + s * 0.3;
    heads = heads.filter((h) => h.x > st.startX).map((h) => analyseHead(clean, D, st, h)).filter((h) => headOk(bin, D, st, h));
    // on a blurred photo the hole of a half note can close: in the grey image its middle is still lighter
    heads.forEach((h) => { if (h.filled && h.stem && !h.flags && lightMiddle(img, h, s)) h.filled = false; });
    // a blob where another note's stem meets its beam is the beam, not a head
    heads = heads.filter((h) => !h.filled || !heads.some((g) => g !== h && g.stem && g.flags && g.stem.len < s * 4.9 && (g.stem.x - g.x) * g.stem.dir < 0 && Math.abs(g.stem.x - h.x) < s * 0.7 && Math.abs(h.y - g.y) > s * 2 && Math.abs(g.y + g.stem.dir * g.stem.len - h.y) < s * 1.3));
    // drop "heads" that are really parts of text or accidentals: no stem and not hollow-whole-like
    const used = new Set([cl.comp && cl.comp.id, ...kt.used.map((c) => c.id)].filter(Boolean));
    heads.forEach((h) => { const id = hitComp(C, h.x, h.y); if (id) { used.add(id); h.comp = id; } });
    // accidentals in front of heads
    // each accidental goes to the nearest head on its right (a flat's bowl, not its centre, marks the note)
    for (const c of comps) {
      if (used.has(c.id) || c.x0 < st.startX - s * 0.2) continue;
      const k = accKind(C, c, s);
      if (!k) continue;
      const yEff = k === 'flat' ? c.y1 - s * 0.42 : c.cy;
      let best = null, bd = 1e9;
      for (const h of heads) {
        const dx = h.x - c.x1;
        if (dx < s * 0.4 || dx > s * 3.4 || h.acc) continue;
        const dy = Math.abs(yEff - h.y);
        if (dy > s * 0.55) continue;
        const sc = dy * 2 + dx * 0.3;
        if (sc < bd) { bd = sc; best = h; }
      }
      if (best) { best.acc = k; used.add(c.id); }
    }
    // stems and beams of the heads belong to their component already; dots are tiny
    st.bars = findBarlines(bin, st, heads, st.startX);
    for (const c of comps) if (c.w <= s * 0.5 && c.h >= s * 3.5) used.add(c.id); // barlines / system lines
    st.rests = findRests(C, st, comps, used, st.startX);
    st.heads = heads.sort((a, b) => a.x - b.x);
  });
  // barlines of a system: in several staves a line has to be found in most of them
  for (const sy of systems) {
    if (sy.staves.length < 2) continue;
    const sts = sy.staves.map((i) => staves[i]);
    const s = sts[0].s;
    const need = sts.length === 2 ? 2 : Math.ceil(sts.length / 2);
    const all = sts.flatMap((st) => st.bars);
    const keep = [];
    for (const x of all.sort((a, b) => a - b)) {
      if (keep.some((k) => Math.abs(k - x) < s * 0.8)) continue;
      const n = sts.filter((st) => st.bars.some((b) => Math.abs(b - x) < s * 0.8)).length;
      if (n >= need) keep.push(x);
    }
    sts.forEach((st) => { st.bars = keep.map((x) => { const own = st.bars.find((b) => Math.abs(b - x) < s * 0.8); return own != null ? own : x; }); });
  }
  // heads right on a barline are repeat dots or bar numbers
  staves.forEach((st) => { st.heads = st.heads.filter((h) => !st.bars.some((x) => Math.abs(h.x - x) < st.s * 0.85)); });
  // key signature: the most frequent one (single misreadings do not count)
  const votes = {};
  staves.forEach((st) => { votes[st.fifths] = (votes[st.fifths] || 0) + 1 + st.keyCount * 0.1; });
  const fifths = +Object.entries(votes).sort((a, b) => b[1] - a[1])[0]?.[0] || 0;
  return { staves, systems, fifths, angle: ang, img, bin: clean };
}

// ---------- from symbols to music ----------
const DUR_LEN = { w: 192, h: 96, q: 48, e: 24, s: 12, t: 6 };
const lenOf = (d, dots) => DUR_LEN[d] * (dots === 2 ? 1.75 : dots ? 1.5 : 1);
const midiOf = (pos, clef, alter) => {
  const idx = TOP_LINE[clef || 'G'] - pos;
  const step = STEPS[((idx % 7) + 7) % 7], oct = Math.floor(idx / 7);
  return { m: (oct + 1) * 12 + STEP_PC[step] + alter, key: step + oct };
};
// one staff -> measures of events (up to two voices)
function staffMeasures(st, clef, fifths) {
  const s = st.s, ka = keyAlter(fifths);
  const bars = [...st.bars].sort((a, b) => a - b);
  const groups = [];
  for (const h of st.heads) {
    const g = groups.find((gg) => Math.abs(gg.x - h.x) < s * 0.75);
    if (g) g.h.push(h); else groups.push({ x: h.x, h: [h] });
  }
  // two voices: an up-stem head above a down-stem head on a different stem (decided per measure)
  const splitOf = (g) => {
    const up = g.h.filter((h) => h.stem && h.stem.dir < 0), dn = g.h.filter((h) => h.stem && h.stem.dir > 0);
    if (!up.length || !dn.length) return null;
    if (Math.min(...up.map((h) => h.pos)) >= Math.min(...dn.map((h) => h.pos)) && Math.max(...up.map((h) => h.pos)) > Math.max(...dn.map((h) => h.pos))) return null;
    if (Math.abs(up[0].stem.x - dn[0].stem.x) < s * 0.5) return null;
    const rest = g.h.filter((h) => !h.stem);
    return [up.concat(rest.filter((h) => h.pos <= Math.max(...up.map((u) => u.pos)))), dn.concat(rest.filter((h) => h.pos > Math.max(...up.map((u) => u.pos))))];
  };
  const items = [];
  for (const g of groups) {
    const sp = splitOf(g);
    const mk = (v, hs) => {
      const filled = hs.some((h) => h.filled), stem = hs.some((h) => h.stem);
      const flags = Math.max(...hs.map((h) => h.flags || 0));
      const d = !filled ? (stem ? 'h' : 'w') : ['q', 'e', 's', 't'][flags];
      return { x: g.x, v, d, dots: hs.some((h) => h.dot) ? 1 : 0, heads: hs };
    };
    // single-voice reading and (if possible) the two-voice reading
    items.push({ ...mk(0, g.h), one: true, split: !!sp, dir: g.h.find((h) => h.stem) ? g.h.find((h) => h.stem).stem.dir : 0 });
    if (sp) items.push({ ...mk(0, sp[0]), two: true }, { ...mk(1, sp[1]), two: true });
  }
  for (const r of st.rests) items.push({ x: r.x, v: 0, y: r.y, d: r.d, dots: 0, rest: true, whole: r.d === 'w', one: true, two: true });
  items.sort((a, b) => a.x - b.x);
  const meas = [];
  const edges = [st.startX, ...bars.filter((x) => x > st.startX + s), Infinity];
  for (let k = 0; k + 1 < edges.length; k++) {
    const all = items.filter((it) => it.x >= edges[k] && it.x < edges[k + 1]);
    if (!all.length && edges[k + 1] === Infinity) continue;
    const twoV = all.some((it) => it.split);
    let inM;
    if (twoV) {
      // notes with one stem direction only go to the voice of that direction
      inM = all.filter((it) => it.two || (it.one && !it.split && !it.rest)).map((it) => (it.one && !it.split && !it.rest ? { ...it, v: it.dir > 0 ? 1 : 0 } : it));
      inM.forEach((it) => { if (it.rest) it.v = it.y > st.top + 2.4 * s ? 1 : 0; });
    } else inM = all.filter((it) => it.one);
    const accs = {};
    const vs = [[], []];
    for (const it of inM) {
      if (it.rest) { vs[it.v].push({ d: it.d, dots: 0, rest: true, n: [], whole: it.whole }); continue; }
      const ns = [];
      for (const h of it.heads.slice().sort((a, b) => b.y - a.y)) {
        const base = midiOf(h.pos, clef, 0);
        if (h.acc) accs[base.key] = h.acc === 'sharp' ? 1 : h.acc === 'flat' ? -1 : 0;
        const step = base.key.replace(/-?\d+$/, '');
        const alter = accs[base.key] != null ? accs[base.key] : ka[step];
        const m = base.m + alter;
        if (!ns.some((n) => n.m === m)) ns.push({ m, p: alter > 0 ? 1 : alter < 0 ? -1 : 0 });
      }
      vs[it.v].push({ d: it.d, dots: it.dots, rest: false, n: ns.sort((a, b) => a.m - b.m) });
    }
    meas.push({ v: vs, twoV });
  }
  return meas;
}
// bring a measure to the given length: missing time becomes rests, overfull measures lose dots,
// then the longest values are shortened
function fitMeasure(evs, len) {
  const sum = () => evs.reduce((a, e) => a + (e.whole ? 0 : lenOf(e.d, e.dots)), 0);
  if (evs.some((e) => e.whole) && evs.every((e) => e.rest)) return decompose(len).map((p) => ({ d: p.d, dots: p.dots, rest: true, n: [] }));
  evs = evs.filter((e) => !e.whole);
  let t = sum();
  for (let i = evs.length - 1; i >= 0 && t > len; i--) if (evs[i].dots) { evs[i].dots = 0; t = sum(); }
  let guard = 0;
  while (t > len && guard++ < 40) {
    const big = evs.reduce((a, e) => (!a || lenOf(e.d, e.dots) > lenOf(a.d, a.dots) ? e : a), null);
    const next = { w: 'h', h: 'q', q: 'e', e: 's', s: 't' }[big.d];
    if (!next) break;
    big.d = next; t = sum();
  }
  if (t < len) evs.push(...decompose(len - t).map((p) => ({ d: p.d, dots: p.dots, rest: true, n: [] })));
  return evs;
}
// a system with fewer staves than parts: keep the order, match the clefs (surplus staves are left out)
function assignStaves(staves, clefs) {
  const n = staves.length, m = clefs.length;
  if (n === m) return staves.map((_, i) => i);
  const cost = (st, c) => (!st.clef ? 0.5 : st.clef === c ? 0 : st.clef[0] === c[0] ? 0.6 : 2);
  const memo = {};
  const go = (i, k) => { // staves from i on, parts from k on
    if (i >= n || k >= m) return { c: Math.max(0, n - i) * 3, a: Array(Math.max(0, n - i)).fill(-1) };
    const key = i + ',' + k;
    if (memo[key]) return memo[key];
    const use = go(i + 1, k + 1), skipP = go(i, k + 1), skipS = go(i + 1, k);
    const o = [{ c: use.c + cost(staves[i], clefs[k]), a: [k, ...use.a] }, { c: skipP.c + 0.01, a: skipP.a }, { c: skipS.c + 3, a: [-1, ...skipS.a] }];
    return (memo[key] = o.reduce((x, y) => (y.c < x.c ? y : x)));
  };
  return go(0, 0).a;
}
const NAMES4 = ['Sopran', 'Alt', 'Tenor', 'Bass'];
// a full score from the recognised page (or pages)
export function toScore(results, { title = 'Erkannte Noten' } = {}) {
  const res = Array.isArray(results) ? results : [results];
  if (res.some((r) => r.net)) return toScoreNet(res.filter((r) => r.net), { title });
  const all = res.flatMap((r) => r.systems.map((sy) => ({ ...sy, staves: sy.staves.map((i) => r.staves[i]) })));
  if (!all.length) return null;
  const counts = {};
  all.forEach((sy) => { counts[sy.staves.length] = (counts[sy.staves.length] || 0) + 1; });
  let nSt = +Object.entries(counts).sort((a, b) => b[1] - a[1] || b[0] - a[0])[0][0];
  // the first system names every part; later ones often leave out staves that only have rests
  const n0 = all[0].staves.length;
  if (n0 > nSt && all[0].staves.every((st) => st.clef)) nSt = n0;
  const fifthsVotes = {};
  res.forEach((r) => { fifthsVotes[r.fifths] = (fifthsVotes[r.fifths] || 0) + r.staves.length; });
  const fifths = +Object.entries(fifthsVotes).sort((a, b) => b[1] - a[1])[0][0];
  // clefs from the first system (later systems repeat them)
  const clefs = [...Array(nSt).keys()].map((k) => {
    const v = {};
    all.forEach((sy) => { const c = sy.staves.length === nSt && sy.staves[k].clef; if (c) v[c] = (v[c] || 0) + 1; });
    return Object.entries(v).sort((a, b) => b[1] - a[1])[0]?.[0] || (nSt === 2 && k === 1 ? 'F' : 'G');
  });
  // which part every staff of a system belongs to; every part gets the same number of measures per
  // system, so a staff that was left out or misread never shifts the music after it
  const staffM = clefs.map(() => []);
  for (const sy of all) {
    const at = assignStaves(sy.staves, clefs);
    const got = clefs.map((c, k) => (at.includes(k) ? staffMeasures(sy.staves[at.indexOf(k)], c, fifths) : []));
    const n = Math.max(...got.map((g) => g.length));
    got.forEach((g, k) => { while (g.length < n) g.push({ v: [[], []], twoV: false }); staffM[k].push(...g); });
  }
  // bar length: the most frequent sum of the measures
  const sumsV = {};
  staffM.forEach((ms) => ms.forEach((m, i) => {
    if (i === 0) return;
    const t = m.v[0].reduce((a, e) => a + (e.whole ? 0 : lenOf(e.d, e.dots)), 0);
    if (t > 0) sumsV[t] = (sumsV[t] || 0) + 1;
  }));
  const STD = [192, 144, 96, 72, 240, 288, 48, 120, 168];
  let mlen = 192, bestN = -1;
  for (const L of STD) { const n = (sumsV[L] || 0) * 3 + Object.entries(sumsV).filter(([t]) => Math.abs(+t - L) <= 12).reduce((a, [, c]) => a + c, 0); if (n > bestN) { bestN = n; mlen = L; } }
  // a barline that was not seen: the bar holds twice (three times …) the time in most staves – cut it
  // there instead of squeezing the notes into one bar
  const sumV = (v) => v.reduce((a, e) => a + (e.whole ? 0 : lenOf(e.d, e.dots)), 0);
  for (let i = 0; i < Math.max(...staffM.map((m) => m.length)); i++) {
    const ts = staffM.map((ms) => (ms[i] ? Math.max(sumV(ms[i].v[0]), sumV(ms[i].v[1])) : 0)).filter((t) => t > 0);
    if (!ts.length) continue;
    const med = [...ts].sort((a, b) => a - b)[ts.length >> 1], k = Math.round(med / mlen);
    if (k < 2 || k > 4 || med < mlen * 1.85) continue;
    for (const ms of staffM) {
      if (!ms[i]) continue;
      const out = [...Array(k)].map(() => ({ v: [[], []], twoV: ms[i].twoV }));
      ms[i].v.forEach((v, vi) => {
        // whole-bar rests stand for a bar each
        let t = 0;
        for (const e of v) { out[Math.min(k - 1, Math.floor(t / mlen + 1e-6))].v[vi].push(e); t += e.whole ? mlen : lenOf(e.d, e.dots); }
      });
      ms.splice(i, 1, ...out);
    }
    i += k - 1;
  }
  const nM = Math.max(...staffM.map((m) => m.length));
  // changes of the metre: from here on most bars agree on another length
  const val = [...Array(nM).keys()].map((i) => {
    const ts = staffM.map((ms) => (ms[i] ? Math.max(sumV(ms[i].v[0]), sumV(ms[i].v[1])) : 0)).filter((t) => t > 0);
    const c = {}; ts.forEach((t) => { c[t] = (c[t] || 0) + 1; });
    const e = Object.entries(c).sort((a, b) => b[1] - a[1])[0];
    return e && e[1] >= Math.max(1, ts.length * 0.5) ? +e[0] : 0;
  });
  const lens = []; const changes = {};
  for (let i = 0, cur = mlen; i < nM; i++) {
    if (i > 0 && val[i] && val[i] !== cur && STD.includes(val[i])) {
      const next = val.slice(i, i + 6).filter(Boolean), n = next.filter((t) => t === val[i]).length;
      if (n >= 3 && n >= next.length * 0.66) { cur = val[i]; changes[i] = cur; }
    }
    lens.push(cur);
  }
  const METRES = { 192: [4, 4], 144: [3, 4], 96: [2, 4], 72: [6, 8], 240: [5, 4], 288: [6, 4], 48: [1, 4], 120: [5, 8], 168: [7, 8] };
  const metre = METRES[mlen] || [4, 4];
  // pickup: a short first measure in every staff
  const firsts = staffM.map((ms) => ms[0] ? ms[0].v[0].reduce((a, e) => a + (e.whole ? mlen : lenOf(e.d, e.dots)), 0) : mlen);
  const pk = firsts.every((t) => t > 0 && t < mlen) ? Math.max(...firsts) : 0;
  const pickup = pk && pk % 6 === 0 ? pk : 0;
  const parts = [];
  const piano = nSt === 2 && (all.some((sy) => sy.brace) || (clefs[0][0] === 'G' && clefs[1] === 'F'));
  const staves = staffM.map((ms, k) => {
    const st = { clef: clefs[k], ev: [] };
    const twoV = ms.some((m) => m.twoV && m.v[1].length);
    if (twoV) st.v2 = [];
    for (let i = 0; i < nM; i++) {
      const m = ms[i] || { v: [[], []] };
      const L = i === 0 && pickup ? pickup : lens[i];
      st.ev.push(...fitMeasure(m.v[0].map((e) => ({ ...e })), L));
      if (twoV) st.v2.push(...fitMeasure(m.v[1].map((e) => ({ ...e })), L));
    }
    st.ev.forEach((e) => delete e.whole); if (st.v2) st.v2.forEach((e) => delete e.whole);
    return st;
  });
  if (piano) parts.push({ name: 'Klavier', staves });
  else {
    const choir = nSt === 4 && clefs[3] === 'F';
    staves.forEach((st, k) => parts.push({ name: choir ? NAMES4[k] : nSt === 1 ? 'Melodie' : `Stimme ${k + 1}`, staves: [st] }));
  }
  return { omr: true, title, composer: '', tempo: 90, beats: metre[0], beatType: metre[1], fifths, mode: 'major', ...(pickup ? { pickup } : {}), ...(Object.keys(changes).length ? { meas: Object.fromEntries(Object.entries(changes).map(([i, l]) => [i, { time: METRES[l] || [4, 4] }])) } : {}), parts };
}
// manual choices of the dialog: one clef for every staff ('pairs' = piano G/F) and / or a fixed key
export function withOptions(res, { clef = 'auto', fifths = 'auto' } = {}) {
  return (Array.isArray(res) ? res : [res]).map((r) => r.net ? {
    ...r, fixFifths: fifths === 'auto' ? null : +fifths,
    staves: r.staves.map((st, i) => (clef === 'auto' ? st : { ...st, fixClef: clef === 'pairs' ? (i % 2 ? 'F' : 'G') : clef, clef: clef === 'pairs' ? (i % 2 ? 'F' : 'G') : clef })),
    systems: clef === 'pairs' && r.systems.some((sy) => sy.staves.length !== 2) ? pairSystems(r) : r.systems,
  } : ({
    ...r,
    fifths: fifths === 'auto' ? r.fifths : +fifths,
    staves: r.staves.map((st, i) => ({ ...st, clef: clef === 'auto' ? st.clef : clef === 'pairs' ? (i % 2 ? 'F' : 'G') : clef })),
    systems: clef === 'pairs' ? pairPlan(r.staves.length) : r.systems,
  }));
}
// heads -> events for one clef / key (pre-entry of the notation editor); uses the full analysis
export function toEvents(res, { clef = null, fifths = null, pairs = false } = {}) {
  const r = Array.isArray(res) ? { staves: res, systems: res.map((_, i) => ({ staves: [i] })), fifths: 0 } : res;
  const sc = toScore({ ...r, fifths: fifths != null ? fifths : r.fifths, staves: r.staves.map((st, i) => ({ ...st, clef: pairs ? (i % 2 ? 'F' : 'G') : clef || st.clef })), systems: pairs ? pairPlan(r.staves.length) : r.systems });
  if (!sc) return [[]];
  const sts = sc.parts.flatMap((p) => p.staves);
  return pairs ? [sts[0] ? sts[0].ev : [], sts[1] ? sts[1].ev : []] : [sts.flatMap((s) => s.ev)];
}
// two staves each: the barlines of the upper one count
const pairSystems = (r) => pairPlan(r.staves.length).map((p) => ({ ...p, bars: (r.systems[r.staves[p.staves[0]].sys] || {}).bars || [] }));
const pairPlan = (n) => { const out = []; for (let i = 0; i < n; i += 2) out.push({ staves: i + 1 < n ? [i, i + 1] : [i], brace: true }); return out; };
export { DIV, decompose };
