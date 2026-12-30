// Cantoro: recordings / audio files -> notes, fully on the device.
// Note detection: Basic Pitch (Spotify, Apache-2.0) on TensorFlow.js (vendor/basicpitch).
// Then: beat tracking that follows the player's tempo, bar lines, quantising (js/rhythm.js),
// two hands for piano, and a ready score for the editor.
import { quantiseTake, gridCost } from './rhythm.js';
import { newScore, notateLine, estimateTempo, DIV } from './editor.js';

let bp = null, noGpu = false;
async function load(onStatus) {
  if (bp) return bp;
  onStatus && onStatus('Lade Erkennung (einmalig ca. 2 MB) …');
  const tf = await import('../vendor/basicpitch/tf.fesm.min.js');
  try { if (noGpu || !(await tf.setBackend('webgl'))) throw new Error('no webgl'); } catch (e) { await tf.setBackend('cpu'); }
  await tf.ready();
  const inf = await import('../vendor/basicpitch/inference.js');
  const tm = await import('../vendor/basicpitch/toMidi.js');
  const model = new inf.BasicPitch(new URL('../vendor/basicpitch/model.json', import.meta.url).href);
  await model.model;
  bp = { tf, model, tm };
  return bp;
}

// any AudioBuffer -> mono Float32Array at 22050 Hz (what the model expects)
export async function toMono22k(buf) {
  const sr = 22050;
  const len = Math.max(1, Math.ceil(buf.duration * sr));
  const oc = new OfflineAudioContext(1, len, sr);
  const src = oc.createBufferSource();
  src.buffer = buf;
  src.connect(oc.destination);
  src.start();
  const out = await oc.startRendering();
  const d = out.getChannelData(0);
  // normalise quiet recordings
  let peak = 0;
  for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
  if (peak > 0 && peak < 0.5) { const g = 0.7 / peak; for (let i = 0; i < d.length; i++) d[i] *= g; }
  return d;
}

// a melody: one tone at a time (the strongest), no overlaps
function monophonic(notes) {
  const ns = [...notes].sort((a, b) => a.on - b.on);
  const out = [];
  for (const n of ns) {
    const p = out[out.length - 1];
    if (p && n.on < p.off - 0.03) {
      // overlap: keep the stronger / longer one, the other only where it is alone
      const sp = p.vel * (p.off - p.on), sn = n.vel * (n.off - n.on);
      if (sn > sp * 1.3 && n.on - p.on > 0.08) { p.off = n.on; out.push(n); }
      else if (sn > sp * 1.3) out[out.length - 1] = n;
      else if (n.off > p.off + 0.1) { out.push({ ...n, on: p.off }); }
      continue;
    }
    out.push({ ...n });
  }
  return out.filter((n) => n.off - n.on >= 0.06);
}

