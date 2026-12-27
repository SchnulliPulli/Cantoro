// Harmony of a loaded score: chord symbols, figured bass (Generalbass) or chords recognised from
// the notes – and an automatic accompaniment built from them for the score player.
//
// All positions are measure index + offset in whole notes (the units of the player's steps).
import { xmlDoc } from './xmldoc.js';
import { STEPS, STEP_PC, keyAlter, spell, KINDS, rootSpell, bassSpell, chordLabel } from './editor.js';
import { parseChord } from './compose.js';

const kids = (el, name) => (el ? [...el.children].filter((c) => c.localName === name) : []);
const kid = (el, name) => { for (let c = el && el.firstElementChild; c; c = c.nextElementSibling) if (c.localName === name) return c; return null; };
const txt = (el, name) => { const k = kid(el, name); return k ? k.textContent.trim() : ''; };
const mod = (n, m = 12) => ((n % m) + m) % m;

// ---------- reading the MusicXML ----------
// -> { meas:[{start,len,fifths,num,den}], notes:[{mi,off,dur,midi,staff,lyr,tied}], symbols:[{mi,off,ch}], figs:[{mi,off,staff,figs}], figWords }
export function scanXML(xml) {
  const doc = xmlDoc(xml);
  const parts = [...doc.getElementsByTagName('part')];
  const meas = [];
  const notes = [], symbols = [], figs = [], words = [];
  let staffBase = 0;
  parts.forEach((part, pi) => {
    let div = 1, fifths = 0, num = 4, den = 4, nStaves = 1;
    const ms = kids(part, 'measure');
    ms.forEach((m, mi) => {
      let pos = 0, maxPos = 0, lastStart = 0;
      let pendFig = []; // several in a row before one note: they follow each other (4 – 3)
      for (const el of m.children) {
        const tag = el.localName;
        if (tag === 'attributes') {
          div = +txt(el, 'divisions') || div;
          const k = kid(el, 'key'); if (k && kid(k, 'fifths')) fifths = +txt(k, 'fifths');
          const t = kid(el, 'time'); if (t && kid(t, 'beats')) { num = parseInt(txt(t, 'beats'), 10) || num; den = +txt(t, 'beat-type') || den; }
          nStaves = +txt(el, 'staves') || nStaves;
        } else if (tag === 'backup') { pos -= +txt(el, 'duration') || 0; }
        else if (tag === 'forward') { pos += +txt(el, 'duration') || 0; maxPos = Math.max(maxPos, pos); }
        else if (tag === 'harmony') {
          const ch = harmonyEl(el);
          const off = pos + (+txt(el, 'offset') || 0);
          if (ch) symbols.push({ mi, off: off / div / 4, ch: ch === 'nc' ? null : ch });
        } else if (tag === 'direction') {
          // chord symbols or figures written as plain text (capella text objects)
          const w = [...el.getElementsByTagName('words')].map((x) => x.textContent.trim()).join(' ');
          if (w) words.push({ mi, off: (pos + (+txt(el, 'offset') || 0)) / div / 4, w, staff: staffBase + (+txt(el, 'staff') || 1) - 1 });
        } else if (tag === 'figured-bass') {
          const f = kids(el, 'figure').map((fe) => ({
            n: parseInt(txt(fe, 'figure-number'), 10) || 0,
            acc: accOf(txt(fe, 'prefix')) ?? accOf(txt(fe, 'suffix')),
            line: !!kid(fe, 'extend'),
          })).map((x) => (!x.n && x.acc != null ? { ...x, n: 3 } : x)); // an accidental alone belongs to the third
          pendFig.push({ off: pos, figs: f, dur: +txt(el, 'duration') || 0 });
        } else if (tag === 'note') {
          if (kid(el, 'grace')) continue;
          const isChord = !!kid(el, 'chord');
          const dur = +txt(el, 'duration') || 0;
          const start = isChord ? lastStart : pos;
          if (!isChord) { lastStart = pos; pos += dur; maxPos = Math.max(maxPos, pos); }
          const staff = staffBase + (+txt(el, 'staff') || 1) - 1;
          const typ = kid(el, 'type');
          const cue = !!kid(el, 'cue') || (typ && typ.getAttribute('size') === 'cue');
          const p = kid(el, 'pitch');
          if (pendFig.length && !isChord) {
            const all = pendFig.length > 1 && pendFig.every((f) => f.dur) && pendFig.reduce((a, f) => a + f.dur, 0) <= dur * 1.01;
            const sh = shares(pendFig.length, dur / div / 4);
            let o = pendFig[0].off;
            pendFig.forEach((f, i) => { figs.push({ mi, off: (all ? o : start) / div / 4 + (all ? 0 : sh[i]), staff, figs: f.figs }); o += f.dur; });
            pendFig = [];
          }
          if (!p || cue) continue;
          const midi = (+txt(p, 'octave') + 1) * 12 + STEP_PC[txt(p, 'step')] + (+txt(p, 'alter') || 0);
          const lyr = kids(el, 'lyric').filter((l) => !/^(analyse|fb)$/.test(l.getAttribute('name') || '')).sort((a, b) => (parseInt(a.getAttribute('number'), 10) || 1) - (parseInt(b.getAttribute('number'), 10) || 1))
            .map((l) => txt(l, 'text') + (/^(begin|middle)$/.test(txt(l, 'syllabic')) ? '-' : '')).filter(Boolean);
          const tied = kids(el, 'tie').some((x) => x.getAttribute('type') === 'stop');
          notes.push({ mi, off: start / div / 4, dur: dur / div / 4, midi, staff, lyr, tied });
        }
      }
      const len = maxPos / div / 4 || num / den;
      if (pi === 0) meas[mi] = { len, fifths, num, den };
      else if (meas[mi]) meas[mi].len = Math.max(meas[mi].len, len);
    });
    // staves of this part
    staffBase += Math.max(1, ...[...part.getElementsByTagName('staves')].map((s) => +s.textContent || 1));
  });
  let t = 0;
  for (const m of meas) { if (!m) continue; m.start = t; t += m.len; }
  // "B" means B flat in German scores and B natural in English ones: decided by the piece as a whole
  const rootW = words.map((x) => x.w).filter((w) => chordFromText(w));
  const naming = rootW.some((w) => /(^|\/)H/.test(w)) ? 'de' : rootW.some((w) => /(^|\/)B(b|♭)/.test(w)) ? 'en' : 'de';
  const figWords = [];
  for (const x of words) {
    if (/^N\.?\s?C\.?$/i.test(x.w)) { symbols.push({ mi: x.mi, off: x.off, ch: null }); continue; }
    const ch = chordFromText(x.w, naming);
    if (ch) symbols.push({ mi: x.mi, off: x.off, ch, words: true });
    else if (parseFigures([x.w])) figWords.push({ mi: x.mi, off: x.off, staff: x.staff, w: x.w });
  }
  symbols.sort((a, b) => a.mi - b.mi || a.off - b.off);
  return { meas: meas.filter(Boolean), notes, symbols, figs, figWords };
}
// when do the figures over one held note change: halves, or 2 + 1 on a dotted note
function shares(n, dur) {
  if (n < 2) return [0];
  const beats = dur * 8, dotted = n === 2 && Math.abs(beats / 3 - Math.round(beats / 3)) < 1e-6;
  return dotted ? [0, (dur * 2) / 3] : Array.from({ length: n }, (_, i) => (dur * i) / n);
}

