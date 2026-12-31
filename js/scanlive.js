// While a document is still being read, the pages that are done are already a piece that can be checked and changed.
// grow(cur, full, base): cur = the piece as it is now (perhaps corrected by hand), full = the same scan put together again
// with the new pages, base = the piece as it was before anything was changed by hand (or null when that is not known).
// Everything up to the last bar somebody touched stays exactly as it is, the rest comes from the new reading.
import { layout, evLen, decompose, VKEY } from './editor.js';
import { retime } from './umtakt.js';

const copy = (x) => JSON.parse(JSON.stringify(x)), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rests = (len) => decompose(Math.round(len)).map((p) => ({ d: p.d, dots: p.dots, rest: true, n: [] }));
// the bars from t0 to t1 in rests, each for itself; in a further voice they stay unseen, there nothing was printed
function barRests(L, t0, t1, hid) {
  const out = []; for (let m = 0; m < L.nMeas; m++) { const a = Math.max(t0, L.mStart[m]), b = Math.min(t1, L.mStart[m] + L.mLen[m]); if (b - a > 0.5) out.push(...rests(b - a)); }
  return hid ? out.map((e) => ({ ...e, hid: true })) : out;
}
const total = (ev) => ev.reduce((a, e) => a + evLen(e), 0);
const form = (sc) => sc.parts.map((p) => p.staves.length).join();
const OPEN = [['slS', 'slE'], ['hp', 'hpE'], ['ped', 'pedE'], ['ott', 'ottE']];
export const pagesOf = (sc) => ((sc && sc.scan && sc.scan.from) || []).length;

// what stands in every bar, as text
function prints(sc, L) {
  const S = Array.from({ length: L.nMeas }, () => []);
  L.pv.forEach((pv, v) => pv.forEach((ps, gi) => ps.forEach((q) => { const m = L.measAt(q.t + 0.01); S[m].push([v, gi, Math.round(q.t - L.mStart[m]), q.d, q.dots, q.e]); })));
  return S.map((s, m) => JSON.stringify([s, L.mLen[m], (sc.meas || {})[m] || null]));
}
// the first bar from which on nothing was changed by hand
function touched(cur, base, Lc, Lb) {
  const n = Lc.nMeas; if (!base || Lb.nMeas !== n || form(cur) !== form(base) || ['beats', 'beatType', 'fifths', 'pickup'].some((k) => !same(cur[k], base[k]))) return n;
  const st = (sc) => sc.parts.map((p) => p.staves.map((s) => s.clef)); if (!same(st(cur), st(base))) return n;
  const a = prints(cur, Lc), b = prints(base, Lb), was = new Set((base.scan && base.scan.ok) || []); let c = 0;
  for (let m = 0; m < n; m++) if (a[m] !== b[m]) c = m + 1;
  for (const id of (cur.scan && cur.scan.ok) || []) if (!was.has(id)) c = Math.max(c, Math.min(n, (+id.split(':')[3] || 0) + 1));
  return c;
}
// staves of the new reading -> staves of the piece, by their place on the sheet
function staffMap(cur, full, k) {
  const N = full.parts.flatMap((p) => p.staves).length, C = cur.parts.flatMap((p) => p.staves).length;
  const V = {}, at = new Map(); for (const b of full.scan.bars) if (b && b[0] < k) for (const s of b.slice(3)) at.set(b[0] + ':' + Math.round(s[1] / 4), s);
  for (const b of cur.scan.bars) if (b) for (const s of b.slice(3)) { const y = Math.round(s[1] / 4), f = [y, y - 1, y + 1].map((q) => at.get(b[0] + ':' + q)).find((q) => q && Math.abs(q[1] - s[1]) < 5); if (f) { const q = f[0] + '>' + s[0]; V[q] = (V[q] || 0) + 1; } }
  const map = Array(N).fill(-1), used = new Set();
  for (const [q] of Object.entries(V).sort((a, b) => b[1] - a[1])) { const [f, c] = q.split('>').map(Number); if (map[f] < 0 && !used.has(c) && c < C && f < N) { map[f] = c; used.add(c); } }
  if (N === C) { const free = [...Array(C).keys()].filter((c) => !used.has(c)); map.forEach((c, f) => { if (c < 0) map[f] = free.includes(f) ? free.splice(free.indexOf(f), 1)[0] : free.shift(); }); }
  return map;
}
const clefAt = (st, t0) => { let c = st.clef, t = 0; for (const e of st.ev || []) { if (e.clef && t < t0 - 0.5) c = e.clef; t += evLen(e); if (t > t0 - 0.5) break; } return c; };
// signs that would begin or end in nothing after the two parts were joined at event n
function mend(ev, n) {
  for (const [a, b] of OPEN) {
    let on = null; for (let i = 0; i < n; i++) { if (ev[i][b]) on = null; if (ev[i][a]) on = ev[i]; }
    for (let i = n; i < ev.length; i++) { if (ev[i][b]) { if (!on) delete ev[i][b]; on = null; break; } if (ev[i][a]) break; }
    if (on) delete on[a];
  }
}

