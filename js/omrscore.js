// From recognised symbols (omrnet.js) to a score: which staff is which part, key and metre by majority of
// all staves, voices by the stems – and the note values of every bar chosen so that they are as close as
// possible to what the network saw AND add up to the bar (dynamic programming over the time in the bar).
import { keepParts } from './omrteile.js';
import { numbered, even } from './omrblock.js';
import { transOf, transKey, normKey, STEPS, STEP_PC, keyAlter, decompose, evLen, tupGroups } from './editor.js';
import { clefOf } from './omrnet.js';
import { parseChord } from './compose.js';
import { layout } from './omrpartitur.js';
import { withPiano } from './omrklavier.js';
import { voiceLines, shared } from './omrstimmen.js';
import { gather, apart } from './omrquer.js';
import { drumsOf } from './omrtrommel.js';
import { addNav } from './navorder.js';
import { placeJumps } from './omrsprung.js';
import { rhythmBar, rhythmSame } from './omrtrommel.js';
import { shareWords, agreeWords, levelVerses, evenRows } from './gleichtext.js';

const TOP = { G: 38, G8: 31, G8a: 45, F: 26, C3: 32, C4: 30 };
const LEN = { w: 192, h: 96, q: 48, e: 24, s: 12, t: 6, x: 3 };
const VAL = ['w', 'h', 'q', 'e', 's', 't', 'x'];
const pOf = (q, v, r) => (v === 'x' ? q.p[r ? 'Rt' : 't'] * (q.x4 || 0) : v === 't' ? q.p[r ? 'Rt' : 't'] * (1 - (q.x4 || 0)) : q.p[r ? RV[v] : v]); // 64ths: js/omrbalken.js
const RV = { w: 'Rw', h: 'Rh', q: 'Rq', e: 'Re', s: 'Rs', t: 'Rt' };
const SHARPS = 'FCGDAEB', FLATS = 'BEADGCF';
// ----- handwriting: every writer draws clefs, signs and figures in another way, so no single one of them is believed -----
// Clefs and key are found together, over all lines of a page: the signs of a key stand in a fixed order, and each clef puts
// them somewhere else. lines: [{ k: part, C: [{k, p}] clefs at the start, A: [{posF, up, dn}] signs behind it }]
export function handKey(lines, nSt, top, usual = null) {
  const CL = ['G', 'F', 'C3', 'C4', 'G8'], sum = {};
  const pl = (l, c) => { const q = l.C; if (!q) return 0; const n = c[0] === 'C' ? q.p.C * (Math.abs(q.pos - 2) < 1 === (c === 'C4') ? 1 : 0.3) : q.p[c]; return n / Math.max(0.3, q.p.G + q.p.F + q.p.C + q.p.G8); };
  const fit = (l, c, n) => {
    const want = [...(n > 0 ? SHARPS : FLATS).slice(0, Math.abs(n))], seen = {}; let s = 0;
    for (const a of l.A) { const w = Math.min(1, (n > 0 ? a.up : n < 0 ? a.dn : 0) * 2), st = STEPS[(((top[c] - Math.round(a.posF)) % 7) + 7) % 7], all = Math.min(1, Math.max(a.up, a.dn) * 2); if (w && want.includes(st)) { const v = w - (seen[st] || 0); if (v > 0) { s += v; seen[st] = w; } } else s -= 0.6 * all; }
    return s - 0.55 * want.filter((q) => !seen[q]).length;
  };
  let best = null;
  for (let n = -7; n <= 7; n++) {
    let s = usual === n ? 0.5 : 0; const clefs = [];
    for (let k = 0; k < nSt; k++) {
      const L = lines.filter((l) => l.k === k); if (!L.length) { clefs.push(null); continue; }
      const c = CL.map((c) => [c, L.reduce((a, l) => a + 2 * pl(l, c) + fit(l, c, n), 0)]).reduce((a, b) => (b[1] > a[1] + 1e-6 ? b : a)); clefs.push(c[0]); s += c[1];
    }
    if (!best || s > best.s + 1e-6 || (Math.abs(s - best.s) < 1e-6 && Math.abs(n) < Math.abs(best.n))) best = { s, n, clefs };
    sum[n] = s;
  }
  return best;
}
const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
const cost = (p, max = 6) => Math.min(max, -Math.log(Math.max(1e-4, Math.min(1, p))));

const TWIN = 0.2; // from here on a head has two stems, one for each voice
// ----- chords of one staff between two barlines -----
function chordsOf(st, x0, x1, S) {
  let hs = st.H.filter((h) => h.x >= x0 && h.x < x1).sort((a, b) => a.x - b.x);
  const out = [], grace = [];
  // one head with two stems: the same note in both voices, usually with different values
  // (the net hardly ever sees a second stem that is not there: more than 0.1 is rare for one with a single stem)
  // a stem that comes from another head of the chord and runs through this one is no second one
  const through = (h) => hs.find((o) => o !== h && o.k !== 'grace' && Math.abs(o.x - h.x) < S * 0.6 && (o.pos > h.pos ? o.attr.up > 0.5 : o.pos < h.pos && o.attr.down > 0.5) && Math.min(o.attr.up, o.attr.down) < TWIN);
  // a weak second stem counts where the bar has two voices anyway, or if most of its heads show one
  const both = (h) => Math.min(h.attr.up, h.attr.down), stems = hs.filter((h) => h.k !== 'grace' && h.k !== 'w'), dirOf = (h) => (h.attr.up > h.attr.down ? -1 : 1);
  const two = stems.some((h) => both(h) >= 0.45 && !through(h)) || stems.filter((h) => both(h) >= TWIN).length > stems.length * 0.5 || stems.some((h) => both(h) < TWIN && stems.some((o) => both(o) < TWIN && Math.abs(o.x - h.x) < S * 1.35 && dirOf(h) < 0 && dirOf(o) > 0 && h.pos <= o.pos));
  hs = hs.flatMap((h) => {
    if (h.k === 'grace' || h.twin || both(h) < (two ? TWIN : 0.45)) return [h];
    const one = (up) => [{ ...h, attr: { ...h.attr, up: up ? 1 : 0, down: up ? 0 : 1 } }], o = through(h); if (o) return one(dirOf(o) < 0);
    // the other voice has a head of its own here: this one is the note of the first or the second voice alone
    const m = stems.find((q) => q !== h && both(q) < TWIN && Math.abs(q.x - h.x) < S * 1.35 && (q.pos > h.pos ? dirOf(q) > 0 : q.pos < h.pos && dirOf(q) < 0)); if (m) return one(m.pos > h.pos);
    const v = VAL.filter((q) => h.p[q] > 0.3), mk = (up, k) => ({ ...h, twin: true, attr: { ...h.attr, up: up ? 1 : 0, down: up ? 0 : 1 }, p: k ? Object.fromEntries(Object.keys(h.p).map((q) => [q, q === k ? 0.8 : h.p[q] * 0.3])) : h.p });
    return v.length < 2 ? [mk(true), mk(false)] : [mk(true), mk(false)].map((q) => ({ ...q }));
  });
  for (const h of hs) {
    if (h.k === 'grace') { grace.push(h); continue; }
    const whole = h.k === 'w' && h.attr.up < 0.4 && h.attr.down < 0.4;
    h.dir = whole ? 0 : h.attr.up >= h.attr.down ? -1 : 1; h.dirP = Math.abs(h.attr.up - h.attr.down);
    // the same chord: same stem side and (nearly) the same place; seconds stand side by side
    const c = out.find((q) => q.dir === h.dir && (Math.abs(q.x - h.x) < S * 0.62 || (Math.abs(q.x - h.x) < S * 1.4 && !(h.sx && q.h.some((o) => o.sx && Math.abs(o.sx - h.sx) > S * 0.7)) && q.h.some((o) => Math.abs(o.pos - h.pos) === 1 && Math.abs(o.x - h.x) > S * 0.6))));
    if (c) { c.h.push(h); if (h.k === 'grace') continue; } else out.push({ x: h.x, dir: h.dir, h: [h] });
  }
  // a cluster (a second with more heads on the other side of the stem): every head belongs to the one that shares its column
  for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
    const a = out[i], b = out[j]; if (!a.dir || a.dir !== b.dir || a.h.some((h) => h.twin) || b.h.some((h) => h.twin)) continue;
    if (a.h.some((h) => b.h.some((o) => Math.abs(o.x - h.x) < S * 0.4 && o.pos !== h.pos))) { a.h.push(...b.h); out.splice(j, 1); j = i; }
  }
  // a head read with the wrong stem side: a chord of one doubtful head next to a chord on the same x
  for (let i = 0; i < out.length; i++) for (let j = 0; j < out.length; j++) {
    const a = out[i], b = out[j]; if (i === j || !a || !b || Math.abs(a.x - b.x) > S * 0.5 || !a.dir || !b.dir) continue;
    // an upper chord with its stem down and a lower one with its stem up cannot share a place: one chord
    const my = (c) => c.h.reduce((s, h) => s + h.pos, 0) / c.h.length, sum = (c) => c.h.reduce((s, h) => s + h.dirP, 0);
    const crossed = a.dir !== b.dir && (a.dir < 0 ? my(a) > my(b) + 0.5 : my(b) > my(a) + 0.5) && !a.h[0].twin && !b.h[0].twin;
    if (crossed && sum(a) > sum(b)) continue; // the other way round is handled when j is the stronger one
    if (crossed || (Math.max(...a.h.map((h) => h.dirP)) < 0.35 && a.h.length <= b.h.length)) { b.h.push(...a.h); out.splice(i, 1); i = -1; break; }
  }
  const ev = out.map((c) => {
    const n = c.h.length, avg = (f) => c.h.reduce((a, h) => a + f(h), 0) / n;
    const p = {}; let s = 0; for (const v of VAL) { p[v] = avg((h) => pOf(h, v)); s += p[v]; }
    for (const v of VAL) p[v] /= s || 1;
    return { x: c.x, dir: c.dir, h: c.h, p, dot: Math.max(avg((h) => h.attr.dot), 0), trip: avg((h) => h.attr.trip), tie: Math.max(...c.h.map((h) => h.attr.tie)), y: avg((h) => h.pos), conf: Math.max(...c.h.map((h) => h.v)), bj: c.h.some((h) => h.bj === 1) ? 1 : c.h.some((h) => h.bj === 0) ? 0 : undefined, dd: c.h.some((h) => h.dd === 1) };
  });
  for (const r of st.R.filter((q) => q.x >= x0 && q.x < x1)) {
    const p = {}; let s = 0; for (const v of VAL) { p[v] = pOf(r, v, true); s += p[v]; } for (const v of VAL) p[v] /= s || 1;
    ev.push({ x: r.x, rest: true, p, dot: r.attr.dot, dd: r.dd === 1, trip: 0, tie: 0, y: r.pos, dir: 0, conf: r.v });
  }
  ev.sort((a, b) => a.x - b.x);
  grace.forEach((g) => { const e = ev.find((q) => !q.rest && q.x > g.x); if (e) (e.gr || (e.gr = [])).push(g); });
  return ev;
}
// ----- tremolo between two notes: two hollow heads joined by beams, each written with the length of both -----
// The net sees "half" and "32nd" in the same head. Read here as two notes of half the length that belong together
const HALF = { w: 'h', h: 'q' };
function tremolos(ev, S) {
  const raw = (e, v) => e.h.reduce((a, h) => a + h.p[v], 0) / e.h.length;
  const see = (e) => { if (e.rest || e.trP || !e.h) return null; const w = raw(e, 'w'), h = raw(e, 'h'), B = ['e', 's', 't'].map((v) => raw(e, v)), b = Math.max(...B); return Math.max(w, h) > 0.3 && raw(e, 'q') < 0.4 ? { d: w > h ? 'w' : 'h', b, B } : null; };
  for (const dir of [-1, 0, 1]) {
    const l = ev.filter((e) => e.dir === dir);
    for (let i = 0; i + 1 < l.length; i++) {
      const a = see(l[i]), z = a && see(l[i + 1]); if (!z || a.d !== z.d || Math.min(a.b, z.b) < 0.15 || a.b + z.b < 0.5 || l[i + 1].x - l[i].x < S * 2.5) continue;
      const B = [0, 1, 2].map((k) => a.B[k] + z.B[k]), n = B.indexOf(Math.max(...B)) + 1;
      [l[i], l[i + 1]].forEach((e, k) => { e.p0 = e.p; e.p = Object.fromEntries(VAL.map((v) => [v, v === HALF[a.d] ? 0.97 : v === 'x' ? 0 : 0.005])); e.trP = k ? -n : n; e.trip = 0; }); i++;
    }
  }
  return ev;
}
// ----- the note values of one voice -----
// returns {cost, ev:[{e, d, dots, tup, t}|gap]} for a bar of the length L (0 = free length)
// second try for bars that do not work out: evenly spaced short notes, a multiple of three of them, are
// triplets whose 3 was not readable (or is printed at the first groups only)
const JOIN = [1.6, 2.4]; // how near a left out head has to stand to a chord to belong to it (staff spaces; whole notes are wider)
export const GAP = { from: 2, at: 1.2, free: 1.8, less: 0.8, wide: 0.8 };
// how much more room than usual there is in front of every event for the length of the one before (-1 … 1.5)
function wideAt(ev) {
  const room = { w: 2.4, h: 1.7, q: 1.25, e: 0.9, s: 0.72, t: 0.62, x: 0.56 }, r = ev.map((e, i) => { if (!i) return 0; const p = ev[i - 1].p, v = VAL.reduce((a, b) => ((p[b] || 0) > (p[a] || 0) ? b : a)); return (e.x - ev[i - 1].x) / room[v]; });
  const s = r.slice(1).sort((a, b) => a - b), m = s[(s.length - 1) >> 1] || 1; return r.map((x, i) => (i && s.length > 1 ? Math.max(-1, Math.min(1.5, (x / m - 1.25) * 1.5)) : 0));
}
// open: the voice may stop before the bar is over, another one goes on
function solve(ev, L, anchors, S, open = false) {
  const a = solve1(ev, L, anchors, S, open);
  // with rests among them only if triplets all through fill the bar to the point and a 3 was seen
  const rests = ev.some((e) => e.rest);
  if (!L || a.cost < 5 || ev.length < 6 || ev.length % 3 || ev.some((e) => e.p.e + e.p.s + e.p.t + e.p.x < 0.5) || (rests && (ev.length * 16 !== L || ev[0].rest && ev[1].rest || !ev.some((e) => e.trip > 0.25) || ev.some((e) => e.p.e < 0.5)))) return a;
  const dx = ev.slice(1).map((e, i) => e.x - ev[i].x), m = [...dx].sort((x, y) => x - y)[dx.length >> 1];
  if (dx.some((d) => d < m * 0.6 || d > m * 1.6)) return a;
  const b = solve1(ev.map((e) => ({ ...e, trip: 0.9, src: e })), L, anchors, S);
  if (b.cost + 2 >= a.cost || b.ev.filter((q) => q.tup).length < ev.length * 0.9) return a;
  b.ev.forEach((q) => { q.e = ev.find((e) => e.x === q.e.x && e.p === q.e.p) || q.e.src; });
  return b;
}
function solve1(ev, L, anchors, S, open) {
  const fine = ev.some((e) => e.p.x > 0.1), least = fine ? 'x' : 't'; // the shortest value: a dotted 32nd only where 64ths stand
  const opts = ev.map((e) => {
    const o = [];
    for (const v of VAL) {
      const c = cost(e.p[v]); if (c > 5.5) continue;
      const cd = cost(e.dot, 4.5), c0 = cost(1 - e.dot, 4.5);
      const t0 = e.rest ? 0 : cost(1 - e.trip, 4), d1 = e.dd ? 2.5 : 0, d2 = e.dd ? 0.1 : 3.2; // two dots were seen (twoDots in js/omrbalken.js)
      o.push({ d: v, dots: 0, l: LEN[v], c: c + c0 + t0 });
      if (v !== least && v !== 'x') o.push({ d: v, dots: 1, l: LEN[v] * 1.5, c: c + cd + t0 + d1 });
      if (v !== 't' && v !== 'x' && v !== 'h' && v !== 'w' && v !== 'q') o.push({ d: v, dots: 1, l: LEN[v] * 1.75, c: c + cd + t0 + d2, dd: 2 });
      else if (v !== 't' && v !== 'x') o.push({ d: v, dots: 2, l: LEN[v] * 1.75, c: c + cd + t0 + d2 });
    }
    if (e.rest && e.p.w > 0.4 && L) o.push({ d: 'w', dots: 0, l: L, whole: true, c: cost(e.p.w) });
    o.forEach((q) => { if (q.dd) q.dots = q.dd; });
    const B = e.ban; return B && B.d && !B.tup ? o.filter((q) => q.d !== B.d || q.dots !== B.dots) : o;
  });
  // Triplets are read as whole groups (three of a value, also as long + short, with dots and rests): the 3 stands once
  // over the group, so the net often sees it at one of the notes only.
  const top3 = Math.max(0, ...ev.map((e) => (e.rest ? 0 : e.trip))), PART = ev.map((e) => {
    const o = [], B = e.ban && e.ban.tup ? e.ban : null; for (const v of ['h', 'q', 'e', 's', 't', 'x']) { const c = cost(e.p[v]); if (c > 4) continue; o.push({ d: v, dots: 0, l: LEN[v], c: c + cost(1 - e.dot, 4.5) }); if (v !== 't' && v !== 'x') o.push({ d: v, dots: 1, l: LEN[v] * 1.5, c: c + cost(e.dot, 4.5) + 0.4 }); } return B ? o.filter((q) => q.d !== B.d || q.dots !== B.dots) : o;
  });
  // beams: number of the note within its beam and how many hang on it (0: not known)
  const BM = ev.map(() => null); for (let i = 0; i < ev.length; i++) { if (ev[i].bj == null || ev[i].rest || (i && ev[i - 1].bj === 1)) continue; let j = i; while (j + 1 < ev.length && ev[j].bj === 1) j++; if (ev[j].bj == null) continue; for (let k = i; k <= j; k++) BM[k] = [k - i, j - i + 1]; }
  // a group that begins or ends in the middle of a beam; two or more groups of three on one beam are usual
  const cuts = (i, j) => { const a = BM[i], b = BM[j - 1]; if (a && b && !(a[0] % 3) && !(a[1] % 3) && !((b[0] + 1) % 3)) return 0; return (a && a[0] ? 1 : 0) + (b && b[0] + 1 < b[1] ? 1 : 0); };
  const groups = ev.map((_, i) => {
    const out = []; for (const base of ['q', 'e', 's']) {
      const N = LEN[base] * 3, go = (j, sum, c, l) => {
        if (Math.abs(sum - N) < 0.01) {
          if (l.length < 2) return; const n = ev.slice(i, j).filter((e) => !e.rest); if (!n.length) return;
          const hi = Math.max(...n.map((e) => e.trip)), mean = n.reduce((a, e) => a + e.trip, 0) / n.length;
          out.push({ to: j, l, base, c: c + 0.3 + (j - i - n.length) * 0.35 + (l.length === 3 && l.every((o) => o.d === base && !o.dots) ? 0 : 0.8 + (l.some((o) => LEN[o.d] < LEN[base] / 1.5) ? 1 : 0) + l.filter((o) => o.dots).length * 0.6) + Math.min(cost(Math.max(mean, hi * 0.85), 6) * 1.5, top3 > 0.6 ? 3 : 5) + cuts(i, j) * 1.5 }); return;
        }
        if (j >= ev.length || l.length > 5) return;
        for (const o of PART[j]) if (sum + o.l <= N + 0.01 && c + o.c < 9) go(j + 1, sum + o.l, c + o.c, [...l, o]);
      };
      go(i, 0, 0, []);
    }
    // five, six or seven even notes in the time of four, set as one group: only equal notes at even distances
    for (const base of ['e', 's', 't']) {
      const l = []; let c = 0; for (let j = i; j < ev.length && l.length < 7; j++) {
        if (j > i && ev[j - 1].bj === 0) break; const o = !ev[j].rest && PART[j].find((q) => q.d === base && !q.dots); if (!o || ev[j].dir !== ev[i].dir || ev[j].p[base] < 0.4) break; c += o.c; l.push(o); const n = l.length; if (n < 5) continue;
        const x = ev.slice(i, j + 1).map((e) => e.x), d = x.slice(1).map((q, k) => q - x[k]); if (Math.max(...d) > Math.min(...d) * 1.75) continue;
        const own = BM[i] && !BM[i][0] && BM[i][1] === n; // all notes of one beam and nothing else
        if (!own && ev.slice(i, j + 1).some((e, k) => BM[i + k])) continue; // the beam says otherwise; only where it could not be seen the distances have to do
        out.push({ to: j + 1, l: [...l], base, n, c: c + (own ? { 5: 0.8, 6: 0.6, 7: 1 }[n] : { 5: 2.6, 6: 2, 7: 3.2 }[n] + (i && ev[i - 1].bj === 1 || ev[j].bj === 1 ? 3 : 0)) });
      }
    } return out;
  });
  const layers = ev.map(() => new Map()); layers.push(new Map());
  let cur = new Map([[0, { c: 0, b: null }]]);
  const put = (m, t, c, b) => { const q = m.get(t); if (!q || c < q.c) m.set(t, { c, b }); };
  const NEAR = ev.map((e) => (anchors || []).filter((a) => Math.abs(a.x - e.x) < S * 0.55)), at = (i, t) => { let c = 0; for (const a of NEAR[i]) if (Math.abs(a.t - t) >= 1) c = Math.max(c, 2.5 * a.w); return c; };
  ev.forEach((e, i) => {
    const nx = layers[i + 1];
    for (const [t, s] of cur) {
      if (e.gapBefore) { // a voice that starts later: free time in front of the event
        for (const a of NEAR[i]) if (a.t > t + 1 && (e.gapBefore === true || ((a.t - t) % 12 === 0 && a.t % 12 === 0) || (a.t % 24 === 0 && a.t - t === 6))) for (const o of opts[i]) if (!o.whole && (!L || a.t + o.l <= L + 0.5)) put(nx, a.t + o.l, s.c + o.c + (e.gapBefore === true ? 0.6 : e.gapBefore), { p: s, i, o, t: a.t });
      }
      if (i ? e.gapFree : e.front) for (const g of [12, 24, 36, 48, 72, 96, 144]) { const u = t + g; if (u % 12 || (g > 24 && u % 24) || (L && u >= L)) continue; const al = at(i, u); for (const o of opts[i]) if (!o.whole && (!L || u + o.l <= L + 0.5)) put(nx, +(u + o.l).toFixed(2), s.c + o.c + al + (i ? e.gapFree : e.front), { p: s, i, o, t: u, gap: true }); }
      const al = at(i, t);
      for (const o of opts[i]) {
        if (o.whole && t > 0) continue;
        const u = +(t + o.l).toFixed(2); if (L && u > L + 0.5) continue;
        put(nx, u, s.c + o.c + al, { p: s, i, o, t });
      }
      for (const g of groups[i]) {
        const len = g.n ? LEN[g.base] * 2 : LEN[g.base]; if (t % (g.n ? len / 2 : len) || (L && t + len * 2 > L + 0.5)) continue; let u = t, q = s, c = s.c + g.c + (t % (len * 2) ? 1 : 0);
        g.l.forEach((o, k) => { const l = g.n ? (o.l * 4) / g.n : (o.l * 2) / 3; c += at(i + k, u); q = { c, b: { p: q, i: i + k, o: { d: o.d, dots: o.dots, tup: g.n || true, l }, t: +u.toFixed(2) } }; u += l; });
        put(layers[g.to], Math.round(u), q.c, q.b);
      }
      put(nx, t, s.c + 1.5 + 5 * e.conf + (e.h ? e.h.length - 1 : 0) + (e.ban && e.ban.out ? 40 : 0), { p: s, i, o: null, t }); // left out
    }
    const most = L > 400 ? 60 : 200; // far too long (barlines not seen): not worth much time
    if (nx.size > most * 1.3) { const k = [...nx.entries()].sort((a, b) => a[1].c - b[1].c).slice(0, most); cur = new Map(k); } else cur = nx;
  });
  let best = null;
  for (const [t, s] of cur) {
    let c = s.c;
    if (L) { const d = L - t; if (d > 0.5) c += open ? (d % 24 ? 1.8 : 0.4) : 2.5 + d / 40 + (fine && d % 12 ? 2.5 : 0); } else if (Math.abs(t / LEN[least] - Math.round(t / LEN[least])) > 0.01) c += 4;
    if (!best || c < best.cost) best = { cost: c, s, t };
  }
  const out = [];
  for (let q = best.s; q && q.b; q = q.b.p) if (q.b.o) out.unshift({ e: ev[q.b.i], ...q.b.o, t: q.b.t, ...(q.b.gap ? { gap: true } : {}) });
  return { cost: best.cost, ev: out, len: best.t };
}
// Other readings of a doubtful bar, the most likely first: every sign in turn has to be something else than it was read as.
// They are offered in the check (js/plausible.js)
const sigOf = (l) => l.map((q) => `${Math.round(q.e.x)}${q.d}${q.dots || 0}${q.tup ? (q.tup === true ? 3 : q.tup) : ''}@${Math.round(q.t)}`).join(' ');
function others(ev, now, L, anchors, S) {
  const by = new Map(now.map((q) => [q.e, q])), seen = new Set([sigOf(now)]), out = [];
  const add = (r) => { const l = r.ev.map((q) => ({ ...q, e: q.e.src || q.e })), k = sigOf(l); if (!l.length || seen.has(k) || l.some((q) => q.whole && l.length > 1)) return; seen.add(k); out.push({ c: r.cost, l }); };
  const run = (B, g) => { const w = g ? wideAt(ev) : null; add(solve1(ev.map((e, i) => ({ ...e, src: e, ...(B && B.i === i ? { ban: B } : {}), ...(g ? { gapBefore: GAP.at, gapFree: GAP.free - GAP.wide * w[i] } : {}) })), L, anchors, S)); };
  run(null, false); run(null, true);
  ev.forEach((e, i) => { const q = by.get(e); for (const g of [false, true]) run(q ? { i, d: q.d, dots: q.dots, tup: !!q.tup } : { i, out: true }, g); });
  return out.sort((a, b) => a.c - b.c).slice(0, 8);
}
// the times of one voice for the other one: a second or unison is printed next to its partner, not above it
function beside(l, list, S) {
  const an = l.map((q) => ({ x: q.e.x, t: q.t, w: 1 }));
  for (const e of list) {
    if (e.rest || an.some((a) => Math.abs(a.x - e.x) < S * 0.55)) continue;
    const q = l.filter((o) => !o.e.rest && !o.whole && Math.abs(o.e.x - e.x) < S * (o.e.p.w + e.p.w > 0.5 ? 1.9 : 1.5) && o.e.h.some((p) => e.h.some((r) => Math.abs(p.pos - r.pos) <= 1))).sort((p, r) => Math.abs(p.e.x - e.x) - Math.abs(r.e.x - e.x))[0];
    if (q) an.push({ x: e.x, t: q.t, w: 1 });
  }
  return an;
}
// A voice with a hole between two of its notes: a rest would be printed there. Both sing the same note, and only
// one stem was seen (or printed). The hole gets the notes of the other voice, if they fit exactly
function unison(v) {
  for (const [a, b] of [[v[0], v[1]], [v[1], v[0]]]) for (let i = 1; i < a.length; i++) {
    const p = a[i - 1], q = a[i], t0 = p.t + p.l; if (p.whole || q.whole || q.t < t0 + 1) continue;
    const l = b.filter((o) => !o.whole && o.t > t0 - 1 && o.t + o.l < q.t + 1); if (!l.length || l.some((o) => o.e.rest) || Math.abs(l.reduce((x, o) => x + o.l, 0) - (q.t - t0)) > 1) continue;
    a.splice(i, 0, ...l.map((o) => ({ ...o, uni: true }))); i += l.length; delete q.gap;
  }
}
// split into voices: by the stems where notes sound together
function voices(ev, S) {
  if (ev.length < 2) return null;
  const wide = (a, b) => S * (!a.rest && !b.rest && a.p.w + b.p.w > 0.5 ? 1.9 : 1.35), near = (a, b) => Math.abs(a.x - b.x) < wide(a, b); // whole notes are wider
  let two = 0;
  for (let i = 0; i < ev.length; i++) for (let j = i + 1; j < ev.length && ev[j].x - ev[i].x < S * 1.9; j++) {
    const a = ev[i], b = ev[j];
    if (a.rest && b.rest) { if (Math.abs(a.x - b.x) < S * 0.6) two++; } else if (a.rest || b.rest) { if (Math.abs(a.x - b.x) < S * 0.7) two++; } else if (a.dir !== b.dir && near(a, b)) two++;
  }
  if (!two) return null;
  const v = [[], []];
  for (const e of ev) {
    const mates = ev.filter((q) => q !== e && near(q, e));
    let k;
    if (e.dir < 0) k = 0; else if (e.dir > 0) k = 1;
    else { const m = mates.find((q) => q.dir) || mates[0]; k = m ? (m.dir ? (m.dir < 0 ? 1 : 0) : e.y < m.y ? 0 : 1) : e.rest ? (e.y > 5.5 ? 1 : e.y < 2.5 ? 0 : -1) : e.y > 4 ? 1 : 0; }
    if (k < 0) { e.free = true; k = 0; } v[k].push(e);
  }
  return v;
}

