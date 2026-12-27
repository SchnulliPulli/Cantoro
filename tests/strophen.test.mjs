// All verses under the notes or written out: node tests/strophen.test.mjs
import assert from 'node:assert/strict';
import { allUnder, writeOut, info } from '../js/strophen.js';
import { numbered } from '../js/omrblock.js';
import { measures } from '../js/editor.js';
const q = (m, lyr, d = 'q', x = {}) => ({ d, dots: 0, rest: false, n: [{ m }], ...(lyr ? { lyr } : {}), ...x }), r = (d) => ({ d, dots: 0, rest: true, n: [] });
const piece = (ev, o = {}) => ({ title: 'T', beats: 4, beatType: 4, fifths: 0, parts: [{ name: 'M', staves: [{ clef: 'G', ev }] }], ...o });
const words = (sc, k = 'lyr') => sc.parts[0].staves[0].ev.filter((e) => e[k]).map((e) => e[k].replace(/\u00a0/g, ' ')).join(' ');
const sum = (l) => l.reduce((a, e) => a + { w: 192, h: 96, q: 48, e: 24 }[e.d] * (e.dots ? 1.5 : 1), 0);
const song = () => piece([q(60, 'Al-'), q(62, 'le'), q(64, 'Vö-'), q(65, 'gel'), q(67, 'sind'), q(69, 'schon'), q(67, 'da,', 'h'), q(60, 'al-'), q(62, 'le'), q(64, 'Vö-'), q(65, 'gel,'), q(67, 'al-'), q(62, 'le.', 'h', {}), r('q')], { verses: '2. Wie sie alle lustig sind,\nflink und froh sich regen!\n\n3. Was sie uns verkünden nun,\nnehmen wir zu Herzen' });
{ const sc = song(); assert.deepEqual(info(sc), { rows: 1, more: 2, two: false }); const a = allUnder(sc); assert.equal(a.ok, true); assert.equal(a.done, 2); assert.equal(words(sc, 'ly2'), '2. Wie sie al- le lus- tig sind, flink und froh sich re- gen!'); assert.equal(words(sc, 'ly3'), '3. Was sie uns ver- kün- den nun, neh- men wir zu Her- zen'); assert.match(words(sc), /^1\. Al- le/); assert.equal(sc.verses, undefined); }
{ const sc = song(), a = writeOut(sc), ev = sc.parts[0].staves[0].ev; assert.equal(a.done, 3); assert.equal(sum(ev), 3 * 4 * 192); assert.ok(ev.every((e) => !e.ly2)); assert.equal(sc.meas[3].bar, 'double'); assert.equal(sc.meas[4].brk, 'line'); assert.equal(sc.meas[11], undefined); assert.match(words(sc), /al- le\. 2\. Wie sie/); }
{ // a repeat whose second time has its own words: two lines are one verse
  const sc = piece([q(60, 'Eins', 'q', { ly2: 'fünf' }), q(62, 'zwei', 'q', { ly2: 'sechs' }), q(64, 'drei', 'q', { ly2: 'acht' }), q(65, 'vier,', 'q', { ly2: 'neun,' }), q(67, 'nun'), q(65, 'noch'), q(64, 'ein'), q(60, 'Schluss.')], { meas: { 0: { bar: 'repE' } }, verses: '2. Du bist mein,\nich bin dein,\ndas ist jetzt fein.' });
  assert.equal(info(sc).two, true); const b = JSON.parse(JSON.stringify(sc)); allUnder(sc); assert.equal(words(sc, 'ly3'), '2. Du bist mein, das ist jetzt fein.'); assert.equal(words(sc, 'ly4'), 'ich bin dein,'); writeOut(b); assert.equal(b.parts[0].staves[0].ev.length, 16); assert.equal(b.meas[2].bar, 'repE'); }
{ // an upbeat: the last bar is short, so that the next verse begins in time
  const sc = piece([q(60, 'O'), q(62, 'du'), q(64, 'gu-'), q(65, 'ter'), q(67, 'Mond,'), q(65, 'du'), q(64, 'gehst'), q(60, 'heim.'), r('q')], { pickup: 48, verses: '2. Ich seh dir lange nach, mein Freund.' }); const a = writeOut(sc); assert.equal(a.ok, true);
  const G = measures(sc, sum(sc.parts[0].staves[0].ev)); assert.deepEqual(G.lens, [48, 192, 144, 48, 192, 192]); assert.equal(sum(sc.parts[0].staves[0].ev), G.end); }
{ // several verses under the notes already
  const sc = piece([q(60, '1. Ja', 'h', { ly2: '2. Nein' }), q(62, 'ja', 'q', { ly2: 'nein' }), q(62, 'ja', 'q', { ly2: 'nein' })]); assert.equal(writeOut(sc).done, 2); assert.equal(words(sc), '1. Ja ja ja 2. Nein nein nein'); }
{ // the number of a verse was lost in the dark: two verses in one
  const V = (n) => Array.from({ length: 6 }, (_, i) => `Zeile ${n} ${i},`).join('\n').replace(/,$/, '.'), N = numbered([{ no: 2, poem: true, t: V('a') }, { no: 3, poem: true, t: V('b').replace(/\.$/, '. LE - ') + V('c') + ' Y.STSCH' }], 1); assert.deepEqual(N.map((q) => q.no), [2, 3, 4]); assert.equal(N[1].t, V('b')); assert.equal(N[2].t, V('c')); }
console.log('strophen: ok');
