// Orchestra from a tune or a choir setting (js/arrange.js): node tests/orchestrieren.test.mjs
import assert from 'node:assert/strict';
import { arrange, plan, TARGETS, canKeep } from '../js/arrange.js';
import { layout, toMusicXML, evLen, transId } from '../js/editor.js';
import { soundFor } from '../js/sounds.js';
const N = (m, d = 'q', x = {}) => ({ d, dots: 0, rest: false, n: [{ m, p: 0 }], ...x }), len = (ev) => ev.reduce((a, e) => a + evLen(e), 0);
const tune = [67, 67, 69, 67, 72, 71, 71, 0, 67, 67, 69, 67, 74, 72, 72, 0, 67, 67, 79, 76, 72, 71, 69, 0, 77, 77, 76, 72, 74, 72, 72, 0], row = (f, w) => tune.map((m, i) => (m ? N(f(m, i), 'q', w ? { lyr: 'la' } : {}) : { d: 'q', dots: 0, rest: true, n: [] }));
const base = { title: 'Lied', tempo: 90, beats: 4, beatType: 4, fifths: 0, mode: 'major' }, solo = { ...base, parts: [{ name: 'Melodie', staves: [{ clef: 'G', ev: row((m) => m, true) }] }] };
const chord = (i) => [48, 53, 55, 48][Math.floor(i / 4) % 4], choir = { ...base, parts: [['Sopran', 'G', (m) => m], ['Alt', 'G', (m, i) => chord(i) + 16], ['Tenor', 'G8', (m, i) => chord(i) + 7], ['Bass', 'F', (m, i) => chord(i)]].map(([name, clef, f]) => ({ name, staves: [{ clef, ev: row(f, true) }] })) };
const RANGE = { Flöte: [60, 93], Oboe: [58, 86], 'Klarinette in B': [50, 84], Fagott: [34, 67], Kontrabass: [28, 55], 'Violine I': [55, 95], Viola: [48, 77], Violoncello: [36, 66], Pauken: [41, 53] };
for (const [src, what] of [[solo, 'Melodie'], [choir, 'Chor']]) for (const target of ['orch', 'sinf', 'chorch', 'chstr']) for (const form of ['auto', 'build', 'arch']) {
  const P = plan(src, {}), R = arrange(src, { target, plan: P, chords: P.chords, form, harm: 'classic', move: 0.5, passes: form === 'arch' ? 2 : 1, end: form === 'build' ? 'echo' : 'plain', seed: 3 }), sc = R.sc, L = layout(sc), id = `${what} ${target} ${form}`;
  assert.equal(sc.parts.length, { orch: 11, sinf: 16, chorch: 15, chstr: 9 }[target], id); const T = Math.max(...sc.parts.map((p) => len(p.staves[0].ev))); sc.parts.forEach((p) => assert.ok(T - len(p.staves[0].ev) < 192, `${id} ${p.name} ${len(p.staves[0].ev)} von ${T}`));
  for (const p of sc.parts) { const gi = sc.parts.indexOf(p), chr = p.trans ? p.trans.chr : 0, r = RANGE[p.name], snd = L.pv.flatMap((s) => s[gi]).filter((q) => !q.e.rest).flatMap((q) => q.e.n.map((n) => n.m)); void chr;
    if (!/Pauken|Trompete|Posaune|Tuba|Horn/.test(p.name)) assert.ok(snd.length, `${id}: ${p.name} schweigt`); if (r && !p.trans) assert.ok(snd.every((m) => m >= r[0] && m <= r[1]), `${id}: ${p.name} ${Math.min(...snd)}–${Math.max(...snd)}`); if (!/Sopran|Alt|Tenor|Bass$/.test(p.name)) { assert.ok(soundFor(p.name), p.name); assert.ok(p.staves[0].ev.every((e) => !e.lyr), id + ' Text beim Instrument'); }
    let open = 0; for (const e of p.staves[0].ev) { if (e.slS) open++; if (e.slE) open--; } assert.ok(Math.abs(open) <= 0 || /Sopran|Alt|Tenor|Bass$/.test(p.name), `${id}: ${p.name} Bogen offen`); }
  assert.equal(transId(sc.parts.find((p) => p.name === 'Kontrabass').trans), '8vb'); if (target === 'sinf') { assert.equal(transId(sc.parts.find((p) => p.name === 'Horn in F 1').trans), 'F'); assert.ok(R.colours.includes(3), id); assert.ok(sc.parts.find((p) => p.name === 'Trompete in B 1').staves[0].ev.some((e) => !e.rest), id); }
  if (target === 'chorch') assert.ok(sc.parts.find((p) => p.name === 'Sopran').staves[0].ev.some((e) => e.lyr)); assert.ok(toMusicXML(sc).length > 5000);
}
assert.ok(canKeep(choir, 'orch') && !canKeep(solo, 'orch')); { const P = plan(choir, {}), R = arrange(choir, { target: 'chorch', plan: P, chords: P.chords, harm: 'plain' }), s = R.sc.parts.find((p) => p.name === 'Alt').staves[0].ev.filter((e) => !e.rest).map((e) => e.n[0].m); assert.deepEqual(s, choir.parts[1].staves[0].ev.filter((e) => !e.rest).map((e) => e.n[0].m + R.semi)); }
void TARGETS; console.log('orchestrieren: ok');
