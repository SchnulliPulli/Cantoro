// Playing from PDFs and pictures: pages in any order, turned and cut · places and jumps · running along by time,
// with a recording or the metronome · pedal and key assignment. The viewer itself is docview.js.
import { Metronome } from './tools.js';
import { setupMore, MORE_ACTIONS, ranges } from './stagemore.js';
import { turned } from './docview.js';
import { readToc } from './register.js';
import { partsOf } from './omrteile.js';
import { order as orderOf } from './seiten.js';

export const MODES = [['scroll', 'Untereinander (rollen)', 'rows'], ['page', 'Seite für Seite', 'file'], ['split', 'Halbe Seiten: unten + oben', 'split'], ['half', 'Halbe Seiten: von oben überdecken', 'layers'], ['two', 'Zwei Seiten nebeneinander', 'cols']];
export const LOOKS = [['', 'Weißes Papier'], ['sepia', 'Warmes Papier'], ['night', 'Nacht (dunkel)']];
const layoutTime = (sc) => +(sc.beats || 0);
export const ACTIONS = [['next', 'Weiter blättern'], ['prev', 'Zurück blättern'], ['play', 'Start / Pause'], ['ear', 'Mikrofon hört mit: an / aus'], ['link', 'Nächster Sprung'], ['song', 'Nächstes Stück der Setliste'], ['back', 'Voriges Stück der Setliste'], ['stage', 'Schließen: zu den Dateien'], ...MORE_ACTIONS];
const mmss = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
const secs = (t) => { const m = /^\s*(\d+)(?:[:.](\d{1,2}))?\s*$/.exec(t); return m ? (m[2] != null ? +m[1] * 60 + +m[2] : +m[1] * 60) : 0; };
export const keyName = (k) => ({ ' ': 'Leertaste', ArrowRight: '→', ArrowLeft: '←', ArrowUp: '↑', ArrowDown: '↓', PageUp: 'Bild ↑', PageDown: 'Bild ↓', Enter: 'Eingabe' }[k] || k.replace(/^cc(\d+)$/, 'MIDI-Regler $1').replace(/^pc(\d+)$/, (_, n) => 'MIDI-Programm ' + (+n + 1)));

/** the printed part of a picture: [l, t, r, b] with a small margin, or null when nothing is worth cutting */
export function inkBox(cv) {
  const w = cv.width, h = cv.height, d = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, L = new Uint8Array(w * h), H = new Uint32Array(256), col = new Uint16Array(w), row = new Uint16Array(h);
  for (let i = 0, k = 0; k < L.length; i += 4, k++) H[(L[k] = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11)]++;
  let paper = 255; for (let n = 0; paper > 0; paper--) if ((n += H[paper]) > L.length * 0.5) break; const ink = paper - 45; if (paper < 110) return null; // a dark photo stays whole
  for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k++) if (L[k] < ink) { col[x]++; row[y]++; }
  const rim = (a, len) => { const m = Math.round(a.length * 0.015), max = Math.round(a.length * 0.06), side = (g) => { let i = 0; while (i < max && a[g(i)] > len * 0.45) i++; return i ? i + 2 : m; }; return [side((i) => i), a.length - 1 - side((i) => a.length - 1 - i)]; };
  const [x0, x1] = rim(col, h), [y0, y1] = rim(row, w); col.fill(0); row.fill(0); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (L[y * w + x] < ink) { col[x]++; row[y]++; }
  const l = col.findIndex((n) => n > 1), t = row.findIndex((n) => n > 1); let r = w - 1, b = h - 1; while (r > 0 && col[r] < 2) r--; while (b > 0 && row[b] < 2) b--; if (l < 0 || t < 0 || r - l < w * 0.2 || b - t < h * 0.05) return null;
  const q = [Math.max(0, l / w - 0.015), Math.max(0, t / h - 0.012), Math.min(1, (r + 1) / w + 0.015), Math.min(1, (b + 1) / h + 0.012)];
  for (const [i, min] of [[0, 0.6], [1, 0.35]]) { const d = min - (q[i + 2] - q[i]); if (d > 0) { q[i] = Math.max(0, Math.min(1 - min, q[i] - d / 2)); q[i + 2] = q[i] + min; } } // a page with few signs does not become huge
  const c = q.map((v) => +v.toFixed(4)); return (c[2] - c[0]) * (c[3] - c[1]) > 0.97 ? null : c;
}

/** the frame around what is to be seen of a page. full = the picture of the whole page */
export function cutDialog(q, ok, full) {
  const d = document.createElement('div'); let c = (q.c || [0, 0, 1, 1]).slice(), g = null; d.className = 'modal lib-dlg cut-dlg';
  d.innerHTML = `<div class="modal-card"><h3>Zuschneiden</h3><p class="muted small">Ziehe die Ränder oder Ecken des Rahmens.</p><div class="cut-box"><div class="cut-fr"><i></i><i></i><i></i><i></i></div></div><label class="sw"><input type="checkbox" data-all> <span>Für alle Seiten übernehmen</span></label><div class="row-inline end"><button class="btn" data-auto>Automatisch</button><button class="btn" data-full>Ganze Seite</button><span style="flex:1"></span><button class="btn" data-x>Abbrechen</button><button class="btn primary" data-ok>Übernehmen</button></div></div>`;
  document.body.appendChild(d); const B = d.querySelector('.cut-box'), F = d.querySelector('.cut-fr'); B.prepend(full); const show = () => { F.style.cssText = `left:${c[0] * 100}%;top:${c[1] * 100}%;width:${(c[2] - c[0]) * 100}%;height:${(c[3] - c[1]) * 100}%`; }; show();
  const at = (e) => { const r = B.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, r]; };
  B.onpointerdown = (e) => { const [x, y, r] = at(e), nx = 34 / r.width, ny = 34 / r.height, dl = Math.abs(x - c[0]), dr = Math.abs(x - c[2]), dt = Math.abs(y - c[1]), db = Math.abs(y - c[3]); g = { h: Math.min(dl, dr) < nx ? (dl < dr ? 0 : 2) : null, v: Math.min(dt, db) < ny ? (dt < db ? 1 : 3) : null, x, y, c: c.slice() }; B.setPointerCapture(e.pointerId); e.preventDefault(); };
  B.onpointermove = (e) => {
    if (!g) return; const [x, y] = at(e), dx = x - g.x, dy = y - g.y, lim = (v) => Math.max(0, Math.min(1, v)); c = g.c.slice();
    if (g.h == null && g.v == null) { const mx = Math.max(-c[0], Math.min(1 - c[2], dx)), my = Math.max(-c[1], Math.min(1 - c[3], dy)); c = [c[0] + mx, c[1] + my, c[2] + mx, c[3] + my]; }
    if (g.h === 0) c[0] = Math.min(lim(c[0] + dx), c[2] - 0.1); if (g.h === 2) c[2] = Math.max(lim(c[2] + dx), c[0] + 0.1); if (g.v === 1) c[1] = Math.min(lim(c[1] + dy), c[3] - 0.08); if (g.v === 3) c[3] = Math.max(lim(c[3] + dy), c[1] + 0.08); show();
  };
  B.onpointerup = B.onpointercancel = () => { g = null; };
  d.onclick = (e) => {
    if (e.target.closest('[data-x]')) d.remove(); else if (e.target.closest('[data-full]')) { c = [0, 0, 1, 1]; show(); } else if (e.target.closest('[data-auto]')) { c = inkBox(full) || [0, 0, 1, 1]; show(); }
    else if (e.target.closest('[data-ok]')) { const n = c.map((v) => +v.toFixed(4)); d.remove(); ok(n[0] < 0.004 && n[1] < 0.004 && n[2] > 0.996 && n[3] > 0.996 ? null : n, d.querySelector('[data-all]').checked); }
  };
}

