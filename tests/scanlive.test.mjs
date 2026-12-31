// Pages that are put behind a piece while it is being checked (js/scanlive.js): node tests/scanlive.test.mjs
import assert from 'node:assert/strict';
const { grow } = await import('../js/scanlive.js'), { plausible: check } = await import('../js/plausible.js');
const N = (m, d = 'w') => ({ d, dots: 0, rest: false, n: [{ m, p: 0 }] }), R = () => ({ d: 'w', dots: 0, rest: true, n: [] }), S = (name, clef, ev, o = {}) => ({ name, staves: [{ clef, ev, ...o }] }), copy = (x) => JSON.parse(JSON.stringify(x));
const head = { title: 'x', tempo: 90, beats: 4, beatType: 4, fifths: 0, mode: 'major' }, bar = (pg, rows) => [pg, 10, 200, ...rows];
// page 1: soprano and bass. From page 2 on somebody claps, a line of its own over each of them
const one = { ...head, parts: [S('Sopran', 'G', [N(72), N(71)]), S('Bass', 'F', [N(48), N(50)])], scan: { id: 'a', from: [0], bars: [0, 1].map(() => bar(0, [[0, 100, 140], [1, 300, 340]])), doubt: [[1, 1, 3, 0, 0, 0]], heads: [[1, 0, 1, 50, 1]], alt: { '1:1': [{ c: 1, ev: [] }] }, ok: ['place:1:0:0:1.0'] } };
const clap = (n) => S(n, 'perc', [R(), R(), ...[0, 1].map(() => N(39))], { one: true });
const two = { ...head, parts: [clap('Klatschen S'), S('Sopran', 'G', [N(72), N(71), N(69), N(67)]), clap('Klatschen B'), S('Bass', 'F', [N(48), N(50), N(52), N(53)])],
  scan: { id: 'b', from: [0, 2], bars: [...[0, 1].map(() => bar(0, [[1, 100, 140], [3, 300, 340]])), ...[2, 3].map(() => bar(1, [[0, 40, 80], [1, 100, 140], [2, 240, 280], [3, 300, 340]]))], doubt: [[3, 1, 3, 0, 0, 0], [3, 2, 3, 0, 0, 0]], heads: [[3, 0, 1, 50, 1], [3, 0, 3, 53, 1]], alt: {}, ok: [] } };
{ // the second bar was changed by hand: page 1 stays, everything known about it points to the right staff
  const cur = copy(one); cur.parts[0].staves[0].ev[1] = N(74); const g = grow(cur, two, one), F = g.parts.map((p) => p.staves[0]);
  assert.deepEqual(g.parts.map((p) => p.name), ['Klatschen S', 'Sopran', 'Klatschen B', 'Bass']); assert.deepEqual(F.map((s) => s.clef), ['perc', 'G', 'perc', 'F']); assert.equal(F[1].ev[1].n[0].m, 74); assert.deepEqual(F[3].ev.map((e) => e.n[0].m), [48, 50, 52, 53]); assert.ok(F[2].one && F[2].ev[0].rest);
  assert.deepEqual(g.scan.bars[0].slice(3).map((q) => q.slice(0, 2)), [[1, 100], [3, 300]]); assert.deepEqual(g.scan.doubt.map((d) => d.slice(0, 2)), [[3, 1], [3, 2]]); assert.deepEqual(g.scan.heads.map((h) => h[0]), [3, 3]); assert.ok(g.scan.alt['3:1']); assert.ok(g.scan.ok.includes('place:3:0:0:1.0'));
}
{ // nothing changed: the new reading as it is
  const g = grow(copy(one), two, one); assert.deepEqual(g.scan.heads.map((h) => h[0]), [3, 3]); }
{ // a wrong number in an older piece: nobody is asked about the pitch of clapping
  const o = copy(two); o.scan.heads.push([2, 0, 2, 39, 1]); const l = check(o); assert.ok(!l.some((q) => o.parts[q.gi].staves[0].clef === 'perc' && !/^(short|left|align|unsure|two)$/.test(q.type)), JSON.stringify(l.map((q) => [q.type, q.gi]))); }
console.log('scanlive: ok');
