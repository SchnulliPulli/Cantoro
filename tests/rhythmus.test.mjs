// node tests/rhythmus.test.mjs – another rhythm for notes that are there (js/rhythmus.js)
import assert from 'node:assert';
import { applyRhythm, onsets, patternOf, rhythmOf, tapped, PATTERNS, drawRhythm } from '../js/rhythmus.js';
import { evLen, newScore } from '../js/editor.js';
const N = (m, d = 'q', o = {}) => ({ d, dots: 0, rest: false, n: [].concat(m).map((x) => ({ m: x, p: 0 })), ...o }), R = (d = 'q') => ({ d, dots: 0, rest: true, n: [] });
const S = (ev, b = 4, t = 4) => { const s = newScore('melody') || {}; s.beats = b; s.beatType = t; s.parts = [{ name: 'A', staves: [{ clef: 'G', ev }] }]; s.meas = {}; return s; };
const show = (ev) => ev.map((e) => (e.rest ? 'r' : e.n.map((n) => n.m).join('+')) + ':' + evLen(e) + (e.tie ? '~' : '')).join(' ');
let s = S([N(60), N(62), N(64), N(65)]);
assert.deepEqual(applyRhythm(s, 0, 0, 0, 192, patternOf('dqe')), { n: 4, left: 0 }); assert.equal(show(s.parts[0].staves[0].ev), '60:72 62:24 64:72 65:24');
s = S([N(60, 'q', { lyr: 'Hal-' }), N(62, 'q', { lyr: 'lo' }), R('h'), N(70, 'w')]);
assert.equal(applyRhythm(s, 0, 0, 0, 192, patternOf('e')).n, 2); assert.equal(show(s.parts[0].staves[0].ev), '60:24 62:24 r:48 r:96 70:192'); assert.equal(s.parts[0].staves[0].ev[1].lyr, 'lo');
// harmony stays, struck in the rhythm; the word only once
s = S([N([60, 64], 'h', { lyr: 'Oh', ch: { r: 0, k: 'maj' } }), N([62, 65], 'h')]);
applyRhythm(s, 0, 0, 0, 192, patternOf('q'), 'harm'); { const e = s.parts[0].staves[0].ev; assert.equal(show(e), '60+64:48 60+64:48 62+65:48 62+65:48'); assert.equal(e[0].lyr, 'Oh'); assert.equal(e[1].lyr, undefined); assert.notEqual(e[0].n, e[1].n); }
// thirds, ties of the source, bars of three
s = S([N(60, 'h', { tie: true }), N(60, 'h'), N(62, 'w')]); assert.equal(applyRhythm(s, 0, 0, 0, 384, patternOf('t')).n, 2); assert.ok(s.parts[0].staves[0].ev[0].tup);
s = S([N(60), N(62), N(64), N(65), N(67), N(69)], 3, 4); assert.deepEqual(applyRhythm(s, 0, 0, 0, 288, patternOf('hq3')), { n: 4, left: 2 }); assert.equal(show(s.parts[0].staves[0].ev), '60:96 62:48 64:96 65:48');
assert.deepEqual(onsets(S([N(60), N(62), N(64)], 3, 4), 0, 144, patternOf('h')), [[0, 96], [96, 144]]);
// in the middle of the bar nothing else moves
s = S([N(60), N(62), N(64), N(65)]); applyRhythm(s, 0, 0, 48, 144, patternOf('e')); assert.equal(show(s.parts[0].staves[0].ev), '60:48 62:24 64:24 r:48 65:48');
assert.deepEqual(rhythmOf([N(60), R('e'), N(61, 'e')]), { len: 96, e: [[0, 48], [72, 24]] });
// tapping: a little uneven
const tap = (l) => l.map(([a, b]) => ({ on: a, off: b }));
assert.deepEqual(tapped(tap([[0.02, 0.3], [0.49, 0.6], [0.77, 0.9], [1.01, 1.4]]), 0.5, 48, 192).e.map((x) => x[0]), [0, 48, 72, 96]);
assert.deepEqual(tapped(tap([[0, 0.1], [0.17, 0.25], [0.335, 0.4], [0.5, 0.9]]), 0.5, 48, 192).e.map((x) => x[0]), [0, 16, 32, 48]);
for (const [, l] of PATTERNS) for (const p of l) { assert.ok(p.len > 0 && p.e.length, p.id); assert.ok(!/NaN|undefined/.test(drawRhythm(p)), p.id); }
console.log('rhythmus ok');
