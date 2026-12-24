// Arranging: a piece (a melody, a choir setting, a song with chord symbols …) becomes a piece for other voices or instruments.
// plan(sc, opts) finds melody, chords and key and can be changed step by step; arrange(sc, opts) writes the new score.
import { DIV, evLen, layout, measures, notateLine, setPartTrans, transOf, KINDS } from './editor.js';
import { harmonize, applyChords, chordsOf, lowerVoices, accompany, voicing, bassOf, chordPcs, transposeScore, barAt, check } from './compose.js';
import { lines, sungLines, reduction, roleOf } from './choir.js';
import { analyse } from './analysis.js';

// [name, clef, lowest, highest, comfortable from, to, transposition]; sounding pitch
const S = ['Sopran', 'G', 60, 79, 64, 75], A = ['Alt', 'G', 55, 74, 58, 69], T = ['Tenor', 'G8', 48, 67, 52, 64], B = ['Bass', 'F', 41, 62, 45, 57];
export const TARGETS = {
  satb: { name: 'Gemischter Chor', sub: 'SATB', g: 'Chor', v: [S, A, T, B], words: true },
  sab: { name: 'Chor mit Männerstimme', sub: 'SAB', g: 'Chor', v: [S, A, ['Männer', 'F', 45, 64, 48, 60]], words: true },
  ssa: { name: 'Frauen- oder Kinderchor', sub: 'SSA', g: 'Chor', v: [['Sopran I', 'G', 60, 79, 65, 76], ['Sopran II', 'G', 58, 76, 62, 72], ['Alt', 'G', 53, 72, 57, 67]], words: true, bass: false },
  ttbb: { name: 'Männerchor', sub: 'TTBB', g: 'Chor', v: [['Tenor I', 'G8', 50, 69, 55, 67], ['Tenor II', 'G8', 47, 66, 52, 63], ['Bariton', 'F', 43, 63, 48, 59], ['Bass', 'F', 38, 60, 41, 53]], words: true },
  duet: { name: 'Zwei Stimmen', sub: 'Duett', g: 'Chor', v: [['1. Stimme', 'G', 60, 79, 64, 75], ['2. Stimme', 'G', 55, 76, 59, 72]], words: true, bass: false },
  satbp: { name: 'Chor mit Klavier', sub: 'SATB + Klavier', g: 'Chor', v: [S, A, T, B], words: true, piano: 'double' },
  easy: { name: 'Klavier leicht', sub: 'Melodie, links ein bis zwei Töne', g: 'Klavier', m: ['Klavier', 'G', 60, 84, 60, 79], left: true, simple: true },
  piano: { name: 'Klavier', sub: 'Melodie mit Akkorden', g: 'Klavier', m: ['Klavier', 'G', 60, 88, 64, 82], left: true },
  song: { name: 'Gesang mit Klavier', sub: 'Lied mit Begleitung', g: 'Klavier', m: ['Gesang', 'G', 57, 79, 60, 74], words: true, piano: 'song', symbols: true },
  solo: { name: 'Instrument mit Klavier', sub: 'Solo und Begleitung', g: 'Klavier', solo: true, piano: 'song' },
  lead: { name: 'Leadsheet', sub: 'Melodie und Akkordsymbole', g: 'Klavier', m: ['Melodie', 'G', 57, 81, 60, 77], words: true, symbols: true },
  strings: { name: 'Streichquartett', sub: '2 Violinen, Viola, Cello', g: 'Ensemble', v: [['Violine I', 'G', 55, 91, 67, 84], ['Violine II', 'G', 55, 84, 60, 74], ['Viola', 'C3', 48, 76, 52, 67], ['Violoncello', 'F', 36, 64, 40, 55]] },
  wood: { name: 'Holzbläser', sub: 'Flöte, Oboe, Klarinette, Fagott', g: 'Ensemble', v: [['Flöte', 'G', 60, 93, 69, 86], ['Oboe', 'G', 58, 86, 62, 77], ['Klarinette in B', 'G', 50, 82, 53, 70, 'B'], ['Fagott', 'F', 34, 65, 40, 55]] },
  brass: { name: 'Blechbläser', sub: '2 Trompeten, Horn, Posaune', g: 'Ensemble', v: [['Trompete in B 1', 'G', 54, 80, 62, 75, 'B'], ['Trompete in B 2', 'G', 54, 77, 58, 70, 'B'], ['Horn in F', 'G', 45, 72, 50, 65, 'F'], ['Posaune', 'F', 40, 64, 43, 57]] },
  sax: { name: 'Saxophone', sub: 'Sopran, Alt, Tenor, Bariton', g: 'Ensemble', v: [['Sopransaxophon in B', 'G', 56, 85, 62, 77, 'B'], ['Altsaxophon in Es', 'G', 49, 80, 57, 70, 'EsA'], ['Tenorsaxophon in B', 'G', 44, 75, 50, 64, 'BT'], ['Baritonsaxophon in Es', 'G', 37, 68, 41, 56, 'EsB']] },
};
export const SOLOS = [['Flöte', 'G', 60, 93, 67, 86], ['Violine', 'G', 55, 91, 64, 83], ['Oboe', 'G', 58, 86, 62, 79], ['Klarinette in B', 'G', 50, 84, 58, 77, 'B'], ['Altsaxophon in Es', 'G', 49, 80, 55, 75, 'EsA'], ['Trompete in B', 'G', 54, 81, 60, 76, 'B'], ['Horn in F', 'G', 45, 74, 53, 70, 'F'], ['Posaune', 'F', 40, 69, 46, 65], ['Violoncello', 'F', 36, 72, 43, 64], ['Blockflöte', 'G', 72, 98, 72, 93]];
export const STYLES = { calm: 'Ruhig, gehaltene Akkorde', pulse: 'Akkord auf jedem Schlag', oompah: 'Bass und Akkord im Wechsel', arpeggio: 'Fließend, gebrochene Akkorde', ballad: 'Ballade' };
export const hasStyle = (t) => !!(TARGETS[t].left || TARGETS[t].piano === 'song');

