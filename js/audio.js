// Audio engine: sampled instruments (sounds/ and SoundFonts of the user), synthesized ones as a stand-in, reverb, metronome.

import { soundSession } from './mikro.js';
import { grandUrl, soundBytes, soundSource, BUNDLED, PACKS, readPack } from './sounds.js';
import { impulse, roomOf } from './raum.js';
import { baseOf, shade, SHADES } from './spielart.js';
import { isPhone, isTouchDev as handheld } from './device.js';
import { decodeSample, thin } from './sf2.js';

const SAMPLE_MIDIS = [];
for (let m = 21; m <= 108; m += 3) SAMPLE_MIDIS.push(m);

// g: group in the menus
export const INSTRUMENTS = [['Tasten', 'grand:Konzertflügel piano:Klavier_(Synth) epiano:E-Piano organ:Orgel harpsichord:Cembalo accordion:Akkordeon'],
  ['Streicher', 'strings:Streicher violin:Violine viola:Viola_(Bratsche) cello:Violoncello contrabass:Kontrabass pizz:Streicher_(Pizzicato) tremstrings:Streicher_(Tremolo)'], ['Zupfinstrumente', 'guitar:Gitarre bass:Zupfbass harp:Harfe'],
  ['Holzbläser', 'piccolo:Piccoloflöte flute:Flöte recorder:Blockflöte oboe:Oboe englishhorn:Englischhorn clarinet:Klarinette bassoon:Fagott altosax:Altsaxofon tenorsax:Tenorsaxofon'],
  ['Blechbläser', 'trumpet:Trompete mutetrumpet:Trompete_(gedämpft) horn:Horn trombone:Posaune tuba:Tuba'], ['Schlaginstrumente', 'timpani:Pauken vibes:Vibraphon glocken:Glockenspiel xylophone:Xylophon marimba:Marimba'],
  ['Stimmen', 'choir:Chor_(Aah) ooh:Chor_(Ooh)'], ['Elektronisch', 'synth:Synthesizer']].flatMap(([g, l]) => l.split(' ').map((x) => { const [id, n] = x.split(':'); return { id, name: n.replace(/_/g, ' '), g }; }));
// synthesized stand-in while a sampled sound is loading
const STANDIN = { violin: 'strings', cello: 'strings', bass: 'guitar', flute: 'ooh', oboe: 'strings', clarinet: 'ooh', trumpet: 'strings', horn: 'ooh', viola: 'strings', contrabass: 'strings', pizz: 'guitar', tremstrings: 'strings', harp: 'guitar', timpani: 'guitar', trombone: 'strings', tuba: 'ooh', altosax: 'strings', tenorsax: 'strings', englishhorn: 'strings', bassoon: 'ooh', piccolo: 'ooh', recorder: 'ooh', glocken: 'vibes', marimba: 'vibes', xylophone: 'vibes', accordion: 'organ', mutetrumpet: 'strings' };
export const isSampled = (id) => BUNDLED.includes(id) || String(id).startsWith('sf:') || !!baseOf(id);

// Temperaments: cents deviation from equal temperament, relative to C (pitch classes C..B).
export const TEMPERAMENTS = [
  { id: 'equal', name: 'Gleichstufig', c: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { id: 'just', name: 'Rein (5-limit, auf Grundton)', c: [0, 11.7, 3.9, 15.6, -13.7, -2.0, -9.8, 2.0, 13.7, -15.6, -3.9, -11.7] },
  { id: 'pyth', name: 'Pythagoreisch', c: [0, 13.7, 3.9, -5.9, 7.8, -2.0, 11.7, 2.0, 15.6, 5.9, -3.9, 9.8] },
  { id: 'meantone', name: 'Mitteltönig (¼-Komma)', c: [0, -24.0, -6.8, 10.3, -13.7, 3.4, -20.5, -3.4, -27.4, -10.3, 6.8, -17.1] },
  { id: 'werck3', name: 'Werckmeister III', c: [0, -9.8, -7.8, -5.9, -9.8, -2.0, -11.7, -3.9, -7.8, -11.7, -3.9, -7.8] },
  { id: 'kirn3', name: 'Kirnberger III', c: [0, -9.8, -6.8, -5.9, -13.7, -2.0, -9.8, -3.4, -7.8, -10.3, -3.9, -11.7] },
  { id: 'vallotti', name: 'Vallotti', c: [0, -5.9, -3.9, -2.0, -7.8, 2.0, -7.8, -2.0, -3.9, -5.9, 0, -9.8] },
];
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

// linear up to 0.8, then rounds off smoothly towards 1 (never a hard edge)
function softClipCurve(n = 4096) {
  const c = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1, a = Math.abs(x);
    c[i] = Math.sign(x) * (a <= 0.8 ? a : 0.8 + 0.2 * Math.tanh((a - 0.8) / 0.2));
  }
  return c;
}

// stop all automation from time t on, but keep the value the curve has reached at t (a plain
// cancelScheduledValues jumps back to the last event value, e.g. the attack peak -> audible click)
function holdAt(param, t) {
  if (param.cancelAndHoldAtTime) { try { param.cancelAndHoldAtTime(t); return; } catch (e) { /* fall through */ } }
  param.cancelScheduledValues(t);
}

// how hard a key was struck changes the tone, not only the level: velocity in the middle of each recorded step
const FADES = /^(grand|piano|epiano|harpsichord|guitar|vibes|pizz|harp|timpani|glocken|marimba|xylophone)$/;
const TOUCH = { 2: 0.3, 5: 0.46, 8: 0.64, 12: 0.8, 16: 0.96 };
const SHELF = 38; // dB of brightness per unit of velocity between two recorded steps
const mem = navigator.deviceMemory || (handheld ? 4 : 8);
const STEPS = mem < 3 ? [] : isPhone || mem < 4 ? [5, 12] : PACKS;
// where the tone begins (files differ by some milliseconds of silence)
function leadOf(buf) {
  const d = buf.getChannelData(0), n = Math.min(d.length, buf.sampleRate); let pk = 0; for (let i = 0; i < n; i++) { const a = Math.abs(d[i]); if (a > pk) pk = a; }
  let i = 0; while (i < n && Math.abs(d[i]) < pk * 0.02) i++;
  return Math.max(0, i / buf.sampleRate - 0.005);
}
const DRIVE = 1.5; // level in front of the limiter
export class AudioEngine {
  constructor() {
    this.ctx = null;
    // 'fast' = lowest latency (computers), 'stable' = bigger audio buffer and lighter effects
    // (tablets / phones: no dropouts or crackling with full choir scores)
    this.perf = 'fast';
    this.instrument = 'grand';
    this.volume = 0.8;
    this.reverb = 0.18;
    this.sustain = false;
    this.voices = { user: new Map(), auto: new Map() }; // midi -> voice[]
    this.allVoices = new Set();
    this.samples = new Map(); // midi -> AudioBuffer
    this.touch = new Map(); // recorded step (TOUCH) -> Map midi -> AudioBuffer
    this.lead = new WeakMap(); // AudioBuffer -> seconds of silence in front
    this.sampleState = 'idle'; // idle | loading | ready | error
    this.onSampleProgress = null;
    this.waves = {};
    this.ksCache = new Map();
    this.a4 = 440;
    this.temperament = 'equal';
    this.temperRoot = 0; // pitch class the temperament is built on
    this.offsets = new Array(12).fill(0);
  }

  // ---------- tuning ----------
  setTuning({ a4 = this.a4, temperament = this.temperament, root = this.temperRoot } = {}) {
    this.a4 = a4;
    this.temperament = temperament;
    this.temperRoot = root;
    const t = (TEMPERAMENTS.find((x) => x.id === temperament) || TEMPERAMENTS[0]).c;
    const raw = Array.from({ length: 12 }, (_, pc) => t[(pc - root + 12) % 12]);
    const ref = raw[9]; // keep A at a4
    this.offsets = raw.map((c) => c - ref);
    this.ksCache.clear();
  }

  freq(midi) {
    return this.a4 * Math.pow(2, (midi - 69) / 12 + this.offsets[((midi % 12) + 12) % 12] / 1200);
  }

  // cents a given midi note deviates from equal temperament @ a4
  centsOffset(midi) { return this.offsets[((midi % 12) + 12) % 12]; }

