// Score display (OpenSheetMusicDisplay) + practice playback engine.
import { unzip, isZip, decodeText } from './zip.js';
import { readCapx, roleOf } from './capella.js';

const OSMD_URL = 'https://cdn.jsdelivr.net/npm/opensheetmusicdisplay@1.9.0/build/opensheetmusicdisplay.min.js';
let osmdPromise = null;
export function loadOSMD() {
  if (window.opensheetmusicdisplay) return Promise.resolve(window.opensheetmusicdisplay);
  if (!osmdPromise) {
    osmdPromise = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = OSMD_URL;
      s.onload = () => res(window.opensheetmusicdisplay);
      s.onerror = () => { osmdPromise = null; rej(new Error('Notenanzeige konnte nicht geladen werden (offline?)')); };
      document.head.appendChild(s);
    });
  }
  return osmdPromise;
}

// Convert any supported file to MusicXML text
export async function fileToMusicXML(buf, name) {
  const lower = name.toLowerCase();
  if (lower.endsWith('.capx') || lower.endsWith('.cap')) {
    if (lower.endsWith('.cap') && !isZip(buf)) throw new Error('Das alte capella-Format .cap (binär) wird nicht unterstützt. Bitte in capella als .capx speichern.');
    return readCapx(buf, name);
  }
  if (isZip(buf)) {
    const z = unzip(buf);
    if (z.find((n) => /score\.xml$/i.test(n)) && !z.find((n) => /container\.xml$/i.test(n))) return readCapx(buf, name);
    let root = null;
    const cont = z.find((n) => /META-INF\/container\.xml$/i.test(n));
    if (cont) {
      const m = /full-path="([^"]+)"/.exec(await z.text(cont));
      if (m) root = m[1];
    }
    if (!root) root = z.find((n) => !n.startsWith('META-INF') && /\.(xml|musicxml)$/i.test(n));
    if (!root) throw new Error('Keine MusicXML-Datei im Archiv gefunden');
    return z.text(root);
  }
  const text = decodeText(new Uint8Array(buf));
  if (/<score\b[^>]*CapXML/i.test(text.slice(0, 2000))) return readCapx(buf, name);
  if (!/<score-(partwise|timewise)/.test(text)) throw new Error('Unbekanntes Dateiformat. Unterstützt: MusicXML (.musicxml, .xml, .mxl) und capella (.capx)');
  return text;
}

export class ScorePlayer {
  constructor({ container, engine, hooks }) {
    this.container = container;
    this.engine = engine;
    this.hooks = hooks; // mark(midi, cls, on), clearMarks(), ensureVisible(midis), flashWrong(midi), onState(), onStats(), onStep()
    this.osmd = null;
    this.steps = [];
    this.pos = 0;
    this.playing = false;
    this.mode = 'listen'; // listen | along | wait
    this.rate = 1;
    this.practice = new Set([0, 1]); // staves the user plays
    this.accomp = true;
    this.metronome = false;
    this.countIn = true;
    this.loop = { on: false, a: 1, b: 4 };
    this.timers = new Set();
    this.staffMix = []; // [{vol, mute, solo}]
    this.stats = { ok: 0, wrong: 0, missed: 0 };
    this.zoom = 1;
  }

  async init() {
    if (this.osmd) return;
    const lib = await loadOSMD();
    this.osmd = new lib.OpenSheetMusicDisplay(this.container, {
      autoResize: true,
      backend: 'svg',
      drawTitle: true,
      drawComposer: true,
      drawCredits: false,
      drawPartNames: true,
      drawPartAbbreviations: true,
      followCursor: true,
      autoBeam: true,
      pageBackgroundColor: '#ffffff',
      cursorsOptions: [{ type: 0, color: '#5b6cff', alpha: 0.35, follow: true }],
    });
    this.osmd.EngravingRules.RenderSingleHorizontalStaffline = false;
  }

  async load(xml, title) {
    this.stop(true);
    await this.init();
    await this.osmd.load(xml, title);
    this.osmd.zoom = this.zoom;
    this.osmd.render();
    this.osmd.cursor.show();
    this.buildSteps();
    this.staves = this.describeStaves();
    this.staffMix = this.staves.map(() => ({ vol: 0.8, mute: false, solo: false }));
    this.practice = new Set(this.defaultPractice());
    this.pos = 0;
    this.seek(0);
    this.resetStats();
    this.hooks.onState();
  }

