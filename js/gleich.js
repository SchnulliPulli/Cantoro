// The same or nearly the same bar in several places: a correction made in one of them is carried over to the others.
// Read exactly alike = printed alike: on 84 test pages such bars were wrong in the same way every time, so they are changed
// too. Where only the changed place and its neighbours agree, doubtful bars are changed and the others offered. Pure module.
import { layout, evLen, VKEY, measNo } from './editor.js';

const WHAT = ['d', 'dots', 'tup', 'rest', 'n', 'gr'], pitch = (e) => (e.rest ? 'r' : e.n.map((n) => n.m).sort((a, b) => a - b).join('+'));
const staffOf = (sc, gi) => sc.parts.flatMap((p) => p.staves)[gi];
// everything in one bar of a staff; null if something runs over a barline or leaves a hole
export function barOf(sc, L, gi, m) {
  const T = L.mStart[m], len = L.mLen[m], V = [];
  for (let v = 0; v < VKEY.length; v++) {
    const q = ((L.pv[v] || [])[gi] || []).filter((z) => z.t > T - 0.5 && z.t < T + len - 0.5); if (!q.length) { if (!v) return null; continue; }
    if (q.some((z, i) => !z.first || (i && z.ei !== q[i - 1].ei + 1))) return null;
    const ev = q.map((z) => z.e), sum = ev.reduce((a, e) => a + (e.gr ? 0 : evLen(e)), 0); if (Math.abs(q[0].t - T) > 0.5 || sum > len + 0.5 || (sum < len - 0.5 && m < L.nMeas - 1)) return null;
    if (v && ev.every((e) => e.rest)) continue;
    V.push({ v, a: q[0].ei, ev });
  }
  const ns = V[0].ev.filter((e) => !e.rest);
  return { gi, m, V, len, n: V.reduce((a, l) => a + l.ev.filter((e) => !e.rest).length, 0), full: V.map((l) => l.v + ':' + l.ev.map((e) => pitch(e) + '/' + Math.round(evLen(e)) + (e.gr ? 'g' : '')).join(' ')).join('|'),
    rhythm: V.length > 1 ? null : V[0].ev.map((e) => (e.rest ? 'r' : 'n') + Math.round(evLen(e)) + (e.gr ? 'g' : '')).join(' '), seq: V.length > 1 ? null : ns.map(pitch).join(' ') };
}
export function allBars(sc) { const L = layout(sc), B = new Map(); L.staves.forEach((s, gi) => { for (let m = 0; m < L.nMeas; m++) { const b = barOf(sc, L, gi, m); if (b) B.set(gi + ':' + m, b); } }); return { L, B }; }
// bars that were hard to read and not confirmed yet
export function doubtful(sc) {
  const S = sc.scan || {}, done = okBars(sc), D = new Set(); (S.doubt || []).forEach((d) => { if (!done.has(d[0] + ':' + d[1])) D.add(d[0] + ':' + d[1]); }); return D;
}
export const okBars = (sc) => new Set(((sc.scan && sc.scan.ok) || []).map((k) => k.split(':')).filter((k) => /^(short|left|align|unsure)$/.test(k[0])).map((k) => k[1] + ':' + k[3]));
export const okBar = (sc, gi, m) => { const S = sc.scan || (sc.scan = {}); (S.ok || (S.ok = [])).push(`unsure:${gi}:0:${m}:g`); };

