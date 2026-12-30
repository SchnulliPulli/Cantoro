// Mixes all sampled notes of the player in one go (AudioWorklet). As single nodes of the browser every note costs a source, filters, gains
// and panners, and a choir of eight voices was more than a phone can work out in time: the sound began to stutter.
// Sounds like the nodes it replaces (fontVoice and sampleVoice in js/audio.js; test: tests/mischer.test.mjs).
const Base = globalThis.AudioWorkletProcessor || class { constructor() { this.port = { onmessage: null }; } };

export class Mixer extends Base {
  constructor() { super(); this.bufs = new Map(); this.voices = []; this.groups = new Map(); this.L = new Float32Array(128); this.R = new Float32Array(128); this.port.onmessage = (e) => this.take(e.data); }
  take(q) {
    if (q.k === 'buf') this.bufs.set(q.id, q);
    else if (q.k === 'drop') this.bufs.delete(q.id);
    else if (q.k === 'grp') { const g = this.groups.get(q.id); if (!g) this.groups.set(q.id, { g: q.g, to: q.g, n: 0 }); else { g.to = q.g; if (!q.soft) g.g = q.g; } }
    else if (q.k === 'on') { const g = this.groups.get(q.grp) || { g: 1, to: 1, n: 0 }; this.groups.set(q.grp, g); g.n++; for (const p of q.parts) this.voices.push(this.voice(q, p, g)); g.n += q.parts.length - 1; }
    else if (q.k === 'off') { for (const v of this.voices) if (v.id === q.id) { v.rel = q.t; v.tc = q.tc && q.tc[v.i] ? q.tc[v.i] : q.f; } }
    else if (q.k === 'cut') { for (const v of this.voices) if (v.id === q.id) { if (q.t > currentTime) v.cut = q.t; else v.dead = true; } }
  }
  /** p: { buf, i, rate, off, ls, le (samples; le 0: no loop), peak, a, hold, sus, dtc, dl, M: how left and right go to left and right, fl: filter } */
  voice(q, p, grp) { return { id: q.id, i: p.i, p, grp, t0: q.t + (p.dl || 0), pos: p.off, g: 0, on: false, x: q.x || null, gain: q.g, rel: Infinity, tc: 0.1, held: null, cut: Infinity, a1: 0, a2: 0, b1: 0, b2: 0, dead: false }; }
  // loudness of a voice at a time after its start, before it is let go
  level(v, s) { const p = v.p; if (s <= 0) return 0; if (s < p.a) return p.peak * (s / p.a); const d = s - p.a - p.hold; return p.dtc && d > 0 ? p.peak * (p.sus + (1 - p.sus) * Math.exp(-d / p.dtc)) : p.peak; }
  swell(v, s) { const e = v.x; if (!e) return 1; if (s <= 0) return e[0][1]; for (let i = 1; i < e.length; i++) if (s < e[i][0]) { const a = e[i - 1], b = e[i]; return a[1] + (b[1] - a[1]) * ((s - a[0]) / (b[0] - a[0] || 1)); } return e[e.length - 1][1]; }
  process(_, outs) {
    const out = outs[0], OL = out[0], OR = out[1] || out[0], n = OL.length, sr = sampleRate, T = currentTime; let gone = false;
    if (this.L.length < n) { this.L = new Float32Array(n); this.R = new Float32Array(n); }
    for (const g of this.groups.values()) { g.a = g.g; g.g += (g.to - g.g) * (1 - Math.exp(-n / sr / 0.012)); }
    for (const v of this.voices) {
      if (v.dead || v.cut <= T) { v.dead = gone = true; continue; }
      const B = this.bufs.get(v.p.buf); if (!v.on) { if (v.t0 >= T + n / sr) continue; if (!B) continue; if (v.t0 < T) { v.t0 = T; } v.on = true; }
      if (!B) { v.dead = gone = true; continue; }
      this.play(v, B, OL, OR, n, sr, T); if (v.dead) gone = true;
    }
    if (gone) { const keep = []; for (const v of this.voices) if (!v.dead) keep.push(v); else if (--v.grp.n <= 0) for (const [k, g] of this.groups) if (g === v.grp) this.groups.delete(k); this.voices = keep; }
    return true;
  }
  play(v, B, OL, OR, n, sr, T) {
    const p = v.p, X = B.c[0], Y = B.c[1], len = X.length, le = p.le || 0, span = le - p.ls, L = this.L, R = this.R, first = Math.max(0, Math.ceil((v.t0 - T) * sr - 1e-6)); if (first >= n) { v.on = false; return; }
    let pos = v.pos, end = n;
    for (let i = first; i < n; i++) {
      if (le && pos >= le) pos -= span * Math.floor((pos - le) / span + 1);
      const k = pos | 0; if (k >= len) { end = i; v.dead = true; break; } const f = pos - k, m = le && k + 1 >= le ? Math.max(0, Math.round(p.ls)) : k + 1 < len ? k + 1 : k;
      L[i] = X[k] + (X[m] - X[k]) * f; if (Y) R[i] = Y[k] + (Y[m] - Y[k]) * f; pos += p.rate;
    }
    v.pos = pos;
    if (p.fl) { // one filter per note, both sides
      const [b0, b1, b2, a1, a2] = p.fl; let z1 = v.a1, z2 = v.a2; for (let i = first; i < end; i++) { const x = L[i], y = b0 * x + z1; z1 = b1 * x - a1 * y + z2; z2 = b2 * x - a2 * y; L[i] = y; } v.a1 = z1; v.a2 = z2;
      if (Y) { z1 = v.b1; z2 = v.b2; for (let i = first; i < end; i++) { const x = R[i], y = b0 * x + z1; z1 = b1 * x - a1 * y + z2; z2 = b2 * x - a2 * y; R[i] = y; } v.b1 = z1; v.b2 = z2; }
    }
    // loudness: exact at every eighth sample (64th where it moves slowly), straight lines between
    const [ll, lr, rl, rr] = p.M, at = (i) => {
      const t = T + i / sr, s = t - v.t0; let g; if (t < v.rel) g = this.level(v, s); else { if (v.held == null) v.held = this.level(v, Math.max(0, v.rel - v.t0)); g = v.held * Math.exp(-(t - v.rel) / v.tc); }
      return g * v.gain * this.swell(v, s) * (v.grp.a + (v.grp.g - v.grp.a) * (i / n));
    };
    let a = at(first), i = first; while (i < end) {
      const s = T + i / sr - v.t0, j = Math.min(end, i + (s < p.a + 0.01 || Math.abs(T + i / sr - v.rel) < 0.01 ? 8 : 64)), b = at(j), d = (b - a) / (j - i); let g = a;
      if (Y) for (; i < j; i++) { const l = L[i] * g, r = R[i] * g; OL[i] += l * ll + r * lr; OR[i] += l * rl + r * rr; g += d; } else for (; i < j; i++) { const l = L[i] * g; OL[i] += l * ll; OR[i] += l * rl; g += d; }
      a = b;
    }
    if (T > v.rel && v.held != null && a < 2e-5 * (v.gain || 1)) v.dead = true;
  }
}
if (globalThis.registerProcessor) registerProcessor('cantoro-mixer', Mixer);