  // ---------- drone / reference tone ----------
  startDrone(midis, vol = 0.5) {
    if (!this.ctx) return;
    this.stopDrone();
    const ctx = this.ctx;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.linearRampToValueAtTime(0.12 * vol, ctx.currentTime + 0.4);
    const oscs = [];
    for (const m of midis) {
      const f = this.freq(m);
      const o = ctx.createOscillator();
      o.setPeriodicWave(this.waves.organ);
      o.frequency.value = f;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1800;
      o.connect(lp).connect(g);
      o.start();
      oscs.push(o);
    }
    g.connect(this.master);
    this.drone = { g, oscs, midis };
  }

  stopDrone() {
    if (!this.drone) return;
    const { g, oscs } = this.drone;
    const t = this.ctx.currentTime;
    holdAt(g.gain, t);
    g.gain.setTargetAtTime(0, t, 0.08);
    setTimeout(() => oscs.forEach((o) => { try { o.stop(); } catch (e) { /* ignore */ } }), 600);
    this.drone = null;
  }

  // stream of everything the app plays (for audio recordings)
  outputStream() {
    if (!this.ctx) return null;
    if (!this.recDest) {
      this.recDest = this.ctx.createMediaStreamDestination();
      this.clip.connect(this.recDest);
      this.clickBus.connect(this.recDest);
    }
    return this.recDest;
  }

  async init() {
    if (this.offline) return;
    if (!this.ctx) {
      soundSession((opened) => (opened ? this.fresh() : this.wake()));
      this.open();
      this.setInstrument(this.instrument);
    }
    if (this.ctx.state !== 'running') {
      // some systems never answer (no output device, another app holds the sound): do not wait for ever
      await Promise.race([this.ctx.resume().catch(() => {}), new Promise((r) => setTimeout(r, 1200))]);
    }
  }

  open() {
    const AC = window.AudioContext || window.webkitAudioContext, stable = this.perf === 'stable';
    try { this.ctx = new AC({ latencyHint: stable ? 'balanced' : 'interactive' }); } catch (e) { this.ctx = new AC(); }
    // a call, the alarm, another app: iOS holds the sound and does not always give it back
    const c = this.ctx; c.onstatechange = () => { if (c === this.ctx && c.state === 'interrupted') setTimeout(() => { if (c === this.ctx && c.state === 'interrupted' && !document.hidden) c.resume().catch(() => {}); }, 300); };
    this.buildGraph(stable);
  }
  /** does the clock of the sound run? Waits for it for a moment, starts it if necessary */
  async wake(ms = 1500) {
    const c = this.ctx, wait = (t) => new Promise((r) => setTimeout(r, t)); if (!c) return false;
    for (const end = performance.now() + ms; ;) {
      if (c !== this.ctx) return true; if (c.state !== 'running') await Promise.race([c.resume().catch(() => {}), wait(300)]);
      const t = c.currentTime; await wait(60); if (c.state === 'running' && c.currentTime > t) return true; if (performance.now() > end) return false;
    }
  }
  /** the clock of the sound stands still although it should run: start it again, or take a new output */
  async revive() {
    if (this.offline || !this.ctx || this.reviving) return; this.reviving = true;
    try { if (!(await this.wake(500))) await this.renew(); } finally { this.reviving = false; }
  }
  /** iPhone, iPad: the microphone was opened, the old output may be silent from now on. A new one, with the same sounds; not while something plays */
  async fresh() {
    if (!navigator.audioSession || this.offline || !this.ctx) return this.wake();
    if (this.busy && this.busy()) { await Promise.race([this.ctx.suspend().catch(() => {}), new Promise((r) => setTimeout(r, 300))]); return this.wake(); }
    return this.renew();
  }
  async renew() {
    const old = this.ctx; this.stopAll(); this.autoUntil = 0; /* the new clock starts at 0 */ this.allVoices.clear(); if (this.clicks) this.clicks.clear(); if (this.chordNodes) this.chordNodes.clear(); this.recDest = null; this.noise = null;
    this.open(); old.onstatechange = null; await Promise.race([old.close().catch(() => {}), new Promise((r) => setTimeout(r, 400))]); return this.wake();
  }

  buildGraph(stable) {
    {
      const ctx = this.ctx;
      this.master = ctx.createGain();
      this.master.gain.value = this.volume;
      // a fast limiter and a soft clipper: a full choir chord (four voices + reverb) must never hit 0 dBFS, hard
      // clipping is heard as crackling. No compressor in front of it: that made loud and soft, and strong and weak
      // beats, nearly alike again (beat 1 of a chord accompaniment was only 0.7 dB above beat 2)
      this.drive = ctx.createGain();
      this.drive.gain.value = DRIVE;
      this.limiter = ctx.createDynamicsCompressor();
      this.limiter.threshold.value = -6;
      this.limiter.knee.value = 4; // a soft knee and not-too-fast attack: no gain jumps inside one bass wave
      this.limiter.ratio.value = 20;
      this.limiter.attack.value = 0.003;
      this.limiter.release.value = 0.15;
      this.trim = ctx.createGain();
      this.trim.gain.value = 0.95;
      this.clip = ctx.createWaveShaper();
      this.clip.curve = softClipCurve();
      this.clip.oversample = stable ? 'none' : '2x';
      this.bus = this.main = ctx.createGain(); // all voices go here
      this.desk = null; if (!this.offline) this.openDesk();
      this.dry = ctx.createGain();
      this.wet = ctx.createGain();
      this.convolver = ctx.createConvolver();
      this.weak = !!stable; this.convolver.buffer = this.roomBuffer();
      this.bus.connect(this.dry);
      this.bus.connect(this.convolver);
      this.convolver.connect(this.wet);
      this.dry.connect(this.master);
      this.wet.connect(this.master);
      this.master.connect(this.drive);
      this.drive.connect(this.limiter);
      this.limiter.connect(this.trim);
      this.trim.connect(this.clip);
      this.clip.connect(ctx.destination);
      this.clickBus = ctx.createGain();
      this.clickBus.gain.value = 0.6;
      this.clickBus.connect(ctx.destination);
      this.setReverb(this.reverb);
      this.buildWaves();
    }
  }

  // a second engine that renders into a file instead of the speaker, with the same sound settings
  /** one mixer for all sampled notes (js/mischer.js); until it is there, or without it, every note has nodes of its own */
  async openDesk(room = handheld ? 60e6 : 160e6) {
    const ctx = this.ctx; if (!ctx.audioWorklet || this.noDesk) return;
    try { const { Desk, place, biquad } = await import('./mischer.js'), d = await Desk.open(ctx, this.main, room); if (!d || ctx !== this.ctx) return; d.place = place; d.biquad = biquad; d.node.onprocessorerror = () => { if (this.desk === d) { this.desk = null; this.noDesk = true; } }; this.desk = d; } catch (e) { console.warn('mixer', e); }
  }
  /** a sampled note for the mixer; null: this sound is made of nodes. n: how many notes begin together */
  deskVoice(midi, vel, t, key) {
    const D = this.desk, inst = this.instrument, x = this.x || {}, sr = this.ctx.sampleRate, amp = 0.15 + 0.95 * Math.pow(vel, 1.6), parts = [], tcs = [], f = inst === 'grand' ? null : this.fonts && this.fonts.get(inst);
    const add = (b, sec, rate, o) => parts.push({ buffer: b, rate: (rate * b.sampleRate) / sr, off: Math.max(0, sec * b.sampleRate), ls: 0, le: 0, peak: 1, a: 0.003, hold: 0, sus: 1, dtc: 0, dl: 0, fl: null, ...o });
    let still = true, gain = amp;
    if (inst === 'grand') {
      if (this.sampleState !== 'ready') return null; const [step, sm, buf] = this.strokeOf(midi, vel);
      add(buf, this.lead.get(buf) || 0, this.freq(midi) / mtof(sm), { M: D.place(buf.numberOfChannels, [x.pan || null]), fl: this.touch.size ? D.biquad('highshelf', Math.min(7000, Math.max(1100, 3 * mtof(midi))), sr, 0, Math.max(-9, Math.min(7, (vel - TOUCH[step]) * SHELF))) : D.biquad('lowpass', 1200 + 16000 * vel * vel, sr, 1) }); tcs.push(midi > 88 ? 0.25 : 0.09);
    } else {
      if (!f || !f.zones) return null; still = FADES.test(inst); gain = f.gain * amp;
      for (const z of this.pickZones(f.zones, midi, vel)) {
        const [dl, at, ho, de, su, re] = z.env, b = z.buf, soft = x.leg && z.loop, fc = z.fc * (0.4 + 0.75 * vel), fall = de > 0 && su > 0;
        add(b, z.off + (soft && z.ls > 0.12 ? 0.04 : 0), (z.scale === 100 ? this.freq(midi) / mtof(z.root) : Math.pow(2, ((midi - z.root) * z.scale) / 1200)) * Math.pow(2, z.cents / 1200), {
          ls: z.loop ? z.ls * b.sampleRate : 0, le: z.loop ? Math.min(b.length, z.le * b.sampleRate) : 0, peak: Math.pow(10, z.db / 20), a: Math.max(soft ? 0.07 : 0.003, Math.min(at, 0.35)), hold: ho, sus: fall ? (su >= 96 ? 0 : Math.pow(10, -su / 20)) : 1, dtc: fall ? Math.max(0.01, de * 0.087) : 0, dl,
          M: D.place(b.numberOfChannels, [Math.abs(z.pan) > 0.02 ? z.pan * 0.8 : null, x.pan || null]), fl: fc < 15000 ? D.biquad('lowpass', Math.max(300, fc), sr, 0.3) : null });
        tcs.push(Math.max(0.03, Math.min(0.6, re * 0.087)));
      }
    }
    return D.note(key, t, gain * (x.g || 1), x.env && !still ? x.env : null, parts, tcs);
  }
  offlineCopy(seconds, sampleRate = 44100) {
    const e = new AudioEngine();
    e.offline = true;
    e.ctx = new OfflineAudioContext(2, Math.ceil(seconds * sampleRate), sampleRate);
    Object.assign(e, { instrument: this.instrument, volume: 0.8, reverb: this.reverb, room: this.room, samples: this.samples, touch: this.touch, lead: this.lead, sampleState: this.sampleState, fonts: this.fonts, kits: this.kits, drumKit: this.drumKit, a4: this.a4, temperament: this.temperament, temperRoot: this.temperRoot, offsets: this.offsets });
    e.buildGraph(false);
    return e;
  }

