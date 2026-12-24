// Cantoro composition assistant: chord symbols, automatic harmonisation, chord suggestions,
// accompaniment patterns, second voice, melody continuation and a part-writing check.
import { DIV, DUR, STEPS, STEP_PC, keyAlter, evLen, decompose, spell, layout, measures, notateLine, KINDS, rootSpell, stepName, chordLabel, diatonicShift } from './editor.js';
export { KINDS, rootSpell, stepName, chordLabel, diatonicShift };

// ---------- chord symbols ----------
const SUFFIX = [
  [/^(maj9|M9|Δ9|j9)$/, 'maj9'], [/^(m9|-9|min9)$/, 'min9'], [/^(7sus4?|9sus4?|11)$/, 'd7s4'], [/^7\(?[b♭-]9\)?$/, 'd7b9'], [/^13$/, 'dom13'],
  [/^(m\(?maj7\)?|mM7|-Δ7?|m\(?j7\)?)$/, 'mmaj7'], [/^5$/, 'power'], [/^6[\/]?9$/, 'six'], [/^\(?add2\)?|^2$/, 'add9'], [/^7\(?([#♯+]5|[b♭]13)\)?$|^\+7$/, 'aug'],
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
  const [main, bassTxt] = s.replace(/6\/9/, '69').split('/');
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
const stavesOf = (sc) => sc.parts.flatMap((p) => p.staves);
const endOf = (tl) => (tl.length ? tl[tl.length - 1].t + tl[tl.length - 1].len : 0);
// bar at time t: { m, start, len, end, key, beats, bt, beat } – pickup, metre and key changes included
export function barAt(MS, t) {
  let m = 0;
  while (m + 1 < MS.n && MS.starts[m + 1] <= t) m++;
  const [beats, bt] = MS.times[m];
  const comp = bt === 8 && beats % 3 === 0 && beats > 3;
  return { m, start: MS.starts[m], len: MS.lens[m], end: MS.starts[m] + MS.lens[m], key: MS.keys[m], beats, bt, beat: comp ? DIV * 1.5 : (DIV * 4) / bt };
}
// minor or major: said so by the piece, otherwise by its end (last tone) and the raised 7th
export function modeOf(sc, gi) {
  if (sc.mode === 'minor') return 'minor';
  const tl = timeline(stavesOf(sc)[gi] || { ev: [] }).filter((x) => !x.e.rest);
  if (!tl.length) return 'major';
  const MS = measures(sc, endOf(tl)), x = tl[tl.length - 1], k = barAt(MS, x.t).key;
  const min = (((k * 7 + 9) % 12) + 12) % 12, last = x.e.n[x.e.n.length - 1].m % 12;
  if (last === min) return 'minor';
  const lead = tl.some((y) => y.e.n.some((n) => n.m % 12 === (min + 11) % 12));
  return lead && (last === (min + 3) % 12 || last === (min + 7) % 12) ? 'minor' : 'major';
}
const tonicOf = (fifths, minor) => (((fifths * 7) % 12) + 12 + (minor ? 9 : 0)) % 12;

const scaleIndex = (m, fifths) => { const sp = spell(m, fifths, 0); return sp.oct * 7 + STEPS.indexOf(sp.step); };

// ---------- harmonisation ----------
// candidate chords with function (T/S/D) and a prior
function candidates(fifths, minor) {
  const T = tonicOf(fifths, minor);
  const at = (d) => (T + d) % 12;
  if (minor) {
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
  if (!a) return /^(I|i)$/.test(b.deg) ? 1.3 : /^(V|V7)$/.test(b.deg) ? 0.3 : -0.4; // pieces start at home (or with an upbeat on V)
  if (sameChord(a, b)) return 0.05;
  if (/^V/.test(a.deg) && a.deg.includes('/')) {
    // secondary dominant must resolve a fifth down
    return (a.r + 5) % 12 === b.r ? 1.2 : -1.2;
  }
  const key = a.f + b.f;
  let s = { TS: 0.8, TD: 0.6, TT: 0.25, SD: 1.0, ST: 0.35, SS: 0.3, DT: 1.0, DS: -0.8, DD: 0.2 }[key];
  if (a.f === 'D' && /^(I|i)$/.test(b.deg)) s += 0.5;
  if (/^ii/.test(a.deg) && b.f === 'T') s -= 0.6; // ii wants to go to V
  if (/^V/.test(a.deg) && /^(vi|VI)$/.test(b.deg)) s += 0.1;
  return s;
}
// melody weights per segment
function segments(sc, gi, per) {
  const tl = timeline(stavesOf(sc)[gi]);
  const end = endOf(tl);
  const MS = measures(sc, end);
  const segs = [];
  for (let m = 0; m < MS.n && MS.starts[m] < end; m++) {
    const B = barAt(MS, MS.starts[m]);
    const nb = Math.round(((B.beats * 4 * DIV) / B.bt) / B.beat);
    const full = (B.beats * 4 * DIV) / B.bt;
    const step = per === 'beat' ? B.beat : per === 'half' && nb % 2 === 0 && nb >= 2 && full > 2 * DIV ? full / 2 : full;
    // a pickup is counted from its end: its last segment is a whole one
    let t0 = B.start;
    while (t0 < B.end && t0 < end) {
      const first = t0 === B.start ? B.len % step || step : step;
      const t1 = Math.min(B.end, t0 + first);
      const w = new Array(12).fill(0);
      let fst = null, low = null;
      for (const n of tl) {
        if (n.e.rest || n.t >= t1 || n.t + n.len <= t0) continue;
        const ov = Math.min(t1, n.t + n.len) - Math.max(t0, n.t);
        const acc = n.t === t0 ? 1.6 : (n.t - B.start) % B.beat === 0 ? 1.15 : 0.75;
        for (const nt of n.e.n) { w[nt.m % 12] += ov * acc; if (low == null || nt.m < low) low = nt.m; }
        if (fst == null && n.t >= t0) fst = n.e.n[n.e.n.length - 1].m;
      }
      segs.push({ t: t0, len: Math.min(t1, end) - t0, w, first: fst, low, key: B.key, down: t0 === B.start });
      t0 = t1;
    }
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
  // a secondary dominant needs its reason: the raised tone in the melody
  if (/^V\/|^V7\//.test(c.deg) && !seg.w[(c.r + 4) % 12]) s -= 0.5;
  return s;
}
export function harmonize(sc, gi, per = 'measure') {
  const segs = segments(sc, gi, per);
  const minor = modeOf(sc, gi) === 'minor';
  const sets = new Map();
  const CS = segs.map((g) => { if (!sets.has(g.key)) sets.set(g.key, candidates(g.key, minor)); return sets.get(g.key); });
  const n = segs.length;
  if (!n) return [];
  // Viterbi
  const score = [], back = [];
  for (let i = 0; i < n; i++) {
    score.push([]); back.push([]);
    const C = CS[i];
    C.forEach((c, j) => {
      let e = 2.2 * emission(segs[i], c) + c.prior;
      if (i === n - 1) e += /^(I|i)$/.test(c.deg) ? 2.0 : c.f === 'D' ? -0.8 : -0.3;
      if (i === n - 2 && n > 2) e += c.f === 'D' && !c.deg.includes('/') ? 0.8 : 0; // cadence
      if (i === 0) { score[i][j] = e + transition(null, c); back[i][j] = -1; return; }
      let best = -Infinity, bk = 0;
      CS[i - 1].forEach((p, k) => {
        const empty = !segs[i].w.some((v) => v);
        // a new chord belongs on the downbeat: the same one carried over the barline counts less
        const v = score[i - 1][k] + transition(p, c) - (segs[i].down && sameChord(p, c) ? 0.12 : 0) + (empty && sameChord(p, c) ? 0.6 : 0);
        if (v > best) { best = v; bk = k; }
      });
      score[i][j] = best + e; back[i][j] = bk;
    });
  }
  let j = score[n - 1].indexOf(Math.max(...score[n - 1]));
  const path = [];
  for (let i = n - 1; i >= 0; i--) { path.unshift(CS[i][j]); j = back[i][j]; }
  return segs.map((s, i) => ({ t: s.t, len: s.len, ch: { r: path[i].r, k: path[i].k }, deg: path[i].deg }));
}
// put chord symbols on the events that start each segment (repeated chords are not repeated)
export function applyChords(staff, segs) {
  const tl = timeline(staff);
  if (!segs.length) return 0;
  const from = segs[0].t, to = segs[segs.length - 1].t + segs[segs.length - 1].len;
  tl.forEach((x) => { if (x.t >= from && x.t < to) delete x.e.ch; });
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
  const end = endOf(tl);
  const total = end ? measures(sc, end).end : 0;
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
  const B = barAt(measures(sc, endOf(tl)), x.t);
  const next = tl.find((y) => y.t > x.t && y.e.ch);
  const t1 = Math.min(next ? next.t : Infinity, B.end);
  const w = new Array(12).fill(0);
  let first = null;
  for (const n of tl) {
    if (n.e.rest || n.t >= t1 || n.t + n.len <= x.t) continue;
    const ov = Math.min(t1, n.t + n.len) - Math.max(x.t, n.t);
    for (const nt of n.e.n) w[nt.m % 12] += ov * (n.t === x.t ? 1.6 : 1);
    if (first == null) first = n.e.n[n.e.n.length - 1].m;
  }
  const prevX = [...tl.slice(0, ei)].reverse().find((y) => y.e.ch);
  const C = candidates(B.key, modeOf(sc, gi) === 'minor');
  const prevC = prevX ? C.find((c) => sameChord(c, prevX.e.ch)) || { ...prevX.e.ch, f: 'T', deg: '?' } : null;
  const seg = { w, first };
  const nextC = next ? C.find((c) => sameChord(c, next.e.ch)) : null;
  return C.map((c) => {
    let s = 2.2 * emission(seg, c) + c.prior + transition(prevC, c) * 0.8;
    if (nextC) s += transition(c, nextC) * 0.6;
    return { ch: { r: c.r, k: c.k }, deg: c.deg, score: s, label: chordLabel(c, B.key, naming) };
  }).sort((a, b) => b.score - a.score).slice(0, 6);
}

// ---------- accompaniment ----------
export function voicing(ch, prev, lo, hi) {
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
export const bassOf = (ch, lo = 36) => lo + (((ch.b ?? ch.r) - lo) % 12 + 12) % 12;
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
  const eighth = DIV / 2;
  const [lo, hi] = clef === 'F' ? [48, 62] : [55, 70];
  const bLo = clef === 'F' ? 36 : 48;
  const notes = [];
  let prev = null, lastCh = null;
  const add = (a, b, ms) => { if (b > a) for (const m of new Set(ms)) notes.push({ m, a, b }); };
  // chords that last over a barline are played again in every bar
  const MS = measures(sc, chords.length ? chords[chords.length - 1].t + chords[chords.length - 1].len : 0);
  const parts = [];
  for (const c of chords) for (let t = c.t, e = c.t + c.len; t < e;) { const B = barAt(MS, t), b = Math.min(e, B.end); parts.push({ t, len: b - t, ch: c.ch, B }); if (b <= t) break; t = b; }
  for (const c of parts) {
    const { B } = c, beat = B.beat, nb = Math.round(((B.beats * 4 * DIV) / B.bt) / beat);
    const v = voicing(c.ch, prev, lo, hi);
    prev = v;
    const bass = bassOf(c.ch, bLo);
    const t0 = c.t, t1 = c.t + c.len;
    if (pattern === 'block') { add(t0, t1, [bass, ...v]); continue; }
    if (pattern === 'pulse') { for (let t = t0; t < t1; t += beat) add(t, Math.min(t1, t + beat), [bass, ...v]); continue; }
    if (pattern === 'oompah') {
      for (let t = t0; t < t1; t += beat) {
        // (a pickup is counted from its end)
        const inBar = Math.round((t - B.start + (B.m === 0 ? (B.beats * 4 * DIV) / B.bt - B.len : 0)) / beat);
        const isDown = inBar === 0 || (nb === 4 && inBar === 2) || (t === t0 && c.ch !== lastCh);
        if (isDown) add(t, Math.min(t1, t + beat), [inBar === 2 && nb === 4 && c.ch === lastCh ? bass + 7 - (bass + 7 > bLo + 14 ? 12 : 0) : bass]);
        else add(t, Math.min(t1, t + beat), v);
        lastCh = c.ch;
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
  const ev = [];
  notateLine(sc, ev, notes, 0);
  return ev;
}

// ---------- second voice ----------
export function secondVoice(sc, gi, { interval = 3, dir = -1 } = {}) {
  const staves = sc.parts.flatMap((p) => p.staves);
  const staff = staves[gi];
  const chords = chordsOf(sc, gi);
  const want = (interval - 1) * dir;
  const tl = timeline(staff), MS = measures(sc, endOf(tl));
  let tied = null; // the tone a tie from before holds on to
  return tl.map((x) => {
    const fifths = barAt(MS, x.t).key;
    const e = JSON.parse(JSON.stringify(x.e));
    for (const k of Object.keys(e)) if (/^(lyr|ly\d|ch|dyn)$/.test(k)) delete e[k];
    if (e.rest) { tied = null; return e; }
    if (tied != null) { e.n = [{ m: tied, p: 0 }]; if (!e.tie) tied = null; return e; }
    const top = dir < 0 ? Math.max(...x.e.n.map((n) => n.m)) : Math.min(...x.e.n.map((n) => n.m));
    let m = diatonicShift(top, want, fifths);
    const c = chords.find((cc) => x.t >= cc.t && x.t < cc.t + cc.len);
    if (c) {
      const pcs = chordPcs(c.ch);
      if (!pcs.has(((m % 12) + 12) % 12)) {
        // prefer a chord tone close to the wanted interval (third <-> sixth <-> fifth / fourth)
        const alts = [want, want - Math.sign(want), want + Math.sign(want), want - 2 * Math.sign(want)].map((s) => diatonicShift(top, s, fifths));
        const hit = alts.find((a) => pcs.has(((a % 12) + 12) % 12) && Math.abs(a - top) >= 3);
        if (hit != null) m = hit;
      }
    }
    e.n = [{ m, p: 0 }];
    tied = e.tie ? m : null;
    return e;
  });
}

// ---------- four-part choir setting (melody = soprano) ----------
// rhythm: 'melody' (all sing the words together) or 'beat' (the lower voices move with the beats)
// -> { alt, tenor, bass } as events; every state is a full spacing, a beam search finds the smoothest
// way through that avoids parallels, crossings and doubled leading tones
export function fourPart(sc, gi, chords, { rhythm = 'melody' } = {}) {
  const [alt, tenor, bass] = lowerVoices(sc, gi, chords, { rhythm });
  return { alt, tenor, bass };
}
// The same for any number of voices (one to three) under the melody. ranges: [lowest, highest, comfortable middle, weight] from
// top to bottom; bass: the lowest one carries the chord (else it is an equal voice, as in a women's choir)
const CHOIR = [[54, 74, 64, 0.03], [47, 67, 57, 0.03], [40, 60, 50, 0.02]];
export function lowerVoices(sc, gi, chords, { rhythm = 'melody', ranges = CHOIR, bass = true } = {}) {
  const K = ranges.length, few = K === 1;
  const tl = timeline(stavesOf(sc)[gi]);
  const end = endOf(tl), MS = measures(sc, end), minor = modeOf(sc, gi) === 'minor';
  const words = tl.some((x) => x.e.lyr);
  const slots = [];
  tl.forEach((x, i) => {
    if (!x.len) return;
    const prev = slots[slots.length - 1], held = i > 0 && tl[i - 1].e.tie;
    if (x.e.rest) { if (!prev || !prev.rest) slots.push({ t: x.t, rest: true }); return; }
    const s = Math.max(...x.e.n.map((n) => n.m)), B = barAt(MS, x.t);
    const onBeat = (x.t - B.start) % B.beat === 0;
    const own = !held && (rhythm === 'melody' ? (!words && x.len >= DIV / 4) || x.e.lyr || onBeat : onBeat); // ornaments and fast runs are the melody's own
    if (own || !prev || prev.rest) slots.push({ t: x.t, s, e: x.e, key: B.key });
    // a chord change inside a long note
    for (const c of chords) if (c.t > x.t && c.t < x.t + x.len) slots.push({ t: c.t, s, e: null, key: B.key });
    if (!own && prev && !prev.rest && chords.some((c) => c.t === x.t) && slots[slots.length - 1].t !== x.t) slots.push({ t: x.t, s, e: held ? null : x.e, key: B.key });
  });
  slots.forEach((q, i) => { q.b = i + 1 < slots.length ? slots[i + 1].t : end; q.ch = (chords.filter((c) => c.t <= q.t).pop() || chords[0] || {}).ch; });
  const states = (q) => {
    const c = q.ch, iv = KINDS[c.k].iv.map((i) => (c.r + i) % 12), pcs = new Set(iv);
    const lead = (tonicOf(q.key, minor) + 11) % 12, third = iv[1], seventh = iv[3];
    const out = [], sIn = pcs.has(q.s % 12);
    const v = new Array(K + 1); v[0] = q.s;
    // from the lowest voice up
    const put = (i, base) => {
      if (i === 0) {
        if (q.s - v[1] > (few ? 16 : 12)) return;
        const all = v.map((x) => x % 12), cnt = (p) => all.filter((x) => x === p).length;
        let cost = base;
        if (!cnt(third)) cost += few ? 1.5 : 5;
        if (!cnt(c.r)) cost += few ? 0.4 : 3;
        if (iv.length < 4 && !cnt(iv[2])) cost += few ? 0 : K === 2 ? 0.4 : 1.2;
        if (seventh != null && !cnt(seventh)) cost += K < 3 ? 0.6 : 2;
        if (seventh != null && cnt(seventh) > 1) cost += 4;
        if (cnt(third) > 1) cost += /maj|dom/.test(c.k) ? 1.6 : 0.5;
        if (cnt(lead) > 1) cost += 5;
        if (!sIn && q.s - v[1] < 3) cost += 0.8;
        if (v.some((x, k) => k && x === v[k - 1])) cost += few ? 2 : 0.9;
        if (few && [1, 2, 5, 6].includes((q.s - v[1]) % 12)) cost += 1.4;
        if (bass && K > 1 && v[K - 1] - v[K] > 12) cost += 0.4;
        ranges.forEach(([, , mid, w], k) => { cost += Math.abs(v[k + 1] - mid) * w; });
        out.push({ v: [...v], cost });
        return;
      }
      const [lo, hi] = ranges[i - 1], low = i === K, gap = low ? 0 : i === K - 1 && bass ? 19 : 12;
      for (let m = low ? lo : Math.max(lo, v[i + 1]); m <= (low ? hi : Math.min(hi, q.s)); m++) {
        const pc = m % 12;
        if (low && bass && c.b != null ? pc !== c.b : !pcs.has(pc)) continue;
        if (!low && m - v[i + 1] > gap) continue;
        if (low && m > q.s) break;
        v[i] = m;
        put(i - 1, low && bass && !few ? (c.b != null || pc === c.r ? 0 : pc === third ? 1.6 : pc === seventh ? 2.6 : 4) : base);
      }
    };
    put(K, 0);
    return out.sort((x, y) => x.cost - y.cost).slice(0, 140);
  };
  const move = (p, n, P, N) => {
    let c = 0;
    const same = P.ch.r === N.ch.r && P.ch.k === N.ch.k;
    for (let i = 1; i <= K; i++) {
      const d = Math.abs(n[i] - p[i]), low = bass && i === K && !few;
      c += d * (low ? 0.07 : 0.16) + (d > 7 ? (low && d === 12 ? 0.4 : 2) : 0) + (d === 6 ? 0.8 : 0);
    }
    if (same && bass && p[K] !== n[K]) c += 0.3;
    for (let i = 0; i <= K; i++) for (let j = i + 1; j <= K; j++) {
      const di = n[i] - p[i], dj = n[j] - p[j];
      if (!di || !dj || Math.sign(di) !== Math.sign(dj)) continue;
      const x = (p[i] - p[j]) % 12, y = (n[i] - n[j]) % 12;
      if ((x === 7 && y === 7) || (x === 0 && y === 0)) c += 12;
      else if (i === 0 && j === K && (y === 7 || y === 0) && Math.abs(di) > 2) c += 1;
    }
    for (let i = 0; i < K; i++) if (n[i + 1] > p[i] || n[i] < p[i + 1]) c += 0.8; // overlap
    const T = tonicOf(P.key, minor), lead = (T + 11) % 12;
    if (!same && N.ch.r === T) for (let i = 1; i <= K; i++) if (p[i] % 12 === lead && n[i] - p[i] !== 1) c += bass && i === K ? 2 : 0.9;
    const sev = KINDS[P.ch.k].iv[3];
    if (!same && sev != null) for (let i = 1; i <= K; i++) if (p[i] % 12 === (P.ch.r + sev) % 12 && ![0, -1, -2].includes(n[i] - p[i])) c += 1.2;
    return c;
  };
  let beam = null, last = null;
  const path = [];
  for (const q of slots) {
    if (q.rest) { path.push(null); continue; }
    let st = states(q);
    if (!st.length && q.ch.b != null) { const { b, bs, ...plainCh } = q.ch; q.ch = plainCh; st = states(q); } // the wanted bass is out of reach
    // a soprano too low for a full setting: the voices share its tone
    if (!st.length) { const w = [q.s]; ranges.forEach(([lo, hi], k) => { let m = Math.min(w[k], hi); if (bass && k === K - 1) { let b = Math.min(m, 48 + (q.ch.r % 12)); if (b > m) b -= 12; m = b; } w.push(Math.max(m, Math.min(lo, w[k]))); }); st = [{ v: w, cost: 20 }]; }
    beam = st.map((x) => {
      if (!beam) return { ...x, total: x.cost, from: null };
      let best = null;
      for (const y of beam) { const w = y.total + move(y.v, x.v, last, q); if (!best || w < best.w) best = { w, y }; }
      return { ...x, total: best.w + x.cost, from: best.y };
    }).sort((x, y) => x.total - y.total).slice(0, 60);
    last = q; path.push(q);
  }
  let n = beam && beam[0];
  for (let i = slots.length - 1; i >= 0; i--) if (path[i]) { slots[i].v = n.v; n = n.from; }
  const line = (k) => {
    const ns = [], src = [];
    slots.forEach((q) => {
      if (q.rest) return;
      const p = ns[ns.length - 1];
      // the melody only holds on: the same tone goes on, too
      if (!q.e && p && p.b === q.t && p.m === q.v[k]) { p.b = q.b; return; }
      ns.push({ m: q.v[k], a: q.t, b: q.b }); src.push(q.e);
    });
    const ev = [];
    notateLine(sc, ev, ns, 0);
    let i = -1, tied = false;
    ev.forEach((e) => { if (e.rest) { tied = false; return; } if (!tied) { i++; const o = src[i]; if (o) for (const key of Object.keys(o)) if (/^(lyr|ly\d|lx\d?|syl)$/.test(key)) e[key] = o[key]; } tied = !!e.tie; });
    return ev;
  };
  return ranges.map((_, k) => line(k + 1));
}

// ---------- melody continuation ----------
function rng(seed) { let s = (seed * 9301 + 49297) % 233280 || 1; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
export function continuations(sc, gi, ei, seed = 1) {
  const staff = sc.parts.flatMap((p) => p.staves)[gi];
  const tl = timeline(staff).slice(0, ei + 1);
  const notes = tl.filter((x) => !x.e.rest);
  if (!notes.length) return [];
  const endT = endOf(tl);
  const B = barAt(measures(sc, endT + 1), endT), ml = (B.beats * 4 * DIV) / B.bt;
  // motif: the events of the last (up to) one measure
  const motif = [];
  let acc = 0;
  for (let i = tl.length - 1; i >= 0 && acc < ml; i--) { motif.unshift(tl[i]); acc += tl[i].len; }
  // finish the current measure first, if it is incomplete
  const target = B.end - endT || ml;
  const rhythm = [];
  let tt = 0;
  for (const x of motif) {
    if (tt >= target) break;
    if (!x.len) continue;
    const len = Math.min(x.len, target - tt);
    rhythm.push({ len, rest: x.e.rest, e: x.e });
    tt += len;
  }
  if (tt < target) rhythm.push({ len: target - tt, rest: false });
  const fifths = B.key;
  const T = tonicOf(fifths, modeOf(sc, gi) === 'minor');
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
    let k = 0, t = 0;
    const ns = [];
    rhythm.forEach((r) => { if (!(r.rest && k > 0)) { ns.push({ m: ps[Math.min(k++, ps.length - 1)], a: t, b: t + r.len }); } t += r.len; });
    const out = [];
    notateLine(sc, out, ns, endT);
    const used = out.reduce((a, e) => a + evLen(e), 0);
    if (used < target) decompose(target - used).forEach((p) => out.push({ d: p.d, dots: p.dots, rest: true, n: [] }));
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
    const unit = Math.min(DIV, [48, 24, 12, 6].find((u) => u * (n + 1) <= target) || 6);
    const evs = [], ns = ps.slice(0, -1).map((m, i) => ({ m, a: i * unit, b: (i + 1) * unit }));
    ns.push({ m: tgt, a: ns.length * unit, b: target });
    notateLine(sc, evs, ns, endT);
    res.push({ name: 'Schluss', desc: 'zur Tonika (Kadenz)', ev: evs });
  }
  // 5. answer: repeat the motif rhythm, start on a chord tone of the dominant
  if (motifP.length >= 2) {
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
  // closed score: two staves with two voices each = soprano/alto over tenor/bass
  const filled = (ev) => (ev || []).some((e) => !e.rest);
  const closed = staves.filter((x) => filled(x.s.ev));
  let closedV = null;
  if (closed.length === 2 && closed.every((x) => filled(x.s.v2)) && !staves.some((x) => x.role)) {
    closedV = closed.flatMap((x, k) => ['ev', 'v2'].map((key, v) => ({ s: { ev: x.s[key] }, gi: staves.indexOf(x), v, role: [['Sopran', 'Alt'], ['Tenor', 'Bass']][k][v], name: x.name })));
    for (const x of closedV) { const [lo, hi] = RANGES[x.role]; x.s.ev.forEach((e, ei) => { if (!e.rest) for (const n of e.n) if (n.m < lo || n.m > hi) issues.push({ gi: x.gi, v: x.v, ei, type: 'range', msg: `${x.role}: zu ${n.m < lo ? 'tief' : 'hoch'}` }); }); }
  }
  // voices to compare
  const mono = (s) => s.ev.filter((e) => !e.rest).every((e) => e.n.length === 1);
  let voices = closedV || staves.map((x, gi) => ({ ...x, gi })).filter((x) => x.role && filled(x.s.ev));
  if (voices.length < 2) voices = staves.map((x, gi) => ({ ...x, gi })).filter((x) => x.s.ev.some((e) => !e.rest) && mono(x.s));
  if (voices.length < 2) {
    // one staff with two-note chords (e.g. melody in thirds): compare upper and lower notes
    const two = staves.map((x, gi) => ({ ...x, gi })).find((x) => x.s.ev.some((e) => !e.rest && e.n.length === 2));
    if (two) {
      const mk = (pick) => timeline(two.s).map((y) => ({ t: y.t, len: y.len, m: y.e.rest ? null : pick(y.e.n.map((n) => n.m)), ei: y.ei, tied: false }));
      voices = [{ gi: two.gi, line: mk((a) => Math.max(...a)), name: 'oben' }, { gi: two.gi, line: mk((a) => Math.min(...a)), name: 'unten' }];
    }
  }
  const lines = voices.map((v) => ({ gi: v.gi, v: v.v || 0, role: v.role, line: v.line || timeline(v.s).map((y, i, arr) => ({ t: y.t, len: y.len, m: y.e.rest ? null : Math.max(...y.e.n.map((n) => n.m)), ei: y.ei, tied: i > 0 && arr[i - 1].e.tie })) }));
  const at = (line, t) => line.find((y) => t >= y.t && t < y.t + y.len) || null;
  const times = [...new Set(lines.flatMap((l) => l.line.filter((y) => y.m != null && !y.tied).map((y) => y.t)))].sort((a, b) => a - b);
  const seen = new Set();
  const who = (A, B) => (A.role && B.role ? ` ${A.role}/${B.role}` : '');
  for (let a = 0; a < lines.length; a++) for (let b = a + 1; b < lines.length; b++) {
    const A = lines[a], B = lines[b];
    for (let i = 1; i < times.length; i++) {
      const t1 = times[i - 1], t2 = times[i];
      const a1 = at(A.line, t1), a2 = at(A.line, t2), b1 = at(B.line, t1), b2 = at(B.line, t2);
      if (!a1 || !a2 || !b1 || !b2 || [a1.m, a2.m, b1.m, b2.m].some((m) => m == null)) continue;
      if (a1.m === a2.m || b1.m === b2.m) continue;
      if (Math.sign(a2.m - a1.m) !== Math.sign(b2.m - b1.m)) continue;
      const i1 = Math.abs(a1.m - b1.m) % 12, i2 = Math.abs(a2.m - b2.m) % 12;
      const key = `${A.gi}:${A.v}:${a2.ei}:${B.gi}:${B.v}`;
      if (seen.has(key)) continue;
      if (i1 === 7 && i2 === 7) { seen.add(key); issues.push({ gi: A.gi, v: A.v, ei: a2.ei, gi2: B.gi, v2: B.v, ei2: b2.ei, type: 'par5', msg: `Quintparallele${who(A, B)}` }); }
      else if (i1 === 0 && i2 === 0) { seen.add(key); issues.push({ gi: A.gi, v: A.v, ei: a2.ei, gi2: B.gi, v2: B.v, ei2: b2.ei, type: 'par8', msg: `${Math.abs(a2.m - b2.m) ? 'Oktavparallele' : 'Einklangparallele'}${who(A, B)}` }); }
    }
    // crossing / spacing between adjacent choir voices
    if (A.role && B.role && b === a + 1) {
      for (const t of times) {
        const x = at(A.line, t), y = at(B.line, t);
        if (!x || !y || x.m == null || y.m == null) continue;
        if (x.m < y.m) issues.push({ gi: A.gi, v: A.v, ei: x.ei, type: 'cross', msg: `Stimmkreuzung ${A.role}/${B.role}` });
        else if (B.role !== 'Bass' && x.m - y.m > 12) issues.push({ gi: A.gi, v: A.v, ei: x.ei, type: 'space', msg: `Abstand ${A.role}–${B.role} > Oktave` });
      }
    }
  }
  // de-duplicate per event and type
  const out = [];
  const k2 = new Set();
  for (const is of issues) { const k = `${is.gi}:${is.v || 0}:${is.ei}:${is.type}:${is.type === 'range' ? '' : is.msg}`; if (!k2.has(k)) { k2.add(k); out.push(is); } }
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
  sc.parts.forEach((p) => p.staves.forEach((s) => s.clef !== 'perc' && [...s.ev, ...(s.v2 || []), ...(s.v3 || []), ...(s.v4 || [])].forEach((e) => {
    e.n.forEach((n) => { n.m += semi; n.p = 0; });
    if (e.ch) { e.ch.r = (e.ch.r + semi + 120) % 12; delete e.ch.s; if (e.ch.b != null) { e.ch.b = (e.ch.b + semi + 120) % 12; delete e.ch.bs; } }
  })));
  return sc;
}
export { DUR, layout };
