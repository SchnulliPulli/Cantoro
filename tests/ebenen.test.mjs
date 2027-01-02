// What somebody else has written in lies in layers of its own (js/ebenen.js)
import assert from 'node:assert/strict';
import { join, count } from '../js/ebenen.js';
const a = (s, l, k) => ({ t: 'stamp', s, x: 0.5, y: 0.5, ...(l ? { l } : {}), ...(k ? { k } : {}) }), by = { u: 'u1', n: 'Chorleitung' }, mine = { ann: { 0: [a('ich')], 2: [a('auch')] }, view: {} };
let J = join(mine, { ann: { 0: [a('p')], 1: [a('f')] }, view: {} }, by); assert.equal(J.n, 2); assert.equal(count(mine.ann), 2); // nothing of the old one is changed
assert.deepEqual(J.view.layers.map((x) => [x.i, x.n]), [[0, 'Ebene 1'], [1, 'Chorleitung']]); assert.deepEqual(J.ann[0].map((x) => [x.s, x.l || 0]), [['ich', 0], ['p', 1]]);
// sent again: only this layer is renewed, also when the choirmaster has more layers now and hides one
J.ann[0].push(a('neu von mir')); const T = { ann: { 0: [a('pp'), a('geheim', 2)], 3: [a('Atem', 1)] }, view: { layers: [{ i: 0, n: 'Ebene 1' }, { i: 1, n: 'Atem' }, { i: 2, n: 'Privat', off: 1 }] } }; J = join(J, T, by);
assert.deepEqual(J.view.layers.map((x) => x.n), ['Ebene 1', 'Chorleitung · Ebene 1', 'Chorleitung · Atem']); assert.deepEqual(J.ann[0].map((x) => x.s), ['ich', 'neu von mir', 'pp']); assert.equal(J.ann[1], undefined); assert.equal(J.ann[3][0].l, 2); assert.equal(J.ann[2][0].s, 'auch');
// another sender does not disturb the first; a layer that is not sent any more goes
J = join(J, { ann: { 0: [a('x')] }, view: {} }, { u: 'u2', n: 'Alt' }); assert.equal(J.view.layers.length, 4); J = join(J, { ann: { 0: [a('ppp')] }, view: {} }, by); assert.deepEqual(J.view.layers.map((x) => x.n), ['Ebene 1', 'Chorleitung', 'Alt']); assert.equal(count(J.ann), 5);
J = join(J, { ann: {}, view: {} }, by); J = join(J, { ann: {}, view: {} }, { u: 'u2', n: 'Alt' }); assert.equal(J.view.layers, undefined); assert.equal(count(J.ann), 3);
// notes that break elsewhere here: what hangs on a bar looks for it at the next opening
J = join({ ann: { 0: [a('ich', 0, [0, 0])] }, view: { sig: 'hier' } }, { ann: { 4: [a('p', 0, [7, 1]), a('frei')] }, view: { sig: 'dort' } }, by); assert.equal(J.view.sig, 'neu'); assert.deepEqual([J.ann.x.length, J.ann[4].length], [1, 1]);
console.log('ebenen: ok');
