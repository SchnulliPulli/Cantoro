// "Repeat the bar" sign (Faulenzer). In the piece the bar holds a real copy of the bar before, so playing, practising and
// every export stay right; e.rp at the first event of the bar only says that it is drawn as the sign.
// MusicXML: <measure-style><measure-repeat type="start">1</measure-repeat></measure-style>
import { VKEY, evLen, measures, decomposeAt } from './editor.js';
import { split } from './satzzeile.js';

// ----- in the piece -----
const KEEP = ['d', 'dots', 'tup', 'tl', 'rest', 'n', 'hid', 'gr', 'art', 'arD', 'hd', 'sl', 'trem', 'trS', 'trE', 'tie', 'bm', 'xs', 'stem', 'fing', 'cue'];
const staves = (sc) => sc.parts.flatMap((p) => p.staves);
const sum = (l) => l.reduce((a, e) => a + evLen(e), 0);
export const anyRep = (sc) => staves(sc).some((s) => (s.ev || []).some((e) => e.rp));
function barsOf(sc, atLeast = 0) {
  let T = Math.max(1, ...staves(sc).map((s) => Math.max(...VKEY.map((k) => sum(s[k] || []))))), MS = measures(sc, T); while (MS.n <= atLeast) MS = measures(sc, T *= 2); return MS;
}
// events of a list between two times; null if one of them reaches over the edge
function cut(list, a, b) {
  let t = 0, i0 = -1, i1 = -1; const l = list || [];
  for (let i = 0; i < l.length; i++) { const n = evLen(l[i]); if (t < a - 0.5 && t + n > a + 0.5) return null; if (i0 < 0 && t > a - 0.5) i0 = i; if (t < b - 0.5) { if (t + n > b + 0.5) return null; if (i0 >= 0) i1 = i + 1; } t += n; }
  if (i0 < 0) i0 = l.length; if (i1 < i0) i1 = i0; return { i0, i1, ev: l.slice(i0, i1), end: t };
}
// what sounds in the bar and how it is written
function sign(st, a, b) {
  const out = [];
  for (const k of VKEY) { const c = cut(st[k], a, b); if (!c) return null; let t = 0; c.ev.forEach((e, i) => { if (!e.rest) out.push([k, Math.round(t), e.d, e.dots || 0, e.tup || 0, e.gr || 0, e.n.map((n) => n.m + (n.gh ? 0.5 : 0)).sort((x, y) => x - y), (e.art || []).slice().sort(), e.trem || 0, e.hd || e.sl || 0, i < c.ev.length - 1 && !!e.tie]); t += evLen(e); }); }
  return out.length ? JSON.stringify(out) : '';
}
const len = (MS, m) => MS.starts[m] + MS.lens[m];
const flags = (st) => { const out = []; let t = 0; for (const e of st.ev || []) { if (e.rp) out.push([e, Math.round(t)]); t += evLen(e); } return out; };
/** bars that may be drawn as the sign: "staff:bar". Only where the notes really are those of the bar before */
export function repBars(sc) {
  const out = new Set(); if (!anyRep(sc)) return out; const MS = barsOf(sc);
  staves(sc).forEach((st, gi) => { for (const [, t] of flags(st)) { const m = MS.starts.indexOf(t); if (m > 0 && MS.lens[m] === MS.lens[m - 1]) { const s = sign(st, MS.starts[m], len(MS, m)); if (s && s === sign(st, MS.starts[m - 1], MS.starts[m])) out.add(gi + ':' + m); } } });
  return out;
}
const copyOf = (e, last) => { const o = {}; for (const k of KEEP) if (e[k] != null) o[k] = JSON.parse(JSON.stringify(e[k])); if (last) delete o.tie; return o; };
/** writes the bar before into bar m and marks it. '' or why it does not go */
export function setRep(sc, gi, m) {
  if (m < 1) return 'Vor dem ersten Takt steht nichts, was sich wiederholen lässt.';
  const st = staves(sc)[gi], MS = barsOf(sc, m), a0 = MS.starts[m - 1], a = MS.starts[m], n = MS.lens[m]; if (n !== MS.lens[m - 1]) return 'Der Takt davor ist nicht gleich lang.';
  const S = sign(st, a0, a); if (S == null || VKEY.some((k) => !cut(st[k], a, a + n))) return 'Das geht hier nicht: Eine Note reicht über den Taktstrich.'; if (!S) return 'Im Takt davor stehen keine Noten.';
  VKEY.forEach((k, v) => {
    const l = st[k]; if (!l || (v && !l.length)) return; const src = cut(l, a0, a), ev = src.ev.map((e, i) => copyOf(e, i === src.ev.length - 1)), hid = v ? { hid: true } : {};
    const rests = (at, q) => decomposeAt(at, q, MS, true).map((p) => ({ d: p.d, dots: p.dots, rest: true, n: [], ...hid }));
    const have = sum(l); if (have < a - 0.5) l.push(...rests(have, a - have));
    const got = sum(ev); if (got < n - 0.5) ev.push(...rests(a + got, n - got));
    const c = cut(l, a, a + n), was = c.ev[0]; if (!v) { ev[0].rp = true; } if (was && was.clef) ev[0].clef = was.clef;
    if (c.i0 && l[c.i0 - 1].tie) delete l[c.i0 - 1].tie;
    l.splice(c.i0, c.i1 - c.i0, ...ev);
  });
  return '';
}
export function clearRep(sc, gi, m) { const MS = barsOf(sc, m); for (const [e, t] of flags(staves(sc)[gi])) if (t === MS.starts[m]) delete e.rp; }
/** after a change: the bars with the sign follow the bar before. at: where the user is working – there the notes win */
export function syncReps(sc, at) {
  if (!anyRep(sc)) return false; const MS = barsOf(sc); let done = false;
  staves(sc).forEach((st, gi) => {
    const F = flags(st).map(([e, t]) => { const m = MS.starts.indexOf(t); if (m < 1) delete e.rp; return m; }).filter((m) => m > 0);
    for (const m of F) {
      const a = sign(st, MS.starts[m - 1], MS.starts[m]), b = sign(st, MS.starts[m], len(MS, m)); if (a && a === b && MS.lens[m] === MS.lens[m - 1]) continue;
      if (!a || (at && at.gi === gi && at.m === m) || setRep(sc, gi, m)) clearRep(sc, gi, m); else done = true;
    }
  });
  return done;
}

