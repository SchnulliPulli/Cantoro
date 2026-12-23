// capella (.capx / CapXML) -> internal model -> MusicXML.
// CapXML: zip containing score.xml. Middle C is "C5" in capella.
import { unzip, decodeText, isZip } from './zip.js';
import { DIV, TYPE_BY_DEN, toMusicXML } from './musicxml.js';
import { navOfWords } from './navorder.js';

const kids = (el, name) => el ? [...el.children].filter((c) => c.localName === name) : [];
const kid = (el, name) => el ? [...el.children].find((c) => c.localName === name) : null;
const descendants = (el, name) => [...el.getElementsByTagNameNS('*', name)];

function parseClef(s) {
  if (!s) return { sign: 'G', line: 2 };
  const named = { treble: { sign: 'G', line: 2 }, bass: { sign: 'F', line: 4 }, alto: { sign: 'C', line: 3 }, tenor: { sign: 'C', line: 4 } };
  if (named[s]) return named[s];
  const m = /^([GCFPNU])(\d)([-0+])?$/.exec(s);
  if (!m) return { sign: 'G', line: 2 };
  const sign = m[1] === 'P' ? 'percussion' : (m[1] === 'N' || m[1] === 'U') ? 'G' : m[1];
  return { sign, line: +m[2], octave: m[3] === '-' ? -1 : m[3] === '+' ? 1 : 0 };
}

function parseTime(s) {
  if (!s || s === 'infinite') return null;
  if (s === 'C') return { beats: 4, beatType: 4, symbol: 'common' };
  if (s === 'allaBreve') return { beats: 2, beatType: 2, symbol: 'cut' };
  if (s === 'longAllaBreve') return { beats: 4, beatType: 2 };
  const m = /^(\d+)\/(\d+)$/.exec(s);
  return m ? { beats: +m[1], beatType: +m[2] } : null;
}

export const roleOf = (n) => /sopran|soprano|canto|discant/i.test(n) ? 'Sopran'
  : /\balt[o]?\b|contralto|\balt\d/i.test(n) ? 'Alt'
  : /tenor/i.test(n) ? 'Tenor'
  : /\bbass[o]?\b|\bbass\d/i.test(n) && !/continuo|basso cont/i.test(n) ? 'Bass' : 'Instrument';

// standard note values (with single dots) for splitting a length into tied notes
const STD_LEN = [];
for (const den of [1, 2, 4, 8, 16, 32, 64]) {
  const base = (DIV * 4) / den;
  if (Number.isInteger(base * 1.5)) STD_LEN.push({ type: TYPE_BY_DEN[den], dots: 1, ticks: base * 1.5 });
  STD_LEN.push({ type: TYPE_BY_DEN[den], dots: 0, ticks: base });
}
STD_LEN.sort((a, b) => b.ticks - a.ticks);
function splitTicks(ticks) {
  const out = [];
  let left = ticks, guard = 0;
  while (left > 0 && guard++ < 64) {
    const s = STD_LEN.find((x) => x.ticks <= left);
    if (!s) { out.push({ type: '64th', dots: 0, ticks: left }); break; }
    out.push(s);
    left -= s.ticks;
  }
  return out;
}

const measureTicks = (t) => (t ? (t.beats * DIV * 4) / t.beatType : Infinity);

function parseDuration(dEl, curMeasure) {
  if (!dEl) return null;
  if (dEl.getAttribute('noDuration') === 'true') return null;
  const base = dEl.getAttribute('base') || '1/4';
  const dots = +(dEl.getAttribute('dots') || 0);
  let num, den;
  const m = /^(\d+)\/(\d+)$/.exec(base);
  if (m) { num = +m[1]; den = +m[2]; }
  else {
    // full-measure rest(s): integer count of measures
    const cnt = parseInt(base, 10) || 1;
    const len = isFinite(curMeasure) ? curMeasure : DIV * 4;
    return { ticks: len * cnt, measureRest: true, dots: 0 };
  }
  const value = num / den; // in whole notes
  let ticks = value * DIV * 4;
  let add = ticks;
  for (let i = 0; i < dots; i++) { add /= 2; ticks += add; }
  let tuplet = null;
  const tEl = kid(dEl, 'tuplet');
  if (tEl) {
    const count = +(tEl.getAttribute('count') || 3);
    const tri = tEl.getAttribute('tripartite') === 'true';
    const prolong = tEl.getAttribute('prolong') === 'true';
    const cands = [];
    for (let k = 0; k < 8; k++) cands.push(tri ? 3 * (1 << k) : 1 << k);
    let p;
    if (prolong) p = cands.find((c) => c > count) || count;
    else p = [...cands].reverse().find((c) => c < count) || 1;
    tuplet = { actual: count, normal: p };
    ticks = (ticks * p) / count;
  }
  const dKey = value === 2 ? 0.5 : 1 / value;
  return { ticks: Math.round(ticks), type: TYPE_BY_DEN[dKey] || 'quarter', dots, tuplet };
}

