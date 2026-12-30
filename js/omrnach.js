// Second look: a small network of its own (vendor/omr/nach.bin, 0.7 MB) reads the notes and rests of doubtful
// bars once more, one by one and in a higher resolution than the first network sees the page. It also looks at
// places where the first one was nearly sure of a rest (new notes did more harm than good). A bar keeps the new reading only if it then works out better.
import { toScoreNet } from './omrscore.js';
import { calculator, watch } from './omrnet.js';
import { nachInfo, nachRun } from './omrnachnet.js';
import { breath } from './omrcore.js';
import { inWorker, pack } from './scanstore.js';

const NOTE = ['w', 'h', 'q', 'e', 's', 't'], REST = ['Rw', 'Rh', 'Rq', 'Re', 'Rs', 'Rt'];
// the picture around a sign: paper 0, ink 1 (the same as norm() in training/nachlesen.py)
export function cutOut({ gray, w, h }, cx, cy, step, W, H, out, o) {
  const n = Math.max(1, Math.ceil(step - 0.15)), v = new Float32Array(W * H), hist = new Uint32Array(256);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let s = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const u = cx + (x - W / 2 + (i + 0.5) / n - 0.5) * step, t = cy + (y - H / 2 + (j + 0.5) / n - 0.5) * step;
      if (u < 0 || t < 0 || u > w - 1.001 || t > h - 1.001) { s += 255; continue; }
      const a = u | 0, b = t | 0, fx = u - a, fy = t - b, p = b * w + a;
      s += (gray[p] * (1 - fx) + gray[p + 1] * fx) * (1 - fy) + (gray[p + w] * (1 - fx) + gray[p + w + 1] * fx) * fy;
    }
    s /= n * n; v[y * W + x] = s; hist[Math.min(255, Math.round(s))]++;
  }
  const at = (q) => { let c = 0; for (let i = 0; i < 256; i++) { c += hist[i]; if (c >= q * W * H) return i; } return 255; };
  const lo = at(0.02), hi = at(0.85), d = Math.max(0.12 * 255, hi - lo);
  for (let i = 0; i < v.length; i++) out[o + i] = Math.max(-0.5, Math.min(1.5, (hi - v[i]) / d));
}
async function look(full, list, S, k, progress) {
  const m = await nachInfo(), { w: W, h: H } = m, step = S / k / m.px, B = 16, out = [], NC = m.klassen || 14, G = await calculator();
  let next = 0, done = 0; const live = watch();
  const work = async (core) => {
    while (next < list.length) {
      live(); if (!core) await breath(); const at = next; next += B; const part = list.slice(at, at + B), N = G.gpu ? B : part.length, f = new Float32Array(N * W * H); // graphics chip: always a full batch, it keeps its programs
      part.forEach((q, j) => cutOut(full, (q.x + 0.5) / k - 0.5, (q.y + 0.5) / k - 0.5, step, W, H, f, j * W * H));
      const d = core ? (await core.ask({ f, nach: N }, [f.buffer])).o : await nachRun(G.tf, f, N), n = d.length / N;
      part.forEach((q, j) => { const a = d.subarray(j * n, j * n + n); out[at + j] = { note: NOTE.map((_, c) => a[c]), grace: a[6], rest: REST.map((_, c) => a[7 + c]), none: a[13], dot: a[NC], up: a[NC + 1], down: a[NC + 2], trip: a[NC + 3] }; });
      done += part.length; if (progress) progress(Math.min(1, done / list.length));
    }
  };
  try { await Promise.all(G.cores.length ? G.cores.map((c) => work(c)) : [work()]); } finally { await G.end(); }
  return out;
}

export const OPT = { min: 1.8, trust: 0.9, addRest: 0.97, drop: 0.9 }; // tuned on 81 pages that are neither for training nor for the final test
const sum = (a) => a.reduce((x, y) => x + y, 0);
const bad = (z) => z.c + (z.fill > 1 ? 2 : 0) + z.drop * 1.5 + z.off * 0.6;
const mix = (a, b, t) => a * (1 - t) + b * t;

