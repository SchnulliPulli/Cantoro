// Ganzes Blatt von einer KI: Antwort auspacken, Takte nachzählen und reparieren, mit der eigenen Lesung vergleichen.
import assert from 'node:assert/strict';
import { wholeRequest, xmlOf, counted, askAgain, beside, badText } from '../js/ganzki.js';
import { newScore, layout, VKEY } from '../js/editor.js';
import { plausible } from '../js/plausible.js';
import { readFileSync } from 'node:fs';

const note = (p, d, x = '') => `<note><pitch><step>${p}</step><octave>4</octave></pitch><duration>${d}</duration><voice>1</voice>${x}</note>`;
const attr = '<attributes><divisions>24</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes>';
const doc = (parts) => `<score-partwise version="3.1"><part-list>${parts.map((_, i) => `<score-part id="P${i + 1}"><part-name>S${i + 1}</part-name></score-part>`).join('')}</part-list>${parts.map((m, i) => `<part id="P${i + 1}">${m.join('')}</part>`).join('')}</score-partwise>`;
const M = (n, ...c) => `<measure number="${n}">${c.join('')}</measure>`, full = [note('C', 48), note('D', 48)];

{ // with words and a code block around it, HTML signs, nothing in it, cut off
  const x = doc([[M(1, attr, ...full)]]); assert.ok(xmlOf('Hier ist die Datei:\n```xml\n' + x + '\n```\nFertig.').endsWith('</score-partwise>')); assert.ok(xmlOf(x.replace(/</g, '&lt;').replace(/>/g, '&gt;')).includes('<measure'));
  assert.throws(() => xmlOf('Leider kann ich das nicht.'), /keine MusicXML/); assert.throws(() => xmlOf(x.slice(0, 200)), /bricht/); assert.throws(() => xmlOf('<!DOCTYPE x [<!ENTITY a "b">]>' + x.replace('<part-list>', '<!ENTITY a "b"><part-list>')), /nicht hineingehört/);
}
{ // several parts of an answer: a bar that is in both counts once
  const a = doc([[M(1, attr, ...full), M(2, ...full)]]), b = doc([[M(2, attr, ...full), M(3, ...full)]]), c = counted(xmlOf(a + '\nTeil 1 von 2\n' + b)); assert.equal(c.bars, 3); assert.equal(c.notes, 6); assert.equal(c.bad.length, 0);
  assert.throws(() => xmlOf(a + doc([[M(3, attr, ...full)], [M(3, attr, ...full)]])), /passen nicht zusammen/);
}
{ // too long, too short; the others stay as they are
  const c = counted(xmlOf(doc([[M(1, attr, ...full), M(2, note('C', 48), note('D', 72)), M(3, note('E', 48)), M(4, ...full)], [M(1, attr, ...full), M(2, ...full), M(3, ...full), M(4, ...full)]])));
  assert.deepEqual(c.bad.map((b) => [b.gi, b.m, b.have, b.want]), [[0, 1, 5, 4], [0, 2, 2, 4]]); assert.match(badText(c.bad[0]), /S1, Takt 2: 5 statt 4 Viertel/); const d = counted(c.xml); assert.equal(d.bad.length, 0, 'nach dem Reparieren geht alles auf'); assert.match(askAgain(c, [{ name: 'S2', bar: 4 }]), /S1, Takt 3: 2 statt 4/);
}
{ // an upbeat, a bar rest, two voices with backup, a note too long in the first of them
  const v2 = (p, d) => note(p, d).replace('<voice>1', '<voice>2'), c = counted(xmlOf(doc([[M(0, attr, note('C', 24)), M(1, '<note><rest measure="yes"/><duration>96</duration></note>'), M(2, note('G', 120), '<backup><duration>120</duration></backup>', v2('C', 96))]])));
  assert.deepEqual(c.bad.map((b) => b.m), [2]); assert.equal(counted(c.xml).bad.length, 0); assert.ok(c.xml.includes('<voice>2</voice>')); assert.ok(c.xml.includes('<backup><duration>96'));
}
{ // everybody agrees on more than the metre says: no note is thrown away
  const L = M(2, note('C', 48), note('D', 48), note('E', 48)), c = counted(xmlOf(doc([[M(1, attr, ...full), L, M(3, ...full)], [M(1, attr, ...full), L, M(3, ...full)]]))); assert.equal(c.bad.length, 2); assert.equal(c.notes, 14); assert.equal((c.xml.match(/<note>/g) || []).length, 14); assert.ok(c.xml.includes('<beats>48</beats>'));
}
{ // a remark of the model
  const c = counted(xmlOf(doc([[M(1, attr, ...full, '<!-- unsicher: zweite Note verwischt -->')]]))); assert.deepEqual(c.unsure.map((u) => [u.no, u.text]), [['1', 'zweite Note verwischt']]);
}
{ // beside Cantoro's own reading
  const mk = (a) => { const s = newScore('melody'); s.parts = [{ name: 'Sopran', staves: [{ clef: 'G', ev: a.map(([m, d]) => ({ d, dots: 0, n: [{ m, p: 0 }] })) }] }]; return s; }, own = mk([[60, 'h'], [62, 'h'], [64, 'h'], [65, 'h'], [67, 'w']]), ai = mk([[60, 'h'], [62, 'h'], [64, 'h'], [66, 'h'], [67, 'w']]);
  own.scan = { id: 'abc', bars: [[0], [0], [0]], from: [0], doubt: [], heads: [[0, 0, 1, 60]], alt: { '0:1': [] } }; const r = beside(ai, own); assert.ok(r.fits); assert.deepEqual(r.diff.map((d) => [d.name, d.bar]), [['Sopran', 2]]); assert.equal(r.sc.scan.id, 'abc'); assert.deepEqual(r.sc.scan.heads, []);
  const q = plausible(r.sc).filter((x) => x.type === 'two'); assert.equal(q.length, 1); q[0].fixes[0].go(r.sc); assert.equal(r.sc.parts[0].staves[0][VKEY[0]][3].n[0].m, 65, 'Lesung von Cantoro übernommen');
  own.scan.doubt = [[0, 1, 3, 0, 0, 0, 0]]; assert.equal(beside(ai, own).diff.length, 0, 'Cantoro war selbst unsicher: keine Frage'); ai.parts[0].staves[0].ev.push({ d: 'w', dots: 0, n: [{ m: 60, p: 0 }] }); { const r = beside(ai, own); assert.ok(r.fits); assert.match(r.text, /4 Takte, Cantoro 3/); assert.deepEqual(r.sc.scan.bars, [[0], [0], [0], null]); assert.deepEqual(r.only, [4]); } assert.equal(beside(mk([[40, 'w'], [41, 'w']]), own).fits, false);
  assert.match(wholeRequest({ pages: 2, own }), /Sopran/);
}
for (const f of process.argv.slice(2)) { const c = counted(xmlOf(readFileSync(f, 'utf8'))); console.log(f, c.parts.join(','), c.bars, c.notes, c.bad.slice(0, 5).map(badText)); }
console.log('ganzki: ok');