// chord symbols typed as text objects at a note ("D7", "fis", "H7/Dis") – played by the auto accompaniment
const CHORD_TXT = /^(N\.?C\.?|[A-Ha-h](is|es|s|#|♯|b|♭)?(m|min|moll|-|maj[79]|j7|Δ7?|M7|[2-9]|11|13|69|6\/9|m[679]|dim7?|°7?|o7?|ø7?|m7b5|7b9|7#5|\+7|aug|\+|7?sus[24]?|add[29]|m\(?maj7\)?)?(\/[A-Ha-h](is|es|s|#|♯|b|♭)?)?)$/;
// figured bass typed as text objects: "6", "6 5", "4-3", "#", "7♭"
const FIG_TXT = /^(?=.*[\d#♯♭♮])[#♯b♭♮\d][#♯b♭♮\d+\\/ \-–]{0,8}$/;
function chordTextOf(el) {
  for (const t of descendants(el, 'text')) {
    const c = kid(t, 'content');
    const s = ((c && c.textContent) || '').trim(), f = kid(t, 'font');
    if (/capella/i.test((f && f.getAttribute('face')) || '') || (s === 'f' && f && f.getAttribute('italic') === 'true')) continue; // signs of the music font and a slanted f are dynamics
    if (s && s.length <= 10 && (CHORD_TXT.test(s) || FIG_TXT.test(s))) return s;
  }
  return '';
}

function parsePitch(s) {
  const m = /^([A-G])(\d)$/.exec(s || '');
  if (!m) return null;
  return { step: m[1], octave: +m[2] - 1 };
}

export async function readCapx(buf, fileName = '') {
  let xmlText;
  const rich = {};
  if (isZip(buf)) {
    const z = unzip(buf);
    const name = z.find((n) => /(^|\/)score\.xml$/i.test(n)) || z.find((n) => /\.xml$/i.test(n));
    if (!name) throw new Error('score.xml nicht in der capella-Datei gefunden');
    xmlText = await z.text(name);
    // rich text objects (titles, headings, "D.C. al Fine" …) live in separate HTML files
    for (const n of z.names.filter((x) => /\.html?$/i.test(x)).slice(0, 400)) {
      try { rich[n.split('/').pop()] = htmlText(await z.text(n)); } catch (e) { /* ignore */ }
    }
  } else {
    xmlText = decodeText(new Uint8Array(buf));
  }
  const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length) throw new Error('capella-XML konnte nicht gelesen werden');
  const model = capxToModel(doc, fileName, rich);
  return toMusicXML(model);
}

function htmlText(h) {
  const d = new DOMParser().parseFromString(h, 'text/html');
  d.querySelectorAll('style, script, head').forEach((x) => x.remove());
  const sizes = [...h.matchAll(/font-size:\s*([\d.]+)pt/g)].map((m) => +m[1]);
  return { s: (d.body ? d.body.innerText || d.body.textContent : '').replace(/\s+/g, ' ').trim(), size: sizes.length ? Math.max(...sizes) : 0 };
}
const DYN_RX = /^(pppp|ppp|pp|p|mp|mf|f|ff|fff|ffff|sf|sfz|sffz|sfp|fz|fp|rf|rfz)$/;
// the music font of capella: one letter per sign
const SYM_DYN = { r: 'ppp', q: 'pp', p: 'p', i: 'mp', j: 'mf', f: 'f', g: 'ff', h: 'fff', s: 'sf', z: 'sfz', '{': 'fz', '|': 'fp' };
const SYM_ART = { u: 'fermata', k: 'fermata', t: 'trill-mark', l: 'inverted-mordent', x: 'mordent', w: 'turn', Z: 'up-bow', Y: 'down-bow' };
const SYM_NAV = { y: 'segno', $: 'segno', n: 'coda', o: 'coda' };
// articulations and ornaments that belong to the chord itself
function artsOf(el) {
  const out = [];
  for (const a of [...descendants(el, 'articulation'), ...descendants(el, 'ornament')]) {
    const t = a.getAttribute('type') || ''; if (!t) continue;
    out.push(/staccatissimo|wedge|keil/i.test(t) ? 'staccatissimo' : /stac/i.test(t) ? 'staccato' : /tenuto/i.test(t) ? 'tenuto' : /strong|marcato/i.test(t) ? 'strong-accent' : /accent/i.test(t) ? 'accent'
      : /trill/i.test(t) ? 'trill-mark' : /prall|inverted/i.test(t) ? 'inverted-mordent' : /mordent/i.test(t) ? 'mordent' : /turn/i.test(t) ? 'turn' : '');
  }
  return [...new Set(out.filter(Boolean))];
}
// a text draw object -> { s, h (font height), sym (capella music font) }
function drawText(obj, rich) {
  const t = kid(obj, 'text'), r = kid(obj, 'richText');
  if (t) {
    const f = kid(t, 'font'), c = kid(t, 'content');
    return { s: ((c && c.textContent) || '').trim(), h: +(f && f.getAttribute('height')) || 0, sym: /capella/i.test((f && f.getAttribute('face')) || '') };
  }
  if (r) { const x = rich[(r.getAttribute('fileHtml') || '').split('/').pop()]; return x ? { s: x.s, h: x.size, rich: true } : null; }
  return null;
}

export function capxToModel(doc, fileName = '', rich = {}) {
  const root = doc.documentElement;
  if (root.localName !== 'score') throw new Error('Keine CapXML-Partitur (Wurzelelement <score> fehlt)');

  // staff layouts
  const layoutEl = kid(root, 'layout');
  const layouts = kids(kid(layoutEl, 'staves'), 'staffLayout');
  const layoutIdx = new Map();
  const staffDefs = layouts.map((l, i) => {
    layoutIdx.set(l.getAttribute('description'), i);
    const not = kid(l, 'notation');
    const instr = kid(l, 'instrument');
    const nameEl = instr && kid(instr, 'name');
    const abEl = instr && kid(instr, 'abbrev');
    const desc = l.getAttribute('description') || '';
    const name = ((nameEl && nameEl.textContent) || (instr && instr.getAttribute('name')) || '').trim();
    return { clef: parseClef(not && not.getAttribute('defaultClef')), name, desc, abbr: ((abEl && abEl.textContent) || (instr && instr.getAttribute('abbrev')) || '').trim(), role: roleOf(name || desc) };
  });

  const systems = descendants(root, 'system').filter((s) => s.parentElement && s.parentElement.localName === 'systems');
  let tempo = 0;
  for (const s of systems) { const t = +(s.getAttribute('tempo') || 0); if (t) { tempo = t; break; } }

  // streams[layout][voice] = array of noteObject elements (with system padding)
  const nLayouts = Math.max(1, layouts.length);
  const streams = Array.from({ length: nLayouts }, () => []);
  const objTicks = (el, curM) => {
    if (el.localName !== 'chord' && el.localName !== 'rest') return 0;
    const d = parseDuration(kid(el, 'duration'), curM);
    return d ? d.ticks : 0;
  };
  const sysStarts = [];
  const tempos = []; // capella stores the tempo per system: [{t, bpm}]
  let sysPos = 0;
  const streamTime = (arr) => arr.reduce((a, x) => a + (x.pad || 0) + (x.el ? x.ticks : 0), 0);

  for (const sys of systems) {
    const staves = kids(kid(sys, 'staves'), 'staff');
    // collect this system's content
    const content = new Map();
    let sysLen = 0;
    staves.forEach((st, si) => {
      let li = layoutIdx.get(st.getAttribute('layout'));
      if (li == null) li = Math.min(si, nLayouts - 1);
      const defTime = parseTime(st.getAttribute('defaultTime'));
      const voices = kids(kid(st, 'voices'), 'voice').map((v) => {
        const objs = kids(kid(v, 'noteObjects'), '*').length ? kids(kid(v, 'noteObjects'), '*') : [...(kid(v, 'noteObjects')?.children || [])];
        let curM = measureTicks(defTime);
        let len = 0;
        const items = objs.map((el) => {
          if (el.localName === 'timeSign') curM = measureTicks(parseTime(el.getAttribute('time')));
          const ticks = objTicks(el, curM);
          len += ticks;
          return { el, ticks };
        });
        return { items, len, defTime };
      });
      voices.forEach((v) => { sysLen = Math.max(sysLen, v.len); });
      content.set(li, voices);
    });
    const sysStart = sysPos;
    sysStarts.push(sysStart);
    const st = +(sys.getAttribute('tempo') || 0);
    if (st && (!tempos.length || tempos[tempos.length - 1].bpm !== st)) tempos.push({ t: sysStart, bpm: st });
    sysPos += sysLen;
    for (let li = 0; li < nLayouts; li++) {
      const voices = content.get(li) || [];
      const nv = Math.max(voices.length, streams[li].length, 1);
      for (let vi = 0; vi < nv; vi++) {
        const stream = streams[li][vi] || (streams[li][vi] = []);
        // every voice starts this system at the same time (a voice that appears later, or skipped
        // systems with hidden staves, must not shift the following music)
        const have = streamTime(stream);
        if (have < sysStart) stream.push({ pad: sysStart - have });
        const v = voices[vi];
        if (v) {
          if (v.defTime && !stream.defTime) stream.defTime = v.defTime;
          stream.push(...v.items);
          if (v.len < sysLen) stream.push({ pad: sysLen - v.len });
        } else {
          stream.push({ pad: sysLen });
        }
      }
    }
  }

  // Walk streams into timed events
  const keyChanges = [], timeChanges = [], barlines = [], clefChanges = [];
  const timed = []; // {staff, voice, t, ev}
  const voltaObjs = [], marks = [], wedges = [];
  const lastClef = [];
  let firstTime = null;
  streams.forEach((voices, li) => {
    voices.forEach((items, vi) => {
      let t = 0;
      let curTime = items.defTime || null;
      let curM = measureTicks(curTime);
      if (li === 0 && vi === 0 && curTime) { timeChanges.push({ t: 0, time: curTime }); firstTime = curTime; }
      const tieOpen = new Set();
      const hyphenOpen = new Set();
      const ends = []; // end time of every note object of this voice (for spans like voltas)
      const seq = [], slurs = [], hairs = []; let graces = []; // notes and rests in order; slurs and hairpins count along them
      for (const it of items) {
        if (it.el) {
          const k = ends.length;
          for (const dob of kids(kid(it.el, 'drawObjects'), 'drawObj')) {
            const vo = kid(dob, 'volta');
            const basic = kid(dob, 'basic');
            const range = +(basic && basic.getAttribute('noteRange')) || 0;
            if (vo) { voltaObjs.push({ li, vi, t, k, range, ends, first: vo.getAttribute('firstNumber'), last: vo.getAttribute('lastNumber') }); continue; }
            if (kid(dob, 'slur')) { slurs.push([seq.length, range]); continue; }
            const wd = kid(dob, 'wedge'); if (wd) { hairs.push([seq.length, range, wd.getAttribute('decrescendo') === 'true' || wd.getAttribute('type') === 'decrescendo']); continue; }
            if (kid(dob, 'trill')) { it.trill = true; continue; }
            const tx = drawText(dob, rich);
            if (tx && tx.sym && SYM_ART[tx.s]) { (it.arts || (it.arts = [])).push(SYM_ART[tx.s]); continue; }
            if (tx && tx.sym && SYM_DYN[tx.s]) { tx.s = SYM_DYN[tx.s]; tx.dyn = true; }
            if (tx && tx.sym && SYM_NAV[tx.s]) { tx.s = SYM_NAV[tx.s]; tx.sym = false; }
            if (tx && tx.s) marks.push({ li, vi, t, ...tx, end: it.el.localName === 'barline' });
          }
          ends.push(t + (it.ticks || 0));
        }
        if (it.pad) {
          timed.push({ staff: li, voice: vi, t, ev: { rest: true, hidden: true, ticks: it.pad, pad: true } });
          t += it.pad;
          continue;
        }
        const el = it.el;
        switch (el.localName) {
          case 'clefSign': {
            if (vi !== 0) break;
            const c = parseClef(el.getAttribute('clef'));
            const prev = lastClef[li] || (t === 0 ? null : staffDefs[li]?.clef);
            if (!prev || prev.sign !== c.sign || prev.line !== c.line || (prev.octave || 0) !== (c.octave || 0)) {
              clefChanges.push({ t, staff: li, clef: c });
            }
            lastClef[li] = c;
            break;
          }
          case 'keySign': {
            const f = +(el.getAttribute('fifths') || 0);
            if (li === 0 && vi === 0 && (!keyChanges.length || keyChanges[keyChanges.length - 1].fifths !== f)) keyChanges.push({ t, fifths: f });
            break;
          }
          case 'timeSign': {
            const tm = parseTime(el.getAttribute('time'));
            curTime = tm; curM = measureTicks(tm);
            const last = timeChanges[timeChanges.length - 1];
            const same = last && last.time && tm && last.time.beats === tm.beats && last.time.beatType === tm.beatType;
            if (li === 0 && vi === 0 && !same) timeChanges.push({ t, time: tm });
            break;
          }
          case 'barline': if (li === 0 && vi === 0) barlines.push({ t, type: el.getAttribute('type') || 'single' }); break;
          case 'rest': {
            const d = parseDuration(kid(el, 'duration'), curM);
            if (!d) break;
            const disp = kid(el, 'display');
            const hidden = disp && disp.getAttribute('invisible') === 'true';
            const chordText = chordTextOf(el);
            timed.push({ staff: li, voice: vi, t, ev: { rest: true, hidden, ...d, ...(chordText ? { chordText } : {}), ...((it.arts || []).includes('fermata') ? { arts: ['fermata'] } : {}) } });
            seq.push(timed[timed.length - 1]);
            t += d.ticks;
            break;
          }
          case 'chord': {
            const d = parseDuration(kid(el, 'duration'), curM);
            const dE = kid(el, 'duration'), gr = !d && dE && dE.getAttribute('noDuration') === 'true'; if (!d && !gr) break;
            const pitches = [];
            for (const h of kids(kid(el, 'heads'), 'head')) {
              const p = parsePitch(h.getAttribute('pitch'));
              if (!p) continue;
              const alt = kid(h, 'alter');
              p.alter = alt ? +(alt.getAttribute('step') || 0) : 0;
              const tie = kid(h, 'tie');
              const key = p.step + p.octave + ':' + p.alter;
              if (tie && tie.getAttribute('begin') === 'true') p.tieStart = true;
              if ((tie && tie.getAttribute('end') === 'true') || tieOpen.has(key)) p.tieStop = true;
              pitches.push(p);
            }
            if (gr) { const b = /^1\/(\d+)$/.exec(dE.getAttribute('base') || ''); if (pitches.length) graces.push({ pitches: pitches.map(({ step, octave, alter }) => ({ step, octave, alter })), type: TYPE_BY_DEN[b ? +b[1] : 8] || 'eighth', slash: !b || +b[1] >= 8 }); break; }
            tieOpen.clear();
            pitches.filter((p) => p.tieStart).forEach((p) => tieOpen.add(p.step + p.octave + ':' + p.alter));
            const lyrics = [];
            for (const v of kids(kid(el, 'lyric'), 'verse')) {
              const n = +(v.getAttribute('i') || 0) + 1;
              const text = v.textContent.trim();
              if (!text) continue;
              const hy = v.getAttribute('hyphen') === 'true';
              const was = hyphenOpen.has(n);
              const syllabic = hy ? (was ? 'middle' : 'begin') : (was ? 'end' : 'single');
              if (hy) hyphenOpen.add(n); else hyphenOpen.delete(n);
              lyrics.push({ n, text, syllabic });
            }
            const chordText = chordTextOf(el);
            const dsp = kid(el, 'display');
            const cue = !!(dsp && dsp.getAttribute('small') === 'true'); // small notes: instrumental cues
            const arts = [...new Set([...artsOf(el), ...(it.arts || []), ...(it.trill ? ['trill-mark'] : [])])];
            timed.push({ staff: li, voice: vi, t, ev: { ...d, pitches, lyrics, ...(cue ? { cue } : {}), ...(chordText ? { chordText } : {}), ...(arts.length ? { arts } : {}), ...(graces.length ? { graces } : {}) } });
            graces = []; seq.push(timed[timed.length - 1]);
            t += d.ticks;
            break;
          }
          default: break;
        }
      }
      // slurs: from the note they hang on over the next n notes
      let no = 0;
      for (const [k, n] of slurs) {
        const a = seq[k], b = seq[Math.min(seq.length - 1, k + Math.max(1, n))]; if (!a || !b || a === b || a.ev.rest || b.ev.rest) continue;
        no = (no % 6) + 1; (a.ev.slS || (a.ev.slS = [])).push(no); (b.ev.slE || (b.ev.slE = [])).push(no);
      }
      for (const [k, n, dim] of hairs) { const a = seq[k], b = seq[Math.min(seq.length - 1, k + Math.max(0, n))]; if (a && b) wedges.push({ li, t: a.t, end: b.t + (b === a ? b.ev.ticks : 0), dim }); }
    });
  });

  // a clef at time 0 defines the staff's initial clef
  for (const c of clefChanges.filter((x) => x.t === 0)) if (staffDefs[c.staff]) staffDefs[c.staff].clef = c.clef;
  const totalLen = timed.reduce((a, x) => Math.max(a, x.t + x.ev.ticks), 0);
  if (!timeChanges.length) timeChanges.push({ t: 0, time: firstTime || { beats: 4, beatType: 4 } });
  const timeAt = (t) => { let r = timeChanges[0].time; for (const c of timeChanges) if (c.t <= t) r = c.time; return r; };

  // measure boundaries: explicit barlines + automatic ones from time signature
  const bars = [...new Set([...barlines.map((b) => b.t), ...sysStarts].filter((t) => t > 0))].sort((a, b) => a - b);
  const bounds = [0];
  let cur = 0;
  let guard = 0;
  while (cur < totalLen && guard++ < 20000) {
    const len = measureTicks(timeAt(cur));
    const nextBar = bars.find((b) => b > cur + 1e-6);
    let nxt = cur + len;
    if (nextBar != null && nextBar < nxt - 1e-6) nxt = nextBar;
    if (!isFinite(nxt)) nxt = nextBar != null ? nextBar : totalLen;
    if (nxt <= cur) break;
    bounds.push(Math.min(nxt, Math.max(nxt, cur)));
    cur = nxt;
  }
  if (bounds[bounds.length - 1] < totalLen) bounds.push(totalLen);

  const measures = [];
  for (let i = 0; i < bounds.length - 1; i++) {
    const s = bounds[i], e = bounds[i + 1];
    const m = { length: e - s, attrs: {}, voices: [] };
    const tm = timeChanges.find((c) => c.t >= s && c.t < e && c.time);
    if (tm && (i === 0 || tm.t > 0)) m.attrs.time = tm.time;
    if (i === 0 && !m.attrs.time) m.attrs.time = timeAt(0) || { beats: 4, beatType: 4, hidden: true };
    const kc = keyChanges.filter((c) => c.t >= s && c.t < e).pop();
    if (kc) m.attrs.fifths = kc.fifths;
    const cc = clefChanges.filter((c) => c.t >= s && c.t < e && (i > 0 || c.t > 0));
    if (cc.length) m.attrs.clefs = cc.map((c) => ({ staff: c.staff, ...c.clef }));
    if (i === 0) {
      const ex = measureTicks(timeAt(0));
      if (isFinite(ex) && m.length < ex) m.implicit = true;
    }
    // several barline objects can sit at one place (e.g. "single" + "repBegin"): the special one counts
    const pickBar = (t, types) => { const at = barlines.filter((b) => Math.abs(b.t - t) < 1e-6); return at.find((b) => types.includes(b.type)) || at.find((b) => b.type !== 'single') || at[0]; };
    const bl = pickBar(e, ['repEnd', 'repEndBegin', 'end', 'double', 'dashed']);
    const blStart = pickBar(s, ['repBegin', 'repEndBegin']);
    if (bl) {
      if (bl.type === 'repEnd' || bl.type === 'repEndBegin') m.repeatEnd = true;
      else if (bl.type === 'end') m.barEnd = 'light-heavy';
      else if (bl.type === 'double') m.barEnd = 'light-light';
      else if (bl.type === 'dashed') m.barEnd = 'dashed';
    }
    if (blStart && (blStart.type === 'repBegin' || blStart.type === 'repEndBegin')) m.repeatStart = true;
    const tc = tempos.find((x) => x.t >= s - 1e-6 && x.t < e - 1e-6);
    if (tc) m.tempo = tc.bpm;
    measures.push(m);
  }
  if (measures.length && !measures[measures.length - 1].barEnd && !measures[measures.length - 1].repeatEnd) {
    measures[measures.length - 1].barEnd = 'light-heavy';
  }

  // ---- voltas, jump marks (D.C., D.S., Fine, Segno, Coda, To Coda), dynamics and expression texts
  const mAt = (t) => { let lo = 0; for (let i = 0; i < bounds.length - 1; i++) if (bounds[i] <= t + 1e-6) lo = i; return Math.min(lo, measures.length - 1); };
  let vNo = 0, lastVEnd = -1;
  for (const v of voltaObjs.sort((a, b) => a.t - b.t)) {
    if (!measures.length) break;
    const m0 = mAt(v.t);
    if (measures[m0].volta) continue; // drawn in several staves: once is enough
    const endT = v.range > 0 && v.ends[v.k + v.range - 1] != null ? v.ends[v.k + v.range - 1] : bounds[m0 + 1];
    let m1 = mAt(Math.max(v.t, endT - 1));
    vNo = m0 === lastVEnd + 1 ? vNo + 1 : 1;
    const f = parseInt(v.first, 10), l = parseInt(v.last, 10);
    const nums = f ? (l > f ? Array.from({ length: l - f + 1 }, (_, i) => f + i) : [f]) : [vNo];
    vNo = nums[nums.length - 1];
    for (let mi = m0; mi <= m1; mi++) measures[mi].volta = { number: nums.join(','), start: mi === m0, stop: mi === m1 };
    lastVEnd = m1;
  }
  const SEGNO = /^(𝄋|%|segno)$/i, CODA = /^(𝄌|ø|Ø|⊕|coda)$/i;
  const seenWords = new Set();
  for (const mk of marks) {
    const s = mk.s.replace(/\s+/g, ' ');
    const mi = mAt(mk.t), m = measures[mi];
    if (!m) continue;
    const nav = SEGNO.test(s) && !mk.sym ? 'segno' : CODA.test(s) && !mk.sym ? 'coda' : navOfWords(s);
    if (nav && s.length < 30) {
      m.navs = m.navs || [];
      if (!m.navs.some((x) => x.nav === nav)) m.navs.push({ nav, words: s });
      continue;
    }
    if (mk.sym && !mk.dyn) continue; // other signs of the music font are not words
    if (DYN_RX.test(s)) { m.dyns = m.dyns || []; if (!m.dyns.some((x) => x.staff === mk.li && Math.abs(x.t - mk.t) < 1)) m.dyns.push({ staff: mk.li, t: mk.t - bounds[mi], dyn: s }); continue; }
    // expression / tempo texts (not the title block on the first page)
    if (s.length > 40 || (mk.t === 0 && (mk.h >= 12 || mk.rich))) continue;
    if (/^\d+$/.test(s) || CHORD_TXT.test(s)) continue;
    const key = mi + ':' + s;
    if (seenWords.has(key)) continue;
    seenWords.add(key);
    m.words = m.words || [];
    m.words.push({ staff: mk.li, t: mk.t - bounds[mi], text: s });
  }

  for (const w of wedges.sort((a, b) => a.t - b.t)) {
    const put = (t, type) => { let mi = mAt(t); if (type === 'stop' && mi && t - bounds[mi] < 1e-6) mi--; const m = measures[mi]; if (m) (m.wedges || (m.wedges = [])).push({ staff: w.li, t: t - bounds[mi], type }); };
    if (w.end > w.t) { put(w.t, w.dim ? 'diminuendo' : 'crescendo'); put(w.end, 'stop'); }
  }

  // distribute events into measures
  const findM = (t) => {
    let lo = 0, hi = bounds.length - 2;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (bounds[mid] <= t + 1e-6) lo = mid; else hi = mid - 1; }
    return lo;
  };
  const voiceMap = new Map();
  const place = (x, ev, t) => {
    const mi = findM(t);
    const key = mi + ':' + x.staff + ':' + x.voice;
    if (!voiceMap.has(key)) {
      const v = { staff: x.staff, voice: x.voice, events: [], pos: bounds[mi] };
      voiceMap.set(key, v);
      measures[mi].voices.push(v);
    }
    const v = voiceMap.get(key);
    if (t > v.pos + 1e-6) v.events.push({ rest: true, hidden: true, ticks: Math.round(t - v.pos) });
    if (t < v.pos - 1e-6) return; // overlapping material in one voice cannot be shown – drop it
    v.events.push(ev);
    v.pos = t + ev.ticks;
  };
  for (const x of timed) {
    if (x.ev.ticks <= 0) continue;
    // cut the event at measure boundaries
    const segs = [];
    let t = x.t, left = x.ev.ticks;
    while (left > 1e-6) {
      const mi = findM(t);
      if (mi >= measures.length) break;
      const room = bounds[mi + 1] - t;
      if (room <= 1e-6) break;
      const len = Math.min(left, room);
      segs.push({ t, len, mi });
      t += len; left -= len;
    }
    if (!segs.length) continue;
    if (segs.length === 1 && Math.abs(segs[0].len - x.ev.ticks) < 1e-6) {
      const ev = { ...x.ev, ticks: Math.round(x.ev.ticks) };
      if (ev.measureRest) ev.ticks = measures[segs[0].mi].length;
      place(x, ev, x.t);
      continue;
    }
    if (x.ev.rest) {
      for (const g of segs) {
        const full = Math.abs(g.len - measures[g.mi].length) < 1e-6;
        place(x, { rest: true, hidden: !!(x.ev.hidden || x.ev.pad), ticks: Math.round(g.len), measureRest: !!(x.ev.measureRest && full && !x.ev.pad) }, g.t);
      }
      continue;
    }
    // a note across a barline: tied pieces of standard lengths
    const pieces = [];
    for (const g of segs) { let tt = g.t; for (const d of splitTicks(Math.round(g.len))) { pieces.push({ t: tt, ...d }); tt += d.ticks; } }
    pieces.forEach((pc, k) => {
      const first = k === 0, last = k === pieces.length - 1;
      const pitches = x.ev.pitches.map((p) => ({ ...p, tieStart: last ? p.tieStart : true, tieStop: first ? p.tieStop : true }));
      place(x, { ticks: pc.ticks, type: pc.type, dots: pc.dots, pitches, lyrics: first ? x.ev.lyrics : [], ...(x.ev.cue ? { cue: true } : {}), ...(first && x.ev.chordText ? { chordText: x.ev.chordText } : {}), ...(first && x.ev.slS ? { slS: x.ev.slS } : {}), ...(last && x.ev.slE ? { slE: x.ev.slE } : {}), ...(first && x.ev.graces ? { graces: x.ev.graces } : {}), ...(x.ev.arts && (first || last) ? { arts: x.ev.arts.filter((a) => (a === 'fermata' ? last : first)) } : {}) }, pc.t);
    });
  }
  // drop voices that are completely hidden padding (keeps the score clean)
  for (const m of measures) {
    m.voices = m.voices.filter((v) => v.events.some((e) => !(e.rest && e.hidden)) || v.voice === 0);
    for (const v of m.voices) {
      if (v.voice === 0 && v.events.every((e) => e.rest && e.hidden)) {
        v.events = [{ rest: true, measureRest: true, ticks: m.length }];
      }
      delete v.pos;
    }
  }

  const info = kid(root, 'info');
  const titleEl = info && (descendants(info, 'title')[0]);
  const authorEl = info && (descendants(info, 'author')[0] || descendants(info, 'composer')[0]);
  // capella usually stores title/composer as text objects on the first system
  const texts = descendants(kid(root, 'systems') || root, 'text').slice(0, 60).map((t) => {
    const f = kid(t, 'font');
    const c = kid(t, 'content');
    return { h: +(f && f.getAttribute('height')) || 0, s: ((c && c.textContent) || '').trim() };
  }).filter((t) => t.s && t.s.length > 2 && !/^\d+$/.test(t.s)).sort((a, b) => b.h - a.h);
  const richTexts = Object.values(rich).filter((x) => x && x.s.length > 2).sort((a, b) => b.size - a.size);
  const title = (titleEl && titleEl.textContent.trim()) || (texts[0] && texts[0].h >= 14 ? texts[0].s : '') || (richTexts[0] && richTexts[0].size >= 14 && richTexts[0].s.length < 60 ? richTexts[0].s : '') || fileName.replace(/\.capx?$/i, '');
  const composerText = texts.find((t) => t.s !== title && /\d{4}|\(|von |by /i.test(t.s))
    || richTexts.filter((t) => t.s !== title).find((t) => /\(\s*\d{4}\s*[-–]\s*\d{4}\s*\)|^(musik|melodie|satz|text|worte|komp\.?)\s*:/i.test(t.s));

  // parts: group piano-like staff pairs (curly brackets or same instrument name), others separate
  const parts = [];
  const bracketEls = descendants(layoutEl || root, 'bracket');
  const curly = bracketEls.filter((b) => b.getAttribute('curly') === 'true')
    .map((b) => [+(b.getAttribute('from') || 0), +(b.getAttribute('to') || 0)]);
  for (let i = 0; i < staffDefs.length; i++) {
    const d = staffDefs[i];
    const br = curly.find(([f, t]) => f === i && t > f);
    let end = i;
    if (br) end = Math.min(br[1], staffDefs.length - 1);
    else if (i + 1 < staffDefs.length && d.role === 'Instrument' && staffDefs[i + 1].role === 'Instrument'
      && ((d.name && d.name === staffDefs[i + 1].name) || (!staffDefs[i + 1].name && /klavier|piano|orgel|organ|cemb/i.test(d.name + d.desc)))
      && staffDefs[i + 1].clef.sign === 'F') end = i + 1;
    const idxs = [];
    for (let k = i; k <= end; k++) idxs.push(k);
    const label = d.name || d.desc || (d.role !== 'Instrument' ? d.role : 'Stimme ' + (i + 1));
    parts.push({ name: label, abbr: d.abbr || label.slice(0, 3) + '.', staves: idxs });
    i = end;
  }

  return {
    title,
    parts: staffDefs.length > 1 ? parts : null,
    composer: authorEl ? authorEl.textContent.trim() : (composerText ? composerText.s : ''),
    tempo: tempo || 100,
    partName: staffDefs[0]?.name || 'Partitur',
    staves: staffDefs.length ? staffDefs : [{ clef: { sign: 'G', line: 2 } }],
    measures,
  };
}