export function setupStage({ view: V, engine, store, pieces, settings, save, pop, dialog, toast, esc, ico, look, song, sing }) {
  const root = V.root, own = () => (V.view.pages && V.pageList() === V.view.pages ? V.view.pages : V.src.map((_, p) => ({ p })));
  // ---------- order, turn, cut ----------
  const small = async (q, w = 300) => { const S = V.src[q.p], rot = q.r || 0, c = V.cutOf(q), ratio = ((rot % 180 ? 1 / S.ratio : S.ratio) * (c[2] - c[0])) / (c[3] - c[1]), cv = document.createElement('canvas'); await V.paint(cv, S, rot, c, w, Math.max(1, Math.round(w / ratio))); return cv; };
  const plain = (l) => l.every((q, i) => q.p === i && !q.r && !q.c && !q.off) && l.length === V.src.length;
  const setPages = (l) => { const at = V.srcNow(), whole = (c) => c && c.join() === '0,0,1,1'; if (!V.trims(V.view)) for (const q of l) if (whole(q.c)) delete q.c; V.saveView({ pages: plain(l) ? null : l }); V.buildPages(0); const P = V.pages.find((x) => x.src === at); if (P) V.goTo(P.i, 0, true); };
  // ---------- white margins ----------
  // PDFs and pictures lose them by themselves: the first pages before they are shown, the others while reading
  V.trims = (v) => (v.trim ?? (settings.autoTrim === false ? 0 : 1)) === 1; let trimRun = 0;
  const boxOf = async (p) => {
    const c = inkBox(await small({ p, c: [0, 0, 1, 1] }, 420)); if (!c) return 0; const own = V.src[p].ratio;
    for (const a of V.ann[p] || []) { const b = V.box(a, own); c[0] = Math.max(0, Math.min(c[0], b[0] - 0.01)); c[1] = Math.max(0, Math.min(c[1], b[1] - 0.01)); c[2] = Math.min(1, Math.max(c[2], b[2] + 0.01)); c[3] = Math.min(1, Math.max(c[3], b[3] + 0.01)); }
    return c.map((v) => +v.toFixed(4));
  };
  const trimming = () => !V.rec.sheet && V.trims(V.view);
  async function ready() {
    trimRun++; if (!trimming()) return; if (V.view.auto) { V.auto = V.view.auto; return; } V.auto = {}; const l = V.pageList().filter((q) => !q.off), i = Math.min(V.rec.dvPage || 0, l.length - 1);
    for (const q of l.slice(i, i + 2)) if (!q.c && V.auto[q.p] == null) try { V.auto[q.p] = await boxOf(q.p); } catch (e) { V.auto[q.p] = 0; }
  }
  async function trimRest() {
    if (!trimming() || V.view.auto) return; const run = trimRun, rec = V.rec, A = V.auto, l = V.pageList().filter((q) => !q.off && !q.c), i = V.rec.dvPage || 0, L = [...new Set([...l.slice(i), ...l.slice(0, i)].map((q) => q.p))].filter((p) => A[p] == null), gone = () => run !== trimRun || V.rec !== rec; let some = [];
    for (const [k, p] of L.entries()) {
      do await new Promise((r) => setTimeout(r, V.painting || V.penBusy() ? 120 : 15)); while (!gone() && (V.painting || V.penBusy() || V.live)); if (gone()) return;
      try { A[p] = await boxOf(p); } catch (e) { A[p] = 0; } if (gone()) return; some.push(p); if (some.length >= 6 || k === L.length - 1) { V.recut(some); some = []; }
    }
    V.saveView({ auto: A });
  }
  async function setTrim(on) { const l = own().map((q) => { const n = { ...q }; delete n.c; return n; }); V.saveView({ trim: on ? 1 : 0, auto: null, pages: plain(l) ? null : l }); V.auto = null; await ready(); setPages(l); if (on) trimRest(); toast(on ? 'Weiße Ränder werden abgeschnitten. Die Datei selbst bleibt unverändert.' : 'Die ganzen Seiten sind zu sehen.', 2200); }
  function trimMenu(btn) {
    const on = V.trims(V.view), hand = own().some((q) => q.c); pop(btn, ['Ränder', ['crop', 'Automatisch abschneiden', '', () => setTrim(true), on && !hand], ['pointer', 'Von Hand zuschneiden …', '', trimHand, hand], ['expand', 'Ganze Seiten zeigen', '', () => setTrim(false), !on && !hand], '-', ['check', 'Neue Stücke automatisch zuschneiden', '', () => { settings.autoTrim = settings.autoTrim === false; save(); toast(settings.autoTrim === false ? 'Neue Stücke zeigen die ganze Seite.' : 'Neue Stücke werden automatisch zugeschnitten.', 2000); }, settings.autoTrim !== false]]);
  }
  function trimHand() { const l = own().map((q) => ({ ...q })), P = V.pages[V.cur || 0], q = l.filter((x) => !x.off)[P.i]; small({ p: P.src, r: P.rot, c: [0, 0, 1, 1] }, 900).then((full) => cutDialog({ p: P.src, r: P.rot, c: P.c }, (c, all) => { for (const x of all ? l : [q]) x.c = (c || [0, 0, 1, 1]).slice(); setPages(l); }, full)); }
  // ---------- pages: order, turn, cut, take out, put in ----------
  function pagesDialog(put = null) {
    const l = own().map((q) => ({ ...q })), d = document.createElement('div'), rec = V.rec, SRC = V.src.slice(), base = SRC.length, neu = [], sel = new Set(), can = !rec.sheet && !rec.home; d.className = 'modal lib-dlg pg-dlg pe-dlg';
    const B = [['back', 'left', 'Nach vorn'], ['fore', 'right', 'Nach hinten'], ['to', 'move', 'An Stelle …'], ['turn', 'redo', 'Drehen'], ['cut', 'crop', 'Zuschneiden'], ['copy', 'copy', 'Verdoppeln'], ['off', 'trash', 'Entfernen']];
    d.innerHTML = `<div class="modal-card"><h3>Seiten ordnen</h3><p class="muted small">Seiten antippen und unten wählen, oder mit gehaltenem Finger verschieben.</p><div class="pg-grid"></div><div class="pe-bar"><button data-a="all">${ico('check')}<span>Alle</span></button><button data-a="some">${ico('rows')}<span>Von – bis …</span></button>${B.map(([a, i, t]) => `<button data-a="${a}" data-s title="${t}">${ico(i)}<span>${t}</span></button>`).join('')}${can ? `<button data-a="add">${ico('plus')}<span>Einfügen …</span></button>` : ''}</div><div class="row-inline end"><button class="btn" data-reset>Wie in der Datei</button><span style="flex:1"></span><button class="btn" data-x>Abbrechen</button><button class="btn primary" data-ok>Fertig</button></div></div>`;
    document.body.appendChild(d); const G = d.querySelector('.pg-grid'), done = new Map(); let run = 0, busy = false; const cut = (q) => (q.c || q.p >= base ? q.c || [0, 0, 1, 1] : V.cutOf(q)), key = (q) => [q.p, q.r || 0, cut(q)].join('|');
    const pic = async (q, w) => { const S = SRC[q.p], rot = q.r || 0, c = cut(q), ratio = ((rot % 180 ? 1 / S.ratio : S.ratio) * (c[2] - c[0])) / (c[3] - c[1]), cv = document.createElement('canvas'); await V.paint(cv, S, rot, c, w, Math.max(1, Math.round(w / ratio))); return cv; };
    const mark = () => { [...G.children].forEach((x, i) => x.classList.toggle('sel', sel.has(l[i]))); d.querySelectorAll('[data-s]').forEach((b) => { b.disabled = !sel.size; }); const o = d.querySelector('[data-a=off]'), back = sel.size && [...sel].every((q) => q.off); o.lastChild.textContent = back ? 'Zurückholen' : 'Entfernen'; o.title = o.lastChild.textContent; };
    const io = new IntersectionObserver((E) => { for (const x of E) if (x.isIntersecting) { io.unobserve(x.target); queue.push(x.target); } work(); }, { root: G, rootMargin: '300px' }), queue = [];
    const work = async () => { if (busy) return; busy = true; while (queue.length && d.isConnected) { const x = queue.shift(), q = x.q, k = key(q); if (!x.isConnected) continue; try { if (!done.has(k)) done.set(k, (await pic(q, 220)).toDataURL('image/jpeg', 0.7)); } catch (e) { continue; } const im = new Image(); im.src = done.get(k); im.alt = ''; im.draggable = false; x.firstChild.replaceChildren(im); } busy = false; };
    const draw = () => { let n = 0; const top = G.scrollTop; for (const q of [...sel]) if (!l.includes(q)) sel.delete(q); G.innerHTML = l.map((q) => `<button class="pg-i${q.off ? ' off' : ''}${q.p >= base ? ' neu' : ''}"><div class="pg-pic"></div><b class="pg-n">${q.off ? 'weg' : ++n}</b></button>`).join(''); [...G.children].forEach((x, i) => { x.q = l[i]; const k = key(l[i]); if (done.has(k)) { const im = new Image(); im.src = done.get(k); im.alt = ''; im.draggable = false; x.firstChild.append(im); } else io.observe(x); }); G.scrollTop = top; mark(); };
    const move = (at) => { const S = l.filter((q) => sel.has(q)), before = l.slice(0, at).filter((q) => !sel.has(q)).length, rest = l.filter((q) => !sel.has(q)); rest.splice(before, 0, ...S); l.splice(0, l.length, ...rest); draw(); };
    // ----- moving with finger, pen or mouse -----
    let g = null; const line = document.createElement('i'); line.className = 'pe-line';
    const drop = (e) => { const T = [...G.children].filter((x) => x !== line); let best = null, bd = 1e9; T.forEach((x, i) => { const r = x.getBoundingClientRect(); for (const [k, X] of [[i, r.left], [i + 1, r.right]]) { const v = Math.abs(e.clientX - X) + Math.max(0, r.top - e.clientY, e.clientY - r.bottom) * 4; if (v < bd) { bd = v; best = [k, X, r]; } } }); return best; };
    const lift = () => { if (!g || g.on) return; g.on = true; if (!sel.has(g.q)) { sel.clear(); sel.add(g.q); mark(); } G.classList.add('drag'); G.append(line); try { G.setPointerCapture(g.id); } catch (e) { /* gone already */ } };
    const follow = (e) => { const b = drop(e), R = G.getBoundingClientRect(); if (!b) return; g.at = b[0]; line.style.cssText = `left:${b[1] - R.left + G.scrollLeft - 2}px;top:${b[2].top - R.top + G.scrollTop}px;height:${b[2].height}px`; g.v = e.clientY < R.top + 50 ? -9 : e.clientY > R.bottom - 50 ? 9 : 0; };
    const roll = () => { if (!g || !g.on || !d.isConnected) return; if (g.v) G.scrollTop += g.v; requestAnimationFrame(roll); };
    const leave = () => { clearTimeout(g && g.t); g = null; G.classList.remove('drag'); line.remove(); };
    G.addEventListener('pointerdown', (e) => { const x = e.target.closest('.pg-i'); if (!x || e.button || g) return; g = { id: e.pointerId, q: x.q, x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch' }; if (g.touch) g.t = setTimeout(() => { lift(); roll(); }, 320); });
    G.addEventListener('pointermove', (e) => { if (!g || g.id !== e.pointerId) return; if (!g.on) { if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < 8) return; if (g.touch) { leave(); return; } lift(); roll(); } follow(e); });
    G.addEventListener('pointerup', (e) => { if (!g || g.id !== e.pointerId) return; const { on, at, q } = g; leave(); if (on) { if (at != null) move(at); return; } if (sel.has(q)) sel.delete(q); else sel.add(q); mark(); });
    G.addEventListener('pointercancel', () => g && leave()); G.addEventListener('touchmove', (e) => { if (g && g.on && e.cancelable) e.preventDefault(); }, { passive: false }); G.addEventListener('contextmenu', (e) => e.preventDefault());
    G.addEventListener('keydown', (e) => { const x = e.target.closest('.pg-i'); if (x && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); if (sel.has(x.q)) sel.delete(x.q); else sel.add(x.q); mark(); } });
    // ----- pages of other files -----
    const add = async (R) => {
      let at = l.length; const S = l.map((q, i) => (sel.has(q) ? i : -1)).filter((i) => i >= 0); if (S.length) at = S[S.length - 1] + 1; sel.clear();
      for (const r of R) { try { const P = await pieces.part(r), q = await V.load({ id: 'neu', data: P.bytes, file: 'x.pdf', mime: 'application/pdf' }), off = SRC.length; if (!d.isConnected) { V.letGo(q); return; } SRC.push(...q.src); neu.push({ ...P, off, n: q.src.length, q }); const L = orderOf(P.view, q.src.length).map((x) => ({ ...x, p: x.p + off })); l.splice(at, 0, ...L); at += L.length; L.forEach((x) => sel.add(x)); draw(); } catch (e) { toast(`${r.name}: ${e.message}`, 4500); } }
      const x = G.querySelector('.sel'); if (x) x.scrollIntoView({ block: 'center' });
    };
    const addMenu = (b) => pop(b, ['Einfügen hinter der Auswahl, sonst am Ende', ['file', 'Dateien vom Gerät (PDF, Bilder) …', '', async () => add(await pieces.files('.pdf,image/*'))], ['folder', 'Stücke aus den Dateien …', '', () => pieces.choose(rec.id, add)], ['camera', 'Mit der Kamera scannen …', '', async () => { await finish(); if (!d.isConnected) pieces.camera(rec); }], ['rows', 'Leeres Notenpapier', '', async () => { const { paperPdf } = await import('./paper.js'); add([{ id: 'p', name: 'Notenpapier', file: 'p.pdf', mime: 'application/pdf', data: paperPdf({ kind: 'one', pages: 1, title: '' }).buffer }]); }]]);
    const shut = () => { d.remove(); io.disconnect(); neu.forEach((x) => V.letGo(x.q)); };
    async function finish() {
      if (!l.some((q) => !q.off)) { toast('Mindestens eine Seite muss bleiben.'); return; } const use = neu.filter((x) => l.some((q) => !q.off && q.p >= x.off && q.p < x.off + x.n));
      if (!use.length) { const L = l.filter((q) => q.p < base); shut(); if (V.rec === rec) setPages(L); return; }
      const ok = d.querySelector('[data-ok]'); if (ok.disabled) return; ok.disabled = true; ok.textContent = 'Wird gespeichert …';
      try {
        let at = base; const to = new Map(); for (const x of use) { for (let i = 0; i < x.n; i++) to.set(x.off + i, at + i); at += x.n; } const L = l.filter((q) => q.p < base || (to.has(q.p) && !q.off)).map((q) => (q.p < base ? q : { ...q, p: to.get(q.p) }));
        V.flush(); await pieces.saved(); const now = await store.get('scores', rec.id), P = [await pieces.part(now), ...use], r = await pieces.compose(P, { pages: L }); shut(); await pieces.show({ ...now, ...r, file: now.file.replace(/\.[^.]+$/, '') + '.pdf', mime: 'application/pdf', edited: Date.now(), dvPage: 0 }); toast('Eingefügt.', 1500);
      } catch (e) { ok.disabled = false; ok.textContent = 'Fertig'; toast('Einfügen ging nicht: ' + e.message, 5000); }
    }
    d.onclick = (e) => {
      if (e.target === d || e.target.closest('[data-x]')) { shut(); return; } if (e.target.closest('[data-ok]')) { finish(); return; }
      if (e.target.closest('[data-reset]')) { l.splice(0, l.length, ...V.src.map((_, p) => ({ p }))); draw(); return; }
      const b = e.target.closest('.pe-bar [data-a]'); if (!b || b.disabled) return; const a = b.dataset.a, S = l.filter((q) => sel.has(q)), idx = S.map((q) => l.indexOf(q));
      if (a === 'all') { if (sel.size === l.length) sel.clear(); else l.forEach((q) => sel.add(q)); mark(); }
      else if (a === 'some') { const t = prompt(`Welche Seiten? (1–${l.filter((q) => !q.off).length}, z. B. 3-8, 12)`, ''); if (!t) return; const v = l.filter((q) => !q.off), R = ranges(t, v.length); if (!R) { toast('Das habe ich nicht verstanden. Beispiel: 3-8, 12'); return; } sel.clear(); R.forEach((i) => sel.add(v[i])); mark(); const x = G.querySelector('.sel'); if (x) x.scrollIntoView({ block: 'center' }); }
      else if (a === 'add') addMenu(b);
      else if (a === 'back') move(Math.max(0, idx[0] - 1)); else if (a === 'fore') move(Math.min(l.length, idx[idx.length - 1] + 2));
      else if (a === 'to') { const n = parseInt(prompt(`An welche Stelle? (1–${l.length - S.length + 1})`, idx[0] + 1), 10); if (!n) return; const rest = l.filter((q) => !sel.has(q)); rest.splice(Math.max(0, Math.min(rest.length, n - 1)), 0, ...S); l.splice(0, l.length, ...rest); draw(); const x = G.querySelector('.sel'); if (x) x.scrollIntoView({ block: 'center' }); }
      else if (a === 'turn') { for (const q of S) { q.r = ((q.r || 0) + 90) % 360; if (q.c) q.c = turned(q.c, 90); if (!q.r) delete q.r; } draw(); }
      else if (a === 'copy') { const at = idx[idx.length - 1] + 1, C = S.map((q) => ({ ...q })); l.splice(at, 0, ...C); sel.clear(); C.forEach((q) => sel.add(q)); draw(); }
      else if (a === 'off') { const back = S.every((q) => q.off); for (const q of S) { if (back) delete q.off; else if (q.p >= base || l.some((x) => x !== q && x.p === q.p)) l.splice(l.indexOf(q), 1); else q.off = 1; } if (!back) sel.clear(); draw(); }
      else if (a === 'cut') pic({ p: S[0].p, r: S[0].r, c: [0, 0, 1, 1] }, 900).then((full) => cutDialog({ ...S[0], c: cut(S[0]) }, (c, all) => { for (const x of all ? l : S) x.c = (c || [0, 0, 1, 1]).slice(); draw(); }, full));
    };
    draw(); if (put) add(put);
  }
  // ---------- places and jumps ----------
  const sheet = () => (V.rec && V.rec.sheet ? V.rec.S : null); // notes, not a PDF
  const nowPlace = () => { const P = V.pages[V.cur || 0], y = V.paged ? 0 : Math.max(0, Math.min(1, (V.scroller.scrollTop + V.scroller.clientHeight * 0.25 - P.el.offsetTop) / P.h)); return { p: P.src, y: V.inv(P, 0.5, y < 0.02 ? 0 : y)[1], x: V.inv(P, 0.5, y)[0] }; };
  let pick = null;
  function setJump() {
    dialog('Knopf, der zu einer Stelle springt', `<label class="srow">Aufschrift <input data-n maxlength="24" placeholder="frei lassen: nur eine Zahl"></label><label class="sw"><input type="checkbox" data-r checked> <span>Am Ziel auch ein Knopf zurück</span></label><p class="muted small">Zum Beispiel für Wiederholungen, D. S. und Coda. Danach tippst du zuerst auf die Stelle für den Knopf, dann auf das Ziel.</p>`, async (d) => {
      const n = d.querySelector('[data-n]').value.trim(), r = d.querySelector('[data-r]').checked; setTimeout(async () => {
        const a = await pickAt('Wo soll der Knopf stehen?'); if (!a) return; const b = await pickAt('Wohin soll er springen?'); if (!b) return;
        V.saveView({ links: [...(V.view.links || []), { a, b, ...(n ? { n } : {}), ...(r ? { r: 1 } : {}) }] }); V.placePins(); toast('Fertig. Antippen springt zum Ziel, lange drücken ändert den Knopf.', 3200);
      }, 0);
    }).querySelector('[data-ok]').textContent = 'Weiter';
  }
  /** a tap on the sheet: [page of the file, x, y], or null. Turning pages goes on meanwhile */
  const pb = document.createElement('div'); pb.className = 'dv-pickbar hidden'; root.appendChild(pb); let pickEnd = null;
  function pickAt(say) {
    if (pickEnd) pickEnd(null); return new Promise((ok) => {
      const no = () => { pb.querySelector('span').textContent = `${(V.cur || 0) + 1} / ${V.pages.length}`; };
      pickEnd = (r) => { pickEnd = null; pick = null; V.onPick = null; pb.classList.add('hidden'); V.setTool('none'); ok(r); };
      V.setOver(false); V.setTool('link'); pick = true; pb.innerHTML = `<b>${esc(say)}</b><div><button data-p="-1" title="Zurück blättern" aria-label="Zurück blättern">${ico('left')}</button><span></span><button data-p="1" title="Weiter blättern" aria-label="Weiter blättern">${ico('right')}</button><button data-p="x">Abbrechen</button></div>`; pb.classList.remove('hidden'); no();
      pb.onclick = (e) => { const b = e.target.closest('[data-p]'); if (!b) return; if (b.dataset.p === 'x') pickEnd(null); else { V.goTo((V.cur || 0) + +b.dataset.p, 0, true); no(); } };
      V.onPick = (P, [x, y]) => pickEnd([P.src, +x.toFixed(4), +y.toFixed(4)]);
    });
  }
  /** one of these buttons: go there, name, places, colour, away */
  function linkMenu(btn, k) {
    const all = () => V.view.links || [], L = all()[k]; if (!L) return; const put = (p) => { const l = all().map((x, i) => (i === k ? { ...x, ...p } : x)); for (const q in l[k]) if (l[k][q] == null) delete l[k][q]; V.saveView({ links: l }); V.placePins(); };
    pop(btn, [esc(L.n || `Sprung ${k + 1}`), ['right', 'Zum Ziel springen', '', () => V.jump(k)], ['left', 'Zum Ausgangspunkt', '', () => V.jump(k, true)], '-', ['pen', 'Aufschrift …', '', () => { const n = prompt('Aufschrift (leer = Zahl):', L.n || ''); if (n != null) put({ n: n.trim().slice(0, 24) || null }); }], ['hand', 'Knopf verschieben', '', async () => { const a = await pickAt('Neue Stelle für den Knopf?'); if (a) put({ a }); }], ['target', 'Neues Ziel', '', async () => { const b = await pickAt('Wohin soll er springen?'); if (b) put({ b }); }], ['sun', 'Andere Farbe', '', () => put({ h: ((L.h ?? (k * 67 + 210) % 360) + 47) % 360 })], ['reload', 'Knopf zurück am Ziel', '', () => put({ r: L.r ? null : 1 }), !!L.r], '-', ['trash', 'Löschen', '', () => { const l = all().filter((_, i) => i !== k); V.saveView({ links: l.length ? l : null }); V.placePins(); }]]);
  }
  function marks(btn) {
    if (V.toc && !(V.view.marks || []).length && !V.tocSaid) V.tocSaid = true;
    const M = V.view.marks || [], L = V.view.links || [], place = (m) => { const P = V.pages.find((x) => x.src === m.p); return P ? 'S. ' + (P.i + 1) : 'ausgeblendet'; };
    // a requiem, an oratorio: its parts are bookmarks of their own accord
    const S = sheet(), T = S ? partsOf(S.sc).map((t) => ({ ...t, g: S.geo[t.m] })).filter((t) => t.g) : [];
    pop(btn, [...(T.length ? ['Teile des Stücks', ...T.map((t) => ['pin', esc(t.n), place({ p: t.g.p }), () => V.goSrc(t.g.p, t.g.x, Math.max(0, Math.min(...Object.values(t.g.st).map((q) => q[0])) - 0.06))])] : []), ...(M.length ? ['Lesezeichen', ...M.map((m) => ['pin', esc(m.n), place(m), () => V.goSrc(m.p, m.x ?? 0.5, m.y || 0)])] : []), ...(L.length ? ['Sprünge', ...L.map((q, k) => ['right', esc(q.n || `Sprung ${k + 1}`), `${place({ p: q.a[0] })} → ${place({ p: q.b[0] })}`, () => V.jump(k)])] : []), M.length || L.length ? '-' : null,
      ['plus', 'Lesezeichen hier setzen …', '', () => { const n = prompt('Name des Lesezeichens:', `Seite ${(V.cur || 0) + 1}`); if (n && n.trim()) { V.saveView({ marks: [...M, { n: n.trim().slice(0, 60), ...nowPlace() }] }); toast('Lesezeichen gesetzt.', 1200); } }], ['target', 'Knopf, der zu einer Stelle springt …', '', setJump], ...(V.toc ? [['rows', 'Lesezeichen der Datei übernehmen …', '', () => more.toc(true)]] : []),
      ...(sheet() ? [] : [['book', 'Inhaltsverzeichnis eintippen …', '', tocDialog]]),
      ...(M.length || L.length ? [['trash', 'Lesezeichen und Sprünge löschen …', '', dropMarks]] : [])]);
  }
  // a songbook: every song becomes a place, and with it an entry in the files under "Lesezeichen"
  function tocDialog() {
    const n = V.src.length, d = dialog('Inhaltsverzeichnis', `<p class="muted small">Eine Zeile je Stück: Titel und Seitenzahl. Jedes Stück steht danach in den Dateien unter „Lesezeichen“ und kann in Setlisten.</p><textarea class="nt-t" rows="8" data-t placeholder="Amazing Grace 12&#10;Der Mond ist aufgegangen 14"></textarea><label class="srow">Seite 1 des Buchs ist in der Datei Seite <input type="number" data-n min="1" max="${n}" value="1"></label><p class="muted small" data-p></p>`, (x) => {
      const r = look2(x); if (!r.out.length) return false; const M = V.view.marks || [], neu = r.out.filter((q) => !M.some((m) => m.n === q.n && m.p === q.p)); V.saveView({ marks: [...M, ...neu].sort((a, b) => a.p - b.p || (a.y || 0) - (b.y || 0)) }); toast(`${neu.length} Lesezeichen angelegt.`, 1800);
    });
    const look2 = (x) => { const r = readToc(x.querySelector('[data-t]').value, +x.querySelector('[data-n]').value || 1, n); x.querySelector('[data-p]').textContent = r.out.length || r.bad.length ? `${r.out.length} erkannt${r.bad.length ? `, nicht verstanden: ${r.bad.slice(0, 3).join(' | ')}` : ''}` : ''; return r; };
    d.addEventListener('input', () => look2(d)); d.querySelector('[data-ok]').textContent = 'Anlegen';
  }
  V.enter = () => V.setStage(true);
  // a place asked for from the files or a set list
  V.toWant = () => { const w = V.want; V.want = null; if (!w || !V.pages.length) return; const m = (V.view.marks || []).find((x) => x.n === w.n && (w.p == null || x.p === w.p)) || (V.view.marks || []).find((x) => x.n === w.n); if (m) V.goSrc(m.p, m.x ?? 0.5, m.y || 0, true); };
  function dropMarks() {
    const M = V.view.marks || [], L = V.view.links || [];
    dialog('Was soll weg?', [...M.map((m, i) => `<label class="sw"><input type="checkbox" data-m="${i}"> <span>${esc(m.n)}</span></label>`), ...L.map((_, i) => `<label class="sw"><input type="checkbox" data-l="${i}"> <span>Sprung ${i + 1}</span></label>`)].join(''), (d) => {
      const on = (k, i) => d.querySelector(`[data-${k}="${i}"]`).checked, m = M.filter((_, i) => !on('m', i)), l = L.filter((_, i) => !on('l', i)); V.saveView({ marks: m.length ? m : null, links: l.length ? l : null }); V.placePins();
    });
  }
  // ---------- view menu ----------
  function view(btn) {
    const cur = settings.paper || '', S = sheet(), Z = sing.size();
    pop(btn, [...(S ? ['Noten', ['file', 'Als Blatt Papier', '', () => sing.paper('page'), !sing.fit()], ['expand', 'An den Bildschirm angepasst', '', () => sing.paper('fit'), sing.fit()], ['zoomin', 'Noten größer', Math.round(Z * 100) + ' %', () => sing.size(Z * 1.15)], ['zoomout', 'Noten kleiner', '', () => sing.size(Z / 1.15)]] : []),'Blättern', ...MODES.map(([k, t, i]) => [i, t, '', () => V.setMode(k), V.mode === k]), 'Papier', ...LOOKS.map(([k, t]) => ['file', t, '', () => look(k), cur === k]), '-',
      ...(V.rec.score ? [['sliders', 'Seite einrichten …', '', () => sing.pdf(true)]] : []), ['clock', 'Uhrzeit beim Aufführen', '', () => { settings.singClock = !clockOn(); save(); tick(); }, clockOn()], ['layers', 'Seiten ordnen, einfügen, entfernen …', '', () => pagesDialog()], ...(S ? [] : [['crop', 'Ränder …', '', () => setTimeout(() => trimMenu(btn), 0)]]), ...(V.rec.sheet ? [] : [['sun', 'Scan aufhellen (weißer Grund)', '', () => { V.saveView({ clean: V.view.clean ? null : 1 }); clean(); }, !!V.view.clean]])]);
  }
  const clean = () => root.classList.toggle('clean', !!V.view.clean && !V.rec.sheet)
  // ---------- running along ----------
  const box = document.createElement('div'); box.className = 'dv-run hidden'; root.appendChild(box); const beat = document.createElement('div'); beat.className = 'dv-beat hidden'; root.appendChild(beat);
  const R = { on: false, t: 0, audio: null, url: '', learn: null, last: 0, a: null, b: null, wait: false }; let raf = 0;
  const metro = new Metronome(engine, (b, bar) => { const end = V.view.mstop; if (end && !R.wait && !R.on && bar >= end) { hush(); return; } beat.className = 'dv-beat' + (b ? '' : ' one') + (V.view.mshow === 'edge' ? ' edge' : ''); beat.innerHTML = Array.from({ length: metro.beats }, (_, i) => `<i class="${i === b ? 'on' : ''}"></i>`).join(''); if (R.wait && bar >= 1) { R.wait = false; begin(); if (R.audio) hush(); } });
  const quiet = () => { metro.silent = !!V.view.mshow; };
  const hush = () => { metro.stop(); beat.classList.add('hidden'); };
  const played = () => { const S = sheet(); return S && (S.T || (S.T = sing.times(S.sc))); }; // notes know how long they take
  const dur = () => (R.audio && isFinite(R.audio.duration) ? R.audio.duration : V.view.dur || (played() ? Math.max(5, played().total) : 180)), now = () => (R.audio ? R.audio.currentTime : R.t);
  const q = (s) => box.querySelector(s);
  const bpm = () => V.view.bpm || (sheet() && Math.round(sheet().sc.tempo)) || 90, beats = () => { const S = sheet(), t = S && layoutTime(S.sc); return V.view.beats || (t && t <= 7 ? t : 4); };
  function draw() {
    const v = V.view, has = !!v.audio || !!R.made, h = has && R.audio;
    box.classList.toggle('ear', !!R.ear); // while listening only what is needed then: the notes stay in sight
    box.innerHTML = `<div class="dr-h"><button class="btn primary" data-r="play" title="Start / Pause">${ico(R.on ? 'pause' : 'play')}</button><input type="range" data-r="pos" min="0" max="1000" value="0" aria-label="Stelle"><span class="dr-t"></span><button class="opts-x" data-r="x" title="Schließen">${ico('x')}</button></div>
      <div class="dr-r"><span>Tonspur</span>${has ? `${(v.tracks || []).length > 1 && !R.made ? `<select data-r="track" aria-label="Tonspur">${v.tracks.map((x) => `<option value="${esc(x.id)}"${x.id === v.audio ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select>` : `<b class="dr-n">${esc(R.made || v.audioName || 'Aufnahme')}</b>`}${R.made ? '' : `<button class="mini" data-r="rec" title="Weitere Tonspur">${ico('plus')}</button>`}${R.made ? '' : `<button class="mini" data-r="edit" title="Im Audio-Editor schneiden und bearbeiten" aria-label="Im Audio-Editor bearbeiten">${ico('wave')}</button>`}<button class="mini" data-r="aoff">Entfernen</button>` : `${sheet() ? '<button class="mini go" data-r="made">Aus den Noten</button>' : ''}<button class="mini" data-r="file">Datei wählen</button><button class="mini" data-r="rec">Aus Aufnahmen</button><input type="file" accept="audio/*" hidden>`}</div>
      ${h ? `<div class="dr-r"><span>Tempo</span><input type="range" data-r="rate" min="50" max="125" step="1" value="${Math.round((v.rate || 1) * 100)}" aria-label="Tempo"><output>${Math.round((v.rate || 1) * 100)} %</output><button class="mini${R.a != null ? ' active' : ''}" data-r="a" title="Anfang der Schleife">A</button><button class="mini${R.b != null ? ' active' : ''}" data-r="b" title="Ende der Schleife">B</button></div>` : `<label class="dr-r"><span>Dauer</span><input type="text" inputmode="numeric" data-r="dur" value="${mmss(dur())}" aria-label="Dauer in Minuten und Sekunden"><small class="muted">Min:Sek</small></label>`}
      ${canEar() && !has ? `<div class="dr-r"><span>Mikrofon</span><label class="sw"><input type="checkbox" data-r="ear"${v.ear ? ' checked' : ''}> <span>hört mit</span></label>${v.ear ? `<span class="dr-ear"${R.ear ? ' data-ear="wait"' : ''}><i></i><b>${R.ear ? '' : 'Start mit ▶'}</b></span>` : '<small class="muted">folgt deinem Tempo</small>'}</div>` : ''}
      <div class="dr-r"><span>Blättern</span><label class="sw"><input type="checkbox" data-r="follow"${v.follow === false ? '' : ' checked'}> <span>von selbst</span></label>${v.turns ? '<button class="mini" data-r="forget">Zeiten vergessen</button>' : ''}<button class="mini${R.learn ? ' active' : ''}" data-r="learn" title="Einmal mitlaufen lassen und selbst blättern. Cantoro merkt sich die Zeiten.">${R.learn ? 'Fertig gelernt' : 'Zeiten lernen'}</button></div>
      <div class="dr-r"><span>Metronom</span><input type="number" data-r="bpm" min="20" max="300" value="${bpm()}" aria-label="Schläge pro Minute"><select data-r="beats" aria-label="Schläge je Takt">${[1, 2, 3, 4, 5, 6, 7].map((n) => `<option${n === beats() ? ' selected' : ''}>${n}</option>`).join('')}</select><select data-r="click" aria-label="Metronom">${[['', 'aus'], ['in', 'nur einzählen'], ['on', 'ganz durch']].map(([k, t]) => `<option value="${k}"${(v.click || '') === k ? ' selected' : ''}>${t}</option>`).join('')}</select></div>
      <div class="dr-r"><span>Schlag</span><select data-r="mshow" aria-label="Metronom hören oder sehen">${[['', 'hören'], ['see', 'nur sehen'], ['edge', 'Rand leuchtet']].map(([k, t]) => `<option value="${k}"${(v.mshow || '') === k ? ' selected' : ''}>${t}</option>`).join('')}</select><select data-r="mstop" aria-label="Metronom hört auf">${[['', 'endlos'], [1, '1 Takt'], [2, '2 Takte'], [4, '4 Takte'], [8, '8 Takte']].map(([k, t]) => `<option value="${k}"${String(v.mstop || '') === String(k) ? ' selected' : ''}>${t}</option>`).join('')}</select></div>`;
    tickUi();
  }
  const tickUi = () => { playUi(); if (box.classList.contains('hidden')) return; const d = dur(), t = now(); q('.dr-t').textContent = `${mmss(t)} / ${mmss(d)}`; if (document.activeElement !== q('[data-r=pos]')) q('[data-r=pos]').value = d ? (t / d) * 1000 : 0; };
  async function loadAudio() {
    dropAudio(); const id = V.view.audio, rec = V.rec; if (!id) return; const r = await store.get('recordings', id).catch(() => null); if (V.rec !== rec) return; if (!r || !r.blob) { V.saveView({ audio: null, audioName: null }); return; }
    R.url = URL.createObjectURL(r.blob); R.audio = new Audio(R.url); R.audio.preservesPitch = true; R.audio.playbackRate = V.view.rate || 1; R.audio.volume = V.view.vol ?? 1; if (part().a) R.audio.currentTime = part().a; R.audio.onloadedmetadata = draw; R.audio.onended = () => stop(true);
  }
  const part = () => (!R.made && (V.view.tracks || []).find((t) => t.id === V.view.audio)) || {}; // only a part of the recording: { a, b } in seconds
  // the accompaniment, played from the notes: everything, the own voice louder, or without it
  function makeDialog() {
    const S = sheet(), voc = S.own, L = [['', 'Alle Stimmen gleich laut'], ...(voc ? [['loud', `${esc(voc.name)} lauter`], ['minus', `ohne ${esc(voc.name)} (selbst singen)`]] : [])];
    const d = dialog('Begleitung aus den Noten', `${L.map(([k, t], i) => `<label class="sw"><input type="radio" name="mk" value="${k}"${i === L.length - 1 && voc ? ' checked' : i === 0 && !voc ? ' checked' : ''}> <span>${t}</span></label>`).join('')}<label class="sw"><input type="checkbox" data-in checked> <span>Einen Takt einzählen</span></label>${voc ? '' : '<p class="muted small">Wähle zuerst „Meine Stimme“, dann kannst du sie lauter hören oder weglassen.</p>'}<p class="muted small" data-p></p>`, async () => {
      if (d.busy) return false; d.busy = true; const how = d.querySelector('[name=mk]:checked').value, rec = V.rec, say = d.querySelector('[data-p]');
      try {
        const r = await sing.make(S, how, d.querySelector('[data-in]').checked, (f) => { say.textContent = `Wird vorbereitet … ${Math.round(f * 100)} %`; }, () => !d.isConnected); if (!r || V.rec !== rec) return true;
        stop(); dropAudio(); R.made = how === 'minus' ? `Begleitung ohne ${voc.name}` : how === 'loud' ? `Begleitung, ${voc.name} lauter` : 'Begleitung'; R.lead = r.lead; R.url = URL.createObjectURL(r.blob); R.audio = new Audio(R.url); R.audio.preservesPitch = true; R.audio.playbackRate = V.view.rate || 1; R.audio.onloadedmetadata = draw; R.audio.onended = () => stop(true); draw(); toast('Bereit. Start mit ▶ oder Pedal.', 2000); return true;
      } catch (e) { say.textContent = e.message; d.busy = false; return false; }
    }); d.querySelector('[data-ok]').textContent = 'Vorbereiten';
  }
  function dropAudio() { R.made = ''; R.lead = 0; markBar(null); if (R.audio) { R.audio.pause(); R.audio.src = ''; } if (R.url) URL.revokeObjectURL(R.url); R.audio = null; R.url = ''; R.a = R.b = null; }
  // where the pages have to be at time t: learned turns, or spread evenly over the whole time
  const cue = document.createElement('div'); cue.className = 'dv-cue'; let cueAt = null;
  function markBar(m) { if (m === cueAt) return null; cueAt = m; const S = sheet(), b = S && m != null && S.geo[m]; cue.remove(); if (!b) return null; const P = V.pages.find((q) => q.src === b.p); if (!P) return null; const Y = Object.values(b.st), y0 = Math.min(...Y.map((s) => s[0] - s[1] * 0.6)), y1 = Math.max(...Y.map((s) => s[0] + s[1] * 1.6)), [u, v] = V.fwd(P, b.x, y0), [u2, v2] = V.fwd(P, b.x + b.w, y1); cue.style.cssText = `left:${Math.min(u, u2) * 100}%;top:${Math.min(v, v2) * 100}%;width:${Math.abs(u2 - u) * 100}%;height:${Math.abs(v2 - v) * 100}%`; P.el.append(cue); return [P, Math.min(v, v2), Math.max(v, v2)]; }
  // ---------- by ear ----------
  // the microphone hears where the music is: the bar is marked and the pages turn without a fixed tempo
  const ear = { on: false, F: null, way: null, off: null, o: null, run: 0 }, canEar = () => !!sheet() && !V.rec.words, earOn = () => !!V.view.ear && canEar() && !R.made && !V.view.audio;
  async function listenIn() {
    const S = sheet(), run = ++ear.run, rec = V.rec, L = await import('./mithoeren.js'); await engine.init(); if (run !== ear.run || V.rec !== rec) return;
    if (!ear.way || ear.S !== S) { ear.S = S; ear.way = L.route(S.sc, S.own ? S.own.gis : []); } if (!ear.way.tune.some((l) => l.length)) { stop(); toast('In diesem Stück stehen keine Töne, denen ich folgen könnte.', 3000); return; }
    ear.F = new L.Follower(ear.way); ear.F.start(ear.way.total * Math.min(1, R.t / dur())); ear.o = null;
    try { const off = await L.listen(() => engine.ctx, ear.F, (o) => { if (run !== ear.run) return; ear.o = o; heard(o); }, { a4: settings.a4 || 440 }); if (run !== ear.run) { off(); return; } ear.off = off; ear.on = true; root.classList.add('hearing'); draw(); }
    catch (e) { if (run !== ear.run) return; stop(); toast(/denied|NotAllowed|permission/i.test(e.name + e.message) ? 'Das Mikrofon ist für Cantoro nicht erlaubt. Tippe im Browser auf das Schloss neben der Adresse.' : 'Mikrofon: ' + e.message, 4500); }
  }
  function deaf() { ear.run++; if (ear.off) ear.off(); ear.off = null; ear.on = false; ear.o = null; root.classList.remove('hearing'); }
  function heard(o) {
    R.t = (o.sec / ear.way.total) * dur(); const w = q('[data-ear]'); if (w) { w.dataset.ear = !o.begun ? 'wait' : o.sure > 0.6 ? 'ok' : 'seek'; w.style.setProperty('--lv', o.loud ? 1 : 0.35); } if (!o.begun) return;
    // the page turns a moment before its last bar is over
    const i = Math.min(ear.way.N - 1, Math.round((o.sec + 0.9 * Math.min(1.5, ear.F.speed)) / ear.way.step)); showBar(o.bar, o.sure > 0.5 ? ear.way.bar[i] : o.bar);
    if (o.end) { ear.quiet = (ear.quiet || 0) + (o.loud ? 0 : 1); if (ear.quiet > 50) { stop(); R.t = 0; markBar(null); draw(); } } else ear.quiet = 0;
  }
  // somebody turns the page by hand: go on listening there
  const turn0 = V.turn.bind(V); V.turn = (d) => { turn0(d); if (!ear.on || !V.paged) return; const S = sheet(), W = ear.way, ps = V.pages.slice(V.pos, V.pos + V.cols).map((P) => P.src), on = (m) => S.geo[m] && ps.includes(S.geo[m].p), at = Math.round(ear.F.at); if (on(W.bar[at])) return; let best = -1; for (let i = 0; i < W.N; i++) if (on(W.bar[i]) && (!i || !on(W.bar[i - 1])) && (best < 0 || Math.abs(i - at) < Math.abs(best - at))) best = i; if (best >= 0) ear.F.start(best * W.step); };
  function showBar(m, ahead = m) {
    const S = sheet(); while (m > 0 && !S.geo[m]) m--; while (ahead > 0 && !S.geo[ahead]) ahead--; const z = markBar(m); if (V.view.follow === false) return; if (z) inSight(z);
    if (V.paged && ahead !== m && S.geo[ahead] && S.geo[m] && S.geo[ahead].p !== S.geo[m].p) { const P = V.pages.find((x) => x.src === S.geo[ahead].p); if (P && (P.i < V.pos || P.i >= V.pos + V.cols)) V.goTo(P.i); }
  }
  // notes: the bar that sounds is marked, and its line kept in sight
  function followBars(t) {
    const T = played(), S = sheet(), k = R.audio ? 1 : dur() / T.total, x = (t - (R.lead || 0)) / k; let m = T.at.length ? T.at[0][1] : 0; for (const q of T.at) { if (q[0] > x + 0.03) break; m = q[1]; } while (m > 0 && !S.geo[m]) m--; // bars joined into a long rest
    const q = markBar(m); if (q && V.view.follow !== false) inSight(q);
  }
  function inSight([P, a, b]) {
    const sc = V.scroller, y = P.el.offsetTop + a * P.h, y2 = P.el.offsetTop + b * P.h;
    if (V.paged) { if (P.i < V.pos || P.i >= V.pos + V.cols) V.goTo(P.i); if (sc.scrollHeight > sc.clientHeight + 4 && (y < sc.scrollTop || y2 > sc.scrollTop + sc.clientHeight)) sc.scrollTo({ top: y - 20, behavior: 'smooth' }); } else if (y < sc.scrollTop + 4 || y2 > sc.scrollTop + sc.clientHeight * 0.62) sc.scrollTo({ top: Math.max(0, y - 14), behavior: 'smooth' });
  }
  function follow(t, dt) {
    if (R.learn) return; const T = V.view.turns; if (sheet() && !T && !(V.view.audio && !R.made)) { followBars(t); return; } if (V.view.follow === false) return;
    if (T) { let e = T[0]; for (const x of T) if (x.t <= t + 0.02) e = x; if (R.pg !== e) { R.pg = e; if (e.pg !== V.cur || !!e.h !== V.half) { V.goTo(e.h ? e.pg - 1 : e.pg); if (e.h && V.halves) V.step(1); } } return; }
    const f = t / dur();
    if (V.paged) { const n = V.pages.length, per = V.cols, k = V.halves && per === 1 ? Math.min(2 * n - 2, Math.floor(f * (2 * n - 1))) : Math.min(Math.ceil(n / per) - 1, Math.floor(f * Math.ceil(n / per))); if (R.pg !== k) { const first = R.pg == null; R.pg = k; if (V.halves && per === 1) { V.goTo(k >> 1); if (k % 2) V.step(1); } else if (!first || t < 1) V.goTo(k * per); } return; }
    const L = V.pages[V.pages.length - 1], all = L.el.offsetTop + L.h, sc = V.scroller, a = sc.clientHeight * 0.4; if (f * all < a || (1 - f) * all < sc.clientHeight - a - 10) return; // the first and the last lines are on the screen anyway
    R.px = (R.px || 0) + (dt / dur()) * all; const px = Math.floor(R.px); if (px) { R.px -= px; sc.scrollTop += px; }
  }
  function loop() {
    if (!R.on) return; if (R.ear) { tickUi(); raf = requestAnimationFrame(loop); return; } const n = performance.now(), dt = Math.min(1, (n - R.last) / 1000); R.last = n; if (!R.audio) R.t += dt;
    let t = now(); if (R.b != null && t >= R.b) { seek(R.a || 0); t = now(); } if (R.audio && part().b && t >= part().b) { stop(true); return; } follow(t, dt * (R.audio ? R.audio.playbackRate : 1)); tickUi(); if (!R.audio && t >= dur()) { stop(true); return; } raf = requestAnimationFrame(loop);
  }
  const seek = (t) => { R.pg = null; if (R.audio) R.audio.currentTime = t; else R.t = t; if (ear.F && R.ear) { ear.F.start((t / dur()) * ear.way.total); cueAt = null; } };
  function begin() { cueAt = null; if (now() < 0.05 && !R.learn && V.view.follow !== false) V.goTo(0, 0, true); R.on = true; R.ear = earOn() && !R.learn; if (R.ear) listenIn(); R.pg = null; R.last = performance.now(); if (R.audio) R.audio.play().catch((e) => { stop(); toast('Tonspur: ' + e.message, 3000); }); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); draw(); }
  function start() { const c = R.made || earOn() ? '' : V.view.click; if (c && !metro.running) { metro.bpm = bpm(); metro.setBeats(beats()); quiet(); metro.accents[0] = 2; R.wait = true; metro.start(); return; } begin(); }
  function stop(end = false) { const was = R.on || R.wait; R.on = R.wait = false; R.ear = false; deaf(); cancelAnimationFrame(raf); if (R.audio) R.audio.pause(); hush(); if (end) { seek(part().a || 0); markBar(null); if (R.learn) learnt(); } if (was && V.rec) draw(); }
  function setEar(on) { const was = R.on; stop(); V.saveView({ ear: on ? 1 : null }); if (on && !settings.earSaid) { settings.earSaid = true; save(); toast('Cantoro hört zu und blättert mit. Der Ton bleibt auf diesem Gerät und wird nicht gespeichert.', 5000); } if (on && was) start(); draw(); }
  const toggle = () => { if (R.on || R.wait) stop(); else start(); playUi(); };
  function learnt() { const l = R.learn; R.learn = null; if (l && l.length > 1) { V.saveView({ turns: l }); toast(`${l.length - 1} Umblätter-Stellen gemerkt.`, 2400); } }
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-r]'), a = b && b.dataset.r; if (!a) return;
    if (a === 'play') toggle(); else if (a === 'x') { box.classList.add('hidden'); if (!R.on) markBar(null); } else if (a === 'file') q('input[type=file]').click(); else if (a === 'rec') pickRec(b); else if (a === 'made') makeDialog(); else if (a === 'edit') { stop(); sing.audio(V.view.audio); }
    else if (a === 'aoff') { stop(); dropAudio(); const l = (V.view.tracks || []).filter((x) => x.id !== V.view.audio), n = l[0]; V.saveView({ audio: n ? n.id : null, audioName: n ? n.name : null, rate: null, tracks: l.length ? l : null }); loadAudio().then(draw); }
    else if (a === 'a' || a === 'b') { R[a] = R[a] != null ? null : now(); if (R.a != null && R.b != null && R.b <= R.a) R[a === 'a' ? 'b' : 'a'] = null; draw(); }
    else if (a === 'forget') { V.saveView({ turns: null }); draw(); }
    else if (a === 'learn') { if (R.learn) { stop(); learnt(); draw(); } else { stop(); seek(0); V.goTo(0, 0, true); R.learn = [{ t: 0, pg: 0 }]; start(); draw(); toast('Blättere jetzt selbst, passend zur Musik.', 3000); } }
  });
  box.addEventListener('input', (e) => { const a = e.target.dataset.r; if (a === 'pos') { seek((e.target.value / 1000) * dur()); q('.dr-t').textContent = `${mmss(now())} / ${mmss(dur())}`; } if (a === 'rate') { const v = e.target.value / 100; if (R.audio) R.audio.playbackRate = v; e.target.nextElementSibling.textContent = e.target.value + ' %'; V.saveView({ rate: v }); } });
  box.addEventListener('change', (e) => {
    const x = e.target, a = x.dataset.r; if (x.type === 'file') { const f = x.files[0]; if (f) addAudio(f); return; }
    if (a === 'dur') { const s = secs(x.value); if (s >= 5) V.saveView({ dur: s }); draw(); } if (a === 'track') { const t = (V.view.tracks || []).find((q) => q.id === x.value); if (t) setTrack(t.id, t.name); } if (a === 'ear') setEar(x.checked); if (a === 'follow') V.saveView({ follow: x.checked ? null : false }); if (a === 'bpm') { V.saveView({ bpm: Math.max(20, Math.min(300, +x.value || 90)) }); metro.setBpm(V.view.bpm); } if (a === 'beats') { V.saveView({ beats: +x.value }); metro.setBeats(+x.value); } if (a === 'mshow') { V.saveView({ mshow: x.value || null }); quiet(); } if (a === 'mstop') V.saveView({ mstop: +x.value || null }); if (a === 'click') { V.saveView({ click: x.value || null }); if (x.value !== 'on' && !R.wait) hush(); }
  });
  async function addAudio(f) { const id = 'a' + Date.now(), name = f.name.replace(/\.[^.]+$/, ''), rec = V.rec; try { await store.put('recordings', { id, kind: 'audio', name, blob: f, mime: f.type || 'audio/mpeg', created: Date.now() }); } catch (e) { toast('Speichern fehlgeschlagen: ' + e.message, 4000); return; } if (V.rec !== rec) return; await setTrack(id, name); }
  async function setTrack(id, name) { const l = (V.view.tracks || (V.view.audio ? [{ id: V.view.audio, name: V.view.audioName || 'Aufnahme' }] : [])).slice(); if (!l.some((x) => x.id === id)) l.push({ id, name }); stop(); V.saveView({ audio: id, audioName: name, tracks: l }); R.t = 0; await loadAudio(); draw(); }
  async function playTrack(id) { if (V.view.audio === id && R.audio && !R.made) { toggle(); return; } const r = await store.get('recordings', id).catch(() => null); if (!r) { toast('Diese Aufnahme gibt es nicht mehr.'); return; } await setTrack(id, r.name); begin(); playUi(); }
  async function pickRec(b) { const l = (await store.all('recordings')).filter((r) => (r.kind === 'audio' && r.blob)).sort((x, y) => y.created - x.created).slice(0, 30); if (!l.length) { toast('Noch keine Tonaufnahmen vorhanden.'); return; } pop(b, [...l.map((r) => ['wave', esc(r.name), '', () => setTrack(r.id, r.name)]), '-', ['trash', 'Aufräumen …', '', () => tidy()]]); }
  // recordings of earlier versions and sound files that nobody needs any more
  async function tidy() {
    const l = (await store.all('recordings')).sort((x, y) => y.created - x.created), used = new Set((await sing.recs()).flatMap((r) => (r.view ? [r.view.audio, ...(r.view.tracks || []).map((x) => x.id)] : []))), d = dialog('Tonspuren und Aufnahmen aufräumen', `<p class="muted small">Angekreuztes wird gelöscht.</p><div class="dp-l">${l.map((r) => `<label><input type="checkbox" value="${esc(String(r.id))}"><span><b>${esc(r.name)}</b><small class="muted">${[new Date(r.created).toLocaleDateString('de-DE'), used.has(r.id) && 'gehört zu einem Stück'].filter(Boolean).join(' · ')}</small></span></label>`).join('')}</div>`, async (x) => { const k = [...x.querySelectorAll('input:checked')].map((q) => q.value); for (const r of l) if (k.includes(String(r.id))) await store.del('recordings', r.id); if (k.length) toast(`${k.length} gelöscht.`, 1800); }); d.querySelector('[data-ok]').textContent = 'Löschen';
  }
  // ---------- pedal and keys ----------
  const keys = () => settings.pedal || (settings.pedal = {});
  function pedalDialog() {
    let wait = null; const row = () => ACTIONS.map(([a, t]) => { const l = Object.keys(keys()).filter((k) => keys()[k] === a); return `<div class="pd-r"><span>${t}</span><span class="pd-k">${l.map((k) => `<button class="mini" data-del="${esc(k)}" title="Entfernen">${esc(keyName(k))} ×</button>`).join('')}<button class="mini${wait === a ? ' active' : ''}" data-set="${a}">${wait === a ? 'Jetzt drücken …' : 'Belegen'}</button></span></div>`; }).join('');
    const std = (k) => (k === 'PageDown' || k === 'ArrowRight' || k === 'ArrowDown' || k === ' ' || k === 'Enter' ? 'next' : k === 'PageUp' || k === 'ArrowLeft' || k === 'ArrowUp' ? 'prev' : ''), nameA = (a) => (ACTIONS.find((x) => x[0] === a) || ['', ''])[1];
    const d = dialog('Fußpedal und Tasten', `<div class="pd-t" role="status"><b>Tritt auf das Pedal</b><small>Hier steht dann, was ankommt.</small></div><div class="pd-q"></div>
      <details class="small"><summary>Bluetooth-Pedal verbinden</summary><ol><li>Pedal einschalten und koppeln, wie es seine Anleitung sagt. Meist blinkt dann ein Licht.</li><li>Am Tablet: Einstellungen → Bluetooth → neues Gerät → Pedal antippen. Es meldet sich wie eine Tastatur.</li><li>Zurück hierher und einmal treten.</li></ol><p class="muted">Hat das Pedal mehrere Betriebsarten, nimm „Bild ↑/↓“ oder „Pfeiltasten“ (nicht Maus oder Lautstärke). Kommt nichts an, öffne eine Notiz-App: Schreibt oder bewegt sich dort auch nichts, liegt es an der Verbindung. Erscheint die Bildschirmtastatur nicht mehr, solange das Pedal verbunden ist, schalte sie in den Android-Einstellungen unter „Physische Tastatur“ ein.</p></details>
      <label class="srow">Doppelte Tritte ignorieren <select data-gap>${[[0, 'aus'], [130, 'kurz'], [400, 'mittel (½ s)'], [900, 'lang (1 s)']].map(([v, t]) => `<option value="${v}"${(settings.pedalGap ?? 130) === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      <p class="muted small">Ohne Belegung blättern Pfeiltasten, Bild ↑/↓, Leertaste und Eingabe. Für alles andere: „Belegen“ antippen und treten. Auch Schalter an einem MIDI-Klavier gehen.</p><div class="pd-l">${row()}</div>`, () => { off(); }), L = d.querySelector('.pd-l'), T = d.querySelector('.pd-t'), Q = d.querySelector('.pd-q'); let lastK = '';
    const got = (k) => { const a = keys()[k] || std(k); lastK = k; T.classList.remove('hit'); void T.offsetWidth; T.classList.add('hit'); T.innerHTML = `<b>${esc(keyName(k))}</b><small>${a ? esc(nameA(a)) : 'noch ohne Aufgabe'}</small>`; Q.innerHTML = [['next', 'Soll weiter blättern'], ['prev', 'Soll zurück blättern']].filter(([x]) => x !== a).map(([x, t]) => `<button class="mini" data-q="${x}">${t}</button>`).join(''); };
    Q.onclick = (e) => { const b = e.target.closest('[data-q]'); if (!b || !lastK) return; keys()[lastK] = b.dataset.q; save(); redraw(); got(lastK); b.blur(); }; d.querySelector('[data-gap]').onchange = (e) => { settings.pedalGap = +e.target.value; save(); e.target.blur(); };
    d.querySelector('[data-x]').remove(); d.querySelector('[data-ok]').textContent = 'Fertig';
    const redraw = () => { L.innerHTML = row(); }, take = (k) => { if (!d.isConnected) { off(); return false; } if (!wait) { got(k); return true; } keys()[k] = wait; wait = null; save(); redraw(); got(k); return true; };
    const kd = (e) => { if (!d.isConnected) { off(); return; } if (/^(Shift|Control|Alt|Meta|AltGraph)$/.test(e.key) || (!wait && (e.key === 'Tab' || e.key === 'Escape' || e.target.closest && e.target.closest('select, summary, button') && /^(Enter| |ArrowUp|ArrowDown)$/.test(e.key) && e.target.matches(':focus-visible')))) return; e.preventDefault(); if (e.repeat) { e.stopImmediatePropagation(); return; } e.stopImmediatePropagation(); if (e.key === 'Escape') { wait = null; redraw(); } else take(e.key); }, off = () => { removeEventListener('keydown', kd, true); taking = null; };
    addEventListener('keydown', kd, true); taking = take;
    L.onclick = (e) => { const s = e.target.closest('[data-set]'), x = e.target.closest('[data-del]'); if (s) { wait = wait === s.dataset.set ? null : s.dataset.set; s.blur(); redraw(); } if (x) { delete keys()[x.dataset.del]; save(); redraw(); } };
  }
  // a pedal that is trodden once sometimes sends twice
  let lastT = 0, lastA = ''; const twice = (a) => { const n = performance.now(), g = settings.pedalGap ?? 130, y = a === lastA && n - lastT < g; if (!y) { lastT = n; lastA = a; } return y; };
  let taking = null; const playUi = () => {};
  // an action in the viewer; true = done
  function act(a) {
    if (a === 'next') V.turn(1); else if (a === 'prev') V.turn(-1); else if (a === 'play') toggle(); else if (a === 'ear') { if (R.ear) stop(); else if (!canEar()) toast(V.rec.words ? 'Zum Mithören braucht das Stück Noten.' : 'Mithören geht mit Noten, nicht mit einem PDF oder Bild. Schicke es zuerst an „Noten erkennen“.', 3600); else { stop(); if (V.view.audio || R.made) { toast('Nimm zuerst die Tonspur heraus.', 2400); return true; } V.saveView({ ear: 1 }); start(); } } else if (a === 'stage') V.leave(); else if (a === 'song') song(1); else if (a === 'back') song(-1);
    else if (a === 'link') { const L = V.view.links || [], c = V.srcNow(), k = L.findIndex((x) => x.a[0] === c); if (k < 0) toast('Auf dieser Seite ist kein Sprung.', 1500); else V.jump(L.length > 1 && L.filter((x) => x.a[0] === c).length > 1 ? nextLink(L, c) : k); }
    else return more.doAct(a);
    return true;
  }
  let lastLink = -1; const nextLink = (L, c) => { const l = L.map((x, i) => i).filter((i) => L[i].a[0] === c); lastLink = l.find((i) => i > lastLink) ?? l[0]; return lastLink; };
  // ---------- first tones ----------
  const tb = document.createElement('div'); tb.className = 'dv-tones hidden'; root.appendChild(tb); let tm = 0, tl = [];
  const nameOf = (m) => sing.note(m), ring = async (l, gap = 0) => { await engine.init(); l.forEach((m, i) => engine.playNote(m, 0.62, engine.ctx.currentTime + 0.04 + i * gap, 2.6)); };
  function toneList() {
    const S = sheet(); if (S) { tl = sing.tones(S.sc, tm); return; }
    tl = (V.view.tones || []).map(([name, midi]) => ({ name, midi }));
  }
  function drawTones() {
    toneList(); const S = sheet();
    tb.innerHTML = `<div class="tn-h"><b title="Anfangstöne">${S ? `Ab Takt <button class="mini" data-t="bar" title="Anderer Takt">${tm + (S.sc.pickup ? 0 : 1) || 'Auftakt'}</button>` : 'Anfangstöne'}</b><span style="flex:1"></span>${tl.length > 1 ? '<button class="mini go" data-t="run">Nacheinander</button><button class="mini" data-t="all">Akkord</button>' : ''}<button class="opts-x" data-t="x" title="Schließen">${ico('x')}</button></div>
      <div class="dt-l">${tl.map((q, i) => `<button data-t="${i}"><b>${esc(nameOf(q.midi))}</b><small>${esc(q.name)}${q.late ? ' · T. ' + (q.late + (S && S.sc.pickup ? 0 : 1)) : ''}</small></button>`).join('')}${S ? '' : `<button class="add" data-t="set">${ico(tl.length ? 'pen' : 'plus')}<small>${tl.length ? 'Ändern' : 'Töne eintragen'}</small></button>`}</div>`;
  }
  function toneDialog() {
    const l = V.view.tones || [['Sopran', 67], ['Alt', 60], ['Tenor', 55], ['Bass', 48]], opt = (m) => Array.from({ length: 49 }, (_, i) => 84 - i).map((x) => `<option value="${x}"${x === m ? ' selected' : ''}>${esc(nameOf(x))}</option>`).join('') + '<option value="">–</option>';
    const row = ([n, m]) => `<div class="row-inline tn-r"><input maxlength="24" value="${esc(n)}" aria-label="Stimme"><select aria-label="Ton">${opt(m)}</select><button class="mini" data-hear title="Anhören">${ico('volume')}</button><button class="mini" data-del title="Entfernen">${ico('x')}</button></div>`;
    const d = dialog('Anfangstöne', `<div class="tn-l">${l.map(row).join('')}</div><button class="mini" data-add>${ico('plus')} Stimme</button>`, () => { const r = [...d.querySelectorAll('.tn-r')].map((x) => [x.querySelector('input').value.trim() || 'Stimme', x.querySelector('select').value === '' ? 0 : +x.querySelector('select').value]).filter((x) => x[1]); V.saveView({ tones: r.length ? r : null }); drawTones(); });
    d.addEventListener('click', (e) => { const r = e.target.closest('.tn-r'); if (e.target.closest('[data-add]')) d.querySelector('.tn-l').insertAdjacentHTML('beforeend', row(['', 60])); else if (r && e.target.closest('[data-del]')) r.remove(); else if (r && e.target.closest('[data-hear]')) ring([+r.querySelector('select').value || 60]); });
  }
  tb.onclick = (e) => {
    const b = e.target.closest('[data-t]'), a = b && b.dataset.t; if (!a) return;
    if (a === 'x') tb.classList.add('hidden'); else if (a === 'run') ring(tl.map((q) => q.midi).sort((x, y) => x - y), 0.75); else if (a === 'all') ring(tl.map((q) => q.midi)); else if (a === 'set') toneDialog();
    else if (a === 'bar') { const S = sheet(), up = S.sc.pickup ? 0 : 1, n = parseInt(prompt('Ab welchem Takt?', tm + up), 10); if (!isNaN(n)) { tm = Math.max(0, Math.min(S.geo.length - 1, n - up)); drawTones(); } } else ring([tl[+a].midi]);
  };
  function tonesPanel() { if (!tb.classList.toggle('hidden')) { box.classList.add('hidden'); const S = sheet(), P = V.pages[V.cur || 0], m = S ? S.geo.findIndex((b) => b && b.p === P.src) : 0; tm = !S || (V.cur || 0) === 0 ? 0 : Math.max(0, m); drawTones(); } }
  // ---------- own voice ----------
  function voice(btn) {
    if (V.rec.words) { const o = V.view.sheet || {}, set = (p) => { const n = { ...o, ...p }; for (const k in n) if (!n[k]) delete n[k]; V.saveView({ sheet: Object.keys(n).length ? n : null }); sing.again(); }, z = sing.size(); pop(btn, ['Tonhöhe', ['up', 'Halbton höher', '', () => set({ tr: Math.min(11, (o.tr || 0) + 1) })], ['down', 'Halbton tiefer', '', () => set({ tr: Math.max(-11, (o.tr || 0) - 1) })], ...(o.tr ? [['reload', `Wie geschrieben (jetzt ${o.tr > 0 ? '+' : ''}${o.tr})`, '', () => set({ tr: 0 })]] : []), 'Text', ['music', 'Akkorde zeigen', '', () => set({ plain: !o.plain }), !o.plain], ['zoomin', 'Größer', Math.round(z * 100) + ' %', () => sing.size(z * 1.15)], ['zoomout', 'Kleiner', '', () => sing.size(z / 1.15)], ['pen', 'Text bearbeiten …', '', () => sing.text()]]); return; }
    const S = sheet(); if (!S) return; const v = V.view, o = v.sheet || {}, set = (p) => { const n = { ...o, ...p }; for (const k in n) if (n[k] == null || n[k] === false || n[k] === 0 && k === 'tr') delete n[k]; V.saveView({ sheet: Object.keys(n).length ? n : null }); sing.again(); };
    pop(btn, ['Meine Stimme', ['x', 'Keine', '', () => set({ voice: null, only: null }), o.voice == null], ...S.voices.map((q, i) => ['mic', esc(q.name), '', () => set({ voice: i }), o.voice === i]), ...(o.voice != null && S.voices.length > 1 ? ['-', ['rows', 'Nur diese Stimme zeigen', '', () => set({ only: !o.only }), !!o.only]] : [])]);
  }
  // ---------- clock ----------
  const clockOn = () => settings.singClock === true, clock2 = document.createElement('div'); clock2.className = 'dv-time'; root.appendChild(clock2);
  const tick = () => { const t = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }); clock2.textContent = t; clock2.classList.toggle('hidden', !clockOn()); }; tick(); setInterval(tick, 5000);
  const more = setupMore({ pieces, V, R, act, small, metro, bpm, beats, hush, tonesNow: () => { const S = sheet(); return S ? sing.tones(S.sc, tb.classList.contains('hidden') ? 0 : tm) : (V.view.tones || []).map(([name, midi]) => ({ name, midi })); }, nameOf, ring, store, settings, save, pop, dialog, toast, esc, ico, look, song, sing: { ...sing, actions: () => ACTIONS }, playTrack, pedalDialog });
  more.order = () => pagesDialog(); more.pickAt = pickAt; more.setJump = setJump; more.linkMenu = linkMenu;
  V.extra = {
    linkMenu, press: (on) => { settings.penPress = on; save(); },
    overview: more.overview, layers: more.layers, use: more.use, sets: more.sets, files: more.files, note: more.note, btns: more.btns, send: more.send, find: more.find, penStay: more.penStay, act: (a) => act(a), edited: (on) => { more.edited(); if (on) { box.classList.add('hidden'); tb.classList.add('hidden'); } }, over: more.over, zone: more.zone, fingers: more.fingers, face: more.face, pageNo: more.pageNo, perfed: more.perfed,
    tones: tonesPanel, voice, view, marks, run: () => { if (box.classList.toggle('hidden')) return; tb.classList.add('hidden'); draw(); },
    key: (e) => { const a = !e.ctrlKey && !e.metaKey && !e.altKey && keys()[e.key]; return a ? e.repeat || twice(a) || act(a) : false; }, twice,
    esc: () => { if (pickEnd) { pickEnd(null); return true; } if (!tb.classList.contains('hidden')) { tb.classList.add('hidden'); return true; } if (box.classList.contains('hidden')) return false; box.classList.add('hidden'); return true; },
    ready, opened: () => { clean(); more.opened(); trimRest(); V.enter(); V.toWant(); tb.classList.add('hidden'); R.t = 0; R.pg = null; R.learn = null; loadAudio().then(() => { if (!box.classList.contains('hidden')) draw(); if (V.view.autoplay && R.audio && !R.on) start(); }); },
    closing: () => { more.closing(); stop(); R.learn = null; dropAudio(); if (pickEnd) pickEnd(null); },
    halt: stop, staged: (on) => { more.quickHide(); more.over(false); if (on) { box.classList.add('hidden'); tb.classList.add('hidden'); } sing.stage(on); },
    turned: (cur) => { more.turned(); if (R.learn && R.on) R.learn.push({ t: +now().toFixed(2), pg: cur, ...(V.half ? { h: 1 } : {}) }); },
  };
  return { act, more, pedalDialog, midi: (k) => (taking ? taking(k) : false), actionOf: (k) => keys()[k], twice, run: R };
}
