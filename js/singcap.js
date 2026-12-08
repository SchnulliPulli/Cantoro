// Sung input for the notation editor, from the raw pitch track (not from the fast note events,
// which react to every wobble). frames: [{t (s), mf (MIDI float or null), rms, clarity}]

const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };
const quant = (a, q) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : 0; };

// loudness gate from the take itself: clearly above the room noise
export function voicedGate(frames) {
  const floor = quant(frames.map((f) => f.rms || 0), 0.1);
  const loud = quant(frames.map((f) => f.rms || 0), 0.9);
  return Math.max(0.012, Math.min(floor * 2.5, loud * 0.35), loud * 0.1);
}
const voiced = (f, gate, minClar) => f.mf != null && f.clarity >= minClar && f.rms >= gate;

// a whole phrase -> notes [{m, on, off}] (seconds)
export function segmentSung(frames, { minDur = 0.11, minClarity = 0.9 } = {}) {
  if (frames.length < 5) return [];
  const gate = voicedGate(frames);
  // 5-frame median of the pitch (only voiced frames count)
  const v = frames.map((f) => (voiced(f, gate, minClarity) ? f.mf : null));
  const sm = v.map((x, i) => {
    if (x == null) return null;
    const w = []; for (let k = i - 2; k <= i + 2; k++) if (v[k] != null) w.push(v[k]);
    return median(w);
  });
  const segs = [];
  let cur = null, off = 0, silent = 0;
  const close = (endT) => { if (cur) { cur.off = endT; segs.push(cur); } cur = null; off = 0; };
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i], p = sm[i];
    if (p == null) {
      silent++;
      // a short dropout (consonant) does not end the tone, a real gap does
      if (cur && frames[i].t - cur.lastT > 0.07) close(cur.lastT + 0.02);
      else if (cur) { cur.dropN = (cur.dropN || 0) + 1; cur.dropRms = Math.min(cur.dropRms ?? Infinity, f.rms || 0); }
      continue;
    }
    silent = 0;
    if (!cur) { cur = { on: f.t, lastT: f.t, ps: [p], rms: [f.rms], minRms: f.rms }; continue; }
    // a short break where the voice really went quiet (consonant between syllables): a new tone
    if (cur.dropN >= 2 && cur.dropRms < 0.4 * median(cur.rms) && f.t - cur.on > minDur) {
      close(cur.lastT + 0.02);
      cur = { on: f.t, lastT: f.t, ps: [p], rms: [f.rms], minRms: f.rms, att: true };
      continue;
    }
    cur.dropN = 0; cur.dropRms = Infinity;
    const ref = median(cur.ps.slice(-12));
    if (Math.abs(p - ref) > 0.65) {
      off++;
      // the pitch has moved away for ~60 ms: a new tone (glides in between are dropped later)
      if (off >= 4) {
        const back = off - 1; // frames before this one that already belonged to the new tone
        const moved = cur.ps.splice(cur.ps.length - back, back);
        const startT = frames[Math.max(0, i - back)].t;
        close(startT);
        cur = { on: startT, lastT: f.t, ps: [...moved, p], rms: [f.rms], minRms: f.rms };
      } else { cur.ps.push(p); cur.lastT = f.t; }
      continue;
    }
    off = 0;
    // same pitch, but the voice starts again (new syllable): loudness dips and rises
    cur.minRms = Math.min(cur.minRms * 1.02, f.rms);
    const recent = cur.rms.length >= 16 ? cur.rms.slice(-8) : []; // not inside the attack of this tone
    const dip = recent.length ? Math.min(...recent) : 0;
    if (recent.length >= 8 && dip < 0.45 * Math.max(...cur.rms.slice(-30)) && f.rms > 1.8 * dip && f.t - cur.on > minDur) {
      close(f.t - 0.01);
      cur = { on: f.t, lastT: f.t, ps: [p], rms: [f.rms], minRms: f.rms, att: true };
      continue;
    }
    cur.ps.push(p); cur.rms.push(f.rms); cur.lastT = f.t;
  }
  if (cur) close(cur.lastT + 0.02);
  // keep real tones: long enough and steady (a glide or a noise burst is neither)
  const notes = [];
  for (const s of segs) {
    if (s.off - s.on < minDur || s.ps.length < 4) continue;
    const n = s.ps.length, core = s.ps.slice(Math.floor(n * 0.2), Math.max(Math.floor(n * 0.2) + 1, Math.ceil(n * 0.85)));
    const mf = median(core);
    const spread = quant(core.map((x) => Math.abs(x - mf)), 0.75);
    if (spread > 0.8) continue;
    notes.push({ m: Math.round(mf), on: s.on, off: s.off, att: !!s.att, cents: Math.round((mf - Math.round(mf)) * 100) });
  }
  // the same tone split by a tiny gap without a new attack: one tone
  const out = [];
  for (const n of notes) {
    const p = out[out.length - 1];
    if (p && p.m === n.m && !n.att && n.on - p.off < 0.03) p.off = n.off;
    else out.push({ ...n });
  }
  return out;
}

// live: the tone that is being held steadily right now (for "confirm each tone")
export class SteadyTone {
  constructor({ hold = 0.28, minClarity = 0.9 } = {}) { this.hold = hold; this.minClarity = minClarity; this.frames = []; }
  reset() { this.frames = []; }
  feed(f) {
    this.frames.push(f);
    const t0 = f.t - 4;
    while (this.frames.length && this.frames[0].t < t0) this.frames.shift();
    const gate = Math.max(0.012, voicedGate(this.frames.length > 30 ? this.frames : [...this.frames, ...Array(30).fill({ rms: 0 })]));
    const win = this.frames.filter((x) => x.t >= f.t - this.hold);
    const vs = win.filter((x) => voiced(x, gate, this.minClarity));
    if (!voiced(f, gate, this.minClarity) || vs.length < Math.max(4, win.length * 0.8)) return { level: f.rms / gate, tone: null };
    const mf = median(vs.map((x) => x.mf));
    if (vs.some((x) => Math.abs(x.mf - mf) > 0.6)) return { level: f.rms / gate, tone: null, moving: true };
    return { level: f.rms / gate, tone: { m: Math.round(mf), cents: Math.round((mf - Math.round(mf)) * 100) } };
  }
}
