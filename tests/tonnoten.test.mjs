// note tracks of the audio editor → notation: what sits on the grid must come out exactly like that
import assert from 'node:assert';
import { notesToScore } from '../js/transcribe.js';
const q = 60 / 90, g0 = 0.15, mk = (l) => { let t = 0; const o = []; for (const [m, d] of l) { if (m) o.push({ m, on: g0 + t * q, off: g0 + (t + d) * q, vel: 0.7 }); t += d; } return o; };
const L = [[60, 1], [62, 0.5], [64, 0.5], [65, 1.5], [67, 0.5], [69, 2], [0, 1], [72, 1]], sc = notesToScore(mk(L), { kind: 'voice', beats: 4, bpm: 90, grid0: g0, title: 'x' }).sc;
const show = (s) => s.parts[0].staves[0].ev.map((e) => (e.rest ? 'P' : e.n.map((n) => n.m).join('+')) + e.d + '.'.repeat(e.dots)).join(' ');
assert.equal(show(sc), '60q 62e 64e 65q. 67e 69h Pq 72q');
console.log('ok');
