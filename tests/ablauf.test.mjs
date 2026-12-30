// node tests/ablauf.test.mjs – Reihenfolge beim Abspielen: Wiederholungen, D.C., D.S., Fine, eine und zwei Codas
import assert from 'node:assert/strict';
import { playOrder, jumpList, navOfWords, addNav } from '../js/navorder.js';
const O = (meas, n) => playOrder({ meas }, n).map((i) => i + 1).join(' ');
assert.equal(O({ 0: { bar: 'repS' }, 1: { volta: '1', bar: 'repE' }, 2: { volta: '2' } }, 4), '1 2 1 3 4');
assert.equal(O({ 1: { nav: 'fine' }, 3: { nav: 'dcfine' } }, 4), '1 2 3 4 1 2');
assert.equal(O({ 1: { nav: 'segno' }, 2: { nav: 'tocoda' }, 4: { nav: 'dscoda' }, 5: { nav: 'coda' } }, 7), '1 2 3 4 5 2 3 6 7');
// zwei Codas: "2nd time to 𝄌, 3rd time to 𝄌𝄌" im selben Takt, zweimal D.S.
const Z = { 1: { nav: 'segno' }, 2: { nav: 'tocoda', toCoda2: true }, 4: { nav: 'dscoda' }, 5: { nav: 'coda' }, 6: { nav: 'dscoda2' }, 7: { nav: 'coda2' } };
assert.equal(O(Z, 9), '1 2 3 4 5 2 3 6 7 2 3 8 9');
// dasselbe ohne Unterscheidung geschrieben: die zweite Coda ist nach dem zweiten D.S. an der Reihe
assert.equal(O({ 1: { nav: 'segno' }, 2: { nav: 'tocoda' }, 4: { nav: 'dscoda' }, 5: { nav: 'coda' }, 6: { nav: 'dscoda' }, 7: { nav: 'coda' } }, 9), '1 2 3 4 5 2 3 6 7 2 3 8 9');
for (const [t, w] of [['D.S. al Coda', 'dscoda'], ['D.S. al 𝄌', 'dscoda'], ['D.S. al 𝄌𝄌', 'dscoda2'], ['D.S. al 2. Coda', 'dscoda2'], ['2nd time to 𝄌', 'tocoda'], ['3rd time to 𝄌𝄌', 'tocoda2'], ['To Coda', 'tocoda'], ['To Coda 2', 'tocoda2'], ['D.C.', 'dc'], ['Da Capo al Fine', 'dcfine'], ['Dal Segno al Fine', 'dsfine'], ['Fine', 'fine'], ['Coda', 'tocoda'], ['to come', null], ['discover', null]]) assert.equal(navOfWords(t), w, t);
{ const a = {}; addNav(a, 'tocoda'); addNav(a, 'tocoda2'); assert.deepEqual(a, { nav: 'tocoda', toCoda2: true }); const b = { nav: 'tocoda' }; addNav(b, 'dscoda'); assert.deepEqual(b, { nav: 'dscoda', toCoda: true }); }
// Sprungknöpfe: vom D.S. zum Segno, von "to Coda" zur Coda, und zurück
{ const J = jumpList({ meas: { 1: { nav: 'segno' }, 2: { nav: 'tocoda' }, 4: { nav: 'dscoda' }, 5: { nav: 'coda' } } }, 7), to = (m) => J.filter((j) => j.m === m && !j.back).map((j) => j.to); assert.deepEqual(to(4), [1]); assert.deepEqual(to(2), [5]); assert.ok(J.some((j) => j.back && j.m === 5)); assert.deepEqual(jumpList({ meas: {} }, 7), []); }
// pausierende Stimmen: von selbst ausblenden nur, wenn eine Stimme lange Pause hat
{ const { restHide } = await import('../js/leerzeilen.js'), note = { d: 'w', dots: 0, n: [{ m: 60 }] }, rest = { d: 'w', dots: 0, rest: true, n: [] }, part = (ev) => ({ staves: [{ clef: 'treble', ev, v2: [] }] }), S = (...p) => ({ time: [4, 4], parts: p.map(part) }), many = (e, n) => Array.from({ length: n }, () => e);
  assert.equal(restHide(S(many(note, 8), [note, ...many(rest, 5), note, note])), true); assert.equal(restHide(S(many(note, 8), [note, rest, ...many(note, 6)])), false); assert.equal(restHide(S([note, ...many(rest, 7)])), false); assert.equal(restHide(S(many(note, 8), many(rest, 8))), false); }
console.log('ablauf ok');
