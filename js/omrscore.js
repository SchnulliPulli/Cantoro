// From recognised symbols (omrnet.js) to a score: which staff is which part, key and metre by majority of
// all staves, voices by the stems – and the note values of every bar chosen so that they are as close as
// possible to what the network saw AND add up to the bar (dynamic programming over the time in the bar).
import { STEPS, STEP_PC, keyAlter, decompose } from './editor.js';
import { clefOf } from './omrnet.js';

const TOP = { G: 38, G8: 31, G8a: 45, F: 26, C3: 32, C4: 30 };
const LEN = { w: 192, h: 96, q: 48, e: 24, s: 12, t: 6 };
const VAL = ['w', 'h', 'q', 'e', 's', 't'];
const RV = { w: 'Rw', h: 'Rh', q: 'Rq', e: 'Re', s: 'Rs', t: 'Rt' };
const SHARPS = 'FCGDAEB', FLATS = 'BEADGCF';
const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
const cost = (p, max = 6) => Math.min(max, -Math.log(Math.max(1e-4, Math.min(1, p))));

// ----- chords of one staff between two barlines -----
function chordsOf(st, x0, x1, S) {
  let hs = st.H.filter((h) => h.x >= x0 && h.x < x1).sort((a, b) => a.x - b.x);
  const out = [], grace = [];
  // one head with two stems: the same note in both voices, usually with different values
  hs = hs.flatMap((h) => {
    if (h.k === 'grace' || h.twin || Math.min(h.attr.up, h.attr.down) < 0.45) return [h];
    const v = VAL.filter((q) => h.p[q] > 0.3), mk = (up, k) => ({ ...h, twin: true, attr: { ...h.attr, up: up ? 1 : 0, down: up ? 0 : 1 }, p: k ? Object.fromEntries(Object.keys(h.p).map((q) => [q, q === k ? 0.8 : h.p[q] * 0.3])) : h.p });
    return v.length < 2 ? [mk(true), mk(false)] : [mk(true), mk(false)].map((q) => ({ ...q }));
  });
  for (const h of hs) {
    if (h.k === 'grace') { grace.push(h); continue; }
    const whole = h.k === 'w' && h.attr.up < 0.4 && h.attr.down < 0.4;
    h.dir = whole ? 0 : h.attr.up >= h.attr.down ? -1 : 1; h.dirP = Math.abs(h.attr.up - h.attr.down);
    // the same chord: same stem side and (nearly) the same place; seconds stand side by side
    const c = out.find((q) => q.dir === h.dir && (Math.abs(q.x - h.x) < S * 0.62 || (Math.abs(q.x - h.x) < S * 1.4 && q.h.some((o) => Math.abs(o.pos - h.pos) === 1 && Math.abs(o.x - h.x) > S * 0.6))));
    if (c) { c.h.push(h); if (h.k === 'grace') continue; } else out.push({ x: h.x, dir: h.dir, h: [h] });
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
    const p = {}; let s = 0; for (const v of VAL) { p[v] = avg((h) => h.p[v]); s += p[v]; }
    for (const v of VAL) p[v] /= s || 1;
    return { x: c.x, dir: c.dir, h: c.h, p, dot: Math.max(avg((h) => h.attr.dot), 0), trip: avg((h) => h.attr.trip), tie: Math.max(...c.h.map((h) => h.attr.tie)), y: avg((h) => h.pos), conf: Math.max(...c.h.map((h) => h.v)) };
  });
  for (const r of st.R.filter((q) => q.x >= x0 && q.x < x1)) {
    const p = {}; let s = 0; for (const v of VAL) { p[v] = r.p[RV[v]]; s += p[v]; } for (const v of VAL) p[v] /= s || 1;
    ev.push({ x: r.x, rest: true, p, dot: r.attr.dot, trip: 0, tie: 0, y: r.pos, dir: 0, conf: r.v });
  }
  ev.sort((a, b) => a.x - b.x);
  grace.forEach((g) => { const e = ev.find((q) => !q.rest && q.x > g.x); if (e) (e.gr || (e.gr = [])).push(g); });
  return ev;
}
// ----- the note values of one voice -----
// returns {cost, ev:[{e, d, dots, tup, t}|gap]} for a bar of the length L (0 = free length)
// second try for bars that do not work out: evenly spaced short notes, a multiple of three of them, are
// triplets whose 3 was not readable (or is printed at the first groups only)
function solve(ev, L, anchors, S) {
  const a = solve1(ev, L, anchors, S);
  if (!L || a.cost < 5 || ev.length < 6 || ev.length % 3 || ev.some((e) => e.rest || e.p.e + e.p.s + e.p.t < 0.5)) return a;
  const dx = ev.slice(1).map((e, i) => e.x - ev[i].x), m = [...dx].sort((x, y) => x - y)[dx.length >> 1];
  if (dx.some((d) => d < m * 0.6 || d > m * 1.6)) return a;
  const b = solve1(ev.map((e) => ({ ...e, trip: 0.9, src: e })), L, anchors, S);
  if (b.cost + 2 >= a.cost || b.ev.filter((q) => q.tup).length < ev.length * 0.9) return a;
  b.ev.forEach((q) => { q.e = q.e.src; });
  return b;
}
function solve1(ev, L, anchors, S) {
  const opts = ev.map((e) => {
    const o = [];
    for (const v of VAL) {
      const c = cost(e.p[v]); if (c > 5.5) continue;
      const cd = cost(e.dot, 4.5), c0 = cost(1 - e.dot, 4.5);
      const tr = e.rest ? 2.2 : cost(e.trip, 4.5), t0 = e.rest ? 0 : cost(1 - e.trip, 4);
      o.push({ d: v, dots: 0, l: LEN[v], c: c + c0 + t0 });
      if (v !== 't') o.push({ d: v, dots: 1, l: LEN[v] * 1.5, c: c + cd + t0 });
      if (v !== 't' && v !== 'h' && v !== 'w' && v !== 'q') o.push({ d: v, dots: 1, l: LEN[v] * 1.75, c: c + cd + t0 + 3.2, dd: 2 });
      else if (v !== 't') o.push({ d: v, dots: 2, l: LEN[v] * 1.75, c: c + cd + t0 + 3.2 });
      if (v === 'q' || v === 'e' || v === 's') o.push({ d: v, dots: 0, tup: true, l: (LEN[v] * 2) / 3, c: c + c0 + tr });
    }
    if (e.rest && e.p.w > 0.4 && L) o.push({ d: 'w', dots: 0, l: L, whole: true, c: cost(e.p.w) });
    o.forEach((q) => { if (q.dd) q.dots = q.dd; });
    return o;
  });
  let cur = new Map([[0, { c: 0, b: null }]]);
  const put = (m, t, c, b) => { const q = m.get(t); if (!q || c < q.c) m.set(t, { c, b }); };
  const at = (e, t) => { if (!anchors) return 0; let c = 0; for (const a of anchors) if (Math.abs(a.x - e.x) < S * 0.55) { c = Math.max(c, Math.abs(a.t - t) < 1 ? 0 : 2.5 * a.w); } return c; };
  ev.forEach((e, i) => {
    const nx = new Map();
    for (const [t, s] of cur) {
      if (e.gapBefore) { // a voice that starts later: free time in front of the event
        for (const a of anchors || []) if (Math.abs(a.x - e.x) < S * 0.55 && a.t > t + 1) for (const o of opts[i]) if (!o.whole && (!L || a.t + o.l <= L + 0.5)) put(nx, a.t + o.l, s.c + o.c + 0.6, { p: s, i, o, t: a.t });
      }
      const al = at(e, t);
      for (const o of opts[i]) {
        if (o.whole && t > 0) continue;
        if (!o.tup && Math.abs(t / 6 - Math.round(t / 6)) > 0.01) continue; // an unfinished triplet
        const u = +(t + o.l).toFixed(2); if (L && u > L + 0.5) continue;
        put(nx, u, s.c + o.c + al, { p: s, i, o, t });
      }
      put(nx, t, s.c + 1.5 + 5 * e.conf + (e.h ? e.h.length - 1 : 0), { p: s, i, o: null, t }); // left out
    }
    if (nx.size > 260) { const k = [...nx.entries()].sort((a, b) => a[1].c - b[1].c).slice(0, 200); cur = new Map(k); } else cur = nx;
  });
  let best = null;
  for (const [t, s] of cur) {
    let c = s.c;
    if (L) { const d = L - t; if (d > 0.5) c += 2.5 + d / 40; } else if (Math.abs(t / 6 - Math.round(t / 6)) > 0.01) c += 4;
    if (!best || c < best.cost) best = { cost: c, s, t };
  }
  const out = [];
  for (let q = best.s; q && q.b; q = q.b.p) if (q.b.o) out.unshift({ e: ev[q.b.i], ...q.b.o, t: q.b.t });
  return { cost: best.cost, ev: out, len: best.t };
}
// split into voices: by the stems where notes sound together
function voices(ev, S) {
  if (ev.length < 2) return null;
  const near = (a, b) => Math.abs(a.x - b.x) < S * 1.35;
  let two = 0;
  for (let i = 0; i < ev.length; i++) for (let j = i + 1; j < ev.length && ev[j].x - ev[i].x < S * 1.4; j++) {
    const a = ev[i], b = ev[j];
    if (a.rest && b.rest) { if (Math.abs(a.x - b.x) < S * 0.6) two++; } else if (a.rest || b.rest) { if (Math.abs(a.x - b.x) < S * 0.7) two++; } else if (a.dir !== b.dir && near(a, b)) two++;
  }
  if (!two) return null;
  const v = [[], []];
  for (const e of ev) {
    const mates = ev.filter((q) => q !== e && Math.abs(q.x - e.x) < S * 1.35);
    let k;
    if (e.dir < 0) k = 0; else if (e.dir > 0) k = 1;
    else { const m = mates.find((q) => q.dir) || mates[0]; k = m ? (m.dir ? (m.dir < 0 ? 1 : 0) : e.y < m.y ? 0 : 1) : e.rest ? (e.y > 5.5 ? 1 : e.y < 2.5 ? 0 : -1) : e.y > 4 ? 1 : 0; }
    if (k < 0) { e.free = true; k = 0; } v[k].push(e);
  }
  return v;
}

