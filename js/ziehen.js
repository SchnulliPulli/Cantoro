// Pieces and folders are dragged into folders and out of them: with the mouse at once, with a finger or a pen after a short press.
// Own pointer events instead of the browser's drag and drop, so it works the same everywhere and never gets mixed up with files
// dropped into the window from outside. A place to drop has data-to="folder" ('' = no folder).
// H: { root, ico, esc, picked(id), nameOf(ids), folderOf(id), path(id), folders(), current(), browse(), canPut(what, to), put(what, to), fresh(what), go(id), menu(el, x, y), done() }
const HOLD = 380, EDGE = 64, OPEN = 800;
export function setupDrag(H) {
  const { root, ico, esc } = H; let g = null, tray = null, ghost = null;
  const src = (t) => { if (!t.closest || t.closest('button, input, select, a')) return null; const p = t.closest('#libList .item[data-rec]'), f = !p && t.closest('[data-drag]'); return p || f; };
  const what = (el) => (el.dataset.rec ? { ids: H.picked(el.dataset.rec) } : { f: el.dataset.drag });
  const scroller = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) if (/(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 4) return e; return null; };
  const stop = (e) => { if (e.cancelable) e.preventDefault(); };

  function lift() {
    g.up = true; g.w = what(g.el); g.el.classList.add('dz-up'); try { root.setPointerCapture(g.id); } catch (e) { /* the finger is gone already */ }
    if (g.touch) { try { navigator.vibrate && navigator.vibrate(12); } catch (e) { /* not allowed */ } }
  }
  function begin() {
    if (!g.up) lift(); g.on = true; root.classList.add('dragging'); getSelection()?.removeAllRanges();
    const n = g.w.f ? 1 : g.w.ids.length; ghost = document.createElement('div'); ghost.className = 'dz-ghost'; ghost.innerHTML = `${ico(g.w.f ? 'folder' : 'music')}<b>${esc(H.nameOf(g.w))}</b>${n > 1 ? `<i>${n}</i>` : ''}`; document.body.append(ghost);
    // what cannot be seen as a folder on the page stands at the lower edge
    const cur = H.current(), L = [], add = (id, icon, t) => { if (H.canPut(g.w, id) && !L.some((x) => x[0] === id)) L.push([id, icon, t]); };
    const up = cur && H.folderOf(cur); if (cur && up) add(up, 'up', `Zu „${esc(H.path(up).split(' / ').pop())}“`);
    add('', 'up', g.w.f ? 'Ganz nach oben' : 'Aus dieser Sammlung heraus'); if (!H.browse()) H.folders().forEach((f) => add(f.id, 'folder', esc(H.path(f.id))));
    tray = document.createElement('div'); tray.className = 'dz-tray'; tray.innerHTML = `<p>Auf einer Sammlung loslassen</p><div>${L.map(([id, i, t]) => `<span data-to="${id}">${ico(i)}${t}</span>`).join('')}<span data-to="+">${ico('plus')}Neue Sammlung …</span></div>`; document.body.append(tray);
    g.box = scroller(g.el); g.side = root.querySelector('.lib-side'); g.raf = requestAnimationFrame(glide);
  }
  function aim() {
    ghost.style.transform = `translate(${Math.min(g.x + 14, innerWidth - ghost.offsetWidth - 6)}px, ${g.y - (g.touch ? 62 : -12)}px)`;
    const e = document.elementFromPoint(g.x, g.y), t = e && e.closest('[data-to]'), ok = t && (t.dataset.to === '+' || H.canPut(g.w, t.dataset.to)) ? t : null; if (ok === g.to) return;
    if (g.to) g.to.classList.remove('dz-on'); g.to = ok; clearTimeout(g.wait); if (!ok) return; ok.classList.add('dz-on');
    if (ok.closest('#libList') && ok.dataset.to !== '+' && ok.dataset.to !== H.current()) g.wait = setTimeout(() => { if (g && g.to === ok) { ok.classList.remove('dz-on'); g.to = null; H.go(ok.dataset.to); } }, OPEN); // resting on a folder opens it
  }
  // near the upper and lower edge the list moves along
  function glide() {
    if (!g || !g.on) return; const T = tray.getBoundingClientRect(), side = g.side && g.side.contains(document.elementFromPoint(g.x, g.y)) ? g.side : null, b = side && side.scrollHeight > side.clientHeight ? side : g.box;
    if (b && g.y < T.top) { const r = b.getBoundingClientRect(), hi = Math.max(0, r.top), lo = Math.min(r.bottom, T.top), v = g.y < hi + EDGE ? (g.y - hi - EDGE) / 5 : g.y > lo - EDGE ? (g.y - lo + EDGE) / 5 : 0; if (v) { b.scrollTop += Math.max(-14, Math.min(14, v)); aim(); } }
    g.raf = requestAnimationFrame(glide);
  }
  function end() {
    if (!g) return; const G = g; g = null; clearTimeout(G.t); clearTimeout(G.wait); cancelAnimationFrame(G.raf); G.at.removeEventListener('touchmove', G.block); G.el.classList.remove('dz-up'); root.classList.remove('dragging');
    if (ghost) ghost.remove(); if (tray) tray.remove(); ghost = tray = null; document.querySelectorAll('.dz-on').forEach((x) => x.classList.remove('dz-on')); try { root.releasePointerCapture(G.id); } catch (e) { /* already */ }
    if (G.up) { const no = (e) => { if (!e.isTrusted) return; e.preventDefault(); e.stopPropagation(); }; addEventListener('click', no, true); // the finger's own click only: the menu below is opened by a click made here
      setTimeout(() => removeEventListener('click', no, true), 60); }
    return G;
  }
  root.addEventListener('pointerdown', (e) => {
    if (g) { if (g.id !== e.pointerId) end(); return; } if (!e.isPrimary || e.button) return; const el = src(e.target); if (!el) return;
    g = { el, at: e.target, id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, touch: e.pointerType !== 'mouse', block: (q) => { if (g && g.up) stop(q); } };
    if (g.touch) { e.target.addEventListener('touchmove', g.block, { passive: false }); g.t = setTimeout(() => { if (g) lift(); }, HOLD); }
  });
  addEventListener('pointermove', (e) => {
    if (!g || e.pointerId !== g.id) return; g.x = e.clientX; g.y = e.clientY; const d = Math.hypot(g.x - g.x0, g.y - g.y0);
    if (!g.on) { if (g.touch && !g.up) { if (d > 9) end(); return; } if (d < (g.touch ? 9 : 6)) return; begin(); } aim();
  });
  addEventListener('pointerup', async (e) => {
    if (!g || e.pointerId !== g.id) return; const G = end(); if (!G.on) { if (G.up) H.menu(G.el, G.x, G.y); return; }
    if (!G.to) return; if (G.to.dataset.to === '+') H.fresh(G.w); else await H.put(G.w, G.to.dataset.to); H.done();
  });
  addEventListener('pointercancel', (e) => { if (g && e.pointerId === g.id) end(); }); addEventListener('blur', () => end()); document.addEventListener('visibilitychange', () => end());
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && g && g.on) { e.preventDefault(); e.stopPropagation(); end(); } }, true);
  // the long press is ours: its menu opens when the finger is lifted without having moved
  root.addEventListener('contextmenu', (e) => { if (g && g.touch) { e.preventDefault(); e.stopPropagation(); if (!g.up) { clearTimeout(g.t); lift(); } } }, true);
  return { busy: () => !!(g && g.on) };
}

/** "drop here" for files from outside: shown while such files are over the window, gone as soon as they are not */
export function setupOutside({ hint, skip, drop }) {
  let own = false, t = 0; const hide = () => { clearTimeout(t); hint.classList.add('hidden'); }, files = (e) => !own && !!e.dataTransfer && [...e.dataTransfer.types].includes('Files');
  addEventListener('dragstart', () => { own = true; }, true); addEventListener('dragend', () => { own = false; hide(); }, true);
  // the browser reports the drag again and again while it lasts; silence means that it is over, however it ended
  addEventListener('dragover', (e) => { e.preventDefault(); if (!files(e) || skip()) { hide(); return; } hint.classList.remove('hidden'); clearTimeout(t); t = setTimeout(hide, 700); }, true);
  addEventListener('dragenter', (e) => e.preventDefault()); addEventListener('drop', hide, true);
  addEventListener('drop', (e) => { e.preventDefault(); const mine = own; own = false; if (!mine) drop(e); });
}
