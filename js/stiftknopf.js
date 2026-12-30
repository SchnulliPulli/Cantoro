// The button of a passive pen (Samsung S Pen) in Chrome on Android. While it is held, Chrome never says that the pen
// touches the glass: no pointerdown, no pressure. All that arrives are moves of a hovering pen with "left button" set.
// So these moves rub: held and drawn over the sheet = erase; a short click in the air = switch between pen and eraser.
// On the glass it is worse: with the button held Chrome on Android takes the touch for itself, to select text with it, and the
// page hears nothing at all until the pen is lifted. But it hears about the selection. So as soon as the button is seen, an
// invisible grid of dots lies over the sheet: whatever Chrome selects in it says where the pen is (glassGrid).
const FAR = 14, HOLD = 320, CLICK = 500, NEAR = 4, REST = 250, SHORT = 330;
const KEY = 'cantoro-pen-btn', KEYP = 'cantoro-pen-touch';
/** was the button ever seen on this device? */
export const btnSeen = () => { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } };

/** the grid: arm() lays it over el, off() takes it away; on({ clientX, clientY } , first) for every place the pen is dragged to */
export function glassGrid(el, on) {
  let box = null, L = [], cw = 6, ch = 6, X = 0, Y = 0, live = false, base = null, prev = null, old = false; const idx = new WeakMap();
  const make = () => {
    if (box && box.isConnected && !old) return; old = false; const w = Math.max(innerWidth, 200), h = Math.max(innerHeight, 200);
    if (box) box.remove(); box = document.createElement('div'); box.className = 'pen-glass'; box.setAttribute('aria-hidden', 'true');
    box.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${h}px;overflow:hidden;z-index:11;visibility:hidden;color:transparent;background:none;font:10px/${ch}px monospace;letter-spacing:0;white-space:pre;text-align:left;direction:ltr;user-select:text;-webkit-user-select:text;-webkit-touch-callout:none;-webkit-text-size-adjust:none;text-size-adjust:none;touch-action:none;cursor:default`;
    const t = '.'.repeat(Math.ceil(w / 5) + 2); L = [];
    for (let i = 0; i * ch < h; i++) { const d = document.createElement('div'); d.style.cssText = `height:${ch}px;width:max-content;user-select:text;-webkit-user-select:text`; d.textContent = t; idx.set(d, i); idx.set(d.firstChild, i); box.append(d); L.push(d); }
    el.append(box);
  };
  addEventListener('resize', () => { old = true; });
  const place = (n, o) => { const i = idx.get(n); if (i == null) return null; const k = n.nodeType === 3 ? o : o ? n.textContent.length : 0; return { clientX: Math.min(innerWidth, X + k * cw), clientY: Y + (i + 0.5) * ch, k: i * 1e4 + k }; };
  document.addEventListener('selectionchange', () => {
    if (!live) return; const s = getSelection(); if (!s.rangeCount) return; const a = place(s.anchorNode, s.anchorOffset), f = place(s.focusNode, s.focusOffset); if (!a || !f) return;
    // one end stays where the pen came down, the other one is the pen. Which is which shows when it moves on, also backwards
    let first = !prev; if (prev && base == null) base = [a.k, f.k].find((k) => prev.includes(k)) ?? null;
    if (base != null && a.k !== base && f.k !== base) { base = null; first = true; } // set down anew
    const pen = base == null ? f : a.k === base ? f : a; prev = [a.k, f.k];
    const from = pen === f ? a : f; if (first && a.k !== f.k && Math.hypot(from.clientX - pen.clientX, from.clientY - pen.clientY) < 48) { on({ clientX: from.clientX, clientY: from.clientY }, true); first = false; } // the place where it came down belongs to the way
    on({ clientX: pen.clientX, clientY: pen.clientY }, first);
  });
  return {
    make, has: (n) => !!(box && n && box.contains(n)), live: () => live,
    arm() { if (live) return; make(); const r = L[0].getBoundingClientRect(); X = r.left; Y = r.top; cw = r.width / L[0].textContent.length || 6; base = prev = null; live = true; box.style.visibility = 'visible'; },
    off() { if (!live) return; live = false; base = prev = null; box.style.visibility = 'hidden'; const s = getSelection(); if (s.rangeCount && idx.has(s.anchorNode)) s.removeAllRanges(); },
    lift() { base = prev = null; const s = getSelection(); if (s.rangeCount && idx.has(s.anchorNode)) s.removeAllRanges(); },
  };
}

/** H = { on(): may it work now, rub(e): the pen is here with the button held, start(), end(), click(e) } → { held(), busy() }
 *  in(node): does it begin there? el may be more than the sheet; the grid is laid into el, so nothing may empty it.
 *  Optional, for an eraser that is there at once: aim(e) shows it with the first event, and with did() (was anything rubbed
 *  out?) and back() (take it back) it rubs from the first bit of way; a short click over a line still counts as a click. */
export function penButton(el, H) {
  let air = null, down = false, last = -1e9, kept = false, tells = false; try { tells = localStorage.getItem(KEYP) === '1'; } catch (e) { /* ignore */ }
  const quick = !!(H.did && H.back); let wait = 0;
  // on the glass: only the selection in the grid tells about it. Quiet for a while: the ring goes; quiet for longer: the pen is away
  let onGlass = 0, quietA = 0, quietB = 0;
  const alive = () => { clearTimeout(quietA); clearTimeout(quietB); quietA = setTimeout(() => { if (air && H.hide) H.hide(); }, 700); quietB = setTimeout(() => { if (air) { air.used = true; stop(null, false); } }, 1800); };
  const grid = glassGrid(el, (p, first) => {
    if (!air) return; alive(); air.used = true; clearTimeout(wait); if (first) { onGlass = 1; air.way = []; if (air.rubs && H.lift) H.lift(); } else onGlass++;
    if (onGlass === 4 && !tells) { tells = true; try { localStorage.setItem(KEYP, '1'); } catch (err) { /* ignore */ } } // from now on: rubs on the glass, only shows the ring above it
    air.way.push(p); if (air.rubs) { air.way = []; H.rub(p); } else begin();
  });
  const begin = () => { clearTimeout(wait); if (air.rubs) return; air.rubs = true; if (H.start) H.start(); for (const p of air.way) H.rub(p); air.way = []; };
  const stop = (e, let_go) => {
    if (!air) return; const a = air; air = null; clearTimeout(wait); clearTimeout(quietA); clearTimeout(quietB); onGlass = 0; grid.off(); last = performance.now();
    if (quick && a.rubs && let_go && last - a.t < SHORT && a.far < FAR && (a.far <= NEAR || !H.did())) { if (H.did()) H.back(); if (H.end) H.end(); if (H.click) H.click(e); return; }
    if (a.rubs) { if (H.end) H.end(); } else { if (H.end && H.aim) H.end(); if (let_go && !a.used && a.far < FAR && last - a.t < CLICK && H.click) H.click(e); }
  };
  el.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'pen' || down) return;
    if (!(e.buttons & 1)) { if (!e.buttons) { stop(e, true); grid.make(); } return; }
    if (onGlass) { onGlass = 0; grid.lift(); if (air && air.rubs) { air.rubs = false; if (H.end) H.end(); } } // lifted, the button is still held
    // Set down with the button held, the pen still sends nothing but such moves, only now with a pressure. Where a device
    // tells the two apart, the pen rubs on the glass and only shows the ring above it.
    const on = e.pressure > 0; if (on && !tells) { tells = true; try { localStorage.setItem(KEYP, '1'); } catch (err) { /* ignore */ } }
    if (!air) { if (!H.on() || (H.in && !H.in(e.target))) return; air = { t: performance.now(), x: e.clientX, y: e.clientY, way: [], far: 0, rubs: false, menu: false }; if (quick && !tells) wait = setTimeout(() => { if (air && !air.rubs) begin(); }, REST); grid.arm(); if (!btnSeen()) try { localStorage.setItem(KEY, '1'); } catch (err) { /* ignore */ } }
    alive(); const all = e.getCoalescedEvents ? e.getCoalescedEvents() : [], pts = (all.length ? all : [e]).map((q) => ({ clientX: q.clientX, clientY: q.clientY }));
    air.far = Math.max(air.far, Math.hypot(e.clientX - air.x, e.clientY - air.y)); if (H.aim) H.aim(pts[pts.length - 1]); // the points themselves: they are what rubs, the event around them may lag behind
    if (tells) { if (on) { air.used = true; air.way.push(...pts); if (air.rubs) { air.way = []; pts.forEach((p) => H.rub(p)); } else begin(); } else if (air.rubs) { air.rubs = false; air.way = []; clearTimeout(wait); if (H.end) H.end(); if (H.aim) H.aim(pts[pts.length - 1]); } else air.way = []; return; }
    if (air.rubs) { pts.forEach((p) => H.rub(p)); return; }
    air.way.push(...pts); // nothing of the way gets lost when it turns out to be rubbing
    if (air.far > (quick ? NEAR : FAR) || (air.menu && performance.now() - air.t > HOLD)) begin();
  }, true);
  // a device that does report the touch: the usual way goes on, but as the eraser
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'pen') down = true; }, true);
  let own = null; // the touch was reported after all, but it met the grid instead of the sheet: rub here
  el.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'pen') return; down = true; kept = !!air;
    if (air && grid.has(e.target)) { e.preventDefault(); e.stopImmediatePropagation(); own = e.pointerId; clearTimeout(quietA); clearTimeout(quietB); grid.off(); air.used = true; air.way = []; if (!air.rubs) begin(); H.rub({ clientX: e.clientX, clientY: e.clientY }); return; }
    stop(e, false);
  }, true);
  addEventListener('pointermove', (e) => { if (own !== e.pointerId || !air) return; const l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const q of l.length ? l : [e]) H.rub({ clientX: q.clientX, clientY: q.clientY }); }, true);
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { if (own !== e.pointerId) return; own = null; if (air) air.used = true; stop(e, false); }, true);
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { if (e.pointerType === 'pen') { down = false; setTimeout(() => { if (!down) kept = false; }, 0); } }, true);
  el.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'pen' || down || !air) return; if (grid.live()) { if (H.hide) H.hide(); } else stop(e, false); }); // it also leaves when it comes down on the glass: the grid waits for that
  // Chrome also asks for its menu at that moment
  el.addEventListener('contextmenu', (e) => { if (!air && performance.now() - last > 400) return; e.preventDefault(); e.stopImmediatePropagation(); if (air) air.menu = true; }, true);
  el.addEventListener('selectstart', (e) => { if (air && !grid.has(e.target.nodeType === 3 ? e.target.parentNode : e.target)) e.preventDefault(); });
  return { held: () => kept, busy: () => !!air };
}
