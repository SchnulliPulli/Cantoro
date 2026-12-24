// Text on a sheet of music: title, composer, lyricist, names of the voices, tempo words and "cresc." & co.
// Tesseract (vendor/tesseract, runs on the device) reads the words; where they stand says what they are.
import { handheld, breath, patience } from './omrcore.js';
import { gentle } from './omrnet.js';
const BASE = new URL('../vendor/tesseract/', import.meta.url).href;
// several readers side by side: the rows of a page do not depend on each other
const most = () => (gentle.on ? 1 : handheld ? ((navigator.deviceMemory || 4) >= 8 && navigator.hardwareConcurrency >= 6 ? 2 : 1) : Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1, (navigator.deviceMemory || 8) < 4 ? 1 : 3)));
let team = []; const queue = [];
function hire() {
  const m = { busy: false, w: (async () => {
    const T = (await import('../vendor/tesseract/tesseract.esm.min.js')).default;
    return T.createWorker('deu', 1, { workerPath: BASE + 'worker.min.js', corePath: BASE + 'core.wasm.js', langPath: BASE.slice(0, -1), gzip: true, workerBlobURL: false, cacheMethod: 'none' });
  })() };
  m.w.catch(() => { team = team.filter((q) => q !== m); }); team.push(m); return m;
}
// a free reader, or the next one that gets free
function take() {
  const f = team.find((m) => !m.busy) || (team.length < most() ? hire() : null);
  if (f) { f.busy = true; return Promise.resolve(f); }
  return new Promise((ok) => queue.push(ok));
}
function give(m) { const q = queue.shift(); if (q && team.includes(m)) q(m); else { m.busy = false; if (q) take().then(q); } }
let idle = null;
const rest = () => { clearTimeout(idle); idle = setTimeout(() => { if (team.some((m) => m.busy)) return rest(); const t = team; team = []; t.forEach((m) => m.w.then((w) => w.terminate()).catch(() => {})); }, 60000); };
// done: give the memory back now
export const textStop = () => { clearTimeout(idle); if (team.some((m) => m.busy)) return rest(); const t = team; team = []; t.forEach((m) => m.w.then((w) => w.terminate()).catch(() => {})); };
// load the first reader while the page is still being chosen
export const textReady = () => { if (!team.length) hire(); rest(); return team[0].w.then(() => {}, () => {}); };

// a piece of the page as a canvas: enlarged to a good letter size, paper white, staves wiped out if wanted
function cut(full, x0, y0, x1, y1, k, wipe = null) {
  x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(full.w, Math.ceil(x1)); y1 = Math.min(full.h, Math.ceil(y1));
  const w = x1 - x0, h = y1 - y0; if (w < 12 || h < 8) return null;
  // paper brightness per block of 32 pixels
  const B = 32, bw = Math.ceil(w / B), bh = Math.ceil(h / B), bg = new Float32Array(bw * bh);
  for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) { const v = []; for (let y = j * B; y < Math.min(h, j * B + B); y += 3) for (let x = i * B; x < Math.min(w, i * B + B); x += 3) v.push(full.gray[(y0 + y) * full.w + x0 + x]); v.sort((a, b) => a - b); bg[j * bw + i] = v[Math.floor(v.length * 0.8)] || 255; }
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }), D = g.createImageData(w, h), d = D.data;
  const dark = []; for (let i = 0; i < 4000; i++) { const x = (i * 7919) % w, y = (i * 104729) % h; dark.push(full.gray[(y0 + y) * full.w + x0 + x] / bg[Math.floor(y / B) * bw + Math.floor(x / B)]); } dark.sort((a, b) => a - b);
  const lo = Math.min(0.55, dark[40]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const gx = Math.max(0, Math.min(bw - 1.001, x / B - 0.5)), gy = Math.max(0, Math.min(bh - 1.001, y / B - 0.5)), i = Math.floor(gx), j = Math.floor(gy), fx = gx - i, fy = gy - j, i2 = Math.min(bw - 1, i + 1), j2 = Math.min(bh - 1, j + 1);
    const p = (bg[j * bw + i] * (1 - fx) + bg[j * bw + i2] * fx) * (1 - fy) + (bg[j2 * bw + i] * (1 - fx) + bg[j2 * bw + i2] * fx) * fy;
    const v = Math.max(0, Math.min(1, (full.gray[(y0 + y) * full.w + x0 + x] / p - lo) / (0.93 - lo))) * 255, q = (y * w + x) * 4;
    d[q] = d[q + 1] = d[q + 2] = v; d[q + 3] = 255;
  }
  g.putImageData(D, 0, 0);
  if (wipe) { g.fillStyle = '#fff'; wipe(g, x0, y0); }
  const o = document.createElement('canvas'), m = 20; o.width = Math.round(w * k) + 2 * m; o.height = Math.round(h * k) + 2 * m;
  const q = o.getContext('2d'); q.fillStyle = '#fff'; q.fillRect(0, 0, o.width, o.height); q.imageSmoothingQuality = 'high'; q.drawImage(c, m, m, w * k, h * k);
  o.back = (b) => ({ x0: (b.x0 - m) / k + x0, y0: (b.y0 - m) / k + y0, x1: (b.x1 - m) / k + x0, y1: (b.y1 - m) / k + y0 });
  return o;
}
export async function words(canvas, psm, list = '') {
  if (!canvas) return [];
  const m = await take(); let r;
  try {
    const w = await patience(m.w, 90, 'Texterkennung');
    r = await patience((async () => { await w.setParameters({ tessedit_pageseg_mode: String(psm), user_defined_dpi: '300', tessedit_char_whitelist: list }); return w.recognize(canvas, {}, { blocks: true, text: false }); })(), 60, 'Texterkennung');
  } catch (e) { // this reader is gone: the next one starts afresh
    team = team.filter((q) => q !== m); m.w.then((w) => w.terminate()).catch(() => {}); m.busy = false; if (queue.length) { const q = queue.shift(); take().then(q); } throw e;
  }
  give(m); canvas.width = canvas.height = 0;
  const out = [];
  (r.data.blocks || []).forEach((b, bi) => b.paragraphs.forEach((p) => p.lines.forEach((l, li) => l.words.forEach((q) => out.push({ t: q.text.trim(), c: q.confidence, ...canvas.back(q.bbox), line: bi * 100 + li, lh: (l.bbox.y1 - l.bbox.y0), sy: (q.symbols || []).map((s) => { const b = canvas.back(s.bbox); return { t: s.text, x0: b.x0, x1: b.x1, h: b.y1 - b.y0 }; }) })))));
  rest();
  return out.filter((q) => q.t);
}