// ----- in files -----
const MR = /<measure-style([^>]*)>\s*<measure-repeat([^>]*?)(?:\/>|>\s*(\d*)\s*<\/measure-repeat>)/g;
const attr = (s, k) => (new RegExp(k + '="([^"]*)"').exec(s) || [])[1];
// per bar of a part: which staves repeat how many bars ({ 1: 1 }); marks[m] = [{ st, start, n }]
function running(marks, staffs) { const on = {}; return marks.map((l) => { for (const q of l) for (let s = q.st || 1; s <= (q.st || staffs); s++) if (q.start) on[s] = q.n; else delete on[s]; return { ...on }; }); }
const marksOf = (bar) => [...bar.matchAll(MR)].map((q) => ({ st: +attr(q[1], 'number') || 0, start: attr(q[2], 'type') !== 'stop', n: +q[3] || 1 }));
/** "staff:bar" (all staves of the piece counted through) of the bars to be drawn as the sign, or null */
export function repeated(xml) {
  const out = new Set(); let gi = 0; const add = (marks, n) => { running(marks, n).forEach((on, m) => { for (const s in on) if (on[s] === 1 && m) out.add(`${gi + +s - 1}:${m}`); }); gi += n; };
  if (typeof xml === 'string') { if (!xml.includes('<measure-repeat')) return null; const S = split(xml); if (!S) return null; for (const p of S.parts) add(p.bars.map(marksOf), +(/<staves>\s*(\d+)/.exec(p.bars[0] || '') || [])[1] || 1); } else {
    if (!xml || !xml.getElementsByTagName || !xml.getElementsByTagName('measure-repeat').length) return null;
    for (const p of xml.getElementsByTagName('part')) { const sv = p.getElementsByTagName('staves')[0]; add([...p.getElementsByTagName('measure')].map((b) => [...b.getElementsByTagName('measure-repeat')].map((r) => ({ st: +r.parentNode.getAttribute('number') || 0, start: r.getAttribute('type') !== 'stop', n: +r.textContent || 1 }))), sv ? +sv.textContent || 1 : 1); }
  }
  return out.size ? out : null;
}
/** other programs often leave the repeated bars empty: they get the notes of the bars before, otherwise nothing would sound */
export function fillRepeats(xml) {
  if (typeof xml !== 'string' || !xml.includes('<measure-repeat')) return xml; const S = split(xml); if (!S) return xml; let done = false;
  const EL = /<(note|backup|forward)[ >][\s\S]*?<\/\1>\s*/g;
  for (const p of S.parts) {
    const n = +(/<staves>\s*(\d+)/.exec(p.bars[0] || '') || [])[1] || 1;
    running(p.bars.map(marksOf), n).forEach((on, m) => {
      const k = Object.keys(on).length === n ? on[1] : 0; if (!k || m < k || /<(pitch|unpitched)>/.test(p.bars[m])) return; const from = p.bars[m - k]; if (!/<(pitch|unpitched)>/.test(from)) return;
      const notes = (from.match(EL) || []).join('').replace(/<lyric[ >][\s\S]*?<\/lyric>|<slur [^>]*\/>/g, ''), i = p.bars[m].search(EL), bar = p.bars[m].replace(EL, ''), at = i >= 0 ? i : bar.lastIndexOf('</measure>');
      p.bars[m] = bar.slice(0, at) + notes + bar.slice(at); done = true;
    });
  }
  return done ? S.head + S.parts.map((p) => p.open + p.bars.join('') + '</part>').join('') + '</score-partwise>' : xml;
}

