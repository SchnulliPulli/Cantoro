// Smart helpers: practice log, key detection, problem spots, warm-up generator.

const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// ---------- practice log ----------
// Counts active practice time (anything played, sung or running in the last 20 s).
export class PracticeLog {
  constructor(key = 'cantoro-practice') {
    this.key = key;
    const d = JSON.parse(localStorage.getItem(key) || '{}');
    this.days = d.days || {}; // 'YYYY-MM-DD' -> seconds
    this.pieces = d.pieces || {}; // name -> {secs, last}
    this.areas = d.areas || {}; // area -> {'YYYY-MM-DD': secs}
    this.goal = d.goal || 20; // minutes per day
    this.last = 0;
    this.area = 'play';
    this.piece = null;
    this.listeners = new Set();
    this.busy = () => false;
    setInterval(() => this.tick(5), 5000);
  }
  save() { localStorage.setItem(this.key, JSON.stringify({ days: this.days, pieces: this.pieces, areas: this.areas, goal: this.goal })); }
  activity() { this.last = Date.now(); }
  tick(sec) {
    if (document.hidden) return;
    if (Date.now() - this.last > 20000 && !this.busy()) return;
    const k = dayKey();
    this.days[k] = (this.days[k] || 0) + sec;
    const a = this.areas[this.area] || (this.areas[this.area] = {});
    a[k] = (a[k] || 0) + sec;
    if (this.piece && this.area === 'score') {
      const p = this.pieces[this.piece] || (this.pieces[this.piece] = { secs: 0, last: 0 });
      p.secs += sec; p.last = Date.now();
    }
    this.save();
    this.listeners.forEach((f) => f());
  }
  today() { return this.days[dayKey()] || 0; }
  streak() {
    let n = 0;
    const d = new Date();
    if (!this.days[dayKey(d)]) d.setDate(d.getDate() - 1); // today not yet practised: streak still alive
    while ((this.days[dayKey(d)] || 0) >= 60) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  week() {
    const out = [];
    const d = new Date();
    d.setDate(d.getDate() - 6);
    for (let i = 0; i < 7; i++) {
      out.push({ key: dayKey(d), label: d.toLocaleDateString('de-DE', { weekday: 'short' }).slice(0, 2), secs: this.days[dayKey(d)] || 0, today: i === 6 });
      d.setDate(d.getDate() + 1);
    }
    return out;
  }
  areaWeek(area) {
    const a = this.areas[area] || {};
    return this.week().reduce((s, d) => s + (a[d.key] || 0), 0);
  }
  topPieces(n = 3) {
    return Object.entries(this.pieces).sort((a, b) => b[1].last - a[1].last).slice(0, n).map(([name, v]) => ({ name, ...v }));
  }
}

// ---------- key detection (Krumhansl–Kessler profiles) ----------
const MAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const MIN = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
function corr(a, b) {
  const ma = a.reduce((s, x) => s + x, 0) / 12, mb = b.reduce((s, x) => s + x, 0) / 12;
  let n = 0, da = 0, db = 0;
  for (let i = 0; i < 12; i++) { n += (a[i] - ma) * (b[i] - mb); da += (a[i] - ma) ** 2; db += (b[i] - mb) ** 2; }
  return da && db ? n / Math.sqrt(da * db) : 0;
}
export class KeyDetector {
  constructor() { this.hist = new Array(12).fill(0); this.count = 0; this.t = performance.now(); }
  decay() {
    const now = performance.now();
    const f = Math.pow(0.5, (now - this.t) / 25000); // half-life 25 s: follows modulations
    this.t = now;
    for (let i = 0; i < 12; i++) this.hist[i] *= f;
  }
  add(midi, w = 1) { this.decay(); this.hist[((midi % 12) + 12) % 12] += w; this.count++; }
  reset() { this.hist.fill(0); this.count = 0; }
  detect() {
    this.decay();
    const total = this.hist.reduce((s, x) => s + x, 0);
    if (this.count < 8 || total < 4) return null;
    const res = [];
    for (let t = 0; t < 12; t++) {
      const rot = (p) => p.map((_, i) => p[(i - t + 12) % 12]);
      res.push({ tonic: t, mode: 'major', r: corr(this.hist, rot(MAJ)) });
      res.push({ tonic: t, mode: 'minor', r: corr(this.hist, rot(MIN)) });
    }
    res.sort((a, b) => b.r - a.r);
    const best = res[0];
    return { ...best, conf: Math.max(0, Math.min(1, (best.r - res[1].r) * 6 + best.r * 0.5)) };
  }
}

// ---------- problem spots ----------
// measStats: {measIdx: {ok, wrong, missed}} -> ranked spans of difficult measures (1-based)
export function problemSpots(measStats, maxSpans = 3) {
  const err = {};
  for (const [m, s] of Object.entries(measStats || {})) {
    const bad = s.wrong + s.missed;
    const tot = bad + s.ok;
    if (bad >= 2 && bad / Math.max(1, tot) >= 0.2) err[+m] = bad / Math.max(1, tot) + bad * 0.02;
  }
  const ms = Object.keys(err).map(Number).sort((a, b) => a - b);
  const spans = [];
  for (const m of ms) {
    const last = spans[spans.length - 1];
    if (last && m - last.b <= 2 && m - last.a < 6) { last.b = m; last.score += err[m]; } else spans.push({ a: m, b: m, score: err[m] });
  }
  return spans.sort((x, y) => y.score - x.score).slice(0, maxSpans).map((s) => ({ a: s.a + 1, b: s.b + 1, score: s.score }));
}
export function heat(s) {
  if (!s) return 0;
  const bad = s.wrong + s.missed, tot = bad + s.ok;
  return tot ? bad / tot : 0;
}

// ---------- vocal warm-up ----------
export const WARMUPS = [
  { id: 'five', name: '5-Ton-Skala (1-2-3-4-5-4-3-2-1)', steps: [0, 2, 4, 5, 7, 5, 4, 2, 0], beat: 0.5, syll: 'mi-me-ma-mo-mu' },
  { id: 'triad', name: 'Dreiklang (1-3-5-8-5-3-1)', steps: [0, 4, 7, 12, 7, 4, 0], beat: 0.55, syll: 'ja / nja' },
  { id: 'nine', name: 'Große Skala (1–9–1)', steps: [0, 2, 4, 5, 7, 9, 11, 12, 14, 12, 11, 9, 7, 5, 4, 2, 0], beat: 0.3, syll: 'a / Lippenflattern' },
  { id: 'oct', name: 'Oktavsprung (1-8-5-3-1)', steps: [0, 12, 7, 4, 0], beat: 0.7, syll: 'ng → a' },
  { id: 'stacc', name: 'Staccato-Dreiklang (1-3-5-3-1)', steps: [0, 4, 7, 4, 0], beat: 0.35, stacc: true, syll: 'ha-ha-ha' },
  { id: 'hum', name: 'Summen (1-3-2-4-3-5-4-2-1)', steps: [0, 4, 2, 5, 4, 7, 5, 2, 0], beat: 0.45, syll: 'mmm' },
  { id: 'messa', name: 'Messa di voce (langer Ton)', steps: [0], beat: 6, syll: 'pp < ff > pp' },
];

// Plans the sequence of keys for a warm-up within a voice range [lo, hi] (midi).
export function warmupKeys(w, lo, hi, dir = 'updown') {
  const span = Math.max(...w.steps);
  const first = lo + 2, top = hi - 1 - span;
  const up = [];
  for (let k = first; k <= Math.max(first, top); k++) up.push(k);
  if (dir === 'up') return up;
  if (dir === 'down') return up.slice().reverse();
  return up.concat(up.slice(0, -1).reverse());
}
