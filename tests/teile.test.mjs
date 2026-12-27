// Werke aus mehreren Teilen: Überschriften über einer Zeile, Teile im Stück, Export und Import
import assert from 'node:assert';
import { partTitle, keepParts, partsOf, bare } from '../js/omrteile.js';
const w = (t, x0, x1, y, h) => ({ t, x0, x1, y0: y - h / 2, y1: y + h / 2 });
const line = (t, x0, x1, y, h, c = 90) => ({ t, x0, x1, y, h, c, w: t.split(' ').map((q, i, a) => w(q, x0 + ((x1 - x0) * i) / a.length, x0 + ((x1 - x0) * (i + 1)) / a.length, y, h)) });
const o = { S: 10, h: 10, mid: 500, W: 900 };
let r = partTitle([line('Der Musikalischen Gesellschaft in Dortmund', 250, 750, 40, 12), line('Motette', 430, 570, 80, 24), line('„Ach, Herr, strafe mich nicht“', 300, 700, 120, 24), line('Max Reger, op. 110,2', 760, 950, 160, 14)], o);
assert.equal(r.title, 'Ach, Herr, strafe mich nicht'); assert.equal(r.kind, 'Motette');
r = partTitle([line('Nr. 2', 460, 540, 80, 14), line('Selig sind, die da Leid tragen', 300, 700, 110, 16)], o); assert.equal(r.title, 'Nr. 2. Selig sind, die da Leid tragen'); assert.ok(r.num);
r = partTitle([line('III. Agnus Dei', 420, 580, 80, 12)], o); assert.equal(r.title, 'III. Agnus Dei');
assert.equal(partTitle([line('und ein kleiner Text ohne Bedeutung', 300, 700, 80, 10)], o), null);
assert.equal(bare('„Lob“ und „Preis“'), '„Lob“ und „Preis“');
const ends = (i) => [14, 40].includes(i), c = (bar, title, a = {}) => ({ bar, title, big: 2, num: false, room: 20, ...a });
assert.deepEqual(keepParts([c(0, 'A'), c(14, 'B'), c(40, 'C')], ends).map((q) => q.bar), [0, 14, 40]);
assert.deepEqual(keepParts([c(0, 'Lieder'), c(9, 'Lieder'), c(22, 'Lieder')], ends), []); // Kopfzeile auf jeder Seite
assert.deepEqual(partsOf({ title: 'X', meas: { 14: { head: 'B' }, 3: { tempo: 60 } } }), [{ m: 0, n: 'X' }, { m: 14, n: 'B' }]); assert.deepEqual(partsOf({ meas: {} }), []);
console.log('teile ok');