/** all places of a scan with other numbers of the staves */
function shifted(A, h) {
  const row = (l) => l && l.map((q) => [h(q[0]), ...q.slice(1)]), id = (x) => { const q = x.split(':'); if (/^\d+$/.test(q[1])) q[1] = h(+q[1]); return q.join(':'); }, o = { ...A };
  if (A.bars) o.bars = A.bars.map((b) => b && [...b.slice(0, 3), ...row(b.slice(3))]); for (const k of ['doubt', 'heads']) if (A[k]) o[k] = row(A[k]);
  if (A.alt) o.alt = Object.fromEntries(Object.entries(A.alt).map(([k, v]) => { const [g, m] = k.split(':'); return [h(+g) + ':' + m, v]; })); if (A.ok) o.ok = A.ok.map(id); if (A.auto) o.auto = A.auto.map((q) => ({ ...q, gi: h(q.gi) }));
  return o;
}
export function grow(cur, full, base = null) {
  const k = pagesOf(cur); if (!full || pagesOf(full) <= k) return cur;
  full = copy(full); full.scan.id = cur.scan.id;
  const Lc = layout(cur), Lf = layout(full), Lb = base ? layout(base) : null, nF = full.scan.from[k];
  let c = touched(cur, base, Lc, Lb), cF = nF;
  if (c && c < Lc.nMeas) { if (nF === Lc.nMeas && form(cur) === form(full)) cF = c; else c = Lc.nMeas; }
  if (!c || !k) { for (const q of ['title', 'composer', 'subtitle', 'lyricist', 'copyright', 'tempo', 'verses']) if (base && !same(cur[q], base[q])) full[q] = cur[q]; return full; }
  const CS = cur.parts.flatMap((p) => p.staves), map = staffMap(cur, full, k);
  // staves of the piece that the new reading no longer has are kept, with rests on the new pages
  if (map.some((q) => q < 0)) { let i = 0; for (const p of cur.parts) for (const st of p.staves) { if (!map.includes(i)) { full.parts.push({ ...copy({ ...p, staves: [] }), staves: [{ clef: st.clef, ev: Lf.mLen.flatMap((n) => rests(n)) }] }); map.push(i); } i++; } }
  const FS = full.parts.flatMap((p) => p.staves);
  // the piece keeps its parts; more staves on the new pages: the parts of the new reading
  const own = map.every((q) => q >= 0);
  const out = own ? { ...full, ...copy(cur) } : { ...full, ...Object.fromEntries(Object.entries(copy(cur)).filter(([q]) => q !== 'parts')) }, OS = out.parts.flatMap((p) => p.staves), to = own ? map : FS.map((_, i) => i);
  if (full.verses && same(cur.verses, base ? base.verses : cur.verses)) out.verses = full.verses; // text on the new page, nothing changed by hand
  const end = c < Lc.nMeas ? Lc.mStart[c] : Lc.mStart[c - 1] + Lc.mLen[c - 1], fEnd = cF < Lf.nMeas ? Lf.mStart[cF] : Infinity, d = c - cF, off = {};
  OS.forEach((st, g) => {
    const f = to.indexOf(g), from = own ? CS[g] : map[g] >= 0 ? CS[map[g]] : null, F = f >= 0 ? FS[f] : null, src = from || { clef: F.clef }, F0 = F ? { ...F } : null;
    VKEY.forEach((key, v) => {
      let a = [], t = 0; for (const e of src[key] || []) { if (t > end - 0.5) break; a.push(copy(e)); t += evLen(e); }
      while (t > end + 0.5) { const e = a.pop(), l = evLen(e); t -= l; if (e.tup || end - t < 5.5) continue; a.push(...decompose(Math.round(end - t)).map((p) => ({ ...e, d: p.d, dots: p.dots }))); t = end; }
      let drop = 0, b = []; if (F0 && F0[key]) { t = 0; for (const e of F0[key]) { if (t > fEnd - 0.5) b.push(e); else drop++; t += evLen(e); } }
      if (!v || b.some((e) => !e.rest) || a.some((e) => !e.rest)) {
        const gap = end - total(a); if (gap > 0.5 && (b.length || !v)) a.push(...barRests(Lc, end - gap, end, v > 0));
      } else { a = []; b = []; }
      const n = a.length, z = a[n - 1], y = b.find((e) => !e.gr), x = F0 && F0[key] && F0[key][drop - 1], hit = z && y && !z.rest && !y.rest && z.n.some((p) => y.n.some((q) => q.m === p.m));
      if (z && z.tie && !hit) delete z.tie; if (hit && x && x.tie) z.tie = true;
      if (!v && b.length) { const was = clefAt(src, end), now = clefAt(F0, fEnd); if (was !== now && !b[0].clef) b[0].clef = now; }
      const ev = [...a, ...b]; mend(ev, n); if (f >= 0) off[f + ':' + v] = n - drop; if (ev.length || !v) st[key] = ev; else delete st[key];
    });
  });
  // bars: signs, metre, key
  const M = {}; for (const m of Object.keys(cur.meas || {})) if (+m < c) M[m] = copy(cur.meas[m]); for (const m of Object.keys(full.meas || {})) if (+m >= cF) M[+m + d] = full.meas[m];
  const tc = Lc.mTime[c - 1], tf = Lf.mTime[Math.min(cF, Lf.nMeas - 1)], kc = Lc.mKey[c - 1], kf = Lf.mKey[Math.min(cF, Lf.nMeas - 1)], f0 = full.meas && full.meas[cF] || {}, at = (m) => M[m] || (M[m] = {});
  const byHand = (x, b, f) => (Lb && Lb.nMeas >= c ? !same(x, b) : cF > 0 && !same(x, f)); let again = false;
  if (!same(tc, tf)) { at(c).time = [...tf]; again = (!f0.time || same(f0.time, Lf.mTime[cF - 1])) && byHand(tc, Lb && Lb.mTime[c - 1], Lf.mTime[cF - 1]); }
  if (kc !== kf && !(f0.key == null && byHand(kc, Lb && Lb.mKey[c - 1], Lf.mKey[cF - 1]))) at(c).key = kf;
  if (Object.keys(M).length) out.meas = M; else delete out.meas;
  // what belongs to the scan: places on the sheet, doubts, single uncertain notes
  // new lines between the old ones (clapping from page 3 on): what is known about the old pages moves along to the new number of its staff
  const inv = CS.map((_, i) => (own ? i : map.indexOf(i))), A = own ? cur.scan : shifted(cur.scan, (q) => (inv[q] >= 0 ? inv[q] : q)), B = full.scan, S = (out.scan = { ...B, ...copy(A) }), g = (q) => to[q] ?? q, bars = (A.bars || []).slice(0, c); while (bars.length < c) bars.push(null);
  S.bars = [...bars, ...B.bars.slice(cF).map((b) => b && [...b.slice(0, 3), ...b.slice(3).map((s) => [g(s[0]), ...s.slice(1)])])];
  S.from = [...A.from.slice(0, k), ...B.from.slice(k).map((m) => m + d)];
  S.doubt = [...(A.doubt || []).filter((q) => q[1] < c), ...(B.doubt || []).filter((q) => q[1] >= cF).map((q) => [g(q[0]), q[1] + d, ...q.slice(2)])];
  S.alt = {}; for (const [Q, lo, hi, dd, h] of [[A.alt, 0, c, 0, (q) => q], [B.alt, cF, 1e9, d, g]]) for (const q of Object.keys(Q || {})) { const [i, m] = q.split(':').map(Number); if (m >= lo && m < hi) S.alt[h(i) + ':' + (m + dd)] = Q[q]; }
  const L2 = layout(out), mOf = (gi, v, ei) => { const q = L2.pv[v][gi].find((z) => z.ei === ei); return q ? L2.measAt(q.t + 0.01) : -1; }, mv = (f, v, ei) => ei + (off[f + ':' + v] || 0);
  S.heads = [...(A.heads || []).filter((h) => { const m = mOf(h[0], h[1], h[2]); return m >= 0 && m < c; }), ...(again ? [] : (B.heads || []).map((h) => [g(h[0]), h[1], mv(h[0], h[1], h[2]), ...h.slice(3)]).filter((h) => mOf(h[0], h[1], h[2]) >= c))];
  const nums = [...(A.nums || []).filter((q) => q[0] < c), ...(B.nums || []).filter((q) => q[0] >= cF).map((q) => [q[0] + d, ...q.slice(1)])]; if (nums.length) S.nums = nums; else delete S.nums;
  const ok = [...(A.ok || []).filter((id) => +id.split(':')[3] < c), ...(B.ok || []).map((id) => { const q = id.split(':'); if (!(+q[3] >= cF)) return null; if (q[0] === 'text' && q[4]) q[4] = mv(+q[1], +q[2], +q[4]); q[1] = g(+q[1]); q[3] = +q[3] + d; return q.join(':'); }).filter(Boolean)]; if (ok.length) S.ok = ok; else delete S.ok;
  const auto = [...(A.auto || []).filter((q) => q.m < c), ...(B.auto || []).filter((q) => q.m >= cF).map((q) => ({ ...q, gi: g(q.gi), ei: mv(q.gi, q.v || 0, q.ei), m: q.m + d, bar: +q.bar + d || q.bar }))]; if (auto.length) S.auto = auto; else delete S.auto;
  if (again) retime(out, { time: tc, from: c });
  return out;
}
