// Cantoro composition assistant: chord symbols, automatic harmonisation, chord suggestions,
// accompaniment patterns, second voice, melody continuation and a part-writing check.
import { DIV, DUR, STEPS, STEP_PC, keyAlter, evLen, decompose, spell, layout, KINDS, rootSpell, stepName, chordLabel, diatonicShift } from './editor.js';
export { KINDS, rootSpell, stepName, chordLabel, diatonicShift };

// ---------- chord symbols ----------
const SUFFIX = [
  [/^(maj7|j7|Δ7?|M7|ma7)$/, 'maj7'], [/^(m7b5|ø7?|-7b5|min7b5)$/, 'hdim'], [/^(dim7|°7|o7)$/, 'dim7'], [/^(dim|°|o)$/, 'dim'],
  [/^(m7|-7|min7|mi7)$/, 'min7'], [/^(m6|-6|min6)$/, 'min6'], [/^(m|-|min|mi|moll)$/, 'min'], [/^(aug|\+|\+5)$/, 'aug'],
  [/^(sus4?|4)$/, 'sus4'], [/^sus2$/, 'sus2'], [/^6$/, 'six'], [/^9$/, 'dom9'], [/^add9$/, 'add9'], [/^7$/, 'dom7'], [/^(|dur|maj)$/, 'maj'],
];

