// Smart note-entry hints for the score editor: tones a chord still lacks, the likely next note
// (motif memory, step motion, leading tone, harmony), the likely next chord (functional
// harmony, voice-led) and what still fits into the measure.
import { layout, evLen, KINDS, chordLabel, decompose, DUR, CLEF_HOME, keyAlter, STEP_PC, STEPS } from './editor.js';

const TEMPL = ['maj', 'min', 'dim', 'dom7', 'maj7', 'min7', 'hdim', 'aug', 'sus4'];
const ROLE = { 0: 'Grundton', 3: 'Terz', 4: 'Terz', 5: 'Quarte', 6: 'Quinte', 7: 'Quinte', 8: 'Quinte', 9: 'Sexte', 10: 'Septime', 11: 'Septime' };
const ROLE_PRIO = { Terz: 0, Grundton: 1, Septime: 2, Quinte: 3, Quarte: 3, Sexte: 4 };

const tonicOf = (fifths, minor) => (((fifths * 7) % 12) + 12 + (minor ? 9 : 0)) % 12;
// scale pitch classes of the key (minor: harmonic – raised 7th included)
function scalePcs(fifths, minor) {
  const ka = keyAlter(fifths);
  const s = new Set(STEPS.map((st) => (STEP_PC[st] + ka[st] + 12) % 12));
  if (minor) s.add((tonicOf(fifths, true) + 11) % 12);
  return s;
}

// pitch classes sounding at time t in all staves (and the bass note)
function soundingAt(L, sc, ed, t) {
  const pcs = new Set();
  let bass = null;
  L.staves.forEach((_, gi) => [0, 1].forEach((v) => {
    const pc = (L.pv ? L.pv[v || 0] : v ? L.pieces2 : L.pieces)[gi];
    if (!pc) return;
    const list = ed.list(gi, v);
    for (const q of pc) {
      if (q.len && q.t <= t && t < q.t + q.len) {
        const e = list[q.ei];
        if (e && !e.rest) e.n.forEach((n) => { pcs.add(n.m % 12); if (bass == null || n.m < bass) bass = n.m; });
      }
    }
  }));
  return { pcs, bass };
}

// the chord that best explains the pitch classes (all of them must belong to it)
export function guessChord(pcs, bassPc, fifths, minor, symbol = null) {
  if (symbol && KINDS[symbol.k]) return { r: symbol.r, k: symbol.k, from: 'symbol' };
  if (pcs.size < 2) return null;
  const scale = scalePcs(fifths, minor);
  let best = null;
  for (let r = 0; r < 12; r++) for (const k of TEMPL) {
    const cp = new Set(KINDS[k].iv.map((i) => (r + i) % 12));
    if ([...pcs].some((p) => !cp.has(p))) continue;
    let s = pcs.size * 2 - (cp.size - pcs.size) * 0.6;
    if ([...cp].every((p) => scale.has(p))) s += 1.6;
    if (bassPc === r) s += 1.2;
    if (cp.size === 3) s += 0.5;
    if (k === 'aug' || k === 'sus4') s -= 1;
    if (!best || s > best.score) best = { r, k, score: s }; // (not .s: that is the spelling hint of a chord)
  }
  return best && { r: best.r, k: best.k };
}

// chord tones a chord still lacks, placed inside / right above the chord
function missingTones(e, ch, naming, fifths, sounding = null) {
  if (!ch || !e || e.rest) return [];
  const have = new Set([...e.n.map((n) => n.m % 12), ...(sounding || [])]);
  const lo = Math.min(...e.n.map((n) => n.m)), hi = Math.max(...e.n.map((n) => n.m));
  const out = [];
  for (const iv of KINDS[ch.k].iv) {
    const pc = (ch.r + iv) % 12;
    if (have.has(pc)) continue;
    const role = ROLE[iv % 12] || 'Ton';
    // inside the chord if there is a gap for it, otherwise just above the top
    let m = null;
    for (let x = lo + 1; x < hi; x++) if (x % 12 === pc) { m = x; break; }
    if (m == null) { m = hi + 1; while (m % 12 !== pc) m++; }
    out.push({ m, role, label: '+' + pcLabel(pc, naming, fifths), prio: ROLE_PRIO[role] ?? 5 });
  }
  return out.sort((a, b) => a.prio - b.prio);
}

function pcLabel(pc, naming, fifths) {
  const sharp = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  const flat = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
  let n = (fifths < 0 ? flat : sharp)[pc];
  if (naming === 'de') n = n === 'B' ? 'H' : n === 'B♭' ? 'B' : n.replace('♯', 'is').replace(/^([A-G])♭$/, (_, a) => (a === 'E' ? 'Es' : a === 'A' ? 'As' : a + 'es'));
  return n;
}

