// node tests/stimmanalyse.test.mjs
import assert from 'node:assert';
import { tone, breath, marks, quick, advice, stars } from '../js/stimmanalyse.js';
const sing = (f, len = 3, o = {}) => { const F = []; for (let t = 0; t < len; t += 0.02) F.push({ t, m: f(t), v: o.v ? o.v(t) : 0.1, c: 0.95 }); return F; };
let r = tone(sing(() => 60.1), 60); assert(r.heard && r.off === 10 && r.wobble === 0 && !r.vib && r.hit === 1);
r = tone(sing(() => 72), 60); assert(r.off === 0, 'an octave higher counts');
r = tone(sing((t) => 60 + 0.4 * Math.sin(2 * Math.PI * 5.5 * t)), 60); assert(r.vib && Math.abs(r.vib.rate - 5.5) < 0.4 && Math.abs(r.vib.depth - 40) < 8, JSON.stringify(r)); assert(r.wobble < 10 && Math.abs(r.off) < 6);
r = tone(sing((t) => 60 - 0.2 * t), 60); assert(r.drift < -25); assert(advice('hold', [r]).tip.includes('sinkt') || advice('hold', [r]).tip.includes('tief'));
r = tone(sing((t) => (t < 0.15 ? 58.5 : 60)), 60); assert(r.scoop < -100 && r.off === 0);
r = tone(sing((t) => 60 + 0.5 * Math.sin(2 * Math.PI * 0.8 * t)), 60); assert(!r.vib && r.wobble > 20);
assert(!tone(sing(() => null), 60).heard && !tone([], 60).heard); assert.equal(quick(tone(sing(() => 58), 60))[0], 'low'); assert.equal(quick(tone(sing(() => 60), 60))[0], 'ok');
const good = [tone(sing(() => 60.05), 60), tone(sing(() => 62), 62)], bad = [tone(sing(() => 59), 60), tone(sing((t) => 61 + Math.sin(4 * t)), 62)];
assert(marks.hit(good) > 95 && marks.hit(bad) < 45 && marks.calm(good) > 95 && marks.even(good) > 95); assert.equal(stars(marks.hit(good)), 3);
const air = (len, f = () => 0.02) => { const F = []; for (let t = 0; t < 15; t += 0.02) F.push({ t, m: null, v: t < len ? f(t) : 0.0005, c: 0 }); return F; };
let b = breath(air(9), 0.0005); assert(b.heard && Math.abs(b.len - 9) < 0.1 && b.even < 0.5); b = breath(air(9, (t) => 0.06 * Math.exp(-t / 3)), 0.0005); assert(b.fade < -8 && advice('air', [b]).tip.includes('Anfang')); assert(!breath(air(0), 0.0005).heard);
console.log('stimmanalyse ok');
