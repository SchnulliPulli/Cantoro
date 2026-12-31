// Arranging: a piece (a melody, a choir setting, a song with chord symbols …) becomes a piece for other voices or instruments.
// plan(sc, opts) finds melody, chords and key and can be changed step by step; arrange(sc, opts) writes the new score.
import { DIV, evLen, layout, measures, notateLine, setPartTrans, transOf, KINDS, STEPS, STEP_PC, keyAlter, bassSpell } from './editor.js';
import { harmonize, applyChords, chordsOf, voicing, bassOf, chordPcs, transposeScore, barAt, check, modeOf } from './compose.js';
import { enrich, setVoices, enliven, accompaniment, faults, dice, STYLE, TEXTURE, HARMONY } from './satz.js';
export { STYLE, TEXTURE, HARMONY };
import { lines, sungLines, reduction, roleOf } from './choir.js';
import { analyse } from './analysis.js';
import { chorale, hymnlike } from './choral.js';

// [name, clef, lowest, highest, comfortable from, to, transposition]; sounding pitch
const S = ['Sopran', 'G', 60, 79, 64, 75], A = ['Alt', 'G', 55, 74, 58, 69], T = ['Tenor', 'G8', 48, 67, 52, 64], B = ['Bass', 'F', 41, 62, 45, 57];
export const TARGETS = {
  satb: { name: 'Gemischter Chor', sub: 'SATB', g: 'Chor', v: [S, A, T, B], words: true },
  sab: { name: 'Chor mit Männerstimme', sub: 'SAB', g: 'Chor', v: [S, A, ['Männer', 'F', 45, 64, 48, 60]], words: true },
  ssa: { name: 'Frauen- oder Kinderchor', sub: 'SSA', g: 'Chor', v: [['Sopran I', 'G', 60, 79, 65, 76], ['Sopran II', 'G', 58, 76, 62, 72], ['Alt', 'G', 53, 72, 57, 67]], words: true, bass: false },
  ttbb: { name: 'Männerchor', sub: 'TTBB', g: 'Chor', v: [['Tenor I', 'G8', 50, 69, 55, 67], ['Tenor II', 'G8', 47, 66, 52, 63], ['Bariton', 'F', 43, 63, 48, 59], ['Bass', 'F', 38, 60, 41, 53]], words: true },
  barber: { name: 'Barbershop', sub: 'TTBB, Melodie in der 2. Stimme', g: 'Chor', v: [['Tenor', 'G8', 52, 72, 60, 70], ['Lead', 'G8', 46, 67, 52, 63], ['Bariton', 'F', 43, 65, 50, 60], ['Bass', 'F', 38, 60, 42, 53]], words: true, lead: 1 },
  ssatb: { name: 'Großer Chor', sub: 'SSATB, fünfstimmig', g: 'Chor', v: [['Sopran I', 'G', 60, 81, 66, 77], ['Sopran II', 'G', 57, 76, 61, 71], A, T, B], words: true },
  duet: { name: 'Zwei Stimmen', sub: 'Duett', g: 'Chor', v: [['1. Stimme', 'G', 60, 79, 64, 75], ['2. Stimme', 'G', 55, 76, 59, 72]], words: true, bass: false },
  satbp: { name: 'Chor mit Klavier', sub: 'SATB + Klavier', g: 'Chor', v: [S, A, T, B], words: true, piano: 'double' },
  easy: { name: 'Klavier leicht', sub: 'Melodie, links ein bis zwei Töne', g: 'Klavier', m: ['Klavier', 'G', 60, 84, 60, 79], left: true, simple: true },
  piano: { name: 'Klavier', sub: 'Melodie mit Akkorden', g: 'Klavier', m: ['Klavier', 'G', 60, 88, 64, 82], left: true },
  song: { name: 'Gesang mit Klavier', sub: 'Lied mit Begleitung', g: 'Klavier', m: ['Gesang', 'G', 57, 79, 60, 74], words: true, piano: 'song', symbols: true },
  solo: { name: 'Instrument mit Klavier', sub: 'Solo und Begleitung', g: 'Klavier', solo: true, piano: 'song' },
  lead: { name: 'Leadsheet', sub: 'Melodie und Akkordsymbole', g: 'Klavier', m: ['Melodie', 'G', 57, 81, 60, 77], words: true, symbols: true },
  combo: { name: 'Combo', sub: 'Melodie, Klavier, Kontrabass', g: 'Ensemble', solo: true, band: true, symbols: true },
  strings: { name: 'Streichquartett', sub: '2 Violinen, Viola, Cello', g: 'Ensemble', v: [['Violine I', 'G', 55, 91, 67, 84], ['Violine II', 'G', 55, 84, 60, 74], ['Viola', 'C3', 48, 76, 52, 67], ['Violoncello', 'F', 36, 64, 40, 55]] },
  trio: { name: 'Streichtrio', sub: 'Violine, Viola, Cello', g: 'Ensemble', v: [['Violine', 'G', 55, 91, 65, 82], ['Viola', 'C3', 48, 76, 54, 69], ['Violoncello', 'F', 36, 64, 40, 55]] },
  rec: { name: 'Blockflöten', sub: 'Sopran, Alt, Tenor, Bass', g: 'Ensemble', v: [['Sopranblockflöte', 'G', 72, 98, 74, 91], ['Altblockflöte', 'G', 65, 89, 67, 82], ['Tenorblockflöte', 'G', 60, 84, 62, 76], ['Bassblockflöte', 'F', 53, 77, 53, 68]] },
  wood: { name: 'Holzbläser', sub: 'Flöte, Oboe, Klarinette, Fagott', g: 'Ensemble', v: [['Flöte', 'G', 60, 93, 69, 86], ['Oboe', 'G', 58, 86, 62, 77], ['Klarinette in B', 'G', 50, 82, 53, 70, 'B'], ['Fagott', 'F', 34, 65, 40, 55]] },
  brass: { name: 'Blechbläser', sub: '2 Trompeten, Horn, Posaune', g: 'Ensemble', v: [['Trompete in B 1', 'G', 54, 80, 62, 75, 'B'], ['Trompete in B 2', 'G', 54, 77, 58, 70, 'B'], ['Horn in F', 'G', 45, 72, 50, 65, 'F'], ['Posaune', 'F', 40, 64, 43, 57]] },
  brass5: { name: 'Blechbläserquintett', sub: '2 Trompeten, Horn, Posaune, Tuba', g: 'Ensemble', v: [['Trompete in B 1', 'G', 54, 80, 62, 75, 'B'], ['Trompete in B 2', 'G', 54, 77, 59, 70, 'B'], ['Horn in F', 'G', 45, 72, 52, 65, 'F'], ['Posaune', 'F', 40, 67, 48, 60], ['Tuba', 'F', 28, 55, 34, 48]] },
  sax: { name: 'Saxophone', sub: 'Sopran, Alt, Tenor, Bariton', g: 'Ensemble', v: [['Sopransaxophon in B', 'G', 56, 85, 62, 77, 'B'], ['Altsaxophon in Es', 'G', 49, 80, 57, 70, 'EsA'], ['Tenorsaxophon in B', 'G', 44, 75, 50, 64, 'BT'], ['Baritonsaxophon in Es', 'G', 37, 68, 41, 56, 'EsB']] },
  orch: { name: 'Kleines Orchester', sub: 'Holz, Hörner, Streicher', g: 'Orchester', orch: 'strings' },
  sinf: { name: 'Großes Orchester', sub: 'Holz, Blech, Pauken, Streicher', g: 'Orchester', orch: 'strings', big: true },
  chorch: { name: 'Chor mit Orchester', sub: 'SATB und kleines Orchester', g: 'Orchester', orch: 'satb', words: true },
  chstr: { name: 'Chor mit Streichern', sub: 'SATB, Streicher, Kontrabass', g: 'Orchester', orch: 'satb', only: true, words: true },
};
export const SOLOS = [['Flöte', 'G', 60, 93, 67, 86], ['Violine', 'G', 55, 91, 64, 83], ['Oboe', 'G', 58, 86, 62, 79], ['Klarinette in B', 'G', 50, 84, 58, 77, 'B'], ['Altsaxophon in Es', 'G', 49, 80, 55, 75, 'EsA'], ['Trompete in B', 'G', 54, 81, 60, 76, 'B'], ['Horn in F', 'G', 45, 74, 53, 70, 'F'], ['Posaune', 'F', 40, 69, 46, 65], ['Violoncello', 'F', 36, 72, 43, 64], ['Blockflöte', 'G', 72, 98, 72, 93]];
/** a target with everything the page wants to know; an orchestra is set in four voices first */
export const targetOf = (k) => (TARGETS[k] && TARGETS[k].orch ? { ...TARGETS[TARGETS[k].orch], ...TARGETS[k] } : TARGETS[k]);
export const hasStyle = (t) => !!((TARGETS[t].left && !TARGETS[t].simple) || TARGETS[t].piano || TARGETS[t].band);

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
  ev.forEach((e) => { for (const k of ['ch', 'clef', 'fing', 'stem', 'beam', 'chord', 'ped', 'pedE', 'ott', 'ottE', 'rp', 'sx', 'fb', 'gliss', 'x', 'cue']) delete e[k]; if (!e.rest) { const n = e.n.reduce((a, x) => (low ? x.m < a.m : x.m > a.m) ? x : a); e.n = [{ m: n.m + sh, p: sh ? 0 : n.p || 0 }]; } });
  ev.forEach((e, i) => { if (e.tie && (!ev[i + 1] || ev[i + 1].rest || ev[i + 1].n[0].m !== e.n[0].m)) delete e.tie; });
  return ev;
}
const base = (sc, parts) => { const o = { ...copy({ ...sc, parts: [], scan: undefined }), parts }; ['scan', 'muted', 'sound', 'brk'].forEach((k) => delete o[k]); Object.values(o.meas || {}).forEach((m) => delete m.brk); return o; };
const staffN = (sc) => sc.parts.flatMap((p) => p.staves);
/** melody, chords and where they come from. opts: { mel: 'gi:v', per: 'measure' | 'half' | 'beat' | 'choral' | 'auto', fresh: always harmonise anew, choral: a hymn tune may get a chord on every beat } */
export function plan(sc, { mel = null, per = 'auto', fresh = false, choral = false } = {}) {
  const M = melodies(sc); if (!M.length) return null; const m = M.find((x) => x.gi + ':' + x.v === mel) || M[0], work = base(sc, [{ name: 'Melodie', staves: [{ clef: 'G', ev: single(sc, m.gi, m.v) }] }]);
  const L = layout(work), end = L.nMeas ? L.mStart[L.nMeas - 1] + L.mLen[L.nMeas - 1] : 0; let from = 'neu', C = [];
  const st = staffN(sc), sym = st.map((s, gi) => [gi, (s.ev || []).filter((e) => e.ch && KINDS[e.ch.k]).length]).sort((a, b) => b[1] - a[1])[0];
  if (!fresh && sym && sym[1] > 1) { C = chordsOf(sc, sym[0]); from = 'symbole'; }
  else if (!fresh && M.length > 2) { const an = analyse(sc, { symbols: 'off' }); if (an && an.chords.length) { C = an.chords.map((c) => ({ t: c.t, len: c.end - c.t, ch: { ...c.ch } })); from = 'noten'; } }
  if (!C.length) {
    const ns = notes(work.parts[0].staves[0].ev).map((n) => ({ a: n.t, b: n.t + n.len, m: n.m })), MS = measures(work, end); from = 'neu';
    if (per === 'choral' || (per === 'auto' && choral && hymnlike(ns, MS))) { from = 'choral'; C = chorale(ns, MS, end, modeOf(work, 0) === 'minor').map((c) => ({ ...c, ch: c.ch.k === 'maj7' && !ns.some((n) => n.a < c.t + c.len && n.b > c.t && (n.m - c.ch.r + 132) % 12 === 11) ? { ...c.ch, k: 'maj' } : c.ch, set: true })); }
    else C = harmonize(work, 0, per === 'auto' ? 'half' : per).map((c) => ({ t: c.t, len: c.len, ch: c.ch }));
  }
  C = C.filter((c) => c.t < end).sort((a, b) => a.t - b.t);
  // chord by chord and bar by bar, so that every one can be changed on its own
  const out = []; C.forEach((c, i) => { const e = Math.min(end, i + 1 < C.length ? C[i + 1].t : end); for (let t = i ? c.t : 0; t < e;) { const k = L.measAt(t + 0.01), b = Math.min(e, L.mStart[k] + L.mLen[k]); if (b <= t) break; out.push({ t, len: b - t, m: k, ch: { r: c.ch.r, k: c.ch.k, ...(c.ch.b != null ? { b: c.ch.b } : {}) }, ...(c.set ? { set: true } : {}) }); t = b; } });
  return { mel: m.gi + ':' + m.v, list: M, work, chords: out, from, L };
}