// strength of partial h of pitch m around time t (Hann window of 46 ms, mono 22.05 kHz)
function partial(x, m, h, t) {
  const SR = 22050, N = 1014, i0 = Math.round(t * SR) - (N >> 1);
  if (i0 < 0 || i0 + N > x.length) return 0;
  const w = (2 * Math.PI * 440 * 2 ** ((m - 69) / 12) * h) / SR;
  let re = 0, im = 0;
  for (let i = 0; i < N; i++) { const v = x[i0 + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N)); re += v * Math.cos(w * i); im += v * Math.sin(w * i); }
  return Math.hypot(re, im) / N;
}
// The model likes to start a held note a second time, or a little before its real attack. The sound
// itself decides: a struck note rises in all its partials, a repeated sung note has a short gap.
function checkAttacks(x, notes, kind) {
  const by = new Map();
  for (const n of [...notes].sort((a, b) => a.on - b.on)) { if (!by.has(n.m)) by.set(n.m, []); by.get(n.m).push({ ...n }); }
  const out = [];
  for (const [m, list] of by) {
    const kept = [];
    for (const n of list) {
      const p = kept[kept.length - 1];
      if (!p || n.on - p.off > 0.05) { kept.push(n); continue; }
      const st = [1, 2].map((h) => {
        const e = []; for (let d = -6; d <= 6; d++) e.push(partial(x, m, h, n.on + d * 0.02));
        const before = (e[0] + e[1] + e[2]) / 3 + 1e-7;
        return { rise: Math.max(...e.slice(6)) / before, dip: Math.min(...e.slice(2, 9)) / before };
      });
      const rise = Math.min(...st.map((q) => q.rise)), dip = Math.min(...st.map((q) => q.dip));
      if (rise > 5 && p.off - p.on < 0.24 && p.vel < n.vel) { kept[kept.length - 1] = n; continue; } // blip before the attack
      if (rise < 1.25 && dip > 0.5) { p.off = Math.max(p.off, n.off); p.vel = Math.max(p.vel, n.vel); continue; } // still the same note
      kept.push(n);
    }
    // struck notes fade, and the model lets go of them too early: they last until the damper falls
    if (kind === 'piano') kept.forEach((n, i) => {
      const end = Math.min(kept[i + 1] ? kept[i + 1].on - 0.02 : Infinity, n.off + 3, x.length / 22050 - 0.1);
      const top = partial(x, m, 1, n.on + 0.08);
      let t = n.off, e = partial(x, m, 1, t - 0.06), was = e;
      if (e < top * 0.08) return;
      while (t < end) {
        e = partial(x, m, 1, t);
        if (e < was * 0.6 || e > was * 1.35 || e < top * 0.05) break;
        t += 0.03; was = was * 0.5 + e * 0.5;
      }
      n.off = Math.max(n.off, Math.min(t - 0.03, end));
    });
    out.push(...kept);
  }
  return out;
}

// audio -> [{ m, on, off, vel }] (seconds)
export async function transcribe(audioBuffer, { kind = 'piano', onProgress, onStatus } = {}) {
  let { model, tm } = await load(onStatus);
  onStatus && onStatus('Bereite Audio vor …');
  const mono = await toMono22k(audioBuffer);
  let frames = [], onsets = [], contours = [];
  onStatus && onStatus('Erkenne Töne …');
  const run = () => model.evaluateModel(mono, (f, o, c) => { frames.push(...f); onsets.push(...o); contours.push(...c); }, (p) => onProgress && onProgress(p));
  try { await run(); } catch (e) {
    // graphics card gave up (old driver, lost context, no memory): once more on the processor
    if (noGpu) throw e;
    console.warn('GPU:', e.message);
    noGpu = true; bp = null; frames = []; onsets = []; contours = [];
    ({ model, tm } = await load(onStatus));
    onStatus && onStatus('Grafikkarte streikt – rechne ohne sie weiter (dauert länger) …');
    await run();
  }
  const P = kind === 'voice' ? [0.5, 0.32, 11] : kind === 'piano' ? [0.5, 0.3, 7] : [0.45, 0.28, 8];
  const raw = tm.noteFramesToTime(tm.outputToNotesPoly(frames, onsets, P[0], P[1], P[2], true, null, null, true, 11));
  let notes = raw.map((n) => ({ m: n.pitchMidi, on: n.startTimeSeconds, off: n.startTimeSeconds + n.durationSeconds, vel: n.amplitude }));
  notes = checkAttacks(mono, notes, kind);
  if (kind === 'voice') notes = monophonic(notes.filter((n) => n.m >= 36 && n.m <= 96));
  // octave / twelfth ghosts: a weaker note starting together with a strong one 12, 19 or 24 semitones
  // lower is mostly the lower note's overtone
  notes = notes.filter((n) => !notes.some((x) => x !== n && [12, 19, 24].includes(n.m - x.m) && ((Math.abs(x.on - n.on) < 0.06 && n.vel < x.vel * 0.62) || (n.on > x.on && n.on < x.off + 0.05 && n.vel < x.vel * 0.55)) && n.off <= x.off + 0.6));
  // low notes: the model often starts a held note with a short weak blip just before the real attack
  notes.sort((a, b) => a.m - b.m || a.on - b.on);
  const merged = [];
  for (const n of notes) {
    const p = merged[merged.length - 1];
    if (p && p.m === n.m && n.on - p.off < 0.035) {
      // a short weak blip just before the real attack (low notes): the attack counts
      if (p.off - p.on < 0.16 && p.vel < n.vel * 0.8) { merged[merged.length - 1] = { ...n }; continue; }
    }
    merged.push({ ...n });
  }
  notes = merged;
  if (notes.length) {
    // quiet ghosts (resonance, overtones of loud notes) go
    const sorted = notes.map((n) => n.vel).sort((a, b) => a - b);
    const ref = sorted[Math.floor(sorted.length * 0.9)] || sorted[sorted.length - 1];
    notes = notes.filter((n) => n.vel >= ref * 0.16);
  }
  return notes.sort((a, b) => a.on - b.on || a.m - b.m);
}