  describeStaves() {
    const out = [];
    const sheet = this.osmd.Sheet;
    let gi = 0;
    sheet.Instruments.forEach((ins) => {
      const name = ins.Name || '';
      ins.Staves.forEach((st, si) => {
        const role = roleOf(name);
        let label = name || 'Notenzeile';
        if (ins.Staves.length === 2) label = (si === 0 ? 'Rechte Hand' : 'Linke Hand') + (sheet.Instruments.length > 1 && name ? ` (${name})` : '');
        else if (ins.Staves.length > 2) label = `${name || 'Zeile'} ${si + 1}`;
        out.push({ id: st.idInMusicSheet ?? gi, label, role, instrument: ins });
        gi++;
      });
    });
    return out;
  }

  defaultPractice() {
    // piano scores: both hands; choir: nothing preselected except first staff
    const isChoir = this.staves.some((s) => s.role !== 'Instrument');
    if (isChoir) return [this.staves[0]?.id ?? 0];
    if (this.staves.length <= 2) return this.staves.map((s) => s.id);
    return [this.staves[0].id];
  }

  rerender() {
    if (!this.osmd || !this.steps.length) return;
    this.osmd.zoom = this.zoom;
    this.osmd.render();
    this.osmd.cursor.show();
    const p = this.pos;
    this.pos = -1;
    this.seek(p);
  }

  setInstrumentVisible(staffIdx, visible) {
    const s = this.staves[staffIdx];
    if (!s) return;
    s.instrument.Visible = visible;
    const p = this.pos;
    this.osmd.render();
    this.osmd.cursor.show();
    this.pos = -1;
    this.seek(p);
  }

  buildSteps() {
    const osmd = this.osmd;
    const cursor = osmd.cursor;
    const sheet = osmd.Sheet;
    const defBpm = sheet.DefaultStartTempoInBpm || sheet.userStartTempoInBPM || 100;
    cursor.reset();
    const raw = [];
    let guard = 0;
    while (!cursor.Iterator.EndReached && guard++ < 50000) {
      const it = cursor.Iterator;
      const ts = it.currentTimeStamp.RealValue;
      const meas = it.CurrentMeasureIndex;
      const sm = it.CurrentMeasure;
      const measStart = sm ? sm.AbsoluteTimestamp.RealValue : ts;
      const measEnd = sm ? measStart + sm.Duration.RealValue : ts;
      const bpm = (sm && sm.TempoInBPM) || defBpm;
      const ts2 = sm && sm.ActiveTimeSignature;
      const notes = [];
      for (const ve of it.CurrentVoiceEntries || []) {
        if (ve.IsGrace) continue;
        for (const n of ve.Notes) {
          if (n.isRest() || !n.Pitch) continue;
          const tie = n.NoteTie;
          const tied = !!(tie && tie.StartNote !== n);
          let len = n.Length.RealValue;
          if (tie && !tied && tie.Notes) len = tie.Notes.reduce((a, x) => a + x.Length.RealValue, 0);
          const staff = n.ParentStaffEntry.ParentStaff.idInMusicSheet;
          notes.push({ midi: n.halfTone + 12, len, staff, tied });
        }
      }
      raw.push({ ts, meas, measStart, measEnd, bpm, notes, num: ts2 ? ts2.Numerator : 4, den: ts2 ? ts2.Denominator : 4 });
      cursor.next();
    }
    let t = 0;
    raw.forEach((s, i) => {
      const nx = raw[i + 1];
      let dur = nx && nx.ts > s.ts ? nx.ts - s.ts : s.measEnd - s.ts;
      if (dur <= 0) dur = Math.max(0.0625, ...s.notes.map((n) => n.len));
      s.dur = dur;
      s.spw = 240 / s.bpm; // seconds per whole note
      s.t = t;
      t += dur * s.spw;
    });
    this.totalT = t;
    this.steps = raw;
    this.measureCount = sheet.SourceMeasures.length;
    cursor.reset();
    this.pos = 0;
  }

  // ---------- navigation ----------
  seek(idx) {
    if (!this.steps.length) return;
    idx = Math.max(0, Math.min(this.steps.length - 1, idx));
    const c = this.osmd.cursor;
    if (idx === this.pos) { this.hooks.onStep(); return; }
    if (idx === this.pos + 1) c.next();
    else {
      c.reset();
      for (let i = 0; i < idx; i++) c.next();
    }
    this.pos = idx;
    this.hooks.onStep();
  }

  currentMeasure() { return this.steps[this.pos] ? this.steps[this.pos].meas + 1 : 1; }