// ----- the new score -----
const weigh = (ns, [, , lo, hi, a, b]) => { let c = 0, w = 0; for (const n of ns) { c += n.len * (n.m < lo ? 5 + (lo - n.m) : n.m > hi ? 5 + (n.m - hi) : n.m < a ? (a - n.m) * 0.12 : n.m > b ? (n.m - b) * 0.12 : 0); w += n.len; } return w ? c / w : 0; };
const notes = (ev) => { let t = 0; const o = []; for (const e of ev) { const l = evLen(e); if (!e.rest) o.push({ m: e.n[0].m, len: l || 1, t }); t += l; } return o; };
const octave = (ns, r, s = 0) => [0, -12, 12, -24, 24].map((o) => [o, weigh(ns.map((n) => ({ ...n, m: n.m + s + o })), r) + Math.abs(o) * 0.01]).reduce((a, x) => (x[1] < a[1] ? x : a));
const shift = (ev, s) => ev.forEach((e) => e.n.forEach((n) => { n.m += s; if (s % 12) n.p = 0; }));
const bare = (ev) => ev.forEach((e) => Object.keys(e).forEach((k) => { if (/^(ly(r|\d)|lx\d?|syl)$/.test(k)) delete e[k]; }));

// ----- form: phrases, verses, introduction, ending -----
const LYK = /^(lyr|ly\d|lx\d?|syl)$/, LAY = new Set(['repS', 'repE', 'repSE', 'repB']);
const total = (ev) => ev.reduce((a, e) => a + evLen(e), 0);
/** where the phrases start: [{ a, b, m0, m1 }] about eight bars each, at rests, long notes, double bars and rehearsal marks */
export function phrases(sc, ev, L) {
  const N = L.nMeas, end = L.mStart[N - 1] + L.mLen[N - 1], step = N <= 6 ? N : N < 14 ? 4 : 8, ns = notes(ev), off = sc.pickup ? 1 : 0, cut = [0]; if (N <= 6) return [{ a: 0, b: end, m0: 0, m1: N - 1 }];
  // how good a new phrase would start with the note at t
  const good = (t) => { const i = ns.findIndex((n) => n.t >= t - 1), p = ns[i - 1], n = ns[i]; if (!p || !n) return -1; return (n.t - p.t) / DIV + (n.t > p.t + p.len ? 1.5 : 0); };
  for (let m = off + step; m <= N - 2;) {
    let best = null; for (const q of step === 8 ? [0, -1, 1, 2, -2, -4] : [0, -1, 1]) { const k = m + q; if (k <= off || k >= N - 1 || L.mStart[k] - cut[cut.length - 1] < 3 * L.mLen[k]) continue; const A = (sc.meas || {})[k] || {}, B = (sc.meas || {})[k - 1] || {}, bar = L.mStart[k], mark = A.mark || /double|rep|final/.test(B.bar || '') || /repS/.test(A.bar || '') ? 5 : 0;
      // the phrase may begin with an upbeat before the bar line
      for (const n of ns) { if (n.t > bar) break; if (n.t < bar - L.mLen[k] / 2) continue; const g = good(n.t) + mark - Math.abs(q) * 0.45 - (bar - n.t) / DIV * 0.3; if (!best || g > best[0]) best = [g, n.t, k]; } }
    if (!best) { m += step; continue; } cut.push(best[1]); m = best[2] + step; if (N - m < step / 2) break;
  }
  return cut.map((a, i) => { const b = i + 1 < cut.length ? cut[i + 1] : end; return { a, b, m0: Math.max(0, L.measAt(a + (i ? DIV * 1.01 : 0))), m1: L.measAt(b - 1) }; }).map((p, i, A) => ({ ...p, m1: i + 1 < A.length ? Math.max(p.m0, A[i + 1].m0 - 1) : N - 1 }));
}
export const FORMS = { orig: 'Wie im Original', same: 'Durchgehend gleich', build: 'Steigerung bis zum Schluss', contrast: 'Leise Strophe, voller Refrain', arch: 'Bogen: ruhig, groß, ruhig' };
export const ENDS = { plain: 'Wie im Original', rit: 'Langsamer werden', echo: 'Letzte Zeile leise wiederholen', amen: 'Mit Amen-Schluss (IV–I)' };
const DYN = ['p', 'mp', 'mf', 'f', 'ff'];
/** what every phrase gets. -> [{ tex, dyn }] ; n phrases in one pass, pass k of all */
function scheme(form, n, passes, voices, K, plain) {
  const all = n * passes, out = [];
  for (let i = 0; i < all; i++) {
    const x = all > 1 ? i / (all - 1) : 1, end = i === all - 1; let tex = plain, d = 2;
    if (form === 'build') { tex = all === 1 ? 'flow' : x < 0.2 ? (K > 2 ? 'two' : 'hold') : x < 0.45 ? 'hold' : x < 0.65 ? 'hymn' : end || x > 0.85 ? 'flow' : 'tenor'; d = 1 + Math.round(x * 2); }
    else if (form === 'contrast') { const hi = i % 2 === 1; tex = hi ? (i % 4 === 3 ? 'flow' : 'hymn') : i % 4 === 2 ? 'tenor' : 'hold'; d = hi ? 3 : 1; }
    else if (form === 'arch') { const y = 1 - Math.abs(2 * x - 1); tex = all === 1 ? 'flow' : y < 0.3 ? 'hold' : y < 0.75 ? 'hymn' : 'flow'; d = 1 + Math.round(y * 2); }
    else if (form === 'orig') tex = 'orig';
    out.push({ tex: voices ? tex : null, dyn: d });
  }
  return out;
}
const STYLED = (style) => ({ calm: 'calm', pulse: 'calm', oompah: 'calm', arpeggio: 'calm', ballad: 'calm', romantic: 'arpeggio', pop: 'ballad', gospel: 'calm', bossa: 'calm', swing: 'calm' }[style] || 'calm');

