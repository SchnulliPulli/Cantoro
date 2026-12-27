// Works out the effects of the audio editor (js/tonfx.js) beside the page. With `save`, new sound comes back with its picture
// (peaks) and a small copy for keeping, so that the page itself never has to walk through millions of samples.
import { FX } from './tonfx.js';
import { peaksOf, pack } from './tonkern.js';
onmessage = ({ data: { id, fn, ch, opt, save } }) => {
  try {
    const out = fn === 'keep' ? ch : FX[fn](ch, opt || {}, (p) => postMessage({ id, p })), s = { numberOfChannels: out.length, length: out[0].length, getChannelData: (k) => out[k] }, d = { id, out };
    if (save) { d.peaks = peaksOf(s); if (save === 'pack') d.pack = pack(s); } postMessage(d, [...new Set([...out.map((c) => c.buffer), ...(d.pack ? [d.pack.data] : [])])]);
  } catch (e) { postMessage({ id, err: e.message || String(e) }); }
};
