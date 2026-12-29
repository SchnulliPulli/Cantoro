// The arithmetic of echo.js away from the drawing and from the audio thread.
import { VoiceEar } from './echo.js';
import { PolyEar } from './mehrstimmig.js';

let ear = null;
self.onmessage = ({ data: d }) => {
  if (d.port) { ear = new VoiceEar(d.rate); ear.cancel = d.cancel !== false; if (d.many) ear.poly = new PolyEar(d.rate); const half = 512 / d.rate; d.port.onmessage = ({ data: q }) => { const p = ear.push(q.m, q.r); self.postMessage({ t: q.t - half, f: p.f, c: p.c, alt: p.alt, lev: p.lev, floor: p.floor, y: p.y, mic: p.mic, ...(p.pk ? { pk: p.pk, tk: q.t - 1024 / d.rate } : {}), delay: ear.delay == null ? null : ear.delay / d.rate }); }; }
  if ('many' in d && ear && !d.port) ear.poly = d.many ? new PolyEar(d.rate) : null;
  if ('cancel' in d && ear && !d.port) { ear.cancel = d.cancel; ear.delay = null; ear.votes = []; ear.sum = null; }
};
