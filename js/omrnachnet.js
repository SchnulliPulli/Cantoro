// The second network itself (vendor/omr/nach.bin): loading and calculating a batch of cut-outs. Used by
// js/omrnach.js, and by the workers (js/omrworker.js) so that the page stays responsive.
const BASE = new URL('../vendor/omr/', import.meta.url).href;
let info = null, net = null, loading = null;
export const nachInfo = () => info || (info = fetch(BASE + 'nach.json').then((r) => r.json()).catch((e) => { info = null; throw e; }));
async function load(tf) {
  if (net) return net;
  if (!loading) loading = (async () => {
    const [meta, buf] = await Promise.all([nachInfo(), fetch(BASE + 'nach.bin').then((r) => { if (!r.ok) throw new Error('nach.bin'); return r.arrayBuffer(); })]);
    let o = 0;
    const L = meta.layers.map((sh) => {
      const n = sh.reduce((a, b) => a * b, 1), c = sh[3], q = new Int8Array(buf, o, n); o += n + ((4 - (n % 4)) % 4);
      const s = new Float32Array(buf, o, c); o += c * 4; const b = new Float32Array(buf, o, c); o += c * 4;
      const f = new Float32Array(n); for (let i = 0; i < n; i++) f[i] = q[i] * s[i % c];
      return { w: tf.tensor4d(f, sh), b: tf.tensor1d(b.slice()) };
    });
    return (net = { L, ...meta });
  })().catch((e) => { loading = null; throw e; });
  return loading;
}
function forward(tf, { L, bau }, x) {
  let k = 0;
  const cv = (t, st = 1, act = true, pad = 'same') => { const { w, b } = L[k++]; return tf.fused.conv2d({ x: t, filter: w, strides: st, pad, bias: b, activation: act ? 'relu' : 'linear' }); };
  const next = (t, ...o) => { const y = cv(t, ...o); t.dispose(); return y; }; // given back at once, see js/omrcore.js
  for (const c of bau) if (c === 'd') x = next(x, 2); else { const a = next(cv(x), 1, false), s = tf.add(x, a); a.dispose(); x.dispose(); x = tf.relu(s); s.dispose(); }
  x = next(next(x), 1, true, 'valid');
  const { w, b } = L[k]; return tf.add(tf.matMul(tf.reshape(x, [-1, w.shape[2]]), tf.reshape(w, [w.shape[2], w.shape[3]])), b);
}
// N cut-outs of H x W pixels -> per cut-out the probabilities one after the other
export async function nachRun(tf, f, N) {
  const m = await load(tf), NC = m.klassen || 14;
  const t = tf.tidy(() => { const y = forward(tf, m, tf.tensor4d(f, [N, m.h, m.w, 1])); return tf.concat([tf.softmax(tf.slice(y, [0, 0], [-1, NC])), tf.sigmoid(tf.slice(y, [0, NC], [-1, -1]))], 1); });
  try { return await t.data(); } finally { t.dispose(); }
}
