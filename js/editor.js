// Cantoro notation editor: fast step entry (PC keys, touch piano, MIDI, singing),
// real-time note recognition (play or sing to a metronome, quantised), MusicXML in/out.
import { loadOSMD } from './score.js';

const DIV = 48; // divisions per quarter note
export const DURS = [
  { id: 'w', name: 'Ganze', div: 192, type: 'whole', key: '7' },
  { id: 'h', name: 'Halbe', div: 96, type: 'half', key: '6' },
  { id: 'q', name: 'Viertel', div: 48, type: 'quarter', key: '5' },
  { id: 'e', name: 'Achtel', div: 24, type: 'eighth', key: '4' },
  { id: 's', name: 'Sechzehntel', div: 12, type: '16th', key: '3' },
  { id: 't', name: 'Zweiunddreißigstel', div: 6, type: '32nd', key: '2' },
];
const DUR = Object.fromEntries(DURS.map((d) => [d.id, d]));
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
const CLEF_HOME = { G: 71, G8: 59, F: 50, C3: 60 };

// ---------- spelling ----------
const STEPS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const STEP_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const SHARP_ORDER = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
function keyAlter(fifths) {
  const a = { C: 0, D: 0, E: 0, F: 0, G: 0, A: 0, B: 0 };
  if (fifths > 0) SHARP_ORDER.slice(0, fifths).forEach((s) => { a[s] = 1; });
  if (fifths < 0) SHARP_ORDER.slice().reverse().slice(0, -fifths).forEach((s) => { a[s] = -1; });
  return a;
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
const evLen = (e) => {
  const b = DUR[e.d].div;
  let l = b, add = b;
  for (let i = 0; i < (e.dots || 0); i++) { add /= 2; l += add; }
  return e.tup ? Math.round((l * 2) / 3) : l;
};
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function decompose(len) {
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
  const selKey = opt.sel ? `${opt.sel.gi}:${opt.sel.ei}` : '';
  const color = opt.color || '#7468ff';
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
          const sel = `${q.gi}:${q.ei}` === selKey;
          const col = sel ? ` color="${color}"` : '';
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
            if (sel && nt) b.push(`<notehead color="${color}">normal</notehead>`);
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
      for (const el of meas.children) {
        if (el.tagName === 'direction') {
          const dy = el.querySelector('dynamics > *');
          if (dy) pendingDyn[+(txt(el, 'staff') || 1)] = dy.tagName;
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
export class Editor {
  constructor({ container, engine, hooks }) {
    this.el = container;
    this.engine = engine;
    this.hooks = hooks; // toast, mark(midi, on), naming(), onChange()
    this.sc = null;
    this.staff = 0; // global staff index for input
    this.sel = -1; // selected event index in current staff (-1 = before first)
    this.cur = { d: 'q', dots: 0, tup: false };
    this.chordMode = false;
    this.undoStack = []; this.redoStack = [];
    this.osmd = null; this.dirty = false; this.rendering = false;
    this.zoom = Math.min(screen.width, screen.height) < 600 ? 0.75 : 1;
    this.lastInsert = 0;
    this.rec = null;
    this.play = null;
    this.load();
    this.el.addEventListener('click', (e) => this.onClick(e));
  }

  // ----- model helpers -----
  get staves() { return this.sc.parts.flatMap((p) => p.staves); }
  get st() { return this.staves[this.staff]; }
  get ev() { return this.st.ev; }
  selEv() { return this.ev[this.sel] || null; }
  staffLabel(gi) {
    let k = 0;
    for (const p of this.sc.parts) for (let i = 0; i < p.staves.length; i++, k++) if (k === gi) return p.staves.length > 1 ? `${p.name} ${i === 0 ? '(oben)' : '(unten)'}` : p.name;
    return '';
  }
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
  restore(s) { const o = JSON.parse(s); this.sc = o.sc; this.staff = Math.min(o.staff, this.staves.length - 1); this.sel = o.sel; this.changed(); }
  undo() { if (!this.undoStack.length) return; this.redoStack.push(JSON.stringify({ sc: this.sc, staff: this.staff, sel: this.sel })); this.restore(this.undoStack.pop()); }
  redo() { if (!this.redoStack.length) return; this.undoStack.push(JSON.stringify({ sc: this.sc, staff: this.staff, sel: this.sel })); this.restore(this.redoStack.pop()); }
  changed(noRender) { this.save(); if (!noRender) this.render(); this.hooks.onChange && this.hooks.onChange(); }
  setScore(sc) { this.snapshot(); this.sc = sc; this.staff = 0; this.sel = this.ev.length - 1; this.changed(); }

  // ----- rendering -----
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
          });
        }
        const sel = this.sel >= 0 && this.selEv() ? { gi: this.staff, ei: this.sel } : null;
        const xml = toMusicXML(this.sc, { sel });
        this.lay = layout(this.sc);
        const y = this.el.scrollTop;
        await this.osmd.load(xml);
        this.osmd.zoom = this.zoom;
        this.osmd.render();
        this.el.scrollTop = y;
        this.scrollToSel();
      }
    } catch (e) { console.error(e); this.hooks.toast && this.hooks.toast('Notensatz-Fehler: ' + e.message); }
    this.rendering = false;
  }
  scrollToSel() {
    const els = this.el.querySelectorAll('[fill="#7468ff"], [fill="#7468FF"]');
    if (!els.length) return;
    const r = els[0].getBoundingClientRect(), c = this.el.getBoundingClientRect();
    if (r.top < c.top + 20 || r.bottom > c.bottom - 20) this.el.scrollTop += r.top - c.top - c.height / 3;
  }
  setZoom(f) { this.zoom = Math.max(0.4, Math.min(2.5, this.zoom * f)); this.render(); }

  // tap on a note / rest -> select it (or the nearest measure position)
  onClick(e) {
    const gs = this.osmd && this.osmd.GraphicSheet;
    const svg = this.el.querySelector('svg');
    if (!gs || !svg) return;
    const r = svg.getBoundingClientRect();
    const u = 10 * this.osmd.zoom;
    const x = (e.clientX - r.left) / u, y = (e.clientY - r.top) / u;
    let best = null;
    for (const row of gs.MeasureList || []) for (const gm of row || []) {
      if (!gm || !gm.staffEntries) continue;
      for (const se of gm.staffEntries) for (const gve of se.graphicalVoiceEntries || []) for (const gn of gve.notes || []) {
        const p = gn.PositionAndShape.AbsolutePosition;
        const d = Math.abs(p.x - x) + Math.abs(p.y - y) * 0.6;
        if (!best || d < best.d) best = { d, gn };
      }
    }
    if (!best || best.d > 6) return;
    const sn = best.gn.sourceNote;
    const gi = sn.ParentStaff.idInMusicSheet;
    const t = Math.round(sn.getAbsoluteTimestamp().RealValue * 4 * DIV);
    const pc = this.lay.pieces[gi];
    if (!pc) return;
    const hit = pc.find((q) => t >= q.t && t < q.t + q.len);
    this.selByUser = true;
    if (hit) { this.staff = gi; this.sel = hit.ei; }
    else { this.staff = gi; this.sel = this.staves[gi].ev.length - 1; }
    this.render();
    this.hooks.onChange && this.hooks.onChange();
    const ev = this.selEv();
    if (ev && !ev.rest) this.audition(ev.n.map((n) => n.m));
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
    const e = this.selEv();
    if (e && this.selByUser) { this.snapshot(); e.d = d; e.dots = this.cur.dots; e.tup = this.cur.tup || undefined; this.changed(); }
    else this.hooks.onChange && this.hooks.onChange();
  }
  toggleDot() {
    this.cur.dots = this.cur.dots ? 0 : 1;
    const e = this.selEv();
    if (e && this.selByUser) { this.snapshot(); e.dots = this.cur.dots; this.changed(); } else this.hooks.onChange && this.hooks.onChange();
  }
  toggleTup() {
    this.cur.tup = !this.cur.tup;
    const e = this.selEv();
    if (e && this.selByUser) { this.snapshot(); if (this.cur.tup) e.tup = true; else delete e.tup; this.changed(); } else this.hooks.onChange && this.hooks.onChange();
  }
  transposeSel(semi, pref) {
    const e = this.selEv();
    if (!e || e.rest) return;
    this.snapshot();
    e.n.forEach((n) => { n.m += semi; n.p = Math.abs(semi) === 12 ? n.p : (pref != null ? pref : semi > 0 ? 1 : -1); });
    // keep diatonic notes plain
    e.n.forEach((n) => { if (Math.abs(semi) !== 12 && spell(n.m, this.sc.fifths, 0).alter === keyAlter(this.sc.fifths)[spell(n.m, this.sc.fifths, 0).step]) n.p = 0; });
    this.changed();
    this.audition(e.n.map((n) => n.m));
  }
  enharmonic() {
    const e = this.selEv();
    if (!e || e.rest) return;
    this.snapshot();
    e.n.forEach((n) => { const s = spell(n.m, this.sc.fifths, n.p || 0); n.p = s.alter > 0 ? -1 : s.alter < 0 ? 1 : (this.sc.fifths >= 0 ? -1 : 1); });
    this.changed();
  }
  toggleTie() { const e = this.selEv(); if (!e || e.rest) return; this.snapshot(); e.tie = !e.tie; this.changed(); }
  toggleArt(a) {
    const e = this.selEv(); if (!e) return;
    this.snapshot();
    e.art = e.art || [];
    const i = e.art.indexOf(a);
    if (i >= 0) e.art.splice(i, 1); else e.art.push(a);
    this.changed();
  }
  setDyn(d) { const e = this.selEv(); if (!e) return; this.snapshot(); e.dyn = d || undefined; this.changed(); }
  setLyric(t) { const e = this.selEv(); if (!e || e.rest) return false; this.snapshot(); e.lyr = t || undefined; this.changed(); return true; }
  nextNote() { for (let i = this.sel + 1; i < this.ev.length; i++) if (!this.ev[i].rest) { this.sel = i; this.render(); this.hooks.onChange && this.hooks.onChange(); return true; } return false; }
  toRest() { const e = this.selEv(); if (!e) return; this.snapshot(); e.rest = !e.rest; if (e.rest) { e.n = []; delete e.tie; } else e.n = [{ m: this.refPitch(), p: 0 }]; this.changed(); }
  del() {
    if (this.sel < 0) return;
    this.snapshot();
    this.ev.splice(this.sel, 1);
    this.sel = Math.min(this.sel, this.ev.length) - 1;
    if (this.sel < 0 && this.ev.length) this.sel = 0;
    this.changed();
  }
  move(dx) {
    this.sel = Math.max(-1, Math.min(this.ev.length - 1, this.sel + dx));
    this.selByUser = true;
    this.render(); this.hooks.onChange && this.hooks.onChange();
    const e = this.selEv(); if (e && !e.rest) this.audition(e.n.map((n) => n.m), 0.3);
  }
  setStaff(gi) {
    // keep the time position when switching staves
    const t = this.timeOf(this.staff, this.sel);
    this.staff = Math.max(0, Math.min(this.staves.length - 1, gi));
    this.sel = this.indexAt(this.staff, t);
    this.render(); this.hooks.onChange && this.hooks.onChange();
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
    this.changed();
  }

  // ----- input from piano / MIDI / microphone -----
  noteOn(m, src = 'kb') {
    if (this.play) return;
    if (this.rec) { if (this.rec.phase === 'rec' && (src !== 'mic' || this.rec.mic)) this.rec.notes.push({ m, on: this.engine.now - this.rec.t0, off: null, src }); return; }
    if (src === 'mic' && !this.micStep) return;
    this.insert([m], { live: src !== 'mic' });
  }
  noteOff(m, src = 'kb') {
    if (!this.rec || this.rec.phase !== 'rec') return;
    const n = [...this.rec.notes].reverse().find((x) => x.m === m && x.off == null && x.src === src);
    if (n) n.off = this.engine.now - this.rec.t0;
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
  stopRecording() {
    const r = this.rec;
    if (!r) return;
    clearTimeout(r.timer);
    this.rec = null;
    this.hooks.onRec && this.hooks.onRec(null);
    const end = this.engine.now - r.t0;
    const notes = r.notes.filter((n) => n.on > -0.15).map((n) => ({ ...n, off: n.off == null ? end : n.off }));
    if (!notes.length) { this.hooks.toast && this.hooks.toast('Keine Töne erkannt.'); return; }
    const secPerDiv = r.beatSec / ((4 / this.sc.beatType) * DIV);
    const q = (s) => Math.max(0, Math.round(s / secPerDiv / r.grid)) * r.grid;
    const qn = notes.map((n) => ({ m: n.m, a: q(n.on), b: Math.max(q(n.on) + r.grid, q(n.off)) }));
    // target staves: whole part of the current staff, split at middle C for grand staves
    let gi0 = this.staff;
    let k = 0, partStaves = null;
    for (const p of this.sc.parts) { if (gi0 >= k && gi0 < k + p.staves.length) { partStaves = [...Array(p.staves.length).keys()].map((i) => k + i); break; } k += p.staves.length; }
    const targets = r.split && partStaves.length === 2 ? partStaves : [gi0];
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
    this.changed();
    this.hooks.toast && this.hooks.toast(`${notes.length} Töne erkannt und gesetzt (Raster ${r.grid === 12 ? '1/16' : r.grid === 24 ? '1/8' : '1/4'}).`);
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

  // ----- playback -----
  playStop() { if (this.play) this.stopPlay(); else this.startPlay(); }
  async startPlay(fromSel = true) {
    await this.engine.init();
    const secPerDiv = 60 / this.sc.tempo / DIV;
    const startT = fromSel && this.sel > 0 ? this.timeOf(this.staff, this.sel - 1) : 0;
    const t0 = this.engine.now + 0.1 - startT * secPerDiv;
    const timers = [];
    let endT = 0;
    this.staves.forEach((s, gi) => {
      let t = 0;
      const ev = s.ev;
      ev.forEach((e, i) => {
        const L = evLen(e);
        if (!e.rest && t >= startT) {
          const prev = ev[i - 1];
          const ms = e.n.map((n) => n.m).filter((m) => !(prev && prev.tie && !prev.rest && prev.n.some((p) => p.m === m) && t > startT));
          // extend through ties
          let len = L, j = i;
          while (ev[j] && ev[j].tie && ev[j + 1] && !ev[j + 1].rest) { len += evLen(ev[j + 1]); j++; }
          const when = t0 + t * secPerDiv;
          const stacc = e.art && e.art.includes('staccato');
          const vel = { pp: 0.3, p: 0.42, mp: 0.55, mf: 0.65, f: 0.8, ff: 0.95 }[e.dyn] || 0.65;
          ms.forEach((m) => {
            this.engine.playNote(m, vel, when, len * secPerDiv * (stacc ? 0.45 : 0.95));
            timers.push(setTimeout(() => this.hooks.mark && this.hooks.mark(m, true), (when - this.engine.now) * 1000));
            timers.push(setTimeout(() => this.hooks.mark && this.hooks.mark(m, false), (when - this.engine.now + len * secPerDiv * 0.9) * 1000));
          });
          if (gi === this.staff) timers.push(setTimeout(() => { this.playSel = i; this.hooks.onPlayPos && this.hooks.onPlayPos(gi, i); }, (when - this.engine.now) * 1000));
        }
        t += L;
      });
      endT = Math.max(endT, t);
    });
    timers.push(setTimeout(() => this.stopPlay(), ((t0 + endT * secPerDiv) - this.engine.now) * 1000 + 300));
    this.play = { timers };
    this.hooks.onPlay && this.hooks.onPlay(true);
  }
  stopPlay() {
    if (!this.play) return;
    this.play.timers.forEach(clearTimeout);
    this.play = null;
    this.engine.stopAll();
    this.hooks.onPlay && this.hooks.onPlay(false);
  }

  // ----- keyboard shortcuts (returns true if handled) -----
  key(e) {
    if (e.altKey) return false;
    const c = e.code, k = e.key;
    const mod = e.ctrlKey || e.metaKey;
    if (mod && (k === 'z' || k === 'Z')) { if (e.shiftKey) this.redo(); else this.undo(); return true; }
    if (mod && (k === 'y' || k === 'Y')) { this.redo(); return true; }
    if (mod && c === 'ArrowUp') { this.transposeSel(12); return true; }
    if (mod && c === 'ArrowDown') { this.transposeSel(-12); return true; }
    if (mod && c === 'Digit3') { this.toggleTup(); return true; }
    if (mod) return false;
    if (c === 'Escape') { if (this.rec) { this.stopRecording(); return true; } if (this.play) { this.stopPlay(); return true; } return false; }
    if (c === 'Space') { this.playStop(); return true; }
    if (/^Key[A-H]$/.test(c)) { this.letter(c[3], e.shiftKey); return true; }
    const dm = /^(Digit|Numpad)([2-7])$/.exec(c);
    if (dm) { const d = DURS.find((x) => x.key === dm[2]); if (d) this.setDur(d.id); return true; }
    if (c === 'Digit0' || c === 'Numpad0' || c === 'KeyR') { this.rest(); return true; }
    if (c === 'Period' || c === 'NumpadDecimal') { this.toggleDot(); return true; }
    if (c === 'ArrowUp') { this.transposeSel(1); return true; }
    if (c === 'ArrowDown') { this.transposeSel(-1); return true; }
    if (c === 'ArrowLeft') { this.move(-1); return true; }
    if (c === 'ArrowRight') { this.move(1); return true; }
    if (c === 'Tab') { this.setStaff((this.staff + (e.shiftKey ? -1 : 1) + this.staves.length) % this.staves.length); return true; }
    if (c === 'Backspace' || c === 'Delete') { this.del(); return true; }
    if (c === 'KeyT') { this.toggleTie(); return true; }
    if (c === 'KeyJ') { this.enharmonic(); return true; }
    if (c === 'KeyS') { this.toggleArt('staccato'); return true; }
    if (c === 'KeyV') { this.toggleArt('accent'); return true; }
    if (c === 'KeyN') { this.chordMode = !this.chordMode; this.hooks.onChange && this.hooks.onChange(); return true; }
    if (c === 'KeyM') { this.addMeasureRests(1); return true; }
    if (k === '+' || k === '#') { this.transposeSel(1, 1); return true; }
    if (k === '-') { this.transposeSel(-1, -1); return true; }
    if (k === '=') { this.setZoom(1.15); return true; }
    return false;
  }

  xml() { return toMusicXML(this.sc); }
}
