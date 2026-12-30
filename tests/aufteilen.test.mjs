// Zwei Stimmen einer Zeile auf eigene Zeilen verteilen und wieder zusammenlegen
import assert from 'node:assert';
import { evLen, layout, toMusicXML } from '../js/editor.js';
import { splitLine, joinLines, arrangeLines, linesOf, namesFor, nameOfBoth } from '../js/aufteilen.js';

const n = (d, m, x = {}) => ({ d, dots: 0, rest: false, n: [].concat(m).map((q) => ({ m: q })), ...x }), r = (d, x = {}) => ({ d, dots: 0, rest: true, n: [], ...x }), h = (d) => r(d, { hid: true });
const piece = (st, name = 'Sopran / Alt', more = {}) => ({ title: 'T', tempo: 90, beats: 4, beatType: 4, fifths: 0, mode: 'major', parts: [{ name: 'Solo', staves: [{ clef: 'G', ev: [n('w', 72), n('w', 72), n('w', 72), n('w', 72)] }] }, { name, staves: [{ clef: 'G', ...st }] }, { name: 'Klavier', staves: [{ clef: 'G', ev: [n('w', 60)] }, { clef: 'F', ev: [n('w', 48)] }] }], ...more });
const say = (l) => l.map((e) => (e.rest ? 'R' : e.n.map((q) => q.m).join('+')) + e.d + (e.tie ? '~' : '') + (e.lyr ? `"${e.lyr}` : '')).join(' ');
const ev = (sc, i) => say(sc.parts[i].staves[0].ev), len = (sc, i) => sc.parts[i].staves[0].ev.reduce((a, e) => a + evLen(e), 0);

// gedruckte Pause bleibt Pause, nicht gedruckte heißt: beide singen; der Text gilt für beide
const S = () => piece({ ev: [n('h', 72, { lyr: 'Glo-', dyn: 'p' }), n('h', 71, { lyr: 'ri-' }), n('h', 72, { lyr: 'a' }), r('h'), n('h', 76, { lyr: 'in' }), n('h', [72, 67], { lyr: 'ex-' }), n('w', 74, { lyr: 'cel' })], v2: [n('h', 67), n('h', 65), h('h'), n('h', 64), h('w'), r('w')] });
let s = S(); assert.equal(splitLine(s, 1), 2);
assert.deepEqual(s.parts.map((p) => p.name), ['Solo', 'Sopran', 'Alt', 'Klavier']);
assert.equal(ev(s, 1), '72h"Glo- 71h"ri- 72h"a Rh 76h"in 72h"ex- 74w"cel');
assert.equal(ev(s, 2), '67h"Glo- 65h"ri- 72h"a 64h 76h"in 67h"ex-'); assert.equal(s.parts[2].staves[0].ev[0].dyn, 'p');
s = S(); splitLine(s, 1, { both: false, names: ['Eins', 'Zwei'] }); assert.equal(ev(s, 2), '67h"Glo- 65h"ri- Rh 64h Rh 67h"ex-'); assert.equal(s.parts[2].name, 'Zwei');

// eine Stimme mit Akkorden, Haltebogen über die Teilung, Triole bleibt ganz
s = piece({ ev: [n('q', [72, 67], { tie: true }), n('q', 72), ...[72, 74, 76].map((m) => n('e', m, { tup: 3 })), n('q', [71, 67, 62])] }, 'Frauen'); splitLine(s, 1);
assert.equal(ev(s, 1), '72q~ 72q 72e 74e 76e 71q'); assert.equal(ev(s, 2), '67q 72q 72e 74e 76e 67+62q'); assert.equal(len(s, 2), 192); assert.equal(s.parts[2].name, 'Alt');
// eine Lücke mitten in einer Triole oder in einer langen Note wird Pause, der Takt bleibt voll
s = piece({ ev: [...[72, 74, 76].map((m) => n('e', m, { tup: 3 })), n('h', 72), n('q', 71)], v2: [n('e', 60), h('e'), n('q', 60), h('h')] }); splitLine(s, 1); assert.equal(ev(s, 2), '60e Re 60q Rq 71q');

