// Audio editor: how a project sounds. The same chain for listening (AudioContext) and for writing files (OfflineAudioContext).
// track: clips → low cut → equaliser → compressor → volume → volume curve → place; shares of it go to the room and to the echo.
// all together: equaliser → volume → limit.
import { SR, db, pieces, audible, endOf, envAt } from './tonkern.js';

/** a room: noise that dies away, the high tones first */
function room(ctx) {
  const n = Math.round(ctx.sampleRate * 2.4), b = ctx.createBuffer(2, n, ctx.sampleRate); let z = 1234567;
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let low = 0; for (let i = 0; i < n; i++) { z = (z * 16807) % 2147483647; const x = z / 1073741823.5 - 1, t = i / n, a = 0.75 * (1 - t) + 0.12; low += a * (x - low); d[i] = low * Math.exp(-5.5 * t) * Math.min(1, i / (ctx.sampleRate * 0.012)); } }
  return b;
}
const rooms = new WeakMap();
export const EQF = [160, 1100, 5200];
/** the filters of a track or of the whole: a low cut and three bands */
export function bands(ctx) { const H = ctx.createBiquadFilter(), E = ['lowshelf', 'peaking', 'highshelf'].map((type, k) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = EQF[k]; if (k === 1) b.Q.value = 0.7; return b; }); H.type = 'highpass'; H.frequency.value = 5; H.Q.value = 0; H.connect(E[0]); E[0].connect(E[1]); E[1].connect(E[2]); return [H, ...E]; }
const tuned = (F, t, s) => { s(F[0].frequency, t.cut || 5); for (let k = 0; k < 3; k++) { s(F[k + 1].gain, (t.eq || [])[k] || 0); s(F[k + 1].frequency, (t.eqf || EQF)[k]); } };
/** how loud every tone comes out of these filters, in dB, for the picture */
export function curve(t, freqs) { const c = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, SR), F = bands(c), sum = new Float32Array(freqs.length), m = new Float32Array(freqs.length), p = new Float32Array(freqs.length); tuned(F, t, (a, v) => { a.value = v; }); F.forEach((f) => { f.getFrequencyResponse(freqs, m, p); m.forEach((v, i) => { sum[i] += 20 * Math.log10(v + 1e-9); }); }); return sum; }
/** the wires for all tracks. → { of(id): entrance of a track, set(project): volumes and effects, meter, close() } */
export function wires(ctx, p, out) {
  const master = ctx.createGain(), meter = ctx.createAnalyser(), N = new Map(), MF = bands(ctx), mv = ctx.createGain(), lim = ctx.createDynamicsCompressor(), lg = ctx.createGain(); let limOn = null; meter.fftSize = 1024; master.connect(MF[0]); MF[3].connect(mv); meter.connect(out);
  // the browser's compressor adds a little by itself: that is taken back
  lim.threshold.value = -3; lim.ratio.value = 20; lim.knee.value = 0; lim.attack.value = 0.001; lim.release.value = 0.12; lg.gain.value = db(-1.7);
  const whole = (m, first) => { tuned(MF, m, (a, v) => (first ? (a.value = v) : put(a, v))); if (first) mv.gain.value = db(m.vol || 0); else put(mv.gain, db(m.vol || 0)); if (limOn !== !!m.lim) { limOn = !!m.lim; mv.disconnect(); if (limOn) { mv.connect(lim); lim.connect(lg); lg.connect(meter); } else { lim.disconnect(); lg.disconnect(); mv.connect(meter); } } };
  let rev = null, echo = null; const live = !!ctx.resume && !(ctx.startRendering), T = 0.02, put = (a, v) => { if (live) a.setTargetAtTime(v, ctx.currentTime, T); else a.value = v; };
  const hall = () => { if (rev) return rev; rev = ctx.createConvolver(); let b = rooms.get(ctx); if (!b) rooms.set(ctx, (b = room(ctx))); rev.buffer = b; const g = ctx.createGain(); g.gain.value = 0.9; rev.connect(g); g.connect(master); return rev; };
  const wall = () => { if (echo) return echo; echo = ctx.createGain(); const d = ctx.createDelay(2), f = ctx.createGain(), lp = ctx.createBiquadFilter(); d.delayTime.value = 0.32; f.gain.value = 0.38; lp.type = 'lowpass'; lp.frequency.value = 3200; echo.connect(d); d.connect(lp); lp.connect(f); f.connect(d); lp.connect(master); return echo; };
  const make = (t) => {
    const E = bands(ctx), cv = ctx.createGain(), C = ctx.createDynamicsCompressor(), up = ctx.createGain(), vol = ctx.createGain(), pan = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain(), r = ctx.createGain(), e = ctx.createGain(), i = ctx.createGain();
    i.connect(E[0]); r.gain.value = e.gain.value = 0; let comp = null, mt = null; vol.connect(cv); cv.connect(pan); pan.connect(master); if (live) { mt = ctx.createAnalyser(); mt.fftSize = 512; pan.connect(mt); }
    const n = { i, cv, mt, set(t, on, first) {
      const s = (a, v) => (first ? (a.value = v) : put(a, v)); tuned(E, t, s);
      if (comp !== !!t.comp) { comp = !!t.comp; E[3].disconnect(); if (comp) { E[3].connect(C); C.connect(up); up.connect(vol); } else { C.disconnect(); up.disconnect(); E[3].connect(vol); } }
      // the browser's compressor makes everything louder by itself: that is taken back, so that quiet places gain and loud ones stay
      if (comp) { const c = t.comp; C.threshold.value = -12 - c * 24; C.ratio.value = 2 + c * 4; C.knee.value = 12; C.attack.value = 0.006; C.release.value = 0.2; up.gain.value = db(-c * 4); }
      s(vol.gain, on ? db(t.vol) : 0); if (pan.pan) s(pan.pan, t.pan); if (t.rev && !n.r) { n.r = 1; pan.connect(r); r.connect(hall()); } if (t.echo && !n.e) { n.e = 1; pan.connect(e); e.connect(wall()); } s(r.gain, t.rev * 0.9); s(e.gain, t.echo * 0.7);
    } };
    return n;
  };
  const buf = new Float32Array(512);
  const W = { meter, master, of: (id) => N.get(id).i, level(id) { const n = N.get(id); if (!n || !n.mt) return 0; n.mt.getFloatTimeDomainData(buf); let m = 0; for (const v of buf) m = Math.max(m, Math.abs(v)); return m; },
    /** the volume curve of a track, from the place `from` on, which sounds at `when` */
    env(t, from, when) { const n = N.get(t.id), g = n && n.cv.gain; if (!g) return; g.cancelScheduledValues(0); const E = t.env || []; g.setValueAtTime(db(envAt(E, from)), when); for (const [x, v] of E) if (x > from) g.exponentialRampToValueAtTime(db(v), when + (x - from) / SR); },
    set(q, first) { whole(q.master || {}, first); const on = new Set(audible(q).map((t) => t.id)); for (const t of q.tracks) { let n = N.get(t.id), f = first; if (!n) { N.set(t.id, (n = make(t))); f = true; } n.set(t, on.has(t.id), f); } }, close() { try { master.disconnect(); meter.disconnect(); lim.disconnect(); lg.disconnect(); } catch (e) { /* gone already */ } } };
  W.set(p, true); return W;
}
/** one clip as it sounds from sample `from` of the project on; when: time of `from` */
export function playPiece(ctx, c, buf, from, when, to) {
  const s = ctx.createBufferSource(), g = ctx.createGain(), skip = Math.max(0, from - c.at), t0 = when + Math.max(0, c.at - from) / SR, len = c.len - skip, end = t0 + len / SR; s.buffer = buf; s.connect(g); g.connect(to);
  const I = Math.min(c.in || 0, c.len), O = Math.min(c.out || 0, c.len - I), v = (k) => c.g * Math.min(I ? k / I : 1, O ? (c.len - k) / O : 1, 1), T = (k) => t0 + (k - skip) / SR, line = (k) => { if (k > last) { g.gain.linearRampToValueAtTime(Math.max(0, v(k)), T(k)); last = k; } }; let last = skip;
  if (skip) { g.gain.setValueAtTime(0, t0); line(Math.min(c.len, skip + 132)); } else g.gain.setValueAtTime(I ? 0 : c.g, t0); line(I); if (O) { line(c.len - O); line(c.len); }
  s.start(t0, (c.off + skip) / SR, len / SR); return { s, g, end };
}
/** the whole project, a part of it (a … b) or a single track as sound. → { left, right, sampleRate, over: dB that were too loud } */
export async function mixdown(p, srcOf, { a = 0, b = 0, only = null } = {}) {
  const q = only ? { ...p, tracks: p.tracks.filter((t) => t.id === only).map((t) => ({ ...t, mute: false, solo: false })) } : p, end = endOf(q), wet = q.tracks.some((t) => t.rev || t.echo), len = (b || end) - a; if (len <= 0) throw new Error('Hier ist noch nichts, was man ausgeben kann.');
  const ctx = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, len + (wet && !b ? SR * 2 : 0), SR), W = wires(ctx, q, ctx.destination);
  for (const t of audible(q)) W.env(t, a, 0); for (const t of audible(q)) for (const c of pieces(t, srcOf)) if (c.at + c.len > a && (!b || c.at < b) && srcOf(c.src)) playPiece(ctx, c, srcOf(c.src).buf || srcOf(c.src), a, 0, W.of(t.id));
  const o = await ctx.startRendering(), left = o.getChannelData(0), right = o.getChannelData(1); let m = 0; for (let i = 0; i < left.length; i++) { const x = Math.abs(left[i]), y = Math.abs(right[i]); if (x > m) m = x; if (y > m) m = y; }
  const over = m > 0.98 ? 20 * Math.log10(m / 0.97) : 0; if (over) { const f = 0.97 / m; for (let i = 0; i < left.length; i++) { left[i] *= f; right[i] *= f; } } return { left, right, sampleRate: SR, over };
}
