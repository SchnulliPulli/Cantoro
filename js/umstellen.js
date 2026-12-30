// The tools under "Mehr" and in the bar above them in an order of one's own: hold an entry, drag it to another place.
// All lists (boxes) show the same entries (data-tab) and share one order.
/** a saved order brought into line with what there is now: unknown entries fall out, new ones stand at the end */
export const arranged = (have, want) => { const w = (Array.isArray(want) ? want : []).filter((x, i, l) => have.includes(x) && l.indexOf(x) === i); return [...w, ...have.filter((x) => !w.includes(x))]; };
export function setupOrder({ boxes, get, set }) {
  const items = (b) => [...b.querySelectorAll('[data-tab]')], put = () => { for (const b of boxes) { const l = items(b); for (const k of arranged(l.map((e) => e.dataset.tab), get())) b.append(l.find((e) => e.dataset.tab === k)); } };
  let g = null, eat = false; put();
  const block = (e) => { if (g && g.on && e.cancelable) e.preventDefault(); };
  const end = () => { if (!g) return; clearTimeout(g.t); const G = g; g = null; G.box.removeEventListener('touchmove', block); if (!G.on) return; G.el.classList.remove('om-up'); G.box.classList.remove('om'); eat = true; setTimeout(() => { eat = false; }, 60); set(items(G.box).map((e) => e.dataset.tab)); put(); };
  for (const box of boxes) {
    box.addEventListener('pointerdown', (e) => { const el = e.target.closest('[data-tab]'); if (!el || e.button || g) return; g = { box, el, id: e.pointerId, x: e.clientX, y: e.clientY, on: false }; box.addEventListener('touchmove', block, { passive: false }); g.t = setTimeout(() => { if (!g) return; g.on = true; el.classList.add('om-up'); box.classList.add('om'); try { navigator.vibrate && navigator.vibrate(12); } catch (z) { /* not allowed */ } }, 450); });
    box.addEventListener('contextmenu', (e) => { if (g) e.preventDefault(); });
    box.addEventListener('dragstart', (e) => e.preventDefault());
    box.addEventListener('click', (e) => { if (eat) { e.preventDefault(); e.stopPropagation(); } }, true);
  }
  addEventListener('pointermove', (e) => {
    if (!g || e.pointerId !== g.id) return; if (!g.on) { if (Math.hypot(e.clientX - g.x, e.clientY - g.y) > 10) end(); return; }
    const t = document.elementFromPoint(e.clientX, e.clientY), o = t && t.closest('[data-tab]'); if (!o || o === g.el || !g.box.contains(o)) return;
    const l = items(g.box), r = o.getBoundingClientRect(), down = l.indexOf(o) > l.indexOf(g.el), wide = r.width < g.box.clientWidth * 0.8, half = wide ? (e.clientX - r.left) / r.width : (e.clientY - r.top) / r.height; if (down ? half < 0.35 : half > 0.65) return; // entries of different width do not jump to and fro
    g.box.insertBefore(g.el, down ? o.nextSibling : o);
  });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { if (g && e.pointerId === g.id) end(); });
}
