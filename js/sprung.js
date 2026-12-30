// Buttons on the sheet where the notes say D.C., D.S. or "To Coda": a tap leads to the bar where it goes on (and from the segno or the
// coda back again). In Üben (OSMD) and in Noten (pages with known bars). The jumps come from js/navorder.js
import { jumpList } from './navorder.js';
export const JUMP = { on: true }; // settings.jumps
const SAY = { dc: 'Da capo', ds: 'Dal segno', coda: 'Zur Coda', segno: 'Segno', coda2: 'Coda' };
const button = (q, no, go) => {
  const b = document.createElement('button'), k = no(q.to); b.type = 'button'; b.className = `jp${q.back ? ' back' : ''}${q.end ? ' end' : ''}`; b.dataset.m = q.m; b.dataset.to = q.to;
  b.textContent = `${q.back ? '↩' : '↪'} ${k}`; b.title = q.back ? `Zurück zu Takt ${k}` : `${SAY[q.kind] || 'Sprung'}: weiter in Takt ${k}`; b.setAttribute('aria-label', b.title);
  for (const t of ['pointerdown', 'mousedown', 'touchstart', 'dblclick']) b.addEventListener(t, (e) => e.stopPropagation(), { passive: true }); // no tap on the sheet below, no page turned
  b.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); go(q); }); return b;
};
const flash = (box, m) => box.querySelectorAll(`.jp[data-m="${m}"]`).forEach((b) => { b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); });

// the place beside the printed words: how wide these are (staff spaces), and one button after the other when two jumps start at the same bar
const WIDE = { coda: 5.4, dc: 9.6, ds: 9.6, segno: 3.4, coda2: 6.6, back: 6.4 };
const beside = (q, L) => { const n = L.filter((o) => o.m === q.m && o.end === q.end), i = n.indexOf(q), w = WIDE[q.back && q.kind === 'coda' ? 'back' : q.kind] || 6; return q.end ? -(Math.max(...n.map((o) => WIDE[o.kind] || 6), w) + i * 5.6) : w; };
/** Üben: after every drawing. S: the player with the sheet, box: what holds the pages */
export function onScore(S, box) {
  box.querySelectorAll(':scope > .jp').forEach((b) => b.remove()); const gs = S.osmd && S.osmd.GraphicSheet; if (!JUMP.on || !gs || !S.nav || !S.nav.any) return;
  const L = jumpList(S.nav, S.nav.n); if (!L.length) return; const u = 10 * S.osmd.zoom, pages = gs.MusicPages || [], svgs = [...box.querySelectorAll(':scope > svg, :scope > div > svg')], no = (m) => { const q = S.osmd.Sheet.SourceMeasures[m]; return q && q.MeasureNumber != null ? q.MeasureNumber : m + 1; };
  const put = []; for (const q of L) {
    const g = (gs.MeasureList[q.m] || []).find((x) => x && x.PositionAndShape && x.ParentStaffLine && !x.ParentStaffLine.hiddenLine); if (!g) continue; const sys = g.ParentMusicSystem, svg = svgs[Math.max(0, pages.indexOf(sys && sys.Parent))] || svgs[0]; if (!svg) continue;
    const p = g.PositionAndShape, b = button(q, no, () => go(S, q, box)), x = p.AbsolutePosition.x + (q.end ? p.Size.width : 0) + beside(q, L), y = p.AbsolutePosition.y;
    b.style.left = `${off(svg, box, 'Left') + x * u}px`; b.style.top = `${off(svg, box, 'Top') + (y - 3.5) * u}px`; b.style.setProperty('--jz', Math.max(0.6, Math.min(1.15, S.osmd.zoom))); box.append(b); put.push(b);
  }
  apart(put, box);
}
// two jumps close together: the later one moves up over the other
function apart(L, box) {
  const R = L.map((b) => ({ x: b.offsetLeft, y: b.offsetTop, w: b.offsetWidth, h: b.offsetHeight }));
  R.forEach((r, i) => { for (let n = 0; n < 4; n++) { const o = R.find((q, j) => j < i && q.x < r.x + r.w + 2 && r.x < q.x + q.w + 2 && q.y < r.y + r.h && r.y < q.y + q.h); if (!o) break; const d = o.y - r.h - 3 - r.y; r.y += d; L[i].style.top = `${parseFloat(L[i].style.top) + d}px`; } });
}
// where a page lies in the box: an <svg> knows no offsetLeft
function off(svg, box, k) { const a = svg.getBoundingClientRect(), b = box.getBoundingClientRect(), z = box.offsetWidth ? b.width / box.offsetWidth : 1; return k === 'Left' ? (a.left - b.left) / z + box.scrollLeft - box.clientLeft : (a.top - b.top) / z + box.scrollTop - box.clientTop; }
/** the step to go on with: the place in the order of playing where just this jump is taken, else the bar itself */
export function stepFor(steps, q, pos = 0) {
  let best = -1; for (let i = 1; i < steps.length; i++) if (steps[i].meas === q.to && steps[i - 1].meas === q.m && steps[i].measStart !== steps[i - 1].measStart && (best < 0 || (best < pos && i >= pos))) best = i;
  if (best >= 0 && !q.back) return best; let d = Infinity, r = 0; steps.forEach((s, i) => { if (s.meas === q.to && (i === 0 || steps[i - 1].measStart !== s.measStart || steps[i - 1].meas !== s.meas)) { const e = Math.abs(i - pos); if (e < d) { d = e; r = i; } } }); return r;
}
function go(S, q, box) { S.userScroll = 0; S.gotoStep(stepFor(S.steps, q, Math.max(0, S.pos))); S.scrollToCursor(true); flash(box, q.to); }

/** Noten: buttons on the pages of a recognised or written piece. V: the view, s: { geo, sc } */
export function onPages(V, s) {
  V.pagesEl.querySelectorAll('.jp').forEach((b) => b.remove()); if (!JUMP.on || !s || !s.sc || !s.geo) return; if (!s.jumps) s.jumps = jumpList(s.sc, s.geo.length); const no = (m) => m + (s.sc.no0 || 0) + (s.sc.pickup ? 0 : 1);
  const top = (b) => Object.values(b.st).sort((a, c) => a[0] - c[0])[0];
  for (const q of s.jumps) {
    const a = s.geo[q.m], t = s.geo[q.to]; if (!a || !t) continue; const st = top(a), to = top(t); if (!st || !to) continue;
    for (const P of V.pages) if (P.src === a.p) {
      const [x, y] = V.fwd(P, a.x + (q.end ? a.w : 0) + (beside(q, s.jumps) * st[1]) / 4 / P.own, st[0] - st[1] * 0.88); if (x < -0.02 || y < -0.05 || x > 1.02 || y > 1.02) continue;
      const b = button(q, no, () => { V.goSrc(t.p, t.x, Math.max(0, to[0] - to[1] * 2.2)); if (V.extra && V.extra.toBar) V.extra.toBar(q.to); setTimeout(() => flash(V.pagesEl, q.to), 350); }); b.style.left = `${Math.max(0.02, Math.min(0.98, x)) * 100}%`; b.style.top = `${Math.max(0.012, y) * 100}%`; P.el.append(b);
    }
  }
}