// syllables of a word by the usual rules: a new one begins with the last consonant before a vowel
export function syllables(t) {
  const out = [], re = /(?:au|eu|äu|ei|ai)(?=e(?!u))|[aeiouyäöüáéíóúàèìòùâêîôûæœ]+/gi, V = []; let m; while ((m = re.exec(t))) V.push([m.index, m.index + m[0].length]);
  let p = 0;
  for (let i = 1; i < V.length; i++) {
    const a = V[i - 1][1], b = V[i][0], c = t.slice(a, b).toLowerCase(); if (b <= a) { if (b === a) { out.push(t.slice(p, a)); p = a; } continue; }
    const u = c.match(/(sch|ch|ck|ph|th|qu|ß|[bcdfgkpt][lr]|.)$/)[1], cut = /^(ver|zer|ent|wider|miss)$/i.test(t.slice(p, a) + (c[0] === 'n' ? 'nt' : c[0])) && /^(r|nt|)(s([pt]|ch)|zw)/.test(c) ? b - c.length + (c[0] === 'n' ? 2 : 1) : /ig$/i.test(t.slice(p, a + 1)) && /^lich/i.test(t.slice(a + 1)) ? a + 1 : c.length <= u.length ? a : b - u.length;
    out.push(t.slice(p, cut)); p = cut;
  }
  out.push(t.slice(p)); return out;
}
// slips of the reader inside a word: "heu.-te", "eX-cel-sis", "ten,- las"; hyphens and commas without a gap ("Glo-ri-", "come,let") divide it
export function tidyWords(L) {
  const out = []; for (const w of L) {
    const part = []; let a = 0; const re = /[-–—]+|[,;:!?.](?=\p{L}{2})/gu; let m;
    while ((m = re.exec(w.t))) { const hy = /[-–—]/.test(m[0]), e = m.index + (hy ? 0 : 1); if (/\p{L}/u.test(w.t.slice(a, e)) && /\p{L}/u.test(w.t.slice(m.index + m[0].length))) { part.push([a, e, hy]); a = m.index + m[0].length; } }
    part.push([a, w.t.length, w.hy]); const n = w.t.length, f = w.x0 == null ? null : (w.x1 - w.x0) / n;
    for (const [p, e, hy] of part) { const t = w.t.slice(p, e).replace(/^[^\p{L}\p{N}(„"“‚'’]+/u, ''); if (t) out.push(part.length < 2 ? { ...w, t } : { ...w, t, hy, cut: part.length > 1, ...(f == null ? {} : { x0: w.x0 + p * f, x1: w.x0 + e * f, x: w.x0 + ((p + e) / 2) * f }) }); }
  }
  out.forEach((w, i) => {
    const nx = out[i + 1]; w.t = w.t.replace(/^(\p{Ll}{1,2})([COSUVWXZKP])(?=\p{Ll}?$)/u, (q, a, b) => a + b.toLowerCase()).replace(/(\p{L})[‘`´]$/u, '$1');
    if (w.hy && /[,;:!?]$/.test(w.t)) w.hy = false; else if (w.hy && /\p{L}\.$/u.test(w.t)) { if (nx && /^\p{Lu}/u.test(nx.t)) w.hy = false; else w.t = w.t.slice(0, -1); }
  });
  return out;
}
const KNOWN = new WeakMap(); // page -> words that stand alone somewhere on the sheets
// held vowels: "Ooh" and "o" with the line behind them are read as "Och", "Oo", "O0"; the other places of the sheet tell
function vowels(RS) {
  const W = RS.flatMap((r) => ((r.text && r.text.lyr) || []).flatMap((l) => l.w)), is = (w, re) => re.test(w.t.replace(/[^\p{L}\p{N}]/gu, '')), n = (re) => W.filter((w) => is(w, re)).length;
  const ooh = n(/^o+h+$/i), oo = W.filter((w) => is(w, /^[Oo]o$/) && w.c > 75).length;
  for (const w of W) { if (ooh > 1 && !w.hy && is(w, /^och$/i)) w.t = w.t.replace(/c(?=h)/, 'o'); if (is(w, /^[Oo]0$/) || (is(w, /^[Oo][oO]$/) && !oo && w.c < 75)) w.t = w.t.replace(/([Oo])[0oO]/, '$1'); }
  const K = new Set(); for (const r of RS) for (const l of (r.text && r.text.lyr) || []) l.w.forEach((w, i) => { const q = bare(w.t); if (q.length > 1 && !w.hy && (q.endsWith("'") || !(i && l.w[i - 1].hy))) K.add(q); });
  if (['the', 'of', 'with', 'you', 'my', 'and', "i'm", 'your'].filter((t) => K.has(t)).length > 2) K.add('*en'); // English: its small words count as well
  for (const r of RS) KNOWN.set(r, K);
}
// tightly set text leaves out the hyphen: one word over several notes
// "nuhnuhnuh", "nin'withher": whole words printed without a gap. All parts must stand alone elsewhere on the sheets, and a compound is no such thing
const bare = (t) => t.toLowerCase().replace(/[^\p{L}']/gu, ''), TINY = /^(the|of|with|her|him|his|and|to|my|you|me|we|she|he|it|is|on|i'm)$/;
export function unglue(t, known) {
  const tiny = (q) => known.has('*en') && TINY.test(q), n = t.length, best = Array(n + 1).fill(null); best[0] = [];
  for (let b = 1; b <= n; b++) for (let a = 0; a < b; a++) { const q = bare(t.slice(a, b)); if (!best[a] || (q.length < 2 && !(q === 'a' && b === n)) || !/^\p{L}/u.test(t.slice(a, b)) || !(known.has(q) || tiny(q))) continue; if (!best[b] || best[a].length + 1 < best[b].length) best[b] = [...best[a], t.slice(a, b)]; }
  const l = best[n]; if (!l || l.length < 2) return null; const q = l.map(bare);
  return new Set(q).size === 1 || q.slice(0, -1).some((x) => x.endsWith("'")) || q.some(tiny) ? l : null;
}
function splitWord(w, N, S, known) {
  if (w.x0 == null) return [w];
  const k = N.filter((p, i) => p.x > w.x0 - S * 0.5 && p.x < w.x1 + S * 0.5 && !(i && N[i - 1].e.tie)).length; if (k < 2) return [w];
  const f = known && unglue(w.t, known); if (f && f.length <= k) { let q = 0; return f.map((t, i) => { const g = (w.x1 - w.x0) / w.t.length, a = w.x0 + g * q; q += t.length; const b = w.x0 + g * q; return { ...w, t, x: (a + b) / 2, x0: a, x1: b, hy: i === f.length - 1 && w.hy }; }); }
  const y = syllables(w.t); if (y.length < 2) return [w];
  while (y.length > k) { let b = 0; for (let i = 1; i < y.length - 1; i++) if (y[i].length + y[i + 1].length < y[b].length + y[b + 1].length) b = i; y.splice(b, 2, y[b] + y[b + 1]); }
  let q = 0; return y.map((t, i) => { const a = w.x0 + ((w.x1 - w.x0) * q) / w.t.length; q += t.length; const b = w.x0 + ((w.x1 - w.x0) * q) / w.t.length; return { ...w, t, x: (a + b) / 2, x0: a, x1: b, hy: i < y.length - 1 || w.hy }; });
}
// ----- dynamics, hairpins, slurs, articulations, words, lyrics: to the notes they belong to -----
// notes as large on paper as on the sheet: many lines need the room
const sizeOf = (r, low = 0.5) => { const w = r.img && r.img.w, z = w && r.S ? (79.4 * r.S) / w : 0; return z > 0.3 && z < 0.95 ? { zoom: Math.max(low, Math.round(z * 20) / 20) } : {}; };
function attach(all, placed, staves, piano, keys = null, pages = []) {
  const by = {}; placed.forEach((p) => { const q = p.sys + ':' + p.k; (by[q] || (by[q] = [])).push(p); });
  Object.values(by).forEach((l) => l.sort((a, b) => a.x - b.x));
  const chain = new Map(), open = {}; // slurs that run on into the next line
  const spans = {}; // written slurs per staff and voice, as pairs of event numbers
  all.forEach((sy, si) => {
    const S = sy.S, r = sy.r, mk = r.marks || {}, t0 = r.text || {}, tx = t0.lyr ? { ...t0, lyr: evenRows(t0.lyr.filter((l) => sy.idx.includes(l.staff)), S, t0.lyr) } : t0;
    const sts = sy.staves.map((st, i) => ({ st, k: sy.at ? sy.at[i] : i, i })).filter((q) => q.k >= 0);
    if (!sts.length) return;
    const top = (q, x) => q.st.topAt(x), bot = (q, x) => q.st.botAt(x), ev = (q) => by[si + ':' + q.k] || [];
    const reach = (p, lim) => p.x > Math.min(...sts.map((q) => q.st.left)) - S * 8 && p.x < Math.max(...sts.map((q) => q.st.right)) + S * 3 && p.y > top(sts[0], p.x) - S * lim && p.y < bot(sts[sts.length - 1], p.x) + S * lim
      && !all.some((o) => o !== sy && o.r === r && o.staves.some((st) => Math.min(Math.abs(st.topAt(p.x) - p.y), Math.abs(st.botAt(p.x) - p.y)) < Math.min(...sts.map((q) => Math.min(Math.abs(top(q, p.x) - p.y), Math.abs(bot(q, p.x) - p.y))))));
    // without words: signs below the last staff speak for players, above the first one for singers
    const outer = [...(mk.dyn || []), ...(mk.hair || [])].reduce((n, d) => { const x = d.x ?? d.x0, q = sts[sts.length - 1]; return n + (d.y > bot(q, x) && d.y < bot(q, x) + S * 7 ? 1 : d.y < top(sts[0], x) && d.y > top(sts[0], x) - S * 5 ? -1 : 0); }, 0);
    const vocal = !piano && ((tx.lyr || []).some((l) => sy.idx.includes(l.staff)) || (sts.length >= 3 && outer < 1));
    // a sign between two staves: singers have it above their line (the words are below), players below
    const own = (p, lim = 9) => {
      if (!reach(p, lim)) return null;
      const d = sts.map((q) => ({ q, up: top(q, p.x) - p.y, dn: p.y - bot(q, p.x) }));
      const inn = d.find((o) => o.up <= 0 && o.dn <= 0); if (inn) return { ...inn.q, below: p.y > (top(inn.q, p.x) + bot(inn.q, p.x)) / 2 };
      const a = d.filter((o) => o.dn > 0).pop(), b = d.find((o) => o.up > 0);
      if (!a || !b) return { ...(a || b).q, below: !!a };
      if (keys != null) return a.q.k < keys && b.q.k >= keys ? (b.up * 1.5 < a.dn ? { ...b.q, below: false } : { ...a.q, below: true }) : (b.q.k < keys ? b.up < a.dn * 1.6 : b.up * 2 < a.dn) ? { ...b.q, below: false } : { ...a.q, below: true };
      return (vocal ? b.up < a.dn * 1.6 : b.up * 2 < a.dn) ? { ...b.q, below: false } : { ...a.q, below: true };
    };
    const near = (l, x, lim, f = (p) => !p.rest) => l.filter(f).reduce((b, p) => (Math.abs(p.x - x) < (b ? Math.abs(b.x - x) : lim * S) ? p : b), null);
    for (const d of mk.dyn || []) { if (d.v < 0.6 && (tx.lyr || []).some((l) => { const s = r.staves[l.staff], y = l.d != null && s && s.botAt(d.x) + l.d * S; return y && Math.abs(y - d.y) < S * 0.9 && l.w.some((w) => w.x0 < d.x1 + S * 0.3 && w.x1 > d.x - S * 0.3); })) continue; const o = own({ x: (d.x + d.x1) / 2, y: d.y }); if (!o) continue;
      // a faint letter counts when most staves of the system have it there (pencil marks do not)
      if (d.v < 0.4 && sts.length > 2 && mk.dyn.filter((e) => e.t === d.t && Math.abs(e.x - d.x) < S * 2.5 && e.y > top(sts[0], d.x) - S * 7 && e.y < bot(sts[sts.length - 1], d.x) + S * 7).length < Math.min(3, sts.length * 0.6)) continue;
      const l = ev(o), p = near(l, d.x + S * 0.3, 7, (q) => !q.rest && q.v === 0) || near(l, d.x, 7); if (p && !p.e.dyn) p.e.dyn = d.t; }
    for (const h of mk.hair || []) {
      const o = own({ x: (h.x0 + h.x1) / 2, y: h.y }); if (!o) continue;
      const l = ev(o).filter((q) => !q.rest && q.v === 0), a = l.find((q) => q.x > h.x0 - S * 1.6); if (!a) continue; const L = l.filter((q) => q.x < h.x1 + S * 1.2); let z = L.pop();
      // it stops at this note, not after it: up to its beginning
      if (z && L.length && L[L.length - 1].x >= a.x && h.x1 < z.x + S * 2.2) z = L.pop();
      if (a && z && a.x <= z.x && !a.e.hp && !z.e.hpE) { a.e.hp = h.type; z.e.hpE = true; }
    }
    // what was written into the sheet by hand waits at its notes until the user says what shall be built in (js/handnotizui.js)
    (r.ink || []).forEach((it, n) => {
      const x = it.x + it.w / 2, o = own({ x, y: it.y + it.h / 2 }); if (!o || (r.ink.slice(0, n).filter((q) => q.k === it.k && Math.abs(q.x - it.x) < S && Math.abs(q.y - it.y) < S).length)) return; const l = ev(o).filter((q) => q.v === 0 && !(q.e && q.e.gr)); if (!l.length) return;
      const wide = /^(cresc|dim|slur)$/.test(it.k), N = l.filter((q) => !q.rest); let a, z = null;
      if (wide) { a = N.find((q) => q.x > it.x - S * 1.6); z = N.filter((q) => q.x < it.x + it.w + S * 1.2).pop(); } else if (it.k === 'breath-mark') a = N.filter((q) => q.x < x + S * 0.3).pop(); else a = near(l, it.k === 'text' ? it.x + Math.min(it.w / 2, S * 1.5) : x, 40, () => true);
      a = a || near(l, x, 40, () => true); if (!a) return; if (!z || z.x < a.x) z = a; const pg = pages.indexOf(r), id = `${pg}:${n}`, B = r.staves[r.staves.indexOf(o.st)] || o.st;
      (a.e.hw = a.e.hw || []).push({ ...it, id, p: pg, S: Math.round(S * 10) / 10, st: [Math.round(B.topAt(x)), Math.round(B.botAt(x))] }); (z.e.hwE = z.e.hwE || []).push(id);
    });
    for (const c of mk.arts || []) {
      const far = /^(strong-accent|staccatissimo)$/.test(c.k) ? 1.8 : 0; let b = null, bd = 5.5 + far; // the nearest head, in any staff of the system. The ^ stands above the stem, too
      if (!reach(c, 9)) continue;
      for (const q of sts) for (const p of ev(q)) { if (p.rest || Math.abs(p.x - c.x) > S * 1.1) continue; const dy = Math.min(...p.ys.map((y) => Math.abs(y - c.y))) / S, out = c.y < top(q, c.x) - S * (5.5 + far) || c.y > bot(q, c.x) + S * (5.5 + far); const cst = dy + Math.abs(p.x - c.x) / S; if (!out && cst < bd) { bd = cst; b = p; } }
      if (b) { const A = b.e.art || (b.e.art = []); if (!A.includes(c.k)) A.push(c.k); }
    }
    const sl = [...(mk.slurs || [])].sort((a, b) => b.x1 - b.x0 - (a.x1 - a.x0));
    for (const c of sl) {
      const mid = { x: (c.x0 + c.x1) / 2, y: (c.y0 + c.y1) / 2 }; if (!reach(mid, 9)) continue;
      // the staff whose heads are nearest to both ends
      let best = null;
      for (const q of sts) {
        const l = ev(q).filter((p) => !p.rest); if (!l.length) continue;
        const f = (x, y) => { let b = null, bd = 1e9; for (const p of l) { const dx = Math.abs(p.x - x) / S; if (dx > 2.4) continue; const dy = Math.min(...p.ys.map((z) => Math.abs(z - y))) / S; const d = dx * 1.4 + Math.min(dy, 7); if (d < bd) { bd = d; b = p; } } return b ? { p: b, d: bd } : null; };
        const a = f(c.x0, c.y0), z = f(c.x1, c.y1), runR = !z && c.x1 > q.st.right - S * 3.5, runL = !a && c.x0 < (l[0].x);
        if (!(a && z) && !(a && runR) && !(z && runL) && !(c.loose && (a || z) && (a || z).d < 4)) continue;
        const dy = Math.min(Math.abs(top(q, mid.x) - mid.y), Math.abs(bot(q, mid.x) - mid.y)) / S, d = (a ? a.d : 3) + (z ? z.d : 3) + dy * 0.3;
        if (!best || d < best.d) best = { q, a: a && a.p, z: z && z.p, d, runR, runL };
      }
      if (!best || best.d > 15) continue;
      const kk = best.q.k; let { a, z } = best;
      // half a bow at the end or the start of a line is short: both of its ends are near the same note
      if (a && a === z) { const l = ev(best.q).filter((p) => p.v === a.v && !p.rest), i = l.indexOf(a), R = i === l.length - 1 && c.x1 > a.x + S * 1.1 && c.x0 > a.x - S * 1.1, F = !i && c.x0 < a.x - S * 1.1 && c.x1 < a.x + S * 1.1; if (R) { z = null; best.runR = true; } else if (F) { a = null; best.runL = true; } }
      if (a && z && a.v !== z.v) { const l = ev(best.q).filter((p) => p.v === a.v && !p.rest), y = near(l, c.x1, 2.4); if (y) z = y; else continue; }
      if (c.loose && (a === z || !a !== !z) && !(a && !z && best.runR) && !(z && !a && best.runL)) { // only one end was seen clearly: to the note next to it
        const one = a || z, l = ev(best.q).filter((p) => p.v === one.v && !p.rest), i = l.indexOf(one), right = c.from ? c.from === 'L' : Math.abs(one.x - c.x0) < Math.abs(one.x - c.x1), o = l[right ? i + 1 : i - 1];
        if (!o || Math.abs(o.x - one.x) > S * 12) continue; if (right) { a = one; z = o; } else { a = o; z = one; }
      }
      if (a && z && a === z) continue;
      if (a && !z) { open[kk + ':' + a.v + ':' + si] = { a }; continue; }
      if (z && !a) { const id = kk + ':' + z.v + ':' + (si - 1), o = open[id]; if (!o) continue; delete open[id]; a = o.a; }
      const list = staves[kk][a.v ? 'v2' : 'ev'] || [], i = list.indexOf(a.e), j = list.indexOf(z.e); if (i < 0 || j <= i) continue;
      const nx = list.slice(i + 1).find((e) => !e.gr);
      // tied over the barline: the accidental of the first note still counts for the second one, which stands on the same line without a sign
      if (nx === z.e && a.hs.length === 1 && z.hs.length === 1 && a.hs[0].key === z.hs[0].key && !z.hs[0].acc && a.e.n.length === 1 && z.e.n.length === 1) {
        chain.set(a.e, z.e); if (a.e.n[0].m !== z.e.n[0].m) for (let p = a.e, q = z.e, i = 0; q && i < 20; p = q, q = chain.get(q), i++) q.n[0] = { ...p.n[0] }; // the bows come in no order
      }
      if (nx === z.e && a.e.n.some((n) => z.e.n.some((m) => m.m === n.m)) && (a.e.n.length > 1 ? z.e.n.length > 1 : true)) { a.e.tie = true; continue; }
      const sp = spans[kk + ':' + a.v] || (spans[kk + ':' + a.v] = []);
      if (sp.some(([p, q]) => i < q && j > p)) continue;
      sp.push([i, j]); a.e.slS = true; z.e.slE = true;
    }
    if (sts.length) for (const c of tx.chords || []) { const q = c.staff == null ? sts[0] : sts.find((o) => sy.idx[o.i] === c.staff); if (!q || !(c.y < top(q, c.x) && c.y > top(q, c.x) - S * 8) || (c.staff == null && !reach(c, 9))) continue; const p = near(ev(q), c.x + S * 0.6, 6, (e) => e.v === 0); const ch = p && !p.e.ch && parseChord(all.lostFlat && c.t === 'B/F' ? 'Bb/F' : c.t, all.naming || 'de'); if (ch) p.e.ch = ch; }
    for (const t of tx.marks || []) { const o = own({ x: t.x, y: t.y }); if (!o) continue; const p = near(ev(o), t.x + S * 0.5, 9, (q) => q.v === 0); if (p) { const f = o.below ? 'txtBelow' : 'txt'; if (!p.e[f]) p.e[f] = t.t; else if (p.e[f].length < 14 && p.e[f] !== t.t && /tempo/.test(p.e[f] + t.t)) p.e[f] = /tempo/.test(t.t) ? `${t.t} ${p.e[f]}` : `${p.e[f]} ${t.t}`; } }
    // lyrics: every syllable to a note, in order (dynamic programming over notes and syllables)
    for (const row of tx.lyr || []) {
      const q = sts.find((o) => sy.idx[o.i] === row.staff); if (!q) continue;
      // divided voices with words of their own above the staff: what stands below it belongs to the lower voice, as far as the upper line goes
      const E = ev(q).filter((p) => !p.rest && !p.e.gr), hi = row.up ? null : tx.lyr.filter((l) => l.up && l.staff === row.staff).flatMap((l) => l.w.map((w) => w.x));
      const two = hi && hi.length ? new Set(E.filter((p) => p.v === 1).map((p) => p.bar)) : null, N = E.filter((p) => (two && two.has(p.bar) ? p.v === 1 : p.v === 0)).sort((a, b) => a.x - b.x), W = tidyWords(row.w).flatMap((w) => splitWord(w, N, S, KNOWN.get(r))), n = N.length, m = W.length; if (!n || !m) continue;
      // a note tied to the one before never gets a syllable of its own; one inside a slur seldom does
      const pen = N.map((p, i) => (i && N[i - 1].e.tie ? 4 : 0)); { let on = false; N.forEach((p, i) => { if (on) pen[i] += 0.7; if (p.e.slE) on = false; if (p.e.slS) on = true; }); }
      // under the middle of a syllable; long syllables on several notes begin at their first note
      const far = (w, x) => { const c = Math.abs(w.x - x) / S; return w.x0 == null ? c : Math.min(c, Math.abs(w.x0 + S * 0.6 - x) / S + 0.4); };
      const C = [...Array(m + 1)].map(() => new Float32Array(n + 1)), B = [...Array(m + 1)].map(() => new Uint8Array(n + 1));
      for (let i = 1; i <= m; i++) { C[i][0] = i * 3; B[i][0] = 1; }
      for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) { const d = far(W[i - 1], N[j - 1].x) + pen[j - 1]; const o = [C[i - 1][j - 1] + (d > 5 ? 9 : d), C[i - 1][j] + 3, C[i][j - 1]]; const k = o.indexOf(Math.min(...o)); C[i][j] = o[k]; B[i][j] = k; }
      const key = row.verse === 1 ? 'lyr' : 'ly' + row.verse;
      if (row.lab) W[0] = { ...W[0], t: row.lab + '.\u00a0' + W[0].t }; // the number of the verse, once at the beginning
      // no note left for a syllable: it stays with the one before, no part of a word gets lost
      const keep = (i) => { const a = W[i - 2], b = W[i - 1]; if (a && (a.hy || (b.cut && a.cut))) W[i - 2] = { ...a, t: a.t + (a.hy ? '' : '\u00a0') + b.t, hy: b.hy }; };
      for (let i = m, j = n; i > 0 && j >= 0;) { if (j === 0) { keep(i); i--; continue; } const k = B[i][j]; if (k === 0) { N[j - 1].e[key] = W[i - 1].t + (W[i - 1].hy ? '-' : ''); i--; j--; } else if (k === 1) { keep(i); i--; } else j--; }
    }
    for (const w of tx.shout || []) { const q = sts.find((o) => sy.idx[o.i] === w.staff), p = q && near(ev(q), w.x, 0.8); if (p && p.e.hd && !p.e.lyr) p.e.lyr = w.t; }
  });
}

// spans: gets every bar of every staff with its doubts and its place, for js/omrnach.js
// what stands at the start of a handwritten line: the clef and the signs of the key, also faint ones
function handLine(st, k, S) {
  const C = st.c0 || st.C.filter((c) => c.x < st.left + S * 8).sort((a, b) => b.v - a.v)[0], x0 = C ? C.x + S * 0.6 : st.left + S * 0.5, h0 = Math.min(st.bars[0] ?? 1e9, ...st.H.filter((h) => h.v > 0.5 && h.x > x0 + S).map((h) => h.x), ...st.D.map((d) => d.x)), A = []; let last = x0 + S * 1.8;
  for (const a of st.A.filter((q) => q.x > x0 && q.x < Math.min(h0 - S * 0.6, x0 + S * 12)).sort((a, b) => a.x - b.x)) { const up = a.p.ksharp + (a.p.sharp || 0) * 0.5, dn = a.p.kflat + (a.p.flat || 0) * 0.5; if (a.x - last > S * 2.6 || Math.max(up, dn) < 0.12) continue; if (a.p.kflat + a.p.ksharp < 0.2 && h0 - a.x < S * 2.6) continue; A.push({ posF: a.posF, up, dn }); last = a.x; }
  return { k, C, A };
}
// the length of a bar that fits best: mean cost of reading each bar with it. seen: the length the figures say (0: none)
function handLen(M, seen) {
  const B = M.flatMap((m, i) => (i && i < M.length - 1 ? m.ev.filter((ev) => ev && ev.length > 1).map((ev) => [ev, m.S]) : [])), step = Math.max(1, Math.floor(B.length / 48)), Q = B.filter((_, i) => !(i % step)); if (Q.length < 4) return 0;
  let best = null; for (const l of [72, 96, 144, 192, 216, 240, 288, 36, 48, 120, 384]) {
    let c = 0; for (const [ev, S] of Q) { const v = voices(ev, S); c += Math.min(9, solve(v ? v[0] : ev, l, null, S).cost); } c = c / Q.length - (l === seen ? 0.8 : 0) + ([72, 96, 144, 192].includes(l) ? 0 : 0.5);
    if (!best || c < best.c - 1e-6) best = { l, c };
  }
  return best.l;
}
/** Names for voices that have none on the sheet, from their clefs. solo: the first line stands apart from the choir */
export function voiceNames(clefs, { sung = false, solo = false } = {}) {
  if (clefs.includes('perc')) { const L = voiceNames(clefs.filter((c) => c !== 'perc'), { sung, solo }), many = clefs.filter((c) => c === 'perc').length; let i = 0, d = 0; return clefs.map((c) => (c === 'perc' ? 'Schlagzeug' + (many > 1 ? ' ' + ++d : '') : L[i++])); }
  const n = clefs.length; if (!n) return []; if (n === 1) return ['Melodie'];
  const kind = clefs.map((c) => (/^(G8|C4)$/.test(c) ? 'T' : /^F/.test(c) ? 'B' : 'G')), many = (k) => kind.filter((q) => q === k).length, out = Array(n).fill('');
  const order = kind.every((k, i) => !i || 'GTB'.indexOf(k) >= 'GTB'.indexOf(kind[i - 1])), choir = n === 4 && kind[3] === 'B' && clefs[2] !== 'C3';
  if (order && n > 2 && n < 9 && (sung || choir)) {
    const from = solo && many('G') > 1 && n > 4 ? 1 : 0; if (from) { out[0] = 'Solo'; kind[0] = ''; }
    const g = many('G'), low = many('T') + many('B'), G = !g ? [] : g === 1 ? ['Sopran'] : g === 2 ? ['Sopran', 'Alt'] : g === 3 ? (low === 1 && n === 4 ? ['Sopran', 'Alt', 'Tenor'] : ['Sopran 1', 'Sopran 2', 'Alt']) : g === 4 ? ['Sopran 1', 'Sopran 2', 'Alt 1', 'Alt 2'] : null, B = many('B'), T = many('T');
    const L = T || B !== 2 || g !== 2 ? null : ['Tenor', 'Bass'], num = (w, k) => Array.from({ length: k }, (_, i) => (k > 1 ? `${w} ${i + 1}` : w)); // two bass clefs under two treble clefs: tenor and bass
    if (G) { const all = [...G, ...num('Tenor', T), ...(L || num('Bass', B))]; for (let i = from, j = 0; i < n; i++) out[i] = all[j++]; return out; }
  }
  if (n === 2) return sung && kind.join('') === 'GG' ? ['Sopran', 'Alt'] : ['Oberstimme', 'Unterstimme'];
  if (n === 3 && order) return ['Oberstimme', 'Mittelstimme', 'Unterstimme'];
  return clefs.map((_, i) => `Stimme ${i + 1}`);
}
// the first line sings for long stretches while all the others rest
function alone(staves, n) {
  const T = staves.map((st) => { let t = 0; const on = []; for (const e of st.ev) { if (e.gr) continue; const l = (LEN[e.d] || 0) * (e.dots === 2 ? 1.75 : e.dots ? 1.5 : 1); if (!e.rest) on.push([t, t + l]); t += l; } return { on, end: t }; }), sum = (l) => l.reduce((a, [x, y]) => a + y - x, 0);
  const rest = T.slice(1), only = T[0].on.filter(([a, b]) => !rest.some((q) => q.on.some(([x, y]) => x < b && y > a))); return n > 5 && sum(only) > sum(T[0].on) * 0.2 && !rest.some((q) => sum(q.on.filter(([a, b]) => !T.some((o) => o !== q && o.on.some(([x, y]) => x < b && y > a)))) > sum(only) * 0.5);
}
// ----- full scores: instruments that are written higher or lower than they sound -----
const SHIFT = new Set(['cl', 'bcl', 'eh', 'cor', 'tr']), TUNES = { E: { dia: 2, chr: 4 }, H: { dia: -1, chr: -1 }, As: { dia: -2, chr: -4 }, Des: { dia: 1, chr: 1 } };
const signs = (m, k) => { const o = m.off && m.off[k]; return o === null ? 0 : normKey(m.K + (o || 0)); }; // the key that stands at this line; null = none
function tuning(kd, t) { // how far it sounds from what is written
  if (!t || t === 'C') return kd === 'cor' && t === 'C' ? { dia: -7, chr: -12 } : null; const a = transOf(t) || TUNES[t]; if (!a) return null;
  if (kd === 'tr' && t === 'F') return { dia: 3, chr: 5 }; if ((kd === 'cor' && ['D', 'Es', 'E'].includes(t)) || kd === 'bcl') return { dia: a.dia - 7, chr: a.chr - 12 }; return a;
}
function signOf(zone, key, kd, tune, score) { // null: no signature, else its distance from the key of the others
  const L = [null, ...new Set([...(tuning(kd, tune) ? [transKey(tuning(kd, tune))] : kd === 'timp' ? [] : [2, 3, 1, -3]), 0])]; let best = null, bs = -1e9;
  L.forEach((o) => { const n = o === null ? 0 : normKey(key + o), s = score(zone.a, zone.clef, n) + (o !== null && o !== 0 && o === (tuning(kd, tune) ? transKey(tuning(kd, tune)) : 99) ? 0.4 : 0); if (s > bs + 1e-6) { bs = s; best = o; } }); return best;
}
// notes stay as they are written on the sheet; what a system has in another tuning than the most is moved
function tuneParts(P, M, all, big, pickup) {
  const T0 = []; let t = 0; M.forEach((m, i) => { T0[i] = t; t += i || !pickup ? m.L : pickup; });
  P.forEach((p, k) => {
    const kd = big.kinds[k]; if (!SHIFT.has(kd)) return; const of = all.map((sy) => { const j = sy.at.indexOf(k); return j < 0 ? '' : big.tunes(sy.staves)[j]; }), n = {}; M.forEach((m) => { const q = of[m.sys]; if (q) n[q] = (n[q] || 0) + 1; });
    const main = (Object.entries(n).sort((a, b) => b[1] - a[1])[0] || [kd === 'cl' || kd === 'bcl' ? 'B' : kd === 'cor' || kd === 'eh' ? 'F' : ''])[0], A = tuning(kd, main); if (A) p.trans = A; let was = main;
    const tn = M.map((m) => (was = of[m.sys] || was)); p.staves.forEach((s) => ['ev', 'v2'].forEach((v) => { let x = 0, i = 0; (s[v] || []).forEach((e) => { while (i + 1 < M.length && x >= T0[i + 1] - 1) i++; if (!e.gr) x += evLen(e); if (tn[i] === main || e.rest) return; const B = tuning(kd, tn[i]) || { chr: 0 }, d = B.chr - (A ? A.chr : 0); (e.n || []).forEach((q) => { q.m += d; q.p = 0; }); }); }));
  });
}
export const hasNotes = (r) => !!r && (r.staves || []).some((st) => (st.H && st.H.length) || (st.R && st.R.length));
const untie = (l) => l.forEach((e, i) => { if (!e.tie) return; let j = i + 1; while (l[j] && l[j].gr) j++; const n = l[j]; if (!n || n.rest || !n.n.some((q) => e.n.some((r) => r.m === q.m))) delete e.tie; });
// slurs and hairpins that lost their other end
const unpair = (l) => { for (const [a, b] of [['slS', 'slE'], ['hp', 'hpE']]) { let o = null; for (const e of l) { if (e[b]) { if (o) o = null; else delete e[b]; } if (e[a]) { if (o) delete o[a]; o = e; } } if (o) delete o[a]; } };
const rests = (len) => decompose(len).map((p) => ({ d: p.d, dots: p.dots, rest: true, n: [] }));
export function toScoreNet(results, { title = 'Erkannte Noten', spans = null } = {}) {
  const RS = Array.isArray(results) ? results : [results], sheet = RS.filter((r) => r.staves.length), res = sheet.some(hasNotes) ? sheet.filter(hasNotes) : sheet; /* lines on a cover that look like a staff */ // pages without notes (a cover) keep their number
  if (!res.length) return null;
  vowels(res);
  const all = res.flatMap((r) => r.systems.map((sy) => ({ idx: sy.staves, bars: sy.bars || [], brace: sy.brace, join: sy.join, repS0: sy.repS0, S: r.S, r, fix: r.fixFifths, staves: sy.staves.map((i) => r.staves[i]) }))).filter((sy) => sy.staves.some((st) => st.H.length || st.R.length));
  if (!all.length) return null;
  // ----- parts -----
  const counts = {}; all.forEach((sy) => { counts[sy.staves.length] = (counts[sy.staves.length] || 0) + 1; });
  let nSt = +Object.entries(counts).sort((a, b) => b[1] - a[1] || b[0] - a[0])[0][0];
  // single lines (a soloist) between systems of a choir: the choir must not get lost
  if (nSt === 1) { const big = Object.entries(counts).map(([n, c]) => [+n, c]).filter(([n, c]) => n >= 3 || (n === 2 && c * 2 > counts[1])).sort((a, b) => b[1] - a[1] || b[0] - a[0])[0]; if (big) nSt = big[0]; }
  const n0 = all[0].staves.length; if (n0 > nSt && all[0].staves.every((st) => st.clef)) nSt = n0;
  const drums = all.some((sy) => sy.staves.some((st) => st.perc)), big = layout(all) || (drums ? null : withPiano(all)), vo = !big && !drums && !res.some((q) => q.hand) ? voiceLines(all) : null; if (big || vo) nSt = (big || vo).n; // a full score: every line looks for its part
  const clefs = big || vo ? (big || vo).clefs : [...Array(nSt).keys()].map((k) => { const v = {}; all.forEach((sy, i) => { const c = sy.staves.length === nSt && sy.staves[k].clef; if (c) v[c] = (v[c] || 0) + 1 + (i ? 0 : 0.5); }); return Object.entries(v).sort((a, b) => b[1] - a[1])[0]?.[0] || (nSt === 2 && k === 1 ? 'F' : 'G'); });
  const assign = (sts) => {
    if (big || vo) return (big || vo).at(sts);
    if (sts.length === nSt) return sts.map((_, i) => i);
    const memo = {}, cst = (st, c) => (!st.clef ? 0.5 : st.clef === c ? 0 : st.clef[0] === c[0] ? 0.6 : 2);
    const go = (i, k) => { if (i >= sts.length || k >= nSt) return { c: (sts.length - i) * 3, a: Array(sts.length - i).fill(-1) }; const q = i + ',' + k; if (memo[q]) return memo[q]; const a = go(i + 1, k + 1), b = go(i, k + 1), d = go(i + 1, k); return (memo[q] = [{ c: a.c + cst(sts[i], clefs[k]), a: [k, ...a.a] }, { c: b.c + 0.01, a: b.a }, { c: d.c + 3, a: [-1, ...d.a] }].reduce((x, y) => (y.c < x.c ? y : x))); };
    return go(0, 0).a;
  };
  // A tenor in a plain treble clef sounds an octave lower: the small 8 under the clef was forgotten in print or while
  // reading. It counts for the third staff of an open choir score and for staves that are called tenor.
  const low = new Set(nSt === 4 && clefs[0] === 'G' && clefs[1] === 'G' && clefs[2] === 'G' && clefs[3] === 'F' ? [2] : []);
  if (nSt > 1 && all[0].r === res[0]) { const at = assign(all[0].staves), nm = (res[0].text || {}).names || {}; all[0].idx.forEach((i, j) => { if (at[j] >= 0 && /^\W*(\d\W*)?tenor(?!sax|horn|posaun|tromb)/i.test(nm[i] || '')) low.add(at[j]); }); }
  if (big || vo) (big || vo).tenor.forEach((t, k) => { if (t) low.add(k); });
  // … but not when the notes hang far below the staff: then it is written as it sounds
  if (low.size) { const P = {}; for (const sy of all) { const at = assign(sy.staves); sy.staves.forEach((st, j) => { if (low.has(at[j])) (P[at[j]] = P[at[j]] || []).push(...st.H.map((h) => h.pos)); }); } for (const k of [...low]) { const p = (P[k] || []).sort((x, y) => x - y); if (p.length && p[p.length >> 1] > 8) low.delete(k); } }
  for (const k of low) if (clefs[k] === 'G') clefs[k] = 'G8';
  // handwriting: one key and one clef for each part, from all lines of the page together
  const HK = new Map(); let hk0 = null;
  for (const r of res) if (r.hand && r.fixFifths == null) {
    const L = all.filter((sy) => sy.r === r).flatMap((sy) => { const at = assign(sy.staves); return sy.staves.map((st, j) => handLine(st, at[j], sy.S)).filter((l) => l.k >= 0); });
    const q = handKey(L, nSt, TOP, hk0); q.sure = L.some((l) => l.A.length); if (!q.sure && hk0 != null) q.n = hk0; HK.set(r, q); hk0 = q.n;
    for (const k of low) if (q.clefs[k] === 'G') q.clefs[k] = 'G8';
  }
  const DR = clefs.map((c, k) => (c === 'perc' ? drumsOf(all.flatMap((sy) => { const at = assign(sy.staves); return sy.staves.flatMap((st, j) => (at[j] === k ? st.H.filter((h) => h.v > 0.5) : [])); })) : null));
  // ----- bars: per system, for every part the symbols between two lines -----
  const hint = { 2: 0, 3: 0, 4: 0, 6: 0, 8: 0 }; // single digits of the first metre
  const M = []; // {parts:[events], key?, time?, rep…}
  const keyScore = (accs, clef, n) => { // does the key with n accidentals fit the signs at these places?
    const list = n > 0 ? SHARPS : FLATS, kind = n > 0 ? 'ksharp' : 'kflat';
    const want = new Set(list.slice(0, Math.abs(n))), got = accs.filter((a) => a.k === kind || a.k === kind.slice(1));
    let s = -0.8 * Math.max(0, accs.length - got.length); const seen = new Set();
    for (const a of got) { const st = STEPS[(((TOP[clef] - Math.round(a.posF)) % 7) + 7) % 7]; if (want.has(st) && !seen.has(st)) { s += 1; seen.add(st); } else s -= 0.5; }
    return s - 0.75 * (want.size - seen.size);
  };
  const keyOf = (zones) => { let best = 0, bs = -1e9; for (let n = -7; n <= 7; n++) { const s = zones.reduce((a, z) => a + keyScore(z.a, z.clef, n), 0); if (s > bs + 1e-6 || (Math.abs(s - bs) < 1e-6 && Math.abs(n) < Math.abs(best))) { bs = s; best = n; } } return best; };
  const timeOf = (ds) => { // votes of the staves
    const v = {};
    for (const d of ds) {
      const c = d.find((q) => q.k === 'tC' || q.k === 'tcut'); let k = null;
      if (c) k = c.k === 'tC' ? '4/4' : '2/2';
      else { const g = (f) => d.filter(f).sort((a, b) => a.x - b.x).map((q) => q.k[1]).join(''); const a = g((q) => q.pos < 4), b = g((q) => q.pos >= 4); if (a && b && +b && [2, 4, 8].includes(+b) && +a <= 15) k = +a + '/' + +b; else if (a && b === '16'.slice(1)) k = null; }
      if (k) v[k] = (v[k] || 0) + 1;
    }
    const e = Object.entries(v).sort((a, b) => b[1] - a[1])[0]; return e ? e[0].split('/').map(Number) : null;
  };
  all.forEach((sy, si) => {
    const S = sy.S, at = assign(sy.staves); sy.at = at; if (vo) sy.more = vo.more(sy.staves);
    const parts = sy.staves.map((st, i) => ({ st, k: at[i], i })).filter((q) => q.k >= 0);
    parts.forEach((q) => { q.clef = q.st.fixClef || (HK.has(sy.r) && HK.get(sy.r).clefs[q.k]) || q.st.clef || clefs[q.k]; if (q.clef === 'G' && low.has(q.k) && !q.st.fixClef) q.clef = 'G8'; });
    // the start of the line: clef, key, metre
    parts.forEach((q) => {
      const st = q.st, x0 = st.c0 ? st.c0.x + S * 0.8 : st.left + S * 0.5, h0 = Math.min(1e9, ...st.H.map((h) => h.x), ...st.R.map((h) => h.x), (st.bars[0] ?? 1e9));
      const ks = st.A.filter((a) => a.x > x0 && a.x < Math.min(h0, x0 + S * 11)).sort((a, b) => a.x - b.x), ka = [];
      let last = x0 + S * 1.6;
      for (const a of ks) { const key = a.k[0] === 'k' || a.p.ksharp + a.p.kflat > 0.25; if (a.x - last > S * 2.4 || (!key && h0 - a.x < S * 2.6)) break; ka.push(a); last = a.x; }
      q.zone = { a: ka, clef: q.clef };
      q.start = Math.max(x0 + S * 0.4, ka.length ? ka[ka.length - 1].x + S * 0.4 : 0);
      q.dig = st.D.filter((d) => d.x > q.start - S && d.x < h0 && d.x < q.start + S * 7);
      if (q.dig.length) q.start = Math.max(...q.dig.map((d) => d.x)) + S * 0.5;
    });
    const pitched = drums ? parts.filter((q) => q.clef !== 'perc') : parts, own = big && big.kinds ? parts.filter((q) => !SHIFT.has(big.kinds[q.k])) : pitched, key = HK.has(sy.r) ? HK.get(sy.r).n : keyOf(own.map((q) => q.zone)), agree = HK.has(sy.r) ? 1 : own.filter((q) => keyOf([q.zone]) === key).length / Math.max(1, own.length);
    // a transposing instrument has its own key signature, horns, trumpets and timpani often none at all
    if (big && big.kinds) { const T = big.tunes(sy.staves); parts.forEach((q) => { const kd = big.kinds[q.k]; q.tune = T[q.i]; if (!SHIFT.has(kd) && kd !== 'timp') return; q.off = signOf(q.zone, key, kd, q.tune, keyScore); if (!q.tune && /^(cl|bcl|eh)$/.test(kd) && q.off) q.tune = { 1: 'F', 2: 'B', 3: 'A', '-3': 'Es' }[q.off] || ''; }); }
    const time0 = timeOf(parts.map((q) => q.dig));
    if (!M.length) parts.forEach((q) => q.dig.forEach((d) => { const c = d.k[1]; if (/\d/.test(c)) hint[c] = (hint[c] || 0) + 1; }));
    const nb = sy.bars.length;
    let carry = null; // the line starts with a repeat sign: key and metre stand in front of it
    for (let b = 0; b <= nb; b++) {
      const bar = sy.bars[b], prev = sy.bars[b - 1];
      const m = { sys: si, first: b === 0, S, ev: Array(nSt).fill(null), clef: Array(nSt).fill(null), clefCh: Array(nSt).fill(null), at: Array(nSt).fill(null), x1: bar ? bar.x : 1e9,
        // from barline to barline on the page, for the picture of the bar
        wa: b ? prev.x : Math.min(...sy.staves.map((s) => s.left)), wb: bar ? bar.x2 ?? bar.x : null, wr: Math.max(...sy.staves.map((s) => s.right)) };
      let any = false;
      const kz = [], tz = [];
      for (const q of parts) {
        const st = q.st, xa = b ? st.bars2[b - 1] : q.start, xb = bar ? st.bars[b] : st.right + S * 3;
        if (b) { // changes right after a barline
          const h0 = Math.min(xb, ...st.H.filter((h) => h.x > xa).map((h) => h.x), ...st.R.filter((h) => h.x > xa).map((h) => h.x));
          if (q.clef !== 'perc') kz.push({ a: st.A.filter((a) => a.x > xa && a.x < h0 - S * 0.5 && a.k[0] === 'k' && a.v > 0.45), clef: q.clef });
          tz.push(st.D.filter((d) => d.x > xa && d.x < h0));
        }
        const ev = tremolos(chordsOf(st, xa + S * 0.25, xb - S * 0.1, S), S);
        m.clef[q.k] = q.clef;
        m.at[q.k] = { st, at: [[xa + S * 0.25, xb - S * 0.1]] }; if (q.off !== undefined) (m.off = m.off || {})[q.k] = q.off;
        const cc = st.C.filter((c) => c !== st.c0 && c.x > Math.max(xa, st.left + S * 5) && c.x < xb).sort((a, c) => a.x - c.x);
        if (cc.length && !q.st.fixClef) { m.clefCh[q.k] = cc.map((c) => ({ x: c.x, clef: clefOf(c) })); q.clef = clefOf(cc[cc.length - 1]); }
        m.ev[q.k] = ev; m.accs = m.accs || Array(nSt).fill(null);
        m.accs[q.k] = st.A.filter((a) => a.x > xa && a.x < xb && !(b === 0 && q.zone.a.includes(a))); if (!b && q.zone.a.length) (m.zone = m.zone || {})[q.k] = q.zone;
        if (ev.length) any = true;
      }
      gather(m.ev, S); // one beam over two staves
      // the key changes in the middle of the bar, in front of the first notes of a new section: the same signs at the same place in nearly every staff
      { const V = pitched.filter((q) => q.off === undefined), C = V.map((q) => { const N = [...q.st.H, ...q.st.R].filter((h) => h.x > (b ? q.st.bars2[b - 1] : q.start) && h.x < (bar ? q.st.bars[b] : 1e9)).map((h) => h.x), G = (m.accs[q.k] || []).filter((a) => a.k[0] === 'k' && a.v > 0.45).sort((u, v) => u.x - v.x), z = []; for (const a of G) { if (!N.some((x) => x < a.x - S * 0.5) || !N.some((x) => x > a.x)) continue; if (z.length && (a.x - z[z.length - 1].x > S * 2.2 || N.some((x) => x > z[0].x && x < a.x))) break; z.push(a); } return z.length ? { q, z, x: z[z.length - 1].x, n: keyOf([{ a: z, clef: q.clef }]) } : null; }).filter(Boolean);
        if (V.length > 1 && C.length >= V.length * 0.8) { const n = keyOf(C.map((c) => ({ a: c.z, clef: c.q.clef }))), ok = C.filter((c) => c.n === n && Math.abs(c.x - C[0].x) < S * 2); if (n && ok.length >= Math.max(2, V.length * 0.75)) { m.key2 = n; m.key2x = Math.max(...ok.map((c) => c.x)); const x0 = Math.min(...ok.map((c) => c.z[0].x)) - S * 3; for (const q of V) m.accs[q.k] = m.accs[q.k].filter((a) => a.x < x0 || a.x > m.key2x + S * 0.4); } } }
      if (!any && (!bar || b === 0 || bar.x - (prev ? prev.x2 : 0) < S * 4)) { if (b === 0) carry = { key, keyW: agree, time: time0, first: true }; continue; }
      if (b === 0) { m.key = key; m.keyW = agree; m.keyN = own.length; m.time = time0; } else {
        // signs of two kinds: the first ones only cancel the old key (naturals in front of the new signs are read like sharps or flats)
        for (const z of kz) { z.a.sort((u, v) => u.x - v.x); const e = z.a[z.a.length - 1]; let i = z.a.length - 1; while (i > 0 && z.a[i - 1].k === e.k) i--; z.b = z.a.slice(i); } if (kz.filter((z) => z.b.length < z.a.length).length >= Math.max(1, kz.length * 0.5)) for (const z of kz) z.a = z.b;
        const has = kz.filter((z) => z.a.length).length; if (has >= Math.max(1, kz.length * 0.5)) { m.key = keyOf(kz); m.keyW = 0.9; m.mid = true; m.clear = kz.length > 2 && m.key !== 0 && kz.every((z) => z.a.length === Math.abs(m.key) && keyOf([z]) === m.key); /* every staff shows exactly these signs */ }
        m.time = timeOf(tz.filter((d) => d.length)); if (m.time && tz.filter((d) => d.length).length < tz.length * 0.5) m.time = null;
      }
      if (carry && b) { m.first = true; if (m.key == null) { m.key = carry.key; m.keyW = carry.keyW; } delete m.mid; m.time = m.time || carry.time; carry = null; }
      m.repS = b === 0 ? sy.repS0 : prev && prev.repS; m.repE = bar && bar.repE; m.dbl = bar && bar.n > 1 && !bar.repE && !bar.repS;
      M.push(m);
    }
  });
  if (!M.length) return null;
  // ----- key: a line that differs alone is a misreading -----
  const fix = all[0].fix; let keyV = {};
  const starts = M.filter((m) => m.first);
  starts.forEach((m) => { keyV[m.key] = (keyV[m.key] || 0) + 0.3 + m.keyW; });
  let cur = null; const plain = (m) => m.key && m.keyW > 0.95 && m.keyN > 2; // the same signs in every one of three or more staves are no misreading
  M.forEach((m, i) => {
    if (fix != null) { m.K = fix; return; }
    if (m.key != null) {
      if (cur == null) { const nx = starts[1]; cur = starts.length > 1 && m.key !== nx.key && m.keyW < nx.keyW ? nx.key : m.key; if (!plain(m) && starts.length > 2 && starts.filter((s) => s.key === cur).length === 1 && !M.some((q) => q.mid)) cur = +Object.entries(keyV).sort((a, b) => b[1] - a[1])[0][0]; } else if (m.key !== cur) {
        const next = starts.find((s) => s.sys > m.sys);
        if (m.mid ? m.clear || !next || next.key === m.key || m.sys === starts[starts.length - 1].sys : (m.keyW > 0.6 && (!next || next.key === m.key)) || plain(m)) cur = m.key;
      }
    }
    m.K = cur ?? 0;
    if (m.key2 != null) { const next = starts.find((s) => s.sys > m.sys); if (!next || next.key === m.key2) cur = m.key2; else delete m.key2; }
  });
  // no key signature, but a sign right at the start of the line: it belongs to the first note (only what does not fit the key)
  M.forEach((m) => { for (const [k, z] of Object.entries(m.zone || {})) {
    const K = signs(m, k), want = (K > 0 ? SHARPS : FLATS).slice(0, Math.abs(K)), kind = K > 0 ? 'sharp' : 'flat', heads = (m.ev[k] || []).flatMap((e) => (e.rest ? [] : e.h || []));
    const odd = z.a.filter((a) => !(a.k.replace(/^k/, '') === kind && want.includes(STEPS[(((TOP[z.clef] - Math.round(a.posF)) % 7) + 7) % 7])) && a.k !== 'nat'); if (odd.length > 2) continue;
    for (const a of odd) if (heads.some((h) => h.x - a.x > m.S * 0.5 && h.x - a.x < m.S * 4 && Math.abs(h.posF - a.posF) < 0.7)) (m.accs[k] = m.accs[k] || []).push(a);
  } });
  // ----- metre -----
  const barLen = (t) => (t[0] * 192) / t[1];
  const freeOf = (ev, S) => { if (!ev || !ev.length) return null; const v = voices(ev, S), a = solve(v ? v[0] : ev, 0, null, S); if (v && v[1].length) { const b = solve(v[1], 0, null, S); if (b.len > a.len) return b; } return a; };
  // songs of a hymnal and old music: no metre and no barlines within the lines. Every line stays one bar with all its notes
  const inner = all.map((sy) => sy.bars.filter((b, i) => b.x < Math.min(...sy.staves.map((s) => s.right)) - sy.S * 6 && !b.repE && !b.repS && !(b.n > 1)).length), loose = !M.some((m) => m.time) && all.length > 1 && inner.filter((n) => !n).length >= all.length * 0.7;
  const solo = clefs.every((c) => c === 'perc'); // swing without readable threes: the drums do not decide about the metre
  const measure = (m) => { m.free = m.ev.map((ev) => freeOf(ev, m.S)); m.nat = m.free.filter((f, k) => f && (solo || clefs[k] !== 'perc') && !f.ev.every((q) => q.e.rest && q.d === 'w')).map((f) => f.len); };
  M.forEach(measure);
  const modeLen = (ms) => { const v = {}; ms.forEach((m) => m.nat.forEach((l) => { if (l > 0) v[l] = (v[l] || 0) + 1; })); const L = [192, 144, 96, 72, 240, 288, 36, 120, 168, 216, 48, 384]; return L.reduce((a, l) => ((v[l] || 0) > a.n ? { l, n: v[l] } : a), { l: 192, n: 0 }); };
  const METRE = { 192: [4, 4], 144: [3, 4], 96: [2, 4], 72: [3, 8], 240: [5, 4], 288: [6, 4], 36: [3, 16], 48: [1, 4], 120: [5, 8], 168: [7, 8], 216: [9, 8], 384: [4, 2] };
  let time = M[0].time;
  // the next movement or section has another metre, but its sign was not seen: most staves of six bars in a row
  // have the same other length, after a double bar or at the start of a line. Without this one metre is taken for all
  if (time && !M.some((m, i) => i && m.time)) for (let i = 4, L0 = barLen(time); i < M.length - 5; i++) {
    if (!(M[i].first || M[i - 1].dbl || M[i - 1].repE)) continue;
    const part = (a, b, l) => { const n = M.slice(a, b).flatMap((m) => m.nat); return n.length ? n.filter((q) => q === l).length / n.length : 0; };
    const l = modeLen(M.slice(i, i + 6)).l; if (l === L0 || !METRE[l] || part(i - 4, i, L0) < 0.7 || part(i, i + 6, l) < 0.7 || part(i, i + 2, l) < 0.7) continue;
    let t = METRE[l]; if (l === 288) { let two = 0, three = 0; M.slice(i, i + 6).forEach((m) => m.free.forEach((f) => f && f.ev.forEach((q) => { if (q.t === 96 || q.t === 192) three++; if (q.t === 144) two++; }))); if (three > two) t = [3, 2]; }
    M[i].time = t; L0 = l;
  }
  const ml = modeLen(M);
  // handwriting: the figures are often missing or wrong. The length that makes the most bars work out decides, a figure only helps
  if (res.some((r) => r.hand)) { const l = handLen(M, time ? barLen(time) : 0); if (l) { if (time && barLen(time) !== l) time = null; ml.l = l; } }
  if (time && !solo && barLen(time) !== ml.l && ml.n >= 6 && !M.some((m, i) => i && m.time)) { const t = M.reduce((a, m) => a + m.nat.filter((l) => l === barLen(time)).length, 0); if (t < ml.n * 0.25) time = null; }
  if (!time) {
    time = METRE[ml.l] || [4, 4];
    // same length, two readings: a digit that was seen alone, else where the longer notes begin
    if (ml.l === 144 && hint['8'] + hint['6'] > hint['4'] + hint['3']) time = [6, 8];
    else if (ml.l === 144 && hint['4'] + hint['3'] <= hint['8'] + hint['6']) {
      let six = 0, three = 0;
      M.forEach((m) => m.free.forEach((f) => { if (!f || f.len !== 144) return; f.ev.forEach((q) => { const l = q.l, t = q.t; if (l >= 48 && (t === 48 || t === 96)) three++; if (l >= 48 && t === 72) six++; if (l === 72) six += 0.5; }); }));
      if (six > three * 1.5 && six >= 2) time = [6, 8];
    } else if (ml.l === 96 && hint['8'] > hint['2'] + hint['4']) time = [4, 8];
  }
  const t0 = time;
  M.forEach((m, i) => { if (i && m.time && barLen(m.time)) { const seg = M.slice(i, i + 4), good = seg.reduce((a, q) => a + q.nat.filter((l) => l === barLen(m.time)).length, 0), old = seg.reduce((a, q) => a + q.nat.filter((l) => l === barLen(time)).length, 0); if (good >= old) time = m.time; } m.T = time; m.L = barLen(time); });
  // ----- tremolos that make the bar too long, while it works out without them, are none -----
  M.forEach((m) => {
    let hit = false;
    m.ev.forEach((ev, k) => {
      const f = m.free[k]; if (!ev || !f || f.len === m.L || !ev.some((e) => e.trP)) return;
      const o = ev.map((e) => (e.trP ? { ...e, p: e.p0, trP: 0 } : e)), n = freeOf(o, m.S); if (Math.abs(n.len - m.L) < Math.abs(f.len - m.L)) { m.ev[k] = o; hit = true; }
    });
    if (hit) measure(m);
  });
  // ----- breath marks: a comma on or above the topmost line looks like a short rest, and the bar gets too long by just that much -----
  M.forEach((m) => {
    let hit = false;
    m.ev.forEach((ev, k) => {
      const f = m.free[k]; if (!f || f.len <= m.L) return; const c = ev.filter((e) => e.rest && e.y < 0.6 && e.p.e + e.p.s + e.p.t + e.p.x > 0.5); if (!c.length) return;
      const less = ev.filter((e) => !c.includes(e)), n = less.length && freeOf(less, m.S); if (n && n.len === m.L) { m.ev[k] = less; hit = true; }
    });
    if (hit) measure(m);
  });
  const free = loose && new Set(M.map((m) => Math.max(0, ...m.nat))).size > Math.max(1, M.length * 0.4) && M.filter((m) => Math.max(0, ...m.nat) > 192).length >= M.length * 0.5;
  if (free) M.forEach((m) => { const l = Math.max(0, ...m.nat); if (l) { m.L = l; m.cad = l; } });
  // ----- barlines that were not seen or that are none -----
  for (let i = 0; i < M.length; i++) {
    const m = M[i], n = M[i + 1], L = m.L;
    if (!m.nat.length || free) continue;
    const md = med(m.nat);
    if (n && n.sys === m.sys && n.nat.length && !m.dbl && !m.repE && !n.repS && i > 0) {
      const mn = med(n.nat);
      if (md < L - 5 && mn < L - 5 && Math.abs(md + mn - L) < 1 && m.nat.filter((q) => q === md).length >= m.nat.length * 0.6) {
        for (let k = 0; k < nSt; k++) { if (n.ev[k]) m.ev[k] = (m.ev[k] || []).concat(n.ev[k]); if (n.accs[k]) m.accs[k] = (m.accs[k] || []).concat(n.accs[k]); if (n.clefCh[k]) m.clefCh[k] = (m.clefCh[k] || []).concat(n.clefCh[k]); if (n.at[k]) m.at[k] = m.at[k] ? { st: m.at[k].st, at: m.at[k].at.concat(n.at[k].at) } : n.at[k]; }
        m.nat = m.nat.map(() => L); m.repE = n.repE; m.dbl = n.dbl; m.x1 = n.x1; m.wb = n.wb; M.splice(i + 1, 1); continue;
      }
    }
    const k = Math.round(md / L);
    if (k >= 2 && k <= 4 && Math.abs(md - k * L) < 1) {
      // cut where the best read part reaches the bar length
      let bi = -1, bc = 1e9; m.free.forEach((f, q) => { if (f && Math.abs(f.len - k * L) < 1 && f.cost < bc) { bc = f.cost; bi = q; } });
      const cuts = []; if (bi >= 0) for (let j = 1; j < k; j++) { const e = m.free[bi].ev.find((q) => q.t >= j * L - 0.5); if (e) cuts.push(e.e.x - m.S * 1.3); }
      if (cuts.length === k - 1) {
        const news = [...Array(k)].map((_, j) => { const a = j ? cuts[j - 1] : -1e9, b = j < k - 1 ? cuts[j] : 1e9, f = (l) => l && l.filter((q) => q.x >= a && q.x < b); return { ...m, ...(j ? { wa: a } : {}), ...(j < k - 1 ? { wb: b } : {}), first: j === 0 && m.first, repS: j === 0 && m.repS, repE: j === k - 1 && m.repE, dbl: j === k - 1 && m.dbl, ev: m.ev.map(f), accs: m.accs.map(f), clefCh: m.clefCh.map(f), nat: m.nat.map(() => L) }; });
        M.splice(i, 1, ...news); i += k - 1;
      }
    }
  }
  // ----- bars without a metre (old and free music, recitatives): far more notes than the metre has room for -----
  // The bar gets the length the voices agree on, otherwise notes would have to be left out
  const steady = M.length > 11 && M.filter((m) => m.nat.length && m.nat.filter((l) => Math.abs(l - m.L) < 1).length >= m.nat.length * 0.5).length > M.length * 0.8;
  M.forEach((m) => {
    if (free || (m.nat.length && m.nat.every((l) => l === m.L))) return; // whole or already cut
    const F = m.free.filter((f, k) => f && clefs[k] !== 'perc' && f.ev.length && /* drums play in time */ !f.ev.every((q) => q.e.rest && q.d === 'w')), V = F.length; if (!V) return;
    const cnt = {}; F.forEach((f) => { cnt[f.len] = (cnt[f.len] || 0) + 1; });
    const [N, n] = Object.entries(cnt).map(([l, c]) => [+l, c]).sort((a, b) => b[1] - a[1] || b[0] - a[0])[0];
    let len = 0;
    if (N > m.L + 11 && N % 12 === 0 && (V > 2 ? n >= V * 0.6 : V === 2 && n === 2)) len = N;
    else if (F.every((f) => f.len > m.L * 1.3)) len = Math.ceil((n > 1 && n >= V * 0.5 ? N : Math.max(...F.map((f) => f.len))) / 48 - 0.01) * 48;
    // groups of five, six or seven are what makes it look too long: the metre holds
    if (len && m.ev.every((ev, k) => { if (!ev || !ev.length || !m.free[k] || m.free[k].len === m.L || m.free[k].ev.every((q) => q.e.rest)) return true; const r = solve1(ev, m.L, null, m.S), z = r.ev[r.ev.length - 1]; return r.ev.length === ev.length && r.ev.some((q) => q.tup > 3) && Math.abs(z.t + z.l - m.L) < 1 && r.cost / Math.sqrt(ev.length) < 1.2; })) return;
    // nearly the whole piece keeps its metre, and with one or two notes read shorter this bar keeps it, too: a head that is printed poorly
    // (a quarter that looks hollow), no free bar
    if (len && steady) {
      const fits = m.ev.map((ev, k) => { const f = m.free[k]; if (!ev || !ev.length || !f || f.len <= m.L + 0.5) return ev || true; const ok = (l) => { const r = solve1(l, m.L, null, m.S), z = r.ev[r.ev.length - 1]; return z && r.ev.length === l.length && Math.abs(z.t + z.l - m.L) < 1 && r.cost < f.cost + 4.5 ? r.cost : 1e9; };
        if (ok(ev) < 1e9) return ev; let b = null, bc = 1e9; ev.forEach((e, i) => { if (e.rest || !((e.p.h || 0) > (e.p.q || 0))) return; const l = ev.map((q, n) => (n === i ? { ...q, p: { ...q.p, q: q.p.h, h: q.p.q } } : q)), c = ok(l); if (c < bc) { bc = c; b = l; } }); return b; });
      if (fits.every(Boolean)) { fits.forEach((l, k) => { if (Array.isArray(l) && l !== m.ev[k]) { m.ev[k] = l; m.free[k] = null; } }); return; }
    }
    if (len && len <= 192 * 12) { m.L = len; m.cad = len; }
  });
  // ----- upbeat -----
  let pickup = 0;
  const f0 = M[0].nat; if (M.length > 1 && f0.length) { const l = med(f0); if (l < M[0].L - 5 && f0.filter((q) => Math.abs(q - l) < 1).length >= f0.length * 0.6 && l % 6 === 0) pickup = l; 
    // all staves are too short, half of them agree on the length
    const n = {}; f0.forEach((q) => { n[q] = (n[q] || 0) + 1; }); const b = +Object.keys(n).reduce((x, y) => (n[y] > n[x] ? y : x));
    if (!pickup && f0.length > 2 && f0.every((q) => q < M[0].L * 0.6) && n[b] >= f0.length * 0.5 && b % 12 === 0) pickup = b; }

  // ----- short bars inside the piece: a phrase ends, the next one begins with an upbeat. Only if the staves agree -----
  const shortOf = (m) => {
    if (!m || m.cad || m.nat.length < 2) return 0; const l = med(m.nat), eq = m.nat.filter((q) => Math.abs(q - l) < 1).length;
    if (l % 24 || l < 24 || l > m.L - 23 || eq < m.nat.length * 0.75) return 0;
    const f = m.free.filter((q) => q && Math.abs(q.len - l) < 1); return f.every((q) => q.cost / Math.sqrt(q.ev.length || 1) < 1.2) ? { l, eq } : 0;
  };
  M.forEach((m, i) => {
    if (!i) return; const a = shortOf(m); if (!a) return; const n = shortOf(M[i + 1]), v = shortOf(M[i - 1]), end = i === M.length - 1;
    const pair = (n && a.l + n.l === m.L) || (v && a.l + v.l === m.L) || (end && pickup && a.l + pickup === m.L);
    if (pair || (a.eq >= 3 && a.eq === m.nat.length)) m.short = a.l;
  });
  // ----- note values of every bar -----
  const last = clefs.map(() => ({})); // ties carry an accidental over the barline
  const twoV = clefs.map(() => false);
  const parts = clefs.map(() => []); // per part, per bar: [voice events, voice events]
  M.forEach((m, mi) => {
    const L = mi === 0 && pickup ? pickup : m.short || m.L, S = m.S;
    // the first note stands far inside the bar: the voice comes from the other staff and is silent here before
    const late = (ev, k) => { const [a, b] = m.at[k].at[0]; return !ev[0].rest && (ev[0].x - a) / (Math.min(b, a + S * 80) - a) > 0.33; };
    const pick = (anchors, gaps) => m.ev.map((ev, k) => {
      if (!ev || !ev.length) return { cost: 0, v: [[], []] };
      const one = (list, an, gap, open) => solve(gap ? list.map((e) => ({ ...e, gapBefore: true })) : list, L, an, S, open);
      const v = voices(ev, S);
      if (!v) {
        const r = one(ev, anchors); if (!gaps || r.cost < GAP.from || r.ev.some((q) => q.whole)) return { cost: r.cost, v: [r.ev, []] };
        // perhaps a rest was not seen: rather that than a note value that was read clearly being wrong. The other
        // voices tell where it is missing (not always at the end of the bar)
        const w = wideAt(ev), g = solve(ev.map((e, i) => ({ ...e, src: e, gapBefore: GAP.at, gapFree: GAP.free - GAP.wide * w[i], ...(!i && late(ev, k) ? { front: GAP.at } : {}) })), L, anchors, S); g.ev.forEach((q) => { q.e = q.e.src.src || q.e.src; });
        return g.cost < r.cost - GAP.less ? { cost: g.cost, v: [g.ev, []] } : { cost: r.cost, v: [r.ev, []] };
      }
      let best = null;
      const free = ev.filter((e) => e.free), ways = [[v[0], v[1], 0]], byX = (p, q) => p.x - q.x; if (free.length) ways.push([v[0].filter((e) => !e.free), v[1].concat(free).sort(byX), 0]);
      { // the staff has two voices only for a part of the bar: in front of it and behind it there is one line, whichever way its
        // stems point. It goes on in the first voice, the second one begins or stops there
        const pair = ev.filter((e) => ev.some((q) => q !== e && v[0].includes(e) !== v[0].includes(q) && Math.abs(q.x - e.x) < S * 1.35)), p0 = Math.min(...pair.map((e) => e.x)), p1 = Math.max(...pair.map((e) => e.x));
        for (const f of [(e) => e.x > p1, (e) => e.x < p0, (e) => e.x > p1 || e.x < p0]) { const mv = v[1].filter((e) => !e.rest && f(e) && !pair.includes(e)); if (mv.length && !ways.some((w) => w[2] === mv.length) && mv.length < v[1].length) ways.push([v[0].concat(mv).sort(byX), v[1].filter((e) => !mv.includes(e)), mv.length]); }
      }
      for (const [a, b, moved] of ways) {
        let r0 = one(a, anchors), r1 = one(b, anchors);
        // the voice that fills the bar gives the times for the other one
        const full = (r, l) => r.cost / Math.max(1, l.length);
        const lead = full(r0, a) <= full(r1, b) ? 0 : 1, an = beside((lead ? r1 : r0).ev, lead ? a : b, S).concat(anchors || []);
        const lr = lead ? r1 : r0, le = lr.ev[lr.ev.length - 1], fills = !!le && (le.whole || le.t + le.l > L - 1);
        if (lead) r0 = one(a, an, true, fills); else r1 = one(b, an, true, fills);
        { // triplets all through in both voices with a rest that is printed once for both
          const l = lead ? r1 : r0, f = lead ? r0 : r1, list = lead ? a : b, R = l.ev.filter((q) => q.e.rest).map((q) => q.e);
          if (R.length && l.ev.every((q) => q.tup) && (list.length + R.length) * 16 === L && !list.some((e) => e.rest)) {
            const all = [...list, ...R.map((e) => ({ ...e }))].sort((p, q) => p.x - q.x), g = solve(all, L, an, S); if (g.ev.length === all.length && g.ev.every((q) => q.tup) && g.cost <= f.cost + 3) { if (lead) r0 = g; else r1 = g; }
          }
        }
        // a line that goes on alone belongs to the first voice: the second one stops, not the first
        const e0 = r0.ev[r0.ev.length - 1], e1 = r1.ev[r1.ev.length - 1], stops = !moved && ways.length > 1 && e0 && e1 && !e0.whole && !e1.whole && e0.t + e0.l < e1.t + 1;
        const c = r0.cost + r1.cost + (moved ? -0.4 : 0) + (stops ? 1 : 0); if (!best || c < best.cost) best = { cost: c, v: [r0.ev, r1.ev] };
      }
      // tightly set notes with stems up and down look like two voices. All in one row they fill the bar exactly: one voice
      if (!ev.some((e, i) => i && e.x - ev[i - 1].x < S * 0.7)) { const r = one(ev.map((e) => ({ ...e, src0: e })), anchors), z = r.ev[r.ev.length - 1]; if (r.ev.length === ev.length && !r.ev.some((q) => q.whole || q.gap) && Math.abs(z.t + z.l - L) < 1 && (r.cost < 0.35 * ev.length + 0.4 || r.cost < best.cost)) { r.ev.forEach((q) => { q.e = q.e.src0 || q.e; }); return { cost: r.cost, v: [r.ev, []] }; } }
      return best;
    });
    const nEv = m.ev.map((e) => (e ? e.length : 0)), alone = nEv.filter(Boolean).length < 2;
    let sol = pick(null, alone);
    // notes above each other sound together: the well-read staves help the others
    const full = (s) => s.v.some((l) => { const q = l[l.length - 1]; return q && (q.whole || q.t + q.l > L - 1); });
    const good = sol.filter((s, k) => nEv[k] && s.cost < 0.35 * nEv[k] + 0.4 && full(s));
    if (good.length && good.length < nEv.filter(Boolean).length) {
      const an = []; good.forEach((s) => s.v.flat().forEach((q) => { if (!an.some((a) => Math.abs(a.x - q.e.x) < S * 0.3 && a.t === q.t)) an.push({ x: q.e.x, t: q.t, w: 0.8 }); }));
      sol = pick(an, true).map((s, k) => (good.includes(sol[k]) ? sol[k] : s));
    }
    // a head that did not fit in as a note of its own, but stands right beside another one: the second note of a chord
    sol.forEach((s, k) => {
      const l = s.v.flat(), on = new Set(l.map((q) => q.e)); if (!nEv[k] || on.size === nEv[k]) return;
      for (const e of m.ev[k]) {
        if (on.has(e) || e.rest || !(e.h || []).length) continue;
        const q = l.filter((o) => !o.whole && !o.e.rest && Math.abs(o.e.x - e.x) < S * JOIN[e.p.w > 0.4 ? 1 : 0] && !o.e.h.some((a) => e.h.some((b) => a.pos === b.pos))).sort((a, b) => Math.abs(a.e.x - e.x) - Math.abs(b.e.x - e.x))[0]; if (!q) continue;
        const neu = { ...q.e, h: [...q.e.h, ...e.h] }; m.ev[k] = m.ev[k].filter((o) => o !== e).map((o) => (o === q.e ? neu : o)); q.e = neu; nEv[k]--; s.cost = Math.max(0, s.cost - 1.5 - 5 * e.conf - e.h.length + 1);
      }
    });
    // doubtful bars of one voice: the other readings
    if (!spans) sol.forEach((s, k) => {
      const ev = m.ev[k], l = s.v[0]; if (!nEv[k] || s.v[1].length || nEv[k] > 24 || l.some((q) => q.whole)) return;
      const last = l[l.length - 1], tail = last ? L - last.t - last.l : L, A = []; sol.forEach((o, j) => { if (j !== k && nEv[j]) o.v.flat().forEach((q) => { if (!q.whole) A.push({ x: q.e.x, t: q.t }); }); });
      const off = l.some((q) => { const o = A.filter((a) => Math.abs(a.x - q.e.x) < S * 0.45); return o.length && o.every((a) => Math.abs(a.t - q.t) > 1); });
      if (!(tail > 1 || l.length < nEv[k] || off || l.some((q) => q.gap) || s.cost / Math.sqrt(nEv[k]) > 2.2)) return;
      const an = []; A.forEach((a) => { if (!an.some((q) => Math.abs(q.x - a.x) < S * 0.3 && q.t === a.t)) an.push({ ...a, w: 0.8 }); });
      (m.alt || (m.alt = {}))[k] = others(ev, l, L, an, S);
    });
    const cross = apart(sol); // notes of a beam over two staves go back to their own one
    if (m.alt) cross.forEach((k) => { delete m.alt[k]; });
    sol.forEach((s, k) => { if (s.v[1].length) { twoV[k] = true; if (!cross.has(k)) unison(s.v); } parts[k].push({ v: s.v, L, m, x: cross.has(k), c: nEv[k] ? s.cost / Math.sqrt(nEv[k]) : 0 }); });
  });
  // two whole notes above each other have no stems. Where the staff has two voices all around, they are one for each
  parts.forEach((p, k) => {
    const two = (q) => q && !q.whole && q.v[1].some((e) => !e.e.rest); if (!twoV[k]) return;
    const T = p.map(two); p.forEach((q, i) => {
      if (T[i] || q.v[1].length || q.v[0].length !== 1) return; const [e] = q.v[0]; if (e.whole || e.e.rest || e.e.dir || e.e.h.length !== 2 || !(T[i - 1] || T[i + 1] || (T[i - 2] && T[i + 2]))) return;
      const h = [...e.e.h].sort((a, b) => a.pos - b.pos), one = (o) => ({ ...e, e: { ...e.e, h: [o], y: o.pos } }); q.v = [[one(h[0])], [one(h[1])]];
    });
  });
  // one hand hands the line over to the other in the middle of the bar: one staff stops exactly where the next one begins.
  // Nothing is missing there, and the silent part has no rest in print
  M.forEach((m, i) => {
    const Q = parts.map((p) => { const q = p[i], l = q && q.v[0]; if (!l || !l.length || l.some((e) => e.whole || e.l > 24)) return null; const z = l[l.length - 1]; return { q, k: l[0].t, end: z.t + z.l, x0: l[0].e.x, x1: z.e.x, only: l.slice(1).every((e) => !e.gap), one: !q.v[1].length }; });
    for (let k = 0; k + 1 < Q.length; k++) for (const [a, b] of [[Q[k], Q[k + 1]], [Q[k + 1], Q[k]]]) if (a && b && a.only && b.only && b.one && b.k > 1 && a.k < 1 && Math.abs(a.end - b.k) < 1 && Math.abs(b.end - b.q.L) < 1 && b.x0 > a.x1) { a.q.hand = 'end'; b.q.hand = 'start'; }
  });
  // ----- events with pitches -----
  const placed = []; // written events with the place where they stand on the page
  const staves = clefs.map((clef0, k) => {
    const st = { clef: null, ev: [] }; if (twoV[k]) st.v2 = [];
    let shown = null;
    const tieAlt = last[k];
    parts[k].forEach(({ v, L, m, hand, x: crossed }) => {
      const S = m.S, ka = keyAlter(signs(m, k)), ka2 = m.key2 != null ? keyAlter(normKey(m.key2)) : null, c0 = m.clef[k] || shown || clef0, chg = m.clefCh[k] || [];
      const clefAt = (x) => { let c = c0; for (const q of chg) if (q.x < x) c = q.clef; return c; };
      // accidentals: to the next head on the right at the same height
      const heads = v.flat().flatMap((q) => (q.e.h || []).concat(q.e.gr || []));
      heads.forEach((h) => { h.acc = null; });
      for (const a of [...(m.accs[k] || [])].sort((p, q) => q.x - p.x)) {
        let b = null, bd = 1e9;
        for (const h of heads) { const dx = h.x - a.x, dy = Math.abs(h.posF - a.posF); if (dx < S * 0.5 || dx > S * 5 || dy > 0.95 || h.acc) continue; const d = dy * 2.5 + dx / S; if (d < bd) { bd = d; b = h; } }
        if (!b) continue; b.acc = a.k.replace('ksharp', 'sharp').replace('kflat', 'flat');
        // a head right between two places: its accidental says which one it is
        const q = Math.round(a.posF); if (Math.abs(b.posF - Math.floor(b.posF) - 0.5) < 0.2 && q !== b.pos && Math.abs(q - b.posF) < 0.75 && Math.abs(q - a.posF) < 0.3) b.pos = q;
      }
      const AL = { sharp: 1, flat: -1, nat: 0, dsharp: 2 }, state = {}; let late = false;
      const order = heads.sort((p, q) => p.x - q.x);
      order.forEach((h) => {
        const cl = clefAt(h.x), idx = (TOP[cl] ?? 38) - h.pos, step = STEPS[((idx % 7) + 7) % 7], oct = Math.floor(idx / 7), key = step + oct;
        if (ka2 && !late && h.x > m.key2x) { late = true; Object.keys(state).forEach((q) => delete state[q]); }
        if (h.acc) state[key] = AL[h.acc];
        else if (tieAlt[key] != null && state[key] == null) h.tieAl = tieAlt[key];
        const al = state[key] != null ? state[key] : h.tieAl != null ? h.tieAl : (late ? ka2 : ka)[step]; h.key = key; h.al = al;
        h.m = (oct + 1) * 12 + STEP_PC[step] + al;
      });
      Object.keys(tieAlt).forEach((q) => delete tieAlt[q]);
      order.forEach((h) => { if (h.attr.tie > 0.5 && h.al !== ka[h.key[0]]) tieAlt[h.key] = h.al; else delete tieAlt[h.key]; });
      const note = (hs) => { if (DR[k]) return [...new Set(hs.map((h) => DR[k](h)))].sort((p, q) => p - q).map((m) => ({ m, p: 0 })); const n = []; [...hs].sort((p, q) => p.m - q.m).forEach((h) => { if (!n.some((q) => q.m === h.m)) n.push({ m: h.m, p: h.al }); }); return n; };
      const rest = (len) => decompose(len).map((p) => ({ d: p.d, dots: p.dots, rest: true, n: [] }));
      const two = v[0].some((q) => !q.whole && !q.e.rest) && v[1] && v[1].some((q) => !q.whole && !q.e.rest), blank = (len, vi) => { const r = rest(len); if (two || vi || crossed) r.forEach((e) => { e.hid = true; }); return r; };
      const build = (list, vi) => {
        const out = []; let t = 0;
        // Rests are only as long as the room that is really left: places between two sixty-fourths (tuplets) would else make the bar too long, and all bars after it would shift
        const had = () => (out.some((e) => e.tup > 3) && tupGroups(out), out).reduce((a, e) => a + evLen(e), 0), room = (to) => { let n = Math.round(to - had()); if (n < 1) return 0; if (to < L - 0.5) return Math.round(n / 3) * 3; const T = [['s', 8], ['e', 16], ['q', 32], ['h', 64], ['t', 4]], w = n % 3 && (T.find((q) => q[1] === n) || T.find((q) => q[1] < n && (n - q[1]) % 3 === 0)); if (w) { const [d, l] = w; out.push({ d, dots: 0, rest: true, n: [], tup: true, ...(vi || two ? { hid: true } : {}) }); n -= l; } return n - (n % 3); };
        for (const q of list) {
          if (q.whole) { out.push(...rest(L)); t = L; continue; }
          if (q.t > t + 0.5) { const h0 = !t; out.push(...blank(room(q.t), vi || (hand === 'start' && h0))); t = q.t; }
          if (q.e.gr) for (const g of q.e.gr) out.push({ d: 'e', dots: 0, rest: false, n: [{ m: g.m, p: Math.sign(g.al) }], gr: true });
          out.push({ d: q.d, dots: q.dots, rest: !!q.e.rest, n: q.e.rest ? [] : note(q.e.h), ...(q.tup ? { tup: q.tup } : {}), ...(!q.e.rest && q.e.tie > 0.5 ? { tie: true } : {}), ...(q.e.trP ? { _t: q.e.trP } : {}), ...(!q.e.rest && q.e.h.every((h) => h.hd) ? { hd: q.e.h[0].hd } : {}), _x: q.e.x });
          placed.push({ e: out[out.length - 1], x: q.e.x, ys: (q.e.h || []).map((h) => h.y), hs: q.e.h || [], k, v: vi, sys: m.sys, bar: m, rest: !!q.e.rest });
          t += q.l;
        }
        if (t < L - 0.5 || had() < L - 0.5) out.push(...blank(room(L), vi || hand === 'end'));
        for (let i = out.length - 1, o = had() - L; i >= 0 && o > 0.5; i--) { const e = out[i], l = evLen(e); if (!e.rest || e.tup) continue; const w = Math.max(0, Math.ceil((l - o) / 3) * 3); out.splice(i, 1, ...rest(w).map((r) => ({ ...e, ...r }))); o -= l - w; }
        const N = out.filter((e) => !e.gr); N.forEach((e, i) => { const x = N[i + 1]; if (e._t > 0 && x && x._t < 0 && e.d === x.d && e.dots === x.dots) { e.trS = e._t; x.trE = true; } }); N.forEach((e) => delete e._t);
        return out;
      };
      if (m.alt && m.alt[k]) m.alt[k] = m.alt[k].map(({ c, l }) => {
        const o = []; let t = 0; for (const q of l) {
          if (q.whole) { o.push(...rest(L)); t = L; continue; } if (q.t > t + 0.5) { o.push(...rest(q.t - t)); t = q.t; }
          // a head that was left out has no pitch yet
          const n = q.e.rest ? [] : (q.e.h || []).map((h) => { if (h.m != null) return h; const cl = clefAt(h.x), idx = (TOP[cl] ?? 38) - h.pos, step = STEPS[((idx % 7) + 7) % 7]; return { m: (Math.floor(idx / 7) + 1) * 12 + STEP_PC[step] + ka[step], al: ka[step] }; });
          o.push({ d: q.d, dots: q.dots || 0, rest: !!q.e.rest, n: note(n), ...(q.tup ? { tup: q.tup } : {}), sx: Math.round(q.e.x) }); t += q.l;
        }
        if (t < L - 0.5) o.push(...rest(Math.round(L - t))); return { c: +c.toFixed(1), ev: o };
      });
      const a = build(v[0], 0);
      const cl = c0; if (st.clef == null) st.clef = cl; else if (cl !== shown && a[0]) a[0].clef = cl;
      let sh = cl;
      for (const c of chg) { const e = a.find((q) => q._x > c.x); if (e && c.clef !== sh) { e.clef = c.clef; sh = c.clef; } }
      shown = sh;
      st.ev.push(...a); if (st.v2) st.v2.push(...build(v[1], 1));
    });
    if (st.clef == null) st.clef = clef0;
    return st;
  });
  const piano = nSt === 2 && (all.some((sy) => sy.brace) || (clefs[0][0] === 'G' && clefs[1] === 'F'));
  // B is B flat in German chord names, but not where Bb is written
  { const C = all.flatMap((sy) => (sy.r.text && sy.r.text.chords) || []); all.naming = namingOf(C.map((c) => c.t), M[0].K); all.lostFlat = C.filter((c) => c.t === 'Bb/F').length > 2; }
  attach(all, placed, staves, piano, big && big.keys ? nSt - 2 : null, RS);
  // "ta-" on the last note of a line, and the next line begins with the same note without a syllable: held over, though the short stump of the tie was not seen
  const SYS = new Map(placed.map((p) => [p.e, p.sys]));
  for (const st of staves) for (const l of [st.ev, st.v2 || []]) l.forEach((e, i) => {
    const o = l[i + 1]; if (!o || e.tie || e.rest || o.rest || e.gr || o.gr || o.lyr || e.n.length !== o.n.length || !e.n.every((n, j) => n.m === o.n[j].m)) return;
    if (i && l[i - 1].tie && !e.lyr && o.tie && e.d === 'w' && o.d === 'w') { e.tie = true; return; } // one of a chain of whole notes
    if (!/\p{L}-$/u.test(e.lyr || '')) return; const a = SYS.get(e), b = SYS.get(o); if (a == null || b !== a + 1) return;
    for (let j = i + 2; j < l.length && j < i + 6 && !l[j].rest; j++) if (l[j].lyr) { e.tie = true; return; }
  });
  staves.forEach((st) => {
    for (const l of [st.ev, st.v2 || []]) { l.forEach((e) => { if (e._x != null) e.sx = Math.round(e._x); delete e._x; }); untie(l); }
  });
  // ----- a line that is printed once for several voices: all of them sing it (js/omrstimmen.js) -----
  const twins = new Map(); // bar -> [[line read, [voices]], …]
  if (vo) {
    const lenOf = (i) => parts[0][i].L; M.forEach((m, i) => { const l = (all[m.sys].more || []).filter((q) => q.length > 1); if (l.length) twins.set(i, l); });
    const B = staves.map((st) => ['ev', 'v2'].map((v) => { const o = M.map(() => []); let i = 0, left = lenOf(0); for (const e of st[v] || []) { while (left < 0.5 && i + 1 < M.length) left += lenOf(++i); o[i].push(e); if (!e.gr) left -= evLen(e); } return o; })), of = new Map(placed.map((p) => [p.e, p]));
    for (const [i, l] of twins) for (const q of l) { const k = q[0]; if (!B[k][0][i].length) continue; shared(B[k][0][i], B[k][1][i], q.length, evLen).forEach((ev, j) => { const c = ev.find(([e]) => e.clef); if (c && j) delete c[0].clef; B[q[j]][0][i] = ev.map(([e]) => e); B[q[j]][1][i] = null; for (const [e, was] of ev) { const p = of.get(was); if (p) placed.push({ ...p, e, k: q[j], v: 0, hs: p.hs.filter((h) => e.n.some((n) => n.m === h.m)) }); } }); }
    staves.forEach((st, k) => { st.ev = B[k][0].flat(); if (st.v2) { st.v2 = B[k][1].flatMap((b, i) => b || [...rests(lenOf(i)).map((e) => ({ ...e, hid: true }))]); if (!st.v2.some((e) => !e.rest)) delete st.v2; } for (const l of [st.ev, st.v2 || []]) { untie(l); unpair(l); } });
  }
  // ----- bars: key and metre changes, repeats -----
  const meas = {}; const MA = (i) => meas[i] || (meas[i] = {});
  let K = M[0].K, Tm = M[0].T;
  M.forEach((m, i) => {
    // the lines and pages of the sheet (js/score.js "Wie Original")
    if (i && m.first && m.sys !== M[i - 1].sys) MA(i).brk = all[m.sys].r !== all[M[i - 1].sys].r ? 'page' : 'line';
    if (i && m.K !== K) { MA(i).key = m.K; K = m.K; }
    if (i && (m.T[0] !== Tm[0] || m.T[1] !== Tm[1])) { MA(i).time = m.T; Tm = m.T; }
    if (m.short || m.cad) MA(i).cad = m.short || m.cad;
    if (m.repS) MA(i).bar = 'repS';
    if (m.repE) MA(i).bar = m.repS ? 'repB' : 'repE';
    else if (m.dbl && i < M.length - 1 && !(M[i + 1] || {}).repS) MA(i).bar = m.repS ? 'repS' : 'double';
  });
  // section letters, printed bar numbers (they also show whether a bar was missed)
  const seen = new Set(), odd = [], boxed = []; let no0 = 0;
  {
    const pg = new Map(); all.forEach((sy, i) => { const j = sy.r.systems.findIndex((q) => q.staves === sy.idx); pg.set(i, j); });
    const O = [], framed = res.reduce((n, r) => n + ((r.text && r.text.reh) || []).filter((q) => q.box && /^[A-Z]/.test(q.t)).length, 0) > 1; // letters in boxes: a letter without one is a chord
    // many editions count a repeated part twice: "5 (11)", and after the repeat it goes on with 13
    let from = pickup ? 1 : 0, rep = 0; const twice = M.map((m, i) => { if (m.repS) from = i; const r = rep; if (m.repE) { rep += i + 1 - from; from = i + 1; } return r; });
    M.forEach((m, i) => { const t = all[m.sys].r.text; if (!t) return;
      const j = pg.get(m.sys), nm = m.first && !seen.has(m.sys) && (t.nums || []).find((q) => q.sys === j); if (m.first) seen.add(m.sys); if (nm) O.push([i, nm.n, nm.n - (i + (pickup ? 0 : 1)), !!nm.big]);
      const S = all[m.sys].S, x0 = m.first ? -1e9 : (M[i - 1].x1 ?? 0) - S * 3.2, x1 = m.x1 != null && m.x1 < 1e8 ? m.x1 - S * 3.2 : 1e9;
      for (const q of t.reh || []) if (q.sys === j && q.x0 >= x0 && q.x0 < x1 && (q.box || !framed) && !(meas[i] && meas[i].reh)) { if (/^\d+$/.test(q.t)) boxed.push([i, +q.t, +q.t - (i + (pickup ? 0 : 1)), false]); else MA(i).reh = q.t; } });
    // numbers in boxes: they count the bars, or the sections (1, 2, 3 …)
    if (boxed.length && boxed.filter((q) => Math.abs(q[2] - (boxed[0][0] ? 0 : boxed[0][2])) <= 3).length >= boxed.length * 0.6 && (boxed.length > 1 || boxed[0][1] > 9 || !boxed[0][2])) { for (const q of boxed) if (!O.some((o) => o[0] === q[0])) O.push(q); O.sort((a, b) => a[0] - b[0]); } else for (const [i, n] of boxed) MA(i).reh = String(n);
    // segno, coda, "D.S. al Coda", "Fine"
    { const L = []; M.forEach((m, i) => { const t = all[m.sys].r.text, j = pg.get(m.sys), N = m.first && t && t.nav && t.nav.filter((q) => q.sys === j); if (!N || !N.length) return; let b = i + 1; while (b < M.length && M[b].sys === m.sys && !M[b].first) b++;
      const s0 = all[m.sys].staves[0], x = [s0.left]; for (let q = i; q < b; q++) x.push(M[q].x1 != null && M[q].x1 < 1e8 ? M[q].x1 : s0.right); for (const q of N) if (!L.some((e) => e.q === q)) L.push({ q, a: i, b, x }); });
      placeJumps(L, MA, addNav); }
    // brackets over the endings of a repeat: every bar that lies under one for the most part
    M.forEach((m, i) => { const t = all[m.sys].r.text, V = (t && t.volt) || []; if (!V.length) return; const j = pg.get(m.sys), sy = all[m.sys], a = m.first ? sy.staves[0].left + sy.S * 7 : M[i - 1].x1 ?? sy.staves[0].left, b = m.x1 != null && m.x1 < 1e8 ? m.x1 : sy.staves[0].right;
      const v = V.find((q) => q.sys === j && Math.min(q.x1, b) - Math.max(q.x0, a) > (b - a) * 0.55); if (!v || !(/^1/.test(v.n) || (i && (M[i - 1].repE || (meas[i - 1] && meas[i - 1].volta))))) return; MA(i).volta = v.n; });
    // the first figure of a number in a box touches its frame and is lost ("4" for 24): the end of the number fits the count
    if (O.some((q) => !q[2])) for (const q of O) { const w = String(q[1] - q[2]), n = String(q[1]); if (q[2] && w.length > n.length && (w.endsWith(n) || w.startsWith(n))) { q[1] -= q[2]; q[2] = 0; } }
    const cnt = {}; O.forEach(([, , d]) => { cnt[d] = (cnt[d] || 0) + 1; });
    for (const q of O) if (twice[q[0]] && q[2] === twice[q[0]]) { if (!--cnt[q[2]]) delete cnt[q[2]]; q[2] = 0; cnt[0] = (cnt[0] || 0) + 1; }
    const b = Object.entries(cnt).sort((a, c) => c[1] - a[1] || Math.abs(a[0]) - Math.abs(c[0]))[0];
    if (b && +b[0] > 0 && (b[1] > 1 || (O.length === 1 && !O[0][3])) && O[0][2] === +b[0]) no0 = +b[0];
    // from the place on where the count no longer fits
    // one digit read wrong ("17" for 11): the numbers before and after it fit
    { const D = O.filter((q) => !q[3]); for (let k = 0; k + 1 < D.length; k++) { const was = k ? D[k - 1][2] : no0, q = D[k], t = String(q[1]), r = String(q[1] - q[2] + was); if (q[2] !== was && D[k + 1][2] === was && t.length === r.length && [...t].filter((c, i) => c !== r[i]).length === 1) q[2] = was; } }
    let d0 = no0; for (const [i, n, d, big] of O) if (!big && d !== d0 && Math.abs(d - d0) < 12) { odd.push([i, n, d - d0]); d0 = d; }
  }
  // the parts of a large work and the tempo words in the middle of the sheets (js/omrteile.js)
  {
    const pg = new Map(); all.forEach((sy, i) => pg.set(i, sy.r.systems.findIndex((q) => q.staves === sy.idx))); const barAt = (r, j) => M.findIndex((m) => m.first && all[m.sys].r === r && pg.get(m.sys) === j), cand = [];
    if (!RS.some((r) => ((r.text && r.text.songs) || []).length > 1)) for (const r of RS) for (const p of (r.text && r.text.parts) || []) { const i = barAt(r, p.sys); if (i >= 0) cand.push({ ...p, bar: i }); }
    for (const p of keepParts(cand, (i) => i > 0 && (M[i - 1].dbl || M[i - 1].repE))) { if (!p.bar) continue; MA(p.bar).head = p.title; if (!MA(p.bar).brk) MA(p.bar).brk = 'line'; if (!M[p.bar - 1].repE) MA(p.bar - 1).bar = 'final'; }
    for (const r of RS) for (const t of (r.text && r.text.tempi) || []) {
      let i = -1; M.forEach((m, k) => { if (all[m.sys].r === r && pg.get(m.sys) === t.sys && (m.first || (M[k - 1].x1 ?? 1e9) - all[m.sys].S * 2.5 < t.x)) i = k; }); if (i <= (pickup ? 1 : 0) && res[0] === r && !t.sys) continue;
      if (i > 0 && !MA(i).tempo) { MA(i).tempo = t.bpm; if (t.t) MA(i).tempoText = t.t; }
    }
  }
  const sung = all.some((sy) => ((sy.r.text && sy.r.text.lyr) || []).some((l) => sy.idx.includes(l.staff)));
  const names = vo && vo.names((res[0].text || {}).names || {}).every(Boolean) ? vo.names((res[0].text || {}).names || {}) : voiceNames(clefs, { sung, solo: nSt > 2 && (all.some((sy) => sy.staves.length === 1) || alone(staves, M.length)) });
  const P = piano ? [{ name: 'Klavier', staves }] : big && big.keys ? [...staves.slice(0, -2).map((st) => ({ name: '', staves: [st] })), { name: '', staves: staves.slice(-2) }] : staves.map((st, k) => ({ name: names[k], staves: [st] }));
  // after a repeat with two lines of words the text goes on in one, at the height of the second: it is still the first
  { const R = Object.keys(meas).map(Number).filter((i) => meas[i].bar === 'repE' || meas[i].bar === 'repB'), len = (e) => (LEN[e.d] * (e.dots ? 1.5 : 1)) * (e.tup ? (e.tup > 3 ? 4 / e.tup : 2 / 3) : 1), T0 = []; let t = 0; M.forEach((m, i) => { T0[i] = t; t += i || !pickup ? m.L : pickup; });
    for (const i of R) { let j = i + 1; while (j < M.length && M[j].sys === M[i].sys) j++; const a = T0[i + 1], b = T0[j] ?? 1e9; if (a == null) continue; for (const st of staves) { let x = 0; const l = st.ev.filter((e) => { const o = x; if (!e.gr) x += len(e); return !e.gr && o >= a - 1 && o < b - 1 && !e.rest; }); if (l.some((e) => e.ly2) && !l.some((e) => e.lyr)) l.forEach((e) => { if (e.ly2) { e.lyr = e.ly2; delete e.ly2; } }); } } }
  if (big) P.forEach((p, k) => { p.name = big.names[k]; if (big.abbr && (big.silent || !big.keys)) p.abbr = big.abbr[k]; });
  // ----- words of the sheet -----
  const tx = res[0].text || {}, nm = tx.names || {};
  if (vo && vo.abbr) P.forEach((p, k) => { p.abbr = vo.abbr[k]; });
  if (all[0].r === res[0] && !big && !vo) {
    const at0 = all[0].at, byK = {}; all[0].idx.forEach((i, j) => { if (nm[i] && at0[j] >= 0) byK[at0[j]] = nm[i]; });
    if (piano) { const n = byK[0] || byK[1] || nm.brace; if (n) P[0].name = n; } else P.forEach((p, k) => { if (byK[k]) p.name = byK[k]; });
  }
  // words printed once for two voices
  if (!piano && sung) {
    const Z = []; let t = 0; M.forEach((m, i) => { const s = Z[Z.length - 1], l = i || !pickup ? m.L : pickup; if (s && s.sys === m.sys) s[1] = t + l; else Z.push(Object.assign([t, t + l], { sys: m.sys })); t += l; });
    const on = P.map((p, k) => k).filter((k) => !big || big.sung[k]), st = on.map((k) => P[k].staves[0]); levelVerses(st); agreeWords(st, Z); shareWords(st, on.map((k) => P[k].name), Z);
  }
  // lines with a rhythm to clap (js/omrtrommel.js): each a line of its own above the voice it stands over
  const claps = [];
  if (RS.some((r) => r.rhythm && r.rhythm.length)) {
    const pg = all.map((sy) => sy.r.systems.findIndex((q) => q.staves === sy.idx)), K = new Map(), V = ['w', 'h', 'q', 'e', 's', 't'], rest = (l) => { const o = []; let t = l; for (const d of V) { while (t >= LEN[d]) { o.push({ d, dots: 0, rest: true, n: [] }); t -= LEN[d]; } } return o; };
    M.forEach((m, i) => { const sy = all[m.sys]; for (const q of sy.r.rhythm || []) { if (q.sys !== pg[m.sys]) continue; const j = sy.idx.indexOf(q.above), k = j < 0 ? -1 : piano ? 0 : sy.at[j]; if (k >= 0) (K.get(k) || K.set(k, []).get(k))[i] = q; } });
    for (const [k, R] of [...K].sort((a, b) => a[0] - b[0])) {
      const ev = [], lens = [], odd = []; rhythmSame(M.map((m, i) => {
        const l = i || !pickup ? m.short || m.cad || m.L : pickup, q = R[i]; let B = null;
        if (q) { const a = m.first ? q.left : M[i - 1].x1 ?? q.left, b = m.x1 != null && m.x1 < 1e8 ? m.x1 : q.right, T = q.T.filter((t) => t.x > a + q.S * 0.3 && t.x < b - q.S * 0.2), P = parts.flatMap((p) => (p[i] ? p[i].v.flat().filter((e) => !e.whole && e.e).map((e) => [e.e.x, e.t]) : []));
          const at = (x) => { const o = P.filter((p) => Math.abs(p[0] - x) < q.S * 0.7).sort((g, h) => Math.abs(g[0] - x) - Math.abs(h[0] - x))[0]; return o ? o[1] : null; }; B = rhythmBar(T, l, at); if (!B) B = rhythmBar(T, l); if (!B && T.filter((t) => t.h && t.v > 0.6).length > 1) odd.push(i); }
        lens.push(l); return B;
      })).forEach((B, i) => {
        const l = lens[i]; if (B && B.length) for (const e of B) ev.push(e.h ? { d: e.d, dots: e.dots, rest: false, n: [{ m: 39, p: 0 }], ...(e.x != null ? { sx: Math.round(e.x) } : {}) } : { d: e.d, dots: e.dots, rest: true, n: [] }); else ev.push(...rest(l));
      });
      if (ev.some((e) => !e.rest)) claps.push({ k, odd, part: { name: 'Klatschen', staves: [{ clef: 'perc', one: true, ev }] } });
    }
  }
  const f = res[0].full || res[0].img;
  // what did not work out while reading (js/plausible.js): [staff, bar, cost, time filled with rests, signs left out, notes that do not stand under each other]
  const doubt = [], bars = [], alt = {};
  M.forEach((m, i) => {
    const T = parts.map((p) => (p[i] ? p[i].v.flat().filter((q) => !q.whole).map((q) => ({ x: q.e.x, t: q.t })) : [])), L = parts[0][i] ? parts[0][i].L : 0;
    parts.forEach((p, k) => {
      const q = p[i], n = m.ev[k] ? m.ev[k].length : 0; if (!q || !n) return;
      const v0 = q.v[0], whole = v0.some((e) => e.whole), last = v0[v0.length - 1], end = v0.reduce((a, e) => a + e.l, 0), drop = n - q.v.flat().filter((e) => !e.uni).length; let gap = !q.hand && q.v.flat().some((e) => e.gap), tail = whole || !last || q.hand ? 0 : Math.max(0, Math.round(L - last.t - last.l)), fill = whole || !v0.length ? 0 : Math.max(0, Math.round(L - end));
      let off = 0; for (const a of T[k]) { const o = T.flatMap((l, j) => (j === k ? [] : l.filter((b) => Math.abs(b.x - a.x) < m.S * 0.45))); if (o.length && o.every((b) => Math.abs(b.t - a.t) > 1)) off++; }
      // one of two voices fills the bar: the other one may begin later or stop before, nothing is missing
      const holds = q.v[0].length && q.v[1].length && q.v.some((l) => { const z = l[l.length - 1]; return z.whole || (l[0].t < 1 && z.t + z.l > L - 1 && !l.some((e) => e.gap)); }) && q.c < 1.3 && !drop; if (holds) { tail = 0; gap = false; fill = 0; }
      if (spans && m.at[k]) spans.push({ ...m.at[k], c: q.c, fill, drop: Math.max(0, drop), off });
      if (tail > 1 || gap || drop > 0 || off > 0 || q.c > 2.2) for (const k2 of ((twins.get(i) || []).find((l) => l[0] === k) || [k])) { doubt.push([k2, i, +q.c.toFixed(1), tail, Math.max(0, drop), off, ...(gap ? [1] : [])]); if (m.alt && m.alt[k] && m.alt[k].length) alt[k2 + ':' + i] = m.alt[k]; }
    });
    const sy = all[m.sys], xs = m.ev.flat().filter(Boolean).map((e) => e.x); if (!xs.length) return void bars.push(null);
    // the whole bar from line to line, also where nothing was read in it; staves that lean need a little more room
    const lean = Math.min(m.S * 1.5, Math.max(0, ...sy.staves.map((s) => Math.abs(s.slope || 0) * (s.botAt(xs[0]) - s.topAt(xs[0]))))), x0 = Math.min(m.wa, Math.min(...xs) - m.S) - m.S * 0.7 - lean, x1 = Math.max(m.wb ?? Math.min(m.wr + m.S * 0.3, Math.max(...xs) + m.S * 12), Math.max(...xs) + m.S) + m.S * 0.7 + lean, xm = Math.min(Math.max(...xs), Math.max(Math.min(...xs), (x0 + x1) / 2));
    // notes far above or below the staff: how much room they need, in heights of the staff
    const far = (k) => { const P = (m.ev[k] || []).flatMap((e) => (e.rest ? [] : (e.h || []).map((h) => h.pos))); if (!P.length) return []; const u = (3 - Math.min(...P)) / 8, d = (Math.max(...P) - 5) / 8; return u > 1.1 || d > 1.1 ? [null, [+Math.min(3, Math.max(1.1, u)).toFixed(2), +Math.min(3, Math.max(1.1, d)).toFixed(2)]] : []; };
    bars.push([RS.indexOf(sy.r), Math.max(0, Math.round(x0)), Math.round(x1), ...sy.staves.flatMap((st, j) => (sy.at[j] >= 0 ? (sy.more ? sy.more[j] : [sy.at[j]]).map((k) => [k, Math.round(st.topAt(xm)), Math.round(st.botAt(xm)), ...far(sy.at[j])]) : []))]);
  });
  // the first bar of every page
  const from = RS.map((_, i) => { const k = M.findIndex((m) => RS.indexOf(all[m.sys].r) >= i); return k < 0 ? M.length : k; });
  // heads that stand between two places: [staff, voice, event, pitch, +1 = perhaps one place higher]
  const heads = [];
  for (const p of placed) for (const h of p.hs) { const d = h.posF - h.pos; if (Math.abs(d) < 0.33) continue; const i = (staves[p.k][p.v ? 'v2' : 'ev'] || []).indexOf(p.e); if (i >= 0) heads.push([p.k, p.v, i, h.m, d < 0 ? 1 : -1]); }
  if (tx.tempoText && staves[0].ev.length) { const e = staves[0].ev.find((q) => !q.gr) || staves[0].ev[0]; e.txt = tx.tempoText; }
  const head = {}; for (const q of ['subtitle', 'lyricist', 'copyright']) if (tx[q]) head[q] = tx[q];
  // verses that are printed as text only
  { const rows = all.map((sy) => { const l = ((sy.r.text && sy.r.text.lyr) || []).filter((q) => !q.up).map((q) => q.staff); return Math.max(0, ...sy.idx.map((i) => l.filter((q) => q === i).length)); }), rep = M.some((m) => m.repE), vs = numbered(RS.flatMap((r) => (r.text && r.text.stanzas) || []), rep ? rows[rows.length - 1] : Math.max(...rows)); if (vs.length) { const t = even(vs.map((q) => q.t), (l) => l.split(/\s+/).reduce((a, w) => a + (/\p{L}/u.test(w) ? syllables(w).length : 0), 0)); head.verses = vs.map((q, i) => (q.no ? q.no + '. ' : '') + t[i]).join('\n\n'); } }
  for (const r of RS) for (const c of (r.text && r.text.credits) || []) { if (c.lyricist && !head.lyricist) head.lyricist = c.lyricist; if (c.composer && !tx.composer) tx.composer = c.composer; if (c.arranger && !/arr\.|satz|bearb/i.test(tx.composer || '') && c.arranger !== c.composer) tx.composer = (tx.composer ? tx.composer + ', ' : '') + 'Arr.: ' + c.arranger; }
  const brk = Object.values(meas).some((a) => a.brk);
  if (big && big.kinds) tuneParts(P, M, all, big, pickup);
  const out = { omr: true, ...(big && big.keys ? { layout: { ...(big.silent ? { hide: true, hideTop: true } : {}), ...sizeOf(res[0]) } } : big && big.kinds ? { layout: { hideTop: true, ...sizeOf(res[0], 0.35) } } : nSt > 3 && sizeOf(res[0]).zoom ? { layout: sizeOf(res[0]) } : {}), title: tx.title || title, composer: tx.composer || '', ...head, ...(brk || f ? { page: [f.w, f.h] } : {}), ...(brk ? { flow: true } : {}), ...(no0 ? { no0 } : {}), scan: { doubt, bars, ...(res.some((r) => r.hand) ? { hand: res.flatMap((r, i) => (r.hand ? [i] : [])) } : {}), from, heads, alt, ...(big && !big.keys ? { sung: big.sung } : {}), ...(odd.length ? { nums: odd } : {}), id: Math.random().toString(36).slice(2, 9) }, tempo: tx.bpm || 90, ...(tx.swing ? { swing: 0.667 } : {}), beats: t0[0], beatType: t0[1], fifths: M[0].K, mode: 'major', ...(pickup ? { pickup } : {}), ...(Object.keys(meas).length ? { meas } : {}), parts: P };
  if (big && big.pair) for (let k = P.length - 2; k >= 0; k--) if (big.pair[k]) { P[k].staves.push(...P[k + 1].staves); P[k].name = P[k].name.replace(/ \d$/, ''); P[k].abbr = P[k].abbr.replace(/ \d$/, ''); P.splice(k + 1, 1); }
  if (claps.length && !piano) { // the lines for clapping come between the voices: every number of a staff moves on
    const to = (k) => k + claps.filter((c) => c.k <= k).length, sc = out.scan, at = new Map(claps.map((c) => [c.k, to(c.k) - 1]));
    sc.doubt.forEach((d) => { d[0] = to(d[0]); }); claps.forEach((c) => c.odd.forEach((i) => sc.doubt.push([at.get(c.k), i, 6, 0, 0, 0, 0]))); /* strokes that did not make up a bar */ sc.heads.forEach((h) => { h[0] = to(h[0]); }); out.scan.alt = Object.fromEntries(Object.entries(alt).map(([q, v]) => { const [k, i] = q.split(':'); return [to(+k) + ':' + i, v]; }));
    M.forEach((m, i) => { const b = bars[i]; if (!b) return; const sy = all[m.sys], pg = sy.r.systems.findIndex((q) => q.staves === sy.idx); for (let q = 3; q < b.length; q++) b[q][0] = to(b[q][0]); for (const r of sy.r.rhythm || []) if (r.sys === pg && at.has(sy.at[sy.idx.indexOf(r.above)])) b.push([at.get(sy.at[sy.idx.indexOf(r.above)]), Math.round(r.y - r.S * 2), Math.round(r.y + r.S * 2)]); });
    const Q = []; P.forEach((p, k) => { const c = claps.find((o) => o.k === k); if (c) Q.push(c.part); Q.push(p); }); if (claps.length > 1) claps.forEach((c) => { c.part.name = 'Klatschen ' + (P[c.k].abbr || P[c.k].name); }); out.parts = Q;
  } else if (claps.length) out.parts = [...claps.map((c) => c.part), ...P];
  return out;
}
// German (B = b flat, H) or English chord names; "Asus" is no "As", and one misread H does not outvote several Bb
export function namingOf(C, K = 0) {
  const n = (re) => C.filter((t) => re.test(t)).length, de = n(/^H|\/H$|^[A-G](is|es)|^[AE]s(?!us)/), en = n(/^Bb|\/Bb$/);
  return de > en ? 'de' : en || K > 0 ? 'en' : 'de';
}
