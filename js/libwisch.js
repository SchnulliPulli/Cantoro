// The files: a finger going sideways turns to the next tab (Verlauf, Meine Stücke, Setlisten). The page follows the finger.
const own = (el, box) => { // something under the finger that uses sideways movement itself
  for (let e = el; e && e !== box; e = e.parentElement) { if (e.matches('input, select, textarea, [contenteditable], .lib-az')) return true; if (e.scrollWidth > e.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(e).overflowX)) return true; }
  return false;
};
/** which tab a swipe leads to: '' = stay. dx < 0 = finger to the left = next tab */
export const target = (L, now, dx, width, ms) => { const i = L.indexOf(now), to = L[i + (dx < 0 ? 1 : -1)]; if (i < 0 || !to) return ''; const far = Math.abs(dx); return far > width * 0.3 || (far > 45 && far / Math.max(1, ms) > 0.35) ? to : ''; };
export function setupSwipe(box, { list, now, go, sec, busy }) {
  let s = null; const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const move = (el, x, t = '') => { el.style.transition = t; el.style.transform = x ? `translateX(${x}px)` : ''; };
  const back = (el) => { if (calm()) return move(el, 0); move(el, 0, 'transform .16s ease-out'); setTimeout(() => { if (!s) move(el, 0); }, 180); };
  box.addEventListener('touchstart', (e) => {
    if (s && s.on) back(s.el); s = null; const t = e.touches[0]; if (e.touches.length > 1 || busy() || !list.includes(now())) return;
    if (t.clientX < 22 || t.clientX > innerWidth - 22 || own(e.target, box)) return; // the edges belong to the system (back)
    s = { x: t.clientX, y: t.clientY, dx: 0, at: e.timeStamp, el: sec(now()), on: false };
  }, { passive: true });
  box.addEventListener('touchmove', (e) => {
    if (!s) return; if (e.touches.length > 1 || busy()) { if (s.on) back(s.el); s = null; return; } const t = e.touches[0]; s.dx = t.clientX - s.x; const dy = Math.abs(t.clientY - s.y);
    if (!s.on) { if (dy > 10 && dy > Math.abs(s.dx) * 0.7) { s = null; return; } if (Math.abs(s.dx) < 12 || Math.abs(s.dx) < dy * 1.6) return; /* held first: a piece is being moved */ if (e.timeStamp - s.at > 330) { s = null; return; } s.on = true; }
    if (e.cancelable) e.preventDefault(); const end = !list[list.indexOf(now()) + (s.dx < 0 ? 1 : -1)]; move(s.el, s.dx * (end ? 0.18 : 0.9));
  }, { passive: false });
  const up = (e) => {
    const S = s; s = null; if (!S || !S.on) return; const to = e.type === 'touchend' ? target(list, now(), S.dx, innerWidth, e.timeStamp - S.at) : ''; if (!to) { back(S.el); return; }
    move(S.el, 0); go(to); const el = sec(to); box.scrollTop = 0; if (calm()) return; move(el, S.dx < 0 ? innerWidth * 0.45 : -innerWidth * 0.45); void el.offsetWidth; back(el);
  };
  box.addEventListener('touchend', up); box.addEventListener('touchcancel', up);
}
