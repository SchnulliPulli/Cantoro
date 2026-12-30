// The drum kit: which strokes count as the written drum, and the beat box.
import assert from 'node:assert/strict'; import { existsSync } from 'node:fs';
import { DRUMS, DRUM, drumLike, kitDrum, drumFrom, drumHeight } from '../js/drums.js';
import { DRUM_KEYS, keyMap, beatOf, setBars, toggleStep, nearStep, barOf, stepsOf } from '../js/trommel.js';
import { DRUMKITS } from '../js/sounds.js';
import { needed } from '../js/orchester.js';
for (const d of DRUMS) { assert.ok(Object.values(DRUM_KEYS).includes(d.m), d.name); assert.equal(drumFrom(d.step, d.oct, d.head), d.m, d.name); }
assert.ok(DRUM > 127 && drumHeight(38) !== drumHeight(36));
assert.equal(kitDrum(40), 38); assert.equal(kitDrum(99), null);
assert.ok(drumLike(42, 46) && drumLike(38, 40) && !drumLike(38, 36) && !drumLike(42, 49));
assert.equal(keyMap({ drumKeys: { KeyA: 36 } }).KeyA, 36); assert.equal(keyMap({}).KeyA, 37);
let B = beatOf('rock'); assert.equal(stepsOf(B), 16); assert.deepEqual(B.h[38], [4, 12]);
B = setBars(B, 2); assert.equal(stepsOf(B), 32); assert.deepEqual(B.h[38], [4, 12, 20, 28]);
toggleStep(B, 49, 16); assert.deepEqual(barOf(B, 1).filter((h) => h.m === 49), [{ t: 0, m: 49 }]); assert.equal(barOf(B, 0).filter((h) => h.m === 49).length, 0);
B = setBars(B, 1); assert.equal(B.h[49], undefined); assert.deepEqual(B.h[38], [4, 12]);
toggleStep(B, 38, 4); assert.deepEqual(B.h[38], [12]); assert.equal(beatOf('rock').h[38].length, 2); // the list itself stays as it is
assert.equal(nearStep(B, 191), 0); assert.equal(nearStep(B, 17), 1); assert.equal(stepsOf(beatOf('walzer')), 12);
for (const k of DRUMKITS) assert.ok(existsSync(new URL(`../sounds/${k}.snd`, import.meta.url)), k);
const sc = (clef) => ({ parts: [{ staves: [{ clef, ev: [] }] }] }); assert.ok(needed(['violin'], sc('perc')).includes('drumkit')); assert.ok(!needed(['violin'], sc('G')).includes('drumkit'));
console.log('trommel ok');
