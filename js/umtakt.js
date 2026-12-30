// Another time signature for a piece that was read from a sheet. The barlines come from the sheet and are right, only the
// metre was not: so every bar keeps its notes, and values that were stretched or cut to fill the wrong bar are put right.
// retime(sc, { time: [4, 4], from: 0, to: null, pickup: 48 }) changes sc and returns what happened
import { layout, evLen, decompose, VKEY, measLenOf } from './editor.js';

const VAL = [['w', 0, 192], ['h', 1, 144], ['h', 0, 96], ['q', 1, 72], ['q', 0, 48], ['e', 1, 36], ['e', 0, 24], ['s', 1, 18], ['s', 0, 12], ['t', 1, 9], ['t', 0, 6], ['x', 0, 3]];
const ORDER = 'whqestx';
// how unlikely it is that a note written as `a` really is `b`
function swap(a, b) {
  if (a.d === b[0] && (a.dots || 0) === b[1]) return 0;
  if (a.d === b[0]) return 0.9; // a dot too many or too few
  const step = Math.abs(ORDER.indexOf(a.d) - ORDER.indexOf(b[0])), dot = (a.dots || 0) !== b[1] ? 0.7 : 0;
  // white and black heads are mixed up most easily, beams hardly ever
  return (step === 1 ? (a.d === 'h' && b[0] === 'q' ? 1 : 1.3) : step * 2.2) + dot;
}
const rests = (len) => decompose(len).map((p) => ({ d: p.d, dots: p.dots, rest: true, n: [] }));
const total = (ev) => ev.reduce((a, e) => a + evLen(e), 0);
const plain = (e) => e.rest && !e.tup && !['lyr', 'ch', 'txt', 'dyn', 'art'].some((k) => e[k]);

/** The events of one bar with values that add up to len, or null. anchors: [{ x, t }] from the other voices (place on the sheet, time) */
export function fitBar(ev, len, anchors = [], near = 6) {
  if (total(ev) === len) return { ev, cost: 0 };
  // everything that has to stay together: grace notes, triplets
  const U = []; for (const e of ev) { const p = U[U.length - 1]; if (e.gr) U.push({ l: 0, e: [e], fix: true }); else if (e.tup && p && p.tup && !p.stop) { p.e.push(e); p.l += evLen(e); if (Math.abs(p.l / 12 - Math.round(p.l / 12)) < 0.01 && p.e.length >= 3 && p.e.length % 3 === 0) p.stop = true; } else U.push({ l: evLen(e), e: [e], tup: !!e.tup, fix: !!e.tup, stop: false }); }
  let S = new Map([[0, { c: 0, l: null }]]);
  U.forEach((u, i) => {
    const N = new Map(), e = u.e[0], put = (t, c, l) => { t = Math.round(t * 100) / 100; if (t > len + 0.01) return; const o = N.get(t); if (!o || c < o.c - 1e-9) N.set(t, { c, l }); };
    const late = U.slice(i + 1).every((q) => plain(q.e[0]));
    for (const [t, s] of S) {
      let a = 0; const x = e.sx; if (x != null && !e.rest) for (const q of anchors) if (Math.abs(q.x - x) < near) a = Math.max(a, Math.min(2.5, Math.abs(q.t - t) / 16));
      if (u.fix) { put(t + u.l, s.c + a, { s, v: null, u }); continue; }
      for (const v of VAL) put(t + v[2], s.c + a + swap(e, v) * (e.rest ? 0.6 : 1), { s, v, u });
      if (plain(e)) put(t, s.c + (late ? 0.15 : 0.8), { s, v: false, u }); // a rest that was only filled in
    }
    S = N;
  });
  let best = null; for (const [t, s] of S) { const c = s.c + (len - t > 0.5 ? 1.6 + (len - t) / 96 : 0); if (!best || c < best.c) best = { c, t, s }; }
  if (!best) return null;
  const out = []; for (let s = best.s; s.l; s = s.l.s) { const { v, u } = s.l; if (v === false) continue; out.unshift(...(v ? [{ ...u.e[0], d: v[0], dots: v[1] }] : u.e)); }
  if (len - best.t > 0.5) out.push(...rests(Math.round(len - best.t)));
  return { ev: out, cost: best.c };
}

