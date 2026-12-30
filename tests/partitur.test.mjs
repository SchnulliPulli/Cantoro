// Orchesterpartituren: Namen am Rand und Stimmung der transponierenden Instrumente
import assert from 'node:assert/strict';
import { kindOf, tuneOf } from '../js/omrpartitur.js';
const W = (t) => t.split(' ').map((q) => ({ t: q, c: 90 }));
for (const [t, k, tune] of [['2 Flöten', 'fl', ''], ['Hörner in F', 'cor', 'F'], ['Kl. Fl.', 'picc', ''], ['K. Fag.', 'cfg', ''], ['Baß', 'b', ''], ['Klarinetten in B', 'cl', 'B'], ['Hr. in C', 'cor', 'C'], ['2 Fagotte', 'fg', ''], ['Violoncello', 'vc', ''], ['Sopran', 's', ''], ['Harfe', 'arpa', '']]) { assert.equal((kindOf(W(t)) || {}).k, k, t); assert.equal(tuneOf(W(t)), tune, t); }
assert.equal(kindOf(W('p dolce')), null);
console.log('partitur ok');