const mono = (p) => { const x = ((Math.max(-1, Math.min(1, p)) + 1) / 2) * (Math.PI / 2); return [Math.cos(x), 0, Math.sin(x), 0]; };
const stereo = (p) => { const x = (p <= 0 ? p + 1 : p) * (Math.PI / 2); return p <= 0 ? [1, Math.cos(x), 0, Math.sin(x)] : [Math.cos(x), 0, Math.sin(x), 1]; };
/** the places in the room of a sound (null: none), one after the other, as StereoPannerNodes would do it */
export function place(channels, pans) {
  let M = channels > 1 ? [1, 0, 0, 1] : [1, 0, 1, 0], ch = channels;
  for (const p of pans) { if (p == null) continue; if (ch < 2) { M = mono(p); ch = 2; continue; } const [a, b, c, d] = stereo(p), [e, f, g, h] = M; M = [a * e + b * g, a * f + b * h, c * e + d * g, c * f + d * h]; }
  return M;
}
/** a filter as BiquadFilterNode calculates it */
export function biquad(type, freq, sr, q = 0.3, gain = 0) {
  const w = 2 * Math.PI * Math.min(0.999, freq / (sr / 2)) / 2, c = Math.cos(w), s = Math.sin(w); let b0, b1, b2, a0, a1, a2;
  if (type === 'lowpass') { if (freq >= sr / 2) return null; const al = s / (2 * Math.pow(10, q / 20)); b1 = 1 - c; b0 = b2 = b1 / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else { if (Math.abs(gain) < 0.15) return null; const A = Math.pow(10, gain / 40), al = (s / 2) * Math.SQRT2, r = 2 * Math.sqrt(A) * al; b0 = A * (A + 1 + (A - 1) * c + r); b1 = -2 * A * (A - 1 + (A + 1) * c); b2 = A * (A + 1 + (A - 1) * c - r); a0 = A + 1 - (A - 1) * c + r; a1 = 2 * (A - 1 - (A + 1) * c); a2 = A + 1 - (A - 1) * c - r; }
  return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
}

let ids = 0, bufIds = 0;
/** the side of the app: keeps the sounds in the mixer that are in use. room: bytes */
export class Desk {
  constructor(node, room) { this.node = node; this.room = room; this.has = new Map(); this.size = 0; this.groups = new Map(); }
  static async open(ctx, dest, room = 90e6) { if (!ctx.audioWorklet || !globalThis.AudioWorkletNode) return null; await ctx.audioWorklet.addModule(import.meta.url); const n = new AudioWorkletNode(ctx, 'cantoro-mixer', { numberOfInputs: 0, outputChannelCount: [2] }); n.connect(dest); return new Desk(n, room); }
  send(q, tr) { this.node.port.postMessage(q, tr || []); }
  buffer(b) {
    let o = this.has.get(b); if (o) { this.has.delete(b); this.has.set(b, o); o.at = performance.now(); return o.id; }
    const c = [b.getChannelData(0).slice()]; if (b.numberOfChannels > 1) c.push(b.getChannelData(1).slice()); o = { id: ++bufIds, n: c.length * b.length * 4, at: performance.now() }; this.has.set(b, o); this.size += o.n; this.send({ k: 'buf', id: o.id, c }, c.map((x) => x.buffer));
    for (const [k, x] of this.has) { if (this.size <= this.room || k === b) break; if (performance.now() - x.at < 20000) break; this.has.delete(k); this.size -= x.n; this.send({ k: 'drop', id: x.id }); }
    return o.id;
  }
  group(key, g, soft) { this.send({ k: 'grp', id: key, g, soft }); }
  /** → the same handle as a voice made of nodes */
  note(key, t, gain, env, parts, tcs) {
    const id = ++ids; this.send({ k: 'on', id, grp: key, t, g: gain, x: env, parts: parts.map(({ buffer, ...p }, i) => ({ ...p, i, buf: this.buffer(buffer) })) });
    return { start: t, release: (rt, fast) => { const m = fast ? fast / 4 : Math.max(...tcs); this.send({ k: 'off', id, t: rt, tc: fast ? null : tcs, f: m }); return rt + m * 6; }, stop: (at) => this.send({ k: 'cut', id, t: at || 0 }) };
  }
}
