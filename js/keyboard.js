// Touch-friendly piano keyboard with multi-touch, glissando, mini-map navigator.
import { isBlack } from './theory.js';

const BLACK_SHIFT = { 1: -0.12, 3: 0.12, 6: -0.15, 8: 0, 10: 0.15 };

export class Keyboard {
  constructor(root, opts = {}) {
    this.root = root;
    this.low = opts.low ?? 21;
    this.high = opts.high ?? 108;
    this.whiteW = opts.whiteW ?? 44;
    this.visibleKeys = opts.visibleKeys ?? null; // number of white keys across the viewport
    this.onZoom = opts.onZoom || null;
    this.scrollMode = false; // drag on keys scrolls instead of playing
    this.velocityByY = opts.velocityByY ?? true;
    this.onHaptic = opts.onHaptic || null;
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
    this.fitWidth();
    this.layout();
    this.bindEvents();
    new ResizeObserver(([e]) => { this.navSize = [Math.round(e.contentRect.width), Math.round(e.contentRect.height)]; this.drawNavSoon(); }).observe(this.nav);
    new ResizeObserver(() => {
      if (this.visibleKeys && this.fitWidth()) {
        const c = this.centerMidiFloat();
        this.layout();
        this.scrollToWhiteIndex(c - this.visibleWhites() / 2);
      }
      this.clampScroll();
      this.drawNav();
    }).observe(this.viewport);
  }

  // derive key width from desired number of visible white keys; returns true if changed
  fitWidth() {
    if (!this.visibleKeys) return false;
    const vw = this.viewport.clientWidth || this.root.clientWidth || window.innerWidth;
    const w = Math.max(14, vw / this.visibleKeys);
    if (Math.abs(w - this.whiteW) < 0.5) return false;
    this.whiteW = w;
    return true;
  }

  setVisibleKeys(n) {
    const center = this.centerMidiFloat();
    this.visibleKeys = Math.max(5, Math.min(52, n));
    this.fitWidth();
    this.layout();
    this.scrollToWhiteIndex(center - this.visibleWhites() / 2);
  }

