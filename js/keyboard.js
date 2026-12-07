// Touch-friendly piano keyboard with multi-touch, glissando, mini-map navigator.
import { isBlack } from './theory.js';

const BLACK_SHIFT = { 1: -0.12, 3: 0.12, 6: -0.15, 8: 0, 10: 0.15 };

export class Keyboard {
  constructor(root, opts = {}) {
    this.root = root;
    this.low = opts.low ?? 21;
    this.high = opts.high ?? 108;
    this.whiteW = opts.whiteW ?? 44;
    this.velocityByY = opts.velocityByY ?? true;
    this.onPress = opts.onPress || (() => {});
    this.onRelease = opts.onRelease || (() => {});
    this.labelFn = opts.labelFn || (() => '');
    this.scrollX = 0;
    this.pointers = new Map(); // pointerId -> midi
    this.keyEls = new Map();
    this.marks = new Map(); // cls -> Map(midi -> count)
    this.build();
    const start = opts.startMidi ?? 48;
    requestAnimationFrame(() => this.scrollToMidi(start));
  }

  build() {
    this.root.innerHTML = '';
    this.root.classList.add('kb-wrap');
    this.nav = document.createElement('canvas');
    this.nav.className = 'kb-nav';
    this.viewport = document.createElement('div');
    this.viewport.className = 'kb-viewport';
    this.inner = document.createElement('div');
    this.inner.className = 'kb';
    this.viewport.appendChild(this.inner);
    this.root.append(this.nav, this.viewport);

    this.whites = [];
    this.blacks = [];
    for (let m = this.low; m <= this.high; m++) {
      if (!isBlack(m)) this.whites.push(m);
    }
    this.layout();
    this.bindEvents();
    new ResizeObserver(() => { this.clampScroll(); this.drawNav(); }).observe(this.viewport);
  }

  layout() {
    const W = this.whiteW;
    const BW = W * 0.62;
    this.inner.innerHTML = '';
    this.keyEls.clear();
    this.blacks = [];
    this.inner.style.width = this.whites.length * W + 'px';
    this.whites.forEach((m, i) => {
      const el = document.createElement('div');
      el.className = 'key white';
      el.style.left = i * W + 'px';
      el.style.width = W + 'px';
      el.dataset.midi = m;
      const lab = document.createElement('span');
      lab.className = 'lbl';
      el.appendChild(lab);
      this.inner.appendChild(el);
      this.keyEls.set(m, el);
    });
    for (let m = this.low; m <= this.high; m++) {
      if (!isBlack(m)) continue;
      const wi = this.whites.indexOf(m - 1);
      if (wi < 0) continue;
      const left = (wi + 1) * W - BW / 2 + BLACK_SHIFT[m % 12] * BW;
      const el = document.createElement('div');
      el.className = 'key black';
      el.style.left = left + 'px';
      el.style.width = BW + 'px';
      el.dataset.midi = m;
      const lab = document.createElement('span');
      lab.className = 'lbl';
      el.appendChild(lab);
      this.inner.appendChild(el);
      this.keyEls.set(m, el);
      this.blacks.push({ m, left, w: BW });
    }
    this.updateLabels();
    // restore marks
    for (const [cls, map] of this.marks) for (const [m, c] of map) if (c > 0) this.keyEls.get(m)?.classList.add(cls);
  }

  setWhiteWidth(w) {
    const center = this.centerMidiFloat();
    this.whiteW = Math.max(18, Math.min(110, w));
    this.layout();
    this.scrollToWhiteIndex(center - this.visibleWhites() / 2);
  }

  setLabels(fn) { this.labelFn = fn; this.updateLabels(); }

  updateLabels() {
    for (const [m, el] of this.keyEls) {
      const t = this.labelFn(m) || '';
      const lab = el.firstChild;
      if (lab.textContent !== t) lab.textContent = t;
    }
  }

  visibleWhites() { return this.viewport.clientWidth / this.whiteW; }

