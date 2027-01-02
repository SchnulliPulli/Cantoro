// Cantoro notation editor: fast step entry (PC keys, touch piano, MIDI, singing),
// real-time note recognition (play or sing to a metronome, quantised), MusicXML in/out.
import { restHide, hideRule } from './leerzeilen.js';
import { xmlDoc } from './xmldoc.js';
import { penButton } from './stiftknopf.js';
import { soundFor } from './sounds.js';
import { colour, bow, needed } from './orchester.js';
import { ROOMS } from './raum.js';
import { loadOSMD } from './score.js';
import { footNotes, supNo, lowBlock } from './fusszeile.js';
import { split, changes, redraw, patchDrawer, fromBar } from './satzzeile.js';
import { partLines } from './pagelay.js';
import { playOrder, navOfWords, addNav } from './navorder.js';
import { tempoIn, ofWords } from './tempo.js';
import { perform, voiced, drumVel } from './express.js';
import { quantiseTake, takeLatency } from './rhythm.js';
import { segmentSung } from './singcap.js';
import { drumOf, drumName, drumHeight, drumAt, drumFrom, drumShift, DRUM_LETTER } from './drums.js';
import { writeBar, flams } from './drumgrid.js';
import { repBars, setRep, clearRep, syncReps, anyRep, fillRepeats } from './faulenzer.js';
import { dropVoice, beside, joined, blank, padded, keepPlace } from './takt.js';
export const VOICES = 2;

export const DIV = 48; // divisions per quarter note
export const DURS = [
  { id: 'w', name: 'Ganze', div: 192, type: 'whole', key: '7' },
  { id: 'h', name: 'Halbe', div: 96, type: 'half', key: '6' },
  { id: 'q', name: 'Viertel', div: 48, type: 'quarter', key: '5' },
  { id: 'e', name: 'Achtel', div: 24, type: 'eighth', key: '4' },
  { id: 's', name: 'Sechzehntel', div: 12, type: '16th', key: '3' },
  { id: 't', name: 'Zweiunddreißigstel', div: 6, type: '32nd', key: '2' },
  { id: 'x', name: 'Vierundsechzigstel', div: 3, type: '64th', key: '1' },
];
export const DUR = Object.fromEntries(DURS.map((d) => [d.id, d]));
// representable values for splitting / quantising: [div, durId, dots]
const VALUES = [[192, 'w', 0], [144, 'h', 1], [96, 'h', 0], [72, 'q', 1], [48, 'q', 0], [36, 'e', 1], [24, 'e', 0], [18, 's', 1], [12, 's', 0], [9, 't', 1], [6, 't', 0], [3, 'x', 0]];
const TYPE_BY_DIV = { 192: 'whole', 96: 'half', 48: 'quarter', 24: 'eighth', 12: '16th', 6: '32nd', 3: '64th' };

export const PRESETS = {
  piano: { name: 'Klavier', parts: [{ name: 'Klavier', staves: ['G', 'F'] }] },
  voice: { name: 'Singstimme', parts: [{ name: 'Gesang', staves: ['G'] }] },
  voicepiano: { name: 'Gesang + Klavier', parts: [{ name: 'Gesang', staves: ['G'] }, { name: 'Klavier', staves: ['G', 'F'] }] },
  satb: { name: 'Chor SATB (4 Systeme)', parts: [{ name: 'Sopran', staves: ['G'] }, { name: 'Alt', staves: ['G'] }, { name: 'Tenor', staves: ['G8'] }, { name: 'Bass', staves: ['F'] }] },
  satb2: { name: 'Chor SATB + Klavier', parts: [{ name: 'Sopran', staves: ['G'] }, { name: 'Alt', staves: ['G'] }, { name: 'Tenor', staves: ['G8'] }, { name: 'Bass', staves: ['F'] }, { name: 'Klavier', staves: ['G', 'F'] }] },
  bass: { name: 'Einzelstimme Bassschlüssel', parts: [{ name: 'Stimme', staves: ['F'] }] },
  lead: { name: 'Leadsheet (Melodie + Akkorde)', parts: [{ name: 'Melodie', staves: ['G'] }] },
  guitar: { name: 'Gitarre', parts: [{ name: 'Gitarre', staves: ['G8'] }] },
  guitarTab: { name: 'Gitarre mit Tabulatur', parts: [{ name: 'Gitarre', staves: ['G8'], tab: 'guitar' }] },
  ssaa: { name: 'Frauenchor SSAA', parts: [{ name: 'Sopran I', staves: ['G'] }, { name: 'Sopran II', staves: ['G'] }, { name: 'Alt I', staves: ['G'] }, { name: 'Alt II', staves: ['G'] }] },
  ttbb: { name: 'Männerchor TTBB', parts: [{ name: 'Tenor I', staves: ['G8'] }, { name: 'Tenor II', staves: ['G8'] }, { name: 'Bariton', staves: ['F'] }, { name: 'Bass', staves: ['F'] }] },
  strings: { name: 'Streichquartett', parts: [{ name: 'Violine I', staves: ['G'] }, { name: 'Violine II', staves: ['G'] }, { name: 'Viola', staves: ['C3'] }, { name: 'Violoncello', staves: ['F'] }] },
  drums: { name: 'Schlagzeug', parts: [{ name: 'Schlagzeug', staves: ['perc'] }] },
  clap: { name: 'Rhythmus auf einer Linie (Klatschen, Sprechen)', parts: [{ name: 'Klatschen', staves: ['perc'], one: true }] },
  band: { name: 'Band (Gesang, Klavier, Bass, Schlagzeug)', parts: [{ name: 'Gesang', staves: ['G'] }, { name: 'Klavier', staves: ['G', 'F'] }, { name: 'E-Bass', staves: ['F'] }, { name: 'Schlagzeug', staves: ['perc'] }] },
  fluteP: { name: 'Flöte + Klavier', parts: [{ name: 'Flöte', staves: ['G'] }, { name: 'Klavier', staves: ['G', 'F'] }] },
  violinP: { name: 'Violine + Klavier', parts: [{ name: 'Violine', staves: ['G'] }, { name: 'Klavier', staves: ['G', 'F'] }] },
  organ: { name: 'Orgel', parts: [{ name: 'Orgel', staves: ['G', 'F'] }, { name: 'Pedal', staves: ['F'] }] },
};
// instrument catalogue for adding parts (notated at concert pitch)
export const INSTRUMENTS = [
  ['Klavier', ['G', 'F']], ['Orgel', ['G', 'F']], ['Cembalo', ['G', 'F']], ['Akkordeon', ['G', 'F']], ['Harfe', ['G', 'F']],
  ['Gesang', ['G']], ['Sopran', ['G']], ['Mezzosopran', ['G']], ['Alt', ['G']], ['Tenor', ['G8']], ['Bariton', ['F']], ['Bass', ['F']],
  ['Violine', ['G']], ['Viola', ['C3']], ['Violoncello', ['F']], ['Kontrabass', ['F']],
  ['Flöte', ['G']], ['Piccoloflöte', ['G'], '8va'], ['Altflöte in G', ['G'], 'G'], ['Blockflöte', ['G']], ['Oboe', ['G']], ['Englischhorn', ['G'], 'F'],
  ['Klarinette in B', ['G'], 'B'], ['Klarinette in A', ['G'], 'A'], ['Es-Klarinette', ['G'], 'Es'], ['Bassklarinette in B', ['G'], 'BT'], ['Fagott', ['F']],
  ['Sopransaxophon in B', ['G'], 'B'], ['Altsaxophon in Es', ['G'], 'EsA'], ['Tenorsaxophon in B', ['G'], 'BT'], ['Baritonsaxophon in Es', ['G'], 'EsB'],
  ['Horn in F', ['G'], 'F'], ['Trompete in B', ['G'], 'B'], ['Trompete in C', ['G']], ['Flügelhorn in B', ['G'], 'B'], ['Posaune', ['F']], ['Tenorhorn in B', ['G'], 'BT'], ['Tuba', ['F']],
  ['Gitarre', ['G8']], ['Gitarre mit Tabulatur', ['G8'], null, { tab: 'guitar' }], ['E-Bass', ['F']], ['E-Bass mit Tabulatur', ['F'], null, { tab: 'bass' }], ['Ukulele', ['G']], ['Ukulele mit Tabulatur', ['G'], null, { tab: 'ukulele' }], ['Melodie', ['G']], ['Schlagzeug', ['perc']], ['Klatschen (eine Linie)', ['perc'], null, { one: true }],
];
// transposing instruments: sounding = written + chr semitones (dia = diatonic steps), as MusicXML <transpose>
export const TRANSP = [
  { id: 'B', name: 'in B (Klarinette, Trompete, Sopransax)', dia: -1, chr: -2 },
  { id: 'A', name: 'in A (Klarinette)', dia: -2, chr: -3 },
  { id: 'Es', name: 'in Es (Es-Klarinette)', dia: 2, chr: 3 },
  { id: 'D', name: 'in D (Trompete)', dia: 1, chr: 2 },
  { id: 'F', name: 'in F (Horn, Englischhorn)', dia: -4, chr: -7 },
  { id: 'G', name: 'in G (Altflöte)', dia: -3, chr: -5 },
  { id: 'EsA', name: 'in Es (Altsaxophon, Altklarinette)', dia: -5, chr: -9 },
  { id: 'BT', name: 'in B, + Oktave (Tenorsax, Bassklarinette, Tenorhorn)', dia: -8, chr: -14 },
  { id: 'EsB', name: 'in Es, + Oktave (Baritonsaxophon)', dia: -12, chr: -21 },
  { id: '8va', name: 'Oktave höher klingend (Piccolo, Glockenspiel)', dia: 7, chr: 12 },
  { id: '8vb', name: 'Oktave tiefer klingend (Kontrabass, Gitarre)', dia: -7, chr: -12 },
];
export const transOf = (id) => { const t = TRANSP.find((x) => x.id === id); return t ? { dia: t.dia, chr: t.chr } : null; };
export const transId = (tr) => (tr ? (TRANSP.find((x) => x.dia === tr.dia && x.chr === tr.chr) || {}).id || 'x' : '');
export const isWritten = (sc) => sc.written !== false;
export const normKey = (f) => { while (f > 7) f -= 12; while (f < -7) f += 12; return f; };
const FIFTHS_OF = { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, F: -1 };
// written key = concert key + transKey (Bb instrument: +2, F horn: +1, Eb alto: +3)
export function transKey(tr) {
  if (!tr) return 0;
  const si = ((tr.dia % 7) + 7) % 7, oct = Math.floor(tr.dia / 7);
  const alter = tr.chr - (STEP_PC_[si] + 12 * oct);
  return -(FIFTHS_OF['CDEFGAB'[si]] + 7 * alter);
}
const STEP_PC_ = [0, 2, 4, 5, 7, 9, 11];
// shift of the drawn key / of the sound for a part in the current view (written view: stored = written pitch)
export const partKeyShift = (sc, pi) => { const p = sc.parts[pi]; return p && p.trans && isWritten(sc) ? transKey(p.trans) : 0; };
export const soundShift = (sc, pi) => { const p = sc.parts[pi]; return p && p.trans && isWritten(sc) ? p.trans.chr : 0; };
export const CLEFS = { G: 'Violinschlüssel', G8: 'Violinschlüssel mit 8 darunter (Tenor)', G8a: 'Violinschlüssel mit 8 darüber', F: 'Bassschlüssel', C3: 'Altschlüssel', C4: 'Tenorschlüssel (C)', perc: 'Schlagzeug' };
export const CLEF_HOME = { G: 71, G8: 59, G8a: 83, F: 50, C3: 60, C4: 57, perc: 71 };
// middle staff line of each clef (step, octave) – for setting notes with a pen
const MID_LINE = { G: ['B', 4], G8: ['B', 3], G8a: ['B', 5], F: ['D', 3], C3: ['C', 4], C4: ['A', 3], perc: ['B', 4] };

// ---------- spelling ----------
export const STEPS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
export const STEP_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const SHARP_ORDER = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
export function keyAlter(fifths) {
  const a = { C: 0, D: 0, E: 0, F: 0, G: 0, A: 0, B: 0 };
  if (fifths > 0) SHARP_ORDER.slice(0, fifths).forEach((s) => { a[s] = 1; });
  if (fifths < 0) SHARP_ORDER.slice().reverse().slice(0, -fifths).forEach((s) => { a[s] = -1; });
  return a;
}
// ---------- chord symbols (shared with compose.js) ----------
export const KINDS = {
  maj: { iv: [0, 4, 7], xml: 'major', txt: '' },
  min: { iv: [0, 3, 7], xml: 'minor', txt: 'm' },
  dom7: { iv: [0, 4, 7, 10], xml: 'dominant', txt: '7' },
  maj7: { iv: [0, 4, 7, 11], xml: 'major-seventh', txt: 'maj7' },
  min7: { iv: [0, 3, 7, 10], xml: 'minor-seventh', txt: 'm7' },
  dim: { iv: [0, 3, 6], xml: 'diminished', txt: 'dim' },
  dim7: { iv: [0, 3, 6, 9], xml: 'diminished-seventh', txt: 'dim7' },
  hdim: { iv: [0, 3, 6, 10], xml: 'half-diminished', txt: 'm7b5' },
  aug: { iv: [0, 4, 8], xml: 'augmented', txt: '+' },
  sus4: { iv: [0, 5, 7], xml: 'suspended-fourth', txt: 'sus4' },
  sus2: { iv: [0, 2, 7], xml: 'suspended-second', txt: 'sus2' },
  six: { iv: [0, 4, 7, 9], xml: 'major-sixth', txt: '6' },
  min6: { iv: [0, 3, 7, 9], xml: 'minor-sixth', txt: 'm6' },
  dom9: { iv: [0, 4, 7, 10, 14], xml: 'dominant-ninth', txt: '9' },
  add9: { iv: [0, 4, 7, 14], xml: 'major', txt: 'add9' },
  maj9: { iv: [0, 4, 7, 11, 14], xml: 'major-ninth', txt: 'maj9' },
  min9: { iv: [0, 3, 7, 10, 14], xml: 'minor-ninth', txt: 'm9' },
  d7s4: { iv: [0, 5, 7, 10], xml: 'suspended-fourth', txt: '7sus4' },
  d7b9: { iv: [0, 4, 7, 10, 13], xml: 'dominant', txt: '7b9' },
  dom13: { iv: [0, 4, 7, 10, 21], xml: 'dominant-13th', txt: '13' },
  d13b9: { iv: [0, 4, 7, 10, 13, 21], xml: 'dominant-13th', txt: '13(b9)' },
  six9: { iv: [0, 4, 7, 9, 14], xml: 'major-sixth', txt: '6/9' },
  mmaj7: { iv: [0, 3, 7, 11], xml: 'major-minor', txt: 'm(maj7)' },
  power: { iv: [0, 7], xml: 'power', txt: '5' },
};
const FLAT_PCS = new Set([1, 3, 8, 10]);
export function rootSpell(pc, fifths, pref = 0) {
  const sp = spell(60 + pc, fifths, pref || 0);
  if (!pref && sp.alter !== keyAlter(fifths)[sp.step]) {
    // chromatic root: Bb, Eb, Ab, Db read better than A#, D#, G#, C# in flat / neutral keys
    if (fifths <= 2 && FLAT_PCS.has(pc)) return spell(60 + pc, fifths, -1);
  }
  return sp;
}
/** the bass of a chord is written as the third, fifth … of its root: B7/D#, not B7/Eb */
export function bassSpell(ch, fifths) {
  if (!ch.bs) {
    const r = rootSpell(ch.r, fifths, ch.s), d = (ch.b - ch.r + 12) % 12, n = d === 3 && !KINDS[ch.k].iv.includes(3) ? 0 : { 1: 1, 2: 1, 3: 2, 4: 2, 5: 3, 6: 4, 7: 4, 8: 4, 9: 6, 10: 6, 11: 6 }[d] || 0;
    if (n && KINDS[ch.k].iv.some((i) => i % 12 === d)) {
      const step = STEPS[(STEPS.indexOf(r.step) + (d === 9 && ch.k !== 'dim7' ? 5 : n)) % 7], alter = ((ch.b - STEP_PC[step] + 18) % 12) - 6; if (Math.abs(alter) < 2) return { ...r, step, alter };
    }
  }
  return rootSpell(ch.b, fifths, ch.bs);
}
export function stepName(step, alter, naming) {
  if (naming === 'de') {
    if (step === 'B') return alter === -1 ? 'B' : alter === 0 ? 'H' : 'H#';
    return step + (alter > 0 ? '#' : alter < 0 ? 'b' : '');
  }
  return step + (alter > 0 ? '#' : alter < 0 ? 'b' : '');
}
export function chordLabel(ch, fifths = 0, naming = 'de') {
  if (!ch) return '';
  const r = rootSpell(ch.r, fifths, ch.s);
  let t = stepName(r.step, r.alter, naming) + KINDS[ch.k].txt;
  if (ch.b != null && ch.b !== ch.r) { const b = bassSpell(ch, fifths); t += '/' + stepName(b.step, b.alter, naming); }
  return t;
}

export function spell(midi, fifths, pref = 0) {
  const ka = keyAlter(fifths);
  const pc = ((midi % 12) + 12) % 12;
  let res = null;
  if (!pref) for (const s of STEPS) if ((STEP_PC[s] + ka[s] + 12) % 12 === pc) { res = { step: s, alter: ka[s] }; break; }
  if (Math.abs(pref) === 2) { const s = STEPS.find((x) => (STEP_PC[x] + pref + 12) % 12 === pc); if (s) res = { step: s, alter: pref }; } // double sharp, double flat
  if (!res) {
    const nat = STEPS.find((s) => STEP_PC[s] === pc);
    const useSharp = pref ? pref > 0 : fifths >= 0;
    if (nat && !pref) res = { step: nat, alter: 0 };
    else if (useSharp) { const s = STEPS.find((x) => STEP_PC[x] === (pc + 11) % 12); res = s ? { step: s, alter: 1 } : { step: nat, alter: 0 }; }
    else { const s = STEPS.find((x) => STEP_PC[x] === (pc + 1) % 12); res = s ? { step: s, alter: -1 } : { step: nat, alter: 0 }; }
  }
  const natural = midi - res.alter;
  return { ...res, oct: Math.floor(natural / 12) - 1 };
}
// move a part between concert (dir +1: written → concert) and written pitch (dir -1), keeping the spelling
function shiftPart(sc, pi, dir) {
  const tr = sc.parts[pi] && sc.parts[pi].trans;
  if (!tr) return;
  const L = layout(sc), dk = transKey(tr);
  const dia = dir * tr.dia, chr = dir * tr.chr;
  L.staves.forEach((x) => {
    if (x.pi !== pi) return;
    VKEY.forEach((k) => {
      let t = 0;
      (x.s[k] || []).forEach((e) => {
        const Fc = L.mKey[L.measAt(t)] ?? 0, Fw = normKey(Fc + dk);
        const [Fs, Fd] = dir < 0 ? [Fc, Fw] : [Fw, Fc];
        if (!e.rest && e.n) e.n.forEach((n) => {
          const s = spell(n.m, Fs, n.p || 0);
          const si = STEPS.indexOf(s.step) + dia, step = STEPS[((si % 7) + 7) % 7], oct = s.oct + Math.floor(si / 7);
          const m2 = n.m + chr, alter = m2 - ((oct + 1) * 12 + STEP_PC[step]);
          n.m = m2;
          n.p = spell(m2, Fd, 0).step === step || Math.abs(alter) > 1 ? 0 : Math.sign(alter);
        });
        if (e.ch) { e.ch.r = (((e.ch.r + chr) % 12) + 12) % 12; if (e.ch.b != null) e.ch.b = (((e.ch.b + chr) % 12) + 12) % 12; delete e.ch.s; delete e.ch.bs; }
        t += evLen(e);
      });
    });
  });
}
/** all notes and chords up or down; every note keeps its place in the scale: the leading note of c sharp minor is b sharp, not c */
export function shiftScore(sc, semi, tf) {
  const L = layout(sc), was = L.mKey.slice(), w = isWritten(sc);
  L.staves.forEach((x) => {
    if (x.s.clef === 'perc') return; const tr = w && sc.parts[x.pi].trans, dk = tr ? transKey(tr) : 0;
    VKEY.forEach((k) => {
      let t = 0;
      (x.s[k] || []).forEach((e) => {
        const F = was[L.measAt(t)] ?? was[was.length - 1] ?? sc.fifths ?? 0, dF = tf(F) - F, dia = dF * 4 + 7 * Math.round((semi - dF * 7) / 12), Fs = normKey(F + dk), Fd = normKey(tf(F) + dk);
        if (e.n) e.n.forEach((n) => {
          const s = spell(n.m, Fs, n.p || 0), si = STEPS.indexOf(s.step) + dia, step = STEPS[((si % 7) + 7) % 7], alter = n.m + semi - ((s.oct + Math.floor(si / 7) + 1) * 12 + STEP_PC[step]);
          n.m += semi; n.p = spell(n.m, Fd, 0).step === step || Math.abs(alter) > 2 ? 0 : alter;
        });
        if (e.ch) for (const [q, a] of [['r', 's'], ['b', 'bs']]) if (e.ch[q] != null) {
          const s = q === 'r' ? rootSpell(e.ch.r, Fs, e.ch.s) : bassSpell(e.ch, Fs); e.ch['_' + a] = STEPS[(((STEPS.indexOf(s.step) + dia) % 7) + 7) % 7];
        }
        if (e.ch) for (const [q, a] of [['r', 's'], ['b', 'bs']]) if (e.ch[q] != null) {
          const v = (e.ch[q] + semi + 120) % 12, al = ((v - STEP_PC[e.ch['_' + a]] + 18) % 12) - 6; e.ch[q] = v; delete e.ch['_' + a]; if (Math.abs(al) === 1) e.ch[a] = al; else delete e.ch[a];
        }
        t += evLen(e);
      });
    });
  });
}
// switch the whole score between written ("notiert") and concert ("klingend") view
export function setWritten(sc, on) {
  if (isWritten(sc) === !!on) return false;
  sc.parts.forEach((_, pi) => shiftPart(sc, pi, on ? -1 : 1));
  if (on) delete sc.written; else sc.written = false;
  return true;
}
// give a part a transposition (null = concert); its notes keep their sound
export function setPartTrans(sc, pi, tr) {
  const W = isWritten(sc);
  if (W) shiftPart(sc, pi, 1);
  if (tr && tr.chr) sc.parts[pi].trans = { dia: tr.dia, chr: tr.chr }; else delete sc.parts[pi].trans;
  if (W) shiftPart(sc, pi, -1);
}
export function scoreInView(sc, written) { const c = JSON.parse(JSON.stringify(sc)); setWritten(c, written); return c; }
export const hasTrans = (sc) => sc.parts.some((p) => p.trans && p.trans.chr);
// tuplets: e.tup = true (triplet 3:2) or the number of notes (2 = duplet 2:3, 5 = quintuplet 5:4, 6, 7 …)
export const TUP_NORMAL = { 2: 3, 3: 2, 4: 3, 5: 4, 6: 4, 7: 4, 9: 8, 10: 8, 11: 8, 12: 8 };
export const TUP_NAME = { 2: 'Duole', 3: 'Triole', 4: 'Quartole', 5: 'Quintole', 6: 'Sextole', 7: 'Septole', 9: 'Nonole' };
export const tupRatio = (e) => (!e || !e.tup ? null : e.tup === true ? [3, 2] : [e.tup, TUP_NORMAL[e.tup] || 2]);
export const tupCount = (t) => (t === true ? 3 : t || 0);
const nomLen = (e) => { const b = DUR[e.d].div; let l = b, add = b; for (let i = 0; i < (e.dots || 0); i++) { add /= 2; l += add; } return l; };
export const evLen = (e) => {
  if (e.gr) return 0; // grace notes take no time
  const l = nomLen(e), r = tupRatio(e);
  if (!r) return l;
  return e.tl != null ? e.tl : Math.round((l * r[1]) / r[0]);
};
// group the tuplets of one voice (a group is complete once it spans `actual` notes of its first value);
// odd ratios (5:4 of 16ths = 9.6) get whole-tick lengths that add up exactly (10 9 10 9 10)
// info[i] = { r, start, stop, miss } – miss: nominal length still missing until the group is full
export function tupGroups(ev) {
  const info = [];
  let g = null;
  // length of the group starting at i: the span its notes fill exactly – first the usual one
  // (n of the first value), for "quarter + eighth" in a triplet n of the next smaller value,
  // for "eighth, rest, quarter, quarter" n of the next larger one
  const span = (i, r) => {
    const base = r[0] * DUR[ev[i].d].div;
    let all = 0;
    for (const k of [0.5, 1, 2, 4, 8]) {
      const need = base * k;
      if (k < 1 && (need * r[1]) / r[0] < DIV) continue;
      let acc = 0;
      for (let j = i; j < ev.length && acc < need; j++) {
        if (ev[j].gr) continue;
        const q = tupRatio(ev[j]);
        if (!q || q[0] !== r[0] || q[1] !== r[1]) break;
        acc += nomLen(ev[j]);
        if (acc === need && (k >= 1 || j > i)) return need;
      }
      all = Math.max(all, acc);
    }
    // not full yet: the smallest span that holds what is there
    return base * ([1, 2, 4, 8].find((k) => base * k >= all) || 1);
  };
  (ev || []).forEach((e, i) => {
    if (e.gr) { info[i] = null; return; }
    const r = tupRatio(e);
    if (!r) { if (e.tl != null) delete e.tl; g = null; info[i] = null; return; }
    if (!g || g.done || g.r[0] !== r[0] || g.r[1] !== r[1]) g = { r, need: span(i, r), acc: 0, done: false, first: i };
    const l = nomLen(e);
    const a = Math.round((g.acc * r[1]) / r[0]), b = Math.round(((g.acc + l) * r[1]) / r[0]);
    g.acc += l;
    const exact = (l * r[1]) / r[0];
    if (b - a !== Math.round(exact) || !Number.isInteger(exact)) e.tl = b - a; else delete e.tl;
    const start = g.first === i;
    if (g.acc >= g.need - 0.5) g.done = true;
    info[i] = { r, start, stop: g.done, miss: Math.max(0, g.need - g.acc) };
  });
  return info;
}
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export function decompose(len) {
  const out = [];
  let rest = len;
  while (rest > 0) {
    const v = VALUES.find(([d]) => d <= rest) || VALUES[VALUES.length - 1];
    out.push({ len: v[0], d: v[1], dots: v[2] });
    rest -= v[0];
  }
  return out;
}

// note values for a length that starts at time t, written the way it is read: split at barlines and
// beats (ties), values that start where they belong (a half note on beat 1 or 3, not on beat 2),
// rests never dotted across beats. MS = measures(sc, ...)
export function decomposeAt(t, len, MS, rest = false) {
  const out = [];
  let p = t, left = len, guard = 0;
  while (left > 0 && guard++ < 400) {
    const i = measIdx(MS, p);
    const ms = MS.starts[i], ml = MS.lens[i], [bn, bt] = MS.times[i] || [4, 4];
    const compound = bt === 8 && bn % 3 === 0 && bn > 3;
    const beat = compound ? (3 * 4 * DIV) / 8 : (4 * DIV) / bt;
    const pos = p - ms, room = Math.min(left, ms + ml - p);
    const ok = (L, dots) => {
      if (L > room) return false;
      if (L === ml) return pos === 0;
      const base = dots ? (L * 2) / 3 : L;
      if (L >= beat) {
        if (pos % beat) return false;
        if (rest && dots && !compound) return false;
        // 4/4 and the like: nothing longer than a beat runs over the middle of the bar unless it starts the bar
        const nb = Math.round(ml / beat);
        if (!compound && nb === 4 && pos > 0 && pos < ml / 2 && pos + L > ml / 2) return false;
        return true;
      }
      if (Math.floor(pos / beat) !== Math.floor((pos + L - 1) / beat)) return false;
      return rest ? pos % base === 0 && (!dots || pos % beat === 0) : pos % (base / 2) === 0;
    };
    let v = VALUES.find(([L, , dots]) => ok(L, dots));
    if (!v) v = VALUES.find(([L]) => L <= room && Math.floor(pos / beat) === Math.floor((pos + L - 1) / beat)) || VALUES.find(([L]) => L <= room) || VALUES[VALUES.length - 1];
    out.push({ len: v[0], d: v[1], dots: v[2] });
    p += v[0]; left -= v[0];
  }
  return out;
}

// one played line (notes {m, a, b} in divisions from the start of the take) -> events at the end of ev.
// Beats with onsets or ends on thirds become triplets. t0: score time of the start (values then follow
// barlines and beats), null = plain values
export function notateLine(sc, ev, ns, t0 = null) {
  const groups = new Map();
  for (const n of ns) { if (!groups.has(n.a)) groups.set(n.a, []); groups.get(n.a).push(n); }
  const onsets = [...groups.keys()].sort((x, y) => x - y);
  if (!onsets.length) return;
  const MS = t0 != null ? measures(sc, t0 + Math.max(0, ...ns.map((n) => n.b)) + 4 * 4 * DIV) : null;
  // the line as gapless segments
  const segs = [];
  let t = 0;
  onsets.forEach((a, i) => {
    if (a > t) segs.push({ a: t, b: a, ms: null });
    const g = groups.get(a), next = i + 1 < onsets.length ? onsets[i + 1] : Infinity;
    const b = Math.max(a + 3, Math.min(next, Math.max(...g.map((n) => n.b))));
    segs.push({ a, b, ms: [...new Set(g.map((n) => n.m))].sort((x, y) => x - y) });
    t = b;
  });
  const T3 = DIV / 3, third = (x) => x % DIV === T3 || x % DIV === 2 * T3;
  const trip = new Set();
  for (const s of segs) for (const x of [s.a, s.b]) if (third(x)) trip.add(Math.floor(x / DIV));
  // a line that stops inside a triplet: rests complete it
  if (third(t)) segs.push({ a: t, b: (Math.floor(t / DIV) + 1) * DIV, ms: null });
  const add = (p, ms, tie) => ev.push({ d: p.d, dots: p.dots || 0, ...(p.tup ? { tup: true } : {}), rest: !ms, n: ms ? ms.map((m) => ({ m, p: 0 })) : [], ...(ms && tie ? { tie: true } : {}) });
  const quarterTriplet = (i) => {
    const [x, y, z] = [segs[i], segs[i + 1], segs[i + 2]];
    return z && x.a % DIV === 0 && x.b - x.a === 2 * T3 && y.b - y.a === 2 * T3 && z.b - z.a === 2 * T3;
  };
  for (let i = 0; i < segs.length; i++) {
    if (quarterTriplet(i)) { for (let k = 0; k < 3; k++) add({ d: 'q', tup: true }, segs[i + k].ms); i += 2; continue; }
    const { a, b, ms } = segs[i];
    const parts = [];
    let p = a;
    while (p < b) {
      const k = Math.floor(p / DIV), end = (k + 1) * DIV;
      if (trip.has(k)) {
        const e = Math.min(b, end), l = Math.round((e - p) / T3);
        if (l >= 3) parts.push({ d: 'q', dots: 0 }); else parts.push({ d: l === 2 ? 'q' : 'e', dots: 0, tup: true });
        p = e; continue;
      }
      let e = b; for (let q = k + 1; q * DIV < b; q++) if (trip.has(q)) { e = q * DIV; break; }
      parts.push(...(MS ? decomposeAt(t0 + p, e - p, MS, !ms) : decompose(e - p)));
      p = e;
    }
    parts.forEach((q, n) => add(q, ms, n < parts.length - 1));
  }
}

// ---------- editing without moving what follows ----------
// one rule for every edit: music behind the edited spot keeps its place in the measure
export const spanLen = (ev, a, b) => { let t = 0; for (let i = a; i <= b; i++) t += evLen(ev[i]); return t; };
export const asRests = (parts, tup) => parts.map((p) => ({ d: p.d, dots: p.dots, ...(tup ? { tup } : {}), rest: true, n: [] }));
export const restsFrom = (sc, ev, k, len) => { const t = spanLen(ev, 0, k - 1); return asRests(decomposeAt(t, len, measures(sc, t + len + 1), true)); };
// last index of the tuplet group that contains k
function groupEnd(ev, k, g = tupGroups(ev)) { let b = k; while (g[b] && !g[b].stop && ev[b + 1] && (ev[b + 1].gr || (g[b + 1] && !g[b + 1].start))) b++; return b; }
function groupStart(ev, k, g = tupGroups(ev)) { let a = k; while (a > 0 && !(g[a] && g[a].start)) a--; return a; }
// unfinished tuplets in a list of events are filled up with rests of the tuplet
function closeTuplet(evs) {
  for (let i = 0; i < evs.length; i++) {
    if (!evs[i].tup) continue;
    const g = tupGroups(evs), b = groupEnd(evs, i, g);
    if (!g[b].stop) evs.splice(b + 1, 0, ...asRests(decompose(g[b].miss), evs[b].tup));
    i = groupEnd(evs, i);
  }
  tupGroups(evs);
  return evs;
}
// tuplet groups that run over a barline (they cannot be written)
function crossingTuplets(sc) {
  const MS = measures(sc, Math.max(1, ...sc.parts.flatMap((p) => p.staves.flatMap((st) => VKEY.map((k) => spanLen(st[k] || [], 0, (st[k] || []).length - 1))))));
  let n = 0;
  sc.parts.forEach((p) => p.staves.forEach((st) => VKEY.forEach((k) => {
    const ev = st[k];
    if (!ev || !ev.some((e) => e.tup)) return;
    const g = tupGroups(ev);
    let t = 0, end = 0;
    ev.forEach((e, i) => {
      if (g[i] && g[i].start) { const m = measIdx(MS, t); end = MS.starts[m] + MS.lens[m]; }
      t += evLen(e);
      if (g[i] && t > end) { n++; end = Infinity; }
    });
  })));
  return n;
}
// a tie needs the same pitch right behind it
function fixTie(ev, i) {
  const e = ev[i];
  if (!e || !e.tie) return;
  let j = i + 1; while (ev[j] && ev[j].gr) j++;
  if (ev[j] && (ev[j].rest || !e.n.some((n) => ev[j].n.some((q) => q.m === n.m)))) delete e.tie;
}
// take `len` ticks from index k on; what is cut off a longer event stays as rests.
// Returns how many sounding events were overwritten.
function eatTime(sc, ev, k, len) {
  let lost = 0;
  while (len > 0 && k < ev.length) {
    const b = ev[k].tup ? groupEnd(ev, k) : k;
    const l = spanLen(ev, k, b);
    for (let i = k; i <= b; i++) if (!ev[i].rest && !ev[i].gr) lost++;
    ev.splice(k, b - k + 1);
    if (l > len) ev.splice(k, 0, ...restsFrom(sc, ev, k, l - len));
    len -= l;
  }
  return lost;
}
// write events over whatever stands at index k
export function putAt(sc, ev, k, evs) {
  tupGroups(evs);
  const lost = eatTime(sc, ev, k, spanLen(evs, 0, evs.length - 1));
  ev.splice(k, 0, ...evs);
  fixTie(ev, k - 1); fixTie(ev, k + evs.length - 1);
  if (k + evs.length === ev.length && evs.length) delete ev[ev.length - 1].tie; // nothing behind it to tie to
  return lost;
}
// index of the event starting at time t (the list is filled up with rests, a longer event is divided there)
export function openAt(sc, ev, t) {
  tupGroups(ev);
  const total = spanLen(ev, 0, ev.length - 1);
  if (total < t) ev.push(...restsFrom(sc, ev, ev.length, t - total));
  let acc = 0, i = 0;
  while (i < ev.length && acc + evLen(ev[i]) <= t) { acc += evLen(ev[i]); i++; }
  if (i >= ev.length || acc === t) return i;
  if (ev[i].tup) {
    const g = tupGroups(ev), a = groupStart(ev, i, g), b = groupEnd(ev, i, g), t0 = spanLen(ev, 0, a - 1), l = spanLen(ev, a, b);
    ev.splice(a, b - a + 1);
    const head = restsFrom(sc, ev, a, t - t0);
    ev.splice(a, 0, ...head);
    ev.splice(a + head.length, 0, ...restsFrom(sc, ev, a + head.length, t0 + l - t));
    return a + head.length;
  }
  const e = ev[i], l = evLen(e), MS = measures(sc, acc + l + 1);
  const part = (len, at) => decomposeAt(at, len, MS, !!e.rest).map((p) => ({ d: p.d, dots: p.dots, rest: !!e.rest, n: e.rest ? [] : e.n.map((n) => ({ m: n.m, p: n.p })) }));
  const head = part(t - acc, acc), tail = part(acc + l - t, t);
  const all = [...head, ...tail];
  if (!e.rest) all.forEach((x, k) => { if (k < all.length - 1) x.tie = true; });
  Object.keys(e).forEach((k) => { if (!['d', 'dots', 'rest', 'n', 'tie', 'tup', 'tl'].includes(k)) head[0][k] = e[k]; });
  if (e.tie) all[all.length - 1].tie = true;
  ev.splice(i, 1, ...all);
  return i + head.length;
}
const plainRest = (e) => e.rest && !e.gr && Object.keys(e).every((k) => ['d', 'dots', 'rest', 'n', 'tup', 'tl', 'tie', 'sx', 'hid'].includes(k)); // sx: place on the scanned sheet
// neighbouring plain rests a..b are written as few rests as the meter allows (whole measures as one)
function mergeRests(sc, ev, a, b) {
  for (let i = b; i >= a;) {
    if (!plainRest(ev[i])) { i--; continue; }
    const g = tupGroups(ev);
    let j = i;
    if (ev[i].tup) {
      const s = groupStart(ev, i, g);
      if (s < a || groupEnd(ev, i, g) !== i || !ev.slice(s, i + 1).every(plainRest)) { i--; continue; }
      j = s;
    }
    while (j - 1 >= a && plainRest(ev[j - 1])) {
      if (!ev[j - 1].tup) { j--; continue; }
      const s = groupStart(ev, j - 1, g);
      if (s < a || !ev.slice(s, j).every(plainRest)) break;
      j = s;
    }
    const len = spanLen(ev, j, i);
    ev.splice(j, i - j + 1);
    ev.splice(j, 0, ...restsFrom(sc, ev, j, len));
    i = j - 1;
  }
}
// slurs that lost their beginning or end
export function fixSlurs(ev) {
  let open = null;
  ev.forEach((e) => {
    if (e.slE) { if (open) open = null; else delete e.slE; }
    if (e.slS) { if (open) delete open.slS; open = e; }
  });
  if (open) delete open.slS;
}

export function newScore(preset = 'piano') {
  const p = PRESETS[preset] || PRESETS.piano;
  return {
    title: 'Neues Stück', composer: '', tempo: 90, beats: 4, beatType: 4, fifths: 0, mode: 'major',
    parts: p.parts.map((pt) => ({ name: pt.name, staves: pt.staves.map((c) => ({ clef: c, ev: [], ...(pt.one ? { one: true } : {}) })), ...(pt.tab ? { tab: pt.tab } : {}) })),
  };
}

// ---------- notation vocabulary ----------
// articulations / ornaments / technique: id -> [MusicXML group, label]
/** shapes of noteheads besides the ordinary one (MusicXML names) */
export const HEADS = [['x', 'Kreuz'], ['diamond', 'Raute'], ['triangle', 'Dreieck'], ['square', 'Quadrat'], ['circle-x', 'Kreis mit Kreuz']];
export const ARTS = {
  staccato: ['a', 'Staccato'], staccatissimo: ['a', 'Staccatissimo'], tenuto: ['a', 'Tenuto'], accent: ['a', 'Akzent'],
  'strong-accent': ['a', 'Marcato'], 'breath-mark': ['a', 'Atemzeichen'], caesura: ['a', 'Zäsur'], fermata: ['f', 'Fermate'],
  'trill-mark': ['o', 'Triller'], mordent: ['o', 'Mordent'], 'inverted-mordent': ['o', 'Pralltriller'], turn: ['o', 'Doppelschlag'],
  'up-bow': ['t', 'Aufstrich'], 'down-bow': ['t', 'Abstrich'], arpeggiate: ['arp', 'Arpeggio'],
};
export const BARS = { single: 'Normal', double: 'Doppelstrich', final: 'Schlussstrich', dashed: 'Gestrichelt', repS: 'Wiederholung Anfang', repE: 'Wiederholung Ende', repSE: 'Wiederholung Ende + Anfang', repB: 'Wiederholung nur dieser Takt' };
export const NAVS = { segno: 'Segno 𝄋', coda: 'Coda 𝄌', tocoda: 'To Coda', fine: 'Fine', dc: 'D.C.', dcfine: 'D.C. al Fine', dccoda: 'D.C. al Coda', ds: 'D.S.', dsfine: 'D.S. al Fine', dscoda: 'D.S. al Coda', coda2: '2. Coda 𝄌𝄌', tocoda2: 'To ⊕⊕', dccoda2: 'D.C. al ⊕⊕', dscoda2: 'D.S. al ⊕⊕' };
const NAV_START = new Set(['segno', 'coda', 'coda2']);
export const lyrOf = (e, v = 1) => (v === 1 ? e.lyr : e['ly' + v]);
// voices of a staff: up to four (1 and 3 stems up, 2 and 4 down)
export const VKEY = ['ev', 'v2', 'v3', 'v4'];
export const NV = VKEY.length;
export const measLenOf = (b, bt) => Math.round((b * 4 * DIV) / bt);

// measure grid: per-measure time signature and key from sc.meas, optional pickup (anacrusis)
export function measures(sc, total) {
  const M = sc.meas || {};
  const starts = [], lens = [], times = [], keys = [];
  let time = [sc.beats, sc.beatType], key = sc.fifths, t = 0, m = 0;
  while (t < total || m === 0) {
    const A = M[m] || {};
    if (m > 0 && A.time) time = A.time;
    if (m > 0 && A.key != null) key = A.key;
    // a.cad: a bar of free length (cadenza), written without a time signature
    const len = A.cad || (m === 0 && sc.pickup ? sc.pickup : measLenOf(time[0], time[1]));
    starts.push(t); lens.push(len); times.push(time); keys.push(key);
    t += len; m++;
  }
  return { starts, lens, times, keys, n: m, end: t };
}
function measIdx(MS, t) {
  let lo = 0, hi = MS.starts.length - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (MS.starts[mid] <= t) lo = mid; else hi = mid - 1; }
  return lo;
}

// ---------- layout: split events at barlines (ties), per staff and voice ----------
export function layout(sc) {
  const staves = sc.parts.flatMap((p, pi) => p.staves.map((s, si) => ({ s, pi, si })));
  staves.forEach(({ s }) => VKEY.forEach((k) => { if (s[k] && s[k].some((e) => e.tup)) tupGroups(s[k]); }));
  const rawLen = (ev) => (ev || []).reduce((a, e) => a + evLen(e), 0);
  const total = Math.max(0, ...staves.map(({ s }) => Math.max(...VKEY.map((k) => rawLen(s[k])))));
  const MS = measures(sc, total);
  const boundAfter = (t) => { const i = measIdx(MS, t); return MS.starts[i] + MS.lens[i]; };
  const split = (ev, gi, v) => {
    const out = [];
    let t = 0;
    (ev || []).forEach((e, ei) => {
      const L = evLen(e);
      const base = { gi, ei, e, v };
      if (!L || e.tup || L <= boundAfter(t) - t) { out.push({ ...base, t, len: L, d: e.d, dots: e.dots || 0, first: true, last: true }); t += L; return; }
      let left = L, first = true;
      while (left > 0) {
        // off-grid positions (after an unfinished tuplet) can leave a remainder no note value fits:
        // decompose() rounds it, so keep the real time from `take`, never from the pieces (else t
        // runs past the last barline, take turns negative and this loop never ends)
        let take = Math.min(left, boundAfter(t) - t);
        if (take <= 0) take = left;
        const t0 = t;
        const parts = decompose(take);
        parts.forEach((p, k) => {
          const last = left - take === 0 && k === parts.length - 1;
          out.push({ ...base, t, len: Math.min(p.len, Math.max(0, t0 + take - t)) || p.len, d: p.d, dots: p.dots, first, last });
          t += p.len; first = false;
        });
        t = t0 + take;
        left -= take;
      }
    });
    return out;
  };
  const pv = VKEY.map((k, v) => staves.map(({ s }, gi) => split(s[k], gi, v)));
  const [pieces, pieces2] = pv;
  return {
    measLen: measLenOf(sc.beats, sc.beatType), staves, pieces, pieces2, pv, nMeas: MS.n,
    mStart: MS.starts, mLen: MS.lens, mTime: MS.times, mKey: MS.keys,
    measAt: (t) => measIdx(MS, t), pickup: !!sc.pickup, no0: sc.no0 || 0,
  };
}
// tempo relation at a bar, e.g. the eighth before = the quarter from now on
// an ossia staff has an invisible name and is only drawn in the bars that have notes
export const OSSIA = '\u200b\u2060\u200b';
const isOssiaName = (n) => n === OSSIA || /^ossia$/i.test(n || '');
export function patchOssia(lib) {
  const O = lib && lib.OpenSheetMusicDisplay; if (!O || O.__ossia) return; O.__ossia = true;
  const render = O.prototype.render;
  O.prototype.render = function (...a) {
    const r = render.apply(this, a);
    // the class of the bars is not exported: take it from the first drawn bar, then draw once more
    if (!O.__bars && this.Sheet && this.Sheet.Instruments.some((i) => isOssiaName(i.Name))) {
      const gm = (this.GraphicSheet.MeasureList || []).flat().find(Boolean); if (!gm) return r;
      let V = Object.getPrototypeOf(gm); while (V && !Object.prototype.hasOwnProperty.call(V, 'draw')) V = Object.getPrototypeOf(V);
      if (!V) return r;
      O.__bars = true; const draw = V.draw;
      V.draw = function (ctx) {
        const st = this.parentStaff || this.ParentStaff;
        if (st && st.ParentInstrument && isOssiaName(st.ParentInstrument.Name) && !(this.staffEntries || []).some((se) => (se.graphicalVoiceEntries || []).some((g) => (g.notes || []).some((n) => n.sourceNote && !n.sourceNote.isRest())))) return undefined;
        return draw.call(this, ctx);
      };
      return render.apply(this, a);
    }
    return r;
  };
}
export const REL_VAL = { h: ['𝅗𝅥', 96], hd: ['𝅗𝅥.', 144], q: ['♩', 48], qd: ['♩.', 72], e: ['♪', 24], ed: ['♪.', 36], s: ['𝅘𝅥𝅯', 12] };
export const relText = (r) => (r ? `${REL_VAL[r[0]][0]} = ${REL_VAL[r[1]][0]}` : '');
export const relTempo = (bpm, r) => Math.max(10, Math.min(400, Math.round((bpm * REL_VAL[r[1]][1]) / REL_VAL[r[0]][1])));
// printed measure number (a pickup is measure 0)
// number of a bar as printed; excerpts and later pages may begin with a higher one (sc.no0 = bars before)
export const measNo = (L, m) => (L.pickup ? m : m + 1) + (L.no0 || 0);

// ---------- playback order: repeats, voltas, D.C./D.S., Fine, Coda (js/navorder.js) ----------
export { playOrder };

// ---------- figured bass: "6", "6/5", "4-3" (one after the other), "#" ----------
const figCols = (t) => String(t).replace(/\|/g, '/').split(/\s*[-–]\s*/).map((c) => c.split(/[\/\s]+/).filter(Boolean)).filter((c) => c.length);
const figNice = (x) => x.replace(/#/g, '♯').replace(/b/g, '♭').replace(/n/g, '♮');
const figRows = (t) => { const C = figCols(t), n = Math.max(0, ...C.map((c) => c.length)); return Array.from({ length: n }, (_, r) => C.map((c) => (c[r] ? figNice(c[r]) : '\u2007')).join(' ')); };
const FIG_ACC = { '#': 'sharp', '♯': 'sharp', '+': 'sharp', b: 'flat', '♭': 'flat', n: 'natural', '♮': 'natural' };
function figXml(t, len) {
  const C = figCols(t);
  return C.map((c, i) => `<figured-bass>${c.map((x) => {
    const m = /^([#♯+b♭n♮]?)(\d*)([#♯+b♭n♮]?)$/.exec(x); if (!m) return '';
    return `<figure>${m[1] ? `<prefix>${FIG_ACC[m[1]]}</prefix>` : ''}${m[2] ? `<figure-number>${m[2]}</figure-number>` : ''}${m[3] ? `<suffix>${FIG_ACC[m[3]]}</suffix>` : ''}</figure>`;
  }).join('')}<duration>${Math.round((len * (i + 1)) / C.length) - Math.round((len * i) / C.length)}</duration></figured-bass>`).join('');
}
const FIG_TXT = { sharp: '#', 'double-sharp': '#', cross: '#', flat: 'b', 'flat-flat': 'b', natural: 'n', 'slash-back': '#', slash: '#', backslash: '#' };
const figOf = (el) => [...el.children].filter((f) => f.tagName === 'figure').map((f) => { const g = (n) => { const x = f.querySelector(n); return x ? x.textContent.trim() : ''; }; return (FIG_TXT[g('prefix')] || '') + g('figure-number') + (FIG_TXT[g('suffix')] || ''); }).filter(Boolean).join('/');

// ---------- MusicXML export ----------
const CLEF_XML = {
  G: '<sign>G</sign><line>2</line>', F: '<sign>F</sign><line>4</line>', C3: '<sign>C</sign><line>3</line>',
  G8: '<sign>G</sign><line>2</line><clef-octave-change>-1</clef-octave-change>', C4: '<sign>C</sign><line>4</line>',
  G8a: '<sign>G</sign><line>2</line><clef-octave-change>1</clef-octave-change>', perc: '<sign>percussion</sign>',
};
const clefXml = (c, n) => `<clef${n}>${CLEF_XML[c] || CLEF_XML.G}</clef>`;
const NAV_WORDS = { tocoda: 'To Coda', fine: 'Fine', dc: 'D.C.', dcfine: 'D.C. al Fine', dccoda: 'D.C. al Coda', ds: 'D.S.', dsfine: 'D.S. al Fine', dscoda: 'D.S. al Coda', tocoda2: 'To 2. Coda', dccoda2: 'D.C. al 2. Coda', dscoda2: 'D.S. al 2. Coda' };
const NAV_SOUND = { fine: ' fine="yes"', dc: ' dacapo="yes"', dcfine: ' dacapo="yes"', dccoda: ' dacapo="yes"', ds: ' dalsegno="1"', dsfine: ' dalsegno="1"', dscoda: ' dalsegno="1"', tocoda: ' tocoda="1"', dccoda2: ' dacapo="yes"', dscoda2: ' dalsegno="1"', tocoda2: ' tocoda="2"' };
const BAR_STYLE = { double: 'light-light', final: 'light-heavy', dashed: 'dashed', repE: 'light-heavy', repSE: 'light-heavy', repB: 'light-heavy' };

// ---------- tablature (drawn as an extra TAB staff under a single-staff part with part.tab) ----------
// strings from 1 (highest) down; w = how much higher the part is written than it sounds (guitar in treble clef, bass in bass clef)
export const TAB_TUNINGS = {
  guitar: { name: 'Gitarre (E A D G H E)', s: [64, 59, 55, 50, 45, 40] },
  dropd: { name: 'Gitarre Drop D (D A D G H E)', s: [64, 59, 55, 50, 45, 38] },
  bass: { name: 'E-Bass (E A D G)', s: [43, 38, 33, 28], w: 12 },
  bass5: { name: 'E-Bass 5-saitig (H E A D G)', s: [43, 38, 33, 28, 23], w: 12 },
  ukulele: { name: 'Ukulele (G C E A)', s: [69, 64, 60, 67] },
};
// written offset of a part: guitar in a plain treble clef (not G8) and bass guitar are notated an octave above the sound
const tabShift = (kind, clef) => (kind === 'bass' || kind === 'bass5' ? (clef === 'F' || clef === 'G' ? 12 : 0) : kind === 'ukulele' ? 0 : clef === 'G' ? 12 : 0);
// strings and frets for every note: few frets apart, low positions, the hand moving little; n.str fixes a string
export function tabPlan(lists, kind, clef) {
  const T = TAB_TUNINGS[kind] || TAB_TUNINGS.guitar;
  const open = T.s.map((m) => m + tabShift(kind, clef));
  const out = new Map();
  let pos = 0;
  lists.forEach((list) => (list || []).forEach((e) => {
    if (e.rest || e.sl || !e.n || !e.n.length) return;
    const idx = e.n.map((_, i) => i).sort((a, b) => e.n[b].m - e.n[a].m);
    const used = open.map(() => false), cur = [];
    let best = null;
    const dfs = (j) => {
      if (j === idx.length) {
        const fr = cur.filter((x) => x && x.f > 0).map((x) => x.f);
        const skip = cur.filter((x) => !x).length;
        const span = fr.length ? Math.max(...fr) - Math.min(...fr) : 0;
        const center = fr.length ? fr.reduce((a, b) => a + b, 0) / fr.length : pos;
        const cost = skip * 100 + span + Math.max(0, span - 4) * 8 + fr.reduce((a, b) => a + b, 0) * 0.08 + (pos && fr.length ? Math.abs(center - pos) * 0.4 : 0);
        if (!best || cost < best.cost) best = { cost, map: cur.slice(), center: fr.length ? center : pos };
        return;
      }
      const n = e.n[idx[j]];
      for (let st = 0; st < open.length; st++) {
        const f = n.m - open[st];
        if (used[st] || f < 0 || f > 22 || (n.str && n.str - 1 !== st)) continue;
        used[st] = true; cur[j] = { s: st + 1, f }; dfs(j + 1); used[st] = false;
      }
      cur[j] = null; dfs(j + 1);
    };
    dfs(0);
    const res = [];
    idx.forEach((ni, j) => { res[ni] = best.map[j]; });
    out.set(e, res);
    pos = best.center;
  }));
  return out;
}
const tabDetails = (kind, clef, num) => {
  const T = TAB_TUNINGS[kind] || TAB_TUNINGS.guitar;
  const sh = tabShift(kind, clef);
  const lines = T.s.slice().reverse().map((m, i) => { const sp = spell(m + sh, 0, 0); return `<staff-tuning line="${i + 1}"><tuning-step>${sp.step}</tuning-step>${sp.alter ? `<tuning-alter>${sp.alter}</tuning-alter>` : ''}<tuning-octave>${sp.oct}</tuning-octave></staff-tuning>`; }).join('');
  return `<clef${num}><sign>TAB</sign><line>5</line></clef><staff-details${num}><staff-lines>${T.s.length}</staff-lines>${lines}</staff-details>`;
};
const ACC_XML = { '-2': 'flat-flat', '-1': 'flat', 0: 'natural', 1: 'sharp', 2: 'double-sharp' };
// explicit beams for one measure of one voice (drawn with OSMD's auto-beaming off, so hand beams win: e.bm = 'break' | 'join'):
// groups by beat as usual, then cut or joined where the user said so; secondary beams for 16ths to 64ths
function beamPlan(ps, tgs, t0, ts) {
  const [b, bt] = ts || [4, 4];
  const beat = bt === 8 && b % 3 === 0 ? 72 : bt >= 4 ? (4 * DIV) / bt : DIV;
  const LEV = { e: 1, s: 2, t: 3, x: 4 };
  const lev = (q) => (q.e.rest || q.e.gr ? 0 : LEV[q.e.tup ? q.e.d : q.d] || 0);
  const groups = [];
  let cur = [], prev = null;
  ps.forEach((q) => {
    if (q.e.gr) return; // grace notes neither join nor cut a beam
    const l = lev(q);
    if (!l) { if (cur.length) groups.push(cur); cur = []; prev = null; return; }
    let brk = !cur.length;
    if (!brk) {
      const bm = q.first ? q.e.bm : null;
      if (bm === 'break') brk = true;
      else if (bm !== 'join') {
        const tg = tgs[q.ei], tp = tgs[prev.ei];
        if ((tg && tg.start && q.first) || (!!tg !== !!tp)) brk = true;
        else if (!tg && Math.floor((q.t - t0) / beat) !== Math.floor((prev.t - t0) / beat)) brk = true;
      }
    }
    if (brk && cur.length) { groups.push(cur); cur = []; }
    cur.push(q); prev = q;
  });
  if (cur.length) groups.push(cur);
  const out = new Map();
  groups.forEach((g) => {
    if (g.length < 2) return;
    const ls = g.map(lev);
    g.forEach((q, i) => {
      const parts = [];
      for (let L = 1; L <= 4; L++) {
        if (ls[i] < L) break;
        const pIn = i > 0 && ls[i - 1] >= L, nIn = i < g.length - 1 && ls[i + 1] >= L;
        const v = L === 1 ? (i === 0 ? 'begin' : i === g.length - 1 ? 'end' : 'continue')
          : pIn && nIn ? 'continue' : pIn ? 'end' : nIn ? 'begin' : i === 0 ? 'forward hook' : 'backward hook';
        parts.push(`<beam number="${L}">${v}</beam>`);
      }
      out.set(q, parts.join(''));
    });
  });
  return out;
}
// octave signs (e.ott = 8va, 8vb, 15ma, 15mb at the first note, e.ottE at the last): [first, last, kind]. The notes keep their real pitch
export const OTT = { '8va': 12, '8vb': -12, '15ma': 24, '15mb': -24 };
export function ottPairs(list) { const out = []; let a = -1; (list || []).forEach((e, i) => { if (OTT[e.ott]) a = i; if (e.ottE && a >= 0) { out.push([a, i, list[a].ott]); a = -1; } }); return out; }
/** how much higher (halftones) the notes of a staff sound at that time than they are written */
export function ottAt(st, t) { for (const k of VKEY) { const l = st[k], P = ottPairs(l); if (!P.length) continue; const T = []; let x = 0; for (const e of l) { T.push(x); x += evLen(e); } for (const [a, b, kind] of P) if (t > T[a] - 0.5 && t < T[b] + evLen(l[b]) - 0.5) return OTT[kind]; } return 0; }
const ottXml = (k, on, staff) => `<direction placement="${k.endsWith('a') ? 'above' : 'below'}"><direction-type><octave-shift type="${on ? (k.endsWith('a') ? 'down' : 'up') : 'stop'}" size="${k.startsWith('15') ? 15 : 8}"/></direction-type>${staff}</direction>`;
// a file of ours: beams that were cut or joined by hand are found again where they differ from the usual ones
function ownBeams(sc) {
  const L = layout(sc), M = sc.meas || {}; let ts = [sc.beats, sc.beatType]; const times = L.mStart.map((_, m) => (ts = (M[m] && M[m].time) || ts)), on = (x) => /continue|end/.test(x || '');
  L.staves.forEach(({ s }, gi) => VKEY.forEach((k, v) => {
    const list = s[k], ps = list && L.pv[v] && L.pv[v][gi]; if (!ps || !ps.some((q) => q.e._b != null)) return;
    const tgs = tupGroups(list), bars = new Map(); for (const q of ps) { const m = L.measAt(q.t); (bars.get(m) || bars.set(m, []).get(m)).push(q); }
    for (const [m, l] of bars) { const plan = beamPlan(l, tgs, L.mStart[m], times[m]); for (const q of l) { if (q.e._b == null || !q.first) continue; const want = on(q.e._b), have = on((/number="1">(\w+)/.exec(plan.get(q) || '') || [])[1]); if (want !== have) q.e.bm = want ? 'join' : 'break'; } }
    for (const e of list) delete e._b;
  }));
}
// where the labels of the analysis go: under the note that begins there (or sounds there) in their staff
function anaPlaces(sc, L) {
  const at = new Map(), verse = {};
  for (const it of sc.ana.items) {
    let gi = it.gi;
    if (gi == null) { gi = L.staves.length - 1; while (gi > 0 && (L.staves[gi].s.clef === 'perc' || sc.parts[L.staves[gi].pi].ossia)) gi--; }
    if (!L.staves[gi]) continue;
    if (verse[gi] == null) { let v = 0; VKEY.forEach((k) => { let w = 0; (L.staves[gi].s[k] || []).forEach((e) => { for (let n = w + 1; n <= 6; n++) if (lyrOf(e, n)) w = n; }); v += w; }); verse[gi] = v + 1; }
    // the staff itself, else the one above it in the same part
    let hit = null;
    for (const g of [gi, gi - 1]) {
      if (hit || !L.staves[g] || L.staves[g].pi !== L.staves[gi].pi) continue;
      const all = L.pv.flatMap((pv) => (pv[g] || []).filter((q) => q.len > 0 && !q.e.rest && !q.e.gr && q.t <= it.t && q.t + q.len > it.t));
      hit = all.find((q) => q.t === it.t) || (g === gi ? all.sort((a, b) => b.t - a.t)[0] : null);
      if (hit && g !== gi && verse[g] == null) verse[g] = verse[gi];
    }
    if (!hit) { const nx = (L.pv[0][gi] || []).find((q) => q.t >= it.t && q.t < it.t + 96 && !q.e.rest && !q.e.gr && q.len); if (!nx) continue; hit = nx; }
    const old = at.get(hit), add = [it.txt, it.txt2];
    at.set(hit, old ? old.map((s, k) => (add[k] ? `${s} ${add[k]}` : s)) : add);
  }
  return { at, verse };
}
/** Strokes of a tremolo between this note and its neighbour, 0 if there is none (or one of the two is gone). */
export const pairOf = (list, i) => { const e = list[i], ok = (a, b) => a && b && a.trS && b.trE && !a.rest && !b.rest && !a.gr && !b.gr; return ok(e, list[i + 1]) ? e.trS : ok(list[i - 1], e) ? list[i - 1].trS : 0; };
export function toMusicXML(sc, opt = {}) {
  const L = layout(sc);
  const { staves, pieces, pieces2, nMeas, mStart, mLen, mTime, mKey } = L;
  const M = sc.meas || {};
  const A = (m) => M[m] || {};
  const color = opt.color || '#7468ff';
  const marks = new Map((opt.marks || []).map((m) => [`${m.gi}:${m.ei}:${m.v || 0}${m.ni != null ? ':' + m.ni : ''}`, m.color]));
  const colorOf = (gi, ei, v, ni) => {
    const mk = (ni != null && marks.get(`${gi}:${ei}:${v}:${ni}`)) || marks.get(`${gi}:${ei}:${v}`);
    if (mk) return mk;
    const s = opt.sel;
    if (s && s.gi === gi && (s.v || 0) === v && ei >= (s.a ?? s.ei) && ei <= (s.b ?? s.ei)) return color;
    return null;
  };
  const o = [], fnNo = new Map(sc.parts.some((p) => p.staves.some((s) => VKEY.some((k) => (s[k] || []).some((e) => e.fn)))) ? footNotes(sc, L).map((f) => [f.e, f.n]) : []);
  o.push('<?xml version="1.0" encoding="UTF-8"?>');
  o.push('<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 3.1 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">');
  o.push('<score-partwise version="3.1">');
  const inf = sc.info || {};
  if (sc.title || inf.opus) o.push(`<work>${inf.opus ? `<work-number>${esc(inf.opus)}</work-number>` : ''}<work-title>${esc(sc.title)}</work-title></work>`);
  if (sc.subtitle) o.push(`<movement-title>${esc(sc.subtitle)}</movement-title>`);
  o.push(`<identification>${sc.composer ? `<creator type="composer">${esc(sc.composer)}</creator>` : ''}${sc.lyricist ? `<creator type="lyricist">${esc(sc.lyricist)}</creator>` : ''}${inf.arranger ? `<creator type="arranger">${esc(inf.arranger)}</creator>` : ''}${sc.copyright ? `<rights>${esc(sc.copyright)}</rights>` : ''}<encoding><software>Cantoro</software><encoding-description>https://cantoro.de</encoding-description></encoding>${sc.verses || sc.info || sc.omr || sc.scan || sc.room ? `<miscellaneous>${sc.room ? `<miscellaneous-field name="room">${esc(sc.room)}</miscellaneous-field>` : ''}${sc.omr || sc.scan ? '<miscellaneous-field name="cantoro-read">1</miscellaneous-field>' : ''}${sc.verses ? `<miscellaneous-field name="verses">${esc(sc.verses)}</miscellaneous-field>` : ''}${Object.keys(sc.info ? inf : {}).filter((k) => !((k === 'opus' || k === 'arranger') && inf[k])).map((k) => `<miscellaneous-field name="info-${esc(k)}">${esc(inf[k])}</miscellaneous-field>`).join('')}</miscellaneous>` : ''}</identification>`);
  if (sc.page) o.push(`<defaults><scaling><millimeters>7</millimeters><tenths>40</tenths></scaling><page-layout><page-height>${Math.round((1200 * sc.page[1]) / sc.page[0])}</page-height><page-width>1200</page-width></page-layout></defaults>`);
  if (sc.subtitle) o.push(`<credit page="1"><credit-type>subtitle</credit-type><credit-words justify="center" valign="top">${esc(sc.subtitle)}</credit-words></credit>`);
  o.push('<part-list>');
  const percPart = sc.parts.map((p) => p.staves.every((s) => s.clef === 'perc'));
  // percussion: every drum is an "instrument" of the part with its MIDI number
  const drumXml = sc.parts.map((p, i) => {
    const ms = [...new Set(p.staves.filter((s) => s.clef === 'perc').flatMap((s) => VKEY.flatMap((k) => (s[k] || []).flatMap((e) => (e.rest ? [] : e.n.map((n) => n.m))))))].sort((a, b) => a - b);
    return ms.map((m) => `<score-instrument id="P${i + 1}-I${m}"><instrument-name>${esc(drumName(m))}</instrument-name></score-instrument>`).join('') + ms.map((m) => `<midi-instrument id="P${i + 1}-I${m}"><midi-channel>10</midi-channel><midi-unpitched>${m + 1}</midi-unpitched></midi-instrument>`).join('');
  });
  sc.parts.forEach((p, i) => o.push(`<score-part id="P${i + 1}"><part-name>${p.ossia ? OSSIA : esc(p.name)}</part-name>${p.abbr ? `<part-abbreviation>${esc(p.abbr)}</part-abbreviation>` : ''}${drumXml[i]}${opt.view ? '' : soundXml(p, i)}</score-part>`));
  o.push('</part-list>');
  // two voices with words of their own on one staff: the words of the lower one stand in a line below (name="v2:1" = verse 1 further down)
  const versesOf = (l) => { let n = 0; for (const e of l || []) for (let q = n + 1; q <= 6; q++) if (lyrOf(e, q)) n = q; return n; }, lowMem = new Map(), lowerBy = (x) => { let o = lowMem.get(x.s); if (!o) { let n = 0; lowMem.set(x.s, o = VKEY.map((k) => { const by = n; n += versesOf(x.s[k]); return by; })); } return o; };
  const lyricState = {}, sung = staves.map((x) => VKEY.some((k) => (x.s[k] || []).some((e) => e.lyr))); // over words there is no room for p, f and hairpins: they stand above the notes
  const ana = sc.ana && sc.ana.items ? anaPlaces(sc, L) : null;
  // opt.win: only these measures are needed (the editor draws a section of a long piece). The others are
  // written as empty bars – reading the file is most of the work, and measure numbers stay the same.
  const inWin = opt.win ? (m) => m >= opt.win.a - 2 && m <= opt.win.b + 2 : () => true;
  const force = new Map(); // slurs, hairpins, pedal reaching into the section from outside
  if (opt.win) staves.forEach((x) => VKEY.forEach((k) => {
    const list = x.s[k]; if (!list || !list.length) return;
    let t = 0; const open = {}; let first = -1, last = -1;
    const add = (i, f, val) => { if (i >= 0) force.set(list[i], { ...(force.get(list[i]) || {}), [f]: val }); };
    const PAIR = [['slS', 'slE'], ['hp', 'hpE'], ['ped', 'pedE']];
    list.forEach((e, i) => {
      const drawn = inWin(L.measAt(t));
      if (drawn && first < 0) { first = i; PAIR.forEach(([s]) => { if (open[s]) add(i, s, open[s]); }); }
      if (!drawn && first >= 0 && last < 0) { last = i - 1; PAIR.forEach(([s, en]) => { if (open[s]) add(last, en, 1); }); }
      PAIR.forEach(([s, en]) => { if (e[en] && s !== 'slS') open[s] = null; if (s === 'slS' && e.slE) open[s] = null; if (e[s]) open[s] = e[s]; if (s !== 'slS' && e[en]) open[s] = null; });
      t += evLen(e);
    });
  }));
  const otts = new Map(); // octave signs: only complete pairs are written, one that is open would shift the rest of the piece
  staves.forEach((x) => VKEY.forEach((k) => {
    const list = x.s[k]; for (const [i, j, kind] of ottPairs(list)) {
      let a = i, b = j; if (opt.win) { let t = 0; a = b = -1; for (let n = 0; n <= j; n++) { if (n >= i && inWin(L.measAt(t))) { if (a < 0) a = n; b = n; } t += evLen(list[n]); } if (a < 0) continue; }
      otts.set(list[a], { ...(otts.get(list[a]) || {}), on: kind }); otts.set(list[b], { ...(otts.get(list[b]) || {}), off: kind });
    }
  }));
  const reps = repBars(sc); // bars drawn as "repeat the bar before"
  const has = (e, f) => e[f] || (force.size && force.has(e) && force.get(e)[f]);
  const freeTime = (len) => { const u = len % 48 === 0 ? 4 : len % 24 === 0 ? 8 : len % 12 === 0 ? 16 : len % 6 === 0 ? 32 : 64; return `<time print-object="no"><beats>${Math.max(1, Math.round((len * u) / 192))}</beats><beat-type>${u}</beat-type></time>`; };
  const timeXml = (t) => `<time><beats>${t[0]}</beats><beat-type>${t[1]}</beat-type></time>`;
  sc.parts.forEach((p, pi) => {
    o.push(`<part id="P${pi + 1}">`);
    const myStaves0 = staves.map((x, gi) => ({ ...x, gi })).filter((x) => x.pi === pi);
    const tabOn = p.tab && TAB_TUNINGS[p.tab] && myStaves0.length === 1;
    const myStaves = tabOn ? [myStaves0[0], { ...myStaves0[0], tab: true }] : myStaves0;
    if (opt.staffMap) myStaves.forEach((x) => opt.staffMap.push(x.tab ? -1 : x.gi));
    const tabs = tabOn ? tabPlan(VKEY.map((k) => myStaves0[0].s[k]), p.tab, myStaves0[0].s.clef) : null;
    const multi = myStaves.length > 1;
    const ks = partKeyShift(sc, pi), trx = isWritten(sc) && p.trans && p.trans.chr ? p.trans : null;
    const mEnd = opt.win ? Math.min(nMeas, opt.win.b + 4) : nMeas; // nothing after the section is needed
    let shown = false; const cut = (m) => opt.view && A(m).cad && A(m + 1).cad && A(m).cad + A(m + 1).cad === measLenOf(mTime[m][0], mTime[m][1]); // one bar in two parts still shows its metre
    for (let m = 0; m < mEnd; m++) {
      const a = A(m);
      const t0 = mStart[m], ml = mLen[m], t1 = t0 + ml;
      const F = percPart[pi] ? 0 : normKey(mKey[m] + ks); // drums have no key
      o.push(`<measure number="${measNo(L, m)}"${L.pickup && m === 0 ? ' implicit="yes"' : ''}>`);
      if (m > 0 && a.brk) o.push(a.brk === 'page' ? '<print new-page="yes"/>' : '<print new-system="yes"/>');
      if (m === 0) {
        o.push(`<attributes><divisions>${DIV}</divisions><key><fifths>${F}</fifths><mode>${sc.mode || 'major'}</mode></key>${a.cad && !cut(0) ? freeTime(a.cad) : timeXml(mTime[0])}`); shown = !a.cad || !!cut(0);
        if (multi) o.push(`<staves>${myStaves.length}</staves>`);
        myStaves.forEach((x, k) => { if (!x.tab) o.push(clefXml(x.s.clef, multi ? ` number="${k + 1}"` : '')); });
        myStaves.forEach((x, k) => { if (x.tab) o.push(tabDetails(p.tab, x.s.clef, ` number="${k + 1}"`)); });
        myStaves.forEach((x, k) => { if (x.s.one && !x.tab) o.push(`<staff-details${multi ? ` number="${k + 1}"` : ''}><staff-lines>1</staff-lines></staff-details>`); }); // a rhythm on one line
        if (trx) o.push(`<transpose><diatonic>${trx.dia}</diatonic><chromatic>${trx.chr}</chromatic></transpose>`);
        o.push('</attributes>');
      } else {
        const kc = mKey[m] !== mKey[m - 1] && !percPart[pi], tc = mTime[m] !== mTime[m - 1] && (mTime[m][0] !== mTime[m - 1][0] || mTime[m][1] !== mTime[m - 1][1]);
        const free = a.cad, back = !free && A(m - 1).cad; // after a free bar the metre goes on without a new sign
        if (kc || tc || free || back) o.push(`<attributes>${kc ? `<key><fifths>${F}</fifths></key>` : ''}${free ? (tc && cut(m) ? timeXml(mTime[m]) : freeTime(a.cad)) : tc || (back && !shown) ? timeXml(mTime[m]) : back ? timeXml(mTime[m]).replace('<time>', '<time print-object="no">') : ''}</attributes>`); if (!free) shown = true;
      }
      // left barline: repeat start / volta start
      const repS = a.bar === 'repS' || a.bar === 'repB' || A(m - 1).bar === 'repSE';
      const voltaStart = a.volta && A(m - 1).volta !== a.volta;
      if (repS || voltaStart) o.push(`<barline location="left">${repS ? '<bar-style>heavy-light</bar-style>' : ''}${voltaStart ? `<ending number="${esc(a.volta)}" type="start">${esc(a.volta)}.</ending>` : ''}${repS ? '<repeat direction="forward"/>' : ''}</barline>`);
      const st1 = multi ? '<staff>1</staff>' : '';
      if (pi === 0) {
        if (m === 0 || a.tempo) {
          const bpm = m === 0 ? sc.tempo : a.tempo;
          const words = m === 0 ? sc.tempoText : a.tempoText;
          if (m > 0 && a.rel) o.push(`<direction placement="above"><direction-type><words>${relText(a.rel)}</words></direction-type>${st1}<sound tempo="${bpm}"/></direction>`);
          else o.push(`<direction placement="above"><direction-type>${words ? `<words font-weight="bold">${esc(words)}</words></direction-type><direction-type>` : ''}<metronome><beat-unit>quarter</beat-unit><per-minute>${bpm}</per-minute></metronome></direction-type>${st1}${m === 0 && sc.swing ? `<sound tempo="${bpm}"><swing><first>${Math.round(sc.swing * 100)}</first><second>${Math.round((1 - sc.swing) * 100)}</second><swing-type>eighth</swing-type></swing></sound>` : `<sound tempo="${bpm}"/>`}</direction>`);
        }
        if (a.head) o.push(`<direction placement="above"><direction-type><words font-size="18" font-weight="bold" default-y="70">${esc(a.head)}</words></direction-type>${st1}</direction>`); // the name of a part of a large work
        if (a.reh) o.push(`<direction placement="above"><direction-type><rehearsal enclosure="square" font-weight="bold">${esc(a.reh)}</rehearsal></direction-type>${st1}</direction>`);
        if (a.nav === 'segno') o.push(`<direction placement="above"><direction-type><segno/></direction-type>${st1}<sound segno="1"/></direction>`);
        if (a.nav === 'coda') o.push(`<direction placement="above"><direction-type><coda/></direction-type>${st1}<sound coda="1"/></direction>`);
        if (a.nav === 'coda2') o.push(`<direction placement="above"><direction-type><coda/><coda/></direction-type>${st1}<sound coda="2"/></direction>`);
      }
      myStaves.forEach((x, k) => {
        const staffTag = multi ? `<staff>${k + 1}</staff>` : '';
        const vs = L.pv.map((pv) => pv[x.gi].filter((q) => q.t >= t0 && q.t < t1));
        const v1 = vs[0], silent = (p) => !opt.view && p.every((q) => q.e.rest && q.e.hid && !q.e.clef), more = vs.slice(1).some((p) => p.length && !silent(p));
        if (k > 0) o.push(`<backup><duration>${ml}</duration></backup>`);
        if (!inWin(m)) {
          vs.forEach((vx, v) => vx.forEach((q) => {
            if (q.first && q.e.clef && (q.t > 0 || v) && !x.tab) o.push(`<attributes>${clefXml(q.e.clef, multi ? ` number="${k + 1}"` : '')}</attributes>`);
            if (q.first && !q.e.rest && !q.e.gr) for (let vv = 1; vv <= 6; vv++) { const w = lyrOf(q.e, vv); if (w) lyricState[`${x.gi}:${v}:${vv}`] = /-$/.test(w); }
          }));
          o.push(`<note><rest measure="yes"/><duration>${ml}</duration><voice>${k * 4 + 1}</voice>${staffTag}</note>`);
          return;
        }
        if (reps.size) { const now = reps.has(x.gi + ':' + m), was = reps.has(x.gi + ':' + (m - 1)); if (now || was) o.push(`<attributes><measure-style${multi ? ` number="${k + 1}"` : ''}><measure-repeat type="${now ? 'start' : 'stop'}">${now ? 1 : ''}</measure-repeat></measure-style></attributes>`); }
        if (x.tab) {
          // tablature: the same notes with string and fret; tied-over notes and rests stay empty
          let firstV = true;
          vs.forEach((vx, sv) => {
            if (!vx.length && sv) return;
            const voiceNo = k * 4 + 1 + sv;
            if (!firstV) o.push(`<backup><duration>${ml}</duration></backup>`);
            firstV = false;
            const list = x.s[VKEY[sv]] || [];
            const tgs = tupGroups(list);
            let pos = t0;
            const fwd = (d) => { if (d > 0) o.push(`<forward><duration>${d}</duration><voice>${voiceNo}</voice>${staffTag}</forward>`); };
            vx.forEach((q) => {
              const e = q.e, prev = list[q.ei - 1];
              const fr = tabs.get(e);
              const tiedIn = !q.first || (prev && prev.tie && !prev.rest && !e.rest && e.n.every((n) => prev.n.some((pn) => pn.m === n.m)));
              if (e.gr || e.rest || tiedIn || !fr || !fr.some(Boolean)) { if (!e.gr) { fwd(q.t - pos); fwd(q.len); pos = q.t + q.len; } return; }
              fwd(q.t - pos);
              const cc = colorOf(q.gi, q.ei, sv);
              let first = true;
              e.n.forEach((nt, ni) => {
                const sf = fr[ni];
                if (!sf) return;
                const sp = spell(nt.m, F, nt.p || 0);
                const tg = tgs[q.ei];
                o.push(`<note${cc ? ` color="${cc}"` : ''}>${first ? '' : '<chord/>'}<pitch><step>${sp.step}</step>${sp.alter ? `<alter>${sp.alter}</alter>` : ''}<octave>${sp.oct}</octave></pitch><duration>${q.len}</duration><voice>${voiceNo}</voice><type>${e.tup ? DUR[e.d].type : TYPE_BY_DIV[DUR[q.d] ? DUR[q.d].div : 48] || 'quarter'}</type>${'<dot/>'.repeat(q.dots)}${e.tup ? `<time-modification><actual-notes>${tupRatio(e)[0]}</actual-notes><normal-notes>${tupRatio(e)[1]}</normal-notes></time-modification>` : ''}<stem>none</stem>${staffTag}<notations>${first && tg && tg.start ? '<tuplet type="start" bracket="no"/>' : ''}${first && tg && tg.stop ? '<tuplet type="stop"/>' : ''}<technical><string>${sf.s}</string><fret>${sf.f}</fret></technical></notations></note>`);
                first = false;
              });
              pos = q.t + q.len;
            });
            fwd(t1 - pos);
          });
          return;
        }
        const dynAt = sung[x.gi] ? 'above' : 'below';
        const emit = (ps, list, v, voiceNo, stem) => {
          let filled = 0;
          const tgs = tupGroups(list);
          const beams = beamPlan(ps, tgs, t0, mTime[m]);
          ps.forEach((q) => {
            const e = q.e;
            const cc = colorOf(q.gi, q.ei, v);
            const col = cc ? ` color="${cc}"` : '';
            if (q.first && e.clef && (q.t > 0 || v)) o.push(`<attributes>${clefXml(e.clef, multi ? ` number="${k + 1}"` : '')}</attributes>`);
            if (q.first && e.ch && KINDS[e.ch.k]) {
              if (opt.chordWords) o.push(`<direction placement="above"><direction-type><words font-weight="bold"${cc ? ` color="${cc}"` : ''}>${esc(chordLabel(e.ch, F, opt.chordWords))}</words></direction-type>${staffTag}</direction>`);
              else {
                const r = rootSpell(e.ch.r, F, e.ch.s);
                const K = KINDS[e.ch.k];
                let h = `<harmony print-frame="no"><root><root-step>${r.step}</root-step>${r.alter ? `<root-alter>${r.alter}</root-alter>` : ''}</root><kind text="${esc(K.txt)}">${K.xml}</kind>`;
                if (e.ch.b != null && e.ch.b !== e.ch.r) { const b = bassSpell(e.ch, F); h += `<bass><bass-step>${b.step}</bass-step>${b.alter ? `<bass-alter>${b.alter}</bass-alter>` : ''}</bass>`; }
                if (e.ch.k === 'add9' || e.ch.k === 'six9') h += '<degree><degree-value>9</degree-value><degree-alter>0</degree-alter><degree-type>add</degree-type></degree>';
                o.push(h + staffTag + '</harmony>');
              }
            }
            if (q.first && e.fb && !opt.chordWords) o.push(figXml(e.fb, evLen(e)));
            if (q.first && e.fn && fnNo.has(e)) o.push(`<direction placement="above"><direction-type><words>${supNo(fnNo.get(e))}</words></direction-type>${staffTag}</direction>`);
            if (q.first && e.txt) o.push(`<direction placement="${e.txtBelow ? 'below' : 'above'}"><direction-type><words font-style="italic">${esc(e.txt)}</words></direction-type>${staffTag}</direction>`);
            if (q.first && e.dyn) o.push(`<direction placement="${dynAt}"><direction-type><dynamics><${e.dyn}/></dynamics></direction-type>${staffTag}</direction>`);
            if (q.first && otts.has(e) && otts.get(e).on) o.push(ottXml(otts.get(e).on, true, staffTag));
            if (q.first && has(e, 'ped')) o.push(`<direction placement="below"><direction-type><pedal type="start" line="no"/></direction-type>${staffTag}</direction>`);
            if (q.first && has(e, 'hp')) o.push(`<direction placement="${dynAt}"><direction-type><wedge type="${has(e, 'hp') === 'dim' ? 'diminuendo' : 'crescendo'}" number="1"/></direction-type>${staffTag}</direction>`);
            const prev = list[q.ei - 1];
            const tieIn = q.first && prev && prev.tie && !prev.rest;
            const tg = tgs[q.ei];
            const tupStart = !!(tg && tg.start), tupStop = !!(tg && tg.stop);
            const notes = e.rest ? [null] : e.n;
            notes.forEach((nt, ni) => {
              const b = [];
              const nc = (nt ? colorOf(q.gi, q.ei, v, ni) : cc) || (nt && e.col) || '';
              b.push(`<note${e.rest && e.hid ? ' print-object="no"' : ''}${nc ? ` color="${nc}"` : ''}>`);
              if (e.gr) b.push(`<grace${e.gr === 'app' ? '' : ' slash="yes"'}/>`);
              else if (e.cue) b.push('<cue/>');
              if (ni > 0) b.push('<chord/>');
              if (!nt) b.push(q.len === ml && !opt.view && !a.cad && !(m === 0 && L.pickup) ? '<rest measure="yes"/>' : '<rest/>');
              else if (x.s.clef === 'perc') {
                const D = drumOf(nt.m), sp = x.s.one ? { step: 'B', oct: 4 } : D || spell(nt.m, 0, 0);
                b.push(`<unpitched><display-step>${sp.step}</display-step><display-octave>${sp.oct}</display-octave></unpitched>`);
              } else {
                const sp = spell(nt.m, F, nt.p || 0);
                b.push(`<pitch><step>${sp.step}</step>${sp.alter ? `<alter>${sp.alter}</alter>` : ''}<octave>${sp.oct}</octave></pitch>`);
              }
              if (!e.gr) b.push(`<duration>${q.len}</duration>`);
              const nxt = list[q.ei + 1];
              const tStop = nt && !e.gr && (!q.first || (tieIn && prev.n.some((pn) => pn.m === nt.m && !pn.nt)));
              const tStart = nt && !e.gr && (!q.last || (e.tie && !nt.nt && nxt && !nxt.rest && nxt.n.some((nn) => nn.m === nt.m)));
              if (tStop) b.push('<tie type="stop"/>');
              if (tStart) b.push('<tie type="start"/>');
              if (nt && x.s.clef === 'perc') b.push(`<instrument id="P${pi + 1}-I${nt.m}"/>`);
              if (q.first && ni === 0 && e.fn) b.push(`<footnote>${esc(e.fn)}</footnote>`);
              b.push(`<voice>${voiceNo}</voice>`);
              const t2 = nt && !opt.view && !e.tup && !e.gr && q.first && q.last && pairOf(list, q.ei); // tremolo between two notes: each is written with the length of both
              b.push(`<type${e.cue ? ' size="cue"' : ''}>${t2 ? { 384: 'breve', ...TYPE_BY_DIV }[2 * (DUR[q.d] ? DUR[q.d].div : 48)] || 'half' : e.tup || e.gr ? DUR[e.d].type : TYPE_BY_DIV[DUR[q.d] ? DUR[q.d].div : 48] || 'quarter'}</type>`);
              for (let i = 0; i < q.dots; i++) b.push('<dot/>');
              if (nt && nt.ca && q.first) { const al = spell(nt.m, F, nt.p || 0).alter; b.push(`<accidental cautionary="yes"${nt.ca === 'p' ? ' parentheses="yes"' : ''}>${ACC_XML[al] || 'natural'}</accidental>`); }
              if (t2) b.push('<time-modification><actual-notes>2</actual-notes><normal-notes>1</normal-notes></time-modification>');
              if (e.tup) { const r = tupRatio(e); b.push(`<time-modification><actual-notes>${r[0]}</actual-notes><normal-notes>${r[1]}</normal-notes></time-modification>`); }
              if (nt && e.sl === 'b') b.push('<stem>none</stem>');
              else if ((stem || e.st) && nt) b.push(`<stem>${e.st === 'u' ? 'up' : e.st === 'd' ? 'down' : stem}</stem>`); // e.st: turned by hand
              const hd = nt && x.s.one ? (nt.m === 39 ? 'x' : (drumOf(nt.m) || {}).head || 'normal') : nt && x.s.clef === 'perc' && drumOf(nt.m) ? drumOf(nt.m).head : (nt && e.hd) || 'normal';
              if ((nc || e.sl || nt && nt.gh || hd !== 'normal') && nt) b.push(`<notehead${nc ? ` color="${nc}"` : ''}${nt.gh ? ' parentheses="yes"' : ''}>${e.sl ? 'slash' : hd}</notehead>`);
              b.push(nt && e.xs && multi && myStaves[k + e.xs] && !myStaves[k + e.xs].tab ? `<staff>${k + 1 + e.xs}</staff>` : staffTag);
              if (beams && ni === 0 && beams.has(q)) b.push(beams.get(q));
              const nots = [];
              if (tStop) nots.push('<tied type="stop"/>');
              if (tStart) nots.push('<tied type="start"/>');
              if (ni === 0 && q.last && has(e, 'slE')) nots.push(`<slur type="stop" number="${v + 1}"/>`);
              if (ni === 0 && q.first && has(e, 'slS')) nots.push(`<slur type="start" number="${v + 1}"/>`);
              if (ni === 0 && q.first && prev && prev.gl && !prev.rest && !e.rest) nots.push(`<slide type="stop" number="${v + 5}"/>`);
              if (ni === 0 && q.last && e.gl && list[q.ei + 1] && !list[q.ei + 1].rest) nots.push(`<slide type="start" number="${v + 5}" line-type="${e.gl === 'w' ? 'wavy' : 'solid'}">gliss.</slide>`);
              if (ni === 0 && tupStart) nots.push(`<tuplet type="start" bracket="yes"${tupRatio(e)[0] === 3 ? '' : ' show-number="actual"'}/>`);
              if (ni === 0 && tupStop) nots.push('<tuplet type="stop"/>');
              const pr = nt && ni === 0 && pairOf(list, q.ei);
              if (pr) nots.push(`<ornaments><tremolo type="${opt.view ? 'single' : e.trS ? 'start' : 'stop'}">${pr}</tremolo></ornaments>`); // the engraver cannot draw beams between the notes: strokes on both stems
              else if (nt && ni === 0 && e.trem) nots.push(`<ornaments><tremolo type="single">${e.trem}</tremolo></ornaments>`);
              if (nt && e.art && e.art.includes('arpeggiate') && e.n.length > 1) nots.push(e.arD ? '<arpeggiate direction="down"/>' : '<arpeggiate/>');
              if (ni === 0 && q.first && !(e.art && e.art.length) && e.fing) nots.push(`<technical><fingering>${esc(e.fing)}</fingering></technical>`);
              if (ni === 0 && q.first && e.art && e.art.length) {
                const grp = (g) => e.art.filter((x) => ARTS[x] && ARTS[x][0] === g);
                const ar = grp('a'), orn = grp('o'), tec = grp('t').map((x) => `<${x}/>`);
                if (e.fing) tec.push(`<fingering>${esc(e.fing)}</fingering>`);
                if (ar.length) nots.push(`<articulations>${ar.map((x) => (x === 'strong-accent' ? '<strong-accent type="up"/>' : `<${x}/>`)).join('')}</articulations>`);
                if (orn.length) nots.push(`<ornaments>${orn.map((x) => `<${x}/>`).join('')}</ornaments>`);
                if (tec.length) nots.push(`<technical>${tec.join('')}</technical>`);
                if (e.art.includes('fermata')) nots.push('<fermata type="upright"/>');
              }
              if (nots.length) b.push(`<notations>${nots.join('')}</notations>`);
              if (ni === 0 && q.first && !e.rest && !e.gr) {
                for (let vv = 1; vv <= 6; vv++) {
                  let txt = lyrOf(e, vv);
                  if (!txt) continue;
                  const key = `${x.gi}:${v}:${vv}`;
                  const cont = lyricState[key];
                  const hy = /-$/.test(txt);
                  if (hy) txt = txt.slice(0, -1);
                  const ext = /_$/.test(txt);
                  if (ext) txt = txt.slice(0, -1);
                  const syl = cont ? (hy ? 'middle' : 'end') : (hy ? 'begin' : 'single');
                  lyricState[key] = hy;
                  const by = lowerBy(x)[v]; b.push(`<lyric number="${vv + by}"${by ? ` name="v${v + 1}:${by}"` : ''}><syllabic>${syl}</syllabic><text>${esc(txt)}</text>${ext ? '<extend/>' : ''}</lyric>`);
                }
              }
              // the drawing library knows no figured bass: shown as lines of their own under the words
              if (ni === 0 && q.first && e.fb && !e.rest && opt.chordWords) figRows(e.fb).forEach((tx, k) => b.push(`<lyric number="${7 + k}" name="fb"><syllabic>single</syllabic><text>${esc(tx)}</text></lyric>`));
              // analysis: its own line under the words
              if (ni === 0 && ana && ana.at.has(q)) ana.at.get(q).forEach((s, k) => { if (s) b.push(`<lyric number="${ana.verse[x.gi] + k}" name="analyse"><syllabic>single</syllabic><text>${esc(s)}</text></lyric>`); });
              b.push('</note>');
              o.push(b.join(''));
            });
            if (q.last && otts.has(e) && otts.get(e).off) o.push(ottXml(otts.get(e).off, false, staffTag));
            if (q.last && has(e, 'pedE')) o.push(`<direction placement="below"><direction-type><pedal type="stop" line="no"/></direction-type>${staffTag}</direction>`);
            if (q.last && has(e, 'hpE')) o.push(`<direction placement="${dynAt}"><direction-type><wedge type="stop" number="1"/></direction-type>${staffTag}</direction>`);
            filled = q.t + q.len - t0;
          });
          return filled;
        };
        if (!v1.length) o.push(`<note><rest measure="yes"/><duration>${ml}</duration><voice>${k * 4 + 1}</voice>${staffTag}</note>`);
        else {
          const filled = emit(v1, x.s.ev, 0, k * 4 + 1, more ? 'up' : null);
          if (filled < ml) decompose(ml - filled).forEach((r) => {
            o.push(`<note><rest/><duration>${r.len}</duration><voice>${k * 4 + 1}</voice><type>${DUR[r.d].type}</type>${'<dot/>'.repeat(r.dots)}${staffTag}</note>`);
          });
        }
        for (let sv = 1; sv < NV; sv++) {
          const vx = vs[sv];
          if (!vx.length || silent(vx)) continue;
          o.push(`<backup><duration>${ml}</duration></backup>`);
          const lead = vx[0].t - t0;
          if (lead > 0) o.push(`<forward><duration>${lead}</duration><voice>${k * 4 + 1 + sv}</voice>${staffTag}</forward>`);
          const filled = emit(vx, x.s[VKEY[sv]], sv, k * 4 + 1 + sv, sv % 2 ? 'down' : 'up');
          if (filled < ml) o.push(`<forward><duration>${ml - filled}</duration><voice>${k * 4 + 1 + sv}</voice>${staffTag}</forward>`);
        }
      });
      if (pi === 0) for (const nv of [a.toCoda && a.nav !== 'tocoda' && 'tocoda', a.toCoda2 && a.nav !== 'tocoda2' && 'tocoda2', a.nav]) if (nv && !NAV_START.has(nv)) {
        const two = /2$/.test(nv) ? Math.min(ml, a.toCoda || a.nav === 'tocoda' ? Math.max(48, ml / 2) : 48) : 0; // the second coda: OSMD knows only one, so these are plain words before the last beat
        o.push(`${two ? `<backup><duration>${two}</duration></backup>` : ''}<direction placement="above"><direction-type><words font-style="italic" font-weight="bold">${NAV_WORDS[nv]}</words></direction-type>${st1}${two ? `</direction><sound${NAV_SOUND[nv] || ''}/><forward><duration>${two}</duration></forward>` : `<sound${NAV_SOUND[nv] || ''}/></direction>`}`);
      }
      // right barline
      const last = m === nMeas - 1;
      const repE = a.bar === 'repE' || a.bar === 'repSE' || a.bar === 'repB';
      const style = BAR_STYLE[a.bar] || (last ? 'light-heavy' : null);
      const voltaEnd = a.volta && A(m + 1).volta !== a.volta;
      if (style || repE || voltaEnd) o.push(`<barline location="right">${style ? `<bar-style>${style}</bar-style>` : ''}${voltaEnd ? `<ending number="${esc(a.volta)}" type="${repE ? 'stop' : 'discontinue'}"/>` : ''}${repE ? '<repeat direction="backward"/>' : ''}</barline>`);
      o.push('</measure>');
    }
    o.push('</part>');
  });
  o.push('</score-partwise>');
  return o.join('\n');
}

// the sound of a staff in a file: <virtual-library>Cantoro</virtual-library>, the loudness 66.7 = normal, the place -90 … 90
const PROG = 'grand:0 epiano:4 harpsichord:6 glocken:9 vibes:11 marimba:12 xylophone:13 organ:19 accordion:21 guitar:24 bass:32 violin:40 viola:41 cello:42 contrabass:43 tremstrings:44 pizz:45 harp:46 timpani:47 strings:48 choir:52 ooh:53 trumpet:56 trombone:57 tuba:58 mutetrumpet:59 horn:60 altosax:65 tenorsax:66 oboe:68 englishhorn:69 bassoon:70 clarinet:71 piccolo:72 flute:73 recorder:74 synth:80'.split(' ').reduce((o, x) => { const [k, v] = x.split(':'); o[k] = +v; return o; }, {});
export const programOf = (id) => PROG[id] ?? null;
const hasSound = (s) => !!(s.snd || s.pan || (s.vol != null && s.vol !== 1));
function soundXml(p, i) {
  if (!p.staves.some(hasSound) || p.staves.some((s) => s.clef === 'perc')) return '';
  const id = (k) => `P${i + 1}-S${k + 1}`;
  return p.staves.map((s, k) => `<score-instrument id="${id(k)}"><instrument-name>${esc(p.name)}</instrument-name><virtual-instrument><virtual-library>Cantoro</virtual-library><virtual-name>${esc(s.snd || '')}</virtual-name></virtual-instrument></score-instrument>`).join('')
    + p.staves.map((s, k) => `<midi-instrument id="${id(k)}"><midi-program>${(programOf(s.snd) || 0) + 1}</midi-program><volume>${Math.round((s.vol ?? 1) * 66.7)}</volume><pan>${Math.round((s.pan || 0) * 90)}</pan></midi-instrument>`).join('');
}
/** [[{ snd, vol, pan }, … each staff], … each part] as written by Cantoro; null: nothing chosen */
export function soundsIn(xml) {
  const head = String(xml || '').slice(0, 400000).split('</part-list>')[0]; if (!head.includes('<virtual-library>Cantoro<')) return null;
  const get = (t, k) => { const m = new RegExp(`<${k}>([^<]*)</${k}>`).exec(t); return m ? m[1].trim() : ''; };
  return head.split('<score-part ').slice(1).map((q) => {
    const own = [...q.matchAll(/<score-instrument id="([^"]*)">([\s\S]*?)<\/score-instrument>/g)].filter((m) => get(m[2], 'virtual-library') === 'Cantoro');
    return own.map((m) => { const a = q.split(`<midi-instrument id="${m[1]}">`)[1], b = a ? a.split('</midi-instrument>')[0] : '', id = get(m[2], 'virtual-name'), num = (k, d) => { const v = parseFloat(get(b, k)); return Number.isFinite(v) ? v : d; }; return { ...(/^(sf:\w+:\d+|[a-z]+)$/.test(id) ? { snd: id } : {}), vol: Math.max(0, Math.min(1.5, Math.round((num('volume', 66.7) / 66.7) * 20) / 20)), pan: Math.max(-1, Math.min(1, Math.round((num('pan', 0) / 90) * 100) / 100)) }; });
  });
}

// ---------- MusicXML import (up to two voices per staff) ----------
const CLEF_OF = (sign, line, oc) => (sign === 'F' ? 'F' : sign === 'C' ? (line === '4' ? 'C4' : 'C3') : sign === 'percussion' ? 'perc' : oc === '-1' ? 'G8' : oc === '1' ? 'G8a' : 'G');
// a voice that is silent from t0 to t1: rests, in a further voice (B: the starts of the bars) unseen and bar by bar
function unseenRests(t0, t1, B) {
  const cut = B ? [t0, ...B.filter((t) => t > t0 + 1 && t < t1 - 1), t1] : [t0, t1];
  return cut.slice(1).flatMap((t, i) => decompose(t - cut[i]).map((p) => ({ d: p.d, dots: p.dots, rest: true, n: [], ...(B ? { hid: true } : {}) })));
}
// rests at the end of a staff are not stored; those that complete a tuplet stay
function popRests(ev) {
  while (ev.length && ev[ev.length - 1].rest) {
    const b = ev.length - 1;
    if (ev[b].tup) { const a = groupStart(ev, b); if (ev.slice(a).some((e) => !e.rest)) return; ev.splice(a); } else ev.pop();
  }
}
const relOf = (w) => { const m = /^(\S+)\s*=\s*(\S+)$/.exec(w); if (!m) return null; const f = (s) => Object.keys(REL_VAL).find((k) => REL_VAL[k][0] === s); const a = f(m[1]), b = f(m[2]); return a && b ? [a, b] : null; };
// voices that change the staff in the middle of a bar (no <backup> in between): home = the staff with most notes
function crossVoices(part) {
  const out = {};
  for (const me of part.querySelectorAll(':scope > measure')) {
    let run = [];
    const flush = () => {
      const by = {};
      let was = '1'; run.forEach((n) => { const v = was = (n.querySelector('voice') || {}).textContent || (n.querySelector('chord') && was) || '1'; (by[v] || (by[v] = [])).push([n, +((n.querySelector('staff') || {}).textContent || 1)]); });
      for (const [v, l] of Object.entries(by)) { const s = new Set(l.map((x) => x[1])); if (s.size > 1) { const o = out[v] || (out[v] = { run: new Set(), cnt: {}, c: true }); l.forEach(([n]) => o.run.add(n)); } if (out[v] || s.size > 1) out[v].c = true; }
      run = [];
    };
    for (const el of me.children) { if (el.tagName === 'backup') flush(); else if (el.tagName === 'note') run.push(el); }
    flush();
  }
  // the staff the voice belongs to: where its other bars are, otherwise the majority
  for (const v of Object.keys(out)) {
    const cnt = {};
    part.querySelectorAll('note').forEach((n) => { if (((n.querySelector('voice') || {}).textContent || '1') !== v) return; const s = +((n.querySelector('staff') || {}).textContent || 1); cnt[s] = (cnt[s] || 0) + (n.querySelector('rest') ? 3 : 1); });
    const byNo = Math.floor((+v - 1) / 4) + 1; if (cnt[byNo]) cnt[byNo] *= 1.5; // the usual numbering: 1–4 upper, 5–8 lower staff
    out[v].st = +Object.entries(cnt).sort((a, b) => b[1] - a[1])[0][0];
  }
  return out;
}
// rarer signs are read as the nearest one the editor writes
const dynOf = (s) => ({ pppp: 'ppp', ppppp: 'ppp', ffff: 'fff', fffff: 'fff', fz: 'sfz', sffz: 'sfz', rf: 'sf', rfz: 'sf', sfp: 'fp', sfpp: 'fp', pf: 'mf' }[s] || (/^(ppp|pp|p|mp|mf|f|ff|fff|sf|sfz|fp)$/.test(s) ? s : ''));
export function fromMusicXML(xml) {
  xml = fillRepeats(xml);
  const doc = xmlDoc(xml);
  if (doc.querySelector('parsererror')) throw new Error('MusicXML konnte nicht gelesen werden');
  const txt = (el, sel) => { const x = el && el.querySelector(sel); return x ? x.textContent.trim() : ''; };
  const sc = newScore('voice');
  sc.parts = [];
  sc.meas = {};
  const wt = txt(doc, 'work-title'), mt = txt(doc, 'movement-title');
  sc.title = wt || mt || 'Importiert';
  if (wt && mt && mt !== wt) sc.subtitle = mt;
  sc.composer = txt(doc, 'creator[type=composer]');
  const ly = txt(doc, 'creator[type=lyricist]'); if (ly) sc.lyricist = ly;
  const pw = +txt(doc, 'page-layout > page-width'), ph = +txt(doc, 'page-layout > page-height'); if (pw && ph) sc.page = [pw, ph];
  const rights = txt(doc, 'rights'); if (rights) sc.copyright = rights;
  const inf = {}, wn = txt(doc, 'work > work-number'), arr = txt(doc, 'creator[type=arranger]'); if (wn) inf.opus = wn; if (arr) inf.arranger = arr; doc.querySelectorAll('miscellaneous-field[name^="info-"]').forEach((x) => { const k = x.getAttribute('name').slice(5); if (/^[a-z]+$/.test(k)) inf[k] = x.textContent.trim(); }); if (Object.keys(inf).length) sc.info = inf;
  if (doc.querySelector('miscellaneous-field[name=cantoro-read]')) sc.omr = true;
  { const r = doc.querySelector('miscellaneous-field[name=room]'); if (r && ROOMS[r.textContent.trim()]) sc.room = r.textContent.trim(); }
  const vs = doc.querySelector('miscellaneous-field[name=verses]'); if (vs && vs.textContent.trim()) sc.verses = vs.textContent.trim();
  const names = {}, abbrs = {};
  const drumNo = {}; // instrument id -> drum number
  doc.querySelectorAll('score-part').forEach((sp) => { names[sp.id] = txt(sp, 'part-name'); const ab = txt(sp, 'part-abbreviation'); if (ab) abbrs[sp.id] = ab; sp.querySelectorAll('midi-instrument').forEach((mi) => { const u = +txt(mi, 'midi-unpitched'); if (u) drumNo[mi.getAttribute('id')] = u - 1; }); });
  const typeToDur = { whole: 'w', half: 'h', quarter: 'q', eighth: 'e', '16th': 's', '32nd': 't', '64th': 'x', breve: 'w' };
  const MA = (m) => sc.meas[m] || (sc.meas[m] = {}); let tempo0 = false;
  // drums and clapping have no key: the first voice with one tells it
  const allParts = [...doc.querySelectorAll('part')], drumOnly = (p) => { const c = [...p.querySelectorAll('clef > sign')]; return c.length > 0 && c.every((q) => q.textContent.trim() === 'percussion'); }, keyPart = allParts.find((p) => !drumOnly(p)) || allParts[0];
  let first = true, nMeasImported = 0, timeAt0 = false; const own = /^Cantoro$/i.test((txt(doc, 'software') || '').trim());
  doc.querySelectorAll('part').forEach((part) => {
    let divisions = 1, nStaves = 1;
    const staves = [];
    const crossHome = crossVoices(part); let cadHere = 0, chordV = '';
    const ensure = (k) => { while (staves.length < k) staves.push({ clef: 'G', ev: [] }); };
    const slotOf = {}, slotN = {}, tl = {}, lastEv = {}, lastAny = {}, pend = {};
    const track = (st, slot) => { const k = VKEY[slot] || 'v2'; return staves[st - 1][k] || (staves[st - 1][k] = []); };
    const starts = []; let mStart = 0, mi = 0, time = [4, 4], key = 0, volta = null, ptr = null, ptab = null;
    const tabSt = new Set(), otts = [], repOn = {}, repIn = [];
    part.querySelectorAll(':scope > measure').forEach((meas) => {
      let pos = 0, maxPos = 0;
      const toDiv = (d) => Math.round((d * DIV) / divisions);
      let figPend = '';
      const late = {}; // directions with an offset: they belong to a later place of the bar
      const arrive = (st, at) => { for (const x of (late[st] || []).filter((q) => !q.done && q.at <= at + 1)) { x.done = true; if (x.stop) { if (lastAny[st]) lastAny[st].hpE = true; } else Object.assign(pend[st] || (pend[st] = {}), x.P); } };
      for (const el of meas.children) {
        const tag = el.tagName;
        if (tag === 'attributes') {
          if (txt(el, 'divisions')) divisions = +txt(el, 'divisions');
          if (txt(el, 'staves')) nStaves = +txt(el, 'staves');
          ensure(nStaves);
          const tp = el.querySelector('transpose');
          if (tp && mi === 0) {
            const oc = +txt(tp, 'octave-change') || 0;
            ptr = { dia: (+txt(tp, 'diatonic') || 0) + 7 * oc, chr: (+txt(tp, 'chromatic') || 0) + 12 * oc };
            if (!ptr.chr) ptr = null;
          }
          if (txt(el, 'key > fifths')) {
            const f = normKey(+txt(el, 'key > fifths') - (ptr ? transKey(ptr) : 0));
            if (part === keyPart) { if (mi === 0) { sc.fifths = f; if (txt(el, 'key > mode')) sc.mode = txt(el, 'key > mode'); } else if (f !== key) MA(mi).key = f; }
            key = f;
          }
          if (txt(el, 'time > beats')) {
            const t = [parseInt(txt(el, 'time > beats'), 10) || 4, +txt(el, 'time > beat-type') || 4];
            if (el.querySelector('time').getAttribute('print-object') === 'no') { if (t[0] !== time[0] || t[1] !== time[1]) { cadHere = measLenOf(t[0], t[1]); if (first) MA(mi).cad = cadHere; } } else {
            if (first) { if (mi === 0) { sc.beats = t[0]; sc.beatType = t[1]; timeAt0 = true; } else if (t[0] !== time[0] || t[1] !== time[1]) MA(mi).time = t; }
            time = t; }
          }
          el.querySelectorAll('measure-style > measure-repeat').forEach((r) => { const k = +(r.parentNode.getAttribute('number') || 0); for (let s = k || 1; s <= (k || nStaves); s++) repOn[s] = r.getAttribute('type') !== 'stop' && (+r.textContent || 1) === 1; });
          el.querySelectorAll('clef').forEach((c) => {
            const k = +(c.getAttribute('number') || 1);
            if (txt(c, 'sign') === 'TAB') {
              tabSt.add(k);
              const sd = [...el.querySelectorAll('staff-details')].find((d) => +(d.getAttribute('number') || 1) === k);
              const nl = sd ? +txt(sd, 'staff-lines') || 6 : 6;
              const low = sd && sd.querySelector('staff-tuning[line="1"]');
              const lm = low ? (+txt(low, 'tuning-octave') + 1) * 12 + (STEP_PC[txt(low, 'tuning-step')] || 0) + (+txt(low, 'tuning-alter') || 0) : 40;
              ptab = nl >= 6 ? (lm % 12 === 2 ? 'dropd' : 'guitar') : nl === 5 ? 'bass5' : lm % 12 === 7 ? 'ukulele' : 'bass';
              return;
            }
            ensure(k);
            const cl = CLEF_OF(txt(c, 'sign'), txt(c, 'line'), txt(c, 'clef-octave-change'));
            if (mi === 0 && pos === 0) staves[k - 1].clef = cl;
            else (pend[k] || (pend[k] = {})).clef = cl;
            if (cl === 'perc' && [...el.querySelectorAll('staff-details')].some((d) => +(d.getAttribute('number') || 1) === k && txt(d, 'staff-lines') === '1')) staves[k - 1].one = true;
          });
          continue;
        }
        if (tag === 'backup') { pos -= +txt(el, 'duration') || 0; continue; }
        if (tag === 'forward') { pos += +txt(el, 'duration') || 0; maxPos = Math.max(maxPos, pos); continue; }
        if (tag === 'print') { if (first && mi > 0) { if (el.getAttribute('new-page') === 'yes') MA(mi).brk = 'page'; else if (el.getAttribute('new-system') === 'yes') MA(mi).brk = 'line'; } continue; }
        if (tag === 'barline') {
          if (!first) continue;
          const loc = el.getAttribute('location') || 'right';
          const style = txt(el, 'bar-style');
          const rep = el.querySelector('repeat');
          const end = el.querySelector('ending');
          if (end) {
            const ty = end.getAttribute('type');
            if (ty === 'start') volta = (end.getAttribute('number') || '1').replace(/\s/g, '');
            else if (volta) { MA(mi).volta = volta; volta = null; }
          }
          if (rep && rep.getAttribute('direction') === 'forward') MA(mi).bar = MA(mi).bar === 'repE' ? 'repSE' : 'repS';
          else if (rep && rep.getAttribute('direction') === 'backward') {
            MA(mi).bar = MA(mi).bar === 'repS' ? 'repB' : 'repE';
          } else if (loc === 'right' && style === 'light-light') MA(mi).bar = 'double';
          else if (loc === 'right' && style === 'light-heavy') MA(mi).bar = 'final';
          else if (loc === 'right' && style === 'dashed') MA(mi).bar = 'dashed';
          continue;
        }
        // a tempo inside a bar counts from the next bar line, here a bar has one tempo
        const setTempo = (t) => { if (mi === 0 && pos === 0) { sc.tempo = t; tempo0 = true; } else { const m = pos > 0 ? mi + 1 : mi; if (!MA(m).tempo || m === mi) MA(m).tempo = t; } };
        if (tag === 'sound' && first && el.getAttribute('tempo')) { setTempo(Math.round(tempoIn(el))); continue; }
        if (tag === 'direction') {
          const st = +(txt(el, 'staff') || 1);
          const off = toDiv(+txt(el, 'offset') || 0), shift = off > 2, P = shift ? {} : pend[st] || (pend[st] = {});
          if (shift) (late[st] || (late[st] = [])).push({ at: mStart + toDiv(pos) + off, P });
          const dy = el.querySelector('dynamics > *');
          if (dy) { const d = dynOf(dy.tagName === 'other-dynamics' ? dy.textContent.trim() : dy.tagName); if (d) P.dyn = d; }
          const wd = el.querySelector('wedge');
          if (wd) {
            const ty = wd.getAttribute('type');
            if (ty === 'crescendo' || ty === 'diminuendo') P.hp = ty === 'diminuendo' ? 'dim' : 'cresc';
            else if (ty === 'stop' && shift) late[st].push({ at: mStart + toDiv(pos) + off, stop: true });
            else if (ty === 'stop' && lastAny[st]) lastAny[st].hpE = true;
          }
          const os = el.querySelector('octave-shift'), oat = mStart + toDiv(pos) + off;
          if (os) { const ty = os.getAttribute('type'), kind = (os.getAttribute('size') === '15' ? '15m' : '8v') + (ty === 'up' ? 'b' : 'a'); if (ty === 'stop') { const o = otts.find((q) => q.st === st && q.b == null); if (o) o.b = oat; } else if (/^(up|down)$/.test(ty) && !/^2/.test(os.getAttribute('size'))) otts.push({ st, kind, a: oat, b: null }); }
          const pd = el.querySelector('pedal');
          if (pd) { const ty = pd.getAttribute('type'); if (ty === 'start') P.ped = true; else if (ty === 'stop' && lastAny[st]) lastAny[st].pedE = true; }
          const tempo = Math.round(tempoIn(el, sc.tempo));
          if (first && tempo) setTempo(tempo);
          const swg = first && mi === 0 && el.querySelector('swing > first');
          if (swg) { const f1 = +swg.textContent, f2 = +txt(el, 'swing > second'); if (f1 > f2 && f2 > 0) sc.swing = Math.round((f1 / (f1 + f2)) * 1000) / 1000; }
          if (first && el.querySelector('rehearsal')) MA(mi).reh = txt(el, 'rehearsal');
          if (first && el.querySelector('segno')) MA(mi).nav = 'segno';
          if (first && el.querySelector('coda')) MA(mi).nav = el.querySelectorAll('coda').length > 1 || el.querySelector('sound')?.getAttribute('coda') === '2' ? 'coda2' : 'coda';
          const words = [...el.querySelectorAll('words')].map((w) => w.textContent.trim()).filter(Boolean).join(' ');
          const big = el.querySelector('words'); // large bold print over the first note: the name of a part
          if (words && first && mi > 0 && pos === 0 && !tempo && big.getAttribute('font-weight') === 'bold' && parseFloat(big.getAttribute('font-size')) >= 15) { MA(mi).head = words; continue; }
          if (words) {
            const nav = navOfWords(words);
            if (nav && first) addNav(MA(mi), nav);
            else if (first && mi > 0 && tempo && relOf(words)) MA(mi).rel = relOf(words);
            else if (!nav && tempo && first) { if (mi === 0) sc.tempoText = words; else if (pos === 0) MA(mi).tempoText = words; else MA(mi + 1).tempoText = words; }
            else if (/^[⁰¹²³⁴-⁹]+$/.test(words)) { /* the figure of a footnote: its text stands at the note */ }
            else if (!nav) { if (first && mi === 0 && pos === 0 && !tempo0 && ofWords(words)) sc.tempo = ofWords(words); P.txt = words; if (el.getAttribute('placement') === 'below') P.txtBelow = true; }
          }
          continue;
        }
        if (tag === 'harmony') {
          const rs = txt(el, 'root-step');
          if (rs && STEP_PC[rs] != null) {
            const ra = +txt(el, 'root-alter') || 0;
            const kx = txt(el, 'kind') || 'major';
            const kt = (el.querySelector('kind') && el.querySelector('kind').getAttribute('text')) || '';
            const k = Object.keys(KINDS).find((id) => KINDS[id].xml === kx && KINDS[id].txt === kt) || Object.keys(KINDS).find((id) => KINDS[id].xml === kx) || (/minor/.test(kx) ? 'min' : /dominant/.test(kx) ? 'dom7' : 'maj');
            const ch = { r: (STEP_PC[rs] + ra + 12) % 12, k };
            if (ra) ch.s = ra;
            const bs = txt(el, 'bass-step');
            if (bs && STEP_PC[bs] != null) { const ba = +txt(el, 'bass-alter') || 0; ch.b = (STEP_PC[bs] + ba + 12) % 12; if (ba) ch.bs = ba; }
            const st = +(txt(el, 'staff') || 1);
            (pend[st] || (pend[st] = {})).ch = ch;
          }
          continue;
        }
        if (tag === 'figured-bass') { const f = figOf(el); if (f) figPend = figPend ? figPend + '-' + f : f; continue; }
        if (tag !== 'note') continue;
        const isChord = !!el.querySelector('chord');
        const gh = el.querySelector('notehead[parentheses=yes]') ? { gh: 1 } : {}, cau = () => { const ac = el.querySelector('accidental'); return ac && (ac.getAttribute('cautionary') === 'yes' || ac.getAttribute('parentheses') === 'yes') ? { ca: ac.getAttribute('parentheses') === 'yes' ? 'p' : 'c', ...gh } : gh; };
        const isGrace = !!el.querySelector('grace');
        const dur = isGrace ? 0 : +txt(el, 'duration') || 0;
        const st0 = +(txt(el, 'staff') || 1);
        ensure(st0);
        const v = txt(el, 'voice') || (isChord && chordV) || '1'; chordV = v; // some files name the voice only at the first note of a chord
        const st = crossHome[v] && crossHome[v].run.has(el) ? crossHome[v].st : st0; // a voice that crosses to the other staff
        const vk = st + ':' + v;
        if (slotOf[vk] == null) { const n = slotN[st] || 0; slotOf[vk] = n < NV ? n : -1; slotN[st] = n + 1; }
        const slot = slotOf[vk];
        const start = pos;
        if (!isChord) { pos += dur; maxPos = Math.max(maxPos, pos); }
        if (slot < 0 || tabSt.has(st)) continue;
        const pitchEl = el.querySelector('pitch') || el.querySelector('unpitched');
        let midi = null, alter = 0;
        if (pitchEl && pitchEl.tagName === 'pitch') { alter = +txt(pitchEl, 'alter') || 0; midi = (+txt(pitchEl, 'octave') + 1) * 12 + STEP_PC[txt(pitchEl, 'step')] + alter; }
        else if (pitchEl) {
          const ins = el.querySelector('instrument'), no = ins && drumNo[ins.getAttribute('id')], ds = txt(pitchEl, 'display-step') || 'B', oc = txt(pitchEl, 'display-octave') || '4';
          midi = no ? no : staves[st - 1].one ? 39 : drumFrom(ds, +oc, txt(el, 'notehead'));
          staves[st - 1].clef = 'perc';
        }
        const key2 = st + ':' + slot;
        const prevEv = lastEv[key2];
        const tieS = !!el.querySelector('tie[type=start]'), nt = tieS ? {} : { nt: true }; // nt: this note of a chord is not tied on, another one is
        const notations = (ev) => {
          if (el.querySelector('slur[type=start]')) ev.slS = true;
          if (el.querySelector('slur[type=stop]')) ev.slE = true;
          const fn = [...el.children].find((c) => c.tagName === 'footnote'); if (fn && fn.textContent.trim()) ev.fn = fn.textContent.trim();
          if (el.querySelector('arpeggiate[direction=down]')) ev.arD = true;
          if (el.querySelector('arpeggiate') && !(ev.art || []).includes('arpeggiate')) (ev.art || (ev.art = [])).push('arpeggiate');
          const gl = el.querySelector('glissando[type=start], slide[type=start]');
          if (gl) ev.gl = gl.getAttribute('line-type') === 'wavy' ? 'w' : true;
          const nh = el.querySelector('notehead'), hc = (nh && nh.getAttribute('color')) || el.getAttribute('color') || '';
          if (nh && HEADS.some((h) => h[0] === nh.textContent.trim()) && !el.querySelector('unpitched')) ev.hd = nh.textContent.trim();
          if (/^#[0-9a-f]{6}$/i.test(hc) && !/^#0[0-9a-f]0[0-9a-f]0[0-9a-f]$/i.test(hc)) ev.col = hc.toLowerCase();
          if (own && !ev.st && /^(up|down)$/.test(txt(el, 'stem') || '')) ev.st = txt(el, 'stem')[0];
          if (txt(el, 'notehead') === 'slash') ev.sl = txt(el, 'stem') === 'none' ? 'b' : true;
        };
        if (isChord && prevEv && midi != null && !prevEv.rest) { if (!prevEv.n.some((n) => n.m === midi)) prevEv.n.push({ m: midi, p: Math.max(-2, Math.min(2, Math.round(alter) || 0)), ...cau(), ...nt }); notations(prevEv); if (tieS) prevEv.tie = true; continue; }
        if (isChord) continue;
        const arr = track(st, slot);
        const absStart = mStart + toDiv(start);
        if (late[st]) arrive(st, absStart);
        if (!isGrace) {
          const have = tl[key2] || 0;
          if (absStart > have + 1) { unseenRests(have, absStart, slot > 0 ? starts : null).forEach((p) => arr.push(p)); tl[key2] = absStart; }
        }
        const len = toDiv(dur), unseen = !pitchEl && el.getAttribute('print-object') === 'no' ? { hid: true } : {};
        const tup = el.querySelector('time-modification');
        const tA = tup ? +txt(tup, 'actual-notes') : 0, tN = tup ? +txt(tup, 'normal-notes') : 0;
        const isTrip = !!tup && (TUP_NORMAL[tA] === tN || (tA === 3 && tN === 2));
        let d = typeToDur[txt(el, 'type')];
        let dots = Math.min(2, el.querySelectorAll('dot').length);
        const isRest = !pitchEl, trm = el.querySelector('tremolo'), two = trm && !isRest && !isGrace && /^(start|stop)$/.test(trm.getAttribute('type') || '');
        if (!isGrace && (!d || (two && !isTrip) || el.querySelector('rest[measure=yes]') || (tup && !isTrip) || (isRest && Math.abs(len - (isTrip ? (nomLen({ d, dots }) * tN) / tA : nomLen({ d, dots }))) >= 1))) {
          const parts = decompose(len || 48);
          if (isRest) {
            parts.forEach((pp) => arr.push({ d: pp.d, dots: pp.dots, rest: true, n: [], ...unseen }));
            tl[key2] = (tl[key2] || 0) + len;
            lastEv[key2] = null;
            continue;
          }
          d = parts[0].d; dots = parts[0].dots;
        }
        const ev = { d: d || 'e', dots, rest: isRest, n: isRest ? [] : [{ m: midi, p: Math.max(-2, Math.min(2, Math.round(alter) || 0)), ...cau(), ...nt }], ...unseen };
        if (el.querySelector('cue')) ev.cue = true;
        if (own && !isRest && !isGrace) { const bm = el.querySelector('beam[number="1"]'); ev._b = bm ? bm.textContent.trim() : ''; }
        if (two) { if (trm.getAttribute('type') === 'start') ev.trS = Math.max(1, Math.min(4, +trm.textContent || 3)); else ev.trE = true; }
        if (trm && !isRest && (trm.getAttribute('type') || 'single') === 'single' && +trm.textContent > 0) ev.trem = Math.min(4, +trm.textContent);
        if (st !== st0 && !isRest) ev.xs = st0 - st;
        if (isGrace) { ev.gr = el.querySelector('grace').getAttribute('slash') === 'yes' ? true : 'app'; ev.dots = 0; }
        if (isTrip) ev.tup = tA === 3 ? true : tA;
        if (tieS) ev.tie = true;
        const arts = [];
        Object.keys(ARTS).forEach((a) => { if (a !== 'arpeggiate' && a !== 'fermata' && el.querySelector(`articulations > ${a}, ornaments > ${a}, technical > ${a}`)) arts.push(a); });
        if (el.querySelector('fermata')) arts.push('fermata');
        if (arts.length) ev.art = arts;
        const fg = el.querySelector('technical > fingering');
        if (fg && fg.textContent.trim()) ev.fing = fg.textContent.trim();
        notations(ev);
        el.querySelectorAll('lyric').forEach((lyEl) => {
          if (/^(analyse|fb)$/.test(lyEl.getAttribute('name') || '')) return;
          const n = Math.max(1, Math.min(6, (parseInt(lyEl.getAttribute('number'), 10) || 1) - (+(/^v\d:(\d)$/.exec(lyEl.getAttribute('name') || '') || [0, 0])[1])));
          const s = txt(lyEl, 'syllabic');
          const t = [...lyEl.querySelectorAll('text')].map((x) => x.textContent).join('') + (s === 'begin' || s === 'middle' ? '-' : '') + (lyEl.querySelector('extend') && !(s === 'begin' || s === 'middle') ? '_' : '');
          if (!t.replace(/[-_]/g, '').trim()) return;
          if (n === 1) ev.lyr = t; else ev['ly' + n] = t;
        });
        const P = pend[st];
        if (P && !isGrace) {
          ['dyn', 'ch', 'hp', 'ped', 'txt', 'txtBelow', 'clef'].forEach((k) => { if (P[k] != null) { ev[k] = P[k]; delete P[k]; } });
        }
        if (figPend && !isGrace && !isRest) { ev.fb = figPend; figPend = ''; }
        arr.push(ev);
        lastEv[key2] = ev;
        if (!isGrace) { lastAny[st] = ev; tl[key2] = isTrip ? absStart + len : (tl[key2] || 0) + evLen(ev); }
      }
      Object.keys(late).forEach((k) => arrive(+k, Infinity));
      for (const s in repOn) if (repOn[s]) repIn.push([+s, mStart]);
      // pickup: a short first measure
      const actual = toDiv(maxPos);
      const nominal = cadHere || measLenOf(time[0], time[1]); cadHere = 0;
      if (mi === 0 && first && actual > 0 && actual < nominal) sc.pickup = actual;
      if (mi === 0 && first) { const n = parseInt(meas.getAttribute('number'), 10) - (sc.pickup ? 0 : 1); if (n > 0 && n < 5000) sc.no0 = n; }
      if (first && volta) MA(mi).volta = volta;
      mStart += mi === 0 && sc.pickup ? sc.pickup : nominal; starts.push(mStart);
      mi++;
    });
    // stems we write ourselves because two voices share the staff are not turned by hand
    if (own) staves.forEach((s) => { const more = VKEY.slice(1).some((k) => (s[k] || []).some((e) => !e.rest)); VKEY.forEach((k, i) => { if (i || more) (s[k] || []).forEach((e) => { if (e.st === (i % 2 ? 'd' : 'u')) delete e.st; }); }); });
    // older files of ours show rests of a second voice in bars where it does not sing at all
    if (/^Cantoro$/i.test((txt(doc, 'software') || '').trim())) staves.forEach((s) => VKEY.slice(1).forEach((k) => { const B = [0, ...starts]; let t = 0, m = 0; const bars = []; (s[k] || []).forEach((e) => { while (B[m + 1] <= t + 0.5) m++; (bars[m] || (bars[m] = [])).push(e); t += evLen(e); }); bars.forEach((l) => { if (l.every((e) => e.rest)) l.forEach((e) => { e.hid = true; }); }); }));
    for (const o of otts) if (staves[o.st - 1]) for (const k of VKEY) { // the octave sign goes to the first and last note under it
      let t = 0, a = null, b = null; for (const e of staves[o.st - 1][k] || []) { if (!e.rest && !e.gr && t > o.a - 1 && (o.b == null || t < o.b - 1)) { if (!a) a = e; b = e; } t += evLen(e); }
      if (a) { a.ott = o.kind; b.ottE = true; break; }
    }
    for (const [st, at] of repIn) { let t = 0; for (const e of (staves[st - 1] || {}).ev || []) { if (Math.abs(t - at) < 1) { e.rp = true; break; } t += evLen(e); } }
    // drop trailing rests, empty second voices
    staves.forEach((s) => {
      for (const k of VKEY) (s[k] || []).forEach((e, i, a) => { let j = i + 1; while (a[j] && a[j].gr) j++; const nx = e.tie && a[j]; e.n.forEach((n) => { if (n.nt && !(nx && nx.n.some((q) => q.m === n.m))) delete n.nt; }); });
      popRests(s.ev);
      for (const k of VKEY.slice(1)) if (s[k]) { popRests(s[k]); if (!s[k].some((e) => !e.rest)) delete s[k]; }
    });
    [...tabSt].sort((a, b) => b - a).forEach((k) => staves.splice(k - 1, 1));
    const isOssia = names[part.id] === OSSIA || /^ossia$/i.test(names[part.id] || '');
    sc.parts.push({ name: isOssia ? 'Ossia' : names[part.id] || `Stimme ${sc.parts.length + 1}`, ...(isOssia ? { ossia: true } : abbrs[part.id] ? { abbr: abbrs[part.id] } : {}), staves, ...(ptr ? { trans: ptr } : {}), ...(ptab && staves.length === 1 ? { tab: ptab } : {}) });
    if (first) nMeasImported = mi;
    first = false;
  });
  const snds = soundsIn(xml); if (snds) sc.parts.forEach((p, i) => p.staves.forEach((s, k) => { const q = (snds[i] || [])[k]; if (!q) return; if (q.snd) s.snd = q.snd; if (q.vol !== 1) s.vol = q.vol; if (q.pan) s.pan = q.pan; }));
  const lastM = Math.max(-1, ...Object.keys(sc.meas).map(Number));
  if (lastM >= 0 && sc.meas[lastM].bar === 'final' && lastM === nMeasImported - 1) delete sc.meas[lastM].bar;
  Object.keys(sc.meas).forEach((k) => { if (!Object.keys(sc.meas[k]).length) delete sc.meas[k]; });
  if (!sc.parts.length) throw new Error('Keine Stimmen gefunden');
  // a free first bar (split, cadenza): the metre stands at the bar after it
  if (sc.meas[0] && sc.meas[0].cad && !timeAt0) { const k = Object.keys(sc.meas).map(Number).sort((a, b) => a - b).find((i) => sc.meas[i].time); if (k) { [sc.beats, sc.beatType] = sc.meas[k].time; delete sc.meas[k].time; if (!Object.keys(sc.meas[k]).length) delete sc.meas[k]; } }
  if (own) ownBeams(sc);
  // empty bars at the end belong to the piece
  { const L = layout(sc), st = sc.parts[0].staves[0];
    if (L.nMeas < nMeasImported) {
      let T = 1, MS = measures(sc, 1); while (MS.n < nMeasImported) MS = measures(sc, T *= 2);
      let t = st.ev.reduce((a, e) => a + evLen(e), 0);
      for (let m = 0; m < nMeasImported; m++) { const end = MS.starts[m] + MS.lens[m]; if (end > t) { st.ev.push(...decompose(end - t).map((p) => ({ d: p.d, dots: p.dots, rest: true, n: [] }))); t = end; } }
    } }
  // lines of a printed edition: kept, but not forced on every screen
  if (Object.values(sc.meas).some((a) => a && a.brk) && !/Cantoro/.test(txt(doc, 'encoding software'))) sc.flow = true;
  return sc;
}

// ---------- editor controller ----------
// diatonic shift by scale steps, using the key signature
export function diatonicShift(m, steps, fifths) {
  const sp = spell(m, fifths, 0);
  const idx = sp.oct * 7 + STEPS.indexOf(sp.step) + steps;
  const step = STEPS[((idx % 7) + 7) % 7];
  const oct = Math.floor(idx / 7);
  return (oct + 1) * 12 + STEP_PC[step] + keyAlter(fifths)[step];
}
const PRE_COLOR = '#9aa0b8';
const SING_LAT = 0.09; // pitch tracker latency (s)

// ---------- editor controller ----------
const WHOLE_MS = 2200; // longest drawing of a whole piece
export class Editor {
  constructor({ container, engine, hooks }) {
    this.el = container; this.watchScroll();
    this.engine = engine;
    this.hooks = hooks; // toast, mark(midi, on), naming(), onChange(), onPre(), chordTones(ch)
    this.sc = null;
    this.staff = 0; // global staff index for input
    this.voice = 0; // 0 = voice 1 (stems up when two voices), 1 = voice 2
    this.verse = 1; // lyric verse being edited
    this.storeKey = 'cantoro-editor';
    this.view = { mode: 'page', mpl: 0 };
    // big pieces: only a section of measures around the work is drawn (drawing a whole choir
    // piece takes seconds on a tablet). win = { a, b } measure indices or null = whole piece
    this.win = null; this.winAll = false; this.winFocus = -1;
    this.sel = -1; // selected event index in current staff (-1 = before first)
    this.anchor = null; // range selection: other end (index) or null
    // free multi-selection (Ctrl+click, lasso, pen): [{gi, v, ei, ni?}] – ni = a single note of a chord
    this.msel = [];
    this.multiMode = false; // taps add to / remove from the selection (touch)
    this.cur = { d: 'q', dots: 0, tup: false };
    this.chordMode = false;
    this.undoStack = []; this.redoStack = [];
    this.osmd = null; this.dirty = false; this.rendering = false;
    this.zoom = Math.min(screen.width, screen.height) < 600 ? 0.75 : 1;
    this.lastInsert = 0;
    this.rec = null;
    this.play = null;
    this.pre = null; // pre-entry: { ev: [...], src, chord: bool } shown grey after the selection
    // stylus (S Pen & co.): tap on the staff = note at that pitch, side button / eraser = delete,
    // fingers only scroll and zoom while a pen is in use (palm rejection)
    this.pen = { active: false, tool: 'note', fingerScroll: true };
    this.marks = []; // [{gi, ei, color}] e.g. part-writing issues
    this.playChords = false;
    this.held = new Set();
    this.metro = false; // click during playback
    this.solo = null; // play only this staff
    try { const c = JSON.parse(localStorage.getItem('cantoro-clip') || 'null'); this.clip = Array.isArray(c) ? [{ dg: 0, v: 0, ev: c }] : (c && c.rows) || null; } catch (e) { this.clip = null; }
    this.load();
    this.bindPointer();
  }

  // ----- model helpers -----
  get staves() { return this.sc.parts.flatMap((p) => p.staves); }
  get st() { return this.staves[this.staff]; }
  get ev() { return this.list(this.staff, this.voice); }
  list(gi, v = 0) { const s = this.staves[gi]; if (!s) return []; if (!v) return s.ev; const k = VKEY[v] || 'v2'; return s[k] || (s[k] = []); }
  selEv() { return this.ev[this.sel] || null; }
  range() {
    if (this.sel < 0 || !this.selEv()) return null;
    if (this.anchor == null || !this.ev[this.anchor]) return [this.sel, this.sel];
    return [Math.min(this.anchor, this.sel), Math.max(this.anchor, this.sel)];
  }
  targets() {
    if (this.msel.length) { const out = []; for (const s of this.msel) { const e = this.list(s.gi, s.v)[s.ei]; if (e && !out.includes(e)) out.push(e); } return out; }
    const r = this.range(); return r ? this.ev.slice(r[0], r[1] + 1) : [];
  }
  get isRange() { const r = this.range(); return !!r && r[1] > r[0]; }
  // ----- multi-selection -----
  // what is selected, item by item: the free selection or the range in the current staff
  selItems() {
    if (this.msel.length) return this.msel;
    const r = this.range();
    if (!r) return [];
    const out = [];
    for (let i = r[0]; i <= r[1]; i++) out.push({ gi: this.staff, v: this.voice, ei: i });
    return out;
  }
  // selected noteheads: [{e, n, s}] (a chord note selected alone gives only that note)
  targetNotes() {
    const out = [], seen = new Set();
    for (const s of this.selItems()) {
      const e = this.list(s.gi, s.v)[s.ei];
      if (!e || e.rest) continue;
      for (const n of s.ni != null ? [e.n[s.ni]].filter(Boolean) : e.n) if (!seen.has(n)) { seen.add(n); out.push({ e, n, s }); }
    }
    return out;
  }
  // after pitch changes: keep chords sorted (and free of doubled notes), keep single-note selections on their note
  // a single tone of a chord that is moved onto another one jumps over it instead of melting into it
  apart(tn, dir, move) {
    for (const { e, n, s } of tn) if (s.ni != null && dir) for (let i = 0; i < 40 && e.n.some((q) => q !== n && q.m === n.m); i++) { const m = move(n.m, Math.sign(dir)); if (m === n.m) break; n.m = m; }
  }
  // a bar that was worked on as a draft (js/takt.js) goes back into the piece
  replaceBar(D) {
    const ev = this.list(D.gi, D.v); if (JSON.stringify(ev.slice(D.a, D.z)) !== D.old) return false;
    if ((D.wipe || []).some((w) => JSON.stringify(this.list(w.gi, w.v).slice(w.a, w.z)) !== w.old)) return false;
    this.snapshot(); for (const w of D.wipe || []) this.list(w.gi, w.v).splice(w.a, w.z - w.a, ...blank(w));
    ev.splice(D.a, D.z - D.a, ...JSON.parse(JSON.stringify(padded(D)))); if (ev[D.a - 1]) fixTie(ev, D.a - 1); fixTie(ev, D.a + D.ev.length - 1); fixSlurs(ev);
    this.staff = D.gi; this.voice = D.v; this.anchor = null; this.msel = []; this.sel = D.a + D.i; this.selByUser = true; if (D.ni != null) this.msel = [{ gi: D.gi, v: D.v, ei: this.sel, ni: D.ni }];
    if (D.oth && D.oth.length && D.ev.every((e) => e.rest)) { const r = dropVoice(this.sc, D.gi, D.v, D.m); if (r) { this.voice = r.v; this.sel = r.ei; } } // nothing left of this voice
    this.changed(); return true;
  }
  // read as two voices, but nothing in the bar sounds together: it becomes one voice before notes are moved. true: done
  oneVoice() { if (!this.besides()) return false; const D = joined(this.sc, this.staff, this.voice, this.sel); return !!(D && D.clean && this.replaceBar(D)); }
  // how many voices have notes in the bar at the cursor, besides the selected one
  besides() { const L = layout(this.sc), q = (L.pv[this.voice][this.staff] || []).find((z) => z.ei === this.sel); return q ? beside(L, this.staff, this.voice, L.measAt(q.t + 0.01)).length : 0; }
  // the selected voice out of the bar at the cursor
  dropBarVoice() {
    const L = layout(this.sc), q = (L.pv[this.voice][this.staff] || []).find((z) => z.ei === this.sel); if (!q) return false; const gi = this.staff; this.snapshot(); const r = dropVoice(this.sc, gi, this.voice, L.measAt(q.t + 0.01)); if (!r) { this.undoStack.pop(); return false; }
    this.staff = gi; this.voice = r.v; this.sel = r.ei; this.anchor = null; this.msel = []; this.selByUser = true; [0, 1, 2, 3].forEach((v) => { const l = this.list(gi, v); if (l && l.length) { l.forEach((e, i) => { if (e.tie) fixTie(l, i); }); fixSlurs(l); } }); this.changed(); return true;
  }
  refreshNotes(tn) {
    new Set(tn.map((x) => x.e)).forEach((e) => {
      e.n.sort((a, b) => a.m - b.m);
      e.n = e.n.filter((n, i) => !i || n.m !== e.n[i - 1].m);
    });
    for (const x of tn) if (x.s.ni != null) x.s.ni = x.e.n.indexOf(x.n);
  }
  get selCount() { return this.msel.length ? this.msel.length : this.range() ? this.range()[1] - this.range()[0] + 1 : 0; }
  validateMulti() {
    this.msel = this.msel.filter((s) => { const e = this.list(s.gi, s.v)[s.ei]; return e && (s.ni == null || (!e.rest && s.ni >= 0 && s.ni < e.n.length)); });
  }
  clearMulti(redraw = false) { if (!this.msel.length) return; this.msel = []; if (redraw) { this.render(); this.notify(); } }
  setMulti(items, { add = false } = {}) {
    const key = (s) => `${s.gi}:${s.v}:${s.ei}:${s.ni ?? ''}`;
    const m = new Map((add ? this.msel : []).map((s) => [key(s), s]));
    for (const s of items) {
      // a whole event replaces single notes of it and the other way round
      if (s.ni == null) for (const k of [...m.keys()]) { const o = m.get(k); if (o.gi === s.gi && o.v === s.v && o.ei === s.ei) m.delete(k); }
      else if (m.has(key({ ...s, ni: null }))) continue;
      m.set(key(s), { gi: s.gi, v: s.v, ei: s.ei, ...(s.ni != null ? { ni: s.ni } : {}) });
    }
    this.msel = [...m.values()].sort((a, b) => a.gi - b.gi || a.v - b.v || a.ei - b.ei || (a.ni ?? -1) - (b.ni ?? -1));
    const last = this.msel[this.msel.length - 1];
    if (last) { this.staff = last.gi; this.voice = last.v; this.sel = last.ei; }
    this.anchor = null; this.selByUser = true;
    this.render(); this.notify();
    this.hooks.onPre && this.hooks.onPre();
  }
  // Ctrl+click / multi mode: add or remove an event
  toggleMulti(h) {
    let items = this.msel.length ? this.msel.slice() : this.selByUser && this.sel >= 0 && this.selEv() ? this.selItems().slice() : [];
    const has = items.some((s) => s.gi === h.gi && s.v === h.v && s.ei === h.ei && (h.ni == null || s.ni == null || s.ni === h.ni));
    if (has) items = items.filter((s) => !(s.gi === h.gi && s.v === h.v && s.ei === h.ei && (h.ni == null || s.ni == null || s.ni === h.ni)));
    else items.push({ gi: h.gi, v: h.v, ei: h.ei, ...(h.ni != null ? { ni: h.ni } : {}) });
    if (!items.length) { this.msel = []; this.render(); this.notify(); return; }
    this.setMulti(items);
    if (!has) { const e = this.list(h.gi, h.v)[h.ei]; if (e && !e.rest) this.audition(h.ni != null && e.n[h.ni] ? [e.n[h.ni].m] : e.n.map((n) => n.m), 0.3); }
  }
  inMulti(h) { return !!h && this.msel.some((s) => s.gi === h.gi && s.v === h.v && s.ei === h.ei); }
  // event index of a drawn item, exact (null for rests the layout only adds to fill a bar)
  exactEi(it) {
    const pc = this.lay.pv[it.v || 0][it.gi];
    if (!pc) return null;
    const q = (it.g && pc.find((x) => x.len === 0 && x.t === it.t)) || pc.find((x) => it.t >= x.t && it.t < x.t + x.len);
    return q ? q.ei : null;
  }
  // which note of its chord a drawn notehead is (noteheads ordered by height = pitch order)
  niOf(it, all, ei) {
    const e = this.list(it.gi, it.v)[ei];
    if (!e || e.rest || e.n.length < 2) return null;
    const sib = all.filter((o) => o.gi === it.gi && o.v === it.v && o.t === it.t && o.g === it.g).sort((a, b) => b.y - a.y);
    if (sib.length !== e.n.length) return null;
    const order = e.n.map((_, i) => i).sort((i, j) => (this.isPerc(it.gi) ? drumHeight(e.n[i].m) - drumHeight(e.n[j].m) || i - j : e.n[i].m - e.n[j].m));
    return order[sib.indexOf(it)] ?? null;
  }
  // lasso / box selection in screen coordinates
  lassoSelect(x0, y0, x1, y1, add = false) {
    const a = this.toUnits(Math.min(x0, x1), Math.min(y0, y1)), b = this.toUnits(Math.max(x0, x1), Math.max(y0, y1));
    if (!a || !b || !this.lay) return 0;
    const all = this.noteItems();
    const inside = all.filter((it) => !it.g && it.x >= a.x - 0.4 && it.x <= b.x + 0.4 && it.y >= a.y - 0.4 && it.y <= b.y + 0.4);
    const items = [], done = new Set();
    for (const it of inside) {
      const ei = this.exactEi(it);
      if (ei == null) continue;
      const k = `${it.gi}:${it.v}:${it.t}`;
      const col = all.filter((o) => o.gi === it.gi && o.v === it.v && o.t === it.t && !o.g);
      const colIn = inside.filter((o) => o.gi === it.gi && o.v === it.v && o.t === it.t);
      if (colIn.length >= col.length) { if (!done.has(k)) { done.add(k); items.push({ gi: it.gi, v: it.v, ei }); } }
      else { const ni = this.niOf(it, all, ei); items.push({ gi: it.gi, v: it.v, ei, ...(ni != null ? { ni } : {}) }); }
    }
    if (!items.length) { if (!add) this.clearMulti(true); return 0; }
    this.setMulti(items, { add });
    return items.length;
  }
  // keep the selected chords' top / bottom note only (or the other notes)
  filterSel(which) {
    const items = [];
    for (const s of this.selItems()) {
      const e = this.list(s.gi, s.v)[s.ei];
      if (!e || e.rest) continue;
      if (e.n.length < 2) { if (which !== 'inner') items.push({ gi: s.gi, v: s.v, ei: s.ei }); continue; }
      const order = e.n.map((_, i) => i).sort((i, j) => e.n[i].m - e.n[j].m);
      const pick = which === 'top' ? [order[order.length - 1]] : which === 'bottom' ? [order[0]] : order.slice(1, -1);
      pick.forEach((ni) => items.push({ gi: s.gi, v: s.v, ei: s.ei, ni }));
    }
    if (!items.length) { this.hooks.toast && this.hooks.toast('Keine passenden Noten in der Auswahl'); return; }
    this.setMulti(items);
  }
  // every note of the same pitch (whole score) – or the same pitch class with octaves
  selectSamePitch(octaves = false) {
    const tn = this.targetNotes();
    if (!tn.length) { this.hooks.toast && this.hooks.toast('Erst eine Note auswählen'); return; }
    const ms = new Set(tn.map((x) => (octaves ? x.n.m % 12 : x.n.m)));
    const items = [];
    this.staves.forEach((st, gi) => [0, 1, 2, 3].forEach((v) => {
      if (v && !st[VKEY[v]]) return;
      this.list(gi, v).forEach((e, ei) => {
        if (e.rest) return;
        const hit = e.n.map((n, ni) => (ms.has(octaves ? n.m % 12 : n.m) ? ni : -1)).filter((i) => i >= 0);
        if (!hit.length) return;
        if (hit.length === e.n.length) items.push({ gi, v, ei });
        else hit.forEach((ni) => items.push({ gi, v, ei, ni }));
      });
    }));
    this.setMulti(items);
  }
  // all events of the measure(s) at the selection, in every staff
  selectMeasureAll() {
    const { L } = this.measHere();
    const ms = new Set();
    for (const s of this.selItems().length ? this.selItems() : [{ gi: this.staff, v: this.voice, ei: Math.max(0, this.sel) }]) {
      const pc = L.pv[s.v || 0][s.gi] || [];
      const q = pc.find((x) => x.ei === s.ei);
      if (q) ms.add(L.measAt(q.t));
    }
    if (!ms.size) ms.add(this.measHere().m);
    const items = [];
    this.staves.forEach((st, gi) => [0, 1, 2, 3].forEach((v) => {
      const pc = L.pv[v || 0][gi] || [];
      const seen = new Set();
      for (const q of pc) if (ms.has(L.measAt(q.t)) && !seen.has(q.ei)) { seen.add(q.ei); items.push({ gi, v, ei: q.ei }); }
    }));
    this.setMulti(items);
  }
  // durations ×2 / ÷2 (augmentation / diminution)
  scaleDur(dir) {
    const ts = this.targets();
    if (!ts.length) return;
    const x0 = crossingTuplets(this.sc);
    this.snapshot();
    let clipped = false;
    this.refit(ts, (e) => {
      const i = DURS.findIndex((d) => d.id === e.d) - dir;
      if (i < 0 || i >= DURS.length || nomLen({ ...e, d: DURS[i].id }) % 3) { clipped = true; return; }
      e.d = DURS[i].id;
    });
    this.commit(x0);
    if (clipped && this.hooks.toast) this.hooks.toast('Manche Werte waren schon am Ende der Skala');
  }
  // retrograde: the selected events in reverse order (per staff / voice)
  retrograde() {
    const groups = new Map();
    for (const s of this.selItems()) { const k = s.gi + ':' + s.v; if (!groups.has(k)) groups.set(k, new Set()); groups.get(k).add(s.ei); }
    if (![...groups.values()].some((g) => g.size > 1)) { this.hooks.toast && this.hooks.toast('Mindestens zwei Noten auswählen'); return; }
    this.snapshot();
    for (const [k, g] of groups) {
      const [gi, v] = k.split(':').map(Number);
      const list = this.list(gi, v), idx = [...g].sort((a, b) => a - b), objs = idx.map((i) => list[i]);
      idx.forEach((i, j) => { list[i] = objs[objs.length - 1 - j]; });
    }
    this.msel = this.msel.map((s) => ({ gi: s.gi, v: s.v, ei: s.ei }));
    this.changed();
  }
  // inversion: mirror the selected notes (diatonically) around the first one
  invertSel() {
    const tn = this.targetNotes();
    if (tn.length < 2) { this.hooks.toast && this.hooks.toast('Mindestens zwei Noten auswählen'); return; }
    if (this.isPerc()) { this.hooks.toast && this.hooks.toast('Geht nicht im Schlagzeug'); return; }
    this.snapshot();
    const F = this.fifthsHere();
    const deg = (m) => { const s = spell(m, F, 0); return s.oct * 7 + STEPS.indexOf(s.step); };
    const axis = deg(tn[0].n.m);
    tn.forEach(({ n }) => { n.m = diatonicShift(n.m, 2 * (axis - deg(n.m)), F); n.p = 0; });
    this.refreshNotes(tn);
    this.changed();
  }
  // walk through the notes of the selected chord (Alt+Shift+↑/↓)
  chordNoteNav(dir) {
    const e = this.selEv();
    if (!e || e.rest || e.n.length < 2) return;
    const order = e.n.map((_, i) => i).sort((i, j) => e.n[i].m - e.n[j].m);
    const cur = this.msel.length === 1 && this.msel[0].ni != null && this.msel[0].ei === this.sel ? order.indexOf(this.msel[0].ni) : -1;
    const k = cur < 0 ? (dir > 0 ? order.length - 1 : 0) : Math.max(0, Math.min(order.length - 1, cur + dir));
    this.setMulti([{ gi: this.staff, v: this.voice, ei: this.sel, ni: order[k] }]);
    this.audition([e.n[order[k]].m], 0.3);
  }
  staffLabel(gi) {
    let k = 0;
    for (const p of this.sc.parts) for (let i = 0; i < p.staves.length; i++, k++) if (k === gi) return p.staves.length > 1 ? `${p.name} ${i === 0 ? '(oben)' : '(unten)'}` : p.name;
    return '';
  }
  partOf(gi) { let k = 0; for (const p of this.sc.parts) { if (gi < k + p.staves.length) return { part: p, first: k, idx: gi - k }; k += p.staves.length; } return null; }
  load() {
    try { this.sc = JSON.parse(localStorage.getItem(this.storeKey) || 'null'); } catch (e) { this.sc = null; }
    if (!this.sc || !this.sc.parts) this.sc = newScore('piano');
    this.sel = this.ev.length - 1;
  }
  save() {
    clearTimeout(this.saveT);
    const k = this.storeKey, sc = this.sc;
    this.pendingSave = () => { this.pendingSave = null; if (this.hooks.persist) { this.hooks.persist(k, sc); return; } try { localStorage.setItem(k, JSON.stringify(sc)); } catch (e) { this.hooks.toast && this.hooks.toast('Speicher voll – bitte Tabs schließen oder in die Bibliothek sichern.'); } };
    this.saveT = setTimeout(() => this.pendingSave && this.pendingSave(), 300);
  }
  flush() { clearTimeout(this.saveT); if (this.pendingSave) this.pendingSave(); }
  // ----- documents (tabs): swap the whole editing state -----
  docState() { return { staff: this.staff, voice: this.voice, sel: this.sel, verse: this.verse, undo: this.undoStack, redo: this.redoStack, zoom: this.zoom, scroll: this.el.scrollTop }; }
  openDoc(key, sc, st = {}) {
    this.flush();
    this.msPerBar = 0;
    if (this.play) this.stopPlay();
    this.storeKey = key;
    this.sc = sc && sc.parts ? sc : newScore('piano');
    this.staff = Math.min(st.staff || 0, this.staves.length - 1);
    this.voice = st.voice || 0;
    this.verse = st.verse || 1;
    this.sel = st.sel != null ? Math.min(st.sel, this.ev.length - 1) : this.startSel();
    this.undoStack = st.undo || []; this.redoStack = st.redo || [];
    if (st.zoom) this.zoom = st.zoom; else if (this.staves.length > 10) { if (this.zoom > 0.55) { this.zoomSong = this.zoom; this.zoom = 0.5; } } else if (this.zoomSong) { this.zoom = this.zoomSong; this.zoomSong = 0; } // a full score: small enough to see how it hangs together
    this.anchor = null; this.pre = null; this.marks = []; this.msel = [];
    this.win = null; this.selByUser = false;
    if (st.bar != null) this.selectBar(st.bar); // before drawing: one drawing instead of two
    const drawn = this.render();
    drawn.then(() => { if (st.scroll != null) this.el.scrollTop = st.scroll; });
    this.notify();
    this.hooks.onPre && this.hooks.onPre();
    return drawn;
  }
  // cursor to the first note of a bar (0-based, pickup counts), without drawing
  selectBar(m) {
    const L = layout(this.sc), t = L.mStart[Math.max(0, Math.min(L.nMeas - 1, m))], ev = this.ev;
    let acc = 0, idx = ev.length - 1;
    for (let i = 0; i < ev.length; i++) { if (acc >= t) { idx = i; break; } acc += evLen(ev[i]); }
    this.sel = idx;
  }
  snapshot() {
    this.undoStack.push(JSON.stringify({ sc: this.sc, staff: this.staff, sel: this.sel, voice: this.voice }));
    if (this.undoStack.length > 150) this.undoStack.shift();
    this.redoStack = [];
  }
  restore(s) { const o = JSON.parse(s); this.sc = this.hooks.older ? this.hooks.older(o.sc) : o.sc; this.staff = Math.min(o.staff, this.staves.length - 1); this.voice = o.voice || 0; this.sel = Math.min(o.sel, this.ev.length - 1); this.anchor = null; this.msel = []; this.changed(); }
  undo() { if (!this.undoStack.length) return; this.redoStack.push(JSON.stringify({ sc: this.sc, staff: this.staff, sel: this.sel, voice: this.voice })); this.restore(this.undoStack.pop()); }
  redo() { if (!this.redoStack.length) return; this.undoStack.push(JSON.stringify({ sc: this.sc, staff: this.staff, sel: this.sel, voice: this.voice })); this.restore(this.redoStack.pop()); }
  // notes and rests that run over a barline become tied pieces, one per measure (as printed) – so a
  // measure selection, copying or deleting a measure never reaches into the neighbouring one
  splitAtBars() {
    const L = layout(this.sc);
    const LAST_ONLY = ['slE', 'pedE', 'hpE', 'ottE', 'tie'];
    let any = false;
    this.staves.forEach((st, gi) => [0, 1, 2, 3].forEach((v) => {
      const list = st[VKEY[v]];
      if (!list || !list.length) return;
      const pc = L.pv[v || 0][gi] || [];
      const byEi = new Map();
      for (const q of pc) { if (!byEi.has(q.ei)) byEi.set(q.ei, []); byEi.get(q.ei).push(q); }
      if (![...byEi.values()].some((qs) => qs.length > 1 && !qs[0].e.tup)) return;
      any = true;
      const out = [], first = [], last = [];
      list.forEach((e, ei) => {
        const qs = byEi.get(ei);
        first[ei] = out.length;
        if (!qs || qs.length < 2 || e.tup || e.gr) { out.push(e); last[ei] = out.length - 1; return; }
        qs.forEach((q, k) => {
          const isFirst = k === 0, isLast = k === qs.length - 1;
          let ne;
          if (isFirst) { ne = { ...e }; LAST_ONLY.forEach((f) => delete ne[f]); }
          else {
            ne = { rest: !!e.rest, n: e.rest ? [] : e.n.map((n) => { const c = { ...n }; delete c.fing; return c; }) };
            if (isLast) LAST_ONLY.forEach((f) => { if (e[f] != null) ne[f] = e[f]; });
          }
          ne.d = q.d; ne.dots = q.dots;
          if (!ne.dots) delete ne.dots;
          if (!e.rest && !isLast) ne.tie = true;
          out.push(ne);
        });
        last[ei] = out.length - 1;
      });
      list.splice(0, list.length, ...out);
      // keep the selection on the same music: the cursor after the whole note, a range from its start
      if (gi === this.staff && v === this.voice) {
        if (this.sel >= 0 && last[this.sel] != null) this.sel = last[this.sel];
        if (this.anchor != null && first[this.anchor] != null) this.anchor = first[this.anchor];
      }
      if (this.msel.length) {
        this.msel = this.msel.flatMap((s) => {
          if (s.gi !== gi || (s.v || 0) !== v || first[s.ei] == null) return [s];
          const r = [];
          for (let k = first[s.ei]; k <= last[s.ei]; k++) r.push({ ...s, ei: k });
          return r;
        });
      }
    }));
    return any;
  }
  changed(noRender) { this.splitAtBars(); this.keepReps(); this.validateMulti(); this.marks = []; this.save(); if (!noRender) this.render(); this.hooks.onEdit && this.hooks.onEdit(); this.hooks.onChange && this.hooks.onChange(); }
  // bars with the repeat sign take over what was changed in the bar before
  keepReps() {
    if (!anyRep(this.sc)) return; const e = this.ev[this.sel], t = this.sel >= 0 ? this.timeOf(this.staff, this.sel, this.voice) : 0, L = layout(this.sc);
    if (syncReps(this.sc, { gi: this.staff, m: this.sel >= 0 && e ? L.measAt(Math.max(0, t - evLen(e))) : -1 })) { this.anchor = null; this.msel = []; if (this.sel >= 0) this.sel = this.indexAt(this.staff, t - 0.5, this.voice); }
  }
  /** "repeat the bar before" for the chosen bars, or for the bar at the cursor (also a new one at the end); again = written out */
  toggleRep() {
    if (this.play) return; const say = (t) => this.hooks.toast && this.hooks.toast(t, 3000), L = layout(this.sc), gi = this.staff, r = this.anchor != null || this.selByUser ? this.range() : null, had = this.undoStack.length;
    const at = (i) => L.measAt(Math.max(0, this.timeOf(gi, i, this.voice) - Math.max(1, evLen(this.ev[i])))), end = this.sel >= 0 ? this.timeOf(gi, this.sel, this.voice) : 0, total = L.nMeas ? L.mStart[L.nMeas - 1] + L.mLen[L.nMeas - 1] : 0;
    const a = r ? at(r[0]) : end >= total ? L.nMeas : L.measAt(end), b = r ? at(r[1]) : a;
    this.snapshot(); if (repBars(this.sc).has(gi + ':' + a)) { for (let m = a; m <= b; m++) clearRep(this.sc, gi, m); this.changed(); say('Die Noten sind wieder ausgeschrieben.'); return; }
    let why = '', n = 0, z = a; for (let m = Math.max(a, r && b > a ? 1 : 0); m <= b; m++) { const w = setRep(this.sc, gi, m); if (w) { why = why || w; } else { n++; z = m; } }
    if (!n) { while (this.undoStack.length > had) this.undoStack.pop(); say(why); return; }
    const M = layout(this.sc); this.sel = this.indexAt(gi, M.mStart[z] + M.mLen[z] - 0.5, this.voice); this.anchor = null; this.msel = []; if (!r) this.selByUser = false; this.changed();
  }
  /** octave sign over the chosen notes: they sound as before and stand an octave (two) lower or higher; again = off */
  setOttava(kind) {
    const r = this.range(), say = (t) => this.hooks.toast && this.hooks.toast(t, 3600); let i = r ? r[0] : 0, j = r ? r[1] : -1; const l = this.ev; while (i <= j && (l[i].rest || l[i].gr)) i++; while (j >= i && (l[j].rest || l[j].gr)) j--;
    if (j < i) { say('Oktavklammer: erst eine Note oder einen Bereich mit Noten wählen.'); return; } if (this.isPerc(this.staff)) { say('Das Schlagzeug braucht keine Oktavklammer.'); return; }
    this.snapshot(); const same = ottPairs(l).some(([a, b, k]) => a === i && b === j && k === kind), t0 = this.timeOf(this.staff, i, this.voice) - evLen(l[i]), t1 = this.timeOf(this.staff, j, this.voice), st = this.staves[this.staff];
    for (const k of VKEY) { const x = st[k] || [], T = []; let t = 0; for (const e of x) { T.push(t); t += evLen(e); } for (const [a, b] of ottPairs(x)) if (T[a] < t1 - 0.5 && T[b] + evLen(x[b]) > t0 + 0.5) { delete x[a].ott; delete x[b].ottE; } }
    if (!same) { l[i].ott = kind; l[j].ottE = true; } this.changed();
    if (!same) say(`${kind}: Die Noten klingen wie vorher und stehen ${kind.startsWith('15') ? 'zwei Oktaven' : 'eine Oktave'} ${kind.endsWith('a') ? 'tiefer' : 'höher'}.`);
  }
  notify() { this.hooks.onChange && this.hooks.onChange(); }
  // a piece that is opened shows its first bar, not its last
  startSel() { return this.ev.length && !this.ev[0].rest ? 0 : -1; }
  setScore(sc) { this.snapshot(); this.sc = sc; this.msPerBar = 0; this.staff = Math.max(0, sc.parts.flatMap((p) => p.staves).findIndex((s) => !s.one)); this.voice = 0; this.sel = this.startSel(); this.anchor = null; this.msel = []; this.pre = null; this.changed(); this.hooks.onPre && this.hooks.onPre(); }

  // ----- rendering -----
  // score shown on screen: the real one plus the grey pre-entry after the selection
  viewScore() {
    if (!this.pre || !this.pre.ev.length) return { sc: this.sc, marks: this.marks };
    const sc = JSON.parse(JSON.stringify(this.sc));
    const stf = sc.parts.flatMap((p) => p.staves)[this.staff];
    const ev = this.voice ? (stf[VKEY[this.voice]] || (stf[VKEY[this.voice]] = [])) : stf.ev;
    const at = this.sel + 1;
    putAt(sc, ev, at, this.pre.ev.map((e) => JSON.parse(JSON.stringify(e))));
    const marks = this.pre.ev.map((_, i) => ({ gi: this.staff, ei: at + i, v: this.voice, color: PRE_COLOR }));
    return { sc, marks: this.marks.concat(marks) };
  }
  engraver(lib, el) {
    return new lib.OpenSheetMusicDisplay(el, { percussionOneLineCutoff: 0,
      autoResize: false, backend: 'svg', drawTitle: true, drawSubtitle: true, drawComposer: true, drawLyricist: true, drawCredits: false,
      newSystemFromXML: true, newPageFromXML: true, drawMeasureNumbers: true, autoGenerateMultipleRestMeasuresFromRestMeasures: false,
      drawPartNames: true, autoBeam: false, pageBackgroundColor: '#ffffff', coloringMode: 0,
      followCursor: false, cursorsOptions: [{ type: 0, color: '#ff8a3d', alpha: 0.55, follow: false }],
    });
  }
  setRules(R) {
    R.MinMeasureToDrawNumber = 0; R.MaxMeasureToDrawNumber = 0;
    R.RenderSingleHorizontalStaffline = this.view.mode === 'line';
    R.RenderXMeasuresPerLineAkaSystem = this.view.mpl || 0;
    R.CompactMode = !!this.view.compact;
  }
  // only the line with the changed bars (js/satzzeile.js); false = everything has to be drawn
  async renderLine(lib, bars) {
    if (this.noLines || !this.bars || this.view.mode === 'line') return false;
    const ch = changes(this.bars, bars); if (!ch || !ch.length) return false;
    try {
      if (!this.lineHost || !this.lineHost.isConnected) {
        this.lineHost = document.createElement('div'); this.lineHost.className = 'ed-linehost'; this.lineHost.setAttribute('aria-hidden', 'true');
        this.lineHost.style.cssText = 'position:absolute;left:0;top:0;height:0;overflow:hidden;visibility:hidden;pointer-events:none';
        this.el.append(this.lineHost); this.lineOsmd = null;
      }
      this.lineHost.style.width = this.el.offsetWidth + 'px';
      if (!this.lineOsmd) { this.lineOsmd = this.engraver(lib, this.lineHost); this.lineOsmd.setOptions({ drawTitle: false, drawSubtitle: false, drawComposer: false, drawLyricist: false, newSystemFromXML: false, newPageFromXML: false }); }
      const L = this.lay;
      const got = await redraw({ osmd: this.osmd, second: this.lineOsmd, S: bars, ch, win: this.win, zoom: this.zoom, rules: (R, a, from) => { this.setRules(R); this.setHide(R, a, from); }, tick: (m) => L.mStart[m] });
      if (!got) return false;
      this.low();
      if (Array.isArray(got) && this.hooks.onDrawn) got.forEach((rows) => this.hooks.onDrawn({ GraphicSheet: { MeasureList: rows } }));
      return true;
    } catch (e) { console.warn('Zeile', e); this.lineOsmd = null; if (this.lineHost) { this.lineHost.remove(); this.lineHost = null; } return false; }
  }
  async render() {
    if (this.away && !this.el.offsetWidth) { this.lay = layout(this.viewScore().sc); this.drawnW = 0; return; } // checked on the scan page: drawn when the sheet is shown again
    this.dirty = true;
    if (this.rendering) return;
    this.rendering = true;
    try {
      while (this.dirty) {
        const lib = await loadOSMD();
        // fast typing: take all waiting keys and taps first, then draw once
        await new Promise((r) => { if (document.hidden) { r(); return; } const c = this.yieldCh || (this.yieldCh = new MessageChannel()); c.port1.onmessage = () => r(); c.port2.postMessage(0); });
        this.dirty = false;
        if (!this.osmd) {
          this.osmd = this.engraver(lib, this.el);
          // a new width is drawn again, but never while another area is open: that would leave an empty sheet
          let rt = 0; new ResizeObserver(() => {
            const w = this.el.offsetWidth; clearTimeout(rt); if (w && Math.abs(w - this.drawnW) >= 8) rt = setTimeout(() => { if (this.el.offsetWidth) this.render(); }, this.drawnW ? 180 : 0);
          }).observe(this.el);
        }
        const r = this.range();
        // the selection is painted onto the drawn notes afterwards (no new drawing when only the
        // selection changes); single notes of a chord still need the colour in the score itself
        const domSel = !this.msel.some((q) => q.ni != null);
        const sel = !domSel && r && !this.msel.length ? { gi: this.staff, a: r[0], b: r[1], v: this.voice } : null;
        const view = this.viewScore();
        const mm = domSel ? [] : this.msel.map((q) => ({ gi: q.gi, ei: q.ei, v: q.v, ni: q.ni, color: '#7468ff' }));
        const staffMap = [];
        this.lay = layout(view.sc);
        let y = this.el.scrollTop;
        const win0 = JSON.stringify(this.win);
        this.updateWindow();
        const xml = toMusicXML(view.sc, { view: true, sel, marks: view.marks.concat(mm), chordWords: this.hooks.naming ? this.hooks.naming() : 'de', staffMap, win: this.win });
        this.staffMap = staffMap; this.openLine();
        const key = (this.sc.flow ? '~' : '') + xml + '|' + this.zoom + '|' + JSON.stringify(this.view) + '|' + JSON.stringify(this.win) + '|' + this.baseKey();
        if (this.drawnKey === key && Math.abs(this.el.offsetWidth - this.drawnW) < 8 && this.osmd.GraphicSheet && this.el.querySelector('svg') && !this.play) {
          // same notes, same section: only the selection moved
          const sv = this.el.querySelector('svg'); if (sv && sv.style.transform) sv.style.transform = '';
          this.paintSel(domSel);
          this.scrollToSel();
          this.drawFocus();
          continue;
        }
        const same = this.drawnBase === this.baseKey() && Math.abs(this.el.offsetWidth - this.drawnW) < 8 && this.osmd.GraphicSheet && this.el.querySelector('svg') && !this.play;
        const bars = split(xml);
        if (same && await this.renderLine(lib, bars)) {
          this.bars = bars; this.drawnKey = key; this.exchanged = true; this.items = null; this.painted = [];
          this.paintSel(domSel); this.scrollToSel(); this.drawFocus();
          continue;
        }
        if (JSON.stringify(this.win) !== win0) y = 0;
        this.bars = null; this.exchanged = false;
        try {
          const R = this.osmd.EngravingRules;
          // section of measures to draw (indices; the "number" fields stay off so a pickup does not shift it);
          // set before reading: the bars are laid out for the first time while the piece is read
          this.setRules(R); this.setHide(R, this.win ? this.win.a : 0);
          R.MinMeasureToDrawIndex = this.win ? this.win.a : 0;
          R.MaxMeasureToDrawIndex = this.win ? this.win.b : Number.MAX_VALUE;
        } catch (e) { /* older OSMD */ }
        await this.osmd.load(this.win ? fromBar(xml, this.win.a) : xml);
        this.osmd.setOptions({ newSystemFromXML: !this.sc.flow, newPageFromXML: !this.sc.flow }); // flow: a scan keeps the lines of the sheet, but they are not forced here
        if (this.sc.flow) partLines(this.osmd, Object.keys(this.sc.meas || {}).filter((m) => this.sc.meas[m].head).map(Number)); // only a new part of a large work begins a line
        this.osmd.zoom = this.zoom; this.drawnW = this.el.offsetWidth;
        const tr0 = performance.now();
        patchDrawer(this.osmd);
        this.osmd.render();
        const nBars = this.win ? this.win.b - this.win.a + 1 : (this.lay ? this.lay.nMeas : 0);
        if (nBars >= 4 && !this.view.compact) { const per = (performance.now() - tr0) / nBars; this.msPerBar = this.msPerBar ? this.msPerBar * 0.6 + per * 0.4 : per; }
        this.drawnKey = key; this.drawnBase = this.baseKey(); this.bars = bars; this.drawnZoom = this.zoom;
        this.items = null; // note positions are collected again on demand
        if (this.hooks.onDrawn) this.hooks.onDrawn(this.osmd);
        this.painted = [];
        this.paintSel(domSel);
        this.low(); this.drawWinBar(); this.tryWhole();
        if (this.play) this.cursorTo(this.play.cursorT || 0); else this.osmd.cursor.hide();
        this.el.scrollTop = this.toEnd ? this.el.scrollHeight : y; const paged = this.toEnd != null; this.toEnd = null;
        if (!this.play && !paged) this.scrollToSel();
        this.drawFocus();
      }
    } catch (e) { console.error(e); this.hooks.toast && this.hooks.toast('Notensatz-Fehler: ' + e.message); }
    this.rendering = false;
  }
  // everything besides the notes that decides about the picture
  // footnotes and the sign below the last line
  low() { lowBlock(this.el, this.sc, this.sc.parts.some((p) => p.staves.some((s) => ['ev', 'v2', 'v3', 'v4'].some((k) => (s[k] || []).some((q) => q.fn)))) ? footNotes(this.sc, this.lay) : null); }
  baseKey() { return JSON.stringify([!!this.sc.flow, this.zoom, this.view, this.win, this.hides() && [this.openN || 0]]); }
  hides() { const l = this.sc.layout; return !!(l && l.hide) && this.view.mode !== 'line'; }
  /** voices rest for a longer time and nobody has decided yet whether they are left out there */
  asksHide() { const l = this.sc.layout; return !!this.sc.omr && (!l || l.hide == null) && this.view.mode !== 'line' && restHide({ ...this.sc, parts: this.sc.parts.filter((p) => !p.staves.some((s) => s.one)) }); }
  // lines of voices that rest are left out (js/leerzeilen.js), except the one the cursor is in. from: first bar that was given to the engraver
  setHide(R, a, from = 0) { const l = this.sc.layout; hideRule(R, this.view.mode === 'line' ? { hide: false } : l, a > 0); R.KeepLine = () => { const id = this.staffMap && this.staffMap.length ? this.staffMap.indexOf(this.staff) : this.staff; return { id, m: this.focusMeas() - from }; }; }
  // the cursor went into a line that is left out: it has to be shown
  openLine() { if (!this.hides() || this.play) return; const gs = this.osmd && this.osmd.GraphicSheet, row = gs && (gs.MeasureList || [])[this.focusMeas()], gm = row && row.find((g) => g && g.ParentStaff && this.giOf(g.ParentStaff.idInMusicSheet) === this.staff); if (gm && gm.ParentStaffLine && gm.ParentStaffLine.hiddenLine) this.openN = (this.openN || 0) + 1; }
  setEmpty(on) { this.snapshot(); this.sc.layout = { ...(this.sc.layout || {}), hide: on }; this.changed(); }
  setFlow(on) { this.snapshot(); if (on) this.sc.flow = true; else delete this.sc.flow; this.changed(); }
  // ----- drawn section of a big piece -----
  measDrawn(m) { return !this.win || (m >= this.win.a && m <= this.win.b); }
  // bars drawn at once: 16 (8 on phones), fewer for dense scores (many staves / short notes) so
  // that one edit redraws in about a third of a second (msPerBar is measured on every drawing)
  winSize() {
    const base = Math.min(screen.width, screen.height) < 600 ? 8 : 16;
    return this.msPerBar ? Math.max(4, Math.min(base, Math.floor(340 / this.msPerBar))) : base;
  }
  setWindowAt(m, before = 3) {
    const L = this.lay, n = L ? L.nMeas : 0, w = this.winSize();
    let a = Math.max(0, m - before), b = Math.min(n - 1, a + w - 1);
    a = Math.max(0, b - w + 1);
    this.win = { a, b };
  }
  // whole piece for small ones (or on request); otherwise the section follows the measure being worked on
  updateWindow() {
    const L = this.lay;
    if (!L || L.nMeas <= this.winSize() * 1.5 + 4 || (this.view.part ? this.winAll : this.wholeOk())) { this.win = null; return; }
    let m = this.focusMeas();
    if (m < 0) m = L.nMeas - 1;
    if (this.play) m = L.measAt(this.play.cursorT || 0);
    const moved = m !== this.winFocus;
    this.winFocus = m;
    if (!this.win || this.win.b >= L.nMeas || this.win.b - this.win.a + 1 > this.winSize() + 1) this.setWindowAt(m);
    else if (moved && (m < this.win.a || m > this.win.b)) this.setWindowAt(m);
  }
  // page through the piece without moving the selection
  shiftWindow(dir) {
    const L = this.lay;
    if (!this.win || !L) return;
    const w = this.winSize(), step = Math.max(1, w - 2);
    this.setWindowAt(Math.max(0, Math.min(L.nMeas - 1, this.win.a + dir * step)), 0);
    this.toEnd = dir < 0; this.render();
    this.el.scrollTop = 0;
  }
  showAll(on) { this.winAll = on; this.win = null; this.render(); }
  // the whole piece is shown when this device draws it quickly; it is measured on the first bars, which are on the screen at once.
  // Otherwise a section stays, without a bar of its own: „Weiter“ below it and „Davor“ above it (or scrolling on) show the next bars
  wholeOk() { const id = this.sc.title + '|' + this.staves.length; if (this.wholeOf !== id) { this.whole = false; this.wholeOf = id; } return this.whole; }
  tryWhole() {
    if (!this.win || this.view.part || this.whole || !this.msPerBar || this.msPerBar * this.lay.nMeas > WHOLE_MS) return;
    clearTimeout(this.wholeT); this.wholeT = setTimeout(() => { if (!this.win || this.play || this.rendering) return; this.whole = true; this.render(); }, 250);
  }
  drawEnds() {
    this.el.querySelectorAll('.ed-next').forEach((b) => b.remove()); const L = this.lay; if (!this.win || this.view.part || !L) return;
    const add = (dir, t) => { const b = document.createElement('button'); b.className = 'ed-next'; b.textContent = t; b.onclick = (e) => { e.stopPropagation(); this.shiftWindow(dir); }; if (dir < 0) this.el.prepend(b); else this.el.append(b); };
    if (this.win.a > 0) add(-1, `▲ Davor: Takt ${measNo(L, 0)} bis ${measNo(L, this.win.a - 1)}`);
    if (this.win.b < L.nMeas - 1) add(1, `▼ Weiter: Takt ${measNo(L, this.win.b + 1)} bis ${measNo(L, L.nMeas - 1)}`);
  }
  drawWinBar() {
    const L = this.lay;
    if (!this.winBar) {
      this.winBar = document.createElement('div');
      this.winBar.className = 'ed-winbar';
      this.winBar.addEventListener('click', (e) => {
        const b = e.target.closest('[data-w]');
        if (!b) return;
        e.stopPropagation();
        const w = b.dataset.w;
        if (w === 'prev') this.shiftWindow(-1); else if (w === 'next') this.shiftWindow(1);
        else this.showAll(w === 'all');
      });
      this.winBar.addEventListener('pointerdown', (e) => e.stopPropagation());
    }
    const bar = this.winBar, host = this.el.parentElement;
    const big = L && L.nMeas > this.winSize() * 1.5 + 4;
    if (bar.parentElement !== host) host.append(bar);
    bar.classList.toggle('hidden', !big || !this.view.part); this.drawEnds(); if (!big || !this.view.part) return;
    if (big && this.win) {
      bar.innerHTML = `<button data-w="prev" ${this.win.a <= 0 ? 'disabled' : ''} title="Vorherige Takte">‹</button><span title="Gezeichneter Ausschnitt"><i>Takte </i><b>${measNo(L, this.win.a)}–${measNo(L, this.win.b)}</b> / ${measNo(L, L.nMeas - 1)}</span><button data-w="next" ${this.win.b >= L.nMeas - 1 ? 'disabled' : ''} title="Nächste Takte">›</button><button data-w="all" class="wb-all" title="Ganzes Stück zeichnen (bei langen Stücken langsamer)">Alle</button>`;
    } else if (big) {
      bar.innerHTML = `<span>${measNo(L, L.nMeas - 1)} Takte</span><button data-w="part" class="wb-all" title="Nur einen Ausschnitt um die Auswahl zeichnen – deutlich flüssiger">Ausschnitt</button>`;
    }
  }
  // colour the selected notes in the drawn sheet
  paintSel(on = true) {
    for (const g of this.painted || []) g.classList.remove('ed-selp');
    this.painted = [];
    const L = this.lay;
    if (!on || !L || !this.osmd || !this.osmd.GraphicSheet) return;
    const want = [];
    const r = this.range();
    if (r && !this.msel.length) for (let ei = r[0]; ei <= r[1]; ei++) want.push({ gi: this.staff, v: this.voice, ei });
    for (const q of this.msel) want.push(q);
    if (!want.length) return;
    for (const w of want) for (const g of this.elsOf(w)) if (!g.classList.contains('ed-selp')) { g.classList.add('ed-selp'); this.painted.push(g); }
  }
  // what is drawn for an event { gi, v, ei }
  elsOf(w) {
    const L = this.lay, out = [], pre = this.pre && this.pre.ev.length ? this.pre.ev.length : 0;
    const items = this.noteItems();
    if (L) {
      // indices of the shown score: the grey pre-entry sits right after the selection
      const ei = pre && w.gi === this.staff && (w.v || 0) === this.voice && w.ei > this.sel ? w.ei + pre : w.ei;
      const pc = L.pv[w.v || 0][w.gi];
      for (const q of pc || []) {
        if (q.ei !== ei) continue;
        for (const it of items) {
          if (it.gi !== w.gi || it.v !== (w.v || 0)) continue;
          if (q.len ? (it.t >= q.t && it.t < q.t + q.len && !it.g) : (it.g && it.t === q.t)) {
            let g = null;
            try { g = it.gn.getSVGGElement && it.gn.getSVGGElement(); } catch (e) { g = null; }
            if (g && g.classList) out.push(g);
            else { const r = this.repSign(w.gi, q.t); if (r && !out.includes(r)) out.push(r); }
          }
        }
      }
    }
    return out;
  }
  // the drawn repeat sign of a bar
  repSign(gi, t) { const l = this.osmd.GraphicSheet.MeasureList[this.lay.measAt(t)] || [], gm = l.find((x) => x && x.ParentStaff && this.giOf(x.ParentStaff.idInMusicSheet) === gi); return (gm && gm.__rep) || null; }
  scrollToSel() {
    const els = this.el.querySelectorAll('.ed-selp, [fill="#7468ff"], [fill="#7468FF"], [fill="#9aa0b8"]');
    if (!els.length) return;
    const r = els[els.length - 1].getBoundingClientRect(), c = this.el.getBoundingClientRect();
    if (r.top < c.top + 20 || r.bottom > c.bottom - 20) this.el.scrollTop += r.top - c.top - c.height / 3;
  }
  // enlarged at once as a picture, drawn anew when the fingers rest
  setZoom(f) {
    const z0 = this.drawnZoom || this.zoom;
    this.zoom = Math.max(0.35, Math.min(3, this.zoom * f)); if (this.onZoom) this.onZoom();
    const svg = this.el.querySelector('svg');
    if (svg) { svg.style.transformOrigin = '0 0'; svg.style.transform = `scale(${this.zoom / z0})`; }
    clearTimeout(this.zoomT);
    this.zoomT = setTimeout(() => this.render(), 160);
  }

  // ----- picking -----
  // drawn staff (OSMD) -> staff of the score; -1 for a tablature staff
  giOf(id) { const m = this.staffMap; return m && m.length ? (m[id] ?? -1) : id; }
  // every page is a picture of its own and counts from its own corner: where it lies below the first one, in units of the sheet
  pageOffs() {
    const S = [...this.el.querySelectorAll('svg')].filter((q) => !q.closest('.sheet-low')), u = 10 * this.osmd.zoom, r0 = S[0] && S[0].getBoundingClientRect();
    return S.map((q, i) => { if (!i) return { x: 0, y: 0 }; const r = q.getBoundingClientRect(); return { x: (r.left - r0.left) / u, y: (r.top - r0.top) / u }; });
  }
  placeOf(gm, O = this.pageOffs()) {
    const a = gm.PositionAndShape.AbsolutePosition; if (O.length < 2) return a; const P = this.osmd.GraphicSheet.MusicPages, s = gm.ParentStaffLine && gm.ParentStaffLine.ParentMusicSystem, k = s ? P.findIndex((q) => q.MusicSystems.includes(s)) : 0, o = O[k];
    return o ? { x: a.x + o.x, y: a.y + o.y } : a;
  }
  noteItems() {
    const gs = this.osmd && this.osmd.GraphicSheet;
    const out = [];
    if (!gs) return out;
    const O = this.pageOffs(), ok = O.map((o) => Math.round(o.x * 5) + ',' + Math.round(o.y * 5)).join(';');
    if (this.items && this.items.gs === gs && this.items.ok === ok) return this.items.list;
    const rows = gs.MeasureList || [];
    for (let mi = 0; mi < rows.length; mi++) for (const gm of rows[mi] || []) {
      if (!gm || !gm.staffEntries || !this.measDrawn(mi) || (gm.ParentStaffLine && gm.ParentStaffLine.hiddenLine)) continue;
      const at = this.placeOf(gm, O), dx = at.x - gm.PositionAndShape.AbsolutePosition.x, dy = at.y - gm.PositionAndShape.AbsolutePosition.y;
      for (const se of gm.staffEntries) for (const gve of se.graphicalVoiceEntries || []) for (const gn of gve.notes || []) {
        const p = gn.PositionAndShape.AbsolutePosition;
        const sn = gn.sourceNote;
        const ve = sn.ParentVoiceEntry;
        const vid = ve && ve.ParentVoice ? ve.ParentVoice.VoiceId : 1;
        let gi = this.giOf(sn.ParentStaff.idInMusicSheet);
        if (gi < 0) continue; // tablature staff
        const own = this.lay && this.lay.staves[gi]; // a note on the other staff of the piano belongs to its voice
        if (own) { const g2 = gi - own.si + ((vid - 1) >> 2); if (this.lay.staves[g2] && this.lay.staves[g2].pi === own.pi) gi = g2; }
        let y = p.y; try { const b = gn.vfnote[0].getYs()[gn.vfnoteIndex || 0] / 10 + (gm.__dy || 0); if (isFinite(b) && Math.abs(b - y) < 9) y = b; } catch (e) { /* not drawn */ } // where the head really is
        out.push({ x: p.x + dx, y: y + dy, gi, v: (vid - 1) % 4, g: !!(ve && ve.IsGrace), t: Math.round(sn.getAbsoluteTimestamp().RealValue * 4 * DIV) + (gm.__t || 0), gn });
      }
    }
    this.items = { gs, ok, list: out };
    return out;
  }
  toUnits(cx, cy) {
    const svg = this.el.querySelector('svg');
    if (!svg || !this.osmd) return null;
    const r = svg.getBoundingClientRect();
    const u = 10 * this.osmd.zoom;
    return { x: (cx - r.left) / u, y: (cy - r.top) / u };
  }
  // the event of a drawn note: the one that begins there; times of tuplets are rounded, so not to the point
  evOf(it) {
    const pc = this.lay && (this.lay.pv[it.v || 0] || [])[it.gi]; if (!pc) return null; if (it.g) { const g = pc.find((q) => q.len === 0 && Math.abs(q.t - it.t) < 1.6); if (g) return g; }
    let b = null; for (const q of pc) { if (q.e.gr) continue; const d = Math.abs(q.t - it.t); if (d < 1.6 && (!b || d < b.d)) b = { d, q }; } return b ? b.q : pc.find((q) => it.t >= q.t && it.t < q.t + q.len) || null;
  }
  // event under a screen point (in the score as shown, incl. pre-entry)
  pick(cx, cy, maxD = 6) {
    const p = this.toUnits(cx, cy);
    if (!p || !this.lay) return null;
    let best = null;
    const all = this.noteItems();
    // empty places cannot be seen and are not meant; heads on the same spot (two voices): every tap takes the next one
    const D = []; for (const it of all) { const d = Math.abs(it.x - p.x) + Math.abs(it.y - p.y) * 0.6; if (d <= maxD) D.push({ d, it }); } D.sort((a, b) => a.d - b.d); const gone = (it) => { const q = this.evOf(it), e = q && (this.list(it.gi, it.v)[q.ei] || q.e); return !e || !!e.hid || !!q.e.hid; }; best = D.find((z) => !gone(z.it)) || (maxD > 3 ? D[0] : null);
    if (!best) return null; const same = D.filter((z) => z !== best && z.it.v !== best.it.v && Math.hypot(z.it.x - best.it.x, z.it.y - best.it.y) < 0.6 && !gone(z.it));
    if (same.length && best.it.gi === this.staff && best.it.v === this.voice && (this.evOf(best.it) || {}).ei === this.sel && !this.msel.length) best = same[0];
    const { gi, t, v } = best.it;
    const pc = this.lay.pv[v || 0][gi];
    if (!pc) return null;
    const hit = this.evOf(best.it);
    let ei = hit ? hit.ei : this.staves[gi] ? this.list(gi, v).length - 1 : -1;
    // map indices of the shown score back to the real one
    let pre = false;
    if (this.pre && this.pre.ev.length && gi === this.staff && v === this.voice) {
      const at = this.sel + 1, n = this.pre.ev.length;
      if (ei >= at && ei < at + n) pre = true;
      else if (ei >= at + n) ei -= n;
    }
    const ni = !pre && hit ? this.niOf(best.it, all, ei) : null;
    return { gi, ei, v, pre, ni, it: best.it, d: best.d };
  }

  // tap on a note / rest -> select it (Shift or range mode: extend the selection)
  onClick(e, { add = false } = {}) {
    const h = this.pick(e.clientX, e.clientY);
    const multi = add || e.ctrlKey || e.metaKey || this.multiMode;
    if (!h) { if (!multi || (add && this.pen.tool === 'select')) this.clearMulti(true); return; }
    if (h.pre) { if (this.hooks.onPreTap) this.hooks.onPreTap(h.ei - this.sel - 1); else this.prePlay(); return; }
    if (multi) { this.toggleMulti(h); return; }
    if (!e.shiftKey && !this.rangeMode && this.hooks.onTap) setTimeout(() => this.hooks.onTap(), 0);
    // tap on the selected chord again: just the note under the pointer (once more: the whole chord)
    const e0 = this.list(h.gi, h.v)[h.ei];
    const same = h.gi === this.staff && h.v === this.voice && h.ei === this.sel && this.anchor == null && !e.shiftKey && !this.rangeMode;
    const one = !e.shiftKey && !this.rangeMode && this.hooks.single && this.hooks.single();
    if ((same || one) && h.ni != null && e0 && !e0.rest && e0.n.length > 1 && (one || !this.msel.length || (this.msel.length === 1 && this.msel[0].ei === h.ei))) {
      const cur = same ? this.msel[0] : null;
      if (cur && cur.ni === h.ni) { this.msel = []; this.render(); this.notify(); this.audition(e0.n.map((n) => n.m), 0.3); }
      else { this.setMulti([{ gi: h.gi, v: h.v, ei: h.ei, ni: h.ni }]); this.audition([e0.n[h.ni].m], 0.4); }
      return;
    }
    this.msel = [];
    const extend = (e.shiftKey || this.rangeMode) && h.gi === this.staff && h.v === this.voice && this.sel >= 0;
    if (extend) { if (this.anchor == null) this.anchor = this.sel; }
    else this.anchor = null;
    this.selByUser = true;
    this.staff = h.gi; this.voice = h.v; this.sel = h.ei;
    if (this.anchor === this.sel && !this.rangeMode) this.anchor = null;
    this.render();
    this.notify();
    this.hooks.onPre && this.hooks.onPre();
    const ev = this.selEv();
    if (ev && !ev.rest && !extend) this.audition(ev.n.map((n) => n.m));
  }

  // ----- pointer: tap = select, drag a note = move it (snap to staff positions / beats), pinch = zoom -----
  bindPointer() {
    const el = this.el;
    let dn = null; // {id, x, y, hit, drag}
    let pinch = null;
    const tip = document.createElement('div');
    tip.className = 'ed-drag-tip hidden';
    el.parentElement ? el.parentElement.appendChild(tip) : document.body.appendChild(tip);
    this.tip = tip;
    const showTip = (x, y, txt) => {
      const r = (el.parentElement || el).getBoundingClientRect();
      tip.textContent = txt; tip.classList.remove('hidden');
      tip.style.left = (x - r.left) + 'px'; tip.style.top = (y - r.top - 54) + 'px';
    };
    const hideTip = () => tip.classList.add('hidden');
    // lasso rectangle (mouse or pen dragged over empty space)
    const box = document.createElement('div');
    box.className = 'ed-lasso hidden';
    (el.parentElement || document.body).appendChild(box);
    const showBox = (d, x, y) => {
      const r = (el.parentElement || el).getBoundingClientRect();
      box.classList.remove('hidden');
      Object.assign(box.style, { left: Math.min(d.x, x) - r.left + 'px', top: Math.min(d.y, y) - r.top + 'px', width: Math.abs(x - d.x) + 'px', height: Math.abs(y - d.y) + 'px' });
    };
    const isSelHit = (h) => h && !h.pre && ((h.gi === this.staff && h.v === this.voice && h.ei === this.sel) || this.inMulti(h));
    // palm rejection while a pen is in use: big contact areas, anything touching while the pen is down or hovering
    // close by (S Pen hover), and the rest of that gesture are ignored
    let palm = false, ftap = null;
    const bigTouch = (t) => Math.max(t.radiusX || 0, t.radiusY || 0) > 22;
    el.addEventListener('touchstart', (e) => {
      if (this.pen.active) {
        if (this.penContact) { e.preventDefault(); return; } // the pen's own (compatibility) touch: no long-press text selection

        const now = performance.now();
        if (palm || [...e.touches].some(bigTouch) || now - (this.penNearT || 0) < 700) {
          palm = true; fscroll = null; ftap = null; pinch = null;
          e.preventDefault();
          return;
        }
      }
      if (e.touches.length === 2) {
        ftap = null;
        const [a, b] = e.touches;
        pinch = { d0: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), z0: this.zoom, f: 1 };
        if (dn && dn.drag) this.cancelDrag(dn);
        dn = null; hideTip();
        e.preventDefault();
        return;
      }
      const t = e.touches[0];
      if (this.pen.active && this.pen.fingerScroll) {
        fscroll = t ? { x: t.clientX, y: t.clientY } : null;
        // a short finger tap (no scrolling) chooses the measure to work on
        ftap = t && e.touches.length === 1 ? { x: t.clientX, y: t.clientY, t: performance.now() } : null;
        return;
      }
      // touching the selected note starts a drag instead of scrolling; in multi-select mode a finger draws a lasso
      if (t) { const h = this.pick(t.clientX, t.clientY, 5); if (isSelHit(h) || (this.multiMode && !h)) e.preventDefault(); }
    }, { passive: false });
    let fscroll = null; // finger scrolling done by hand while the pen owns the sheet (touch-action: none)
    el.addEventListener('touchmove', (e) => {
      if (this.pen.active && (palm || this.penContact)) { if (palm) e.preventDefault(); return; }
      if (this.pen.active && [...e.touches].some(bigTouch)) { palm = true; fscroll = null; ftap = null; e.preventDefault(); return; }
      if (ftap && e.touches[0] && Math.hypot(e.touches[0].clientX - ftap.x, e.touches[0].clientY - ftap.y) > 10) ftap = null;
      if (fscroll && !pinch && e.touches.length === 1) {
        const t = e.touches[0];
        el.scrollTop -= t.clientY - fscroll.y; el.scrollLeft -= t.clientX - fscroll.x;
        fscroll = { x: t.clientX, y: t.clientY };
        e.preventDefault();
        return;
      }
      if (pinch && e.touches.length === 2) {
        e.preventDefault();
        const [a, b] = e.touches;
        pinch.f = Math.max(0.35 / pinch.z0, Math.min(3 / pinch.z0, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / pinch.d0));
        const svg = el.querySelector('svg');
        if (svg) { svg.style.transformOrigin = '0 0'; svg.style.transform = `scale(${pinch.f})`; }
        return;
      }
      if (dn && dn.drag) e.preventDefault();
    }, { passive: false });
    const endPinch = (e) => {
      if (!pinch || e.touches.length) return;
      const f = pinch.f; pinch = null;
      el.querySelectorAll('svg').forEach((s) => { s.style.transform = ''; });
      if (Math.abs(f - 1) > 0.03) this.setZoom(f);
      this.hooks.onZoom && this.hooks.onZoom(this.zoom);
    };
    const endTouch = (e) => {
      if (!e.touches.length) {
        const tap = ftap; ftap = null; fscroll = null;
        if (palm) { palm = false; return; }
        if (tap && e.type === 'touchend' && this.pen.active && !this.penContact && performance.now() - tap.t < 450 && performance.now() - (this.penNearT || 0) > 700) {
          e.preventDefault();
          this.fingerTap(tap.x, tap.y);
        }
      }
      endPinch(e);
    };
    el.addEventListener('touchend', endTouch);
    el.addEventListener('touchcancel', endTouch);

    const isPen = (e) => e.pointerType === 'pen';
    const penErase = (e) => isPen(e) && ((e.buttons & 2) || (e.buttons & 32) || e.button === 2 || e.button === 5 || air.held() || this.pen.tool === 'erase');
    let hoverRaf = 0;
    // the S Pen's button in Chrome on Android: held = wipe over notes, a click in the air = eraser on / off
    const air = penButton(el.parentElement || el, { // around the sheet: drawing it anew empties the sheet, and the grid must stay
      in: (t) => el.contains(t),
      on: () => !this.play && !dn,
      start: () => { this.penSeen(); this.wipeAt = null; },
      aim: (e) => this.penHover({ x: e.clientX, y: e.clientY, erase: true }),
      rub: (e) => { this.penHover({ x: e.clientX, y: e.clientY, erase: true }); this.penErase(e.clientX, e.clientY, true); },
      hide: () => { this.penHover(null); this.penWipe(); }, lift: () => { this.wipeAt = null; },
      end: () => { this.penHover(null); this.penWipe(); },
      click: () => { this.penSeen(); this.setPenTool('erase'); },
    });
    const penNear = (e) => { if (isPen(e)) this.penNearT = performance.now(); };
    // no browser text selection / callout on the sheet (a long press would select the part name "Klavier")
    el.addEventListener('selectstart', (e) => e.preventDefault());
    const noSel = () => { const s = window.getSelection && window.getSelection(); if (s && s.rangeCount && !s.isCollapsed) s.removeAllRanges(); };
    el.addEventListener('pointerdown', (e) => {
      if (isPen(e)) { this.penSeen(); this.penContact = true; penNear(e); }
      // palm rejection: with a pen in use, fingers only scroll / pinch
      if (e.pointerType === 'touch' && this.pen.active && (this.pen.fingerScroll || this.penContact || (e.width || 0) > 44 || (e.height || 0) > 44 || performance.now() - (this.penNearT || 0) < 700)) return;
      if (pinch || (e.pointerType === 'mouse' && e.button !== 0 && !isPen(e)) || this.play) return;
      this.penHover(null);
      if (penErase(e)) { e.preventDefault(); this.wipeAt = null; try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } this.penErase(e.clientX, e.clientY); dn = { id: e.pointerId, x: e.clientX, y: e.clientY, erase: true }; return; }
      noSel();
      let hit0 = this.pick(e.clientX, e.clientY, isPen(e) ? 1 : 5);
      // selected notes can be grabbed a little more generously with the pen
      if (!hit0 && isPen(e)) { const h2 = this.pick(e.clientX, e.clientY, 2); if (h2 && isSelHit(h2)) hit0 = h2; }
      // close to a note: drag it; further away a drag draws a lasso (a plain tap still selects the nearest note)
      const near = hit0 && (isPen(e) || hit0.d <= (e.pointerType === 'touch' ? 3.5 : 2.2));
      const hit = near ? hit0 : null;
      const mod = e.shiftKey || e.ctrlKey || e.metaKey;
      // a pen is precise: any note can be dragged right away (no need to select it first)
      const canDrag = hit && !hit.pre && !(this.pre && this.pre.ev.length) && (e.pointerType === 'mouse' ? !mod && (!this.multiMode || isSelHit(hit)) : (isPen(e) && this.pen.tool !== 'select') || isSelHit(hit));
      // drag over empty space: lasso selection (mouse, pen – fingers only in multi-select mode)
      const canLasso = !hit && !(this.pre && this.pre.ev.length) && (e.pointerType !== 'touch' || this.multiMode || (this.pen.active && !this.pen.fingerScroll));
      dn = { id: e.pointerId, x: e.clientX, y: e.clientY, hit, canDrag, canLasso, add: mod || this.multiMode || (isPen(e) && this.pen.tool === 'select'), drag: null, pen: isPen(e) };
      if (isPen(e)) {
        e.preventDefault();
        // long press on a note: grab it (selected, ready to drag – up/down = pitch, left/right = position)
        if (hit && canDrag) {
          const d0 = dn;
          clearTimeout(this.holdT);
          this.holdT = setTimeout(() => {
            if (dn !== d0 || d0.drag || d0.lasso) return;
            d0.held = true;
            if (!isSelHit(hit)) { this.msel = []; this.staff = hit.gi; this.voice = hit.v; this.sel = hit.ei; this.anchor = null; this.selByUser = true; this.render(); this.notify(); }
            if (navigator.vibrate) try { navigator.vibrate(12); } catch (err) { /* ignore */ }
            showTip(d0.x, d0.y, '✥ ziehen: ↕ Tonhöhe · ↔ Position');
          }, 380);
        }
      }
    });
    el.addEventListener('contextmenu', (e) => { if (this.pen.active) e.preventDefault(); });
    // pen hovering over the score (S Pen air view): preview of the note a tap would set
    el.addEventListener('pointermove', (e) => {
      penNear(e);
      if (!isPen(e) || dn || e.buttons) return;
      this.penSeen();
      const x = e.clientX, y = e.clientY, er = penErase(e);
      cancelAnimationFrame(hoverRaf);
      hoverRaf = requestAnimationFrame(() => this.penHover(er ? { x, y, erase: true } : { x, y }));
    });
    el.addEventListener('pointerleave', (e) => { if (isPen(e)) this.penHover(null); });
    const penOff = (e) => { if (isPen(e)) { this.penContact = false; penNear(e); } };
    el.addEventListener('pointerup', penOff, true);
    el.addEventListener('pointercancel', penOff, true);
    el.addEventListener('pointermove', (e) => {
      if (dn && dn.erase && dn.id === e.pointerId) { this.penHover({ x: e.clientX, y: e.clientY, erase: true }); this.penErase(e.clientX, e.clientY, true); return; }
      if (!dn || dn.id !== e.pointerId || pinch) return;
      // the button was let go where the sheet did not hear of it (a window over it, outside the browser): no more dragging, no tones
      if (e.pointerType === 'mouse' && !e.buttons) { const d = dn; dn = null; clearTimeout(this.holdT); hideTip(); box.classList.add('hidden'); if (d.drag) this.endDrag(d); return; }
      const dx = e.clientX - dn.x, dy = e.clientY - dn.y;
      if (dn.lasso || (dn.canLasso && !dn.drag && Math.hypot(dx, dy) >= 8)) {
        if (!dn.lasso) { dn.lasso = true; try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } this.penHover(null); }
        e.preventDefault();
        showBox(dn, e.clientX, e.clientY);
        return;
      }
      if (!dn.drag) {
        if (!dn.canDrag || Math.hypot(dx, dy) < 7) return;
        clearTimeout(this.holdT);
        try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        this.startDrag(dn, Math.abs(dx) > Math.abs(dy) ? 'x' : 'y');
        if (!dn.drag) { dn = null; hideTip(); return; } // nothing there that could be moved
      }
      e.preventDefault();
      const txt = this.dragTo(dn, e.clientX, e.clientY);
      if (txt) showTip(e.clientX, e.clientY, txt);
    });
    const up = (e) => {
      if (!dn || dn.id !== e.pointerId) return;
      const d = dn; dn = null;
      clearTimeout(this.holdT);
      hideTip();
      noSel();
      if (d.held && !d.drag) return; // long press without moving: the note just stays grabbed / selected
      if (d.erase) { this.penHover(null); this.penWipe(); return; }
      if (d.lasso) {
        box.classList.add('hidden');
        if (e.type === 'pointerup') this.lassoSelect(d.x, d.y, e.clientX, e.clientY, d.add);
        return;
      }
      if (d.drag) { if (e.type === 'pointercancel') this.cancelDrag(d); else this.endDrag(d); return; }
      if (e.type === 'pointerup' && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 10) {
        // the second tap on the same place: change what stands there (js/direkt.js)
        const now = performance.now(), L2 = this.tapL; this.tapL = { t: now, x: e.clientX, y: e.clientY }; if (L2 && !d.add && now - L2.t < 420 && Math.hypot(e.clientX - L2.x, e.clientY - L2.y) < 14 && this.hooks.onDouble) { this.tapL = null; if (this.hooks.onDouble(e.clientX, e.clientY, { pen: d.pen })) return; }
        if (d.pen && this.pen.tool !== 'erase' && this.hooks.isText && this.hooks.isText(e.clientX, e.clientY)) return; // the pen on a word: wait for the second tap, no note
        if (d.pen && this.pen.tool === 'select') { this.onClick(e, { add: true }); return; }
        if (d.pen && !(d.hit && d.hit.pre)) {
          // pen: empty place, a rest or the rest tool -> set something there; on a note -> chord note or select
          const e0 = d.hit && this.list(d.hit.gi, d.hit.v)[d.hit.ei];
          const free = !d.hit || !e0 || e0.rest || this.pen.tool === 'rest';
          if (free) {
            const fm = this.focusMeas(), at = this.measAtPoint(e.clientX, e.clientY);
            if (fm >= 0 && at && at.m !== fm) { this.focusAt(e.clientX, e.clientY); return; }
          }
          if (this.penTap(e.clientX, e.clientY, free ? null : d.hit)) return;
        }
        this.onClick(e);
      }
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  }
  // ----- stylus -----
  penSeen() {
    if (!this.pen.active) this.setPenActive(true);
  }
  setPenActive(on) {
    this.pen.active = on;
    this.el.classList.toggle('pen-on', on);
    if (!on) this.penHover(null);
    this.hooks.onPen && this.hooks.onPen(on);
  }
  setPenTool(t) { this.pen.tool = this.pen.tool === t ? 'note' : t; this.hooks.onPen && this.hooks.onPen(true); }
  // staff under a screen point -> { gi, mid (y of the middle line, units), p, gm }
  staffAt(cx, cy) {
    const p = this.toUnits(cx, cy);
    const gs = this.osmd && this.osmd.GraphicSheet;
    if (!p || !gs) return null;
    let best = null;
    const rows = gs.MeasureList || [], O = this.pageOffs();
    for (let mi = 0; mi < rows.length; mi++) for (const gm of rows[mi] || []) {
      if (!gm || !gm.PositionAndShape || !gm.ParentStaff || !this.measDrawn(mi) || (gm.ParentStaffLine && gm.ParentStaffLine.hiddenLine)) continue;
      const a = this.placeOf(gm, O), w = gm.PositionAndShape.Size.width;
      if (p.x < a.x - 0.5 || p.x > a.x + w + 0.5) continue;
      const mid = a.y + 2;
      const d = Math.abs(p.y - mid);
      if (d > 7) continue;
      if (this.giOf(gm.ParentStaff.idInMusicSheet) < 0) continue;
      if (!best || d < best.d) best = { d, gi: this.giOf(gm.ParentStaff.idInMusicSheet), mid, gm, p };
    }
    return best;
  }
  // event index of a drawn note item (as in pick)
  eiOfItem(it) {
    const pc = this.lay.pv[it.v || 0][it.gi];
    if (!pc) return -1;
    const hit = pc.find((q) => it.t >= q.t && it.t < q.t + q.len);
    if (hit) return hit.ei;
    // a rest the layout only shows to fill the bar: it belongs after the last real event before it
    let last = -1;
    for (const q of pc) if (q.t <= it.t) last = Math.max(last, q.ei);
    return last;
  }
  // what a pen tap at this point would do: { gi, v, after, chordOf, m }
  penTarget(cx, cy) {
    const st = this.staffAt(cx, cy);
    if (!st || !this.lay || !this.staves[st.gi]) return null;
    const gi = st.gi;
    const v = gi === this.staff ? this.voice : 0;
    const items = this.noteItems().filter((it) => it.gi === gi && it.v === v && !it.g);
    const p = st.p;
    // same column as an existing note (but away from its head): add a chord note
    const real = (it) => { const pc = L0.pv[it.v || 0][it.gi]; return pc && pc.some((q) => it.t >= q.t && it.t < q.t + q.len); };
    const L0 = this.lay;
    const col = items.filter((it) => Math.abs(it.x - p.x) < 0.9 && real(it)).sort((a, b) => Math.abs(a.y - p.y) - Math.abs(b.y - p.y))[0];
    let after = -1, chordOf = null;
    if (col) chordOf = this.eiOfItem(col);
    else {
      let left = null;
      for (const it of items) if (it.x < p.x && (!left || it.x > left.x)) left = it;
      after = left ? this.eiOfItem(left) : -1;
    }
    const L = this.lay;
    const t = after >= 0 || chordOf != null ? (() => { const pc = L.pv[v || 0][gi]; const q = pc && pc.find((x) => x.ei === (chordOf != null ? chordOf : after)); return q ? q.t : 0; })() : 0;
    const fifths = normKey((L.mKey[L.measAt(t)] ?? 0) + partKeyShift(this.sc, L.staves[gi] ? L.staves[gi].pi : 0));
    const clef = this.clefAt(gi, Math.max(0, chordOf != null ? chordOf : after));
    const [step, oct] = MID_LINE[clef] || MID_LINE.G;
    const steps = Math.round((st.mid - p.y) / 0.5);
    const idx = oct * 7 + STEPS.indexOf(step) + steps;
    if (clef === 'perc') { const m = drumAt(idx, this.lastDrum); return { gi, v, after, chordOf, m, x: p.x, y: st.mid - steps * 0.5, mid: st.mid, steps }; }
    const ns = STEPS[((idx % 7) + 7) % 7], here = after >= 0 && chordOf == null ? this.timeOf(gi, after, v) : t;
    const m = (Math.floor(idx / 7) + 1) * 12 + STEP_PC[ns] + keyAlter(fifths)[ns] + ottAt(this.staves[gi], here);
    return { gi, v, after, chordOf, m, x: p.x, y: st.mid - steps * 0.5, mid: st.mid, steps };
  }
  // pen tap: a note (or rest) at that place; on an existing note's column: add a chord note
  penTap(cx, cy, hit = null) {
    if (this.pre && this.pre.ev.length) return false;
    const tg = this.penTarget(cx, cy);
    if (!tg) return false;
    if (hit) {
      // tapped right on a notehead: select it (handled by the caller) unless the pitch is clearly another one
      if (tg.chordOf == null || tg.chordOf !== hit.ei) return false;
      const e = this.list(tg.gi, tg.v)[tg.chordOf];
      if (!e || e.rest || e.n.some((n) => n.m === tg.m) || this.pen.tool === 'rest') return false;
    }
    this.staff = tg.gi; this.voice = tg.v; this.anchor = null; this.msel = []; this.selByUser = false;
    if (this.pen.tool === 'rest') { this.sel = tg.chordOf != null ? tg.chordOf : tg.after; this.insert([], { rest: true }); return true; }
    if (tg.chordOf != null) {
      const e = this.list(tg.gi, tg.v)[tg.chordOf];
      if (e && !e.rest) {
        this.sel = tg.chordOf;
        if (!e.n.some((n) => n.m === tg.m)) this.insert([tg.m], { chord: true });
        this.audition(this.selEv().n.map((n) => n.m));
        return true;
      }
      // a rest in that column: put the note in its place
      if (e && e.rest) { this.snapshot(); e.rest = false; e.n = [{ m: tg.m, p: 0 }]; this.sel = tg.chordOf; this.changed(); this.audition([tg.m]); return true; }
    }
    this.sel = tg.after;
    this.insert([tg.m]);
    this.audition([tg.m]);
    return true;
  }
  penErase(cx, cy, stroke = false) {
    const W = this.wipe && this.wipe.sc === this.sc && this.wipe.undo === this.undoStack.length ? this.wipe : (this.wipe = { sc: this.sc, undo: this.undoStack.length, l: new Map(), els: [] });
    const a = (stroke && this.wipeAt) || [cx, cy], u = 10 * ((this.osmd && this.osmd.zoom) || 1), n = Math.min(60, Math.max(1, Math.ceil(Math.hypot(cx - a[0], cy - a[1]) / u))); this.wipeAt = [cx, cy]; // a fast pen reports only few places: the way between them counts
    for (let i = 1; i <= n; i++) {
      const h = this.pick(a[0] + ((cx - a[0]) * i) / n, a[1] + ((cy - a[1]) * i) / n, stroke ? 1.2 : 2); if (!h || h.pre) continue;
      const key = h.gi + ':' + h.v + ':' + h.ei, e = this.list(h.gi, h.v)[h.ei]; if (W.l.has(key) || (stroke && (!e || plainRest(e)))) continue;
      W.l.set(key, { gi: h.gi, v: h.v, ei: h.ei }); for (const g of this.elsOf(h)) { g.classList.add('ed-wipe'); W.els.push(g); }
    }
  }
  /** the pen is away: what it rubbed over goes, all in one step. Until then the notes are only pale and the sheet stands still */
  penWipe() {
    const W = this.wipe; this.wipe = null; this.wipeAt = null; if (!W || !W.l.size) return; W.els.forEach((g) => g.classList.remove('ed-wipe'));
    if (W.sc !== this.sc || W.undo !== this.undoStack.length) return; // changed meanwhile
    const l = [...W.l.values()]; this.anchor = null; this.msel = [];
    if (l.length === 1) { this.staff = l[0].gi; this.voice = l[0].v; this.sel = l[0].ei; } else this.msel = l;
    this.del();
  }
  // hover preview: a small label with the pitch a tap would set (or "Radieren")
  // S Pen hover ("Air View" / Schwebemodus): ghost note at the pitch a tap would set, the measure a tap would pick,
  // and a label; with the side button held the label shows the eraser
  penHover(h) {
    if (!this.tip) return;
    if (!this.ghost) {
      this.ghost = document.createElement('div'); this.ghost.className = 'ed-ghost hidden';
      this.hoverBox = document.createElement('div'); this.hoverBox.className = 'ed-focus hover';
    }
    const hideGhost = () => { this.ghost.classList.add('hidden'); this.hoverBox.remove(); };
    if (!h || this.play) { hideGhost(); if (this.tip.dataset.pen) { this.tip.classList.add('hidden'); delete this.tip.dataset.pen; } return; }
    hideGhost();
    let txt = '';
    // over another measure than the active one: a tap there picks that measure first
    const hp0 = !h.erase && this.pen.tool !== 'select' ? this.pick(h.x, h.y, 1) : null;
    const hpEv = hp0 && !hp0.pre && this.list(hp0.gi, hp0.v)[hp0.ei];
    if (!h.erase && this.pen.tool !== 'select' && (!hp0 || !hpEv || hpEv.rest)) {
      const fm = this.focusMeas(), at = this.measAtPoint(h.x, h.y);
      if (fm >= 0 && at && at.m !== fm) {
        this.placeMeasBox(this.hoverBox, at.gi, at.m);
        txt = `Tippen = Takt ${measNo(this.lay, at.m)} wählen`;
      }
    }
    if (this.pen.tool === 'select' && !h.erase) { const hp = this.pick(h.x, h.y, 1.5); txt = hp ? (this.inMulti(hp) ? '− abwählen' : '+ auswählen') : '⬚ ziehen = Lasso'; }
    else if (h.erase) txt = '⌫ ' + (this.pick(h.x, h.y, 2) ? 'Note löschen' : 'Radierer');
    else if (!txt) {
      const tg = this.penTarget(h.x, h.y);
      if (!tg) { this.penHover(null); return; }
      // ghost notehead on the line / space the pen points at
      const svg = this.el.querySelector('svg'), par = this.el.parentElement || this.el;
      if (svg && this.pen.tool !== 'rest') {
        if (this.ghost.parentElement !== par) par.appendChild(this.ghost);
        const u = 10 * this.osmd.zoom, r = svg.getBoundingClientRect(), c = par.getBoundingClientRect();
        Object.assign(this.ghost.style, { left: r.left - c.left + tg.x * u + 'px', top: r.top - c.top + tg.y * u + 'px', width: 1.3 * u + 'px', height: 1 * u + 'px' });
        this.ghost.classList.toggle('ledger', Math.abs(tg.steps) >= 6 && tg.steps % 2 === 0);
        this.ghost.classList.remove('hidden');
      }
      const nm = this.isPerc(tg.gi) ? drumName(tg.m) : this.nn(tg.m);
      const ce = tg.chordOf != null && this.list(tg.gi, tg.v)[tg.chordOf];
      txt = this.pen.tool === 'rest' ? '𝄽 Pause' : (ce && !ce.rest ? '+ ' : '') + nm + ' · ' + (DUR[this.cur.d] ? DUR[this.cur.d].name : '') + (this.cur.dots ? ' punktiert' : '');
    }
    const r = (this.el.parentElement || this.el).getBoundingClientRect();
    this.tip.textContent = txt;
    this.tip.dataset.pen = '1';
    this.tip.classList.remove('hidden');
    this.tip.style.left = (h.x - r.left) + 'px';
    this.tip.style.top = (h.y - r.top - 46) + 'px';
  }
  startDrag(dn, axis) {
    const { gi, ei, v } = dn.hit;
    if (this.inMulti(dn.hit) && (this.msel.length > 1 || this.msel[0].ni != null)) {
      // move the whole selection up / down by scale steps
      const tn = this.targetNotes();
      if (!tn.length) return;
      this.snapshot();
      dn.drag = { group: true, axis, tn, orig: tn.map((x) => x.n.m), steps: 0, pos: 0, F: this.fifthsHere() };
      if (axis === 'x' && this.msel.some((s) => s.ni != null)) dn.drag.axis = 'y'; // single chord notes only go up / down
      return;
    }
    this.msel = [];
    this.staff = gi; this.voice = v; this.sel = ei; this.anchor = null; this.selByUser = true;
    const e = this.ev[ei];
    if (!e) return;
    this.snapshot();
    dn.drag = { axis, gi, ei, v, orig: e.n.map((n) => ({ ...n })), steps: 0, to: ei, items: this.noteItems().filter((it) => it.gi === gi && it.v === v) };
    this.notify();
  }
  dragTo(dn, cx, cy) {
    const d = dn.drag;
    if (d.group && d.axis === 'x') {
      const u = 10 * this.osmd.zoom;
      const target = Math.round((cx - dn.x) / (u * 3));
      while (d.pos < target && this.moveSelH(1, true)) d.pos++;
      while (d.pos > target && this.moveSelH(-1, true)) d.pos--;
      return d.pos ? `↔ ${Math.abs(d.pos)} ${Math.abs(d.pos) === 1 ? 'Platz' : 'Plätze'} ${d.pos > 0 ? 'nach rechts' : 'nach links'}` : '↔ hier lassen';
    }
    if (d.group) {
      const u = 10 * this.osmd.zoom;
      const steps = Math.round(-(cy - dn.y) / (u / 2));
      if (steps !== d.steps) {
        d.steps = steps;
        d.tn.forEach((x, i) => { x.n.m = this.shiftM(d.orig[i], steps, d.F); x.n.p = 0; });
        this.render();
        this.auditionSel(d.tn, 0.25);
      }
      const names = d.tn.length <= 4 ? d.tn.map((x) => (this.nn(x.n.m))).join(' ') : `${d.tn.length} Noten`;
      return `↕ ${names}${steps ? ` (${steps > 0 ? '+' : ''}${steps})` : ''}`;
    }
    const e = this.list(d.gi, d.v)[d.ei];
    if (!e) return '';
    const name = (ms) => ms.map((m) => this.nn(m)).join(' ');
    if (d.axis === 'y') {
      if (e.rest) return 'Pause';
      const u = 10 * this.osmd.zoom;
      const steps = Math.round(-(cy - dn.y) / (u / 2));
      if (steps !== d.steps) {
        d.steps = steps;
        e.n = d.orig.map((n) => ({ m: this.shiftM(n.m, steps, this.fifthsHere()), p: 0 }));
        this.render();
        this.audition(e.n.map((n) => n.m), 0.25);
      }
      return '↕ ' + name(e.n.map((n) => n.m));
    }
    // horizontal: snap to the nearest note position of this staff
    const p = this.toUnits(cx, cy);
    if (!p) return '';
    let best = null;
    for (const it of d.items) { const dd = Math.abs(it.x - p.x) + Math.abs(it.y - p.y) * 0.25; if (!best || dd < best.dd) best = { dd, it }; }
    if (best) {
      const pc = this.lay.pv[d.v || 0][d.gi];
      const hit = pc && pc.find((q) => best.it.t >= q.t && best.it.t < q.t + q.len);
      if (hit) d.to = hit.ei;
    }
    const meas = this.lay ? measNo(this.lay, this.lay.measAt(this.lay.pv[d.v || 0][d.gi].find((q) => q.ei === d.to)?.t || 0)) : 1;
    return d.to === d.ei ? '↔ hier lassen' : `↔ an Position ${d.to + 1} (Takt ${meas})`;
  }
  endDrag(dn) {
    const d = dn.drag;
    if (d.group && d.axis === 'x') { if (!d.pos) { this.undoStack.pop(); this.render(); return; } this.changed(); return; }
    if (d.group) { if (!d.steps) { this.undoStack.pop(); this.render(); return; } this.apart(d.tn, d.steps, (m, q) => this.shiftM(m, q, d.F)); this.refreshNotes(d.tn); this.changed(); return; }
    const ev = this.list(d.gi, d.v);
    if (d.axis === 'x' && d.to !== d.ei) {
      const [e] = ev.splice(d.ei, 1);
      ev.splice(d.to, 0, e);
      this.sel = d.to;
    } else if (d.axis === 'y' && d.steps === 0) { this.undoStack.pop(); this.render(); return; }
    this.changed();
  }
  cancelDrag(dn) {
    const d = dn.drag;
    if (!d) return;
    if (d.group && d.axis === 'x') { if (d.pos) this.restore(this.undoStack.pop()); else this.undoStack.pop(); return; }
    if (d.group) { d.tn.forEach((x, i) => { x.n.m = d.orig[i]; }); this.undoStack.pop(); this.render(); return; }
    const e = this.list(d.gi, d.v)[d.ei];
    if (e) e.n = d.orig;
    this.undoStack.pop();
    this.render();
  }

  audition(ms, dur = 0.5) {
    if (!this.engine.ctx) return;
    const t = this.engine.now + 0.01;
    ms.forEach((m) => this.pn(m, 0.6, t, dur));
  }

  // ----- editing -----
  refPitch() {
    for (let i = this.sel; i >= 0; i--) { const e = this.ev[i]; if (e && !e.rest && e.n.length) return e.n[0].m; }
    if (this.isPerc()) return (this.staves[this.staff] || {}).one ? 39 : 38; // a clap, or the snare
    return CLEF_HOME[this.clefAt(this.staff, this.sel)] || 67;
  }
  clefAt(gi, ei) { const ev = this.staves[gi].ev; let c = this.staves[gi].clef; const t = this.voice ? this.timeOf(gi, ei, this.voice) : null; if (t == null) { for (let i = 0; i <= ei && i < ev.length; i++) if (ev[i].clef) c = ev[i].clef; } else { let a = 0; for (const e of ev) { if (a > t) break; if (e.clef) c = e.clef; a += evLen(e); } } return c; }
  // key signature in force at the selection
  fifthsHere() {
    const L = layout(this.sc);
    const t = this.sel >= 0 ? this.timeOf(this.staff, this.sel - 1, this.voice) : 0;
    return normKey(L.mKey[L.measAt(t)] + partKeyShift(this.sc, L.staves[this.staff] ? L.staves[this.staff].pi : 0));
  }
  measHere() { const L = layout(this.sc); const r = this.range(); const t = r ? this.timeOf(this.staff, r[0] - 1, this.voice) : this.timeOf(this.staff, this.ev.length - 1, this.voice); return { L, m: L.measAt(t) }; }
  newEvent(ms, rest = false) {
    return { d: this.cur.d, dots: this.cur.dots, ...(this.cur.tup ? { tup: this.cur.tup } : {}), rest, n: rest ? [] : ms.map((m) => ({ m, p: 0 })) };
  }
  insert(ms, { rest = false, chord = false, live = false } = {}) {
    const now = performance.now(); this.sel = Math.min(this.sel, this.ev.length - 1); // after undoing the voice can be shorter
    if (this.repitch && !rest) return this.newPitch(ms, chord);
    const cur = this.selEv();
    const toChord = !rest && cur && !cur.rest && (chord || this.chordMode || (live && this.lastLive && now - this.lastInsert < 70));
    // a new note only goes into the measure being worked on: into its free rests, never pushing later notes along
    // a rest picked by hand is replaced by the new note (it starts right there)
    const at = !toChord && cur && cur.rest && !cur.gr && this.selByUser ? this.sel : this.sel + 1;
    // inside a tuplet the next note fills its free places; starting one in front of rests reserves the whole group
    const slot = !toChord && this.ev[at] && this.ev[at].rest && this.ev[at].tup ? this.tupletSlot(at, ms, rest) : null;
    if (slot && !slot.ok) return false;
    const ne = !toChord && !slot ? this.newEvent(ms, rest) : null;
    const group = ne && ne.tup ? [ne, ...Array.from({ length: tupRatio(ne)[0] - 1 }, () => ({ d: ne.d, dots: ne.dots, tup: ne.tup, rest: true, n: [] }))] : null;
    if (group) tupGroups(group);
    if (ne) {
      const fit = this.roomAt(at, group ? spanLen(group, 0, group.length - 1) : evLen(ne));
      if (!fit.ok) { this.denyInsert(fit); return false; }
    }
    this.snapshot();
    this.anchor = null; this.msel = [];
    if (toChord) {
      for (const m of ms) if (!cur.n.some((n) => n.m === m)) cur.n.push({ m, p: 0 });
      cur.n.sort((a, b) => a.m - b.m);
    } else if (slot || group) {
      if (slot) { this.ev.splice(at, slot.used, ...slot.evs); fixTie(this.ev, at - 1); } else putAt(this.sc, this.ev, at, group);
      this.sel = at;
      this.cur.tup = false; this.tupCount = 0;
    } else {
      this.ev.splice(at, 0, ne);
      this.sel = at;
      this.absorbRests(this.sel);
      // triplet entry ends by itself once a group of three is complete (as in other notation programs)
      if (this.cur.tup) { this.tupCount = (this.tupCount || 0) + 1; if (this.tupCount >= tupCount(this.cur.tup)) { this.cur.tup = false; this.tupCount = 0; } }
    }
    this.lastInsert = now;
    this.lastLive = live;
    this.selByUser = false;
    this.changed();
    return true;
  }
  // a note typed onto the free rests of a tuplet: { ok, used, evs }
  // new notes, old rhythm: every key gives the note under the cursor another pitch and goes on to the next one
  setRepitch(on = !this.repitch) { this.repitch = on; this.repAt = null; if (on) { const e = this.selEv(); if (!e || e.rest) { if (this.sel < 0 || (e && e.rest)) this.nextNote(); } } this.notify(); }
  newPitch(ms, chord) {
    const ev = this.ev, on = chord && this.repAt != null && ev[this.repAt] ? this.repAt : this.sel, e = ev[on];
    if (!e || e.rest) { if (!this.nextNote()) { this.setRepitch(false); this.hooks.toast && this.hooks.toast('Ab hier stehen keine Noten mehr.', 2000); } return false; }
    this.snapshot(); this.anchor = null; this.msel = [];
    if (chord && on === this.repAt) { for (const m of ms) if (!e.n.some((n) => n.m === m)) e.n.push({ m, p: 0 }); e.n.sort((a, b) => a.m - b.m); this.changed(); return true; }
    // notes tied to this one are the same note
    for (let i = on; ev[i] && !ev[i].rest; i++) { ev[i].n = ms.map((m) => ({ m, p: 0 })); if (!ev[i].tie) { this.sel = i; break; } }
    this.repAt = on; this.lastInsert = performance.now(); this.lastLive = true; let i = this.sel + 1; while (ev[i] && ev[i].rest) i++;
    if (ev[i]) this.sel = i; else { this.repitch = false; this.hooks.toast && this.hooks.toast('Alle Töne sind neu. Der Rhythmus ist geblieben.', 2200); }
    this.changed(); return true;
  }
  tupletSlot(at, ms, rest) {
    const ev = this.ev, tup = ev[at].tup, end = groupEnd(ev, at);
    const e = { ...this.newEvent(ms, rest), tup };
    let used = 0, free = 0;
    const need = nomLen(e);
    while (at + used <= end && ev[at + used].rest && free < need) free += nomLen(ev[at + used++]);
    if (free < need) { this.hooks.toast && this.hooks.toast(`${TUP_NAME[tupCount(tup)] || 'X-tole'}: hier ist nur noch Platz für einen kürzeren Notenwert`, 2400); return { ok: false }; }
    return { ok: true, used, evs: [e, ...(free > need ? asRests(decompose(free - need), tup) : [])] };
  }
  // room for a new event at index `at` of the current staff/voice: only the rests that follow, up to the barline
  // (at the very end of the staff anything goes – new measures grow there)
  roomAt(at, need) {
    const ev = this.ev;
    const L = layout(this.sc);
    const t = at > 0 ? this.timeOf(this.staff, at - 1, this.voice) : 0;
    const m = L.measAt(t);
    if (at >= ev.length) return { ok: true, m, L };
    const end = L.mStart[m] + L.mLen[m];
    let avail = 0;
    for (let k = at; k < ev.length && ev[k].rest && !ev[k].gr && t + avail < end; k++) avail += evLen(ev[k]);
    avail = Math.max(0, Math.min(avail, end - t));
    return { ok: need <= avail, m, L, avail };
  }
  denyInsert(fit) {
    const no = measNo(fit.L, fit.m);
    let msg;
    if (fit.avail > 0) {
      const pc = decompose(fit.avail)[0];
      msg = `In Takt ${no} ist nur noch Platz für ${pc && DUR[pc.d] ? (pc.dots ? 'punktierte ' : '') + DUR[pc.d].name : 'einen kürzeren Wert'} – kürzeren Notenwert wählen`;
    } else msg = `Takt ${no} ist voll – Note antippen und mit ↑↓ oder Notenwert ändern · Entf macht Platz · Einfg = neuer Takt`;
    this.hooks.toast && this.hooks.toast(msg, 2600);
    this.drawFocus(fit.m, true);
  }
  // the measure being worked on (where the next note goes) gets a soft highlight
  focusMeas() {
    const L = this.lay;
    if (!L || this.play) return -1;
    const lk = this.focusLock;
    if (lk && lk.sel === this.sel && lk.gi === this.staff && lk.v === this.voice && lk.m < L.nMeas) return lk.m;
    const se = this.selEv();
    const t = this.sel >= 0 ? this.timeOf(this.staff, this.sel - (se && this.selByUser ? 1 : 0), this.voice) : 0;
    const total = L.mStart[L.nMeas - 1] + L.mLen[L.nMeas - 1];
    if (t >= total) return -1; // after the last measure: a new one will grow
    return L.measAt(t);
  }
  // graphical measure under a screen point -> { gi, m }
  measAtPoint(cx, cy) {
    const st = this.staffAt(cx, cy);
    const gs = this.osmd && this.osmd.GraphicSheet;
    if (!st || !gs) return null;
    const m = (gs.MeasureList || []).findIndex((row) => row && row.includes(st.gm));
    return m >= 0 ? { gi: st.gi, m, st } : null;
  }
  // finger tap in pen mode: first tap picks the measure, taps inside the active measure pick notes there
  // (on a selected chord once more: a single chord note, as with the mouse)
  fingerTap(cx, cy) {
    const at = this.measAtPoint(cx, cy);
    if (at && at.m === this.focusMeas() && at.gi === this.staff) {
      const h = this.pick(cx, cy, 3.5);
      if (h && !h.pre && h.gi === at.gi) {
        const L = this.lay, pc = L && L.pv[h.v || 0][h.gi];
        const q = pc && pc.find((x) => x.ei === h.ei);
        if (!q || L.measAt(q.t) === at.m) { this.onClick({ clientX: cx, clientY: cy }); return true; }
      }
      if (this.msel.length) { this.clearMulti(true); return true; }
      return false;
    }
    return this.focusAt(cx, cy);
  }
  // finger tap in pen mode: work in this measure (the next pen note goes into its first rest)
  focusAt(cx, cy) {
    const at = this.measAtPoint(cx, cy);
    if (!at) return false;
    this.setFocusMeas(at.gi, at.gi === this.staff ? this.voice : 0, at.m);
    return true;
  }
  setFocusMeas(gi, v, m) {
    const L = layout(this.sc);
    if (m < 0 || m >= L.nMeas) return;
    const t0 = L.mStart[m], t1 = t0 + L.mLen[m];
    let list = this.list(gi, v);
    let total = list.reduce((a, e) => a + evLen(e), 0);
    if (total < t1) {
      // the staff stops early: fill up with rests so this measure exists in it
      this.snapshot();
      if (total < t0) decompose(t0 - total).forEach((q) => list.push({ d: q.d, dots: q.dots, rest: true, n: [] }));
      decompose(t1 - Math.max(t0, total)).forEach((q) => list.push({ d: q.d, dots: q.dots, rest: true, n: [] }));
      this.save();
    }
    let acc = 0, firstRest = -1, last = -1, before = -1;
    list.forEach((e, i) => {
      if (acc >= t0 && acc < t1) { if (firstRest < 0 && e.rest && !e.gr) firstRest = i; last = i; } else if (acc < t0) before = i;
      acc += evLen(e);
    });
    this.staff = gi; this.voice = v; this.anchor = null; this.msel = [];
    if (firstRest >= 0) { this.sel = firstRest; this.selByUser = true; }
    else { this.sel = last >= 0 ? last : before; this.selByUser = true; }
    this.focusLock = { gi, v, m, sel: this.sel };
    this.render(); this.notify();
    this.hooks.onPre && this.hooks.onPre();
    if (this.hooks.toast) this.hooks.toast(`Takt ${measNo(L, m)} · ${this.staffLabel(gi)}${firstRest < 0 && last >= 0 ? ' – voll: Noten antippen zum Ändern' : ''}`, 1200);
  }
  // move the selected notes one place left / right (they swap with their neighbours)
  moveSelH(dir, live = false) {
    const items = this.selItems();
    if (!items.length) return false;
    const groups = new Map();
    for (const s of items) { const k = s.gi + ':' + s.v; if (!groups.has(k)) groups.set(k, new Set()); groups.get(k).add(s.ei); }
    if (!live) this.snapshot();
    const moved = new Set();
    for (const [k, g] of groups) {
      const [gi, v] = k.split(':').map(Number);
      const list = this.list(gi, v);
      const idx = [...g].sort((a, b) => (dir > 0 ? b - a : a - b));
      if (idx[0] + dir < 0 || idx[0] + dir >= list.length) continue;
      for (const i of idx) { const j = i + dir; [list[i], list[j]] = [list[j], list[i]]; }
      moved.add(k);
    }
    if (!moved.size) { if (!live) this.undoStack.pop(); return false; }
    if (this.msel.length) this.msel = this.msel.map((s) => (moved.has(s.gi + ':' + s.v) ? { ...s, ei: s.ei + dir } : s));
    else { this.sel += dir; if (this.anchor != null) this.anchor += dir; }
    this.selByUser = true;
    if (live) { this.render(); this.notify(); } else this.changed();
    return true;
  }
  // put a highlight box over measure m of staff gi (inside the scrolling sheet)
  placeMeasBox(box, gi, m) {
    const el = this.el;
    const gs = this.osmd && this.osmd.GraphicSheet, svg = el.querySelector('svg');
    const row = gs && m >= 0 && this.measDrawn(m) && gs.MeasureList && gs.MeasureList[m];
    const gm = row && row.find((g) => g && g.ParentStaff && this.giOf(g.ParentStaff.idInMusicSheet) === gi);
    if (!gm || !svg || (gm.ParentStaffLine && gm.ParentStaffLine.hiddenLine)) { box.remove(); return false; }
    if (box.parentElement !== el) el.appendChild(box);
    const u = 10 * this.osmd.zoom, r = svg.getBoundingClientRect(), c = el.getBoundingClientRect();
    const a = this.placeOf(gm), w = gm.PositionAndShape.Size.width;
    Object.assign(box.style, { left: r.left - c.left + el.scrollLeft + a.x * u + 'px', top: r.top - c.top + el.scrollTop + (a.y - 2) * u + 'px', width: w * u + 'px', height: 8 * u + 'px' });
    return true;
  }
  drawFocus(m = this.focusMeas(), deny = false) {
    const el = this.el;
    if (!this.focusBox) { this.focusBox = document.createElement('div'); this.focusBox.className = 'ed-focus'; }
    const box = this.focusBox;
    if (!this.placeMeasBox(box, this.staff, m)) return;
    box.classList.toggle('deny', deny);
    if (deny) { clearTimeout(this.denyT); this.denyT = setTimeout(() => box.classList.remove('deny'), 900); }
  }
  // a new note overwrites the rests that follow it (keeps the measures intact)
  absorbRests(i) {
    const ev = this.ev;
    const need = evLen(ev[i]);
    let j = i + 1, avail = 0;
    while (j < ev.length && ev[j].rest && !ev[j].gr && avail < need) { avail += evLen(ev[j]); j++; }
    if (!avail) return;
    ev.splice(i + 1, j - i - 1, ...(avail > need ? decompose(avail - need).map((p) => ({ d: p.d, dots: p.dots, rest: true, n: [] })) : []));
  }
  // percussion staff: numbers of drums instead of pitches
  isPerc(gi = this.staff) { const s = this.staves[gi]; return !!s && s.clef === 'perc'; }
  nn(m) { return this.isPerc() ? drumName(m) : this.hooks.noteName ? this.hooks.noteName(m) : String(m); }
  shiftM(m, steps, F) { return this.isPerc() ? drumShift(m, steps) : diatonicShift(m, steps, F); }
  letter(step, add) {
    if (this.isPerc()) {
      const k = DRUM_LETTER[step.toUpperCase() === 'H' ? 'B' : step.toUpperCase()];
      if (!k) return;
      if (add && (!this.selEv() || this.selEv().rest)) add = false;
      this.insert([k], { chord: add }); this.audition(add ? this.selEv().n.map((n) => n.m) : [k]);
      return;
    }
    const naming = this.hooks.naming ? this.hooks.naming() : 'de';
    let st = step.toUpperCase(), alt0 = 0;
    if (naming === 'de') { if (st === 'H') st = 'B'; else if (st === 'B') { st = 'B'; alt0 = -1; } }
    if (!STEP_PC.hasOwnProperty(st)) return;
    if (add && (!this.selEv() || this.selEv().rest)) add = false;
    const ka = keyAlter(this.fifthsHere());
    const pc = (STEP_PC[st] + (alt0 || ka[st]) + 12) % 12;
    const ref = add && this.selEv() && !this.selEv().rest ? Math.max(...this.selEv().n.map((n) => n.m)) : this.refPitch();
    let m = ref - ((ref - pc) % 12 + 12) % 12; // same pc at or below ref
    if (add) { while (m <= ref) m += 12; } // chord notes stack upwards
    else if (ref - m > 6) m += 12;
    this.insert([m], { chord: add });
    this.audition(add ? this.selEv().n.map((n) => n.m) : [m]);
  }
  rest() { this.insert([], { rest: true }); }
  // change the values of existing events; what follows keeps its place: a shorter value leaves rests
  // behind it, a longer one takes the time of the following rests / notes of the same voice.
  // Single notes of a tuplet are changed inside their group, the group keeps its length.
  refit(ts, mutate) {
    const want = new Set(ts);
    let refused = false, lost = 0;
    for (const { ev } of this.lists()) {
      const idx = [];
      ev.forEach((e, i) => { if (want.has(e)) { if (e.gr) mutate(e); else idx.push(i); } });
      if (!idx.length) continue;
      const g = tupGroups(ev), has = new Set(idx), segs = [];
      const whole = (i) => { if (!g[i]) return true; const b = groupEnd(ev, i, g); for (let k = groupStart(ev, i, g); k <= b; k++) if (!ev[k].gr && !has.has(k)) return false; return true; };
      for (const i of idx) {
        const full = whole(i), s = segs[segs.length - 1];
        if (s && s.full && full && ev.slice(s.b + 1, i).every((e) => e.gr)) s.b = i; else segs.push({ a: i, b: i, full });
      }
      for (const { a, b, full } of segs.reverse()) {
        if (!full) { if (!this.refitInTuplet(ev, a, mutate)) refused = true; continue; }
        tupGroups(ev);
        const old = spanLen(ev, a, b);
        for (let i = a; i <= b; i++) if (want.has(ev[i]) && !ev[i].gr) mutate(ev[i]);
        const part = closeTuplet(ev.slice(a, b + 1));
        ev.splice(a, b - a + 1, ...part);
        const k = a + part.length, delta = spanLen(ev, a, k - 1) - old;
        if (delta < 0 && k < ev.length) ev.splice(k, 0, ...restsFrom(this.sc, ev, k, -delta));
        if (delta > 0) lost += eatTime(this.sc, ev, k, delta);
        fixTie(ev, k - 1);
      }
      fixSlurs(ev);
    }
    if (refused) this.hooks.toast && this.hooks.toast('Passt nicht in die Triole / X-tole – ganze Gruppe auswählen oder kürzeren Wert nehmen', 2800);
    else this.tellLost(lost);
  }
  refitInTuplet(ev, i, mutate) {
    const e = ev[i], old = { d: e.d, dots: e.dots }, n0 = nomLen(e), end = groupEnd(ev, i);
    mutate(e);
    let dn = nomLen(e) - n0;
    if (dn < 0) { ev.splice(i + 1, 0, ...asRests(decompose(-dn), e.tup)); return true; }
    let used = 0, free = 0;
    while (i + 1 + used <= end && free < dn) { const x = ev[i + 1 + used++]; if (!x.gr) free += nomLen(x); }
    if (free < dn) { e.d = old.d; e.dots = old.dots; return false; }
    ev.splice(i + 1, used, ...(free > dn ? asRests(decompose(free - dn), e.tup) : []));
    fixTie(ev, i);
    return true;
  }
  tellLost(n) { if (n && this.hooks.toast) this.hooks.toast(`${n} folgende ${n === 1 ? 'Note' : 'Noten'} überschrieben – Rückgängig mit ↶ / Strg+Z`, 2400); }
  setDur(d) {
    this.cur.d = d;
    this.cur.dots = 0;
    const ts = this.selByUser ? this.targets() : [];
    if (ts.length) { const x0 = crossingTuplets(this.sc); this.snapshot(); this.refit(ts, (e) => { e.d = d; e.dots = 0; }); this.commit(x0); }
    else this.notify();
  }
  toggleDot(dbl = false) {
    this.cur.dots = dbl ? (this.cur.dots === 2 ? 0 : 2) : this.cur.dots ? 0 : 1;
    const ts = this.selByUser ? this.targets() : [];
    if (ts.length) { const x0 = crossingTuplets(this.sc); this.snapshot(); this.refit(ts, (e) => { const o = e.dots; e.dots = this.cur.dots; if (nomLen(e) % 3) e.dots = o; }); this.commit(x0); } else this.notify();
  }
  // n = 3 triplet, 2 duplet, 5 quintuplet, 6 sextuplet, 7 septuplet …; the same again switches it off.
  // One selected note is divided (note + rests to fill in), several notes become the group.
  toggleTup(n = 3) {
    const want = n === 3 ? true : n;
    const ts = (this.selByUser ? this.targets() : []).filter((e) => !e.gr);
    if (!ts.length) { this.cur.tup = this.cur.tup === want ? false : want; this.tupCount = 0; this.notify(); return; }
    const x0 = crossingTuplets(this.sc);
    this.snapshot();
    this.cur.tup = false; this.tupCount = 0;
    if (ts.every((e) => e.tup === want)) {
      const all = new Set(ts);
      for (const { ev } of this.lists()) { const g = tupGroups(ev); ev.forEach((e, i) => { if (ts.includes(e)) { const b = groupEnd(ev, i, g); for (let k = groupStart(ev, i, g); k <= b; k++) if (!ev[k].gr) all.add(ev[k]); } }); }
      this.refit([...all], (e) => { delete e.tup; delete e.tl; });
      this.commit(x0);
      return;
    }
    const plain = new Set(ts.filter((e) => !e.tup));
    let small = false;
    for (const { ev } of this.lists()) for (let i = ev.length - 1; i >= 0; i--) {
      const e = ev[i];
      if (!plain.has(e) || plain.has(ev[i - 1]) || plain.has(ev[i + 1])) continue;
      plain.delete(e);
      const r = tupRatio({ tup: want }), v = VALUES.find(([l]) => l ===  nomLen(e) / r[1]);
      if (!v) { small = true; continue; }
      e.d = v[1]; e.dots = v[2]; e.tup = want; delete e.tie;
      ev.splice(i + 1, 0, ...Array.from({ length: r[0] - 1 }, () => ({ d: v[1], dots: v[2], tup: want, rest: true, n: [] })));
    }
    if (plain.size) this.refit([...plain], (e) => { e.tup = want; });
    if (small && this.hooks.toast) this.hooks.toast('Dieser Notenwert lässt sich so nicht weiter teilen');
    this.commit(x0);
  }
  // add one tone to the selected chord / note (hint "missing chord tone")
  addToChord(m) {
    const e = this.selEv();
    if (!e || e.rest) return false;
    this.snapshot();
    if (!e.n.some((n) => n.m === m)) e.n.push({ m, p: 0 });
    e.n.sort((a, b) => a.m - b.m);
    this.changed();
    this.audition(e.n.map((n) => n.m));
    return true;
  }
  // the selected notes (all of a chord or single chord notes) by semitones; ±12 = octave
  transposeSel(semi, pref) {
    const tn = this.targetNotes();
    if (!tn.length) return;
    this.snapshot();
    const F = this.fifthsHere();
    const ka = keyAlter(F);
    tn.forEach(({ n }) => {
      if (this.isPerc()) { n.m = drumShift(n.m, Math.sign(semi) * (Math.abs(semi) === 12 ? 4 : 1)); return; }
      n.m += semi;
      if (Math.abs(semi) === 12) return;
      n.p = pref != null ? pref : semi > 0 ? 1 : -1;
      const s0 = spell(n.m, F, 0); if (s0.alter === ka[s0.step]) n.p = 0; // keep diatonic notes plain
    });
    if (!this.isPerc()) this.apart(tn, semi, (m, d) => m + d);
    this.refreshNotes(tn);
    this.changed();
    this.auditionSel(tn);
  }
  // move notes by scale steps (used by Alt+arrows and drag)
  stepSel(steps) {
    const tn = this.targetNotes();
    if (!tn.length) return;
    this.snapshot();
    const F = this.fifthsHere();
    tn.forEach(({ n }) => { n.m = this.shiftM(n.m, steps, F); n.p = 0; });
    this.apart(tn, steps, (m, d) => this.shiftM(m, d, F));
    this.refreshNotes(tn);
    this.changed();
    this.auditionSel(tn, 0.3);
  }
  // play what was just changed when it is one chord / note
  auditionSel(tn, dur = 0.5) {
    if (new Set(tn.map((x) => x.e)).size === 1) this.audition(tn.map((x) => x.n.m), dur);
  }
  enharmonic() {
    const tn = this.targetNotes();
    if (!tn.length) return;
    this.snapshot();
    const F = this.fifthsHere();
    tn.forEach(({ n }) => { const s = spell(n.m, F, n.p || 0); n.p = s.alter > 0 ? -1 : s.alter < 0 ? 1 : (F >= 0 ? -1 : 1); });
    this.changed();
  }
  // tie: to the following note of the same pitch – or, like other notation programs, a new tied
  // note of the same pitch (current note value) right after the selected one
  toggleTie() {
    const e = this.selEv();
    if (!e || e.rest) return;
    const nx = this.ev[this.sel + 1];
    const same = nx && !nx.rest && nx.n.length && e.n.every((n) => nx.n.some((q) => q.m === n.m));
    if (e.tie || same) { this.snapshot(); e.n.forEach((n) => { delete n.nt; }); if (e.tie) delete e.tie; else e.tie = true; this.changed(); return; }
    if (nx && !nx.rest) { this.hooks.toast && this.hooks.toast('Ein Haltebogen verbindet zwei gleiche Töne. Die nächste Note ist eine andere. Für verschiedene Töne: Bindebogen (S).', 3600); return; }
    const i = this.sel;
    const keepSel = this.selByUser;
    this.selByUser = false; // the new note goes after the selected one
    if (this.insert(e.n.map((n) => n.m))) { this.ev[i].tie = true; this.ev[this.sel].n = e.n.map((n) => ({ ...n })); this.changed(); }
    else this.selByUser = keepSel;
  }
  toggleArt(a) {
    const ts = this.targets();
    if (!ts.length) return;
    if (a === 'arpeggiate' && !ts.some((e) => e.n.length > 1 || (e.art || []).includes(a))) { this.hooks.toast && this.hooks.toast('Ein Arpeggio braucht einen Akkord. Weitere Töne: Umschalt + Buchstabe oder „Akkord“.', 3200); return; }
    this.snapshot();
    const down = a === 'arpeggiate' && (ts[0].art || []).includes(a) && !ts[0].arD; // upwards, again = downwards, again = off
    const on = down || !(ts[0].art || []).includes(a);
    ts.forEach((e) => {
      if (a === 'arpeggiate') { if (down && !e.rest) e.arD = true; else delete e.arD; }
      e.art = (e.art || []).filter((x) => x !== a);
      if (on && !e.rest) e.art.push(a);
      if (!e.art.length) delete e.art;
    });
    this.changed();
  }
  // glissando from the selected note(s) to the next note: straight line, again = wavy line, again = off
  toggleGliss() {
    const ts = this.targets().filter((e) => !e.rest);
    if (!ts.length) return null;
    this.snapshot();
    const next = !ts[0].gl ? true : ts[0].gl === true ? 'w' : null;
    ts.forEach((e) => { if (next) e.gl = next; else delete e.gl; });
    this.changed();
    return next;
  }
  // tremolo: 1–3 strokes through the stem (0 = none)
  setTremolo(n) {
    const ts = this.targets().filter((e) => !e.rest && !e.gr); if (!ts.length) return null;
    this.snapshot(); const on = ts[0].trem !== n;
    ts.forEach((e) => { if (on && n) e.trem = n; else delete e.trem; }); this.changed(); return on ? n : 0;
  }
  // ghost note: head in brackets, played softly. One chosen note of a chord alone, otherwise all of them
  toggleGhost() {
    const ts = this.targets().filter((e) => !e.rest); if (!ts.length) return null;
    this.snapshot(); const on = !ts.every((e) => e.n.every((n) => n.gh));
    ts.forEach((e) => e.n.forEach((n) => { if (on) n.gh = 1; else delete n.gh; })); this.changed(); return on;
  }
  // flam (1) or drag (2): short grace notes on the same drum before the selected notes, again = off
  toggleFlam(k = 1) {
    const ts = this.targets().filter((e) => !e.rest && !e.gr); if (!ts.length) return null;
    this.snapshot(); const l = this.ev, sel = l[this.sel], before = (e) => { const i = l.indexOf(e); let a = i; while (a > 0 && l[a - 1].gr) a--; return [a, i - a]; }, on = !ts.every((e) => before(e)[1] === k);
    ts.forEach((e) => { const [a, c] = before(e); l.splice(a, c, ...(on ? flams(e.n.map((n) => n.m), k) : [])); });
    if (sel) this.sel = l.indexOf(sel); this.anchor = null; this.msel = []; this.changed(); return on;
  }
  // sticking: right and left hand, chosen by the place in the bar (r on the beat), or the given hand; '' = none
  setSticking(h = 'auto') {
    const ts = this.targets().filter((e) => !e.rest && !e.gr); if (!ts.length) return null;
    this.snapshot(); const at = new Map(), L = layout(this.sc); let t = 0; this.ev.forEach((e) => { at.set(e, t); t += evLen(e); });
    const need = ts.map((e) => at.get(e)), grid = need.every((x) => x % 24 === 0) ? 24 : need.every((x) => x % 12 === 0) ? 12 : need.every((x) => x % 8 === 0) ? 8 : 6;
    ts.forEach((e, i) => { if (!h) delete e.fing; else e.fing = h !== 'auto' ? h : (grid === 8 ? i : Math.round((at.get(e) - L.mStart[L.measAt(at.get(e))]) / grid)) % 2 ? 'L' : 'R'; });
    this.changed(); return h;
  }
  // tremolo between the selected note and the next one, again = off
  tremoloPair(n = 3) {
    const i = this.ev.indexOf(this.targets()[0]), e = this.ev[i], x = this.ev[i + 1]; if (!e || !x || e.rest || x.rest || e.gr || x.gr || evLen(e) !== evLen(x)) return null;
    this.snapshot(); const on = !(e.trS && x.trE);
    for (const q of [e, x]) { delete q.trS; delete q.trE; if (on) delete q.trem; }
    if (on) { e.trS = n; x.trE = true; } this.changed(); return on;
  }
  // ossia: the selected bars of this staff once more, small and silent, on a staff of its own above the part
  addOssia() {
    const r = this.range(); if (!r) return null;
    const L = layout(this.sc), me = L.staves[this.staff];
    if (this.sc.parts[me.pi].ossia) return 'is';
    const mA = L.measAt(this.timeOf(this.staff, r[0] - 1, this.voice)), mB = L.measAt(this.timeOf(this.staff, r[1] - 1, this.voice)), t0 = L.mStart[mA], t1 = L.mStart[mB] + L.mLen[mB];
    this.snapshot();
    const copy = L.pv[0][this.staff].filter((q) => q.t >= t0 && q.t < t1 && q.first).map((q) => { const e = JSON.parse(JSON.stringify(q.e)); ['ch', 'lyr', 'ly2', 'ly3', 'ly4', 'ly5', 'ly6', 'dyn', 'ott', 'ottE', 'rp', 'hp', 'hpE', 'ped', 'pedE', 'txt', 'xs'].forEach((k) => delete e[k]); if (!e.gr) e.cue = true; return e; });
    const first = copy.find((e) => !e.rest) || copy[0]; if (first) first.txt = 'ossia';
    const old = this.sc.parts[me.pi - 1];
    const rests = (d) => (d > 0 ? decompose(d).map((p) => ({ d: p.d, dots: p.dots, rest: true, n: [] })) : []);
    if (old && old.ossia) { // one ossia staff per part: replace these bars in it
      const ev = old.staves[0].ev, a = [], b = []; let t = 0; ev.forEach((e) => { const l = evLen(e); if (t < t0) a.push(e); else if (t >= t1) b.push(e); t += l; });
      const la = a.reduce((x, e) => x + evLen(e), 0); old.staves[0].ev = [...a, ...rests(t0 - la), ...copy, ...b];
    } else {
      this.sc.parts.splice(me.pi, 0, { name: 'Ossia', ossia: true, staves: [{ clef: me.s.clef, ev: [...rests(t0), ...copy] }], ...(this.sc.parts[me.pi].trans ? { trans: this.sc.parts[me.pi].trans } : {}) });
    }
    this.staff = L.staves.findIndex((x) => x.pi === me.pi) + 0; this.voice = 0; this.sel = this.indexAt(this.staff, t0 + 1, 0); this.anchor = null;
    this.changed(); return true;
  }
  // cue notes: small and silent
  toggleCue() {
    const ts = this.targets().filter((e) => !e.gr); if (!ts.length) return null;
    this.snapshot(); const on = !ts[0].cue; ts.forEach((e) => { if (on) e.cue = true; else delete e.cue; }); this.changed(); return on;
  }
  // write notes on the neighbouring staff of the same instrument (they stay in their voice)
  crossStaff() {
    const { L } = this.measHere(), me = L.staves[this.staff], n = this.sc.parts[me.pi].staves.length; if (n < 2) return 'one';
    const ts = this.targets().filter((e) => !e.rest); if (!ts.length) return null;
    this.snapshot(); const on = !ts[0].xs, d = me.si + 1 < n ? 1 : -1; ts.forEach((e) => { if (on) e.xs = d; else delete e.xs; }); this.changed(); return on ? (d > 0 ? 'down' : 'up') : false;
  }
  // bars m0…m1 become one bar of free length (quarters: at least what is in it, more = rests at its end); null = ordinary bar again
  cadenza(m0, m1, len) {
    const L = layout(this.sc), sum = L.mStart[m1] + L.mLen[m1] - L.mStart[m0], M = this.sc.meas || (this.sc.meas = {});
    const t1 = L.mStart[m1] + L.mLen[m1];
    this.snapshot();
    const insertAt = (t, d) => { for (const { ev } of this.lists()) { let acc = 0, i = 0; while (i < ev.length && acc < t) { acc += evLen(ev[i]); i++; } if (acc < t || i >= ev.length) continue; ev.splice(i, 0, ...decompose(d).map((p) => ({ d: p.d, dots: p.dots, rest: true, n: [] }))); } };
    if (len == null) {
      // back to the metre: the time is cut into ordinary bars, the last one filled up
      const ord = measLenOf(L.mTime[m0][0], L.mTime[m0][1]), k = Math.max(1, Math.ceil(sum / ord - 1e-6)); if (k * ord > sum) insertAt(t1, k * ord - sum);
      const a = { ...(M[m0] || {}) }; delete a.cad; if (k > 1) this.shiftMeas(m0 + 1, k - 1);
      if (Object.keys(a).length) this.sc.meas[m0] = a; else delete this.sc.meas[m0];
    } else {
      const want = Math.max(sum, len); if (want > sum) insertAt(t1, want - sum);
      const end = M[m1] || {}, a = { ...(M[m0] || {}), cad: want }; if (m1 > m0 && end.bar) a.bar = end.bar;
      for (let m = m0 + 1; m <= m1; m++) delete M[m];
      if (m1 > m0) this.shiftMeas(m0 + 1, -(m1 - m0));
      this.sc.meas[m0] = a;
    }
    this.changed();
  }
  // rhythm slashes (lead sheets): the selected notes become slashes on the middle line and play the chord in force;
  // selected rests become one slash per beat (without stems). Again = normal notes.
  slashes() {
    const r = this.range();
    if (!r) return null;
    const mid = (gi, ei) => { const [st, oc] = MID_LINE[this.clefAt(gi, ei)] || MID_LINE.G; return (oc + 1) * 12 + STEP_PC[st]; };
    const sel = this.ev.slice(r[0], r[1] + 1);
    const off = sel.length && sel.every((e) => e.sl || e.rest) && sel.some((e) => e.sl);
    this.snapshot();
    if (off) { sel.forEach((e) => { delete e.sl; }); this.changed(); return false; }
    const L = layout(this.sc);
    const out = [];
    let t = this.timeOf(this.staff, r[0] - 1, this.voice);
    sel.forEach((e, k) => {
      const len = evLen(e);
      const m = mid(this.staff, r[0] + k);
      if (e.rest && !e.gr) {
        const [b, bt] = L.mTime[L.measAt(t)];
        const beat = bt === 8 && b % 3 === 0 ? 72 : (4 * DIV) / bt;
        const bd = decompose(beat)[0];
        let left = len;
        while (left >= beat && bd) { out.push({ d: bd.d, dots: bd.dots, rest: false, sl: 'b', n: [{ m, p: 0 }] }); left -= beat; }
        if (left > 0) decompose(left).forEach((x) => out.push({ d: x.d, dots: x.dots, rest: true, n: [] }));
      } else if (!e.gr) { e.sl = true; e.n = [{ m, p: 0 }]; delete e.tie; out.push(e); } else out.push(e);
      t += len;
    });
    this.ev.splice(r[0], sel.length, ...out);
    this.sel = r[0] + out.length - 1; this.anchor = r[0];
    this.changed();
    return true;
  }
  // beams by hand: 'break' = the beam starts anew at this note, 'join' = beamed to the note before it
  setBeam(mode) {
    const ts = this.targets().filter((e) => !e.rest && !e.gr);
    if (!ts.length) return false;
    this.snapshot();
    if (mode === 'join') ts.forEach((e, i) => { if (i || ts.length === 1) e.bm = 'join'; else delete e.bm; });
    else if (mode === 'break') { const on = ts[0].bm !== 'break'; ts.forEach((e) => { if (on) e.bm = 'break'; else delete e.bm; }); }
    else ts.forEach((e) => delete e.bm);
    this.changed();
    return true;
  }
  // cautionary accidental (Warnvorzeichen) on / off
  toggleCaution() {
    const tn = this.targetNotes();
    if (!tn.length) return null;
    this.snapshot();
    const next = tn[0].n.ca ? null : 'c';
    tn.forEach(({ n }) => { if (next) n.ca = next; else delete n.ca; });
    this.changed();
    return next;
  }
  setDyn(d) { const e = this.range() ? this.ev[this.range()[0]] : null; if (!e) return; this.snapshot(); e.dyn = d || undefined; this.changed(); }
  setLyric(t) { const e = this.selEv(); if (!e || e.rest) return false; this.snapshot(); const k = this.verse === 1 ? 'lyr' : 'ly' + this.verse; if (t) e[k] = t; else delete e[k]; this.changed(); return true; }
  getLyric() { const e = this.selEv(); return (e && lyrOf(e, this.verse)) || ''; }
  setChord(ch) { const e = this.selEv(); if (!e) return false; this.snapshot(); if (ch) e.ch = ch; else { delete e.ch; delete e.fb; } this.changed(); return true; }
  // thorough-bass figures under a note ("6", "6/5", "4-3")
  setFig(t) { const e = this.selEv(); if (!e || e.rest) return false; this.snapshot(); if (t) e.fb = t; else delete e.fb; this.changed(); return true; }
  figTones(e) { const L = this.lay || layout(this.sc), low = Math.min(...e.n.map((n) => n.m)); return this.hooks.figured ? this.hooks.figured(e.fb, low, L.mKey[L.measAt(Math.max(0, this.timeOf(this.staff, this.sel - 1, this.voice)))] || 0) : []; }
  nextNote() { for (let i = this.sel + 1; i < this.ev.length; i++) if (!this.ev[i].rest) { this.sel = i; this.anchor = null; this.render(); this.notify(); return true; } return false; }
  accOn(n, a) { const F = this.fifthsHere(), s = spell(n.m, F, n.p || 0); n.m = (s.oct + 1) * 12 + STEP_PC[s.step] + a; n.p = keyAlter(F)[s.step] === a ? 0 : a; }
  // written accidental of the selected notes: -1 flat, 0 natural, 1 sharp; the place on the staff stays
  setAcc(a) {
    const tn = this.targetNotes(); if (!tn.length || this.isPerc()) return;
    const was = tn.map(({ n }) => ({ ...n })); this.snapshot(); tn.forEach(({ n }) => this.accOn(n, a));
    if (tn.length === 1 && tn[0].e.n.some((q) => q !== tn[0].n && q.m === tn[0].n.m)) { Object.assign(tn[0].n, was[0]); this.undoStack.pop(); this.hooks.toast && this.hooks.toast('Diesen Ton hat der Akkord schon.', 2000); return; }
    this.refreshNotes(tn); this.changed(); this.auditionSel(tn);
  }
  // the bar around the selected event: list, index, first index behind the bar (null when something reaches over the bar line)
  barRoom(tup = false) {
    const e = this.selEv(); if (!e || e.gr || (e.tup && !tup)) return null;
    const L = layout(this.sc), ev = this.ev, i = this.sel, m = L.measAt(this.timeOf(this.staff, i - 1, this.voice)), end = L.mStart[m] + L.mLen[m];
    let t = this.timeOf(this.staff, i - 1, this.voice), z = i; while (z < ev.length && t < end) t += evLen(ev[z++]);
    return t > end + 0.5 ? null : { ev, i, z, free: Math.max(0, end - t) };
  }
  // take a note out: the rest of the bar moves up, a rest fills its end
  removeShift() {
    this.oneVoice(); const r = this.barRoom(); if (!r) { this.del(); return; }
    this.snapshot(); const len = evLen(r.ev[r.i]);
    r.ev.splice(r.i, 1); const add = decompose(len).map((p) => ({ d: p.d, dots: p.dots, rest: true, n: [] })); r.ev.splice(r.z - 1, 0, ...add);
    mergeRests(this.sc, r.ev, r.i, r.z - 2 + add.length); fixTie(r.ev, r.i - 1); fixSlurs(r.ev);
    this.msel = []; this.anchor = null; this.sel = Math.min(r.i, r.ev.length - 1); this.changed();
  }
  // a note after the selected one, as long as it; the bar needs rests at its end. false: no room
  insertNext() {
    const r = this.barRoom(), e = this.selEv(); if (!r) return false;
    const len = evLen(e); let k = r.z, got = r.free; while (got < len && k - 1 > r.i && plainRest(r.ev[k - 1]) && !r.ev[k - 1].tup) got += evLen(r.ev[--k]);
    if (got < len) return false;
    this.snapshot(); const n = { d: e.d, dots: e.dots || 0, rest: false, n: e.rest ? [{ m: this.refPitch(), p: 0 }] : e.n.map((q) => ({ ...q })) };
    r.ev.splice(k, r.z - k, ...(k < r.z ? decompose(got - len).map((p) => ({ d: p.d, dots: p.dots, rest: true, n: [] })) : [])); r.ev.splice(r.i + 1, 0, n);
    fixTie(r.ev, r.i); this.msel = []; this.anchor = null; this.sel = r.i + 1; this.selByUser = true; this.changed(); this.audition(n.n.map((q) => q.m)); return true;
  }
  // the selected note and the two after it become a triplet of this value (d), a triplet gets another value, '' = none.
  // The rest of the bar moves up; rests at the end of the bar give or take the room. Returns '' or why it does not work
  tripletOf(d) {
    const r = this.barRoom(true), e = this.selEv(); if (!r || !e || e.gr) return 'Hier geht das nicht.'; const { ev } = r, sum = (l) => l.reduce((s, q) => s + (q.gr ? 0 : evLen(q)), 0);
    let a = r.i, b = r.i, part; const copy = (l) => l.map((q) => ({ ...q }));
    if (e.tup === true) { // the whole group
      const g = tupGroups(ev); a = groupStart(ev, r.i, g); b = groupEnd(ev, r.i, g); if (b >= r.z) return 'Hier geht das nicht.';
      part = copy(ev.slice(a, b + 1)); const n = part.filter((q) => !q.gr), base = Math.round(n.reduce((s, q) => s + nomLen(q), 0) / 3);
      if (!d) part.forEach((q) => { delete q.tup; delete q.tl; });
      else for (const q of n) { const v = VALUES.find(([l]) => l ===  (nomLen(q) * DUR[d].div) / base); if (!v) return 'So kurz geht es hier nicht.'; q.d = v[1]; q.dots = v[2]; delete q.tl; }
    } else {
      if (!d) return ''; if (e.tup) return 'Die Note gehört schon zu einer anderen X-tole.';
      let n = 1; while (n < 3 && b + 1 < r.z && !ev[b + 1].tup) if (!ev[++b].gr) n++; while (ev[b].gr) b--;
      part = copy(ev.slice(a, b + 1)); part.forEach((q) => { if (q.gr) return; q.d = d; q.dots = 0; q.tup = true; delete q.tl; });
      for (; n < 3; n++) part.push({ d, dots: 0, tup: true, rest: true, n: [] });
    }
    let need = sum(part) - sum(ev.slice(a, b + 1)), z = r.z, got = 0, back = [];
    if (need > r.free + 0.5) { need -= r.free; while (got < need - 0.5 && z - 1 > b && plainRest(ev[z - 1]) && !ev[z - 1].tup) got += evLen(ev[--z]); if (got < need - 0.5) return 'Der Takt ist voll. Kürze zuerst eine Note oder entferne eine.'; back = decompose(Math.round(got - need)); }
    else if (need < -0.5) back = decompose(Math.round(-need));
    this.snapshot(); const on = part[r.i - a]; ev.splice(z, r.z - z, ...back.map((p) => ({ d: p.d, dots: p.dots, rest: true, n: [] }))); ev.splice(a, b - a + 1, ...part); tupGroups(ev);
    for (let i = Math.max(0, a - 1); i < a + part.length; i++) fixTie(ev, i); fixSlurs(ev);
    this.msel = []; this.anchor = null; this.sel = ev.indexOf(on); this.selByUser = true; this.changed(); return '';
  }
  // the slur that starts at the selected note: { i, j } event numbers
  bowAt() { const ev = this.ev, i = this.sel; if (!ev[i] || !ev[i].slS) return null; let j = i + 1; while (j < ev.length && !ev[j].slE) j++; return j < ev.length ? { i, j } : null; }
  // by: 0 = on (to the next note) or off, 1 = one note longer, -1 = shorter
  bow(by = 0) {
    const ev = this.ev, e = this.selEv(), next = (i, dir) => { let k = i + dir; while (ev[k] && (ev[k].rest || ev[k].gr)) k += dir; return ev[k] ? k : -1; }, B = this.bowAt(); if (!e || e.rest || e.gr) return 'Ein Bogen beginnt an einer Note.';
    if (!by) { if (B) { this.snapshot(); delete ev[B.i].slS; delete ev[B.j].slE; } else { const k = next(this.sel, 1); if (k < 0) return 'Danach kommt keine Note mehr.'; if (ev[k].slE) return 'Bei der nächsten Note endet schon ein Bogen.'; this.snapshot(); if (ev[this.sel].slS) delete ev[this.sel].slS; for (let q = this.sel - 1; q >= 0 && !ev[q].slE; q--) if (ev[q].slS) { e.slE = true; break; } e.slS = true; ev[k].slE = true; } }
    else { if (!B) return ''; const k = next(B.j, by); if (k < 0 || k <= B.i) return 'Weiter geht es nicht.'; if (by > 0 && (ev[B.j].slS || ev[k].slE)) return 'Dort steht schon ein Bogen.'; this.snapshot(); delete ev[B.j].slE; ev[k].slE = true; }
    fixSlurs(ev); this.changed(); return '';
  }
  // the selected note, chord or rest changes places with its neighbour in the bar (dir -1 = earlier, 1 = later).
  // Words and slurs stay at their place in the bar when two notes are exchanged. Returns '' or why it does not work
  moveInBar(dir) {
    if (!this.selEv() || this.selEv().gr) return 'Vorschlagsnoten lassen sich nicht einzeln verschieben.'; this.oneVoice(); const e = this.selEv(), ev = this.ev;
    const L = layout(this.sc), T = (i) => this.timeOf(this.staff, i - 1, this.voice), head = (i) => { while (i > 0 && ev[i - 1].gr) i--; return i; };
    // grace notes go with their note; a tuplet is moved as a whole
    const tupLen = (a, b) => { let s = 0; for (let i = a; i <= b; i++) s += evLen(ev[i]); return s; }, whole = (x) => Math.abs(x / 6 - Math.round(x / 6)) < 0.01;
    const block = (i) => { // [from, to] of what moves together
      if (!ev[i].tup) return [head(i), i];
      const same = (j) => ev[j] && (ev[j].gr || ev[j].tup === ev[i].tup); let g0 = i; while (same(g0 - 1)) g0--;
      for (let a = g0; a < ev.length && same(a);) { let b = a; while (same(b + 1) && (ev[b].gr || !whole(tupLen(a, b)) || tupLen(a, b) < 24)) b++; if (i >= a && i <= b) return [a, b]; a = b + 1; }
      return [i, i];
    };
    const inTup = (j) => ev[j] && ev[j].tup && ev[j].tup === e.tup; let A = [head(this.sel), this.sel], j = dir < 0 ? A[0] - 1 : A[1] + 1; while (dir > 0 && ev[j] && ev[j].gr) j++;
    if (!ev[j]) return dir < 0 ? 'Davor steht nichts mehr.' : 'Danach kommt nichts mehr.';
    let B; if (e.tup) { const G = block(this.sel); if (inTup(j) && j >= G[0] && j <= G[1]) B = [head(j), j]; else { A = G; const k = dir < 0 ? G[0] - 1 : G[1] + 1; if (!ev[k]) return 'Weiter geht es hier nicht.'; let q = k; while (dir > 0 && ev[q] && ev[q].gr) q++; B = block(q); } } else B = block(j);
    const a = dir < 0 ? B : A, b = dir < 0 ? A : B, m = L.measAt(T(a[0])), end = T(b[1]) + evLen(ev[b[1]]);
    if (L.measAt(T(b[1])) !== m || end > L.mStart[m] + L.mLen[m] + 0.5) return dir < 0 ? 'Die Note steht schon ganz vorn im Takt.' : 'Die Note steht schon ganz hinten im Takt.';
    this.snapshot();
    keepPlace(ev, a, b);
    ev.splice(a[0], b[1] - a[0] + 1, ...ev.slice(b[0], b[1] + 1), ...ev.slice(a[1] + 1, b[0]), ...ev.slice(a[0], a[1] + 1));
    [a[0] - 1, ...Array(b[1] - a[0] + 1).fill(0).map((_, i) => a[0] + i)].forEach((i) => { if (i >= 0) fixTie(ev, i); }); fixSlurs(ev);
    this.msel = []; this.anchor = null; this.sel = ev.indexOf(e); this.selByUser = true; this.changed(); return '';
  }
  // a rest in front of the selected event, as long as it; takes the room from the rests at the end of the bar
  insertRestBefore() {
    const r = this.barRoom(), e = this.selEv(); if (!r) return false;
    const len = evLen(e); let k = r.z, got = r.free; while (got < len && k - 1 > r.i && plainRest(r.ev[k - 1]) && !r.ev[k - 1].tup) got += evLen(r.ev[--k]);
    if (got < len) return false;
    this.snapshot(); r.ev.splice(k, r.z - k, ...(k < r.z ? decompose(got - len).map((p) => ({ d: p.d, dots: p.dots, rest: true, n: [] })) : []));
    let i = r.i; while (i > 0 && r.ev[i - 1].gr) i--; const n = { d: e.d, dots: e.dots || 0, rest: true, n: [] }; if (r.ev[i].clef != null) { n.clef = r.ev[i].clef; delete r.ev[i].clef; }
    r.ev.splice(i, 0, n); fixTie(r.ev, i - 1); this.msel = []; this.anchor = null; this.sel = i; this.selByUser = true; this.changed(); return true;
  }
  // where the selected event is on the screen
  selRect(ei = this.sel) {
    const svg = this.el.querySelector('svg'); if (!svg || !this.lay || ei < 0) return null;
    const q = (this.lay.pv[this.voice || 0][this.staff] || []).find((x) => x.ei === ei); if (!q) return null;
    const it = this.noteItems().filter((x) => x.gi === this.staff && x.v === (this.voice || 0) && x.t === q.t); if (!it.length) return null;
    const r = svg.getBoundingClientRect(), u = 10 * this.osmd.zoom, ys = it.map((x) => x.y);
    return { x: r.left + it[0].x * u, top: r.top + Math.min(...ys) * u, bottom: r.top + Math.max(...ys) * u };
  }
  toRest() {
    const ts = this.targets().filter((e) => !e.gr); if (!ts.length) return; this.snapshot(); const toR = !ts[0].rest;
    ts.forEach((e) => { e.rest = toR; if (toR) { e.n = []; Object.keys(e).forEach((k) => { if (/^ly/.test(k) || ['tie', 'art', 'arD', 'fing', 'gl', 'sl', 'bm', 'trem', 'cue'].includes(k)) delete e[k]; }); } else e.n = [{ m: this.refPitch(), p: 0 }]; });
    if (toR) this.staves.forEach((s) => VKEY.forEach((k) => (s[k] || []).forEach((e, i, l) => { if (e.tie && l[i + 1] && l[i + 1].rest) delete e.tie; }))); // no tie into the silence
    this.changed();
  }
  // notes become rests, so everything behind them stays in its measure; at the very end of the
  // staff they are really removed (typing back). Strg+Entf removes whole measures.
  del() {
    const multi = this.msel.length > 0, typing = !multi && !this.selByUser;
    const items = this.selItems();
    if (!items.length) return;
    const r = multi ? null : this.range();
    const atEnd = r && r[1] >= this.ev.length - 1;
    const evs = items.map((s) => ({ s, e: this.list(s.gi, s.v || 0)[s.ei] })).filter((x) => x.e);
    if (!atEnd && evs.every(({ e }) => plainRest(e))) {
      if (typing) { this.sel = r[0] - 1; this.render(); this.notify(); return; }
      this.hooks.toast && this.hooks.toast('Hier sind schon Pausen – ganze Takte löschen: Strg+Entf oder Takt → „Takt löschen“', 2600);
      return;
    }
    this.snapshot();
    if (atEnd) {
      const g = tupGroups(this.ev), cut = r[0];
      const inGroup = g[cut] && !g[cut].start && g[groupEnd(this.ev, cut, g)].stop;
      if (!inGroup) {
        this.ev.splice(cut);
        fixTie(this.ev, cut - 1); if (this.ev[cut - 1] && !this.ev[cut]) delete this.ev[cut - 1].tie;
        fixSlurs(this.ev);
        this.sel = cut - 1; this.anchor = null;
        this.changed();
        return;
      }
    }
    const byList = new Map();
    for (const { s, e } of evs) {
      const ev = this.list(s.gi, s.v || 0);
      if (!byList.has(ev)) byList.set(ev, new Map());
      const m = byList.get(ev);
      if (s.ni != null && !e.rest) { if (m.get(e) !== null) m.set(e, (m.get(e) || new Set()).add(e.n[s.ni])); } else m.set(e, null);
    }
    for (const [ev, m] of byList) {
      const gone = new Set();
      for (const [e, ns] of m) {
        if (ns && ns.size < e.n.length) { e.n = e.n.filter((n) => !ns.has(n)); continue; }
        if (e.gr) { ev.splice(ev.indexOf(e), 1); continue; }
        if (e.rest) ['ch', 'fb', 'txt', 'txtBelow', 'dyn', 'art'].forEach((k) => delete e[k]);
        else {
          e.rest = true; e.n = [];
          Object.keys(e).forEach((k) => { if (/^ly/.test(k) || ['tie', 'art', 'slS', 'slE', 'fing', 'gl', 'sl', 'bm', 'dyn'].includes(k)) delete e[k]; });
        }
        gone.add(e);
      }
      for (let b = ev.length - 1; b >= 0; b--) {
        if (!gone.has(ev[b])) continue;
        let a = b; while (a > 0 && gone.has(ev[a - 1])) a--;
        mergeRests(this.sc, ev, a, b);
        fixTie(ev, a - 1);
        b = a;
      }
      fixSlurs(ev);
    }
    if (multi) { const s = this.msel[0]; this.staff = s.gi; this.voice = s.v || 0; this.msel = []; this.sel = Math.min(s.ei, this.ev.length - 1); }
    else {
      this.sel = typing ? r[0] - 1 : Math.min(r[0], this.ev.length - 1);
      // typing back the first note of a tuplet at the end takes its empty places along
      const rest = this.ev.slice(this.sel + 1);
      if (typing && rest.some((e) => e.tup) && rest.every(plainRest)) popRests(this.ev);
    }
    this.anchor = null;
    this.changed();
  }
  move(dx, extend = false) {
    this.msel = [];
    if (extend) { if (this.anchor == null) this.anchor = this.sel; } else this.anchor = null;
    this.sel = Math.max(-1, Math.min(this.ev.length - 1, this.sel + dx));
    if (extend && this.sel < 0) this.sel = 0;
    this.selByUser = true;
    this.render(); this.notify();
    this.hooks.onPre && this.hooks.onPre();
    const e = this.selEv(); if (e && !e.rest && !extend) this.audition(e.n.map((n) => n.m), 0.3);
  }
  selectAll() { if (!this.ev.length) return; this.msel = []; this.anchor = 0; this.sel = this.ev.length - 1; this.selByUser = true; this.render(); this.notify(); }
  clearRange() { if (this.anchor == null) return; this.anchor = null; this.render(); this.notify(); }
  setStaff(gi, voice = this.voice) {
    // keep the time position when switching staves / voices
    const t = this.timeOf(this.staff, this.sel, this.voice);
    this.staff = Math.max(0, Math.min(this.staves.length - 1, gi));
    this.voice = voice; this.msel = [];
    this.sel = this.indexAt(this.staff, t, this.voice);
    this.anchor = null;
    this.render(); this.notify();
  }
  setVoice(v) {
    if (v === this.voice) return;
    // voice 2 starts empty: fill with rests up to the selection so the next note lands in place
    const t = this.timeOf(this.staff, this.sel, this.voice) - (this.selEv() ? evLen(this.selEv()) : 0);
    const L2 = this.list(this.staff, v);
    const have = L2.reduce((a, e) => a + evLen(e), 0);
    if (v && have < t) { this.snapshot(); decompose(t - have).forEach((p) => L2.push({ d: p.d, dots: p.dots, rest: true, n: [] })); }
    this.voice = v;
    this.sel = this.indexAt(this.staff, t, v);
    if (this.sel >= 0 && this.timeOf(this.staff, this.sel, v) > t) this.sel--;
    this.anchor = null;
    this.changed();
    this.hooks.toast && this.hooks.toast(`Stimme ${v + 1} (Hälse nach ${v % 2 ? 'unten' : 'oben'})${this.isMuted(this.staff, v) ? ' – stumm' : ''}`);
  }
  // mute: a single voice (gi:v) or a whole staff (gi:*); kept with the score
  isMuted(gi, v) { const m = (this.sc && this.sc.muted) || []; return m.includes(gi + ':*') || m.includes(gi + ':' + v); }
  toggleMute(gi = this.staff, v = this.voice, whole = false) {
    const k = gi + ':' + (whole ? '*' : v);
    const m = new Set(this.sc.muted || []);
    if (m.has(k)) m.delete(k); else m.add(k);
    if (m.size) this.sc.muted = [...m]; else delete this.sc.muted;
    this.save();
    if (this.play) { this.stopPlay(); this.startPlay(); }
    this.notify();
    return m.has(k);
  }
  timeOf(gi, ei, v = 0) { let t = 0; const ev = this.list(gi, v); for (let i = 0; i <= ei && i < ev.length; i++) t += evLen(ev[i]); return t; }
  indexAt(gi, t, v = 0) { let acc = 0; const ev = this.list(gi, v); for (let i = 0; i < ev.length; i++) { acc += evLen(ev[i]); if (acc >= t) return i; } return ev.length - 1; }
  setProps(p) {
    this.snapshot();
    Object.assign(this.sc, p);
    this.changed();
  }
  // a bar more at the end of the piece (not of this staff: another one may be longer, or its last rests are not written)
  addMeasureRests(n = 1) {
    this.snapshot();
    const len = (l) => (l || []).reduce((a, e) => a + evLen(e), 0), total = Math.max(0, ...this.staves.map((s) => Math.max(...VKEY.map((k) => len(s[k])))));
    const ev = this.staves[this.staff].ev, t = len(ev), have = total ? measures(this.sc, total).n : 0;
    const MS = measures(this.sc, total + (n + 2) * 16 * DIV), end = MS.starts[have + n];
    for (let m = 0; m < have + n; m++) { const a = Math.max(t, MS.starts[m]), b = MS.starts[m + 1]; if (b > a) decompose(b - a).forEach((p) => ev.push({ d: p.d, dots: p.dots, rest: true, n: [] })); }
    this.sel = this.voice ? this.indexAt(this.staff, end, this.voice) : ev.length - 1;
    this.anchor = null;
    this.changed();
  }

  // ----- notation: slurs, hairpins, text, grace notes, clefs, intervals -----
  // selected range, or the selected note plus the next note
  spanSel() {
    const r = this.range();
    if (!r) return null;
    if (r[1] > r[0]) return r;
    let j = r[0] + 1;
    while (this.ev[j] && (this.ev[j].rest || this.ev[j].gr)) j++;
    return this.ev[j] ? [r[0], j] : null;
  }
  toggleSlur() {
    const r = this.spanSel();
    if (!r) { this.hooks.toast && this.hooks.toast('Bindebogen: eine Note (bis zur nächsten) oder einen Bereich wählen'); return; }
    this.snapshot();
    const a = this.ev[r[0]], b = this.ev[r[1]];
    if (a.slS && b.slE) { delete a.slS; delete b.slE; } else { a.slS = true; b.slE = true; }
    this.changed();
  }
  setHairpin(type) {
    const r = this.spanSel();
    if (!r) { this.hooks.toast && this.hooks.toast('Crescendo/Decrescendo: Bereich wählen'); return; }
    this.snapshot();
    const a = this.ev[r[0]], b = this.ev[r[1]];
    if (a.hp === type && b.hpE) { delete a.hp; delete b.hpE; } else { a.hp = type; b.hpE = true; }
    this.changed();
  }
  setText(t, below = false) {
    const r = this.range();
    const e = r ? this.ev[r[0]] : null;
    if (!e) return false;
    this.snapshot();
    if (t) { e.txt = t; if (below) e.txtBelow = true; else delete e.txtBelow; } else { delete e.txt; delete e.txtBelow; }
    this.changed();
    return true;
  }
  /** footnote at the chosen note or rest: '' takes it away */
  setFootnote(t) { const e = this.selEv(); if (!e) return false; this.snapshot(); if (t) e.fn = t; else delete e.fn; this.changed(); return true; }
  addGrace(slash = true) {
    const e = this.selEv();
    if (!e || e.rest) { this.hooks.toast && this.hooks.toast('Vorschlag: zuerst die Hauptnote auswählen'); return; }
    this.snapshot();
    const g = { d: 'e', dots: 0, rest: false, gr: slash ? true : 'app', n: [{ m: diatonicShift(e.n[e.n.length - 1].m, 1, this.fifthsHere()), p: 0 }] };
    if (!slash) g.d = 'e';
    this.ev.splice(this.sel, 0, g);
    this.anchor = null; this.selByUser = true;
    this.changed();
    this.audition(g.n.map((n) => n.m), 0.2);
  }
  // clef of a whole staff. Treble clef -> the one with the 8 below: the notes stay where they are and sound an octave lower
  // (a tenor written in a plain treble clef); a line that is low already keeps its sound. true = an octave lower now
  staffClef(gi, c) {
    const st = this.staves[gi], all = ['ev', 'v2', 'v3', 'v4'].flatMap((k) => st[k] || []), M = all.flatMap((e) => (e.rest || !e.n ? [] : e.n.map((n) => n.m))).sort((a, b) => a - b);
    const low = st.clef === 'G' && c === 'G8' && M.length > 0 && M[M.length >> 1] >= 65;
    if (low) for (const e of all) (e.n || []).forEach((n) => { n.m -= 12; });
    st.clef = c; return low;
  }
  setClef(c) {
    const e = this.selEv();
    this.snapshot();
    if (!e || (this.sel === 0 && !this.voice)) { if (e) delete e.clef; if (this.staffClef(this.staff, c) && this.hooks.toast) this.hooks.toast('Die Stimme klingt jetzt eine Oktave tiefer, die Noten stehen wie vorher.', 3000); }
    else if (e.clef === c) delete e.clef;
    else e.clef = c;
    this.changed();
  }
  addInterval(n) {
    const e = this.selEv();
    if (!e || e.rest) return;
    this.snapshot();
    const F = this.fifthsHere();
    const ref = n > 0 ? Math.max(...e.n.map((x) => x.m)) : Math.min(...e.n.map((x) => x.m));
    const m = diatonicShift(ref, n > 0 ? n - 1 : n + 1, F);
    if (!e.n.some((x) => x.m === m)) e.n.push({ m, p: 0 });
    e.n.sort((a, b) => a.m - b.m);
    this.changed();
    this.audition(e.n.map((x) => x.m), 0.4);
  }
  setFinger(f) {
    const ts = this.targets().filter((e) => !e.rest);
    if (!ts.length) { this.hooks.toast && this.hooks.toast('Fingersatz: zuerst eine Note auswählen'); return; }
    this.snapshot();
    const off = ts[0].fing === f;
    ts.forEach((e) => { if (off) delete e.fing; else e.fing = f; });
    this.changed();
    if (!off && ts.length === 1) this.move(1);
  }
  setPedal() {
    const r = this.spanSel();
    if (!r) { this.hooks.toast && this.hooks.toast('Pedal: Bereich wählen (oder eine Note bis zur nächsten)'); return; }
    this.snapshot();
    const a = this.ev[r[0]], b = this.ev[r[1]];
    if (a.ped && b.pedE) { delete a.ped; delete b.pedE; } else { a.ped = true; b.pedE = true; }
    this.changed();
  }
  // key signature for the whole piece (from = 0) or as a key change from measure `from`; optionally transpose the notes
  setKey(f, { mode = null, from = 0, transpose = false } = {}) {
    const L = layout(this.sc);
    from = Math.max(0, Math.min(from, L.nMeas - 1));
    const old = L.mKey[from];
    this.snapshot();
    const M = this.sc.meas || (this.sc.meas = {});
    if (from === 0) { this.sc.fifths = f; if (mode) this.sc.mode = mode; }
    else {
      const prev = L.mKey[from - 1];
      const a = { ...(M[from] || {}) };
      if (f === prev) delete a.key; else a.key = f;
      if (Object.keys(a).length) M[from] = a; else delete M[from];
    }
    let semi = 0;
    if (transpose && f !== old) {
      semi = (((f - old) * 7) % 12 + 12) % 12;
      if (semi > 6) semi -= 12;
      const t0 = L.mStart[from];
      for (const { ev, gi } of this.lists()) {
        if (this.isPerc(gi)) continue;
        let t = 0;
        for (const e of ev) {
          if (t >= t0) {
            e.n.forEach((n) => { n.m += semi; n.p = 0; });
            if (e.ch) { e.ch.r = (e.ch.r + semi + 120) % 12; delete e.ch.s; if (e.ch.b != null) { e.ch.b = (e.ch.b + semi + 120) % 12; delete e.ch.bs; } }
          }
          t += evLen(e);
        }
      }
      // later key changes move along
      Object.keys(M).map(Number).filter((k) => k > from && M[k].key != null).forEach((k) => { let nk = M[k].key + (f - old); while (nk > 7) nk -= 12; while (nk < -7) nk += 12; M[k].key = nk; });
    }
    this.changed();
    return semi;
  }
  setTime(b, bt, from = 0) {
    const L = layout(this.sc);
    from = Math.max(0, Math.min(from, L.nMeas - 1));
    this.snapshot();
    const M = this.sc.meas || (this.sc.meas = {});
    if (from === 0) { this.sc.beats = b; this.sc.beatType = bt; }
    else {
      const p = L.mTime[from - 1];
      const a = { ...(M[from] || {}) };
      if (p[0] === b && p[1] === bt) delete a.time; else a.time = [b, bt];
      if (Object.keys(a).length) M[from] = a; else delete M[from];
    }
    this.changed();
  }
  // a whole chord (already voiced) at the current position
  insertChord(ms, ch = null) {
    this.insert(ms.slice().sort((a, b) => a - b));
    const e = this.selEv();
    if (e && ch) { e.ch = ch; this.save(); this.render(); }
    this.audition(ms, 0.6);
  }
  // ----- measures -----
  measAttr() { const { m } = this.measHere(); return (this.sc.meas || {})[m] || {}; }
  setMeas(patch, at = null) {
    const m = at == null ? this.measHere().m : at;
    this.snapshot();
    const M = this.sc.meas || (this.sc.meas = {});
    const a = { ...(M[m] || {}) };
    for (const [k, v] of Object.entries(patch)) { if (v == null || v === '' || v === false) delete a[k]; else a[k] = v; }
    if (Object.keys(a).length) M[m] = a; else delete M[m];
    this.changed();
    return m;
  }
  lists() { const out = []; this.staves.forEach((s, gi) => VKEY.forEach((k, v) => { if (v === 0 || s[k]) out.push({ gi, v, ev: s[k] || [] }); })); return out; }
  shiftMeas(from, by) {
    const M = this.sc.meas;
    if (!M) return;
    const n = {};
    Object.keys(M).map(Number).sort((a, b) => a - b).forEach((k) => { if (k < from) n[k] = M[k]; else if (k + by >= from) n[k + by] = M[k]; });
    this.sc.meas = n;
  }
  insertMeasure() {
    const { L, m } = this.measHere();
    const t0 = L.mStart[m], len = L.mLen[m];
    this.snapshot();
    for (const { ev } of this.lists()) {
      let acc = 0, i = 0;
      while (i < ev.length && acc < t0) { acc += evLen(ev[i]); i++; }
      if (acc < t0) continue;
      ev.splice(i, 0, ...decompose(len).map((p) => ({ d: p.d, dots: p.dots, rest: true, n: [] })));
    }
    this.shiftMeas(m, 1);
    const M = this.sc.meas || {};
    const moved = M[m + 1];
    if (moved && (moved.time || moved.key != null)) {
      M[m] = { ...(moved.time ? { time: moved.time } : {}), ...(moved.key != null ? { key: moved.key } : {}) };
      delete moved.time; delete moved.key;
      if (!Object.keys(moved).length) delete M[m + 1];
    }
    this.sel = this.indexAt(this.staff, t0 + 1, this.voice);
    this.anchor = null;
    this.changed();
    this.hooks.toast && this.hooks.toast(`Leerer Takt vor Takt ${measNo(L, m)} eingefügt`);
  }
  deleteMeasures() {
    const L = layout(this.sc);
    const r = this.range();
    if (!r) return;
    const mA = L.measAt(this.timeOf(this.staff, r[0] - 1, this.voice));
    const mB = L.measAt(this.timeOf(this.staff, r[1] - 1, this.voice));
    const t0 = L.mStart[mA], t1 = L.mStart[mB] + L.mLen[mB];
    this.snapshot();
    for (const { ev } of this.lists()) {
      let acc = 0, i = 0;
      while (i < ev.length && acc < t0) { acc += evLen(ev[i]); i++; }
      if (i >= ev.length) continue;
      let j = i, R = 0;
      while (j < ev.length && acc + R < t1) { R += evLen(ev[j]); j++; }
      ev.splice(i, j - i);
      if (R > t1 - t0) ev.splice(i, 0, ...decompose(R - (t1 - t0)).map((p) => ({ d: p.d, dots: p.dots, rest: true, n: [] })));
    }
    // keep key / time changes that happened inside the deleted measures
    const M = this.sc.meas || {};
    let carry = {};
    for (let k = mA; k <= mB; k++) if (M[k]) { if (M[k].time) carry.time = M[k].time; if (M[k].key != null) carry.key = M[k].key; }
    this.shiftMeas(mB + 1, -(mB - mA + 1));
    if (Object.keys(carry).length) { const M2 = this.sc.meas || (this.sc.meas = {}); M2[mA] = { ...carry, ...(M2[mA] || {}) }; }
    this.sel = Math.min(this.indexAt(this.staff, t0, this.voice), this.ev.length - 1);
    if (this.sel >= 0 && this.timeOf(this.staff, this.sel, this.voice) > t0 && this.timeOf(this.staff, this.sel - 1, this.voice) >= t0) this.sel--;
    this.anchor = null;
    this.changed();
    this.hooks.toast && this.hooks.toast(mB > mA ? `Takte ${measNo(L, mA)}–${measNo(L, mB)} gelöscht` : `Takt ${measNo(L, mA)} gelöscht`);
  }
  gotoMeasure(no) {
    const L = layout(this.sc);
    const m = Math.max(0, Math.min(L.nMeas - 1, no - (L.pickup ? 0 : 1) - (L.no0 || 0)));
    const t = L.mStart[m];
    const ev = this.ev;
    let acc = 0, idx = ev.length - 1;
    for (let i = 0; i < ev.length; i++) { if (acc >= t) { idx = i; break; } acc += evLen(ev[i]); }
    this.sel = idx; this.anchor = null; this.selByUser = true;
    this.render(); this.notify();
    return measNo(L, m);
  }
  jumpMeasure(d) { const { L, m } = this.measHere(); const cur = this.selEv() ? L.measAt(this.timeOf(this.staff, this.sel - 1, this.voice)) : m; this.gotoMeasure(measNo(L, Math.max(0, cur + d))); }
  selectMeasure() {
    const L = layout(this.sc);
    const m = L.measAt(this.timeOf(this.staff, this.sel - 1, this.voice));
    const t0 = L.mStart[m], t1 = t0 + L.mLen[m];
    let acc = 0, a = -1, b = -1;
    this.ev.forEach((e, i) => { if (acc >= t0 && acc < t1) { if (a < 0) a = i; b = i; } acc += evLen(e); });
    if (a < 0) return;
    this.anchor = a; this.sel = b; this.selByUser = true;
    this.render(); this.notify();
  }

  // ----- clipboard -----
  // selected events by staff / voice; several staves keep their distance in time and staff
  clipRows() {
    const groups = new Map();
    for (const s of this.selItems()) {
      const v = s.v || 0, k = s.gi + ':' + v, e = this.list(s.gi, v)[s.ei];
      if (!e) continue;
      if (!groups.has(k)) groups.set(k, { gi: s.gi, v, at: new Map() });
      const at = groups.get(k).at;
      if (s.ni != null && !e.rest) { if (at.get(s.ei) !== null) at.set(s.ei, (at.get(s.ei) || new Set()).add(s.ni)); } else at.set(s.ei, null);
    }
    if (!groups.size) return null;
    const rows = [...groups.values()].map(({ gi, v, at }) => {
      const list = this.list(gi, v);
      // a tuplet comes along as a whole group; members that were not selected become rests
      const g = tupGroups(list), extra = new Set();
      for (const i of at.keys()) if (g[i]) { const b = groupEnd(list, i, g); for (let k = groupStart(list, i, g); k <= b; k++) if (!list[k].gr && !at.has(k)) extra.add(k); }
      const idx = [...at.keys(), ...extra].sort((a, b) => a - b);
      const evs = idx.map((i) => { const c = extra.has(i) ? { d: list[i].d, dots: list[i].dots, tup: list[i].tup, rest: true, n: [] } : JSON.parse(JSON.stringify(list[i])), ns = at.get(i); if (ns) c.n = c.n.filter((_, k) => ns.has(k)); return { t: spanLen(list, 0, i - 1), l: evLen(list[i]), e: c }; });
      return { gi, v, evs };
    });
    const g0 = Math.min(...rows.map((r) => r.gi)), t0 = Math.min(...rows.map((r) => r.evs[0].t));
    const end = Math.max(...rows.map((r) => { const q = r.evs[r.evs.length - 1]; return q.t + q.l; }));
    return {
      g0, t0, end, count: rows.reduce((a, r) => a + r.evs.length, 0),
      rows: rows.map((r) => {
        const out = []; let t = t0;
        for (const q of r.evs) { if (rows.length > 1 && q.t > t) out.push(...asRests(decompose(q.t - t))); out.push(q.e); t = q.t + q.l; }
        return { dg: r.gi - g0, v: r.v, ev: closeTuplet(out) };
      }),
    };
  }
  selKey() { return (this.storeKey || '') + '|' + this.selItems().map((s) => `${s.gi}:${s.v || 0}:${s.ei}`).join(','); }
  copy() {
    const c = this.clipRows();
    if (!c) return false;
    this.clip = c.rows;
    this.clipKey = this.selKey(); // pasting right away goes behind the copied spot, not onto it
    try { localStorage.setItem('cantoro-clip', JSON.stringify({ rows: c.rows })); } catch (e) { /* full */ }
    this.hooks.toast && this.hooks.toast(`${c.count} ${c.count === 1 ? 'Element' : 'Elemente'} kopiert${c.rows.length > 1 ? ` (${c.rows.length} Systeme/Stimmen)` : ''}`);
    return true;
  }
  cut() { if (this.copy()) { this.clipKey = null; this.del(); } }
  // a selected range, measure or rest is where the music goes; otherwise it goes behind the cursor.
  // It is written over what stands there – the measures behind it stay in place.
  paste() {
    if (!this.clip || !this.clip.length) { this.hooks.toast && this.hooks.toast('Zwischenablage ist leer'); return; }
    const r = this.range(), e = this.selEv();
    const target = this.msel.length || (r && r[1] > r[0]) || (this.selByUser && e && (e.rest || this.fillsMeasure(this.sel)));
    this.pasteRows(this.clip, target && this.clipKey !== this.selKey());
  }
  // ends an edit that may move tuplets: one that would run over a barline is taken back
  commit(before) {
    if (crossingTuplets(this.sc) > before) {
      this.restore(this.undoStack.pop());
      this.hooks.toast && this.hooks.toast('Geht hier nicht: eine Triole / X-tole würde über den Taktstrich reichen', 2800);
      return false;
    }
    // a tie into a rest means nothing
    this.lists().forEach(({ ev }) => ev.forEach((e, i) => { if (e.tie && ev[i + 1] && ev[i + 1].rest) delete e.tie; }));
    this.changed();
    return true;
  }
  fillsMeasure(i) {
    const L = layout(this.sc), t = this.timeOf(this.staff, i - 1, this.voice), m = L.measAt(t);
    return t === L.mStart[m] && evLen(this.ev[i]) >= L.mLen[m];
  }
  duplicate() {
    const c = this.clipRows();
    if (c) this.pasteRows(c.rows, false);
  }
  pasteRows(rows, onto) {
    rows = JSON.parse(JSON.stringify(rows));
    const x0 = crossingTuplets(this.sc);
    this.snapshot();
    let lost = 0, items = [];
    const sel = this.clipRows();
    const r = this.msel.length ? null : this.range();
    // never into the middle of a tuplet group
    let at = onto && r ? r[0] : r ? r[1] + 1 : 0;
    if (r) { const g = tupGroups(this.ev); if (this.ev[at] && g[at] && !g[at].start) at = groupEnd(this.ev, at, g) + 1; }
    if (rows.length === 1 && !this.msel.length) {
      const ev = this.ev;
      lost = putAt(this.sc, ev, at, rows[0].ev);
      fixSlurs(ev);
      this.anchor = rows[0].ev.length > 1 ? at : null;
      this.sel = at + rows[0].ev.length - 1;
    } else {
      const t = r ? spanLen(this.ev, 0, at - 1) : sel ? (onto ? sel.t0 : sel.end) : 0;
      const n = this.staves.length, high = Math.max(...rows.map((q) => q.dg));
      const g0 = Math.max(0, Math.min(sel ? sel.g0 : this.staff, n - 1 - high));
      for (const q of rows) {
        if (g0 + q.dg >= n) continue;
        const ev = this.list(g0 + q.dg, rows.length === 1 && this.msel.length ? this.msel[0].v || 0 : q.v);
        const at = openAt(this.sc, ev, t);
        lost += putAt(this.sc, ev, at, q.ev);
        fixSlurs(ev);
        q.ev.forEach((_, k) => items.push({ gi: g0 + q.dg, v: q.v, ei: at + k }));
      }
      this.anchor = null;
      this.msel = items;
      if (items.length) { this.staff = items[0].gi; this.voice = items[0].v; this.sel = items[0].ei; }
    }
    this.selByUser = true;
    if (!this.commit(x0)) return;
    this.clipKey = this.selKey(); // pasting again continues behind it
    this.tellLost(lost);
  }

  // ----- pre-entry ("Vor-Eingabe"): sung notes / chords / ideas wait here until taken over -----
  preSet(ev, src = 'idea') { this.pre = ev && ev.length ? { ev, src, chord: this.pre ? this.pre.chord : false } : null; this.render(); this.hooks.onPre && this.hooks.onPre(); }
  preOpen(src = 'sing') { if (!this.pre) this.pre = { ev: [], src, chord: false }; this.pre.src = src; this.hooks.onPre && this.hooks.onPre(); }
  preAddNote(m) {
    if (!this.pre) this.preOpen('sing');
    const P = this.pre;
    const last = P.ev[P.ev.length - 1];
    if (P.chord && last && !last.rest && !P.newChord) {
      if (!last.n.some((n) => n.m === m)) { last.n.push({ m, p: 0 }); last.n.sort((a, b) => a.m - b.m); }
    } else P.ev.push(this.newEvent([m]));
    P.newChord = false;
    this.render();
    this.hooks.onPre && this.hooks.onPre();
  }
  preNextChord() { if (this.pre) { this.pre.newChord = true; this.hooks.onPre && this.hooks.onPre(); } }
  preToggleChord() { this.preOpen(this.pre ? this.pre.src : 'sing'); this.pre.chord = !this.pre.chord; this.pre.newChord = true; this.hooks.onPre && this.hooks.onPre(); }
  preRemove(i) { if (!this.pre) return; this.pre.ev.splice(i, 1); this.render(); this.hooks.onPre && this.hooks.onPre(); }
  preUndo() { if (!this.pre || !this.pre.ev.length) return; const l = this.pre.ev[this.pre.ev.length - 1]; if (this.pre.chord && l.n.length > 1) l.n.pop(); else this.pre.ev.pop(); this.render(); this.hooks.onPre && this.hooks.onPre(); }
  preClear() { if (!this.pre) return; const keep = this.pre.src === 'sing'; this.pre = keep ? { ev: [], src: 'sing', chord: this.pre.chord } : null; this.render(); this.hooks.onPre && this.hooks.onPre(); }
  preClose() { this.pre = null; this.render(); this.hooks.onPre && this.hooks.onPre(); }
  preCommit() {
    if (!this.pre || !this.pre.ev.length) return 0;
    const n = this.pre.ev.length;
    this.snapshot();
    const lost = putAt(this.sc, this.ev, this.sel + 1, this.pre.ev);
    this.tellLost(lost);
    this.sel += n;
    this.anchor = null;
    const keep = this.pre.src === 'sing';
    this.pre = keep ? { ev: [], src: 'sing', chord: this.pre.chord } : null;
    this.changed();
    this.hooks.onPre && this.hooks.onPre();
    return n;
  }
  async prePlay() {
    if (!this.pre || !this.pre.ev.length) return;
    await this.engine.init();
    const spd = 60 / this.sc.tempo / DIV;
    let t = this.engine.now + 0.05;
    // a little context: the selected note first
    const ctx = this.selEv();
    if (ctx && !ctx.rest) { ctx.n.forEach((n) => this.pn(n.m, 0.45, t, evLen(ctx) * spd * 0.9)); t += evLen(ctx) * spd; }
    for (const e of this.pre.ev) {
      const L = evLen(e) * spd;
      if (!e.rest) e.n.forEach((n) => this.pn(n.m, 0.65, t, L * (e.tie ? 1 : 0.92)));
      t += L;
    }
  }
  setPreDur(d) { if (!this.pre) return; this.pre.ev.forEach((e) => { e.d = d; e.dots = 0; delete e.tie; }); this.render(); }

  // ----- input from piano / MIDI / microphone -----
  // playback/audition sounds at the keyboard's transposition, like the keys themselves
  pnRaw(m, ...a) { this.engine.playNote(m + (this.hooks.transpose ? this.hooks.transpose() : 0), ...a); }
  // notes of the current staff sound at concert pitch (transposing instruments in written view)
  pn(m, ...a) { if (this.isPerc()) { this.engine.playDrum(m, a[0], a[1] || this.engine.now); return; } const st = layout(this.sc).staves[this.staff]; this.pnRaw(m + (st ? soundShift(this.sc, st.pi) : 0), ...a); }
  noteOn(m, src = 'kb') {
    if (this.play) return;
    // the microphone also hears the keys being played (speaker / acoustic piano): no phantom notes
    if (src !== 'mic') this.lastKbAt = performance.now();
    else return; // sung input is read from the pitch track (micFrame), not from single note events
    if (this.rec) {
      if (this.rec.phase === 'rec' && (src !== 'mic' || this.rec.mic)) {
        const at = src === 'mic' ? this.engine.now - SING_LAT : this.engine.heardNow;
        this.rec.notes.push({ m, on: at - this.rec.t0, off: null, src });
        this.hooks.onRecNote && this.hooks.onRecNote(this.rec.notes.map((n) => n.m));
      }
      return;
    }
    if (src === 'mic') { if (this.micStep) this.preAddNote(m); return; }
    // keys pressed while others are still held join the chord
    const withHeld = this.held.size > 0 && this.lastLive && performance.now() - this.lastInsert < 4000;
    this.held.add(m);
    this.insert([m], { live: true, chord: withHeld });
  }
  // raw pitch frame while recording with the microphone: {t (audio clock), mf, rms, clarity}
  micFrame(f) {
    const r = this.rec;
    if (!r || !r.mic || (r.phase !== 'rec' && !r.free)) return;
    if (performance.now() - (this.lastKbAt || -1e9) < 1500) f = { ...f, mf: null }; // the keys are heard, not a voice
    (r.frames || (r.frames = [])).push({ ...f, t: f.t - r.t0 });
    if (f.mf != null && this.hooks.onRecNote && r.frames.length % 6 === 0) this.hooks.onRecNote([Math.round(f.mf)]);
  }
  noteOff(m, src = 'kb') {
    if (src !== 'mic') this.held.delete(m);
    if (!this.rec || this.rec.phase !== 'rec') return;
    const n = [...this.rec.notes].reverse().find((x) => x.m === m && x.off == null && x.src === src);
    if (n) n.off = (src === 'mic' ? this.engine.now - SING_LAT : this.engine.heardNow) - this.rec.t0;
  }

  // ----- real-time recognition (record to a metronome, quantise) -----
  async startRecording({ grid = 12, mic = false, split = true, countIn = 1 } = {}) {
    if (this.rec) return this.stopRecording();
    await this.engine.init();
    const spb = 60 / this.sc.tempo;
    const beatLen = (4 / this.sc.beatType);
    const beatSec = spb * beatLen;
    const now = this.engine.now + 0.1;
    const cnt = countIn * this.sc.beats;
    this.rec = { phase: 'count', notes: [], grid, mic, split, t0: now + cnt * beatSec, beatSec, timer: null };
    for (let i = 0; i < cnt; i++) this.engine.click(now + i * beatSec, i % this.sc.beats === 0);
    // keep clicking while recording
    let k = 0;
    const tick = () => {
      if (!this.rec) return;
      const ahead = this.engine.now + 0.3;
      while (this.rec.t0 + k * beatSec < ahead) { this.engine.click(this.rec.t0 + k * beatSec, k % this.sc.beats === 0, 0.7); k++; }
      if (this.rec.phase === 'count' && this.engine.now >= this.rec.t0 - 0.05) { this.rec.phase = 'rec'; this.hooks.onRec && this.hooks.onRec('rec'); }
      this.rec.timer = setTimeout(tick, 60);
    };
    tick();
    this.hooks.onRec && this.hooks.onRec('count');
  }
  // free singing: no metronome; tempo and rhythm are estimated afterwards
  async startFreeSing({ grid = 24 } = {}) {
    if (this.rec) return this.stopRecording();
    await this.engine.init();
    this.rec = { phase: 'rec', free: true, notes: [], grid, mic: true, split: false, t0: this.engine.now, timer: null };
    this.hooks.onRec && this.hooks.onRec('free');
  }
  stopRecording() {
    const r = this.rec;
    if (!r) return;
    clearTimeout(r.timer);
    this.rec = null;
    this.hooks.onRec && this.hooks.onRec(null);
    const end = this.engine.now - r.t0;
    let notes = r.notes.filter((n) => n.on > -0.15).map((n) => ({ ...n, off: n.off == null ? end : n.off }));
    // sung: tones from the whole pitch track (steady, long enough, re-attacks), not single events
    const sung = r.frames && r.frames.length ? segmentSung(r.frames).filter((n) => n.on > -0.15).map((n) => ({ ...n, src: 'mic' })) : [];
    if (r.keys) return this.finishFreePlay(notes, r);
    if (r.free) return this.finishFree(sung, r.grid);
    if (!notes.length) notes = sung;
    // played on keys / MIDI: what the microphone heard at the same time is the instrument itself
    if (notes.some((n) => n.src !== 'mic')) notes = notes.filter((n) => n.src !== 'mic');
    if (!notes.length) { this.hooks.toast && this.hooks.toast('Keine Töne erkannt.'); return; }
    const qo = { beatSec: r.beatSec, beatDiv: (4 / this.sc.beatType) * DIV, grid: r.grid, latency: takeLatency(notes, r.beatSec) };
    const pt0 = this.partOf(this.staff);
    const twoHands = r.split && pt0.part.staves.length === 2 && notes.some((n) => n.src !== 'mic');
    const qn = quantiseTake(notes, { ...qo, hands: twoHands, voices: notes.some((n) => n.src !== 'mic') });
    // sung input goes to the pre-entry first
    if (notes.every((n) => n.src === 'mic')) {
      const ev = [];
      this.appendQuantised(ev, qn);
      while (ev.length && ev[ev.length - 1].rest) ev.pop();
      this.preSet(ev, 'rec');
      this.hooks.toast && this.hooks.toast(`${notes.length} gesungene Töne in der Vor-Eingabe – prüfen und „Übernehmen“.`);
      return;
    }
    this.snapshot();
    const targets = this.appendTake(qn, twoHands);
    this.staff = targets[0];
    this.sel = this.ev.length - 1;
    this.anchor = null;
    this.changed();
    this.hooks.toast && this.hooks.toast(`${notes.length} Töne erkannt und gesetzt (Raster ${r.grid === 12 ? '1/16' : r.grid === 24 ? '1/8' : '1/4'}).`);
  }
  // a quantised take behind what is already there: both hands on their staves, held notes in voice 2
  appendTake(qn, hands) {
    const pt = this.partOf(this.staff);
    const targets = hands ? [pt.first, pt.first + 1] : [this.staff];
    // align the target staves to a common start (end of the longest voice)
    const startT = Math.max(...targets.map((gi) => Math.max(...VKEY.map((k) => (this.staves[gi][k] ? spanLen(this.staves[gi][k], 0, this.staves[gi][k].length - 1) : 0)))));
    const LL = layout(this.sc);
    const mi = LL.measAt(startT);
    const base = startT <= LL.mStart[mi] ? LL.mStart[mi] : LL.mStart[mi] + LL.mLen[mi];
    if (this.isPerc() && targets.length === 1) { this.writeDrums(this.staff, qn.map((n) => ({ t: base + n.a, m: n.m }))); return targets; }
    const MS = measures(this.sc, base + 4 * 4 * DIV);
    targets.forEach((gi, ti) => {
      // each hand on its own: a held note of one hand must not be cut by an attack of the other
      const mine = hands ? qn.filter((n) => n.h === ti) : qn;
      [mine.filter((n) => !n.v), mine.filter((n) => n.v)].forEach((ns, v) => {
        if (v && !ns.length) return;
        const st = this.staves[gi], ev = v ? st.v2 || (st.v2 = []) : st.ev;
        const have = spanLen(ev, 0, ev.length - 1);
        if (base > have) decomposeAt(have, base - have, MS, true).forEach((p) => ev.push({ d: p.d, dots: p.dots, rest: true, n: [] }));
        this.appendQuantised(ev, ns, base);
        tupGroups(ev);
      });
    });
    return targets;
  }
  // hits with score times into the bars of a percussion staff
  writeDrums(gi, hits) {
    if (!hits.length) return;
    const MS = measures(this.sc, Math.max(...hits.map((h) => h.t)) + 1), by = new Map();
    let m = 0;
    [...hits].sort((a, b) => a.t - b.t).forEach((h) => { while (m + 1 < MS.n && MS.starts[m + 1] <= h.t) m++; if (!by.has(m)) by.set(m, []); by.get(m).push({ t: h.t - MS.starts[m], m: h.m }); });
    for (const [k, hs] of by) writeBar(this.sc, gi, k, hs);
  }
  // free playing: no metronome. Beats and tempo follow the player, the first attack is the first beat
  async startFreePlay({ grid = 12, split = true } = {}) {
    if (this.rec) return this.stopRecording();
    await this.engine.init();
    this.rec = { phase: 'rec', free: true, keys: true, notes: [], grid, mic: false, split, t0: this.engine.now, timer: null };
    this.hooks.onRec && this.hooks.onRec('freekeys');
  }
  async finishFreePlay(notes, r) {
    if (!notes.length) { this.hooks.toast && this.hooks.toast('Keine Töne gespielt.'); return; }
    const { readTempo, toBeat, detectKey } = await import('./transcribe.js');
    const ns = notes.map((n) => ({ ...n, vel: 0.7 }));
    const empty = !this.staves.some((s) => VKEY.some((k) => (s[k] || []).some((e) => !e.rest)));
    const { beats, bpm } = readTempo(ns, { center: this.sc.tempo || 90, bpm: r.bpm || null });
    const beatSec = 60 / bpm, b0 = Math.round(toBeat(beats, Math.min(...ns.map((n) => n.on))));
    const steady = ns.map((n) => ({ m: n.m, on: Math.max(0, toBeat(beats, n.on) - b0) * beatSec, off: (toBeat(beats, n.off) - b0) * beatSec }));
    const two = r.split && this.partOf(this.staff).part.staves.length === 2;
    const qn = quantiseTake(steady, { beatSec, beatDiv: DIV, grid: r.grid, latency: 0, hands: two, voices: true });
    this.snapshot();
    this.lastFree = { notes, r, bpm, undo: this.undoStack.length };
    let key = null;
    if (empty) {
      this.sc.tempo = Math.round(bpm);
      if (!this.sc.fifths && ns.length >= 8) { key = detectKey(ns); if (key.sure) { this.sc.fifths = key.fifths; this.sc.mode = key.mode === 'minor' ? 'minor' : 'major'; } else key = null; }
    }
    const targets = this.appendTake(qn, two);
    this.staff = targets[0]; this.voice = 0;
    this.sel = this.ev.length - 1; this.anchor = null;
    this.changed();
    this.hooks.onFree && this.hooks.onFree(Math.round(bpm));
    this.hooks.toast && this.hooks.toast(`${ns.length} Töne gesetzt · Tempo ≈ ${Math.round(bpm)}${empty ? ' (übernommen)' : ''}${key ? ' · Tonart erkannt' : ''}. Takt oder Noten lassen sich danach ändern, Strg+Z nimmt alles zurück.`, 4200);
  }
  // the same take again with another tempo reading (half / double …)
  retakeFree(f) {
    const L = this.lastFree;
    if (!L || this.undoStack.length !== L.undo) return false; // something was edited since
    this.undo();
    this.finishFreePlay(L.notes, { ...L.r, bpm: L.bpm * f });
    return true;
  }
  finishFree(notes, grid) {
    // clean up the pitch track: drop blips, merge re-attacks of the same pitch
    notes = notes.filter((n) => n.off - n.on >= 0.07).sort((a, b) => a.on - b.on);
    const merged = [];
    for (const n of notes) {
      const p = merged[merged.length - 1];
      if (p && p.m === n.m && !n.att && n.on - p.off < 0.045) p.off = Math.max(p.off, n.off);
      else merged.push({ ...n });
    }
    if (!merged.length) { this.hooks.toast && this.hooks.toast('Keine Töne erkannt – bitte deutlicher singen.'); return; }
    const bpm = estimateTempo(merged.map((n) => n.on));
    const beat = 60 / bpm;
    const o = merged[0].on;
    // sung lines are legato: a short gap before the next tone is breath / consonant, not a rest
    merged.forEach((n, i) => { const nx = merged[i + 1]; if (nx && nx.on - n.off < Math.max(0.18, (nx.on - n.on) * 0.4)) n.off = nx.on; });
    const qn = quantiseTake(merged.map((n) => ({ m: n.m, on: n.on - o, off: n.off - o })), { beatSec: beat, beatDiv: DIV, grid, latency: 0 });
    const ev = [];
    this.appendQuantised(ev, qn);
    while (ev.length && ev[ev.length - 1].rest) ev.pop();
    const empty = !this.staves.some((s) => s.ev.some((e) => !e.rest));
    if (empty) { this.sc.tempo = bpm; this.save(); }
    this.preSet(ev, 'free');
    this.hooks.toast && this.hooks.toast(`${merged.length} Töne erkannt · Tempo ≈ ${bpm}${empty ? ' (übernommen)' : ''} – in der Vor-Eingabe prüfen.`);
    return bpm;
  }
  // t0: score time where the take starts (then values follow barlines and beats), null = plain values
  appendQuantised(ev, ns, t0 = null) { notateLine(this.sc, ev, ns, t0); }

  // ----- playback with a running cursor -----
  playStop() { if (this.play) this.stopPlay(); else this.startPlay(); }
  cursorTo(t) {
    const c = this.osmd && this.osmd.cursor;
    if (!c) return;
    // playback runs past the drawn section: show the next one
    if (this.win && this.lay && !this.rendering) {
      const m = this.lay.measAt(t);
      if (m < this.win.a || m > this.win.b) { if (this.roam) return; this.setWindowAt(m, 0); this.render(); return; }
    }
    try {
      const cur = () => Math.round(c.Iterator.currentTimeStamp.RealValue * 4 * DIV);
      if (c.hidden || c.Iterator.EndReached || cur() > t) { c.reset(); c.show(); }
      let guard = 0;
      while (!c.Iterator.EndReached && guard++ < 5000) {
        c.next();
        if (c.Iterator.EndReached || cur() > t) { c.previous(); break; }
      }
      if (cur() > t) c.reset();
      c.update(); this.showCursor();
    } catch (e) { /* cursor is cosmetic */ }
  }
  // the sheet follows the cursor only when it leaves the picture, and not at all while someone looks around (roam)
  showCursor(force = false) {
    const c = this.osmd && this.osmd.cursor, q = c && c.cursorElement; if (!q || !this.play || c.hidden) return; const a = q.getBoundingClientRect(), b = this.el.getBoundingClientRect(); if (!a.height) return;
    const inside = a.left >= b.left + 8 && a.right <= b.right - 24 && (a.height > b.height - 60 ? a.top < b.top + b.height * 0.5 && a.bottom > b.top + b.height * 0.5 : a.top >= b.top + 6 && a.bottom <= b.bottom - 50);
    if (this.roam) { if (inside && performance.now() - this.roam > 1500) this.setRoam(false); return; } if (inside && !force) return;
    const y = a.height > b.height - 60 ? a.top - b.top - 12 : a.top < b.top + 6 || a.bottom > b.bottom - 50 ? a.top - b.top - Math.max(12, Math.min(b.height * 0.22, b.height - a.height - 60)) : 0, x = a.left < b.left + 8 || a.right > b.right - 24 ? a.left - b.left - b.width * 0.2 : 0;
    this.selfScroll = performance.now(); this.el.scrollBy({ top: y, left: x, behavior: this.calm ? 'auto' : 'smooth' });
  }
  setRoam(on) { const was = !!this.roam; this.roam = on ? performance.now() : 0; if (was !== !!on) this.hooks.onRoam && this.hooks.onRoam(!!on); if (!on && was && this.play) { this.cursorTo(this.play.cursorT || 0); this.showCursor(true); } }
  // wheel, finger, scroll bar, page keys: the reader wants to look somewhere else
  watchScroll() {
    const free = () => { if (this.play) this.setRoam(true); }; this.el.addEventListener('wheel', (e) => { if (!e.ctrlKey) free(); }, { passive: true }); this.el.addEventListener('touchmove', free, { passive: true });
    this.el.addEventListener('pointerdown', (e) => { if (e.target === this.el && (e.offsetX > this.el.clientWidth || e.offsetY > this.el.clientHeight)) free(); });
  }
  // sound of a staff during playback: null = the sound chosen in the app
  soundOf(gi) { const s = this.staves[gi]; return s && s.snd ? s.snd : this.sc.sound === 'auto' ? soundFor(this.staffLabel(gi)) : null; }
  // settings of the playback changed: go on at the same place with the new ones
  replay() {
    if (!this.play) return;
    const { cursorT, si, order, stopT } = this.play;
    this.stopPlay(); this.startPlay(false, { from: cursorT, to: stopT, order: order.slice(si) });
  }
  async startPlay(fromSel = true, go = null) {
    await this.engine.init();
    const ST = this.staves, snd = ST.map((s, gi) => this.soundOf(gi));
    await this.engine.ensure([...needed(snd, this.sc), this.engine.instrument].filter((x) => x !== 'grand'));
    if (this.play) return; if (this.hooks.room) this.hooks.room();
    if (this.pre) { this.pre = null; this.render(); this.hooks.onPre && this.hooks.onPre(); }
    if (this.exchanged) { this.drawnKey = this.drawnBase = ''; await this.render(); if (this.play) return; } // the cursor runs through the whole sheet
    const L = layout(this.sc);
    const M = this.sc.meas || {};
    const range = fromSel && this.isRange;
    const startT = go ? go.from : fromSel && this.sel > 0 && !range ? this.timeOf(this.staff, this.sel - 1, this.voice) : range ? this.timeOf(this.staff, this.range()[0] - 1, this.voice) : 0;
    const stopT = go ? go.to : range ? this.timeOf(this.staff, this.range()[1], this.voice) : Infinity;
    // measure order: repeats, voltas, D.C./D.S. (a range plays straight through)
    let order;
    if (go) order = go.order;
    else if (range) order = [...Array(L.nMeas).keys()].filter((m) => L.mStart[m] + L.mLen[m] > startT && L.mStart[m] < stopT);
    else { order = playOrder(this.sc, L.nMeas); const k = order.indexOf(L.measAt(startT)); order = order.slice(Math.max(0, k)); }
    const perf = perform(this.sc, {
      L, order, from: startT, to: stopT, metro: this.metro, expr: this.hooks.expr ? this.hooks.expr() : undefined,
      use: (gi, v) => (this.solo == null || gi === this.solo) && !this.isMuted(gi, v),
      playChords: this.playChords, chordTones: this.hooks.chordTones, figured: this.hooks.figured,
    });
    const t0 = this.engine.now + 0.12;
    const timers = [];
    const at = (when, fn) => timers.push(setTimeout(fn, Math.max(0, (when - this.engine.now) * 1000)));
    // only the next seconds are handed over, again and again: all notes of a long piece at once would block a phone and fill its memory
    const Q = []; const due = (t, fn) => Q.push([t, fn]);
    perf.clicks.forEach((c) => due(c.t, () => this.engine.click(t0 + c.t, c.accent, 0.7, 'auto')));
    perf.notes.forEach((n0) => due(n0.t, () => {
      const n = n0.perc || n0.chord ? n0 : bow(n0, snd[n0.gi]); if (!n) return;
      const [v, x] = voiced(n), S = ST[n.gi] || {}; if (S.vol != null) { if (S.vol < 0.01) return; x.g *= S.vol * S.vol; } if (S.pan) x.pan = S.pan;
      if (n.perc) this.engine.playDrum(n.m, drumVel(n), t0 + n.t); else if (!n.chord && snd[n.gi]) this.engine.playNoteAs(colour(snd[n.gi], n.tech), n.m + (this.hooks.transpose ? this.hooks.transpose() : 0), v, t0 + n.t, n.dur, x);
      else this.pnRaw(n.m, v, t0 + n.t, n.dur, x);
      if (n.chord || n.grace) return;
      at(t0 + n.t, () => this.hooks.mark && this.hooks.mark(n.m, true));
      at(t0 + n.t + n.dur * 0.95, () => this.hooks.mark && this.hooks.mark(n.m, false));
    }));
    perf.events.forEach((x) => { if (x.gi === this.staff && x.v === this.voice) due(x.t, () => at(t0 + x.t, () => { this.playSel = x.i; this.hooks.onPlayPos && this.hooks.onPlayPos(x.gi, x.i); })); });
    perf.pos.forEach(([t, tick, si]) => due(t, () => at(t0 + t, () => { if (this.play) { this.play.cursorT = tick; this.play.si = si; this.cursorTo(tick); } })));
    Q.map((x, i) => [...x, i]).sort((a, b) => a[0] - b[0] || a[2] - b[2]).forEach((x, i) => { Q[i] = x; }); let qi = 0;
    const own = this.play = { timers, cursorT: startT, si: 0, order, stopT }; timers.push(0); // the first one is the feeder
    const feed = () => { if (this.play !== own) return; const till = this.engine.now - t0 + 3; while (qi < Q.length && Q[qi][0] < till) Q[qi++][1](); if (qi < Q.length) timers[0] = setTimeout(feed, 400); else at(t0 + perf.total + 0.3, () => { if (this.play === own) this.stopPlay(); }); };
    feed();
    this.setRoam(false); this.cursorTo(startT);
    this.hooks.onPlay && this.hooks.onPlay(true);
  }
  stopPlay() {
    if (!this.play) return;
    this.play.timers.forEach(clearTimeout);
    this.play = null; this.setRoam(false);
    this.engine.stopAll('auto'); // keys held by the player keep sounding
    try { this.osmd.cursor.hide(); } catch (e) { /* ignore */ }
    this.hooks.onPlay && this.hooks.onPlay(false);
  }

  // ----- keyboard shortcuts (returns true if handled) -----
  key(e) {
    const c = e.code, k = e.key;
    const mod = e.ctrlKey || e.metaKey;
    // during playback the keys only play along: no notes, rests or deletions are written
    if (this.play && !mod && /^(Key[A-Z]|Digit\d|Numpad\d|NumpadDecimal|Delete|Backspace|Enter|Period|Comma|Minus|Equal|BracketRight|Slash)$/.test(c)) return true;
    if (mod && e.altKey) {
      const vd = /^(Digit|Numpad)([1-4])$/.exec(c);
      if (vd) { this.setVoice(+vd[2] - 1); return true; }
      if (c === 'KeyM') { const on = this.toggleMute(); this.hooks.toast && this.hooks.toast(`Stimme ${this.voice + 1} ${on ? 'stumm' : 'wieder hörbar'}`, 1200); return true; }
      return false;
    }
    if (e.altKey && !mod && e.shiftKey) {
      if (c === 'ArrowUp') { this.chordNoteNav(1); return true; }
      if (c === 'ArrowDown') { this.chordNoteNav(-1); return true; }
      return false;
    }
    if (e.altKey && !mod) {
      if (c === 'ArrowLeft') { this.moveSelH(-1); return true; }
      if (c === 'ArrowRight') { this.moveSelH(1); return true; }
      if (c === 'ArrowUp') { this.stepSel(1); return true; }
      if (c === 'ArrowDown') { this.stepSel(-1); return true; }
      return false;
    }
    if (mod && (k === 'z' || k === 'Z')) { if (e.shiftKey) this.redo(); else this.undo(); return true; }
    if (mod && (k === 'y' || k === 'Y')) { this.redo(); return true; }
    if (mod && c === 'KeyC') { this.copy(); return true; }
    if (mod && c === 'KeyX') { this.cut(); return true; }
    if (mod && c === 'KeyV') { if (!this.clip || !this.clip.length) return false; // a picture may be pasted
      this.paste(); return true; }
    if (mod && c === 'KeyD') { this.duplicate(); return true; }
    if (mod && c === 'KeyA') { this.selectAll(); return true; }
    if (mod && c === 'ArrowUp') { this.transposeSel(12); return true; }
    if (mod && c === 'ArrowDown') { this.transposeSel(-12); return true; }
    { const tm = mod && !e.altKey && /^Digit([2-7])$/.exec(c); if (tm && tm[1] !== '4') { this.toggleTup(+tm[1]); return true; } }
    if (mod && c === 'ArrowLeft') { this.jumpMeasure(-1); return true; }
    if (mod && c === 'ArrowRight') { this.jumpMeasure(1); return true; }
    if (mod && (c === 'Delete' || c === 'Backspace')) { this.deleteMeasures(); return true; }
    if (mod && c === 'Enter') { if (this.preCommit()) return true; return false; }
    if (mod) return false;
    if (c === 'Escape') {
      if (this.rec) { this.stopRecording(); return true; }
      if (this.play) { this.stopPlay(); return true; }
      if (this.pre && this.pre.ev.length) { this.preClear(); return true; }
      if (this.msel.length) { this.clearMulti(true); return true; }
      if (this.anchor != null) { this.clearRange(); return true; }
      return false;
    }
    if (c === 'Enter' && this.pre && this.pre.ev.length) { this.preCommit(); return true; }
    if (c === 'Space') { this.playStop(); return true; }
    if (/^Key[A-H]$/.test(c)) { this.letter(c[3], e.shiftKey); return true; }
    const iv = /^(Digit|Numpad)([2-9])$/.exec(c);
    if (iv && e.shiftKey) { this.addInterval(+iv[2]); return true; }
    const dm = /^(Digit|Numpad)([1-7])$/.exec(c);
    if (dm) { const d = DURS.find((x) => x.key === dm[2]); if (d) this.setDur(d.id); return true; }
    if (c === 'Digit0' || c === 'Numpad0' || c === 'KeyR') { this.rest(); return true; }
    if (c === 'Period' || c === 'NumpadDecimal') { this.toggleDot(e.shiftKey); return true; }
    if (c === 'Insert') { this.insertMeasure(); return true; }
    if (c === 'Home') { this.gotoMeasure(0); return true; }
    if (c === 'End') { this.sel = this.ev.length - 1; this.anchor = null; this.render(); this.notify(); return true; }
    if (c === 'KeyO') { this.toggleSlur(); return true; }
    if (c === 'KeyQ') { this.addGrace(!e.shiftKey); return true; }
    if (c === 'KeyX') { this.hooks.focusText && this.hooks.focusText(); return true; }
    if (k === '%') { this.toggleRep(); return true; }
    if (k === '<') { this.setHairpin('cresc'); return true; }
    if (k === '>') { this.setHairpin('dim'); return true; }
    if (c === 'ArrowUp') { this.transposeSel(1); return true; }
    if (c === 'ArrowDown') { this.transposeSel(-1); return true; }
    if (c === 'ArrowLeft') { this.move(-1, e.shiftKey); return true; }
    if (c === 'ArrowRight') { this.move(1, e.shiftKey); return true; }
    if (c === 'Tab') { this.setStaff((this.staff + (e.shiftKey ? -1 : 1) + this.staves.length) % this.staves.length); return true; }
    if (c === 'Backspace' || c === 'Delete') { this.del(); return true; }
    if (c === 'KeyT') { this.toggleTie(); return true; }
    if (c === 'KeyJ') { this.enharmonic(); return true; }
    if (c === 'KeyS') { this.toggleArt('staccato'); return true; }
    if (c === 'KeyV') { this.toggleArt('accent'); return true; }
    if (c === 'KeyN') { this.chordMode = !this.chordMode; this.notify(); return true; }
    if (c === 'KeyM') { this.addMeasureRests(1); return true; }
    if (c === 'KeyK') { this.hooks.focusChord && this.hooks.focusChord(); return true; }
    if (c === 'KeyL') { this.hooks.focusLyric && this.hooks.focusLyric(); return true; }
    if (k === '+' || k === '#') { this.transposeSel(1, 1); return true; }
    if (k === '-') { this.transposeSel(-1, -1); return true; }
    if (k === '=') { this.setZoom(1.15); return true; }
    return false;
  }

  xml() { return toMusicXML(hasTrans(this.sc) ? scoreInView(this.sc, true) : this.sc); }
}

// tempo from onset times (s): score candidate beat lengths by how well the inter-onset
// intervals fit simple ratios (1/2, 1, 3/2, 2, 3, 4 beats), with a prior around 95 bpm
export function estimateTempo(onsets) {
  const iois = [];
  for (let i = 1; i < onsets.length; i++) { const d = onsets[i] - onsets[i - 1]; if (d > 0.09) iois.push(d); }
  if (!iois.length) return 90;
  const R = [[1, 1], [2, 0.85], [0.5, 0.8], [1.5, 0.45], [3, 0.5], [4, 0.45], [0.25, 0.35], [0.75, 0.3]];
  let best = 90, bs = -Infinity;
  for (let bpm = 50; bpm <= 180; bpm++) {
    const beat = 60 / bpm;
    let s = 0;
    for (const d of iois) {
      const r = d / beat;
      let g = 0;
      for (const [x, w] of R) g = Math.max(g, w * Math.exp(-((r - x) ** 2) / (2 * (0.07 * Math.max(1, x)) ** 2)));
      s += g;
    }
    s = s / iois.length + 0.35 * Math.exp(-(Math.log2(bpm / 95) ** 2) / (2 * 0.45 ** 2));
    if (s > bs) { bs = s; best = bpm; }
  }
  return best;
}