// ---------- beat tracking ----------
// beats that follow the player: start from the overall tempo and phase, then each beat is pulled
// towards nearby attacks (rubato, getting faster / slower). Returns beat times in seconds.
export function trackBeats(notes, bpm = null) {
  const att = [];
  for (const n of [...notes].sort((a, b) => a.on - b.on)) {
    const p = att[att.length - 1];
    if (p && n.on - p.t < 0.05) { p.w += n.vel; if (n.m < p.low) p.low = n.m; } else att.push({ t: n.on, w: n.vel, low: n.m });
  }
  if (!att.length) return { beats: [0], bpm: bpm || 90 };
  const tempo = bpm || estimateTempo(att.map((a) => a.t));
  let period = 60 / tempo;
  // the estimate is a whole number and up to a few percent off: refine it on the first bars, otherwise
  // the beats run away from the player before they can follow
  if (!bpm) {
    const head = att.filter((a) => a.t < att[0].t + period * 12);
    let bs = -1, bp = period;
    for (let f = 0.93; f <= 1.07; f += 0.005) {
      const q = period * f;
      let best = 0;
      for (let ph = 0; ph < q; ph += 0.02) {
        let v = 0;
        for (const a of head) { const x = (a.t - att[0].t - ph) / q, d = Math.abs(x - Math.round(x)) * q, dh = Math.abs(x * 2 - Math.round(x * 2)) * q / 2; v += Math.exp(-(d * d) / 0.0018) + 0.4 * Math.exp(-(dh * dh) / 0.0018); }
        if (v > best) best = v;
      }
      best -= Math.abs(f - 1) * 2;
      if (best > bs) { bs = best; bp = q; }
    }
    period = bp;
  }
  // phase: where the attacks line up best with the beat grid
  const t0a = att[0].t;
  let bestPh = 0, bestS = -1;
  for (let ph = 0; ph < period; ph += 0.01) {
    let s = 0;
    for (const a of att) {
      const x = (a.t - t0a - ph) / period;
      const d = Math.abs(x - Math.round(x)) * period;
      const dh = Math.abs(x * 2 - Math.round(x * 2)) * period / 2;
      s += a.w * (Math.exp(-(d * d) / (2 * 0.035 ** 2)) + 0.3 * Math.exp(-(dh * dh) / (2 * 0.035 ** 2)));
    }
    if (s > bestS) { bestS = s; bestPh = ph; }
  }
  let t = t0a + bestPh;
  while (t - period > t0a - 0.06) t -= period;
  const end = Math.max(...notes.map((n) => n.off));
  const beats = [t];
  let ai = 0;
  const p0 = period;
  while (t < end + period && beats.length < 20000) {
    let pred = t + period;
    // attacks near the predicted beat pull it (weighted, within ±18 % of a beat)
    while (ai < att.length && att[ai].t < pred - period * 0.5) ai++;
    let sw = 0, sx = 0;
    for (let k = ai; k < att.length && att[k].t < pred + period * 0.5; k++) {
      const d = att[k].t - pred;
      if (Math.abs(d) > period * 0.26) continue;
      const w = att[k].w * Math.exp(-(d * d) / (2 * (period * 0.11) ** 2));
      sw += w; sx += w * d;
    }
    if (sw > 0) {
      // a weak or far attack (an off-beat 16th) pulls only a little: the expected place counts too
      const corr = (sx / (sw + 0.25)) * 0.85;
      pred += corr;
      period = Math.max(p0 * 0.7, Math.min(p0 * 1.4, period + corr * 0.45));
    }
    beats.push(pred);
    t = pred;
  }
  return { beats, bpm: bpm || Math.round(60 / p0) };
}
// the beats once more, from both sides: every attack now has a place in the bar, so each beat is the
// straight line through the attacks around it (a player who pushes and holds back is followed smoothly)
function smoothBeats(notes, beats, bpm) {
  const bs = 60 / bpm;
  for (let pass = 0; pass < 3; pass++) {
    const at = gridCost(notes.map((n) => toBeat(beats, n.on) * bs), bs, { at: true }).filter((q) => q.b >= 0).map((q) => ({ b: q.b, t: q.on / bs }));
    const P = at.map((q) => { const k = Math.max(0, Math.min(beats.length - 2, Math.floor(q.t))); return { b: q.b, t: beats[k] + (q.t - k) * (beats[k + 1] - beats[k]), w: q.b % 1 === 0 ? 1 : q.b % 0.5 === 0 ? 0.7 : 0.35 }; });
    if (P.length < 6) return beats;
    beats = beats.map((old, k) => {
      let W = 0, X = 0, Y = 0, XX = 0, XY = 0, n = 0;
      for (const p of P) { const d = p.b - k; if (Math.abs(d) > 4) continue; const w = p.w * Math.exp(-(d * d) / 4.5); W += w; X += w * d; Y += w * p.t; XX += w * d * d; XY += w * d * p.t; n++; }
      const det = W * XX - X * X;
      return n < 3 || det < 1e-3 ? old : (Y * XX - X * XY) / det;
    });
    for (let k = 1; k < beats.length; k++) if (beats[k] < beats[k - 1] + bs * 0.4) beats[k] = beats[k - 1] + bs * 0.4;
  }
  return beats;
}
// the tempo that was really played: the middle beat length
function beatTempo(beats, fallback) {
  const d = beats.slice(1).map((b, i) => b - beats[i]).slice(0, -1).sort((a, b) => a - b);
  return d.length > 2 ? Math.round(60 / d[d.length >> 1]) : fallback;
}
// how well note values fit a set of beats: mean cost per attack (seconds off the grid plus a price for
// fine positions) – used to choose between tempo readings (half, double, two thirds …)
function readingCost(notes, beats, bpm, center) {
  const bs = 60 / bpm;
  const ons = notes.map((n) => toBeat(beats, n.on) * bs);
  return gridCost(ons, bs) / Math.sqrt(bs) + 0.05 * Math.abs(Math.log2(bpm / center)) ** 1.5;
}
// free playing: the most plausible reading of tempo and beats. center = tempo of the piece, if known
export function readTempo(notes, { center = 90, bpm = null } = {}) {
  if (bpm) { const q = trackBeats(notes, bpm); return { ...q, beats: smoothBeats(notes, q.beats, q.bpm) }; }
  const first = trackBeats(notes);
  let best = null;
  for (const f of [1, 0.5, 2, 2 / 3, 1.5]) {
    const t = first.bpm * f;
    if (t < 44 || t > 190) continue;
    const q = { ...(f === 1 ? first : trackBeats(notes, t)) };
    q.beats = smoothBeats(notes, q.beats, q.bpm);
    const c = readingCost(notes, q.beats, t, center);
    if (!best || c < best.c) best = { ...q, c };
  }
  best = best || first;
  return { ...best, bpm: beatTempo(best.beats, best.bpm) };
}
// seconds -> beats (piecewise linear between tracked beats)
export function toBeat(beats, s) {
  if (s <= beats[0]) return (s - beats[0]) / (beats[1] - beats[0] || 0.5);
  let lo = 0, hi = beats.length - 1;
  if (s >= beats[hi]) return hi + (s - beats[hi]) / (beats[hi] - beats[hi - 1] || 0.5);
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (beats[mid] <= s) lo = mid; else hi = mid; }
  return lo + (s - beats[lo]) / (beats[hi] - beats[lo]);
}

