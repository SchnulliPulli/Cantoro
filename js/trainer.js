// Note-reading trainer and ear training.
import { loadOSMD } from './score.js';
import { simpleToMusicXML } from './musicxml.js';
import { INTERVALS, noteName } from './theory.js';

const STEPS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
// diatonic index: octave*7 + step
const dia = (s) => { const m = /^([A-G])(\d)$/.exec(s); return +m[2] * 7 + STEPS.indexOf(m[1]); };
const RANGES = {
  G: { easy: ['E4', 'F5'], mid: ['C4', 'A5'], hard: ['G3', 'E6'] },
  F: { easy: ['G2', 'A3'], mid: ['E2', 'C4'], hard: ['C2', 'G4'] },
};

export class NoteTrainer {
  constructor({ container, engine, hooks }) {
    this.container = container;
    this.engine = engine;
    this.hooks = hooks; // mark(midi, cls, on), onUpdate(state)
    this.clef = 'G'; // G | F | both
    this.level = 'easy';
    this.accidentals = false;
    this.octaveStrict = true;
    this.playSound = true;
    this.active = false;
    this.stats = { ok: 0, wrong: 0, streak: 0, best: 0, times: [] };
    this.current = null;
  }

  async init() {
    if (this.osmd) return;
    const lib = await loadOSMD();
    this.osmd = new lib.OpenSheetMusicDisplay(this.container, {
      autoResize: true, backend: 'svg', drawTitle: false, drawComposer: false, drawCredits: false,
      drawPartNames: false, drawMeasureNumbers: false, drawTimeSignatures: false,
    });
    this.osmd.zoom = 1.6;
  }

  async start() {
    await this.init();
    this.active = true;
    this.stats = { ok: 0, wrong: 0, streak: 0, best: this.stats.best, times: [] };
    await this.next();
  }

  stop() {
    this.active = false;
    if (this.current && this.current.hinted) this.hooks.mark(this.current.midi, 'hint', false);
    this.current = null;
    this.hooks.onUpdate({ msg: '' });
  }

  async next() {
    if (this.current && this.current.hinted) this.hooks.mark(this.current.midi, 'hint', false);
    const clef = this.clef === 'both' ? (Math.random() < 0.5 ? 'G' : 'F') : this.clef;
    const [lo, hi] = RANGES[clef][this.level].map(dia);
    let d, alter, midi;
    do {
      d = lo + Math.floor(Math.random() * (hi - lo + 1));
      alter = this.accidentals ? [-1, 0, 0, 1][Math.floor(Math.random() * 4)] : 0;
      const step = STEPS[d % 7];
      if ((step === 'E' || step === 'B') && alter === 1) alter = 0;
      if ((step === 'C' || step === 'F') && alter === -1) alter = 0;
      midi = (Math.floor(d / 7) + 1) * 12 + PC[step] + alter;
    } while (this.current && midi === this.current.midi);
    const step = STEPS[d % 7];
    const oct = Math.floor(d / 7);
    const tok = step + ({ 1: '#', '-1': 'b' }[alter] || '') + oct + 'w';
    const xml = simpleToMusicXML({ time: '4/4', hideTime: true, key: 0, tempo: 0, staves: [{ clef, music: tok }] });
    await this.osmd.load(xml);
    this.osmd.render();
    this.current = { midi, clef, t0: performance.now(), tries: 0, hinted: false };
    this.hooks.onUpdate({ msg: 'Welche Note ist das? Spiele sie auf der Tastatur.', cls: '' });
  }

  hint() {
    if (!this.current || this.current.hinted) return;
    this.current.hinted = true;
    this.hooks.mark(this.current.midi, 'hint', true);
    this.hooks.ensureVisible([this.current.midi]);
  }

  async userNote(midi, naming) {
    if (!this.active || !this.current || this.busy) return;
    const c = this.current;
    const ok = this.octaveStrict ? midi === c.midi : (midi - c.midi) % 12 === 0;
    if (ok) {
      const dt = (performance.now() - c.t0) / 1000;
      this.stats.ok++;
      this.stats.streak++;
      this.stats.best = Math.max(this.stats.best, this.stats.streak);
      this.stats.times.push(dt);
      this.hooks.onUpdate({ msg: `Richtig: ${noteName(c.midi, naming)} (${dt.toFixed(1)} s)`, cls: 'ok' });
      this.busy = true;
      setTimeout(async () => { this.busy = false; if (this.active) await this.next(); }, 650);
    } else {
      c.tries++;
      this.stats.wrong++;
      this.stats.streak = 0;
      this.hooks.flashWrong(midi);
      this.hooks.onUpdate({ msg: `Leider falsch (${noteName(midi, naming)}). Versuch's nochmal!`, cls: 'bad' });
      if (c.tries >= 3) this.hint();
    }
  }
}

// ---------------- Ear training ----------------
const CHORD_TYPES = [
  { name: 'Dur', iv: [0, 4, 7] }, { name: 'Moll', iv: [0, 3, 7] },
  { name: 'Vermindert', iv: [0, 3, 6] }, { name: 'Übermäßig', iv: [0, 4, 8] },
  { name: 'Dominantsept', iv: [0, 4, 7, 10] }, { name: 'Maj7', iv: [0, 4, 7, 11] },
];

export class EarTrainer {
  constructor({ engine, hooks }) {
    this.engine = engine;
    this.hooks = hooks; // onUpdate({msg, cls, choices}), mark, flashWrong, ensureVisible
    this.mode = 'note'; // note | interval | chord
    this.intervals = [3, 4, 5, 7, 12];
    this.direction = 'up'; // up | down | harmonic
    this.stats = { ok: 0, wrong: 0 };
    this.q = null;
    this.octaveFree = true; // for sung answers
    this.voiceRange = [48, 72]; // range for sung exercises
  }

