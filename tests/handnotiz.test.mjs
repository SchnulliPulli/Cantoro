// Handwritten entries in printed music (js/handnotiz.js), drawn here with a shaky hand: node tests/handnotiz.test.mjs
import assert from 'node:assert/strict';
import { colourInk, without, entries, shape, found, build, forget, meaning, strokesOf, pencil } from '../js/handnotiz.js';
const w = 700, h = 220, S = 10.5; let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; };
const draw = (lines, r = 1.1) => { const m = new Uint8Array(w * h); for (const L of lines) for (let i = 0; i + 1 < L.length; i++) { const [a, b] = L[i], [c, d] = L[i + 1], n = Math.ceil(Math.hypot(c - a, d - b) * 3) + 1; for (let k = 0; k <= n; k++) { const x = a + ((c - a) * k) / n, y = b + ((d - b) * k) / n; for (let q = -2; q <= 2; q++) for (let p = -2; p <= 2; p++) if (Math.hypot(p, q) <= r) { const X = Math.round(x + p), Y = Math.round(y + q); if (X >= 0 && Y >= 0 && X < w && Y < h) m[Y * w + X] = 1; } } } return m; };
const hand = (P, j = 0.8) => { const o = []; for (let i = 0; i + 1 < P.length; i++) { const n = Math.max(2, Math.round(Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]) / 9)); for (let k = 0; k < n; k++) o.push([P[i][0] + ((P[i + 1][0] - P[i][0]) * k) / n + rnd() * j, P[i][1] + ((P[i + 1][1] - P[i][1]) * k) / n + rnd() * j]); } o.push(P[P.length - 1]); return o; };
const arc = (x, y, W, b) => hand(Array.from({ length: 9 }, (_, i) => [x + (W * i) / 8, y - b * 4 * (i / 8) * (1 - i / 8)]), 0.5), kinds = (lines) => entries(draw(lines), w, h, S).map((e) => e.k);
const SHAPES = {
  cresc: (x, y) => [hand([[x + 110, y - 9], [x, y], [x + 112, y + 10]])], dim: (x, y) => [hand([[x, y - 8], [x + 96, y]]), hand([[x, y + 9], [x + 94, y + 2]])],
  slur: (x, y) => [arc(x, y, 80, 12)], 'breath-mark': (x, y) => [hand([[x, y - 6], [x + 4, y - 2], [x + 1, y + 6]], 0.3)], accent: (x, y) => [hand([[x, y - 5], [x + 14, y], [x, y + 5]], 0.3)], ring: (x, y) => [hand(Array.from({ length: 17 }, (_, i) => [x + 30 * Math.cos((i / 16) * 6.3), y + 24 * Math.sin((i / 16) * 6.3)]))],
  text: (x, y) => [arc(x, y, 9, 8), arc(x + 11, y, 9, 8), hand([[x + 23, y - 14], [x + 22, y]]), arc(x + 24, y, 8, 7)],
};
let good = 0, all = 0; const bad = []; for (const [k, f] of Object.entries(SHAPES)) for (let i = 0; i < 25; i++) { const g = kinds(f(60 + i * 18, 70 + i * 3)); all++; if (g.length === 1 && g[0] === k) good++; else bad.push(k + '→' + g); } assert.ok(good >= all * 0.93, `${good} von ${all}: ${bad.slice(0, 12)}`);
assert.deepEqual(kinds([...SHAPES.cresc(30, 60), ...SHAPES.dim(200, 60), ...SHAPES['breath-mark'](400, 60)]), ['cresc', 'dim', 'breath-mark'].sort((a, b) => 0), 'drei nebeneinander');
{ const e = entries(draw(SHAPES.cresc(30, 60)), w, h, S)[0], s = strokesOf(e); assert.equal(s.length, e.w * e.h); assert.ok(s.some(Boolean)); }
{ // red ink over black print: found, painted over, the print stays; a sheet without colour is left alone, a coloured print too
  const print = draw([0, 1, 2, 3, 4].map((k) => [[10, 60 + k * S], [690, 60 + k * S]]), 0.6), red = draw(SHAPES.cresc(100, 70)), pic = (c) => { const d = new Uint8ClampedArray(w * h * 4); for (let i = 0; i < w * h; i++) { const q = red[i] && c ? c : print[i] ? [20, 20, 20] : [250, 244, 230]; d.set([...q, 255], i * 4); } return d; };
  const I = colourInk(pic([210, 30, 40]), w, h); assert.ok(I, 'rot gefunden'); const gray = new Uint8ClampedArray(w * h).map((_, i) => (red[i] ? 80 : print[i] ? 20 : 244)), o = without({ gray, w, h }, I.mask); let left = 0, lines = 0; for (let i = 0; i < w * h; i++) { if (red[i] && !print[i] && o.gray[i] < 200) left++; if (print[i] && !red[i] && o.gray[i] < 100) lines++; }
  assert.ok(left < 60, 'Rest ' + left); assert.ok(lines > 3000, 'Druck bleibt'); assert.equal(entries(I.mask, w, h, S)[0].k, 'cresc'); assert.equal(colourInk(pic(null), w, h), null, 'ohne Farbe');
  const d = pic(null); for (let i = 0; i < w * h; i++) if (print[i]) d.set([30, 40, 190, 255], i * 4); assert.equal(colourInk(d, w, h), null, 'blauer Druck ist keine Handschrift'); }
{ // pencil: pale strokes above the staff; a pale print is left alone
  const st = [{ left: 0, right: w, topAt: () => 90, botAt: () => 132 }], p = draw(SHAPES.dim(100, 50)), n = draw([0, 1, 2, 3, 4].map((k) => [[10, 90 + k * S], [690, 90 + k * S]]).concat(Array.from({ length: 14 }, (_, i) => [[40 + i * 40, 165], [52 + i * 40, 175]]))), ink = new Float32Array(w * h).map((_, i) => (n[i] ? 0.97 : p[i] ? 0.45 : 0));
  assert.deepEqual(pencil(ink, w, h, st, S).map((e) => e.k), ['dim']); assert.equal(pencil(ink.map((v) => v * 0.6), w, h, st, S).length, 0); }
{ // into the piece
  const N = () => ({ d: 'q', dots: 0, rest: false, n: [{ m: 60, p: 0 }] }), ev = [N(), N(), N(), N()], sc = { parts: [{ name: 'Alt', staves: [{ ev }] }] }; ev[0].hw = [{ id: 1, k: 'cresc' }]; ev[2].hwE = [1]; ev[1].hw = [{ id: 2, k: 'text' }]; const F = found(sc); assert.equal(F.length, 2);
  assert.ok(build(F[0], 'cresc')); assert.equal(ev[0].hp, 'cresc'); assert.ok(ev[2].hpE); assert.ok(!build(F[0], 'dim'), 'dort steht schon eine'); assert.ok(build(F[1], 'text', 'leise')); assert.equal(ev[1].txt, 'leise'); assert.ok(build(F[1], 'mf')); assert.equal(ev[1].dyn, 'mf'); assert.ok(build(F[1], 'breath-mark')); assert.deepEqual(ev[1].art, ['breath-mark']); assert.ok(!build(F[1], '')); forget(sc); assert.equal(found(sc).length, 0); }