function accOf(s) {
  if (!s) return null;
  if (/sharp|cross|plus|slash/.test(s)) return 1;
  if (/flat/.test(s)) return -1;
  if (/natural/.test(s)) return 0;
  return null;
}

function harmonyEl(el) {
  if (txt(el, 'kind') === 'none') return 'nc'; // N.C.
  const rs = txt(kid(el, 'root') || el, 'root-step');
  if (!rs || STEP_PC[rs] == null) return null;
  const ra = +txt(kid(el, 'root') || el, 'root-alter') || 0;
  const kEl = kid(el, 'kind');
  const kx = kEl ? kEl.textContent.trim() : 'major';
  const kt = kEl ? kEl.getAttribute('text') || '' : '';
  const k = Object.keys(KINDS).find((id) => KINDS[id].xml === kx && KINDS[id].txt === kt) || Object.keys(KINDS).find((id) => KINDS[id].xml === kx)
    || (/minor/.test(kx) ? 'min' : /dominant/.test(kx) ? 'dom7' : /dim/.test(kx) ? 'dim' : /aug/.test(kx) ? 'aug' : /sus/.test(kx) ? 'sus4' : 'maj');
  const ch = { r: mod(STEP_PC[rs] + ra), k };
  if (ra) ch.s = ra;
  const bEl = kid(el, 'bass');
  if (bEl && STEP_PC[txt(bEl, 'bass-step')] != null) ch.b = mod(STEP_PC[txt(bEl, 'bass-step')] + (+txt(bEl, 'bass-alter') || 0));
  return ch;
}

