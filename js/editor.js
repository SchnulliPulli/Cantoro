// Cantoro notation editor: fast step entry (PC keys, touch piano, MIDI, singing),
// real-time note recognition (play or sing to a metronome, quantised), MusicXML in/out.
import { loadOSMD } from './score.js';

export const DIV = 48; // divisions per quarter note
export const DURS = [
  { id: 'w', name: 'Ganze', div: 192, type: 'whole', key: '7' },
  { id: 'h', name: 'Halbe', div: 96, type: 'half', key: '6' },
  { id: 'q', name: 'Viertel', div: 48, type: 'quarter', key: '5' },
  { id: 'e', name: 'Achtel', div: 24, type: 'eighth', key: '4' },
  { id: 's', name: 'Sechzehntel', div: 12, type: '16th', key: '3' },
  { id: 't', name: 'Zweiunddreißigstel', div: 6, type: '32nd', key: '2' },
];
export const DUR = Object.fromEntries(DURS.map((d) => [d.id, d]));
// representable values for splitting / quantising: [div, durId, dots]
const VALUES = [[192, 'w', 0], [144, 'h', 1], [96, 'h', 0], [72, 'q', 1], [48, 'q', 0], [36, 'e', 1], [24, 'e', 0], [18, 's', 1], [12, 's', 0], [9, 't', 1], [6, 't', 0], [3, 't', 0]];
const TYPE_BY_DIV = { 192: 'whole', 96: 'half', 48: 'quarter', 24: 'eighth', 12: '16th', 6: '32nd', 3: '64th' };

export const PRESETS = {
  piano: { name: 'Klavier', parts: [{ name: 'Klavier', staves: ['G', 'F'] }] },
  voice: { name: 'Singstimme', parts: [{ name: 'Gesang', staves: ['G'] }] },
  voicepiano: { name: 'Gesang + Klavier', parts: [{ name: 'Gesang', staves: ['G'] }, { name: 'Klavier', staves: ['G', 'F'] }] },
  satb: { name: 'Chor SATB (4 Systeme)', parts: [{ name: 'Sopran', staves: ['G'] }, { name: 'Alt', staves: ['G'] }, { name: 'Tenor', staves: ['G8'] }, { name: 'Bass', staves: ['F'] }] },
  satb2: { name: 'Chor SATB + Klavier', parts: [{ name: 'Sopran', staves: ['G'] }, { name: 'Alt', staves: ['G'] }, { name: 'Tenor', staves: ['G8'] }, { name: 'Bass', staves: ['F'] }, { name: 'Klavier', staves: ['G', 'F'] }] },
  bass: { name: 'Einzelstimme Bassschlüssel', parts: [{ name: 'Stimme', staves: ['F'] }] },
};
export const CLEFS = { G: 'Violinschlüssel', G8: 'Tenorschlüssel (G8)', F: 'Bassschlüssel', C3: 'Altschlüssel' };
export const CLEF_HOME = { G: 71, G8: 59, F: 50, C3: 60 };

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
  if (ch.b != null && ch.b !== ch.r) { const b = rootSpell(ch.b, fifths, ch.bs); t += '/' + stepName(b.step, b.alter, naming); }
  return t;
}

