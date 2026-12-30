// Klavier unter Singstimmen: immer die beiden untersten Zeilen, auch wenn die Zeilen darüber wechseln
import assert from 'node:assert';
import { withPiano, pianoBelow, labelOf } from '../js/omrklavier.js';

const sys = (clefs, join, labels = {}, base = 0) => ({ idx: clefs.map((_, i) => base + i), staves: clefs.map((c) => ({ clef: c })), join, r: { text: { labels: Object.fromEntries(Object.entries(labels).map(([k, v]) => [base + +k, v])) } } });
const S3 = () => sys(['G8', 'G', 'F'], [0, 1], { 0: ['Solo'] }), S5 = (l) => sys(['G8', 'G', 'F', 'G', 'F'], [0, 0, 0, 1], l), K5 = (l) => sys(['G', 'G', 'F', 'G', 'F'], [0, 0, 0, 1], l), S6 = () => sys(['G8', 'G', 'G', 'F', 'G', 'F'], [0, 0, 0, 0, 1], { 0: ['Solo'], 1: ['Kinderchor'] });

const all = [S3(), S3(), S5({ 1: ['Alt'], 2: ['Bass'] }), S5(), K5({ 0: ['Kinderchor'] }), K5(), S6(), S6()], w = withPiano(all), at = all.map((s) => w.at(s.staves).join(''));
assert.equal(w.n, 6); assert.deepEqual(w.names, ['Solo', 'Kinderchor', 'Sopran / Alt', 'Tenor / Bass', 'Klavier']);
assert.deepEqual(at, ['045', '045', '02345', '02345', '12345', '12345', '012345', '012345']); assert.ok(w.silent && w.keys);
assert.deepEqual(w.sung, [true, true, true, true, false]);

// ein Chorsatz ohne Klavier: Taktstriche laufen nirgends oder überall durch
assert.equal(withPiano([sys(['G', 'G', 'G8', 'F'], [0, 0, 0]), sys(['G', 'G', 'G8', 'F'], [0, 0, 0])]), null);
assert.equal(withPiano([sys(['G', 'G', 'F', 'F'], [1, 1, 1])]), null);
assert.ok(pianoBelow(S3())); assert.ok(!pianoBelow(sys(['G', 'F'], [0])));
// immer dieselbe Besetzung: nichts auszublenden
const e = withPiano([S3(), S3()]); assert.equal(e.silent, false); assert.deepEqual(e.names, ['Solo', 'Klavier']);
assert.equal(labelOf('Sopr.'), 'Sopran'); assert.equal(labelOf('Doo,'), '');
console.log('klavier ok');
