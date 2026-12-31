// Conducting: tap the beat and the music follows. A tap is a beat; until the next one comes the music plays on in the tempo tapped so far,
// at the beat itself it waits. What is held stays until the beat it ends on, so slowing down and a fermata work by themselves.

/** which note value is one beat (part of a whole note): the usual one, or twice / half as often */
export function unitOf(s, often = 1) {
  const q = (s.spw / 4) || 0.5; let u = 1 / s.den; // seconds for a quarter
  if (s.den >= 8 && s.num % 3 === 0 && s.num > 3 && s.spw / 8 < 0.36) u = 3 / s.den; // 6/8, 9/8, 12/8
  else if (s.den >= 8 && s.num === 3 && s.spw / 8 < 0.3) u = 3 / 8;
  else if (s.num === 3 && s.den === 4 && q < 0.33) u = 3 / 4; // fast waltz: one beat a bar
  else if (s.num === 4 && s.den === 4 && q < 0.33) u = 1 / 2;
  return u / often;
}
/** the beats from one step of the player to another: [{ t, ev: [[step, time after the beat]], n: number in the bar, of, meas }]; t and times in seconds at the written tempo */
export function beatsOf(sc, from = 0, to = sc.steps.length, often = 1) {
  const out = [], St = sc.steps; let bar = null, last = null;
  for (let i = from; i < to; i++) {
    const s = St[i], len = s.measEnd - s.measStart, full = s.num / s.den, miss = s.meas === 0 && len < full - 1e-6 ? full - len : 0;
    if (s.fast) { if (last) last.ev.push([i, s.t - last.t]); continue; } // grace notes and the like go with what is there
    const pos = s.ts - s.measStart + miss;
    if (!bar || bar.meas !== s.meas || pos < bar.pos - 1e-6) bar = { meas: s.meas, u: unitOf(s, often), k: -1 }; bar.pos = pos;
    const u = bar.u, end = pos + s.dur, of = Math.max(1, Math.ceil((miss + len) / u - 1e-6));
    for (let k = Math.floor(pos / u + 1e-6); k * u < end - 1e-6; k++) if (k > bar.k) { bar.k = k; const off = k * u - pos, t = off >= 0 ? s.t + sc.secFrom(s, off) : s.t + off * s.spw; last = { t, ev: [], n: k + 1, of, meas: s.meas, len: u * s.spw }; out.push(last); }
    const b = [...out].reverse().find((q) => q.t <= s.t + 1e-6) || last; b.ev.push([i, Math.max(0, s.t - b.t)]);
  }
  const e = to < St.length ? St[to].t : sc.totalT; out.forEach((b, i) => { b.d = Math.max(0.05, i + 1 < out.length && out[i + 1].t > b.t ? out[i + 1].t - b.t : i + 1 < out.length ? b.len : Math.max(b.len, e - b.t)); });
  return out;
}