  layout() {
    const W = this.whiteW;
    const BW = W * 0.62;
    this.inner.innerHTML = '';
    this.keyEls.clear();
    this.blacks = [];
    this.inner.style.width = this.whites.length * W + 'px';
    this.inner.style.setProperty('--kw', W + 'px');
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
    this.visibleKeys = null;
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

  // allowed scroll range; two linked rows keep room for each other (limits set from outside)
  clampX(x) { const [a, b] = this.limits ? this.limits() : [0, this.maxScroll()]; return Math.max(a, Math.min(Math.max(a, b), x)); }

  setScroll(x) {
    this.scrollX = this.clampX(x);
    this.inner.style.transform = `translate3d(${-this.scrollX}px,0,0)`;
    this.drawNav();
    this.onScroll && this.onScroll();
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
    const to = this.clampX(target);
    const t0 = performance.now();
    const run = (this._anim = (this._anim || 0) + 1);
    const step = (now) => {
      if (run !== this._anim) return; // a newer movement took over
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

  isVisible(m) {
    const x = this.xOf(m);
    return x >= this.scrollX && x + this.whiteW <= this.scrollX + this.viewport.clientWidth;
  }

  // calm following: show as many of the coming notes as fit, and only move when the current ones are out of view
  showRange(now, win) {
    if (!now.length) return;
    if (now.every((m) => this.isVisible(m))) return;
    const vw = this.viewport.clientWidth - this.whiteW * 2;
    const ms = [...new Set([...(win && win.length ? win : []), ...now])].sort((a, b) => a - b);
    const lo0 = Math.min(...now), hi0 = Math.max(...now);
    // the widest run of notes that fits and contains the current notes
    let best = [lo0, hi0], bestN = -1;
    for (let i = 0, j = 0; i < ms.length; i++) {
      if (ms[i] > lo0) break;
      while (j + 1 < ms.length && this.xOf(ms[j + 1]) - this.xOf(ms[i]) <= vw) j++;
      if (ms[j] < hi0) continue;
      const n = j - i + 1;
      if (n > bestN) { bestN = n; best = [ms[i], ms[j]]; }
    }
    this.ensureVisible(bestN < 0 ? now : best);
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

  // is the point still on key m, with its rectangle widened by margin (fraction of a white key)?
  inKey(m, clientX, clientY, margin) {
    const r = this.viewport.getBoundingClientRect();
    const x = clientX - r.left + this.scrollX;
    const y = clientY - r.top;
    const pad = Math.max(margin ? 6 : 0, this.whiteW * margin);
    if (y < -pad || y > r.height + pad) return false;
    if (isBlack(m)) {
      const b = this.blacks.find((b) => b.m === m);
      return !!b && x >= b.left - pad && x < b.left + b.w + pad && y < r.height * 0.62 + pad;
    }
    const wi = this.whites.indexOf(m);
    if (wi < 0 || x < wi * this.whiteW - pad || x >= (wi + 1) * this.whiteW + pad) return false;
    // a white key's upper part between black keys: entering a black key there is a deliberate glide
    if (clientY - r.top < r.height * 0.62) {
      const s = pad / 2;
      for (const b of this.blacks) if (Math.abs(b.m - m) === 1 && x >= b.left + s && x < b.left + b.w - s && y < r.height * 0.62 - s) return false;
    }
    return true;
  }

  vel(ratio) {
    if (!this.velocityByY) return 0.75;
    return Math.max(0.25, Math.min(1, 0.3 + ratio * 0.75));
  }

  // pinch: change number of visible keys, anchored at the midpoint between the fingers
  zoomBy(keys0, ratio, midClientX) {
    const r = this.viewport.getBoundingClientRect();
    const mid = midClientX - r.left;
    const anchor = (this.scrollX + mid) / this.whiteW; // white-key index under the fingers
    const n = Math.max(5, Math.min(52, Math.round(keys0 / ratio)));
    if (n === Math.round(this.visibleKeys || 0)) return;
    this.visibleKeys = n;
    this.fitWidth();
    this.layout();
    this.setScroll(anchor * this.whiteW - mid);
    this.onZoom && this.onZoom(n);
  }

  bindEvents() {
    const vp = this.viewport;
    const drags = new Map();
    this.downAt = new Map();
    const touches = new Map(); // pointerId -> {x0, x}
    let zoom = null; // {ids, d0, keys0}
    this.pinchOnKeys = true;
    const pinchState = () => {
      if (touches.size !== 2) return null;
      const [a, b] = [...touches.values()];
      return { a, b, d: Math.abs(a.x - b.x), mid: (a.x + b.x) / 2 };
    };
    const startZoom = () => {
      const st = pinchState();
      zoom = { d0: Math.max(30, Math.abs(st.a.x0 - st.b.x0)), keys0: this.visibleKeys || this.visibleWhites() };
      // the two fingers were a gesture, not a chord: silence what they started
      for (const id of touches.keys()) {
        const m = this.pointers.get(id);
        if (m != null) this.onRelease(m);
        this.pointers.delete(id);
        this.downAt.delete(id);
      }
    };
    const down = (e) => {
      e.preventDefault();
      if (e.pointerType === 'mouse' && e.button) return;
      try { vp.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      if (e.pointerType === 'touch') touches.set(e.pointerId, { x0: e.clientX, x: e.clientX, t: e.timeStamp });
      // a third finger: this is playing, not zooming – never swallow keys
      if (zoom && touches.size > 2) zoom = null;
      if (zoom) return;
      if (this.scrollMode) {
        drags.set(e.pointerId, { x: e.clientX, s: this.scrollX });
        if (touches.size === 2 && this.pinchOnKeys) { drags.clear(); startZoom(); }
        return;
      }
      const k = this.keyAt(e.clientX, e.clientY);
      if (!k) return;
      this.pointers.set(e.pointerId, k.midi);
      this.downAt.set(e.pointerId, { x: e.clientX, y: e.clientY, glide: false });
      this.onPress(k.midi, k.vel);
      if (e.pointerType === 'touch') this.onHaptic?.(k.vel);
    };
    const move = (e) => {
      const t = touches.get(e.pointerId);
      if (t) t.x = e.clientX;
      if (zoom) {
        e.preventDefault();
        const st = pinchState();
        if (st) this.zoomBy(zoom.keys0, Math.max(20, st.d) / zoom.d0, st.mid);
        return;
      }
      // detect a pinch: two fingers moving apart / together in opposite directions
      // (only right after both fingers came down together – later it is two hands playing and gliding)
      if (t && touches.size === 2 && this.pinchOnKeys && [...touches.values()].every((x) => e.timeStamp - x.t < 700)) {
        const st = pinchState();
        const da = st.a.x - st.a.x0, db = st.b.x - st.b.x0;
        const d0 = Math.abs(st.a.x0 - st.b.x0);
        if (Math.abs(da) > 20 && Math.abs(db) > 20 && Math.sign(da) !== Math.sign(db) && Math.abs(st.d - d0) > 50) {
          drags.clear();
          startZoom();
          return;
        }
      }
      const d = drags.get(e.pointerId);
      if (d) { e.preventDefault(); this.setScroll(d.s - (e.clientX - d.x)); return; }
      if (!this.pointers.has(e.pointerId)) return;
      if (e.pointerType === 'mouse' && !e.buttons) { up(e); return; } // let go somewhere else: the key does not follow the mouse
      e.preventDefault();
      const cur = this.pointers.get(e.pointerId);
      // a resting finger jitters and its contact point wanders: only glide to another key
      // once the finger has clearly moved, and stay on the held key near its edges
      const da = this.downAt.get(e.pointerId);
      if (da && !da.glide) {
        if (Math.hypot(e.clientX - da.x, e.clientY - da.y) < (e.pointerType === 'touch' ? 14 : 4)) return;
        da.glide = true;
      }
      if (cur != null && this.inKey(cur, e.clientX, e.clientY, e.pointerType === 'touch' ? 0.22 : 0.05)) return;
      const k = this.keyAt(e.clientX, e.clientY);
      const nm = k ? k.midi : null;
      if (nm === cur) return;
      if (cur != null) this.onRelease(cur);
      if (nm != null) { this.onPress(nm, k.vel); if (e.pointerType === 'touch') this.onHaptic?.(k.vel, true); }
      this.pointers.set(e.pointerId, nm);
    };
    const up = (e) => {
      // a capture loss mid-touch is not a lift: the finger is still down, keep the note
      if (e.type === 'lostpointercapture' && touches.has(e.pointerId)) return;
      touches.delete(e.pointerId);
      if (zoom && touches.size === 0) zoom = null;
      if (drags.delete(e.pointerId) && !drags.size) this.onScrollEnd && this.onScrollEnd();
      if (!this.pointers.has(e.pointerId)) return;
      const cur = this.pointers.get(e.pointerId);
      this.pointers.delete(e.pointerId);
      this.downAt.delete(e.pointerId);
      if (cur != null) this.onRelease(cur);
    };
    vp.addEventListener('pointerdown', down);
    vp.addEventListener('pointermove', move);
    vp.addEventListener('pointerup', up);
    vp.addEventListener('pointercancel', up);
    vp.addEventListener('lostpointercapture', up);
    vp.addEventListener('contextmenu', (e) => e.preventDefault());
    // suppress the browser's long-press gesture (and its haptic buzz after ~1 s) on held keys
    const noLong = (e) => { if (e.cancelable) e.preventDefault(); };
    vp.addEventListener('touchstart', noLong, { passive: false });
    vp.addEventListener('touchmove', noLong, { passive: false });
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
    // one finger: move window; two fingers: pinch to change number of visible keys
    const navPts = new Map();
    let pinch = null;
    this.nav.addEventListener('pointerdown', (e) => {
      navPts.set(e.pointerId, e.clientX);
      this.nav.setPointerCapture(e.pointerId);
      if (navPts.size === 2) {
        const [a, b] = [...navPts.values()];
        pinch = { d: Math.max(10, Math.abs(a - b)), keys: this.visibleKeys || this.visibleWhites() };
      } else navMove(e);
    });
    this.nav.addEventListener('pointermove', (e) => {
      if (!navPts.has(e.pointerId)) return;
      navPts.set(e.pointerId, e.clientX);
      if (pinch && navPts.size >= 2) {
        const [a, b] = [...navPts.values()];
        this.zoomBy(pinch.keys, Math.max(10, Math.abs(a - b)) / pinch.d, this.viewport.getBoundingClientRect().left + this.viewport.clientWidth / 2);
      } else if (!pinch) navMove(e);
    });
    const navUp = (e) => { const had = navPts.delete(e.pointerId); if (navPts.size < 2) pinch = null; if (had && !navPts.size) this.onScrollEnd && this.onScrollEnd(); };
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
    this.drawNavSoon();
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
    const [w, h] = this.navSize || [c.clientWidth, c.clientHeight]; // asking for the size makes the browser lay out everything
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
    // lit keys: the whole key in the overview lights up, so notes outside the big keyboard stay visible
    const colors = { down: '#a78bfa', hint: '#ffd23f', 'mark-auto': '#ff9f1a', 'mark-l': '#3d8bff', 'mark-r': '#2ecc71' };
    const lit = new Map();
    for (const [cls, col] of Object.entries(colors)) { const map = this.marks.get(cls); if (map) for (const m of map.keys()) lit.set(m, col); }
    g.fillStyle = '#e9e9ee';
    g.fillRect(0, 0, w, h);
    this.whites.forEach((m, i) => { const col = lit.get(m); if (col) { g.fillStyle = col; g.fillRect(i * ww, 0, ww, h); } });
    g.fillStyle = '#9a9aa6';
    for (let i = 1; i < n; i++) g.fillRect(i * ww, 0, 0.5, h);
    // C markers
    g.fillStyle = '#5b6cff55';
    this.whites.forEach((m, i) => { if (m % 12 === 0 && !lit.has(m)) g.fillRect(i * ww, h - 3, ww, 3); });
    for (const b of this.blacks) {
      const col = lit.get(b.m);
      g.fillStyle = col || '#22222a';
      const x = (b.left / this.whiteW) * ww, bw = (b.w / this.whiteW) * ww;
      g.fillRect(col ? x - 1 : x, 0, col ? bw + 2 : bw, h * 0.6);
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
