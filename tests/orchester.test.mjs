// Eigener Klang je Stimme: Besetzungen, Plätze, Speichern im Stück, pizz. und con sord.
import assert from 'node:assert';
import { cast, seats, rowsOf, colour, needed, CASTS } from '../js/orchester.js';
import { bow, techWords, shade, baseOf } from '../js/spielart.js';
import { soundFor, BUNDLED } from '../js/sounds.js';
import { INSTRUMENTS } from '../js/audio.js';
import { toMusicXML, soundsIn, programOf } from '../js/editor.js';
import { perform } from '../js/express.js';
import { existsSync } from 'node:fs';

const NAMES = { 'Violine 1': 'violin', 'Violini II': 'violin', Viola: 'viola', Viole: 'viola', 'Vla.': 'viola', Bratsche: 'viola', Violoncello: 'cello', Violoncelli: 'cello', 'Vc.': 'cello', Kontrabass: 'contrabass', Contrabbassi: 'contrabass', 'E-Bass': 'bass', 'Flöte': 'flute', Flauti: 'flute', Piccolo: 'piccolo', 'Blockflöte': 'recorder', Oboi: 'oboe', Englischhorn: 'englishhorn', 'Klarinette in B': 'clarinet', Clarinetti: 'clarinet', 'Bassklarinette': 'clarinet', Fagotti: 'bassoon', 'Fg.': 'bassoon', Corni: 'horn', 'Horn in F': 'horn', Trombe: 'trumpet', 'Trompete in B': 'trumpet', 'Flügelhorn': 'trumpet', Tromboni: 'trombone', Bassposaune: 'trombone', Tuba: 'tuba', Timpani: 'timpani', Pauken: 'timpani', Harfe: 'harp', Altsaxofon: 'altosax', Tenorsaxophon: 'tenorsax', Glockenspiel: 'glocken', Klavier: 'grand', 'E-Piano': 'epiano', Orgel: 'organ', Sopran: 'choir', Bass: 'choir', 'Tenor / Bass': 'choir', 'Alt 1': 'choir', 'Viola da gamba': 'cello', Gitarre: 'guitar' };
for (const [n, id] of Object.entries(NAMES)) assert.equal(soundFor(n), id, n);
assert.equal(soundFor('Stimme 1'), null);
const ids = INSTRUMENTS.map((x) => x.id); assert.equal(new Set(ids).size, ids.length); for (const b of BUNDLED) { assert.ok(ids.includes(b), b); assert.ok(existsSync(new URL(`../sounds/${b}.snd`, import.meta.url)), b); }
for (const id of ids) if (id !== 'piano') assert.ok(programOf(id) != null, id);

const R = [['Sopran', 72], ['Alt', 65], ['Tenor', 58], ['Bass', 48]].map(([name, mean]) => ({ name, mean })), K = { name: 'Klavier', mean: 60, keys: true };
assert.deepEqual(cast('strings', [...R, K]), ['violin', 'violin', 'viola', 'cello', 'grand']);
assert.deepEqual(cast('brass', R), ['trumpet', 'trumpet', 'horn', 'trombone']);
assert.deepEqual(cast('orch', [...R, K]), ['violin', 'clarinet', 'viola', 'cello', 'harp']); assert.deepEqual(cast('app', R), [null, null, null, null]);
for (const [k] of CASTS) assert.ok(cast(k, [...R, K]).every((x) => x === null || ids.includes(x)));
const P = seats(R, cast('strings', R)); assert.ok(P[0] < 0 && P[3] > 0.3 && P[0] !== P[1]); assert.ok(seats([...Array(9)].map(() => ({ name: 'Violine' })), Array(9).fill('violin')).every((x) => Math.abs(x) <= 0.9)); assert.equal(seats([K], ['grand'])[0], 0);

