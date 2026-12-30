// The mixer of the player (js/mischer.js): node tests/mischer.test.mjs
import assert from 'node:assert/strict';
globalThis.sampleRate = 48000; globalThis.currentTime = 0;
const { Mixer, place, biquad } = await import('../js/mischer.js');
const run = (M, sec) => { const n = Math.round((sec * 48000) / 128), L = [], R = []; for (let i = 0; i < n; i++) { const o = [new Float32Array(128), new Float32Array(128)]; M.process([], [o]); L.push(...o[0]); R.push(...o[1]); globalThis.currentTime += 128 / 48000; } return [L, R]; };
const part = (o = {}) => ({ i: 0, buf: 1, rate: 1, off: 0, ls: 0, le: 0, peak: 1, a: 0.003, hold: 0, sus: 1, dtc: 0, dl: 0, M: [1, 0, 1, 0], fl: null, ...o }), fresh = () => { globalThis.currentTime = 0; const M = new Mixer(); M.take({ k: 'buf', id: 1, c: [new Float32Array(48000).fill(0.5)] }); return M; };
{ // begins at its time, on the sample, holds, dies away and is forgotten
  const M = fresh(); M.take({ k: 'on', id: 7, grp: 1, t: 0.01, g: 0.8, x: null, parts: [part({ ls: 100, le: 40000 })] }); M.take({ k: 'off', id: 7, t: 1.5, tc: [0.05], f: 0.05 }); const [L, R] = run(M, 3);
  assert.equal(L.findIndex((x) => x > 0), 481); assert.ok(Math.abs(L[24000] - 0.4) < 1e-6 && Math.abs(L[60000] - 0.4) < 1e-6, 'loop'); assert.equal(R[24000], L[24000]); assert.ok(Math.abs(L[Math.round(1.55 * 48000)] - 0.4 / Math.E) < 0.004); assert.equal(M.voices.length, 0); assert.equal(M.groups.size, 0); }
{ // a sound without a loop ends by itself; the notes of a chord get softer together; a note that is taken back is not heard
  const M = fresh(); for (const id of [1, 2]) M.take({ k: 'on', id, grp: 3, t: 0, g: 1, x: null, parts: [part()] }); M.take({ k: 'grp', id: 3, g: 0.5 }); M.take({ k: 'on', id: 9, grp: 4, t: 0.5, g: 1, x: null, parts: [part()] }); M.take({ k: 'cut', id: 9, t: 0 });
  const [L] = run(M, 1.2); assert.ok(Math.abs(L[30000] - 0.5) < 1e-6); assert.equal(L[48500], 0); assert.equal(M.voices.length, 0); }
{ // swelling
  const M = fresh(); M.take({ k: 'on', id: 1, grp: 1, t: 0, g: 1, x: [[0, 0.2], [0.5, 1]], parts: [part()] }); const [L] = run(M, 0.6); assert.ok(Math.abs(L[12000] - 0.3) < 0.002 && Math.abs(L[26000] - 0.5) < 1e-6); }
{ const near = (a, b) => a.forEach((x, i) => assert.ok(Math.abs(x - b[i]) < 1e-9)); near(place(1, [null]), [1, 0, 1, 0]); near(place(2, [null]), [1, 0, 0, 1]); near(place(1, [-1]), [1, 0, 0, 0]); near(place(2, [1]), [0, 0, 1, 1]); near(place(1, [0, 0]), [Math.SQRT1_2, 0, Math.SQRT1_2, 0]); }
{ const [b0, b1, b2, a1, a2] = biquad('lowpass', 1000, 48000); assert.ok(Math.abs((b0 + b1 + b2) / (1 + a1 + a2) - 1) < 1e-9); assert.equal(biquad('lowpass', 30000, 48000), null); }
console.log('mischer: ok');
