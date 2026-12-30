// Klatschzeilen (eine Linie): aus Zeichen werden Notenwerte, die den Takt genau füllen
import assert from 'node:assert/strict';
import { rhythmBar, rhythmSame } from '../js/omrtrommel.js';
import { readFileSync } from 'node:fs';
const h = (x, k) => ({ x, h: 'x', v: 0.9, p: { h: 0.03, q: 0.06, e: 0.06, s: 0.03, t: 0.01, [k]: 0.85 } }), r = (x, k) => ({ x, v: 0.9, p: { w: 0, h: 0, q: 0, e: 0, s: 0, [k]: 0.9 } });
const key = (b) => b && b.map((e) => (e.h ? 'x' : 'r') + e.d + '.'.repeat(e.dots)).join(' ');
assert.equal(key(rhythmBar([r(0, 'q'), h(1, 'q'), r(2, 'q'), h(3, 'q')], 192)), 'rq xq rq xq');
assert.equal(key(rhythmBar([r(0, 'e'), h(1, 'e'), h(2, 'q'), r(3, 'q'), h(4, 'q')], 192)), 're xe xq rq xq');
assert.deepEqual(rhythmBar([r(0, 'w')], 192), []); assert.deepEqual(rhythmBar([], 192), []);
assert.equal(key(rhythmBar([r(0, 'q'), h(1, 'q'), h(3, 'e'), h(4, 'e')], 192)).split(' ').filter((q) => q[0] === 'x').length, 3); // a rest was overlooked: the bar is full all the same
{ const A = () => rhythmBar([r(0, 'q'), h(1, 'q'), r(2, 'q'), h(3, 'e'), h(4, 'e')], 192), B = [A(), A(), A(), A(), rhythmBar([h(1, 'q'), h(3, 'e'), h(4, 'e')], 192), [], null], o = rhythmSame(B); assert.equal(key(o[4]), 'rq xq rq xe xe'); assert.equal(o[6], null); }
assert.equal(readFileSync(new URL('../js/omrnet.js', import.meta.url), 'utf8').includes("console.log('#"), false);
{ // the check asks only for the rhythm and offers what the line does elsewhere
  const { plausible } = await import('../js/plausible.js'), q = (d, r) => ({ d, dots: 0, rest: !!r, n: r ? [] : [{ m: 39, p: 0 }] }), bar = () => [q('q', 1), q('q'), q('q', 1), q('q')], sung = Array.from({ length: 5 }, () => ({ d: 'w', dots: 0, rest: false, n: [{ m: 67, p: 0 }] }));
  const sc = { title: '', beats: 4, beatType: 4, fifths: 0, tempo: 100, meas: {}, parts: [{ name: 'Klatschen', staves: [{ clef: 'perc', one: true, ev: [...bar(), ...bar(), q('w', 1), ...bar(), ...bar()] }] }, { name: 'Sopran', staves: [{ clef: 'G', ev: sung }] }], scan: { id: 'x', bars: [], heads: [], doubt: [[0, 2, 6, 0, 0, 0, 0]] } };
  const Q = plausible(sc).filter((o) => o.gi === 0); assert.equal(Q.length, 1); assert.equal(Q[0].m, 2); assert.match(Q[0].msg, /Rhythmus/); assert.equal(Q[0].fixes.length, 1);
  Q[0].fixes[0].go(sc); assert.equal(sc.parts[0].staves[0].ev.length, 20); assert.equal(sc.parts[0].staves[0].ev[9].n[0].m, 39);
}
console.log('klatschen ok');