const sylls = { hold: 'uh', pulse: 'dm' };
// notes from ticks a to b as events that start at a
function piece(sc, ns, a, b, words, slurs = true) {
  const ev = [], L = ns.filter((n) => n.b > a && n.a < b).map((n) => ({ ...n, a: Math.max(a, n.a), b: Math.min(b, n.b) })); if (b <= a) return ev;
  notateLine(sc, ev, [...L.map((n) => ({ m: n.m, a: n.a - a, b: n.b - a })), { m: 1, a: b - a, b: b - a + DIV }], a);
  let t = a, i = 0; const out = [];
  for (const e of ev) {
    if (t >= b - 1) break; const l = evLen(e); let n = L[i]; while (n && n.b <= t + 1) n = L[++i];
    if (!e.rest && n) { if (Math.abs(n.a - t) < 1.5) { if (n.src) for (const k of Object.keys(n.src)) if (LYK.test(k) ? words : n.keep && !/^(d|dots|n|rest|tie|tup)$/.test(k)) e[k] = copy(n.src[k]); if (n.word) e.lyr = n.word; if (slurs && n.slS) e.slS = true; if (n.art) e.art = [...n.art]; } if (slurs && n.slE && t + l >= n.b - 1.5) e.slE = true; }
    out.push(e); t += l;
  }
  return out;
}
// the events between two ticks (they start and end there), else cut from notes
function cutEv(sc, ev, a, b) {
  let t = 0, i = 0; while (i < ev.length && t < a - 0.5) t += evLen(ev[i++]); const out = []; let z = t; if (Math.abs(t - a) > 0.5) return null; while (i < ev.length && z < b - 0.5) { out.push(copy(ev[i])); z += evLen(ev[i++]); } if (z > b + 0.5) return null; if (z < b - 0.5) out.push(...piece(sc, [], z, b)); return out;
}
// events -> notes, tied ones as one
function toNotes(ev) {
  const o = []; let t = 0, tied = false; for (const e of ev) { const l = evLen(e); if (!e.rest) { const p = o[o.length - 1], m = e.n[e.n.length - 1].m; if (tied && p && p.m === m) p.b = t + l; else o.push({ m, a: t, b: t + l, src: e, syl: !!e.lyr }); tied = !!e.tie; } else tied = false; t += l; } return o;
}
const fitTo = (ns, r) => octave(ns.map((n) => ({ m: n.m, len: n.b - n.a })), r);

/** ready-made mixtures: one tap sets the form, chords, movement, accompaniment and ending */
export const RECIPES = {
  plain: ['Schlicht', { form: 'auto', harm: 'plain', move: 0, style: '', thick: 'chord', intro: false, end: 'plain' }],
  classic: ['Klassisch', { form: 'same', harm: 'classic', move: 0.6, style: 'arpeggio', thick: 'chord', intro: false, end: 'plain' }],
  festive: ['Festlich', { form: 'build', harm: 'classic', move: 0.7, style: 'gospel', thick: 'full', intro: true, end: 'rit' }],
  romantic: ['Romantisch', { form: 'arch', harm: 'romantic', move: 0.8, style: 'romantic', thick: 'chord', intro: true, end: 'rit' }],
  calm: ['Andächtig', { form: 'arch', harm: 'classic', move: 0.35, style: 'calm', thick: 'chord', intro: false, end: 'amen' }],
  pop: ['Pop-Ballade', { form: 'build', harm: 'pop', move: 0.35, style: 'pop', thick: 'chord', intro: true, end: 'echo' }],
  jazz: ['Jazz', { form: 'contrast', harm: 'jazz', move: 0.6, style: 'swing', thick: 'chord', intro: true, end: 'rit' }],
};
/** opts: { target, plan, chords, mel, semi: 'auto' | number, style, solo, keep, form, tex: { index: name }, harm, move: 0…1, passes, lift, intro, end, symbols, seed }
 *  -> { sc, semi, out, issues, keep, sections, notes } */
