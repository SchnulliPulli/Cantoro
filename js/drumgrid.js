// Cantoro percussion: one bar as a grid of hits, written back with hands in voice 1 and feet in voice 2.
import { VKEY, evLen, layout, notateLine, decomposeAt, measures } from './editor.js';
import { drumOf, GROOVES } from './drums.js';

const KEEP = ['art', 'dyn', 'ott', 'ottE', 'hp', 'hpE', 'txt', 'txtBelow', 'fn', 'lyr', 'ch', 'slS', 'slE', 'clef', 'cue', 'trem', 'trS', 'trE'];
export function barHits(sc, gi, m) {
  const L = layout(sc), st = L.staves[gi].s;
  if (m >= L.nMeas) return { hits: [], len: L.mLen[L.nMeas - 1] || L.measLen, L };
  const a = L.mStart[m], b = a + L.mLen[m], hits = [];
  VKEY.forEach((k, v) => { let t = 0; (st[k] || []).forEach((e, i, arr) => { const n = evLen(e); if (t >= a && t < b && !e.rest && n) { const tied = i && arr[i - 1].tie; if (!tied) e.n.forEach((x) => hits.push({ t: t - a, m: x.m, v })); } t += n; }); });
  return { hits, len: L.mLen[m], L };
}
// the first bar with nothing in it yet may lie behind the end: rests fill up to it
function padTo(list, t, MS) {
  let have = list.reduce((s, e) => s + evLen(e), 0);
  if (have < t) decomposeAt(have, t - have, MS, true).forEach((p) => list.push({ d: p.d, dots: p.dots, rest: true, n: [] }));
}
export function writeBar(sc, gi, m, hits) {
  const st = sc.parts.flatMap((p) => p.staves)[gi];
  let MS = measures(sc, 1); while (MS.n <= m) MS = measures(sc, MS.end * 2 + 1);
  const a = MS.starts[m], len = MS.lens[m], b = a + len;
  const [, bt] = MS.times[m], beat = bt === 8 && MS.times[m][0] % 3 === 0 && MS.times[m][0] > 3 ? 72 : 192 / bt;
  const uniq = [...new Map(hits.filter((h) => h.t >= 0 && h.t < len).map((h) => [h.t + ':' + h.m, h])).values()];
  const foot = (h) => { const d = drumOf(h.m); return !!(d && d.foot); };
  const hands = uniq.filter((h) => !foot(h)), feet = uniq.filter(foot);
  const hadFeet = !!(st.v2 && st.v2.some((e) => !e.rest));
  const parts = [[0, hands.length || !feet.length || hadFeet ? hands : feet]];
  // feet alone in a staff that has no second voice stay in the first
  if (feet.length && parts[0][1] !== feet || hadFeet) parts.push([1, parts[0][1] === feet ? [] : feet]);
  if (st.v3 || st.v4) { delete st.v3; delete st.v4; }
  for (const [v, hs] of parts) {
    const list = st[VKEY[v]] || (st[VKEY[v]] = []);
    padTo(list, a, MS);
    // what stood here: signs on the notes stay when a hit stays at the same time
    let t = 0, i0 = list.length, i1 = list.length;
    const old = new Map();
    list.forEach((e, i) => { const n = evLen(e); if (t >= a && i < i0) i0 = i; if (t >= b && i < i1) i1 = i; if (t >= a && t < b) old.set(t - a, e); t += n; });
    if (i0 > i1) i0 = i1;
    const on = [...new Set(hs.map((h) => h.t))].sort((x, y) => x - y), ns = [];
    on.forEach((x, i) => {
      // a hit lasts to the next one or to the end of its beat: few rests, easy to read
      const end = Math.min(len, on[i + 1] ?? Infinity, (Math.floor(x / beat) + 1) * beat);
      hs.filter((h) => h.t === x).forEach((h) => ns.push({ m: h.m, a: x, b: end }));
    });
    const ev = [];
    if (ns.length) notateLine(sc, ev, ns, a);
    const have = ev.reduce((s, e) => s + evLen(e), 0);
    if (have < len) decomposeAt(a + have, len - have, MS, true).forEach((p) => ev.push({ d: p.d, dots: p.dots, rest: true, n: [] }));
    t = 0;
    ev.forEach((e) => { const o = old.get(t); if (o) KEEP.forEach((k) => { if (o[k] != null && (!e.rest || k === 'clef' || k === 'dyn')) e[k] = o[k]; }); if (e.n) e.n.sort((x, y) => x.m - y.m); t += evLen(e); });
    if (i0 > 0 && list[i0 - 1].tie) delete list[i0 - 1].tie;
    list.splice(i0, i1 - i0, ...ev);
  }
  return { a, len };
}
export function grooveHits(id, len) {
  const g = GROOVES[id], out = [];
  for (const [m, st] of Object.entries(g.h)) for (let k = 0; k * g.len < len; k++) st.forEach((s) => { const t = k * g.len + s * g.div; if (t < len) out.push({ t, m: +m }); });
  return out;
}