const pos = (x) => ((x % 12) + 12) % 12, copy = (x) => JSON.parse(JSON.stringify(x));
const fifthsOf = (f, s) => { let k = pos(f + 7 * s); if (k > 6) k -= 12; return k; };
// ----- what is there -----
/** all lines that can be the melody, the most likely one first */
export function melodies(sc) {
  const sung = new Set(sungLines(sc).map((l) => l.gi + ':' + l.v)), all = lines(sc).filter((l) => l.staff.clef !== 'perc' && !l.part.ossia && l.part.auto !== 'reduction'); let n = 0;
  const top = Math.max(...all.map((l) => l.mean)), len = Math.max(...all.map((l) => l.ns.reduce((a, x) => a + x.len, 0)));
  return all.map((l) => {
    const two = all.filter((x) => x.gi === l.gi).length > 1, st = l.part.staves.length > 1 ? (l.part.staves.indexOf(l.staff) ? ', unten' : ', oben') : '';
    const s = -(top - l.mean) / 6 + (l.ns.reduce((a, x) => a + x.len, 0) / len) * 2 + (sung.has(l.gi + ':' + l.v) ? 1 : 0) + (l.ev.some((e) => e.lyr) ? 1 : 0) + (/melodie|sopran|gesang|solo|cantus/i.test(l.name) ? 1.5 : 0) - (l.part.staves.length > 1 && l.part.staves.indexOf(l.staff) ? 2 : 0);
    return { gi: l.gi, v: l.v, name: `${l.name || 'Stimme ' + ++n}${st}${two ? `, ${l.v + 1}. Stimme` : ''}`, score: s };
  }).sort((a, b) => b.score - a.score);
}
// one tone at a time, sounding pitch, without signs that belong to the old layout
function single(sc, gi, v, low = false) {
  const l = lines(sc).find((x) => x.gi === gi && x.v === v); if (!l) return [];
  let sh = 0, g = 0; sc.parts.forEach((p) => p.staves.forEach(() => { if (g++ === gi && l.ns.length) { const e = l.ev[l.ns[0].ei]; sh = l.ns[0].m - e.n[0].m; } }));
  const ev = copy(l.ev).filter((e) => !e.gr);
  ev.forEach((e) => { for (const k of ['ch', 'clef', 'fing', 'stem', 'beam', 'chord', 'ped', 'pedE', 'sx', 'fb', 'gliss', 'x', 'cue']) delete e[k]; if (!e.rest) { const n = e.n.reduce((a, x) => (low ? x.m < a.m : x.m > a.m) ? x : a); e.n = [{ m: n.m + sh, p: sh ? 0 : n.p || 0 }]; } });
  ev.forEach((e, i) => { if (e.tie && (!ev[i + 1] || ev[i + 1].rest || ev[i + 1].n[0].m !== e.n[0].m)) delete e.tie; });
  return ev;
}
const base = (sc, parts) => { const o = { ...copy({ ...sc, parts: [], scan: undefined }), parts }; ['scan', 'muted', 'sound', 'brk'].forEach((k) => delete o[k]); Object.values(o.meas || {}).forEach((m) => delete m.brk); return o; };
const staffN = (sc) => sc.parts.flatMap((p) => p.staves);
/** melody, chords and where they come from. opts: { mel: 'gi:v', per: 'measure' | 'half' | 'beat', fresh: always harmonise anew } */
export function plan(sc, { mel = null, per = 'half', fresh = false } = {}) {
  const M = melodies(sc); if (!M.length) return null; const m = M.find((x) => x.gi + ':' + x.v === mel) || M[0], work = base(sc, [{ name: 'Melodie', staves: [{ clef: 'G', ev: single(sc, m.gi, m.v) }] }]);
  const L = layout(work), end = L.nMeas ? L.mStart[L.nMeas - 1] + L.mLen[L.nMeas - 1] : 0; let from = 'neu', C = [];
  const st = staffN(sc), sym = st.map((s, gi) => [gi, (s.ev || []).filter((e) => e.ch && KINDS[e.ch.k]).length]).sort((a, b) => b[1] - a[1])[0];
  if (!fresh && sym && sym[1] > 1) { C = chordsOf(sc, sym[0]); from = 'symbole'; }
  else if (!fresh && M.length > 2) { const an = analyse(sc, { symbols: 'off' }); if (an && an.chords.length) { C = an.chords.map((c) => ({ t: c.t, len: c.end - c.t, ch: { ...c.ch } })); from = 'noten'; } }
  if (!C.length) { from = 'neu'; C = harmonize(work, 0, per).map((c) => ({ t: c.t, len: c.len, ch: c.ch })); }
  C = C.filter((c) => c.t < end).sort((a, b) => a.t - b.t);
  // chord by chord and bar by bar, so that every one can be changed on its own
  const out = []; C.forEach((c, i) => { const e = Math.min(end, i + 1 < C.length ? C[i + 1].t : end); for (let t = i ? c.t : 0; t < e;) { const k = L.measAt(t + 0.01), b = Math.min(e, L.mStart[k] + L.mLen[k]); if (b <= t) break; out.push({ t, len: b - t, m: k, ch: { r: c.ch.r, k: c.ch.k, ...(c.ch.b != null ? { b: c.ch.b } : {}) } }); t = b; } });
  return { mel: m.gi + ':' + m.v, list: M, work, chords: out, from, L };
}