export function spell(midi, fifths, pref = 0) {
  const ka = keyAlter(fifths);
  const pc = ((midi % 12) + 12) % 12;
  let res = null;
  if (!pref) for (const s of STEPS) if ((STEP_PC[s] + ka[s] + 12) % 12 === pc) { res = { step: s, alter: ka[s] }; break; }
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
export const evLen = (e) => {
  const b = DUR[e.d].div;
  let l = b, add = b;
  for (let i = 0; i < (e.dots || 0); i++) { add /= 2; l += add; }
  return e.tup ? Math.round((l * 2) / 3) : l;
};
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

export function newScore(preset = 'piano') {
  const p = PRESETS[preset] || PRESETS.piano;
  return {
    title: 'Neues Stück', composer: '', tempo: 90, beats: 4, beatType: 4, fifths: 0, mode: 'major',
    parts: p.parts.map((pt) => ({ name: pt.name, staves: pt.staves.map((c) => ({ clef: c, ev: [] })) })),
  };
}

// ---------- MusicXML export (with automatic barlines / ties) ----------
export function layout(sc) {
  const measLen = Math.round((sc.beats * 4 * DIV) / sc.beatType);
  const staves = sc.parts.flatMap((p, pi) => p.staves.map((s, si) => ({ s, pi, si })));
  let maxLen = 0;
  const pieces = staves.map(({ s }, gi) => {
    const out = [];
    let t = 0;
    s.ev.forEach((e, ei) => {
      const L = evLen(e);
      if (e.tup) { out.push({ gi, ei, e, t, len: L, d: e.d, dots: e.dots || 0, first: true, last: true }); t += L; return; }
      let left = L, first = true;
      while (left > 0) {
        const room = measLen - (t % measLen);
        const take = Math.min(left, room);
        const parts = decompose(take);
        parts.forEach((p, k) => {
          const last = left - take === 0 && k === parts.length - 1;
          out.push({ gi, ei, e, t, len: p.len, d: p.d, dots: p.dots, first, last });
          t += p.len; first = false;
        });
        left -= take;
      }
    });
    maxLen = Math.max(maxLen, t);
    return out;
  });
  const nMeas = Math.max(1, Math.ceil(maxLen / measLen));
  return { measLen, staves, pieces, nMeas };
}

export function toMusicXML(sc, opt = {}) {
  const { measLen, staves, pieces, nMeas } = layout(sc);
  const color = opt.color || '#7468ff';
  const marks = new Map((opt.marks || []).map((m) => [`${m.gi}:${m.ei}`, m.color]));
  const colorOf = (gi, ei) => {
    const mk = marks.get(`${gi}:${ei}`);
    if (mk) return mk;
    const s = opt.sel;
    if (s && s.gi === gi && ei >= (s.a ?? s.ei) && ei <= (s.b ?? s.ei)) return color;
    return null;
  };
  const o = [];
  o.push('<?xml version="1.0" encoding="UTF-8"?>');
  o.push('<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 3.1 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">');
  o.push('<score-partwise version="3.1">');
  if (sc.title) o.push(`<work><work-title>${esc(sc.title)}</work-title></work>`);
  o.push(`<identification>${sc.composer ? `<creator type="composer">${esc(sc.composer)}</creator>` : ''}<encoding><software>Cantoro</software></encoding></identification>`);
  o.push('<part-list>');
  sc.parts.forEach((p, i) => o.push(`<score-part id="P${i + 1}"><part-name>${esc(p.name)}</part-name></score-part>`));
  o.push('</part-list>');
  const lyricState = {};
  sc.parts.forEach((p, pi) => {
    o.push(`<part id="P${pi + 1}">`);
    const myStaves = staves.map((x, gi) => ({ ...x, gi })).filter((x) => x.pi === pi);
    for (let m = 0; m < nMeas; m++) {
      o.push(`<measure number="${m + 1}">`);
      if (m === 0) {
        o.push(`<attributes><divisions>${DIV}</divisions><key><fifths>${sc.fifths}</fifths><mode>${sc.mode || 'major'}</mode></key><time><beats>${sc.beats}</beats><beat-type>${sc.beatType}</beat-type></time>`);
        if (myStaves.length > 1) o.push(`<staves>${myStaves.length}</staves>`);
        myStaves.forEach((x, k) => {
          const c = x.s.clef;
          const n = myStaves.length > 1 ? ` number="${k + 1}"` : '';
          if (c === 'F') o.push(`<clef${n}><sign>F</sign><line>4</line></clef>`);
          else if (c === 'C3') o.push(`<clef${n}><sign>C</sign><line>3</line></clef>`);
          else if (c === 'G8') o.push(`<clef${n}><sign>G</sign><line>2</line><clef-octave-change>-1</clef-octave-change></clef>`);
          else o.push(`<clef${n}><sign>G</sign><line>2</line></clef>`);
        });
        o.push('</attributes>');
        if (pi === 0) o.push(`<direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>${sc.tempo}</per-minute></metronome></direction-type><sound tempo="${sc.tempo}"/></direction>`);
      }
      myStaves.forEach((x, k) => {
        if (k > 0) o.push(`<backup><duration>${measLen}</duration></backup>`);
        const staffTag = myStaves.length > 1 ? `<staff>${k + 1}</staff>` : '';
        const voice = k * 4 + 1;
        const t0 = m * measLen, t1 = t0 + measLen;
        const ps = pieces[x.gi].filter((q) => q.t >= t0 && q.t < t1);
        let tupAcc = 0;
        let filled = 0;
        if (!ps.length) {
          o.push(`<note><rest measure="yes"/><duration>${measLen}</duration><voice>${voice}</voice>${staffTag}</note>`);
          return;
        }
        ps.forEach((q) => {
          const e = q.e;
          const cc = colorOf(q.gi, q.ei);
          const sel = !!cc;
          const col = cc ? ` color="${cc}"` : '';
          if (q.first && e.ch && KINDS[e.ch.k]) {
            if (opt.chordWords) o.push(`<direction placement="above"><direction-type><words font-weight="bold"${cc ? ` color="${cc}"` : ''}>${esc(chordLabel(e.ch, sc.fifths, opt.chordWords))}</words></direction-type>${staffTag}</direction>`);
            else {
              const r = rootSpell(e.ch.r, sc.fifths, e.ch.s);
              const K = KINDS[e.ch.k];
              let h = `<harmony print-frame="no"><root><root-step>${r.step}</root-step>${r.alter ? `<root-alter>${r.alter}</root-alter>` : ''}</root><kind text="${esc(K.txt)}">${K.xml}</kind>`;
              if (e.ch.b != null && e.ch.b !== e.ch.r) { const b = rootSpell(e.ch.b, sc.fifths, e.ch.bs); h += `<bass><bass-step>${b.step}</bass-step>${b.alter ? `<bass-alter>${b.alter}</bass-alter>` : ''}</bass>`; }
              if (e.ch.k === 'add9') h += '<degree><degree-value>9</degree-value><degree-alter>0</degree-alter><degree-type>add</degree-type></degree>';
              o.push(h + (staffTag ? `<staff>${k + 1}</staff>` : '') + '</harmony>');
            }
          }
          if (q.first && e.dyn) o.push(`<direction placement="below"><direction-type><dynamics><${e.dyn}/></dynamics></direction-type>${staffTag}</direction>`);
          const prev = x.s.ev[q.ei - 1];
          const tieIn = q.first && prev && prev.tie && !prev.rest;
          // tuplets
          let tupStart = false, tupStop = false;
          if (e.tup) {
            if (tupAcc === 0) tupStart = true;
            tupAcc += q.len;
            if (tupAcc >= DUR[e.d].div * 2 - 1) { tupStop = true; tupAcc = 0; }
          } else tupAcc = 0;
          const notes = e.rest ? [null] : e.n;
          notes.forEach((nt, ni) => {
            const b = [];
            b.push(`<note${col}>`);
            if (ni > 0) b.push('<chord/>');
            if (!nt) b.push('<rest/>');
            else {
              const sp = spell(nt.m, sc.fifths, nt.p || 0);
              b.push(`<pitch><step>${sp.step}</step>${sp.alter ? `<alter>${sp.alter}</alter>` : ''}<octave>${sp.oct}</octave></pitch>`);
            }
            b.push(`<duration>${q.len}</duration>`);
            const tStop = nt && (!q.first || (tieIn && prev.n.some((pn) => pn.m === nt.m)));
            const tStart = nt && (!q.last || (e.tie && x.s.ev[q.ei + 1] && !x.s.ev[q.ei + 1].rest && x.s.ev[q.ei + 1].n.some((nn) => nn.m === nt.m)));
            if (tStop) b.push('<tie type="stop"/>');
            if (tStart) b.push('<tie type="start"/>');
            b.push(`<voice>${voice}</voice>`);
            b.push(`<type>${e.tup ? DUR[e.d].type : TYPE_BY_DIV[DUR[q.d] ? DUR[q.d].div : 48] || 'quarter'}</type>`);
            for (let i = 0; i < q.dots; i++) b.push('<dot/>');
            if (e.tup) b.push('<time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification>');
            if (sel && nt) b.push(`<notehead color="${cc}">normal</notehead>`);
            b.push(staffTag);
            const nots = [];
            if (tStop) nots.push('<tied type="stop"/>');
            if (tStart) nots.push('<tied type="start"/>');
            if (ni === 0 && tupStart) nots.push('<tuplet type="start" bracket="yes"/>');
            if (ni === 0 && tupStop) nots.push('<tuplet type="stop"/>');
            if (ni === 0 && q.first && e.art && e.art.length) {
              const arts = e.art.filter((a) => a !== 'fermata');
              if (arts.length) nots.push(`<articulations>${arts.map((a) => `<${a}/>`).join('')}</articulations>`);
              if (e.art.includes('fermata')) nots.push('<fermata type="upright"/>');
            }
            if (nots.length) b.push(`<notations>${nots.join('')}</notations>`);
            if (ni === 0 && q.first && e.lyr && !e.rest) {
              const key = x.gi;
              const cont = lyricState[key];
              let txt = e.lyr, syl;
              const hy = /-$/.test(txt);
              if (hy) txt = txt.slice(0, -1);
              syl = cont ? (hy ? 'middle' : 'end') : (hy ? 'begin' : 'single');
              lyricState[key] = hy;
              b.push(`<lyric number="1"><syllabic>${syl}</syllabic><text>${esc(txt)}</text></lyric>`);
            }
            b.push('</note>');
            o.push(b.join(''));
          });
          filled = q.t + q.len - t0;
        });
        // pad the measure with rests
        if (filled < measLen) decompose(measLen - filled).forEach((r) => {
          o.push(`<note><rest/><duration>${r.len}</duration><voice>${voice}</voice><type>${DUR[r.d].type}</type>${'<dot/>'.repeat(r.dots)}${staffTag}</note>`);
        });
      });
      if (m === nMeas - 1) o.push('<barline location="right"><bar-style>light-heavy</bar-style></barline>');
      o.push('</measure>');
    }
    o.push('</part>');
  });
  o.push('</score-partwise>');
  return o.join('\n');
}

// ---------- MusicXML import (first voice per staff) ----------
export function fromMusicXML(xml) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.querySelector('parsererror')) throw new Error('MusicXML konnte nicht gelesen werden');
  const txt = (el, sel) => { const x = el && el.querySelector(sel); return x ? x.textContent.trim() : ''; };
  const sc = newScore('voice');
  sc.parts = [];
  sc.title = txt(doc, 'work-title') || txt(doc, 'movement-title') || 'Importiert';
  sc.composer = txt(doc, 'creator[type=composer]');
  const names = {};
  doc.querySelectorAll('score-part').forEach((sp) => { names[sp.id] = txt(sp, 'part-name'); });
  let first = true;
  const typeToDur = { whole: 'w', half: 'h', quarter: 'q', eighth: 'e', '16th': 's', '32nd': 't', '64th': 't', breve: 'w' };
  doc.querySelectorAll('part').forEach((part) => {
    let divisions = 1, nStaves = 1;
    const staves = [];
    const voiceOf = {}; // staff -> first voice seen
    const lastEv = {};
    const ensure = (k) => { while (staves.length < k) staves.push({ clef: 'G', ev: [] }); };
    part.querySelectorAll(':scope > measure').forEach((meas) => {
      const at = meas.querySelector('attributes');
      if (at) {
        if (txt(at, 'divisions')) divisions = +txt(at, 'divisions');
        if (txt(at, 'staves')) nStaves = +txt(at, 'staves');
        ensure(nStaves);
        if (first) {
          if (txt(at, 'key > fifths')) sc.fifths = +txt(at, 'key > fifths');
          if (txt(at, 'key > mode')) sc.mode = txt(at, 'key > mode');
          if (txt(at, 'time > beats')) { sc.beats = parseInt(txt(at, 'time > beats'), 10) || 4; sc.beatType = +txt(at, 'time > beat-type') || 4; }
        }
        at.querySelectorAll('clef').forEach((c) => {
          const k = +(c.getAttribute('number') || 1);
          ensure(k);
          const sign = txt(c, 'sign'), oc = txt(c, 'clef-octave-change');
          staves[k - 1].clef = sign === 'F' ? 'F' : sign === 'C' ? 'C3' : oc === '-1' ? 'G8' : 'G';
        });
      }
      if (first) { const pm = meas.querySelector('per-minute'); if (pm) sc.tempo = Math.round(+pm.textContent) || sc.tempo; const snd = meas.querySelector('sound[tempo]'); if (snd) sc.tempo = Math.round(+snd.getAttribute('tempo')) || sc.tempo; }
      ensure(1);
      const pendingDyn = {};
      const pendingCh = {};
      for (const el of meas.children) {
        if (el.tagName === 'direction') {
          const dy = el.querySelector('dynamics > *');
          if (dy) pendingDyn[+(txt(el, 'staff') || 1)] = dy.tagName;
          continue;
        }
        if (el.tagName === 'harmony') {
          const rs = txt(el, 'root-step');
          if (rs && STEP_PC[rs] != null) {
            const ra = +txt(el, 'root-alter') || 0;
            const kx = txt(el, 'kind') || 'major';
            const kt = (el.querySelector('kind') && el.querySelector('kind').getAttribute('text')) || '';
            let k = Object.keys(KINDS).find((id) => KINDS[id].xml === kx && KINDS[id].txt === kt) || Object.keys(KINDS).find((id) => KINDS[id].xml === kx) || (/minor/.test(kx) ? 'min' : /dominant/.test(kx) ? 'dom7' : 'maj');
            const ch = { r: (STEP_PC[rs] + ra + 12) % 12, k };
            if (ra) ch.s = ra;
            const bs = txt(el, 'bass-step');
            if (bs && STEP_PC[bs] != null) { const ba = +txt(el, 'bass-alter') || 0; ch.b = (STEP_PC[bs] + ba + 12) % 12; if (ba) ch.bs = ba; }
            pendingCh[+(txt(el, 'staff') || 1)] = ch;
          }
          continue;
        }
        if (el.tagName !== 'note') continue;
        if (el.querySelector('grace') || el.querySelector('cue')) continue;
        const st = +(txt(el, 'staff') || 1);
        ensure(st);
        const v = txt(el, 'voice') || '1';
        if (voiceOf[st] == null) voiceOf[st] = v;
        if (voiceOf[st] !== v) continue;
        const isChord = !!el.querySelector('chord');
        const dur = +txt(el, 'duration') || 0;
        const pitchEl = el.querySelector('pitch');
        let midi = null;
        if (pitchEl) midi = (+txt(pitchEl, 'octave') + 1) * 12 + STEP_PC[txt(pitchEl, 'step')] + (+txt(pitchEl, 'alter') || 0);
        const alter = pitchEl ? +txt(pitchEl, 'alter') || 0 : 0;
        if (isChord && lastEv[st] && midi != null) { lastEv[st].n.push({ m: midi, p: alter > 0 ? 1 : alter < 0 ? -1 : 0 }); continue; }
        const len = Math.round((dur * DIV) / divisions);
        const tup = !!el.querySelector('time-modification');
        let d = typeToDur[txt(el, 'type')];
        let dots = el.querySelectorAll('dot').length;
        if (!d || el.querySelector('rest[measure=yes]')) {
          // derive from the duration
          const parts = decompose(len || 48);
          d = parts[0].d; dots = parts[0].dots;
          if (parts.length > 1 && el.querySelector('rest')) {
            parts.forEach((pp) => staves[st - 1].ev.push({ d: pp.d, dots: pp.dots, rest: true, n: [] }));
            lastEv[st] = null;
            continue;
          }
        }
        const ev = { d, dots, rest: !pitchEl, n: pitchEl ? [{ m: midi, p: alter > 0 ? 1 : alter < 0 ? -1 : 0 }] : [] };
        if (tup) ev.tup = true;
        if ([...el.querySelectorAll('tie')].some((t) => t.getAttribute('type') === 'start')) ev.tie = true;
        const arts = [];
        ['staccato', 'accent', 'tenuto', 'strong-accent'].forEach((a) => { if (el.querySelector(`articulations > ${a}`)) arts.push(a); });
        if (el.querySelector('fermata')) arts.push('fermata');
        if (arts.length) ev.art = arts;
        const ly = el.querySelector('lyric');
        if (ly) { const s = txt(ly, 'syllabic'); ev.lyr = txt(ly, 'text') + (s === 'begin' || s === 'middle' ? '-' : ''); }
        if (pendingDyn[st]) { ev.dyn = pendingDyn[st]; delete pendingDyn[st]; }
        if (pendingCh[st]) { ev.ch = pendingCh[st]; delete pendingCh[st]; }
        staves[st - 1].ev.push(ev);
        lastEv[st] = ev;
      }
    });
    // drop trailing rests
    staves.forEach((s) => { while (s.ev.length && s.ev[s.ev.length - 1].rest) s.ev.pop(); });
    sc.parts.push({ name: names[part.id] || `Stimme ${sc.parts.length + 1}`, staves });
    first = false;
  });
  if (!sc.parts.length) throw new Error('Keine Stimmen gefunden');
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
export class Editor {
  constructor({ container, engine, hooks }) {
    this.el = container;
    this.engine = engine;
    this.hooks = hooks; // toast, mark(midi, on), naming(), onChange(), onPre(), chordTones(ch)
    this.sc = null;
    this.staff = 0; // global staff index for input
    this.sel = -1; // selected event index in current staff (-1 = before first)
    this.anchor = null; // range selection: other end (index) or null
    this.cur = { d: 'q', dots: 0, tup: false };
    this.chordMode = false;
    this.undoStack = []; this.redoStack = [];
    this.osmd = null; this.dirty = false; this.rendering = false;
    this.zoom = Math.min(screen.width, screen.height) < 600 ? 0.75 : 1;
    this.lastInsert = 0;
    this.rec = null;
    this.play = null;
    this.pre = null; // pre-entry: { ev: [...], src, chord: bool } shown grey after the selection
    this.marks = []; // [{gi, ei, color}] e.g. part-writing issues
    this.playChords = false;
    try { this.clip = JSON.parse(localStorage.getItem('cantoro-clip') || 'null'); } catch (e) { this.clip = null; }
    this.load();
    this.bindPointer();
  }