  stepOfMeasure(m) {
    const i = this.steps.findIndex((s) => s.meas >= m - 1);
    return i < 0 ? this.steps.length - 1 : i;
  }

  gotoMeasure(m) {
    const was = this.playing;
    if (was) this.pause();
    this.seek(this.stepOfMeasure(Math.max(1, Math.min(this.measureCount, m))));
    if (was) this.play();
  }

  loopRange() {
    const a = Math.max(1, Math.min(this.loop.a, this.loop.b));
    const b = Math.max(this.loop.a, this.loop.b);
    const ls = this.stepOfMeasure(a);
    let le = this.steps.findIndex((s) => s.meas > b - 1);
    if (le < 0) le = this.steps.length;
    return [ls, le];
  }

  // ---------- practice helpers ----------
  isPractice(staff) { return this.mode !== 'listen' && this.practice.has(staff); }

  staffGain(staff) {
    const m = this.staffMix[this.staves.findIndex((s) => s.id === staff)];
    if (!m) return 0.8;
    const anySolo = this.staffMix.some((x) => x.solo);
    if (m.mute || (anySolo && !m.solo)) return 0;
    return m.vol;
  }

  markCls(staff) {
    if (this.staves.length === 2 || this.staves.length === 1) return staff === 0 ? 'mark-r' : 'mark-l';
    return this.practice.has(staff) ? 'mark-r' : 'mark-auto';
  }

  expectedOf(s) {
    return [...new Set(s.notes.filter((n) => !n.tied && this.isPractice(n.staff)).map((n) => n.midi))];
  }

  resetStats() { this.stats = { ok: 0, wrong: 0, missed: 0 }; this.hooks.onStats(); }

  // ---------- timing ----------
  later(ctxTime, fn) {
    const ms = Math.max(0, (ctxTime - this.engine.now) * 1000);
    const id = setTimeout(() => { this.timers.delete(id); fn(); }, ms);
    this.timers.add(id);
  }

  async play() {
    if (!this.steps.length || this.playing) return;
    await this.engine.init();
    const ctx = this.engine.ctx;
    this.playing = true;
    this.barrier = false;
    this.waitIdx = -1;
    this.windows = [];
    let start = this.pos;
    if (start >= this.steps.length - 1 && !this.loop.on) start = 0;
    if (this.loop.on) {
      const [ls, le] = this.loopRange();
      if (start < ls || start >= le) start = ls;
    }
    if (start !== this.pos) this.seek(start);
    this.schedIdx = start;
    let lead = 0.12;
    const st = this.steps[start];
    if (this.countIn) {
      const beatSec = (st.spw / st.den) / this.rate;
      const n = st.num;
      for (let i = 0; i < n; i++) this.engine.click(ctx.currentTime + lead + i * beatSec, i === 0);
      lead += n * beatSec;
    }
    this.t0 = ctx.currentTime + lead - st.t / this.rate;
    this.interval = setInterval(() => this.tick(), 25);
    this.tick();
    this.hooks.onState();
  }

  pause() {
    if (!this.playing) return;
    this.playing = false;
    clearInterval(this.interval);
    for (const id of this.timers) clearTimeout(id);
    this.timers.clear();
    this.engine.stopAll('auto');
    this.hooks.clearMarks();
    this.barrier = false;
    this.waitIdx = -1;
    this.hooks.onState();
  }

  stop(silent) {
    this.pause();
    if (!this.steps.length) return;
    const target = this.loop.on ? this.loopRange()[0] : 0;
    if (!silent) this.seek(target);
    this.hooks.onState();
  }

  setRate(r) {
    if (this.playing && this.engine.ctx && !this.barrier) {
      const now = this.engine.now;
      const cur = (now - this.t0) * this.rate;
      this.t0 = now - cur / r;
    }
    this.rate = r;
  }

