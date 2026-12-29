// Which notes hang on one beam, seen in a drawn picture.  node tests/balken.test.mjs
import assert from 'node:assert/strict';
import { beamLinks } from '../js/omrbalken.js';
const w = 900, h = 260, s = 11;
// groups: numbers of notes on one beam; digit: a figure stands on the beam in the middle; blur: pale thin stems
function draw(groups, { up = true, slope = 0, digit = false, pale = false } = {}) {
  const g = new Uint8Array(w * h).fill(238), d = up ? -1 : 1, H = [], ink = pale ? 150 : 25; let x = 40;
  const dot = (X, Y, v) => { const i = Math.round(Y) * w + Math.round(X); if (g[i] > v) g[i] = v; };
  for (let l = 0; l < 5; l++) for (let X = 10; X < w - 10; X++) dot(X, 110 + l * s, 90);
  for (const n of groups) {
    const X = Array.from({ length: n }, (_, i) => x + i * 26), end = (q) => 132 + d * 52 + (q - X[0]) * slope; x = X[n - 1] + 40;
    X.forEach((q, i) => {
      const y = 132 + ((i * 7) % 3 - 1) * s * 0.5; H.push({ x: q, y, k: 'e', attr: { up: up ? 1 : 0, down: up ? 0 : 1 }, p: { e: 0.95, s: 0, t: 0 } }); const sx = q - d * s * 0.6;
      for (let v = -5; v <= 5; v += 0.5) for (let u = -7; u <= 7; u += 0.5) if ((u / 7) ** 2 + (v / 5) ** 2 <= 1) dot(q + u, y + v, 25);
      for (let Y = y; d * (end(q) - Y) > 0; Y += d * 0.5) dot(sx, Y, ink);
      if (i + 1 < n) for (let u = 0; u <= 26; u += 0.5) for (let v = 0; v <= s / 2; v += 0.5) dot(sx + u, end(q + u) - d * v, 25);
      if (digit && n > 4 && i === n >> 1) for (let v = 0; v < 14; v += 0.5) for (let u = -3; u <= 3; u += 0.5) dot(sx + u, end(q) + d * v, 25);
    });
  }
  beamLinks({ w, h, gray: g }, [{ s, H }]); return H.map((q) => q.bj ?? '?').join('');
}
const want = (l) => l.map((n) => '1'.repeat(n - 1) + '0').join(''); let n = 0;
for (const up of [true, false]) for (const slope of [0, 0.12, -0.12]) for (const digit of [false, true]) for (const pale of [false, true]) for (const l of [[5, 4], [2, 6, 3], [7, 2, 2], [3, 3, 5]]) { assert.equal(draw(l, { up, slope, digit, pale }), want(l), JSON.stringify({ l, up, slope, digit, pale })); n++; }
console.log(`${n} Bilder ok`);