// Tenor bekommt den Violinschlüssel mit 8; Chor in einem Instrument wird zerlegt; Klavier bleibt
s = piece({}); s.parts = [{ name: 'Chor', staves: [{ clef: 'G', ev: [n('w', 72)], v2: [n('w', 67)] }, { clef: 'F', ev: [n('w', 60)], v2: [n('w', 48)] }] }, s.parts[2]];
assert.deepEqual(linesOf(s).map((l) => [l.gi, l.voices, l.next]), [[0, 2, true], [1, 2, false]]);
assert.equal(arrangeLines(s, [{ gi: 0, do: 'split' }, { gi: 1, do: 'split' }]), 2); assert.deepEqual(s.parts.map((p) => p.name), ['Sopran', 'Alt', 'Tenor', 'Bass', 'Klavier']); assert.deepEqual(s.parts.slice(0, 4).map((p) => p.staves[0].clef), ['G', 'G', 'G8', 'F']);

// zusammen und wieder auseinander: dieselben Töne; was beide gleich singen, steht einmal da
s = S(); splitLine(s, 1); const a = ev(s, 1), b = ev(s, 2); assert.ok(joinLines(s, 1)); assert.equal(s.parts.length, 3); assert.equal(s.parts[1].name, 'Sopran / Alt'); assert.ok(!s.parts[1].staves[0].v2.some((e) => e.lyr));
splitLine(s, 1); assert.equal(ev(s, 1), a); assert.equal(ev(s, 2), b);
s = piece({ ev: [n('w', 72), n('w', 74)] }, 'Sopran'); s.parts.splice(2, 0, { name: 'Alt', staves: [{ clef: 'G', ev: [n('w', 72), n('w', 65)] }] }); joinLines(s, 1); assert.ok(s.parts[1].staves[0].v2[0].hid && !s.parts[1].staves[0].v2[1].rest);
assert.equal(joinLines(s, 1), false); // das Klavier darunter gehört nicht dazu

// Zeilennummern: stumm, Scan
s = S(); s.muted = ['1:1', '3:*']; const e1 = s.parts[1].staves[0].v2[3]; s.scan = { id: 'x', bars: [[0, 1, 2, [0, 5, 9], [1, 15, 19], [2, 25, 29], [3, 35, 39]]], heads: [[1, 1, 3, 64, 1], [2, 0, 0, 60, 1]], doubt: [[2, 0, 1, 1, 0, 0]], ok: ['place:1:0:0:3.0'], alt: { '1:0': [], '2:0': [] } }; splitLine(s, 1);
assert.deepEqual(s.muted, ['2:0', '4:*']); assert.deepEqual(s.scan.bars[0].slice(3).map((q) => q[0] + '@' + q[1]), ['0@5', '1@15', '2@15', '3@25', '4@35']); assert.deepEqual(s.scan.doubt[0][0], 3); assert.deepEqual(Object.keys(s.scan.alt), ['3:0']);
const hd = s.scan.heads[0]; assert.ok(hd[0] === 2 && s.parts[2].staves[0].ev[hd[2]] === e1); assert.equal(s.scan.heads[1][0], 3); assert.ok(s.scan.lines);

assert.deepEqual(namesFor('Bass'), ['Bass 1', 'Bass 2']); assert.deepEqual(namesFor('Männer', 'F'), ['Tenor', 'Bass']); assert.equal(nameOfBoth('Bass 1', 'Bass 2'), 'Bass'); assert.deepEqual(namesFor('Sopran 1'), ['Sopran 1a', 'Sopran 1b']);
layout(s); assert.equal((toMusicXML(s).match(/<score-part /g) || []).length, 4);
console.log('aufteilen ok');