// ----- the new score -----
const weigh = (ns, [, , lo, hi, a, b]) => { let c = 0, w = 0; for (const n of ns) { c += n.len * (n.m < lo ? 5 + (lo - n.m) : n.m > hi ? 5 + (n.m - hi) : n.m < a ? (a - n.m) * 0.12 : n.m > b ? (n.m - b) * 0.12 : 0); w += n.len; } return w ? c / w : 0; };
const notes = (ev) => { let t = 0; const o = []; for (const e of ev) { const l = evLen(e); if (!e.rest) o.push({ m: e.n[0].m, len: l || 1, t }); t += l; } return o; };
const octave = (ns, r, s = 0) => [0, -12, 12, -24, 24].map((o) => [o, weigh(ns.map((n) => ({ ...n, m: n.m + s + o })), r) + Math.abs(o) * 0.01]).reduce((a, x) => (x[1] < a[1] ? x : a));
const shift = (ev, s) => ev.forEach((e) => e.n.forEach((n) => { n.m += s; if (s % 12) n.p = 0; }));
const bare = (ev) => ev.forEach((e) => Object.keys(e).forEach((k) => { if (/^(ly(r|\d)|lx\d?|syl)$/.test(k)) delete e[k]; }));

// accompaniment on two staves
function pianoPart(sc, chords, style) {
  const MS = measures(sc, chords.length ? chords[chords.length - 1].t + chords[chords.length - 1].len : 0), R = [], Lh = []; let prev = null, before = null;
  const put = (H, a, b, ms) => { if (b - a >= 6) for (const m of new Set(ms)) H.push({ m, a, b }); };
  chords.forEach((c, i) => {
    if (sc.pickup && c.t < sc.pickup) return; // the upbeat stands alone
    const Q = barAt(MS, c.t), beat = Q.beat, e8 = DIV / 2, t0 = c.t, t1 = c.t + c.len, v = voicing(c.ch, prev, 58, 74), bass = bassOf(c.ch, 36), fifth = bass + 7 > 55 ? bass - 5 : bass + 7, last = i === chords.length - 1, big = beat > DIV; prev = v;
    const hasFifth = chordPcs(c.ch).has(pos(bass + 7)), alt = hasFifth ? fifth : bass;
    if (style === 'calm' || last) { put(R, t0, t1, v); put(Lh, t0, t1, bass + 12 <= 52 ? [bass, bass + 12] : [bass]); }
    else if (style === 'pulse') { for (let t = t0; t < t1; t += beat) put(R, t, Math.min(t1, t + beat), v); put(Lh, t0, t1, [bass]); }
    else if (style === 'oompah') for (let t = t0, k = 0; t < t1; t += beat, k++) {
      const n = Math.round((t - Q.start) / beat), nb = Math.round(Q.len / beat), down = n === 0 || (nb === 4 && n === 2) || (k === 0 && before !== c.ch);
      if (big) { put(Lh, t, t + e8, [down ? bass : alt]); put(R, t + e8, t + 2 * e8, v); put(R, t + 2 * e8, t + 3 * e8, v); } else if (down) put(Lh, t, Math.min(t1, t + beat), [n === 2 && nb === 4 && k ? alt : bass]); else put(R, t, Math.min(t1, t + beat), v);
    }
    else if (style === 'arpeggio') { const s = [bass, hasFifth ? bass + 7 : v[0] - 12, bass + 12, v[1] > 64 ? v[1] - 12 : v[1], bass + 12, hasFifth ? bass + 7 : v[0] - 12]; for (let t = t0, k = 0; t < t1; t += e8, k++) put(Lh, t, Math.min(t1, t + e8), [s[k % (big ? 6 : c.len === 96 ? 4 : 6)]]); put(R, t0, t1, v); }
    else { put(Lh, t0, t1, [bass]); for (let t = t0, k = 0; t < t1; t += e8, k++) put(R, t, Math.min(t1, t + e8), k % 2 ? v.slice(1) : [v[0]]); }
    before = c.ch;
  });
  const w = (H) => { const ev = []; notateLine(sc, ev, H, 0); return ev; };
  return { name: 'Klavier', staves: [{ clef: 'G', ev: w(R) }, { clef: 'F', ev: w(Lh) }] };
}
// chord tones under the melody of the right hand, on the beats and never more than an octave down
function thicken(ev, chords, MS) {
  let t = 0, k = 0;
  ev.forEach((e, i) => {
    const l = evLen(e), Q = barAt(MS, t); while (k + 1 < chords.length && chords[k + 1].t <= t) k++;
    if (!e.rest && l >= DIV && !e.tup && !(i && ev[i - 1].tie) && !e.tie && (t - Q.start) % Q.beat === 0 && t >= chords[0].t) {
      const top = e.n[0].m, P = chordPcs(chords[k].ch), add = []; const strong = t === Q.start || l >= 2 * DIV;
      for (let m = top - 3; m >= Math.max(top - 10, 57) && add.length < (strong ? 2 : 1); m--) if (P.has(pos(m)) && (!add.length || add[add.length - 1] - m >= 3)) add.push(m);
      e.n = [...add.reverse().map((m) => ({ m, p: 0 })), ...e.n];
    }
    t += l;
  });
}
function simpleLeft(sc, chords) {
  const H = []; for (const c of chords) { if (sc.pickup && c.t < sc.pickup) continue; const b = bassOf(c.ch, 45), up = [7, 4, 3].map((i) => b + i).find((m) => chordPcs(c.ch).has(pos(m))); for (const m of up && c.len >= 2 * DIV ? [b, up] : [b]) H.push({ m, a: c.t, b: c.t + c.len }); }
  const ev = []; notateLine(sc, ev, H, 0); return ev;
}
/** opts: { target, mel, chords (from plan), semi: 'auto' | number, style, rhythm: 'melody' | 'beat', keep: use the voices that are there, solo } -> { sc, info, out, issues } */
export function arrange(src, o) {
  const Z = TARGETS[o.target], P = o.plan || plan(src, o); if (!Z || !P) return null;
  const sol = SOLOS[o.solo || 0], M = Z.solo ? sol : Z.v ? Z.v[0] : Z.m, can = canKeep(src, o.target), keep = can && o.keep !== false;
  const work = copy(P.work), chords = copy(o.chords || P.chords), [mg, mv] = P.mel.split(':').map(Number);
  // every line that is taken over, top to bottom
  const L0 = keep && Z.v ? voicesOf(src).map((l) => single(src, l.gi, l.v, l.low)) : [single(src, mg, mv)], rng = (k) => (k ? Z.v[k] : M);
  // key: as it is when it fits, else the nearest one with few accidentals
  let s = +o.semi || 0; if (o.semi == null || o.semi === 'auto') {
    let best = null; const N = L0.map(notes);
    for (let q = -6; q <= 6; q++) { const f = Math.abs(fifthsOf(src.fifths || 0, q)), c = N.reduce((a, n, k) => a + octave(n, rng(k), q)[1], 0) / N.length + Math.abs(q) * 0.05 + (q ? 0.22 : 0) + Math.max(0, f - (Z.simple ? 1 : 3)) * (Z.simple ? 0.22 : 0.12); if (!best || c < best[0] - 1e-6) best = [c, q]; }
    s = best[1];
  }
  if (s) { transposeScore(work, s); chords.forEach((c) => { c.ch.r = pos(c.ch.r + s); if (c.ch.b != null) c.ch.b = pos(c.ch.b + s); }); }
  L0.forEach((ev, k) => { shift(ev, s); const [oc] = octave(notes(ev), rng(k)); if (oc) shift(ev, oc); });
  const mel = L0[0]; work.parts[0].staves[0].ev = mel;
  const parts = [], part = ([name, clef, , , , , tr], ev) => { parts.push({ name, staves: [{ clef, ev }], tr }); };
  if (Z.v) {
    part(Z.v[0], mel);
    if (keep) L0.slice(1).forEach((ev, k) => part(Z.v[k + 1], ev));
    else lowerVoices(work, 0, chords, { rhythm: o.rhythm || 'melody', bass: Z.bass !== false, ranges: Z.v.slice(1).map(([, , lo, hi, a, b], k) => [lo, hi, (a + b) / 2, k === Z.v.length - 2 ? 0.02 : 0.03]) }).forEach((ev, k) => part(Z.v[k + 1], ev));
  } else if (Z.left) {
    const MS = measures(work, notes(mel).reduce((a, n) => Math.max(a, n.t + n.len), 0));
    if (keep) { const t = copy(src); if (s) transposeScore(t, s); const r = reduction(t, { from: 'sung' }) || reduction(t, { from: 'all' }); parts.push({ name: 'Klavier', staves: r.part.staves }); }
    else {
      let left; if (Z.simple) left = simpleLeft(work, chords); else { const C = work.pickup ? chords.filter((c) => c.t >= work.pickup) : chords; left = accompany(work, C.length ? C : chords, { calm: 'block', pulse: 'pulse', oompah: 'oompah', arpeggio: 'arpeggio', ballad: 'alberti' }[o.style || 'arpeggio'], 'F'); if (chords.length) thicken(mel, chords, MS); }
      parts.push({ name: 'Klavier', staves: [{ clef: 'G', ev: mel }, { clef: 'F', ev: left }] });
    }
  } else part(M, mel);
  if (Z.piano === 'song') parts.push(pianoPart(work, chords, o.style || 'calm'));
  if (!Z.words) parts.forEach((p) => p.staves.forEach((q) => ['ev', 'v2'].forEach((k) => q[k] && bare(q[k]))));
  const sc = { ...work, parts: parts.map(({ tr, ...p }) => p) };
  if (Z.piano === 'double') { const r = reduction(sc, { from: 'sung' }); if (r) sc.parts.push({ name: 'Klavier', staves: r.part.staves }); }
  // nothing goes on behind the last bar
  const stop = P.L.nMeas ? P.L.mStart[P.L.nMeas - 1] + P.L.mLen[P.L.nMeas - 1] : 0;
  sc.parts.forEach((p) => p.staves.forEach((q) => ['ev', 'v2'].forEach((k) => { const ev = q[k]; if (!ev) return; let t = ev.reduce((a, e) => a + evLen(e), 0); while (ev.length && ev[ev.length - 1].rest && t - evLen(ev[ev.length - 1]) >= stop - 0.5) t -= evLen(ev.pop()); })));
  parts.forEach((p, i) => { if (p.tr) setPartTrans(sc, i, transOf(p.tr)); });
  if (Z.symbols || o.symbols) applyChords(sc.parts[0].staves[0], chords);
  if (!Z.words && !Z.left) sc.sound = 'auto';
  sc.title = `${src.title || 'Neues Stück'} (${Z.solo ? sol[0] + ' und Klavier' : Z.g === 'Chor' ? Z.sub : Z.name})`;
  // what cannot be sung or played
  let out = 0; if (Z.v || !Z.left) lines(sc).slice(0, Z.v ? Z.v.length : 1).forEach((l, k) => { const r = rng(k); out += l.ns.filter((n) => n.m < r[2] || n.m > r[3]).length; });
  const issues = Z.v ? check(sc).filter((x) => /par5|par8/.test(x.type)).length : 0;
  return { sc, semi: s, out, issues, keep };
}
// the lines of a piece from top to bottom; two notes in one staff count as two voices
function voicesOf(sc) { const u = sungLines(sc), l = (u.length > 1 ? u : lines(sc).filter((x) => x.staff.clef !== 'perc' && !x.part.ossia && x.part.auto !== 'reduction')).slice().sort((a, b) => a.gi - b.gi || a.v - b.v); return l.length > 1 && l.every((x) => x.ev.filter((e) => !e.rest && e.n.length > 1).length <= x.ev.length * 0.1) ? (l.every((x) => roleOf(x.name)) ? l : l.sort((a, b) => b.mean - a.mean)) : []; }
/** can the voices that are there be used as they are? */
export function canKeep(sc, target) { const Z = TARGETS[target], n = voicesOf(sc).length; return Z.v ? n === Z.v.length : Z.left && !Z.simple ? n > 2 : false; }