export function arrange(src, o) {
  const Z = TARGETS[o.target], P = o.plan || plan(src, o); if (!Z || !P) return null;
  if (Z.orch) return orchestrate(arrange(src, { ...o, plan: P, target: Z.orch }), Z, src);
  const sol = SOLOS[o.solo || 0], M = Z.solo ? sol : Z.v ? Z.v[Z.lead || 0] : Z.m, can = canKeep(src, o.target), form = o.form && o.form !== 'auto' ? o.form : can && Z.v ? 'orig' : 'same', keep = can && !Z.v && o.keep !== false, seed = o.seed || 1;
  const work = copy(P.work), base0 = copy(o.chords || P.chords), [mg, mv] = P.mel.split(':').map(Number), jumps = Object.values(work.meas || {}).some((m) => m.nav || m.toCoda || m.volta), said = [];
  // every line that is taken over, top to bottom
  const L0 = can && Z.v ? voicesOf(src).map((l) => single(src, l.gi, l.v, l.low)) : [single(src, mg, mv)], rng = (k) => (k ? Z.v[k] : M);
  // key: as it is when it fits, else the nearest one with few accidentals
  const passes = jumps || keep || !P.L.nMeas ? 1 : Math.max(1, Math.min(4, o.passes || 1)), lift = passes > 1 ? +o.lift || 0 : 0;
  let s = +o.semi || 0; if (o.semi == null || o.semi === 'auto') {
    let best = null; const N = (form === 'orig' ? L0 : L0.slice(0, 1)).map(notes);
    for (let q = -6; q <= 6; q++) { const f = Math.abs(fifthsOf(src.fifths || 0, q)), c = N.reduce((a, n, k) => a + octave(n, rng(k), q + lift / 2)[1], 0) / N.length + Math.abs(q) * 0.05 + (q ? 0.22 : 0) + Math.max(0, f - (Z.simple ? 1 : 3)) * (Z.simple ? 0.22 : 0.12); if (!best || c < best[0] - 1e-6) best = [c, q]; }
    s = best[1];
  }
  if (s) { transposeScore(work, s); base0.forEach((c) => { c.ch.r = pos(c.ch.r + s); if (c.ch.b != null) c.ch.b = pos(c.ch.b + s); }); }
  L0.forEach((ev, k) => { shift(ev, s); const [oc] = octave(notes(ev), rng(k)); if (oc) shift(ev, oc); });
  if (keep) return finish(keepPiano());

  // ----- the whole form on one time line -----
  const L = P.L, N = L.nMeas, E0 = L.mStart[N - 1] + L.mLen[N - 1], pick = work.pickup || 0, bar0 = L.mLen[Math.min(N - 1, pick ? 1 : 0)], off0 = pick ? 1 : 0, full = N - off0;
  const wantIntro = (Z.piano || Z.band) && o.intro && !jumps && full >= 6 ? (o.intro === true ? (full >= 12 ? 4 : 2) : +o.intro) : 0, K = Z.v ? Z.v.length : 1;
  const lastSound = Math.max(...L0.map((ev) => notes(ev).reduce((a, n) => Math.max(a, n.t + n.len), 0))), lastLen = L.mLen[N - 1], shortEnd = pick && lastSound <= E0 - pick + 0.5;
  const meas = {}, lines0 = L0.map(() => []), chords = [], secs = [], ph = phrases(work, L0[0], L); let T = 0, mi = 0; // T: time so far, mi: bars so far
  const addMeas = (m, x) => { const c = { ...copy(x) }; if (Object.keys(c).length) meas[m] = { ...(meas[m] || {}), ...c }; };
  const clip = (ev, a, b) => cutEv(work, ev, a, b) || piece(work, toNotes(ev).map((n) => ({ ...n, keep: true })), a, b, true);
  const reps = Object.values(work.meas || {}).some((m) => /repE|repSE|repB/.test(m.bar || '')); // the verses belong to the repeats then
  const introLen = wantIntro ? wantIntro * bar0 - pick : 0, introAt = wantIntro ? L.mStart[Math.max(0, N - wantIntro)] : 0;
  if (wantIntro) { L0.forEach((_, k) => lines0[k].push(...piece(work, [], 0, introLen))); for (const c of base0) if (c.t + c.len > introAt && c.t - introAt < introLen) chords.push({ t: Math.max(0, c.t - introAt), len: Math.min(introLen, c.t + c.len - introAt) - Math.max(0, c.t - introAt), ch: { ...c.ch }, own: c.own }); secs.push({ a: 0, b: introLen, kind: 'intro' }); T = introLen; mi = wantIntro - (pick ? 1 : 0); said.push(`Vorspiel mit ${wantIntro} Takten aus dem Schluss des Liedes`); }
  const plans = scheme(form, ph.length, passes, !!Z.v, K, o.move === 0 ? 'hymn' : 'flow'); let modul = 0;
  for (let p = 0; p < passes; p++) {
    const up = p === passes - 1 && passes > 1 ? lift : 0, a0 = 0, first = p === 0, z = p < passes - 1 && shortEnd ? E0 - pick : E0; // the upbeat of the next verse belongs to the last bar
    if (p) { if (pick && !shortEnd) { const w = lastLen - pick; for (const l of lines0) l.push(...piece(work, [], T, T + w)); chords.push({ t: T, len: w, ch: { ...base0[base0.length - 1].ch, r: pos(base0[base0.length - 1].ch.r + modul) } }); T += w; mi++; } }
    const D = T - a0, mShift = first && !wantIntro ? 0 : pick ? mi - (first ? 0 : 1) : mi;
    for (let m = 0; m < N; m++) { const A = copy((work.meas || {})[m] || {}); if (!first) { delete A.mark; delete A.tempo; if (!m && !A.key) A.key = null; } if (A.key != null) A.key = up ? fifthsOf(A.key, up) : A.key; if (A.key === null) delete A.key; if (m === N - 1 && p < passes - 1 && !/rep/.test(A.bar || '')) A.bar = 'double'; if (!first || wantIntro) { if (m === off0 && up) A.key = fifthsOf(work.fifths || 0, up); if (m === off0 && !first && !up && Object.values(work.meas || {}).some((x) => x.key != null)) A.key = work.fifths || 0; if (m === off0 && Object.values(work.meas || {}).some((x) => x.time) && !A.time) A.time = [work.beats, work.beatType]; } if (pick && !m && (!first || wantIntro)) { delete A.bar; delete A.time; } addMeas(m + mShift, A); }
    if (first && wantIntro && Object.values(work.meas || {}).some((m) => /repE|repSE/.test(m.bar || ''))) { const A = meas[off0 + mShift] || {}; if (!LAY.has(A.bar)) meas[off0 + mShift] = { ...A, bar: 'repS' }; }
    L0.forEach((ev, k) => { const c = clip(ev, 0, z); if (up) shift(c, up); if (passes > 1 && !reps) c.forEach((e) => { if (!p && !e.lyr) for (let q = 2; q <= 9; q++) if (e['ly' + q]) { e.lyr = e['ly' + q]; break; } if (p && (e.lyr || e['ly' + (p + 1)])) { const v = e['ly' + (p + 1)]; if (v) e.lyr = v; } for (let q = 2; q <= 9; q++) { delete e['ly' + q]; delete e['lx' + q]; } }); lines0[k].push(...c); });
    base0.forEach((c) => { if (c.t < z) chords.push({ ...c, t: c.t + D, len: Math.min(z, c.t + c.len) - c.t, ch: { ...c.ch, r: pos(c.ch.r + up), ...(c.ch.b != null ? { b: pos(c.ch.b + up) } : {}) } }); });
    ph.forEach((q, i) => { const k = p * ph.length + i, t = plans[k]; secs.push({ a: q.a + D, b: Math.min(z, q.b) + D, kind: 'part', i: k, pass: p, m0: q.m0, m1: q.m1, dyn: t.dyn, tex: Z.v ? tex1((o.tex || {})[k] || t.tex) : null, style: (o.tex || {})[k] && STYLE[(o.tex || {})[k]] ? o.tex[k] : null }); });
    T = D + z; mi = mShift + N; modul = up;
  }
  function tex1(t) { if (t === 'orig' && L0.length < 2) t = 'hymn'; if (!TEXTURE[t] && t !== 'orig') t = 'hymn'; return t; }
  if (passes > 1) said.push(`${passes} Strophen${lift ? `, die letzte ${lift === 1 ? 'einen Halbton' : 'einen Ganzton'} höher` : ''}`);
  // ending
  const END = o.end || 'plain', tail = []; let nBars = mi; const keyEnd = fifthsOf(work.fifths || 0, modul), minor = src.mode === 'minor', tonic = pos(keyEnd * 7 + (minor ? 9 : 0));
  if (END === 'echo' && !jumps && full >= 6) {
    const q = Math.min(4, full >= 12 ? 4 : 2), last = ph[ph.length - 1]; let a = L.mStart[N - q]; // with its upbeat
    const x = notes(L0[0]).filter((n) => n.t < a && n.t >= a - bar0 / 2).pop(); void x; void last; const z = E0, D = T - a;
    L0.forEach((ev, k) => { const c = clip(ev, a, z); if (modul) shift(c, modul); lines0[k].push(...c); }); base0.forEach((c) => { const u = Math.max(a, c.t), w = Math.min(z, c.t + c.len); if (w > u) chords.push({ t: u + D, len: w - u, ch: { ...c.ch, r: pos(c.ch.r + modul), ...(c.ch.b != null ? { b: pos(c.ch.b + modul) } : {}) } }); });
    const fin = (meas[nBars - 1] || {}).bar; if (fin === 'final') delete meas[nBars - 1].bar; secs.push({ a: T, b: T + z - a, kind: 'end', dyn: 0, tex: Z.v ? 'hymn' : null }); T += z - a; nBars += q; said.push('die letzte Zeile kommt leise noch einmal');
  } else if (END === 'amen' && !jumps) {
    const n = toNotes(lines0[0]), top = n[n.length - 1], w = L.mLen[N - 1], f = pos(tonic + 5), near = (pcs) => { let b = top.m; for (let d = 0; d < 12; d++) for (const x of [top.m - d, top.m + d]) if (pcs.includes(pos(x))) return x; return b; };
    const m1 = near([f, pos(f + 9), pos(f + 8), tonic]), m2 = near([tonic]); lines0.forEach((l, k) => l.push(...piece(work, k ? [] : [{ m: m1, a: T, b: T + w, word: Z.words ? 'A-' : null }, { m: m2, a: T + w, b: T + 2 * w, word: Z.words ? 'men' : null }], T, T + 2 * w)));
    chords.push({ t: T, len: w, ch: { r: f, k: minor ? 'min' : 'maj' }, own: true }, { t: T + w, len: w, ch: { r: tonic, k: 'maj' }, own: true }); if ((meas[nBars - 1] || {}).bar === 'final') delete meas[nBars - 1].bar; secs.push({ a: T, b: T + 2 * w, kind: 'end', dyn: 1, tex: Z.v ? 'hymn' : null, amen: true }); T += 2 * w; nBars += 2; said.push('Amen-Schluss (IV–I)');
  }
  work.meas = meas; if (wantIntro) delete work.pickup; if (nBars) meas[nBars - 1] = { ...(meas[nBars - 1] || {}), bar: LAY.has((meas[nBars - 1] || {}).bar) ? meas[nBars - 1].bar : 'final' };
  work.parts[0].staves[0].ev = lines0[0]; const MS = measures(work, T);
  // ----- richer chords -----
  const melN = toNotes(lines0[0]), harm = Z.simple ? 'plain' : o.harm || 'plain', col = harm === 'jazz' || harm === 'pop';
  let C = enrich(work, melN, chords.filter((c) => c.len > 0), harm, dice(seed)); if (!C.length) C = [{ t: 0, len: T, m: 0, ch: { r: tonic, k: minor ? 'min' : 'maj' } }]; if (harm !== 'plain' && !(Z.v && secs.every((q) => q.tex === 'orig'))) said.push(`Akkorde: ${HARMONY[harm].split(':')[0].toLowerCase()}`);
  const inS = (q) => { const r = C.filter((c) => c.t < q.b && c.t + c.len > q.a).map((c) => ({ ...c, t: Math.max(c.t, q.a), len: Math.min(c.t + c.len, q.b) - Math.max(c.t, q.a) })); return r; }, words = Z.words && melN.some((n) => n.syl);
  // ----- voices -----
  const parts = [], part = ([name, clef, , , , , tr], ev) => { parts.push({ name, staves: [{ clef, ev }], tr }); }, much = o.move == null ? 0.6 : o.move, r2 = dice(seed + 17);
  const R3 = Z.v && Z.v.map(([, , lo, hi, a, b]) => [lo, hi, (a + b) / 2]), out = Z.v ? Z.v.map(() => []) : []; let seam = null;
  if (Z.v) for (const q of secs) {
    const mel = melN.filter((n) => n.a >= q.a - 0.5 && n.a < q.b), CH = inS(q), rest = (k) => out[k].push(...piece(work, [], q.a, q.b)); let tx = q.tex; const prev = seam; seam = null; if (q.kind === 'intro' || !mel.length || !CH.length) { Z.v.forEach((_, k) => rest(k)); continue; }
    if (tx === 'orig') { Z.v.forEach((_, k) => out[k].push(...(cutEv(work, lines0[k], q.a, q.b) || piece(work, toNotes(lines0[k]).map((n) => ({ ...n, keep: true })), q.a, q.b, true)))); continue; }
    if (tx === 'unison') { const own = cutEv(work, lines0[0], q.a, q.b); Z.v.forEach((v, k) => { const e = copy(own), [oc] = k ? fitTo(mel, v) : [0]; if (oc) shift(e, oc); out[k].push(...e); }); continue; }
    const ld = Z.lead || 0; let at = ld, m2 = mel, d = 0; if (tx === 'tenor' && !ld) { at = Z.mid ?? (K > 3 ? 2 : 1); if (at >= K) at = 0; if (at) { const [oc, c] = fitTo(mel, Z.v[at]); if (c > 1.2) { at = 0; tx = 'flow'; } else { d = oc; m2 = mel.map((n) => ({ ...n, m: n.m + oc })); } } }
    if (tx === 'two' && K > 2) { // melody and one more voice, the others wait
      const w = setVoices(work, mel, CH, { ranges: [R3[ld], R3[ld + 1]], how: 'melody', bass: false, rnd: r2, words }); out[ld].push(...cutEv(work, lines0[0], q.a, q.b)); out[ld + 1].push(...piece(work, w[1], q.a, q.b, Z.words)); for (let k = 0; k < K; k++) if (k !== ld && k !== ld + 1) rest(k); q.at = ld; continue;
    }
    const held = tx === 'hold' || tx === 'pulse'; let w = setVoices(work, m2, CH, { ranges: R3, at, how: held ? 'chord' : 'melody', bass: Z.bass !== false && at !== K - 1, rnd: r2, words: words && !held, colour: col, prev: prev && prev.at === at ? prev : null }); seam = { ...w.end, at };
    if (tx === 'flow' || tx === 'tenor' || tx === 'two') { let best = null; for (let n = 0; n < 8 && !(best && !best[0]); n++) { const u = enliven(work, w, at, { much: tx === 'flow' ? much : much * 0.6, rnd: dice(seed + 17 + q.i * 7 + n * 31), words }), f = faults(u); if (!best || f < best[0]) best = [f, u]; } w = best[1]; }
    if (held) w = w.map((l, k) => { if (k === at) return l; const h = Z.words ? sylls[tx] : null; if (tx === 'hold') return breathe(l, mel).map((n, i) => ({ ...n, src: null, word: h && (!i || l[i - 1] === undefined || n.fresh) ? h : null })); const x = []; for (const n of l) { const beat = barAt(MS, n.a).beat, st = beat > DIV ? DIV / 2 : beat; for (let t = n.a; t < n.b; t += st) x.push({ m: n.m, a: t, b: Math.min(n.b, t + st), word: h, art: !Z.words ? ['staccato'] : null }); } return x; });
    w.forEach((l, k) => out[k].push(...(k === at ? (() => { const e = cutEv(work, lines0[0], q.a, q.b); if (d) shift(e, d); return e; })() : piece(work, l, q.a, q.b, Z.words && !held))));
    q.at = at; q.tex = tx;
  } else out.push(lines0[0]);
  function breathe(l, mel) { return l.map((n) => { const p = mel.findIndex((x) => x.a >= n.a - 0.5); return { ...n, fresh: p > 0 && mel[p].a - mel[p - 1].b > 1 }; }); }
  if (Z.v) out.forEach((ev, k) => part(Z.v[k], ev)); else part(M, out[0]);
  // ----- dynamics: from the piece, else from the form -----
  const own = lines0[0].filter((e) => e.dyn).length > 1, marks = (o.dyn !== false && !own && (form !== 'same' && form !== 'orig' || passes > 1 || END !== 'plain' || wantIntro));
  const S0 = secs.filter((q) => q.kind !== 'intro'), at = (ev, t) => { let x = 0; for (const e of ev) { if (!e.rest && x >= t - 0.5) return e; x += evLen(e); } return null; };
  const lev = (q) => (q.dyn == null ? 2 : q.dyn), setDyn = (ev, k) => S0.forEach((q, i) => { const e = at(ev, q.a), n = S0[i + 1]; if (!e) return; const v = Math.max(0, Math.min(4, lev(q) - (k ? 1 : 0))); if (!i || lev(S0[i - 1]) !== lev(q)) e.dyn = DYN[v]; if (n && Math.abs(lev(n) - lev(q)) >= 1 && n.b - n.a > 0) { const L2 = []; let x = 0; for (const f of ev) { if (x >= n.a - bar0 && x < n.a && !f.rest) L2.push(f); x += evLen(f); } if (L2.length > 1) { L2[0].hp = lev(n) > lev(q) ? 'cresc' : 'dim'; L2[L2.length - 1].hpE = true; } } });
  if (marks) out.forEach((ev, k) => { ev.forEach((e) => { delete e.dyn; }); setDyn(ev, Z.v ? (secs.find((q) => q.at === k) ? 0 : k) : 0); });
  if (own && Z.v) out.forEach((ev, k) => { if (!k) return; const O = {}; let x = 0; lines0[0].forEach((e) => { for (const y of ['dyn', 'hp', 'hpE']) if (e[y]) (O[x] = O[x] || {})[y] = e[y]; x += evLen(e); }); x = 0; const T2 = ev.map((e) => { const t = x; x += evLen(e); return t; }); Object.entries(O).forEach(([t, y]) => { const i = T2.findIndex((z, n) => z >= +t - 0.5 && !ev[n].rest); if (i >= 0) for (const [p, v] of Object.entries(y)) if (!ev[i][p]) ev[i][p] = v; }); });
  if (END !== 'plain' && END !== 'amen') { const t = MS.starts[Math.max(0, nBars - 2)], e = at(out[0], t) || out[0].find((x) => !x.rest); if (e && !e.txt) e.txt = 'rit.'; }
  if (END !== 'plain') { out.forEach((ev) => { const e = ev.filter((x) => !x.rest).pop(); if (e && !e.tie) e.art = [...new Set([...(e.art || []), 'fermata'])]; }); if (END === 'rit') said.push('Schluss mit rit. und Fermate'); }
  // ----- piano, bass -----
  const from = wantIntro ? 0 : pick, style = o.style || (Z.left ? 'arpeggio' : 'calm'), free = Z.piano === 'song' || (Z.piano === 'double' && o.style && o.style !== 'double');
  const accomp = (fillTo) => { const r = [], l = [], r3 = dice(seed + 5); secs.forEach((q, i) => { const CH = inS(q); if (!CH.length) return; const st = q.style || (form === 'build' && !q.style && S0.length > 2 && i < 2 && q.kind === 'part' ? STYLED(style) : q.kind === 'intro' ? (style === 'calm' ? 'calm' : style) : style), last = i === secs.length - 1; const x = accompaniment(work, last ? CH : [...CH, { t: q.b, len: 0.001, m: 0, ch: (C.find((c) => c.t >= q.b) || CH[CH.length - 1]).ch }], st, { fill: fillTo && q.kind !== 'intro' ? melN.filter((n) => n.a >= q.a && n.b <= q.b) : null, loud: lev(q) >= 3 && q.kind === 'part', rnd: r3, from }); r.push(...x.r.filter((n) => n.a < q.b - 1)); l.push(...x.l.filter((n) => n.a < q.b - 1)); }); return { r, l }; };
  const hand = (H) => { const ev = []; notateLine(work, ev, H, 0); return ev; };
  if (Z.left) {
    if (Z.simple) parts.push({ name: 'Klavier', staves: [{ clef: 'G', ev: parts.pop().staves[0].ev }, { clef: 'F', ev: simpleLeft(work, C.filter((c) => c.t >= from)) }] });
    else { const { l } = accomp(false), mel = parts.pop().staves[0].ev, thick = o.thick || 'chord'; if (thick !== 'single') thicken(mel, C, MS, thick, secs); parts.push({ name: 'Klavier', staves: [{ clef: 'G', ev: mel }, { clef: 'F', ev: hand(handOf(style, l)) }] }); }
  } else if (free || Z.band) {
    const { r, l } = accomp(o.fill !== false && !Z.v); if (wantIntro) { // the introduction plays the tune
      const [oc] = fitTo(toNotes(L0[0]), ['', '', 62, 86, 67, 82]), t = toNotes(L0[0]).filter((n) => n.b > introAt && n.a < introAt + introLen).map((n) => ({ m: n.m + oc, a: Math.max(0, n.a - introAt), b: Math.min(introLen, n.b - introAt) })); for (const n of t) { const c = r.filter((x) => x.a <= n.a && x.b > n.a); void c; } const under = C.filter((c) => c.t < introLen); for (let i = r.length - 1; i >= 0; i--) if (r[i].a < introLen) r.splice(i, 1);
      t.forEach((n) => { r.push(n); const c = under.filter((x) => x.t <= n.a).pop(); if (c && n.b - n.a >= DIV) { const Q = chordPcs(c.ch); for (let m = n.m - 3, k = 0; m > n.m - 10 && k < 1; m--) if (Q.has(pos(m))) { r.push({ m, a: n.a, b: n.b }); k++; } } });
    }
    if (Z.band) { const b = l.filter((n, i) => !l.some((x, j) => j !== i && x.a === n.a && x.m < n.m)); parts.push({ name: 'Klavier', staves: [{ clef: 'G', ev: hand(r) }, { clef: 'F', ev: hand(C.filter((c) => c.t >= from).flatMap((c) => { const v = voicing(c.ch, null, 48, 62); return [{ m: v[0], a: c.t, b: c.t + c.len }, { m: v[v.length - 1], a: c.t, b: c.t + c.len }]; })) }] }, { name: 'Kontrabass', staves: [{ clef: 'F', ev: hand(b.map((n) => ({ ...n, m: n.m < 28 ? n.m + 12 : n.m }))) }] }); }
    else parts.push({ name: 'Klavier', staves: [{ clef: 'G', ev: hand(r) }, { clef: 'F', ev: hand(l) }] });
    if (marks) parts.filter((p) => p.name === 'Klavier').forEach((p) => { const ev = p.staves[0].ev; setDyn(ev, 1); if (wantIntro) { const e = at(ev, 0); if (e) e.dyn = 'mp'; } });
  }
  if (Z.v && form !== 'same' && form !== 'orig') said.push(FORMS[form]);
  return finish(parts);

  function keepPiano() { const t = copy(src); if (s) transposeScore(t, s); const r = reduction(t, { from: 'sung' }) || reduction(t, { from: 'all' }); return [{ name: 'Klavier', staves: r.part.staves }]; }
  function wantBefore(t) { const q = secs[0]; return !!q && q.kind === 'intro' && t < q.b - 0.5; } // the introduction is written out for the piano
  function finish(parts) {
    if (!Z.words) parts.forEach((p) => p.staves.forEach((q) => ['ev', 'v2'].forEach((k) => q[k] && bare(q[k]))));
    const sc = { ...work, parts: parts.map(({ tr, ...p }) => p) };
    if (!keep && Z.piano === 'double' && !(o.style && o.style !== 'double')) { const r = reduction(sc, { from: 'sung' }); if (r) sc.parts.push({ name: 'Klavier', staves: r.part.staves }); }
    // nothing goes on behind the last bar
    const stop = keep ? (P.L.nMeas ? P.L.mStart[P.L.nMeas - 1] + P.L.mLen[P.L.nMeas - 1] : 0) : T;
    sc.parts.forEach((p) => p.staves.forEach((q) => ['ev', 'v2'].forEach((k) => { const ev = q[k]; if (!ev) return; let t = total(ev); while (ev.length && ev[ev.length - 1].rest && t - evLen(ev[ev.length - 1]) >= stop - 0.5) t -= evLen(ev.pop()); })));
    if (!keep) sc.parts.forEach((p) => p.staves.forEach((q) => ['ev', 'v2'].forEach((k) => q[k] && spellAs(q[k], C, MS, sc.fifths))));
    parts.forEach((p, i) => { if (p.tr) setPartTrans(sc, i, transOf(p.tr)); });
    if (Z.symbols || o.symbols) applyChords(sc.parts[0].staves[0], keep ? base0 : C.filter((c) => !wantBefore(c.t)));
    if (!Z.words && !Z.left) sc.sound = 'auto';
    sc.title = `${src.title || 'Neues Stück'} (${Z.solo ? sol[0] + ' und Klavier' : Z.g === 'Chor' ? Z.sub : Z.name})`;
    // what cannot be sung or played
    let bad = 0; if (Z.v || !Z.left) lines(sc).slice(0, Z.v ? Z.v.length : 1).forEach((l, k) => { const r = Z.v ? Z.v[k] : M; bad += l.ns.filter((n) => n.m < r[2] || n.m > r[3]).length; });
    const uni = keep ? [] : secs.filter((q) => q.tex === 'unison' || q.tex === 'orig'), issues = Z.v ? check(sc).filter((x) => /par5|par8/.test(x.type) && !uni.some((q) => (x.t ?? timeAt(sc, x)) >= q.a && (x.t ?? timeAt(sc, x)) < q.b)).length : 0;
    return { sc, semi: s, out: bad, issues, keep, sections: keep ? [] : secs, notes: said, form, chords: keep ? base0 : C, passes, jumps, moved: 0 };
  }
}