function parseRoot(s, naming) {
  const m = /^([A-Ha-h])(is|es|s|#|♯|b|♭)?/.exec(s);
  if (!m) return null;
  let L = m[1].toUpperCase(), alt = 0;
  const acc = m[2] || '';
  if (/^(is|#|♯)$/.test(acc)) alt = 1;
  else if (/^(es|s|b|♭)$/.test(acc)) alt = -1;
  if (L === 'H') L = 'B';
  else if (L === 'B' && naming === 'de' && !acc) alt = -1;
  // "Bb" / "Bes" in German naming still mean B-flat
  if (m[1].toUpperCase() === 'B' && naming === 'de' && alt === -1) L = 'B';
  return { pc: (STEP_PC[L] + alt + 12) % 12, alt, len: m[0].length, lower: m[1] === m[1].toLowerCase() };
}
// "Am7", "F#/C#", "Es", "fis" (German lower case = minor), "H7", "Bb" ...
export function parseChord(str, naming = 'de') {
  const s = String(str || '').trim().replace(/\s+/g, '');
  if (!s) return null;
  const [main, bassTxt] = s.split('/');
  const r = parseRoot(main, naming);
  if (!r) return null;
  let rest = main.slice(r.len);
  let kind = null;
  for (const [re, k] of SUFFIX) if (re.test(rest)) { kind = k; break; }
  if (!kind) {
    // tolerant: leading minor marker + known extension
    if (/^m/.test(rest) && !/^maj/.test(rest)) kind = /7/.test(rest) ? 'min7' : 'min';
    else kind = /maj7|Δ/.test(rest) ? 'maj7' : /7/.test(rest) ? 'dom7' : 'maj';
  }
  if (r.lower && kind === 'maj' && naming === 'de') kind = 'min';
  const ch = { r: r.pc, k: kind };
  if (r.alt) ch.s = r.alt;
  if (bassTxt) { const b = parseRoot(bassTxt, naming); if (b) { ch.b = b.pc; if (b.alt) ch.bs = b.alt; } }
  return ch;
}
export function chordPcs(ch) { return new Set(KINDS[ch.k].iv.map((i) => (ch.r + i) % 12)); }
const sameChord = (a, b) => a && b && a.r === b.r && a.k === b.k && (a.b ?? null) === (b.b ?? null);

// ---------- timeline helpers ----------
export function timeline(staff) {
  const out = [];
  let t = 0;
  staff.ev.forEach((e, ei) => { const len = evLen(e); out.push({ t, len, e, ei }); t += len; });
  return out;
}
const measLenOf = (sc) => Math.round((sc.beats * 4 * DIV) / sc.beatType);
const tonicPc = (sc) => (((sc.fifths * 7) % 12) + 12 + (sc.mode === 'minor' ? 9 : 0)) % 12;
export function keyInfo(sc) { return { tonic: tonicPc(sc), minor: sc.mode === 'minor' }; }

const scaleIndex = (m, fifths) => { const sp = spell(m, fifths, 0); return sp.oct * 7 + STEPS.indexOf(sp.step); };

// ---------- harmonisation ----------
// candidate chords with function (T/S/D) and a prior
function candidates(sc) {
  const T = tonicPc(sc);
  const at = (d) => (T + d) % 12;
  if (sc.mode === 'minor') {
    return [
      { r: at(0), k: 'min', f: 'T', deg: 'i', prior: 0.35 }, { r: at(5), k: 'min', f: 'S', deg: 'iv', prior: 0.2 },
      { r: at(7), k: 'maj', f: 'D', deg: 'V', prior: 0.2 }, { r: at(7), k: 'dom7', f: 'D', deg: 'V7', prior: 0.1 },
      { r: at(8), k: 'maj', f: 'T', deg: 'VI', prior: 0.1 }, { r: at(3), k: 'maj', f: 'T', deg: 'III', prior: 0.0 },
      { r: at(10), k: 'maj', f: 'D', deg: 'VII', prior: -0.05 }, { r: at(2), k: 'dim', f: 'S', deg: 'ii°', prior: -0.3 },
      { r: at(5), k: 'min6', f: 'S', deg: 'iv6', prior: -0.4 }, { r: at(0), k: 'maj', f: 'D', deg: 'V/iv', prior: -0.5 },
    ];
  }
  return [
    { r: at(0), k: 'maj', f: 'T', deg: 'I', prior: 0.35 }, { r: at(5), k: 'maj', f: 'S', deg: 'IV', prior: 0.22 },
    { r: at(7), k: 'maj', f: 'D', deg: 'V', prior: 0.22 }, { r: at(7), k: 'dom7', f: 'D', deg: 'V7', prior: 0.1 },
    { r: at(9), k: 'min', f: 'T', deg: 'vi', prior: 0.1 }, { r: at(2), k: 'min', f: 'S', deg: 'ii', prior: 0.08 },
    { r: at(4), k: 'min', f: 'T', deg: 'iii', prior: -0.2 }, { r: at(11), k: 'dim', f: 'D', deg: 'vii°', prior: -0.45 },
    { r: at(2), k: 'dom7', f: 'D', deg: 'V/V', prior: -0.6 }, { r: at(4), k: 'dom7', f: 'D', deg: 'V/vi', prior: -0.8 },
    { r: at(2), k: 'min7', f: 'S', deg: 'ii7', prior: -0.6 }, { r: at(0), k: 'maj7', f: 'T', deg: 'Imaj7', prior: -0.7 },
  ];
}
function transition(a, b) {
  if (!a) return b.f === 'T' && /^(I|i)$/.test(b.deg) ? 0.6 : 0;
  if (sameChord(a, b)) return 0.05;
  if (/^V/.test(a.deg) && a.deg.includes('/')) {
    // secondary dominant must resolve a fifth down
    return (a.r + 5) % 12 === b.r ? 1.2 : -1.2;
  }
  const key = a.f + b.f;
  let s = { TS: 0.8, TD: 0.6, TT: 0.25, SD: 1.0, ST: 0.35, SS: 0.3, DT: 1.0, DS: -0.8, DD: 0.2 }[key];
  if (a.f === 'D' && /^(I|i)$/.test(b.deg)) s += 0.5;
  if (/^V/.test(a.deg) && /^(vi|VI)$/.test(b.deg)) s += 0.1;
  return s;
}
// melody weights per segment
function segments(sc, gi, per) {
  const ml = measLenOf(sc);
  const tl = timeline(sc.parts.flatMap((p) => p.staves)[gi]);
  const end = tl.length ? tl[tl.length - 1].t + tl[tl.length - 1].len : 0;
  let segLen = ml;
  if (per === 'half') segLen = sc.beats % 2 === 0 && sc.beats >= 4 ? ml / 2 : sc.beats === 6 && sc.beatType === 8 ? ml / 2 : ml;
  if (per === 'beat') segLen = ml / (sc.beatType === 8 && sc.beats % 3 === 0 ? sc.beats / 3 : sc.beats);
  const nSeg = Math.max(1, Math.ceil(end / segLen));
  const beat = ml / sc.beats;
  const segs = [];
  for (let i = 0; i < nSeg; i++) {
    const t0 = i * segLen, t1 = t0 + segLen;
    const w = new Array(12).fill(0);
    let first = null, low = null;
    for (const n of tl) {
      if (n.e.rest || n.t >= t1 || n.t + n.len <= t0) continue;
      const ov = Math.min(t1, n.t + n.len) - Math.max(t0, n.t);
      const acc = n.t === t0 ? 1.6 : n.t % beat === 0 ? 1.15 : 0.75;
      for (const nt of n.e.n) { w[nt.m % 12] += ov * acc; if (low == null || nt.m < low) low = nt.m; }
      if (first == null && n.t >= t0) first = n.e.n[n.e.n.length - 1].m;
    }
    segs.push({ t: t0, len: Math.min(segLen, Math.max(1, end - t0)), w, first, low });
  }
  return segs;
}
function emission(seg, c) {
  const tot = seg.w.reduce((a, b) => a + b, 0);
  if (!tot) return 0;
  const pcs = chordPcs(c);
  let s = 0;
  seg.w.forEach((v, pc) => { if (v) s += pcs.has(pc) ? v : -0.85 * v; });
  s /= tot;
  if (seg.first != null && pcs.has(seg.first % 12)) s += 0.15;
  if (seg.first != null && seg.first % 12 === c.r) s += 0.05;
  return s;
}
export function harmonize(sc, gi, per = 'measure') {
  const segs = segments(sc, gi, per);
  const C = candidates(sc);
  const n = segs.length;
  if (!n) return [];
  // Viterbi
  const score = [], back = [];
  for (let i = 0; i < n; i++) {
    score.push([]); back.push([]);
    C.forEach((c, j) => {
      let e = 2.2 * emission(segs[i], c) + c.prior;
      if (i === n - 1) e += /^(I|i)$/.test(c.deg) ? 2.0 : c.f === 'D' ? -0.8 : -0.3;
      if (i === n - 2 && n > 2) e += c.f === 'D' ? 0.35 : 0;
      if (i === 0) { score[i][j] = e + transition(null, c); back[i][j] = -1; return; }
      let best = -Infinity, bk = 0;
      C.forEach((p, k) => {
        const empty = !segs[i].w.some((v) => v);
        const v = score[i - 1][k] + transition(p, c) + (empty && sameChord(p, c) ? 0.6 : 0);
        if (v > best) { best = v; bk = k; }
      });
      score[i][j] = best + e; back[i][j] = bk;
    });
  }
  let j = score[n - 1].indexOf(Math.max(...score[n - 1]));
  const path = [];
  for (let i = n - 1; i >= 0; i--) { path.unshift(C[j]); j = back[i][j]; }
  return segs.map((s, i) => ({ t: s.t, len: s.len, ch: { r: path[i].r, k: path[i].k }, deg: path[i].deg }));
}
// put chord symbols on the events that start each segment (repeated chords are not repeated)
export function applyChords(staff, segs) {
  staff.ev.forEach((e) => { delete e.ch; });
  const tl = timeline(staff);
  let prev = null;
  let n = 0;
  for (const s of segs) {
    if (sameChord(prev, s.ch)) continue;
    const hit = tl.find((x) => x.t >= s.t && x.t < s.t + s.len) || tl.find((x) => x.t <= s.t && x.t + x.len > s.t);
    if (!hit || hit.e.ch) continue;
    hit.e.ch = { ...s.ch };
    prev = s.ch; n++;
  }
  return n;
}
// chord symbols of a staff as time segments
export function chordsOf(sc, gi) {
  const staff = sc.parts.flatMap((p) => p.staves)[gi];
  const tl = timeline(staff);
  const end = tl.length ? tl[tl.length - 1].t + tl[tl.length - 1].len : 0;
  const ml = measLenOf(sc);
  const total = Math.ceil(end / ml) * ml;
  const out = [];
  tl.forEach((x) => { if (x.e.ch) out.push({ t: x.t, ch: x.e.ch }); });
  out.forEach((c, i) => { c.len = (i + 1 < out.length ? out[i + 1].t : total) - c.t; });
  return out.filter((c) => c.len > 0);
}
// ranked chord suggestions for the event at ei
export function suggestChords(sc, gi, ei, naming = 'de') {
  const staves = sc.parts.flatMap((p) => p.staves);
  const tl = timeline(staves[gi]);
  const x = tl[ei];
  if (!x) return [];
  const ml = measLenOf(sc);
  const next = tl.find((y) => y.t > x.t && y.e.ch);
  const t1 = Math.min(next ? next.t : Infinity, (Math.floor(x.t / ml) + 1) * ml, x.t + ml);
  const w = new Array(12).fill(0);
  let first = null;
  for (const n of tl) {
    if (n.e.rest || n.t >= t1 || n.t + n.len <= x.t) continue;
    const ov = Math.min(t1, n.t + n.len) - Math.max(x.t, n.t);
    for (const nt of n.e.n) w[nt.m % 12] += ov * (n.t === x.t ? 1.6 : 1);
    if (first == null) first = n.e.n[n.e.n.length - 1].m;
  }
  const prevX = [...tl.slice(0, ei)].reverse().find((y) => y.e.ch);
  const C = candidates(sc);
  const prevC = prevX ? C.find((c) => sameChord(c, prevX.e.ch)) || { ...prevX.e.ch, f: 'T', deg: '?' } : null;
  const seg = { w, first };
  const nextC = next ? C.find((c) => sameChord(c, next.e.ch)) : null;
  return C.map((c) => {
    let s = 2.2 * emission(seg, c) + c.prior + transition(prevC, c) * 0.8;
    if (nextC) s += transition(c, nextC) * 0.6;
    return { ch: { r: c.r, k: c.k }, deg: c.deg, score: s, label: chordLabel(c, sc.fifths, naming) };
  }).sort((a, b) => b.score - a.score).slice(0, 6);
}

// ---------- events from timed notes ----------
// notes: [{a, b, ms}] sorted, non-overlapping; fills gaps with rests; ties across splits
export function timedToEvents(notes, from = 0) {
  const ev = [];
  let t = from;
  const push = (len, ms) => {
    decompose(len).forEach((p, i, arr) => ev.push({ d: p.d, dots: p.dots, rest: !ms, n: ms ? ms.map((m) => ({ m, p: 0 })) : [], ...(ms && i < arr.length - 1 ? { tie: true } : {}) }));
  };
  for (const n of notes) {
    if (n.a > t) push(n.a - t, null);
    if (n.b > n.a) push(n.b - n.a, n.ms);
    t = Math.max(t, n.b);
  }
  return ev;
}

// ---------- accompaniment ----------
function voicing(ch, prev, lo, hi) {
  const pcs = [...chordPcs(ch)].slice(0, 4);
  const three = KINDS[ch.k].iv.length >= 4 ? [ch.r, (ch.r + KINDS[ch.k].iv[1]) % 12, (ch.r + KINDS[ch.k].iv[3]) % 12] : pcs;
  const opts = [];
  for (let inv = 0; inv < three.length; inv++) {
    const order = three.slice(inv).concat(three.slice(0, inv));
    for (let base = lo; base < lo + 12; base++) {
      if (base % 12 !== order[0]) continue;
      const v = [base];
      for (let i = 1; i < order.length; i++) { let m = v[i - 1] + 1; while (m % 12 !== order[i]) m++; v.push(m); }
      if (v[v.length - 1] <= hi) opts.push(v);
    }
  }
  if (!opts.length) return three.map((pc) => lo + ((pc - lo) % 12 + 12) % 12).sort((a, b) => a - b);
  const ref = prev || [(lo + hi) / 2 - 4, (lo + hi) / 2, (lo + hi) / 2 + 4];
  const cost = (v) => v.reduce((a, m, i) => a + Math.abs(m - (ref[i] ?? ref[ref.length - 1])), 0);
  return opts.sort((a, b) => cost(a) - cost(b))[0];
}
const bassOf = (ch, lo = 36) => lo + (((ch.b ?? ch.r) - lo) % 12 + 12) % 12;
export function chordTones(ch) { return [bassOf(ch, 40), ...voicing(ch, null, 55, 70)]; }

export const PATTERNS = {
  block: 'Akkorde (gehalten)',
  pulse: 'Akkorde auf jedem Schlag',
  oompah: 'Bass + Akkord (Walzer/Marsch)',
  alberti: 'Alberti-Bass (Achtel)',
  arpeggio: 'Arpeggio (Achtel)',
  ballad: 'Ballade (Bass + Achtel-Akkord)',
};
export function accompany(sc, chords, pattern = 'oompah', clef = 'F') {
  const ml = measLenOf(sc);
  const beat = sc.beatType === 8 && sc.beats % 3 === 0 ? (DIV * 3) / 2 : (DIV * 4) / sc.beatType;
  const eighth = DIV / 2;
  const [lo, hi] = clef === 'F' ? [48, 62] : [55, 70];
  const bLo = clef === 'F' ? 36 : 48;
  const notes = [];
  let prev = null;
  const add = (a, b, ms) => { if (b > a) notes.push({ a, b, ms: [...new Set(ms)].sort((x, y) => x - y) }); };
  for (const c of chords) {
    const v = voicing(c.ch, prev, lo, hi);
    prev = v;
    const bass = bassOf(c.ch, bLo);
    const t0 = c.t, t1 = c.t + c.len;
    if (pattern === 'block') { add(t0, t1, [bass, ...v]); continue; }
    if (pattern === 'pulse') { for (let t = t0; t < t1; t += beat) add(t, Math.min(t1, t + beat), [bass, ...v]); continue; }
    if (pattern === 'oompah') {
      for (let t = t0; t < t1; t += beat) {
        const inBar = (t % ml) / beat;
        const isDown = inBar === 0 || (sc.beats === 4 && inBar === 2 && t !== t0);
        if (isDown) add(t, Math.min(t1, t + beat), [inBar === 2 && sc.beats === 4 ? bass + 7 - (bass + 7 > bLo + 14 ? 12 : 0) : bass]);
        else add(t, Math.min(t1, t + beat), v);
      }
      continue;
    }
    if (pattern === 'alberti') {
      const seq = [v[0], v[v.length - 1], v[1], v[v.length - 1]];
      let k = 0;
      for (let t = t0; t < t1; t += eighth, k++) add(t, Math.min(t1, t + eighth), [k === 0 ? bass : seq[k % 4]]);
      continue;
    }
    if (pattern === 'arpeggio') {
      const up = [bass, bass + 7, bass + 12, v.find((m) => m > bass + 12 && (m - bass) % 12 !== 0) || bass + 16];
      const seq = [...up, up[2], up[1]];
      let k = 0;
      for (let t = t0; t < t1; t += eighth, k++) add(t, Math.min(t1, t + eighth), [seq[k % seq.length]]);
      continue;
    }
    if (pattern === 'ballad') {
      let k = 0;
      for (let t = t0; t < t1; t += eighth, k++) add(t, Math.min(t1, t + eighth), k === 0 ? [bass] : (k % 2 ? v : [v[0]]));
    }
  }
  return timedToEvents(notes, 0);
}

// ---------- second voice ----------
export function secondVoice(sc, gi, { interval = 3, dir = -1 } = {}) {
  const staves = sc.parts.flatMap((p) => p.staves);
  const staff = staves[gi];
  const chords = chordsOf(sc, gi);
  const want = (interval - 1) * dir;
  return timeline(staff).map((x) => {
    const e = JSON.parse(JSON.stringify(x.e));
    delete e.lyr; delete e.ch; delete e.dyn;
    if (e.rest) return e;
    const top = dir < 0 ? Math.max(...x.e.n.map((n) => n.m)) : Math.min(...x.e.n.map((n) => n.m));
    let m = diatonicShift(top, want, sc.fifths);
    const c = chords.find((cc) => x.t >= cc.t && x.t < cc.t + cc.len);
    if (c) {
      const pcs = chordPcs(c.ch);
      if (!pcs.has(((m % 12) + 12) % 12)) {
        // prefer a chord tone close to the wanted interval (third <-> sixth <-> fifth / fourth)
        const alts = [want, want - Math.sign(want), want + Math.sign(want), want - 2 * Math.sign(want)].map((s) => diatonicShift(top, s, sc.fifths));
        const hit = alts.find((a) => pcs.has(((a % 12) + 12) % 12) && Math.abs(a - top) >= 3);
        if (hit != null) m = hit;
      }
    }
    e.n = [{ m, p: 0 }];
    return e;
  });
}

// ---------- melody continuation ----------
function rng(seed) { let s = (seed * 9301 + 49297) % 233280 || 1; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
export function continuations(sc, gi, ei, seed = 1) {
  const staff = sc.parts.flatMap((p) => p.staves)[gi];
  const tl = timeline(staff).slice(0, ei + 1);
  const notes = tl.filter((x) => !x.e.rest);
  if (!notes.length) return [];
  const ml = measLenOf(sc);
  const endT = tl[tl.length - 1].t + tl[tl.length - 1].len;
  // motif: the events of the last (up to) one measure
  const motif = [];
  let acc = 0;
  for (let i = tl.length - 1; i >= 0 && acc < ml; i--) { motif.unshift(tl[i]); acc += tl[i].len; }
  // finish the current measure first, if it is incomplete
  const room = (ml - (endT % ml)) % ml;
  const target = room ? room : ml;
  const rhythm = [];
  let tt = 0;
  for (const x of motif) {
    if (tt >= target) break;
    const len = Math.min(x.len, target - tt);
    rhythm.push({ len, rest: x.e.rest, e: x.e });
    tt += len;
  }
  if (tt < target) rhythm.push({ len: target - tt, rest: false });
  const fifths = sc.fifths;
  const last = notes[notes.length - 1].e.n.slice(-1)[0].m;
  const pitches = notes.map((x) => x.e.n[x.e.n.length - 1].m);
  const lo = Math.min(...pitches) - 2, hi = Math.max(...pitches) + 2;
  const clamp = (m) => { while (m > hi + 2) m -= 12; while (m < lo - 2) m += 12; return m; };
  const motifP = motif.filter((x) => !x.e.rest).map((x) => x.e.n[x.e.n.length - 1].m);
  const steps = motifP.map((m) => scaleIndex(m, fifths));
  const R = rng(seed);
  // diatonic interval Markov model from the whole melody
  const ints = [];
  for (let i = 1; i < pitches.length; i++) ints.push(scaleIndex(pitches[i], fifths) - scaleIndex(pitches[i - 1], fifths));
  const pick = (prevInt) => {
    const pool = [];
    for (let i = 1; i < ints.length; i++) if (ints[i - 1] === prevInt) pool.push(ints[i]);
    const base = pool.length >= 2 && R() < 0.75 ? pool : ints.length && R() < 0.6 ? ints : [-1, 1, -1, 1, -2, 2, 0, 3, -3];
    return base[Math.floor(R() * base.length)];
  };
  const build = (ps, name, desc) => {
    let k = 0;
    const ev = rhythm.map((r) => {
      const d = decompose(r.len)[0];
      if (r.rest && k > 0) return { d: d.d, dots: d.dots, rest: true, n: [] };
      const m = ps[Math.min(k++, ps.length - 1)];
      return { d: d.d, dots: d.dots, rest: false, n: [{ m, p: 0 }] };
    });
    // durations that need more than one note value: split with ties
    const out = [];
    rhythm.forEach((r, i) => {
      const parts = decompose(r.len);
      parts.forEach((p, j) => out.push({ ...ev[i], d: p.d, dots: p.dots, n: ev[i].n.map((n) => ({ ...n })), ...(j < parts.length - 1 && !ev[i].rest ? { tie: true } : {}) }));
    });
    return { name, desc, ev: out };
  };
  const nNotes = rhythm.filter((r, i) => !r.rest || i === 0).length;
  const res = [];
  // 1. sequence a step lower / higher
  const seqDir = R() < 0.6 ? -1 : 1;
  if (motifP.length >= 2) {
    const ps = motifP.map((m) => clamp(diatonicShift(m, seqDir, fifths)));
    res.push(build(ps.length >= nNotes ? ps : ps.concat(Array(nNotes).fill(ps[ps.length - 1])), 'Sequenz', `Motiv eine Stufe ${seqDir < 0 ? 'tiefer' : 'höher'}`));
  }
  // 2. variation from the melody's own interval habits
  {
    const ps = [];
    let cur = last, pi = ints.length ? ints[ints.length - 1] : 0;
    for (let i = 0; i < nNotes; i++) {
      let st = pick(pi);
      let m = diatonicShift(cur, st, fifths);
      if (m > hi || m < lo) { st = -st; m = diatonicShift(cur, st, fifths); }
      ps.push(m); cur = m; pi = st;
    }
    res.push(build(ps, 'Variation', 'neue Töne im Rhythmus des Motivs'));
  }
  // 3. inversion of the motif
  if (motifP.length >= 2) {
    const s0 = scaleIndex(last, fifths);
    const ps = steps.map((s) => clamp(diatonicShift(last, -(s - steps[0]), fifths)));
    void s0;
    res.push(build(ps.length >= nNotes ? ps : ps.concat(Array(nNotes).fill(ps[ps.length - 1])), 'Umkehrung', 'Motiv gespiegelt'));
  }
  // 4. cadence: lead stepwise to the tonic, last note long
  {
    const T = tonicPc(sc);
    let tgt = last - ((last - T) % 12 + 12) % 12;
    if (last - tgt > 6) tgt += 12;
    const si = scaleIndex(last, fifths), ti = scaleIndex(tgt, fifths);
    const n = Math.max(1, Math.min(nNotes, 4));
    const ps = [];
    for (let i = 1; i <= n; i++) {
      const s = Math.round(si + ((ti - si) * i) / n);
      ps.push(diatonicShift(last, s - si, fifths));
    }
    ps[ps.length - 1] = tgt;
    // cadence rhythm: equal short values, then the rest of the measure on the tonic
    const unit = Math.min(DIV, target / (n + 1));
    const evs = [];
    let used = 0;
    ps.slice(0, -1).forEach((m) => { const d = decompose(unit)[0]; evs.push({ d: d.d, dots: d.dots, rest: false, n: [{ m, p: 0 }] }); used += unit; });
    decompose(target - used).forEach((p, j, arr) => evs.push({ d: p.d, dots: p.dots, rest: false, n: [{ m: tgt, p: 0 }], ...(j < arr.length - 1 ? { tie: true } : {}) }));
    res.push({ name: 'Schluss', desc: 'zur Tonika (Kadenz)', ev: evs });
  }
  // 5. answer: repeat the motif rhythm, start on a chord tone of the dominant
  if (motifP.length >= 2) {
    const T = tonicPc(sc);
    const dom = [(T + 7) % 12, (T + 11) % 12, (T + 2) % 12];
    let start = last;
    for (let d = 0; d < 7; d++) { const up = diatonicShift(last, d, fifths), dn = diatonicShift(last, -d, fifths); if (dom.includes(dn % 12)) { start = dn; break; } if (dom.includes(up % 12)) { start = up; break; } }
    const s0 = scaleIndex(start, fifths);
    const ps = steps.map((s) => clamp(diatonicShift(start, s - steps[0], fifths)));
    void s0;
    res.push(build(ps.length >= nNotes ? ps : ps.concat(Array(nNotes).fill(ps[ps.length - 1])), 'Antwort', 'Motiv auf der Dominante'));
  }
  return res;
}

// ---------- part-writing check ----------
const RANGES = { Sopran: [60, 79], Alt: [55, 74], Tenor: [48, 67], Bass: [40, 62] };
const role = (name) => /sopran|soprano/i.test(name) ? 'Sopran' : /\balt\b|alto/i.test(name) ? 'Alt' : /tenor/i.test(name) ? 'Tenor' : /\bbass\b|basso/i.test(name) ? 'Bass' : null;
export function check(sc) {
  const issues = [];
  const staves = [];
  sc.parts.forEach((p) => p.staves.forEach((s) => staves.push({ s, name: p.name, role: p.staves.length === 1 ? role(p.name) : null })));
  // ranges
  staves.forEach((x, gi) => {
    if (!x.role) return;
    const [lo, hi] = RANGES[x.role];
    x.s.ev.forEach((e, ei) => { if (e.rest) return; for (const n of e.n) { if (n.m < lo) issues.push({ gi, ei, type: 'range', msg: `${x.role}: zu tief` }); else if (n.m > hi) issues.push({ gi, ei, type: 'range', msg: `${x.role}: zu hoch` }); } });
  });
  // voices to compare
  const mono = (s) => s.ev.filter((e) => !e.rest).every((e) => e.n.length === 1);
  let voices = staves.map((x, gi) => ({ ...x, gi })).filter((x) => x.role);
  if (voices.length < 2) voices = staves.map((x, gi) => ({ ...x, gi })).filter((x) => x.s.ev.some((e) => !e.rest) && mono(x.s));
  if (voices.length < 2) {
    // one staff with two-note chords (e.g. melody in thirds): compare upper and lower notes
    const two = staves.map((x, gi) => ({ ...x, gi })).find((x) => x.s.ev.some((e) => !e.rest && e.n.length === 2));
    if (two) {
      const mk = (pick) => timeline(two.s).map((y) => ({ t: y.t, len: y.len, m: y.e.rest ? null : pick(y.e.n.map((n) => n.m)), ei: y.ei, tied: false }));
      voices = [{ gi: two.gi, line: mk((a) => Math.max(...a)), name: 'oben' }, { gi: two.gi, line: mk((a) => Math.min(...a)), name: 'unten' }];
    }
  }
  const lines = voices.map((v) => ({ gi: v.gi, role: v.role, line: v.line || timeline(v.s).map((y, i, arr) => ({ t: y.t, len: y.len, m: y.e.rest ? null : Math.max(...y.e.n.map((n) => n.m)), ei: y.ei, tied: i > 0 && arr[i - 1].e.tie })) }));
  const at = (line, t) => line.find((y) => t >= y.t && t < y.t + y.len) || null;
  const times = [...new Set(lines.flatMap((l) => l.line.filter((y) => y.m != null && !y.tied).map((y) => y.t)))].sort((a, b) => a - b);
  const seen = new Set();
  for (let a = 0; a < lines.length; a++) for (let b = a + 1; b < lines.length; b++) {
    const A = lines[a], B = lines[b];
    for (let i = 1; i < times.length; i++) {
      const t1 = times[i - 1], t2 = times[i];
      const a1 = at(A.line, t1), a2 = at(A.line, t2), b1 = at(B.line, t1), b2 = at(B.line, t2);
      if (!a1 || !a2 || !b1 || !b2 || [a1.m, a2.m, b1.m, b2.m].some((m) => m == null)) continue;
      if (a1.m === a2.m || b1.m === b2.m) continue;
      if (Math.sign(a2.m - a1.m) !== Math.sign(b2.m - b1.m)) continue;
      const i1 = Math.abs(a1.m - b1.m) % 12, i2 = Math.abs(a2.m - b2.m) % 12;
      const key = `${A.gi}:${a2.ei}:${B.gi}`;
      if (seen.has(key)) continue;
      if (i1 === 7 && i2 === 7) { seen.add(key); issues.push({ gi: A.gi, ei: a2.ei, gi2: B.gi, ei2: b2.ei, type: 'par5', msg: 'Quintparallele' }); }
      else if (i1 === 0 && i2 === 0) { seen.add(key); issues.push({ gi: A.gi, ei: a2.ei, gi2: B.gi, ei2: b2.ei, type: 'par8', msg: Math.abs(a2.m - b2.m) ? 'Oktavparallele' : 'Einklangparallele' }); }
    }
    // crossing / spacing between adjacent choir voices
    if (A.role && B.role && b === a + 1) {
      for (const t of times) {
        const x = at(A.line, t), y = at(B.line, t);
        if (!x || !y || x.m == null || y.m == null) continue;
        if (x.m < y.m) issues.push({ gi: A.gi, ei: x.ei, type: 'cross', msg: `Stimmkreuzung ${A.role}/${B.role}` });
        else if (B.role !== 'Bass' && x.m - y.m > 12) issues.push({ gi: A.gi, ei: x.ei, type: 'space', msg: `Abstand ${A.role}–${B.role} > Oktave` });
      }
    }
  }
  // de-duplicate per event and type
  const out = [];
  const k2 = new Set();
  for (const is of issues) { const k = `${is.gi}:${is.ei}:${is.type}`; if (!k2.has(k)) { k2.add(k); out.push(is); } }
  return out.sort((x, y) => x.gi - y.gi || x.ei - y.ei);
}

// ---------- whole-piece transposition ----------
export function transposeScore(sc, semi) {
  const tf = (f0) => {
    let f = f0 + 7 * semi;
    f = ((f % 12) + 12) % 12;
    if (f > 6) f -= 12;
    if (f === 6 && semi < 0) f = -6;
    return f;
  };
  sc.fifths = tf(sc.fifths);
  Object.values(sc.meas || {}).forEach((a) => { if (a.key != null) a.key = tf(a.key); });
  sc.parts.forEach((p) => p.staves.forEach((s) => [...s.ev, ...(s.v2 || []), ...(s.v3 || []), ...(s.v4 || [])].forEach((e) => {
    e.n.forEach((n) => { n.m += semi; n.p = 0; });
    if (e.ch) { e.ch.r = (e.ch.r + semi + 120) % 12; delete e.ch.s; if (e.ch.b != null) { e.ch.b = (e.ch.b + semi + 120) % 12; delete e.ch.bs; } }
  })));
  return sc;
}
export { DUR, layout };
