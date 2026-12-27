// Transposing keeps the spelling: node tests/transponieren.test.mjs
import assert from 'node:assert/strict';
globalThis.localStorage ??= { getItem: () => null, setItem() {} }; globalThis.document ??= { addEventListener() {}, createElement: () => ({ style: {} }), documentElement: { style: {} } }; globalThis.addEventListener ??= () => {}; globalThis.window ??= globalThis;
const { newScore, spell, rootSpell } = await import('../js/editor.js'), { transposeScore } = await import('../js/compose.js');
const NAMES = { '-2': 'bb', '-1': 'b', 0: '', 1: '#', 2: 'x' };
const make = (fifths, notes, ch) => { const sc = newScore('piano'); sc.fifths = fifths; sc.parts[0].staves[0].ev = notes.map(([m, p = 0], i) => ({ d: 'q', dots: 0, rest: false, n: [{ m, p }], ...(i || !ch ? {} : { ch }) })); return sc; };
const read = (sc) => sc.parts[0].staves[0].ev.map((e) => { const s = spell(e.n[0].m, sc.fifths, e.n[0].p); return s.step + NAMES[s.alter] + s.oct; }).join(' ');
// h minor with its leading note a sharp
const h = () => make(2, [[71], [70, 1], [74], [73]]);
assert.equal(read(transposeScore(h(), 2)), 'C#5 B#4 E5 D#5');
assert.equal(read(transposeScore(h(), 1)), 'C5 B4 Eb5 D5');
assert.equal(read(transposeScore(h(), -1)), 'Bb4 A4 Db5 C5');
assert.equal(read(transposeScore(h(), -3)), 'G#4 Fx4 B4 A#4');
// c major with a lowered seventh and a raised fourth; an octave changes nothing in the names
const c = () => make(0, [[60], [70, -1], [66, 1]], { r: 10, s: -1, k: 'maj', b: 2 });
assert.equal(read(transposeScore(c(), 5)), 'F4 Eb5 B4');
assert.equal(read(transposeScore(c(), 12)), 'C5 Bb5 F#5');
const d = transposeScore(c(), 2), k = d.parts[0].staves[0].ev[0].ch; assert.equal(read(d), 'D4 C5 G#4'); assert.equal(rootSpell(k.r, d.fifths, k.s).step, 'C'); assert.equal(k.b, 4);
// there and back in every key
for (let f = -6; f <= 6; f++) for (let n = -6; n <= 6; n++) { const a = make(f, [[60], [62], [64], [65], [67], [69], [71]]), was = a.parts[0].staves[0].ev.map((e) => e.n[0].m).join(); assert.equal(transposeScore(transposeScore(a, n), -n).parts[0].staves[0].ev.map((e) => e.n[0].m).join(), was); }
console.log('Transponieren: ok');