  // ----- model helpers -----
  get staves() { return this.sc.parts.flatMap((p) => p.staves); }
  get st() { return this.staves[this.staff]; }
  get ev() { return this.st.ev; }
  selEv() { return this.ev[this.sel] || null; }
  range() {
    if (this.sel < 0 || !this.selEv()) return null;
    if (this.anchor == null || !this.ev[this.anchor]) return [this.sel, this.sel];
    return [Math.min(this.anchor, this.sel), Math.max(this.anchor, this.sel)];
  }
  targets() { const r = this.range(); return r ? this.ev.slice(r[0], r[1] + 1) : []; }
  get isRange() { const r = this.range(); return !!r && r[1] > r[0]; }
  staffLabel(gi) {
    let k = 0;
    for (const p of this.sc.parts) for (let i = 0; i < p.staves.length; i++, k++) if (k === gi) return p.staves.length > 1 ? `${p.name} ${i === 0 ? '(oben)' : '(unten)'}` : p.name;
    return '';
  }
  partOf(gi) { let k = 0; for (const p of this.sc.parts) { if (gi < k + p.staves.length) return { part: p, first: k, idx: gi - k }; k += p.staves.length; } return null; }
  load() {
    try { this.sc = JSON.parse(localStorage.getItem('cantoro-editor') || 'null'); } catch (e) { this.sc = null; }
    if (!this.sc || !this.sc.parts) this.sc = newScore('piano');
    this.sel = this.ev.length - 1;
  }
  save() { clearTimeout(this.saveT); this.saveT = setTimeout(() => localStorage.setItem('cantoro-editor', JSON.stringify(this.sc)), 300); }
  snapshot() {
    this.undoStack.push(JSON.stringify({ sc: this.sc, staff: this.staff, sel: this.sel }));
    if (this.undoStack.length > 150) this.undoStack.shift();
    this.redoStack = [];
  }
  restore(s) { const o = JSON.parse(s); this.sc = o.sc; this.staff = Math.min(o.staff, this.staves.length - 1); this.sel = Math.min(o.sel, this.ev.length - 1); this.anchor = null; this.changed(); }
  undo() { if (!this.undoStack.length) return; this.redoStack.push(JSON.stringify({ sc: this.sc, staff: this.staff, sel: this.sel })); this.restore(this.undoStack.pop()); }
  redo() { if (!this.redoStack.length) return; this.undoStack.push(JSON.stringify({ sc: this.sc, staff: this.staff, sel: this.sel })); this.restore(this.redoStack.pop()); }
  changed(noRender) { this.marks = []; this.save(); if (!noRender) this.render(); this.hooks.onChange && this.hooks.onChange(); }
  notify() { this.hooks.onChange && this.hooks.onChange(); }
  setScore(sc) { this.snapshot(); this.sc = sc; this.staff = 0; this.sel = this.ev.length - 1; this.anchor = null; this.pre = null; this.changed(); this.hooks.onPre && this.hooks.onPre(); }