// melody line of a staff/voice up to index ei: [{m, d, dots, i}]
function melodyUpTo(list, ei) {
  const out = [];
  for (let i = 0; i <= ei && i < list.length; i++) {
    const e = list[i];
    if (e.rest || e.gr || !e.n.length) continue;
    out.push({ m: Math.max(...e.n.map((n) => n.m)), d: e.d, dots: e.dots || 0, i });
  }
  return out;
}

// the likely next notes after the selection
function nextNotes(ed, L, sc, ctx) {
  const { list, ei, fifths, minor, tonic, harm } = ctx;
  const mel = melodyUpTo(list, ei);
  if (!mel.length) return [];
  const P = mel[mel.length - 1].m;
  const scale = scalePcs(fifths, minor);
  const ivs = mel.slice(1).map((x, i) => x.m - mel[i].m);
  const last = ivs[ivs.length - 1] || 0, prev = ivs[ivs.length - 2] || 0;
  const home = CLEF_HOME[ed.clefAt(ed.staff, Math.max(0, ei))] || 67;
  const cand = new Map();
  const add = (m, s, why, dur) => {
    if (m < 21 || m > 108) return;
    const c = cand.get(m) || { m, s: 0, why: [], dur: null };
    c.s += s; if (why && !c.why.includes(why)) c.why.push(why);
    if (dur && !c.dur) c.dur = dur;
    cand.set(m, c);
  };
  for (let m = P - 12; m <= P + 12; m++) {
    const inScale = scale.has(m % 12);
    const inHarm = harm && harm.has(m % 12);
    if (!inScale && !inHarm) continue;
    const d = Math.abs(m - P);
    let s = d === 0 ? 0.5 : d <= 2 ? 2 : d <= 4 ? 1 : d <= 7 ? 0.45 : d === 12 ? 0.2 : -0.6;
    if (inHarm) s += 1.2;
    // after a leap: step back the other way
    if (Math.abs(last) >= 5 && d > 0 && d <= 2 && Math.sign(m - P) === -Math.sign(last)) s += 1.5;
    // a scale run keeps going
    if (Math.abs(last) <= 2 && Math.abs(prev) <= 2 && last && Math.sign(last) === Math.sign(prev) && d > 0 && d <= 2 && Math.sign(m - P) === Math.sign(last)) s += 0.8;
    // leading tone goes home
    if (P % 12 === (tonic + 11) % 12 && m === P + 1) s += 2;
    // stay in a comfortable range for this staff
    s -= Math.max(0, Math.abs(m - home) - 12) * 0.15;
    if (s > 0) add(m, s, inHarm ? 'Akkordton' : d <= 2 && d ? 'Schritt' : null);
  }
  // motif memory: the last intervals appeared before – what followed then?
  for (const n of [3, 2]) {
    if (ivs.length < n + 1) continue;
    const pat = ivs.slice(-n).join(',');
    for (let i = 0; i + n < ivs.length; i++) {
      if (ivs.slice(i, i + n).join(',') !== pat) continue;
      const nx = mel[i + n + 1];
      if (!nx) continue;
      const m = P + ivs[i + n];
      add(m, n === 3 ? 3.2 : 2.4, 'wie vorher', { d: nx.d, dots: nx.dots });
    }
  }
  return [...cand.values()].sort((a, b) => b.s - a.s).slice(0, 3);
}

// functional progressions (degree → likely next degrees)
const NEXT_MAJ = { 0: [5, 7, 9], 2: [7, 11, 5], 4: [9, 5], 5: [7, 0, 2], 7: [0, 9, 5], 9: [2, 5, 7], 11: [0] };
const NEXT_MIN = { 0: [5, 7, 8], 2: [7], 3: [8, 5], 5: [7, 0, 2], 7: [0, 8], 8: [5, 2, 7], 10: [3, 0] };
const DEG_MAJ = { 0: ['I', 'maj'], 2: ['ii', 'min'], 4: ['iii', 'min'], 5: ['IV', 'maj'], 7: ['V', 'maj'], 9: ['vi', 'min'], 11: ['vii°', 'dim'] };
const DEG_MIN = { 0: ['i', 'min'], 2: ['ii°', 'dim'], 3: ['III', 'maj'], 5: ['iv', 'min'], 7: ['V', 'maj'], 8: ['VI', 'maj'], 10: ['VII', 'maj'] };

// voice leading: every voice to the nearest tone of the new chord, bass to the root, all tones present
function voiceLead(cur, r, k) {
  const pcs = KINDS[k].iv.slice(0, 3).map((i) => (r + i) % 12);
  const near = (m, pc) => { let best = null; for (let x = m - 6; x <= m + 6; x++) if (x % 12 === pc && (best == null || Math.abs(x - m) < Math.abs(best - m))) best = x; return best; };
  const sorted = [...cur].sort((a, b) => a - b);
  const out = sorted.map((m, i) => (i === 0 && sorted.length > 2 ? near(m, r) : near(m, pcs.reduce((b, pc) => (Math.abs(near(m, pc) - m) < Math.abs(near(m, b) - m) ? pc : b), pcs[0]))));
  for (const pc of pcs) {
    if (out.some((m) => m % 12 === pc)) continue;
    // replace an upper voice whose tone is doubled
    const cnt = (p) => out.filter((m) => m % 12 === p).length;
    let j = -1;
    for (let i = out.length - 1; i >= 1; i--) if (cnt(out[i] % 12) > 1) { j = i; break; }
    if (j < 0) j = out.length - 1;
    out[j] = near(sorted[j], pc);
  }
  return [...new Set(out)].sort((a, b) => a - b);
}