  get now() { return this.ctx ? this.ctx.currentTime : 0; }
  // the audio time that is coming out of the speaker right now (currentTime runs ahead by the output
  // latency – on phones and tablets often 50–250 ms). Key presses to a metronome are measured in
  // this clock: the player reacts to the click they hear, not to the one being computed.
  get heardNow() {
    const c = this.ctx;
    if (!c) return 0;
    try {
      const ts = c.getOutputTimestamp && c.getOutputTimestamp();
      if (ts && ts.contextTime > 0 && ts.performanceTime > 0) {
        const t = ts.contextTime + (performance.now() - ts.performanceTime) / 1000;
        if (t <= c.currentTime + 0.02 && t > c.currentTime - 0.6) return t;
      }
    } catch (e) { /* not supported */ }
    return c.currentTime - (c.outputLatency || 0) - (c.baseLatency || 0);
  }

  /** the room (js/raum.js); a new one begins silently, what still echoes in the old one fades out */
  setRoom(k = 'std') {
    k = roomOf(k) === roomOf('std') ? 'std' : k; if ((this.room || 'std') === k) return; this.room = k; if (!this.convolver) return;
    const ctx = this.ctx, old = this.convolver, out = this.wet, t = ctx.currentTime; this.convolver = ctx.createConvolver(); this.convolver.buffer = this.roomBuffer(); this.wet = ctx.createGain(); this.wet.connect(this.master);
    this.main.disconnect(old); out.gain.setTargetAtTime(0, t, 0.08); setTimeout(() => { old.disconnect(); out.disconnect(); }, 700); this.main.connect(this.convolver); this.convolver.connect(this.wet); this.setReverb(this.reverb);
  }
  roomBuffer() {
    const I = impulse(this.room, this.ctx.sampleRate, this.offline ? 9 : this.weak ? 2 : handheld ? 3.6 : 8); if (!I) return this.makeImpulse(this.weak ? 1.6 : 2.4);
    const b = this.ctx.createBuffer(2, I[0].length, this.ctx.sampleRate); I.forEach((d, c) => b.copyToChannel(d, c)); return b;
  }
  makeImpulse(sec) {
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * sec);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 3.2) * (i < 200 ? i / 200 : 1);
      }
    }
    return buf;
  }

  buildWaves() {
    const ctx = this.ctx;
    const mk = (amps) => {
      const real = new Float32Array(amps.length + 1);
      const imag = new Float32Array(amps.length + 1);
      amps.forEach((a, i) => { imag[i + 1] = a; });
      return ctx.createPeriodicWave(real, imag);
    };
    this.waves.piano = mk([1, 0.55, 0.32, 0.22, 0.12, 0.09, 0.05, 0.04, 0.025, 0.02, 0.012, 0.01]);
    this.waves.organ = mk([1, 0.75, 0.55, 0.45, 0, 0.32, 0, 0.25, 0, 0, 0, 0.15, 0, 0, 0, 0.1]);
    const h = [];
    for (let i = 1; i <= 24; i++) h.push((i % 2 ? 1 : 0.6) / Math.pow(i, 0.9));
    this.waves.harpsichord = mk(h);
  }

  setVolume(v) {
    this.volume = v;
    if (this.master) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02);
  }

  setReverb(r) {
    this.reverb = r;
    if (!this.dry) return;
    this.dry.gain.value = 1 - r * 0.5;
    this.wet.gain.value = r * 1.2 * roomOf(this.room).wet;
  }

  setInstrument(id) {
    this.instrument = id;
    if (!this.ctx) return;
    if (id === 'grand') this.loadSamples(); else if (isSampled(id)) this.loadFont(id);
  }

  // ---------- sampled instruments ----------
  // load a sound; resolves to true when it can be played
  loadFont(id) {
    if (!isSampled(id) || !this.ctx) return Promise.resolve(false);
    if (!this.fonts) this.fonts = new Map();
    let f = this.fonts.get(id);
    if (f && (f.zones || f.state === 'loading')) return f.ready;
    if (f && f.state === 'error' && performance.now() - f.at < 15000) return f.ready;
    f = { state: 'loading', zones: null };
    this.fonts.set(id, f);
    const say = (st) => this.onFont && this.onFont(id, st, f);
    say('loading');
    f.ready = (async () => {
      try {
        const B = baseOf(id); if (B) { await this.shaded(f, B); f.state = 'ready'; say('ready'); return true; }
        const src = await soundSource(id);
        const t = id.startsWith('sf:') ? thin(src.zones, this.perf === 'stable' ? 150 : 420) : { zones: src.zones };
        f.thinned = !!t.thinned;
        const bufs = new Map(), todo = new Map();
        t.zones.forEach((z) => todo.set(z.smp.id, z.smp));
        const q = [...todo.values()];
        if (!q.length) throw new Error('Dieser Klang enthält keine Töne.');
        await Promise.all([0, 1, 2, 3].map(async () => { while (q.length) { const s = q.shift(); bufs.set(s.id, await decodeSample(this.ctx, s, await src.bytes(s))); } }));
        f.zones = this.prepare(t.zones, bufs);
        f.gain = this.levelOf(f.zones);
        f.state = 'ready'; say('ready');
        // own fonts can be big: keep the last ones only
        const own = [...this.fonts].filter(([k, x]) => k.startsWith('sf:') && x.zones && k !== this.instrument && k !== id);
        while (own.length > 11) this.fonts.delete(own.shift()[0]);
        return true;
      } catch (e) { console.warn('sound', id, e); f.state = 'error'; f.error = (e && e.message) || String(e); f.at = performance.now(); say('error'); return false; }
    })();
    return f.ready;
  }
  // muted, stopped …: the recordings of the ordinary sound with another tone (js/spielart.js)
  async shaded(f, [base, kind]) {
    if (!(await this.loadFont(base))) throw new Error('Der Klang fehlt.'); const b = this.fonts.get(base), done = new Map();
    for (const z of b.zones) { if (done.has(z.buf)) continue; const o = z.buf, n = this.ctx.createBuffer(o.numberOfChannels, o.length, o.sampleRate); for (let c = 0; c < o.numberOfChannels; c++) n.copyToChannel(shade(o.getChannelData(c), o.sampleRate, kind), c); done.set(o, n); await new Promise((r) => setTimeout(r)); } // in small steps: nothing stands still meanwhile
    f.zones = b.zones.map((z) => ({ ...z, buf: done.get(z.buf) })); f.gain = this.levelOf(f.zones) * SHADES[kind].gain;
  }
  // all sounds a playback needs, waiting at most `ms`
  ensure(ids, ms = 6000) {
    if (ids.includes('drumkit')) { ids = ids.filter((x) => x !== 'drumkit'); const d = this.loadDrums(); if (!ids.length) return Promise.race([d, new Promise((r) => setTimeout(r, ms))]); return Promise.race([Promise.all([d, this.ensure(ids, ms)]), new Promise((r) => setTimeout(r, ms))]); }
    const todo = [...new Set(ids)].filter((id) => id && (id === 'grand' ? this.sampleState !== 'ready' : isSampled(id)));
    return Promise.race([Promise.all(todo.map((id) => (id === 'grand' ? this.loadSamples() : this.loadFont(id)))), new Promise((r) => setTimeout(r, ms))]);
  }

  // sample buffers → zones ready to play: correct the delay of MP3 decoders that do not remove it, join
  // left and right, and blend the end of each loop into its start (no click at the seam)
  prepare(zones, bufs) {
    const out = [], done = new Set(), pair = new Map();
    for (const z0 of zones) {
      const buf = bufs.get(z0.smp.id);
      const lag = z0.smp.file && buf.duration - z0.len > 0.02 ? 1105 / z0.smp.rate : 0;
      const z = { ...z0, buf, off: z0.off + lag, ls: z0.ls + lag, le: z0.le + lag };
      const over = z.le - buf.duration; if (over > 0) { z.le -= over; z.ls -= over; } // the end was lost in the file: the same length a little earlier, or the tone is out of tune
      if (z.le - z.ls < 0.0005 || z.ls < 0) z.loop = false;
      if (z.loop && !done.has(z.smp.id)) {
        done.add(z.smp.id);
        const r = buf.sampleRate, a = Math.round(z.ls * r), b = Math.round(z.le * r), n = Math.min(Math.round(0.03 * r), a, Math.floor((b - a) / 2));
        if (b - a > 0.09 * r && n > 8) for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) { const k = (i + 1) / n; d[b - n + i] = d[b - n + i] * (1 - k) + d[a - n + i] * k; } }
      }
      // long loops start and end on whole samples; short ones keep their exact length (= their pitch)
      if (z.loop && z.le - z.ls > 0.09) { z.ls = Math.round(z.ls * buf.sampleRate) / buf.sampleRate; z.le = Math.round(z.le * buf.sampleRate) / buf.sampleRate; }
      const key = JSON.stringify([z.key, z.vel, z.root, z.cents, z.ls, z.le, z.loop, z.env, z.db, z.fc, buf.length]);
      const o = Math.abs(z.pan) > 0.95 && pair.get(key);
      if (o && o.pan === -z.pan && o.buf.numberOfChannels === 1 && buf.numberOfChannels === 1) {
        const id = `${o.smp.id}+${z.smp.id}`;
        if (!bufs.has(id)) { const st = this.ctx.createBuffer(2, buf.length, buf.sampleRate), [l, r] = z.pan > 0 ? [o.buf, buf] : [buf, o.buf]; st.copyToChannel(l.getChannelData(0), 0); st.copyToChannel(r.getChannelData(0), 1); bufs.set(id, st); }
        o.buf = bufs.get(id); o.pan = 0; pair.delete(key);
        continue;
      }
      if (Math.abs(z.pan) > 0.95) pair.set(key, z);
      out.push(z);
    }
    return out;
  }
  pickZones(zones, midi, vel) {
    const v = Math.max(1, Math.min(127, Math.round(vel * 127)));
    let hit = zones.filter((z) => midi >= z.key[0] && midi <= z.key[1] && v >= z.vel[0] && v <= z.vel[1]);
    if (!hit.length) { // outside the range of the sound: its nearest key
      const far = (z) => Math.max(z.key[0] - midi, midi - z.key[1], 0) * 200 + Math.max(z.vel[0] - v, v - z.vel[1], 0);
      const d = Math.min(...zones.map(far)); hit = zones.filter((z) => far(z) === d);
    }
    return hit.slice(0, 6);
  }
  // every font has its own level: bring all to the loudness of the grand piano
  levelOf(zones) {
    const ls = [48, 55, 60, 67, 72].map((m) => {
      let e = 0;
      this.pickZones(zones, m, 0.75).forEach((z) => {
        const g = Math.pow(10, z.db / 20), r = z.buf.sampleRate, w = Math.round(0.15 * r); let best = 0;
        for (let c = 0; c < z.buf.numberOfChannels; c++) { const d = z.buf.getChannelData(c); let x = 0; for (let a = Math.round(z.off * r); a + w < d.length && a < r * 1.2; a += w) { let q = 0; for (let i = a; i < a + w; i += 2) q += d[i] * d[i]; x = Math.max(x, q / (w / 2)); } best += x / z.buf.numberOfChannels; }
        e += best * g * g * (Math.abs(z.pan) > 0.5 ? 0.5 : 1);
      });
      return Math.sqrt(e);
    }).filter((x) => x > 0).sort((a, b) => a - b);
    const mid = ls[ls.length >> 1] || 0.1;
    return Math.max(0.05, Math.min(20, 0.11 / mid));
  }
  fontVoice(f, midi, vel, t) {
    const ctx = this.ctx, now = ctx.currentTime, out = ctx.createGain(), amp = f.gain * (0.15 + 0.95 * Math.pow(vel, 1.6));
    out.gain.value = amp;
    out.connect(this.bus);
    const parts = this.pickZones(f.zones, midi, vel).map((z) => {
      const src = ctx.createBufferSource(), g = ctx.createGain(), [dl, at, ho, de, su, re] = z.env, t0 = t + dl;
      src.buffer = z.buf;
      src.playbackRate.value = (z.scale === 100 ? this.freq(midi) / mtof(z.root) : Math.pow(2, ((midi - z.root) * z.scale) / 1200)) * Math.pow(2, z.cents / 1200);
      if (z.loop) { src.loop = true; src.loopStart = z.ls; src.loopEnd = z.le; }
      const peak = Math.pow(10, z.db / 20), soft = this.x && this.x.leg && z.loop, a = Math.max(soft ? 0.07 : 0.003, Math.min(at, 0.35)); // under a slur the new tone grows out of the old one
      g.gain.setValueAtTime(0, now);
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(peak, t0 + a);
      if (de > 0 && su > 0) g.gain.setTargetAtTime(peak * (su >= 96 ? 0 : Math.pow(10, -su / 20)), t0 + a + ho, Math.max(0.01, de * 0.087));
      let n = src;
      const fc = z.fc * (0.4 + 0.75 * vel);
      if (fc < 15000) { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.3; lp.frequency.value = Math.max(300, fc); n.connect(lp); n = lp; }
      n.connect(g); n = g;
      if (Math.abs(z.pan) > 0.02 && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = z.pan * 0.8; n.connect(p); n = p; }
      n.connect(out);
      src.start(t0, z.off + (soft && z.ls > 0.12 ? 0.04 : 0));
      return { src, g, tc: Math.max(0.03, Math.min(0.6, re * 0.087)) };
    });
    return {
      start: t,
      release: (rt, fast) => {
        let end = rt;
        parts.forEach((p) => { const tc = fast ? fast / 4 : p.tc; holdAt(p.g.gain, rt); p.g.gain.setTargetAtTime(0, rt, tc); end = Math.max(end, rt + tc * 6); });
        return end;
      },
      stop: (at) => parts.forEach((p) => { try { p.src.stop(at); } catch (e) { /* ignore */ } }),
    };
  }

  // Download the grand piano samples (works before the AudioContext exists), with retries.
  prefetchSamples() {
    if (this.prefetch) return this.prefetch;
    this.raw = new Map();
    const order = [...SAMPLE_MIDIS].sort((a, b) => Math.abs(a - 62) - Math.abs(b - 62));
    let done = 0;
    this.sampleState = 'loading';
    const report = () => this.onSampleProgress && this.onSampleProgress(done, order.length, this.sampleState);
    report();
    const loadOne = async (m) => {
      for (let attempt = 0; attempt < 4; attempt++) {
        try {
          this.raw.set(m, await soundBytes(grandUrl(m)));
          break;
        } catch (e) { await new Promise((r) => setTimeout(r, 400 * (attempt + 1))); }
      }
      done++;
      report();
    };
    const queue = [...order];
    this.prefetch = Promise.all(Array.from({ length: 6 }, async () => { while (queue.length) await loadOne(queue.shift()); }));
    return this.prefetch;
  }

  async loadSamples() {
    if (this.decoding || this.sampleState === 'ready') return;
    this.decoding = true;
    await this.prefetchSamples();
    for (const [m, arr] of this.raw) {
      try {
        const buf = await this.decode(arr, handheld ? 32000 : 0);
        this.samples.set(m, buf); this.lead.set(buf, leadOf(buf));
      } catch (e) { /* skip broken file */ }
    }
    this.raw.clear();
    // only switch to samples when (nearly) all are there: one consistent timbre across the keyboard
    this.sampleState = this.samples.size >= SAMPLE_MIDIS.length * 0.6 ? 'ready' : 'error';
    if (this.sampleState === 'error') { this.samples.clear(); this.prefetch = null; this.decoding = false; }
    this.onSampleProgress && this.onSampleProgress(SAMPLE_MIDIS.length, SAMPLE_MIDIS.length, this.sampleState);
    if (this.sampleState === 'ready') setTimeout(() => this.loadTouch(), 300);
  }

  // a lower rate saves memory: the files hold nothing above it
  async decode(arr, rate) {
    if (rate) try { return await new OfflineAudioContext(2, 1, rate).decodeAudioData(arr.slice(0)); } catch (e) { /* rate not supported */ }
    const c = this.ctx, go = () => new Promise((ok, err) => { const p = this.ctx.decodeAudioData(arr.slice(0), ok, err); if (p && p.catch) p.catch(() => {}); });
    return go().catch((e) => { if (c !== this.ctx) return go(); throw e; }); // the output was made anew meanwhile
  }

  // the recordings of softer and harder strokes, after the piano can already be played
  loadTouch() {
    if (this.touching) return this.touching;
    return (this.touching = (async () => {
      for (const n of STEPS) {
        try {
          const p = await readPack(n), M = new Map();
          for (const [m, arr] of p.notes) { const b = await this.decode(arr, p.rate); this.lead.set(b, leadOf(b)); M.set(m, b); }
          this.touch.set(n, M);
        } catch (e) { /* offline and not kept: goes without this step */ }
      }
      if (this.touch.size < STEPS.length) this.touching = null; // try again next time
    })());
  }
  // the recorded step for this velocity: [step, midi of the recording, buffer]
  strokeOf(midi, vel) {
    let step = 8; for (const n of this.touch.keys()) if (Math.abs(TOUCH[n] - vel) < Math.abs(TOUCH[step] - vel)) step = n;
    const [m, buf] = this.nearestSample(midi, step === 8 ? this.samples : this.touch.get(step));
    return [step, m, buf];
  }

  nearestSample(midi, from = this.samples) {
    let best = null, bd = 999;
    for (const [m, buf] of from) {
      const d = Math.abs(m - midi);
      if (d < bd) { bd = d; best = [m, buf]; }
    }
    return best;
  }

  // ---------- public note API ----------
  noteOn(midi, vel = 0.8, channel = 'user', when = 0) {
    if (!this.ctx) return;
    const t = Math.max(when, this.ctx.currentTime);
    const map = this.voices[channel];
    // re-strike: damp previous voice of same key
    const prev = map.get(midi);
    if (prev) { prev.forEach((v) => this.releaseVoice(v, t, 0.04)); map.delete(midi); }
    const v = this.createVoice(midi, vel, t);
    if (!v) return;
    v.midi = midi;
    v.channel = channel;
    map.set(midi, [v]);
    this.allVoices.add(v);
    this.limitPolyphony();
  }

  noteOff(midi, channel = 'user', when = 0) {
    if (!this.ctx) return;
    const map = this.voices[channel];
    const vs = map.get(midi);
    if (!vs) return;
    const t = Math.max(when, this.ctx.currentTime);
    if (this.sustain && channel === 'user') {
      vs.forEach((v) => { v.sustained = true; });
      return;
    }
    vs.forEach((v) => this.releaseVoice(v, t));
    map.delete(midi);
  }

  // scheduled note with a given instrument, independent of the current sound (guitar strums, tuner)
  playNoteAs(inst, midi, vel, when, dur, x) {
    const keep = this.instrument;
    this.instrument = inst;
    try { this.playNote(midi, vel, when, dur, x); } finally { this.instrument = keep; }
  }

  // scheduled note with fixed duration (score playback / recordings)
  // x: { g: loudness on top of the touch, env: [[seconds, factor], ...] swelling, pan: -1 left … 1 right, leg: tied softly to the note before }
  playNote(midi, vel, when, dur, x = null) {
    if (!this.ctx) return;
    const t = Math.max(when, this.ctx.currentTime);
    this.x = x;
    let v; try { v = this.createVoice(midi, vel, t); } finally { this.x = null; }
    if (!v) return;
    v.channel = 'auto';
    this.autoUntil = Math.max(this.autoUntil || 0, t + Math.max(0.05, dur) + 0.3);
    this.allVoices.add(v);
    if (!(this.hold && this.hold(t, dur, (at) => { if (this.allVoices.has(v)) this.releaseVoice(v, Math.max(at, this.ctx.currentTime)); }))) this.releaseVoice(v, t + Math.max(0.05, dur)); // hold: conducting, the end is not known yet
    this.limitPolyphony();
  }

  setSustain(on) {
    this.sustain = on;
    if (!on && this.ctx) {
      const map = this.voices.user;
      for (const [m, vs] of [...map]) {
        if (vs.every((v) => v.sustained)) {
          vs.forEach((v) => this.releaseVoice(v, this.ctx.currentTime));
          map.delete(m);
        }
      }
    }
  }

  stopAll(channel) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (const c of [...(this.clicks || [])]) {
      if (channel ? c.channel !== channel : c.channel === 'metro') continue;
      this.clicks.delete(c);
      try { c.g.disconnect(); c.o.stop(); } catch (e) { /* already over */ }
    }
    for (const v of [...this.allVoices]) {
      if (!channel || v.channel === channel) this.releaseVoice(v, t, 0.05);
    }
    if (!channel || channel === 'user') this.voices.user.clear();
    if (!channel || channel === 'auto') this.voices.auto.clear();
  }

  limitPolyphony() {
    if (this.offline) return;
    const max = this.desk ? 128 : this.perf === 'stable' ? 48 : 96;
    if (this.allVoices.size <= max) return;
    const now = this.ctx.currentTime;
    // free fading tails first (already released), then the oldest still sounding notes –
    // never notes that are scheduled for later, and never held notes before tails
    const tails = [], live = [];
    for (const v of this.allVoices) {
      if (v.releasedAt != null && v.releasedAt <= now) tails.push(v);
      else if (v.start <= now) live.push(v);
    }
    let over = this.allVoices.size - max;
    tails.sort((a, b) => a.releasedAt - b.releasedAt);
    for (const v of tails) {
      if (over <= 0) return;
      const end = v.release(now, 0.02);
      clearTimeout(v.cleanup);
      this.allVoices.delete(v);
      setTimeout(() => { try { v.stop(); } catch (e) { /* ignore */ } }, Math.max(0, (end - now) * 1000) + 60);
      over--;
    }
    // playing along: the notes the player holds on the keys are freed last, playback notes first
    live.sort((a, b) => (a.channel === 'user') - (b.channel === 'user') || a.start - b.start);
    for (let i = 0; i < live.length && over > 0; i++, over--) this.releaseVoice(live[i], now, 0.03);
  }

  releaseVoice(v, t, fast) {
    if (v.releasedAt != null && v.releasedAt <= t) return;
    if (v.start > t + 0.002) {
      // not sounding yet (scheduled ahead): cancel it silently
      clearTimeout(v.cleanup);
      try { v.stop(); } catch (e) { /* ignore */ }
      this.allVoices.delete(v);
      v.releasedAt = t;
      return;
    }
    v.releasedAt = t;
    const end = v.release(t, fast);
    if (this.offline) {
      try { v.stop(end + 0.05); } catch (e) { /* ignore */ }
      if (v.outNode) (this.offVoices || (this.offVoices = [])).push({ end: end + 0.1, node: v.outNode });
      return;
    }
    const ms = Math.max(0, (end - this.ctx.currentTime) * 1000) + 100;
    clearTimeout(v.cleanup);
    v.cleanup = setTimeout(() => {
      try { v.stop(); } catch (e) { /* ignore */ }
      this.allVoices.delete(v);
    }, ms);
  }

  // channel 'auto': clicks of a running playback (count-in, metronome) – stopAll('auto') silences them
  /** clicks that are planned but not heard yet */
  stopClicks(channel) { for (const c of [...(this.clicks || [])]) if (c.channel === channel) { this.clicks.delete(c); try { c.g.disconnect(); c.o.stop(); } catch (e) { /* over */ } } }
  click(when, accent, vol = 1, channel = null, kind = '') {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const [type, hi, lo, len] = { wood: ['triangle', 1050, 720, 0.045], soft: ['sine', 880, 587, 0.11], high: ['square', 3136, 2349, 0.03] }[kind] || ['square', 1760, 1175, 0.05];
    o.type = type;
    o.frequency.value = accent ? hi : lo;
    if (kind) vol *= { wood: 2, soft: 2, high: 0.8 }[kind] || 1; vol = Math.max(0.001, vol);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime((accent ? 0.5 : 0.3) * vol, when + 0.001);
    g.gain.exponentialRampToValueAtTime(0.0001, when + len);
    o.connect(g).connect(this.clickBus);
    o.start(when);
    o.stop(when + len + 0.01);
    if (channel) {
      const c = { o, g, channel };
      (this.clicks || (this.clicks = new Set())).add(c);
      o.onended = () => this.clicks.delete(c);
    }
  }

  // ---------- voice factories ----------
  // notes that start together share a gain stage that is lowered with the number of notes, so a
  // full chord does not pile up and drive the limiter into distortion (crackling)
  createVoice(midi, vel, t) {
    if (!this.chordNodes) this.chordNodes = new Map();
    const now = this.ctx.currentTime;
    for (const [k, c] of this.chordNodes) {
      if (c.t < now - 0.05 && k !== Math.round(t * 80)) {
        this.chordNodes.delete(k);
        if (c.live <= 0) { try { c.node.disconnect(); } catch (e) { /* ignore */ } }
      }
    }
    const key = Math.round(t * 80); // notes within ~12 ms belong together
    if (this.desk && this.bus === this.main && (this.instrument === 'grand' || isSampled(this.instrument))) {
      const G = this.desk.groups; let c = G.get(key); const v = this.deskVoice(midi, vel, t, key);
      if (v) { if (!c) { G.set(key, c = { n: 0 }); if (G.size > 64) for (const k of G.keys()) { if (k < Math.round(now * 80) - 80) G.delete(k); } } c.n++; this.desk.group(key, Math.pow(c.n, -0.35), t <= now + 0.003); return v; }
    }
    if (this.offline) return this.offlineVoice(midi, vel, t, key);
    let c = this.chordNodes.get(key);
    if (!c) { c = { t, n: 0, live: 0, node: this.ctx.createGain() }; c.node.connect(this.bus); this.chordNodes.set(key, c); }
    c.n++;
    const g = Math.pow(c.n, -0.35);
    if (t > now + 0.003) c.node.gain.setValueAtTime(g, Math.max(now, c.t - 0.002));
    else { holdAt(c.node.gain, now); c.node.gain.setTargetAtTime(g, now, 0.012); }
    const keep = this.bus;
    this.bus = c.node;
    let v;
    try { v = this.createVoiceRaw(midi, vel, t); } finally { this.bus = keep; }
    if (v) {
      c.live++;
      const stop = v.stop;
      let done = false;
      v.stop = () => {
        try { stop(); } finally {
          if (!done) { done = true; if (--c.live <= 0 && !this.chordNodes.has(key)) setTimeout(() => { try { c.node.disconnect(); } catch (e) { /* ignore */ } }, 50); }
        }
      };
    }
    return v;
  }

  // rendering to a file: the number of notes per chord and channel is known beforehand (chordCount)
  offlineVoice(midi, vel, t, key) {
    const g = this.ctx.createGain(), keep = this.bus;
    g.gain.value = Math.pow((this.chordCount && this.chordCount.get(key)) || 1, -0.35);
    g.connect(this.out || this.bus);
    this.bus = g;
    try { const v = this.createVoiceRaw(midi, vel, t); if (v) v.outNode = g; return v; } finally { this.bus = keep; }
  }
  // finished voices leave the graph – otherwise a long piece gets slower and slower
  offlineSweep(t) {
    this.offVoices = (this.offVoices || []).filter((x) => { if (x.end > t) return true; x.node.disconnect(); return false; });
  }

  createVoiceRaw(midi, vel, t) {
    if (this.x && this.x.pan) { // from its place in the room
      const x = this.x, keep = this.bus, p = this.ctx.createStereoPanner(); p.pan.value = x.pan; p.connect(keep); this.x = { ...x, pan: 0 }; this.bus = p;
      try { return this.createVoiceRaw(midi, vel, t); } finally { this.bus = keep; this.x = x; }
    }
    const x = this.x, inst = this.instrument, still = FADES.test(inst); // sounds that die away by themselves cannot swell
    if (!x || (Math.abs(x.g - 1) < 0.01 && (!x.env || still))) return this.voiceOf(midi, vel, t);
    const g = this.ctx.createGain(), keep = this.bus; g.connect(keep);
    g.gain.value = x.g;
    if (x.env && !still) {
      g.gain.setValueAtTime(x.g * x.env[0][1], t);
      for (const [dt, f] of x.env) if (dt > 0) g.gain.linearRampToValueAtTime(x.g * f, t + dt);
    }
    this.bus = g; try { return this.voiceOf(midi, vel, t); } finally { this.bus = keep; }
  }
  voiceOf(midi, vel, t) {
    const inst = this.instrument;
    if (inst === 'grand') {
      if (this.sampleState === 'ready') return this.sampleVoice(midi, vel, t, this.strokeOf(midi, vel));
      return this.synthPiano(midi, vel, t);
    }
    const f = this.fonts && this.fonts.get(inst);
    if (f && f.zones) return this.fontVoice(f, midi, vel, t);
    if (isSampled(inst) && !this.offline) this.loadFont(inst);
    const own = (baseOf(inst) || [inst])[0]; if (own !== inst && this.fonts && this.fonts.get(own) && this.fonts.get(own).zones) return this.fontVoice(this.fonts.get(own), midi, vel, t); // the ordinary sound until the other one is there
    switch (STANDIN[own] || own) {
      case 'piano': return this.synthPiano(midi, vel, t);
      case 'epiano': return this.epiano(midi, vel, t);
      case 'organ': return this.organ(midi, vel, t);
      case 'harpsichord': return this.harpsichord(midi, vel, t);
      case 'strings': return this.strings(midi, vel, t);
      case 'guitar': return this.guitar(midi, vel, t);
      case 'vibes': return this.vibes(midi, vel, t);
      case 'synth': return this.synthLead(midi, vel, t);
      case 'choir': return this.choir(midi, vel, t, [[800, 1, 80], [1150, 0.5, 90], [2900, 0.25, 120]]);
      case 'ooh': return this.choir(midi, vel, t, [[350, 1, 60], [600, 0.35, 70], [2400, 0.08, 100]]);
      default: return this.synthPiano(midi, vel, t);
    }
  }

  sampleVoice(midi, vel, t, [step, sm, buf]) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = this.freq(midi) / mtof(sm);
    const f = ctx.createBiquadFilter();
    if (this.touch.size) { // the recording has the tone of its stroke; a little brighter or darker towards the next one
      f.type = 'highshelf'; f.frequency.value = Math.min(7000, Math.max(1100, 3 * mtof(midi)));
      f.gain.value = Math.max(-9, Math.min(7, (vel - TOUCH[step]) * SHELF));
    } else { f.type = 'lowpass'; f.frequency.value = 1200 + 16000 * vel * vel; }
    const g = ctx.createGain();
    const amp = 0.15 + 0.95 * Math.pow(vel, 1.6);
    g.gain.setValueAtTime(0, ctx.currentTime);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.003);
    src.connect(f).connect(g).connect(this.bus);
    src.start(t, this.lead.get(buf) || 0);
    return {
      start: t,
      release: (rt, fast) => {
        const tc = fast ? fast / 4 : (midi > 88 ? 0.25 : 0.09);
        holdAt(g.gain, rt);
        g.gain.setTargetAtTime(0, rt, tc);
        return rt + tc * 6;
      },
      stop: (at) => src.stop(at),
    };
  }

  envVoice(nodes, g, t, { attack = 0.005, peak = 0.5, decay = 1, sustain = 0, rel = 0.2 }) {
    g.gain.setValueAtTime(0, this.ctx.currentTime);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    if (sustain > 0) g.gain.setTargetAtTime(peak * sustain, t + attack, decay);
    else g.gain.setTargetAtTime(0.0001, t + attack, decay);
    return {
      start: t,
      release: (rt, fast) => {
        const tc = fast ? fast / 4 : rel;
        holdAt(g.gain, rt);
        g.gain.setTargetAtTime(0, rt, tc);
        return rt + tc * 6;
      },
      stop: (at) => nodes.forEach((n) => { try { n.stop(at); } catch (e) { /* ignore */ } }),
    };
  }

  synthPiano(midi, vel, t) {
    const ctx = this.ctx;
    const f0 = this.freq(midi);
    const g = ctx.createGain();
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    const bright = 800 + vel * 5000 + f0 * 2;
    filt.frequency.setValueAtTime(bright, t);
    filt.frequency.setTargetAtTime(Math.max(400, f0 * 2), t, 0.6);
    const oscs = [-4, 4].map((det) => {
      const o = ctx.createOscillator();
      o.setPeriodicWave(this.waves.piano);
      o.frequency.value = f0;
      o.detune.value = det;
      o.connect(filt);
      o.start(t);
      return o;
    });
    filt.connect(g).connect(this.bus);
    const decay = 1.6 * Math.pow(2, (60 - midi) / 20);
    return this.envVoice(oscs, g, t, { attack: 0.003, peak: 0.12 + 0.3 * vel, decay, rel: 0.12 });
  }

  epiano(midi, vel, t) {
    const ctx = this.ctx;
    const f0 = this.freq(midi);
    const car = ctx.createOscillator();
    car.frequency.value = f0;
    const mod = ctx.createOscillator();
    mod.frequency.value = f0;
    const modG = ctx.createGain();
    modG.gain.setValueAtTime(f0 * (0.6 + vel * 2.2), t);
    modG.gain.setTargetAtTime(f0 * 0.15, t, 0.25);
    mod.connect(modG).connect(car.frequency);
    const tine = ctx.createOscillator();
    tine.frequency.value = f0 * 14;
    const tineG = ctx.createGain();
    tineG.gain.setValueAtTime(f0 * 1.5 * vel, t);
    tineG.gain.setTargetAtTime(0, t, 0.02);
    tine.connect(tineG).connect(car.frequency);
    const g = ctx.createGain();
    car.connect(g).connect(this.bus);
    [car, mod, tine].forEach((o) => o.start(t));
    return this.envVoice([car, mod, tine], g, t, { attack: 0.002, peak: 0.12 + 0.3 * vel, decay: 1.8 * Math.pow(2, (60 - midi) / 30), rel: 0.15 });
  }

  organ(midi, vel, t) {
    const ctx = this.ctx;
    const f0 = this.freq(midi);
    const o = ctx.createOscillator();
    o.setPeriodicWave(this.waves.organ);
    o.frequency.value = f0;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 6.2;
    const lfoG = ctx.createGain();
    lfoG.gain.value = 6;
    lfo.connect(lfoG).connect(o.detune);
    const g = ctx.createGain();
    o.connect(g).connect(this.bus);
    o.start(t); lfo.start(t);
    return this.envVoice([o, lfo], g, t, { attack: 0.012, peak: 0.16, decay: 10, sustain: 1, rel: 0.05 });
  }

  harpsichord(midi, vel, t) {
    const ctx = this.ctx;
    const f0 = this.freq(midi);
    const o = ctx.createOscillator();
    o.setPeriodicWave(this.waves.harpsichord);
    o.frequency.value = f0;
    const o2 = ctx.createOscillator();
    o2.setPeriodicWave(this.waves.harpsichord);
    o2.frequency.value = f0 * 2;
    o2.detune.value = 3;
    const g2 = ctx.createGain();
    g2.gain.value = 0.35;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 180;
    const g = ctx.createGain();
    o.connect(hp); o2.connect(g2).connect(hp);
    hp.connect(g).connect(this.bus);
    o.start(t); o2.start(t);
    return this.envVoice([o, o2], g, t, { attack: 0.001, peak: 0.2, decay: 0.9 * Math.pow(2, (60 - midi) / 24), rel: 0.06 });
  }

  strings(midi, vel, t) {
    const ctx = this.ctx;
    const f0 = this.freq(midi);
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = Math.min(9000, 1200 + f0 * 3);
    filt.Q.value = 0.7;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 5.2;
    const lfoG = ctx.createGain();
    lfoG.gain.setValueAtTime(0, t);
    lfoG.gain.linearRampToValueAtTime(9, t + 0.6);
    lfo.connect(lfoG);
    const oscs = [-7, 0, 7].map((det) => {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f0;
      o.detune.value = det;
      lfoG.connect(o.detune);
      o.connect(filt);
      o.start(t);
      return o;
    });
    lfo.start(t);
    const g = ctx.createGain();
    filt.connect(g).connect(this.bus);
    return this.envVoice([...oscs, lfo], g, t, { attack: 0.18, peak: 0.05 + 0.06 * vel, decay: 4, sustain: 0.85, rel: 0.35 });
  }

  synthLead(midi, vel, t) {
    const ctx = this.ctx;
    const f0 = this.freq(midi);
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.Q.value = 6;
    filt.frequency.setValueAtTime(400 + 5000 * vel, t);
    filt.frequency.setTargetAtTime(700 + f0, t, 0.25);
    const o1 = ctx.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = f0; o1.detune.value = -8;
    const o2 = ctx.createOscillator(); o2.type = 'square'; o2.frequency.value = f0; o2.detune.value = 8;
    o1.connect(filt); o2.connect(filt);
    const g = ctx.createGain();
    filt.connect(g).connect(this.bus);
    o1.start(t); o2.start(t);
    return this.envVoice([o1, o2], g, t, { attack: 0.01, peak: 0.07 + 0.05 * vel, decay: 0.5, sustain: 0.6, rel: 0.2 });
  }

  choir(midi, vel, t, formants) {
    const ctx = this.ctx;
    const f0 = this.freq(midi);
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 5 + Math.random();
    const lfoG = ctx.createGain();
    lfoG.gain.setValueAtTime(0, t);
    lfoG.gain.linearRampToValueAtTime(14, t + 0.5);
    lfo.connect(lfoG);
    const sum = ctx.createGain();
    const oscs = [-9, 0, 9].map((det) => {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f0;
      o.detune.value = det;
      lfoG.connect(o.detune);
      for (const [freq, amp, bw] of formants) {
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = freq;
        bp.Q.value = freq / bw;
        const g = ctx.createGain();
        g.gain.value = amp;
        o.connect(bp).connect(g).connect(sum);
      }
      o.start(t);
      return o;
    });
    lfo.start(t);
    const g = ctx.createGain();
    sum.connect(g).connect(this.bus);
    return this.envVoice([...oscs, lfo], g, t, { attack: 0.12, peak: 0.25 + 0.2 * vel, decay: 3, sustain: 0.9, rel: 0.25 });
  }

  vibes(midi, vel, t) {
    const ctx = this.ctx;
    const f0 = this.freq(midi);
    const o = ctx.createOscillator(); o.frequency.value = f0;
    const o4 = ctx.createOscillator(); o4.frequency.value = f0 * 4;
    const g4 = ctx.createGain();
    g4.gain.setValueAtTime(0.3 * vel, t);
    g4.gain.setTargetAtTime(0, t, 0.15);
    const trem = ctx.createGain();
    trem.gain.value = 1;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 5;
    const lfoG = ctx.createGain(); lfoG.gain.value = 0.25;
    lfo.connect(lfoG).connect(trem.gain);
    o.connect(trem); o4.connect(g4).connect(trem);
    const g = ctx.createGain();
    trem.connect(g).connect(this.bus);
    [o, o4, lfo].forEach((x) => x.start(t));
    return this.envVoice([o, o4, lfo], g, t, { attack: 0.002, peak: 0.12 + 0.3 * vel, decay: 2.2, rel: 0.5 });
  }

  guitar(midi, vel, t) {
    const ctx = this.ctx;
    const key = midi;
    let buf = this.ksCache.get(key);
    if (!buf) {
      const sr = ctx.sampleRate;
      const len = Math.floor(sr * 3);
      buf = ctx.createBuffer(1, len, sr);
      const d = buf.getChannelData(0);
      const period = sr / this.freq(midi);
      const N = Math.max(2, Math.round(period));
      const ring = new Float32Array(N);
      let last = 0;
      for (let i = 0; i < N; i++) { const r = Math.random() * 2 - 1; last = last * 0.5 + r * 0.5; ring[i] = last; }
      const damp = 0.996 - Math.max(0, midi - 60) * 0.0004;
      let idx = 0;
      for (let i = 0; i < len; i++) {
        const nxt = (idx + 1) % N;
        const v = ring[idx];
        ring[idx] = damp * 0.5 * (ring[idx] + ring[nxt]);
        d[i] = v;
        idx = nxt;
      }
      this.ksCache.set(key, buf);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 1500 + 6000 * vel;
    const g = ctx.createGain();
    g.gain.value = 0.25 + 0.5 * vel;
    src.connect(f).connect(g).connect(this.bus);
    src.start(t);
    return {
      start: t,
      release: (rt, fast) => {
        const tc = fast ? fast / 4 : 0.12;
        holdAt(g.gain, rt);
        g.gain.setTargetAtTime(0, rt, tc);
        return rt + tc * 6;
      },
      stop: (at) => src.stop(at),
    };
  }

  // ---------- percussion (General MIDI drum numbers) ----------
  // recorded drums (sounds/drums*.snd), chosen with `drumKit`; until they are there, and for 'synth', they are computed
  loadDrums(id = this.drumKit || 'drums') {
    if (!this.ctx || id === 'synth') return Promise.resolve(false);
    if (!this.kits) this.kits = new Map();
    let k = this.kits.get(id); if (k && !(k.bad && performance.now() - k.bad > 15000)) return k.ready;
    k = { m: null }; this.kits.set(id, k);
    k.ready = (async () => {
      try {
        const src = await soundSource(id), bufs = new Map(), q = [...new Map(src.zones.map((z) => [z.smp.id, { ...z.smp, file: 1 }])).values()];
        await Promise.all([0, 1, 2].map(async () => { while (q.length) { const s = q.shift(), b = await decodeSample(this.ctx, s, await src.bytes(s)), d = b.getChannelData(0); let p = 0; for (let i = 0; i < d.length; i++) p = Math.max(p, Math.abs(d[i])); let a = 0; const end = Math.min(d.length, b.sampleRate * 0.09); while (a < end && Math.abs(d[a]) < p * 0.02) a++; bufs.set(s.id, { b, off: a < end ? Math.max(0, a / b.sampleRate - 0.0008) : 0, p }); } }));
        const m = new Map(); src.zones.forEach((z) => { for (let i = z.key[0]; i <= z.key[1]; i++) (m.get(i) || m.set(i, []).get(i)).push({ ...z, ...bufs.get(z.smp.id) }); }); k.m = m; return true;
      } catch (e) { console.warn('drums', e); k.bad = performance.now(); return false; }
    })();
    return k.ready;
  }
  sampleDrum(k, m, vel, t, out) {
    const near = { 35: 36, 40: 38, 41: 43, 45: 47, 48: 50, 59: 51, 62: 63, 64: 63, 69: 70, 82: 70 }, l = k.m.get(m) || k.m.get(near[m]); if (!l) return false;
    const v = Math.max(1, Math.min(127, Math.round(vel * 127))), z = l.filter((x) => x.vel[0] <= v && x.vel[1] >= v), ctx = this.ctx;
    // a closed hi-hat ends the open one
    if (!this.choke) this.choke = []; if (m === 42 || m === 44 || m === 46) { for (const c of this.choke) if (c.t < t) { try { c.g.gain.cancelScheduledValues(t); c.g.gain.setTargetAtTime(0, t, 0.012); } catch (e) { /* over */ } } this.choke = []; }
    for (const x of z.length ? z : l.slice(0, 1)) {
      const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = x.b; s.playbackRate.value = Math.pow(2, ((m - x.root) * x.scale + (x.cents || 0)) / 1200);
      g.gain.value = Math.pow(10, x.db / 20) * Math.pow(Math.min(1, vel), 1.5) * 0.85 * (m === 42 || m === 44 ? 0.75 : x.db < -5 && m >= 49 && m <= 57 ? 1.6 : 1); let n = s;
      if (x.fc < 19000) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.min(18000, x.fc * (0.75 + vel)); f.Q.value = 0.3; n.connect(f); n = f; }
      n.connect(g).connect(out); s.start(t, x.off);
      const voice = { start: t, channel: 'auto', release: (q, fast) => { g.gain.setTargetAtTime(0, q, fast ? fast / 4 : 0.03); return q + 0.2; }, stop: (q) => s.stop(q) };
      if (m === 46) this.choke.push({ g, t }); this.allVoices.add(voice); s.onended = () => this.allVoices.delete(voice);
    }
    return true;
  }
  playDrum(m, vel, when) {
    if (!this.ctx) return;
    const kit = this.drumKit || 'drums'; if (kit !== 'synth') { const k = this.kits && this.kits.get(kit); if (k && k.m) { if (this.sampleDrum(k, m, vel, Math.max(when, this.ctx.currentTime), this.out || this.bus)) return; } else this.loadDrums(); }
    const ctx = this.ctx, t = Math.max(when, ctx.currentTime), out = this.out || this.bus;
    if (!this.noise) {
      this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const nodes = [];
    const env = (peak, dec, at = t) => { const g = ctx.createGain(); g.gain.setValueAtTime(0, ctx.currentTime); g.gain.setValueAtTime(Math.max(0.0002, peak * vel), at); g.gain.exponentialRampToValueAtTime(0.0001, at + dec); g.connect(out); return g; };
    const noise = (type, freq, q, peak, dec, at = t) => {
      const n = ctx.createBufferSource(); n.buffer = this.noise; n.loop = true;
      const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      n.connect(f).connect(env(peak, dec, at)); n.start(at, (m * 0.07) % 0.9); n.stop(at + dec + 0.02); nodes.push(n);
    };
    const tone = (f0, f1, peak, dec, type = 'sine', glide = 0.06) => {
      const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + glide);
      o.connect(env(peak, dec)); o.start(t); o.stop(t + dec + 0.02); nodes.push(o);
    };
    const metal = (peak, dec, hp) => {
      const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; f.connect(env(peak, dec));
      [2, 3, 4.16, 5.43, 6.79, 8.21].forEach((r) => { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = 40 * r * 1.6; o.connect(f); o.start(t); o.stop(t + dec + 0.02); nodes.push(o); });
    };
    if (m === 35 || m === 36) { tone(150, 48, 1.1, 0.34); noise('lowpass', 900, 0.5, 0.25, 0.02); } else if (m === 38 || m === 40) { tone(230, 170, 0.45, 0.13, 'triangle'); noise('highpass', 1400, 0.5, 0.6, 0.19); } else if (m === 37) { tone(1700, 900, 0.4, 0.035, 'square', 0.02); noise('bandpass', 2400, 2, 0.4, 0.04); } else if (m === 39) { [0, 0.011, 0.023].forEach((d) => noise('bandpass', 1300, 1.2, 0.6, d === 0.023 ? 0.16 : 0.012, t + d)); } else if (m === 42 || m === 44) { metal(0.12, 0.05, 7500); noise('highpass', 8000, 0.7, 0.28, 0.05); } else if (m === 46) { metal(0.12, 0.38, 7000); noise('highpass', 7500, 0.7, 0.28, 0.42); } else if ([49, 52, 55, 57].includes(m)) { metal(0.12, 1.3, 4500); noise('highpass', 4000, 0.5, 0.5, 1.5); } else if (m === 51 || m === 59) { metal(0.1, 0.7, 6000); tone(5200, 5100, 0.07, 0.5, 'triangle'); } else if (m === 53) { tone(1250, 1240, 0.22, 0.7, 'triangle'); metal(0.05, 0.5, 6000); } else if (m === 56) { tone(560, 555, 0.25, 0.25, 'square'); tone(845, 840, 0.2, 0.22, 'square'); } else if (m === 54) { metal(0.12, 0.14, 8000); noise('highpass', 9000, 0.7, 0.3, 0.16); } else if (m === 81 || m === 80) { tone(4200, 4190, 0.18, m === 81 ? 1.3 : 0.1); tone(6350, 6340, 0.1, m === 81 ? 1 : 0.08); } else if (m >= 41 && m <= 50) { const f = 70 + (m - 41) * 17; tone(f * 1.7, f, 0.9, 0.38, 'sine', 0.09); noise('lowpass', 1500, 0.5, 0.15, 0.03); } else if (m >= 60 && m <= 68) { const f = 200 + (68 - m) * 35; tone(f * 1.25, f, 0.7, 0.2, 'sine', 0.03); } else noise('bandpass', 3000, 1, 0.4, 0.08);
  }
}
