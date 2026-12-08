// Harmony of a loaded score: chord symbols, figured bass (Generalbass) or chords recognised from
// the notes – and an automatic accompaniment built from them for the score player.
//
// All positions are measure index + offset in whole notes (the units of the player's steps).
import { STEPS, STEP_PC, keyAlter, spell, KINDS, rootSpell, chordLabel } from './editor.js';
import { parseChord } from './compose.js';

const kids = (el, name) => (el ? [...el.children].filter((c) => c.localName === name) : []);
const kid = (el, name) => (el ? [...el.children].find((c) => c.localName === name) : null);
const txt = (el, name) => { const k = kid(el, name); return k ? k.textContent.trim() : ''; };
const mod = (n, m = 12) => ((n % m) + m) % m;

// ---------- reading the MusicXML ----------
// -> { meas:[{start,len,fifths,num,den}], notes:[{mi,off,dur,midi,staff,lyr}], symbols:[{mi,off,ch}], figs:[{mi,off,staff,figs}] }
export function scanXML(xml) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const parts = [...doc.getElementsByTagName('part')];
  const meas = [];
  const notes = [], symbols = [], figs = [];
  let staffBase = 0;
  parts.forEach((part, pi) => {
    let div = 1, fifths = 0, num = 4, den = 4, nStaves = 1;
    const ms = kids(part, 'measure');
    ms.forEach((m, mi) => {
      let pos = 0, maxPos = 0, lastStart = 0;
      let pendFig = null;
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
          if (ch) symbols.push({ mi, off: off / div / 4, ch });
        } else if (tag === 'direction') {
          // chord symbols written as plain text (capella text objects)
          const w = [...el.getElementsByTagName('words')].map((x) => x.textContent.trim()).join(' ');
          const ch = w && chordFromText(w);
          if (ch) symbols.push({ mi, off: (pos + (+txt(el, 'offset') || 0)) / div / 4, ch, words: true });
        } else if (tag === 'figured-bass') {
          const f = kids(el, 'figure').map((fe) => ({
            n: parseInt(txt(fe, 'figure-number'), 10) || 0,
            acc: accOf(txt(fe, 'prefix')) ?? accOf(txt(fe, 'suffix')),
            line: !!kid(fe, 'extend'),
          }));
          pendFig = { off: pos, figs: f, dur: +txt(el, 'duration') || 0 };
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
          if (pendFig && !isChord) {
            figs.push({ mi, off: pendFig.off / div / 4, staff, figs: pendFig.figs });
            pendFig = null;
          }
          if (!p || cue) continue;
          const midi = (+txt(p, 'octave') + 1) * 12 + STEP_PC[txt(p, 'step')] + (+txt(p, 'alter') || 0);
          const lyr = kids(el, 'lyric').map((l) => txt(l, 'text')).filter(Boolean);
          notes.push({ mi, off: start / div / 4, dur: dur / div / 4, midi, staff, lyr });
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
  return { meas: meas.filter(Boolean), notes, symbols, figs };
}

function accOf(s) {
  if (!s) return null;
  if (/sharp|cross|plus|slash/.test(s)) return 1;
  if (/flat/.test(s)) return -1;
  if (/natural/.test(s)) return 0;
  return null;
}

function harmonyEl(el) {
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
const FIG_RX = /^[\s0-9#b♯♭♮n+\\/_\-–]+$/;
export function parseFigureText(s) {
  s = String(s || '').trim();
  if (!s || !FIG_RX.test(s)) return null;
  if (/^[_\-–]+$/.test(s)) return { hold: true };
  const out = [];
  for (const tok of s.split(/[\s/]+/).filter(Boolean)) {
    const m = /^([#b♯♭♮n]?)(\d*)([#b♯♭♮+\\]?)$/.exec(tok);
    if (!m) return null;
    const a = m[1] || m[3];
    const acc = !a ? null : /[#♯+\\]/.test(a) ? 1 : /[b♭]/.test(a) ? -1 : 0;
    out.push({ n: m[2] ? +m[2] : 3, acc });
  }
  return out.length ? out : null;
}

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

  // figured bass: <figured-bass> elements, else figure lyrics on one staff
  let figStaff = null;
  const figAt = new Map(); // "mi:off" -> figs
  if (scan.figs.length) {
    figStaff = scan.figs[0].staff;
    for (const f of scan.figs) figAt.set(f.mi + ':' + f.off.toFixed(4), f.figs);
  } else {
    const per = new Map();
    for (const n of scan.notes) {
      for (const l of n.lyr) {
        const f = parseFigureText(l);
        if (!f) continue;
        if (f.hold) continue;
        if (!per.has(n.staff)) per.set(n.staff, []);
        per.get(n.staff).push({ n, f });
      }
    }
    // the staff with the most figures; only when there are clearly figures (not a sung "3")
    let best = null;
    for (const [st, a] of per) if (a.length >= 4 && (!best || a.length > best[1].length)) best = [st, a];
    if (best) { figStaff = best[0]; for (const { n, f } of best[1]) figAt.set(n.mi + ':' + n.off.toFixed(4), f); }
  }
  counts.figures = figAt.size;

  const src = prefer === 'auto'
    ? (counts.symbols >= 2 ? 'symbols' : counts.figures >= 2 ? 'figures' : 'notes')
    : prefer;
  let chords = [];
  if (src === 'symbols' && counts.symbols) {
    chords = scan.symbols.map((s) => ({ mi: s.mi, off: s.off, ch: s.ch }));
  } else if (src === 'figures' && counts.figures) {
    // every bass note of the figured staff gets a chord: figured ones by their figures, unfigured ones
    // a plain triad – except short unfigured notes, which are passing notes under the previous chord
    const bassNotes = new Map();
    for (const n of scan.notes) {
      if (n.staff !== figStaff) continue;
      const k = n.mi + ':' + n.off.toFixed(4);
      const cur = bassNotes.get(k);
      if (!cur || n.midi < cur.midi) bassNotes.set(k, n);
    }
    const list = [...bassNotes.values()].sort((a, b) => a.mi - b.mi || a.off - b.off);
    for (const n of list) {
      const m = scan.meas[n.mi];
      if (!m) continue;
      const k = n.mi + ':' + n.off.toFixed(4);
      const f = figAt.get(k);
      if (f && f.hold) continue;
      const beat = 1 / m.den;
      const onBeat = Math.abs(n.off / beat - Math.round(n.off / beat)) < 1e-6;
      if (!f && (n.dur < beat - 1e-6 || !onBeat) && chords.length) continue;
      const pcs = realizeFigures(n.midi, f || [], m.fifths);
      const ch = nameChord(pcs, mod(n.midi));
      chords.push({ mi: n.mi, off: n.off, ch, pcs, bass: n.midi, fig: !!f });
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
  return { chords: merged, counts, used: src, meas: scan.meas };
}

// ---------- accompaniment ----------
export const ACC_STYLES = {
  block: 'Liegende Akkorde',
  pulse: 'Akkorde auf jedem Schlag',
  oompah: 'Bass + Akkord',
  arpeggio: 'Arpeggio',
  alberti: 'Alberti-Bass',
  ballad: 'Ballade',
};

function voiceUpper(pcs, prev, lo = 55, hi = 74) {
  const uniq = [...new Set(pcs)].slice(0, 4);
  const opts = [];
  for (let inv = 0; inv < uniq.length; inv++) {
    const order = uniq.slice(inv).concat(uniq.slice(0, inv));
    for (let base = lo; base < lo + 12; base++) {
      if (mod(base) !== order[0]) continue;
      const v = [base];
      for (let i = 1; i < order.length; i++) { let m = v[i - 1] + 1; while (mod(m) !== order[i]) m++; v.push(m); }
      if (v[v.length - 1] <= hi + 2) opts.push(v);
    }
  }
  if (!opts.length) return uniq.map((pc) => lo + mod(pc - lo)).sort((a, b) => a - b);
  const mid = (lo + hi) / 2;
  const cost = (v) => prev
    ? v.reduce((a, m) => a + Math.min(...prev.map((p) => Math.abs(p - m))), 0) + Math.abs(v.length - prev.length)
    : Math.abs(v.reduce((a, m) => a + m, 0) / v.length - mid);
  return opts.sort((a, b) => cost(a) - cost(b))[0];
}

// chord timeline -> per measure: [{off, dur, midis, vel}] (offsets in whole notes inside the measure)
export function accompaniment(an, style = 'block', { bass = true } = {}) {
  const byM = an.meas.map(() => []);
  if (!an.chords.length) return byM;
  const abs = (c) => an.meas[c.mi].start + c.off;
  const total = an.meas.length ? an.meas[an.meas.length - 1].start + an.meas[an.meas.length - 1].len : 0;
  let prev = null;
  an.chords.forEach((c, i) => {
    if (!c.ch || !an.meas[c.mi]) return;
    const t0 = abs(c);
    const nx = an.chords[i + 1];
    const t1 = nx && an.meas[nx.mi] ? abs(nx) : total;
    if (t1 - t0 < 1e-6) return;
    const pcs = c.pcs || KINDS[c.ch.k].iv.map((x) => (c.ch.r + x) % 12);
    const upper = voiceUpper(c.ch && KINDS[c.ch.k].iv.length > 4 ? pcs.slice(0, 4) : pcs, prev);
    prev = upper;
    const bPc = c.bass != null ? mod(c.bass) : (c.ch.b ?? c.ch.r);
    const bassM = c.bass != null ? (c.bass < 36 ? c.bass + 12 : c.bass > 55 ? c.bass - 12 : c.bass) : 40 + mod(bPc - 40);
    const B = bass ? [bassM] : [];
    // split the chord span at bar lines
    let t = t0;
    while (t < t1 - 1e-6) {
      const mi = an.meas.findIndex((m) => t >= m.start - 1e-9 && t < m.start + m.len - 1e-9);
      if (mi < 0) break;
      const m = an.meas[mi];
      const segEnd = Math.min(t1, m.start + m.len);
      const beat = m.den === 8 && m.num % 3 === 0 && m.num > 3 ? 3 / 8 : 1 / m.den;
      const half = beat / 2;
      const evs = byM[mi];
      const add = (a, d, midis, vel) => { if (midis.length && d > 1e-6) evs.push({ off: a - m.start, dur: d, midis, vel }); };
      const first = t;
      if (style === 'block') add(t, segEnd - t, [...B, ...upper], 0.5);
      else if (style === 'pulse') for (let a = t; a < segEnd - 1e-6; a += beat) add(a, Math.min(beat * 0.92, segEnd - a), a === first ? [...B, ...upper] : upper, a === first ? 0.52 : 0.42);
      else if (style === 'oompah') {
        for (let a = t; a < segEnd - 1e-6; a += beat) {
          const k = Math.round((a - m.start) / beat);
          const down = a === first || k === 0 || (m.num === 4 && k === 2);
          const bb = k === 2 && m.num === 4 && a !== first ? bassM + 7 - (bassM + 7 > 52 ? 12 : 0) : bassM;
          if (down && bass) add(a, Math.min(beat, segEnd - a), [bb], 0.55);
          else add(a, Math.min(beat * 0.85, segEnd - a), upper, 0.4);
        }
      } else if (style === 'arpeggio') {
        const seq = [...(bass ? [bassM] : []), ...upper, ...upper.slice(1, -1).reverse()];
        let k = 0;
        for (let a = t; a < segEnd - 1e-6; a += half, k++) add(a, Math.min(half * 2, segEnd - a), [seq[k % seq.length]], k === 0 ? 0.5 : 0.4);
      } else if (style === 'alberti') {
        const seq = [upper[0], upper[upper.length - 1], upper[1] ?? upper[0], upper[upper.length - 1]];
        let k = 0;
        if (bass) add(t, segEnd - t, [bassM], 0.45);
        for (let a = t; a < segEnd - 1e-6; a += half, k++) add(a, Math.min(half, segEnd - a), [seq[k % 4]], 0.38);
      } else if (style === 'ballad') {
        let k = 0;
        for (let a = t; a < segEnd - 1e-6; a += half, k++) add(a, Math.min(k === 0 ? beat * 2 : half, segEnd - a), k === 0 ? B : (k % 2 ? upper : [upper[0]]), k === 0 ? 0.52 : 0.38);
      }
      t = segEnd;
    }
  });
  for (const evs of byM) evs.sort((a, b) => a.off - b.off);
  return byM;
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
    const b = rootSpell(ch.b, fifths);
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
  if (!/^[A-Ha-h](is|es|s|#|♯|b|♭)?(m|min|moll|-|maj7|j7|Δ7?|M7|7|6|9|m7|m6|dim7?|°7?|o7?|ø7?|m7b5|aug|\+|sus[24]?|add9)?(\/[A-Ha-h](is|es|s|#|♯|b|♭)?)?$/.test(s)) return null;
  return parseChord(s, naming);
}
export { chordLabel };
