// Saves a piece as an audio file (WAV or MP3), whole or as practice files per voice. The sound is the one
// of the app, rendered faster than real time by an offline copy of the audio engine.
import { markWav, tagMp3 } from './herkunft.js';
import { perform, voiced, drumVel } from './express.js';
import { partUnits, zip } from './export.js';
import { colour, bow } from './orchester.js';

const fileSafe = (s) => String(s || 'Stück').replace(/[\\/:*?"<>|]/g, '').trim() || 'Stück';
const nap = () => new Promise((r) => setTimeout(r, 0));

// the staves of the score, grouped into singable / playable voices
export function voicesOf(sc, labels) {
  const first = []; let g = 0;
  sc.parts.forEach((p) => { first.push(g); g += p.staves.length; });
  return partUnits(sc, labels).map((u) => ({ name: u.name, gis: u.staves.map((si) => first[u.pi] + si), part: sc.parts[u.pi] }));
}

// opt: { expr, chordTones, playChords, countIn, metro, rate, mix: (gi) => ({ gain, pan }), inst: (gi) => id|null, mp3, quality }
export async function render(engine, sc, opt = {}, progress = () => {}) {
  const rate = opt.rate || 1;
  const p = perform(sc, { expr: opt.expr, chordTones: opt.chordTones, playChords: opt.playChords, metro: opt.metro, use: opt.use });
  if (!p.notes.length) throw new Error('Es klingt noch nichts – bitte zuerst Noten setzen.');
  let lead = 0.15;
  const clicks = p.clicks.map((c) => ({ t: c.t / rate, accent: c.accent }));
  if (opt.countIn) {
    const [n, d] = p.L.mTime[0], bt = (60 / (sc.tempo || 90)) * (4 / d) / rate, comp = d === 8 && n % 3 === 0 && n > 3 ? 3 : 1;
    const k = n / comp, up = p.L.pickup ? p.L.pickup / (192 / d) / comp : 0, total = k + (up ? k - up : 0);
    for (let i = 0; i < Math.round(total); i++) clicks.push({ t: i * bt * comp - total * bt * comp, accent: i % k === 0 });
    lead += total * bt * comp;
  }
  const seconds = lead + p.total / rate + 3;
  if (seconds > 45 * 60) throw new Error('Das Stück ist zu lang für eine Audiodatei (über 45 Minuten).');
  const sr = seconds > 900 ? 32000 : 44100;
  const e = engine.offlineCopy(seconds, sr);
  const count = new Map();
  p.notes.forEach((n) => { const k = Math.round((lead + n.t / rate) * 80); count.set(k, (count.get(k) || 0) + 1); });
  e.chordCount = count;
  const bus = new Map();
  const st = sc.parts.flatMap((p) => p.staves), busOf = (gi) => {
    if (bus.has(gi)) return bus.get(gi);
    const s = st[gi] || {}, m = { ...(opt.mix ? opt.mix(gi) : { gain: 1, pan: 0 }) }; if (s.vol != null) m.gain *= s.vol * s.vol; if (s.pan && !m.pan) m.pan = s.pan;
    let node = null;
    if (m.gain > 0.001) {
      node = e.ctx.createGain(); node.gain.value = m.gain;
      if (m.pan) { const pn = e.ctx.createStereoPanner(); pn.pan.value = m.pan; node.connect(pn).connect(e.bus); } else node.connect(e.bus);
    }
    bus.set(gi, node);
    return node;
  };
  clicks.forEach((c) => e.click(lead + c.t, c.accent, 0.8));
  const play = (n0) => {
    const n = n0.perc || n0.chord || !opt.inst ? n0 : bow(n0, opt.inst(n0.gi)); if (!n) return;
    const out = busOf(n.gi); if (!out) return;
    e.out = out;
    const t = lead + n.t / rate, d = n.dur / rate, id = opt.inst && colour(opt.inst(n.gi), n.tech);
    if (n.perc) e.playDrum(n.m, drumVel(n), t); else { const [v, x] = voiced(n, 0.65, rate); if (id) e.playNoteAs(id, n.m, v, t, d, x); else e.playNote(n.m, v, t, d, x); }
    e.allVoices.clear();
  };
  // notes are handed over a few seconds ahead: thousands of oscillators at once would be slow and use much memory
  let i = 0;
  const feed = (until) => { while (i < p.notes.length && lead + p.notes[i].t / rate < until) play(p.notes[i++]); };
  const STEP = 4;
  if (e.ctx.suspend && /Chrome|Safari/.test(navigator.userAgent) && !/Firefox/.test(navigator.userAgent)) {
    feed(STEP * 2);
    for (let t = STEP; t < seconds - 0.5; t += STEP) {
      e.ctx.suspend(t).then(() => { try { e.offlineSweep(t); feed(t + STEP * 2); progress(t / seconds); } catch (err) { console.warn(err); } e.ctx.resume(); });
    }
  } else feed(Infinity);
  const buf = await e.ctx.startRendering();
  // cut the silence at the end, fade out and bring the loudest place close to full scale
  const L = buf.getChannelData(0), R = buf.getChannelData(1);
  let end = L.length - 1; while (end > sr && Math.abs(L[end]) < 0.0015 && Math.abs(R[end]) < 0.0015) end--;
  end = Math.min(L.length, end + Math.round(sr * 0.3));
  let peak = 0.001; for (let k = 0; k < end; k++) { const a = Math.abs(L[k]), b = Math.abs(R[k]); if (a > peak) peak = a; if (b > peak) peak = b; }
  const g = Math.min(8, 0.93 / peak), fade = Math.min(end, Math.round(sr * 0.25));
  for (let k = 0; k < end; k++) { const f = k > end - fade ? g * (end - k) / fade : g; L[k] *= f; R[k] *= f; }
  return { left: L.subarray(0, end), right: R.subarray(0, end), sampleRate: sr };
}

export function wav({ left, right, sampleRate }, title = '') {
  const n = left.length, b = new DataView(new ArrayBuffer(44 + n * 4));
  const s = (o, t) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
  s(0, 'RIFF'); b.setUint32(4, 36 + n * 4, true); s(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 2, true);
  b.setUint32(24, sampleRate, true); b.setUint32(28, sampleRate * 4, true); b.setUint16(32, 4, true); b.setUint16(34, 16, true); s(36, 'data'); b.setUint32(40, n * 4, true);
  const o = new Int16Array(b.buffer, 44);
  for (let i = 0; i < n; i++) { o[2 * i] = left[i] * 32767; o[2 * i + 1] = right[i] * 32767; }
  return new Blob([markWav(new Uint8Array(b.buffer), title)], { type: 'audio/wav' });
}

let lameP = null;
const lame = () => lameP || (lameP = new Promise((ok, no) => {
  const s = document.createElement('script');
  s.src = 'vendor/lamejs/lame.min.js';
  s.onload = () => ok(window.lamejs);
  s.onerror = () => { lameP = null; s.remove(); no(new Error('MP3-Umwandler konnte nicht geladen werden.')); };
  document.head.appendChild(s);
}));
export async function mp3({ left, right, sampleRate }, kbps = 160, progress = () => {}, title = '') {
  const { Mp3Encoder } = await lame();
  const enc = new Mp3Encoder(2, sampleRate, kbps), out = [], N = 1152, n = left.length;
  const i16 = (a, from, to) => { const r = new Int16Array(to - from); for (let i = from; i < to; i++) r[i - from] = a[i] * 32767; return r; };
  let last = performance.now();
  for (let i = 0; i < n; i += N) {
    const to = Math.min(n, i + N), b = enc.encodeBuffer(i16(left, i, to), i16(right, i, to));
    if (b.length) out.push(new Uint8Array(b));
    if (performance.now() - last > 60) { progress(i / n); await nap(); last = performance.now(); } // the page stays usable
  }
  const b = enc.flush(); if (b.length) out.push(new Uint8Array(b));
  return new Blob([tagMp3(title), ...out], { type: 'audio/mpeg' });
}

// what: 'all' | 'practice' (one file per voice) | index of a voice; how: 'loud' (rest quiet) | 'solo' | 'minus' | 'side'
export async function audioExport(engine, sc, { what = 'all', how = 'loud', format = 'mp3', labels, ...opt }, progress = () => {}, stop = () => false) {
  const units = voicesOf(sc, labels), title = fileSafe(sc.title);
  const MIX = {
    loud: (own) => ({ gain: own ? 1 : 0.28, pan: 0 }), solo: (own) => ({ gain: own ? 1 : 0, pan: 0 }),
    minus: (own) => ({ gain: own ? 0 : 1, pan: 0 }), side: (own) => ({ gain: 1, pan: own ? -0.95 : 0.95 }),
  };
  const HOW = { loud: 'laut', solo: 'allein', minus: 'fehlt', side: 'links' };
  const jobs = what === 'all' ? [null] : what === 'practice' ? units.map((u, i) => i) : [+what];
  const files = [];
  for (let k = 0; k < jobs.length; k++) {
    const u = jobs[k] == null ? null : units[jobs[k]];
    const pr = (f) => progress((k + f) / jobs.length, u ? u.name : '');
    pr(0);
    const pcm = await render(engine, sc, { ...opt, ...(u ? { mix: (gi) => MIX[how](u.gis.includes(gi)) } : {}) }, (f) => pr(f * 0.6));
    if (stop()) return null;
    const blob = format === 'wav' ? wav(pcm, sc.title) : await mp3(pcm, 160, (f) => pr(0.6 + f * 0.4), sc.title);
    if (stop()) return null;
    files.push({ name: `${title}${u ? ` – ${fileSafe(u.name)} ${HOW[how]}` : ''}.${format}`, blob });
  }
  if (files.length === 1) return files[0];
  progress(1, '');
  return { name: `${title} – Übe-Dateien.zip`, blob: zip(await Promise.all(files.map(async (f) => ({ name: f.name, data: new Uint8Array(await f.blob.arrayBuffer()) })))) };
}
