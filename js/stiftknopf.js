// The button of a passive pen (Samsung S Pen) in Chrome on Android. While it is held, Chrome never says that the pen
// touches the glass: no pointerdown, no pressure. All that arrives are moves of a hovering pen with "left button" set.
// So these moves rub: held and drawn over the sheet = erase; a short click in the air = switch between pen and eraser.
const FAR = 14, HOLD = 320, CLICK = 500, NEAR = 4, REST = 250, SHORT = 330;
const KEY = 'cantoro-pen-btn', KEYP = 'cantoro-pen-touch';
/** was the button ever seen on this device? */
export const btnSeen = () => { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } };

/** H = { on(): may it work now, rub(e): the pen is here with the button held, start(), end(), click(e) } → { held(), busy() }
 *  Optional, for an eraser that is there at once: aim(e) shows it with the first event, and with did() (was anything rubbed
 *  out?) and back() (take it back) it rubs from the first bit of way; a short click over a line still counts as a click. */
export function penButton(el, H) {
  let air = null, down = false, last = -1e9, kept = false, tells = false; try { tells = localStorage.getItem(KEYP) === '1'; } catch (e) { /* ignore */ }
  const quick = !!(H.did && H.back); let wait = 0;
  const begin = () => { clearTimeout(wait); if (air.rubs) return; air.rubs = true; if (H.start) H.start(); for (const p of air.way) H.rub(p); air.way = []; };
  const stop = (e, let_go) => {
    if (!air) return; const a = air; air = null; clearTimeout(wait); last = performance.now();
    if (quick && a.rubs && let_go && last - a.t < SHORT && a.far < FAR && (a.far <= NEAR || !H.did())) { if (H.did()) H.back(); if (H.end) H.end(); if (H.click) H.click(e); return; }
    if (a.rubs) { if (H.end) H.end(); } else { if (H.end && H.aim) H.end(); if (let_go && !a.used && a.far < FAR && last - a.t < CLICK && H.click) H.click(e); }
  };
  el.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'pen' || down) return;
    if (!(e.buttons & 1)) { if (!e.buttons) stop(e, true); return; }
    // Set down with the button held, the pen still sends nothing but such moves, only now with a pressure. Where a device
    // tells the two apart, the pen rubs on the glass and only shows the ring above it.
    const on = e.pressure > 0; if (on && !tells) { tells = true; try { localStorage.setItem(KEYP, '1'); } catch (err) { /* ignore */ } }
    if (!air) { if (!H.on()) return; air = { t: performance.now(), x: e.clientX, y: e.clientY, way: [], far: 0, rubs: false, menu: false }; if (quick && !tells) wait = setTimeout(() => { if (air && !air.rubs) begin(); }, REST); if (!btnSeen()) try { localStorage.setItem(KEY, '1'); } catch (err) { /* ignore */ } }
    const all = e.getCoalescedEvents ? e.getCoalescedEvents() : [], pts = (all.length ? all : [e]).map((q) => ({ clientX: q.clientX, clientY: q.clientY }));
    air.far = Math.max(air.far, Math.hypot(e.clientX - air.x, e.clientY - air.y)); if (H.aim) H.aim(pts[pts.length - 1]); // the points themselves: they are what rubs, the event around them may lag behind
    if (tells) { if (on) { air.used = true; air.way.push(...pts); if (air.rubs) { air.way = []; pts.forEach((p) => H.rub(p)); } else begin(); } else if (air.rubs) { air.rubs = false; air.way = []; clearTimeout(wait); if (H.end) H.end(); if (H.aim) H.aim(pts[pts.length - 1]); } else air.way = []; return; }
    if (air.rubs) { pts.forEach((p) => H.rub(p)); return; }
    air.way.push(...pts); // nothing of the way gets lost when it turns out to be rubbing
    if (air.far > (quick ? NEAR : FAR) || (air.menu && performance.now() - air.t > HOLD)) begin();
  }, true);
  // a device that does report the touch: the usual way goes on, but as the eraser
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'pen') down = true; }, true);
  el.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'pen') return; down = true; kept = !!air; stop(e, false); }, true);
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { if (e.pointerType === 'pen') { down = false; setTimeout(() => { if (!down) kept = false; }, 0); } }, true);
  el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'pen' && !down) stop(e, false); });
  // Chrome also asks for its menu at that moment
  el.addEventListener('contextmenu', (e) => { if (!air && performance.now() - last > 400) return; e.preventDefault(); e.stopImmediatePropagation(); if (air) air.menu = true; }, true);
  el.addEventListener('selectstart', (e) => { if (air) e.preventDefault(); });
  return { held: () => kept, busy: () => !!air };
}