  tick() {
    if (!this.playing) return;
    const now = this.engine.now;
    const ahead = now + 0.15;
    // play-along: count missed notes
    if (this.mode === 'along' && this.windows.length) {
      this.windows = this.windows.filter((w) => {
        if (w.hit) return false;
        if (now > w.when + w.tol) { this.stats.missed++; this.hooks.onStats(); return false; }
        return true;
      });
    }
    while (this.playing && !this.barrier) {
      const [ls, le] = this.loop.on ? this.loopRange() : [0, this.steps.length];
      if (this.schedIdx >= le) {
        const endT = le < this.steps.length ? this.steps[le].t : this.totalT;
        if (this.loop.on) {
          this.t0 += (endT - this.steps[ls].t) / this.rate;
          this.schedIdx = ls;
          continue;
        }
        this.barrier = true;
        this.later(this.t0 + endT / this.rate + 0.05, () => { this.pause(); this.seek(0); this.hooks.onEnd && this.hooks.onEnd(); });
        break;
      }
      const s = this.steps[this.schedIdx];
      const when = this.t0 + s.t / this.rate;
      if (when > ahead) break;
      const idx = this.schedIdx;
      this.schedIdx++;
      if (this.mode === 'wait' && this.expectedOf(s).length) {
        this.barrier = true;
        this.later(when, () => this.enterWait(idx));
        break;
      }
      this.scheduleStep(idx, when);
    }
  }

  scheduleStep(idx, when, skipPractice = false) {
    const s = this.steps[idx];
    const spw = s.spw / this.rate;
    const e = this.engine;
    for (const n of s.notes) {
      if (n.tied) continue;
      const practice = this.isPractice(n.staff);
      if (practice && skipPractice) continue;
      const gain = this.staffGain(n.staff);
      const audible = (!practice || this.mode === 'listen') && (practice || this.mode === 'listen' || this.accomp) && gain > 0;
      const dur = n.len * spw;
      if (audible) e.playNote(n.midi, 0.25 + 0.6 * gain, when, dur * 0.97);
      const cls = this.markCls(n.staff);
      if (practice && this.mode === 'along') {
        this.windows.push({ midi: n.midi, when, tol: Math.min(0.35, Math.max(0.15, dur * 0.6)), hit: false });
      }
      if (gain > 0 || practice) {
        this.later(when, () => this.hooks.mark(n.midi, cls, true));
        this.later(when + Math.max(0.06, dur * 0.92), () => this.hooks.mark(n.midi, cls, false));
      }
    }
    if (this.metronome) this.scheduleClicks(s, when);
    this.later(when, () => {
      this.seek(idx);
      const prac = s.notes.filter((n) => this.isPractice(n.staff) || this.mode === 'listen').map((n) => n.midi);
      if (prac.length) this.hooks.ensureVisible(prac);
    });
  }

  scheduleClicks(s, when) {
    const beat = 1 / s.den;
    const rel = s.ts - s.measStart;
    let k = Math.ceil(rel / beat - 1e-6);
    for (;;) {
      const b = k * beat;
      if (b >= rel + s.dur - 1e-6) break;
      const tt = when + ((b - rel) * s.spw) / this.rate;
      this.engine.click(tt, Math.abs(b) < 1e-6);
      k++;
    }
  }

  enterWait(idx) {
    if (!this.playing) return;
    const s = this.steps[idx];
    this.seek(idx);
    this.waitIdx = idx;
    this.expected = new Set(this.expectedOf(s));
    this.hit = new Set();
    this.waitStart = performance.now();
    // accompaniment for this step now
    this.scheduleStep(idx, this.engine.now + 0.01, true);
    for (const m of this.expected) this.hooks.mark(m, 'hint', true);
    this.hooks.ensureVisible([...this.expected]);
    this.hooks.onState();
  }

  finishWait() {
    for (const m of this.expected) this.hooks.mark(m, 'hint', false);
    const s = this.steps[this.waitIdx];
    this.stats.ok++;
    this.hooks.onStats();
    this.t0 = this.engine.now - s.t / this.rate;
    this.waitIdx = -1;
    this.barrier = false;
    this.tick();
  }

  // user input from keyboard / MIDI
  userNote(midi) {
    if (!this.playing) return;
    if (this.mode === 'wait' && this.waitIdx >= 0) {
      if (this.expected.has(midi)) {
        this.hit.add(midi);
        this.hooks.mark(midi, 'hint', false);
        this.expected.delete(midi);
        this.hooks.flashOk && this.hooks.flashOk(midi);
        if (!this.expected.size) this.finishWait();
      } else if (!this.hit.has(midi)) {
        this.stats.wrong++;
        this.hooks.onStats();
        this.hooks.flashWrong(midi);
      }
      return;
    }
    if (this.mode === 'along') {
      const now = this.engine.now;
      const w = this.windows.find((x) => !x.hit && x.midi === midi && Math.abs(now - x.when) <= x.tol);
      if (w) { w.hit = true; this.stats.ok++; this.hooks.flashOk && this.hooks.flashOk(midi); }
      else { this.stats.wrong++; this.hooks.flashWrong(midi); }
      this.hooks.onStats();
    }
  }
}