// res: one page from readPage() with res.full; changes the notes and rests of its staves
export async function readAgain(res, progress) {
  if (!res || !res.net || !res.full || !res.staves.length) return null;
  // how well every bar works out: in the worker, a page with twenty staves takes a phone many seconds
  const here = () => { const z = []; toScoreNet([res], { spans: z }); return z; };
  const find = async () => {
    try { const z = await inWorker('spans', pack({ ...res, full: null, img: { w: res.img.w, h: res.img.h } })); if (z.every((q) => q.st >= 0)) return z.map((q) => ({ ...q, st: res.staves[q.st] })); } catch (e) { console.warn('Nachlesen im Hintergrund:', e); }
    return here();
  };
  const Z = (await find()).filter((z) => z.st && !z.st.perc && (bad(z) > OPT.min || z.fill > 1 || z.drop > 0 || z.off > 0));
  if (!Z.length) return { bars: 0, signs: 0, kept: 0 };
  const inside = (z) => (q) => z.at.some(([a, b]) => q.x >= a && q.x < b);
  const jobs = [];
  for (const z of Z) { const f = inside(z); z.jobs = [...z.st.H.filter(f).map((q) => ({ q, t: 'H' })), ...z.st.R.filter(f).map((q) => ({ q, t: 'R' })), ...(z.st.W || []).filter(f).map((q) => ({ q, t: 'W' }))]; jobs.push(...z.jobs); }
  const uniq = [...new Set(jobs.map((j) => j.q))], seen = await look(res.full, uniq, res.S, res.img.w / res.full.w, progress), by = new Map(uniq.map((q, i) => [q, seen[i]]));
  const old = new Map(); // staff -> its lists before
  const T = OPT.trust;
  for (const z of Z) {
    const st = z.st; if (!old.has(st)) old.set(st, { H: st.H, R: st.R }); const f = inside(z);
    const H = st.H.filter((q) => !f(q)), R = st.R.filter((q) => !f(q)), add = [];
    for (const { q, t } of z.jobs) {
      const a = by.get(q), pn = sum(a.note), pr = sum(a.rest);
      if (t === 'H') {
        if (q.k === 'grace' ? a.grace < 0.2 && pn > 0.75 : false) { add.push(mkNote(q, a, pn, 1)); continue; }
        if (q.k === 'grace') { H.push(q); continue; }
        if (a.grace > 0.85) { H.push({ ...q, k: 'grace' }); continue; }
        if (a.none > OPT.drop && q.v < 0.75) continue;
        if (pr > 0.9 && q.v < 0.75) { add.push(mkRest(q, a, pr, 1, st)); continue; }
        H.push(pn > 0.2 ? mkNote(q, a, pn, T) : q);
      } else if (t === 'R') {
        if (a.none > OPT.drop && q.v < 0.75) continue;
        if (pn > 0.9 && q.v < 0.75) { add.push(mkNote(q, a, pn, 1, st)); continue; }
        R.push(pr > 0.2 ? mkRest(q, a, pr, T) : q);
      } else if (pr > OPT.addRest) add.push(mkRest(q, a, pr, 1, st));
    }
    // nothing twice at the same place
    for (const q of add) { const S = res.S, L = q.rest2 ? R.concat(H) : H.concat(R); if (L.some((o) => Math.abs(o.x - q.x) < S * 0.7 && Math.abs(o.y - q.y) < S * (q.rest2 ? 1.2 : 0.42))) continue; (q.rest2 ? R : H).push(q); }
    z.neu = { H: H.filter(f), R: R.filter(f) };
    st.H = H; st.R = R;
  }
  // back to the first reading where the second one does not work out better
  let kept = Z.length;
  const undo = (z) => { const st = z.st, o = old.get(st), f = inside(z); st.H = st.H.filter((q) => !f(q)).concat(o.H.filter(f)); st.R = st.R.filter((q) => !f(q)).concat(o.R.filter(f)); z.neu = null; kept--; };
  for (let i = 0; i < 2; i++) {
    const N = await find();
    for (const z of Z) { if (!z.neu) continue; const n = N.filter((q) => q.st === z.st && q.at.some(([a, b]) => z.at.some(([c, d]) => Math.min(b, d) - Math.max(a, c) > res.S))); const v = n.length ? Math.max(...n.map(bad)) : 99; if (v > bad(z) - (i ? 0 : 0.05)) undo(z); }
    if (kept === Z.length) break;
  }
  for (const st of old.keys()) { st.heads = st.H.map((h) => ({ x: h.x, y: h.y, filled: !(h.k === 'w' || h.k === 'h'), k: h.k })); st.rests = st.R.map((r) => ({ x: r.x, y: r.y, d: r.k })); }
  return (res.again = { bars: Z.length, signs: uniq.length, kept });
}
function mkNote(q, a, pn, t, st) {
  const p = { ...q.p }, s0 = sum(NOTE.map((v) => q.p[v] || 0)) || 1;
  NOTE.forEach((v, i) => { p[v] = mix((q.p[v] || 0) / s0, a.note[i] / (pn || 1), t); });
  const o = q.attr || {}, at = { tie: 0, ...o }; for (const k of ['dot', 'up', 'down', 'trip']) at[k] = mix(o[k] || 0, a[k], t);
  const n = { ...q, p, attr: at, k: NOTE.reduce((x, y) => (p[y] > p[x] ? y : x)), v: Math.max(q.v * (1 - a.none), t === 1 ? pn * 0.6 : 0) };
  if (n.posF == null && st) { n.posF = st.posAt(q.x, q.y); } if (n.posF != null) n.pos = Math.round(n.posF);
  return n;
}
function mkRest(q, a, pr, t, st) {
  const p = { ...q.p }, s0 = sum(REST.map((v) => q.p[v] || 0)) || 1;
  REST.forEach((v, i) => { p[v] = mix((q.p[v] || 0) / s0, a.rest[i] / (pr || 1), t); });
  const n = { ...q, p, attr: { dot: mix((q.attr && q.attr.dot) || 0, a.dot, t) }, k: REST.reduce((x, y) => (p[y] > p[x] ? y : x)), v: Math.max(q.v * (1 - a.none), t === 1 ? pr * 0.6 : 0) };
  if (t === 1) n.rest2 = true; if (st) n.pos = st.posAt(q.x, q.y);
  return n;
}