  centerMidiFloat() { return (this.scrollX + this.viewport.clientWidth / 2) / this.whiteW; }

  maxScroll() { return Math.max(0, this.whites.length * this.whiteW - this.viewport.clientWidth); }

  clampScroll() { this.setScroll(this.scrollX); }

  setScroll(x) {
    this.scrollX = Math.max(0, Math.min(this.maxScroll(), x));
    this.inner.style.transform = `translate3d(${-this.scrollX}px,0,0)`;
    this.drawNav();
  }

  scrollToWhiteIndex(i) { this.setScroll(i * this.whiteW); }

  scrollToMidi(m) {
    let wi = this.whites.indexOf(isBlack(m) ? m - 1 : m);
    if (wi < 0) wi = 0;
    this.scrollToWhiteIndex(wi);
  }

  scrollOctave(dir) {
    const target = this.scrollX + dir * 7 * this.whiteW;
    this.animateScroll(target);
  }

  animateScroll(target) {
    const from = this.scrollX;
    const to = Math.max(0, Math.min(this.maxScroll(), target));
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / 220);
      const e = 1 - Math.pow(1 - k, 3);
      this.setScroll(from + (to - from) * e);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // make sure all given notes are visible
  ensureVisible(midis) {
    if (!midis.length) return;
    const xs = midis.map((m) => this.xOf(m));
    const minX = Math.min(...xs) - this.whiteW * 0.5;
    const maxX = Math.max(...xs) + this.whiteW * 1.5;
    const vw = this.viewport.clientWidth;
    if (minX >= this.scrollX && maxX <= this.scrollX + vw) return;
    let target;
    if (maxX - minX > vw) target = (minX + maxX) / 2 - vw / 2;
    else if (minX < this.scrollX) target = minX - this.whiteW;
    else target = maxX - vw + this.whiteW;
    this.animateScroll(target);
  }

  xOf(m) {
    const wi = this.whites.indexOf(isBlack(m) ? m - 1 : m);
    return wi * this.whiteW + (isBlack(m) ? this.whiteW : 0);
  }

  keyAt(clientX, clientY) {
    const r = this.viewport.getBoundingClientRect();
    const x = clientX - r.left + this.scrollX;
    const y = clientY - r.top;
    const h = r.height;
    if (y < 0 || y > h || x < 0) return null;
    const blackH = h * 0.62;
    if (y < blackH) {
      for (const b of this.blacks) {
        if (x >= b.left && x < b.left + b.w) return { midi: b.m, vel: this.vel(y / blackH) };
      }
    }
    const wi = Math.floor(x / this.whiteW);
    const m = this.whites[wi];
    if (m == null) return null;
    return { midi: m, vel: this.vel(y / h) };
  }

  vel(ratio) {
    if (!this.velocityByY) return 0.75;
    return Math.max(0.25, Math.min(1, 0.3 + ratio * 0.75));
  }

  bindEvents() {
    const vp = this.viewport;
    const down = (e) => {
      e.preventDefault();
      try { vp.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      const k = this.keyAt(e.clientX, e.clientY);
      if (!k) return;
      this.pointers.set(e.pointerId, k.midi);
      this.onPress(k.midi, k.vel);
    };
    const move = (e) => {
      if (!this.pointers.has(e.pointerId)) return;
      e.preventDefault();
      const k = this.keyAt(e.clientX, e.clientY);
      const cur = this.pointers.get(e.pointerId);
      const nm = k ? k.midi : null;
      if (nm === cur) return;
      if (cur != null) this.onRelease(cur);
      if (nm != null) this.onPress(nm, k.vel);
      this.pointers.set(e.pointerId, nm);
    };
    const up = (e) => {
      if (!this.pointers.has(e.pointerId)) return;
      const cur = this.pointers.get(e.pointerId);
      this.pointers.delete(e.pointerId);
      if (cur != null) this.onRelease(cur);
    };
    vp.addEventListener('pointerdown', down);
    vp.addEventListener('pointermove', move);
    vp.addEventListener('pointerup', up);
    vp.addEventListener('pointercancel', up);
    vp.addEventListener('lostpointercapture', up);
    vp.addEventListener('contextmenu', (e) => e.preventDefault());
    vp.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.setScroll(this.scrollX + (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY));
    }, { passive: false });

