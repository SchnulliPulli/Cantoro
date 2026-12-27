// A bar as a draft: free values, chord tones that jump over each other. node tests/takt.test.mjs
import assert from 'node:assert';
globalThis.window = globalThis; globalThis.document = globalThis.document || { createElement: () => ({ style: {}, getContext: () => null }), addEventListener() {}, querySelector: () => null, documentElement: { style: {} } }; globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {} };
const { newScore, diatonicShift } = await import('../js/editor.js'), T = await import('../js/takt.js');
const N = (m, d = 'q', o = {}) => ({ d, dots: 0, rest: false, n: [].concat(m).map((x) => ({ m: x, p: 0 })), ...o }), H = { move: (m, n) => diatonicShift(m, n, 0), acc: (n, k) => { n.m += k; }, ref: () => 71 };
const sc = newScore('piano'); const S = sc.parts[0].staves[0]; S.ev = [N(60), N(62), N(64), N(65), N(67, 'h'), N(69, 'h')];
let D = T.draft(sc, 0, 0, S.ev, 1); assert.deepEqual([D.m, D.a, D.z, D.need, D.i], [0, 0, 4, 192, 1]); assert.equal(T.over(D), 0);
T.apply(D, 'd', 'e', H); assert.equal(T.over(D), -24); assert.equal(T.says(-24), 'Im Takt fehlt noch eine Achtel'); assert.equal(T.says(36), 'Eine punktierte Achtel zu viel im Takt');
T.apply(D, 'ins', '', H); assert.equal(T.over(D), 0); assert.equal(D.i, 2);
T.apply(D, 'd', 'h', H); assert.equal(T.over(D), 72); assert.equal(T.canFit(D), false); T.apply(D, 'undo', '', H); assert.equal(T.over(D), 0);
// three eighths become a triplet: an eighth is missing, a rest fills it
D = T.draft(sc, 0, 0, S.ev, 0); for (const i of [0, 1, 2]) { D.i = i; T.apply(D, 'd', 'e', H); } D.i = 0; T.apply(D, 't3', 'e', H); assert.equal(T.over(D), -96); T.apply(D, 'fit', '', H); assert.equal(T.over(D), 0); assert.ok(D.ev.at(-1).rest);
D.i = 1; T.apply(D, 't3', 'q', H); assert.ok(T.over(D) > 15 && T.over(D) < 17); D.i = 2; T.apply(D, 'del', '', H); assert.equal(T.over(D), 0); // quarter + eighth in one triplet
D.i = 0; T.apply(D, 't3', '', H); assert.ok(!D.ev[0].tup && !D.ev[1].tup && T.over(D) > 0);
// second bar
D = T.draft(sc, 0, 0, S.ev, 5); assert.deepEqual([D.m, D.a, D.z, D.need], [1, 4, 6, 192]);
// a tone jumps over the others of the chord and none gets lost
S.ev[0] = N([60, 64, 67]); D = T.draft(sc, 0, 0, S.ev, 0); D.ni = 0; const seen = []; for (let i = 0; i < 6; i++) { T.apply(D, 'up', '', H); seen.push(D.ev[0].n.map((n) => n.m).join('+')); assert.equal(D.ev[0].n.length, 3); }
assert.deepEqual(seen, ['62+64+67', '64+65+67', '64+67+69', '64+67+71', '64+67+72', '64+67+74']);
for (let i = 0; i < 6; i++) T.apply(D, 'down', '', H); assert.equal(D.ev[0].n.map((n) => n.m).join('+'), '60+64+67');
T.apply(D, 'tone', '', H); assert.equal(D.ev[0].n.length, 4);
assert.ok(T.picture(sc, D).parts[0].staves[0].ev.length === 4);
// several notes at once, copies in front and behind
{
  const V = () => D.ev.map((e) => (e.rest ? 'r' : e.n.map((n) => n.m).join('+')) + e.d + (e.dots ? '.' : '')).join(' ');
  S.ev = [{ ...N([60, 64], 'e'), sx: 90, lyr: 'la' }, { ...N(62, 'e'), sx: 120 }, N(64), N(65), N(67)]; D = T.draft(sc, 0, 0, S.ev, 0); const v0 = V();
  T.apply(D, 'dup', '1', H); assert.equal(V(), '60+64e 60+64e 62e 64q 65q 67q'); assert.deepEqual([D.i, D.ev[1].sx, D.ev[1].lyr], [1, undefined, undefined]); assert.equal(T.over(D), 24);
  T.apply(D, 'undo', '', H); assert.equal(V(), v0); T.reach(D, 0); T.reach(D, 1); assert.deepEqual(T.span(D), [0, 1]);
  T.apply(D, 'dup', '1', H); assert.equal(V(), '60+64e 62e 60+64e 62e 64q 65q 67q'); assert.deepEqual(T.span(D), [2, 3]);
  T.apply(D, 'mv', '1', H); assert.equal(V(), '60+64e 62e 64q 60+64e 62e 65q 67q'); assert.deepEqual(T.span(D), [3, 4]);
  T.apply(D, 'd', 'q', H); T.apply(D, 'd', 'e', H); T.apply(D, 'rest', '', H); assert.equal(V(), '60+64e 62e 64q re re 65q 67q');
  T.apply(D, 'del', '', H); assert.equal(V(), '60+64e 62e 64q 65q 67q'); assert.equal(T.over(D), 0); assert.ok(!D.r);
  D.i = 2; T.apply(D, 'dup', '-1', H); assert.deepEqual([V(), D.i], ['60+64e 62e 64q 64q 65q 67q', 2]);
  D.i = 0; T.reach(D, 5); T.apply(D, 'del', '', H); assert.equal(D.ev.length, 6); // never an empty bar
}
// one voice whose stems go up and down was read as two: in the order of the sheet it is one again
{
  const X = (m, d, sx, dots = 0) => ({ d, dots, rest: false, n: [{ m, p: 0 }], sx }), R = (d, dots = 0) => ({ d, dots, rest: true, n: [], hid: true });
  S.ev = [X(71, 'e', 10), X(76, 's', 30), X(74, 's', 45), R('q'), X(72, 'q', 130), X(71, 'q', 170), N(60, 'w')];
  S.v2 = [R('q'), X(69, 'e', 70), X(67, 'e', 100), R('h'), R('w')];
  sc.scan = { bars: [[0, 0, 200, [0, 0, 40]], [0, 200, 400, [0, 0, 40]]] }; const J = T.joined(sc, 0, 1, 1); assert.deepEqual(J.ev.map((e) => e.n[0].m), [71, 76, 74, 69, 67, 72, 71]); assert.equal(J.i, 3); assert.ok(J.clean && T.over(J) === 0 && J.wipe.length === 1);
  S.v2[1].sx = 12; const K = T.joined(sc, 0, 0, 0); assert.ok(!K.clean); assert.equal(K.ev.reduce((n, e) => n + e.n.length, 0), 7); // sounds together: only when asked for, and nothing is lost
  // moving: a triplet stays whole, words stay at their place, everything else keeps its order
  delete sc.scan; delete S.v2; S.ev = [...[60, 62, 64].map((m) => ({ ...N(m, 'e'), tup: true })), { ...N(65), lyr: 'a' }, { ...N(67), lyr: 'b' }, N(69)];
  let M = T.draft(sc, 0, 0, S.ev, 3); T.apply(M, 'mv', '-1', H); assert.deepEqual(M.ev.map((e) => e.n[0].m), [65, 60, 62, 64, 67, 69]); assert.equal(T.over(M), 0);
  M = T.draft(sc, 0, 0, S.ev, 3); T.apply(M, 'mv', '1', H); assert.deepEqual(M.ev.map((e) => [e.n[0].m, e.lyr]).slice(3), [[67, 'a'], [65, 'b'], [69, undefined]]);
  M = T.draft(sc, 0, 0, S.ev, 0); T.apply(M, 'mv', '1', H); assert.deepEqual(M.ev.map((e) => e.n[0].m), [62, 60, 64, 65, 67, 69]);
}
console.log('Takt-Entwurf ok');