  // leaving the exercise: no further question, no further sound
  stop() {
    clearTimeout(this.timer);
    if (!this.q) return;
    this.q = null;
    this.hooks.onUpdate({ msg: 'Drücke „Start“.', choices: null });
  }

  async newQuestion() {
    clearTimeout(this.timer);
    await this.engine.init();
    if (this.q && this.q.hinted) this.hooks.mark(this.q.answer, 'hint', false);
    if (this.mode === 'note') {
      const midi = 55 + Math.floor(Math.random() * 25); // G3..G5
      this.q = { type: 'note', notes: [midi], answer: midi };
      this.hooks.onUpdate({ msg: 'Hör genau hin und spiele den Ton auf der Tastatur nach.', choices: null });
    } else if (this.mode === 'interval') {
      const iv = this.intervals[Math.floor(Math.random() * this.intervals.length)];
      const root = 52 + Math.floor(Math.random() * 14);
      const notes = this.direction === 'down' ? [root + iv, root] : [root, root + iv];
      this.q = { type: 'interval', notes, answer: iv, harmonic: this.direction === 'harmonic' };
      this.hooks.onUpdate({ msg: 'Welches Intervall hörst du?', choices: this.intervals.map((i) => ({ id: i, label: INTERVALS[i] })) });
    } else if (this.mode === 'singnote') {
      const [lo, hi] = this.voiceRange;
      const midi = lo + Math.floor(Math.random() * (hi - lo + 1));
      this.q = { type: 'note', notes: [midi], answer: midi, sung: true };
      this.hooks.onUpdate({ msg: '🎤 Sing den Ton nach.', choices: null });
    } else if (this.mode === 'singiv') {
      const iv = this.intervals[Math.floor(Math.random() * this.intervals.length)];
      const down = this.direction === 'down' || (this.direction === 'harmonic' && Math.random() < 0.5);
      const [lo, hi] = this.voiceRange;
      const root = down ? lo + iv + Math.floor(Math.random() * Math.max(1, hi - lo - iv + 1)) : lo + Math.floor(Math.random() * Math.max(1, hi - lo - iv + 1));
      const answer = down ? root - iv : root + iv;
      this.q = { type: 'note', notes: [root], answer, sung: true, iv, down };
      this.hooks.onUpdate({ msg: `🎤 Sing vom Ton aus: ${INTERVALS[iv] || 'Oktave'} ${down ? 'abwärts' : 'aufwärts'}`, choices: null });
    } else {
      const ct = Math.floor(Math.random() * CHORD_TYPES.length);
      const root = 50 + Math.floor(Math.random() * 12);
      this.q = { type: 'chord', notes: CHORD_TYPES[ct].iv.map((x) => root + x), answer: ct, harmonic: true };
      this.hooks.onUpdate({ msg: 'Welcher Akkord-Typ ist das?', choices: CHORD_TYPES.map((c, i) => ({ id: i, label: c.name })) });
    }
    this.play();
  }

  play() {
    if (!this.q) return;
    const t = this.engine.now + 0.05;
    this.q.notes.forEach((m, i) => {
      const when = this.q.harmonic ? t : t + i * 0.7;
      this.engine.playNote(m, 0.7, when, this.q.harmonic ? 1.6 : 0.65);
    });
  }

  choose(id) {
    if (!this.q || this.q.type === 'note' || this.q.done) return;
    const ok = id === this.q.answer;
    // each question counts once: right only at the first try
    if (!this.q.missed) this.stats[ok ? 'ok' : 'wrong']++;
    if (!ok) this.q.missed = true;
    const label = this.q.type === 'interval' ? INTERVALS[this.q.answer] : CHORD_TYPES[this.q.answer].name;
    if (ok) {
      this.q.done = true;
      this.hooks.onUpdate({ msg: `Richtig: ${label}!`, cls: 'ok', keepChoices: true });
      this.timer = setTimeout(() => this.newQuestion(), 1100);
    } else {
      this.hooks.onUpdate({ msg: 'Nicht ganz – hör noch einmal hin.', cls: 'bad', keepChoices: true });
      this.play();
    }
  }

  reveal() {
    if (!this.q) return;
    this.q.notes.forEach((m) => { this.hooks.mark(m, 'hint', true); setTimeout(() => this.hooks.mark(m, 'hint', false), 1800); });
    this.hooks.ensureVisible(this.q.notes);
  }

  userNote(midi, naming) {
    if (!this.q || this.q.type !== 'note' || this.q.done) return;
    const same = midi === this.q.answer || (this.q.sung && this.octaveFree && ((midi - this.q.answer) % 12 + 12) % 12 === 0);
    if (same) {
      this.q.done = true;
      if (!this.q.missed) this.stats.ok++;
      this.hooks.onUpdate({ msg: `Richtig: ${noteName(this.q.answer, naming)}!`, cls: 'ok' });
      if (this.q.sung) this.engine.playNote(this.q.answer, 0.6, this.engine.now + 0.05, 0.6);
      this.timer = setTimeout(() => this.newQuestion(), this.q.sung ? 1500 : 900);
    } else {
      if (this.q.sung && this.q.lastWrong === midi) return; // same wrong pitch still held
      if (!this.q.missed) this.stats.wrong++;
      this.q.missed = true;
      this.q.lastWrong = midi;
      const dir = midi < this.q.answer ? 'höher' : 'tiefer';
      this.hooks.flashWrong(midi);
      this.hooks.onUpdate({ msg: `Falsch – der gesuchte Ton liegt ${dir}.`, cls: 'bad' });
    }
  }
}
