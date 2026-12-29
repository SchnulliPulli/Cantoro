// Handwriting: clef and key are found together from all lines of a page (js/omrscore.js).   node tests/handschrift.test.mjs
import assert from 'node:assert/strict';
import { handKey } from '../js/omrscore.js';
const TOP = { G: 38, G8: 31, F: 26, C3: 32, C4: 30 }, P = (o) => ({ G: 0, F: 0, C: 0, G8: 0, ...o });
// places of the flats from the top line down: treble 4 1 5 2, bass 6 3 7 4
const flats = { G: [4, 1, 5, 2, 6], F: [6, 3, 7, 4, 8] }, sharps = { G: [0, 3, -1, 2], F: [2, 5, 1, 4] };
const line = (k, pos, o, up) => ({ k, C: { p: P(o), pos: 6 }, A: pos.map((posF) => ({ posF, up: up ? 0.5 : 0, dn: up ? 0 : 0.5 })) });
// every line shows other signs of the three flats
let r = handKey([line(0, [4, 1], { G: 0.6 }), line(1, [6, 7], { F: 0.6 }), line(0, [4, 5], { G: 0.4 }), line(1, [6, 3], { F: 0.5 })], 2, TOP);
assert.equal(r.n, -3); assert.deepEqual(r.clefs, ['G', 'F']);
// a clef misread in one line, the signs say otherwise
r = handKey([line(0, flats.G.slice(0, 3), { G: 0.3 }), line(0, flats.G.slice(0, 3), { F: 0.35 }), line(0, flats.G.slice(0, 3), { G: 0.4 })], 1, TOP);
assert.equal(r.n, -3); assert.deepEqual(r.clefs, ['G']);
r = handKey([line(0, sharps.G.slice(0, 2), { G: 0.7 }, true), line(1, sharps.F.slice(0, 2), { F: 0.7 }, true)], 2, TOP); assert.equal(r.n, 2);
// nothing seen: no key, clefs as read
r = handKey([line(0, [], { G: 0.7 }), line(1, [], { F: 0.7 })], 2, TOP); assert.equal(r.n, 0); assert.deepEqual(r.clefs, ['G', 'F']);
console.log('handschrift: ok');
