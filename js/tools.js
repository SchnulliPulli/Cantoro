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
export class Metronome {
  constructor(engine, onBeat) {
    this.engine = engine;
    this.onBeat = onBeat;
    this.bpm = 90;
    this.beats = 4;
    this.running = false;
    this.taps = [];
  }
  async start() {
    await this.engine.init();
    this.running = true;
    this.beat = 0;
    this.next = this.engine.now + 0.1;
    this.timer = setInterval(() => this.tick(), 25);
  }
  stop() { this.running = false; clearInterval(this.timer); }
  tick() {
    const now = this.engine.now;
    while (this.next < now + 0.12) {
      const accent = this.beat % this.beats === 0;
      this.engine.click(this.next, accent && this.beats > 1);
      const b = this.beat % this.beats;
      setTimeout(() => this.onBeat && this.onBeat(b), Math.max(0, (this.next - now) * 1000));
      this.next += 60 / this.bpm;
      this.beat++;
    }
  }
  tap() {
    const t = performance.now();
    this.taps = this.taps.filter((x) => t - x < 2500);
    this.taps.push(t);
    if (this.taps.length >= 2) {
      const d = (this.taps[this.taps.length - 1] - this.taps[0]) / (this.taps.length - 1);
      this.bpm = Math.max(30, Math.min(260, Math.round(60000 / d)));
    }
    return this.bpm;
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
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => {
        r.result.createObjectStore('scores', { keyPath: 'id' });
        r.result.createObjectStore('recordings', { keyPath: 'id' });
      };
      r.onsuccess = () => res(r.result);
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
export const store = {
  all: (name) => tx(name, 'readonly', (s) => s.getAll()),
  get: (name, id) => tx(name, 'readonly', (s) => s.get(id)),
  put: (name, obj) => tx(name, 'readwrite', (s) => s.put(obj)),
  del: (name, id) => tx(name, 'readwrite', (s) => s.delete(id)),
  clear: (name) => tx(name, 'readwrite', (s) => s.clear()),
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
