// Conducting (js/dirigieren.js): beats, tempo from the taps, waiting, held notes, early beats: node tests/dirigieren.test.mjs
import assert from 'node:assert/strict';
import { beatsOf, unitOf, Conductor } from '../js/dirigieren.js';
globalThis.setInterval = () => 1; globalThis.clearInterval = () => {};
// steps of the player: [bar, start in the bar, length] in whole notes
const make = (rows, { num = 4, den = 4, spw = 2, barLen = num / den, first = barLen } = {}) => { let t = 0, ts = 0; const at = [0]; for (let m = 1; m < 9; m++) at.push(at[m - 1] + (m === 1 ? first : barLen)); const steps = rows.map(([meas, o, dur, len = dur]) => { const s = { meas, measStart: at[meas], measEnd: at[meas + 1], ts: at[meas] + o, dur, num, den, spw, t, notes: [{ len }] }; t += dur * spw; ts += dur; return s; });
  const log = [], ends = []; const S = { steps, totalT: t, loop: { on: false }, rate: 1, playing: true, engine: { now: 0, hold: null }, secFrom: (s, d) => d * s.spw, pause() { this.playing = false; this.conductor.stop(); }, seek() {}, scheduleStep(i, when) { log.push([i, +when.toFixed(3)]); for (const n of this.steps[i].notes) { const d = (n.len * this.steps[i].spw) / this.rate; if (!(this.engine.hold && this.engine.hold(when, d * 0.97, (x) => ends.push([i, +x.toFixed(3)])))) ends.push([i, +(when + d * 0.97).toFixed(3)]); } } };
  S.conductor = new Conductor(S); return { S, C: S.conductor, log, ends, run(to) { while (S.engine.now < to - 1e-9) { S.engine.now = +(S.engine.now + 0.01).toFixed(3); S.conductor.tick(); } }, tap(x, g) { this.run(x); S.engine.now = x; S.conductor.beat(g); } }; };
const Q = 0.25, E8 = 0.125;
{ // a whole note has four beats, the upbeat is the last beat of its bar
  const { S } = make([[0, 0, Q], [1, 0, 1], [2, 0, Q], [2, Q, Q], [2, 0.5, E8], [2, 0.625, E8], [2, 0.75, Q]], { first: Q }), B = beatsOf(S);
  assert.deepEqual(B.map((b) => b.n), [4, 1, 2, 3, 4, 1, 2, 3, 4]); assert.deepEqual(B.map((b) => b.ev.length), [1, 1, 0, 0, 0, 1, 1, 2, 1]); assert.deepEqual(B.map((b) => +b.t.toFixed(3)), [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4]);
  assert.equal(beatsOf(S, 0, 7, 2).length, 18); assert.equal(beatsOf(S, 3)[0].n, 2);
}
assert.equal(unitOf({ num: 6, den: 8, spw: 2 }), 3 / 8); assert.equal(unitOf({ num: 6, den: 8, spw: 4 }), 1 / 8); assert.equal(unitOf({ num: 2, den: 2, spw: 1.5 }), 0.5); assert.equal(unitOf({ num: 3, den: 4, spw: 1.2 }), 0.75);
{ // two taps give the tempo, the eighths follow it, at the next beat the music waits
  const P = make([[0, 0, E8], [0, E8, E8], [0, Q, Q], [0, 0.5, 0.5], [1, 0, 1]]); P.C.start(0); P.tap(1); assert.equal(P.log.length, 0); P.tap(1.8); P.run(2.5); assert.deepEqual(P.log.map((x) => x[0]), [0, 1]); assert.ok(Math.abs(P.log[1][1] - 2.2) < 0.02, String(P.log));
  P.run(3.5); assert.equal(P.log.length, 2); assert.equal(P.ends.some(([i]) => i === 1), false, 'the last eighth is held until the beat'); P.tap(3.6); assert.equal(P.log.length, 3); assert.ok(P.ends.some(([i, x]) => i === 1 && x >= 3.6 && x < 3.7));
  P.tap(4.4); P.tap(5.2); assert.equal(P.log.length, 4); assert.equal(P.ends.some(([i]) => i === 3), false); P.tap(6); assert.equal(P.log.length, 5); assert.ok(P.ends.some(([i, x]) => i === 3 && Math.abs(x - 6.03) < 0.05), String(P.ends)); for (const t of [6.8, 7.6, 8.4]) P.tap(t); assert.equal(P.S.playing, true); P.tap(9.2); assert.equal(P.S.playing, false); assert.equal(P.S.rate, 1);
}
{ // getting faster: what is left sounds at the beat, nothing is lost and nothing comes twice; a bounced tap does not count
  const P = make([...Array(8)].map((_, k) => [0, k * E8, E8])); P.C.start(0); P.tap(1); P.tap(1.6); P.tap(1.8); P.tap(1.85); P.tap(2.2); P.tap(2.6); P.run(3); assert.deepEqual(P.log.map((x) => x[0]), [0, 1, 2, 3, 4, 5, 6, 7]); assert.ok(P.log.every((x, i) => !i || x[1] >= P.log[i - 1][1]));
}
{ // a long wait is a fermata: afterwards the old tempo again
  const P = make([...Array(4)].map((_, k) => [0, k * Q, Q])); P.C.start(0); P.tap(1); P.tap(1.5); P.tap(2); const r = P.C.ratio; P.tap(4); assert.equal(P.C.ratio, r); assert.ok(Math.abs(r - 1) < 0.02); }
{ const P = make([[0, 0, Q], [0, Q, Q]]); P.C.start(0); P.tap(1, 0); assert.ok(P.C.gain < 0.6); P.tap(1.5, 1); assert.ok(P.C.gain > 1.7); P.tap(2, 0.5); assert.ok(Math.abs(P.C.gain - 1) < 1e-9); }
console.log('dirigieren: ok');