// ----- orchestra: four lines are spread over the instruments, phrase by phrase in other colours -----
// [name, clef, lowest, highest (sounding), transposition, line per loudness 0…3 (-1 = rests), how: held | octave up]
const WIND = [
  ['Flöte', 'G', 60, 93, , [0, -1, 0, 0], 12], ['Oboe', 'G', 58, 86, , [1, -1, 0, 0]], ['Klarinette in B', 'G', 50, 84, 'B', [2, -1, 1, 1]], ['Fagott', 'F', 34, 67, , [3, -1, 3, 3]],
], HORNS2 = [['Horn in F 1', 'G', 48, 74, 'F', [-1, -1, 1, 1], 0, true], ['Horn in F 2', 'G', 45, 70, 'F', [-1, -1, 2, 2], 0, true]], BRASS = [['Trompete in B 1', 'G', 54, 81, 'B', [-1, -1, -1, 0]], ['Trompete in B 2', 'G', 54, 77, 'B', [-1, -1, -1, 1]], ['Posaune', 'F', 40, 67, , [-1, -1, -1, 2]], ['Tuba', 'F', 28, 58, , [-1, -1, -1, 3], 0, true]],
  STRS = [['Violine I', 'G', 55, 95, , [-1, 0, 0, 0]], ['Violine II', 'G', 55, 84, , [-1, 1, 1, 1]], ['Viola', 'C3', 48, 77, , [-1, 2, 2, 2]], ['Violoncello', 'F', 36, 66, , [-1, 3, 3, 3]], ['Kontrabass', 'F', 28, 55, '8vb', [-1, 3, 3, 3], -12]];
