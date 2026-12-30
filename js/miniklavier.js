// A small piano over the sheet: one octave (or two) in a window that is moved by its bar and sized at its corner.
// For "Singen" and "Üben": a tone in between without giving away room for the whole keyboard.
const BLACK = new Set([1, 3, 6, 8, 10]);
export function setupMini({ settings, save, down, up, nameOf, ico, where, onChange = () => {} }) {
  const S = () => settings.mini || (settings.mini = {}), el = document.createElement('div'); el.id = 'miniKb'; el.className = 'mini-kb hidden'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Kleines Klavier');
  el.innerHTML = `<div class="mk-h"><button data-k="-1" title="Oktave tiefer" aria-label="Oktave tiefer">${ico('left')}</button><b></b><button data-k="1" title="Oktave höher" aria-label="Oktave höher">${ico('right')}</button><span class="mk-g" aria-hidden="true"></span><button data-k="h" title="Halten: Angetippte Töne klingen weiter, noch einmal antippen löst sie. So klingt auch mit einem Finger ein ganzer Akkord." aria-pressed="false">Halten</button><button data-k="n" title="Eine oder zwei Oktaven"></button><button data-k="x" title="Schließen" aria-label="Kleines Klavier schließen">${ico('x')}</button></div><div class="mk-k"></div><span class="mk-s" title="Größe ändern"></span>`;
  document.body.appendChild(el); const head = el.querySelector('.mk-h'), keys = el.querySelector('.mk-k'), held = new Map(), stay = new Set(); let keep = false;
  const oct = () => S().n === 2 ? 2 : 1, low = () => Math.max(24, Math.min(oct() === 2 ? 84 : 96, S().low ?? 60));
  function draw() {
    const a = low(), n = 7 * oct() + 1, W = []; let w = -1, h = '';
    for (let m = a; m <= a + 12 * oct(); m++) if (!BLACK.has(m % 12)) { w++; W.push(`<i class="mk-w" data-m="${m}" style="left:${(w / n) * 100}%;width:${100 / n}%"><em>${nameOf(m)}</em></i>`); } else h += `<i class="mk-b" data-m="${m}" style="left:${((w + 1 - 0.31) / n) * 100}%;width:${62 / n}%"></i>`;
    keys.innerHTML = W.join('') + h; head.querySelector('b').textContent = `${nameOf(a)} – ${nameOf(a + 12 * oct())}`; head.querySelector('[data-k=n]').textContent = oct() === 2 ? '1 Okt.' : '2 Okt.';
  }
  const room = () => [innerWidth, innerHeight];
  /** always wholly on the screen, also after turning the device */
  function fit() {
    const [W, H] = room(), s = S(), w = Math.max(168, Math.min(W - 8, s.w || Math.min(340, W - 24))), h = Math.max(104, Math.min(H - 8, s.h || Math.min(190, H * 0.4)));
    const x = Math.max(4, Math.min(W - w - 4, (s.x ?? 0.5) * (W - w))), y = Math.max(4, Math.min(H - h - 4, (s.y ?? 0.82) * (H - h)));
    el.style.cssText = `left:${Math.round(x)}px;top:${Math.round(y)}px;width:${Math.round(w)}px;height:${Math.round(h)}px`; el.classList.toggle('small', w / (7 * oct() + 1) < 26);
  }
  const quiet = () => { for (const m of new Set(held.values())) if (m != null) off(m); for (const m of stay) off(m); stay.clear(); held.clear(); };
  const key = (m) => keys.querySelector(`[data-m="${m}"]`), on = (m, v) => { const k = key(m); if (k) k.classList.add('on'); down(m, v); }, off = (m) => { const k = key(m); if (k) k.classList.remove('on'); up(m); };
  const at = (e) => { const r = keys.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return null; const q = document.elementsFromPoint(e.clientX, e.clientY).find((x) => x.dataset && x.dataset.m && keys.contains(x)); return q ? [+q.dataset.m, 0.45 + 0.45 * Math.min(1, (e.clientY - r.top) / r.height)] : null; };
  keys.addEventListener('pointerdown', (e) => { e.preventDefault(); if (e.button) return; try { keys.setPointerCapture(e.pointerId); } catch (x) { /* gone already */ } const q = at(e); if (keep) { if (!q) return; if (stay.delete(q[0])) off(q[0]); else { stay.add(q[0]); on(...q); } return; } held.set(e.pointerId, q ? q[0] : null); if (q) on(...q); });
  // without this some devices take several fingers for a gesture of their own and end all of them
  for (const n of ['touchstart', 'touchmove']) keys.addEventListener(n, (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  keys.addEventListener('pointermove', (e) => { if (!held.has(e.pointerId)) return; if (e.pointerType === 'mouse' && !e.buttons) { end(e); return; } const was = held.get(e.pointerId), q = at(e), m = q ? q[0] : null; if (m === was) return; held.set(e.pointerId, m); if (was != null && ![...held.values()].includes(was)) off(was); if (q) on(...q); });
  const end = (e) => { if (!held.has(e.pointerId)) return; const m = held.get(e.pointerId); held.delete(e.pointerId); if (m != null && ![...held.values()].includes(m)) off(m); };
  keys.addEventListener('pointerup', end); keys.addEventListener('pointercancel', end); el.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); });
  // moving by the bar, sizing at the corner: any width and height
  const drag = (grip, move) => {
    grip.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button') || e.button) return; e.preventDefault(); const r = el.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY, id = e.pointerId; try { grip.setPointerCapture(id); } catch (x) { /* gone already */ }
      const go = (q) => { if (q.pointerId === id) { move(r, q.clientX - x0, q.clientY - y0); fit(); } }, stop = (q) => { if (q.pointerId !== id) return; grip.removeEventListener('pointermove', go); grip.removeEventListener('pointerup', stop); grip.removeEventListener('pointercancel', stop); save(); };
      grip.addEventListener('pointermove', go); grip.addEventListener('pointerup', stop); grip.addEventListener('pointercancel', stop);
    });
  };
  const place = (x, y, w, h) => { const [W, H] = room(); S().x = Math.max(0, Math.min(1, x / Math.max(1, W - w))); S().y = Math.max(0, Math.min(1, y / Math.max(1, H - h))); };
  drag(head, (r, dx, dy) => place(r.left + dx, r.top + dy, r.width, r.height));
  drag(el.querySelector('.mk-s'), (r, dx, dy) => { const [W, H] = room(), w = Math.max(168, Math.min(W - r.left - 4, r.width + dx)), h = Math.max(104, Math.min(H - r.top - 4, r.height + dy)); S().w = Math.round(w); S().h = Math.round(h); place(r.left, r.top, w, h); });
  head.addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k; quiet(); if (k === 'x') { show(false); return; } if (k === 'h') { keep = !keep; b.classList.toggle('on', keep); b.setAttribute('aria-pressed', keep); return; }
    if (k === 'n') { S().n = oct() === 2 ? 1 : 2; if (S().w && S().n === 2 && S().w < 300) S().w = Math.min(innerWidth - 8, 480); } else S().low = Math.max(24, Math.min(oct() === 2 ? 84 : 96, low() + 12 * +k)); draw(); fit(); save();
  });
  /** only where a sheet is shown; it comes back there by itself */
  function sync() { const v = !!S().on && where(); if (v === !el.classList.contains('hidden')) return; if (!v) quiet(); el.classList.toggle('hidden', !v); if (v) { draw(); fit(); } }
  function show(on = !S().on) { S().on = !!on; save(); sync(); onChange(S().on); }
  addEventListener('resize', () => { if (!el.classList.contains('hidden')) fit(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) quiet(); });
  return { show, sync, on: () => !!S().on, redraw: () => { if (!el.classList.contains('hidden')) draw(); } };
}
