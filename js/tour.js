// A short guided tour: each step highlights one element and explains it in a speech bubble.
// demo: a demonstration without words (js/vorfuehrung.js), toro: the coach stands beside the title.
// Steps whose element is not visible on this device are shown in the middle of the screen.
import { demo } from './vorfuehrung.js';
import { toro } from './toro.js';
let cur = null;

const visible = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < innerHeight ? r : null; };

export function startTour(steps, { onEnd } = {}) {
  if (cur) cur.end(false);
  const root = document.createElement('div');
  root.className = 'tour';
  root.innerHTML = `<div class="tour-hole"></div><div class="tour-bubble" role="dialog" aria-live="polite">
    <div class="tour-demo"></div><div class="tour-txt"><div class="tour-step"></div><span class="tour-toro"></span><h3></h3><p></p></div><div class="tour-pick"></div>
    <div class="tour-btns"><button class="tour-skip">Überspringen</button><span class="tour-dots"></span><button class="tour-back">Zurück</button><button class="tour-next primary">Weiter</button></div></div>`;
  document.body.appendChild(root);
  const hole = root.querySelector('.tour-hole'), bub = root.querySelector('.tour-bubble');
  let i = 0, late = 0, D = null;
  const show = () => {
    const s = steps[i];
    if (s.before) try { s.before(); } catch (e) { /* ignore */ }
    // let the layout settle after "before" (e.g. a tab switch)
    requestAnimationFrame(() => requestAnimationFrame(() => { place(s); clearTimeout(late); late = setTimeout(() => { if (cur && steps[i] === s) place(s); }, 450); }));
    bub.querySelector('.tour-step').textContent = `${i + 1} / ${steps.length}`.repeat(steps.length > 1 ? 1 : 0);
    bub.querySelector('h3').textContent = s.title;
    bub.querySelector('p').innerHTML = s.text;
    if (D) { D.stop(); D = null; } const dm = bub.querySelector('.tour-demo'); dm.replaceChildren(); if (s.demo) D = demo(dm, s.demo); bub.classList.toggle('has-demo', !!s.demo); bub.querySelector('.tour-toro').innerHTML = s.toro ? toro(s.toro) : ''; bub.classList.toggle('has-toro', !!s.toro);
    const pick = bub.querySelector('.tour-pick'), ch = s.choices || [];
    pick.innerHTML = ch.map((c, k) => `<button data-k="${k}">${c.html}</button>`).join('');
    pick.onclick = (e) => { const b = e.target.closest('[data-k]'); if (b) { end(true); ch[+b.dataset.k].run(); } };
    if (s.foot) { const f = document.createElement('button'); f.className = 'tour-foot'; f.innerHTML = s.foot.html; f.onclick = (e) => { e.stopPropagation(); s.foot.run(); }; pick.append(f); }
    bub.classList.toggle('pick', ch.length > 0);
    bub.querySelector('.tour-dots').innerHTML = (steps.length < 2 ? [] : steps).map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('');
    bub.querySelector('.tour-back').classList.toggle('hidden', i === 0);
    bub.querySelector('.tour-next').textContent = i === steps.length - 1 ? 'Los geht’s' : 'Weiter';
    bub.querySelector('.tour-skip').classList.toggle('hidden', i === steps.length - 1 && !ch.length);
    bub.querySelector('.tour-next').classList.toggle('hidden', ch.length > 0);
  };
  const place = (s) => {
    const el = s.el && (typeof s.el === 'function' ? s.el() : document.querySelector(s.el));
    const r = visible(el);
    root.classList.toggle('center', !r);
    const pad = 6;
    if (r) Object.assign(hole.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
    else Object.assign(hole.style, { left: innerWidth / 2 + 'px', top: innerHeight / 2 + 'px', width: '0px', height: '0px' });
    const bw = Math.min((s.demo || (s.choices || []).length > 2) && innerHeight < 560 ? 620 : 360, innerWidth - 24);
    bub.style.width = bw + 'px';
    const bh = bub.offsetHeight;
    let top, left;
    if (!r) { top = (innerHeight - bh) / 2; left = (innerWidth - bw) / 2; }
    else {
      const below = r.bottom + pad + 12, above = r.top - pad - 12 - bh;
      top = below + bh <= innerHeight - 8 ? below : above >= 8 ? above : r.height > innerHeight / 2 ? innerHeight - bh - 12 : Math.max(8, (innerHeight - bh) / 2);
      left = Math.min(Math.max(12, r.left + r.width / 2 - bw / 2), innerWidth - bw - 12);
    }
    bub.style.top = Math.round(top) + 'px';
    bub.style.left = Math.round(left) + 'px';
  };
  const onResize = () => place(steps[i]);
  const onKey = (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); end(false); }
    else if (steps[i].choices) return; // a choice is made with Tab, Enter or a click
    else if (e.key === 'ArrowRight' || (e.key === 'Enter' && !e.target.closest?.('.tour-back, .tour-skip'))) { e.preventDefault(); e.stopPropagation(); next(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); if (i) { i--; show(); } }
  };
  const next = () => { if (i < steps.length - 1) { i++; show(); } else end(true); };
  const end = (done) => {
    removeEventListener('resize', onResize);
    document.removeEventListener('keydown', onKey, true);
    if (D) D.stop(); root.remove();
    cur = null;
    if (onEnd) onEnd(done);
  };
  bub.querySelector('.tour-next').onclick = next;
  bub.querySelector('.tour-back').onclick = () => { if (i) { i--; show(); } };
  bub.querySelector('.tour-skip').onclick = () => end(false);
  // clicks outside the bubble do nothing (the app below stays untouched during the tour)
  root.addEventListener('pointerdown', (e) => { if (!e.target.closest('.tour-bubble')) e.preventDefault(); });
  addEventListener('resize', onResize);
  document.addEventListener('keydown', onKey, true);
  cur = { end };
  show();
  (bub.querySelector('.tour-pick button') || bub.querySelector('.tour-next')).focus();
  return cur;
}
export const tourRunning = () => !!cur;
