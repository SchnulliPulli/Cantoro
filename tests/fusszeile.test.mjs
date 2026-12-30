// node tests/fusszeile.test.mjs – Fußnoten, Copyright und Zeichen unter den Noten, Kreuzköpfe beim Erkennen
import assert from 'node:assert/strict';
import { footNotes, lowLines, lowRead, lowRoom, lowSvg } from '../js/fusszeile.js';
import { layout, toMusicXML } from '../js/editor.js';
import { chordOf } from '../js/omrtext.js';
import { addCrosses } from '../js/omrkreuz.js';
const N = (m, x = {}) => ({ d: 'q', dots: 0, rest: false, n: [{ m, p: 0 }], ...x }), four = (x = {}) => [N(60), N(62, x), N(64), N(65)];
const sc = { title: 'T', copyright: '© 2026 A & B', omr: true, tempo: 90, beats: 4, beatType: 4, fifths: 0, mode: 'major', meas: {}, parts: [{ name: 'Sopran', staves: [{ clef: 'G', ev: [...four(), ...four({ fn: 'später' })] }] }, { name: 'Alt', staves: [{ clef: 'G', ev: [...four({ fn: 'früh <b>' }), ...four({ fn: 'später' })] }] }] };
{ // gezählt wird nach der Zeit, gleicher Text = gleiche Zahl
  const F = footNotes(sc, layout(sc)); assert.deepEqual(F.map((f) => [f.n, f.m, f.gi, f.t]), [[1, 0, 1, 'früh <b>'], [2, 1, 0, 'später'], [2, 1, 1, 'später']]);
  const xml = toMusicXML(sc); assert.equal((xml.match(/<footnote>/g) || []).length, 3); assert.ok(xml.includes('<words>¹</words>')); const r = lowRead(xml);
  assert.equal(r.sc.omr, true); assert.equal(r.sc.copyright, '© 2026 A & B'); assert.deepEqual(r.notes.map((f) => [f.n, f.t]).sort(), [[1, 'früh <b>'], [2, 'später'], [2, 'später']]);
  const lay = { my: 13, foot: 'Chor', note: 'Quelle', noteAt: 'last', copyAt: 'first', pageNo: true }, z = (i) => lowLines(lay, { copy: sc.copyright, notes: i ? [] : F, i, n: 2 }).filter((l) => l.t).map((l) => l.t);
  assert.deepEqual(z(0), ['¹ früh <b>', '² später', '© 2026 A & B']); assert.deepEqual(z(1), ['Quelle']); assert.equal(lowRoom([]), 0);
  const svg = lowSvg(lay, { vb: [0, 0, 794, 1123], k: 1, mx: 49, i: 0, n: 2, copy: sc.copyright, notes: F, sign: true }); assert.ok(svg.includes('früh &lt;b&gt;') && svg.includes('– 1 –') && />C<.*>A<.*>N<.*>T<.*>O<.*>R<.*>O</s.test(svg)); assert.ok(!lowSvg(lay, { vb: [0, 0, 794, 1123], k: 1, mx: 49, i: 0, n: 2, copy: '', notes: [], sign: false }).includes('Cantoro')); }
{ const plain = { ...sc, omr: false, parts: [{ name: 'S', staves: [{ clef: 'G', ev: four() }] }] }, xml = toMusicXML(plain); assert.ok(!/footnote|cantoro-read/.test(xml)); }
for (const [t, w] of [['FI/A', 'F7/A'], ['Bdim', 'Bdim'], ['Santa', null]]) { const c = chordOf(t); assert.equal(c ? (c.t || c) : null, w, t); }
{ // Kreuz mit Hals wird ein Kopf, ohne Hals (Buchstabe x) nicht; ein Kopf der Note daneben bleibt
  const w = 400, h = 200, g = new Uint8Array(w * h).fill(255), s = 12, ink = (x, y) => { x = Math.round(x); y = Math.round(y); for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) if (x + a < w && y + b < h) g[(y + b) * w + x + a] = 0; };
  const top = 80; for (let i = 0; i < 5; i++) for (let x = 10; x < 390; x++) g[(top + i * s) * w + x] = 0;
  const cross = (x, y, stem) => { for (let q = -0.5; q <= 0.5; q += 0.04) { ink(x + q * s, y + q * s); ink(x + q * s, y - q * s); } if (stem) for (let v = 0; v < 3.5; v += 0.05) ink(x + s * 0.52, y - v * s); };
  cross(80, top + 2 * s, true); cross(160, top + 2 * s, true); cross(240, top + 2 * s, false);
  const read = () => { const st = { s, left: 10, right: 390, top, H: [], A: [], C: [], D: [], R: [], bars: [], topAt: () => top, botAt: () => top + 4 * s, posAt: (x, y) => (y - top) / (s / 2) }; addCrosses({ w, h, gray: g }, [st]); return st; };
  assert.equal(read().H.length, 0, 'zwei Kreuze auf einer Seite sind zu wenig: eher Schmutz als Rufe');
  cross(330, top + 2 * s, true); const st = read(); st.H.sort((a, b) => a.x - b.x);
  assert.deepEqual(st.H.map((q) => [Math.round(q.x / 80), q.pos, q.k, q.hd]), [[1, 4, 'q', 'x'], [2, 4, 'q', 'x'], [4, 4, 'q', 'x']]); }
console.log('fusszeile ok');
