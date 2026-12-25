// The arithmetic of echo.js away from the drawing and from the audio thread.
import { VoiceEar } from './echo.js';

let ear = null;
self.onmessage = ({ data: d }) => {
  if (d.port) { ear = new VoiceEar(d.rate); ear.cancel = d.cancel !== false; const half = 512 / d.rate; d.port.onmessage = ({ data: q }) => { const p = ear.push(q.m, q.r); self.postMessage({ t: q.t - half, f: p.f, c: p.c, alt: p.alt, lev: p.lev, floor: p.floor, y: p.y, mic: p.mic, delay: ear.delay == null ? null : ear.delay / d.rate }); }; }
  if ('cancel' in d && ear && !d.port) { ear.cancel = d.cancel; ear.delay = null; ear.votes = []; ear.sum = null; }
};
