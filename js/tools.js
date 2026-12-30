// Metronome, Web MIDI input, IndexedDB library.

// ---------------- Metronome ----------------
// accents: per beat 2 = accent, 1 = normal, 0 = silent. Subdivision clicks are quieter.
/** does this device vibrate? (iPhone and iPad never let a page do it, a computer has nothing to vibrate with) */
export const canVibrate = () => !!navigator.vibrate && matchMedia('(any-pointer: coarse)').matches;
export class Metronome {
  constructor(engine, onBeat) {
    this.engine = engine;
    this.onBeat = onBeat; // (beatIndex, barCount, bpm)
    this.bpm = 90;
    this.beats = 4;
    this.subdiv = 1;
    this.accents = [2, 1, 1, 1];
    this.running = false;
    this.silent = false; // beats are only shown
    this.vol = 1; this.sound = ''; // loudness and kind of the click
    this.vib = false; // beats are felt: long for the accent, short for the others
    this.taps = [];
    this.trainer = { on: false, step: 2, every: 4, target: 140 };
    this.gap = { on: false, play: 2, mute: 2 };
  }
  /** how a beat shows: '' = sound, 'both' = sound and vibration, 'vib' = vibration only, 'see' | 'edge' = only to be seen */
  mode(m) { const v = canVibrate(); this.vib = v && (m === 'both' || m === 'vib'); this.silent = m === 'see' || m === 'edge' || (m === 'vib' && v); }
  setBeats(n) {
    this.beats = n;
    const old = this.accents;
    this.accents = Array.from({ length: n }, (_, i) => (old[i] != null ? old[i] : i === 0 ? 2 : 1));
  }
  async start() {
    this.running = true;
    const run = (this.run = (this.run || 0) + 1);
    this.off = 0; this.still = false;
    await this.engine.init();
    if (!this.running || run !== this.run) return;
    this.beat = 0; this.sub = 0; this.bar = 0;
    this.startBpm = this.bpm;
    this.seen = { a: this.engine.now, w: performance.now(), ask: 0 };
    this.next = this.clock() + 0.1;
    clearInterval(this.timer);
    this.timer = setInterval(() => this.tick(), 25);
  }
  stop() { if (this.vib && this.running) try { navigator.vibrate(0); } catch (e) { /* ignore */ } this.running = false; clearInterval(this.timer); if (this.engine.stopClicks) this.engine.stopClicks('metro'); if (this.trainer.on && this.startBpm) this.bpm = this.startBpm; }
  // the clock of the sound. If it stands still (no output, held by another app), the time goes on without it: beats are shown,
  // and the sound is started again meanwhile
  clock() {
    const a = this.engine.now, w = performance.now(), s = this.seen;
    if (a < s.a - 0.001) { this.off += s.a - a; s.a = a; s.w = w; } // a new output starts at 0
    else if (a > s.a) { s.a = a; s.w = w; this.still = false; }
    else if (w - s.w > (this.still ? 0 : 400)) { this.off += (w - s.w) / 1000; s.w = w; this.still = true; if (w - s.ask > 3000) { s.ask = w; if (this.engine.revive) this.engine.revive(); } }
    return a + this.off;
  }
  // tempo set by hand: also the tempo the trainer goes back to
  setBpm(v) { this.bpm = Math.max(20, Math.min(300, Math.round(v) || 90)); this.startBpm = this.bpm; return this.bpm; }
  tick() {
    const now = this.clock();
    // in the background timers fire only about once a second: plan further ahead
    // and far enough that a page being drawn does not hold up a beat
    const ahead = document.hidden ? 1.6 : 0.3;
    // after a long pause of the device (standby): go on from here instead of catching up in a burst
    if (this.next < now - 0.3) { this.beatEnd = now + 0.05; this.sub = this.subdiv; this.next = this.beatEnd; }
    while (this.next < now + ahead) {
      // beats and subdivision are counted separately, so both can change while running without losing the "1"
      if (this.sub && (this.sub >= this.subdiv || this.next >= this.beatEnd - 0.001)) {
        this.sub = 0; this.beat++;
        // changed in the middle of a beat: the next one still comes on time
        if (this.beatEnd - this.next > 0.001) { this.next = this.beatEnd; continue; }
      }
      if (this.beat >= this.beats) {
        this.beat = 0;
        this.bar++;
        if (this.trainer.on && this.bar % this.trainer.every === 0 && this.bpm !== this.trainer.target) {
          const dir = Math.sign(this.trainer.target - this.bpm);
          this.bpm = dir > 0 ? Math.min(this.trainer.target, this.bpm + this.trainer.step) : Math.max(this.trainer.target, this.bpm - this.trainer.step);
        }
      }
      const { beat, sub, bar, bpm } = this;
      const muted = this.gap.on && (bar % (this.gap.play + this.gap.mute)) >= this.gap.play;
      const acc = this.accents[beat] ?? 1;
      if (!muted && acc > 0 && !this.silent && this.vol > 0 && !this.still) {
        const at = this.next - this.off; if (sub === 0) this.engine.click(at, acc === 2 && this.beats > 1, this.vol, 'metro', this.sound);
        else this.engine.click(at, false, 0.35 * this.vol, 'metro', this.sound);
      }
      if (sub === 0 && this.vib && !muted && acc > 0) { const run = this.run, ms = acc === 2 && this.beats > 1 ? 70 : 30; setTimeout(() => { if (this.running && run === this.run && this.vib) try { navigator.vibrate(ms); } catch (e) { /* ignore */ } }, Math.max(0, (this.next - now) * 1000)); }
      if (sub === 0) {
        const run = this.run;
        setTimeout(() => { if (this.running && run === this.run && this.onBeat) this.onBeat(beat, bar, bpm, muted); }, Math.max(0, (this.next - now) * 1000));
      }
      if (sub === 0) this.beatEnd = this.next + 60 / bpm;
      this.next += 60 / bpm / this.subdiv;
      this.sub++;
    }
  }
  tap() {
    const t = performance.now(), n = this.taps.length;
    if (n && t - this.taps[n - 1] > 3200) this.taps = [];
    // clearly another tempo than before: start counting anew from the last tap
    if (this.taps.length >= 3) {
      const mean = (this.taps[this.taps.length - 1] - this.taps[0]) / (this.taps.length - 1), r = (t - this.taps[this.taps.length - 1]) / mean;
      if (r < 0.7 || r > 1.4) this.taps = this.taps.slice(-1);
    }
    this.taps.push(t);
    this.taps = this.taps.slice(-9);
    if (this.taps.length >= 2) this.setBpm(60000 / ((t - this.taps[0]) / (this.taps.length - 1)));
    return this.bpm;
  }
}

