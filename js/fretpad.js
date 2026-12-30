// Cantoro "Griff-Trainer": the phone screen becomes a piece of guitar neck.
// Fingers are placed on virtual strings (multi-touch), the target chord is checked live,
// the right-hand zone strums or plucks the strings that are actually fretted.
import { STD, CTYPES, voicings, chordName, rootName } from './guitar.js';

const STRING_NAMES = ['E', 'A', 'D', 'G', 'H', 'e'];
const pcOf = (m) => ((m % 12) + 12) % 12;
const fretDist = (k) => 1 - Math.pow(2, -k / 12);

// name a set of sounding notes (lowest first) as a chord, or null
export function nameNotes(notes, naming = 'de') {
  if (!notes.length) return null;
  const pcs = new Set(notes.map(pcOf));
  const bass = pcOf(Math.min(...notes));
  let best = null;
  for (let r = 0; r < 12; r++) {
    for (const ct of CTYPES) {
      const cp = ct.iv.map((i) => (r + i) % 12);
      const need = cp.filter((p, i) => !(cp.length >= 4 && i === 2));
      if (![...pcs].every((p) => cp.includes(p)) || !need.every((p) => pcs.has(p))) continue;
      const sc = (r === bass ? 0 : 10) + cp.length - pcs.size + CTYPES.indexOf(ct) * 0.1;
      if (!best || sc < best.sc) best = { r, t: ct.id, sc };
    }
  }
  if (!best) return null;
  return chordName(best.r, best.t, naming) + (best.r !== bass ? '/' + rootName(bass, naming) : '');
}

export class FretPad {
  constructor({ engine, naming = () => 'de', onResult = () => {}, haptic = () => {} }) {
    this.engine = engine;
    this.naming = naming;
    this.onResult = onResult;
    this.haptic = haptic;
    this.touches = new Map(); // pointerId -> {x, y, s, f, zone, across: [strings], lastV}
    this.muted = new Set();
    this.vib = new Array(6).fill(0); // last pluck time per string, for the vibration animation
    this.el = null;
  }

  // opts: {chords:[[r,t]...], mode:'learn'|'test'|'free'|'beat', order:'seq'|'rand', bpm, beatsPerChord, lowTop, left, sound, autoStrum}
  open(opts) {
    this.o = Object.assign({ chords: [[0, '']], mode: 'learn', order: 'seq', bpm: 60, beatsPerChord: 4, lowTop: true, left: false, sound: false, autoStrum: true }, opts);
    this.build();
    this.queue = this.o.chords.map((c) => c.slice());
    this.plan = null;
    if (this.o.order === 'rand') this.queue.sort(() => Math.random() - 0.5);
    this.idx = 0;
    this.stats = [];
    this.touches.clear();
    this.muted.clear();
    this.setChord(0);
    if (this.o.mode === 'beat') this.startBeat();
    const fs = this.el.requestFullscreen ? this.el.requestFullscreen({ navigationUI: 'hide' }) : null;
    if (fs && fs.catch) fs.catch(() => {});
    this.layout();
  }