function nextChords(cur, ch, ctx, naming) {
  const { fifths, minor, tonic } = ctx;
  const deg = (ch.r - tonic + 12) % 12;
  const table = minor ? NEXT_MIN : NEXT_MAJ, DEG = minor ? DEG_MIN : DEG_MAJ;
  const next = table[deg] || [0, 7, 5].filter((x) => x !== deg);
  return next.slice(0, 3).map((d) => {
    const [name, k] = DEG[d];
    const r = (tonic + d) % 12;
    const ms = voiceLead(cur, r, k);
    return { ms, label: chordLabel({ r, k }, fifths, naming), deg: name };
  });
}

// everything for the hint bar at the editor's current position
export function computeHints(ed, naming = 'de') {
  const sc = ed.sc;
  if (!sc || ed.pre && ed.pre.ev.length) return null;
  const L = layout(sc);
  const list = ed.ev;
  const ei = ed.sel;
  const e = ed.selEv();
  const fifths = ed.fifthsHere() ?? sc.fifths ?? 0;
  const minor = sc.mode === 'minor';
  const tonic = tonicOf(fifths, minor);
  const ctx = { list, ei, fifths, minor, tonic };
  const out = { missing: [], next: [], chords: [], fill: null };
  // time where the selected event starts and where the next one would start
  const tSel = ei > 0 ? ed.timeOf(ed.staff, ei - 1, ed.voice) : 0;
  const tNext = ei >= 0 ? ed.timeOf(ed.staff, ei, ed.voice) : 0;
  // chord symbol in force (this staff)
  let sym = null;
  for (let i = Math.max(0, ei); i >= 0; i--) if (list[i] && list[i].ch) { sym = list[i].ch; break; }
  // 1) what the chord at the selection lacks
  if (e && !e.rest && !e.gr) {
    const snd = soundingAt(L, sc, ed, tSel);
    e.n.forEach((n) => snd.pcs.add(n.m % 12));
    const ch = guessChord(snd.pcs, snd.bass != null ? snd.bass % 12 : null, fifths, minor, e.ch || null);
    if (ch && (e.n.length >= 2 || e.ch || snd.pcs.size >= 2)) {
      out.chord = { ...ch, label: chordLabel(ch, fifths, naming) };
      // only offer tones for the selected event itself when it is a chord (or the harmony is clear)
      if (e.n.length >= 2 || e.ch) out.missing = missingTones(e, ch, naming, fifths, snd.pcs).slice(0, 3);
    }
    // 3) next chord after a chord of three or more tones
    if (e.n.length >= 3 && ch) out.chords = nextChords(e.n.map((n) => n.m), ch, ctx, naming);
  }
  // harmony at the next position: other staves / chord symbol
  const nx = soundingAt(L, sc, ed, tNext);
  const symNext = sym && KINDS[sym.k] ? new Set(KINDS[sym.k].iv.map((i) => (sym.r + i) % 12)) : null;
  ctx.harm = nx.pcs.size >= 2 ? nx.pcs : symNext;
  // 2) next note (melody) – not after a full chord (the chord row covers that)
  if (!(e && !e.rest && e.n.length >= 3)) {
    out.next = nextNotes(ed, L, sc, ctx).map((c) => ({ ms: [c.m], label: ed.hooks.noteName ? ed.hooks.noteName(c.m) : String(c.m), why: c.why[0] || '', dur: c.dur }));
  }
  // 4) room left in the measure of the insertion point
  const at = e && e.rest && ed.selByUser ? ei : ei + 1;
  const fit = ed.roomAt(at, 0);
  if (fit && at < list.length && fit.avail > 0) {
    const ps = decompose(fit.avail);
    out.fill = { m: fit.m, no: fit.L.pickup ? fit.m : fit.m + 1, avail: fit.avail, parts: ps.map((p) => ({ d: p.d, dots: p.dots, name: (p.dots ? 'punkt. ' : '') + (DUR[p.d] ? DUR[p.d].name : p.d) })) };
    // suggested durations must fit: drop next-note rhythm memories that do not
    out.next.forEach((x) => { if (x.dur && evLen({ d: x.dur.d, dots: x.dur.dots, n: [] }) > fit.avail) x.dur = null; });
  } else if (fit && at < list.length && fit.avail === 0) out.full = { no: fit.L.pickup ? fit.m : fit.m + 1 };
  return out;
}
