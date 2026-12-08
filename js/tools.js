// Recorder (with MIDI export), metronome, Web MIDI input, IndexedDB library.

// ---------------- Recorder ----------------
export class Recorder {
  constructor() { this.recording = false; this.events = []; this.t0 = 0; }
  start() { this.recording = true; this.events = []; this.t0 = performance.now(); }
  stop() {
    this.recording = false;
    // close hanging notes
    const open = new Map();
    for (const e of this.events) { if (e.on) open.set(e.midi, e); else open.delete(e.midi); }
    const end = (performance.now() - this.t0) / 1000;
    for (const m of open.keys()) this.events.push({ t: end, midi: m, on: false, vel: 0 });
    return { events: this.events, duration: end, created: Date.now() };
  }
  note(midi, vel, on) {
    if (!this.recording) return;
    this.events.push({ t: (performance.now() - this.t0) / 1000, midi, vel, on });
  }
  pedal(on) { if (this.recording) this.events.push({ t: (performance.now() - this.t0) / 1000, pedal: on }); }
}

export function recordingToMidi(rec) {
  const tpq = 480, bpm = 120;
  const tps = (tpq * bpm) / 60;
  const ev = [];
  for (const e of rec.events) {
    const tick = Math.round(e.t * tps);
    if (e.pedal != null) ev.push([tick, [0xb0, 64, e.pedal ? 127 : 0]]);
    else ev.push([tick, [e.on ? 0x90 : 0x80, e.midi, e.on ? Math.max(1, Math.round(e.vel * 127)) : 0]]);
  }
  ev.sort((a, b) => a[0] - b[0]);
  const bytes = [];
  const vlq = (n) => {
    const out = [n & 0x7f];
    while ((n >>= 7)) out.unshift((n & 0x7f) | 0x80);
    bytes.push(...out);
  };
  // tempo
  bytes.push(0, 0xff, 0x51, 3, 0x07, 0xa1, 0x20);
  bytes.push(0, 0xc0, 0);
  let last = 0;
  for (const [tick, data] of ev) { vlq(tick - last); last = tick; bytes.push(...data); }
  bytes.push(0, 0xff, 0x2f, 0);
  const head = [0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, (tpq >> 8) & 0xff, tpq & 0xff];
  const len = bytes.length;
  const trk = [0x4d, 0x54, 0x72, 0x6b, (len >>> 24) & 0xff, (len >>> 16) & 0xff, (len >>> 8) & 0xff, len & 0xff];
  return new Uint8Array([...head, ...trk, ...bytes]);
}

// ---------------- Metronome ----------------
// accents: per beat 2 = accent, 1 = normal, 0 = silent. Subdivision clicks are quieter.
export class Metronome {
  constructor(engine, onBeat) {
    this.engine = engine;
    this.onBeat = onBeat; // (beatIndex, barCount, bpm)
    this.bpm = 90;
    this.beats = 4;
    this.subdiv = 1;
    this.accents = [2, 1, 1, 1];
    this.running = false;
    this.taps = [];
    this.trainer = { on: false, step: 2, every: 4, target: 140 };
    this.gap = { on: false, play: 2, mute: 2 };
  }
  setBeats(n) {
    this.beats = n;
    const old = this.accents;
    this.accents = Array.from({ length: n }, (_, i) => (old[i] != null ? old[i] : i === 0 ? 2 : 1));
  }
  async start() {
    this.running = true;
    await this.engine.init();
    if (!this.running) return;
    this.tickIdx = 0;
    this.bar = 0;
    this.startBpm = this.bpm;
    this.next = this.engine.now + 0.1;
    this.timer = setInterval(() => this.tick(), 25);
  }
  stop() { this.running = false; clearInterval(this.timer); if (this.trainer.on) this.bpm = this.startBpm; }
  tick() {
    const now = this.engine.now;
    while (this.next < now + 0.12) {
      const per = this.beats * this.subdiv;
      const pos = this.tickIdx % per;
      const beat = Math.floor(pos / this.subdiv);
      const sub = pos % this.subdiv;
      if (pos === 0 && this.tickIdx > 0) {
        this.bar++;
        if (this.trainer.on && this.bar % this.trainer.every === 0) {
          const dir = Math.sign(this.trainer.target - this.bpm);
          this.bpm = dir > 0 ? Math.min(this.trainer.target, this.bpm + this.trainer.step) : Math.max(this.trainer.target, this.bpm - this.trainer.step);
        }
      }
      const muted = this.gap.on && (this.bar % (this.gap.play + this.gap.mute)) >= this.gap.play;
      const acc = this.accents[beat] ?? 1;
      if (!muted && acc > 0) {
        if (sub === 0) this.engine.click(this.next, acc === 2 && this.beats > 1);
        else this.engine.click(this.next, false, 0.35);
      }
      if (sub === 0) {
        const b = beat, bar = this.bar, bpm = this.bpm;
        setTimeout(() => this.onBeat && this.onBeat(b, bar, bpm, muted), Math.max(0, (this.next - now) * 1000));
      }
      this.next += 60 / this.bpm / this.subdiv;
      this.tickIdx++;
    }
  }
  tap() {
    const t = performance.now();
    this.taps = this.taps.filter((x) => t - x < 2500);
    this.taps.push(t);
    if (this.taps.length >= 2) {
      const d = (this.taps[this.taps.length - 1] - this.taps[0]) / (this.taps.length - 1);
      this.bpm = Math.max(20, Math.min(300, Math.round(60000 / d)));
    }
    return this.bpm;
  }
}