  close(report = true) {
    this.stopBeat();
    clearTimeout(this.nextTimer);
    clearTimeout(this.hintTimer);
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.onResize);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    if (this.el) this.el.remove();
    this.el = null;
    if (report && this.o.mode !== 'free') this.onResult(this.summary());
  }

  summary() {
    const done = this.stats.filter((s) => s.ok);
    const avg = done.length ? done.reduce((a, s) => a + s.ms, 0) / done.length : 0;
    return { mode: this.o.mode, total: this.stats.length, ok: done.length, avg, stats: this.stats };
  }

  // ---------- DOM ----------
  build() {
    const el = document.createElement('div');
    el.className = 'fretpad';
    el.innerHTML = `<div class="fp-hud">
        <button class="fp-btn" data-a="close" title="Beenden">✕</button>
        <div class="fp-name"><b id="fpName"></b><small id="fpSub"></small></div>
        <div class="fp-info" id="fpInfo"></div>
        <button class="fp-btn" data-a="hint" title="Griff zeigen">💡</button>
        <button class="fp-btn" data-a="listen" title="Vorspielen">▶</button>
        <button class="fp-btn" data-a="skip" title="Nächster Akkord">⏭</button>
      </div><canvas class="fp-cv"></canvas><div class="fp-toast" id="fpToast"></div>`;
    document.body.appendChild(el);
    this.el = el;
    this.cv = el.querySelector('canvas');
    this.g = this.cv.getContext('2d');
    el.querySelector('.fp-hud').addEventListener('click', (e) => {
      const b = e.target.closest('[data-a]');
      if (!b) return;
      const a = b.dataset.a;
      if (a === 'close') this.close();
      else if (a === 'hint') { this.showHint = true; this.draw(); }
      else if (a === 'listen') this.playTarget();
      else if (a === 'skip') { this.record(false); this.next(); }
    });
    if (this.o.mode === 'free') el.querySelectorAll('[data-a="hint"],[data-a="skip"]').forEach((b) => b.remove());
    const cv = this.cv;
    cv.addEventListener('pointerdown', (e) => this.down(e));
    cv.addEventListener('pointermove', (e) => this.move(e));
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(t, (e) => this.up(e));
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    this.onResize = () => this.layout();
    window.addEventListener('resize', this.onResize);
  }

  // ---------- chord / target ----------
  setChord(i) {
    this.idx = i;
    this.showHint = this.o.mode === 'learn' || this.o.mode === 'beat';
    this.solvedAt = 0;
    this.goodSince = 0;
    this.shownAt = performance.now();
    clearTimeout(this.hintTimer);
    if (this.o.mode === 'test') this.hintTimer = setTimeout(() => { this.showHint = true; this.draw(); }, 8000);
    if (this.o.mode === 'free') { this.target = null; this.window(1, 4); this.hud(); return; }
    const [r, t] = this.queue[i % this.queue.length];
    this.target = { r, t, v: voicings(r, t)[0] };
    const fr = this.target.v.frets.filter((f) => f > 0);
    const lo = fr.length ? Math.min(...fr) : 1, hi = fr.length ? Math.max(...fr) : 1;
    const start = hi <= 4 ? 1 : lo;
    this.window(start, Math.max(4, hi - start + 1));
    this.hud();
  }

  window(start, n) {
    if (this.start === start && this.nF === n) return;
    this.start = start; this.nF = n;
    if (this.el) this.layout();
  }

  next() {
    clearTimeout(this.nextTimer);
    if (this.o.mode === 'beat') return;
    if (this.idx + 1 >= this.queue.length) {
      if (this.o.order === 'rand') this.queue.sort(() => Math.random() - 0.5);
      this.round = (this.round || 0) + 1;
      const s = this.summary();
      this.flash(`Runde geschafft: ${s.ok}/${s.total} · Ø ${(s.avg / 1000).toFixed(1)} s`, 2500);
    }
    this.setChord((this.idx + 1) % this.queue.length);
    this.draw();
  }

  record(ok) {
    if (!this.target || this.recorded === this.shownAt) return;
    this.recorded = this.shownAt;
    this.stats.push({ r: this.target.r, t: this.target.t, ok, ms: performance.now() - this.shownAt, hint: this.showHint && this.o.mode === 'test' });
  }

  hud() {
    if (!this.el) return;
    const nm = this.el.querySelector('#fpName'), sub = this.el.querySelector('#fpSub'), info = this.el.querySelector('#fpInfo');
    if (this.o.mode === 'free') {
      const ns = this.sounding().filter((n) => n != null);
      nm.textContent = nameNotes(ns, this.naming()) || '–';
      sub.textContent = ns.length ? ns.map((n) => rootName(n, this.naming())).join(' ') : 'Greifen und rechts anschlagen';
      info.textContent = 'Freies Greifen · links am Sattel tippen = Saite dämpfen';
      return;
    }
    const { r, t } = this.target;
    nm.textContent = chordName(r, t, this.naming());
    const cur = this.queue[this.idx % this.queue.length];
    const nx = this.queue[(this.idx + 1) % this.queue.length];
    sub.textContent = (cur[3] ? '♪ ' + cur[3] + (this.queue.length > 1 ? ' · ' : '') : '') + (this.queue.length > 1 ? 'danach ' + chordName(nx[0], nx[1], this.naming()) : '');
    if (this.o.mode !== 'beat') info.textContent = `${(this.idx % this.queue.length) + 1}/${this.queue.length}` + (this.stats.length ? ` · ✓ ${this.stats.filter((s) => s.ok).length}` : '');
  }

  flash(msg, ms = 1200, bad = false) {
    const t = this.el && this.el.querySelector('#fpToast');
    if (!t) return;
    t.textContent = msg;
    t.classList.toggle('bad', bad);
    t.classList.add('on');
    clearTimeout(this.flashT);
    this.flashT = setTimeout(() => t.classList.remove('on'), ms);
  }

  // ---------- geometry ----------
  layout() {
    if (!this.el) return;
    const r = this.cv.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.W = r.width; this.H = r.height;
    this.cv.width = Math.round(r.width * dpr); this.cv.height = Math.round(r.height * dpr);
    this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.land = this.W >= this.H;
    const A = this.land ? this.W : this.H, C = this.land ? this.H : this.W;
    this.A = A; this.C = C;
    this.head = Math.max(36, A * 0.07);
    this.zone = Math.max(90, A * 0.2);
    const n0 = this.head, n1 = A - this.zone;
    const d0 = fretDist(this.start - 1), d1 = fretDist(this.start - 1 + this.nF);
    this.fretU = [];
    for (let k = 0; k <= this.nF; k++) this.fretU.push(n0 + ((fretDist(this.start - 1 + k) - d0) / (d1 - d0)) * (n1 - n0));
    const m = C * 0.09;
    this.strV = [];
    for (let s = 0; s < 6; s++) {
      const d = this.land ? (this.o.lowTop ? s : 5 - s) : s;
      this.strV[s] = m + (d * (C - 2 * m)) / 5;
    }
    this.gap = (C - 2 * m) / 5;
    this.draw();
  }

  // (u along the neck from the nut side, v across) <-> screen
  xy(u, v) {
    if (this.land) return [this.o.left ? this.W - u : u, v];
    return [this.o.left ? this.W - v : v, u];
  }
  uv(x, y) {
    if (this.land) return [this.o.left ? this.W - x : x, y];
    return [y, this.o.left ? this.W - x : x];
  }

  hit(x, y) {
    const [u, v] = this.uv(x, y);
    let s = 0;
    for (let i = 1; i < 6; i++) if (Math.abs(this.strV[i] - v) < Math.abs(this.strV[s] - v)) s = i;
    const near = Math.abs(this.strV[s] - v) < this.gap * 0.8;
    if (u >= this.A - this.zone) return { zone: 'strum', u, v };
    if (u < this.fretU[0]) return { zone: 'head', s: near ? s : null, u, v };
    let f = null;
    for (let k = 1; k <= this.nF; k++) if (u < this.fretU[k]) { f = this.start - 1 + k; break; }
    return { zone: 'neck', s: near ? s : null, f, u, v };
  }

  // ---------- state ----------
  // fret per string from the fingers (highest fret wins, like on a real guitar); barre = wide contact
  fretted() {
    const fr = new Array(6).fill(0);
    for (const t of this.touches.values()) {
      if (t.zone !== 'neck' || t.f == null) continue;
      for (const s of t.strings) fr[s] = Math.max(fr[s], t.f);
      // barre chords: one finger on the barre fret inside the barre range counts as the whole barre
      const b = this.target && this.target.v.barre;
      if (b && t.f === b.fret && t.strings.some((s) => s >= b.from && s <= b.to)) for (let s = b.from; s <= b.to; s++) fr[s] = Math.max(fr[s], b.fret);
    }
    return fr;
  }

  // sounding midi per string (null = muted)
  sounding() {
    const fr = this.fretted();
    return fr.map((f, s) => {
      if (this.target && this.target.v.frets[s] < 0 && !f) return null; // string the chord does not use: assume damped
      if (this.muted.has(s) && !f) return null;
      return STD[s] + f;
    });
  }

  // compare fingers with the target voicing: per string ok / wrong / missing
  check() {
    if (!this.target) return null;
    const v = this.target.v, fr = this.fretted();
    const res = [];
    let ok = true;
    for (let s = 0; s < 6; s++) {
      const want = v.frets[s];
      let st;
      if (want < 0) st = 'mute';
      else if (want === 0) st = fr[s] === 0 ? 'ok' : 'wrong';
      else st = fr[s] === want ? 'ok' : fr[s] === 0 ? 'missing' : 'wrong';
      if (st === 'wrong' || st === 'missing') ok = false;
      res.push(st);
    }
    return { ok, res };
  }

  evaluate() {
    if (this.o.mode === 'free') { this.hud(); this.draw(); return; }
    const c = this.check();
    const now = performance.now();
    if (c.ok && !this.solvedAt) {
      if (!this.goodSince) this.goodSince = now;
      clearTimeout(this.goodTimer);
      this.goodTimer = setTimeout(() => this.evaluate(), 260);
      if (now - this.goodSince >= 250 && this.o.mode !== 'beat') {
        this.solvedAt = now;
        this.record(true);
        this.haptic(0.9);
        const ms = now - this.shownAt;
        this.flash(`✓ ${chordName(this.target.r, this.target.t, this.naming())} · ${(ms / 1000).toFixed(1)} s`, 1100);
        if (this.o.autoStrum) this.strumNow(1);
        this.hud();
        this.nextTimer = setTimeout(() => this.next(), 1100);
      }
    } else if (!c.ok) { this.goodSince = 0; clearTimeout(this.goodTimer); }
    this.draw();
  }

  // ---------- pointer ----------
  down(e) {
    e.preventDefault();
    this.engine.init();
    try { this.cv.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    const r = this.cv.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    const h = this.hit(x, y);
    if (h.zone === 'head') {
      if (h.s != null) { if (this.muted.has(h.s)) this.muted.delete(h.s); else this.muted.add(h.s); this.haptic(0.3); this.evaluate(); }
      return;
    }
    const t = { id: e.pointerId, x, y, ...h, strings: [], downAt: performance.now(), moved: 0 };
    if (h.zone === 'neck') {
      t.strings = this.coveredStrings(h, e);
      if (this.o.sound && h.f && t.strings.length) for (const s of t.strings) this.pluck(s, 0.35, STD[s] + h.f);
      this.haptic(0.25);
    }
    this.touches.set(e.pointerId, t);
    this.evaluate();
  }

  coveredStrings(h, e) {
    if (h.s == null) return [];
    // a flat finger (barre) gives a long contact area across the strings
    const span = (this.land ? e.height : e.width) || 0;
    if (span > this.gap * 1.6) {
      const out = [];
      for (let s = 0; s < 6; s++) if (Math.abs(this.strV[s] - h.v) <= span / 2) out.push(s);
      return out;
    }
    return [h.s];
  }

  move(e) {
    const t = this.touches.get(e.pointerId);
    if (!t) return;
    if (e.pointerType === 'mouse' && !e.buttons) { this.up(e); return; } // let go somewhere else
    const r = this.cv.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    if (t.zone === 'strum') {
      const [, v] = this.uv(x, y);
      const lo = Math.min(v, t.v), hi = Math.max(v, t.v);
      const dt = Math.max(4, e.timeStamp - (t.ts || e.timeStamp - 16));
      const vel = Math.max(0.35, Math.min(1, (hi - lo) / dt / 1.2));
      const order = [...Array(6).keys()].filter((s) => this.strV[s] > lo && this.strV[s] <= hi);
      if (v < t.v) order.reverse();
      for (const s of order) this.pluck(s, vel);
      if (order.length) t.moved += order.length;
      t.v = v; t.ts = e.timeStamp;
      return;
    }
    const h = this.hit(x, y);
    if (h.zone !== 'neck') return;
    if (h.s !== t.s || h.f !== t.f) {
      Object.assign(t, { x, y, s: h.s, f: h.f, u: h.u, v: h.v });
      t.strings = this.coveredStrings(h, e);
      this.evaluate();
    }
  }

  up(e) {
    const t = this.touches.get(e.pointerId);
    if (!t) return;
    if (e.type === 'lostpointercapture' && t.zone !== 'strum' && !t.released) { /* capture lost while still touching */ }
    this.touches.delete(e.pointerId);
    if (t.zone === 'strum' && !t.moved && performance.now() - t.downAt < 400) this.strumNow(0.8);
    this.evaluate();
  }

  // ---------- sound ----------
  pluck(s, vel = 0.7, midi = null, when = 0) {
    const m = midi != null ? midi : this.sounding()[s];
    if (m == null) return;
    this.engine.playNoteAs('guitar', m, vel, Math.max(when, this.engine.now + 0.005), 1.8);
    this.vib[s] = performance.now() + Math.max(0, (when - this.engine.now) * 1000);
    this.animate();
  }

  strumNow(vel = 0.8, when = 0) {
    const t0 = Math.max(when, this.engine.now + 0.01);
    this.sounding().forEach((m, s) => { if (m != null) this.pluck(s, vel, m, t0 + s * 0.016); });
  }

  playTarget() {
    if (!this.target) return;
    this.engine.init();
    const t0 = this.engine.now + 0.03;
    this.target.v.frets.forEach((f, s) => { if (f >= 0) this.pluck(s, 0.75, STD[s] + f, t0 + s * 0.018); });
  }

  animate() {
    if (this.raf) return;
    const step = () => {
      this.raf = 0;
      this.draw();
      if (this.vib.some((t) => performance.now() - t < 900)) this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }

  // ---------- rhythm mode: change chords in time with a metronome ----------
  startBeat() {
    const spb = 60 / this.o.bpm;
    this.beat = { k: -4, t0: this.engine.now + 0.4, spb, hits: 0, miss: 0 };
    const tick = () => {
      if (!this.beat) return;
      const b = this.beat;
      while (b.t0 + (b.k + 4) * spb < this.engine.now + 0.15) {
        const when = b.t0 + (b.k + 4) * spb;
        const k = b.k;
        const meter = this.o.meter || this.o.beatsPerChord;
        this.engine.click(when, ((k % meter) + meter) % meter === 0, k < 0 ? 1 : 0.55);
        const delay = Math.max(0, (when - this.engine.now) * 1000);
        setTimeout(() => this.onBeat(k, when), delay);
        b.k++;
      }
      this.beatTimer = setTimeout(tick, 30);
    };
    tick();
  }
  stopBeat() { clearTimeout(this.beatTimer); this.beat = null; }
  // queue items may carry their own length in beats ([r, t, beats, lyric]) – songs
  beatPlan() {
    if (this.plan) return this.plan;
    const starts = [];
    let t = 0;
    for (const q of this.queue) { starts.push(t); t += q[2] || this.o.beatsPerChord; }
    return (this.plan = { starts, total: t });
  }
  onBeat(k, when) {
    if (!this.beat || !this.el) return;
    const info = this.el.querySelector('#fpInfo');
    const meter = this.o.meter || this.o.beatsPerChord;
    if (k < 0) { info.textContent = `Einzählen ${k + meter + 1}`; if (k === -1 && this.idx !== 0) this.setChord(0); return; }
    const { starts, total } = this.beatPlan();
    const kk = k % total, round = Math.floor(k / total);
    let i = starts.length - 1;
    while (i > 0 && starts[i] > kk) i--;
    const len = this.queue[i][2] || this.o.beatsPerChord;
    const pos = kk - starts[i];
    if (pos === 0) {
      if (this.idx % this.queue.length !== i) this.setChord(round * this.queue.length + i);
      // the chord must be held on its first beat
      const c = this.check();
      this.stats.push({ r: this.target.r, t: this.target.t, ok: c.ok, ms: 0 });
      if (c.ok) { this.beat.hits++; if (this.o.autoStrum) this.strumNow(0.85, when); this.haptic(0.6); }
      else { this.beat.miss++; this.flash('✗ ' + chordName(this.target.r, this.target.t, this.naming()) + ' nicht rechtzeitig', 700, true); }
    } else if (this.o.autoStrum && this.check().ok) this.strumNow(0.5, when);
    // one beat before the change the next chord is shown, so the hand can move
    if (pos === len - 1) this.setChord(round * this.queue.length + i + 1);
    const b = this.beat;
    info.textContent = `Schlag ${(k % meter) + 1}/${meter} · ✓ ${b.hits} ✗ ${b.miss}`;
    this.nextPreview = len > 1 && pos === len - 2;
    this.draw();
  }

  // ---------- drawing ----------
  draw() {
    if (!this.el || !this.W) return;
    const g = this.g, W = this.W, H = this.H;
    g.clearRect(0, 0, W, H);
    const L = (u1, v1, u2, v2) => { const [a, b] = this.xy(u1, v1), [c, d] = this.xy(u2, v2); g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };
    const R = (u1, v1, u2, v2) => { const [a, b] = this.xy(u1, v1), [c, d] = this.xy(u2, v2); g.fillRect(Math.min(a, c), Math.min(b, d), Math.abs(c - a), Math.abs(d - b)); };
    const C = (u, v, r) => { const [x, y] = this.xy(u, v); g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); return [x, y]; };
    const T = (u, v, s, font, col) => { const [x, y] = this.xy(u, v); g.font = font; g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); };
    const fu = this.fretU, sv = this.strV, A = this.A, Cw = this.C;
    const neck0 = fu[0], neck1 = fu[this.nF];
    const vTop = sv[0] < sv[5] ? sv[0] : sv[5], vBot = sv[0] < sv[5] ? sv[5] : sv[0];
    const pad = this.gap * 0.6;
    // wood
    g.fillStyle = '#2a1d14'; R(neck0, vTop - pad, neck1, vBot + pad);
    // strum zone (sound hole side)
    g.fillStyle = '#151722'; R(A - this.zone, 0, A, Cw);
    {
      const [x, y] = this.xy(A - this.zone / 2, Cw / 2);
      g.beginPath(); g.arc(x, y, Math.min(this.zone, Cw) * 0.32, 0, Math.PI * 2); g.fillStyle = '#0b0c12'; g.fill();
      g.strokeStyle = '#3a3d55'; g.lineWidth = 3; g.stroke();
      if (this.land) T(A - this.zone / 2, Cw - 14, 'anschlagen ↕', '600 12px system-ui', '#8a8fb0');
      else T(A - 16, Cw / 2, 'anschlagen ↔', '600 12px system-ui', '#8a8fb0');
    }
    // inlays
    g.fillStyle = '#d8cbb2';
    for (let k = 1; k <= this.nF; k++) {
      const f = this.start - 1 + k, u = (fu[k - 1] + fu[k]) / 2;
      if ([3, 5, 7, 9, 15, 17].includes(f)) { C(u, (vTop + vBot) / 2, this.gap * 0.18); g.fill(); }
      if (f === 12) { C(u, vTop + this.gap * 1.5, this.gap * 0.16); g.fill(); C(u, vBot - this.gap * 1.5, this.gap * 0.16); g.fill(); }
    }
    // frets + numbers
    for (let k = 0; k <= this.nF; k++) {
      const nut = k === 0 && this.start === 1;
      g.strokeStyle = nut ? '#efe6d2' : '#b9bccb'; g.lineWidth = nut ? 9 : 3;
      L(fu[k], vTop - pad, fu[k], vBot + pad);
      if (k) T((fu[k - 1] + fu[k]) / 2, Cw - 9, String(this.start - 1 + k), '800 12px system-ui', '#d8cbb2');
    }
    // strings (vibrating when plucked)
    const now = performance.now();
    for (let s = 0; s < 6; s++) {
      const age = now - this.vib[s];
      const amp = age >= 0 && age < 900 ? (1 - age / 900) * 3 * Math.sin(age / 9) : 0;
      g.strokeStyle = s < 3 ? '#cdb58e' : '#e4e6ee'; g.lineWidth = 1.2 + (5 - s) * 0.45;
      L(0, sv[s] + amp, A, sv[s] + amp);
      // open / muted markers at the head
      const tg = this.target ? this.target.v.frets[s] : (this.muted.has(s) ? -1 : 0);
      const mx = this.head / 2;
      if (tg < 0 || (this.muted.has(s) && !this.target)) T(mx, sv[s], '×', '800 20px system-ui', '#ef4444');
      else if (tg === 0 && (this.showHint || !this.target)) { C(mx, sv[s], 7); g.strokeStyle = '#9aa0c0'; g.lineWidth = 2; g.stroke(); }
      T(mx, sv[s] - this.gap * 0.42, STRING_NAMES[s], '600 9px system-ui', '#6b7090');
    }
    if (this.start > 1) T(this.head / 2, Cw - 9, this.start + '.', '800 12px system-ui', '#f5a524');
    const center = (f) => { const k = f - this.start + 1; return k >= 1 && k <= this.nF ? (fu[k - 1] + fu[k] * 2) / 3 : null; };
    const chk = this.check();
    // target (ghost dots with finger numbers)
    const showT = this.target && (this.showHint || this.solvedAt);
    const fr = this.fretted();
    if (showT) {
      const v = this.target.v;
      if (v.barre) {
        const u = center(v.barre.fret);
        if (u != null) {
          g.fillStyle = 'rgba(116,104,255,.35)';
          const a = sv[v.barre.from], b = sv[v.barre.to];
          const [x1, y1] = this.xy(u - this.gap * 0.32, Math.min(a, b) - this.gap * 0.32), [x2, y2] = this.xy(u + this.gap * 0.32, Math.max(a, b) + this.gap * 0.32);
          g.beginPath(); g.roundRect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1), this.gap * 0.32); g.fill();
        }
      }
      v.frets.forEach((f, s) => {
        if (f <= 0) return;
        const u = center(f);
        if (u == null) return;
        const good = fr[s] === f;
        C(u, sv[s], this.gap * 0.36);
        g.fillStyle = good ? 'rgba(34,197,94,.9)' : 'rgba(116,104,255,.28)'; g.fill();
        g.strokeStyle = good ? '#22c55e' : '#7468ff'; g.lineWidth = 2.5; g.stroke();
        if (v.fingers[s]) T(u, sv[s], String(v.fingers[s]), `800 ${Math.round(this.gap * 0.38)}px system-ui`, good ? '#fff' : '#c9c4ff');
      });
    }
    // fingers
    for (const t of this.touches.values()) {
      if (t.zone !== 'neck' || t.f == null || !t.strings.length) continue;
      const u = center(t.f);
      const bad = chk && t.strings.some((s) => chk.res[s] === 'wrong');
      for (const s of t.strings) {
        C(u, sv[s], this.gap * 0.3);
        const ok = this.target && this.target.v.frets[s] === t.f;
        g.fillStyle = bad ? '#ef4444' : ok ? '#22c55e' : '#f5a524'; g.fill();
        T(u, sv[s], rootName(STD[s] + t.f, this.naming()), `800 ${Math.round(this.gap * 0.26)}px system-ui`, '#111');
      }
    }
    // per-string hints at the strum side
    if (chk && this.touches.size && !this.solvedAt) {
      chk.res.forEach((st, s) => {
        if (st === 'wrong') T(A - this.zone - 14, sv[s], '!', '900 16px system-ui', '#ef4444');
        if (st === 'missing' && this.showHint) T(A - this.zone - 14, sv[s], '•', '900 16px system-ui', '#f5a524');
      });
    }
    if (this.solvedAt) { g.fillStyle = 'rgba(34,197,94,.10)'; R(neck0, vTop - pad, neck1, vBot + pad); }
    if (this.nextPreview && this.queue) {
      const nx = this.queue[(this.idx + 1) % this.queue.length];
      T((neck0 + neck1) / 2, (vTop + vBot) / 2, '→ ' + chordName(nx[0], nx[1], this.naming()), '800 34px system-ui', 'rgba(255,255,255,.25)');
    }
  }
}
