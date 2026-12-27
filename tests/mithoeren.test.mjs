// Does the follower find the place in the music? node tests/mithoeren.test.mjs
import assert from 'node:assert/strict';
import { route, Follower } from '../js/mithoeren.js';
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const T = [[60, 'q'], [62, 'q'], [64, 'q'], [65, 'q'], [67, 'h'], [67, 'h'], [69, 'q'], [69, 'q'], [69, 'q'], [69, 'q'], [67, 'w'], [69, 'q'], [69, 'q'], [69, 'q'], [69, 'q'], [67, 'w'], [65, 'q'], [65, 'q'], [65, 'q'], [65, 'q'], [64, 'h'], [64, 'h'], [62, 'q'], [62, 'q'], [62, 'q'], [62, 'q'], [60, 'w'],
  [67, 'q'], [72, 'q'], [71, 'q'], [69, 'q'], [67, 'h'], [64, 'h'], [65, 'q'], [67, 'q'], [69, 'q'], [71, 'q'], [72, 'w']];
const ev = (l, up = 0) => l.map(([m, d]) => (m ? { d, dots: 0, rest: false, n: [{ m: m + up }] } : { d, dots: 0, rest: true, n: [] }));
const sc = (o = {}) => ({ title: '', beats: 4, beatType: 4, fifths: 0, tempo: 100, parts: [{ name: 'S', staves: [{ clef: 'G', ev: ev(T) }] }, { name: 'B', staves: [{ clef: 'F', ev: ev(T, -16) }] }], ...o });
/** somebody sings it: speed, wrong notes, breaths. Answers how far off the follower was (bars), and how long */
function sing(way, { speed = 1, wrong = 0, wait = 0, from = 0, choir = false, breath = true, dt = 0.05 } = {}) {
  const F = new Follower(way); F.start(from); let t = from, off = 0, n = 0, max = 0, o; for (let i = 0; i < wait / dt; i++) o = F.hear(dt, { m: null, c: 0, loud: false }); assert.ok(!wait || (!o.begun && Math.abs(o.sec - from) < 0.7));
  let bad = 0, was = -1; const from0 = t; while (t < way.total - 0.1) {
    const i = Math.min(way.N - 1, Math.round(t / way.step)), l = way.tune[i], note = l[0]; if (note !== was) { was = note; bad = rnd() < wrong ? (rnd() < 0.5 ? 2 : -3) : 0; }
    const quiet = !l.length || (breath && t % 9.6 < 0.3); let ch = null; if (!quiet && choir) { ch = new Float32Array(12); let s = 0; for (let k = 0; k < 12; k++) { ch[k] = Math.max(0, (way.all[i] ? way.all[i][k] : 0) + (rnd() - 0.5) * 0.5); s += ch[k] ** 2; } for (let k = 0; k < 12; k++) ch[k] /= Math.sqrt(s) || 1; }
    o = F.hear(dt, quiet ? { m: null, c: 0, loud: false } : choir ? { m: null, c: 0.4, ch, loud: true } : { m: note + bad + (rnd() - 0.5) * 0.9 - 12 * (rnd() < 0.05), c: 0.95, loud: true });
    const d = Math.abs(o.bar - way.bar[i]); if (t > from0 + 3) { off += d; n++; max = Math.max(max, d); } t += dt * (typeof speed === 'function' ? speed(t) : speed); }
  return { mean: off / n, max };
}
const own = route(sc(), [0]), all = route(sc());
for (const [name, way, o, lim] of [['im Tempo', own, {}, 0.3], ['langsamer', own, { speed: 0.7 }, 0.4], ['schneller', own, { speed: 1.4 }, 0.4], ['frei im Tempo', own, { speed: (t) => 1 + 0.35 * Math.sin(t / 3) }, 0.4], ['falsche Töne', own, { wrong: 0.2 }, 0.5], ['erst später', own, { wait: 6 }, 0.3], ['Chor', all, { choir: true }, 0.5], ['Chor langsam', all, { choir: true, speed: 0.75 }, 0.6], ['ab Takt 9', own, { from: 8 * 2.4 }, 0.4]]) {
  const L = Array.from({ length: 8 }, () => sing(way, o)), r = { mean: L.reduce((a, b) => a + b.mean, 0) / L.length, max: Math.max(...L.map((x) => x.max)) }; console.log(`${name}: im Mittel ${r.mean.toFixed(2)} Takte daneben, höchstens ${r.max}`); assert.ok(r.mean < lim, name); }
{ // somebody begins in another place than expected and is found
  const F = new Follower(own); let t = 8 * 2.4, o; for (; t < own.total - 1; t += 0.05) { const l = own.tune[Math.round(t / own.step)]; o = F.hear(0.05, { m: l[0] ?? null, c: 0.95, loud: !!l.length }); } assert.ok(Math.abs(o.bar - own.bar[Math.round(t / own.step)]) <= 1, 'Sprung'); }
{ // talking and noise do not turn pages
  const F = new Follower(own); let o; for (let i = 0; i < 400; i++) o = F.hear(0.05, { m: 48 + rnd() * 20, c: 0.5 + rnd() * 0.3, ch: null, loud: rnd() < 0.6 }); console.log('Reden 20 s: Takt', o.bar + 1); assert.ok(o.bar < 3, 'Reden'); }
{ const t0 = performance.now(), F = new Follower({ ...own, ...route(sc({ parts: [{ name: 'S', staves: [{ clef: 'G', ev: ev(Array(8).fill(T).flat()) }] }] })) }); F.sung = true; F.p.fill(1 / F.w.N); for (let i = 0; i < 200; i++) F.hear(0.05, { m: 60, c: 0.9, ch: new Float32Array(12).fill(0.28), loud: true }); console.log(`${(F.w.N * F.w.step / 60).toFixed(1)} min Musik: ${((performance.now() - t0) / 200).toFixed(2)} ms je Blick`); }
console.log('mithoeren: ok');
