// The piece of the scanned sheet in the check can be moved (one finger, mouse) and made larger or smaller (two fingers, wheel).
// Looking around changes nothing; only with "So merken" the frame belongs to this bar: it is kept in the piece beside the place
// that was read, sc.scan.bars[m] = [page, x0, x1, [staff, y0, y1, [x, y, width, height] | null, [room above, below]], …], and used for training pairs, too.

/** the frame of a staff of a bar: what the user set, else the bar with some room above and below; null: no place known */
export function frame(b, gi, im, read = false) {
  const st = b && b.slice(3).find((q) => q[0] === gi); if (!st || !im) return null;
  const h = st[2] - st[1], [u, d] = st[4] || [1.1, 1.1], y0 = Math.max(0, Math.round(st[1] - h * u)), y1 = Math.min(im.h, Math.round(st[2] + h * d)), x0 = Math.max(0, b[1]), x1 = Math.min(im.w, b[2]);
  if (x1 - x0 < 10 || y1 - y0 < 10) return null; const f = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; return st[3] && !read ? { x: st[3][0], y: st[3][1], w: st[3][2], h: st[3][3], own: true, base: f } : { ...f, base: f };
}
/** the bar as it is used for a training pair: with a frame set by hand its sides are the bar lines */
export function framed(b, gi) {
  const st = b && b.slice(3).find((q) => q[0] === gi), c = st && st[3]; if (!c) return b;
  const h = st[2] - st[1], inside = st[1] >= c[1] && st[2] <= c[1] + c[3], m = c[1] + c[3] / 2, y = inside ? [st[1], st[2]] : [Math.round(m - h / 2), Math.round(m + h / 2)];
  return [b[0], Math.round(c[0]), Math.round(c[0] + c[2]), ...b.slice(3).map((q) => (q === st ? [gi, ...y] : q))];
}
const limit = (v, im, F) => { const k = Math.max(F.w * 0.15, Math.min(Math.max(im.w, F.w), v.w)); const h = (k * F.h) / F.w; return { w: k, h, x: Math.max(-k / 2, Math.min(im.w - k / 2, v.x)), y: Math.max(-h / 2, Math.min(im.h - h / 2, v.y)) }; };

