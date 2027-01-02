// Text on a sheet of music: title, composer, lyricist, names of the voices, tempo words and "cresc." & co.
// Tesseract (vendor/tesseract, runs on the device) reads the words; where they stand says what they are.
import { labelOf } from './omrklavier.js';
import { kindOf, tuneOf } from './omrpartitur.js';
import { KIND, bare as unquote, partTitle } from './omrteile.js';
import { handheld, breath, patience } from './omrcore.js';
import { syllables } from './omrsilben.js';
import { gentle } from './omrnet.js';
import { person, people } from './meta.js';
import { jumps } from './omrsprung.js';
import { flatten, songsOf, credit, strokes, verse, alike, paragraphs, IMPRINT } from './omrblock.js';
const BASE = new URL('../vendor/tesseract/', import.meta.url).href;
// several readers side by side: the rows of a page do not depend on each other
const most = () => (gentle.on ? 1 : handheld ? ((navigator.deviceMemory || 4) >= 8 && navigator.hardwareConcurrency >= 6 ? 2 : 1) : Math.max(1, Math.min((navigator.hardwareConcurrency || 2) - 1, (navigator.deviceMemory || 8) < 4 ? 1 : (navigator.deviceMemory || 8) < 8 || navigator.hardwareConcurrency < 8 ? 3 : navigator.hardwareConcurrency < 12 ? 4 : 5)));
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
function* cutting(full, x0, y0, x1, y1, k, wipe = null) {
  x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(full.w, Math.ceil(x1)); y1 = Math.min(full.h, Math.ceil(y1));
  const w = x1 - x0, h = y1 - y0; if (w < 12 || h < 8) return null;
  // paper brightness per block of 32 pixels
  const B = 32, bw = Math.ceil(w / B), bh = Math.ceil(h / B), bg = new Float32Array(bw * bh);
  for (let j = 0; j < bh; j++, yield) for (let i = 0; i < bw; i++) { const v = []; for (let y = j * B; y < Math.min(h, j * B + B); y += 3) for (let x = i * B; x < Math.min(w, i * B + B); x += 3) v.push(full.gray[(y0 + y) * full.w + x0 + x]); v.sort((a, b) => a - b); bg[j * bw + i] = v[Math.floor(v.length * 0.8)] || 255; }
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }), D = g.createImageData(w, h), d = D.data;
  const dark = []; for (let i = 0; i < 4000; i++) { const x = (i * 7919) % w, y = (i * 104729) % h; dark.push(full.gray[(y0 + y) * full.w + x0 + x] / bg[Math.floor(y / B) * bw + Math.floor(x / B)]); } dark.sort((a, b) => a - b);
  const lo = Math.min(0.55, dark[40]);
  for (let y = 0; y < h; y++, y % 32 || (yield)) for (let x = 0; x < w; x++) {
    const gx = Math.max(0, Math.min(bw - 1.001, x / B - 0.5)), gy = Math.max(0, Math.min(bh - 1.001, y / B - 0.5)), i = Math.floor(gx), j = Math.floor(gy), fx = gx - i, fy = gy - j, i2 = Math.min(bw - 1, i + 1), j2 = Math.min(bh - 1, j + 1);
    const p = (bg[j * bw + i] * (1 - fx) + bg[j * bw + i2] * fx) * (1 - fy) + (bg[j2 * bw + i] * (1 - fx) + bg[j2 * bw + i2] * fx) * fy;
    const v = Math.max(0, Math.min(1, (full.gray[(y0 + y) * full.w + x0 + x] / p - lo) / (0.93 - lo))) * 255, q = (y * w + x) * 4;
    d[q] = d[q + 1] = d[q + 2] = v; d[q + 3] = 255;
  }
  yield; g.putImageData(D, 0, 0); yield;
  if (wipe) { g.fillStyle = '#fff'; wipe(g, x0, y0); }
  const o = document.createElement('canvas'), m = 20; o.width = Math.round(w * k) + 2 * m; o.height = Math.round(h * k) + 2 * m;
  // read back later: on the graphics chip that would wait until the network is done with its tiles
  const q = o.getContext('2d', { willReadFrequently: true }); q.fillStyle = '#fff'; q.fillRect(0, 0, o.width, o.height); q.imageSmoothingQuality = 'high'; q.drawImage(c, m, m, w * k, h * k);
  o.back = (b) => ({ x0: (b.x0 - m) / k + x0, y0: (b.y0 - m) / k + y0, x1: (b.x1 - m) / k + x0, y1: (b.y1 - m) / k + y0 });
  return o;
}
const cut = (...a) => { const it = cutting(...a); for (;;) { const r = it.next(); if (r.done) return r.value; } };
// the same for large pieces, in steps of a moment: taps in between are answered
async function cutSoft(...a) { const it = cutting(...a); let t = performance.now(); for (;;) { const r = it.next(); if (r.done) return r.value; if (performance.now() - t > 30) { await breath(); t = performance.now(); } } }
export async function words(canvas0, psm, list = '', wait = 60) {
  const canvas = await canvas0;   if (!canvas) return [];
  const m = await take(); let r;
  try {
    const w = await patience(m.w, 90, 'Texterkennung');
    r = await patience((async () => { await w.setParameters({ tessedit_pageseg_mode: String(psm), user_defined_dpi: '300', tessedit_char_whitelist: list }); return w.recognize(canvas, {}, { blocks: true, text: false }); })(), wait, 'Texterkennung');
  } catch (e) { // this reader is gone: the next one starts afresh
    team = team.filter((q) => q !== m); m.w.then((w) => w.terminate()).catch(() => {}); m.busy = false; if (queue.length) { const q = queue.shift(); take().then(q); } throw e;
  }
  give(m); canvas.width = canvas.height = 0;
  const out = []; let ln = 0;
  (r.data.blocks || []).forEach((b, bi) => b.paragraphs.forEach((p) => p.lines.forEach((l, li) => (ln++, l.words.forEach((q) => out.push({ t: q.text.trim(), c: q.confidence, ...canvas.back(q.bbox), line: bi * 100 + li, ln, lh: (l.bbox.y1 - l.bbox.y0), sy: (q.symbols || []).map((s) => { const b = canvas.back(s.bbox); return { t: s.text, x0: b.x0, x1: b.x1, h: b.y1 - b.y0 }; }) }))))));
  rest();
  return out.filter((q) => q.t);
}