// ---------------- Web MIDI ----------------
// Digital pianos / keyboards over USB or Bluetooth. opt(): current settings
// { device: '' (all) | input id, channel: 0 (all) | 1–16, curve: 'normal'|'soft'|'hard'|'fixed', fixedVel, octave, local }
// cb: { note(midi, vel, on), pedal(on), soft(on), status(text, inputs), monitor(info) }
export const midi = { access: null, inputs: [], opt: () => ({}), cb: {} };
export const midiSupported = () => !!navigator.requestMIDIAccess;
const CURVES = {
  normal: (v) => v,
  soft: (v) => Math.pow(v, 0.6), // light touch: louder with less force
  hard: (v) => Math.pow(v, 1.6), // heavy touch: needs more force
};
const switches = new Map(); // controller → down
function midiMessage(input, msg) {
  const o = midi.opt(), cb = midi.cb;
  if (o.device && o.device !== input.id) return;
  const [st, d1, d2] = msg.data;
  const cmd = st & 0xf0, ch = (st & 0x0f) + 1;
  if (cmd < 0x80 || cmd > 0xe0) return; // clock, active sensing, sysex …
  if (o.channel && ch !== o.channel) return;
  const note = (n) => Math.max(0, Math.min(127, n + 12 * (o.octave || 0)));
  if (cmd === 0x90 && d2 > 0) {
    const raw = d2 / 127;
    const vel = o.curve === 'fixed' ? (o.fixedVel || 0.75) : Math.max(0.05, Math.min(1, (CURVES[o.curve] || CURVES.normal)(raw)));
    cb.note && cb.note(note(d1), vel, true);
    cb.monitor && cb.monitor({ midi: note(d1), vel: d2, ch, dev: input.name });
  } else if (cmd === 0x80 || (cmd === 0x90 && d2 === 0)) cb.note && cb.note(note(d1), 0, false);
  else if (cmd === 0xb0 && d1 === 64) cb.pedal && cb.pedal(d2 >= 64);
  else if (cmd === 0xb0 && d1 === 67) cb.soft && cb.soft(d2 >= 64);
  else if (cmd === 0xb0 && (d1 === 120 || d1 === 123)) cb.allOff && cb.allOff();
  else if (cmd === 0xb0 && d1 !== 1 && d1 < 120) { const k = d1 + ch * 128, on = d2 >= 64, was = switches.get(k); switches.set(k, on); if (on && !was) cb.sw && cb.sw('cc' + d1); } // switches of the instrument: can be assigned to actions
  else if (cmd === 0xc0) cb.sw && cb.sw('pc' + d1);
}
function midiBind() {
  const a = midi.access;
  if (!a) return;
  midi.inputs = [];
  for (const input of a.inputs.values()) {
    midi.inputs.push({ id: input.id, name: input.name || 'MIDI-Gerät', state: input.state });
    input.onmidimessage = (m) => midiMessage(input, m);
  }
  const names = midi.inputs.map((i) => i.name);
  midi.cb.status && midi.cb.status(names.length ? 'Verbunden: ' + names.join(', ') : 'Kein MIDI-Gerät gefunden – Keyboard per USB anschließen und einschalten.', midi.inputs);
}
// connect (asks for permission the first time). quiet: only when permission was already given
export async function connectMidi(quiet = false) {
  const cb = midi.cb;
  if (!navigator.requestMIDIAccess) { cb.status && cb.status('Web MIDI wird von diesem Browser nicht unterstützt (iPhone/iPad: Safari kann kein MIDI). Chrome oder Edge am PC/Android nutzen.', []); return null; }
  if (midi.access) { midiBind(); return midi.access; }
  if (quiet) {
    try { const p = await navigator.permissions.query({ name: 'midi' }); if (p.state !== 'granted') return null; } catch (e) { return null; }
  }
  try {
    midi.access = await navigator.requestMIDIAccess();
    midi.access.onstatechange = () => midiBind();
    midiBind();
    return midi.access;
  } catch (e) {
    cb.status && cb.status('MIDI-Zugriff verweigert – in den Website-Einstellungen des Browsers „MIDI-Geräte“ erlauben.', []);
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
      // v3: scorelist (the pieces without the content of their files)
      const r = indexedDB.open(DB, 3);
      r.onupgradeneeded = () => {
        const d = r.result;
        for (const [name, opt] of [['scores', { keyPath: 'id' }], ['recordings', { keyPath: 'id' }], ['docs', { keyPath: 'id' }], ['kv', { keyPath: 'k' }], ['scorelist', { keyPath: 'id' }]]) {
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
    t.onabort = () => rej(t.error || new DOMException('Speichern abgebrochen', 'AbortError')); // a full disk ends here, not in onerror
  });
}
// changes are announced (folder sync, backup reminder listen to them)
const changed = (name, id) => { if (name !== 'kv') try { window.dispatchEvent(new CustomEvent('cantoro-data', { detail: { store: name, id } })); } catch (e) { /* ignore */ } };
/** checksum of a file, also used to compare folders (js/data.js) */
export function sig(u8) { let h = 0x811c9dc5; for (let i = 0; i < u8.length; i++) { h ^= u8[i]; h = Math.imul(h, 0x01000193); } return u8.length + ':' + (h >>> 0).toString(36); }
// Hundreds of PDFs do not fit into the memory: lists work with "light" pieces. Their data is { light, byteLength, sig } instead of the content.
const bytesOf = (d) => (d instanceof ArrayBuffer ? new Uint8Array(d) : ArrayBuffer.isView(d) ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength) : new Uint8Array(0));
const lighten = (r) => { const u = bytesOf(r.data); return { ...r, data: { light: 1, byteLength: u.length, sig: sig(u) } }; };
const isLight = (r) => !!(r && r.data && r.data.light);
const both = async (fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction(['scores', 'scorelist'], 'readwrite'); t.oncomplete = () => res(); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new DOMException('Speichern abgebrochen', 'AbortError')); fn(t.objectStore('scores'), t.objectStore('scorelist')); }); };
/** a light piece keeps the content that is there; a piece deleted in the meantime does not come back */
const putScore = (r) => { const l = isLight(r) ? null : lighten(r); return both((S, L) => { if (l) { S.put(r); L.put(l); return; } const q = S.get(r.id); q.onsuccess = () => { if (!q.result) return; const full = { ...r, data: q.result.data }; S.put(full); L.put(lighten(full)); }; }); };
let building = null;
async function list() {
  const [a, b] = await Promise.all([tx('scores', 'readonly', (s) => s.count()), tx('scorelist', 'readonly', (s) => s.count())]);
  if (a !== b) { building = building || both((S, L) => { L.clear(); const c = S.openCursor(); c.onsuccess = () => { const q = c.result; if (!q) return; L.put(lighten(q.value)); q.continue(); }; }).finally(() => { building = null; }); await building; } // once, one piece after the other
  return tx('scorelist', 'readonly', (s) => s.getAll());
}
export const store = {
  /** all pieces without the content of their files */
  list,
  /** the same piece with its content */
  full: async (r) => (isLight(r) ? tx('scores', 'readonly', (s) => s.get(r.id)) : r),
  all: (name) => tx(name, 'readonly', (s) => s.getAll()),
  get: (name, id) => tx(name, 'readonly', (s) => s.get(id)),
  keys: (name) => tx(name, 'readonly', (s) => s.getAllKeys()),
  put: (name, obj) => (name === 'scores' ? putScore(obj) : tx(name, 'readwrite', (s) => s.put(obj))).then((r) => { changed(name, obj && (obj.id || obj.k)); return r; }),
  /** changes only what is around the file (drawings, page): the content is not read through again. fn(piece) */
  patch: (id, fn) => both((S, L) => { const q = S.get(id); q.onsuccess = () => { const r = q.result; if (!r) return; const l = L.get(id); l.onsuccess = () => { const d = l.result && l.result.data; fn(r); S.put(r); L.put(d && d.light && d.byteLength === bytesOf(r.data).length ? { ...r, data: d } : lighten(r)); }; }; }).then(() => changed('scores', id)),
  del: (name, id) => (name === 'scores' ? both((S, L) => { S.delete(id); L.delete(id); }) : tx(name, 'readwrite', (s) => s.delete(id))).then((r) => { changed(name, id); return r; }),
  clear: (name) => (name === 'scores' ? both((S, L) => { S.clear(); L.clear(); }) : tx(name, 'readwrite', (s) => s.clear())).then((r) => { changed(name, null); return r; }),
};

/** by: another way to hand a file over, (blob, name) → true when it takes care (js/apfel.js) */
export const saving = { by: null };
export function download(data, name, type = 'application/octet-stream') {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  if (saving.by && saving.by(blob, name)) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 60000); // Safari asks first and fetches the file only after the answer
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
