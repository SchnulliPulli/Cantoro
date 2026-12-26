// Reading errors that are put right later on, in the editor or anywhere else: the changed bars of a scanned piece are shown with
// their place on the sheet, and those that were really read wrong are kept as pairs for training (js/lern.js).
import { laterBars, keepBars, notRead } from './lern.js';
import { drawBar } from './barview.js';

/** H: { imgs, bitmap, dialog, esc, name(gi) } -> number of bars that were kept, or null when nothing was decided */
export function pick(H, sc, found) {
  const { list, of } = found, many = list.length > 6 && list.length > of * 0.4;
  return new Promise((ok) => {
    let n = null;
    const d = H.dialog('Waren das Lesefehler?', `<p class="muted small">Diese Takte sind anders als beim Lesen. Haken: Die Noten rechts stehen wirklich so auf dem Blatt. Sie werden mit dem Ausschnitt fürs Training abgelegt. Ohne Haken: Du hast das Stück selbst geändert.</p>${many ? '<p class="nt-warn">Fast alle Takte sind anders. Das sieht nach Transponieren oder Umschreiben aus, deshalb ist nichts angehakt.</p>' : ''}<label class="sw"><input type="checkbox" data-all${many ? '' : ' checked'}><span>Alle ${list.length === 1 ? '' : `${list.length} Takte`}</span></label>
      <div class="nt-l">${list.map((q, i) => `<label class="nt-q"><span class="nt-h"><input type="checkbox" data-q="${i}"${many ? '' : ' checked'}><b>Takt ${q.m + 1}</b><small>${H.esc(H.name(q.gi))}</small></span><canvas></canvas><span class="nt-n"></span></label>`).join('')}</div>`, async (x) => {
      const on = list.filter((_, i) => x.querySelector(`[data-q="${i}"]`).checked), off = list.filter((q) => !on.includes(q)); if (off.length) await notRead(sc.scan.id, off); if (on.length) await keepBars(sc, H.imgs, on, 'fix', H.bitmap); n = on.length;
    });
    d.classList.add('nt-dlg'); d.querySelector('[data-ok]').textContent = 'Ablegen'; d.querySelector('[data-x]').textContent = 'Später'; const all = d.querySelector('[data-all]'), Q = [...d.querySelectorAll('[data-q]')];
    all.onchange = () => Q.forEach((c) => { c.checked = all.checked; }); Q.forEach((c) => { c.onchange = () => { all.checked = Q.every((o) => o.checked); }; });
    const see = new IntersectionObserver((E) => E.forEach((e) => { if (e.isIntersecting) { see.unobserve(e.target); show(e.target, list[+e.target.querySelector('[data-q]').dataset.q]); } }), { root: d.querySelector('.nt-l'), rootMargin: '200px' }); d.querySelectorAll('.nt-q').forEach((e) => see.observe(e));
    const show = async (e, q) => {
      drawBar(e.querySelector('.nt-n'), sc, { gi: q.gi, m: q.m, alt: true }); const c = e.querySelector('canvas'), im = H.imgs[q.bar[0]], st = q.bar.slice(3).find((o) => o[0] === q.gi); if (!im || !st) { c.remove(); return; }
      const h = st[2] - st[1], x = Math.max(0, Math.round(q.bar[1])), y = Math.max(0, Math.round(st[1] - h)), w = Math.min(im.w, Math.round(q.bar[2])) - x, hh = Math.min(im.h, Math.round(st[2] + h)) - y; if (w < 10 || hh < 10) return; c.width = w; c.height = hh; const p = await H.bitmap(im, x, y, w, hh); c.getContext('2d').drawImage(p, 0, 0); if (p.close) p.close();
    };
    new MutationObserver((_, o) => { if (d.isConnected) return; o.disconnect(); see.disconnect(); ok(n); }).observe(document.body, { childList: true });
  });
}
export { laterBars, keepBars, notRead };
