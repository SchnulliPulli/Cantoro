// Tempo of the player: rit. / accel. are for a moment, however many there are.  node tests/tempo.test.mjs
import assert from 'node:assert/strict';
import { timeline } from '../js/express.js';
import { newScore, layout } from '../js/editor.js';
const bars = 60, piece = (txt) => { const sc = newScore('voice'); sc.tempo = 60; sc.parts[0].staves[0].ev = Array.from({ length: bars * 4 }, (_, i) => ({ d: 'q', dots: 0, n: [{ m: 60, p: 0 }], ...(txt[i] ? { txt: txt[i] } : {}) })); return sc; };
const T = (txt) => { const sc = piece(txt), L = layout(sc), c = timeline(sc, L), at = (b) => c.at(L.mStart[b] ?? c.total); return { all: c.at(c.total), bar: (b) => at(b + 1) - at(b) }; };
assert.ok(Math.abs(T({}).all - 240) < 0.01);
{ // 14 times "rit." without "a tempo": about as long as written
  const q = {}; for (let b = 3; b < bars; b += 4) q[b * 4] = 'ritardando'; const r = T(q); assert.ok(r.all > 242 && r.all < 290, 'viele rit.: ' + r.all); assert.ok(Math.abs(r.bar(50 + 3) - 4) < 0.05, 'danach wieder im Tempo'); }
{ const r = T({ 40: 'rit.', 48: 'a tempo' }); assert.ok(r.bar(11) > 4.5); assert.ok(Math.abs(r.bar(12) - 4) < 0.01); }
{ const r = T({ 40: 'rit.', 160: 'a tempo' }); assert.ok(Math.abs(r.bar(20) - 4) < 0.01, 'a tempo weit weg: nicht so lange langsam'); }
{ const r = T({ 40: 'rit.', 41: 'rit.', 42: 'ritardando' }), one = T({ 40: 'rit.' }); assert.ok(Math.abs(r.all - one.all) < 0.01, 'dasselbe Wort in mehreren Stimmen zählt einmal'); }
{ const q = {}; for (let b = 2; b < bars; b += 2) q[b * 4] = b % 4 ? 'rit.' : 'stringendo'; const r = T(q); for (let b = 0; b < bars; b++) assert.ok(r.bar(b) > 2.2 && r.bar(b) < 8.1, `Takt ${b}: ${r.bar(b)}`); }
{ const r = T({ 40: 'meno mosso' }); assert.ok(Math.abs(r.bar(30) - 4 / 0.85) < 0.05); }
console.log('Tempo: alles in Ordnung');