// where beat 1 is: the beat class (mod the bar) with the strongest and lowest attacks
export function downbeat(notes, beats, n) {
  if (n < 2) return 0;
  const sc = new Array(n).fill(0);
  for (const x of notes) {
    const b = toBeat(beats, x.on);
    const r = Math.round(b);
    if (Math.abs(b - r) > 0.15 || r < 0) continue;
    sc[r % n] += x.vel * (x.m < 55 ? 1.6 : 1) * Math.min(2, (x.off - x.on) / ((beats[1] - beats[0]) || 0.5) + 0.5);
  }
  let k = 0;
  for (let i = 1; i < n; i++) if (sc[i] > sc[k] * 1.08) k = i;
  return k;
}

export function appendNotes(sc, ev, ns, t0) { notateLine(sc, ev, ns, t0); }

// ---------- key (Krumhansl–Kessler profiles, weighted by duration) ----------
const KK_MAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const KK_MIN = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
const corr12 = (a, b) => {
  const ma = a.reduce((x, y) => x + y, 0) / 12, mb = b.reduce((x, y) => x + y, 0) / 12;
  let n = 0, da = 0, db = 0;
  for (let i = 0; i < 12; i++) { n += (a[i] - ma) * (b[i] - mb); da += (a[i] - ma) ** 2; db += (b[i] - mb) ** 2; }
  return da && db ? n / Math.sqrt(da * db) : 0;
};
// fifths of a major key on pitch class pc (flats for F, B♭, E♭, A♭, D♭; G♭ as F♯)
const FIFTHS_OF = [0, -5, 2, -3, 4, -1, 6, 1, -4, 3, -2, 5];
export function detectKey(notes) {
  const h = new Array(12).fill(0);
  for (const n of notes) h[((n.m % 12) + 12) % 12] += Math.min(2, n.off - n.on) * (0.5 + (n.vel || 0.5));
  // the last bass note is often the tonic
  if (notes.length) { const last = notes.reduce((a, n) => (n.off > a.off - 0.05 && (n.off > a.off + 0.05 || n.m < a.m) ? n : a), notes[0]); h[((last.m % 12) + 12) % 12] += 0.6; }
  // profile correlation plus how much of the music fits the scale (a melody that never uses the
  // tonic much is still clearly in the key whose scale holds all its notes)
  const total = h.reduce((a, x) => a + x, 0) || 1;
  const inScale = (t, minor) => [0, 2, 4, 5, 7, 9, 11].concat(minor ? [] : []).reduce((a, d) => a + h[(t + d) % 12], 0) / total;
  let best = { r: -2, sc: -9 };
  for (let t = 0; t < 12; t++) {
    const rot = (p) => p.map((_, i) => p[(i - t + 12) % 12]);
    const rM = corr12(h, rot(KK_MAJ)), rm = corr12(h, rot(KK_MIN));
    // minor: natural minor = scale of the relative major, the raised 7th counts too
    const fM = inScale(t), fm = Math.min(1, inScale((t + 3) % 12) + h[(t + 11) % 12] / total);
    const sM = rM + 6 * fM, sm = rm + 6 * fm - 0.04; // the scale counts most
    if (sM > best.sc) best = { r: rM, f: fM, sc: sM, tonic: t, mode: 'major' };
    if (sm > best.sc) best = { r: rm, f: fm, sc: sm, tonic: t, mode: 'minor' };
  }
  if (best.r < 0.2 && best.f < 0.95) return { fifths: 0, mode: 'major', tonic: 0, sure: false };
  const fifths = FIFTHS_OF[best.mode === 'major' ? best.tonic : (best.tonic + 3) % 12];
  return { fifths, mode: best.mode, tonic: best.tonic, sure: best.r > 0.6 };
}
// ---------- metre: which grouping of the tracked beats has the clearest accents ----------
export function detectMetre(notes, beats) {
  const sc = [];
  const p = (beats[1] - beats[0]) || 0.5;
  for (const x of notes) {
    const b = toBeat(beats, x.on), r = Math.round(b);
    if (Math.abs(b - r) > 0.15 || r < 0) continue;
    const w = (x.vel || 0.5) * (x.m < 55 ? 1.5 : 1) * Math.min(3, (x.off - x.on) / p + 0.3);
    sc[r] = (sc[r] || 0) + w;
  }
  for (let i = 0; i < sc.length; i++) sc[i] = sc[i] || 0;
  const res = {};
  for (const n of [2, 3, 4]) {
    let bestC = 0;
    for (let ph = 0; ph < n; ph++) {
      let on = 0, off = 0, cOn = 0, cOff = 0;
      sc.forEach((v, i) => { if ((i - ph) % n === 0) { on += v; cOn++; } else { off += v; cOff++; } });
      const c = cOn && cOff ? (on / cOn) / ((off / cOff) || 1e-6) : 0;
      if (c > bestC) bestC = c;
    }
    res[n] = bestC;
  }
  // 2 and 4 look alike: 4/4 unless the half-bar accents are clearly as strong as the bar accents
  if (res[3] > res[4] * 1.12 && res[3] > res[2] * 1.05) return 3;
  return 4;
}
// notes (seconds) -> score for the editor
export function notesToScore(notes, { kind = 'piano', beats: nb = 4, beatType = 4, bpm = null, grid = 12, title = 'Aufnahme', fifths = null, grid0 = null } = {}) {
  // grid0: the notes were written on a grid that starts there (seconds) – nothing to guess
  let beats, tempo;
  if (grid0 != null) { tempo = bpm; const end = notes.reduce((m, n) => Math.max(m, n.off), 0); beats = []; for (let t = grid0; t < end + 480 / bpm; t += 60 / bpm) beats.push(t); } else { ({ beats, bpm: tempo } = trackBeats(notes, bpm)); beats = smoothBeats(notes, beats, tempo); }
  if (!bpm) tempo = beatTempo(beats, tempo);
  // "auto": the metre from the accents
  const autoTime = !nb;
  if (autoTime) { nb = detectMetre(notes, beats); beatType = 4; }
  const nBar = nb;
  const key = fifths == null ? detectKey(notes) : { fifths, mode: 'major' };
  const k = grid0 != null ? 0 : downbeat(notes, beats, nBar);
  const beatDiv = (4 / beatType) * DIV;
  // time in "metronome seconds": beat i at i * beatSec, so the rhythm code sees a steady tempo
  const beatSec = 60 / tempo;
  const steady = notes.map((n) => ({ m: n.m, on: toBeat(beats, n.on) * beatSec, off: toBeat(beats, n.off) * beatSec }));
  const piano = kind !== 'voice';
  const q = quantiseTake(steady.filter((n) => n.on > -beatSec * 0.5), { beatSec, beatDiv, grid, latency: 0, hands: piano, tapping: false });
  const sc = newScore(piano ? 'piano' : 'voice');
  sc.title = title;
  sc.tempo = Math.round(tempo);
  sc.beats = nb; sc.beatType = beatType;
  sc.fifths = key.fifths; sc.mode = key.mode === 'minor' ? 'minor' : 'major';
  if (k) sc.pickup = k * beatDiv;
  const staves = sc.parts[0].staves;
  if (piano) [0, 1].forEach((h) => appendNotes(sc, staves[h].ev, q.filter((n) => n.h === h), 0));
  else appendNotes(sc, staves[0].ev, q, 0);
  // the voice: a fitting clef
  if (!piano && notes.length) { const med = notes.map((n) => n.m).sort((a, b) => a - b)[notes.length >> 1]; if (med < 55) staves[0].clef = 'F'; else if (med < 62) staves[0].clef = 'G8'; }
  return { sc, bpm: Math.round(tempo), pickup: k, count: notes.length, beats: nb, beatType, key, autoTime };
}
