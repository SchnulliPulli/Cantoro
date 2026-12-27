// Audio editor: how a project sounds. The same chain for listening (AudioContext) and for writing files (OfflineAudioContext).
// track: clips → equaliser → compressor → volume → place; shares of it go to the room and to the echo.
import { SR, db, pieces, audible, endOf } from './tonkern.js';

/** a room: noise that dies away, the high tones first */
function room(ctx) {
  const n = Math.round(ctx.sampleRate * 2.4), b = ctx.createBuffer(2, n, ctx.sampleRate); let z = 1234567;
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let low = 0; for (let i = 0; i < n; i++) { z = (z * 16807) % 2147483647; const x = z / 1073741823.5 - 1, t = i / n, a = 0.75 * (1 - t) + 0.12; low += a * (x - low); d[i] = low * Math.exp(-5.5 * t) * Math.min(1, i / (ctx.sampleRate * 0.012)); } }
  return b;
}
const rooms = new WeakMap();
/** the wires for all tracks. → { of(id): entrance of a track, set(project): volumes and effects, meter, close() } */
export function wires(ctx, p, out) {
  const master = ctx.createGain(), meter = ctx.createAnalyser(), N = new Map(); meter.fftSize = 1024; master.connect(meter); meter.connect(out);
  let rev = null, echo = null; const live = !!ctx.resume && !(ctx.startRendering), T = 0.02, put = (a, v) => { if (live) a.setTargetAtTime(v, ctx.currentTime, T); else a.value = v; };
  const hall = () => { if (rev) return rev; rev = ctx.createConvolver(); let b = rooms.get(ctx); if (!b) rooms.set(ctx, (b = room(ctx))); rev.buffer = b; const g = ctx.createGain(); g.gain.value = 0.9; rev.connect(g); g.connect(master); return rev; };
  const wall = () => { if (echo) return echo; echo = ctx.createGain(); const d = ctx.createDelay(2), f = ctx.createGain(), lp = ctx.createBiquadFilter(); d.delayTime.value = 0.32; f.gain.value = 0.38; lp.type = 'lowpass'; lp.frequency.value = 3200; echo.connect(d); d.connect(lp); lp.connect(f); f.connect(d); lp.connect(master); return echo; };
  const make = (t) => {
    const E = [['lowshelf', 160], ['peaking', 1100], ['highshelf', 5200]].map(([type, f]) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (type === 'peaking') b.Q.value = 0.7; return b; }), C = ctx.createDynamicsCompressor(), up = ctx.createGain(), vol = ctx.createGain(), pan = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain(), r = ctx.createGain(), e = ctx.createGain(), i = ctx.createGain();
    i.connect(E[0]); E[0].connect(E[1]); E[1].connect(E[2]); r.gain.value = e.gain.value = 0; let comp = null; vol.connect(pan); pan.connect(master);
    const n = { i, set(t, on, first) {
      const s = (a, v) => (first ? (a.value = v) : put(a, v)); E.forEach((b, k) => s(b.gain, t.eq[k] || 0));
      if (comp !== !!t.comp) { comp = !!t.comp; E[2].disconnect(); if (comp) { E[2].connect(C); C.connect(up); up.connect(vol); } else { C.disconnect(); up.disconnect(); E[2].connect(vol); } }
      // the browser's compressor makes everything louder by itself: that is taken back, so that quiet places gain and loud ones stay
      if (comp) { const c = t.comp; C.threshold.value = -12 - c * 24; C.ratio.value = 2 + c * 4; C.knee.value = 12; C.attack.value = 0.006; C.release.value = 0.2; up.gain.value = db(-c * 4); }
      s(vol.gain, on ? db(t.vol) : 0); if (pan.pan) s(pan.pan, t.pan); if (t.rev && !n.r) { n.r = 1; pan.connect(r); r.connect(hall()); } if (t.echo && !n.e) { n.e = 1; pan.connect(e); e.connect(wall()); } s(r.gain, t.rev * 0.9); s(e.gain, t.echo * 0.7);
    } };
    return n;
  };
  const W = { meter, master, of: (id) => N.get(id).i, set(q, first) { const on = new Set(audible(q).map((t) => t.id)); for (const t of q.tracks) { let n = N.get(t.id), f = first; if (!n) { N.set(t.id, (n = make(t))); f = true; } n.set(t, on.has(t.id), f); } }, close() { try { master.disconnect(); meter.disconnect(); } catch (e) { /* gone already */ } } };
  W.set(p, true); return W;
}
/** one clip as it sounds from sample `from` of the project on; when: time of `from` */
export function playPiece(ctx, c, buf, from, when, to) {
  const s = ctx.createBufferSource(), g = ctx.createGain(), skip = Math.max(0, from - c.at), t0 = when + Math.max(0, c.at - from) / SR, len = c.len - skip, end = t0 + len / SR; s.buffer = buf; s.connect(g); g.connect(to);
  const a = skip ? Math.max(c.in, 132) : c.in; g.gain.setValueAtTime(a ? 0 : c.g, t0); if (a) g.gain.linearRampToValueAtTime(c.g, t0 + Math.min(a, len / 2) / SR); if (c.out && len > c.out * 2) { g.gain.setValueAtTime(c.g, end - c.out / SR); g.gain.linearRampToValueAtTime(0, end); }
  s.start(t0, (c.off + skip) / SR, len / SR); return { s, g, end };
}
/** the whole project, a part of it (a … b) or a single track as sound. → { left, right, sampleRate, over: dB that were too loud } */
export async function mixdown(p, srcOf, { a = 0, b = 0, only = null } = {}) {
  const q = only ? { ...p, tracks: p.tracks.filter((t) => t.id === only).map((t) => ({ ...t, mute: false, solo: false })) } : p, end = endOf(q), wet = q.tracks.some((t) => t.rev || t.echo), len = (b || end) - a; if (len <= 0) throw new Error('Hier ist noch nichts, was man ausgeben kann.');
  const ctx = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, len + (wet && !b ? SR * 2 : 0), SR), W = wires(ctx, q, ctx.destination);
  for (const t of audible(q)) for (const c of pieces(t, srcOf)) if (c.at + c.len > a && (!b || c.at < b) && srcOf(c.src)) playPiece(ctx, c, srcOf(c.src).buf || srcOf(c.src), a, 0, W.of(t.id));
  const o = await ctx.startRendering(), left = o.getChannelData(0), right = o.getChannelData(1); let m = 0; for (let i = 0; i < left.length; i++) { const x = Math.abs(left[i]), y = Math.abs(right[i]); if (x > m) m = x; if (y > m) m = y; }
  const over = m > 0.98 ? 20 * Math.log10(m / 0.97) : 0; if (over) { const f = 0.97 / m; for (let i = 0; i < left.length; i++) { left[i] *= f; right[i] *= f; } } return { left, right, sampleRate: SR, over };
}