const job = new WeakMap(); let view = null, page = null, idle = 0, bar = null, now = null;
const drop = () => { if (page && page.bm && page.bm.close) page.bm.close(); page = null; };
function paint(J, v, bm, ox, oy) {
  const { box, F, sx, S } = J, g = box.getContext('2d'), k = box.width / v.w; g.fillStyle = '#fff'; g.fillRect(0, 0, box.width, box.height); g.drawImage(bm, (ox - v.x) * k, (oy - v.y) * k, bm.width * k, bm.height * k);
  if (sx != null) { g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgb(204,214,255)'; g.fillRect((sx - S - v.x) * k, 0, 2 * S * k, box.height); g.globalCompositeOperation = 'source-over'; } // the note that is being changed: a blue strip
}
/** H: { im, b, gi, key, sx, bitmap(im, x, y, w, h), keep(frame | null) } -> false when the place is not known */
export function showBar(box, H) {
  const F = frame(H.b, H.gi, H.im); if (!F) return false; const st = H.b.slice(3).find((q) => q[0] === H.gi), J = { ...H, box, F: F.base, saved: F, S: (st[2] - st[1]) * 0.36 };
  job.set(box, J); lens(J); box.width = J.F.w; box.height = J.F.h; if (view && view.key !== H.key) view = null; const v = view || F; draw(J, v); pills(J); return true;
}
function draw(J, v) {
  if (page && page.im === J.im && page.bm) { paint(J, v, page.bm, 0, 0); return; }
  const x = Math.max(0, Math.floor(v.x)), y = Math.max(0, Math.floor(v.y)), w = Math.min(J.im.w, Math.ceil(v.x + v.w)) - x, h = Math.min(J.im.h, Math.ceil(v.y + v.h)) - y, no = (J.no = (J.no || 0) + 1); if (w < 1 || h < 1) return;
  J.bitmap(J.im, x, y, w, h).then((m) => { if (J.no === no && job.get(J.box) === J) paint(J, v, m, x, y); if (m.close) m.close(); }).catch((e) => console.warn('Blatt:', e));
}
// while it is moved the whole page is at hand; it is given back soon after
function whole(J) {
  clearTimeout(idle); if (page && page.im === J.im) return; drop(); const p = (page = { im: J.im });
  J.bitmap(J.im, 0, 0, J.im.w, J.im.h).then((bm) => { if (page !== p) { if (bm.close) bm.close(); return; } p.bm = bm; if (view && now) draw(now, view); }).catch((e) => console.warn('Blatt:', e));
}
const rest = () => { clearTimeout(idle); idle = setTimeout(drop, 6000); };
function pills(J) {
  const on = view || J.saved.own; if (!on) { if (bar) { bar.remove(); bar = null; } return; }
  now = J; if (!bar) { bar = document.createElement('div'); bar.className = 'pl-cut'; document.body.append(bar); bar.onclick = (e) => { const q = e.target.closest('button'); if (!q || !now) return; const K = now, v = view; view = null; if (q.dataset.c === 'ok' && v) K.keep([v.x, v.y, v.w, v.h].map(Math.round)); else if (!v) K.keep(null); else { draw(K, K.saved); pills(K); } }; }
  bar.innerHTML = view ? '<button data-c="no">Zurück</button><button data-c="ok" class="on" title="Dieser Ausschnitt zeigt genau diesen Takt">So merken</button>' : '<button data-c="no" title="Wieder der Ausschnitt, den die App gefunden hat"aria-label="Ausschnitt zurücksetzen">↺</button>'; place();
}
function place() { if (!bar) return; const b = now && now.box, r = b && b.isConnected && b.getBoundingClientRect(); if (!r || !r.width || !b.checkVisibility()) { bar.remove(); bar = null; if (!b || !b.isConnected) view = null; return; } bar.style.left = `${r.left + r.width / 2}px`; bar.style.top = `${r.bottom - 6}px`; requestAnimationFrame(place); }

const P = new Map(), listen = globalThis.document ? addEventListener : () => {};
const toPage = (J, v, x, y) => { const r = J.box.getBoundingClientRect(), k = Math.min(r.width / J.box.width, r.height / J.box.height), w = J.box.width * k, h = J.box.height * k; return { x: v.x + ((x - r.left - (r.width - w) / 2) / w) * v.w, y: v.y + ((y - r.top - (r.height - h) / 2) / h) * v.h, u: v.w / w }; };
const zoom = (J, f, x, y) => { const v = view || J.saved, a = toPage(J, v, x, y), n = limit({ ...v, w: v.w * f }, J.im, J.F), q = n.w / v.w; set(J, limit({ w: n.w, x: a.x - (a.x - v.x) * q, y: a.y - (a.y - v.y) * q }, J.im, J.F)); };
function set(J, v) { const fresh = !view; view = { ...v, key: J.key }; now = J; whole(J); if (page.bm) draw(J, view); if (fresh) pills(J); rest(); }
listen('pointerdown', (e) => { const J = e.target.classList && e.target.classList.contains('pl-pic') && job.get(e.target); if (J && lupe) { e.preventDefault(); if (e.pointerType !== 'mouse') { held = e.pointerId; try { e.target.setPointerCapture(e.pointerId); } catch (q) { /* gone */ } } glass(J, e); return; } if (!J || (e.pointerType === 'mouse' && e.button)) return; e.preventDefault(); P.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, J }); try { e.target.setPointerCapture(e.pointerId); } catch (q) { /* gone */ } });
listen('pointermove', (e) => {
  if (lupe) { const J = e.target.classList && e.target.classList.contains('pl-pic') && job.get(e.target); if (J && (e.pointerType === 'mouse' || held === e.pointerId)) glass(J, e); else if (e.pointerType === 'mouse') shut(); return; }
  const p = P.get(e.pointerId); if (!p) return; const J = job.get(p.J.box); if (!J) return; const L = [...P.values()];
  if (L.length > 1) { const o = L.find((q) => q !== p), d0 = Math.hypot(p.x - o.x, p.y - o.y), d1 = Math.hypot(e.clientX - o.x, e.clientY - o.y); if (d0 > 8 && d1 > 8) zoom(J, d0 / d1, (e.clientX + o.x) / 2, (e.clientY + o.y) / 2); }
  else if (!p.on && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < 6) return;
  p.on = true; const v = view || J.saved, u = toPage(J, v, 0, 0).u / L.length; set(J, limit({ ...v, x: v.x - (e.clientX - p.x) * u, y: v.y - (e.clientY - p.y) * u }, J.im, J.F)); p.x = e.clientX; p.y = e.clientY;
});
for (const t of ['pointerup', 'pointercancel']) listen(t, (e) => { P.delete(e.pointerId); if (held === e.pointerId) { held = null; shut(); } });
listen('wheel', (e) => { const J = e.target.classList && e.target.classList.contains('pl-pic') && job.get(e.target); if (!J) return; e.preventDefault(); if (lupe) { power = Math.max(1.6, Math.min(8, power * Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) / 260))); glass(J, e); return; } zoom(J, Math.exp(Math.max(-60, Math.min(60, e.deltaY)) / 300), e.clientX, e.clientY); }, { passive: false });

