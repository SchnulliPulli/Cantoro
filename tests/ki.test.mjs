// Doubtful bars for a language model and back.  node tests/ki.test.mjs
import assert from 'node:assert/strict';
import { layout } from '../js/editor.js';
import { linesOf, eventsOf, voicesOf, putVoices, request, answer, compare, wordAt, syllables, putWord } from '../js/ki.js';
let n = 0; const test = (t, f) => { f(); n++; console.log('✓', t); }, cp = (x) => JSON.parse(JSON.stringify(x));
const N = (m, d, o = {}) => ({ d, dots: 0, rest: false, n: [].concat(m).map((q) => ({ m: q, p: 0 })), ...o }), R = (d, o = {}) => ({ d, dots: 0, rest: true, n: [], ...o });
const piece = () => ({ title: 'T', beats: 4, beatType: 4, fifths: 1, tempo: 100, meas: {}, parts: [{ name: 'Sopran', prog: 0, staves: [{ clef: 'G', ev: [
  N(67, 'q', { lyr: 'Al-' }), N(69, 'q', { lyr: 'le' }), N(71, 'h', { tie: true }), N(71, 'q', { lyr: 'Welt' }), N(66, 'q', { lyr: 'singt', sx: 5 }), R('h'), N([67, 71], 'w', { lyr: 'so' })] }] }], scan: { id: 's', bars: [], doubt: [[0, 1, 3]] } });