// ----- drawing -----
const isRep = (gm) => { const s = gm && gm.parentSourceMeasure, r = s && (s.Rules || s.rules), st = gm && (gm.ParentStaff || gm.parentStaff); return !!(r && r.repBars && st && r.repBars.has(st.idInMusicSheet + ':' + s.measureListIndex)); };
export const repAt = isRep;
function sheet(c, gm) {
  const st = gm.getVFStave(), y = st.getYForLine(2), a = st.getNoteStartX(), b = st.getX() + st.getWidth(), x = (a + b) / 2, g = c.openGroup && c.openGroup('faulenzer');
  const dot = (dx, dy) => { c.beginPath(); c.arc(x + dx, y + dy, 2.1, 0, Math.PI * 2, false); c.closePath && c.closePath(); c.fill(); };
  c.save(); c.setFillStyle('#000'); c.setStrokeStyle('#000'); c.beginPath(); c.moveTo(x - 12, y + 10); c.lineTo(x + 6, y - 10); c.lineTo(x + 12, y - 10); c.lineTo(x - 6, y + 10); c.closePath(); c.fill(); dot(-9, -5); dot(9, 5); c.restore(); if (c.closeGroup) c.closeGroup(); gm.__rep = g || null;
}
// calc: the calculator of OSMD; once for all
let known = false;
export function patchRep(calc) {
  if (known) return; let P = Object.getPrototypeOf(calc); while (P && !Object.prototype.hasOwnProperty.call(P, 'calculateMeasureXLayout')) P = Object.getPrototypeOf(P); if (!P) return; known = true;
  const f = P.calculateMeasureXLayout; let bar = false;
  P.calculateMeasureXLayout = function (l) {
    const own = l.filter((x) => x && x.isVisible());
    if (!bar && own.length) { let Q = Object.getPrototypeOf(own[0]); while (Q && !(Object.prototype.hasOwnProperty.call(Q, 'draw') && Object.prototype.hasOwnProperty.call(Q, 'correctNotePositions'))) Q = Object.getPrototypeOf(Q); if (Q) { bar = true; patchBar(Q); } }
    const w = f.apply(this, arguments); if (!own.length || !own.every(isRep) || !(w > 9)) return w;
    for (const gm of own) gm.minimumStaffEntriesWidth = 9; return 9; // nothing but signs: the bar needs little room
  };
}
function patchBar(P) {
  const f = P.draw;
  P.draw = function (c) {
    if (!isRep(this)) return f.apply(this, arguments);
    const was = {}, E = { vfVoices: {}, vfbeams: {}, autoVfBeams: null, autoTupletVfBeams: null, vftuplets: {}, vfTies: [], correctNotePositions: () => {} }, own = Object.prototype.hasOwnProperty.call(this, 'correctNotePositions');
    for (const k in E) { was[k] = this[k]; this[k] = E[k]; }
    try { f.apply(this, arguments); sheet(c, this); } finally { for (const k in was) if (k === 'correctNotePositions' && !own) delete this[k]; else this[k] = was[k]; }
  };
}
