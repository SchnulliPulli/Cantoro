// The window "Handschrift im Blatt": every handwritten entry that was found, with the piece of the sheet, what it probably means and
// a choice. Only what is chosen here goes into the notes. What is found and built in: js/handnotiz.js
import { KINDS, found, build, forget, strokesOf, meaning } from './handnotiz.js';

const SIGN = new Set(KINDS.map((k) => k[0]));
// the piece of the sheet around an entry, the entry itself in red
async function draw(c, f, im, H) {
  const it = f.it, S = it.S || 10, x0 = Math.max(0, Math.round(it.x - S * 5)), x1 = Math.min(im ? im.w : 1e9, Math.round(it.x + it.w + S * 5)), y0 = Math.max(0, Math.round(Math.min(it.y, it.st ? it.st[0] : it.y) - S * 1.2)), y1 = Math.min(im ? im.h : 1e9, Math.round(Math.max(it.y + it.h, it.st ? it.st[1] : 0) + S * 1.2)), w = x1 - x0, h = y1 - y0, k = Math.min(3, 1100 / w);
  c.width = Math.round(w * k); c.height = Math.round(h * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high';
  if (im) try { const b = await H.bitmap(im, x0, y0, w, h); g.drawImage(b, 0, 0, c.width, c.height); if (b.close) b.close(); } catch (e) { console.warn('Blatt:', e); }
  if (it.t) { g.fillStyle = '#e02d3c'; g.font = `italic 700 ${Math.round(S * 1.9 * k)}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(it.t === 'fermata' ? '𝄐' : it.t, (it.x + it.w / 2 - x0) * k, (it.y + it.h / 2 - y0) * k); return; }
  g.drawImage(ink(it, '#e02d3c'), (it.x - x0) * k, (it.y - y0) * k, it.w * k, it.h * k);
}
function ink(it, color, pad = 0, k = 1) {
  const a = document.createElement('canvas'); a.width = it.w; a.height = it.h; const q = a.getContext('2d'), d = q.createImageData(it.w, it.h), s = strokesOf(it), C = color === '#000' ? [0, 0, 0] : [224, 45, 60]; for (let i = 0; i < s.length; i++) if (s[i]) d.data.set([...C, 255], i * 4); q.putImageData(d, 0, 0); if (k === 1 && !pad) return a;
  const c = document.createElement('canvas'); c.width = Math.round(it.w * k + 2 * pad); c.height = Math.round(it.h * k + 2 * pad); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(a, pad, pad, it.w * k, it.h * k); c.back = (b) => ({ x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1 }); return c;
}
/** H: { sc, pics, bitmap(im, x, y, w, h), words(canvas, mode), bar(gi, event) -> "12", esc, ico, before(), done(number) } */
export function openHand(H) {
  const rank = { ring: 2, line: 2 }, F = found(H.sc).sort((a, b) => (rank[a.it.k] || 0) - (rank[b.it.k] || 0) || (parseInt(H.bar(a), 10) || 0) - (parseInt(H.bar(b), 10) || 0) || a.gi - b.gi || a.it.x - b.it.x); if (!F.length) return null; const { esc, ico } = H;
  document.querySelectorAll('.hn-dlg').forEach((d) => d.remove()); const d = document.createElement('div'); d.className = 'modal lib-dlg ki-dlg hn-dlg'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Handschrift im Blatt'); const state = F.map((f) => ({ k: SIGN.has(f.it.k) ? f.it.k : '', t: '', own: false }));
  d.innerHTML = `<div class="modal-card"><h3>Handschrift im Blatt</h3><p class="muted">Das hat jemand ins Blatt geschrieben. Wähle, was davon in die Noten soll. Der Rest bleibt weg.</p><div class="ki-l">${F.map((f, i) => `<div class="ki-i" data-i="${i}"><div class="ki-h"><b>Takt ${esc(H.bar(f))}</b><em>${esc(f.part || '')}</em></div><canvas></canvas><div class="hn-w"><select aria-label="Bedeutung">${KINDS.map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select><input type="text" maxlength="60" placeholder="Was steht da?" aria-label="Text"></div></div>`).join('')}</div>
    <div class="row-inline end"><button class="btn" data-k="later">Später</button><button class="btn" data-k="none">Nichts davon</button><button class="btn primary" data-k="take">${ico('check')} <span></span></button></div></div>`;
  document.body.appendChild(d); const rows = [...d.querySelectorAll('.ki-i')];
  const face = (i) => { const s = state[i], r = rows[i], I = r.querySelector('input'); r.querySelector('select').value = s.k; I.classList.toggle('hidden', s.k !== 'text'); if (I.value !== s.t) I.value = s.t; r.classList.toggle('new', !!s.k && (s.k !== 'text' || !!s.t.trim())); const n = state.filter((q) => q.k && (q.k !== 'text' || q.t.trim())).length, b = d.querySelector('[data-k=take]'); b.disabled = !n; b.querySelector('span').textContent = n ? `${n} einbauen` : 'Einbauen'; };
  rows.forEach((r, i) => { r.querySelector('select').onchange = (e) => { state[i].k = e.target.value; state[i].own = true; face(i); if (e.target.value === 'text') r.querySelector('input').focus(); }; r.querySelector('input').oninput = (e) => { state[i].t = e.target.value; state[i].own = true; face(i); }; face(i); });
  const end = () => { d.remove(); removeEventListener('keydown', key, true); }, key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); end(); } }; addEventListener('keydown', key, true);
  d.onclick = (e) => {
    const b = e.target.closest('[data-k]'); if (!b) return; if (b.dataset.k === 'later') { end(); return; }
    H.before(); let n = 0; if (b.dataset.k === 'take') F.forEach((f, i) => { const s = state[i]; if (s.k && build(f, s.k, s.t)) n++; }); const want = b.dataset.k === 'take' ? state.filter((s) => s.k && (s.k !== 'text' || s.t.trim())).length : 0; forget(H.sc); end(); H.done(n, want - n);
  };
  (async () => {
    for (const [i, f] of F.entries()) { if (!d.isConnected) return; await draw(rows[i].querySelector('canvas'), f, H.pics && H.pics[f.it.p], H); }
    // words and letters: the text recognition has a look, handwriting it reads only now and then
    for (const [i, f] of F.entries()) { if (!d.isConnected) return; if (f.it.k !== 'text' || state[i].own) continue; if (f.it.t) { [state[i].k, state[i].t] = meaning(f.it.t); face(i); continue; } try { const S = f.it.S || 10, one = f.it.w < S * 3 && f.it.h > S * 1.2 && f.it.h < S * 4.5, pic = ink(f.it, '#000', 24, Math.max(2, 46 / f.it.h)), W = one ? await H.words(pic, 8, 'mpfsz') : await H.words(pic, 7); /* one or two letters are mostly a dynamic sign */ if (!d.isConnected || state[i].own) continue; const good = W.filter((q) => q.c > 35), [k, t] = good.length ? meaning(good.map((q) => q.t).join(' ')) : ['text', '']; if (k !== 'text' || (t.length > 1 && !one)) { state[i].k = k; state[i].t = t; face(i); } } catch (e) { console.warn('Handschrift lesen:', e.message); return; } }
  })();
  return end;
}