// ---- the magnifying glass: a button at the corner of the picture. Mouse: it goes along, wheel = stronger. Finger: put down and move, the glass is above it
let lupe = false, held = null, power = 3, pane = null, knob = null, sharp = null;
const shut = () => { if (pane) pane.remove(); pane = null; };
function lens(J) {
  if (!knob) { knob = document.createElement('button'); knob.type = 'button'; knob.className = 'pl-lup'; knob.title = 'Lupe: über das Blatt fahren vergrößert (Mausrad: stärker). Am Handy den Finger aufsetzen und ziehen'; knob.setAttribute('aria-label', 'Lupe'); knob.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21M10.5 8v5M8 10.5h5"/></svg>'.replace(/(\.5)00/g, '$1'); knob.onclick = (e) => { e.stopPropagation(); lupe = !lupe; mark(); if (!lupe) shut(); }; }
  knob.J = J; mark(); if (!knob.isConnected) { document.body.append(knob); requestAnimationFrame(corner); }
}
const mark = () => { knob.classList.toggle('on', lupe); knob.setAttribute('aria-pressed', lupe); document.body.classList.toggle('lup-on', lupe); };
function corner() { const b = knob.J && knob.J.box, r = b && b.isConnected && b.getBoundingClientRect(); if (!r || !b.isConnected) { knob.remove(); shut(); lupe = false; mark(); sharp = null; return; } const see = r.width > 0 && b.checkVisibility(); knob.style.visibility = see ? '' : 'hidden'; if (see) { knob.style.left = `${r.right - knob.offsetWidth - 5}px`; knob.style.top = `${r.top + 5}px`; } requestAnimationFrame(corner); }
function glass(J, e) {
  whole(J); rest(); if (!pane) { pane = document.createElement('canvas'); pane.className = 'lupe'; document.body.append(pane); }
  const W = Math.min(300, innerWidth - 24), H = Math.min(210, innerHeight * 0.36), d = Math.min(2, devicePixelRatio || 1); pane.style.width = `${W}px`; pane.style.height = `${H}px`; if (pane.width !== Math.round(W * d)) { pane.width = Math.round(W * d); pane.height = Math.round(H * d); }
  const touch = e.pointerType !== 'mouse', gap = touch ? 46 : 22, up = e.clientY - H - gap > 6; pane.style.left = `${Math.max(6, Math.min(innerWidth - W - 6, e.clientX - W / 2))}px`; pane.style.top = `${up ? e.clientY - H - gap : Math.min(innerHeight - H - 6, e.clientY + gap)}px`;
  const v = view || J.saved, q = toPage(J, v, e.clientX, e.clientY), k = (power / q.u) * d, w = pane.width / k, h = pane.height / k, x = q.x - w / 2, y = q.y - h / 2, g = pane.getContext('2d'), paintIt = (bm, s) => { g.fillStyle = '#fff'; g.fillRect(0, 0, pane.width, pane.height); g.imageSmoothingQuality = 'high'; g.drawImage(bm, -x * k, -y * k, bm.width * k * s, bm.height * k * s); g.strokeStyle = '#7468ff90'; g.lineWidth = 1.5 * d; g.beginPath(); g.arc(pane.width / 2, pane.height / 2, 7 * d, 0, 7); g.stroke(); };
  if (sharp && sharp.im === J.im && sharp.bm) paintIt(sharp.bm, J.im.w / sharp.bm.width); else if (page && page.im === J.im && page.bm) paintIt(page.bm, 1); else if (!page.wait) { const p = page; p.wait = setInterval(() => { if (!pane || page !== p) { clearInterval(p.wait); p.wait = 0; } else if (p.bm) { clearInterval(p.wait); p.wait = 0; glass(J, e); } }, 40); }
  if (J.fine && (!sharp || sharp.im !== J.im)) { const t = (sharp = { im: J.im }); Promise.resolve(J.fine(J.im)).then((bm) => { if (sharp === t && bm) { t.bm = bm; if (pane) glass(J, e); } }).catch(() => {}); } // the page as sharp as the file has it
}
