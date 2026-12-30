// "Noten erkennen": looking at the sheet. Zoom, sliding, leafing, the whole screen. The page itself is drawn by js/app.js, this module
// only moves the picture and asks for a finer one when it is enlarged.
/**
 * H: { stage, canvas, can() → may be moved now, pages() → number, cur() → shown page, go(i), fine(px) → draws the page again with this many
 *      pixels on its long side if that is worth it, full(on) }
 */
export function sheetView(H) {
  const { stage, canvas: c } = H, P = new Map(), $ = (s) => stage.querySelector(s), MAX = 6; let k = 1, x = 0, y = 0, g = null, moved = false, sharp = 0, keep = null, turnAt = 0, tap = null, slack = 0;
  const box = () => { const w = c.offsetWidth, h = c.offsetHeight, s = Math.min(w / c.width, h / c.height) || 1, iw = c.width * s, ih = c.height * s; return { w, h, iw, ih, ix: (w - iw) / 2, iy: (h - ih) / 2 }; }; // the sheet inside its box
  const wide = () => { const b = box(); return Math.max(1, Math.min(MAX, b.w / (b.iw || 1))); };
  const put = () => {
    const b = box(), side = (v, w, o, i) => (i * k <= w ? (w - w * k) / 2 : Math.min(-o * k, Math.max(w - (o + i) * k, v))); x = side(x, b.w, b.ix, b.iw); y = side(y, b.h, b.iy, b.ih);
    c.style.transformOrigin = '0 0'; c.style.transform = k > 1 ? `translate(${x}px, ${y}px) scale(${k})` : ''; stage.classList.toggle('zoomed', k > 1); show();
    clearTimeout(sharp); if (k > 1.2) sharp = setTimeout(() => { const b2 = box(); if (k > 1.2) H.fine(Math.round(Math.max(b2.iw, b2.ih) * k * Math.min(2, devicePixelRatio || 1))); }, 260);
  };
  const show = () => { const p = $('[data-z=pct]'), w = $('[data-z=wide]'); if (p) p.textContent = Math.round(k * 100) + ' %'; if (w) { const on = k > 1; w.classList.toggle('on', on); w.title = on ? 'Ganze Seite zeigen' : 'So breit wie das Fenster'; w.setAttribute('aria-label', w.title); w.querySelector('use').setAttribute('href', on ? '#i-file' : '#i-search'); } $('[data-z=out]').disabled = k <= 1; $('[data-z=in]').disabled = k >= MAX; };
  const to = (n, px, py) => { n = Math.max(1, Math.min(MAX, n)); x = px - ((px - x) * n) / k; y = py - ((py - y) * n) / k; k = n; put(); };
  const mid0 = () => [c.offsetWidth / 2, c.offsetHeight / 2], step = (f) => to(k * f < 1.08 ? 1 : k * f, ...mid0());
  const big = () => { if (k > 1) return reset(); const w = wide(); k = w > 1.25 ? w : 2; x = (c.offsetWidth * (1 - k)) / 2; y = 0; put(); };
  const at = (e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left + x, e.clientY - r.top + y]; }; // in the box without zoom
  const mid = () => { const [a, b] = [...P.values()]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1])]; };
  const reset = () => { clearTimeout(sharp); k = 1; x = y = 0; put(); };
  // another page keeps the size; going back it starts at the bottom
  const leaf = (d, end = false) => { const i = H.cur() + d; if (i < 0 || i >= H.pages()) return false; keep = end ? -1e9 : 0; H.go(i); return true; };
  let sx = null; const slide = (px, soft) => { c.style.transition = soft ? 'transform .16s ease-out' : ''; c.style.transform = px ? `translateX(${px}px)` : ''; };
  c.addEventListener('pointerdown', (e) => { if (!H.can()) return; if (!P.size) moved = false; P.set(e.pointerId, at(e)); g = P.size === 2 ? mid() : null; if (g) moved = true; });
  c.addEventListener('pointermove', (e) => {
    const o = P.get(e.pointerId); if (!o || !H.can()) return; const n = at(e);
    if (P.size === 2 && g) { P.set(e.pointerId, n); const m = mid(); x += m[0] - g[0]; y += m[1] - g[1]; to((k * m[2]) / Math.max(1, g[2]), m[0], m[1]); g = m; return; }
    // not enlarged: the page follows the finger sideways and gives way to the next one
    if (k === 1 && P.size === 1 && H.pages() > 1) { const dx = n[0] - o[0]; if (sx == null && Math.abs(dx) > 9 && Math.abs(dx) > Math.abs(n[1] - o[1])) { sx = dx; moved = true; try { c.setPointerCapture(e.pointerId); } catch (er) { /* gone */ } } if (sx != null) { sx = dx; slide((dx < 0 ? H.cur() < H.pages() - 1 : H.cur() > 0) ? dx : dx / 4); } return; }
    if (k > 1 && (moved || Math.hypot(n[0] - o[0], n[1] - o[1]) > 8)) { if (!moved) { moved = true; try { c.setPointerCapture(e.pointerId); } catch (er) { /* gone */ } } x += n[0] - o[0]; y += n[1] - o[1]; P.set(e.pointerId, n); put(); }
  });
  const up = (e) => {
    P.delete(e.pointerId); g = null; if (sx == null) return; const d = sx, i = H.cur() + (d < 0 ? 1 : -1), w = c.offsetWidth; sx = null;
    if (e.type === 'pointerup' && Math.abs(d) > Math.min(70, w * 0.18) && i >= 0 && i < H.pages()) { slide(d < 0 ? -w : w, true); setTimeout(() => { slide(0); H.go(i); }, 150); } else { slide(0, true); setTimeout(() => slide(0), 170); }
  }; ['pointerup', 'pointercancel'].forEach((t) => window.addEventListener(t, up));
  c.addEventListener('click', (e) => {
    if (moved) { e.stopImmediatePropagation(); moved = false; tap = null; return; } // the click after a move is none
    if (!H.can() || stage.parentElement.closest('.omr-has')) return; // there a tap opens the note
    const now = e.timeStamp; if (tap && now - tap.t < 350 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 30) { tap = null; if (k > 1) reset(); else to(2.5, ...at(e)); } else tap = { t: now, x: e.clientX, y: e.clientY };
  });
  // the wheel scrolls through the pages like in any PDF viewer, with Strg it changes the size
  c.addEventListener('wheel', (e) => {
    if (!H.can()) return; e.preventDefault(); const px = e.deltaMode === 1 ? 30 : e.deltaMode === 2 ? 400 : 1; if (e.ctrlKey || e.metaKey) { const [a, b] = at(e); to(k * Math.exp((-e.deltaY * px) / 300), a, b); return; }
    const y0 = y, x0 = x; if (k > 1) { x -= (e.shiftKey ? e.deltaY : e.deltaX) * px; if (!e.shiftKey) y -= e.deltaY * px; put(); if (Math.abs(y - y0) > 0.5 || Math.abs(x - x0) > 0.5) { slack = 0; turnAt = e.timeStamp; return; } }
    if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.timeStamp - turnAt < 350) return; slack = Math.sign(slack) === Math.sign(e.deltaY) ? slack + e.deltaY * px : e.deltaY * px; if (Math.abs(slack) < 60) return; const d = Math.sign(slack); slack = 0; turnAt = e.timeStamp; leaf(d, d < 0);
  }, { passive: false });
  const full = (on) => { document.documentElement.classList.toggle('omr-fs', on); const b = $('[data-z=full]'); b.classList.toggle('on', on); b.title = on ? 'Vollbild beenden' : 'Vollbild'; b.setAttribute('aria-label', b.title); if (H.full) H.full(on); reset(); };
  const isFull = () => document.documentElement.classList.contains('omr-fs');
  stage.addEventListener('click', (e) => { const b = e.target.closest('[data-z]'); if (!b) return; ({ in: () => step(1.35), out: () => step(1 / 1.35), wide: big, full: () => full(!isFull()), pct: reset })[b.dataset.z](); });
  if (window.ResizeObserver) new ResizeObserver(() => { if (c.offsetWidth) put(); }).observe(stage);
  return {
    // called when a page is drawn: a new page starts at its top in the same size, everything else shows the whole sheet
    zoom0: () => { if (keep != null && k > 1) { y = keep; keep = null; put(); } else { keep = null; reset(); } },
    keep: () => { if (k > 1) keep = 0; }, full, isFull,
    key(e) { // true: used
      if (!H.can() || e.altKey) return false; const z = e.key, page = c.offsetHeight * 0.85;
      if (z === 'Escape' && isFull()) { full(false); return true; } if (z === 'Escape' && k > 1) { reset(); return true; } if (e.ctrlKey || e.metaKey) { if (z === '0') { reset(); return true; } if (z === '+' || z === '=') { step(1.35); return true; } if (z === '-') { step(1 / 1.35); return true; } return false; }
      if (z === '+') { step(1.35); return true; } if (z === '-') { step(1 / 1.35); return true; } if (z === 'Home') { keep = 0; H.go(0); return true; } if (z === 'End') { keep = 0; H.go(H.pages() - 1); return true; }
      if (z === 'ArrowRight') { if (k > 1) { x -= 80; put(); return true; } return leaf(1); } if (z === 'ArrowLeft') { if (k > 1) { x += 80; put(); return true; } return leaf(-1); }
      const d = z === 'PageDown' ? -page : z === 'PageUp' ? page : z === 'ArrowDown' ? -90 : z === 'ArrowUp' ? 90 : 0; if (!d) return false; const y0 = y; if (k > 1) { y += d; put(); } if (k === 1 || Math.abs(y - y0) < 1) { if (k === 1 && !/^Page/.test(z)) return false; return leaf(d < 0 ? 1 : -1, d > 0); } return true;
    },
  };
}
