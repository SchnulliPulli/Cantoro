// The microphone next to the app's own sound: everything that listens while the app plays goes through here, so that nobody is
// praised for what the loudspeaker sang. The arithmetic is in echo.js, in a worker of its own.
// While it listens the app plays in mono: with two different loudspeaker channels (choir, strings, a room) the way from the
// speaker to the microphone cannot be learned from their sum.
import { voiced } from './mitsing.js';

const ONE = new WeakMap(); // node → how many listen
function mono(n, on) {
  const q = ONE.get(n) || { n: 0 }; q.n += on ? 1 : -1; ONE.set(n, q);
  try { if (on && q.n === 1) { q.c = n.channelCount; q.m = n.channelCountMode; n.channelCount = 1; n.channelCountMode = 'explicit'; } else if (!on && q.n === 0) { n.channelCountMode = q.m; n.channelCount = q.c; } } catch (e) { /* stays as it is */ }
}

/** on(frame): what is left of the microphone, about 60 times a second. → { set({ cancel, many }), close() } */
export async function openEar(engine, stream, on, { cancel = true, many = false, fail = null } = {}) {
  const ctx = engine.ctx; await ctx.audioWorklet.addModule(new URL('./micworklet.js', import.meta.url));
  const node = new AudioWorkletNode(ctx, 'mic-tap', { numberOfInputs: 2, numberOfOutputs: 0 }), src = ctx.createMediaStreamSource(stream), W = new Worker(new URL('./echoworker.js', import.meta.url), { type: 'module' }), ch = new MessageChannel(), own = [engine.clip, engine.clickBus];
  let gone = false, one = false; const sides = (v) => { if (v !== one) { one = v; mono(own[0], v); } };
  sides(cancel); src.connect(node, 0, 0); own.forEach((n) => n.connect(node, 0, 1)); node.port.postMessage({ port: ch.port1 }, [ch.port1]);
  W.postMessage({ port: ch.port2, rate: ctx.sampleRate / Math.max(1, Math.round(ctx.sampleRate / 16000)), cancel, many }, [ch.port2]);
  W.onmessage = ({ data: f }) => { if (!gone) on(f); }; W.onerror = () => { if (!gone && fail) fail(); };
  return {
    set(p) { if (gone) return; if ('cancel' in p) sides(p.cancel); W.postMessage(p); },
    close() { if (gone) return; gone = true; sides(false); own.forEach((n) => { try { n.disconnect(node); } catch (e) { /* already apart */ } }); try { src.disconnect(); } catch (e) { /* already apart */ } node.port.postMessage({ stop: 1 }); W.terminate(); },
  };
}

/** for the pitch input (pitch.js): hears like detectPitch, but not the app itself. null: nothing fresh, listen as usual */
export function pastSpeaker(engine, when) {
  let ear = null, busy = false, last = null, heard = 0, rang = -1e9, at = 0, of = null, bad = false;
  const sounds = () => (engine.autoUntil || 0) > engine.now || !!(engine.clicks && engine.clicks.size), NEW = 120; // frames (two seconds) of its own sound until the way through the room is known
  const drop = () => { if (ear) ear.close(); ear = null; of = null; last = null; heard = 0; };
  return { drop, hear(stream) {
    if (!when() || !stream || bad) { drop(); return null; } if (of !== stream) drop();
    if (!ear) { if (!busy) { busy = true; of = stream; openEar(engine, stream, (f) => { last = f; at = performance.now(); if (sounds()) rang = at; if (at - rang < 2500) heard++; /* it also dies away */ }, { fail: () => { bad = true; drop(); } }).then((e) => { busy = false; if (of === stream && when()) ear = e; else e.close(); }, () => { busy = false; bad = true; }); } return sounds() ? { freq: 0, clarity: 0, rms: 0 } : null; }
    if (!last || performance.now() - at > 400) return null; const ok = !(heard < NEW && performance.now() - rang < 2500) && voiced(last, 0.003) && last.lev > 0.25 * (last.y || 0); return { freq: ok ? last.f : 0, clarity: ok ? Math.max(last.c, 0) : 0, rms: last.lev, least: 0.7 };
  } };
}
