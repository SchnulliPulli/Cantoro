// Chorsätze mit wechselnder Zahl der Zeilen: Jede Stimme behält ihre Noten, eine Zeile für mehrere Stimmen gilt für alle (js/omrstimmen.js)
import assert from 'node:assert/strict';
import { voicesIn, voiceLines, shared } from '../js/omrstimmen.js';
import { unglue, namingOf } from '../js/omrscore.js';
import { mended } from '../js/omrtext.js';

const k = (t) => { const v = voicesIn(t); return v && v.map((q) => q.k + (q.n || '')).join(' '); };
for (const [t, w] of [['S', 's'], ['S1', 's1'], ['SI', 's1'], ['Sopran II', 's2'], ['T/B', 't b'], ['S 1/2', 's1 s2'], ['Alto', 'a'], ['Bass 1', 'b1'], ['Männer', 't bar b'], ['Klavier', null], ['', null]]) assert.equal(k(t), w, t);

// Zeilen: [Schlüssel, Buchstabe am Rand, Lage der Noten]
const sys = (...l) => ({ idx: l.map((_, i) => i), staves: l.map(([clef, , pos = 4]) => ({ clef, H: [{ pos }, { pos }] })), r: { text: { rim: Object.fromEntries(l.map((q, i) => [i, q[1]]).filter((q) => q[1])), lyr: l.map((_, i) => ({ staff: i })) } } });
const S4 = sys(['G', 'S'], ['G', 'A'], ['G8', 'T'], ['F', 'B']), S5 = sys(['G', 'S1'], ['G', 'S2'], ['G', 'A'], ['G8', 'T'], ['F', 'B']);
{ // vier Zeilen, auf einer Seite fünf: „S“ singen Sopran 1 und 2, der Alt bleibt der Alt
  const a = [S4, { ...S4 }, S5, { ...S5 }].map((s) => ({ ...s, staves: s.staves.map((x) => ({ ...x })) })), v = voiceLines(a);
  assert.equal(v.n, 5); assert.deepEqual(v.more(a[0].staves), [[0, 1], [2], [3], [4]]); assert.deepEqual(v.more(a[2].staves), [[0], [1], [2], [3], [4]]); assert.deepEqual(v.names(['', '', '', '']), ['Sopran 1', 'Sopran 2', 'Alt', 'Tenor', 'Bass']);
}
{ // der Bass teilt sich
  const a = [sys(['G', 'S'], ['G', 'A'], ['G8', 'T'], ['F', 'B']), sys(['G', 'S'], ['G', 'A'], ['G8', 'T'], ['F', 'B1'], ['F', 'B2']), sys(['G', 'S'], ['G', 'A'], ['G8', 'T'], ['F', 'B1'], ['F', 'B2'])], v = voiceLines(a);
  assert.deepEqual(v.more(a[0].staves), [[0], [1], [2], [3, 4]]);
}
{ // zwei Chöre auf acht Zeilen, auf vier Zeilen singen beide
  const c = [['G', 'S'], ['G', 'A'], ['G8', 'T'], ['F', 'B']], a = [sys(...c, ...c), sys(...c, ...c), sys(...c)], v = voiceLines(a);
  assert.equal(v.n, 8); assert.deepEqual(v.more(a[2].staves), [[0, 4], [1, 5], [2, 6], [3, 7]]);
}
{ // nur Frauen: die Männer pausieren; eine einzelne Zeile ohne Namen wird nicht verdoppelt
  const a = [S4, sys(['G', 'S'], ['G', 'A']), sys(['G', '']), S4].map((s) => ({ ...s, staves: s.staves.map((x) => ({ ...x })) })), v = voiceLines(a);
  if (v) { assert.deepEqual(v.more(a[1].staves), [[0], [1]]); assert.equal(v.more(a[2].staves)[0].length, 1); }
  assert.equal(voiceLines([S4, { ...S4 }]), null); // immer gleich viele Zeilen: nichts zu entscheiden
}
{ // was jede Stimme singt
  const n = (d, ...m) => ({ d, n: m.map((x) => ({ m: x })) }), r = (d, hid) => ({ d, rest: true, n: [], ...(hid ? { hid: true } : {}) }), len = (e) => ({ w: 48, h: 24, q: 12 })[e.d], M = (v) => v.map((l) => l.map(([e]) => (e.rest ? 'r' : e.n.map((x) => x.m).join('+')) + e.d));
  assert.deepEqual(M(shared([n('h', 60), n('h', 62)], [], 2, len)), [['60h', '62h'], ['60h', '62h']]);
  assert.deepEqual(M(shared([n('h', 60, 64), n('h', 62)], [], 2, len)), [['64h', '62h'], ['60h', '62h']]); // zwei Köpfe an einem Hals
  assert.deepEqual(M(shared([n('h', 64), n('h', 65)], [n('h', 60), r('h', true)], 2, len)), [['64h', '65h'], ['60h', '65h']]); // unten nichts gedruckt: singt mit
  assert.deepEqual(M(shared([n('h', 64), n('h', 65)], [n('h', 60), r('h')], 2, len)), [['64h', '65h'], ['60h', 'rh']]); // gedruckte Pause bleibt
}
// ohne Abstand gedruckte Wörter
const K = new Set(['nuh', "in'", "nin'", 'good', 'himmel', 'reich', 'leis']);
assert.deepEqual(unglue('nuhnuhnuh', K), ['nuh', 'nuh', 'nuh']); assert.deepEqual(unglue("in'good", K), ["in'", 'good']); assert.equal(unglue('Himmelreich', K), null); assert.equal(unglue('leison,', K), null);
assert.deepEqual(unglue("nin'withher.", new Set([...K, '*en'])), ["nin'", 'with', 'her.']);
{ const w = (s) => s.split(' ').map((t) => ({ t: t.replace(/-$/, ''), hy: t.endsWith('-') })), R = [w('ex- ci- ta- tions.'), w('ex- ci- ta- tions.'), w('ex- ci- ta- tions.'), w('ex- ci- ta- tions.'), w('ex- ci- te- tions.'), w('ex- ci- ta tions,'), w('GO0d, good')]; mended(R);
  assert.equal(R[4][2].t, 'ta'); assert.ok(R[5][2].hy); assert.equal(R[6][0].t, 'Good,'); }
{ // Üben: Takt 1 nur oben gedruckt (beide singen), Takt 2 unten eine gedruckte Pause
  const src = (await import('node:fs')).readFileSync(new URL('../js/score.js', import.meta.url), 'utf8'), at = src.indexOf('export function unison('), unison = new Function('return ' + src.slice(at + 7, src.indexOf('\n}\n', at) + 2))();
  const raw = [{ ts: 0, notes: [{ staff: 0, v: 1 }] }, { ts: 1, notes: [{ staff: 0, v: 1 }] }, { ts: 2, notes: [{ staff: 0, v: 1 }, { staff: 0, v: 2 }] }];
  unison(raw, { 0: [1, 2] }, new Map([['0:1', [[0, 1], [1, 2], [2, 3]]], ['0:2', [[1, 2], [2, 3]]]])); assert.deepEqual(raw.map((s) => s.notes.map((n) => (n.un || []).join()).join('|')), ['2', '', '|']);
}
assert.deepEqual([['F7', 'Bb/F', 'Asus'], ['H7', 'E'], ['As', 'B'], ['Bb', 'F', 'Bb', 'H']].map((c) => namingOf(c)).concat(namingOf(['A', 'D', 'Asus', 'B7'], 2)), ['en', 'de', 'de', 'en', 'en']);
{ const { parseChord } = await import('../js/compose.js'); assert.deepEqual(['Gsus4', 'Asus', 'Assus4', 'As', 'Es7', 'Hsus2', 'Cs'].map((t) => { const c = parseChord(t, 'de'); return c.r + c.k; }), ['7sus4', '9sus4', '8sus4', '8maj', '3dom7', '11sus2', '11maj']); }
console.log('stimmen ok');
