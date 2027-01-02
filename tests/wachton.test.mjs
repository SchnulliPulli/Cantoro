// node tests/wachton.test.mjs: the tone that keeps the reading alive on Android: loud enough for Chrome, too quiet to hear
import assert from 'node:assert'; import { lowTone } from '../js/wachton.js';
const b = lowTone(), v = new DataView(b), n = (b.byteLength - 44) / 2, s = Array.from({ length: n }, (_, i) => v.getInt16(44 + i * 2, true) / 32768);
const db = 10 * Math.log10(s.reduce((a, x) => a + x * x, 0) / n);
assert.ok(db > -68 && db < -55, `Pegel ${db.toFixed(1)} dB`); assert.ok(n / 8000 > 5, 'Android shows nothing for shorter sounds');
assert.ok(s.every((x, i) => Math.abs(x - s[(i + 1) % n]) < 0.0002), 'no click in the loop');
console.log('wachton ok', db.toFixed(1), 'dB');