export function toScoreNet(results, { title = 'Erkannte Noten' } = {}) {
  const res = (Array.isArray(results) ? results : [results]).filter((r) => r.staves.length);
  if (!res.length) return null;
  const all = res.flatMap((r) => r.systems.map((sy) => ({ bars: sy.bars || [], brace: sy.brace, repS0: sy.repS0, S: r.S, r, fix: r.fixFifths, staves: sy.staves.map((i) => r.staves[i]) }))).filter((sy) => sy.staves.some((st) => st.H.length || st.R.length));
  if (!all.length) return null;
  // ----- parts -----
  const counts = {}; all.forEach((sy) => { counts[sy.staves.length] = (counts[sy.staves.length] || 0) + 1; });
  let nSt = +Object.entries(counts).sort((a, b) => b[1] - a[1] || b[0] - a[0])[0][0];
  const n0 = all[0].staves.length; if (n0 > nSt && all[0].staves.every((st) => st.clef)) nSt = n0;
  const clefs = [...Array(nSt).keys()].map((k) => { const v = {}; all.forEach((sy, i) => { const c = sy.staves.length === nSt && sy.staves[k].clef; if (c) v[c] = (v[c] || 0) + 1 + (i ? 0 : 0.5); }); return Object.entries(v).sort((a, b) => b[1] - a[1])[0]?.[0] || (nSt === 2 && k === 1 ? 'F' : 'G'); });
  const assign = (sts) => {
    if (sts.length === nSt) return sts.map((_, i) => i);
    const memo = {}, cst = (st, c) => (!st.clef ? 0.5 : st.clef === c ? 0 : st.clef[0] === c[0] ? 0.6 : 2);
    const go = (i, k) => { if (i >= sts.length || k >= nSt) return { c: (sts.length - i) * 3, a: Array(sts.length - i).fill(-1) }; const q = i + ',' + k; if (memo[q]) return memo[q]; const a = go(i + 1, k + 1), b = go(i, k + 1), d = go(i + 1, k); return (memo[q] = [{ c: a.c + cst(sts[i], clefs[k]), a: [k, ...a.a] }, { c: b.c + 0.01, a: b.a }, { c: d.c + 3, a: [-1, ...d.a] }].reduce((x, y) => (y.c < x.c ? y : x))); };
    return go(0, 0).a;
  };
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
    const S = sy.S, at = assign(sy.staves);
    const parts = sy.staves.map((st, i) => ({ st, k: at[i], i })).filter((q) => q.k >= 0);
    parts.forEach((q) => { q.clef = q.st.fixClef || q.st.clef || clefs[q.k]; });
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
    const key = keyOf(parts.map((q) => q.zone)), agree = parts.filter((q) => keyOf([q.zone]) === key).length / Math.max(1, parts.length);
    const time0 = timeOf(parts.map((q) => q.dig));
    if (!M.length) parts.forEach((q) => q.dig.forEach((d) => { const c = d.k[1]; if (/\d/.test(c)) hint[c] = (hint[c] || 0) + 1; }));
    const nb = sy.bars.length;
    let carry = null; // the line starts with a repeat sign: key and metre stand in front of it
    for (let b = 0; b <= nb; b++) {
      const bar = sy.bars[b], prev = sy.bars[b - 1];
      const m = { sys: si, first: b === 0, S, ev: Array(nSt).fill(null), clef: Array(nSt).fill(null), clefCh: Array(nSt).fill(null), x1: bar ? bar.x : 1e9 };
      let any = false;
      const kz = [], tz = [];
      for (const q of parts) {
        const st = q.st, xa = b ? st.bars2[b - 1] : q.start, xb = bar ? st.bars[b] : st.right + S * 3;
        if (b) { // changes right after a barline
          const h0 = Math.min(xb, ...st.H.filter((h) => h.x > xa).map((h) => h.x), ...st.R.filter((h) => h.x > xa).map((h) => h.x));
          kz.push({ a: st.A.filter((a) => a.x > xa && a.x < h0 - S * 0.5 && a.k[0] === 'k' && a.v > 0.45), clef: q.clef });
          tz.push(st.D.filter((d) => d.x > xa && d.x < h0));
        }
        const ev = chordsOf(st, xa + S * 0.25, xb - S * 0.1, S);
        m.clef[q.k] = q.clef;
        const cc = st.C.filter((c) => c !== st.c0 && c.x > Math.max(xa, st.left + S * 5) && c.x < xb).sort((a, c) => a.x - c.x);
        if (cc.length && !q.st.fixClef) { m.clefCh[q.k] = cc.map((c) => ({ x: c.x, clef: clefOf(c) })); q.clef = clefOf(cc[cc.length - 1]); }
        m.ev[q.k] = ev; m.accs = m.accs || Array(nSt).fill(null);
        m.accs[q.k] = st.A.filter((a) => a.x > xa && a.x < xb && !(b === 0 && q.zone.a.includes(a)));
        if (ev.length) any = true;
      }
      if (!any && (!bar || b === 0 || bar.x - (prev ? prev.x2 : 0) < S * 4)) { if (b === 0) carry = { key, keyW: agree, time: time0, first: true }; continue; }
      if (b === 0) { m.key = key; m.keyW = agree; m.time = time0; } else {
        const has = kz.filter((z) => z.a.length).length; if (has >= Math.max(1, kz.length * 0.5)) { m.key = keyOf(kz); m.keyW = 0.9; m.mid = true; }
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
  let cur = null;
  M.forEach((m, i) => {
    if (fix != null) { m.K = fix; return; }
    if (m.key != null) {
      if (cur == null) { const nx = starts[1]; cur = starts.length > 1 && m.key !== nx.key && m.keyW < nx.keyW ? nx.key : m.key; if (starts.length > 2 && starts.filter((s) => s.key === cur).length === 1 && !M.some((q) => q.mid)) cur = +Object.entries(keyV).sort((a, b) => b[1] - a[1])[0][0]; } else if (m.key !== cur) {
        const next = starts.find((s) => s.sys > m.sys);
        if (m.mid ? !next || next.key === m.key || m.sys === starts[starts.length - 1].sys : m.keyW > 0.6 && (!next || next.key === m.key)) cur = m.key;
      }
    }
    m.K = cur ?? 0;
  });
  // ----- metre -----
  const barLen = (t) => (t[0] * 192) / t[1];
  M.forEach((m) => { m.free = m.ev.map((ev, k) => { if (!ev || !ev.length) return null; const v = voices(ev, m.S), a = solve(v ? v[0] : ev, 0, null, m.S); if (v && v[1].length) { const b = solve(v[1], 0, null, m.S); if (b.len > a.len) return b; } return a; }); m.nat = m.free.filter((f) => f && !f.ev.every((q) => q.e.rest && q.d === 'w')).map((f) => f.len); });
  const modeLen = (ms) => { const v = {}; ms.forEach((m) => m.nat.forEach((l) => { if (l > 0) v[l] = (v[l] || 0) + 1; })); const L = [192, 144, 96, 72, 240, 288, 36, 120, 168, 216, 48, 384]; return L.reduce((a, l) => ((v[l] || 0) > a.n ? { l, n: v[l] } : a), { l: 192, n: 0 }); };
  const METRE = { 192: [4, 4], 144: [3, 4], 96: [2, 4], 72: [3, 8], 240: [5, 4], 288: [6, 4], 36: [3, 16], 48: [1, 4], 120: [5, 8], 168: [7, 8], 216: [9, 8], 384: [4, 2] };
  let time = M[0].time;
  const ml = modeLen(M);
  if (time && barLen(time) !== ml.l && ml.n >= 6 && !M.some((m, i) => i && m.time)) { const t = M.reduce((a, m) => a + m.nat.filter((l) => l === barLen(time)).length, 0); if (t < ml.n * 0.25) time = null; }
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
  // ----- barlines that were not seen or that are none -----
  for (let i = 0; i < M.length; i++) {
    const m = M[i], n = M[i + 1], L = m.L;
    if (!m.nat.length) continue;
    const md = med(m.nat);
    if (n && n.sys === m.sys && n.nat.length && !m.dbl && !m.repE && !n.repS && i > 0) {
      const mn = med(n.nat);
      if (md < L - 5 && mn < L - 5 && Math.abs(md + mn - L) < 1 && m.nat.filter((q) => q === md).length >= m.nat.length * 0.6) {
        for (let k = 0; k < nSt; k++) { if (n.ev[k]) m.ev[k] = (m.ev[k] || []).concat(n.ev[k]); if (n.accs[k]) m.accs[k] = (m.accs[k] || []).concat(n.accs[k]); if (n.clefCh[k]) m.clefCh[k] = (m.clefCh[k] || []).concat(n.clefCh[k]); }
        m.nat = m.nat.map(() => L); m.repE = n.repE; m.dbl = n.dbl; M.splice(i + 1, 1); continue;
      }
    }
    const k = Math.round(md / L);
    if (k >= 2 && k <= 4 && Math.abs(md - k * L) < 1) {
      // cut where the best read part reaches the bar length
      let bi = -1, bc = 1e9; m.free.forEach((f, q) => { if (f && Math.abs(f.len - k * L) < 1 && f.cost < bc) { bc = f.cost; bi = q; } });
      const cuts = []; if (bi >= 0) for (let j = 1; j < k; j++) { const e = m.free[bi].ev.find((q) => q.t >= j * L - 0.5); if (e) cuts.push(e.e.x - m.S * 1.3); }
      if (cuts.length === k - 1) {
        const news = [...Array(k)].map((_, j) => { const a = j ? cuts[j - 1] : -1e9, b = j < k - 1 ? cuts[j] : 1e9, f = (l) => l && l.filter((q) => q.x >= a && q.x < b); return { ...m, first: j === 0 && m.first, repS: j === 0 && m.repS, repE: j === k - 1 && m.repE, dbl: j === k - 1 && m.dbl, ev: m.ev.map(f), accs: m.accs.map(f), clefCh: m.clefCh.map(f), nat: m.nat.map(() => L) }; });
        M.splice(i, 1, ...news); i += k - 1;
      }
    }
  }
  // ----- upbeat -----
  let pickup = 0;
  const f0 = M[0].nat; if (M.length > 1 && f0.length) { const l = med(f0); if (l < M[0].L - 5 && f0.filter((q) => Math.abs(q - l) < 1).length >= f0.length * 0.6 && l % 6 === 0) pickup = l; }

  // ----- note values of every bar -----
  const last = clefs.map(() => ({})); // ties carry an accidental over the barline
  const twoV = clefs.map(() => false);
  const parts = clefs.map(() => []); // per part, per bar: [voice events, voice events]
  M.forEach((m, mi) => {
    const L = mi === 0 && pickup ? pickup : m.L, S = m.S;
    const pick = (anchors) => m.ev.map((ev) => {
      if (!ev || !ev.length) return { cost: 0, v: [[], []] };
      const one = (list, an, gap) => solve(gap ? list.map((e) => ({ ...e, gapBefore: true })) : list, L, an, S);
      const v = voices(ev, S);
      if (!v) { const r = one(ev, anchors); return { cost: r.cost, v: [r.ev, []] }; }
      let best = null;
      const free = ev.filter((e) => e.free);
      for (const up of free.length ? [0, 1] : [0]) {
        const a = up ? v[0].filter((e) => !e.free) : v[0], b = up ? v[1].concat(free).sort((p, q) => p.x - q.x) : v[1];
        let r0 = one(a, anchors), r1 = one(b, anchors);
        // the voice that fills the bar gives the times for the other one
        const full = (r, l) => r.cost / Math.max(1, l.length);
        const lead = full(r0, a) <= full(r1, b) ? 0 : 1, an = (lead ? r1 : r0).ev.map((q) => ({ x: q.e.x, t: q.t, w: 1 })).concat(anchors || []);
        if (lead) r0 = one(a, an, true); else r1 = one(b, an, true);
        const c = r0.cost + r1.cost; if (!best || c < best.cost) best = { cost: c, v: [r0.ev, r1.ev] };
      }
      return best;
    });
    let sol = pick(null);
    const nEv = m.ev.map((e) => (e ? e.length : 0));
    // notes above each other sound together: the well-read staves help the others
    const good = sol.filter((s, k) => nEv[k] && s.cost < 0.35 * nEv[k] + 0.4);
    if (good.length && good.length < nEv.filter(Boolean).length) {
      const an = []; good.forEach((s) => s.v.flat().forEach((q) => { if (!an.some((a) => Math.abs(a.x - q.e.x) < S * 0.3 && a.t === q.t)) an.push({ x: q.e.x, t: q.t, w: 0.8 }); }));
      sol = pick(an).map((s, k) => (good.includes(sol[k]) ? sol[k] : s));
    }
    sol.forEach((s, k) => { if (s.v[1].length) twoV[k] = true; parts[k].push({ v: s.v, L, m }); });
  });
  // ----- events with pitches -----
  const staves = clefs.map((clef0, k) => {
    const st = { clef: null, ev: [] }; if (twoV[k]) st.v2 = [];
    let shown = null;
    const tieAlt = last[k];
    parts[k].forEach(({ v, L, m }) => {
      const S = m.S, ka = keyAlter(m.K), c0 = m.clef[k] || shown || clef0, chg = m.clefCh[k] || [];
      const clefAt = (x) => { let c = c0; for (const q of chg) if (q.x < x) c = q.clef; return c; };
      // accidentals: to the next head on the right at the same height
      const heads = v.flat().flatMap((q) => (q.e.h || []).concat(q.e.gr || []));
      heads.forEach((h) => { h.acc = null; });
      for (const a of [...(m.accs[k] || [])].sort((p, q) => q.x - p.x)) {
        let b = null, bd = 1e9;
        for (const h of heads) { const dx = h.x - a.x, dy = Math.abs(h.posF - a.posF); if (dx < S * 0.5 || dx > S * 5 || dy > 0.95 || h.acc) continue; const d = dy * 2.5 + dx / S; if (d < bd) { bd = d; b = h; } }
        if (b) b.acc = a.k.replace('ksharp', 'sharp').replace('kflat', 'flat');
      }
      const AL = { sharp: 1, flat: -1, nat: 0, dsharp: 2 }, state = {};
      const order = heads.sort((p, q) => p.x - q.x);
      order.forEach((h) => {
        const cl = clefAt(h.x), idx = (TOP[cl] ?? 38) - h.pos, step = STEPS[((idx % 7) + 7) % 7], oct = Math.floor(idx / 7), key = step + oct;
        if (h.acc) state[key] = AL[h.acc];
        else if (tieAlt[key] != null && state[key] == null) h.tieAl = tieAlt[key];
        const al = state[key] != null ? state[key] : h.tieAl != null ? h.tieAl : ka[step]; h.key = key; h.al = al;
        h.m = (oct + 1) * 12 + STEP_PC[step] + al;
      });
      Object.keys(tieAlt).forEach((q) => delete tieAlt[q]);
      order.forEach((h) => { if (h.attr.tie > 0.5 && h.al !== ka[h.key[0]]) tieAlt[h.key] = h.al; else delete tieAlt[h.key]; });
      const note = (hs) => { const n = []; [...hs].sort((p, q) => p.m - q.m).forEach((h) => { if (!n.some((q) => q.m === h.m)) n.push({ m: h.m, p: Math.sign(h.al) }); }); return n; };
      const rest = (len) => decompose(len).map((p) => ({ d: p.d, dots: p.dots, rest: true, n: [] }));
      const build = (list) => {
        const out = []; let t = 0;
        for (const q of list) {
          if (q.whole) { out.push(...rest(L)); t = L; continue; }
          if (q.t > t + 0.5) { out.push(...rest(q.t - t)); t = q.t; }
          if (q.e.gr) for (const g of q.e.gr) out.push({ d: 'e', dots: 0, rest: false, n: [{ m: g.m, p: Math.sign(g.al) }], gr: true });
          out.push({ d: q.d, dots: q.dots, rest: !!q.e.rest, n: q.e.rest ? [] : note(q.e.h), ...(q.tup ? { tup: true } : {}), ...(!q.e.rest && q.e.tie > 0.5 ? { tie: true } : {}), _x: q.e.x });
          t += q.l;
        }
        if (t < L - 0.5) out.push(...rest(Math.round(L - t)));
        return out;
      };
      const a = build(v[0]);
      const cl = c0; if (st.clef == null) st.clef = cl; else if (cl !== shown && a[0]) a[0].clef = cl;
      let sh = cl;
      for (const c of chg) { const e = a.find((q) => q._x > c.x); if (e && c.clef !== sh) { e.clef = c.clef; sh = c.clef; } }
      shown = sh;
      st.ev.push(...a); if (st.v2) st.v2.push(...build(v[1]));
    });
    for (const l of [st.ev, st.v2 || []]) l.forEach((e, i) => { delete e._x; if (e.tie) { const n = l.slice(i + 1).find((q) => !q.gr); if (!n || n.rest || !n.n.some((q) => e.n.some((r) => r.m === q.m))) delete e.tie; } });
    if (st.clef == null) st.clef = clef0;
    return st;
  });
  // ----- bars: key and metre changes, repeats -----
  const meas = {}; const MA = (i) => meas[i] || (meas[i] = {});
  let K = M[0].K, Tm = M[0].T;
  M.forEach((m, i) => {
    if (i && m.K !== K) { MA(i).key = m.K; K = m.K; }
    if (i && (m.T[0] !== Tm[0] || m.T[1] !== Tm[1])) { MA(i).time = m.T; Tm = m.T; }
    if (m.repS) MA(i).bar = 'repS';
    if (m.repE) MA(i).bar = m.repS ? 'repB' : 'repE';
    else if (m.dbl && i < M.length - 1 && !(M[i + 1] || {}).repS) MA(i).bar = m.repS ? 'repS' : 'double';
  });
  const piano = nSt === 2 && (all.some((sy) => sy.brace) || (clefs[0][0] === 'G' && clefs[1] === 'F'));
  const men = nSt === 4 && clefs[0] === 'G8' && clefs[1] === 'G8', NAMES = men ? ['Tenor 1', 'Tenor 2', 'Bass 1', 'Bass 2'] : ['Sopran', 'Alt', 'Tenor', 'Bass'], choir = nSt === 4 && clefs[3] === 'F' && clefs[2] !== 'C3';
  const P = piano ? [{ name: 'Klavier', staves }] : staves.map((st, k) => ({ name: choir ? NAMES[k] : nSt === 1 ? 'Melodie' : `Stimme ${k + 1}`, staves: [st] }));
  return { title, composer: '', tempo: 90, beats: t0[0], beatType: t0[1], fifths: M[0].K, mode: 'major', ...(pickup ? { pickup } : {}), ...(Object.keys(meas).length ? { meas } : {}), parts: P };
}