  // ----- rendering -----
  // score shown on screen: the real one plus the grey pre-entry after the selection
  viewScore() {
    if (!this.pre || !this.pre.ev.length) return { sc: this.sc, marks: this.marks };
    const sc = JSON.parse(JSON.stringify(this.sc));
    const ev = sc.parts.flatMap((p) => p.staves)[this.staff].ev;
    const at = this.sel + 1;
    ev.splice(at, 0, ...this.pre.ev.map((e) => JSON.parse(JSON.stringify(e))));
    const marks = this.pre.ev.map((_, i) => ({ gi: this.staff, ei: at + i, color: PRE_COLOR }));
    return { sc, marks: this.marks.concat(marks) };
  }
  async render() {
    this.dirty = true;
    if (this.rendering) return;
    this.rendering = true;
    try {
      while (this.dirty) {
        this.dirty = false;
        const lib = await loadOSMD();
        if (!this.osmd) {
          this.osmd = new lib.OpenSheetMusicDisplay(this.el, {
            autoResize: true, backend: 'svg', drawTitle: true, drawComposer: true, drawCredits: false,
            drawPartNames: true, autoBeam: true, pageBackgroundColor: '#ffffff', coloringMode: 0,
            followCursor: true, cursorsOptions: [{ type: 0, color: '#ff8a3d', alpha: 0.55, follow: true }],
          });
        }
        const r = this.range();
        const sel = r ? { gi: this.staff, a: r[0], b: r[1] } : null;
        const view = this.viewScore();
        const xml = toMusicXML(view.sc, { sel, marks: view.marks, chordWords: this.hooks.naming ? this.hooks.naming() : 'de' });
        this.lay = layout(view.sc);
        const y = this.el.scrollTop;
        await this.osmd.load(xml);
        this.osmd.zoom = this.zoom;
        this.osmd.render();
        if (this.play) this.cursorTo(this.play.cursorT || 0); else this.osmd.cursor.hide();
        this.el.scrollTop = y;
        if (!this.play) this.scrollToSel();
      }
    } catch (e) { console.error(e); this.hooks.toast && this.hooks.toast('Notensatz-Fehler: ' + e.message); }
    this.rendering = false;
  }
  scrollToSel() {
    const els = this.el.querySelectorAll('[fill="#7468ff"], [fill="#7468FF"], [fill="#9aa0b8"]');
    if (!els.length) return;
    const r = els[els.length - 1].getBoundingClientRect(), c = this.el.getBoundingClientRect();
    if (r.top < c.top + 20 || r.bottom > c.bottom - 20) this.el.scrollTop += r.top - c.top - c.height / 3;
  }
  setZoom(f) { this.zoom = Math.max(0.35, Math.min(3, this.zoom * f)); this.render(); }

  // ----- picking -----
  noteItems() {
    const gs = this.osmd && this.osmd.GraphicSheet;
    const out = [];
    if (!gs) return out;
    for (const row of gs.MeasureList || []) for (const gm of row || []) {
      if (!gm || !gm.staffEntries) continue;
      for (const se of gm.staffEntries) for (const gve of se.graphicalVoiceEntries || []) for (const gn of gve.notes || []) {
        const p = gn.PositionAndShape.AbsolutePosition;
        const sn = gn.sourceNote;
        out.push({ x: p.x, y: p.y, gi: sn.ParentStaff.idInMusicSheet, t: Math.round(sn.getAbsoluteTimestamp().RealValue * 4 * DIV) });
      }
    }
    return out;
  }
  toUnits(cx, cy) {
    const svg = this.el.querySelector('svg');
    if (!svg || !this.osmd) return null;
    const r = svg.getBoundingClientRect();
    const u = 10 * this.osmd.zoom;
    return { x: (cx - r.left) / u, y: (cy - r.top) / u };
  }
  // event under a screen point (in the score as shown, incl. pre-entry)
  pick(cx, cy, maxD = 6) {
    const p = this.toUnits(cx, cy);
    if (!p || !this.lay) return null;
    let best = null;
    for (const it of this.noteItems()) {
      const d = Math.abs(it.x - p.x) + Math.abs(it.y - p.y) * 0.6;
      if (!best || d < best.d) best = { d, it };
    }
    if (!best || best.d > maxD) return null;
    const { gi, t } = best.it;
    const pc = this.lay.pieces[gi];
    if (!pc) return null;
    const hit = pc.find((q) => t >= q.t && t < q.t + q.len);
    let ei = hit ? hit.ei : this.staves[gi] ? this.staves[gi].ev.length - 1 : -1;
    // map indices of the shown score back to the real one
    let pre = false;
    if (this.pre && this.pre.ev.length && gi === this.staff) {
      const at = this.sel + 1, n = this.pre.ev.length;
      if (ei >= at && ei < at + n) pre = true;
      else if (ei >= at + n) ei -= n;
    }
    return { gi, ei, pre, it: best.it };
  }

