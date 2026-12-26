// The button of a passive pen (Samsung S Pen) in Chrome on Android. While it is held, Chrome never says that the pen
// touches the glass: no pointerdown, no pressure. All that arrives are moves of a hovering pen with "left button" set.
// So these moves rub: held and drawn over the sheet = erase; a short click in the air = switch between pen and eraser.
const FAR = 14, HOLD = 320, CLICK = 500;
const KEY = 'cantoro-pen-btn';
/** was the button ever seen on this device? */
export const btnSeen = () => { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } };

/** H = { on(): may it work now, rub(e): the pen is here with the button held, start(), end(), click(e) } → { held(), busy() } */
export function penButton(el, H) {
  let air = null, down = false, last = -1e9, kept = false;
  const begin = () => { if (air.rubs) return; air.rubs = true; if (H.start) H.start(); for (const p of air.way) H.rub(p); air.way = []; };
  const stop = (e, let_go) => {
    if (!air) return; const a = air; air = null; last = performance.now();
    if (a.rubs) { if (H.end) H.end(); } else if (let_go && last - a.t < CLICK && H.click) H.click(e);
  };
  el.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'pen' || down) return;
    if (!(e.buttons & 1) || e.pressure > 0) { if (!e.buttons) stop(e, true); return; }
    if (!air) { if (!H.on()) return; air = { t: performance.now(), x: e.clientX, y: e.clientY, way: [], rubs: false, menu: false }; if (!btnSeen()) try { localStorage.setItem(KEY, '1'); } catch (err) { /* ignore */ } }
    const all = e.getCoalescedEvents ? e.getCoalescedEvents() : [], pts = (all.length ? all : [e]).map((q) => ({ clientX: q.clientX, clientY: q.clientY }));
    if (air.rubs) { pts.forEach((p) => H.rub(p)); return; }
    air.way.push(...pts); // nothing of the way gets lost when it turns out to be rubbing
    if (Math.hypot(e.clientX - air.x, e.clientY - air.y) > FAR || (air.menu && performance.now() - air.t > HOLD)) begin();
  }, true);
  // a device that does report the touch: the usual way goes on, but as the eraser
  el.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'pen') return; down = true; kept = !!air; stop(e, false); }, true);
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { if (e.pointerType === 'pen') { down = false; setTimeout(() => { if (!down) kept = false; }, 0); } }, true);
  el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'pen' && !down) stop(e, false); });
  // Chrome also asks for its menu at that moment
  el.addEventListener('contextmenu', (e) => { if (!air && performance.now() - last > 400) return; e.preventDefault(); e.stopImmediatePropagation(); if (air) air.menu = true; }, true);
  el.addEventListener('selectstart', (e) => { if (air) e.preventDefault(); });
  return { held: () => kept, busy: () => !!air };
}
