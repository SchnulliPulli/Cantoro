// One processor core calculates tiles of the first network (js/omrnet.js hands them out).
import { load, runTile } from './omrcore.js';
self.onmessage = async ({ data: { id, f, tw, th } }) => {
  try {
    const m = await load(true); if (m.backend === 'wasm' && m.tf.getBackend() !== 'wasm') await m.tf.setBackend('wasm');
    if (!f) return void self.postMessage({ id, ok: m.backend === 'wasm' });
    const o = Uint8Array.from(await runTile(m, f, tw, th)); self.postMessage({ id, o }, [o.buffer]);
  } catch (e) { self.postMessage({ id, e: String((e && e.message) || e) }); }
};