    // navigator: tap / drag to scroll
    const navMove = (e) => {
      const r = this.nav.getBoundingClientRect();
      const frac = (e.clientX - r.left) / r.width;
      const total = this.whites.length * this.whiteW;
      this.setScroll(frac * total - this.viewport.clientWidth / 2);
    };
    let navDrag = false;
    this.nav.addEventListener('pointerdown', (e) => { navDrag = true; this.nav.setPointerCapture(e.pointerId); navMove(e); });
    this.nav.addEventListener('pointermove', (e) => { if (navDrag) navMove(e); });
    const navUp = () => { navDrag = false; };
    this.nav.addEventListener('pointerup', navUp);
    this.nav.addEventListener('pointercancel', navUp);
  }

  releaseAll() {
    for (const [, m] of this.pointers) if (m != null) this.onRelease(m);
    this.pointers.clear();
  }

  setMark(midi, cls, on) {
    if (!this.marks.has(cls)) this.marks.set(cls, new Map());
    const map = this.marks.get(cls);
    const c = (map.get(midi) || 0) + (on ? 1 : -1);
    if (c <= 0) map.delete(midi); else map.set(midi, c);
    const el = this.keyEls.get(midi);
    if (el) el.classList.toggle(cls, c > 0);
    if (cls !== 'down') this.drawNavSoon();
  }

  clearMarks(cls) {
    const map = this.marks.get(cls);
    if (!map) return;
    for (const m of map.keys()) this.keyEls.get(m)?.classList.remove(cls);
    map.clear();
    this.drawNavSoon();
  }

  flash(midi, cls, ms = 350) {
    const el = this.keyEls.get(midi);
    if (!el) return;
    el.classList.add(cls);
    setTimeout(() => el.classList.remove(cls), ms);
  }

  drawNavSoon() {
    if (this._navPending) return;
    this._navPending = true;
    requestAnimationFrame(() => { this._navPending = false; this.drawNav(); });
  }

  drawNav() {
    const c = this.nav;
    const dpr = window.devicePixelRatio || 1;
    const w = c.clientWidth, h = c.clientHeight;
    if (!w || !h) return;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    const g = c.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    const n = this.whites.length;
    const ww = w / n;
    g.fillStyle = '#e9e9ee';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#9a9aa6';
    for (let i = 1; i < n; i++) g.fillRect(i * ww, 0, 0.5, h);
    // C markers
    g.fillStyle = '#5b6cff55';
    this.whites.forEach((m, i) => { if (m % 12 === 0) g.fillRect(i * ww, h - 3, ww, 3); });
    g.fillStyle = '#22222a';
    for (const b of this.blacks) g.fillRect((b.left / this.whiteW) * ww, 0, (b.w / this.whiteW) * ww, h * 0.6);
    // marks
    const colors = { 'mark-r': '#2ecc71', 'mark-l': '#3d8bff', 'mark-auto': '#ff9f1a' };
    for (const [cls, col] of Object.entries(colors)) {
      const map = this.marks.get(cls);
      if (!map) continue;
      g.fillStyle = col;
      for (const m of map.keys()) g.fillRect((this.xOf(m) / this.whiteW) * ww - 1, h * 0.25, ww + 2, h * 0.5);
    }
    // window
    const total = n * this.whiteW;
    const x0 = (this.scrollX / total) * w;
    const x1 = ((this.scrollX + this.viewport.clientWidth) / total) * w;
    g.fillStyle = 'rgba(91,108,255,0.22)';
    g.fillRect(x0, 0, x1 - x0, h);
    g.strokeStyle = '#5b6cff';
    g.lineWidth = 2;
    g.strokeRect(x0 + 1, 1, x1 - x0 - 2, h - 2);
  }
}
