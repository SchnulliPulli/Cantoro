// Prepares the picture of a page for the note recognition (js/omrnet.js: ready, sized) and puts the signs found together (assembled), away from the page itself
import { ready, sized, assembled } from './omrnet.js';
let full = null;
self.onmessage = async ({ data: { id, kind, data } }) => {
  try {
    if (kind === 'ready') { const o = await ready(data.full, data.hand, async () => {}); full = o.full; self.postMessage({ id, o }); return; }
    if (kind === 'assemble') { self.postMessage({ id, o: await assembled(data) }); return; }
    const o = sized(full, data.k), im = o.im === full ? { ...full, gray: full.gray.slice() } : o.im; self.postMessage({ id, o: { im, n: o.n } }, [im.gray.buffer]);
  } catch (e) { self.postMessage({ id, e: String((e && e.stack) || e) }); }
};