assert.deepEqual([meaning('p'), meaning('mt'), meaning('leíse'), meaning('Atcm'), meaning('Hörner')], [['p', ''], ['mf', ''], ['text', 'leise'], ['text', 'Atem'], ['text', 'Hörner']]);
{ // drawn in the app: the way of a point and the way of the whole picture end at the same place, however the page was turned
  const { along } = await import('../js/omrnet.js'), { placer, fromApp } = await import('../js/handnotiz.js'), w = 800, h = 1100;
  for (const way of [[0, 0, 0], [1, 0, 0], [3, 0.03, 0], [0, -0.05, 0.04], [2, 0.02, -0.03, true], [1, 0.04, 0.02, true]]) for (const [fx, fy] of [[0.2, 0.3], [0.8, 0.7]]) {
    const g = new Uint8ClampedArray(w * h).fill(255), c = Math.cos(way[1]), s = Math.sin(way[1]), t = Math.abs(Math.tan(way[2])); for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) g[(Math.round(fy * h) + y) * w + Math.round(fx * w) + x] = 0;
    const [a, b] = way[0] % 2 ? [h, w] : [w, h], to = way[1] ? { w: Math.round(a * Math.abs(c) + b * (Math.abs(s) + t)), h: Math.round(b * Math.abs(c) + a * Math.abs(s)) } : { w: a, h: b }, im = along(way, { gray: g, w, h }, to);
    let X = 0, Y = 0, n = 0; im.gray.forEach((v, i) => { if (v < 128) { X += i % im.w; Y += (i / im.w) | 0; n++; } }); const p = placer({ asked: { w, h }, way, img: im })(fx, fy); assert.ok(n > 100 && Math.hypot(p[0] - X / n, p[1] - Y / n) < 2, `${way}: ${p} statt ${X / n}, ${Y / n}`);
  }
  const E = fromApp({ asked: { w, h }, way: [0, 0, 0], img: { w, h }, S: 10 }, [{ t: 'shape', s: 'cresc', p: [0.1, 0.1, 0.3, 0.12] }, { t: 'stamp', s: 'mf', x: 0.5, y: 0.2 }, { t: 'stamp', s: '’', x: 0.6, y: 0.2 }, { t: 'pen', p: [0.7, 0.3, 0.75, 0.28, 0.8, 0.3] }, { t: 'hl', p: [0, 0, 1, 1] }]);
  assert.deepEqual(E.map((q) => q.k).sort(), ['breath-mark', 'cresc', 'mf', 'slur']);
}
console.log('handnotiz ok');