// the bar at (gi, m) gets the content of src; words, dynamics and the like stay where they are. own: only the values, not the pitches
export function putBar(sc, gi, m, src, own = false) {
  const L = layout(sc), b = barOf(sc, L, gi, m); if (!b || b.V.length !== src.V.length || b.V.some((l, i) => l.v !== src.V[i].v)) return false;
  const st = staffOf(sc, gi);
  b.V.forEach((l, i) => {
    const old = l.ev, on = old.filter((e) => !e.rest), same = old.length === src.V[i].ev.length; let k = 0;
    const neu = src.V[i].ev.map((s, j) => {
      const e = {}; for (const w of WHAT) if (s[w] !== undefined) e[w] = JSON.parse(JSON.stringify(s[w]));
      const o = same ? old[j] : s.rest ? null : on[k]; if (!s.rest) { if (own && on[k]) e.n = JSON.parse(JSON.stringify(on[k].n)); k++; }
      if (o) for (const w of Object.keys(o)) if (!WHAT.includes(w)) e[w] = o[w];
      return e;
    });
    st[VKEY[l.v]].splice(l.a, old.length, ...neu);
  });
  return true;
}
// what was changed between two states of a piece, and where the same applies: { auto, ask } with { gi, m, src, own, from }
export function similar(before, after) {
  const A = allBars(before), Z = allBars(after), out = { auto: [], ask: [], changed: [] }; if (A.L.nMeas !== Z.L.nMeas || A.L.staves.length !== Z.L.staves.length) return out;
  for (const [k, y] of Z.B) { const x = A.B.get(k); if (x && x.full !== y.full) out.changed.push([x, y]); }
  if (!out.changed.length || out.changed.length > 6) return out;
  const D = doubtful(after), ok = okBars(after), patches = new Map(), mine = new Set(out.changed.map(([x]) => x.gi + ':' + x.m)), seen = new Set();
  for (const [x, y] of out.changed) for (const [k, w] of Z.B) {
    if (mine.has(k) || seen.has(k) || ok.has(k) || Math.abs(w.len - x.len) > 0.5 || w.full === y.full || w.V.length !== y.V.length) continue;
    const P = patches.get(x) || patches.set(x, patch(x, y)).get(x), hit = { gi: w.gi, m: w.m, src: y, own: false, from: x.m };
    if (w.full === x.full && x.n > 1) { if (D.has(k) || x.n > 2) { seen.add(k); out.auto.push(hit); } }
    else if (D.has(k) && y.n > 2 && w.seq && w.seq === y.seq) { seen.add(k); out.auto.push(hit); }
    else if (P && P.n > 1) {
      const s = patched(P, w, false) || (P.values && D.has(k) && patched(P, w, true)); if (!s) continue;
      if (D.has(k)) { seen.add(k); out.auto.push({ ...hit, src: s }); } else if (P.n > 2) { seen.add(k); out.ask.push({ ...hit, src: s }); }
    }
  }
  return out;
}
const word = (e, own) => (own ? (e.rest ? 'r' : 'n' + e.n.length) : pitch(e)) + '/' + Math.round(evLen(e)) + (e.gr ? 'g' : '');
// the piece of the bar that was changed, with the note before and after it
function patch(x, y) {
  if (x.V.length > 1 || y.V.length > 1) return null; const a = x.V[0].ev, b = y.V[0].ev, X = a.map((e) => word(e)), Y = b.map((e) => word(e));
  let i = 0, j = 0; while (i < X.length && i < Y.length && X[i] === Y[i]) i++; while (j < X.length - i && j < Y.length - i && X[X.length - 1 - j] === Y[Y.length - 1 - j]) j++;
  const from = Math.max(0, i - 1), to = Math.min(X.length, X.length - j + 1), neu = b.slice(from, Y.length - (X.length - to)), old = a.slice(from, to), t = a.slice(0, from).reduce((s, e) => s + (e.gr ? 0 : evLen(e)), 0);
  const sum = (l) => l.reduce((s, e) => s + (e.gr ? 0 : evLen(e)), 0); if (Math.abs(sum(old) - sum(neu)) > 0.5) return null;
  return { old, neu, t, n: old.filter((e) => !e.rest).length, values: old.filter((e) => !e.rest).map(pitch).join(' ') === neu.filter((e) => !e.rest).map(pitch).join(' ') };
}
// the same piece at the same time in another bar: this bar as it would be with the correction
function patched(p, w, own) {
  if (w.V.length > 1) return null; const ev = w.V[0].ev; let t = 0, i = 0; while (i < ev.length && t < p.t - 0.5) { t += ev[i].gr ? 0 : evLen(ev[i]); i++; } if (Math.abs(t - p.t) > 0.5) return null; while (ev[i] && ev[i].gr && !p.old[0].gr) i++;
  const l = ev.slice(i, i + p.old.length); if (l.length < p.old.length || !l.every((e, k) => word(e, own) === word(p.old[k], own))) return null;
  const mine = l.filter((e) => !e.rest); let k = 0; const neu = p.neu.map((e) => (e.rest || !own ? e : { ...e, n: mine[k++].n }));
  return { V: [{ v: 0, ev: [...ev.slice(0, i), ...neu, ...ev.slice(i + l.length)] }] };
}
export function carry(sc, list) {
  const L = layout(sc), done = []; for (const q of list) if (putBar(sc, q.gi, q.m, q.src, q.own)) { okBar(sc, q.gi, q.m); done.push({ bar: measNo(L, q.m), gi: q.gi, v: 0, m: q.m, t: `wie Takt ${measNo(L, q.from)}` }); }
  if (done.length) { const L2 = layout(sc), S = sc.scan || (sc.scan = {}); done.forEach((d) => { const q = L2.pv[0][d.gi].find((z) => z.t > L2.mStart[d.m] - 0.5); d.ei = q ? q.ei : 0; }); (S.auto || (S.auto = [])).push(...done); }
  return done;
}
// before asking: a doubtful bar has the same notes as bars that were read well, and those all have the same values
export function fromOthers(sc) {
  const { B } = allBars(sc), D = doubtful(sc), by = new Map(), list = [];
  for (const [k, b] of B) if (!D.has(k) && b.seq && b.n > 3) (by.get(b.seq + '#' + b.len) || by.set(b.seq + '#' + b.len, []).get(b.seq + '#' + b.len)).push(b);
  for (const k of D) { const b = B.get(k), c = b && b.seq && b.n > 3 && by.get(b.seq + '#' + b.len); if (c && c[0].full !== b.full && c.every((q) => q.full === c[0].full)) list.push({ gi: b.gi, m: b.m, src: c[0], own: false, from: c[0].m }); }
  return list;
}
