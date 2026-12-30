// Notensatz: change things right on the sheet. A double click (double tap) on the title, a syllable, a chord, a tempo … opens
// a small field in the same place; on a clef, a dynamic or a key it opens the choice. Under a line of notes it starts writing the lyrics,
// syllable by syllable. H: { editor, toast, esc, menu(anchor, items), run(cmdId), cmds, quick() }
import { VKEY, evLen, lyrOf, CLEFS } from './editor.js';
import { sung, wordsTo } from './extra.js';

const bare = (s) => (s || '').replace(/-$/, ''), same = (a, b) => a.replace(/[\s\u00a0]+/g, ' ').trim() === (b || '').replace(/[\s\u00a0]+/g, ' ').trim();
const DYN = /^(p{1,4}|f{1,4}|mp|mf|sf|sfz|fp|sfp|rf|rfz|fz)$/;

export function setupDirect(H) {
  const { editor, toast, esc } = H, el = editor.el;
  let F = null; // the open field: { box, inp, place, end }
  // ---- where things are on the screen
  const texts = () => [...el.querySelectorAll('svg text')].filter((t) => !/\bdash\b/.test(t.parentNode.getAttribute('class') || ''));
  function textAt(x, y, slack = 4) {
    let b = null; for (const t of texts()) { const r = t.getBoundingClientRect(); if (!r.width) continue; const dx = Math.max(r.left - x, x - r.right, 0), dy = Math.max(r.top + r.height * 0.12 - y, y - r.bottom + r.height * 0.12, 0); if (dx > slack || dy > slack) continue; const d = dx + dy; if (!b || d < b.d) b = { d, t, r, s: t.textContent.trim(), lyr: /\blyrics\b/.test(t.parentNode.getAttribute('class') || '') }; }
    return b;
  }
  const unit = () => 10 * editor.osmd.zoom, page = () => { const s = el.querySelector('svg'); return s ? s.getBoundingClientRect() : null; };
  const lineOf = (gi, m) => { const gs = editor.osmd && editor.osmd.GraphicSheet, gm = gs && ((gs.MeasureList || [])[m] || []).find((g) => g && g.ParentStaff && editor.giOf(g.ParentStaff.idInMusicSheet) === gi); if (!gm || !gm.PositionAndShape) return null; const a = editor.placeOf(gm); return { gm, top: a.y, x: a.x, w: gm.PositionAndShape.Size.width }; };
  const measOf = (gi, v, ei) => { const q = ((editor.lay.pv[v] || [])[gi] || []).find((z) => z.ei === ei); return q ? editor.lay.measAt(q.t + 0.01) : 0; };
  const itemOf = (gi, v, ei) => editor.noteItems().find((it) => it.gi === gi && it.v === v && !it.g && (editor.evOf(it) || {}).ei === ei);
  // rows of lyrics under a line of notes: their middle heights on the screen
  function rows(gi, m) {
    const L = lineOf(gi, m), P = page(); if (!L || !P) return null; const u = unit(), y0 = P.top + (L.top + 4) * u; let y1 = 1e9;
    for (let g = 0; g < editor.staves.length; g++) { const o = g !== gi && lineOf(g, m); if (o) { const t = P.top + o.top * u; if (t > y0 && t < y1) y1 = t; } } y1 = Math.min(y1, y0 + 16 * u);
    const R = []; for (const t of el.querySelectorAll('svg .lyrics text')) { const r = t.getBoundingClientRect(), y = (r.top + r.bottom) / 2; if (!r.width || y < y0 || y > y1) continue; const q = R.find((z) => Math.abs(z.y - y) < r.height * 0.4); if (q) q.n++; else R.push({ y, h: r.height, n: 1 }); }
    return { list: R.sort((a, b) => a.y - b.y), y0, y1, u };
  }
  const visible = () => { let p = el; while (p && p !== document.body) { const s = getComputedStyle(p); if (/auto|scroll/.test(s.overflowY) && p.scrollHeight > p.clientHeight + 2) return p; p = p.parentElement; } return null; };

  // ---- one field on the sheet
  function close(save = true) { if (!F) return; const f = F; F = null; f.gone = true; removeEventListener('scroll', f.move, true); removeEventListener('resize', f.move); f.box.remove(); if (f.end) f.end(save, f.inp.value); }
  function field({ value = '', place, end, cls = '', hint = '', size = 0, min = 44, mid = true, type = 'text' }) {
    close(); const box = document.createElement('div'); box.className = 'dk ' + cls; box.innerHTML = `<input type="${type}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="${esc(hint || 'Text')}" placeholder="${esc(hint)}">`;
    const inp = box.firstChild; inp.value = value; document.body.append(box); if (size) inp.style.fontSize = Math.max(14, Math.min(40, size)) + 'px';
    const wide = () => { inp.style.width = '10px'; inp.style.width = Math.max(min, Math.min(innerWidth - 20, Math.max(inp.scrollWidth, inp.value ? 0 : hint.length * 8) + 14)) + 'px'; };
    const f = F = { box, inp, end, move: () => { if (f.gone) return; wide(); const r = f.place && f.place(); if (!r) return; const w = inp.offsetWidth, h = inp.offsetHeight; box.style.left = Math.max(6, Math.min(innerWidth - w - 6, mid ? r.x - w / 2 : r.x)) + 'px'; box.style.top = Math.max(4, Math.min(innerHeight - h - 4, r.y - h / 2)) + 'px'; }, place };
    addEventListener('scroll', f.move, true); addEventListener('resize', f.move); inp.addEventListener('input', f.move); f.move(); inp.focus({ preventScroll: true }); inp.select();
    box.addEventListener('keydown', (e) => e.stopPropagation()); box.addEventListener('keyup', (e) => e.stopPropagation());
    return f;
  }
  const at = (r) => { const P = page(), dx = (r.left + r.right) / 2 - P.left, dy = (r.top + r.bottom) / 2 - P.top; return () => { const Q = page(); return Q && { x: Q.left + dx, y: Q.top + dy }; }; };
  // a field for one text; save(new) is called when it has changed
  function word(r, value, hint, save, o = {}) {
    const f = field({ value, hint, place: at(r), size: r.height ? r.height * 0.82 : 0, min: Math.max(60, (r.right - r.left) + 18), ...o, end: (ok, v) => { v = v.trim(); if (ok && v !== value.trim()) save(v); } });
    f.inp.addEventListener('keydown', (e) => { if (e.isComposing) return; if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); close(); } else if (e.key === 'Escape') { e.preventDefault(); close(false); } });
    f.inp.addEventListener('blur', () => { if (F === f) close(); }); return true;
  }
  const change = (fn) => { editor.snapshot(); fn(editor.sc); editor.changed(); };

  // ---- writing the lyrics: one syllable after the other
  // Tab: next note, the word goes on as it was · space: next word · hyphen: the word goes on · arrows: verse · Enter: done
  function lyrics(gi = editor.staff, v = editor.voice, ei = editor.sel, verse = editor.verse || 1) {
    if (!editor.osmd || editor.isPerc(gi)) return false; const ev = () => editor.list(gi, v), todo = () => sung(ev()).map((e) => ev().indexOf(e)); let T = todo(); if (!T.length) { toast('In dieser Stimme stehen noch keine Noten.', 2200); return false; }
    if (!T.includes(ei)) ei = T.find((i) => i >= ei) ?? T[T.length - 1]; const key = () => (verse === 1 ? 'lyr' : 'ly' + verse); let f = null, was = '', jump = false;
    const choose = () => { editor.msel = []; editor.anchor = null; editor.staff = gi; editor.voice = v; editor.sel = ei; editor.verse = verse; editor.selByUser = true; };
    const place = () => {
      const it = itemOf(gi, v, ei), P = page(); if (!it || !P) return null; const m = measOf(gi, v, ei), R = rows(gi, m), u = unit(); if (!R) return null; const x = P.left + it.x * u, L = R.list, h = L.length ? L[0].h : 2 * u;
      const low = Math.max(R.y0 + 3.4 * u, P.top + (it.y + 2.6) * u), y = L[verse - 1] ? L[verse - 1].y : L.length ? L[L.length - 1].y + (verse - L.length) * h : low; return { x, y };
    };
    const load = () => { const s = lyrOf(ev()[ei], verse) || ''; was = s; f.inp.value = bare(s).replace(/\u00a0/g, ' '); const n = todo().indexOf(ei) + 1; f.box.querySelector('.dk-n').textContent = `${n}/${todo().length}`; f.box.querySelectorAll('[data-v]').forEach((b) => b.classList.toggle('on', +b.dataset.v === verse)); };
    const see = () => { const r = place(), H0 = visible(); if (!r || !H0) return; const q = H0.getBoundingClientRect(), a = q.top + 60, b = q.bottom - 90; if (r.y < a || r.y > b) H0.scrollTop += r.y - (a + b) / 2; if (r.x < q.left + 30 || r.x > q.right - 60) H0.scrollLeft += r.x - (q.left + q.right) / 2; };
    // hy: true = the word goes on, false = it ends, null = as it was
    const store = (hy) => {
      const e = ev()[ei]; if (!e) return; let t = f.inp.value.trim().replace(/ /g, '\u00a0'); if (/-$/.test(t)) { t = t.replace(/-+$/, ''); hy = true; } const h = hy == null ? /-$/.test(was) : hy, neu = t ? t + (h ? '-' : '') : ''; if (neu === was) return;
      editor.snapshot(); if (neu) e[key()] = neu; else delete e[key()]; jump = true; editor.changed(); jump = false; was = neu;
    };
    const show = () => { choose(); editor.render(); editor.notify(); see(); load(); f.move(); f.inp.focus({ preventScroll: true }); f.inp.select(); };
    const go = (d, hy) => { store(hy); T = todo(); const i = T.indexOf(ei) + d; if (i < 0) { show(); return; } if (i >= T.length) { toast('Ende der Stimme erreicht.', 1600); close(); return; } ei = T[i]; show(); };
    const turn = (n) => { if (n < 1 || n > 5 || n === verse) return; store(null); verse = n; show(); };
    // several words at once, e.g. a whole verse from the clipboard
    const spread = (t) => { if (!t.trim()) return; editor.snapshot(); const r = wordsTo(ev(), t, verse, ei, false); editor.changed(); T = todo(); const i = Math.min(T.length - 1, T.indexOf(ei) + Math.max(0, r.set - 1)); ei = T[i]; show(); toast(r.have > r.set ? `${r.set} Silben verteilt, für ${r.have - r.set} fehlen Noten.` : `${r.set} Silben verteilt.`, 2200); };
    choose(); editor.render(); editor.notify(); see();
    const P0 = place(); if (!P0) { toast('Diese Note ist gerade nicht zu sehen.', 1800); return false; }
    const R0 = rows(gi, measOf(gi, v, ei)); f = field({ place, cls: 'dk-ly', size: R0 && R0.list[0] ? R0.list[0].h * 0.82 : 1.7 * unit(), end: (ok) => { if (ok) store(null); editor.render(); editor.notify(); H.done && H.done(); } });
    f.box.insertAdjacentHTML('beforeend', `<div class="dk-bar"><button data-g="-1" title="Zurück (Umschalt+Tab)">‹</button><button data-g="1" title="Nächste Note (Tab)">›</button><button data-g="-" title="Silbe trennen, das Wort geht weiter (-)">Silbe -</button><span class="dk-vs" title="Strophe (Pfeil auf/ab)">${[1, 2, 3, 4, 5].map((n) => `<button data-v="${n}">${n}.</button>`).join('')}</span><small class="dk-n"></small><button data-g="x" class="ok" title="Fertig (Enter)">Fertig</button><p>Tab oder Leertaste: nächste Note · Bindestrich: Silbe · ↑↓: Strophe · ganzen Text einfügen geht auch</p></div>`);
    load(); f.move(); f.inp.select();
    f.box.addEventListener('pointerdown', (e) => { if (e.target !== f.inp) e.preventDefault(); }); // the field keeps the cursor, the phone its keyboard
    f.box.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.v) turn(+b.dataset.v); else if (b.dataset.g === 'x') close(); else if (b.dataset.g === '-') go(1, true); else go(+b.dataset.g, null); });
    f.inp.addEventListener('keydown', (e) => {
      if (e.isComposing) return; const I = f.inp, a = I.selectionStart, z = I.selectionEnd, k = e.key;
      if (k === 'Tab') { e.preventDefault(); go(e.shiftKey ? -1 : 1, null); }
      else if (k === ' ' && !e.shiftKey) { e.preventDefault(); go(1, false); }
      else if (k === '-' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); go(1, true); }
      else if (k === 'Enter' || k === 'Escape') { e.preventDefault(); close(k === 'Enter'); }
      else if (k === 'ArrowUp') { e.preventDefault(); turn(verse - 1); } else if (k === 'ArrowDown') { e.preventDefault(); turn(verse + 1); }
      else if (k === 'ArrowLeft' && a === 0 && z === 0 || k === 'Backspace' && !I.value) { e.preventDefault(); go(-1, null); } else if (k === 'ArrowRight' && a === z && a === I.value.length) { e.preventDefault(); go(1, null); }
    });
    // on-screen keyboards do not tell which key was pressed
    f.inp.addEventListener('input', () => { const t = f.inp.value; if (/^\s*\S.*[\s]$/.test(t) && !/\S\s+\S/.test(t)) go(1, false); else if (/\S-$/.test(t)) go(1, true); });
    f.inp.addEventListener('paste', (e) => { const t = (e.clipboardData || { getData: () => '' }).getData('text'); if (/\S\s+\S|\p{L}-\p{L}/u.test(t)) { e.preventDefault(); spread(t); } });
    f.inp.addEventListener('blur', () => setTimeout(() => { if (F === f && !f.box.contains(document.activeElement) && !jump) close(); }, 0));
    return true;
  }

  // ---- chord symbols: one after the other, Tab goes to the next note or rest
  function chords(gi = editor.staff, v = editor.voice, ei = editor.sel, r0 = null) {
    const ev = () => editor.list(gi, v), T = () => ev().map((e, i) => i).filter((i) => !ev()[i].gr && !ev()[i].hid); if (!T().length) { toast('Hier stehen noch keine Noten.', 2000); return false; } if (!T().includes(ei)) ei = T().find((i) => i >= ei) ?? T()[0];
    let f = null, was = '', first = r0 && at({ left: r0.left, right: r0.left + 2, top: r0.top, bottom: r0.bottom });
    const place = () => { if (first) return first(); const it = itemOf(gi, v, ei), P = page(), L = lineOf(gi, measOf(gi, v, ei)); return it && P && L ? { x: P.left + (it.x - 0.6) * unit(), y: P.top + Math.min(L.top - 2.6, it.y - 2.4) * unit() } : null; };
    const sel = () => { pick({ gi, v, ei }); const H0 = visible(), r = place(); if (H0 && r) { const q = H0.getBoundingClientRect(); if (r.y < q.top + 40 || r.y > q.bottom - 60) H0.scrollTop += r.y - (q.top + q.height / 2); if (r.x < q.left + 20 || r.x > q.right - 90) H0.scrollLeft += r.x - (q.left + q.width / 2); } };
    const save = () => { const t = f.inp.value.trim(); if (t === was) return true; pick({ gi, v, ei }); return H.putChord(t); };
    const go = (d) => { if (!save()) { f.inp.select(); return; } first = null; const l = T(), i = l.indexOf(ei) + d; if (i < 0) return; if (i >= l.length) { was = f.inp.value.trim(); close(); return; } ei = l[i]; sel(); was = H.chordText(ev()[ei]); f.inp.value = was; f.move(); f.inp.focus({ preventScroll: true }); f.inp.select(); };
    sel(); if (!place()) { toast('Diese Stelle ist gerade nicht zu sehen.', 1800); return false; } was = H.chordText(ev()[ei]);
    f = field({ value: was, place, mid: false, min: 64, size: 1.7 * unit(), cls: 'dk-ch', hint: 'Am7', end: (ok) => { if (ok) { F = null; save(); } H.done && H.done(); } });
    f.inp.addEventListener('keydown', (e) => { if (e.isComposing) return; if (e.key === 'Tab' || e.key === ' ') { e.preventDefault(); go(e.shiftKey ? -1 : 1); } else if (e.key === 'Enter') { e.preventDefault(); if (save()) { was = f.inp.value.trim(); close(); } } else if (e.key === 'Escape') { e.preventDefault(); close(false); } });
    f.inp.addEventListener('blur', () => setTimeout(() => { if (F === f) close(); }, 0)); return true;
  }

  // ---- what a double click means
  const nearEv = (x, y, ok, maxX = 6) => { // the event a sign belongs to: nearest note or rest of the staff beside it
    const p = editor.toUnits(x, y); if (!p) return null; let b = null;
    for (const it of editor.noteItems()) { const q = editor.evOf(it); if (!q || !ok(q.e)) continue; const dx = Math.abs(it.x - p.x), dy = Math.abs(it.y - p.y); if (dx > maxX || dy > 14) continue; const d = dx + dy * 0.7; if (!b || d < b.d) b = { d, gi: it.gi, v: it.v, ei: q.ei, e: q.e }; }
    return b;
  };
  const pick = (h) => { editor.msel = []; editor.anchor = null; editor.staff = h.gi; editor.voice = h.v || 0; editor.sel = h.ei; editor.selByUser = true; editor.render(); editor.notify(); };
  function anchorAt(x, y) { let a = document.getElementById('dkAt'); if (!a) { a = document.createElement('i'); a.id = 'dkAt'; document.body.append(a); } a.style.cssText = `position:fixed;left:${x}px;top:${y}px;width:1px;height:1px`; return a; }
  const choice = (x, y, rx, head) => { const e = editor.selEv(), L = H.cmds.filter((c) => rx.test(c.id)); H.menu(anchorAt(x, y), [head, ...L.map((c) => ['music', esc(c.label.replace(/^[^:]*: |^Dynamik /, '')), c.k || '', () => H.run(c.id), !!(c.on && c.on(e))])]); return true; };
  const firstTop = () => { const P = page(); let t = 1e9; for (let g = 0; g < editor.staves.length; g++) { const l = lineOf(g, 0); if (l) t = Math.min(t, l.top); } return P && t < 1e9 ? P.top + t * unit() : null; };
  const measAttr = (m, p) => change((sc) => { const M = sc.meas || (sc.meas = {}), a = M[m] || (M[m] = {}); for (const [k, v] of Object.entries(p)) if (v == null || v === '') delete a[k]; else a[k] = v; if (!Object.keys(a).length) delete M[m]; });
  const CRED = [['title', 'Titel'], ['subtitle', 'Untertitel'], ['composer', 'Komponist'], ['lyricist', 'Textdichter'], ['arranger', 'Bearbeiter']];

  function onText(h, x, y) {
    const sc = editor.sc, s = h.s, r = h.r, top = firstTop();
    if (h.lyr) { const q = nearEv((r.left + r.right) / 2, r.top, (e) => [1, 2, 3, 4, 5, 6].some((v) => same(bare(lyrOf(e, v)), bare(s)))); if (q) return lyrics(q.gi, q.v, q.ei, [1, 2, 3, 4, 5, 6].find((v) => same(bare(lyrOf(q.e, v)), bare(s)))); }
    if (top != null && r.bottom < top) for (const [k, n] of CRED) { const t = sc[k]; if (t && (same(t, s) || (s.length > 2 && t.includes(s)))) return word(r, t, n, (v) => change((q) => { if (v) q[k] = v; else delete q[k]; if (k === 'title' && !v) q.title = ''; }), { mid: k === 'title' || k === 'subtitle' }); }
    const p = sc.parts.find((q) => same(q.name || '', s)), pa = !p && sc.parts.find((q) => q.abbr && same(q.abbr, s)); if (p || pa) { const L = editor.staffAt(r.right + 60, (r.top + r.bottom) / 2); if (!L || r.left < (page().left + editor.placeOf(L.gm).x * unit()) + 4) return word(r, s, p ? 'Name der Stimme' : 'Kurzer Name', (v) => change(() => { if (p) p.name = v || p.name; else if (v) pa.abbr = v; else delete pa.abbr; }), { mid: false }); }
    if (DYN.test(s)) { const q = nearEv(r.left + r.width / 2, r.top, (e) => e.dyn === s); if (q) { pick(q); return choice(x, y, /^dyn:/, 'Dynamik'); } }
    const st = editor.measAtPoint(x, (r.top + r.bottom) / 2) || editor.measAtPoint(x, r.bottom + 4 * unit()) || editor.measAtPoint(x, r.top - 4 * unit()), M = sc.meas || {};
    const tm = /^=\s*(\d+)/.exec(s); if (tm && st) { let m = st.m; while (m > 0 && !(M[m] && M[m].tempo)) m--; return word(r, tm[1], 'Schläge pro Minute', (v) => { const n = Math.max(20, Math.min(400, parseInt(v, 10) || 0)); if (!parseInt(v, 10)) return; if (m === 0 && !(M[0] && M[0].tempo)) editor.setProps({ tempo: n }); else measAttr(m, { tempo: n }); }, { type: 'text' }); }
    if (st) for (const m of [st.m, st.m + 1, st.m - 1]) { const a = M[m] || {}; for (const [k, n] of [['reh', 'Studierzeichen'], ['head', 'Titel des Teils'], ['tempoText', 'Tempobezeichnung']]) if (a[k] && same(a[k], s)) return word(r, a[k], n, (v) => measAttr(m, { [k]: v })); }
    if (sc.tempoText && same(sc.tempoText, s)) return word(r, s, 'Tempobezeichnung', (v) => editor.setProps({ tempoText: v || undefined }));
    let q = nearEv(r.left + 4, (r.top + r.bottom) / 2, (e) => e.txt && same(e.txt, s), 10); if (q) return word(r, q.e.txt, 'Text', (v) => change(() => { if (v) q.e.txt = v; else { delete q.e.txt; delete q.e.txtBelow; } }), { mid: false });
    q = nearEv(r.left + 4, r.bottom, (e) => e.ch || e.fb, 4); if (q && !/^\d+$/.test(s) && !same(q.e.txt || '', s)) return chords(q.gi, q.v, q.ei, r);
    if (/^\d+$/.test(s) && st && Math.abs(r.left - page().left - editor.placeOf(st.st.gm).x * unit()) < 3 * unit()) { H.run('barNo'); return true; }
    if (/^(D\.|To |Fine|Coda)/i.test(s) && st) { const g = nearEv(x, r.bottom, () => true, 20); if (g) pick(g); return choice(x, y, /^nav:/, 'Sprungzeichen'); }
    return false;
  }
  // clef, key and metre are drawn as signs of the bar
  function onSign(x, y) {
    const p = editor.toUnits(x, y), at0 = editor.measAtPoint(x, y); if (!p || !at0) return false; const V = at0.st.gm.stave || (at0.st.gm.getVFStave && at0.st.gm.getVFStave()); if (!V || Math.abs(p.y - at0.st.mid) > 3.6) return false; const px = p.x * 10;
    for (const g of (V.getModifiers ? V.getModifiers() : V.modifiers) || []) {
      const c = g.getCategory ? g.getCategory() : '', w = g.getWidth ? g.getWidth() : g.width || 0; if (!/clef|key|time/i.test(c)) continue; const a = g.getX ? g.getX() : g.x; if (px < a - 4 || px > a + Math.max(w, 10) + 4) continue;
      const L = editor.lay, pc = (L.pv[0][at0.gi] || []).find((q) => q.t >= L.mStart[at0.m] - 0.01); if (pc) pick({ gi: at0.gi, v: 0, ei: pc.ei });
      if (/clef/i.test(c)) { const now = editor.clefAt(at0.gi, Math.max(0, editor.sel)); H.menu(anchorAt(x, y), ['Schlüssel', ...Object.entries(CLEFS).map(([k, n]) => ['music', n, '', () => editor.setClef(k), k === now])]); return true; }
      H.run(/key/i.test(c) ? 'keyDlg' : 'timeDlg'); return true;
    }
    return false;
  }
  // the whole bar of this staff; once more: the bar in every staff
  let last = null;
  function bar(gi, m) {
    const again = last && last.gi === gi && last.m === m && performance.now() - last.t < 5000; last = { gi, m, t: performance.now() };
    const L = editor.lay, V = [0, 1, 2, 3].map((v) => ((L.pv[v] || [])[gi] || []).filter((q) => q.t >= L.mStart[m] - 0.01 && q.t < L.mStart[m] + L.mLen[m] - 0.01).map((q) => q.ei)).map((l) => [...new Set(l)]); if (!V[0].length) return false;
    const used = V.map((l, v) => [v, l]).filter(([v, l]) => l.length && (v === 0 || l.some((i) => { const e = editor.list(gi, v)[i]; return e && !e.hid; })));
    if (used.length === 1) { const l = used[0][1]; editor.msel = []; editor.staff = gi; editor.voice = 0; editor.sel = l[l.length - 1]; editor.anchor = l.length > 1 ? l[0] : null; editor.selByUser = true; if (again) { last = null; editor.selectMeasureAll(); return true; } editor.render(); editor.notify(); return true; }
    const it = used.flatMap(([v, l]) => l.map((ei) => ({ gi, v, ei }))); editor.setMulti(it); if (again) { last = null; editor.selectMeasureAll(); } return true;
  }
  /** double click or double tap at a place on the screen. true: something was done */
  function open(x, y, { pen = false } = {}) {
    if (!editor.sc || !editor.osmd || editor.play || editor.rec) return false; const t = textAt(x, y); if (t && onText(t, x, y)) return true; if (pen) return false;
    const P = page(), top = firstTop(), u = unit(), sc = editor.sc;
    if (P && top != null && y < top - 2 * u && y > P.top - 4) { // the head of the piece, where nothing is written yet
      const w = P.width, k = x < P.left + w * 0.28 ? 'lyricist' : x > P.left + w * 0.72 ? 'composer' : sc.title ? 'subtitle' : 'title'; if (!sc[k]) return word({ left: x, right: x, top: y, bottom: y, height: 0 }, '', CRED.find((q) => q[0] === k)[1], (v) => editor.setProps({ [k]: v }));
    }
    if (onSign(x, y)) return true;
    const h = editor.pick(x, y, 1.6); if (h && !h.pre) { const e = editor.list(h.gi, h.v)[h.ei]; if (e && !e.hid) { H.quick(h); return true; } }
    const at0 = editor.measAtPoint(x, y); if (!at0) return false; const dy = editor.toUnits(x, y).y - at0.st.mid;
    if (dy > 3 && !editor.isPerc(at0.gi)) { const p = editor.toUnits(x, y); let b = null; for (const it of editor.noteItems()) { if (it.gi !== at0.gi || it.g || Math.abs(it.y - at0.st.mid) > 9) continue; const q = editor.evOf(it); if (!q || q.e.rest) continue; const d = Math.abs(it.x - p.x); if (d < 5 && (!b || d < b.d)) b = { d, v: it.v, ei: q.ei }; } if (b) return lyrics(at0.gi, b.v, b.ei, editor.verse || 1); }
    if (dy < -3) { // above the staff: what is to stand here?
      const p = editor.toUnits(x, y); let b = null; for (const it of editor.noteItems()) { if (it.gi !== at0.gi || it.g) continue; const q = editor.evOf(it); if (!q || q.e.hid) continue; const d = Math.hypot(it.x - p.x, (it.y - at0.st.mid) * 0.2); if (d < 6 && (!b || d < b.d)) b = { d, gi: it.gi, v: it.v, ei: q.ei, e: q.e }; }
      if (!b) return false; pick(b); const r = { left: x, right: x, top: y, bottom: y, height: 0 }, F0 = (n, save) => () => setTimeout(() => word(r, '', n, save, { mid: false }), 30);
      H.menu(anchorAt(x, y), ['Hier einfügen', ['music', 'Akkord', 'K', () => setTimeout(() => chords(b.gi, b.v, b.ei), 30)], ['text', 'Text', 'X', F0('dolce', (v) => { pick(b); editor.setText(v); })], ['clock', 'Tempo ab diesem Takt', '', F0('120', (v) => { const n = parseInt(v, 10); if (n > 0) { if (at0.m) measAttr(at0.m, { tempo: Math.min(400, Math.max(20, n)) }); else editor.setProps({ tempo: n }); } })], ['marker', 'Studierzeichen', '', () => H.run('reh')]]); return true;
    }
    return Math.abs(dy) <= 3 && bar(at0.gi, at0.m);
  }
  return { open, lyrics: (gi, v, ei, n) => lyrics(gi, v, ei, n), chords: (gi, v, ei) => chords(gi, v, ei), close, isText: (x, y) => !!textAt(x, y, 1), busy: () => !!F };
}