const AHEAD = 0.05, IDLE = 25;
export class Conductor {
  constructor(score, hooks = {}) { this.score = score; this.hooks = hooks; this.often = 1; this.on = false; }
  get now() { return this.score.engine.now; }
  start(from) {
    const S = this.score, [a, b] = S.loop.on ? S.loopRange() : [0, S.steps.length]; this.range = [a, b]; this.beats = beatsOf(S, from, b, this.often);
    this.i = -1; this.rate0 = S.rate; this.ratio = 1 / S.rate; this.lastTap = null; this.at = null; this.held = []; this.gain = 1; this.on = true; this.left = [];
    S.engine.hold = (t, dur, rel) => this.keep(t, dur, rel); clearInterval(this.timer); this.timer = setInterval(() => this.tick(), 20); this.say();
  }
  stop() { if (!this.on) return; this.on = false; clearInterval(this.timer); const S = this.score; S.engine.hold = null; S.rate = this.rate0; this.held = []; this.say(); }
  /** a note that lasts to the next beat or longer ends when that beat has come */
  keep(t, dur, rel) {
    const b = this.beats[this.i]; if (!this.on || !b || this.at == null) return false;
    const R = this.score.rate, end = this.off + (t - this.when) * R + dur * R; if (end < b.d * 0.93) return false; // over before the next beat
    let j = this.i + 1, left = end - b.d; while (j < this.beats.length && left > this.beats[j].d * 0.93) left -= this.beats[j++].d; // the beat in which it ends
    this.held.push({ j, left: Math.max(0, left), rel }); return true;
  }
  /** one beat. g: how large, 0 … 1 (0.5 = as written) */
  beat(g = 0.5) {
    if (!this.on) return; const w = this.now, dt = this.lastTap == null ? null : w - this.lastTap; if (dt != null && dt < 0.13) return; // bounced
    this.lastTap = w; this.gain = Math.pow(2.6, Math.max(0, Math.min(1, g)) * 1.4 - 0.7);
    if (this.i < 0 && !this.ready) { this.ready = true; this.say(); return; } // the upbeat of the hand: only now is a tempo known
    const b = this.beats[this.i], first = this.i < 0, d = first ? this.beats[0].d : b.d;
    if (dt != null) { const r = dt / d, want = this.ratio; if (first) this.ratio = Math.max(0.25, Math.min(5, r)); else if (r < want * 1.9) this.ratio = Math.max(0.2, Math.min(6, want * 0.35 + r * 0.65)); } // much longer: a fermata, no new tempo
    if (b) this.flush(w); this.i++; this.ready = false;
    const n = this.beats[this.i];
    if (!n) { if (this.score.loop.on) { this.beats = beatsOf(this.score, this.range[0], this.range[1], this.often); this.release(w, true); this.i = 0; this.go(w); } else this.end(w); return; }
    this.go(w);
  }
  go(w) { this.at = w; this.left = [...this.beats[this.i].ev]; this.score.rate = 1 / this.ratio; this.release(w); this.tick(); this.say(); }
  /** a beat that comes early: what is left of the last one sounds at once */
  flush(w) { const L = this.left; this.left = []; L.forEach(([s, o], k) => this.step(s, o, w + Math.min(0.03, k * 0.012))); }
  step(s, o, when) { this.off = o; this.when = when; this.score.scheduleStep(s, when); }
  release(w, all = false) { this.held = this.held.filter((h) => { if (!all && h.j > this.i) return true; h.rel(w + (all ? 0.03 : Math.max(0.03, h.left * this.ratio * 0.97))); return false; }); }
  tick() {
    if (!this.on) return; const w = this.now; if (this.at == null) return;
    this.score.engine.autoUntil = Math.max(this.score.engine.autoUntil || 0, w + 0.5);
    while (this.left.length && this.at + this.left[0][1] * this.ratio <= w + AHEAD) { const [s, o] = this.left.shift(); this.step(s, o, Math.max(w, this.at + o * this.ratio)); }
    const b = this.beats[this.i]; if (this.i === this.beats.length - 1 && !this.score.loop.on && w > this.at + b.d * this.ratio + 5) this.end(w); else if (w > this.lastTap + IDLE) this.score.pause();
  }
  end(w) { this.release(w, true); this.score.pause(); this.score.seek(0); this.hooks.end && this.hooks.end(); }
  /** what the surface shows */
  state() { const n = this.beats && this.beats[Math.max(0, this.i)], x = this.beats && this.beats[this.i + 1]; return { on: this.on, ready: !!this.ready, run: this.i >= 0, n: n ? n.n : 1, of: n ? n.of : 4, meas: n ? n.meas : 0, next: x ? x.n : 0, bpm: this.i >= 0 && n ? Math.round(60 / (n.len * this.ratio)) : 0, g: this.gain }; }
  say() { this.hooks.show && this.hooks.show(this.state()); }
}

/** the surface to conduct on: over the lower part of the notes */
export function conductPad({ box, score, settings, save, ico }) {
  const el = document.createElement('div'); el.className = 'cd-pad hidden'; el.innerHTML = `<div class="cd-top"><span class="cd-b" aria-hidden="true"></span><b class="cd-t"></b><select class="cd-o" aria-label="Wie oft schlagen"><option value="1">jeden Schlag</option><option value="2">doppelt so oft</option><option value="0.5">halb so oft</option></select><button class="btn icon ghost cd-x" type="button" aria-label="Schließen" title="Schließen">${ico('x')}</button></div><div class="cd-f" role="button" tabindex="0" aria-label="Schlagfläche"><i></i><span></span><small>oben laut · unten leise</small></div>`; box.appendChild(el);
  const q = (s) => el.querySelector(s), F = q('.cd-f'); let cd = null;
  const draw = (s) => {
    q('.cd-b').innerHTML = Array.from({ length: Math.min(12, s.of) }, (_, i) => `<i class="${s.run && i + 1 === s.n ? 'on' : ''}"></i>`).join('');
    q('.cd-t').textContent = s.run && s.on ? `${s.bpm} BPM` : ''; q('.cd-f span').textContent = !s.on ? 'Tippe zum Beginnen' : !s.run ? (s.ready ? 'Jetzt der erste Schlag' : 'Gib einen Schlag vor') : String(s.n);
    F.classList.toggle('run', s.run && s.on); if (s.on && (s.run || s.ready)) { F.classList.remove('hit'); void F.offsetWidth; F.classList.add('hit'); }
  };
  cd = score.conductor = new Conductor(score, { show: draw }); cd.often = +settings.cdOften || 1; q('.cd-o').value = String(cd.often);
  q('.cd-o').onchange = (e) => { cd.often = settings.cdOften = +e.target.value; save(); if (score.active) score.pause(); };
  const tap = async (g) => { if (!score.playing) { if (score.active || !score.steps.length) return; score.resetStats(); await score.play(); if (!cd.on) return; } cd.beat(g); };
  F.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); const r = F.getBoundingClientRect(); F.style.setProperty('--x', ((e.clientX - r.left) / r.width) * 100 + '%'); F.style.setProperty('--y', ((e.clientY - r.top) / r.height) * 100 + '%'); tap(1 - (e.clientY - r.top) / r.height); });
  q('.cd-x').onclick = () => el.dispatchEvent(new CustomEvent('off'));
  draw({ on: false, run: false, of: 4, n: 1 });
  return { el, tap, show: (on) => { el.classList.toggle('hidden', !on); if (on) draw(cd.state()); }, on: () => !el.classList.contains('hidden') };
}