assert.equal(colour('violin', 'pizz'), 'pizz'); assert.equal(colour('flute', 'pizz'), 'flute'); assert.equal(colour('trumpet', 'mute'), 'mutetrumpet'); assert.equal(colour(null, 'pizz'), null);
// tremolo, mutes, stopped horns
assert.equal(colour('violin', 'trem mute'), 'tremstrings~m'); assert.equal(colour('cello', 'pont'), 'cello~p'); assert.equal(colour('horn', 'stop'), 'horn~g'); assert.equal(colour('flute', 'mute'), 'flute'); assert.equal(colour('viola', 'pizz mute'), 'pizz');
assert.deepEqual(techWords('con sord., pizz.'), { P: 'pizz', S: 'mute' }); assert.deepEqual(techWords('non trem.'), { T: '' }); assert.deepEqual(techWords('trem.'), { T: 'trem' }); assert.equal(techWords('dolce'), null); assert.equal(techWords('Offenbarung'), null); assert.equal(techWords('estremo'), null);
{ const N = (x) => ({ d: 'h', dots: 0, n: [{ m: 67 }], ...x }), T = { title: 'T', tempo: 60, beats: 4, beatType: 4, fifths: 0, mode: 'major', parts: [{ name: 'Violine', staves: [{ clef: 'G', snd: 'violin', ev: [N({ trem: 3 }), N({ txt: 'con sord.' })] }] }] };
  assert.deepEqual(needed(['violin'], T).sort(), ['tremstrings', 'tremstrings~m', 'violin', 'violin~m']); assert.deepEqual(needed(['violin'], toMusicXML(T)).sort(), ['tremstrings', 'tremstrings~m', 'violin', 'violin~m']);
  const P = perform(T).notes, B = P.map((q) => bow(q, 'violin')).filter(Boolean); assert.ok(P.length > 10); assert.equal(B.length, 2); assert.ok(B[0].dur > 1.5 && B[0].tech === 'trem'); assert.equal(B[1].tech, 'mute'); assert.equal(P.map((q) => bow(q, 'grand')).filter(Boolean).length, P.length); }
{ // a mute takes the brightness, a stopped horn the ground of the tone
  const sr = 32000, tone = (f) => Float32Array.from({ length: sr / 4 }, (_, i) => Math.sin((2 * Math.PI * f * i) / sr)), rms = (d) => Math.sqrt(d.slice(2000).reduce((a, x) => a + x * x, 0) / (d.length - 2000)), g = (k, f) => 20 * Math.log10(rms(shade(tone(f), sr, k)) / rms(tone(f)));
  assert.ok(g('m', 300) > -1 && g('m', 4000) < -10); assert.ok(g('g', 200) < -8 && g('g', 2700) > 6); assert.ok(g('p', 5000) > 5); assert.deepEqual(baseOf('tremstrings~m'), ['tremstrings', 'm']); assert.equal(baseOf('sf:a:1'), null); }
const n = (m, x = {}) => ({ d: 'q', dots: 0, n: [{ m }], ...x });
const sc = { title: 'T', tempo: 90, beats: 4, beatType: 4, fifths: 0, mode: 'major', parts: [{ name: 'Violine', staves: [{ clef: 'G', snd: 'violin', vol: 0.8, pan: -0.5, ev: [n(72), n(74, { txt: 'pizz.' }), n(76), n(77, { txt: 'arco' })] }] }, { name: 'Klavier', staves: [{ clef: 'G', snd: 'sf:abc1:12', ev: [n(60)] }, { clef: 'F', snd: 'sf:abc1:12', ev: [n(48)] }] }, { name: 'Alt', staves: [{ clef: 'G', ev: [n(65)] }] }] };
assert.deepEqual(needed(['violin', null, 'violin'], sc), ['violin', 'pizz']); assert.deepEqual(needed(['flute'], sc), ['flute']);
assert.deepEqual(perform(sc).notes.filter((q) => q.gi === 0).map((q) => q.tech || ''), ['', 'pizz', 'pizz', '']);
assert.deepEqual(rowsOf(sc).map((r) => [r.name, r.gis]), [['Violine', [0]], ['Klavier', [1, 2]], ['Alt', [3]]]);
const x = toMusicXML(sc); assert.deepEqual(soundsIn(x), [[{ snd: 'violin', vol: 0.8, pan: -0.5 }], [{ snd: 'sf:abc1:12', vol: 1, pan: 0 }, { snd: 'sf:abc1:12', vol: 1, pan: 0 }], []].map((l) => l));
assert.ok(x.includes('<midi-program>41</midi-program>')); assert.equal(soundsIn(x.replace(/Cantoro</g, 'Fremd<')), null);
assert.equal(soundsIn(x.replace('>violin<', '>&lt;img&gt;<'))[0][0].snd, undefined); // nur echte Namen
console.log('orchester ok');
