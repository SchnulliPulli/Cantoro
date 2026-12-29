// One processor core calculates for the two networks (js/omrnet.js and js/omrnach.js hand out the work).
import { load, runTile } from './omrcore.js';
import { nachRun } from './omrnachnet.js';
self.onmessage = async ({ data: { id, f, tw, th, nach, kind } }) => {
  try {
    const m = await load(true, kind); if (m.backend === 'wasm' && m.tf.getBackend() !== 'wasm') await m.tf.setBackend('wasm');
    if (!f) return void self.postMessage({ id, ok: m.backend === 'wasm' });
    const o = nach ? Float32Array.from(await nachRun(m.tf, f, nach)) : Uint8Array.from(await runTile(m, f, tw, th)); self.postMessage({ id, o }, [o.buffer]);
  } catch (e) { self.postMessage({ id, e: String((e && e.message) || e) }); }
};