// bar lines drawn through the text (choir with a piano, two staves with a brace) would take the letters they touch with them
function unline(g, w, h, S) {
  const v = []; for (let i = 0; i < g.length; i += 7) v.push(g[i]); v.sort((a, b) => a - b); const paper = v[Math.floor(v.length * 0.8)], ink = v[Math.floor(v.length * 0.004)], T = paper - (paper - ink) * 0.4; if (paper - ink < 40) return;
  // a stroke is darker than the paper beside it on both sides; a shadow on a photo is not, there the letters would be lost
  const mid = (x) => { const c = []; for (let y = 0; y < h; y++) c.push(g[y * w + Math.max(0, Math.min(w - 1, x))]); return c.sort((a, b) => a - b)[h >> 1]; }, stroke = (a, b) => { let m = 255; for (let x = a; x <= b; x++) m = Math.min(m, mid(x)); const d = Math.max(2, Math.round(S * 0.25)); return Math.min(Math.max(mid(a - d), mid(a - 2 * d)), Math.max(mid(b + d), mid(b + 2 * d))) - m > (paper - ink) * 0.25; };
  const on = new Uint8Array(w); for (let x = 1; x < w - 1; x++) { let n = 0; for (let y = 0; y < h; y++) if (Math.min(g[y * w + x - 1], g[y * w + x], g[y * w + x + 1]) < T) n++; on[x] = n >= h * 0.96 ? 1 : 0; }
  for (let a = 0; a < w; a++) {
    if (!on[a]) continue; let b = a; while (b + 1 < w && on[b + 1]) b++;
    if (b - a <= S * 0.55 && stroke(a, b)) { const l = Math.max(0, a - 1), r = Math.min(w - 1, b + 1); for (let y = 0; y < h; y++) { const p = g[y * w + l], q = g[y * w + r]; for (let x = l + 1; x < r; x++) g[y * w + x] = Math.max(p, q); } } // a stroke that goes on at both sides belongs to a letter
    a = b;
  }
}
// ----- one row of lyrics: syllables and hyphens are found in the picture itself, then read -----
// the row is straightened along its staff; other things (stems, slurs, staff lines) are left out
function* rowing(full, s, staves, k, d, half, S, z, again = false) {
  const x0 = Math.max(0, Math.round(s.left / k - S)), x1 = Math.min(full.w, Math.round(s.right / k + S * 2.5)), w = x1 - x0, H = Math.ceil(half * S * 2) + 2;
  if (w < 40) return null;
  const strip = new Uint8ClampedArray(w * H), yc = new Float32Array(w);
  for (let x = 0; x < w; x++, x % 128 || (yield)) {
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
  yield; unline(strip, w, H, S); yield;
  const c = yield* cutting({ gray: strip, w, h: H }, 0, 0, w, H, z); if (!c) return null; yield;
  const W = c.width, h = c.height, g = c.getContext('2d', { willReadFrequently: true }), D = g.getImageData(0, 0, W, h), px = D.data, U = S * z, lab = new Int32Array(W * h), C = [];
  // faint print on a photo: the darkest strokes of the row become black
  const hist = new Uint32Array(256); for (let i = 0; i < W * h; i++) hist[px[i * 4]]++;
  let dk = 0; for (let a = 0; dk < 200 && (a += hist[dk]) < W * h * 0.006; dk++); if (dk > 215) return null;
  for (let i = 0; i < W * h; i++) px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = Math.max(0, Math.min(255, ((px[i * 4] - dk) * 255) / (248 - dk)));
  yield; const TH = 150;
  const st = new Int32Array(W * h);
  for (let i0 = 0; i0 < W * h; i0++) {
    if (!(i0 & 65535)) yield; if (lab[i0] || px[i0 * 4] > TH) continue;
    const id = C.length + 1, o = { x0: W, x1: 0, y0: h, y1: 0, n: 0 }; let n = 0; st[n++] = i0; lab[i0] = id;
    while (n) { const q = st[--n], x = q % W, y = (q - x) / W; o.n++; if (x < o.x0) o.x0 = x; if (x > o.x1) o.x1 = x; if (y < o.y0) o.y0 = y; if (y > o.y1) o.y1 = y; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const X = x + a, Y = y + b, r = Y * W + X; if (X >= 0 && Y >= 0 && X < W && Y < h && !lab[r] && px[r * 4] <= TH) { lab[r] = id; st[n++] = r; } } }
    C.push(o);
  }
  const mid = h / 2, m = 20;
  C.forEach((o) => { const cw = o.x1 - o.x0 + 1, ch = o.y1 - o.y0 + 1, cy = (o.y0 + o.y1) / 2; o.w = cw; o.h = ch; o.edge = o.y0 <= m + 1 || o.y1 >= h - m - 2; o.bad = o.n < U * U * 0.012 || ch > U * 2.9 || cw > U * 5 || (o.edge && Math.abs(cy - mid) > U * 0.75) || (cw > U * 1.5 && ch < U * 0.4) || (cw > U * 1.1 && ch < cw * 0.42 && ch < U * 0.75); });
  // where the small letters stand: hyphens lie in the middle of them
  const big = C.filter((o) => !o.bad && o.h > U * 0.6); if (big.length < 3) return null;
  const med = (l) => l.sort((a, b) => a - b)[l.length >> 1], base = med(big.map((o) => o.y1)), xh = med(big.map((o) => o.h));
  const off = (base - xh * 0.5 - mid) / U; if (!again && Math.abs(off) > 0.18) return yield* rowing(full, s, staves, k, d + off, half, S, z, true);
  C.forEach((o) => { if (o.bad) return; const cy = (o.y0 + o.y1) / 2; if (cy < base - U * 2.4 || o.y0 > base + U * 0.6) o.bad = true;
    // halves of the row above or below, a brace over two rows
    if ((o.y1 >= h - m - 2 && (o.y0 > base - xh * 0.5 || o.y1 > base + U * 0.8)) || (o.y0 <= m + 1 && o.y1 < base - xh * 0.35 && o.h > U * 0.3) || (o.edge && (o.h > xh * 2.1 || (o.h > xh * 1.7 && o.w < o.h * 0.5)))) o.bad = true; if (o.bad) return;
    o.hy = (o.h < U * 0.42 || (o.h < U * 0.52 && o.w > o.h * 1.25 && o.w > U * 0.45)) && o.w > U * 0.22 && o.w < U * 1.4 && o.w > o.h * 1.2 && cy < base - xh * 0.18 && cy > base - xh * 0.85 && !C.some((q) => q !== o && !q.bad && q.x0 < o.x1 - 1 && q.x1 > o.x0 + 1); });
  const keep = new Uint8Array(C.length + 1); C.forEach((o, i) => { if (!o.bad && !o.hy) keep[i + 1] = 1; });
  for (let i = 0; i < W * h; i++) if (lab[i] && !keep[lab[i]]) px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = 255;
  // grey edge around removed things
  yield; for (let y = 1; y < h - 1; y++, y % 16 || (yield)) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (!lab[i] && px[i * 4] < 250) { let near = false; for (let b = -1; b <= 1 && !near; b++) for (let a = -1; a <= 1; a++) if (keep[lab[i + b * W + a]]) { near = true; break; } if (!near) px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = 255; } }
  g.putImageData(D, 0, 0); yield;
  const T = C.filter((o) => !o.bad).sort((a, b) => a.x0 - b.x0), out = []; let cur = null;
  // from which gap on a new word begins: in widely set print (old engraving) the gaps between letters reach the usual limit, then it is the first empty stretch above them
  let lim = Math.max(U * 0.42, Math.min(U * 0.62, xh * 0.4));
  { const l = []; let e = -1, hy = false; for (const o of T) { if (o.hy) { hy = true; continue; } if (!hy && e > 0 && o.x0 > e) l.push(o.x0 - e); e = Math.max(e, o.x1); hy = false; }
    l.sort((p, q) => p - q); if (l.filter((v) => v > lim * 0.78 && v <= lim * 1.06).length > Math.max(4, l.length * 0.12)) { let a = lim * 0.95; for (const v of l) if (v > a) { if (v - a > U * 0.055) break; a = v; } const n = l.find((v) => v > a); if (a < U * 0.62) lim = Math.max(lim, Math.min(a + U * 0.05, n ? (a + n) / 2 : 1e9)); } }
  for (const o of T) {
    if (o.hy) { if (cur) cur.hy = true; else if (out.length) out[out.length - 1].hy = true; cur = null; continue; }
    if (cur && o.x0 - cur.x1 < lim) { cur.x1 = Math.max(cur.x1, o.x1); cur.n += o.n; cur.p.push(o); } else { cur = { x0: o.x0, x1: o.x1, n: o.n, hy: false, p: [o] }; out.push(cur); }
  }
  const back = (x) => ((x - m) / z + x0) * k;
  // the same letter several times in a row (uuuu, oooh, mmm): the reader makes nonsense of it, the shape of the signs tells it
  for (const q of out) { const L = q.p.filter((o) => o.h > xh * 0.4); q.k = L.length; if (q.p.length === 1 && L.length && L[0].h < xh * 1.3 && L[0].h > xh * 0.7) q.one = shapeOf(lab, W, L[0], C.indexOf(L[0]) + 1); if (L.length < 2) continue;
    const id = L.map((o) => C.indexOf(o) + 1), T = L.map((o, i) => shapeOf(lab, W, o, id[i])), size = (a, b) => Math.abs(a.h - b.h) <= b.h * 0.18 && Math.abs(a.y0 - b.y0) <= b.h * 0.25; q.sh = T;
    for (let i = 0; i < L.length; i++) {
      if (!T[i] || T[i] === 'n') continue; const like = (j) => (size(L[j], L[i]) && (T[j] === T[i] ? Math.abs(L[j].w - L[i].w) <= L[i].w * 0.25 : !T[j] && twins(lab, W, L[i], id[i], L[j], id[j])) ? 1 : !T[j] && size(L[j], L[i]) && Math.abs(L[j].w / L[i].w - 2.05) < 0.22 ? 2 : 0); // 2: two of them touch
      let a = i, b = i, n = 1, sure = 1; while (a > 0 && like(a - 1)) { a--; n += like(a); } while (b + 1 < L.length && like(b + 1)) { b++; n += like(b); if (T[b]) sure++; }
      if (n >= 3 && sure >= 2) (q.runs = q.runs || []).push({ x0: L[a].x0, x1: L[b].x1, t: T[i].repeat(n) }); i = b;
    }
  }
  return { c, U, base, d, xh, chunks: out.filter((q) => { // a single I, i or l is only a stroke
    const big = q.p.filter((o) => o.w < o.h * 0.42 && o.h > xh * 0.75 && o.h < xh * 1.9 && Math.abs(o.y1 - base) < U * 0.25 && o.y0 > m + 1); q.bar = big.map((o) => ({ x0: o.x0, x1: o.x1, dot: o.h < xh * 1.35 && C.some((d) => !d.bad && d !== o && d.y1 < o.y0 && d.h < o.h * 0.5 && d.x0 <= o.x1 && d.x1 >= o.x0) }));
    if (q.x1 - q.x0 > U * 0.18 && !(q.p.length <= 2 && big.length === 1 && q.x1 - q.x0 < U * 0.4)) return true; if (big.length !== 1 || q.p.length > 2) return false; q.thin = q.bar[0].dot ? 'i' : 'I'; return true;
  }), back };
}
// two signs of the same shape?
function twins(lab, W, a, ia, b, ib) {
  if (Math.abs(a.h - b.h) > a.h * 0.16 || Math.abs(a.w - b.w) > a.w * 0.2 || Math.abs(a.y0 - b.y0) > a.h * 0.25) return false; let same = 0, any = 0;
  for (let j = 0; j < 14; j++) for (let i = 0; i < 12; i++) { const p = lab[Math.round(a.y0 + ((a.h - 1) * j) / 13) * W + Math.round(a.x0 + ((a.w - 1) * i) / 11)] === ia, q = lab[Math.round(b.y0 + ((b.h - 1) * j) / 13) * W + Math.round(b.x0 + ((b.w - 1) * i) / 11)] === ib; if (p && q) same++; if (p || q) any++; }
  return same > any * 0.5;
}
// which vowel (or m, n) a sign is: by its holes and by where it is open
function shapeOf(lab, W, o, id) {
  const w = o.w + 2, h = o.h + 2, G = new Uint8Array(w * h), on = (x, y) => x > 0 && y > 0 && x < w - 1 && y < h - 1 && lab[(o.y0 + y - 1) * W + o.x0 + x - 1] === id;
  const fill = (s, v) => { const st = [s]; let n = 0, y = 0; G[s] = v; while (st.length) { const p = st.pop(), x = p % w, q = (p - x) / w; n++; y += q; for (const [X, Y] of [[x - 1, q], [x + 1, q], [x, q - 1], [x, q + 1]]) if (X >= 0 && Y >= 0 && X < w && Y < h && !G[Y * w + X] && !on(X, Y)) { G[Y * w + X] = v; st.push(Y * w + X); } } return { n, y: y / n / h }; };
  fill(0, 1); let hole = null; for (let p = 0; p < w * h; p++) if (!G[p] && !on(p % w, (p - (p % w)) / w)) { const q = fill(p, 2); if (q.n > o.w * o.h * 0.03 && (!hole || q.n > hole.n)) hole = q; }
  if (o.w > o.h * 1.9) return null;
  if (hole) return hole.n > o.w * o.h * 0.27 && Math.abs(hole.y - 0.5) < 0.09 ? 'o' : hole.y > 0.54 ? 'a' : hole.y < 0.46 ? 'e' : null;
  // strokes in the upper and in the lower part; how much of the outline is closed above and below
  const row = (f) => { let n = 0, was = false; const y = Math.round(1 + (o.h - 1) * f); for (let x = 1; x < w - 1; x++) { const q = on(x, y); if (q && !was) n++; was = q; } return n; }, ink = (a, b) => { let n = 0; for (let x = Math.round(o.w * 0.3); x < o.w * 0.7; x++) { let q = false; for (let y = Math.round(1 + o.h * a); y < 1 + o.h * b; y++) if (on(x + 1, y)) q = true; if (q) n++; } return n / (o.w * 0.4); };
  const mid = row(0.5), up = ink(0, 0.26), dn = ink(0.76, 1);
  if (mid === 3 && dn < 0.7) return 'm'; if (mid !== 2) return null; return dn > up + 0.25 ? 'u' : up > dn + 0.25 ? 'n' : null;
}
/** dark signs of a picture: { x0, x1, y0, y1, w, h, n } */
function signs(c, T = 120) {
  const W = c.width, h = c.height, px = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, h).data, lab = new Uint8Array(W * h), st = new Int32Array(W * h), C = [];
  for (let i0 = 0; i0 < W * h; i0++) {
    if (lab[i0] || px[i0 * 4] > T) continue; const o = { x0: W, x1: 0, y0: h, y1: 0, n: 0 }; let n = 0; st[n++] = i0; lab[i0] = 1;
    while (n) { const q = st[--n], x = q % W, y = (q - x) / W; o.n++; o.x0 = Math.min(o.x0, x); o.x1 = Math.max(o.x1, x); o.y0 = Math.min(o.y0, y); o.y1 = Math.max(o.y1, y); for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const X = x + a, Y = y + b, r = Y * W + X; if (X >= 0 && Y >= 0 && X < W && Y < h && !lab[r] && px[r * 4] <= T) { lab[r] = 1; st[n++] = r; } } }
    o.w = o.x1 - o.x0 + 1; o.h = o.y1 - o.y0 + 1; C.push(o);
  }
  return C;
}
// in steps of a moment, like cutSoft
async function lyricRow(...a) { const it = rowing(...a); let t = performance.now(); for (;;) { const r = it.next(); if (r.done) return r.value; if (performance.now() - t > 20) { await breath(); t = performance.now(); } } }
// ----- signs above a line: printed bar numbers, section letters and numbers (often in a box) -----
async function shortText(c, x0, y0, x1, y1, h, list, frame = 0) {
  const z = Math.min(3, 34 / h), m = 18, o = document.createElement('canvas'), w = x1 - x0 + 1, H = y1 - y0 + 1; o.width = Math.ceil(w * z) + 2 * m; o.height = Math.ceil(H * z) + 2 * m;
  const g = o.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, o.width, o.height); g.imageSmoothingQuality = 'high'; g.drawImage(c, x0, y0, w, H, m, m, w * z, H * z); void frame;
  o.back = (b) => b; const r = await words(o, 7, list); return { t: r.map((q) => q.t).join(''), c: r.length ? Math.min(...r.map((q) => q.c)) : 0 };
}
async function wordsIn(c, x0, y0, x1, y1, h) {
  const z = Math.min(3, 34 / h), m = 16, o = document.createElement('canvas'), w = x1 - x0 + 1, H = y1 - y0 + 1; o.width = Math.ceil(w * z) + 2 * m; o.height = Math.ceil(H * z) + 2 * m;
  const g = o.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, o.width, o.height); g.imageSmoothingQuality = 'high'; g.drawImage(c, x0, y0, w, H, m, m, w * z, H * z); o.back = (b) => b;
  const r = await words(o, 7); return r.length ? { t: r.map((q) => q.t).join(' ').trim(), c: r.reduce((a, q) => a + q.c, 0) / r.length } : null;
}
async function signsAbove(full, res, k, S, z0) {
  const out = { nums: [], reh: [], volt: [] }, st = res.staves, z = Math.max(0.8, Math.min(2.6, 20 / S));
  await Promise.all(res.systems.map(async (sy, si) => {
    for (let i = 0; i <= si; i++) await breath();
    const s = st[sy.staves[0]], x0 = Math.max(0, Math.round(s.left / k - S * 4.5)), x1 = Math.min(full.w, Math.round(s.right / k + S * 3)), w = x1 - x0, Rl = (res.rhythm || []).find((q) => q.sys === si && q.above === sy.staves[0]), lift = Rl ? Math.max(0, s.topAt((Rl.left + Rl.right) / 2) - Rl.y) / k + S * 0.4 : 0, H = Math.ceil(S * 9.5); // above a line for clapping
    if (w < 40) return;
    const strip = new Uint8ClampedArray(w * H).fill(255), others = st.filter((t) => t !== s);
    for (let x = 0; x < w; x++) {
      const X = (x + x0) * k, c = s.topAt(X) / k - lift, up = Math.max(0, ...others.filter((t) => t.botAt(X) / k < c).map((t) => t.botAt(X) / k + S * 0.4)); let mx = 0;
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
    const dg = free.filter((o) => o.h > U * 0.75 && o.h < U * 3.3 && o.w < Math.max(U * 1.7, o.h * 1.7) && o.x0 > L0 - U * 4.2 && o.x1 < L0 + U * 8 && o.y1 > h - m - U * 5.5).sort((a, b) => a.x0 - b.x0), G = [];
    for (const o of dg) { const g = G.find((q) => Math.abs(q.y1 - o.y1) < U * 0.35 && Math.abs(q.h - o.h) < U * 0.4 && o.x0 - q.x1 < U * 0.7); if (g) { g.x1 = o.x1; g.y0 = Math.min(g.y0, o.y0); g.y1 = Math.max(g.y1, o.y1); g.k += o.w > o.h * 1.1 ? 2 : 1; } else if (o.x1 < L0 + U * (o.w > o.h * 1.1 ? 6.5 : 5)) G.push({ x0: o.x0, x1: o.x1, y0: o.y0, y1: o.y1, h: o.h, k: o.w > o.h * 1.1 ? 2 : 1 }); } // two figures may touch, the second one may stand further in
    for (const g of G.filter((q) => q.k <= 3).sort((a, b) => b.y1 - a.y1).slice(0, 2)) { const r = await shortText(c, g.x0 - 2, g.y0 - 2, g.x1 + 2, g.y1 + 2, g.h, '0123456789'); if (/^\d{1,3}$/.test(r.t) && +r.t && r.t.length === g.k && r.c > 45) { out.nums.push({ sys: si, n: +r.t, ...(g.h > U * 2.3 ? { big: true } : {}) }); break; } }
    // brackets over the endings of a repeat: a long level line with a hook at its beginning and a figure under it
    { const flat = C.filter((o) => o.w > U * 5 && o.h < U * 4.5 && o.y0 > m + 2 && o.y1 < h - m).filter((o) => { let n = 0; for (let x = o.x0; x <= o.x1; x++) for (let y = o.y0; y < o.y0 + U * 0.55; y++) if (dark(x, y)) { n++; break; } return n > o.w * 0.93; }), hook = (o, x) => { let y = o.y0, gap = 0, end = y; for (; y < Math.min(h - m, o.y0 + U * 4) && gap < U * 0.3; y++) { let on = 0; for (let q = -2; q <= Math.round(U * 0.3); q++) if (dark(x + (x === o.x0 ? q : -q), y)) on = 1; if (on) { end = y; gap = 0; } else gap++; } return (end - o.y0) / U; };
      for (const o of flat.sort((a, b) => a.x0 - b.x0)) {
        if (hook(o, o.x0) < 0.9 || hook(o, o.x0) > 3.8) continue; const q = C.filter((p) => p !== o && p.x0 > o.x0 + 1 && p.x1 < o.x0 + U * 6 && p.y0 > o.y0 + U * 0.1 && p.y1 < o.y0 + U * 3.6 && p.h > U * 0.6 && p.h < U * 2.8 && p.w < U * 2).sort((a, b) => a.x0 - b.x0).slice(0, 4); if (!q.length) continue;
        const one = q.filter((p) => p.h > U * 0.8); // a 1 alone is only a stroke for the reader
        const r = one.length === 1 && one[0].w < one[0].h * 0.5 ? { t: '1', c: 90 } : await shortText(c, Math.min(...q.map((p) => p.x0)) - 2, Math.min(...q.map((p) => p.y0)) - 2, Math.max(...q.map((p) => p.x1)) + 2, Math.max(...q.map((p) => p.y1)) + 2, Math.max(...q.map((p) => p.h)), '123456789.,-'), t = r.t.replace(/[.\s]+$/, '').replace(/\./g, ','); if (/^[1-9]([,-][1-9])*$/.test(t) && r.c > 30) out.volt.push({ sys: si, x0: X(o.x0), x1: X(o.x1), n: t.replace(/^(\d)-(\d)$/, (_, a, b) => Array.from({ length: Math.max(1, b - a + 1) }, (_, i) => +a + i).join(',')), end: hook(o, o.x1) > 0.9 });
      } }
    // boxes, then big single letters standing alone
    for (const o of free) {
      if (o.x0 < L0 - U * 3) continue;
      const box = o.w > U * 1.5 && o.w < U * 18 && o.h > U * 1.6 && o.h < U * 4.6 && o.w > o.h * 0.6; let r = null;
      if (box) {
        let top = 0, bt = 0, le = 0, ri = 0; const e = Math.max(2, Math.round(U * 0.22));
        for (let x = o.x0; x <= o.x1; x++) { let a = 0, b = 0; for (let y = 0; y < e; y++) { if (dark(x, o.y0 + y)) a = 1; if (dark(x, o.y1 - y)) b = 1; } top += a; bt += b; }
        for (let y = o.y0; y <= o.y1; y++) { let a = 0, b = 0; for (let x = 0; x < e; x++) { if (dark(o.x0 + x, y)) a = 1; if (dark(o.x1 - x, y)) b = 1; } le += a; ri += b; }
        if (Math.min(top, bt) > o.w * 0.86 && Math.min(le, ri) > o.h * 0.86) { const q = C.filter((p) => p !== o && p.x0 > o.x0 && p.x1 < o.x1 && p.y0 > o.y0 && p.y1 < o.y1 && p.h > o.h * 0.25); if (q.length && q.length < 4) r = await shortText(c, Math.min(...q.map((p) => p.x0)) - 2, Math.min(...q.map((p) => p.y0)) - 2, Math.max(...q.map((p) => p.x1)) + 2, Math.max(...q.map((p) => p.y1)) + 2, Math.max(...q.map((p) => p.h)), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'); 
          // "11" read as "1": every sign for itself, a 1 is only a stroke
          if (r && q.length > 1 && /^\d{0,3}$/.test(r.t) && r.t.length !== q.length) { let t = ''; for (const p of q.sort((a, b) => a.x0 - b.x0)) { const u = p.w < p.h * 0.48 ? { t: '1', c: 80 } : await shortText(c, p.x0 - 2, p.y0 - 2, p.x1 + 2, p.y1 + 2, p.h, '0123456789'); if (!/^\d$/.test(u.t) || u.c < 40) { t = ''; break; } t += u.t; } if (t) r = { t, c: 75 }; }
          if (r) r.box = true;
          // a word in the box: "Chorus 1/2", "Bridge", "Coda"
          if ((!r || !/^([A-Z]{1,2}\d?|\d{1,3})$/.test(r.t) || r.c < 60) && q.length > 2) { const i = Math.round(U * 0.28), x0 = o.x0 + i, x1 = o.x1 - i, y0 = o.y0 + i, y1 = o.y1 - i; const w = await wordsIn(c, x0, y0, x1, y1, o.h * 0.6); if (w) r = { ...w, box: true, name: true }; } }
      } else if (o.h > U * 1.5 && o.h < U * 3.6 && o.w > U * 0.7 && o.w < U * 3.4 && o.y1 < h - m - U * 0.6 && !C.some((p) => p !== o && p.h > U * 0.4 && p.x0 < o.x1 + U * 1.3 && p.x1 > o.x0 - U * 1.3 && p.y0 < o.y1 && p.y1 > o.y0)) r = await shortText(c, o.x0 - 2, o.y0 - 2, o.x1 + 2, o.y1 + 2, o.h, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ');
      if (r && (r.name ? r.c > 45 && /^\p{L}[\p{L}’' .-]{2,}[\d /,.&+-]*$/u.test(r.t) && r.t.length < 24 : r.box ? /^([A-Z]{1,2}\d?|\d{1,3})$/.test(r.t) && r.c > 40 : /^[A-Z]$/.test(r.t) && r.c > 80)) out.reh.push({ sys: si, x: X((o.x0 + o.x1) / 2), x0: X(o.x0), t: r.t, box: !!r.box });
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
/** the name of a chord */
const CHD = /^[A-H](?:#|b|♯|♭|is|es|s)?(?:maj|min|dim|aug|sus|add|m|M|°|ø|\+|-)*(?:maj)?(?:13|11|6\/?9|9|7|6|5|4|2)?(?:maj7|7?sus[24]?|alt)?(?:\(?(?:[b#♭♯+-]|add|maj)?(?:13|11|9|7|6|5)\)?)*(?:\/[A-H](?:#|b|♯|♭)?)?$/;
// slips of the reader in them: "FI/A" for F7/A, "C13(69)" for C13(b9), "B♭7"
export const chordOf = (t) => { let q = t.replace(/♯/g, '#').replace(/♭/g, 'b').replace(/[’'`,;:.]+$/, '').replace(/^N\.?\s?C\.?$/i, 'N.C.'); if (q === 'N.C.' || CHD.test(q)) return q; q = q.replace(/^([A-H][b#]?m?)[IlT?](?=\/|$)/, '$17').replace(/\([6h](9|13)\)/, '(b$1)').replace(/\($/, ''); return CHD.test(q) ? q : ''; };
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
  R.chunks.forEach((q, i) => { if (!q.runs) return; // what the shapes say, with the letters read before and after it
    const S = A.w.filter((w) => at(A, (w.x0 + w.x1) / 2) === i).flatMap((w) => w.sy || []).sort((a, b) => a.x0 - b.x0), px = (x) => A.pos[i] + x - q.x0; let s = '', p = -1e9;
    for (const r of q.runs) { s += S.filter((y) => { const c = (y.x0 + y.x1) / 2; return c > p && c < px(r.x0); }).map((y) => y.t).join('') + r.t; p = px(r.x1); }
    s += S.filter((y) => (y.x0 + y.x1) / 2 > p).map((y) => y.t).join(''); q.same = true; t[i] = s; cf[i] = 90;
  });
  // I and l without serifs are read as a stroke or left out: they stand there as a sign of the height of a letter
  R.chunks.forEach((q, i) => {
    if (q.same) return; if (/^[oae]$/.test(q.one || '') && !letters(bare(t[i]))) { t[i] = q.one; cf[i] = 80; return; } if (q.thin) { if (!/^[Iil]$/.test(bare(t[i]))) { t[i] = q.thin; cf[i] = 85; } else if (q.thin === 'I') t[i] = 'I'; return; }
    if (!q.bar || !q.bar.length) return; const S = A.w.filter((w) => at(A, (w.x0 + w.x1) / 2) === i).flatMap((w) => w.sy || []).sort((a, b) => a.x0 - b.x0), first = q.bar[0], v = /^[aeiouyäöü]/i;
    if (/^[|\[\]!](?=\p{L})/u.test(t[i])) { t[i] = (v.test(t[i].slice(1)) || (i && R.chunks[i - 1].hy) ? 'l' : 'I') + t[i].slice(1); return; }
    t[i] = t[i].replace(/(\p{Ll})\|(?=\p{Ll}|$)/gu, '$1l'); if (first.x0 > q.x0 + 2 || !S.length || S.map((y) => y.t).join('') !== t[i] || first.dot) return;
    if (S[0].x0 > A.pos[i] + first.x1 - q.x0 - 1 && /^\p{Ll}/u.test(t[i])) t[i] = (v.test(t[i]) || (i && R.chunks[i - 1].hy) ? 'l' : 'I') + t[i];
  });
  t.forEach((x, i) => { t[i] = x.replace(/^I(['’])[IlL|1]{2}(?=$|[^\p{L}])/u, 'I$1ll'); });
  // inside a word stands no capital B: it is an ß
  t.forEach((x, i) => { t[i] = x.replace(/(\p{Ll})B(?=\p{Ll}|$)/gu, '$1ß'); if (i && R.chunks[i - 1].hy && /^B\p{Ll}/u.test(t[i])) t[i] = 'ß' + t[i].slice(1); });
  // a held vowel read as a mixture of letters that look like it
  R.chunks.forEach((q, i) => { if (q.same) return; const m = /^([uULWwJ]{3,}|[adA]{4,}|[0oOQ]{3,}|[mM]{3,})([,.!?-]*)$/.exec(t[i]); if (!m) return; const c = /[uU]/.test(m[1]) ? 'u' : /[mM]/.test(m[1]) ? 'm' : /a/i.test(m[1]) ? 'a' : /[0oO]/.test(m[1]) ? 'o' : ''; if (!c || !q.p.length) return; t[i] = (q.p[0].h > R.xh * 1.25 && c !== 'a' ? c.toUpperCase() : c) + c.repeat(m[1].length - 1) + m[2]; q.same = true; });
  // the whole words: a language knows them better than single syllables
  if (R.chunks.some((q) => q.hy)) {
    const B = await readRow(R, true);
    for (let i = 0; i < n; i++) {
      let e = i; while (e + 1 < n && R.chunks[e].hy) e++;
      if (e > i && !R.chunks.slice(i, e + 1).some((q) => q.same)) {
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
  // nobody sings a zero: "2. O seht"
  for (let i = 0; i < Math.min(2, n); i++) t[i] = t[i].replace(/^(\W*\d{1,2}\s*[.,)]\s*)?0([,!]?)$/, '$1O$2');
  // the number of the verse in front of the first word
  const no = /^\W*(\d{1,2})\s*[.,):]?\s*(?=$|\p{L})/u.exec(t[0] || ''), one = !no && /^[lIiJ|!]\s*[.,]/.exec(t[0] || ''); if (no || one) { t[0] = t[0].slice((no || one)[0].length); if (!letters(t[0])) t[0] = ''; }
  t.forEach((x, i) => { t[i] = x.replace(/^([oO])0$/, '$1'); if (/\p{Ll}:$/u.test(x) && cf[i] < 60 && /^\p{Ll}/u.test(t[i + 1] || '')) { t[i] = x.slice(0, -1); R.chunks[i].hy = true; } });
  R.chunks.forEach((q, i) => { if (q.k === 2 && q.sh && q.sh[1] === 'o' && /^[a-z]$/i.test(t[i]) && !/^[aeiouy]$/i.test(t[i])) t[i] += 'o'; }); // "t" where "to" is printed
  // a figure 1 inside a word is an l ("1ie-ge", "Fü1-1e")
  t.forEach((x, i) => { t[i] = x.replace(/^1(?=\p{Ll})/u, 'l').replace(/(\p{Ll})1(?=\p{Ll}|\W*$)/gu, '$1l'); });
  // "hat !" with some space before the sign, in a German line: no word I there
  if (/[äöüß]|\b(und|der|die|das|ich)\b/.test(t.join(' '))) for (let i = 1; i < n; i++) if (/^[I|]$/.test(t[i]) && !R.chunks[i - 1].hy && letters(t[i - 1]) && R.chunks[i].x0 - R.chunks[i - 1].x1 < R.U) { t[i] = ''; t[i - 1] = t[i - 1].replace(/[.,;:!]*$/, '!'); }
  const res = R.chunks.flatMap((q, i) => { // "kommt,las-": two words, the gap after the comma was too narrow
    const x0 = R.back(q.x0), x1 = R.back(q.x1), m = /^(\p{L}{2,}[,;.!?])(\p{L}{2,}\W*)$/u.exec(bare(t[i])), one = (t, a, b, hy) => ({ t, x: (a + b) / 2, x0: a, x1: b, hy, c: cf[i] }); if (!m) return [one(bare(t[i]), x0, x1, q.hy)];
    const u = (x1 - x0) / (m[1].length + m[2].length + 0.4), c = x0 + u * m[1].length; return [one(m[1], x0, c, false), one(m[2], c + u * 0.4, x1, q.hy)];
  }).filter((q) => letters(q.t));
  if (no && +no[1] > 0) res.no = +no[1]; else if (one) res.no = -1; // -1: probably a 1, if the other lines have numbers
  return res;
}

// two readings of one printed row, one of them cut off at the top or bottom: the letters under the same notes are much alike
export function sameRow(a, b, S) {
  let n = 0, s = 0; for (const q of a) { const o = b.reduce((m, r) => (Math.abs(r.x - q.x) < (m ? Math.abs(m.x - q.x) : S * 1.2) ? r : m), null); if (!o) continue; const p = norm(q.t), r = norm(o.t), l = Math.max(p.length, r.length); if (!l) continue; n += l; s += l - dist(p, r); }
  return n > 11 && n > Math.min(...[a, b].map((l) => l.reduce((t, q) => t + letters(q.t), 0))) * 0.6 && s > n * 0.42;
}
const letters = (t) => (t.match(/\p{L}/gu) || []).length;
const TEMPO = /^(sehr|molto|poco|non|un|ziemlich|etwas|nicht|zu|grave|largo|larghetto|lento|adagio|andante|andantino|moderato|moderately|allegretto|allegro|vivace|vivo|presto|prestissimo|maestoso|langsam|schnell|rasch|mäßig|mässig|massig|bewegt|ruhig|feierlich|lebhaft|frisch|innig|zart|getragen|fließend|sostenuto|cantabile|con|moto|ma|assai|e|und|troppo|quasi|tempo|marcia|di|mit|swing|slow|fast|medium|ballad|sanft|leicht|kräftig|gehend|zügig|assai|giusto|comodo|espressivo|dolce)$/i;
// "Adagio(♩" is read as one word
const pure = (t) => t.split(/[(=]/)[0].replace(/[^\p{L}]/gu, '');
/** the small note in front of "= 80": 1 = quarter, 0.5 = eighth (a flag to the right of its stem), 2 = half (hollow) */
function noteUnit(c) {
  const w = c.width, h = c.height, D = c.getContext('2d').getImageData(0, 0, w, h).data, gray = new Uint8Array(w * h); for (let i = 0; i < gray.length; i++) gray[i] = D[i * 4];
  let lo = 255, hi = 0; for (const v of gray) { if (v < lo) lo = v; if (v > hi) hi = v; } const ink = (x, y) => gray[y * w + x] < (lo + hi) / 2, col = []; for (let x = 0; x < w; x++) { let n = 0, a = h, b = -1; for (let y = 0; y < h; y++) if (ink(x, y)) { n++; if (y < a) a = y; b = y; } col.push([n, a, b]); }
  const seg = []; let s = -1; for (let x = 0; x <= w; x++) { const on = x < w && col[x][0] > 0; if (on && s < 0) s = x; if (!on && s >= 0) { const c = col.slice(s, x); seg.push({ x0: s, x1: x, a: Math.min(...c.map((q) => q[1])), b: Math.max(...c.map((q) => q[2])) }); s = -1; } }
  // the equals sign: two flat strokes above each other
  const flat = (q) => { const W = q.x1 - q.x0, H = q.b - q.a + 1; if (W < 3 || H > W * 1.6 || H < W * 0.2) return false; let two = 0; for (let x = q.x0; x < q.x1; x++) { let r = 0, was = false; for (let y = q.a; y <= q.b; y++) { const v = ink(x, y); if (v && !was) r++; was = v; } if (r === 2) two++; } return two > W * 0.75; };
  const e = seg.findIndex((q, i) => i > 0 && flat(q)); if (e < 1) return 1; const n = seg[e - 1], W = n.x1 - n.x0, H = n.b - n.a + 1; if (H < W * 1.1 || W < 4) return 1;
  let st = n.x0, best = 0; for (let x = n.x0; x < n.x1; x++) { let r = 0, m = 0; for (let y = n.a; y <= n.b; y++) { r = ink(x, y) ? r + 1 : 0; if (r > m) m = r; } if (m >= best) { best = m; st = x; } } if (best < H * 0.6) return 1;
  let right = 0; for (let x = st + 2; x < n.x1; x++) if (col[x][0]) right++; if (right > (st - n.x0) * 0.3) return 0.5;
  const y = Math.round(n.b - (st - n.x0) * 0.35), m = Math.round((n.x0 + st) / 2); let full = 0, all = 0; for (let x = m - 1; x <= m + 1; x++) for (let t = y - 1; t <= y + 1; t++) { all++; if (t >= 0 && t < h && ink(x, t)) full++; } return full < all * 0.3 ? 2 : 1;
}
const MAIN = /^(grave|largo|larghetto|lento|adagio|andante|andantino|moderato|moderately|allegretto|allegro|vivace|vivo|presto|prestissimo|maestoso|langsam|schnell|rasch|mäßig|mässig|bewegt|ruhig|feierlich|lebhaft|frisch|getragen|fließend|slow|swing|zügig|gehend)$/i;
const BPM = { grave: 44, largo: 50, larghetto: 62, lento: 54, adagio: 66, andante: 80, andantino: 84, moderato: 100, moderately: 100, allegretto: 112, allegro: 132, vivace: 150, vivo: 150, presto: 176, prestissimo: 196, maestoso: 84, langsam: 60, schnell: 140, rasch: 132, mäßig: 96, mässig: 96, bewegt: 116, ruhig: 72, feierlich: 72, lebhaft: 132, frisch: 124, getragen: 66, fließend: 92, slow: 66, swing: 130, zügig: 120, gehend: 80 };
// words with a meaning for the players; OCR slips of one letter are forgiven
const WORDS = ['cresc.', 'crescendo', 'decresc.', 'decrescendo', 'dim.', 'diminuendo', 'rit.', 'ritardando', 'ritard.', 'riten.', 'ritenuto', 'rall.', 'rallentando', 'accel.', 'accelerando', 'dolce', 'legato', 'marcato', 'espr.', 'espressivo', 'simile', 'sempre', 'staccato', 'Solo', 'Tutti', 'tenuto', 'cantabile', 'Soli', 'unis.', 'pizz.', 'arco', 'Fine', 'morendo', 'calando', 'maestoso', 'stringendo', 'rubato', 'portato', 'leggiero', 'staccatissimo'];
const norm = (t) => t.toLowerCase().replace(/[^\p{L}]/gu, '');
const WHO = /^(sopran(o|i|e|os)|alt(i|e|os)|tenor(s|e|es|i)|ten[öo]re|b[aä]ss(es|e|i|os)|baritone?s|bariton[ei]|m[äa]nner|frauen|women|men|ladies|girls|boys|voices|stimmen)$/i, CALL = /^(opt|optional|ossia|some|all|alle|only|nur|end|with|mit|without|ohne|einige|few|half|h[äa]lfte|div|divisi|unis|tutti|join|out|tacet|plus|and|und)$/i;
const SIGNS = new Set(['cresc', 'crescendo', 'decresc', 'decrescendo', 'dim', 'diminuendo', 'ritardando', 'ritard', 'riten', 'ritenuto', 'rall', 'rallentando', 'accel', 'accelerando', 'espressivo', 'stringendo', 'morendo', 'calando']);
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
const isMark = (t) => /^(quasi ?\w{0,2}|poco|sempre|divisi|unis(ono|\.)|tutti|solo|[mpf]{1,4}|s?fz?p?)[.,]?$/i.test(t) || !!known(t);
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
const afterWord = (to) => (m, at, s) => (/\p{L}\s$/u.test(s.slice(0, at)) ? to : m); // only where a word stands before it
const capital = (t) => (t === t.toUpperCase() ? t.toLowerCase().replace(/(?:^|\P{L})\p{L}/gu, (c) => c.toUpperCase()) : t); // FRANZ SCHUBERT
// a well-known name with a letter or two read wrong: "FRANZ SCHUB! ORT"
const famous = (t) => { const f = (q) => norm(q).replace(/[^\p{L}]/gu, ''), a = f(t); if (a.length < 9) return ''; const l = people().map((p) => [dist(a, f(p)), p]).sort((x, y) => x[0] - y[0])[0]; return l && l[0] <= a.length * 0.17 ? l[1] : ''; };
const name = (t) => t.replace(/\((.*?)\)/g, '').trim();
function heading(L, res, S, out, nums = []) {
  const l0 = Math.min(...res.staves.map((s) => s.left)), r0 = Math.max(...res.staves.map((s) => s.right)), W = r0 - l0, mid = (l0 + r0) / 2, first = res.staves[0];
  const isTempo = (l) => { const w = l.t.replace(/[^\p{L}\s]/gu, ' ').split(/\s+/).filter((q, i) => q.length > 1 || (!i && q)); // the note before "=" is read as a letter
    return w.length && w.some((q) => MAIN.test(q)) && w.every((q) => TEMPO.test(q)); };
  let rest = L.slice();
  const take = (f) => { const i = rest.findIndex(f); return i < 0 ? null : rest.splice(i, 1)[0]; };
  // "Holiday Swing (♩ = 192)", "With energy ♩ = 120": any words, when the metronome mark stands behind them
  const marked = (l) => l.t.length < 60 && /^\p{Lu}/u.test(l.t) && letters(l.t) > 4 && /(?:[(=]|\s[\p{L}]\s?[=)-]|\([\p{L}]\s)[^\p{L}]{0,6}\d{2,3}\b[\s).-]*$/u.test(l.t) && l.y > first.topAt(l.x0) - S * 9;
  const tl = take(isTempo) || take(marked);
  if (tl && tl.x0 > l0 + W * 0.4 && letters(tl.t) > 8) { /* stands over a later bar: tempoWords puts it there */ } else if (tl) { if (/\b(swing|swung|shuffle)\b/i.test(tl.t) && !/\b(no|not|straight)\b/i.test(tl.t)) out.swing = true; out.tempoText = tl.t.replace(/\s*[([]?\s*(?:\S{1,2}\s*)?=?\s*\S?\s*\d{2,3}[\s).-]*$/, '').replace(/[^\p{L}\s.]/gu, '').replace(/\s+\p{L}(?=\s|$)/gu, '').replace(/\s{2,}/g, ' ').trim(); const m = tl.t.split(/\s+/).find((q) => MAIN.test(q)); if (m) out.bpm = BPM[m.toLowerCase()]; const n = /[=:]\s*(\d{2,3})\b/.exec(tl.t) || /\b(\d{2,3})[\s).-]*$/.exec(tl.t); if (n && +n[1] >= 30 && +n[1] <= 240) out.bpm = +n[1]; }
  // words and music by one person: the name stands behind it or in the next line
  { const both = /^(?:words|text|lyrics|worte)\s*(?:and|und|&|\+|,)\s*(?:music|musik|melodie|weise)\s*(?:by|von|:)?\s*/i, l = take((q) => both.test(q.t)); if (l) { let t = l.t.replace(both, ''); if (letters(t) < 4) { const u = rest.filter((q) => q.y > l.y && q.y - l.y < S * 7 && q.x0 < l.x1 + S * 6 && q.x1 > l.x0 - S * 6 && letters(q.t) > 3).sort((a, b) => a.y - b.y)[0]; t = u ? u.t : ''; if (u) rest = rest.filter((q) => q !== u); } if (letters(t) > 3) { out.composer = capital(name(t)); out.lyricist = out.composer; } } }
  // key words
  const kw = [['lyricist', /^(text|worte|words|lyrics|dichtung|gedichte?|verse|poem|po[eé]sie|paroles|parole|t)\s*(und melodie|von|by|de|di|:|\.:?)+\s*/i], ['arranger', /^(satz|arr\.?|arrangement|arrangiert|bearb\.?|bearbeitung|chorsatz|s)\s*(von|by|:|\.:?|\s)+\s*/i], ['composer', /^(musik|music|melodie|weise|mel|komponist|[ck]omponie?rt|in musik gesetzt|composed|m)\s*(von|by|:|\.:?)+\s*/i]];
  for (const [k, re] of kw) { let l; while ((l = take((q) => re.test(q.t) && letters(q.t.replace(re, '')) > 3))) out[k] = (out[k] ? out[k] + ', ' : '') + l.t.replace(re, '').trim(); }
  // "Arrangement for Vocal Spectrum by": the name stands below it
  if (out.arranger && /\b(by|von)$/i.test(out.arranger)) { const a = L.find((l) => l.t.endsWith(out.arranger)), u = a && rest.filter((q) => q.y > a.y && q.y - a.y < S * 5 && Math.abs(q.x0 - a.x0) < S * 3 && letters(q.t) > 3).sort((x, y) => x.y - y.y)[0]; if (u) { out.arranger = name(u.t); rest = rest.filter((q) => q !== u); } else delete out.arranger; for (;;) { const v = rest.find((q) => /^revised\b.*\bby$/i.test(q.t)); if (!v) break; const w = rest.filter((q) => q.y > v.y && q.y - v.y < S * 5 && Math.abs(q.x0 - v.x0) < S * 3)[0]; rest = rest.filter((q) => q !== v && q !== w); } }
  // "componirt von" in a line of its own: the name stands in the next one. Else a well-known name says it by itself
  const under = rest.find((l) => /^(musik|[ck]omponie?rt|in musik gesetzt|composed|music)\s+(von|by)$/i.test(l.t)), who = !out.composer && ((under && rest.filter((l) => l !== under && l.y > under.y && l.y - under.y < S * 7 && l.x0 < under.x1 + S * 4 && l.x1 > under.x0 - S * 4 && letters(l.t) > 3).sort((a, b) => a.y - b.y)[0]) || rest.find((l) => /\p{L}{2,}\S*\s+\S*\p{L}{3}/u.test(l.t) && (person(l.t) || famous(l.t))));
  if (who) { out.composer = famous(who.t) || capital(name(who.t).replace(/(\p{L}{3})\.$/u, '$1')); rest = rest.filter((l) => l !== who && l !== under); }
  // the title: the biggest letters, rather in the middle than at the right edge
  const cx = (l) => (l.x0 + l.x1) / 2, right = (l) => l.x1 > r0 - W * 0.12 && cx(l) > l0 + W * 0.6;
  const cap = (l) => { const h = l.w.filter((q) => letters(q.t) > 1).map((q) => q.y1 - q.y0).sort((a, b) => a - b); return h[h.length >> 1] || l.h; };
  const said = (t) => { const q = t.split(/\s+/).map(norm).filter(Boolean); return q.length > 0 && q.every((x) => /^(p{1,4}|f{1,4}|m[pf]|s?fz?|fp|più|piu|poco|a)$/.test(x) || (x.length > 3 && SIGNS.has(x))); }; // "ppp", "ritardando": for the singers, no title
  const cand = rest.filter((l) => letters(l.t) >= 3 && !said(l.t) && !(l.c < 70 && letters(l.t) < 3.2 * l.t.split(/\s+/).length) && !/©|copyright|verlag|verlag|www\.|isbn/i.test(l.t) && !(out.composer && famous(l.t) && letters(l.t) < famous(l.t).length + 8)); // the name once more is no title
  cand.forEach((l) => { l.s = cap(l) * (1 + 0.35 * (1 - Math.min(1, Math.abs(cx(l) - mid) / (W * 0.5)))) * (right(l) ? 0.6 : 1); });
  const ti = cand.sort((a, b) => b.s - a.s)[0];
  if (ti && (ti.s > S * 1.1 || cand.length === 1 || !right(ti))) { out.title = ti.t.replace(/(\p{L}{2,})- (?=\p{Lu}\p{L})/gu, '$1-'); rest = rest.filter((l) => l !== ti);
    // the number of the song beside it, about as big
    const no = /^[„"»(]?\p{Lu}.*\p{Ll}/u.test(out.title) && nums.filter((q) => { const h = q.y1 - q.y0; return h > S * 1.6 && h > cap(ti) * 0.7 && Math.abs((q.y0 + q.y1) / 2 - ti.y) < h * 0.8; }).sort((a, b) => b.y1 - b.y0 - a.y1 + a.y0)[0]; if (no && !out.title.includes(no.t.replace(/\.$/, ''))) out.title = no.t.replace(/\.$/, '') + ' ' + out.title; }
  if (out.title && KIND.test(out.title)) { const u = rest.filter((l) => l.y > ti.y && l.y - ti.y < S * 9 && !right(l) && letters(l.t) > 3 && cap(l) > cap(ti) * 0.6 && !/^[(<⟨]/.test(l.t)).sort((a, b) => a.y - b.y)[0]; if (u) { out.subtitle = out.title; out.title = unquote(u.t); rest = rest.filter((l) => l !== u); } }
  // who ordered the piece or to whom it is given: such a line and what stands right below it is no subtitle
  for (const l of [...rest].sort((a, b) => a.y - b.y)) if (/commission|dedicated|written for|premi[eè]re|gewidmet|zugeeignet|zu eigen|auftrag|dédié|in memory|zum gedenken|director\b|high school|university/i.test(l.t)) { let y = l.y; rest = rest.filter((q) => q !== l); for (;;) { const u = rest.find((q) => q.y >= y - S * 0.5 && q.y - y < S * 2.6 && q !== ti && !right(q) && Math.abs(cx(q) - cx(l)) < W * 0.12); if (!u) break; y = u.y; rest = rest.filter((q) => q !== u); } }
  // composer: at the right; years below the name belong to it
  const rs = rest.filter((l) => right(l) && !/©|copyright/i.test(l.t) && !(ti && l.y > ti.y + S * 40)).sort((a, b) => a.y - b.y);
  if (!out.composer) { const c = rs.find((l) => letters(l.t) >= 4 && !/^(\d\d?\.?\s*)?(\p{L}+\.?\s*)?1[4-9]\d\d\.?$/u.test(l.t)); if (c) { out.composer = name(c.t); out.cl = c; rest = rest.filter((l) => l !== c); } }
  const yr = out.cl && rest.find((l) => l.y > out.cl.y && l.y - out.cl.y < S * 6 && l.x0 < out.cl.x1 + S && l.x1 > out.cl.x0 - S && /1[4-9]\d\d/.test(l.t)); delete out.cl; if (yr && out.composer) { const m = yr.t.match(/(1[4-9]\d\d)\D+((?:1[4-9]|20)\d\d)/); if (m) out.composer += ` (${m[1]}–${m[2]})`; rest = rest.filter((l) => l !== yr); }
  const ar = rest.find((l) => right(l) && letters(l.t) >= 4 && /^\p{Lu}/u.test(l.t)); if (ar && !out.arranger && out.composer && /arr|satz|bearb/i.test(ar.t)) { out.arranger = ar.t; rest = rest.filter((l) => l !== ar); }
  // left: the poet (a name), if the title stands in the middle; other small lines near the title: subtitle
  const isName = (t) => /^(\p{Lu}[\p{L}.'-]*\s+){1,3}\p{Lu}[\p{L}'-]+$/u.test(name(t));
  if (ti && !out.lyricist) { const l = rest.find((q) => cx(q) < l0 + W * 0.33 && isName(q.t) && q.y > ti.y && Math.abs(cx(ti) - mid) < W * 0.2); if (l) { out.lyricist = l.t; rest = rest.filter((q) => q !== l); } }
  if (ti && !out.subtitle) { const u = rest.filter((l) => !right(l) && letters(l.t) >= 5 && !said(l.t) && l.c > 70 && Math.abs(l.y - ti.y) < S * 9).sort((a, b) => Math.abs(a.y - ti.y) - Math.abs(b.y - ti.y))[0]; if (u && !isTempo(u) && u.t !== ti.t && !/zu eigen|gewidmet|zugeeignet|dedicated|dédié/i.test(u.t)) out.subtitle = u.t; }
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
// the same word several times on a page: one slip of the eye among them is corrected by the others
export function mended(rows) {
  const all = rows.flat(), low = (t) => t.toLowerCase().replace(/[^\p{L}']/gu, ''), N = (o, k) => (o[k] = (o[k] || 0) + 1);
  for (const q of all) if (/\p{L}0|0\p{L}/u.test(q.t) && !/\d{2}|[1-9]/.test(q.t)) { q.t = q.t.replace(/0/g, 'o'); if (/^\p{Lu}\p{Lu}/u.test(q.t) && /\p{Ll}/u.test(q.t)) q.t = q.t[0] + q.t.slice(1).toLowerCase(); } // GO0d
  if (new Set(all.map((q) => low(q.t)).filter((t) => /^(the|and|you|your|my|i'm|with|of|love|she|he|we)$/.test(t))).size > 1) for (const q of all) q.t = q.t.replace(/^(Il|ll|lI|l)(?=[^\p{L}']*$)/u, 'I');
  for (const w of rows) w.forEach((q, i) => { const o = w[i + 1]; if (i && o && w[i - 1].hy && /^\p{L}+\.{2,3}$/u.test(q.t) && /^\p{Ll}/u.test(o.t)) { q.t = q.t.replace(/\.+$/, ''); q.hy = true; } }); // "ex- ci... ta-": dashes read as dots
  // "ta tions" here, "ta-tions" there
  const tied = {}, loose = {}, mid = {};
  for (const w of rows) w.forEach((q, i) => { const o = w[i + 1], p = w[i - 1]; if (!o) return; N(q.hy ? tied : loose, low(q.t) + ' ' + low(o.t)); if (p && p.hy && q.hy) N((mid[low(p.t) + ' ' + low(o.t)] = mid[low(p.t) + ' ' + low(o.t)] || {}), low(q.t)); });
  for (const w of rows) w.forEach((q, i) => {
    const o = w[i + 1], p = w[i - 1]; if (!o) return; const k = low(q.t) + ' ' + low(o.t);
    if (!q.hy && tied[k] > 1 && tied[k] > (loose[k] || 0) * 2 && /^\p{L}+(\.{2,3})?$/u.test(q.t) && /^\p{Ll}/u.test(o.t)) { q.hy = true; q.t = q.t.replace(/\.+$/, ''); }
    const m = p && p.hy && mid[low(p.t) + ' ' + low(o.t)]; if (!m) return; const [t, n] = Object.entries(m).sort((a, b) => b[1] - a[1])[0], me = low(q.t);
    if (t !== me && !(q.c > 80) && n > 2 && n > (m[me] || 0) * 3 && t.length === me.length && [...t].filter((c, j) => c !== me[j]).length === 1) { q.t = t; q.hy = true; }
  });
}
// stems, ledger lines and beams above the notes, read as letters: "NI I KI E NI", "l l al r n"
export const scraps = (w) => { const L = w.map((q) => q.t.replace(/[^\p{L}]/gu, '')).filter(Boolean); return L.length > 2 && L.filter((t) => t.length > 2).length < L.length * 0.3 && L.filter((t) => t.length < 2 || t === t.toUpperCase()).length > L.length * 0.6; };
/** rows of sung words above the topmost staff of the systems: [{ i: staff, up: how far above it, xs }]. Only when they stand there
 *  above the first system and above most of the others, and nothing under that staff fits its notes as well */
export function wordsOver(A, res, S) {
  const st = res.staves, W = A.filter((q) => q.c > 45 && letters(q.t) && !CHD.test(q.t) && !known(q.t) && !MAIN.test(pure(q.t))), pts = (l) => l.map((q) => ({ x: (q.x0 + q.x1) / 2, x0: q.x0 })).sort((a, b) => a.x - b.x);
  const best = (s, L) => { L.sort((a, b) => a.d - b.d); const G = []; for (const o of L) { const g = G[G.length - 1]; if (g && o.d - g.d < 0.75) { g.q.push(o.q); g.v.push(o.d); g.d = g.v[g.v.length >> 1]; } else G.push({ d: o.d, v: [o.d], q: [o.q] }); }
    return G.filter((g) => g.q.length > 2).map((g) => ({ ...g, f: fits(pts(g.q), s, S), wide: (Math.max(...g.q.map((q) => q.x1)) - Math.min(...g.q.map((q) => q.x0))) / (s.right - s.left) })).sort((a, b) => b.f * Math.min(8, b.q.length) - a.f * Math.min(8, a.q.length))[0] || null; };
  const R = res.systems.map((sy) => {
    const s = st[sy.staves[0]], near = W.map((q) => ({ q, x: (q.x0 + q.x1) / 2, y: (q.y0 + q.y1) / 2 })).filter((o) => o.x > s.left && o.x < s.right + S * 2);
    const free = (o, a, b) => !st.some((t) => t !== s && o.x > t.left && o.x < t.right && t.botAt(o.x) > a - S * 0.3 && t.topAt(o.x) < b + S * 0.3);
    return { i: sy.staves[0], a: best(s, near.map((o) => ({ q: o.q, d: (s.topAt(o.x) - o.y) / S, o })).filter((x) => x.d > 0.8 && x.d < 8 && free(x.o, x.o.y, s.topAt(x.o.x)))), b: best(s, near.map((o) => ({ q: o.q, d: (o.y - s.botAt(o.x)) / S, o })).filter((x) => x.d > 0.8 && x.d < 8 && free(x.o, s.botAt(x.o.x), x.o.y))) };
  });
  const f = R[0] && R[0].a; if (!f || f.q.length < 4 || f.f < 0.5 || f.wide < 0.45) return [];
  const U = R.filter((r) => r.a && r.a.f > 0.42 && Math.abs(r.a.d - f.d) < 1.6), sum = (k) => R.reduce((t, r) => t + (r[k] ? r[k].f * Math.min(8, r[k].q.length) : 0), 0);
  if (U.length < R.length * 0.6 || sum('a') < sum('b') * 1.4) return [];
  const d = U.map((r) => r.a.d).sort((a, b) => a - b)[U.length >> 1];
  return R.map((r) => { const own = U.includes(r); return { i: r.i, up: own ? r.a.d : d, xs: own ? r.a.q.map((q) => [q.x0, q.x1]) : [] }; });
}
// which verse a line is: by the printed numbers, otherwise by its place among the lines of the system that has the most
function verses(out, res, st, first) {
  const J = {}; res.systems.forEach((sy) => sy.staves.forEach((i, j) => { const l = out.lyr.filter((q) => q.staff === i && !q.up).sort((a, b) => a.d - b.d); if (l.length) (J[j] = J[j] || []).push(l); }));
  for (const L of Object.values(J)) {
    // numbers rise from line to line; a lonely one is a slip
    for (const l of L) { const N = l.map((q) => q.w.no || 0); if (N.some((n) => n > 1)) N.forEach((n, i) => { if (n === -1) N[i] = i ? 0 : 1; }); let last = 0; l.forEach((q, i) => { const n = N[i]; q.no = n > last && n < 30 ? (last = n) : 0; }); if (l.filter((q) => q.no).length < Math.min(2, l.length)) l.forEach((q) => { q.no = 0; }); }
    const seen = {}; L.flat().forEach((q) => { if (q.no) seen[q.no] = (seen[q.no] || 0) + 1; }); const big = L.reduce((a, l) => (l.length > a.length ? l : a)), most = big.length;
    const nums = Object.keys(seen).map(Number).sort((a, b) => a - b).filter((n) => seen[n] > 1 || (L.length < 3 && L.every((l) => l.length === most)) || L.some((l) => l.length === most && l.some((q) => q.no === n))), use = nums.length > 1 && nums.length <= most + 1;
    for (const l of L) {
      let last = 0; l.forEach((q, i) => {
        let v = l.length === most ? i + 1 : 0; if (!v && use && q.no) v = nums.indexOf(q.no) + 1;
        if (!v && use) { const nx = l.slice(i + 1).find((o) => nums.includes(o.no)); if (nx) v = nums.indexOf(nx.no) + 1 - (l.indexOf(nx) - i); }
        if (!v && l.length < most) { let b = 1e9; for (let n = last; n < most - (l.length - 1 - i); n++) { const e = Math.abs(big[n].d - big[0].d - (q.d - big[0].d)); if (e < b) { b = e; v = n + 1; } } }
        q.verse = last = Math.max(last + 1, v || 0);
      });
    }
    if (use && first) for (const q of L[0]) if (nums[q.verse - 1]) q.lab = nums[q.verse - 1];
  }
  // more verses than fit under the notes are kept as text
  const more = out.lyr.filter((q) => q.verse > 6); if (more.length) { out.lyr = out.lyr.filter((q) => q.verse <= 6); const T = {}; for (const q of more) T[q.verse] = (T[q.verse] ? T[q.verse] + '\n' : '') + q.w.map((o) => o.t + (o.hy ? '' : ' ')).join('').trim(); out.stanzas = Object.entries(T).map(([n, t]) => ({ no: +n, t })); }
}
// blocks of ink in a strip of the page, h: height of the letters
function islands(full, y0, y1, h) {
  y0 = Math.max(0, Math.round(y0)); y1 = Math.min(full.h, Math.round(y1)); const c = Math.max(2, h / 5), W = Math.ceil(full.w / c), H = Math.ceil((y1 - y0) / c), N = new Uint16Array(W * H), v = []; if (H < 3) return [];
  for (let i = y0 * full.w; i < y1 * full.w; i += 13) v.push(full.gray[i]); v.sort((a, b) => a - b); const paper = v[v.length >> 1], T = paper - Math.max(45, (paper - v[Math.floor(v.length * 0.003)]) * 0.5);
  for (let y = y0; y < y1; y++) for (let x = 0; x < full.w; x++) if (full.gray[y * full.w + x] < T) N[Math.floor((y - y0) / c) * W + Math.floor(x / c)]++;
  const on = new Uint8Array(W * H), need = c * c * 0.12; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (N[j * W + i] > need) { let n = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (i + a >= 0 && i + a < W && j + b >= 0 && j + b < H && N[(j + b) * W + i + a] > need) n++; if (n > 2) on[j * W + i] = 1; } // specks of a copy are alone
  const out = [], dx = 8, dy = 5;
  for (let s = 0; s < W * H; s++) {
    if (on[s] !== 1) continue; const st = [s], b = { x0: W, x1: 0, y0: H, y1: 0, n: 0 }; on[s] = 2;
    while (st.length) { const p = st.pop(), x = p % W, y = (p - x) / W; b.n++; b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y); for (let j = Math.max(0, y - dy); j <= Math.min(H - 1, y + dy); j++) for (let i = Math.max(0, x - dx); i <= Math.min(W - 1, x + dx); i++) { const q = j * W + i; if (on[q] === 1 && (Math.abs(i - x) < 3 || Math.abs(j - y) < 4)) { on[q] = 2; st.push(q); } } }
    if (b.n > 40 && b.x1 - b.x0 > 14 && b.y1 - b.y0 > 2) out.push({ x0: b.x0 * c, x1: (b.x1 + 1) * c, y0: y0 + b.y0 * c, y1: y0 + (b.y1 + 1) * c });
  }
  return out;
}
const HEAD = /^(refrain|refr\.|ref\.|kehrvers|chorus|bridge|coda|vers|verse|strophe|intro)\b[\s\d.:]*/i;
// text that stands under, between or beside the systems: further verses as a block
async function outside(out, res, st, full, k, S, S0, z, scale, A0, T) {
  const Y = res.systems.map((sy) => { const l = st[sy.staves[sy.staves.length - 1]], f = st[sy.staves[0]], r = Math.max(0, ...out.lyr.filter((q) => q.staff === sy.staves[sy.staves.length - 1]).map((q) => q.d)); return { top: Math.min(...f.pts.map((p) => p.t)), bot: Math.max(...l.pts.map((p) => p.b)) + (r ? r + 1.2 : 1) * S0 }; }).sort((a, b) => a.top - b.top), H = full.h * k, gaps = Y.map((y, i) => [y.bot, i + 1 < Y.length ? Y[i + 1].top - S0 : H]);
  const all = []; let gi = -1; const lx = Math.min(...st.map((s) => s.left)) / k, rx = Math.max(...st.map((s) => s.right)) / k;
  // verses above the first notes belong to the song of the page before
  if (strokes(T.map((q) => q.t).join(' ')) > 2) gaps.unshift([0, Y[0].top - S0]);
  gi = -1 - (gaps.length - Y.length);
  for (const [a, b] of gaps) {
    gi++; const A = gi < 0 ? T : A0;
    const W = A.filter((q) => q.y0 > a - S0 * 0.3 && q.y1 < b && q.c > 45 && letters(q.t) > 1); if (b - a < S0 * 5 || W.length < 6) continue;
    const y0 = Math.min(...W.map((q) => q.y0)) - S0 * 1.2, y1 = Math.max(...W.map((q) => q.y1)) + S0 * 1.5, h = [...W.map((q) => q.y1 - q.y0)].sort((p, q) => p - q)[W.length >> 1] / k;
    // every block on its own, so that columns do not get mixed up
    const w = []; let base = 0; const Y0 = Math.max(a - S0 * 0.4, y0) / k, Y1 = Math.min(b, y1) / k, flat = flatten(full, res.edge ? lx - h * 5 : 0, Y0, res.edge ? rx + h * 6 : full.w, Y1, h), F = flat || { ...full, x0: 0, y0: 0 };
    for (const q of flat ? islands(F, 0, F.h, h) : islands(full, Y0, Y1, h)) { const l = scale((await words(cutSoft(F, q.x0 - h * 0.6, q.y0 - h * 0.5, q.x1 + h * 0.6, q.y1 + h * 0.5, Math.max(1, Math.min(3, 34 / h))), 6)).map((o) => ({ ...o, x0: o.x0 + F.x0, x1: o.x1 + F.x0, y0: o.y0 + F.y0, y1: o.y1 + F.y0 }))).filter((o) => o.c > 25 || /^\d+\.$/.test(o.t)); let top = 0; for (const o of l) { top = Math.max(top, o.ln); o.ln += base; w.push(o); } base += top + 1; }
    // lines; words far apart are two columns
    const L = []; for (const q of w.sort((p, r) => p.ln - r.ln || p.x0 - r.x0)) { const l = L[L.length - 1], u = q.y1 - q.y0; if (l && l.ln === q.ln && q.x0 - l.x1 < Math.max(l.h, u) * 2.4) { l.w.push(q); l.x1 = q.x1; l.y0 = Math.min(l.y0, q.y0); l.y1 = Math.max(l.y1, q.y1); l.h = Math.max(l.h, u); } else L.push({ ln: q.ln, w: [q], x0: q.x0, x1: q.x1, y0: q.y0, y1: q.y1, h: u }); }
    // a number that stands alone in front of its line
    for (const l of [...L]) if (l.w.length === 1 && /^\d{1,2}[.)]?$/.test(l.w[0].t)) { const o = L.filter((q) => q !== l && q.x0 > l.x0 && q.x0 - l.x1 < l.h * 5 && Math.abs(q.y0 + q.y1 - l.y0 - l.y1) < l.h * 1.4).sort((p, q) => p.x0 - q.x0)[0]; if (o) { o.w.unshift(l.w[0]); o.x0 = l.x0; L.splice(L.indexOf(l), 1); } }
    const hs = L.map((l) => l.y1 - l.y0).sort((p, q) => p - q), hh = hs[hs.length >> 1] || 1;
    for (const l of L) { l.t = l.w.map((q) => q.t).join(' ').replace(/ı/g, 'i').replace(/ [|)] /g, ' / ').replace(/[|\\{}\[\]<>=*@#+~_^]/g, '').replace(/\s+([,.;:!?])/g, '$1').replace(/\s{2,}/g, ' ').trim(); const m = l.w.reduce((s, q) => s + q.t.length, 0); l.c = l.w.reduce((s, q) => s + q.c * q.t.length, 0) / m; }
    // a line of credits that was read in pieces; words lost between them are known from the look at the whole page
    for (const l of [...L]) if (L.includes(l) && /^(text|worte|melodie|weise|musik)\b.*:/i.test(l.t)) for (;;) {
      const hh = l.y1 - l.y0, y = (o) => (o.y0 + o.y1) / 2, e = l.w[l.w.length - 1], o = L.filter((q) => q !== l && q.x0 > l.x1 - hh && q.x0 - l.x1 < hh * 9 && Math.abs(y(q.w[0]) - y(e)) < hh * 0.8 && letters(q.t) > 3).sort((p, q) => p.x0 - q.x0)[0]; if (!o) break;
      const gap = A0.filter((q) => q.c > 40 && q.x0 > l.x1 - hh * 0.3 && q.x1 < o.x0 + hh * 0.3 && Math.abs(y(q) - y(e)) < hh * 0.8).sort((p, q) => p.x0 - q.x0); L.splice(L.indexOf(o), 1); l.w.push(...gap, ...o.w); l.x1 = o.x1; l.t = [l.t, ...gap.map((q) => q.t), o.t].join(' '); l.y0 = Math.min(l.y0, o.y0); l.y1 = Math.max(l.y1, o.y1);
    }
    for (const l of [...L]) { const c = credit(l.t); if (c) { L.splice(L.indexOf(l), 1); (out.credits = out.credits || []).push({ after: gi, ...c }); } }
    // what the publisher prints below the notes (series, copyright, address, order number) belongs to no verse
    let print = false; for (const l of [...L]) if (IMPRINT.test(l.t) || /\b(?:cover|photo|foto|satz und layout|notensatz)\s*:|\bincorporated\b|\bpublishing\b|(?:\b(?:intro|verse?|chorus|refrain|bridge|coda|strophe)\b.*){3}/i.test(l.t)) { L.splice(L.indexOf(l), 1); print = true; }
    if (L.length < 1) continue;
    const run = await paragraphs(L, h, (v, y) => v / k - (y ? F.y0 : F.x0), async (a0, b0, a1, b1) => (await words(cutSoft(F, a0, b0, a1, b1, Math.max(1, Math.min(3.4, 38 / h))), 7)).filter((q) => q.c > 0 || /\p{L}/u.test(q.t)).map((q) => ({ ...q, x0: q.x0 * k, x1: q.x1 * k })));
    if (run && run.length) { for (const q of run) all.push({ no: q.no, after: gi, poem: true, t: verse(q.T), x0: Math.min(...L.map((l) => l.x0)), x1: Math.max(...L.map((l) => l.x1)), y0: (q.y0 + F.y0) * k, y1: (q.y1 + F.y0) * k }); continue; }
    const G = [];
    for (const l of L.filter((q) => letters(q.t) >= 2 && q.c > 45).sort((p, q) => p.y0 - q.y0)) {
      const num = /^(\d{1,2})\s*[.),:]\s*(?=\S*\p{L})/u.exec(l.t) || HEAD.exec(l.t), g = !num && G.filter((o) => { const e = o.l[o.l.length - 1]; return l.y0 - e.y1 < hh * 1.15 && l.y0 > e.y0 + hh * 0.3 && Math.min(o.x1, l.x1) - Math.max(o.x0, l.x0) > Math.min(o.x1 - o.x0, l.x1 - l.x0) * 0.4; }).sort((p, q) => q.l[q.l.length - 1].y0 - p.l[p.l.length - 1].y0)[0];
      if (g) { g.l.push(l); g.x0 = Math.min(g.x0, l.x0); g.x1 = Math.max(g.x1, l.x1); } else G.push({ num, l: [l], x0: l.x0, x1: l.x1 });
    }
    for (const g of G) {
      const T = g.l.map((l) => l.t), txt = T.join('\n'), no = g.num && /^\d/.test(g.num[0]) ? +g.num[1] : 0, wide = (g.x1 - g.x0) / (full.w * k);
      if (/©|copyright|verlag|edition|genehmigung|(?:alle|mit) rechten? (?:vorb|bei)|www\.|isbn|all rights|^\W{0,2}a\s?vailable (?:for|separately|from|in)\b|instrumental pa[ck]|\bincludes parts\b|erhältlich|aufführungsmaterial/im.test(txt) || letters(txt) < 12) continue;
      const poem = strokes(txt) > 1; if (!g.num && !poem && (print || g.l.length < 3 || wide > 0.75)) continue; // a remark, no verse
      T[0] = no ? T[0].slice(g.num[0].length) : poem ? T[0].replace(/^\d{1,2}\s+(?=\p{Lu})/u, '') : T[0]; all.push({ no, after: gi, t: poem ? verse(T) : T.join('\n'), x0: g.x0, x1: g.x1, y0: Math.min(...g.l.map((l) => l.y0)), y1: Math.max(...g.l.map((l) => l.y1)) });
    }
  }
  // text beside the staves belongs to the other page of the book
  for (const q of [...all]) if (Math.min(q.x1, rx * k) - Math.max(q.x0, lx * k) < (q.x1 - q.x0) * 0.4) all.splice(all.indexOf(q), 1);
  if (!all.length) return;
  out.stanzas = [...(out.stanzas || []), ...all].sort((a, b) => (a.no && b.no ? a.no - b.no : 0));
  const inB = (x, y) => all.some((b) => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1); out.marks = out.marks.filter((q) => !inB(q.x + 1, q.y));
}
// what is printed in front of every line ("S", "A1", "Tenor"): the small pieces of ink left of the staves, without brackets. All of a
// page stand side by side in one picture: single letters are read far better in a row, and it costs only one reading
export async function margin(res) {
  const fixed = res.full, full = fixed && fixed.raw ? { gray: fixed.raw, w: fixed.w, h: fixed.h } : fixed, out = {}; if (!full || !full.gray) return out; const k = res.img.w / full.w, S = res.S / k, L = [];
  for (const i of res.systems.flatMap((sy) => sy.staves)) {
    const s = res.staves[i], b = Math.floor(s.left / k - S * 0.25), a = Math.max(0, Math.round(b - S * 13)), t = Math.max(0, Math.round(s.pts[0].t / k - S * 1.3)), u = Math.min(full.h, Math.round(s.pts[0].b / k + S * 1.3)), w = b - a, h = u - t; if (w < S || h < S * 4) continue;
    const g = new Uint8Array(w * h), q = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = full.gray[(t + y) * full.w + a + x]; g[y * w + x] = v; if (!((x + y) % 5)) q.push(v); } q.sort((m, n) => m - n); const paper = q[Math.floor(q.length * 0.8)], ink = q[Math.floor(q.length * 0.005)]; if (paper - ink < 50) continue; const T = paper - (paper - ink) * 0.45;
    // pieces of ink that hang together
    const on = new Uint8Array(w * h), C = []; for (let p = 0; p < w * h; p++) { if (on[p] || g[p] >= T) continue; const st = [p]; on[p] = 1; let x0 = w, x1 = 0, y0 = h, y1 = 0, n = 0; while (st.length) { const o = st.pop(), x = o % w, y = (o - x) / w; n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { const X = x + dx, Y = y + dy, r = Y * w + X; if (X >= 0 && Y >= 0 && X < w && Y < h && !on[r] && g[r] < T) { on[r] = 1; st.push(r); } } } C.push({ x0, x1, y0, y1, n }); }
    const B = C.filter((c) => c.y1 - c.y0 < S * 2.8 && c.y0 > 0 && c.y1 < h - 1 && c.x0 > 0 && c.n > S * 0.3).sort((m, n) => n.x1 - m.x1), big = B.filter((c) => c.y1 - c.y0 > S * 0.6); if (!big.length || B.length > 40) continue;
    const R = []; let x = big[0].x0; for (const c of B) { if (c.x1 < x - S * 2.5) break; R.push(c); x = Math.min(x, c.x0); } // what stands far from the others is no name
    const m = { i, x0: Math.min(...R.map((c) => c.x0)), x1: Math.max(...R.map((c) => c.x1)), y0: Math.min(...R.map((c) => c.y0)), y1: Math.max(...R.map((c) => c.y1)), n: R.filter((c) => c.y1 - c.y0 > S * 0.6).length, g, w, paper }; if (m.y1 - m.y0 < S * 4) L.push(m);
  }
  if (!L.length) return out; const gap = Math.round(S * 2.2), H = Math.ceil(Math.max(...L.map((m) => m.y1 - m.y0))) + Math.ceil(S), rows = [[]]; let W = gap; for (const m of L) { const l = m.x1 - m.x0 + gap; if (W + l > S * 90) { rows.push([]); W = gap; } m.at = W; rows[rows.length - 1].push(m); W += l; }
  const hs = L.map((m) => m.y1 - m.y0).sort((a, b) => a - b), z = Math.max(1, Math.min(5, 34 / Math.max(6, hs[hs.length >> 1])));
  await Promise.all(rows.map(async (row) => {
    const z1 = row[row.length - 1], w = z1.at + z1.x1 - z1.x0 + gap, P = { w, h: H, gray: new Uint8ClampedArray(w * H).fill(255) }; for (const m of row) { const y0 = H - Math.ceil(S / 2) - (m.y1 - m.y0); for (let y = m.y0; y <= m.y1; y++) for (let x = m.x0; x <= m.x1; x++) P.gray[(y0 + y - m.y0) * w + m.at + x - m.x0] = Math.min(255, (m.g[y * m.w + x] * 255) / m.paper); }
    const at = row.map(() => []); for (const q of await words(cutSoft(P, 0, 0, w, H, z), 7).catch(() => [])) for (const c of q.sy) { const x = (c.x0 + c.x1) / 2, j = row.findIndex((o) => x > o.at - gap / 2 && x < o.at + o.x1 - o.x0 + gap / 2); if (j >= 0) at[j].push({ t: c.t, q }); }
    // the places of the letters are only roughly known: one with too many next to one without any
    row.forEach((m, j) => { if (at[j].length) return; for (const d of [1, -1]) { const o = at[j + d], r = row[j + d]; if (!o || o.length <= r.n || o.length - r.n > m.n) continue; at[j] = d > 0 ? o.splice(0, o.length - r.n) : o.splice(r.n); break; } });
    row.forEach((m, j) => { if (at[j].length) out[m.i] = at[j].reduce((t, c, i) => t + (i && at[j][i - 1].q !== c.q ? ' ' : '') + c.t, ''); });
  }));
  return out;
}
// the words of a page; page 1 also has title, names … Everything in pixels of res.img
export async function readTexts(res, { first = true, onProgress = null } = {}) {
  const fixed = res.full, full = fixed && fixed.raw ? { gray: fixed.raw, w: fixed.w, h: fixed.h } : fixed, out = { names: {}, marks: [], lyr: [] }; // small letters: from the picture before its repair
  if (!full || !res.staves.length) return out;
  if (res.edge) for (const g of new Set([full.gray, fixed.gray])) for (let y = 0, q = res.img.w / full.w; y < full.h; y++) { // the page next to it in a book is not part of this one
    const { l, r } = res.edge, a = l ? Math.max(0, Math.min(full.w, Math.round((l[0] + l[1] * y * q) / q))) : 0, b = r ? Math.max(0, Math.min(full.w, Math.round((r[0] + r[1] * y * q) / q))) : full.w;
    if (a) g.fill(g[y * full.w + Math.min(full.w - 1, a + 2)], y * full.w, y * full.w + a); if (b < full.w) g.fill(g[y * full.w + Math.max(0, b - 3)], y * full.w + b, (y + 1) * full.w);
  }
  const k = res.img.w / full.w, S0 = res.S, S = S0 / k, z = Math.max(1, Math.min(2.6, 22 / S)), P = onProgress || (() => {});
  const scale = (ws) => ws.map((q) => ({ ...q, x0: q.x0 * k, x1: q.x1 * k, y0: q.y0 * k, y1: q.y1 * k, sy: q.sy.map((s) => ({ t: s.t, x0: s.x0 * k, x1: s.x1 * k, h: s.h * k })) }));
  const st = res.staves, sy0 = res.systems[0].staves.map((i) => st[i]), yT = Math.min(...sy0.map((s) => Math.min(...s.pts.map((p) => p.t)))) / k;
  let heads = []; P(0.05);
  // the whole page without the staves: words for the players, lyrics, the copyright line
  const wipe = (g, x0, y0) => st.forEach((s) => { const p = s.pts.map((q) => ({ x: q.x / k - x0, t: q.t / k - y0 - S * 0.2, b: q.b / k - y0 + S * 0.2 })); g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(q.x, q.t) : g.moveTo(q.x, q.t))); [...p].reverse().forEach((q) => g.lineTo(q.x, q.b)); g.fill(); });
  const lf = Math.min(...sy0.map((s) => s.left)) / k, a0 = sy0[0], e0 = sy0[sy0.length - 1];
  let part = 0; const step = (p) => { P(0.05 + 0.09 * ++part); return p; };
  // In one piece everything else would wait for it. In strips several readers share the work: they meet in the middle of a staff, where no words stand
  async function sparse() {
    const x0 = Math.min(...st.map((s) => s.left)) / k - S, Y = st.map((s) => ({ t: Math.min(...s.pts.map((p) => p.t)) / k, b: Math.max(...s.pts.map((p) => p.b)) / k })).sort((a, b) => a.t - b.t), n = (res.systems.some((sy) => sy.staves.length >= 7) ? Math.min(5, Math.round(Y.length / 4)) : 1), C = [];
    for (let i = 1; i < n; i++) { const c = Y[Math.round((i * Y.length) / n)]; if (c && c.b - c.t < S * 7 && !(C.length && c.t < C[C.length - 1].b)) C.push(c); }
    const R = await Promise.all([...C, null].map((c, i) => { const p = C[i - 1]; return words(cutSoft(full, x0, p ? p.t : yT - S * 7, full.w, c ? c.b : full.h, z, wipe), 11, '', 150).then((W) => W.filter((q) => { const y = (q.y0 + q.y1) / 2; return !(p && y < (p.t + p.b) / 2) && !(c && y >= (c.t + c.b) / 2); }).map((q) => ({ ...q, line: q.line + i * 1e5, ln: q.ln + i * 1e4 }))); }));
    return R.flat();
  }
  const above = signsAbove(full, res, k, S, z).then(step, (e) => { console.warn('Taktzahlen:', e); return {}; });
  const [A1, T1, B1, N0] = await Promise.all([
    sparse(),
    ...(first ? [words(cutSoft(full, 0, 0, full.w, yT - S * 0.6, z), 3),
      // the line right above the first staff (tempo) once more, the big title next to it disturbs
      words(cutSoft(full, 0, yT - S * 6, full.w * 0.75, yT - S * 0.4, z * 1.2), 11),
      words(cutSoft(full, 0, a0.pts[0].t / k - S * 2, lf - S * 0.5, e0.pts[0].b / k + S * 2, z), 11)] : []),
  ].map((p) => p.then(scale).catch((e) => { console.warn('Text auf dem Blatt:', e); return []; }).then(step))); // one part that fails does not take the others with it
  // sung words that stand above the notes (organ books, a solo line over the piano): they are neither a heading nor words of the system before
  const over = wordsOver(A1, res, S0), sung = (q) => { const x = (q.x0 + q.x1) / 2, y = (q.y0 + q.y1) / 2; return over.some((o) => { const s = st[o.i]; return x > s.left - S0 && x < s.right + S0 * 3 && Math.abs((s.topAt(x) - y) / S0 - o.up) < 1.1; }); }, [A, T, B0] = [A1, T1 || [], B1 || []].map((l) => (over.length ? l.filter((q) => !sung(q)) : l));
  if (first) {
    const B = B0.filter((q) => q.y0 > (yT - S * 5.6) * k);
    for (const q of [...A, ...B]) if (q.c > 70 && q.y1 < yT * k && !T.some((o) => o.c > 40 && o.x0 < q.x1 && o.x1 > q.x0 && o.y0 < q.y1 && o.y1 > q.y0)) T.push(q);
    // numbers after "=": the metronome mark
    const near = T.filter((q) => q.y1 > (yT - S * 13) * k), eq = near.map((q) => q.t).join(' ').match(/=\s*(?:ca\.?\s*)?(\d{2,3})\b/);
    // "(two eighths = quarter and eighth with a 3)" behind it: swing. What is read there are brackets and a second "="
    { const n = eq && near.find((q) => new RegExp('(^|\\D)' + eq[1] + '$').test(q.t)), mid = (q) => (q.y0 + q.y1) / 2, R = n ? near.filter((q) => q.x0 > n.x1 && q.x0 - n.x1 < S0 * 16 && Math.abs(mid(q) - mid(n)) < S0 * 1.2) : []; if (R.some((q) => q.t.includes('=')) && near.some((q) => /^-?3-?$/.test(q.t) && q.x0 > n.x1 && q.x0 - n.x1 < S0 * 16 && mid(n) - mid(q) > S0 * 0.5 && mid(n) - mid(q) < S0 * 3.5)) { out.swing = true; for (const q of R) T.splice(T.indexOf(q), 1); } }
    // a capital I without serifs is read as a stroke ("All | Ask of You")
    for (const q of T) if (/^[|lI!]$/.test(q.t) && q.c > 50 && T.some((o) => o !== q && letters(o.t) > 1 && Math.abs(o.x0 - q.x1) < S0 * 2.5 && Math.abs((o.y0 + o.y1) / 2 - (q.y0 + q.y1) / 2) < S0 && q.y1 - q.y0 > (o.y1 - o.y0) * 0.8 && q.y1 - q.y0 < (o.y1 - o.y0) * 1.25) && T.some((o) => o.x1 < q.x0 && q.x0 - o.x1 < S0 * 2.5 && letters(o.t) > 1 && Math.abs((o.y0 + o.y1) / 2 - (q.y0 + q.y1) / 2) < S0)) q.t = 'I';
    heads = rows(T.filter((q) => q.c > 40 && !/^[^\p{L}\p{N}©/&–-]+$/u.test(q.t)), S0);
    // the end of another song stands above: its verses and names are no heading
    const poem = heads.filter((l) => strokes(l.t)), low = poem.length > 1 ? Math.max(...poem.map((l) => l.y)) : -1e9; heading(heads.filter((l) => l.y > low && !(low > 0 && (credit(l.t) || /\b1[4-9]\d\d\b/.test(l.t)))), res, S0, out, T.filter((q) => q.c > 40 && /^\d{1,3}[a-z]?\.?$/.test(q.t)));
    if (eq && +eq[1] >= 30 && +eq[1] <= 240) out.bpm = +eq[1];
    // names in front of the first system
    // (a letter much bigger than any name is the letter of a section)
    const N = N0.filter((q) => q.c > 45 && /[\p{L}|]/u.test(q.t) && !(letters(q.t) < 3 && q.y1 - q.y0 > S0 * 2.6));
    const L = []; for (const q of N) { const y = (q.y0 + q.y1) / 2; const idx = res.systems[0].staves; let b = null, bd = S0 * 3.2; idx.forEach((i) => { const m = (st[i].pts[0].t + st[i].pts[0].b) / 2, d = Math.abs(m - y); if (d < bd) { bd = d; b = i; } }); if (b == null) b = 'brace'; (L[b] || (L[b] = [])).push(q); }
    for (const i of Object.keys(L)) {
      const g = L[i].sort((p, q) => (Math.abs(p.y0 - q.y0) < S0 ? p.x0 - q.x0 : p.y0 - q.y0)).map((q) => q.t);
      let t = g.join(' ').replace(/ı/g, 'i').replace(/[|l1!](?=\s|$)/gu, afterWord('I')).replace(/(?:ll|Il|lI|\|\||1l|l1|I1|1I|N|H|U)(?=\s|$)/gu, afterWord('II')).replace(/[|\[\]{}_~“”"]/g, '').replace(/\s{2,}/g, ' ').trim();
      if (letters(t) >= 1 && t.length <= 28 && (letters(t) >= 2 || /^[SATB]\.?$/.test(t))) out.names[i] = t;
    }
    // "SopranII" printed without a gap; the number of its neighbour was not read
    for (const i of Object.keys(out.names)) { const m = /^(Sopran|Alt|Tenor|Ba[sß]s?|Mezzosopran|Bariton|Violine|Soprano|Alto|Tenore|Basso)([IlJ1|]{1,3})$/.exec(out.names[i]); if (m) out.names[i] = `${m[1]} ${'I'.repeat(m[2].length)}`; }
    for (const j of res.systems[0].staves.keys()) { const [a, b] = [res.systems[0].staves[j], res.systems[0].staves[j + 1]], m = /^(\p{L}{3,}) II$/u.exec(out.names[b] || ''); if (m && (!out.names[a] || out.names[a] === m[1])) out.names[a] = m[1] + ' I'; }
    // "Soprano TI" and "Soprano IT": the strokes of I and II have serifs that look like T or L. Two neighbours of the same name are I and II.
    { const K = Object.keys(out.names).map(Number).sort((a, b) => a - b), q = (i) => /^(\p{L}{3,})\.? ([ITLJl1|]{1,3})$/u.exec(out.names[i] || ''); for (const i of K) { const a = q(i), b = q(i + 1); if (a && b && a[1] === b[1] && !q(i + 2) && (a[2] === b[2] || /[TLJl1|]/.test(a[2] + b[2]))) { out.names[i] = a[1] + ' I'; out.names[i + 1] = a[1] + ' II'; } else if (a && !(q(i - 1) && q(i - 1)[1] === a[1]) && /[TLJl1|]/.test(a[2])) out.names[i] = a[1] + (a[2].length > 1 ? ' II' : ' I'); } }
    // both voices on one staff: "Soprano I, II", read as "Soprano LT,"
    for (const i of Object.keys(out.names)) { const m = /^(\p{L}{3,})\.? ([ITLJl1|]{1,2} ?[,;] ?[ITLJl1|]{1,3}|(?!II)[ITLJl1|]{2,3} ?[,;])$/u.exec(out.names[i]); if (m) out.names[i] = m[1] + ' I, II'; }
    // "Basso I I": one stroke too many, or a II torn apart – the other names tell
    for (const i of Object.keys(out.names)) { const m = /^(.*\p{L}) I I$/u.exec(out.names[i]); if (m) out.names[i] = m[1] + (Object.values(out.names).includes(m[1] + ' II') ? ' I' : ' II'); }
  }
  if (res.systems.some((sy) => sy.staves.length > 1)) out.rim = await margin(res).catch((e) => (console.warn('Namen am Rand:', e), {}));
  // a full score: which instrument every line is, on every page (js/omrpartitur.js)
  if (res.systems.some((sy) => sy.staves.length >= 7)) {
    const z2 = Math.max(1, Math.min(3, 34 / S)), rows = {}; await Promise.all(res.systems.map(async (sy) => {
      const L = sy.staves.map((i) => st[i]); await front(sy, L).catch(() => {}); if (L.filter((_, i) => rows[sy.staves[i]]).length < L.length * 0.4) await above(sy, L).catch((e) => console.warn('Namen über den Zeilen:', e));
    }));
    // small names above the beginning of every line ("Klar.(B)"): these strips stand one below the other in one picture
    async function above(sy, L) {
      const h = Math.ceil(S * 2.9), w = Math.ceil(S * 9.5), H = h + Math.ceil(S * 0.9), g = { w, h: H * L.length, gray: new Uint8ClampedArray(w * H * L.length).fill(255) };
      L.forEach((s, i) => { const x0 = Math.round(s.left / k + S * 0.6), t = Math.round(s.topAt(s.left + S0 * 3) / k - S * 0.25), lim = i ? L[i - 1].botAt(s.left + S0 * 3) / k + S * 0.3 : 0; for (let y = 0; y < h; y++) { const Y = t - h + y; if (Y < lim || Y >= full.h) continue; for (let x = 0; x < w; x++) if (x0 + x >= 0 && x0 + x < full.w) g.gray[(i * H + y) * w + x] = full.gray[Y * full.w + x0 + x]; } });
      const W = (await Promise.all([11, 6].map((m) => words(cutSoft(g, 0, 0, g.w, g.h, z2), m).catch(() => [])))).flat(), at = L.map(() => []); for (const q of W) { const i = Math.floor((q.y0 + q.y1) / 2 / H); if (at[i]) at[i].push(q); }
      L.forEach((_, i) => { if (rows[sy.staves[i]]) return; const l = at[i].sort((a, b) => a.x0 - b.x0).filter((q) => q.x0 < S * 7.5 && q.c > 30), n = l.filter((q) => q.t.replace(/[^\p{L}]/gu, '').length > 1 && !/^tr\W*$/.test(q.t)), a = n.length && kindOf(n); if (a && a.k && n[0].x0 < S * 4 && !/^(s|a|t|b|cassa)$/.test(a.k)) { const t = tuneOf(l); rows[sy.staves[i]] = t ? { ...a, tune: t } : a; } });
    }
    async function front(sy, L) {
      const x1 = Math.min(...L.map((s) => s.left)) / k - S * 0.6, y0 = L[0].pts[0].t / k - S * 2, y1 = L[L.length - 1].pts[0].b / k + S * 2; if (x1 < S * 2) return;
      const W = (await Promise.all([11, 6].map((m) => words(cutSoft(full, 0, Math.max(0, y0), x1, Math.min(full.h, y1), z2), m).then(scale).catch(() => [])))).flat(), mid = (s) => (s.pts[0].t + s.pts[0].b) / 2;
      const at = L.map(() => []), two = L.map(() => []); // a name between two lines (bracket) belongs to both
      for (const q of W) { const y = (q.y0 + q.y1) / 2; let b = 0; L.forEach((s, i) => { if (Math.abs(mid(s) - y) < Math.abs(mid(L[b]) - y)) b = i; }); const d = y - mid(L[b]), o = b + Math.sign(d); if (Math.abs(d) < S0 * 3) at[b].push(q); if (Math.abs(d) > S0 * 2.2 && L[o] && Math.abs(d) < S0 * 8) { two[b].push(q); two[o].push(q); } }
      L.forEach((_, i) => { const a = kindOf(at[i]), r = a && a.k ? a : kindOf(two[i]) || a; if (r) { const t = tuneOf(at[i].length ? at[i] : two[i]); rows[sy.staves[i]] = t ? { ...r, tune: t } : r; } });
    }
    out.rows = rows;
  }
  // the names of voices at their lines ("Solo", "Kinderchor", "Sopr." and "Alt" at one staff), in every system
  for (const q of A) {
    const t = q.c > 40 && q.y1 - q.y0 < S0 * 3 && labelOf(q.t); if (!t) continue; const x = (q.x0 + q.x1) / 2, y = (q.y0 + q.y1) / 2; let b = null;
    for (const sy of res.systems) for (const i of sy.staves) { const s = st[i], X = Math.max(s.left, Math.min(s.right, x)), up = s.topAt(X) - y, dn = y - s.botAt(X), d = Math.max(up, dn * 1.4, 0) / S0; if (d < 4.5 && (!b || d < b.d) && (dn <= 0 || x < s.left + S0 * 6)) b = { i, d }; }
    if (b) { const L = out.labels || (out.labels = {}); (L[b.i] || (L[b.i] = [])).push(t); }
  }
  try { out.parts = await partHeads(); out.tempi = await tempoWords(out.parts.filter((p) => p.tempo).map((p) => p.tempo)); { const t = out.tempi.find((q) => !q.sys && q.sure); if (first && t && out.tempoText && pure(out.tempoText.split(' ')[0]) === pure(t.t.split(' ')[0])) out.bpm = t.bpm; /* an eighth or a half in front of the number */ } out.parts.forEach((p) => { delete p.tempo; }); } catch (e) { console.warn('Teile:', e); }
  const used = new Set();
  // "opt.: + some tenors", "tenors end", "alle Männer": who sings here. Such words are no lyrics
  for (const q of A) {
    if (used.has(q) || q.c < 45 || !WHO.test(pure(q.t))) continue; const y = (q.y0 + q.y1) / 2, row = [q], fit = (o) => !used.has(o) && o !== q && o.c > 20 && Math.abs((o.y0 + o.y1) / 2 - y) < S0 * 0.9;
    for (const dir of [-1, 1]) for (;;) { const e = dir < 0 ? row[0] : row[row.length - 1], o = A.find((t) => fit(t) && !row.includes(t) && (dir < 0 ? e.x0 - t.x1 < S0 * 2.6 && e.x0 > (t.x0 + t.x1) / 2 : t.x0 - e.x1 < S0 * 2.6 && t.x0 > (e.x0 + e.x1) / 2) && (CALL.test(pure(t.t)) || WHO.test(pure(t.t)) || !letters(t.t))); if (!o) break; if (dir < 0) row.unshift(o); else row.push(o); }
    if (!row.some((o) => CALL.test(pure(o.t)) && !WHO.test(pure(o.t)))) continue; for (const o of row) used.add(o); let read = row; // a word between them is easily missed: the whole line once more
    try { const a = row[0], b = row[row.length - 1], h = S * 1.1, l = (await words(cut(full, a.x0 / k - S * 0.6, y / k - h, b.x1 / k + S * 0.6, y / k + h, z * 1.3), 7)).filter((o) => o.c > 20); if (letters(l.map((o) => o.t).join('')) >= letters(row.map((o) => o.t).join('')) && l.every((o) => letters(o.t) < 3 || CALL.test(pure(o.t)) || WHO.test(pure(o.t)))) read = l; } catch (e) { /* as it was */ }
    const t = read.map((o) => o.t).join(' ').replace(/^[^\p{L}+(]+|[^\p{L}.)]+$/gu, ''); if (t) out.marks.push({ x: row[0].x0, y, t: t.slice(0, 40), who: true });
  }
  for (const q of A) { const w = q.c > 20 && known(q.t); if (w && !/^fine\b/i.test(w)) { used.add(q); const y = (q.y0 + q.y1) / 2, b = A.find((o) => o !== q && /^(poco|molto|sempre|un)$/i.test(pure(o.t)) && q.x0 - o.x1 < S0 * 1.6 && q.x0 > o.x1 - S0 * 0.3 && Math.abs((o.y0 + o.y1) / 2 - y) < S0 * 0.8); if (b) used.add(b); out.marks.push({ x: b ? b.x0 : q.x0, y, t: b && /^(rit|rall|accel|cresc|dim|decresc)/.test(w) ? pure(b.t).toLowerCase() + ' ' + w : w }); }
    // "a tempo"
    if (q.c > 30 && /^a?\s?tempo$/i.test(pure(q.t))) { const y = (q.y0 + q.y1) / 2, b = /^a/i.test(q.t) ? q : A.find((o) => /^[a@]$/i.test(o.t) && q.x0 - o.x1 < S0 * 1.6 && q.x0 > o.x1 - S0 * 0.3 && Math.abs((o.y0 + o.y1) / 2 - y) < S0); if (b) { used.add(q); used.add(b); out.marks.push({ x: b.x0, y, t: 'a tempo' }); } } }
  // where a new part of a large work begins (js/omrteile.js): print above a system that has more room than the others
  async function partHeads() {
    const l0 = Math.min(...st.map((s) => s.left)), r0 = Math.max(...st.map((s) => s.right)), O = [], small = A.filter((q) => q.c > 60 && letters(q.t) > 2).map((q) => q.y1 - q.y0).sort((a, b) => a - b), h = small[small.length >> 1] || S0 * 1.2;
    const Y = res.systems.map((sy, i) => ({ i, top: Math.min(...st[sy.staves[0]].pts.map((p) => p.t)), bot: Math.max(...st[sy.staves[sy.staves.length - 1]].pts.map((p) => p.b)) })).sort((a, b) => a.top - b.top);
    for (const [n, y] of Y.entries()) {
      const from = n ? Y[n - 1].bot + S0 * 3 : 0, room = (y.top - from) / S0; if (!n && first) { if (out.title) O.push({ sys: y.i, title: out.title, big: 9, room, top: true }); continue; } if (room < (n ? 9 : 13)) continue;
      // cheap look first: is there anything but the verses of the line before?
      let W = n ? A.filter((q) => q.y0 > from && q.y1 < y.top - S0 * 0.5) : null; if (n && !W.some((q) => q.c > 50 && letters(q.t) > 1 && (q.y1 - q.y0 > h * 1.2 || /^(nr|no)\b|^\d+\.?$|^[IVX]+\.$/i.test(q.t)))) continue;
      W = scale(await words(cutSoft(full, 0, from / k, full.w, y.top / k - S * 0.6, z), 3)).filter((q) => !sung(q)); const L = rows(W.filter((q) => q.c > 40 && !/^[^\p{L}\p{N}]+$/u.test(q.t)), S0);
      const tempo = (l) => l.w.some((q) => MAIN.test(pure(q.t))) && y.top - l.y < S0 * 6, verse = (l) => n && l.w.length > 4 && l.y < from + S0 * 3, p = partTitle(L, { S: S0, h, mid: (l0 + r0) / 2, W: r0 - l0, skip: (l) => tempo(l) || verse(l) || strokes(l.t) > 0 }); if (!p) continue;
      const q = W.find((o) => MAIN.test(pure(o.t)) && y.top - o.y1 < S0 * 5); if (q) { p.tempo = q; } O.push({ sys: y.i, room, top: !n, ...p });
    }
    return O;
  }
  // tempo words above the systems, with the metronome mark behind them
  async function tempoWords(more) {
    const O = [];
    for (const [i, sy] of res.systems.entries()) {
      const s = st[sy.staves[0]], N = [...A, ...more.filter((m) => !A.some((q) => q.c > 55 && Math.abs(q.x0 - m.x0) < S0 && Math.abs(q.y0 - m.y0) < S0 && MAIN.test(pure(q.t))))].filter((q) => (q.c > 45 || (q.t.includes('(') && TEMPO.test(pure(q.t)) && letters(q.t) > 4)) && q.y1 < s.topAt((q.x0 + q.x1) / 2) - S0 * 0.4 && q.y0 > s.topAt((q.x0 + q.x1) / 2) - S0 * 7).sort((a, b) => a.x0 - b.x0);
      for (const q of N) {
        const t = pure(q.t), more1 = !MAIN.test(t) && TEMPO.test(t); if (!(MAIN.test(t) || more1) || !/^\p{Lu}/u.test(t) || O.some((o) => o.sys === i && Math.abs(o.x - q.x0) < S0 * 14)) continue; const y = (q.y0 + q.y1) / 2, hh = q.y1 - q.y0, row = [q]; // small letters are advice for the players
        for (const o of N) { const e = row[row.length - 1]; if (o.x0 > (e.x0 + e.x1) / 2 && o.x0 - e.x1 < hh * 1.4 && Math.abs((o.y0 + o.y1) / 2 - y) < hh * 0.6 && TEMPO.test(pure(o.t))) row.push(o); } const e = row[row.length - 1]; if (more1 && row.length < 2) continue;
        const strip = cut(full, q.x0 / k - S * 0.4, y / k - S * 1.5, Math.min(full.w, e.x1 / k + S * 13), y / k + S * 1.5, z * 1.3), unit = strip ? noteUnit(strip) : 1, near = (await words(strip, 7)).map((o) => o.t).join(' '), m = /[=:\-–]\s*(?:ca\.?\s*)?(\d{2,3})\b/.exec(near) || /\(\D{0,6}(\d{2,3})\b/.exec(near), v = m ? +m[1] : 0, bpm = v >= 30 && v <= 240 ? Math.max(20, Math.round(v * unit)) : 0;
        if (more1 && !bpm && !row.some((o) => MAIN.test(pure(o.t)))) continue; // "Molto sostenuto" only counts with its metronome mark
        O.push({ sys: i, x: q.x0, t: row.map((o) => o.t.split(/[(=]/)[0].replace(/[^\p{L}.]/gu, '')).join(' '), bpm: bpm || BPM[t.toLowerCase()], ...(bpm ? { sure: true } : {}) });
      }
    }
    // a metronome mark without any word ("♩ = 120"): a number behind a "=", high above the first line. Looked at once more, larger
    for (const [i, sy] of res.systems.entries()) {
      const s = st[sy.staves[0]], up = (q) => (s.topAt((q.x0 + q.x1) / 2) - q.y1) / S0, N = A.filter((q) => up(q) > 0.6 && up(q) < 9 && q.x0 > s.left - S0 && q.x1 < s.right + S0).sort((a, b) => a.x0 - b.x0);
      for (const q of N) { const m = /(?:^|=\s*)(\d{2,3})[).]?$/.exec(q.t); if (!m || +m[1] < 30 || +m[1] > 240) continue; const y = (q.y0 + q.y1) / 2, e = q.t.includes('=') ? q : N.find((o) => o !== q && /=$/.test(o.t) && q.x0 - o.x1 < S0 * 2 && q.x0 - o.x1 > -S0 * 0.3 && Math.abs((o.y0 + o.y1) / 2 - y) < S0); const a = e ? e.x0 : q.c > 80 && q.x0 > s.left + S0 * 5 ? q.x0 - S0 * 3.4 : null; if (a == null || O.some((o) => o.sys === i && (Math.abs(o.x - a) < S0 * 16 || (a > o.x && a - o.x < S0 * 50 && o.t && o.bpm === +m[1])))) continue; // the number behind "Molto sostenuto"
        const strip = cut(full, a / k - S * 3, y / k - S * 1.6, q.x1 / k + S * 0.7, y / k + S * 1.5, z * 1.3), unit = strip ? noteUnit(strip) : 1, n = /[=:–-]\s*(\d{2,3})\b/.exec((await words(strip, 7)).map((o) => o.t).join(' ')); if (n && n[1] === m[1]) O.push({ sys: i, x: a - S0, t: '', bpm: Math.max(20, Math.round(+m[1] * unit)), sure: true }); }
    }
    return O;
  }
  const last = Math.max(...st.map((s) => s.bottom)), foot = rows(A.filter((q) => q.y0 > last + S0 * 2 && q.c > 50), S0);
  if (first) { const c = foot.find((l) => /©|copyright/i.test(l.t)); if (c) { const i = c.t.search(/©|copyright/i); out.copyright = c.t.slice(i).replace(/^[©\s]+/, '© ').slice(0, 120); }
    // editor, publisher, duration …
    const more = foot.filter((l) => l !== c && l.c > 60 && letters(l.t) >= 5 && /herausgeber|hrsg|herausgegeben|edited|editor|dauer|duration|durée|min\.|verlag|edition|publish|rechte|rights|droits/i.test(l.t)).map((l) => l.t.slice(0, 100)); if (more.length) out.copyright = [out.copyright, ...more].filter(Boolean).join(' · ').slice(0, 320); }
  // chord names: a row of them above a staff, above the melody (lead sheets) as well as above the piano under a choir. Only where
  // most of what stands in the row is a chord; read once more, bigger and with their letters only
  const rowsOfChords = [];
  { const letter = (q) => q.c > 35 && !/^[^\p{L}\p{N}]*$/u.test(q.t) && !known(q.t), found = [];
    res.systems.forEach((sy) => sy.staves.forEach((i, j) => {
      const s = st[i], up = j ? st[sy.staves[j - 1]] : null, L = A.filter((q) => !used.has(q) && letter(q)).map((q) => { const x = (q.x0 + q.x1) / 2, y = (q.y0 + q.y1) / 2; return { q, x, y, d: (s.topAt(x) - y) / S0 }; }).filter((o) => o.x > s.left - S0 && o.x < s.right + S0 && o.d > 0.8 && o.d < 7 && (!up || o.y > up.botAt(o.x) + S0 * 0.5));
      const C = L.filter((o) => chordOf(o.q.t)).sort((a, b) => a.d - b.d), G = []; for (const o of C) { const g = G[G.length - 1]; if (g && o.d - g.v[g.v.length - 1] < 0.8) { g.v.push(o.d); g.l.push(o); } else G.push({ v: [o.d], l: [o] }); }
      const g = G.sort((a, b) => b.l.length - a.l.length)[0]; if (!g) return; const d = g.v[g.v.length >> 1], all = L.filter((o) => Math.abs(o.d - d) < 1 && letters(o.q.t) + (/\d/.test(o.q.t) ? 1 : 0) > 0);
      const sure = g.l.filter((o) => /\d|[b#]|maj|dim|sus/.test(o.q.t.slice(1))).length; found.push({ i, j, d, l: g.l, all, sure });
    }));
    const good = found.filter((f) => f.l.length > f.all.length * 0.55), N = (j) => good.filter((f) => f.j === j).reduce((n, f) => n + f.l.length, 0);
    for (const f of good) {
      if (!(N(f.j) >= 4 || (f.l.length > 1 && f.sure > 1)) || !f.sure && f.j) continue; const s = st[f.i], h = Math.max(...f.l.map((o) => o.q.y1 - o.q.y0)); let W = f.l.map((o) => o.q);
      try { // the strip follows the staff
        const pic = strip(s, f.d, Math.max(S * 1.15, (h / k) * 0.8)), more = (await words(pic, 11, 'ABCDEFGHabdgijmnsu#0123456789/()+-.N')).map((q) => ({ ...q, t: chordOf(q.t) })).filter((q) => q.t && q.c > 25);
        for (const q of more) { const o = W.find((w) => w.x0 < q.x1 && w.x1 > q.x0); if (!o) { if (q.c > 55 && q.t.length > 1 && !f.all.some((w) => w.q.x0 < q.x1 && w.q.x1 > q.x0 && w.q.c > 60)) W.push(q); } else if (q.c > o.c + 6 || (q.c > o.c - 10 && q.t.length > chordOf(o.t).length)) { W = W.filter((w) => !(w.x0 < q.x1 && w.x1 > q.x0)); W.push(q); } }
      } catch (e) { console.warn('Akkorde:', e); }
      W = await islandsOf(s, f.d, h, W, f.all.map((o) => o.q)).catch((e) => (console.warn('Akkorde:', e), W));
      W.sort((a, b) => a.x0 - b.x0); (out.chords = out.chords || []).push(...W.map((q) => { const x = (q.x0 + q.x1) / 2; return { x: q.x0, y: s.topAt(x) - f.d * S0, t: chordOf(q.t), staff: f.i }; }).filter((q) => q.t !== 'N.C.')); rowsOfChords.push(f);
      for (const o of f.all) used.add(o.q);
    }
    // a system whose few chords were not enough: when the others have them above their first line, it has them, too
    { const sureRow = rowsOfChords.some((f) => !f.j); for (const sy of res.systems) {
      const i = sy.staves[0]; if (rowsOfChords.some((f) => f.i === i)) continue; const f = found.find((q) => q.i === i), D = rowsOfChords.filter((q) => !q.j).map((q) => q.d).sort((a, b) => a - b), d = f ? f.d : D[D.length >> 1], n = { ok: 0, all: 0 }; if (d == null) continue;
      const W = await islandsOf(st[i], d, S0 * 1.2, [], [], n).catch(() => []); if (W.length < (sureRow ? 2 : 3) || n.ok < n.all * 0.7) continue; (out.chords = out.chords || []).push(...W.map((q) => ({ x: q.x0, y: st[i].topAt((q.x0 + q.x1) / 2) - d * S0, t: q.t, staff: i })).filter((q) => q.t !== 'N.C.')); rowsOfChords.push({ i, j: 0, d, l: [], all: [], sure: 1 }); for (const q of f ? f.all : []) used.add(q.q);
    } }
    await strayChords().catch((e) => console.warn('Akkorde:', e)); }
  // single letters in a wide row ("A   D/A   G") are easily missed: the pieces of ink in the row are put close together and read once more
  async function islandsOf(s, d, h, W, all, count = null) {
    const half = Math.max(S * 1.2, (h / k) * 1.05), x0 = Math.max(0, Math.round(s.left / k - S)), x1 = Math.min(full.w, Math.round(s.right / k + S)), w = x1 - x0, H = Math.ceil(half * 2), g = new Uint8ClampedArray(w * H).fill(255), v = [];
    for (let x = 0; x < w; x++) { const c = Math.round((s.topAt((x + x0) * k) - d * S0) / k - half); for (let y = 0; y < H; y++) { const Y = c + y; if (Y >= 0 && Y < full.h) { g[y * w + x] = full.gray[Y * full.w + x + x0]; if (!((x + y) % 7)) v.push(g[y * w + x]); } } }
    v.sort((a, b) => a - b); const paper = v[Math.floor(v.length * 0.8)], ink = v[Math.floor(v.length * 0.004)]; if (!(paper - ink > 50)) return W; const T = paper - (paper - ink) * 0.45, on = new Uint8Array(w * H), C = [];
    for (let p = 0; p < w * H; p++) { if (on[p] || g[p] >= T) continue; const l = [p], c = { x0: w, x1: 0, y0: H, y1: 0 }; on[p] = 1; while (l.length) { const o = l.pop(), x = o % w, y = (o - x) / w; if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x; if (y < c.y0) c.y0 = y; if (y > c.y1) c.y1 = y; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const X = x + a, Y = y + b, r = Y * w + X; if (X >= 0 && Y >= 0 && X < w && Y < H && !on[r] && g[r] < T) { on[r] = 1; l.push(r); } } } if (c.y0 > 0 && c.y1 < H - 1 && c.x1 - c.x0 < S * 2.2) C.push(c); }
    C.sort((a, b) => a.x0 - b.x0); const I = []; for (const c of C) { const o = I[I.length - 1]; if (o && c.x0 - o.x1 < S * 0.75) { o.x1 = Math.max(o.x1, c.x1); o.y0 = Math.min(o.y0, c.y0); o.y1 = Math.max(o.y1, c.y1); } else I.push({ ...c }); }
    const P = I.filter((o) => o.y1 - o.y0 > S * 0.65 && o.x1 - o.x0 < S * 7); if (!P.length || P.length > 60) return W; const gap = Math.round(S * 1.8), rows = [[]]; let at = gap; for (const o of P) { const l = o.x1 - o.x0 + gap; if (at + l > S * 50) { rows.push([]); at = gap; } o.at = at; rows[rows.length - 1].push(o); at += l; }
    const got = (await Promise.all(rows.map(async (row) => {
      const z1 = row[row.length - 1], ww = z1.at + z1.x1 - z1.x0 + gap, n = { w: ww, h: H, gray: new Uint8ClampedArray(ww * H).fill(255) }; for (const o of row) for (let y = o.y0; y <= o.y1; y++) for (let x = o.x0; x <= o.x1; x++) n.gray[y * ww + o.at + x - o.x0] = Math.min(255, (g[y * w + x] * 255) / paper);
      const R = await words(cutSoft(n, 0, 0, ww, H, Math.max(1, Math.min(4, 34 / S))), 7); /* with a list of letters it gives up on such a row */ return row.map((o) => { const q = R.filter((r) => { const x = (r.x0 + r.x1) / 2; return x > o.at - gap / 2 && x < o.at + o.x1 - o.x0 + gap / 2; }); return { o, raw: q.map((r) => r.t).join(''), c: q.length ? Math.min(...q.map((r) => r.c)) : 0 }; });
    }))).flat().filter((q) => !/^\d{2,3}$/.test(q.raw)); // the number of the bar at the start
    for (const q of got) { q.t = chordOf(q.raw === '6' ? 'G' : q.raw); if ((!q.t || /M$/.test(q.t)) && q.o.x1 - q.o.x0 > S * 1.2) { q.t = ''; q.again = true; } }
    if (got.filter((q) => q.t).length >= got.length * 0.25) await Promise.all(got.filter((q) => q.again).slice(0, 12).map(async (q) => { const { o } = q, m = Math.round(S * 0.8), one = { w: o.x1 - o.x0 + 1 + m * 2, h: o.y1 - o.y0 + 1 + m * 2 }; one.gray = new Uint8ClampedArray(one.w * one.h).fill(255); for (let y = o.y0; y <= o.y1; y++) for (let x = o.x0; x <= o.x1; x++) one.gray[(y - o.y0 + m) * one.w + x - o.x0 + m] = Math.min(255, (g[y * w + x] * 255) / paper); const R = await words(cutSoft(one, 0, 0, one.w, one.h, Math.max(1, Math.min(5, 44 / S))), 7, 'ABCDEFGHabdgijmnsu#0123456789/()+-.N'); q.raw2 = R.map((r) => r.t).join(''); q.t = chordOf(q.raw2); q.c = R.length ? Math.min(...R.map((r) => r.c)) : 0; }));
    if (count) { count.all = got.length; count.ok = got.filter((q) => q.t).length; }
    const ok = got.filter((q) => q.t).length; if (ok < got.length * 0.5) return W;
    for (const { o, t, c } of got) { if (!t) continue; const a = (o.x0 + x0) * k, b = (o.x1 + x0) * k, hit = (q) => q.x0 < b && q.x1 > a; if (W.some(hit)) continue; if (t.length < 2 && all.some((q) => hit(q) && q.c > 60 && !chordOf(q.t))) continue; W.push({ t, c, x0: a, x1: b, y0: 0, y1: h }); }
    return W;
  }
  // A page with chord names: some stand alone above their line, others higher or lower than the rest (over a slur, a word). Every
  // piece of ink around that height is read by itself, and has to be as tall as the chords already found
  async function strayChords() {
    const size0 = (f) => res.systems.find((sy) => sy.staves.includes(f.i)).staves.length, n0 = rowsOfChords.filter((f) => !f.j).length, low = n0 * 2 < rowsOfChords.length; // above the first line, or above the piano (counted from below)
    const from = {}; if (low) for (const f of rowsOfChords) if (f.j) { const e = size0(f) - f.j; from[e] = (from[e] || 0) + 1; } const e0 = low ? +Object.entries(from).sort((a, b) => b[1] - a[1])[0][0] : 0;
    const R0 = rowsOfChords.filter((f) => (low ? f.j && size0(f) - f.j === e0 : !f.j)); if (!R0.some((f) => f.sure) || (out.chords || []).length < 3) return;
    const mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1], d0 = mid(R0.map((f) => f.d)), todo = [];
    res.systems.forEach((sy, n) => {
      if (low && sy.staves.length <= e0) return; const i = sy.staves[low ? sy.staves.length - e0 : 0], over = low ? st[sy.staves[sy.staves.length - e0 - 1]] : null, s = st[i], x0 = Math.max(0, Math.round(s.left / k)), x1 = Math.min(full.w, Math.round(s.right / k + S * 0.5)), w = x1 - x0, H = Math.round(S * 7), g = new Uint8ClampedArray(w * H).fill(255), v = [];
      const up = (x) => Math.round((s.topAt((x + x0) * k) - d0 * S0) / k - S * 3.8); for (let x = 0; x < w; x++) { const c = up(x), lid = over ? over.botAt((x + x0) * k) / k + S : 0; for (let y = 0; y < H; y++) { const Y = c + y; if (Y >= lid && Y < full.h) { g[y * w + x] = full.gray[Y * full.w + x + x0]; if (!((x + y) % 7)) v.push(g[y * w + x]); } } }
      if (!v.length) return; v.sort((a, b) => a - b); const paper = v[Math.floor(v.length * 0.8)], ink = v[Math.floor(v.length * 0.004)]; if (!(paper - ink > 50)) return; const T = paper - (paper - ink) * 0.45, on = new Uint8Array(w * H), C = [];
      for (let p = 0; p < w * H; p++) { if (on[p] || g[p] >= T) continue; const l = [p], c = { x0: w, x1: 0, y0: H, y1: 0, l: [] }; on[p] = 1; while (l.length) { const o = l.pop(), x = o % w, y = (o - x) / w; c.l.push(o); if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x; if (y < c.y0) c.y0 = y; if (y > c.y1) c.y1 = y; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const X = x + a, Y = y + b, q = Y * w + X; if (X >= 0 && Y >= 0 && X < w && Y < H && !on[q] && g[q] < T) { on[q] = 1; l.push(q); } } } if (c.y0 > 0 && c.y1 < H - 1 && c.x1 - c.x0 < S * 2.6 && c.y1 - c.y0 < S * 3.2) C.push(c); }
      C.sort((a, b) => a.x0 - b.x0); const I = []; for (const c of C) { const o = I.find((q) => c.x0 - q.x1 < S * 0.75 && c.y0 < q.y1 + S * 0.1 && c.y1 > q.y0 - S * 0.1); if (o) { o.x1 = Math.max(o.x1, c.x1); o.y0 = Math.min(o.y0, c.y0); o.y1 = Math.max(o.y1, c.y1); o.p.push(c); } else I.push({ x0: c.x0, x1: c.x1, y0: c.y0, y1: c.y1, p: [c] }); }
      for (const o of I) { const cap = Math.max(...o.p.map((c) => c.y1 - c.y0)); if (cap < S * 0.7 || o.x1 - o.x0 > S * 7 || o.x1 - o.x0 < S * 0.4) continue; const a = (o.x0 + x0) * k, b = (o.x1 + x0) * k, y = (up((o.x0 + o.x1) / 2) + (o.y0 + o.y1) / 2) * k; todo.push({ n, i, o, g, w, paper, cap, a, b, y, old: (out.chords || []).some((c) => c.staff === i && c.x > a - S0 * 1.5 && c.x < b + S0 * 1.5) }); }
    });
    const tall = todo.filter((q) => q.old).map((q) => q.cap); if (tall.length < 3) return; const size = (c) => tall.some((q) => Math.abs(q - c) <= Math.max(1, c * 0.04));
    const see = todo.filter((q) => !q.old && size(q.cap) && !A.some((o) => o.c > 60 && !chordOf(o.t) && letters(o.t) > 1 && o.x0 < q.b && o.x1 > q.a && o.y0 < q.y && o.y1 > q.y)).slice(0, 60);
    await Promise.all(see.map(async ({ i, o, g, w, paper, a, b, y }) => {
      const m = Math.round(S * 0.8), one = { w: o.x1 - o.x0 + 1 + m * 2, h: o.y1 - o.y0 + 1 + m * 2 }; one.gray = new Uint8ClampedArray(one.w * one.h).fill(255); for (const c of o.p) for (const p of c.l) { const x = p % w, Y = (p - x) / w; one.gray[(Y - o.y0 + m) * one.w + x - o.x0 + m] = Math.min(255, (g[p] * 255) / paper); }
      const pic = () => cutSoft(one, 0, 0, one.w, one.h, Math.max(1, Math.min(5, 44 / S))), W = await words(pic(), 7, 'ABCDEFGHabdgijmnsu#0123456789/()+-.N'), raw = W.map((q) => q.t).join(''), t = chordOf(raw === '6' ? 'G' : raw), c = W.length ? Math.min(...W.map((q) => q.c)) : 0; if (!t || t === 'N.C.' || (low && t.length < 2)) return; // between the voices and the piano a single letter can be a word of the song
      if (c < (t.length < 2 ? 80 : 70)) { const V = await words(pic(), 8); const u = V.map((q) => q.t).join(''); if (chordOf(u === '6' ? 'G' : u) !== t || Math.max(c, ...V.map((q) => q.c)) < 55) return; } // in doubt two readings have to agree
      (out.chords = out.chords || []).push({ x: a, y, t, staff: i }); for (const q of A) if (chordOf(q.t) && q.x0 < b && q.x1 > a && q.y0 < y && q.y1 > y) used.add(q);
    }));
  }
  function strip(s, d, half) { // the part of the page above a staff, straightened
    const x0 = Math.max(0, Math.round(s.left / k - S)), x1 = Math.min(full.w, Math.round(s.right / k + S)), w = x1 - x0, H = Math.ceil(half * 2), g = new Uint8ClampedArray(w * H).fill(255);
    for (let x = 0; x < w; x++) { const c = (s.topAt((x + x0) * k) - d * S0) / k - half; for (let y = 0; y < H; y++) { const Y = c + y, j = Math.floor(Y), f = Y - j; if (j >= 0 && j < full.h - 1) g[y * w + x] = full.gray[j * full.w + x + x0] * (1 - f) + full.gray[(j + 1) * full.w + x + x0] * f; } }
    const c = cut({ gray: g, w, h: H }, 0, 0, w, H, Math.max(1, Math.min(4, 34 / S))), b = c.back; c.back = (q) => { const o = b(q); return { ...o, x0: (o.x0 + x0) * k, x1: (o.x1 + x0) * k, y0: o.y0 * k, y1: o.y1 * k }; }; return c;
  }
  Object.assign(out, await above); P(0.5);
  // big letters in the margin: the sections of the sheet (setting A, setting B)
  { const side = (sy) => { const L = sy.staves.map((i) => st[i]); return { x: Math.min(...L.map((s) => s.left)), y0: Math.min(...L.map((s) => s.pts[0].t)), y1: Math.max(...L.map((s) => s.pts[0].b)) }; }, big = (q, b) => /^[A-H]$/.test(q.t) && q.y1 - q.y0 > S0 * 2.6 && q.y1 - q.y0 < S0 * 7 && q.x1 < b.x && b.x - q.x1 < S0 * 12 && (q.y0 + q.y1) / 2 > b.y0 && (q.y0 + q.y1) / 2 < b.y1, F = res.systems.map((sy) => { const b = side(sy), q = A.find((o) => o.c > 75 && big(o, b)); return q ? q.t : ''; });
    if (F.some(Boolean) && !(out.reh || []).length) { // the others are looked for one by one: a single sign of the same size
      const hF = Math.max(...res.systems.flatMap((sy) => { const b = side(sy); return A.filter((o) => o.c > 75 && big(o, b)).map((o) => o.y1 - o.y0); })) / k, zF = 34 / hF;
      await Promise.all(res.systems.map(async (sy, i) => {
        const b = side(sy); if (F[i] || b.x / k < S * 3) return; const c = await cutSoft(full, Math.max(0, b.x / k - S * 9), b.y0 / k, b.x / k - S * 0.8, b.y1 / k, zF); if (!c) return;
        const o = signs(c).filter((q) => q.h > 34 * 0.72 && q.h < 34 * 1.3 && q.w > 34 * 0.35 && q.w < 34 * 1.4 && q.n > q.w * q.h * 0.15 && q.x1 < c.width - 23 && q.x0 > 21); if (o.length !== 1) return;
        const r = await shortText(c, o[0].x0 - 2, o[0].y0 - 2, o[0].x1 + 2, o[0].y1 + 2, o[0].h, 'ABCDEFGH').catch(() => null); if (r && /^[A-H]$/.test(r.t) && r.c > 60) F[i] = r.t;
      }));
      const L = F.map((t, sys) => ({ sys, t })).filter((q) => q.t); if (L.length > 1 && L.every((q, i) => !i || q.t > L[i - 1].t)) out.reh = L.map(({ sys, t }) => { const s = st[res.systems[sys].staves[0]], x = Math.min(...s.H.map((h) => h.x), s.right) - S0 * 0.5; return { sys, x, x0: x, t, box: false }; });
    } }
  // lyrics: rows of words below a staff, at about the same distance everywhere on the page
  const at = []; // {i, d}
  res.systems.forEach((sy) => sy.staves.forEach((i, j) => {
    const s = st[i];
    const big = A.filter((q) => !used.has(q) && letters(q.t) >= 2 && q.c > 60 && (() => { const x = (q.x0 + q.x1) / 2, y = (q.y0 + q.y1) / 2; return x > s.left && x < s.right + S0 * 2 && y > s.botAt(x) + S0 * 0.6 && y < Math.min(s.botAt(x) + S0 * 24, ...st.filter((t) => t !== s && t.topAt(x) > s.botAt(x)).map((t) => t.topAt(x) - S0 * 0.4)); })())
      .map((q) => ({ d: ((q.y0 + q.y1) / 2 - s.botAt((q.x0 + q.x1) / 2)) / S0, x: [q.x0, q.x1] })).sort((a, b) => a.d - b.d);
    let c = null; for (const { d, x } of big) { if (c && d - c.d < 0.75) { c.n++; c.v.push(d); c.xs.push(x); c.d = c.v[c.v.length >> 1]; } else { c = { i, j, d, n: 1, v: [d], xs: [x] }; at.push(c); } }
  }));
  // "divisi": two voices on one staff, the words of the upper one stand above it. They are far away from the words of the staff before
  const ups = [], parted = (s) => { const u = s.H.filter((h) => h.attr.up > 0.5), d = s.H.filter((h) => h.attr.down > 0.5 || h.k === 'w'); return u.filter((a) => d.some((b) => a !== b && Math.abs(a.x - b.x) < S0 * 0.9 && b.pos > a.pos)).length >= 2; };
  res.systems.forEach((sy) => sy.staves.forEach((i, j) => {
    const lo = sy.staves[j + 1]; if (lo == null || !parted(st[lo])) return; const x = (st[i].left + st[i].right) / 2, room = (st[lo].topAt(x) - st[i].botAt(x)) / S0, L = at.filter((c) => c.i === i).sort((a, b) => a.d - b.d), own = at.some((c) => c.i === lo);
    L.forEach((c, n) => {
      const o = L[n - 1], u = room - c.d, W = c.xs.map(([a, b]) => ({ x: (a + b) / 2, x0: a })); if (u < 0.8 || u > 11 || u > c.d * 1.6 || (sy.staves.length < 3 && !own)) return;
      if (o && !o.up ? c.d - o.d >= (own ? 2.6 : 3.2) : W.length > 2 ? fits(W, st[lo], S0) > fits(W, st[i], S0) + 0.25 : u < c.d * 0.5) { c.up = lo; ups.push(c); }
    });
  }));
  // the other systems have the words of this voice below it at the same distance: here as well
  for (const c of [...ups]) if (!at.some((o) => o.i === c.i && o !== c && o.d < c.d) && at.some((o) => o.j === c.j && o.i !== c.i && !ups.includes(o) && Math.abs(o.d - c.d) < 1)) { delete c.up; ups.splice(ups.indexOf(c), 1); }
  for (const c of ups) at.splice(at.indexOf(c), 1);
  for (const o of over) ups.push({ i: o.i, j: 0, d: -o.up - (st[o.i].bottom - st[o.i].top) / S0, n: o.xs.length, v: [o.up], xs: o.xs, up: o.i });
  // often only one voice of several has words: compared with the notes of the same place in every system
  const onsets = (s) => { let n = 0, l = -1e9; for (const x of s.H.map((h) => h.x).sort((a, b) => a - b)) if (x - l > S0) { n++; l = x; } return n; };
  // in an unusual place, only here and there: read as well, then the notes decide
  const good = at.filter((c) => {
    const sib = at.filter((o) => o.j === c.j && Math.abs(o.d - c.d) < 1.6), n = sib.reduce((a, o) => a + o.n, 0), N = [...new Set(sib.map((o) => o.i))].reduce((a, i) => a + onsets(st[i]), 0);
    return n >= 4 && n > N * 0.16 && (c.n >= 3 || sib.some((o) => o !== c && o.n >= 4));
  });
  const span = (c) => [Math.min(...c.xs.map((x) => x[0])), Math.max(...c.xs.map((x) => x[1]))], apart = (a, b) => { const [p, q] = [span(a), span(b)]; return p[1] < q[0] + S0 || q[1] < p[0] + S0; }; // side by side, not above each other
  const ok = [...good, ...at.filter((c) => !good.includes(c) && c.n >= 2)];
  // a stray word a little higher or lower belongs to the row, it is no row of its own
  for (const c of [...ok].sort((a, b) => a.n - b.n)) { const o = ok.find((q) => q !== c && q.i === c.i && Math.abs(q.d - c.d) < 1.35 && (q.n > c.n * 2.2 || Math.abs(q.d - c.d) < 1.05) && !(c.n >= 2 && Math.abs(q.d - c.d) > 0.9 && apart(q, c))); if (o) ok.splice(ok.indexOf(c), 1); }
  // a footer or a remark is no verse: with several sung lines on the page the distance comes up more than once
  if (new Set(good.map((c) => c.i)).size >= 4) for (const c of [...good]) if (!good.some((o) => o.i !== c.i && Math.abs(o.d - c.d) < 0.9)) good.splice(good.indexOf(c), 1);
  // the verses lie close together: what follows after a wide gap is something else
  for (const i of new Set(ok.map((c) => c.i))) { const l = ok.filter((c) => c.i === i).sort((a, b) => a.d - b.d), g = l.slice(1).map((c, n) => c.d - l[n].d), m = [...g].sort((a, b) => a - b)[(g.length - 1) >> 1]; const e = g.findIndex((x, n) => n && x > Math.max(3.1, m * 1.5)); if (e > 0) for (const c of l.slice(e + 1)) { ok.splice(ok.indexOf(c), 1); if (good.includes(c)) good.splice(good.indexOf(c), 1); } }
  // rows the first look missed (sung syllables that are no words, one verse of several): looked for where the other systems and voices have theirs
  // the look at the whole page gave nothing (too big for a small device): the rows are found by their ink alone
  if (A1.length < 4) for (const sy of res.systems) for (const [j, i] of sy.staves.entries()) {
    const s = st[i], lo = st[sy.staves[j + 1]], x = (s.left + s.right) / 2, room = lo ? (lo.topAt(x) - s.botAt(x)) / S0 : 9;
    for (const d of [2.6, 4.2, 5.4]) {
      if (d > room - 0.8) break; await breath(); const R = await lyricRow(full, s, st, k, d, 1.3, S, Math.max(z, Math.min(3.4, 36 / S))); if (!R || R.d < 0.9 || ok.some((c) => c.i === i && Math.abs(c.d - R.d) < 1.2)) continue;
      const q = R.chunks.filter((c) => c.k > 1), on = onsets(s); if (q.length < 3 || q.length < R.chunks.length * 0.4 || R.chunks.length > on * 1.5 + 2) continue;
      const c = { i, j, d: R.d, n: q.length, v: [R.d], xs: q.map((c) => [R.back(c.x0), R.back(c.x1)]) }; ok.push(c); good.push(c);
    }
  }
  if (good.length) {
    const per = {}; for (const c of good) { const k = c.j + ':' + c.i; (per[k] = per[k] || []).push(c.d); } const ref = {}; for (const [k, l] of Object.entries(per)) { const j = +k.split(':')[0]; l.sort((a, b) => a - b); if (!ref[j] || l.length > ref[j].length) ref[j] = l; }
    for (const sy of res.systems) for (const [j, i] of sy.staves.entries()) {
      const s = st[i], lo = st[sy.staves[j + 1]], x = (s.left + s.right) / 2, room = lo ? (lo.topAt(x) - s.botAt(x)) / S0 : 26, mine = ok.filter((c) => c.i === i);
      const want = ref[j] || (sy.staves.length > 2 && !mine.length ? [2.6, 4.4] : []);
      for (const d of want) {
        const over = ref[j] && ref[j].length > 1 ? 0.95 : 1.35; if (d > room - 0.8 || ok.some((c) => c.i === i && Math.abs(c.d - d) < over)) continue; await breath();
        const R = await lyricRow(full, s, st, k, d, over < 1 ? 0.95 : 1.45, S, Math.max(z, Math.min(3.4, 36 / S))); if (!R || R.d < 0.9 || !R.chunks.length || ok.some((c) => c.i === i && Math.abs(c.d - R.d) < over - 0.15)) continue;
        for (const o of ok) if (o.i === i && Math.abs(o.d - R.d) < 1.75) { const [a, b] = span(o); R.chunks = R.chunks.filter((q) => R.back(q.x1) < a - S0 * 0.5 || R.back(q.x0) > b + S0 * 0.5); } // the common line beside it
        const n = R.chunks.filter((q) => q.k > 1).length, few = ref[j] && (onsets(s) < 5 || over < 1); if (few ? !n || R.chunks.length > onsets(s) + 2 : n < 3 || n < R.chunks.length * 0.4) continue;
        const c = { i, j, d: R.d, n, v: [R.d], few, xs: R.chunks.filter((q) => q.k > 1).map((q) => [R.back(q.x0), R.back(q.x1)]) }; ok.push(c); if (ref[j]) good.push(c);
      }
    }
  }
  ok.push(...ups.filter((c) => !ok.some((o) => o.i === c.i && Math.abs(o.d - c.d) < 0.8)));
  // a row of chords above the staff below is no text
  for (const c of [...ok]) if (rowsOfChords.some((f) => { const s = st[c.i], t = st[f.i], x = (s.left + s.right) / 2; return Math.abs(s.botAt(x) + c.d * S0 - (t.topAt(x) - f.d * S0)) < S0 * 1.05; })) { ok.splice(ok.indexOf(c), 1); if (good.includes(c)) good.splice(good.indexOf(c), 1); }
  if (ok.length) {
    let done = 0;
    // two rows closer together than lines of text can be: probably one, whose words were seen at different heights. Read once more in the middle
    for (const c of [...ok]) { const o = ok.find((q) => q.i === c.i && !q.of && q.d > c.d && q.d - c.d < 1.7 && !apart(q, c)); if (o && !c.of && !c.up && !o.up) ok.push({ ...c, d: (c.d * c.n + o.d * o.n) / (c.n + o.n), n: c.n + o.n, of: [c, o] }); }
    const read = await Promise.all(ok.map(async (c, no) => { for (let i = 0; i <= no; i++) await breath(); // every row on its own, bigger: far fewer slips
      const s = st[c.i], side = ok.filter((o) => o !== c && o.i === c.i && !o.of && !c.of && Math.abs(o.d - c.d) < 1.75 && apart(o, c)).map(span), gap = Math.min(...ok.filter((o) => o.i === c.i && o !== c && !o.of && !(c.of && c.of.includes(o)) && !apart(o, c)).map((o) => Math.abs(o.d - c.d)), 9);
      const look = async (pic) => { const R = await lyricRow(pic, s, st, k, c.d, Math.min(1.45, gap * 0.62), S, Math.max(z, Math.min(3.4, 36 / S))); if (!R) return []; const l = await lyricWords(R), edge = l.filter((q) => q.x0 < s.left + S0 * 1.6 && q.x0 > s.left - S0 * 2.5 && letters(q.t) > 1 && q.c > 35).length, w = l.filter((q) => q.x > s.left + S0 * 2.4 && !side.some(([a, b]) => q.x1 > a - S0 * 0.5 && q.x0 < b + S0 * 0.5)); w.no = l.no; w.edge = edge && !l.some((q) => q.hy); return w; };
      let w = []; try { w = await look(full); } catch (e) { try { w = await look(full); } catch (er) { console.warn('Zeile mit Text:', er); } } const mean = (l) => l.reduce((a, q) => a + q.c * q.t.length, 0) / (l.reduce((a, q) => a + q.t.length, 0) + 4);
      if (fixed !== full && mean(w) < 80) { const o = await look(fixed); if (mean(o) > mean(w) + 3) { if (!o.no) o.no = w.no; w = o; } } // letters without ink inside: the repaired picture can be the better one
      P(0.5 + (0.4 * ++done) / ok.length);
      return { c, w };
    }));
    // "letus": two words that stand side by side elsewhere on the page
    { const two = new Map(); for (const { w } of read) w.forEach((q, i) => { const o = w[i + 1]; if (o && !q.hy && /^\p{L}{2,}$/u.test(q.t) && /^\p{L}{2,}$/u.test(o.t)) { const k = (q.t + o.t).toLowerCase(), e = two.get(k) || { n: 0, l: q.t.length }; e.n++; two.set(k, e); } });
      for (const { w } of read) for (let i = w.length - 1; i >= 0; i--) { const q = w[i], e = two.get(q.t.toLowerCase()); if (!e || e.n < 2) continue; const c = q.x0 + ((q.x1 - q.x0) * e.l) / q.t.length; w.splice(i, 1, { ...q, t: q.t.slice(0, e.l), x1: c, x: (q.x0 + c) / 2, hy: false }, { ...q, t: q.t.slice(e.l), x0: c, x: (c + q.x1) / 2 }); } }
    mended(read.map((q) => q.w));
    // the small 8 under a tenor clef is no word
    // "(poco)" and "poco rit." of the voice below, at the end of a row of syllables or alone
    for (const { c, w } of read) for (let i = w.length - 1; i >= 0; i--) { const t = w[i].t.toLowerCase(), p = /[()]/.test(t) && /^\(?\W*(p?[o0]?[co0]{1,2}o|poco|long)\)?$/.test(t), l = pure(t); if (!p && !(l === 'poco' && (!w[i + 1] || /^(ri|ra|cr|di|ac|de)/i.test(w[i + 1].t)) && w.length < 4)) continue; const n = p ? 1 : w[i + 1] ? 2 : 1; if (n > 1) { const x = w[i].x0; if (!out.marks.some((m) => Math.abs(m.x - x) < S0 * 9 && Math.abs(m.y - st[c.i].botAt(x) - c.d * S0) < S0 * 1.5)) out.marks.push({ x, y: st[c.i].botAt(x) + c.d * S0, t: 'poco rit.' }); } w.splice(i, n); }
    // YOU. beside you. in the other voices: the size of the letters tells nothing when they are all alike
    { const low = new Set(read.flatMap(({ w }) => w.map((q) => q.t.replace(/[^\p{L}]/gu, '')).filter((t) => t.length > 1 && t === t.toLowerCase()))); for (const { w } of read) for (const q of w) { const t = q.t.replace(/[^\p{L}]/gu, ''); if (t.length > 1 && t.length < 4 && /\p{L}\p{Lu}/u.test(t) && w.length < 3 && low.has(t.toLowerCase())) q.t = q.t.toLowerCase(); } }
    // the f or p of the voice below, no syllable
    for (const { w } of read) for (let i = w.length - 1; i >= 0; i--) if (/^[^\p{L}]*[pf][^\p{L}]*$/iu.test(w[i].t) && !w[i].hy && !(i && w[i - 1].hy)) w.splice(i, 1);
    for (const { c, w } of read) while (w.length > 1 && letters(w[0].t) < 2 && /^[a8g&s§]$/i.test(w[0].t) && w[0].x < st[c.i].left + S0 * 5.5 && !st[c.i].H.some((h) => Math.abs(h.x - w[0].x) < S0 * 1.3)) w.shift();
    const own = new Set(read.filter((q) => good.includes(q.c) && q.w.length >= 3 && fits(q.w, st[q.c.i], S0) >= 0.45).map((q) => q.c.i));
    const sure = (w, i) => (w.length ? (w.reduce((a, q) => a + q.c, 0) / w.length) * fits(w, st[i], S0) : 0), lost = new Set();
    for (const m of read) if (m.c.of) { const two = read.filter((q) => m.c.of.includes(q.c)); if (sure(m.w, m.c.i) > Math.max(...two.map((q) => sure(q.w, q.c.i)))) { two.forEach((q) => lost.add(q)); if (two.some((q) => good.includes(q.c))) good.push(m.c); } else lost.add(m); }
    for (const { c, w } of read.filter((q) => !lost.has(q)).sort((a, b) => a.c.i - b.c.i || a.c.d - b.c.d)) {
      if (w.length && w.filter((q) => isMark(q.t)).length > w.length * 0.6) continue; // "espressivo crescendo", "ppp mp f"
      if (c.up != null) { if (scraps(w)) continue; const x = (st[c.i].left + st[c.i].right) / 2; const g = w.length && (w.length < 3 ? 0.31 : fits(w, st[c.up], S0)), n = { staff: c.up, up: true, d: c.d - (st[c.up].botAt(x) - st[c.i].botAt(x)) / S0, verse: 1, w, ...(c.up === c.i && w.no ? { lab: Math.abs(w.no) } : {}), q: g * w.reduce((a, q) => a + (letters(q.t) > 1 ? q.c : 0), 0) }; // one line only: expression marks stand there as well
        const o = out.lyr.find((l) => l.up && l.staff === c.up && !(l.w[0].x > w[w.length - 1].x || l.w[l.w.length - 1].x < w[0].x)); if (g > 0.3 && !(o && o.q >= n.q)) { if (o) out.lyr.splice(out.lyr.indexOf(o), 1); out.lyr.push(n); } continue; }
      // numbers and names of the publisher in capitals below the notes; letters beside the strings of an instrument
      const T = w.map((q) => letters(q.t) && q.t).filter(Boolean), caps = (l) => l.every((t) => t.replace(/[^\p{Lu}]/gu, '').length >= letters(t) * 0.6);
      if ((T.length > 1 && T.some((t) => letters(t) > 3) && caps(T) && read.some((q) => q.c !== c && q.w.length > 4 && !caps(q.w.map((o) => o.t)))) || (T.length < 4 && T.filter((t) => letters(t) < 2).length > T.length / 2 && T.length > 1)) continue;
      const sy = res.systems.find((q) => q.staves.includes(c.i)).staves, f = fits(w, st[c.i], S0), lo = sy[sy.indexOf(c.i) + 1], fl = lo != null && !own.has(lo) ? fits(w, st[lo], S0) : 0;
      if ((w.edge && w.length > 3) || w.filter((q) => /^[/|]$/.test(q.t) || /\p{L}[,;.]\/$/u.test(q.t)).length) continue; // begins under the clef and has no divided words: a verse printed as text
      if (!(w.length >= 3 || (w.length && (c.n >= 2 || c.few || good.includes(c))))) continue;
      if (!good.includes(c) && w.filter((q) => letters(q.t) < 2).length > w.length * 0.4) continue; // stray letters
      const need = good.includes(c) ? (w.length > 2 ? 0.4 : 0.35) : w.length > 3 ? (Math.abs(w.length - onsets(st[c.i])) < 2 && w.reduce((a, q) => a + q.c, 0) > w.length * 70 && new Set(w.map((q) => q.t)).size > w.length * 0.6 ? 0.45 : 0.65) : w.every((q) => q.c > 85 && letters(q.t) > 1 && !labelOf(q.t) && !isMark(q.t)) ? 0.85 : 2; let i = c.i, d = c.d;
      if (fl > Math.max(f + 0.3, 0.7)) { const a = st[i], b = st[lo], x = (a.left + a.right) / 2; d = (a.botAt(x) - b.botAt(x)) / S0 + d; i = lo; } // stands above the notes it belongs to
      else if (f < need) continue;
      // the same line found twice, a little higher and lower
      const twin = out.lyr.find((l) => l.staff === i && Math.abs(l.d - d) < 2.2 && (w.filter((q) => l.w.some((o) => Math.abs(o.x - q.x) < S0 && o.t === q.t)).length > Math.min(w.length, l.w.length) * 0.45 || sameRow(w, l.w, S0)));
      const near = !twin && out.lyr.find((l) => l.staff === i && Math.abs(l.d - d) < 1.7 && w.filter((q) => l.w.some((o) => Math.abs(o.x - q.x) < S0)).length > w.length * 0.5);
      if (near) { const a = sure(near.w, i), b = sure(w, i); if (b < a * 0.8) continue; if (a < b * 0.8) { Object.assign(near, { d, w }); continue; } }
      if (twin) { if (sure(w, i) > sure(twin.w, i)) Object.assign(twin, { d, w }); continue; }
      if (w.reduce((x, q) => x + q.c, 0) < w.length * 38 && w.filter((q) => letters(q.t) < 3).length > w.length * 0.55) continue; // crumbs of slurs and smears, nothing legible
      out.lyr.push({ staff: i, d, verse: 1, w });
    }
    // two verses go on as one common line, printed between them: it belongs to the first
    for (const i of new Set(out.lyr.map((l) => l.staff))) for (;;) {
      const L = out.lyr.filter((l) => l.staff === i && !l.up).sort((a, b) => a.d - b.d); let hit = false;
      for (let n = 0; n + 1 < L.length && !hit; n++) {
        const a = L[n], b = L[n + 1], beside = L.length === 2 && b.d - a.d < 4 && (a.w[a.w.length - 1].x1 < b.w[0].x0 || b.w[b.w.length - 1].x1 < a.w[0].x0); if (b.d - a.d > (L.length > 2 ? 1.75 : 1.45) && !beside) continue; // (beside: one line, further down where the voices are divided)
        const over = (p, q) => p.w.filter((x) => q.w.some((y) => y.x0 < x.x1 + S0 * 0.3 && y.x1 > x.x0 - S0 * 0.3)), oa = over(a, b), ob = over(b, a), c = (l) => l.reduce((t, q) => t + q.c * letters(q.t), 0) / (l.reduce((t, q) => t + letters(q.t), 0) + 2);
        if (oa.length && ob.length) { if (oa.length < a.w.length * 0.7 && c(oa) < c(ob) - 15) a.w = a.w.filter((q) => !oa.includes(q)); else if (ob.length < b.w.length * 0.7 && c(ob) < c(oa) - 15) b.w = b.w.filter((q) => !ob.includes(q)); else continue; }
        const no = a.w.no || b.w.no; a.w = [...a.w, ...b.w].sort((p, q) => p.x - q.x); a.w.no = no; out.lyr.splice(out.lyr.indexOf(b), 1); hit = true;
      }
      if (!hit) break;
    }
    verses(out, res, st, first);
  }
  try { await syllables(res, full, k, out, breath); } catch (e) { console.warn('Silben:', e); } // "Oo" alone in a wide gap
  // far below the other lines and without a divided word: the first line of a verse that is printed as text
  for (const l of [...out.lyr]) { const o = !l.up && out.lyr.filter((q) => q.staff === l.staff && !q.up && q.d < l.d).sort((p, q) => q.d - p.d)[0]; const far = o && l.d - o.d;
    if (o && ((far > 5.5 && l.w.length > 5 && !l.w.slice(0, -1).some((q) => q.hy) && o.w.some((q) => q.hy)) || (far > 8 && l.w.length > 3)
      || (o.w.length > 7 && l.w.length < o.w.length * 0.4 && l.w.every((q) => letters(q.t) < 2)))) out.lyr.splice(out.lyr.indexOf(l), 1); } // the last: single letters shining through from the other side of the paper
  // the first words of the song are its title, not the headline of the book. Several songs on one page: where each begins
  { const Y = res.systems.map((sy) => [Math.min(...st[sy.staves[0]].pts.map((p) => p.t)), Math.max(...st[sy.staves[sy.staves.length - 1]].pts.map((p) => p.b))]);
    const line = (i) => { for (const s of res.systems[i].staves) { const l = out.lyr.filter((q) => q.staff === s).sort((a, b) => a.d - b.d)[0]; if (l) return l.w.map((q) => q.t).join(' '); } return ''; };
    out.songs = songsOf(Y.length, line, (i) => { const y0 = i ? Y[i - 1][1] : 0, mine = i ? out.lyr.filter((q) => res.systems[i - 1].staves.includes(q.staff)).map((q) => q.w.map((o) => o.t).join(' ')) : []; return [...(i ? [] : heads), ...rows(A.filter((q) => q.y0 > y0 && q.y1 < Y[i][0] && q.c > 40), S0)].filter((q) => !mine.some((o) => alike(o, q.t))); });
    // its first word was too close to the key signature to be read: the title has it
    for (const g of out.songs) for (const s of res.systems[g.sys].staves) { const l = out.lyr.filter((q) => q.staff === s).sort((a, b) => a.d - b.d)[0], T = g.title.split(/\s+/), h = Math.min(...st[s].H.map((q) => q.x)), w = l && l.w[0]; if (w && T.length > 2 && w.x - h > S0 * 3 && alike(T.slice(1).join(' '), l.w.map((q) => q.t).join(' ')) && T[1].slice(0, 2).toLowerCase() === w.t.replace(/^[^\p{L}]+/u, '').slice(0, 2).toLowerCase() && (T[0].match(/[aeiouyäöü]+/gi) || []).length === 1) l.w.unshift({ ...w, t: T[0], x: h, x0: h - S0, x1: h + S0, hy: false }); }
    const s0 = out.songs[0]; if (first && s0 && !s0.sys && out.title && !alike(out.title, s0.title)) { out.title = s0.title; if (out.subtitle && alike(out.subtitle, s0.title)) delete out.subtitle; } }
  // a shout ("go!") printed at a cross-shaped head of its own, above or below the staff
  for (const [i, s] of st.entries()) for (const h of s.H) { if (!h.hd) continue; const q = A.filter((o) => o.c > 55 && letters(o.t) > 1 && !known(o.t) && !isMark(o.t) && !labelOf(o.t) && Math.abs((o.x0 + o.x1) / 2 - h.x) < S0 * 2.2).map((o) => { const x = (o.x0 + o.x1) / 2, y = (o.y0 + o.y1) / 2; return { o, d: Math.min(Math.abs(s.topAt(x) - y), Math.abs(y - s.botAt(x))) / S0, in: y > s.topAt(x) && y < s.botAt(x) }; }).filter((o) => o.d < 5 && !o.in && /!$/.test(o.o.t)).sort((a, b) => a.d - b.d)[0]; if (q) (out.shout = out.shout || []).push({ staff: i, x: h.x, t: q.o.t }); }
  try { await outside(out, res, st, full, k, S, S0, z, scale, A, heads.flatMap((q) => q.w || [])); } catch (e) { console.warn('Textblöcke:', e); }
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
  // segno, coda, D.S., Fine (js/omrsprung.js)
  try { out.nav = await jumps(full, res, k, S, A, async (x0, y0, x1, y1) => { const X = Math.max(0, Math.round(x0)), Yy = Math.max(0, Math.round(y0)); return (await words(cut(full, X, Yy, Math.min(full.w, Math.round(x1)), Math.min(full.h, Math.round(y1)), Math.max(1, Math.min(4, 30 / S))), 7)).map((q) => q.t).join(' '); }); if (!out.nav.length) delete out.nav; } catch (e) { console.warn('Sprungzeichen:', e); }
  P(1);
  return out;
}