function orchestrate(R, Z, src) {
  if (!R) return R; const sc = R.sc, four = sc.parts.slice(0, 4).map((p) => p.staves[0].ev), T = Math.max(...four.map(total)), MS = measures(sc, T), secs = R.sections.filter((q) => q.b > q.a); if (four.length < 4) return R;
  // how full: as loud as the form wants it; a form without steps grows by itself
  const D = secs.map((q) => q.dyn ?? 2), peak = Math.max(...D), flat = D.every((d) => d === D[0]), n = secs.length, lev = secs.map((q, i) => (flat ? (n === 1 ? 2 : i === n - 1 ? 3 : i === 0 ? 1 : [2, 1, 3][(i - 1) % 3]) : q.kind === 'end' && !q.dyn ? 0 : q.dyn === peak ? 3 : Math.max(q.dyn === 0 ? 0 : 1, Math.min(2, q.dyn))));
  const solo = [2, 1, 0], keep = Z.orch === 'satb', tonic = pos((sc.fifths || 0) * 7 + (sc.mode === 'minor' ? 9 : 0));
  const clean = (ev, tie) => { let sl = null, hp = null; ev.forEach((e, i) => { delete e.lyr; if (e.rest) return; if (e.slS) { if (sl) delete sl.slS; sl = e; } if (e.slE) { if (sl) sl = null; else delete e.slE; } if (e.hp) { if (hp) delete hp.hp; hp = e; } if (e.hpE) { if (hp) hp = null; else delete e.hpE; } const f = ev[i + 1]; if (e.tie && (!f || f.rest || f.n[0].m !== e.n[0].m)) delete e.tie; }); if (sl) delete sl.slS; if (hp) delete hp.hp; void tie; bare(ev); return ev; };
  const line = ([, , lo, hi, , L, up = 0, held], wi) => {
    const out = []; let t0 = 0, was = -1;
    secs.forEach((q, i) => {
      if (q.a > t0 + 0.5) out.push(...piece(sc, [], t0, q.a)); t0 = q.b; let k = L[lev[i]], lift = up; if (lev[i] === 1 && wi >= 0 && solo[i % 3] === wi) { k = 0; lift = wi ? 0 : 12; } // one wind plays the tune with the strings
      if (k < 0) { out.push(...piece(sc, [], q.a, q.b)); was = -1; return; }
      let ns = toNotes(cutEv(sc, four[k], q.a, q.b) || []).map((x) => ({ ...x, a: x.a + q.a, b: x.b + q.a })), ev; const fit = octave(ns.map((x) => ({ m: x.m, len: x.b - x.a })), ['', '', lo, hi, lo + 5, hi - 7], lift)[0] + lift;
      if (held) { const h = []; for (const x of ns) { const p = h[h.length - 1]; if (p && p.m === x.m && x.a - p.b < 1 && x.b - p.a <= barAt(MS, p.a).len + 1) p.b = x.b; else h.push({ m: x.m, a: x.a, b: x.b }); } ns = h; ev = piece(sc, ns, q.a, q.b, false); } else ev = cutEv(sc, four[k], q.a, q.b) || piece(sc, ns.map((x) => ({ ...x, keep: true })), q.a, q.b);
      shift(ev, fit); ev.forEach((e) => e.n.forEach((x) => { while (x.m > hi) x.m -= 12; while (x.m < lo) x.m += 12; }));
      const f = ev.find((e) => !e.rest); if (f && !f.dyn && (was < 0 || lev[i] !== was)) f.dyn = ['p', wi >= 0 ? 'mf' : 'p', 'mf', 'f'][lev[i]]; was = lev[i]; out.push(...ev);
    });
    if (T > t0 + 0.5) out.push(...piece(sc, [], t0, T)); return clean(out);
  };
  const parts = [], add = (list, w) => list.forEach((d, k) => parts.push({ name: d[0], tr: d[4], staves: [{ clef: d[1], ev: line(d, w ? k : -1) }] }));
  if (!Z.only) { add(WIND, true); add(HORNS2); } if (Z.big) { add(BRASS); parts.push(timpani()); }
  if (keep) sc.parts.forEach((p) => parts.push(p)); add(STRS);
  // kettle drums: key note and fifth on the strong beats of the full places, where the bass has them
  function timpani() {
    const B = toNotes(four[3]), H = []; secs.forEach((q, i) => { if (lev[i] < 3) return; let last = -9; for (const x of B) { if (x.a < q.a - 0.5 || x.a >= q.b) continue; const at = barAt(MS, x.a), p = pos(x.m), end = x.b >= T - 1; if (p !== tonic && p !== pos(tonic + 7)) continue; if (Math.abs(x.a - at.start) > 1 && x.a - last < at.beat * 2) continue; last = x.a; let m = 36 + pos(p); while (m < 41) m += 12; if (m > 53) m -= 12; H.push({ m, a: x.a, b: end ? x.b : Math.min(x.b, x.a + DIV), roll: end && x.b - x.a >= DIV * 2 }); } });
    const ev = []; notateLine(sc, ev, H, 0); let t = 0; ev.forEach((e) => { if (!e.rest && H.some((h) => h.roll && t >= h.a - 1 && t < h.b)) e.trem = 3; t += evLen(e); }); while (total(ev) < T - 0.5) ev.push(...piece(sc, [], total(ev), T)); const f = ev.find((e) => !e.rest); if (f) f.dyn = 'f'; return { name: 'Pauken', staves: [{ clef: 'F', ev }] };
  }
  sc.parts = parts.map(({ tr, ...p }) => p); parts.forEach((p) => p.staves.forEach((s) => p.name !== 'Pauken' && !(keep && sc.parts.indexOf(p) >= 0) && spellAs(s.ev, R.chords, MS, sc.fifths)));
  sc.parts.forEach((p) => p.staves.forEach((s) => { let t = total(s.ev); while (s.ev.length && s.ev[s.ev.length - 1].rest && t - evLen(s.ev[s.ev.length - 1]) >= T - 0.5) t -= evLen(s.ev.pop()); }));
  parts.forEach((p, i) => { if (p.tr) setPartTrans(sc, i, transOf(p.tr)); });
  sc.sound = 'auto'; sc.title = `${src.title || 'Neues Stück'} (${Z.name})`; const word = ['nur Holzbläser', 'Streicher mit einem Solobläser', 'Holz und Hörner dazu', 'alle zusammen'], used = [...new Set(lev)]; return { ...R, sc, colours: lev, issues: R.form === 'orig' ? 0 : R.issues, notes: [...R.notes, ...(Z.only ? [] : [`Klangfarben: ${used.map((k) => word[k]).join(', ')}`])] };
}
// a tone outside the key is written as the chord means it: the seventh of C7 is a B flat, not an A sharp
function spellAs(ev, chords, MS, fifths) {
  let t = 0, k = 0;
  for (const e of ev) {
    while (k + 1 < chords.length && chords[k + 1].t <= t + 0.5) k++;
    const c = chords[k], Q = barAt(MS, t), f = (Q && Q.key) ?? fifths, A = keyAlter(f);
    if (!e.rest && c && c.t <= t + 0.5) e.n.forEach((n) => { if (n.p || STEPS.some((s) => pos(STEP_PC[s] + A[s] - n.m) === 0) || !chordPcs(c.ch).has(pos(n.m))) return; const al = bassSpell({ ...c.ch, b: pos(n.m), bs: 0 }, f).alter; if (al) n.p = al > 0 ? 1 : -1; });
    t += evLen(e);
  }
}
const timeAt = (sc, x) => { const st = staffN(sc)[x.gi]; return st ? total(st.ev.slice(0, x.ei)) : 0; };
// flowing styles keep the left hand single; the others get the chord into the left hand, as the right one plays the tune
function handOf(style, l) { void style; return l; }
// chord tones under the melody of the right hand: on the beats and never more than an octave down
function thicken(ev, chords, MS, how, secs) {
  let t = 0, k = 0;
  ev.forEach((e, i) => {
    const l = evLen(e), Q = barAt(MS, t); while (k + 1 < chords.length && chords[k + 1].t <= t) k++; const s = secs.find((q) => t >= q.a && t < q.b), loud = s && s.dyn >= 3;
    if (!e.rest && !e.tup && !(i && ev[i - 1].tie) && !e.tie && chords.length && t >= chords[0].t) {
      const top = e.n[0].m, P = chordPcs(chords[k].ch), add = [], strong = t === Q.start || l >= 2 * DIV, beat = (t - Q.start) % Q.beat === 0;
      if (how === 'third') { if (l >= DIV / 2) for (let m = top - 3; m >= top - 9; m--) if (P.has(pos(m)) && ![5, 6].includes(top - m)) { add.push(m); break; } }
      else if (l >= DIV && beat) { for (let m = top - 3; m >= Math.max(top - 10, 57) && add.length < (strong || how === 'full' ? 2 : 1); m--) if (P.has(pos(m)) && (!add.length || add[add.length - 1] - m >= 3)) add.push(m); if ((how === 'full' || loud) && top - 12 >= 57) { add.length = Math.min(add.length, 2); add.push(top - 12); } }
      e.n = [...[...new Set(add)].sort((a, b) => a - b).map((m) => ({ m, p: 0 })), ...e.n];
    }
    t += l;
  });
}
function simpleLeft(sc, chords) {
  const H = []; for (const c of chords) { const b = bassOf(c.ch, 45), up = [7, 4, 3].map((i) => b + i).find((m) => chordPcs(c.ch).has(pos(m))); for (const m of up && c.len >= 2 * DIV ? [b, up] : [b]) H.push({ m, a: c.t, b: c.t + c.len }); }
  const ev = []; notateLine(sc, ev, H, 0); return ev;
}
// the lines of a piece from top to bottom; two notes in one staff count as two voices
function voicesOf(sc) { const u = sungLines(sc), l = (u.length > 1 ? u : lines(sc).filter((x) => x.staff.clef !== 'perc' && !x.part.ossia && x.part.auto !== 'reduction')).slice().sort((a, b) => a.gi - b.gi || a.v - b.v); return l.length > 1 && l.every((x) => x.ev.filter((e) => !e.rest && e.n.length > 1).length <= x.ev.length * 0.1) ? (l.every((x) => roleOf(x.name)) ? l : l.sort((a, b) => b.mean - a.mean)) : []; }
/** can the voices that are there be used as they are? */
export function canKeep(sc, target) { const Z = TARGETS[TARGETS[target].orch || target], n = voicesOf(sc).length; return Z.v ? n === Z.v.length && !Z.lead : Z.left && !Z.simple ? n > 2 : false; }