// ---------------- Audio recorder (microphone + app sound) ----------------
export class AudioRecorder {
  constructor(engine) { this.engine = engine; this.rec = null; }
  get recording() { return !!this.rec; }
  async start({ withApp = true } = {}) {
    await this.engine.init();
    const ctx = this.engine.ctx;
    const mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    const mixDest = ctx.createMediaStreamDestination();
    const micSrc = ctx.createMediaStreamSource(mic);
    micSrc.connect(mixDest);
    let appSrc = null;
    if (withApp) {
      const out = this.engine.outputStream();
      appSrc = ctx.createMediaStreamSource(out.stream);
      appSrc.connect(mixDest);
    }
    const mime = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/ogg'].find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || '';
    const mr = new MediaRecorder(mixDest.stream, mime ? { mimeType: mime } : undefined);
    const chunks = [];
    mr.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    this.rec = { mr, mic, micSrc, appSrc, chunks, t0: performance.now(), mime: mr.mimeType || mime };
    mr.start(500);
  }
  stop() {
    const r = this.rec;
    if (!r) return Promise.resolve(null);
    this.rec = null;
    return new Promise((res) => {
      r.mr.onstop = () => {
        r.mic.getTracks().forEach((t) => t.stop());
        try { r.micSrc.disconnect(); r.appSrc?.disconnect(); } catch (e) { /* ignore */ }
        const blob = new Blob(r.chunks, { type: r.mime || 'audio/webm' });
        res({ blob, duration: (performance.now() - r.t0) / 1000, mime: blob.type });
      };
      r.mr.stop();
    });
  }
}

// ---------------- Web MIDI ----------------
export async function connectMidi(onNote, onPedal, onStatus) {
  if (!navigator.requestMIDIAccess) { onStatus('Web MIDI wird von diesem Browser nicht unterstützt (z. B. iOS Safari).'); return null; }
  try {
    const access = await navigator.requestMIDIAccess();
    const bind = () => {
      const names = [];
      for (const input of access.inputs.values()) {
        names.push(input.name);
        input.onmidimessage = (msg) => {
          const [st, d1, d2] = msg.data;
          const cmd = st & 0xf0;
          if (cmd === 0x90 && d2 > 0) onNote(d1, d2 / 127, true);
          else if (cmd === 0x80 || (cmd === 0x90 && d2 === 0)) onNote(d1, 0, false);
          else if (cmd === 0xb0 && d1 === 64) onPedal(d2 >= 64);
        };
      }
      onStatus(names.length ? 'Verbunden: ' + names.join(', ') : 'Kein MIDI-Gerät gefunden. Gerät anschließen …');
    };
    access.onstatechange = bind;
    bind();
    return access;
  } catch (e) {
    onStatus('MIDI-Zugriff verweigert.');
    return null;
  }
}

// ---------------- Library (IndexedDB) ----------------
const DB = 'webpiano';
let dbp = null;
function db() {
  if (!dbp) {
    dbp = new Promise((res, rej) => {
      // v1: scores, recordings · v2: docs (notation editor tabs), kv (app data: tab list, folder handle …)
      const r = indexedDB.open(DB, 2);
      r.onupgradeneeded = () => {
        const d = r.result;
        for (const [name, opt] of [['scores', { keyPath: 'id' }], ['recordings', { keyPath: 'id' }], ['docs', { keyPath: 'id' }], ['kv', { keyPath: 'k' }]]) {
          if (!d.objectStoreNames.contains(name)) d.createObjectStore(name, opt);
        }
      };
      r.onsuccess = () => { const d = r.result; d.onversionchange = () => d.close(); res(d); };
      r.onblocked = () => console.warn('Datenbank-Update wartet: Cantoro ist noch in einem anderen Tab offen.');
      r.onerror = () => rej(r.error);
    });
  }
  return dbp;
}
async function tx(store, mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction(store, mode);
    const s = t.objectStore(store);
    const r = fn(s);
    t.oncomplete = () => res(r && r.result);
    t.onerror = () => rej(t.error);
  });
}
// changes are announced (folder sync, backup reminder listen to them)
const changed = (name, id) => { if (name !== 'kv') try { window.dispatchEvent(new CustomEvent('cantoro-data', { detail: { store: name, id } })); } catch (e) { /* ignore */ } };
export const store = {
  all: (name) => tx(name, 'readonly', (s) => s.getAll()),
  get: (name, id) => tx(name, 'readonly', (s) => s.get(id)),
  put: (name, obj) => tx(name, 'readwrite', (s) => s.put(obj)).then((r) => { changed(name, obj && (obj.id || obj.k)); return r; }),
  del: (name, id) => tx(name, 'readwrite', (s) => s.delete(id)).then((r) => { changed(name, id); return r; }),
  clear: (name) => tx(name, 'readwrite', (s) => s.clear()).then((r) => { changed(name, null); return r; }),
};

export function download(data, name, type = 'application/octet-stream') {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

export function b64(bytes) {
  let s = '';
  const u8 = new Uint8Array(bytes);
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
}
export function unb64(str) {
  const a = atob(str);
  const u8 = new Uint8Array(a.length);
  for (let i = 0; i < a.length; i++) u8[i] = a.charCodeAt(i);
  return u8.buffer;
}