  // tap on a note / rest -> select it (Shift or range mode: extend the selection)
  onClick(e) {
    const h = this.pick(e.clientX, e.clientY);
    if (!h) return;
    if (h.pre) { this.prePlay(); return; }
    const extend = (e.shiftKey || this.rangeMode) && h.gi === this.staff && this.sel >= 0;
    if (extend) { if (this.anchor == null) this.anchor = this.sel; }
    else this.anchor = null;
    this.selByUser = true;
    this.staff = h.gi; this.sel = h.ei;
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
    const isSelHit = (h) => h && !h.pre && h.gi === this.staff && h.ei === this.sel;
    el.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2) {
        const [a, b] = e.touches;
        pinch = { d0: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), z0: this.zoom, f: 1 };
        if (dn && dn.drag) this.cancelDrag(dn);
        dn = null; hideTip();
        e.preventDefault();
        return;
      }
      const t = e.touches[0];
      // touching the selected note starts a drag instead of scrolling
      if (t && isSelHit(this.pick(t.clientX, t.clientY, 5))) e.preventDefault();
    }, { passive: false });
    el.addEventListener('touchmove', (e) => {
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
    el.addEventListener('touchend', endPinch);
    el.addEventListener('touchcancel', endPinch);

    el.addEventListener('pointerdown', (e) => {
      if (pinch || (e.pointerType === 'mouse' && e.button !== 0) || this.play) return;
      const hit = this.pick(e.clientX, e.clientY, 5);
      const canDrag = hit && !hit.pre && !(this.pre && this.pre.ev.length) && (e.pointerType === 'mouse' ? !e.shiftKey : isSelHit(hit));
      dn = { id: e.pointerId, x: e.clientX, y: e.clientY, hit, canDrag, drag: null };
    });
    el.addEventListener('pointermove', (e) => {
      if (!dn || dn.id !== e.pointerId || pinch) return;
      const dx = e.clientX - dn.x, dy = e.clientY - dn.y;
      if (!dn.drag) {
        if (!dn.canDrag || Math.hypot(dx, dy) < 7) return;
        try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        this.startDrag(dn, Math.abs(dx) > Math.abs(dy) ? 'x' : 'y');
      }
      e.preventDefault();
      const txt = this.dragTo(dn, e.clientX, e.clientY);
      if (txt) showTip(e.clientX, e.clientY, txt);
    });
    const up = (e) => {
      if (!dn || dn.id !== e.pointerId) return;
      const d = dn; dn = null;
      hideTip();
      if (d.drag) { if (e.type === 'pointercancel') this.cancelDrag(d); else this.endDrag(d); return; }
      if (e.type === 'pointerup' && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 10) this.onClick(e);
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  }
  startDrag(dn, axis) {
    const { gi, ei } = dn.hit;
    this.staff = gi; this.sel = ei; this.anchor = null; this.selByUser = true;
    const e = this.ev[ei];
    if (!e) return;
    this.snapshot();
    dn.drag = { axis, gi, ei, orig: e.n.map((n) => ({ ...n })), steps: 0, to: ei, items: this.noteItems().filter((it) => it.gi === gi) };
    this.notify();
  }
  dragTo(dn, cx, cy) {
    const d = dn.drag;
    const e = this.staves[d.gi].ev[d.ei];
    if (!e) return '';
    const name = (ms) => ms.map((m) => (this.hooks.noteName ? this.hooks.noteName(m) : m)).join(' ');
    if (d.axis === 'y') {
      if (e.rest) return 'Pause';
      const u = 10 * this.osmd.zoom;
      const steps = Math.round(-(cy - dn.y) / (u / 2));
      if (steps !== d.steps) {
        d.steps = steps;
        e.n = d.orig.map((n) => ({ m: diatonicShift(n.m, steps, this.sc.fifths), p: 0 }));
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
      const pc = this.lay.pieces[d.gi];
      const hit = pc && pc.find((q) => best.it.t >= q.t && best.it.t < q.t + q.len);
      if (hit) d.to = hit.ei;
    }
    const meas = this.lay ? Math.floor((this.lay.pieces[d.gi].find((q) => q.ei === d.to)?.t || 0) / this.lay.measLen) + 1 : 1;
    return d.to === d.ei ? '↔ hier lassen' : `↔ an Position ${d.to + 1} (Takt ${meas})`;
  }
  endDrag(dn) {
    const d = dn.drag;
    const ev = this.staves[d.gi].ev;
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
    const e = this.staves[d.gi].ev[d.ei];
    if (e) e.n = d.orig;
    this.undoStack.pop();
    this.render();
  }

  audition(ms, dur = 0.5) {
    if (!this.engine.ctx) return;
    const t = this.engine.now + 0.01;
    ms.forEach((m) => this.engine.playNote(m, 0.6, t, dur));
  }

  // ----- editing -----
  refPitch() {
    for (let i = this.sel; i >= 0; i--) { const e = this.ev[i]; if (e && !e.rest && e.n.length) return e.n[0].m; }
    return CLEF_HOME[this.st.clef] || 67;
  }
  newEvent(ms, rest = false) {
    return { d: this.cur.d, dots: this.cur.dots, ...(this.cur.tup ? { tup: true } : {}), rest, n: rest ? [] : ms.map((m) => ({ m, p: 0 })) };
  }
  insert(ms, { rest = false, chord = false, live = false } = {}) {
    this.snapshot();
    this.anchor = null;
    const now = performance.now();
    const cur = this.selEv();
    if (!rest && cur && !cur.rest && (chord || this.chordMode || (live && this.lastLive && now - this.lastInsert < 70))) {
      for (const m of ms) if (!cur.n.some((n) => n.m === m)) cur.n.push({ m, p: 0 });
      cur.n.sort((a, b) => a.m - b.m);
    } else {
      this.ev.splice(this.sel + 1, 0, this.newEvent(ms, rest));
      this.sel++;
    }
    this.lastInsert = now;
    this.lastLive = live;
    this.selByUser = false;
    this.changed();
  }
  letter(step, add) {
    const naming = this.hooks.naming ? this.hooks.naming() : 'de';
    let st = step.toUpperCase(), alt0 = 0;
    if (naming === 'de') { if (st === 'H') st = 'B'; else if (st === 'B') { st = 'B'; alt0 = -1; } }
    if (!STEP_PC.hasOwnProperty(st)) return;
    if (add && (!this.selEv() || this.selEv().rest)) add = false;
    const ka = keyAlter(this.sc.fifths);
    const pc = (STEP_PC[st] + (alt0 || ka[st]) + 12) % 12;
    const ref = add && this.selEv() && !this.selEv().rest ? Math.max(...this.selEv().n.map((n) => n.m)) : this.refPitch();
    let m = ref - ((ref - pc) % 12 + 12) % 12; // same pc at or below ref
    if (add) { while (m <= ref) m += 12; } // chord notes stack upwards
    else if (ref - m > 6) m += 12;
    this.insert([m], { chord: add });
    this.audition(add ? this.selEv().n.map((n) => n.m) : [m]);
  }
  rest() { this.insert([], { rest: true }); }
  setDur(d) {
    this.cur.d = d;
    this.cur.dots = 0;
    const ts = this.selByUser ? this.targets() : [];
    if (ts.length) { this.snapshot(); ts.forEach((e) => { e.d = d; e.dots = 0; if (this.cur.tup) e.tup = true; else delete e.tup; }); this.changed(); }
    else this.notify();
  }
  toggleDot() {
    this.cur.dots = this.cur.dots ? 0 : 1;
    const ts = this.selByUser ? this.targets() : [];
    if (ts.length) { this.snapshot(); ts.forEach((e) => { e.dots = this.cur.dots; }); this.changed(); } else this.notify();
  }
  toggleTup() {
    this.cur.tup = !this.cur.tup;
    const ts = this.selByUser ? this.targets() : [];
    if (ts.length) { this.snapshot(); ts.forEach((e) => { if (this.cur.tup) e.tup = true; else delete e.tup; }); this.changed(); } else this.notify();
  }
  transposeSel(semi, pref) {
    const ts = this.targets().filter((e) => !e.rest);
    if (!ts.length) return;
    this.snapshot();
    const ka = keyAlter(this.sc.fifths);
    ts.forEach((e) => {
      e.n.forEach((n) => { n.m += semi; n.p = Math.abs(semi) === 12 ? n.p : (pref != null ? pref : semi > 0 ? 1 : -1); });
      // keep diatonic notes plain
      e.n.forEach((n) => { const s0 = spell(n.m, this.sc.fifths, 0); if (Math.abs(semi) !== 12 && s0.alter === ka[s0.step]) n.p = 0; });
    });
    this.changed();
    if (ts.length === 1) this.audition(ts[0].n.map((n) => n.m));
  }
  // move notes by scale steps (used by Alt+arrows and drag)
  stepSel(steps) {
    const ts = this.targets().filter((e) => !e.rest);
    if (!ts.length) return;
    this.snapshot();
    ts.forEach((e) => { e.n = e.n.map((n) => ({ m: diatonicShift(n.m, steps, this.sc.fifths), p: 0 })); });
    this.changed();
    if (ts.length === 1) this.audition(ts[0].n.map((n) => n.m), 0.3);
  }
  enharmonic() {
    const ts = this.targets().filter((e) => !e.rest);
    if (!ts.length) return;
    this.snapshot();
    ts.forEach((e) => e.n.forEach((n) => { const s = spell(n.m, this.sc.fifths, n.p || 0); n.p = s.alter > 0 ? -1 : s.alter < 0 ? 1 : (this.sc.fifths >= 0 ? -1 : 1); }));
    this.changed();
  }
  toggleTie() { const e = this.selEv(); if (!e || e.rest) return; this.snapshot(); e.tie = !e.tie; this.changed(); }
  toggleArt(a) {
    const ts = this.targets();
    if (!ts.length) return;
    this.snapshot();
    const on = !(ts[0].art || []).includes(a);
    ts.forEach((e) => {
      e.art = (e.art || []).filter((x) => x !== a);
      if (on && !e.rest) e.art.push(a);
      if (!e.art.length) delete e.art;
    });
    this.changed();
  }
  setDyn(d) { const e = this.range() ? this.ev[this.range()[0]] : null; if (!e) return; this.snapshot(); e.dyn = d || undefined; this.changed(); }
  setLyric(t) { const e = this.selEv(); if (!e || e.rest) return false; this.snapshot(); e.lyr = t || undefined; this.changed(); return true; }
  setChord(ch) { const e = this.selEv(); if (!e) return false; this.snapshot(); if (ch) e.ch = ch; else delete e.ch; this.changed(); return true; }
  nextNote() { for (let i = this.sel + 1; i < this.ev.length; i++) if (!this.ev[i].rest) { this.sel = i; this.anchor = null; this.render(); this.notify(); return true; } return false; }
  toRest() { const ts = this.targets(); if (!ts.length) return; this.snapshot(); const toR = !ts[0].rest; ts.forEach((e) => { e.rest = toR; if (toR) { e.n = []; delete e.tie; } else e.n = [{ m: this.refPitch(), p: 0 }]; }); this.changed(); }
  del() {
    const r = this.range();
    if (!r) return;
    this.snapshot();
    this.ev.splice(r[0], r[1] - r[0] + 1);
    this.sel = Math.min(r[0], this.ev.length) - 1;
    if (this.sel < 0 && this.ev.length) this.sel = 0;
    this.anchor = null;
    this.changed();
  }
  move(dx, extend = false) {
    if (extend) { if (this.anchor == null) this.anchor = this.sel; } else this.anchor = null;
    this.sel = Math.max(-1, Math.min(this.ev.length - 1, this.sel + dx));
    if (extend && this.sel < 0) this.sel = 0;
    this.selByUser = true;
    this.render(); this.notify();
    this.hooks.onPre && this.hooks.onPre();
    const e = this.selEv(); if (e && !e.rest && !extend) this.audition(e.n.map((n) => n.m), 0.3);
  }
  selectAll() { if (!this.ev.length) return; this.anchor = 0; this.sel = this.ev.length - 1; this.selByUser = true; this.render(); this.notify(); }
  clearRange() { if (this.anchor == null) return; this.anchor = null; this.render(); this.notify(); }
  setStaff(gi) {
    // keep the time position when switching staves
    const t = this.timeOf(this.staff, this.sel);
    this.staff = Math.max(0, Math.min(this.staves.length - 1, gi));
    this.sel = this.indexAt(this.staff, t);
    this.anchor = null;
    this.render(); this.notify();
  }
  timeOf(gi, ei) { let t = 0; const ev = this.staves[gi].ev; for (let i = 0; i <= ei && i < ev.length; i++) t += evLen(ev[i]); return t; }
  indexAt(gi, t) { let acc = 0; const ev = this.staves[gi].ev; for (let i = 0; i < ev.length; i++) { acc += evLen(ev[i]); if (acc >= t) return i; } return ev.length - 1; }
  setProps(p) {
    this.snapshot();
    Object.assign(this.sc, p);
    this.changed();
  }
  addMeasureRests(n = 1) {
    this.snapshot();
    const { measLen } = layout(this.sc);
    const t = this.timeOf(this.staff, this.ev.length - 1);
    let fill = (measLen - (t % measLen)) % measLen + (n - (t % measLen ? 1 : 0)) * measLen;
    if (fill <= 0) fill = measLen;
    decompose(fill).forEach((p) => this.ev.push({ d: p.d, dots: p.dots, rest: true, n: [] }));
    this.sel = this.ev.length - 1;
    this.anchor = null;
    this.changed();
  }

  // ----- clipboard -----
  copy() {
    const ts = this.targets();
    if (!ts.length) return false;
    this.clip = JSON.parse(JSON.stringify(ts));
    try { localStorage.setItem('cantoro-clip', JSON.stringify(this.clip)); } catch (e) { /* full */ }
    this.hooks.toast && this.hooks.toast(`${ts.length} ${ts.length === 1 ? 'Element' : 'Elemente'} kopiert`);
    return true;
  }
  cut() { if (this.copy()) this.del(); }
  paste() {
    if (!this.clip || !this.clip.length) { this.hooks.toast && this.hooks.toast('Zwischenablage ist leer'); return; }
    this.snapshot();
    const evs = JSON.parse(JSON.stringify(this.clip));
    this.ev.splice(this.sel + 1, 0, ...evs);
    this.anchor = this.sel + 1;
    this.sel += evs.length;
    this.selByUser = true;
    this.changed();
  }
  duplicate() {
    const r = this.range();
    if (!r) return;
    this.snapshot();
    const evs = JSON.parse(JSON.stringify(this.ev.slice(r[0], r[1] + 1)));
    this.ev.splice(r[1] + 1, 0, ...evs);
    this.anchor = r[1] + 1;
    this.sel = r[1] + evs.length;
    this.changed();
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
    this.ev.splice(this.sel + 1, 0, ...this.pre.ev);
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
    if (ctx && !ctx.rest) { ctx.n.forEach((n) => this.engine.playNote(n.m, 0.45, t, evLen(ctx) * spd * 0.9)); t += evLen(ctx) * spd; }
    for (const e of this.pre.ev) {
      const L = evLen(e) * spd;
      if (!e.rest) e.n.forEach((n) => this.engine.playNote(n.m, 0.65, t, L * (e.tie ? 1 : 0.92)));
      t += L;
    }
  }
  setPreDur(d) { if (!this.pre) return; this.pre.ev.forEach((e) => { e.d = d; e.dots = 0; delete e.tie; }); this.render(); }

  // ----- input from piano / MIDI / microphone -----
  noteOn(m, src = 'kb') {
    if (this.play) return;
    if (this.rec) {
      if (this.rec.phase === 'rec' && (src !== 'mic' || this.rec.mic)) {
        const lat = src === 'mic' ? SING_LAT : 0;
        this.rec.notes.push({ m, on: this.engine.now - this.rec.t0 - lat, off: null, src });
        this.hooks.onRecNote && this.hooks.onRecNote(this.rec.notes.map((n) => n.m));
      }
      return;
    }
    if (src === 'mic') { if (this.micStep) this.preAddNote(m); return; }
    this.insert([m], { live: true });
  }
  noteOff(m, src = 'kb') {
    if (!this.rec || this.rec.phase !== 'rec') return;
    const n = [...this.rec.notes].reverse().find((x) => x.m === m && x.off == null && x.src === src);
    if (n) n.off = this.engine.now - this.rec.t0 - (src === 'mic' ? SING_LAT : 0);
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
    if (r.free) return this.finishFree(notes, r.grid);
    if (!notes.length) { this.hooks.toast && this.hooks.toast('Keine Töne erkannt.'); return; }
    const secPerDiv = r.beatSec / ((4 / this.sc.beatType) * DIV);
    const q = (s) => Math.max(0, Math.round(s / secPerDiv / r.grid)) * r.grid;
    const qn = notes.map((n) => ({ m: n.m, a: q(n.on), b: Math.max(q(n.on) + r.grid, q(n.off)) }));
    // sung input goes to the pre-entry first
    if (notes.every((n) => n.src === 'mic')) {
      const ev = [];
      this.appendQuantised(ev, qn);
      while (ev.length && ev[ev.length - 1].rest) ev.pop();
      this.preSet(ev, 'rec');
      this.hooks.toast && this.hooks.toast(`${notes.length} gesungene Töne in der Vor-Eingabe – prüfen und „Übernehmen“.`);
      return;
    }
    // target staves: whole part of the current staff, split at middle C for grand staves
    const pt = this.partOf(this.staff);
    const partStaves = [...Array(pt.part.staves.length).keys()].map((i) => pt.first + i);
    const targets = r.split && partStaves.length === 2 ? partStaves : [this.staff];
    this.snapshot();
    // align the target staves to a common start (end of the longest)
    const startT = Math.max(...targets.map((gi) => this.timeOf(gi, this.staves[gi].ev.length - 1)));
    const { measLen } = layout(this.sc);
    const base = Math.ceil(startT / measLen) * measLen;
    targets.forEach((gi, ti) => {
      const ev = this.staves[gi].ev;
      const have = this.timeOf(gi, ev.length - 1);
      if (base > have) decompose(base - have).forEach((p) => ev.push({ d: p.d, dots: p.dots, rest: true, n: [] }));
      const mine = qn.filter((n) => (targets.length === 1 ? true : ti === 0 ? n.m >= 60 : n.m < 60));
      this.appendQuantised(ev, mine);
    });
    this.staff = targets[0];
    this.sel = this.ev.length - 1;
    this.anchor = null;
    this.changed();
    this.hooks.toast && this.hooks.toast(`${notes.length} Töne erkannt und gesetzt (Raster ${r.grid === 12 ? '1/16' : r.grid === 24 ? '1/8' : '1/4'}).`);
  }
  finishFree(notes, grid) {
    // clean up the pitch track: drop blips, merge re-attacks of the same pitch
    notes = notes.filter((n) => n.off - n.on >= 0.07).sort((a, b) => a.on - b.on);
    const merged = [];
    for (const n of notes) {
      const p = merged[merged.length - 1];
      if (p && p.m === n.m && n.on - p.off < 0.045) p.off = Math.max(p.off, n.off);
      else merged.push({ ...n });
    }
    if (!merged.length) { this.hooks.toast && this.hooks.toast('Keine Töne erkannt – bitte deutlicher singen.'); return; }
    const bpm = estimateTempo(merged.map((n) => n.on));
    const beat = 60 / bpm;
    const secPerDiv = beat / DIV;
    const o = merged[0].on;
    const q = (s) => Math.max(0, Math.round((s - o) / secPerDiv / grid)) * grid;
    // sung lines are legato: a short gap before the next tone is breath / consonant, not a rest
    merged.forEach((n, i) => { const nx = merged[i + 1]; if (nx && nx.on - n.off < Math.max(0.18, (nx.on - n.on) * 0.4)) n.off = nx.on; });
    const qn = merged.map((n) => ({ m: n.m, a: q(n.on), b: Math.max(q(n.on) + grid, q(n.off)) }));
    const ev = [];
    this.appendQuantised(ev, qn);
    while (ev.length && ev[ev.length - 1].rest) ev.pop();
    const empty = !this.staves.some((s) => s.ev.some((e) => !e.rest));
    if (empty) { this.sc.tempo = bpm; this.save(); }
    this.preSet(ev, 'free');
    this.hooks.toast && this.hooks.toast(`${merged.length} Töne erkannt · Tempo ≈ ${bpm}${empty ? ' (übernommen)' : ''} – in der Vor-Eingabe prüfen.`);
    return bpm;
  }
  appendQuantised(ev, ns) {
    const groups = new Map();
    for (const n of ns) { if (!groups.has(n.a)) groups.set(n.a, []); groups.get(n.a).push(n); }
    const onsets = [...groups.keys()].sort((x, y) => x - y);
    let t = 0;
    const push = (len, ms) => {
      const parts = decompose(len);
      parts.forEach((p, i) => ev.push({ d: p.d, dots: p.dots, rest: !ms, n: ms ? ms.map((m) => ({ m, p: 0 })) : [], ...(ms && i < parts.length - 1 ? { tie: true } : {}) }));
    };
    onsets.forEach((a, i) => {
      if (a > t) push(a - t, null);
      const g = groups.get(a);
      const next = i + 1 < onsets.length ? onsets[i + 1] : Infinity;
      const end = Math.min(next, Math.max(...g.map((n) => n.b)));
      const ms = [...new Set(g.map((n) => n.m))].sort((x, y) => x - y);
      push(Math.max(end - a, 3), ms);
      t = a + Math.max(end - a, 3);
    });
  }

  // ----- playback with a running cursor -----
  playStop() { if (this.play) this.stopPlay(); else this.startPlay(); }
  cursorTo(t) {
    const c = this.osmd && this.osmd.cursor;
    if (!c) return;
    try {
      const cur = () => Math.round(c.Iterator.currentTimeStamp.RealValue * 4 * DIV);
      if (c.hidden || c.Iterator.EndReached || cur() > t) { c.reset(); c.show(); }
      let guard = 0;
      while (!c.Iterator.EndReached && guard++ < 5000) {
        c.next();
        if (c.Iterator.EndReached || cur() > t) { c.previous(); break; }
      }
      if (cur() > t) c.reset();
      c.update();
    } catch (e) { /* cursor is cosmetic */ }
  }
  async startPlay(fromSel = true) {
    await this.engine.init();
    if (this.pre) { this.pre = null; this.render(); this.hooks.onPre && this.hooks.onPre(); }
    const secPerDiv = 60 / this.sc.tempo / DIV;
    const startT = fromSel && this.sel > 0 && !this.isRange ? this.timeOf(this.staff, this.sel - 1) : fromSel && this.isRange ? this.timeOf(this.staff, this.range()[0] - 1) : 0;
    const stopT = this.isRange ? this.timeOf(this.staff, this.range()[1]) : Infinity;
    const t0 = this.engine.now + 0.1 - startT * secPerDiv;
    const timers = [];
    const at = (when, fn) => timers.push(setTimeout(fn, Math.max(0, (when - this.engine.now) * 1000)));
    let endT = 0;
    const onsets = new Set();
    this.staves.forEach((s, gi) => {
      let t = 0;
      const ev = s.ev;
      ev.forEach((e, i) => {
        const L = evLen(e);
        if (t >= startT && t < stopT) {
          onsets.add(t);
          const when = t0 + t * secPerDiv;
          if (!e.rest) {
            const prev = ev[i - 1];
            const ms = e.n.map((n) => n.m).filter((m) => !(prev && prev.tie && !prev.rest && prev.n.some((p) => p.m === m) && t > startT));
            // extend through ties
            let len = L, j = i;
            while (ev[j] && ev[j].tie && ev[j + 1] && !ev[j + 1].rest) { len += evLen(ev[j + 1]); j++; }
            const stacc = e.art && e.art.includes('staccato');
            const vel = { pp: 0.3, p: 0.42, mp: 0.55, mf: 0.65, f: 0.8, ff: 0.95 }[e.dyn] || 0.65;
            ms.forEach((m) => {
              this.engine.playNote(m, vel, when, len * secPerDiv * (stacc ? 0.45 : 0.95));
              at(when, () => this.hooks.mark && this.hooks.mark(m, true));
              at(when + len * secPerDiv * 0.9, () => this.hooks.mark && this.hooks.mark(m, false));
            });
          }
          if (e.ch && this.playChords && this.hooks.chordTones) {
            // chord symbols: soft block chord until the next symbol (max. one measure)
            let len = L, j = i + 1;
            const ml = layout(this.sc).measLen;
            while (ev[j] && !ev[j].ch && len < ml) { len += evLen(ev[j]); j++; }
            this.hooks.chordTones(e.ch).forEach((m) => this.engine.playNote(m, 0.32, when, Math.min(len, ml) * secPerDiv * 0.95));
          }
          if (gi === this.staff) at(when, () => { this.playSel = i; this.hooks.onPlayPos && this.hooks.onPlayPos(gi, i); });
        }
        t += L;
      });
      endT = Math.max(endT, Math.min(t, stopT));
    });
    [...onsets].sort((a, b) => a - b).forEach((t) => at(t0 + t * secPerDiv, () => { if (this.play) { this.play.cursorT = t; this.cursorTo(t); } }));
    at(t0 + endT * secPerDiv + 0.3, () => this.stopPlay());
    this.play = { timers, cursorT: startT };
    this.cursorTo(startT);
    this.hooks.onPlay && this.hooks.onPlay(true);
  }
  stopPlay() {
    if (!this.play) return;
    this.play.timers.forEach(clearTimeout);
    this.play = null;
    this.engine.stopAll();
    try { this.osmd.cursor.hide(); } catch (e) { /* ignore */ }
    this.hooks.onPlay && this.hooks.onPlay(false);
  }

  // ----- keyboard shortcuts (returns true if handled) -----
  key(e) {
    const c = e.code, k = e.key;
    const mod = e.ctrlKey || e.metaKey;
    if (e.altKey && !mod) {
      if (c === 'ArrowUp') { this.stepSel(1); return true; }
      if (c === 'ArrowDown') { this.stepSel(-1); return true; }
      return false;
    }
    if (mod && (k === 'z' || k === 'Z')) { if (e.shiftKey) this.redo(); else this.undo(); return true; }
    if (mod && (k === 'y' || k === 'Y')) { this.redo(); return true; }
    if (mod && c === 'KeyC') { this.copy(); return true; }
    if (mod && c === 'KeyX') { this.cut(); return true; }
    if (mod && c === 'KeyV') { this.paste(); return true; }
    if (mod && c === 'KeyD') { this.duplicate(); return true; }
    if (mod && c === 'KeyA') { this.selectAll(); return true; }
    if (mod && c === 'ArrowUp') { this.transposeSel(12); return true; }
    if (mod && c === 'ArrowDown') { this.transposeSel(-12); return true; }
    if (mod && c === 'Digit3') { this.toggleTup(); return true; }
    if (mod && c === 'Enter') { if (this.preCommit()) return true; return false; }
    if (mod) return false;
    if (c === 'Escape') {
      if (this.rec) { this.stopRecording(); return true; }
      if (this.play) { this.stopPlay(); return true; }
      if (this.pre && this.pre.ev.length) { this.preClear(); return true; }
      if (this.anchor != null) { this.clearRange(); return true; }
      return false;
    }
    if (c === 'Enter' && this.pre && this.pre.ev.length) { this.preCommit(); return true; }
    if (c === 'Space') { this.playStop(); return true; }
    if (/^Key[A-H]$/.test(c)) { this.letter(c[3], e.shiftKey); return true; }
    const dm = /^(Digit|Numpad)([2-7])$/.exec(c);
    if (dm) { const d = DURS.find((x) => x.key === dm[2]); if (d) this.setDur(d.id); return true; }
    if (c === 'Digit0' || c === 'Numpad0' || c === 'KeyR') { this.rest(); return true; }
    if (c === 'Period' || c === 'NumpadDecimal') { this.toggleDot(); return true; }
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

  xml() { return toMusicXML(this.sc); }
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
