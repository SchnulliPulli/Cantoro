// The first network itself: loading, calculating one tile. Used by js/omrnet.js and, on devices without a usable
// graphics chip, by several workers at once (js/omrworker.js).
export const M = 48; // overlap of the tiles in pixels: this much is left out at every edge
// phones and tablets: little memory and a graphics chip that also has to draw the page. There a few processor cores do
// the work with smaller tiles; the graphics chip would need more than 700 MB for one tile
export { isTouchDev as handheld } from './device.js';
// lets the browser draw and take taps between two pieces of work
export const breath = () => new Promise((r) => setTimeout(r));
// A worker that the system closed for lack of memory never answers. After some time without an answer it counts as gone.
// Counted in steps, so that a phone that was put to sleep in between does not use up the time at once
export const patience = (q, sec, what) => new Promise((ok, no) => { let n = 0; const t = setInterval(() => { if (++n * 3 >= sec) { clearInterval(t); no(new Error(what + ' antwortet nicht')); } }, 3000); q.then((v) => { clearInterval(t); ok(v); }, (e) => { clearInterval(t); no(e); }); });
const WASM = new URL('../vendor/tfwasm/', import.meta.url).href;
// the name of the graphics chip; '' without one, or when the browser only imitates it on the processor
let chip = null; export const gpuName = () => chip || '';
function lookGl() {
  try { const g = document.createElement('canvas').getContext('webgl2', STRONG) || document.createElement('canvas').getContext('webgl', STRONG); if (!g) return ''; const x = g.getExtension('WEBGL_debug_renderer_info'); const n = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)); const l = g.getExtension('WEBGL_lose_context'); if (l) l.loseContext(); if (/swiftshader|llvmpipe|software|basic render/i.test(n)) return ''; return chipOf(n); } catch (e) { return ''; }
}
/** "ANGLE (NVIDIA, NVIDIA RTX A2000 Laptop GPU (0x25B8) Direct3D11 vs_5_0 ps_5_0, D3D11)" -> "NVIDIA RTX A2000 Laptop GPU" */
export const chipOf = (n) => { const m = /^ANGLE \((.*)\)$/.exec(n), p = m ? m[1].split(', ') : [n]; return ((p[1] || p[0]).replace(/^ANGLE Metal Renderer: /, '').replace(/\s*\(0x[^)]*\)|\s*Direct3D.*|\s*OpenGL.*|\/PCIe.*|\(R\)|\(TM\)|, or similar/gi, '').trim() || 'Grafikchip').slice(0, 40); };
// a laptop often has two chips: ask for the strong one. The library does not do that itself, so its canvas is asked here
const STRONG = { powerPreference: 'high-performance' };
async function strong(f) {
  const back = []; for (const C of [globalThis.HTMLCanvasElement, globalThis.OffscreenCanvas]) if (C) { const P = C.prototype, g = P.getContext; back.push(() => { P.getContext = g; }); P.getContext = function (k, o) { return g.call(this, k, /^webgl/.test(k) ? { ...o, ...STRONG } : o); }; }
  try { return await f(); } finally { back.forEach((q) => q()); }
}
// The networks: '' reads print, 'hand' handwriting (its file gets a new name when it is trained further, see VENDOR in sw.js)
export const NETS = { '': ['omr/model.json', 'omr/model.bin'], hand: ['omrhand/hand-1.json', 'omrhand/hand-1.bin'] };
const models = new Map(), loading = new Map(); let engine = null;
export async function load(cpu, kind = '') { // cpu: without the graphics chip (in a worker)
  if (models.has(kind)) return models.get(kind);
  if (!loading.has(kind)) loading.set(kind, (async () => {
    const { tf, backend } = await (engine || (engine = start(cpu).catch((e) => { engine = null; throw e; }))), [json, bin] = NETS[kind], base = new URL('../vendor/', import.meta.url).href;
    const [meta, buf] = await Promise.all([fetch(base + json).then((r) => { if (!r.ok) throw new Error('Modell nicht geladen'); return r.json(); }), fetch(base + bin).then((r) => { if (!r.ok) throw new Error('Modell nicht geladen'); return r.arrayBuffer(); })]);
    let o = 0;
    const W = meta.layers.map((sh) => {
      const n = sh.reduce((a, b) => a * b, 1), c = sh[3];
      const q = new Int8Array(buf, o, n); o += n + ((4 - (n % 4)) % 4);
      const s = new Float32Array(buf, o, c); o += c * 4;
      const b = new Float32Array(buf, o, c); o += c * 4;
      const f = new Float32Array(n);
      for (let i = 0; i < n; i++) f[i] = q[i] * s[i % c];
      return { w: tf.tensor4d(f, sh), b: tf.tensor1d(b.slice()) };
    });
    const m = { tf, W, depth: meta.depth, backend }; models.set(kind, m); return m;
  })().catch((e) => { loading.delete(kind); throw e; }));
  return loading.get(kind);
}
async function start(cpu) {
  const tf = await import('../vendor/basicpitch/tf.fesm.min.js');
  await (cpu ? tf.ready() : strong(() => tf.ready()));
  // graphics chip if there is a real one, otherwise WebAssembly (much faster than plain JavaScript)
  let backend = tf.getBackend();
  if (cpu || backend !== 'webgl' || !(chip = lookGl())) {
    try {
      const wm = await import('../vendor/tfwasm/tf-backend-wasm.min.js');
      wm.setWasmPaths({ 'tfjs-backend-wasm.wasm': WASM + 'tfjs-backend-wasm.wasm', 'tfjs-backend-wasm-simd.wasm': WASM + 'tfjs-backend-wasm-simd.wasm', 'tfjs-backend-wasm-threaded-simd.wasm': WASM + 'tfjs-backend-wasm-simd.wasm' });
      const old = backend;
      if (await tf.setBackend('wasm')) backend = 'wasm';
      await tf.setBackend(old);
    } catch (e) { console.warn('WebAssembly:', e); }
  }
  return { tf, backend };
}
// What is not needed any more is given back at once: otherwise all steps of a tile stay in memory until its end,
// which is several times as much and too much for a phone.
export function forward({ tf, W, depth }, x) {
  let k = 0; const drop = (t) => t.dispose();
  const cv = (t, st = 1, act = true) => { const { w, b } = W[k++]; return tf.fused.conv2d({ x: t, filter: w, strides: st, pad: 'same', bias: b, activation: act ? 'relu' : 'linear' }); };
  const next = (t, ...o) => { const y = cv(t, ...o); drop(t); return y; };
  x = next(x, 2); x = next(x);
  const sk = [x];
  for (const n of depth) {
    x = cv(x, 2);
    for (let i = 0; i < n; i++) { const a = next(cv(x), 1, false), s = tf.add(x, a); drop(a); drop(x); x = tf.relu(s); drop(s); }
    sk.push(x);
  }
  for (let i = 3; i >= 0; i--) {
    const l = next(sk[i]), u = tf.image.resizeNearestNeighbor(x, [l.shape[1], l.shape[2]]); drop(x);
    const c = tf.concat([u, l], 3); drop(u); drop(l); x = next(c);
  }
  x = next(next(x), 1, false); const y = tf.sigmoid(x); drop(x); return y;
}


// one tile (tw x th pixels, multiples of 32) -> values 0..255 of the inner part, half resolution, all classes
export async function runTile(m, f, tw, th) {
  const { tf } = m, a = M / 2;
  const t = tf.tidy(() => tf.cast(tf.mul(tf.slice(forward(m, tf.tensor4d(f, [1, th, tw, 1])), [0, a, a, 0], [1, th / 2 - 2 * a, tw / 2 - 2 * a, -1]), 255), 'int32'));
  try { return await t.data(); } finally { t.dispose(); }
}
