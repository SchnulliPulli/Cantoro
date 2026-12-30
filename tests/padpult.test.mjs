// node tests/padpult.test.mjs – Pad-Pult: Belegung, MIDI, Raster, Scheiben, Namen
import assert from 'node:assert/strict';
import { firstBanks, midiPad, snap, slice, semis, padName, clean, PAD_KEYS } from '../js/padpult.js';
const B = firstBanks(); assert.equal(B.length, 8); assert.ok(B.every((b) => b.length === 16)); assert.ok(B.slice(0, 4).flat().every((p) => clean(p))); assert.ok(B.slice(4).flat().every((p) => p === null));
assert.equal(Object.keys(PAD_KEYS).length, 32); assert.deepEqual(PAD_KEYS.KeyQ, [0, 4]);
assert.deepEqual(midiPad(36), [0, 12]); assert.deepEqual(midiPad(51), [0, 3]); assert.deepEqual(midiPad(52), [1, 12]); assert.equal(midiPad(20), null); assert.deepEqual(midiPad(20, { 20: [1, 5] }), [1, 5]);
assert.equal(snap(50, 12, 192), 48); assert.equal(snap(190, 12, 192), 0); assert.equal(snap(-3, 0, 192), 189); assert.equal(snap(200, 24, 192), 0);
assert.deepEqual(slice({ a: 0, b: 1 }, 15), [15 / 16, 1]); assert.deepEqual(slice({ a: 0.5, b: 1 }, 0), [0.5, 0.53125]); assert.equal(semis(12), -4); assert.equal(semis(8), 0); assert.equal(semis(3), 11);
assert.equal(padName({ t: 'note', n: [60, 63, 67] }), 'Cm'); assert.equal(padName({ t: 'note', n: [59, 62, 65] }), 'H°'); assert.equal(padName({ t: 'note', n: [60] }), 'C4');
assert.equal(clean({ t: 'file' }), null); assert.equal(clean({ t: 'drum', m: 999 }), null); assert.equal(clean('x'), null); { const p = clean({ t: 'file', s: 'a', a: -3, b: 9, vol: 'x', c: 'url(x)', mode: 'y', name: 'z'.repeat(99) }); assert.deepEqual([p.a, p.b, p.vol, p.c, p.mode, p.name.length], [0, 1, 1, '#7c6cff', 'shot', 24]); }
{ const { arranged } = await import('../js/umstellen.js'); const h = ['a', 'b', 'c']; if (arranged(h, ['c', 'x', 'a', 'c']).join('') !== 'cab' || arranged(h, null).join('') !== 'abc') throw new Error('Reihenfolge der Tools'); }
console.log('padpult ok');