// ---------- figured bass ----------
// figures written as lyrics under the bass (the usual way in capella): "6", "#", "6 5", "4 3", "7", "b", "6/4", "♮"
const FIG_RX = /^[\s0-9#b♯♭♮n+\\/_()\-–]+$/;
const RESOLVE = new Set(['43', '76', '98', '54']); // written side by side these are suspensions that resolve
function parseStack(s) {
  const out = [];
  for (let tok of s.split(/[\s/]+/).filter(Boolean)) {
    // "65", "642": figures without gaps
    const many = /^\d{2,3}$/.test(tok) && !/^1[0-3]$/.test(tok) ? tok.split('') : [tok];
    for (tok of many) {
      const m = /^([#b♯♭♮n+]?)(\d*)([#b♯♭♮n+\\]?)$/.exec(tok);
      if (!m || !tok) return null;
      const a = m[1] || m[3];
      const acc = !a ? null : /[#♯+\\]/.test(a) ? 1 : /[b♭]/.test(a) ? -1 : 0;
      out.push({ n: m[2] ? +m[2] : 3, acc });
    }
  }
  return out.length ? out : null;
}
// one line under a note -> what sounds one after the other: "4-3" -> [4],[3] · "6 5" -> [6 5] · "6/4-5/3" -> [6 4],[5 3]
export function parseFigureSeq(s) {
  s = String(s || '').replace(/[()]/g, '').trim();
  if (!s || !FIG_RX.test(s)) return null;
  if (/^[_\-–\s]+$/.test(s)) return { hold: true };
  s = s.replace(/^[\-–_\s]+|[\-–_\s]+$/g, '');
  const digits = s.replace(/[^\d]/g, '');
  const parts = /[-–]/.test(s) ? s.split(/\s*[-–]+\s*/) : RESOLVE.has(digits) && !s.includes('/') ? (/\s/.test(s) ? s.split(/\s+/) : s.match(/[#b♯♭♮n+]?\d[#b♯♭♮n+\\]?/g) || [s]) : [s];
  const seq = parts.map(parseStack);
  return seq.every(Boolean) ? seq : null;
}
// all lines under one note together (several verses = figures on top of each other)
export function parseFigures(lines) {
  const ls = lines.map(parseFigureSeq).filter(Boolean);
  if (!ls.length || ls.length !== lines.length) return null;
  const real = ls.filter((x) => !x.hold);
  if (!real.length) return { hold: true };
  if (real.length === 1) return { seq: real[0] };
  // "6 5" over "4 3": two columns that follow each other
  const cols = lines.map((l) => l.replace(/[()]/g, '').trim().split(/[\s\-–]+/).filter(Boolean));
  const n = Math.max(...cols.map((c) => c.length));
  if (n > 1 && cols.filter((c) => c.length === n).length > 1) {
    const seq = Array.from({ length: n }, (_, i) => cols.flatMap((c) => parseStack(c[i] ?? c[c.length - 1]) || []));
    return { seq };
  }
  const len = Math.max(...real.map((q) => q.length));
  return { seq: Array.from({ length: len }, (_, i) => real.flatMap((q) => q[i] ?? q[q.length - 1])) };
}
export function parseFigureText(s) { const r = parseFigureSeq(s); return !r || r.hold ? r : r[0]; }

// the intervals above the bass a figure stands for (abbreviations of thorough-bass practice)
function expandFigures(figs) {
  const given = new Map();
  for (const f of figs || []) if (f.n) given.set(f.n, f.acc);
  const has = (n) => given.has(n);
  const add = (...ns) => ns.forEach((n) => { if (!given.has(n)) given.set(n, null); });
  const nums = [...given.keys()];
  if (!nums.length || (nums.length === 1 && (has(3) || has(5) || has(8)))) add(5, 3);
  else if (has(2)) add(6, 4);
  else if (has(4) && has(3)) add(6);
  else if (has(6) && has(5)) add(3);
  else if (has(6) && !has(4)) add(3);
  else if (has(4) && !has(6)) add(5);
  else if (has(7)) add(5, 3);
  else if (has(9)) add(5, 3);
  return given;
}

// pitch classes over a bass note for a figure, in the key with the given number of fifths
export function realizeFigures(bassMidi, figs, fifths) {
  const sp = spell(bassMidi, fifths);
  const si = STEPS.indexOf(sp.step);
  const ka = keyAlter(fifths);
  const pcs = [mod(bassMidi)];
  for (const [n, acc] of expandFigures(figs)) {
    const st = STEPS[(si + n - 1) % 7];
    let alt = ka[st];
    if (acc === 1) alt = alt < 0 ? 0 : alt + 1;
    else if (acc === -1) alt = alt > 0 ? 0 : alt - 1;
    else if (acc === 0) alt = 0;
    pcs.push(mod(STEP_PC[st] + alt));
  }
  return [...new Set(pcs)];
}
// tones raised by an accidental lead on: they are not doubled
const raisedPcs = (bassMidi, figs, fifths) => { const plain = realizeFigures(bassMidi, (figs || []).map((f) => ({ n: f.n, acc: null })), fifths); return new Set(realizeFigures(bassMidi, figs, fifths).filter((p) => !plain.includes(p))); };

// best chord name for a set of pitch classes (with a given bass)
const NAME_KINDS = ['maj', 'min', 'dom7', 'min7', 'maj7', 'dim', 'hdim', 'dim7', 'aug', 'sus4', 'six', 'min6', 'dom9'];
export function nameChord(pcs, bassPc) {
  const set = new Set(pcs);
  // an exact match first (prefer a root position, then triads over four-note chords)
  let exact = null;
  for (let r = 0; r < 12; r++) for (const k of NAME_KINDS) {
    const iv = KINDS[k].iv.map((i) => (r + i) % 12);
    if (iv.length !== set.size || !iv.every((p) => set.has(p))) continue;
    const rank = (r === bassPc ? 0 : 1) + (k === 'six' || k === 'min6' ? 2 : 0);
    if (!exact || rank < exact.rank) exact = { r, k, rank };
  }
  if (exact) {
    const ch = { r: exact.r, k: exact.k };
    if (bassPc != null && bassPc !== ch.r) ch.b = bassPc;
    return ch;
  }
  let best = null, bs = -1e9;
  for (let r = 0; r < 12; r++) for (const k of NAME_KINDS) {
    const cs = new Set(KINDS[k].iv.map((i) => (r + i) % 12));
    let sc = 0;
    for (const p of set) sc += cs.has(p) ? 2 : -2.5;
    for (const p of cs) if (!set.has(p)) sc -= p === (r + 7) % 12 ? 0.5 : 1.6;
    if (r === bassPc) sc += 0.6;
    sc -= KINDS[k].iv.length * 0.05;
    if (sc > bs) { bs = sc; best = { r, k }; }
  }
  if (best && bassPc != null && bassPc !== best.r) best.b = bassPc;
  return best;
}

// ---------- chords from the notes themselves (a plain choir or piano score) ----------
const DETECT = ['maj', 'min', 'dom7', 'min7', 'maj7', 'dim', 'hdim', 'dim7', 'sus4'];
function detectChords(scan) {
  const out = [];
  const byM = new Map();
  for (const n of scan.notes) { if (!byM.has(n.mi)) byM.set(n.mi, []); byM.get(n.mi).push(n); }
  scan.meas.forEach((m, mi) => {
    const beat = m.den === 8 && m.num % 3 === 0 && m.num > 3 ? 3 / 8 : 1 / m.den;
    const ns = byM.get(mi) || [];
    // carry notes still sounding from the previous measure
    for (let a = 0; a < m.len - 1e-6; a += beat) {
      const b = Math.min(m.len, a + beat);
      const w = new Array(12).fill(0);
      let low = null, tot = 0;
      for (const n of ns) {
        const ov = Math.min(b, n.off + n.dur) - Math.max(a, n.off);
        if (ov <= 1e-6) continue;
        // notes struck on the beat count more than passing notes
        const wt = ov * (Math.abs(n.off - a) < 1e-6 ? 1.5 : 1);
        w[mod(n.midi)] += wt; tot += wt;
        if (n.off <= a + beat / 2 && (low == null || n.midi < low)) low = n.midi;
      }
      if (!tot) { out.push({ mi, off: a, ch: null }); continue; }
      let best = null, bs = -1e9;
      for (let r = 0; r < 12; r++) for (const k of DETECT) {
        const iv = KINDS[k].iv;
        let sc = 0;
        for (let pc = 0; pc < 12; pc++) if (w[pc]) sc += iv.includes(mod(pc - r)) ? w[pc] : -0.7 * w[pc];
        if (!w[r]) sc -= 0.35 * tot;
        if (!w[(r + iv[1]) % 12]) sc -= 0.2 * tot;
        if (low != null && mod(low) === r) sc += 0.25 * tot;
        if (iv.length > 3 && w[(r + iv[3]) % 12] < 0.15 * tot) sc -= 0.3 * tot;
        if (k === 'sus4' || k === 'dim7') sc -= 0.1 * tot;
        if (sc > bs) { bs = sc; best = { r, k }; }
      }
      const lowPc = low != null ? mod(low) : null;
      if (best && lowPc != null && lowPc !== best.r && KINDS[best.k].iv.map((i) => (best.r + i) % 12).includes(lowPc)) best.b = lowPc;
      out.push({ mi, off: a, ch: best });
    }
  });
  return out;
}

// ---------- all sources -> a chord timeline ----------
// returns { chords:[{mi, off, ch, pcs, bass?}], counts:{symbols, figures, notes}, used }
export function analyze(xml, prefer = 'auto') {
  const scan = scanXML(xml);
  const counts = { symbols: scan.symbols.length, figures: 0, notes: scan.notes.length ? 1 : 0 };

  // figured bass: <figured-bass> elements, else figures written as lyrics or as text objects on one staff
  let figStaff = null;
  const figAt = new Map(); // "mi:off" -> { mi, off, figs } | { hold }
  const put = (mi, off, f) => figAt.set(mi + ':' + off.toFixed(4), { mi, off, ...f });
  if (scan.figs.length) {
    const cnt = new Map(); for (const f of scan.figs) cnt.set(f.staff, (cnt.get(f.staff) || 0) + 1);
    figStaff = [...cnt].sort((x, y) => y[1] - x[1])[0][0];
    for (const f of scan.figs) if (f.staff === figStaff) put(f.mi, f.off, { figs: f.figs });
  } else {
    const per = new Map(), add = (st, x) => { if (!per.has(st)) per.set(st, []); per.get(st).push(x); };
    for (const n of scan.notes) { const f = n.lyr.length ? parseFigures(n.lyr) : null; if (f) add(n.staff, { n, f }); }
    // figures under a text line: the words are no figures, the last lines are
    for (const n of scan.notes) if (n.lyr.length > 1 && !parseFigures(n.lyr)) { const l = n.lyr.filter((x) => parseFigureSeq(x)); const f = l.length ? parseFigures(l) : null; if (f && !f.hold) add(n.staff, { n, f }); }
    // text objects: several at one place stand on top of each other
    const at = new Map();
    for (const w of scan.figWords) { const k = w.staff + ':' + w.mi + ':' + w.off.toFixed(4); if (!at.has(k)) at.set(k, { ...w, lines: [] }); at.get(k).lines.push(w.w); }
    for (const w of at.values()) {
      const f = parseFigures(w.lines), n = scan.notes.find((x) => x.staff === w.staff && x.mi === w.mi && x.off <= w.off + 1e-6 && x.off + x.dur > w.off + 1e-6);
      if (f && n) add(w.staff, { n: { ...n, off: w.off, dur: n.off + n.dur - w.off }, f });
    }
    // the staff with the most figures; only when there are clearly figures (not a sung "3")
    let best = null;
    for (const [st, l] of per) { const n = l.filter((x) => !x.f.hold).length; if (n >= 3 && (!best || n > best[2])) best = [st, l, n]; }
    if (best) {
      figStaff = best[0];
      for (const { n, f } of best[1]) {
        if (f.hold) { put(n.mi, n.off, { hold: true }); continue; }
        const sh = shares(f.seq.length, n.dur);
        f.seq.forEach((figs, i) => put(n.mi, n.off + sh[i], { figs }));
      }
    }
  }
  counts.figures = [...figAt.values()].filter((f) => f.figs).length;

  const src = prefer === 'auto'
    ? (counts.symbols >= 2 || (counts.symbols && !counts.figures) ? 'symbols' : counts.figures >= 2 ? 'figures' : 'notes')
    : prefer;
  let chords = [], bassLine = null;
  if (src === 'symbols' && counts.symbols) {
    chords = scan.symbols.map((s) => ({ mi: s.mi, off: s.off, ch: s.ch }));
  } else if (src === 'figures' && counts.figures) {
    // the bass as written: lowest note at every place, tied notes sound on
    const low = new Map();
    for (const n of scan.notes) {
      if (n.staff !== figStaff) continue;
      const k = n.mi + ':' + n.off.toFixed(4), cur = low.get(k);
      if (!cur || n.midi < cur.midi) low.set(k, n);
    }
    const abs = (x) => scan.meas[x.mi].start + x.off;
    bassLine = [];
    for (const n of [...low.values()].filter((x) => scan.meas[x.mi]).sort((x, y) => abs(x) - abs(y))) {
      const p = bassLine[bassLine.length - 1];
      if (n.tied && p && p.midi === n.midi && Math.abs(abs(p) + p.dur - abs(n)) < 1e-4) p.dur += n.dur;
      else bassLine.push({ mi: n.mi, off: n.off, dur: n.dur, midi: n.midi });
    }
    // every bass note gets a chord: figured ones by their figures, unfigured ones a plain triad – except short
    // unfigured notes, which are passing notes under the previous chord. Figures may also change over a held note.
    const places = new Map();
    for (const n of bassLine) places.set(n.mi + ':' + n.off.toFixed(4), { n, mi: n.mi, off: n.off });
    for (const [k, f] of figAt) {
      const m = scan.meas[f.mi]; if (!m) continue;
      const t = m.start + f.off, own = places.get(k), n = own ? own.n : [...bassLine].reverse().find((x) => abs(x) <= t + 1e-6 && abs(x) + x.dur > t + 1e-6);
      if (n) places.set(k, { n, mi: f.mi, off: f.off, f, later: !own });
    }
    for (const { n, mi, off, f, later } of [...places.values()].sort((x, y) => abs(x) - abs(y))) {
      const m = scan.meas[mi];
      if (f && f.hold) continue;
      const beat = 1 / m.den, onBeat = Math.abs(off / beat - Math.round(off / beat)) < 1e-6;
      if (!f && (n.dur < beat - 1e-6 || !onBeat) && chords.length) continue;
      let figs = f ? f.figs : [];
      // an unfigured leading note carries a sixth chord, not the diminished triad
      if (!figs.length) { const tri = realizeFigures(n.midi, [], m.fifths); if (tri.includes(mod(n.midi + 6))) figs = [{ n: 6, acc: null }]; }
      const pcs = realizeFigures(n.midi, figs, m.fifths);
      chords.push({ mi, off, ch: nameChord(pcs, mod(n.midi)), pcs, bass: n.midi, fig: !!f, later: !!later, sens: raisedPcs(n.midi, figs, m.fifths) });
    }
  } else {
    chords = detectChords(scan);
  }
  // merge repeated chords
  const merged = [];
  for (const c of chords) {
    const p = merged[merged.length - 1];
    const same = p && ((!p.ch && !c.ch) || (p.ch && c.ch && p.ch.r === c.ch.r && p.ch.k === c.ch.k && (p.ch.b ?? -1) === (c.ch.b ?? -1) && !c.bass));
    if (!same) merged.push(c);
  }
  return { chords: merged, counts, used: src, meas: scan.meas, bassLine };
}

// ---------- accompaniment ----------
export const ACC_STYLES = {
  auto: 'Automatisch (passend zum Stück)',
  continuo: 'Generalbass-Satz (Continuo)',
  block: 'Liegende Akkorde',
  pulse: 'Akkorde auf jedem Schlag',
  oompah: 'Bass + Akkord / Walzer',
  arpeggio: 'Arpeggio',
  alberti: 'Alberti-Bass',
  ballad: 'Ballade',
  pop: 'Pop',
  swing: 'Swing mit Walking Bass',
};
// what fits when nothing is chosen: figures -> thorough bass, chords read from a choir score -> held chords, songs by their metre
export function autoStyle(an) {
  if (an.used === 'figures') return 'continuo';
  if (an.used === 'notes') return 'block';
  const m = an.meas[Math.min(1, an.meas.length - 1)] || { num: 4, den: 4 };
  return m.den === 8 && m.num % 3 === 0 && m.num > 3 ? 'arpeggio' : m.num === 3 ? 'oompah' : 'pop';
}

// the right hand: close position, moving as little as possible, no parallel fifths or octaves, no doubled leading notes
function voicing(c, bass, prev, prevBass, { lo = 54, hi = 76 } = {}) {
  const K = c.ch ? KINDS[c.ch.k].iv : [0, 4, 7], r = c.ch ? c.ch.r : 0;
  const all = [...new Set((c.pcs || K.map((x) => c.ch.r + x)).map((x) => mod(x)))], bp = mod(bass);
  let need = all.filter((p) => p !== bp);
  const fifth = mod(r + (K[2] ?? 7));
  if (need.length > 4) need = need.filter((p) => p !== fifth);
  if (need.length > 4) need = need.filter((p) => p !== r);
  const sens = new Set(c.sens || []);
  if (!c.pcs && K[1] === 4 && K[3] === 10) sens.add(mod(r + 4));
  if (K.length > 3) K.slice(3).forEach((x) => sens.add(mod(r + x)));
  const n = Math.max(3, Math.min(4, need.length));
  const sets = [];
  if (need.length >= n) sets.push(need);
  else {
    const dbl = all.filter((p) => !sens.has(p)), D = dbl.length ? dbl : all;
    if (n - need.length === 1) D.forEach((d) => sets.push([...need, d]));
    else D.forEach((d) => D.forEach((e) => sets.push([...need, d, e])));
  }
  let best = null, bc = Infinity;
  for (const set of sets) {
    const pos = set.map((pc) => { const o = []; for (let m = lo; m <= hi; m++) if (mod(m) === pc && m > bass + 2) o.push(m); return o; });
    const rec = (i, v) => {
      if (i < pos.length) { for (const m of pos[i]) if (!v.includes(m)) rec(i + 1, [...v, m]); return; }
      const s = v.slice().sort((x, y) => x - y), span = s[s.length - 1] - s[0];
      if (span > 15) return;
      let k = Math.abs(s.reduce((x, y) => x + y, 0) / s.length - 64) * (prev ? 0.35 : 1) + Math.max(0, span - 12) * 0.8;
      if (s.length > 2 && s[1] - s[0] < 3 && s[0] < 58) k += 2; // muddy seconds low down
      if (prev) {
        if (prev.length === s.length) s.forEach((m, j) => { k += Math.abs(m - prev[j]); });
        else k += s.reduce((x, m) => x + Math.min(...prev.map((p) => Math.abs(p - m))), 0) + 2;
        k += Math.abs(s[s.length - 1] - prev[prev.length - 1]) * 0.4;
        if (prev.length === s.length) {
          const A = [prevBass, ...prev], B = [bass, ...s];
          for (let x = 0; x < A.length; x++) for (let y = x + 1; y < A.length; y++) {
            const i0 = mod(A[y] - A[x]), i1 = mod(B[y] - B[x]);
            if (i0 === i1 && (i1 === 0 || i1 === 7) && A[x] !== B[x] && A[y] !== B[y]) k += i1 ? 16 : 22;
          }
        }
      }
      if (k < bc) { bc = k; best = s; }
    };
    rec(0, []);
  }
  return best || need.map((pc) => 60 + mod(pc)).sort((x, y) => x - y);
}
// the chord over a single figured bass note (editor)
export function figuredTones(text, bassMidi, fifths, prev = null) {
  const r = parseFigures(String(text).split('|')); if (!r || r.hold) return [];
  let p = prev;
  return r.seq.map((figs) => { const pcs = realizeFigures(bassMidi, figs, fifths); p = voicing({ ch: nameChord(pcs, mod(bassMidi)), pcs, sens: raisedPcs(bassMidi, figs, fifths) }, bassMidi, p, bassMidi); return p; });
}

// chord timeline -> per measure: [{off, dur, midis, vel}] (offsets in whole notes inside the measure)
export function accompaniment(an, style = 'auto', { bass = true } = {}) {
  const byM = an.meas.map(() => []);
  if (!an.chords.length) return byM;
  if (style === 'auto') style = autoStyle(an);
  const abs = (c) => an.meas[c.mi].start + c.off;
  const total = an.meas.length ? an.meas[an.meas.length - 1].start + an.meas[an.meas.length - 1].len : 0;
  const line = an.bassLine && bass; // figured bass: the bass is played as written
  if (line) for (const n of an.bassLine) if (byM[n.mi]) byM[n.mi].push({ off: n.off, dur: n.dur, midis: [n.midi], vel: n.off < 1e-6 ? 0.52 : 0.46, bass: true });
  let prev = null, prevBass = null, held = null;
  const bassOf = (c) => { const p = c.bass != null ? mod(c.bass) : (c.ch.b ?? c.ch.r); return c.bass != null ? (c.bass < 36 ? c.bass + 12 : c.bass > 55 ? c.bass - 12 : c.bass) : 40 + mod(p - 40); };
  an.chords.forEach((c, i) => {
    if (!c.ch || !an.meas[c.mi]) { held = null; return; }
    const t0 = abs(c);
    const nx = an.chords[i + 1];
    const t1 = nx && an.meas[nx.mi] ? abs(nx) : total;
    if (t1 - t0 < 1e-6) return;
    const bassM = bassOf(c), upper = voicing(c, bassM, prev, prevBass);
    prev = upper; prevBass = bassM;
    const B = bass && !line ? [bassM] : [], hasB = B.length > 0;
    const K = KINDS[c.ch.k].iv, fifth = c.ch.b != null && c.ch.b !== c.ch.r ? c.ch.r : c.ch.r + (K[2] ?? 7);
    const near = (pc, to) => { let m = to - 6 + mod(pc - (to - 6)); if (m < 36) m += 12; if (m > 55) m -= 12; return m; };
    const nextB = nx && nx.ch ? bassOf(nx) : bassM;
    // split the chord span at bar lines
    let t = t0;
    while (t < t1 - 1e-6) {
      const mi = an.meas.findIndex((m) => t >= m.start - 1e-9 && t < m.start + m.len - 1e-9);
      if (mi < 0) break;
      const m = an.meas[mi];
      const segEnd = Math.min(t1, m.start + m.len);
      const comp = m.den === 8 && m.num % 3 === 0 && m.num > 3;
      const beat = comp ? 3 / 8 : 1 / m.den;
      const half = comp ? 1 / 8 : beat / 2;
      const evs = byM[mi];
      const add = (a, d, midis, vel) => { const e = { off: a - m.start, dur: d, midis, vel: vel * (Math.abs(a - m.start) < 1e-6 ? 1.08 : 1) }; if (midis.length && d > 1e-6) evs.push(e); return e; };
      const first = t, beatNo = (a) => Math.round((a - m.start) / beat);
      if (style === 'continuo') {
        // struck with every new chord; when figures change over the same bass, common notes stay down (prepared
        // suspensions) and only the moving voice is played
        const on = c.later && held && t === t0 && held.mi === mi ? held.v : null, v = new Map();
        for (const x of upper) {
          const e = on && on.get(x);
          if (e) { e.dur += segEnd - t; v.set(x, e); } else v.set(x, add(t, segEnd - t, [x], 0.42));
        }
        if (hasB) add(t, segEnd - t, B, 0.5);
        held = { mi, v };
      } else if (style === 'block') add(t, segEnd - t, [...B, ...upper], 0.5);
      else if (style === 'pulse') for (let a = t; a < segEnd - 1e-6; a += beat) add(a, Math.min(beat * 0.92, segEnd - a), a === first ? [...B, ...upper] : upper, a === first ? 0.52 : 0.42);
      else if (style === 'oompah') {
        const step = comp ? half : beat, per = comp ? 3 : m.num === 4 ? 2 : m.num === 3 ? 3 : 2;
        for (let a = t; a < segEnd - 1e-6; a += step) {
          const k = Math.round((a - m.start) / step), down = a === first || k % per === 0;
          const bb = !comp && k > 0 && a !== first ? near(fifth, bassM - 3) : comp && k % 6 === 3 ? near(fifth, bassM - 3) : bassM;
          if (down) { if (hasB) add(a, Math.min(step, segEnd - a), [bb], 0.55); else if (a === first && !line) add(a, Math.min(step * 0.85, segEnd - a), upper, 0.42); } else add(a, Math.min(step * 0.8, segEnd - a), upper, 0.38);
        }
      } else if (style === 'arpeggio') {
        const seq = [...B, ...upper, ...upper.slice(1, -1).reverse()];
        let k = 0;
        for (let a = t; a < segEnd - 1e-6; a += half, k++) add(a, Math.min(k % seq.length === 0 && hasB ? half * 3 : half * 2, segEnd - a), [seq[k % seq.length]], k === 0 ? 0.5 : 0.4);
      } else if (style === 'alberti') {
        const seq = [upper[0], upper[upper.length - 1], upper[1] ?? upper[0], upper[upper.length - 1]];
        let k = 0;
        if (hasB) add(t, segEnd - t, [bassM], 0.45);
        for (let a = t; a < segEnd - 1e-6; a += half, k++) add(a, Math.min(half, segEnd - a), [seq[k % 4]], 0.38);
      } else if (style === 'ballad') {
        let k = 0;
        for (let a = t; a < segEnd - 1e-6; a += half, k++) add(a, Math.min(k === 0 ? beat * 2 : half, segEnd - a), k === 0 ? (hasB ? B : [upper[0]]) : (k % 2 ? upper : [upper[0]]), k === 0 ? 0.52 : 0.38);
      } else if (style === 'pop') {
        // bass on the chord change, before and on the middle of the bar; chords struck and held, light off-beats
        for (let a = t; a < segEnd - 1e-6; a += half) {
          const k = Math.round((a - m.start) / half), q = beatNo(a), on = Math.abs(a - m.start - q * beat) < 1e-6;
          if (a === first) { add(a, Math.min(beat * 1.5, segEnd - a), B, 0.55); add(a, Math.min(beat, segEnd - a), upper, 0.44); continue; }
          if (k === 3 || k === 4) add(a, Math.min(k === 3 ? half : beat * 1.5, segEnd - a), B, k === 3 ? 0.42 : 0.5);
          if (on) add(a, Math.min(beat * 0.9, segEnd - a), upper, q % 2 ? 0.44 : 0.38);
          else if (k === m.num * 2 - 1) add(a, Math.min(half * 0.9, segEnd - a), upper.slice(1), 0.32);
        }
      } else if (style === 'swing') {
        const n = Math.max(1, Math.round((segEnd - t) / beat)), tones = [bassM, near(c.ch.r + (K[1] ?? 7), bassM + 2), near(fifth, bassM + 2), near(c.ch.r + (K[3] ?? 12), bassM)];
        for (let j = 0; j < n; j++) {
          const a = t + j * beat, last = j === n - 1 && n > 1 && segEnd >= t1 - 1e-6;
          if (hasB) add(a, Math.min(beat * 0.95, segEnd - a), [last && nextB !== bassM ? nextB + (nextB > tones[(j - 1) % 4] ? -1 : 1) : tones[j % 4]], 0.5);
        }
        // "Charleston": on one and on the swung and after two
        add(t, Math.min(beat * 0.9, segEnd - t), upper, 0.4);
        const and = t + beat + (beat * 2) / 3; if (and < segEnd - 1e-6) add(and, Math.min(beat * 0.4, segEnd - and), upper, 0.36);
      }
      t = segEnd;
    }
  });
  for (let i = 0; i < byM.length; i++) byM[i] = byM[i].filter((e) => e.midis.length).sort((a, b) => a.off - b.off);
  return byM;
}

// figures of a <figured-bass> as text: "6", "6/4", "♯"; several one after the other "4 – 3"
export function figureText(figs) { return figs.map((f) => `${f.acc === 1 ? '♯' : f.acc === -1 ? '♭' : f.acc === 0 ? '♮' : ''}${f.n && !(f.n === 3 && f.acc != null) ? f.n : ''}`).filter(Boolean).join('/'); }
// OSMD does not draw <figured-bass>: the figures are shown as text lines under their note
export function showFigures(xml) {
  if (!/<figured-bass/.test(xml)) return xml;
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  for (const part of [...doc.getElementsByTagName('part')]) {
    const most = Math.max(0, ...[...part.getElementsByTagName('lyric')].map((l) => parseInt(l.getAttribute('number'), 10) || 1));
    let pend = [];
    for (const el of [...part.querySelectorAll('figured-bass, note')]) {
      if (el.localName === 'figured-bass') { pend.push(kids(el, 'figure').map((fe) => ({ n: parseInt(txt(fe, 'figure-number'), 10) || 0, acc: accOf(txt(fe, 'prefix')) ?? accOf(txt(fe, 'suffix')) }))); continue; }
      if (!pend.length || kid(el, 'chord') || kid(el, 'grace')) continue;
      const cols = pend.map((f) => figureText(f).split('/')), rows = Math.max(...cols.map((c) => c.length));
      for (let r = 0; r < rows; r++) {
        const l = doc.createElement('lyric'); l.setAttribute('number', most + 1 + r); l.setAttribute('name', 'fb');
        const sy = doc.createElement('syllabic'); sy.textContent = 'single'; const tx = doc.createElement('text');
        tx.textContent = cols.map((c) => c[r] || '\u2007').join(' ').trim() || '\u2007';
        l.append(sy, tx); el.append(l);
      }
      pend = [];
    }
  }
  return new XMLSerializer().serializeToString(doc);
}

// ---------- chord names into the score ----------
// adds <harmony> elements to the first part, so the notation shows the chords above the notes
export function injectHarmony(xml, an, naming = 'de') {
  if (!an.chords.length) return xml;
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const part = doc.getElementsByTagName('part')[0];
  if (!part) return xml;
  const ms = kids(part, 'measure');
  const want = new Map();
  for (const c of an.chords) if (c.ch) { if (!want.has(c.mi)) want.set(c.mi, []); want.get(c.mi).push(c); }
  let div = 1, fifths = 0;
  ms.forEach((m, mi) => {
    for (const a of kids(m, 'attributes')) { div = +txt(a, 'divisions') || div; const k = kid(a, 'key'); if (k && kid(k, 'fifths')) fifths = +txt(k, 'fifths'); }
    const list = want.get(mi);
    if (!list) return;
    // note starts of the first voice in this measure
    let pos = 0;
    const starts = [];
    for (const el of [...m.children]) {
      const tag = el.localName;
      if (tag === 'attributes') div = +txt(el, 'divisions') || div;
      if (tag === 'backup') pos -= +txt(el, 'duration') || 0;
      else if (tag === 'forward') pos += +txt(el, 'duration') || 0;
      else if (tag === 'note' && !kid(el, 'chord') && !kid(el, 'grace')) { starts.push({ el, at: pos / div / 4 }); pos += +txt(el, 'duration') || 0; }
    }
    for (const c of list) {
      const hit = starts.find((s) => Math.abs(s.at - c.off) < 1e-4);
      if (!hit) continue;
      hit.el.parentNode.insertBefore(harmonyNode(doc, c.ch, fifths), hit.el);
    }
  });
  return new XMLSerializer().serializeToString(doc);
}

function harmonyNode(doc, ch, fifths) {
  const r = rootSpell(ch.r, fifths, ch.s);
  const K = KINDS[ch.k];
  const h = doc.createElement('harmony');
  h.setAttribute('print-frame', 'no');
  const add = (p, name, text) => { const e = doc.createElement(name); if (text != null) e.textContent = text; p.appendChild(e); return e; };
  const root = add(h, 'root');
  add(root, 'root-step', r.step);
  if (r.alter) add(root, 'root-alter', r.alter);
  const k = add(h, 'kind', K.xml);
  k.setAttribute('text', K.txt);
  if (ch.b != null && ch.b !== ch.r) {
    const b = bassSpell(ch, fifths);
    const be = add(h, 'bass');
    add(be, 'bass-step', b.step);
    if (b.alter) add(be, 'bass-alter', b.alter);
  }
  return h;
}

// chord symbol text (capella text objects, typed chords): "D7", "fis", "H7/Dis", "Cmaj7"
export function chordFromText(s, naming = 'de') {
  s = String(s || '').trim();
  if (!s || s.length > 12 || !/^[A-Ha-h]/.test(s)) return null;
  if (!/^[A-Ha-h](is|es|s|#|♯|b|♭)?(m|min|moll|-|maj[79]|j7|Δ7?|M7|[2-9]|11|13|69|6\/9|m[679]|dim7?|°7?|o7?|ø7?|m7b5|7b9|7#5|\+7|aug|\+|7?sus[24]?|add[29]|m\(?maj7\)?)?(\/[A-Ha-h](is|es|s|#|♯|b|♭)?)?$/.test(s)) return null;
  return parseChord(s, naming);
}
export { chordLabel };