// the bars of all voices as lists of events
function bars(sc) {
  const L = layout(sc), P = L.staves.map(({ s }, gi) => VKEY.map((k, v) => { if (!s[k]) return null; const b = Array.from({ length: L.nMeas }, () => []);
    for (const q of L.pv[v][gi]) {
      const m = L.measAt(q.t + 0.01), e = JSON.parse(JSON.stringify(q.e)); if (!e.tup && !e.gr) { e.d = q.d; e.dots = q.dots; }
      if (!q.last && !e.rest) e.tie = true; if (!q.first) for (const x of Object.keys(e)) if (!['d', 'dots', 'rest', 'n', 'tie', 'tup', 'tl', 'sx', 'hid'].includes(x)) delete e[x]; if (!q.last) ['slE', 'hpE', 'pedE', 'ottE'].forEach((x) => delete e[x]);
      if (b[m]) b[m].push(e);
    }
    return b; }));
  return { L, P };
}
export function retime(sc, { time, from = 0, to = null, pickup = null }) {
  const { L, P } = bars(sc), M = sc.meas || (sc.meas = {}), want = measLenOf(...time), n = L.nMeas, last = to == null ? n - 1 : Math.min(to, n - 1), at = (m) => M[m] || (M[m] = {});
  const after = L.mTime[last + 1], up0 = sc.pickup || 0, up = pickup == null ? up0 : pickup; let end = last;
  if (to == null) for (let m = from + 1; m < n; m++) if (from > 0 && M[m] && M[m].time) { end = m - 1; break; } // up to the next change
  if (from === 0) { sc.beats = time[0]; sc.beatType = time[1]; } else at(from).time = [...time];
  for (let m = from; m <= end; m++) { if (m > from && M[m]) delete M[m].time; }
  if (to != null && end + 1 < n && !(M[end + 1] && M[end + 1].time)) at(end + 1).time = [...after];
  if (from > 0) { const b = L.mTime[from - 1]; if (b[0] === time[0] && b[1] === time[1]) delete M[from].time; }
  if (end + 1 < n && M[end + 1] && M[end + 1].time) { const t = M[end + 1].time; if (t[0] === time[0] && t[1] === time[1]) delete M[end + 1].time; }
  if (up && up < want) sc.pickup = up; else delete sc.pickup;
  const lens = [], S = sc.scan && sc.scan.bars; let changed = 0, free = 0;
  for (let m = 0; m < n; m++) {
    let len = L.mLen[m]; const cad = M[m] && M[m].cad;
    if (m === 0 && !cad && (from === 0 || pickup != null)) len = sc.pickup || (from === 0 ? want : measLenOf(sc.beats, sc.beatType));
    else if (m >= from && m <= end) { if (cad && (cad < want - 0.5 && total((P[0][0] || [])[m] || []) <= cad)) len = cad; else { len = want; if (cad) delete M[m].cad; } }
    const near = S && S[m] && S[m][3] ? (S[m][3][2] - S[m][3][1]) * 0.14 : 6;
    const V = []; P.forEach((st, gi) => st.forEach((b, v) => { if (b && b[m].length) V.push({ gi, v, ev: b[m], l: total(b[m]) }); }));
    // an upbeat is made up for in the last bar
    if (m === n - 1 && m >= from && m <= end && sc.pickup && len === want && !cad) { const c = (l) => V.reduce((a, q) => { const r = q.ev.every((e) => e.rest) ? { cost: 0 } : fitBar(q.ev, l); return a + (r ? r.cost : 9); }, 0); const w = c(want); if (w && c(want - sc.pickup) < w + 2.5) { len = want - sc.pickup; at(m).cad = len; } }
    if (V.some((q) => Math.abs(q.l - len) > 0.5)) {
      const A = []; const tell = (ev) => { let t = 0; for (const e of ev) { if (e.sx != null && !e.rest) A.push({ x: e.sx, t }); t += evLen(e); } };
      // the voice that fits best says where the others have to be
      const T = V.filter((q) => !q.ev.every((e) => e.rest)).map((q) => ({ q, r: fitBar(q.ev, len) })); T.sort((a, b) => (a.r ? a.r.cost / Math.sqrt(a.q.ev.length) : 99) - (b.r ? b.r.cost / Math.sqrt(b.q.ev.length) : 99));
      const done = new Map(); let bad = false;
      T.forEach(({ q, r }, i) => { if (i) r = fitBar(q.ev, len, A, near); if (!r) { bad = true; return; } tell(r.ev); done.set(q, r.ev); });
      if (bad) { // more notes than there is room for: the bar keeps them and gets its own length
        len = Math.max(...V.filter((q) => !q.ev.every((e) => e.rest)).map((q) => Math.round(q.l))); at(m).cad = len; free++;
        V.forEach((q) => { const l = total(q.ev); q.ev = q.ev.every((e) => e.rest) ? rests(len) : l < len - 0.5 ? [...q.ev, ...rests(Math.round(len - l))] : q.ev; });
      } else V.forEach((q) => { q.ev = done.get(q) || rests(len); });
      V.forEach((q) => { P[q.gi][q.v][m] = q.ev; }); changed++;
    }
    lens.push(len);
  }
  for (const m of Object.keys(M)) if (!Object.keys(M[m]).length) delete M[m];
  L.staves.forEach(({ s }, gi) => VKEY.forEach((k, v) => {
    const b = P[gi][v]; if (!b) return; let z = b.length; while (z && !b[z - 1].length) z--;
    s[k] = b.slice(0, z).flatMap((ev, m) => (ev.length ? ev : rests(lens[m]))); const e = s[k][s[k].length - 1]; if (e && e.tie) delete e.tie;
  }));
  if (!Object.keys(M).length) delete sc.meas;
  return { changed, free };
}