test('a bar as a line and back', () => {
  const s = piece(); assert.deepEqual(linesOf(s, 0, 0), ['G4:4 A4:4 B4:2~']); assert.deepEqual(linesOf(s, 0, 1), ['B4:4 F#4:4 r:2']); assert.deepEqual(linesOf(s, 0, 2), ['G4+B4:1']);
  for (const m of [0, 1, 2]) { const z = cp(s), l = linesOf(s, 0, m); assert.ok(putVoices(z, 0, m, voicesOf(s, 0, m, l))); assert.deepEqual(linesOf(z, 0, m), l); assert.deepEqual(z.parts, s.parts); }
});
test('spelling: every accidental stays what it was called', () => {
  for (const [t, f, m] of [['F#4', 1, 66], ['F4', 1, 65], ['Bb4', 0, 70], ['A#4', -1, 70], ['Cb5', 0, 71], ['B#3', 7, 60], ['F##4', 3, 67], ['Ebb4', -3, 62], ['E4', -3, 64]]) { const e = eventsOf(t + ':4', f); assert.equal(e[0].n[0].m, m, t); const s = piece(); s.fifths = f; s.parts[0].staves[0].ev = [e[0], R('q'), R('h')]; assert.equal(linesOf(s, 0, 0)[0].split(' ')[0], t + ':4'); }
});
test('values: dots, triplets, grace notes, chords', () => {
  const s = piece(), v = voicesOf(s, 0, 1, ['G4:8/3 A4:8/3 B4:8/3 D5:8g C5+E5:4. r:8 G4:4']); assert.ok(putVoices(s, 0, 1, v)); assert.equal(linesOf(s, 0, 1)[0], 'G4:8/3 A4:8/3 B4:8/3 D5:8g C5+E5:4. r:8 G4:4'); assert.equal(layout(s).nMeas, 3);
});
test('words stay with their notes, the bars around stay as they are', () => {
  const s = piece(), z = cp(s); putVoices(z, 0, 1, voicesOf(s, 0, 1, ['B4:4. F#4:8 G4:4 r:4'])); const e = z.parts[0].staves[0].ev;
  assert.equal(e[3].lyr, 'Welt'); assert.deepEqual(linesOf(z, 0, 0), linesOf(s, 0, 0)); assert.deepEqual(linesOf(z, 0, 2), linesOf(s, 0, 2)); assert.equal(e.filter((q) => q.lyr === 'singt').length, 1);
  const y = cp(s); putVoices(y, 0, 1, voicesOf(s, 0, 1, ['A4:4 F#4:4 r:2'])); assert.ok(!y.parts[0].staves[0].ev[2].tie, 'a tie into another note goes');
});
test('a second voice comes and goes', () => {
  const s = piece(); putVoices(s, 0, 1, voicesOf(s, 0, 1, ['B4:4 F#4:4 r:2', 'x:4 D4:4'])); assert.deepEqual(linesOf(s, 0, 1), ['B4:4 F#4:4 r:2', 'x:4 D4:4 x:2']); assert.equal(linesOf(s, 0, 0).length, 1); assert.equal(layout(s).nMeas, 3);
  putVoices(s, 0, 2, voicesOf(s, 0, 2, ['B4:1', 'G4:2 F#4:2'])); assert.deepEqual(linesOf(s, 0, 2), ['B4:1', 'G4:2 F#4:2']); assert.deepEqual(linesOf(s, 0, 1)[1], 'x:4 D4:4 x:2');
  putVoices(s, 0, 1, voicesOf(s, 0, 1, ['B4:4 F#4:4 r:2'])); assert.equal(linesOf(s, 0, 1).length, 1); assert.deepEqual(linesOf(s, 0, 2), ['B4:1', 'G4:2 F#4:2']);
});
test('nonsense is refused with a reason', () => {
  const s = piece(); for (const [l, w] of [[['G4:4'], /geht nicht auf: 1 statt 4/], [['G4:1 G4:4'], /geht nicht auf/], [['H4:1'], /kein Ton/], [['G4:3'], /nicht lesbar/], [['<img src=x>:1'], /kein Ton|nicht lesbar/], [[], /keine Stimmen/], [['G99:1'], /kein Ton/]]) assert.throws(() => voicesOf(s, 0, 0, l), w);
});
test('the request says what is needed', () => {
  const t = request(piece(), 'ab12', [{ gi: 0, m: 1, name: 'Sopran', msg: 'Es fehlte eine Halbe.' }]); for (const w of ['"id":"ab12"', 'Unterste Linie = E4', '1 Kreuz (F#)', 'Takt 2, Sopran', 'B4:4 F#4:4 r:2', 'Es fehlte eine Halbe.']) assert.ok(t.includes(w), w);
  const ex = answer(t.replace('Notenleser', '')); assert.equal(ex.id, 'ab12'); assert.equal(eventsOf(ex.bars[0].lines[0]).length, 3); // the example follows its own rules
});
test('answers as they really come: talk around it, typographic quotes, a comma too many', () => {
  const j = '{"cantoro":1,"id":"ab12","takte":[{"nr":1,"sicher":true,"stimmen":["B4:4 F#4:2."],"hinweis":"punktierte Halbe"}]}';
  for (const t of [j, 'Gern!\n```json\n' + j + '\n```\nViel Spaß', j.replace(/"/g, '“'), j.replace(']}]}', '],}],}').replace('"hinweis":"punktierte Halbe"}', '"hinweis":"punktierte Halbe",}')]) { const a = answer(t); assert.equal(a.id, 'ab12'); assert.deepEqual(a.bars[0].lines, ['B4:4 F#4:2.']); }
  for (const t of ['', 'Ich kann das Bild nicht sehen.', '{"takte":[]}', '[1,2]']) assert.throws(() => answer(t));
});
test('words: found again, syllables fitted, taken over', () => {
  const s = piece(), q = { word: true, gi: 0, v: 0, m: 0, key: 'lyr', t: 0, text: 'Alle' }, at = wordAt(s, q); assert.equal(at.parts.length, 2); assert.equal(at.after, 'Welt singt so');
  assert.deepEqual(syllables('Al-len', at.parts), ['Al-', 'len']); assert.deepEqual(syllables('der  Welt', at.parts), ['der', 'Welt']); assert.deepEqual(syllables('Al-', at.parts), ['Al-']); assert.equal(syllables('Allen', at.parts).join(''), 'Al-len');
  assert.throws(() => syllables('a-b-c', at.parts), /Zu viele Silben/); assert.throws(() => syllables(' - ', at.parts), /keinen Text/); assert.ok(!/[<>=]/.test(syllables('<img src=x>', at.parts).join('')));
  const t = request(s, 'zz', [{ gi: 0, m: 1, name: 'Sopran' }, { ...q, name: 'Sopran', msg: 'kein bekanntes Wort', alt: ['Al-len'] }]); for (const w of ['2 Ausschnitte', 'ein Takt zum Notenlesen und ein Wort', 'Bisher gelesen: "Al-le"', 'Platz für 2 Silben', 'Welt singt so', '"text":"se-lig"']) assert.ok(t.includes(w), w);
  assert.ok(!request(s, 'zz', [{ gi: 0, m: 1, name: 'Sopran' }]).includes('Liedtext')); assert.equal(answer(t.replace('Notenleser', '')).bars.length, 2);
  const miss = { word: true, gi: 0, v: 0, m: 0, key: 'lyr', t: 96, text: '' }, round = { id: 'zz', items: [{ gi: 0, m: 0, was: '' }, q, miss, { ...q, text: 'weg' }, q] };
  const C = compare(s, round, { id: 'zz', bars: [{ nr: 1, sure: true, lines: ['G4:8 A4:8 B4:4 B4:2~'], note: '' }, { nr: 2, sure: true, text: 'Al-len', lines: [], note: '' }, { nr: 3, sure: true, text: 'gu', lines: [], note: '' }, { nr: 4, sure: true, text: 'x', lines: [], note: '' }, { nr: 5, sure: true, text: null, lines: [], note: '' }] });
  assert.deepEqual(C.list.map((z) => z.state), ['new', 'new', 'new', 'bad', 'bad']); assert.equal(C.list[1].old + '>' + C.list[1].neu, 'Al-le>Al-len'); assert.equal(s.parts[0].staves[0].ev[1].lyr, 'le'); assert.equal(s.parts[0].staves[0].ev[2].lyr, undefined);
  putWord(s, q, ['Al-', 'len']); assert.equal(s.parts[0].staves[0].ev[1].lyr, 'len');
});
test('comparison: new, the same, not sure, wrong, missing; the piece itself stays untouched', () => {
  const s = piece(), w = JSON.stringify(s), it = (m) => ({ gi: 0, m, was: linesOf(s, 0, m).join('|') }), round = { items: [it(0), it(1), it(2)] };
  const r = compare(s, round, { bars: [{ nr: 1, sure: true, lines: ['G4:4 A4:4 B4:2~'], note: '' }, { nr: 2, sure: false, lines: ['B4:4 F#4:2.'], note: 'x' }] }); assert.deepEqual(r.list.map((q) => q.state), ['same', 'new', 'none']); assert.ok(r.list[1].unsure); assert.equal(linesOf(r.sc, 0, 1)[0], 'B4:4 F#4:2.');
  const q = compare(s, round, { bars: [{ nr: 1, sure: true, lines: ['G4:4'], note: '' }, { nr: 3, sure: false, lines: [''], note: '' }] }); assert.deepEqual(q.list.map((x) => x.state), ['bad', 'none', 'unsure']); assert.equal(JSON.stringify(s), w);
});
test('numbers that are off still find their place; the request itself is no answer', () => {
  const s = piece(), q = { word: true, gi: 0, v: 0, m: 0, key: 'lyr', t: 0, text: 'Alle' }, w = (m) => ({ gi: 0, m, was: linesOf(s, 0, m).join('|') }), st = (items, bars) => compare(s, { items }, answer(JSON.stringify({ takte: bars }))).list.map((z) => z.state + (z.neu || ''));
  for (const nr of [1, 2, 37, '1.', undefined]) assert.deepEqual(st([q], [{ nr, sicher: true, text: 'Al-len' }]), ['newAl-len'], 'nr ' + nr);
  assert.deepEqual(st([w(1), q], [{ nr: 1, text: 'Al-len' }, { nr: 2, stimmen: ['B4:2 F#4:2'] }]), ['new', 'newAl-len']);
  assert.deepEqual(st([w(0), w(1), w(2)], [{ nr: 1, stimmen: ['G4:1'] }]), ['new', 'none', 'none']);
  const r = request(s, 'zz', [{ ...q, name: 'Sopran' }]); assert.ok(r.includes('"nr":1,"sicher":true,"text"') && !r.includes('"nr":2')); assert.throws(() => answer(r), /Anweisung/);
  assert.equal(answer(r + '\n```json\n{"id":"zz","takte":[{"nr":1,"text":"Al-len"}]}\n```').bars[0].text, 'Al-len');
  const n = compare(s, { items: [q, w(0)] }, { bars: [] }).list; assert.ok(n.every((z) => z.state === 'none' && z.can)); assert.equal(n[0].old, 'Al-le');
});
test('the number of the bar instead of the picture, and a syllable that belongs to the next note', () => {
  const s = piece(); delete s.parts[0].staves[0].ev[3].lyr; const q = { word: true, gi: 0, v: 0, m: 1, key: 'lyr', t: 192, text: '' }, go = (text, nr = 37) => compare(s, { items: [q] }, answer(JSON.stringify({ takte: [{ nr, sicher: true, text }] }))).list[0];
  assert.deepEqual([go('singt').state, go('singt').none, go('Singt-').none], ['same', 'next', 'next']); assert.deepEqual([go('').state, go('').none], ['same', 'none']); assert.deepEqual([go('Welt', 1).state, go('Welt').neu], ['new', 'Welt']);
  assert.ok(request(s, 'zz', [{ ...q, name: 'Tenor' }]).includes('Note 1 von 2 (B4)'));
});
console.log(`\n${n} Tests ok`);
