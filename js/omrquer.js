// Piano music: one beam over both staves, the right hand takes over in the middle of a run. Each staff alone makes no sense
// then, the notes of one beam have to be counted together. The beams are looked for in the picture (crossBeams, h.cg = number
// of the beam); before the note values are worked out all notes of such a beam go into one staff (gather), and back to
// their own one afterwards (apart).
import { stemEnd, beamInk, edge } from './omrbalken.js';

const short = (h) => h.k !== 'grace' && h.k !== 'w' && h.k !== 'h' && h.k !== 'q'; // a quarter never hangs on a beam
/** Marks the heads that hang on a beam with notes of the staff above or below. Returns how many beams there are */
export function crossBeams(img, staves, systems) {
  let no = 0;
  for (const sy of systems) for (let i = 0; i + 1 < sy.staves.length; i++) {
    const P = [staves[sy.staves[i]], staves[sy.staves[i + 1]]]; if (!P[0] || !P[1] || P.some((st) => st.perc || !st.H.length)) continue;
    const s = (P[0].s + P[1].s) / 2, mid = (Math.max(P[0].left, P[1].left) + Math.min(P[0].right, P[1].right)) / 2, gap = P[1].topAt(mid) - P[0].botAt(mid); if (gap > s * 18) continue;
    const far = Math.ceil(gap / s) + 16, all = [];
    P.forEach((st, k) => { for (const h of st.H) {
      if (!short(h) || h.cg) continue; const d = h.attr.up >= h.attr.down ? -1 : 1, b = stemEnd(img, h, s, d, far); if (!b) continue;
      const o = all.find((q) => q.k === k && q.d === d && Math.abs(q.x - b.x) < s * 0.45); if (o) { o.h.push(h); if (d * (b.end - o.end) > 0) o.end = b.end; } else all.push({ x: b.x, end: b.end, d, k, h: [h], E: edge(img, h, s) });
    } });
    all.sort((a, b) => a.x - b.x);
    // a stem that reaches past its own staff towards the other one; without any there is nothing to look for
    const out = (q) => (q.k ? q.d < 0 && q.end < P[1].topAt(q.x) - s * 0.8 : q.d > 0 && q.end > P[0].botAt(q.x) + s * 0.8); if (!all.some(out)) continue;
    const link = (a, b) => { if (b.x - a.x > s * 14 || Math.abs(b.end - a.end) > Math.max(s, (b.x - a.x) * 0.7)) return false; return (a.d === b.d ? beamInk(img, a, b, a.d, s) : Math.max(beamInk(img, a, b, 1, s), beamInk(img, a, b, -1, s))) > 0.85; };
    for (const set of [(q) => q.d > 0, (q) => q.d < 0, (q) => (q.k ? q.d < 0 : q.d > 0)]) {
      let g = []; const l = all.filter((q) => set(q) && !q.cg), done = () => { if (g.some((q) => q.k) && g.some((q) => !q.k) && g.some(out)) { no++; g.forEach((q) => { q.cg = no; q.h.forEach((h) => { h.cg = no; }); }); } g = []; };
      l.forEach((a, n) => { g.push(a); const b = l[n + 1]; if (!b || !link(a, b)) done(); });
    }
  }
  return no;
}

/** ev: events per staff of one bar. Every beam over two staves goes as a whole to the staff that has more of it (or the lower one) */
export function gather(ev, S) {
  ev.forEach((l) => (l || []).forEach((e) => (e.h || []).forEach((h) => { delete h.from; })));
  const G = new Map(); ev.forEach((l, k) => (l || []).forEach((e) => { const h = (e.h || []).find((q) => q.cg); if (h) { const g = G.get(h.cg) || G.set(h.cg, []).get(h.cg); g.push({ e, k }); } }));
  let any = false; const gone = new Set();
  for (const g of G.values()) {
    const ks = [...new Set(g.map((q) => q.k))].sort((a, b) => a - b); if (ks.length !== 2) continue;
    const n = ks.map((k) => g.filter((q) => q.k === k).length), to = n[0] > n[1] ? ks[0] : ks[1], dir = g.find((q) => q.k === to).e.dir;
    for (const { e, k } of g) {
      if (k === to) continue; e.h.forEach((h) => { h.from = k; }); e.from = k; e.dir = dir; gone.add(e);
      // on the same stem as a note of the other staff
      const o = ev[to].find((q) => !q.rest && q.dir === dir && q.from == null && Math.abs(q.x - e.x) < S * 0.45); if (o) o.h.push(...e.h); else ev[to].push(e);
    }
    ev[to].sort((a, b) => a.x - b.x); any = true;
  }
  if (any) ev.forEach((l, k) => { if (l) ev[k] = l.filter((e) => !(gone.has(e) && e.from === k)); });
  // what stays behind in a staff that gave notes away: a rest for the whole bar is none, the voice only stood somewhere else
  if (any) ev.forEach((l, k) => { if (l && [...gone].some((e) => e.from === k) && l.length === 1 && l[0].rest && l[0].p.w > 0.4) ev[k] = []; });
  return any;
}

/** sol: solved voices per staff ([{ v: [voice, voice] }]). The notes that only visited go home with the times they got */
export function apart(sol) {
  const cross = new Set();
  sol.forEach((s, k) => s.v.forEach((l, vi) => {
    for (let i = l.length - 1; i >= 0; i--) {
      const q = l[i], H = q.e.h || [], away = H.filter((h) => h.from != null && h.from !== k); if (!away.length) continue;
      const to = away[0].from, mine = H.filter((h) => !away.includes(h)), T = sol[to]; if (!T) continue; cross.add(k); cross.add(to);
      const neu = { ...q, e: { ...q.e, h: away } }; delete neu.gap; if (mine.length) l[i] = { ...q, e: { ...q.e, h: mine } }; else l.splice(i, 1);
      const free = (v) => v.every((o) => !o.whole && (o.t + o.l < q.t + 0.5 || o.t > q.t + q.l - 0.5)), v = free(T.v[0]) ? T.v[0] : free(T.v[1]) ? T.v[1] : null;
      if (v) { v.push(neu); v.sort((a, b) => a.t - b.t); }
    }
  }));
  return cross; // staves with holes that are no mistakes
}
