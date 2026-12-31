// Beatbox and drums heard by the app (js/schlagohr.js), with sounds made here: node tests/schlagohr.test.mjs
import assert from 'node:assert/strict';
import { hearDrums, drumsToScore, learn } from '../js/schlagohr.js';
import { barHits } from '../js/drumgrid.js';
const SR = 44100; let seed = 1; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; };
const filt = (x, f, Q, hp) => { const w = (2 * Math.PI * f) / SR, a = Math.sin(w) / 2 / Q, c = Math.cos(w), b = hp ? [(1 + c) / 2, -(1 + c), (1 + c) / 2] : [a, 0, -a]; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return x.map((v) => { const y = (b[0] * v + b[1] * x1 + b[2] * x2 + 2 * c * y1 - (1 - a) * y2) / (1 + a); x2 = x1; x1 = v; y2 = y1; y1 = y; return y; }); }, noise = (n) => Array.from({ length: n }, rnd);
const MOUTH = {
  36: (j) => { let ph = 0; const p = filt(noise((SR * 0.13) | 0), 700, 1); return p.map((v, i) => { const t = i / SR; ph += (2 * Math.PI * (75 + 95 * Math.exp(-t * 30) + j * 15)) / SR; return (0.8 * Math.sin(ph) + 0.3 * Math.sin(2 * ph)) * Math.exp(-t * 24) * Math.min(1, i / 60) + v * 0.5 * Math.exp(-t * 150); }); },
  42: (j) => filt(filt(noise((SR * 0.09) | 0), 6000 + j * 800, 0.8, 1), 7500, 0.8).map((v, i) => v * 0.5 * Math.exp((-i / SR) * 45) * Math.min(1, i / 100)),
  38: (j) => { const n = (SR * 0.14) | 0, a = filt(noise(n), 1900 + j * 400, 1.1), b = filt(noise(n), 3800, 0.8); return a.map((v, i) => (v * 1.1 + b[i] * 0.5) * Math.exp((-i / SR) * 28) * Math.min(1, i / 80)); },
};
const mix = (hits, sec, hiss = 0.002, jit = 0.012) => { const x = new Float32Array(sec * SR); for (const h of hits) { const w = MOUTH[h.m](rnd()), o = ((h.s + rnd() * jit + 0.3) * SR) | 0, g = 0.35 + 0.12 * rnd(); w.forEach((v, i) => { if (o + i < x.length) x[o + i] += v * g; }); } for (let i = 0; i < x.length; i++) x[i] += rnd() * hiss; return x; };
// one mouth: one sound at a time. In sixteenths of a bar
const P = { rock: [16, { 36: [0, 8, 10], 42: [2, 6, 14], 38: [4, 12] }], box: [16, { 36: [0, 3, 8, 10], 42: [2, 6, 7, 14], 38: [4, 12] }], walzer: [12, { 36: [0], 38: [4, 8], 42: [2, 6, 10] }] };
let good = 0, all = 0, say = [];
for (const [id, [n, p]] of Object.entries(P)) for (const bpm of [76, 92, 112, 132]) for (const hiss of [0.002, 0.012]) {
  const H = []; for (let b = 0; b < 4; b++) for (const [m, l] of Object.entries(p)) l.forEach((q) => H.push({ m: +m, s: ((b * n + q) * 15) / bpm }));
  const N = await hearDrums(mix(H, (4 * n * 15) / bpm + 1, hiss), { kind: 'mouth' }), R = drumsToScore(N, {}); all++;
  assert.ok(Math.abs(N.length - H.length) <= 2, `${id} ${bpm}: ${N.length} statt ${H.length} Schläge`);
  const got = JSON.stringify([...barHits(R.sc, 0, 1).hits].map((h) => `${h.m}@${Math.round(h.t / 12)}`).sort()), want = JSON.stringify(Object.entries(p).flatMap(([m, l]) => l.map((q) => `${m}@${q}`)).sort());
  if (R.beats === n / 4 && Math.abs(R.bpm - bpm) <= 2 && got === want) good++; else say.push(`${id} ${bpm} ${hiss}: ${R.beats}/4 bei ${R.bpm} ${got}`);
}
assert.ok(good >= all * 0.85, `${good} von ${all}\n` + say.join('\n')); if (say.length) console.log(`${good} von ${all}`, say);
{ const L = await learn(mix([36, 36, 36, 36, 42, 42, 42, 42, 38, 38, 38, 38].map((m, i) => ({ m, s: i * 0.4 })), 6)); assert.equal(L.count, 12); assert.deepEqual(Object.keys(L.own), ['36', '38', '42']); }
assert.equal(drumsToScore([]).count, 0); assert.equal((await hearDrums(new Float32Array(SR * 2), { kind: 'mouth' })).length, 0, 'Stille');
{ const x = new Float32Array(SR * 4).map((_, i) => 0.3 * Math.sin((2 * Math.PI * 220 * i) / SR) * Math.min(1, i / 9000)); assert.ok((await hearDrums(x, { kind: 'kit' })).length <= 1, 'ein gehaltener Ton ist kein Schlagzeug'); }
console.log('schlagohr: ok');
