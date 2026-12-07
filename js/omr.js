// Cantoro camera note recognition (OMR) – runs fully in the browser.
// Pipeline: grey image -> adaptive threshold -> deskew -> staff lines -> line removal ->
// note heads (filled / hollow) -> stems, beams/flags, dots -> pitches (clef + key) -> events.
// Designed for clearly printed single melodies / simple chords; results go to the pre-entry
// for checking. Rests, accidentals in the music and complex polyphony are not recognised.
import { DIV, STEPS, STEP_PC, keyAlter, decompose } from './editor.js';

const TOP_LINE = { G: 38, G8: 31, F: 26, C3: 32 }; // diatonic index (oct*7+step) of the top staff line

export function imageToGray(src, maxW = 1700) {
  const w0 = src.videoWidth || src.naturalWidth || src.width, h0 = src.videoHeight || src.naturalHeight || src.height;
  const sc = Math.min(1, maxW / w0);
  const w = Math.round(w0 * sc), h = Math.round(h0 * sc);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(src, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data;
  const gray = new Uint8ClampedArray(w * h);
  for (let i = 0, j = 0; i < gray.length; i++, j += 4) gray[i] = (d[j] * 77 + d[j + 1] * 150 + d[j + 2] * 29) >> 8;
  return { gray, w, h };
}
function rotateGray(img, deg) {
  if (!deg) return img;
  const { gray, w, h } = img;
  const out = new Uint8ClampedArray(w * h).fill(255);
  const a = (deg * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
  const cx = w / 2, cy = h / 2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const sx = Math.round(ca * (x - cx) - sa * (y - cy) + cx), sy = Math.round(sa * (x - cx) + ca * (y - cy) + cy);
    if (sx >= 0 && sy >= 0 && sx < w && sy < h) out[y * w + x] = gray[sy * w + sx];
  }
  return { gray: out, w, h };
}
// Bradley/Sauvola-like adaptive threshold with an integral image
export function binarize({ gray, w, h }, k = 0.16) {
  const I = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) { row += gray[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + row; }
  }
  const r = Math.max(8, Math.round(w / 45));
  const b = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1);
      const s = I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0];
      const mean = s / ((x1 - x0) * (y1 - y0));
      b[y * w + x] = gray[y * w + x] < mean * (1 - k) && gray[y * w + x] < 200 ? 1 : 0;
    }
  }
  return { b, w, h };
}
// skew angle: maximise the variance of the horizontal projection (staff lines become sharp peaks)
export function skewAngle(bin) {
  const { b, w, h } = bin;
  const pts = [];
  // every row (sampling only even rows would favour 0°), every third column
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
  return Math.round(best * 10) / 10;
}
// staff lines -> groups of five equidistant lines
export function findStaves(bin) {
  const { b, w, h } = bin;
  const proj = new Float64Array(h);
  for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) s += b[y * w + x]; proj[y] = s; }
  const max = Math.max(...proj);
  const thr = Math.max(w * 0.18, max * 0.4);
  const lines = [];
  for (let y = 0; y < h; y++) {
    if (proj[y] < thr) continue;
    let y1 = y; while (y1 + 1 < h && proj[y1 + 1] >= thr) y1++;
    lines.push({ y: (y + y1) / 2, y0: y, y1, th: y1 - y + 1 });
    y = y1;
  }
  const staves = [];
  for (let i = 0; i + 4 < lines.length; i++) {
    const g = lines.slice(i, i + 5);
    const ds = [1, 2, 3, 4].map((k) => g[k].y - g[k - 1].y);
    const s = ds.reduce((a, c) => a + c, 0) / 4;
    if (s < 4 || ds.some((d) => Math.abs(d - s) > s * 0.28)) continue;
    staves.push({ lines: g, top: g[0].y, bottom: g[4].y, s, th: Math.max(1, Math.round(g.reduce((a, l) => a + l.th, 0) / 5)) });
    i += 4;
  }
  // horizontal extent from the middle line
  for (const st of staves) {
    const y = Math.round(st.lines[2].y);
    let bestL = 0, bestR = 0, runL = -1, gap = 0;
    for (let x = 0; x < w; x++) {
      const dark = b[y * w + x] || (y > 0 && b[(y - 1) * w + x]) || (y + 1 < h && b[(y + 1) * w + x]);
      if (dark) { if (runL < 0) runL = x; gap = 0; if (x - runL > bestR - bestL) { bestL = runL; bestR = x; } }
      else if (runL >= 0 && ++gap > st.s) { runL = -1; gap = 0; }
    }
    st.left = bestL; st.right = bestR;
  }
  return staves.filter((st) => st.right - st.left > w * 0.25);
}
function removeLines(bin, staves) {
  const { b, w, h } = bin;
  const c = new Uint8Array(b);
  const clear = (yc, th) => {
    const y0 = Math.max(0, Math.round(yc - th / 2 - 0.5)), y1 = Math.min(h - 1, Math.round(yc + th / 2 + 0.5));
    for (let x = 0; x < w; x++) {
      const above = y0 > 0 ? b[(y0 - 1) * w + x] : 0, below = y1 + 1 < h ? b[(y1 + 1) * w + x] : 0;
      if (!above && !below) for (let y = y0; y <= y1; y++) c[y * w + x] = 0;
    }
  };
  for (const st of staves) {
    for (const l of st.lines) clear(l.y, st.th);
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
function detectHeads(bin, D, st, skipX) {
  const s = st.s;
  const hw = s * 0.62, hh = s * 0.44; // half sizes of a note head
  const cands = [];
  const yA = st.top - 3.2 * s, yB = st.bottom + 3.2 * s;
  for (let y = Math.max(hh, yA); y < Math.min(bin.h - hh, yB); y += Math.max(1, s / 8)) {
    for (let x = st.left + skipX; x < st.right - hw * 0.5; x += Math.max(1, s / 8)) {
      const d = D(x - hw, y - hh, x + hw, y + hh);
      if (d < 0.3) continue;
      const c = D(x - hw * 0.35, y - hh * 0.3, x + hw * 0.35, y + hh * 0.3);
      // beams, ties, clefs and text: something dense right next to the head or above and below
      const l = D(x - 2.6 * hw, y - hh * 0.5, x - 1.45 * hw, y + hh * 0.5), r = D(x + 1.45 * hw, y - hh * 0.5, x + 2.6 * hw, y + hh * 0.5);
      const u = D(x - hw * 0.7, y - 3 * hh, x + hw * 0.7, y - 1.5 * hh), dn = D(x - hw * 0.7, y + 1.5 * hh, x + hw * 0.7, y + 3 * hh);
      if (l > 0.5 || r > 0.5 || (u > 0.5 && dn > 0.5)) continue;
      if (d > 0.6 && c > 0.72) { cands.push({ x, y, d, filled: true }); continue; }
      if (c < 0.42 && d < 0.8) {
        // hollow head: dark ring, light centre
        const ringL = D(x - hw, y - hh * 0.45, x - hw * 0.5, y + hh * 0.45), ringR = D(x + hw * 0.5, y - hh * 0.45, x + hw, y + hh * 0.45);
        const ringT = D(x - hw * 0.4, y - hh, x + hw * 0.4, y - hh * 0.5), ringB = D(x - hw * 0.4, y + hh * 0.5, x + hw * 0.4, y + hh);
        if (Math.min(ringL, ringR) > 0.42 && Math.min(ringT, ringB) > 0.38) cands.push({ x, y, d: 0.45 + Math.min(ringL, ringR, ringT, ringB) * 0.4, filled: false });
      }
    }
  }
  cands.sort((a, b) => b.d - a.d);
  const heads = [];
  for (const c of cands) if (!heads.some((h) => Math.abs(h.x - c.x) < hw * 1.5 && Math.abs(h.y - c.y) < hh * 1.6)) heads.push(c);
  // notes far outside the staff need ledger lines (rejects measure numbers, text, slurs)
  const ledger = (x, yl) => Math.max(D(x - hw * 1.45, yl - st.th, x - hw * 0.95, yl + st.th), D(x + hw * 0.95, yl - st.th, x + hw * 1.45, yl + st.th)) > 0.35;
  return heads.filter((h) => {
    const pos = Math.round((h.y - st.top) / (s / 2));
    if (pos <= -2) { for (let k = -2; k >= pos; k -= 2) if (!ledger(h.x, st.top + (k / 2) * s)) return false; }
    if (pos >= 10) { for (let k = 10; k <= pos; k += 2) if (!ledger(h.x, st.top + (k / 2) * s)) return false; }
    return true;
  });
}
function analyseHead(bin, D, st, hd) {
  const s = st.s, hw = s * 0.62;
  // stem: up on the right side or down on the left side
  let best = { len: 0 };
  for (const [dx, dir] of [[hw - 1, -1], [hw, -1], [hw + 1, -1], [-hw + 1, 1], [-hw, 1], [-hw - 1, 1]]) {
    const x = Math.round(hd.x + dx);
    if (x < 0 || x >= bin.w) continue;
    const len = vrun(bin, x, Math.round(hd.y), dir, Math.round(s * 5));
    if (len > best.len) best = { len, x, dir };
  }
  hd.stem = best.len >= s * 2.2 ? best : null;
  hd.flags = 0;
  if (hd.stem) {
    // beams / flags: dark bands next to the stem near its end
    const yEnd = hd.y + hd.stem.dir * hd.stem.len;
    let bands = 0;
    for (const side of [1, -1]) {
      const x0 = hd.stem.x + side * s * 0.35, x1 = hd.stem.x + side * s * 0.9;
      let n = 0, inBand = false;
      for (let k = 0; k < s * 1.8; k += 1) {
        const y = yEnd - hd.stem.dir * k;
        const dark = D(Math.min(x0, x1), y - 0.5, Math.max(x0, x1), y + 0.5) > 0.6;
        if (dark && !inBand) { n++; inBand = true; } else if (!dark) inBand = false;
      }
      bands = Math.max(bands, n);
    }
    hd.flags = Math.min(3, bands);
  }
  // augmentation dot
  const dx0 = hd.x + hw + s * 0.25, dy = hd.y - (Math.round((hd.y - st.top) / (s / 2)) % 2 === 0 ? s * 0.25 : 0);
  let dot = false;
  for (let x = dx0; x < dx0 + s * 0.9 && !dot; x += 1) {
    const r = s * 0.17;
    if (D(x - r, dy - r, x + r, dy + r) > 0.7 && D(x - r * 3, dy - r * 3, x + r * 3, dy + r * 3) < 0.3) dot = true;
  }
  hd.dot = dot;
  hd.pos = Math.round((hd.y - st.top) / (s / 2)); // 0 = top line, +1 = one step lower
  return hd;
}
// main entry: returns staves with heads plus the image size (for an overlay)
export function recognise(img) {
  let bin = binarize(img);
  const ang = skewAngle(bin);
  if (Math.abs(ang) >= 0.2) { img = rotateGray(img, ang); bin = binarize(img); }
  const staves = findStaves(bin);
  const clean = removeLines(bin, staves);
  const D = integral(clean);
  staves.forEach((st, i) => {
    const skip = st.s * (i === 0 ? 6.5 : 4.5);
    st.heads = detectHeads(clean, D, st, skip).map((h) => analyseHead(clean, D, st, h)).sort((a, b) => a.x - b.x);
  });
  return { staves, angle: ang, img, bin: clean };
}
// heads -> events for one clef / key; chords are heads at the same x
export function toEvents(staves, { clef = 'G', fifths = 0, pairs = false } = {}) {
  const ka = keyAlter(fifths);
  const midiOf = (pos, cl) => {
    const idx = TOP_LINE[cl] - pos;
    const step = STEPS[((idx % 7) + 7) % 7], oct = Math.floor(idx / 7);
    return (oct + 1) * 12 + STEP_PC[step] + ka[step];
  };
  const out = [[], []];
  staves.forEach((st, si) => {
    const target = pairs ? si % 2 : 0;
    const cl = pairs ? (si % 2 ? 'F' : 'G') : clef;
    const groups = [];
    for (const h of st.heads) {
      const g = groups.find((gg) => Math.abs(gg.x - h.x) < st.s * 0.7);
      if (g) g.h.push(h); else groups.push({ x: h.x, h: [h] });
    }
    groups.sort((a, b) => a.x - b.x);
    for (const g of groups) {
      const filled = g.h.some((h) => h.filled);
      const stem = g.h.some((h) => h.stem);
      const flags = Math.max(...g.h.map((h) => h.flags || 0));
      const d = !filled ? (stem ? 'h' : 'w') : ['q', 'e', 's', 't'][flags];
      const dots = g.h.some((h) => h.dot) ? 1 : 0;
      const ms = [...new Set(g.h.map((h) => midiOf(h.pos, cl)))].sort((a, b) => a - b);
      out[target].push({ d, dots, rest: false, n: ms.map((m) => ({ m, p: 0 })) });
    }
  });
  return pairs ? out : [out[0]];
}
export { DIV, decompose };
