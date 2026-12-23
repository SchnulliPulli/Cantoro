// The first network itself: loading, calculating one tile. Used by js/omrnet.js and, on devices without a usable
// graphics chip, by several workers at once (js/omrworker.js).
export const M = 48; // overlap of the tiles in pixels: this much is left out at every edge
const WASM = new URL('../vendor/tfwasm/', import.meta.url).href;
function softwareGl() {
  try { const g = document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl'); if (!g) return true; const x = g.getExtension('WEBGL_debug_renderer_info'); const n = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)); const l = g.getExtension('WEBGL_lose_context'); if (l) l.loseContext(); return /swiftshader|llvmpipe|software|basic render/i.test(n); } catch (e) { return true; }
}
let model = null, loading = null;
export async function load(cpu) { // cpu: without the graphics chip (in a worker)
  if (model) return model;
  if (!loading) loading = (async () => {
    const tf = await import('../vendor/basicpitch/tf.fesm.min.js');
    await tf.ready();
    // graphics chip if there is a real one, otherwise WebAssembly (much faster than plain JavaScript)
    let backend = tf.getBackend();
    if (cpu || backend !== 'webgl' || softwareGl()) {
      try {
        const wm = await import('../vendor/tfwasm/tf-backend-wasm.min.js');
        wm.setWasmPaths({ 'tfjs-backend-wasm.wasm': WASM + 'tfjs-backend-wasm.wasm', 'tfjs-backend-wasm-simd.wasm': WASM + 'tfjs-backend-wasm-simd.wasm', 'tfjs-backend-wasm-threaded-simd.wasm': WASM + 'tfjs-backend-wasm-simd.wasm' });
        const old = backend;
        if (await tf.setBackend('wasm')) backend = 'wasm';
        await tf.setBackend(old);
      } catch (e) { console.warn('WebAssembly:', e); }
    }
    const base = new URL('../vendor/omr/', import.meta.url).href;
    const [meta, buf] = await Promise.all([fetch(base + 'model.json').then((r) => r.json()), fetch(base + 'model.bin').then((r) => { if (!r.ok) throw new Error('Modell nicht geladen'); return r.arrayBuffer(); })]);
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
    model = { tf, W, depth: meta.depth, backend };
    return model;
  })().catch((e) => { loading = null; throw e; });
  return loading;
}
export function forward({ tf, W, depth }, x) {
  let k = 0;
  const cv = (t, st = 1, act = true) => { const { w, b } = W[k++]; return tf.fused.conv2d({ x: t, filter: w, strides: st, pad: 'same', bias: b, activation: act ? 'relu' : 'linear' }); };
  x = cv(x, 2); x = cv(x);
  const sk = [x];
  for (const n of depth) {
    x = cv(x, 2);
    for (let i = 0; i < n; i++) { const a = cv(x); x = tf.relu(tf.add(x, cv(a, 1, false))); }
    sk.push(x);
  }
  for (let i = 3; i >= 0; i--) {
    const l = cv(sk[i]);
    x = cv(tf.concat([tf.image.resizeNearestNeighbor(x, [l.shape[1], l.shape[2]]), l], 3));
  }
  x = cv(x);
  return tf.sigmoid(cv(x, 1, false));
}


// one tile (tw x th pixels, multiples of 32) -> values 0..255 of the inner part, half resolution, all classes
export async function runTile(m, f, tw, th) {
  const { tf } = m, a = M / 2;
  const t = tf.tidy(() => tf.cast(tf.mul(tf.slice(forward(m, tf.tensor4d(f, [1, th, tw, 1])), [0, a, a, 0], [1, th / 2 - 2 * a, tw / 2 - 2 * a, -1]), 255), 'int32'));
  try { return await t.data(); } finally { t.dispose(); }
}