// ----- one row of lyrics: syllables and hyphens are found in the picture itself, then read -----
// the row is straightened along its staff; other things (stems, slurs, staff lines) are left out
function lyricRow(full, s, staves, k, d, half, S, z, again = false) {
  const x0 = Math.max(0, Math.round(s.left / k - S)), x1 = Math.min(full.w, Math.round(s.right / k + S * 2.5)), w = x1 - x0, H = Math.ceil(half * S * 2) + 2;
  if (w < 40) return null;
  const strip = new Uint8ClampedArray(w * H), yc = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    const X = (x + x0) * k, c = s.botAt(X) / k + d * S; yc[x] = c; let top = 0; const cut = [];
    const on = []; for (const t of staves) if (X > t.left - 4 && X < t.right + 4) { const a = t.topAt(X) / k - S * 0.25, b = t.botAt(X) / k + S * 0.25; if (b > c - H && a < c + H) on.push(a, b); }
    for (let y = 0; y < H; y++) {
      const Y = c + y - H / 2, j = Math.floor(Y), f = Y - j; let v = 255;
      if (j >= 0 && j < full.h - 1) v = full.gray[j * full.w + x + x0] * (1 - f) + full.gray[(j + 1) * full.w + x + x0] * f;
      let hid = false; for (let i = 0; i < on.length; i += 2) if (Y > on[i] && Y < on[i + 1]) hid = true;
      if (hid) cut.push(y); else top = Math.max(top, v);
      strip[y * w + x] = v;
    }
    for (const y of cut) strip[y * w + x] = top || 255;
  }
  const c = cut({ gray: strip, w, h: H }, 0, 0, w, H, z); if (!c) return null;
  const W = c.width, h = c.height, g = c.getContext('2d', { willReadFrequently: true }), D = g.getImageData(0, 0, W, h), px = D.data, U = S * z, lab = new Int32Array(W * h), C = [];
  // faint print on a photo: the darkest strokes of the row become black
  const hist = new Uint32Array(256); for (let i = 0; i < W * h; i++) hist[px[i * 4]]++;
  let dk = 0; for (let a = 0; dk < 200 && (a += hist[dk]) < W * h * 0.006; dk++); if (dk > 215) return null;
  for (let i = 0; i < W * h; i++) px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = Math.max(0, Math.min(255, ((px[i * 4] - dk) * 255) / (248 - dk)));
  const TH = 150;
  const st = new Int32Array(W * h);
  for (let i0 = 0; i0 < W * h; i0++) {
    if (lab[i0] || px[i0 * 4] > TH) continue;
    const id = C.length + 1, o = { x0: W, x1: 0, y0: h, y1: 0, n: 0 }; let n = 0; st[n++] = i0; lab[i0] = id;
    while (n) { const q = st[--n], x = q % W, y = (q - x) / W; o.n++; if (x < o.x0) o.x0 = x; if (x > o.x1) o.x1 = x; if (y < o.y0) o.y0 = y; if (y > o.y1) o.y1 = y; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const X = x + a, Y = y + b, r = Y * W + X; if (X >= 0 && Y >= 0 && X < W && Y < h && !lab[r] && px[r * 4] <= TH) { lab[r] = id; st[n++] = r; } } }
    C.push(o);
  }
  const mid = h / 2, m = 20;
  C.forEach((o) => { const cw = o.x1 - o.x0 + 1, ch = o.y1 - o.y0 + 1, cy = (o.y0 + o.y1) / 2; o.w = cw; o.h = ch; o.edge = o.y0 <= m + 1 || o.y1 >= h - m - 2; o.bad = o.n < U * U * 0.012 || ch > U * 2.9 || cw > U * 5 || (o.edge && Math.abs(cy - mid) > U * 0.75) || (cw > U * 1.5 && ch < U * 0.4) || (cw > U * 1.1 && ch < cw * 0.42 && ch < U * 0.75); });
  // where the small letters stand: hyphens lie in the middle of them
  const big = C.filter((o) => !o.bad && o.h > U * 0.6); if (big.length < 3) return null;
  const med = (l) => l.sort((a, b) => a - b)[l.length >> 1], base = med(big.map((o) => o.y1)), xh = med(big.map((o) => o.h));
  const off = (base - xh * 0.5 - mid) / U; if (!again && Math.abs(off) > 0.18) return lyricRow(full, s, staves, k, d + off, half, S, z, true);
  C.forEach((o) => { if (o.bad) return; const cy = (o.y0 + o.y1) / 2; if (cy < base - U * 2.4 || o.y0 > base + U * 0.6) o.bad = true;
    o.hy = o.h < U * 0.42 && o.w > U * 0.22 && o.w < U * 1.4 && o.w > o.h * 1.2 && cy < base - xh * 0.18 && cy > base - xh * 0.85 && !C.some((q) => q !== o && !q.bad && q.x0 < o.x1 - 1 && q.x1 > o.x0 + 1); });
  const keep = new Uint8Array(C.length + 1); C.forEach((o, i) => { if (!o.bad && !o.hy) keep[i + 1] = 1; });
  for (let i = 0; i < W * h; i++) if (lab[i] && !keep[lab[i]]) px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = 255;
  // grey edge around removed things
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (!lab[i] && px[i * 4] < 250) { let near = false; for (let b = -1; b <= 1 && !near; b++) for (let a = -1; a <= 1; a++) if (keep[lab[i + b * W + a]]) { near = true; break; } if (!near) px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = 255; } }
  g.putImageData(D, 0, 0);
  const T = C.filter((o) => !o.bad).sort((a, b) => a.x0 - b.x0), out = []; let cur = null;
  for (const o of T) {
    if (o.hy) { if (cur) cur.hy = true; else if (out.length) out[out.length - 1].hy = true; cur = null; continue; }
    if (cur && o.x0 - cur.x1 < Math.max(U * 0.42, Math.min(U * 0.62, xh * 0.4))) { cur.x1 = Math.max(cur.x1, o.x1); cur.n += o.n; } else { cur = { x0: o.x0, x1: o.x1, n: o.n, hy: false }; out.push(cur); }
  }
  const back = (x) => ((x - m) / z + x0) * k;
  return { c, U, base, chunks: out.filter((q) => q.x1 - q.x0 > U * 0.18), back };
}
// ----- signs above a line: printed bar numbers, section letters and numbers (often in a box) -----
async function shortText(c, x0, y0, x1, y1, h, list, frame = 0) {
  const z = Math.min(3, 34 / h), m = 18, o = document.createElement('canvas'), w = x1 - x0 + 1, H = y1 - y0 + 1; o.width = Math.ceil(w * z) + 2 * m; o.height = Math.ceil(H * z) + 2 * m;
  const g = o.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, o.width, o.height); g.imageSmoothingQuality = 'high'; g.drawImage(c, x0, y0, w, H, m, m, w * z, H * z); void frame;
  o.back = (b) => b; const r = await words(o, 7, list); return { t: r.map((q) => q.t).join(''), c: r.length ? Math.min(...r.map((q) => q.c)) : 0 };
}
async function signsAbove(full, res, k, S, z0) {
  const out = { nums: [], reh: [] }, st = res.staves, z = Math.max(0.8, Math.min(2.6, 20 / S));
  await Promise.all(res.systems.map(async (sy, si) => {
    for (let i = 0; i <= si; i++) await breath();
    const s = st[sy.staves[0]], x0 = Math.max(0, Math.round(s.left / k - S * 4.5)), x1 = Math.min(full.w, Math.round(s.right / k + S * 3)), w = x1 - x0, H = Math.ceil(S * 9.5);
    if (w < 40) return;
    const strip = new Uint8ClampedArray(w * H).fill(255), others = st.filter((t) => t !== s);
    for (let x = 0; x < w; x++) {
      const X = (x + x0) * k, c = s.topAt(X) / k, up = Math.max(0, ...others.filter((t) => t.botAt(X) / k < c).map((t) => t.botAt(X) / k + S * 0.4)); let mx = 0;
      for (let y = 0; y < H; y++) { const Y = c - S * 0.3 - H + y, j = Math.floor(Y), f = Y - j; if (j < up || j < 0 || j >= full.h - 1) continue; const v = full.gray[j * full.w + x + x0] * (1 - f) + full.gray[(j + 1) * full.w + x + x0] * f; strip[y * w + x] = v; if (v > mx) mx = v; }
      if (mx) for (let y = 0; y < H; y++) { const Y = c - S * 0.3 - H + y; if (Math.floor(Y) < up || Y < 0) strip[y * w + x] = mx; }
    }
    const c = cut({ gray: strip, w, h: H }, 0, 0, w, H, z); if (!c) return;
    const W = c.width, h = c.height, px = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, h).data, U = S * z, m = 20, lab = new Uint8Array(W * h), stack = new Int32Array(W * h), C = [];
    for (let i0 = 0; i0 < W * h; i0++) {
      if (lab[i0] || px[i0 * 4] > 130) continue;
      const o = { x0: W, x1: 0, y0: h, y1: 0, n: 0 }; let n = 0; stack[n++] = i0; lab[i0] = 1;
      while (n) { const q = stack[--n], x = q % W, y = (q - x) / W; o.n++; if (x < o.x0) o.x0 = x; if (x > o.x1) o.x1 = x; if (y < o.y0) o.y0 = y; if (y > o.y1) o.y1 = y; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const X = x + a, Y = y + b, r = Y * W + X; if (X >= 0 && Y >= 0 && X < W && Y < h && !lab[r] && px[r * 4] <= 130) { lab[r] = 1; stack[n++] = r; } } }
      o.w = o.x1 - o.x0 + 1; o.h = o.y1 - o.y0 + 1; C.push(o);
    }
    const L0 = m + (s.left / k - x0) * z, X = (x) => ((x - m) / z + x0) * k, dark = (x, y) => px[(y * W + x) * 4] < 150;
    const free = C.filter((o) => o.y1 < h - m - 2 && o.n > U * U * 0.05);
    // the number at the beginning of a line
    const dg = free.filter((o) => o.h > U * 0.75 && o.h < U * 2.3 && o.w < U * 1.7 && o.x0 > L0 - U * 4.2 && o.x1 < L0 + U * 5 && o.y1 > h - m - U * 5.5).sort((a, b) => a.x0 - b.x0), G = [];
    for (const o of dg) { const g = G.find((q) => Math.abs(q.y1 - o.y1) < U * 0.35 && Math.abs(q.h - o.h) < U * 0.4 && o.x0 - q.x1 < U * 0.7); if (g) { g.x1 = o.x1; g.y0 = Math.min(g.y0, o.y0); g.y1 = Math.max(g.y1, o.y1); g.k++; } else G.push({ x0: o.x0, x1: o.x1, y0: o.y0, y1: o.y1, h: o.h, k: 1 }); }
    for (const g of G.filter((q) => q.k <= 3).slice(0, 2)) { const r = await shortText(c, g.x0 - 2, g.y0 - 2, g.x1 + 2, g.y1 + 2, g.h, '0123456789'); if (/^\d{1,3}$/.test(r.t) && r.t.length === g.k && r.c > 45) { out.nums.push({ sys: si, n: +r.t }); break; } }
    // boxes, then big single letters standing alone
    for (const o of free) {
      if (o.x0 < L0 - U * 3) continue;
      const box = o.w > U * 1.5 && o.w < U * 8 && o.h > U * 1.6 && o.h < U * 4.6 && o.w > o.h * 0.6; let r = null;
      if (box) {
        let top = 0, bt = 0, le = 0, ri = 0; const e = Math.max(2, Math.round(U * 0.22));
        for (let x = o.x0; x <= o.x1; x++) { let a = 0, b = 0; for (let y = 0; y < e; y++) { if (dark(x, o.y0 + y)) a = 1; if (dark(x, o.y1 - y)) b = 1; } top += a; bt += b; }
        for (let y = o.y0; y <= o.y1; y++) { let a = 0, b = 0; for (let x = 0; x < e; x++) { if (dark(o.x0 + x, y)) a = 1; if (dark(o.x1 - x, y)) b = 1; } le += a; ri += b; }
        if (Math.min(top, bt) > o.w * 0.86 && Math.min(le, ri) > o.h * 0.86) { const q = C.filter((p) => p !== o && p.x0 > o.x0 && p.x1 < o.x1 && p.y0 > o.y0 && p.y1 < o.y1 && p.h > o.h * 0.25); if (q.length && q.length < 4) r = await shortText(c, Math.min(...q.map((p) => p.x0)) - 2, Math.min(...q.map((p) => p.y0)) - 2, Math.max(...q.map((p) => p.x1)) + 2, Math.max(...q.map((p) => p.y1)) + 2, Math.max(...q.map((p) => p.h)), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'); if (r) r.box = true; }
      } else if (o.h > U * 1.5 && o.h < U * 3.6 && o.w > U * 0.7 && o.w < U * 3.4 && o.y1 < h - m - U * 0.6 && !C.some((p) => p !== o && p.h > U * 0.4 && p.x0 < o.x1 + U * 1.3 && p.x1 > o.x0 - U * 1.3 && p.y0 < o.y1 && p.y1 > o.y0)) r = await shortText(c, o.x0 - 2, o.y0 - 2, o.x1 + 2, o.y1 + 2, o.h, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ');
      if (r && (r.box ? /^([A-Z]{1,2}\d?|\d{1,3})$/.test(r.t) && r.c > 40 : /^[A-Z]$/.test(r.t) && r.c > 80)) out.reh.push({ sys: si, x: X((o.x0 + o.x1) / 2), x0: X(o.x0), t: r.t, box: !!r.box });
    }
  }));
  out.reh.sort((a, b) => a.sys - b.sys || a.x - b.x);
  // letters without a box only when they go on in order
  const pl = out.reh.filter((q) => !q.box); if (pl.length) { const all = out.reh.map((q) => q.t).filter((t) => /^[A-Z]$/.test(t)); if (!(all.length > 1 && all.every((t, i) => !i || t > all[i - 1])) && !(all.length === 1 && all[0] === 'A')) out.reh = out.reh.filter((q) => q.box); }
  void z0; return out;
}
// put the pieces next to each other like ordinary text; joined: syllables of one word without a gap
async function readRow(R, joined) {
  const { c, U, chunks } = R, m = 24, pos = []; let x = m;
  chunks.forEach((q, i) => { if (i) x += joined && chunks[i - 1].hy ? U * 0.14 : U * 0.8; pos.push(x); x += q.x1 - q.x0 + 1; });
  const o = document.createElement('canvas'); o.width = Math.ceil(x + m); o.height = c.height; const g = o.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, o.width, o.height);
  chunks.forEach((q, i) => g.drawImage(c, q.x0 - 2, 0, q.x1 - q.x0 + 5, c.height, pos[i] - 2, 0, q.x1 - q.x0 + 5, c.height));
  o.back = (b) => b;
  return { pos, w: await words(o, 7) };
}
const bare = (t) => t.replace(/ı/g, 'i').replace(/[|\\{}\[\]<>=*@#©/+~_^]/g, '').replace(/^[-–—.,;:'’‚`"]+(?=\p{L})/u, '').replace(/[-–—]+$/, '');
async function lyricWords(R) {
  const n = R.chunks.length, A = await readRow(R, false), t = Array(n).fill(''), cf = Array(n).fill(0);
  const at = (P, x) => { let i = 0; while (i + 1 < n && P.pos[i + 1] - R.U * 0.3 <= x) i++; return i; };
  for (const q of A.w) { // a word over two pieces (space not seen): share the letters by width
    const a = at(A, q.x0 + 2), b = Math.max(a, at(A, q.x1 - 2));
    if (a < b && q.sy && q.sy.map((s) => s.t).join('') === q.t) { const u = q.sy.map((s) => at(A, (s.x0 + s.x1) / 2)); if (u.every((v, i) => !i || v >= u[i - 1])) { q.sy.forEach((s, i) => { t[u[i]] += s.t; cf[u[i]] = q.c * 0.9; }); continue; } }
    if (a === b) { t[a] += q.t; cf[a] = cf[a] ? Math.min(cf[a], q.c) : q.c; continue; }
    const W = R.chunks.slice(a, b + 1).map((c) => c.x1 - c.x0), sum = W.reduce((x, y) => x + y, 0); let p = 0, acc = 0;
    for (let i = a; i <= b; i++) { acc += W[i - a]; const e = i === b ? q.t.length : Math.round((acc / sum) * q.t.length); t[i] += q.t.slice(p, e); cf[i] = q.c * 0.8; p = e; }
  }
  // the whole words: a language knows them better than single syllables
  if (R.chunks.some((q) => q.hy)) {
    const B = await readRow(R, true);
    for (let i = 0; i < n; i++) {
      let e = i; while (e + 1 < n && R.chunks[e].hy) e++;
      if (e > i) {
        const l = B.w.filter((q) => { const m = (q.x0 + q.x1) / 2; return m > B.pos[i] - 3 && m < B.pos[e] + R.chunks[e].x1 - R.chunks[e].x0 + 3; }), wb = l.map((q) => q.t).join(''), cb = l.length ? Math.min(...l.map((q) => q.c)) : 0;
        const wa = t.slice(i, e + 1).join(''), ca = Math.min(...cf.slice(i, e + 1));
        if (wb && wb !== wa && cb > ca + (Math.abs(wb.length - wa.length) > 1 ? 15 : 3)) { // carry the cuts over to the other reading
          const cuts = []; let q = 0; for (let u = i; u < e; u++) { q += t[u].length; cuts.push(q); }
          const D = [...Array(wa.length + 1)].map((_, u) => [...Array(wb.length + 1)].map((_, v) => (u ? 0 : v) + (v ? 0 : u)));
          for (let u = 1; u <= wa.length; u++) for (let v = 1; v <= wb.length; v++) D[u][v] = Math.min(D[u - 1][v] + 1, D[u][v - 1] + 1, D[u - 1][v - 1] + (wa[u - 1].toLowerCase() === wb[v - 1].toLowerCase() ? 0 : 1));
          const map = []; for (let u = wa.length, v = wb.length; u >= 0;) { map[u] = v; if (!u) break; if (v && D[u][v] === D[u - 1][v - 1] + (wa[u - 1].toLowerCase() === wb[v - 1].toLowerCase() ? 0 : 1)) { u--; v--; } else if (D[u][v] === D[u - 1][v] + 1) u--; else v--; }
          const all = [0, ...cuts.map((x) => map[x]), wb.length], parts = all.slice(1).map((x, u) => wb.slice(all[u], x));
          if (parts.every((p) => letters(p))) parts.forEach((p, u) => { t[i + u] = p; cf[i + u] = cb; });
        } else if (wb === wa) for (let u = i; u <= e; u++) cf[u] = Math.max(cf[u], cb);
      }
      i = e;
    }
  }
  // "mor-i" for "mo-ri": the piece is far too wide for its letters, so the consonant before belongs to it
  for (let i = 0; i + 1 < n; i++) if (R.chunks[i].hy && /[aeiouyäöü][b-df-hj-np-tv-xz]$/i.test(t[i]) && /^[aeiouyäöü]/i.test(t[i + 1])) {
    const wi = (q) => q.x1 - q.x0 + 1, em = (x) => [...x].reduce((s, c) => s + (/[ijlI.,;:'’ftr]/.test(c) ? 0.55 : /[mwMW]/.test(c) ? 1.6 : 1), 0), err = (x, y) => Math.abs(Math.log((wi(R.chunks[i]) / em(x)) / (wi(R.chunks[i + 1]) / em(y))));
    const a = t[i].slice(0, -1), b = t[i].slice(-1) + t[i + 1]; if (err(a, b) + 0.12 < err(t[i], t[i + 1])) { t[i] = a; t[i + 1] = b; }
  }
  return R.chunks.map((q, i) => ({ t: bare(t[i]), x: R.back((q.x0 + q.x1) / 2), x0: R.back(q.x0), x1: R.back(q.x1), hy: q.hy, c: cf[i] })).filter((q) => letters(q.t));
}

const letters = (t) => (t.match(/\p{L}/gu) || []).length;
const TEMPO = /^(sehr|molto|poco|non|un|ziemlich|etwas|nicht|zu|grave|largo|larghetto|lento|adagio|andante|andantino|moderato|allegretto|allegro|vivace|vivo|presto|prestissimo|maestoso|langsam|schnell|rasch|mäßig|mässig|massig|bewegt|ruhig|feierlich|lebhaft|frisch|innig|zart|getragen|fließend|sostenuto|cantabile|con|moto|ma|assai|e|und|troppo|quasi|tempo|marcia|di|mit|swing|slow|fast|medium|ballad|sanft|leicht|kräftig|gehend|zügig|assai|giusto|comodo|espressivo|dolce)$/i;
const MAIN = /^(grave|largo|larghetto|lento|adagio|andante|andantino|moderato|allegretto|allegro|vivace|vivo|presto|prestissimo|maestoso|langsam|schnell|rasch|mäßig|mässig|bewegt|ruhig|feierlich|lebhaft|frisch|getragen|fließend|slow|swing|zügig|gehend)$/i;
const BPM = { grave: 44, largo: 50, larghetto: 62, lento: 54, adagio: 66, andante: 80, andantino: 84, moderato: 100, allegretto: 112, allegro: 132, vivace: 150, vivo: 150, presto: 176, prestissimo: 196, maestoso: 84, langsam: 60, schnell: 140, rasch: 132, mäßig: 96, mässig: 96, bewegt: 116, ruhig: 72, feierlich: 72, lebhaft: 132, frisch: 124, getragen: 66, fließend: 92, slow: 66, swing: 130, zügig: 120, gehend: 80 };
// words with a meaning for the players; OCR slips of one letter are forgiven
const WORDS = ['cresc.', 'crescendo', 'decresc.', 'decrescendo', 'dim.', 'diminuendo', 'rit.', 'ritardando', 'ritard.', 'riten.', 'ritenuto', 'rall.', 'rallentando', 'accel.', 'accelerando', 'dolce', 'legato', 'marcato', 'espr.', 'espressivo', 'simile', 'sempre', 'staccato', 'Solo', 'Tutti', 'tenuto', 'cantabile', 'Soli', 'unis.', 'pizz.', 'arco', 'Fine', 'morendo', 'calando', 'maestoso', 'stringendo'];
const norm = (t) => t.toLowerCase().replace(/[^\p{L}]/gu, '');
function dist(a, b) { const d = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const q = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } } return d[b.length]; }
// groups of ink the size of a small word
function blobs(g, w, h, S) {
  let max = 0, min = 255; for (const v of g) { if (v > max) max = v; if (v < min) min = v; } const T = (max + min) / 2, seen = new Uint8Array(w * h), C = [];
  for (let p = 0; p < g.length; p++) if (!seen[p] && g[p] < T) {
    const st = [p], c = { x0: w, x1: 0, y0: h, y1: 0, n: 0 }; seen[p] = 1;
    while (st.length) { const q = st.pop(), x = q % w, y = (q - x) / w; c.n++; c.x0 = Math.min(c.x0, x); c.x1 = Math.max(c.x1, x); c.y0 = Math.min(c.y0, y); c.y1 = Math.max(c.y1, y); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy, r = Y * w + X; if (X >= 0 && Y >= 0 && X < w && Y < h && !seen[r] && g[r] < T) { seen[r] = 1; st.push(r); } } }
    if (c.y1 < h - 1 && c.y0 > 0 && c.x1 - c.x0 < S * 5 && c.y1 - c.y0 < S * 2.2 && c.n > S * 0.12) C.push(c);
  }
  C.sort((a, b) => a.x0 - b.x0); const G = [];
  for (const c of C) { const o = G.find((b) => c.x0 - b.x1 < S * 0.55 && c.y0 < b.y1 + 1 && c.y1 > b.y0 - 1); if (o) { o.x1 = Math.max(o.x1, c.x1); o.y0 = Math.min(o.y0, c.y0); o.y1 = Math.max(o.y1, c.y1); o.m++; } else G.push({ ...c, m: 1 }); }
  return G.filter((b) => b.x1 - b.x0 > S * 1.4 && b.x1 - b.x0 < S * 9 && b.y1 - b.y0 > S * 0.5 && b.y1 - b.y0 < S * 2.4);
}
function known(t) { const n = norm(t); if (n.length < 3) return null; if (/^[ceo]\S{1,3}sc[.,]?$/i.test(t) && !/^[ceo]\p{L}{1,3}sc$/u.test(t)) return 'cresc.'; let b = null, bd = 9; for (const w of WORDS) { const m = norm(w), d = dist(n, m); if (d < bd) { bd = d; b = w; } } return bd <= (n.length >= 5 ? 1 : 0) ? b : null; }

const clean = (ws) => ws.map((q) => q.t).join(' ').replace(/\s+([,.;:)])/g, '$1').replace(/^[^\p{L}\p{N}(„"©]+|[^\p{L}\p{N}).!?“"]+$/gu, '').replace(/\s{2,}/g, ' ').trim();
// words -> lines of text; words far apart in one row (title left, composer right) are separate lines
function rows(ws, S) {
  const L = [];
  for (const q of [...ws].sort((a, b) => a.x0 - b.x0)) {
    const y = (q.y0 + q.y1) / 2, h = q.y1 - q.y0;
    const l = L.filter((r) => q.x0 - r.x1 < Math.max(S * 2.2, r.h * 1.6) && Math.abs(r.y - y) < Math.max(r.h, h) * 0.5).sort((a, b) => b.x1 - a.x1)[0];
    if (l) { l.w.push(q); l.x1 = Math.max(l.x1, q.x1); l.y = (l.y * (l.w.length - 1) + y) / l.w.length; l.h = Math.max(l.h, h); } else L.push({ w: [q], x0: q.x0, x1: q.x1, y, h });
  }
  L.forEach((l) => { l.t = clean(l.w); l.c = l.w.reduce((a, q) => a + q.c * q.t.length, 0) / l.w.reduce((a, q) => a + q.t.length, 0); });
  return L.filter((l) => (letters(l.t) >= 3 && l.c > 55) || (/1[4-9]\d\d\D+(1[4-9]|20)\d\d/.test(l.t) && l.c > 35));
}
const name = (t) => t.replace(/\((.*?)\)/g, '').trim();
function heading(L, res, S, out) {
  const l0 = Math.min(...res.staves.map((s) => s.left)), r0 = Math.max(...res.staves.map((s) => s.right)), W = r0 - l0, mid = (l0 + r0) / 2, first = res.staves[0];
  const isTempo = (l) => { const w = l.t.replace(/[^\p{L}\s]/gu, ' ').split(/\s+/).filter(Boolean); return w.length && w.some((q) => MAIN.test(q)) && w.every((q) => TEMPO.test(q)); };
  let rest = L.slice();
  const take = (f) => { const i = rest.findIndex(f); return i < 0 ? null : rest.splice(i, 1)[0]; };
  const tl = take(isTempo);
  if (tl) { out.tempoText = tl.t.replace(/[^\p{L}\s.]/gu, '').trim(); const m = tl.t.split(/\s+/).find((q) => MAIN.test(q)); if (m) out.bpm = BPM[m.toLowerCase()]; }
  // key words
  const kw = [['lyricist', /^(text|worte|words|lyrics|dichtung|t)\s*(und melodie|von|by|:|\.:?)+\s*/i], ['arranger', /^(satz|arr\.?|arrangement|arrangiert|bearb\.?|bearbeitung|chorsatz|s)\s*(von|by|:|\.:?|\s)+\s*/i], ['composer', /^(musik|music|melodie|weise|mel|komponist|m)\s*(von|by|:|\.:?)+\s*/i]];
  for (const [k, re] of kw) { let l; while ((l = take((q) => re.test(q.t) && letters(q.t.replace(re, '')) > 3))) out[k] = (out[k] ? out[k] + ', ' : '') + l.t.replace(re, '').trim(); }
  // the title: the biggest letters, rather in the middle than at the right edge
  const cx = (l) => (l.x0 + l.x1) / 2, right = (l) => l.x1 > r0 - W * 0.12 && cx(l) > l0 + W * 0.6;
  const cap = (l) => { const h = l.w.filter((q) => letters(q.t) > 1).map((q) => q.y1 - q.y0).sort((a, b) => a - b); return h[h.length >> 1] || l.h; };
  const cand = rest.filter((l) => letters(l.t) >= 3 && !/©|copyright|verlag|verlag|www\.|isbn/i.test(l.t));
  cand.forEach((l) => { l.s = cap(l) * (1 + 0.35 * (1 - Math.min(1, Math.abs(cx(l) - mid) / (W * 0.5)))) * (right(l) ? 0.6 : 1); });
  const ti = cand.sort((a, b) => b.s - a.s)[0];
  if (ti && (ti.s > S * 1.1 || cand.length === 1 || !right(ti))) { out.title = ti.t; rest = rest.filter((l) => l !== ti); }
  // composer: at the right; years below the name belong to it
  const rs = rest.filter((l) => right(l) && !/©|copyright/i.test(l.t) && !(ti && l.y > ti.y + S * 40)).sort((a, b) => a.y - b.y);
  if (!out.composer) { const c = rs.find((l) => letters(l.t) >= 4); if (c) { out.composer = name(c.t); out.cl = c; rest = rest.filter((l) => l !== c); } }
  const yr = out.cl && rest.find((l) => l.y > out.cl.y && l.y - out.cl.y < S * 6 && l.x0 < out.cl.x1 + S && l.x1 > out.cl.x0 - S && /1[4-9]\d\d/.test(l.t)); delete out.cl; if (yr && out.composer) { const m = yr.t.match(/(1[4-9]\d\d)\D+((?:1[4-9]|20)\d\d)/); if (m) out.composer += ` (${m[1]}–${m[2]})`; rest = rest.filter((l) => l !== yr); }
  const ar = rest.find((l) => right(l) && letters(l.t) >= 4 && /^\p{Lu}/u.test(l.t)); if (ar && !out.arranger && out.composer && /arr|satz|bearb/i.test(ar.t)) { out.arranger = ar.t; rest = rest.filter((l) => l !== ar); }
  // left: the poet (a name), if the title stands in the middle; other small lines near the title: subtitle
  const isName = (t) => /^(\p{Lu}[\p{L}.'-]*\s+){1,3}\p{Lu}[\p{L}'-]+$/u.test(name(t));
  if (ti && !out.lyricist) { const l = rest.find((q) => cx(q) < l0 + W * 0.33 && isName(q.t) && q.y > ti.y && Math.abs(cx(ti) - mid) < W * 0.2); if (l) { out.lyricist = l.t; rest = rest.filter((q) => q !== l); } }
  if (ti) { const u = rest.filter((l) => !right(l) && letters(l.t) >= 5 && l.c > 70 && Math.abs(l.y - ti.y) < S * 9).sort((a, b) => Math.abs(a.y - ti.y) - Math.abs(b.y - ti.y))[0]; if (u && !isTempo(u) && u.t !== ti.t) out.subtitle = u.t; }
  if (out.arranger) { out.composer = (out.composer ? out.composer + ', ' : '') + (/arr|satz|bearb/i.test(out.arranger) ? out.arranger : 'Arr.: ' + out.arranger); }
  void first;
}
// do these words belong to the notes of this staff? Every syllable stands under a note of its own, ordinary text does not care about them.
// 1: all of them stand exactly under the notes, 0: no better than anywhere
export function fits(w, s, S) {
  const N = []; for (const x of s.H.map((h) => h.x).sort((a, b) => a - b)) if (!N.length || x - N[N.length - 1] > S * 0.9) N.push(x);
  if (!w.length || !N.length) return 0;
  const M = 1.6, cost = (q, x) => Math.min(M, Math.abs(q.x - x) / S, Math.abs(q.x0 + S * 0.6 - x) / S + 0.2); // a word without a note costs the most
  let a = new Float64Array(N.length + 1);
  for (const q of w) { const b = new Float64Array(N.length + 1); b[0] = a[0] + M; for (let j = 1; j <= N.length; j++) b[j] = Math.min(b[j - 1], a[j] + M, a[j - 1] + cost(q, N[j - 1])); a = b; }
  return 1 - a[N.length] / (w.length * M);
}
// the words of a page; page 1 also has title, names … Everything in pixels of res.img
export async function readTexts(res, { first = true, onProgress = null } = {}) {
  const full = res.full, out = { names: {}, marks: [], lyr: [] };
  if (!full || !res.staves.length) return out;
  const k = res.img.w / full.w, S0 = res.S, S = S0 / k, z = Math.max(1, Math.min(2.6, 22 / S)), P = onProgress || (() => {});
  const scale = (ws) => ws.map((q) => ({ ...q, x0: q.x0 * k, x1: q.x1 * k, y0: q.y0 * k, y1: q.y1 * k, sy: q.sy.map((s) => ({ t: s.t, x0: s.x0 * k, x1: s.x1 * k, h: s.h * k })) }));
  const st = res.staves, sy0 = res.systems[0].staves.map((i) => st[i]), yT = Math.min(...sy0.map((s) => Math.min(...s.pts.map((p) => p.t)))) / k;
  P(0.05);
  // the whole page without the staves: words for the players, lyrics, the copyright line
  const wipe = (g, x0, y0) => st.forEach((s) => { const p = s.pts.map((q) => ({ x: q.x / k - x0, t: q.t / k - y0 - S * 0.2, b: q.b / k - y0 + S * 0.2 })); g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(q.x, q.t) : g.moveTo(q.x, q.t))); [...p].reverse().forEach((q) => g.lineTo(q.x, q.b)); g.fill(); });
  const lf = Math.min(...sy0.map((s) => s.left)) / k, a0 = sy0[0], e0 = sy0[sy0.length - 1];
  let part = 0; const step = (p) => { P(0.05 + 0.09 * ++part); return p; };
  const above = signsAbove(full, res, k, S, z).then(step, (e) => { console.warn('Taktzahlen:', e); return {}; });
  const [A, T, B0, N0] = await Promise.all([
    words(cut(full, Math.min(...st.map((s) => s.left)) / k - S, yT - S * 7, full.w, full.h, z, wipe), 11),
    ...(first ? [words(cut(full, 0, 0, full.w, yT - S * 0.6, z), 3),
      // the line right above the first staff (tempo) once more, the big title next to it disturbs
      words(cut(full, 0, yT - S * 6, full.w * 0.75, yT - S * 0.4, z * 1.2), 11),
      words(cut(full, 0, a0.pts[0].t / k - S * 2, lf - S * 0.5, e0.pts[0].b / k + S * 2, z), 11)] : []),
  ].map((p) => p.then(scale).then(step)));
  if (first) {
    const B = B0.filter((q) => q.y0 > (yT - S * 5.6) * k);
    for (const q of [...A, ...B]) if (q.c > 70 && q.y1 < yT * k && !T.some((o) => o.c > 40 && o.x0 < q.x1 && o.x1 > q.x0 && o.y0 < q.y1 && o.y1 > q.y0)) T.push(q);
    // numbers after "=": the metronome mark
    const near = T.filter((q) => q.y1 > (yT - S * 7) * k), eq = near.map((q) => q.t).join(' ').match(/=\s*(?:ca\.?\s*)?(\d{2,3})\b/);
    heading(rows(T.filter((q) => q.c > 40 && !/^[^\p{L}\p{N}©/&–-]+$/u.test(q.t)), S0), res, S0, out);
    if (eq && +eq[1] >= 30 && +eq[1] <= 240) out.bpm = +eq[1];
    // names in front of the first system
    const N = N0.filter((q) => q.c > 45 && /[\p{L}|]/u.test(q.t));
    const L = []; for (const q of N) { const y = (q.y0 + q.y1) / 2; const idx = res.systems[0].staves; let b = null, bd = S0 * 3.2; idx.forEach((i) => { const m = (st[i].pts[0].t + st[i].pts[0].b) / 2, d = Math.abs(m - y); if (d < bd) { bd = d; b = i; } }); if (b == null) b = 'brace'; (L[b] || (L[b] = [])).push(q); }
    for (const i of Object.keys(L)) {
      const g = L[i].sort((p, q) => (Math.abs(p.y0 - q.y0) < S0 ? p.x0 - q.x0 : p.y0 - q.y0)).map((q) => q.t);
      let t = g.join(' ').replace(/(?<=\p{L}\s)[|l1!](?=\s|$)/gu, 'I').replace(/(?<=\p{L}\s)(ll|Il|lI|\|\||1l|l1|I1|1I|N|H|U)(?=\s|$)/gu, 'II').replace(/[|\[\]{}_~“”"]/g, '').replace(/\s{2,}/g, ' ').trim();
      if (letters(t) >= 1 && t.length <= 28 && (letters(t) >= 2 || /^[SATB]\.?$/.test(t))) out.names[i] = t;
    }
    // "Basso I I": one stroke too many, or a II torn apart – the other names tell
    for (const i of Object.keys(out.names)) { const m = /^(.*\p{L}) I I$/u.exec(out.names[i]); if (m) out.names[i] = m[1] + (Object.values(out.names).includes(m[1] + ' II') ? ' I' : ' II'); }
  }
  const used = new Set();
  for (const q of A) { const w = q.c > 20 && known(q.t); if (w) { used.add(q); out.marks.push({ x: q.x0, y: (q.y0 + q.y1) / 2, t: w }); } }
  const last = Math.max(...st.map((s) => s.bottom)), foot = rows(A.filter((q) => q.y0 > last + S0 * 2 && q.c > 50), S0);
  if (first) { const c = foot.find((l) => /©|copyright/i.test(l.t)); if (c) { const i = c.t.search(/©|copyright/i); out.copyright = c.t.slice(i).replace(/^[©\s]+/, '© ').slice(0, 120); }
    // editor, publisher, duration …
    const more = foot.filter((l) => l !== c && l.c > 60 && letters(l.t) >= 5 && /herausgeber|hrsg|herausgegeben|edited|editor|dauer|duration|durée|min\.|verlag|edition|publish|rechte|rights|droits/i.test(l.t)).map((l) => l.t.slice(0, 100)); if (more.length) out.copyright = [out.copyright, ...more].filter(Boolean).join(' · ').slice(0, 320); }
  // chord names above the singing line (lead sheets): only when most of what stands there are chords
  const CHD = /^[A-H](#|b|♯|♭|is|es|s)?(maj|min|dim|aug|sus|add|m|M|°|ø|\+|-)?(7|9|6|11|13|5|4|2|maj7|sus4|sus2|7sus4)?(\/[A-H](#|b|♯|♭)?)?$/;
  { const T = A.filter((q) => !used.has(q) && q.c > 35 && res.systems.some((sy) => { const s = st[sy.staves[0]], x = (q.x0 + q.x1) / 2, y = (q.y0 + q.y1) / 2, d = s.topAt(x) - y; return x > s.left && x < s.right && d > S0 * 0.8 && d < S0 * 7; })), ch = T.filter((q) => CHD.test(q.t)); if (ch.length >= 4 && ch.length > T.length * 0.55) out.chords = ch.map((q) => ({ x: q.x0, y: (q.y0 + q.y1) / 2, t: q.t.replace('♯', '#').replace('♭', 'b') })); }
  Object.assign(out, await above); P(0.5);
  // lyrics: rows of words below a staff, at about the same distance everywhere on the page
  const at = []; // {i, d}
  res.systems.forEach((sy) => sy.staves.forEach((i, j) => {
    const s = st[i];
    const big = A.filter((q) => !used.has(q) && letters(q.t) >= 2 && q.c > 60 && (() => { const x = (q.x0 + q.x1) / 2, y = (q.y0 + q.y1) / 2; return x > s.left && x < s.right + S0 * 2 && y > s.botAt(x) + S0 * 0.6 && y < Math.min(s.botAt(x) + S0 * 14, ...st.filter((t) => t !== s && t.topAt(x) > s.botAt(x)).map((t) => t.topAt(x) - S0 * 0.4)); })())
      .map((q) => ((q.y0 + q.y1) / 2 - s.botAt((q.x0 + q.x1) / 2)) / S0).sort((a, b) => a - b);
    let c = null; for (const d of big) { if (c && d - c.d < 0.75) { c.n++; c.v.push(d); c.d = c.v[c.v.length >> 1]; } else { c = { i, j, d, n: 1, v: [d] }; at.push(c); } }
  }));
  // often only one voice of several has words: compared with the notes of the same place in every system
  const onsets = (s) => { let n = 0, l = -1e9; for (const x of s.H.map((h) => h.x).sort((a, b) => a - b)) if (x - l > S0) { n++; l = x; } return n; };
  // in an unusual place, only here and there: read as well, then the notes decide
  const good = at.filter((c) => {
    const sib = at.filter((o) => o.j === c.j && Math.abs(o.d - c.d) < 1.6), n = sib.reduce((a, o) => a + o.n, 0), N = [...new Set(sib.map((o) => o.i))].reduce((a, i) => a + onsets(st[i]), 0);
    return n >= 4 && n > N * 0.16 && (c.n >= 3 || sib.some((o) => o !== c && o.n >= 4));
  });
  const ok = [...good, ...at.filter((c) => !good.includes(c) && c.n >= 2)];
  // a stray word a little higher or lower belongs to the row, it is no row of its own
  for (const c of [...ok].sort((a, b) => a.n - b.n)) { const o = ok.find((q) => q !== c && q.i === c.i && Math.abs(q.d - c.d) < 1.35 && (q.n > c.n * 2.2 || Math.abs(q.d - c.d) < 1.05)); if (o) ok.splice(ok.indexOf(c), 1); }
  // a footer or a remark is no verse: with several sung lines on the page the distance comes up more than once
  if (new Set(good.map((c) => c.i)).size >= 4) for (const c of [...good]) if (!good.some((o) => o.i !== c.i && Math.abs(o.d - c.d) < 0.9)) good.splice(good.indexOf(c), 1);
  if (ok.length) {
    let done = 0; const verse = {};
    // two rows closer together than lines of text can be: probably one, whose words were seen at different heights. Read once more in the middle
    for (const c of [...ok]) { const o = ok.find((q) => q.i === c.i && !q.of && q.d > c.d && q.d - c.d < 1.7); if (o && !c.of) ok.push({ ...c, d: (c.d * c.n + o.d * o.n) / (c.n + o.n), n: c.n + o.n, of: [c, o] }); }
    const read = await Promise.all(ok.map(async (c, no) => { for (let i = 0; i <= no; i++) await breath(); // every row on its own, bigger: far fewer slips
      const s = st[c.i], gap = Math.min(...ok.filter((o) => o.i === c.i && o !== c && !o.of && !(c.of && c.of.includes(o))).map((o) => Math.abs(o.d - c.d)), 9);
      const R = lyricRow(full, s, st, k, c.d, Math.min(1.45, gap * 0.62), S, Math.max(z, Math.min(3.4, 36 / S)));
      const w = R ? (await lyricWords(R)).filter((q) => q.x > s.left + S0 * 2.4) : [];
      P(0.5 + (0.4 * ++done) / ok.length);
      return { c, w };
    }));
    const own = new Set(read.filter((q) => good.includes(q.c) && q.w.length >= 3 && fits(q.w, st[q.c.i], S0) >= 0.45).map((q) => q.c.i));
    const sure = (w, i) => (w.length ? (w.reduce((a, q) => a + q.c, 0) / w.length) * fits(w, st[i], S0) : 0), lost = new Set();
    for (const m of read) if (m.c.of) { const two = read.filter((q) => m.c.of.includes(q.c)); if (sure(m.w, m.c.i) > Math.max(...two.map((q) => sure(q.w, q.c.i)))) { two.forEach((q) => lost.add(q)); if (two.some((q) => good.includes(q.c))) good.push(m.c); } else lost.add(m); }
    for (const { c, w } of read.filter((q) => !lost.has(q)).sort((a, b) => a.c.i - b.c.i || a.c.d - b.c.d)) {
      const sy = res.systems.find((q) => q.staves.includes(c.i)).staves, f = fits(w, st[c.i], S0), lo = sy[sy.indexOf(c.i) + 1], fl = lo != null && !own.has(lo) ? fits(w, st[lo], S0) : 0;
      if (w.length && /^\d/.test(w[0].t)) w.shift();
      if (!(w.length >= 3 || (w.length && c.n >= 2))) continue;
      if (!good.includes(c) && w.filter((q) => letters(q.t) < 2).length > w.length * 0.4) continue; // stray letters
      const need = good.includes(c) ? (w.length > 2 ? 0.4 : 0.35) : w.length > 3 ? 0.65 : 2; let i = c.i, d = c.d;
      if (fl > Math.max(f + 0.3, 0.7)) { const a = st[i], b = st[lo], x = (a.left + a.right) / 2; d = (a.botAt(x) - b.botAt(x)) / S0 + d; i = lo; } // stands above the notes it belongs to
      else if (f < need) continue;
      // the same line found twice, a little higher and lower
      const twin = out.lyr.find((l) => l.staff === i && Math.abs(l.d - d) < 2.2 && w.filter((q) => l.w.some((o) => Math.abs(o.x - q.x) < S0 && o.t === q.t)).length > Math.min(w.length, l.w.length) * 0.45);
      const near = !twin && out.lyr.find((l) => l.staff === i && Math.abs(l.d - d) < 1.7 && w.filter((q) => l.w.some((o) => Math.abs(o.x - q.x) < S0)).length > w.length * 0.5);
      if (near) { const a = sure(near.w, i), b = sure(w, i); if (b < a * 0.8) continue; if (a < b * 0.8) { Object.assign(near, { d, w }); continue; } }
      if (twin) { if (sure(w, i) > sure(twin.w, i)) Object.assign(twin, { d, w }); continue; }
      out.lyr.push({ staff: i, d, verse: (verse[i] = (verse[i] || 0) + 1), w });
    }
  }
  P(0.9);
  // small italic words (cresc., dim., Solo) once more, line by line and bigger
  if (st.length <= 40) await Promise.all(st.map(async (s, i) => {
    const x0 = Math.max(0, Math.round(s.left / k)), x1 = Math.min(full.w, Math.round(s.right / k + S)), w = x1 - x0, H = Math.ceil(S * 5.2); if (w < 60) return;
    const strip = new Uint8ClampedArray(w * H).fill(255), low = S * 0.45;
    for (let x = 0; x < w; x++) { const c = s.topAt((x + x0) * k) / k - low - H; for (let y = 0; y < H; y++) { const Y = c + y, j = Math.floor(Y), f = Y - j; if (j >= 0 && j < full.h - 1) strip[y * w + x] = full.gray[j * full.w + x + x0] * (1 - f) + full.gray[(j + 1) * full.w + x + x0] * f; } }
    const rows = out.lyr.filter((l) => l.d != null && (l.staff === i - 1 || (l.staff === i && l.d < 0)));
    for (const b of blobs(strip, w, H, S)) {
      const x = (b.x0 + x0) * k, xm = x + ((b.x1 - b.x0) * k) / 2, y = s.topAt(xm) - (low + H - (b.y0 + b.y1) / 2) * k;
      if (rows.some((l) => Math.abs(st[l.staff].botAt(xm) + l.d * S0 - y) < S0 * 0.75 && l.w.some((q) => q.x0 < x + (b.x1 - b.x0) * k && q.x1 > x && !/^\p{L}{1,3}[eo]?sc\.?$/iu.test(q.t || '')))) continue;
      const m = Math.round(S * 0.5), W = b.x1 - b.x0 + 1 + 2 * m, B = b.y1 - b.y0 + 1 + 2 * m, one = new Uint8ClampedArray(W * B).fill(255);
      for (let yy = b.y0; yy <= b.y1; yy++) for (let xx = b.x0; xx <= b.x1; xx++) one[(yy - b.y0 + m) * W + xx - b.x0 + m] = strip[yy * w + xx];
      let t = null; const wd = (b.x1 - b.x0) / S;
      // a second look in another size for what is as long as "cresc."
      for (const z of wd > 2.4 && wd < 6 ? [32, 46, 24] : [32]) { const q = (await words(cut({ gray: one, w: W, h: B }, 0, 0, W, B, Math.max(1, Math.min(4.5, z / S))), z === 32 ? 7 : 8)).sort((a, c) => c.c - a.c)[0]; t = q && (q.c > 20 || /^cresc/i.test(q.t)) && known(q.t); if (t || (q && q.c > 70)) break; }
      if (t && !out.marks.some((o) => o.t === t && Math.abs(o.x - x) < S0 * 4 && Math.abs(o.y - y) < S0 * 3)) out.marks.push({ x, y, t });
    }
  }));
  P(1);
  return out;
}
