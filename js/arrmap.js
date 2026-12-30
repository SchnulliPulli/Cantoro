// The arrangement as a picture: its sections as blocks, the chords, every voice in its own colour, and a cursor that runs along
// and can be set anywhere. arrMap(box, { seek(tick), section(i), esc }) -> { set({ … }), cursor(tick), pick(i) }
export const COLS = ['#8f83ff', '#ff7a9b', '#2fcf8a', '#ffb020', '#4fb6ff', '#d58bff', '#ff8a3d'];
// what a texture or a manner of playing looks like: [start, row, length] on 16 steps; row 0 is on top
const PIC = {
  hymn: [[0, 0, 4], [4, 0, 4], [8, 0, 8], [0, 1, 4], [4, 1, 4], [8, 1, 8], [0, 2, 4], [4, 2, 4], [8, 2, 8], [0, 3, 4], [4, 3, 4], [8, 3, 8]],
  flow: [[0, 0, 4], [4, 0, 4], [8, 0, 8], [0, 1, 2], [2, 1, 2], [4, 1, 6], [10, 1, 6], [0, 2, 6], [6, 2, 2], [8, 2, 4], [12, 2, 4], [0, 3, 4], [4, 3, 2], [6, 3, 2], [8, 3, 8]],
  tenor: [[0, 0, 8], [8, 0, 8], [0, 1, 8], [8, 1, 8], [0, 2, 4, 1], [4, 2, 4, 1], [8, 2, 8, 1], [0, 3, 8], [8, 3, 8]],
  hold: [[0, 0, 4, 1], [4, 0, 4, 1], [8, 0, 8, 1], [0, 1, 16], [0, 2, 16], [0, 3, 16]],
  pulse: [[0, 0, 4, 1], [4, 0, 4, 1], [8, 0, 8, 1], ...[1, 2, 3].flatMap((r) => [0, 2, 4, 6, 8, 10, 12, 14].map((x) => [x, r, 1]))],
  unison: [[0, 1.5, 4, 1], [4, 1, 4, 1], [8, 1.5, 8, 1]], two: [[0, 0.6, 4, 1], [4, 0.6, 4, 1], [8, 0.6, 8, 1], [0, 2.2, 6], [6, 2.2, 2], [8, 2.2, 8]],
  orig: [[0, 0, 6], [6, 0, 10], [0, 1, 10], [10, 1, 6], [0, 2, 4], [4, 2, 12], [0, 3, 16]],
  calm: [[0, 0, 16], [0, 1, 16], [0, 3, 16]], beat: [0, 4, 8, 12].flatMap((x) => [[x, 0, 3], [x, 1, 3], [x, 3, 3]]), oompah: [[0, 3, 3], [4, 0, 3], [4, 1, 3], [8, 3, 3], [12, 0, 3], [12, 1, 3]],
  arpeggio: [[0, 3, 2], [2, 2, 2], [4, 1, 2], [6, 0, 2], [8, 3, 2], [10, 2, 2], [12, 1, 2], [14, 0, 2]], ballad: [[0, 3, 8], [4, 1, 4], [4, 0, 4], [8, 3, 6], [12, 1, 4], [12, 0, 4]],
  romantic: [[0, 3, 3], [2, 2, 3], [4, 1, 3], [6, 0, 4], [9, 1, 3], [11, 2, 3], [13, 3, 3]], pop: [[0, 3, 6], [0, 0, 3], [3, 0, 3], [6, 0, 6], [6, 3, 2], [8, 3, 8], [12, 0, 4]],
  gospel: [[0, 0, 5], [0, 1, 5], [0, 2, 5], [6, 0, 2], [6, 1, 2], [6, 2, 2], [8, 0, 8], [8, 1, 8], [8, 2, 8], [0, 3, 6], [6, 3, 2], [8, 3, 8]], bossa: [[0, 3, 6], [6, 3, 2], [8, 3, 6], [14, 3, 2], [0, 0, 2], [3, 0, 2], [6, 0, 2], [10, 0, 2], [12, 0, 3]],
  swing: [[0, 3, 3.6], [4, 2.5, 3.6], [8, 2, 3.6], [12, 2.7, 3.6], [0, 0, 2], [6, 0, 4]],
};
export const tile = (k, style) => { const l = PIC[style && k === 'pulse' ? 'beat' : k] || PIC.hymn; return `<svg class="tx" viewBox="0 0 64 30" aria-hidden="true">${l.map(([x, r, n, m]) => `<rect x="${x * 4 + 0.5}" y="${r * 7.4 + 1.5}" width="${n * 4 - 1.2}" height="5" rx="1.8"${m ? ' class="m"' : ''}/>`).join('')}</svg>`; };
/** who plays: one dot for each voice, keys for the piano */
export function badge(Z) {
  const keys = (y) => `<g transform="translate(6 ${y})"><rect width="28" height="13" rx="2.500" fill="#f4f4fa"/><path d="M7 1v12M14 1v12M21 1v12" stroke="#9a9ab0" stroke-width="1"/><path d="M5 0h4v7.500H5zM12 0h4v7.500h-4zM19 0h4v7.500h-4z" fill="#23232f"/></g>`, bar = (y, c, w = 26) => `<rect x="${20 - w / 2}" y="${y}" width="${w}" height="4.200" rx="2.100" fill="${COLS[c]}"/>`; let s = '';
  if (Z.v) { const n = Z.v.length, h = Z.piano ? 22 : 34, d = Math.min(7.5, h / n), y0 = 3 + (h - d * n) / 2; for (let i = 0; i < n; i++) s += bar(y0 + i * d + 1, i, Z.g === 'Chor' ? 26 : 30); if (Z.piano) s += keys(25); }
  else if (Z.left) s = keys(14) + (Z.simple ? '' : bar(6, 0, 28)); else if (Z.symbols && !Z.piano && !Z.band) s = `<text x="20" y="15" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">Am7</text>` + bar(24, 0, 30); else s = bar(6, 0, 28) + keys(14) + (Z.band ? bar(31, 3, 28) : '');
  return `<svg class="bd" viewBox="0 0 40 40" aria-hidden="true">${s}</svg>`;
}
export function arrMap(box, H) {
  box.className = 'am'; box.innerHTML = '<div class="am-in"><div class="am-secs"></div><div class="am-roll"><canvas></canvas><div class="am-ch"></div></div><div class="am-no"></div><i class="am-cur"></i></div>';
  const q = (s) => box.querySelector(s), inn = q('.am-in'), cv = q('canvas'), cur = q('.am-cur'), roll = q('.am-roll'); let D = null, drag = false, at = 0, w = 0;
  const pc = (t) => (D ? (t / D.end) * 100 : 0);
  function paint() {
    if (!D) return; const W = Math.round(roll.clientWidth), hh = Math.round(roll.clientHeight); if (W < 10) return; w = W; const r = Math.min(2, devicePixelRatio || 1), css = getComputedStyle(box); cv.width = W * r; cv.height = hh * r; const g = cv.getContext('2d'); g.scale(r, r);
    const top = 20, bot = hh - 4, lo = D.lo - 1, hi = D.hi + 1, X = (t) => (t / D.end) * W, rowH = (bot - top) / (hi - lo + 1), nh = Math.max(2.5, Math.min(6, rowH * 1.6));
    g.fillStyle = css.getPropertyValue('--line') || '#333'; for (const t of D.bars) g.fillRect(Math.round(X(t)), 0, 1, hh);
    for (const n of D.notes) { g.globalAlpha = D.mute.has(n.gi) ? 0.18 : 0.95; g.fillStyle = COLS[n.gi % COLS.length]; const x = X(n.t), y = bot - (n.m - lo + 0.5) * rowH - nh / 2; g.beginPath(); if (g.roundRect) g.roundRect(x + 0.5, y, Math.max(2, X(n.t + n.len) - x - 1.2), nh, nh / 2.4); else g.rect(x + 0.5, y, Math.max(2, X(n.t + n.len) - x - 1.2), nh); g.fill(); }
    g.globalAlpha = 1;
  }
  function set(d) { // { end, bars: [tick], nos, notes: [{ t, len, m, gi }], chords: [{ t, name }], secs: [{ a, b, name, i, tone }], mute, sel }
    D = d; const M = d.notes.map((n) => n.m); D.lo = Math.min(60, ...M); D.hi = Math.max(67, ...M); const per = box.clientWidth / Math.max(1, d.bars.length); inn.style.width = per < 26 ? d.bars.length * 26 + 'px' : '100%';
    q('.am-secs').innerHTML = d.secs.map((s, k) => `<button data-k="${k}" class="k${s.tone}${s.i != null && s.i === d.sel ? ' on' : ''}" style="left:${pc(s.a)}%;width:calc(${pc(s.b - s.a)}% - 3px)" title="${H.esc(s.title || s.name)}"><span>${H.esc(s.name)}</span></button>`).join(''); q('.am-secs').classList.toggle('hidden', !d.secs.length);
    const wide = inn.clientWidth; let last = -99, shown = ''; q('.am-ch').innerHTML = d.chords.map((c) => { if (c.name === shown) return ''; const x = (pc(c.t) / 100) * wide, need = 7.6 * c.name.length + 9; if (x < last) return ''; last = x + need; shown = c.name; return `<span style="left:${pc(c.t)}%">${H.esc(c.name)}</span>`; }).join(''); last = -99;
    q('.am-no').innerHTML = d.bars.map((t, i) => { const x = (pc(t) / 100) * wide; if (x < last || !d.nos[i]) return ''; last = x + 24; return `<span style="left:${pc(t)}%">${d.nos[i]}</span>`; }).join(''); paint(); cursor(at);
  }
  function cursor(t, go) { at = t; if (!D) return; const x = (pc(Math.min(t, D.end)) / 100) * inn.clientWidth; cur.style.transform = `translateX(${x}px)`; if (go && !drag && box.scrollWidth > box.clientWidth + 4 && (x < box.scrollLeft + 10 || x > box.scrollLeft + box.clientWidth - 40)) box.scrollTo({ left: Math.max(0, x - 40), behavior: 'smooth' }); }
  const tick = (e) => { const r = inn.getBoundingClientRect(); return Math.max(0, Math.min(D.end - 1, ((e.clientX - r.left) / r.width) * D.end)); };
  roll.addEventListener('pointerdown', (e) => { if (!D || e.button) return; if (e.pointerType === 'mouse') { drag = true; roll.setPointerCapture(e.pointerId); cursor(tick(e)); } }); // a finger scrolls sideways, a tap sets the cursor
  roll.addEventListener('pointermove', (e) => { if (drag && !e.buttons) drag = false; if (drag) cursor(tick(e)); });
  roll.addEventListener('pointerup', (e) => { if (drag) { drag = false; H.seek(tick(e)); roll.eaten = Date.now(); } }); roll.addEventListener('pointercancel', () => { drag = false; });
  roll.addEventListener('click', (e) => { if (D && Date.now() - (roll.eaten || 0) > 300) H.seek(tick(e)); });
  q('.am-secs').onclick = (e) => { const b = e.target.closest('button'); if (b && D) H.section(D.secs[+b.dataset.k]); };
  new ResizeObserver(() => { if (D && Math.abs(roll.clientWidth - w) > 1) set(D); }).observe(box);
  return { set, cursor, mute: () => paint() };
}
