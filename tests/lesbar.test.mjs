// Hinweis bei Handschrift und zu kleinen Bildern: node tests/lesbar.test.mjs
import assert from 'node:assert';
import { hardly, hint, surer } from '../js/lesbar.js';
const page = (n, head, clef, w = 1600, h = 2200) => ({ net: true, S: 10, full: { w, h }, staves: [0, 1].map(() => ({ left: 50, H: Array.from({ length: n / 2 }, () => ({ v: head })), C: clef ? [{ x: 70, v: clef }] : [] })) });
const print = page(60, 0.92, 0.9), hand = page(88, 0.49, 0.07), cover = page(2, 0.2, 0);
assert.equal(hardly(print), ''); assert.equal(hardly(hand), 'hand'); assert.equal(hardly(cover), 'bad');
assert.equal(hardly(page(410, 0.61, 0.51)), '', 'dichter Klaviersatz'); assert.equal(hardly(page(38, 0.79, 0)), '', 'ohne Schlüssel');
assert.equal(hardly(page(60, 0.92, 0.9, 341, 470)), '', 'klein, aber lesbar'); assert.equal(hardly(page(2, 0.13, 0.06, 271, 186)), 'small');
assert.equal(hardly({ net: true, staves: [] }), ''); assert.equal(hardly({ staves: hand.staves, S: 10 }), '', 'altes Verfahren ohne Netz'); assert.equal(hardly(null), '');
assert.equal(hint([print]), null); assert.equal(hint([]), null); assert.equal(hint([cover, print, print]), null, 'Titelblatt');
assert.deepEqual([hint([hand]).t, hint([hand]).all], ['Das sieht nach Handschrift aus', true]);
assert.deepEqual([hint([print, hand, hand]).t, hint([print, hand, hand]).all], ['Seite 2, 3: Das sieht nach Handschrift aus', false]);
// das Handschrift-Netz hat gelesen
const read = { ...page(60, 0.8, 0.8), hand: true }; assert.equal(surer(read, hand), true); assert.equal(surer(hand, print), false); assert.equal(surer(page(4, 0.9, 0.9), hand), false, 'zu wenig Noten');
assert.deepEqual([hint([read]).k, hint([read]).all, hint([read]).t], ['read', false, 'Als Handschrift gelesen']); assert.equal(hint([print, read]).t, 'Seite 2: Als Handschrift gelesen'); assert.equal(hint([{ ...hand, hand: true }]).k, 'hand', 'auch dieses Netz sah kaum etwas');
console.log('lesbar: ok');
