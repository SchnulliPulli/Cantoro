import { btnSeen } from './stiftknopf.js';
// Settings of the drawing tools in the viewer (docview.js): every tool keeps its own colour, width, strength …;
// a second tap on the tool shows them. Also here: rubbing out only a part of a line, and scratching out with the pen.
export const TOOLDEF = {
  pen: { c: '#e5383b', w: 2.2, o: 100, scr: 0 }, hl: { c: '#f59e0b', w: 14, o: 35, flat: 0 }, stamp: { c: '#e5383b', z: 34 },
  shape: { c: '#e5383b', w: 2.2, o: 100, d: '' }, text: { c: '#e5383b', z: 28, k: '' }, erase: { r: 14, how: '', only: '', btn: 'erase', two: 1 },
};
const KEY = 'cantoro-dv-tools';
export function loadOpts() { let s = {}; try { s = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { /* new */ } return Object.fromEntries(Object.entries(TOOLDEF).map(([k, d]) => [k, { ...d, ...(s[k] || {}) }])); }
export const saveOpts = (o) => localStorage.setItem(KEY, JSON.stringify(o));

const NAME = { pen: 'Stift', hl: 'Marker', stamp: 'Zeichen', shape: 'Form', text: 'Text', erase: 'Radierer' };
const range = (k, t, min, max, step, v, unit) => `<label class="ds-r"><span>${t}</span><input type="range" data-o="${k}" min="${min}" max="${max}" step="${step}" value="${v}"><output>${String(v).replace('.', ',')}${unit}</output></label>`;
const seg = (k, t, v, L) => `<div class="ds-r"><span>${t}</span><span class="seg">${L.map(([x, n]) => `<button class="segb${x === v ? ' active' : ''}" data-ok="${k}" data-v="${x}">${n}</button>`).join('')}</span></div>`;
const tick = (k, t, on) => `<label class="sw ds-s"><input type="checkbox" data-on="${k}"${on ? ' checked' : ''}> <span>${t}</span></label>`;

export function setHtml(t, o, { press = true } = {}) {
  const head = `<div class="ds-h"><b>${NAME[t]}</b><span class="ds-p">${sample(t, o)}</span><button class="mini" data-ds="std" title="Wie am Anfang">Standard</button><button class="opts-x" data-ds="x" title="Schließen"><svg class="i"><use href="#i-x"/></svg></button></div>`;
  if (t === 'pen') return head + range('w', 'Stärke', 0.6, 12, 0.2, o.w, '') + range('o', 'Deckkraft', 20, 100, 5, o.o, ' %') + tick('press', 'Strich folgt dem Druck des Stifts', press) + tick('scr', 'Durchkritzeln löscht Eingezeichnetes', o.scr);
  if (t === 'hl') return head + range('w', 'Breite', 4, 40, 1, o.w, '') + range('o', 'Deckkraft', 15, 100, 5, o.o, ' %') + tick('flat', 'Immer gerade (waagerecht)', o.flat);
  if (t === 'stamp') return head + range('z', 'Größe', 12, 100, 2, o.z, '');
  if (t === 'shape') return head + range('w', 'Stärke', 0.6, 12, 0.2, o.w, '') + range('o', 'Deckkraft', 20, 100, 5, o.o, ' %') + seg('d', 'Linie', o.d, [['', 'durchgezogen'], ['dash', 'gestrichelt'], ['dot', 'gepunktet']]);
  if (t === 'text') return head + range('z', 'Größe', 14, 100, 2, o.z, '') + seg('k', 'Schrift', o.k, [['', 'normal'], ['b', '<b>fett</b>'], ['i', '<i>kursiv</i>'], ['bi', '<b><i>beides</i></b>']]);
  if (t === 'erase') return head + range('r', 'Größe', 5, 60, 1, o.r, '') + seg('how', 'Löscht', o.how, [['', 'ganze Striche'], ['part', 'nur die Stelle']]) + seg('only', 'Nur', o.only, [['', 'alles'], ['pen', 'Stift'], ['hl', 'Marker']]) + tick('two', 'Doppelt tippen mit dem Stift: Stift ↔ Radierer', o.two)
    + (/Android/i.test(navigator.userAgent) ? seg('btn', 'Stift-Taste', o.btn === 'none' ? 'none' : 'erase', [['erase', 'radiert'], ['none', 'nichts']]) + `<p class="muted small ds-n">Taste halten und über das Blatt fahren radiert, auch knapp über dem Glas. Kurz drücken wechselt zwischen Stift und Radierer. ${btnSeen() ? '<b>Die Taste wurde auf diesem Gerät erkannt.</b>' : 'Auf diesem Gerät kam die Taste bisher noch nicht an.'}</p>` : seg('btn', 'Stift-Taste', o.btn, [['erase', 'radiert'], ['hl', 'markiert'], ['none', 'nichts']]));
  return '';
}
/** how it will look on the sheet */
export function sample(t, o) {
  if (t === 'erase') { const r = Math.min(17, o.r / 2 + 2); return `<svg viewBox="0 0 90 36"><circle cx="45" cy="18" r="${r}" fill="#8b7cff33" stroke="#6d5efc" stroke-width="2"/></svg>`; }
  if (t === 'stamp' || t === 'text') return `<svg viewBox="0 0 90 36"><text x="45" y="18" dominant-baseline="central" text-anchor="middle" fill="${o.c}" font-family="Georgia,serif" font-size="${Math.min(32, t === 'text' ? o.z * 0.45 : o.z * 0.6)}" font-weight="${t === 'stamp' || /b/.test(o.k) ? 700 : 400}" font-style="${t === 'stamp' || /i/.test(o.k) ? 'italic' : 'normal'}">${t === 'text' ? 'Text' : 'mf'}</text></svg>`;
  return `<svg viewBox="0 0 90 36"><path d="${t === 'pen' ? 'M8 24C22 4 32 32 46 18S72 6 82 16' : 'M8 18H82'}" fill="none" stroke="${o.c}" stroke-opacity="${o.o / 100}" stroke-width="${Math.min(30, Math.max(1, o.w * (t === 'hl' ? 0.8 : 1)))}" stroke-linecap="${t === 'hl' ? 'butt' : 'round'}"${o.d ? ` stroke-dasharray="${o.d === 'dash' ? '10 7' : '0.1 7'}"` : ''}/></svg>`;
}

/** a line without the part inside the circle (x, y, rx; ry = rx * own): the pieces that are left, or null when it does not touch */
export function cutLine(a, x, y, rx, own) {
  const ry = rx * own, P = a.p, F = a.f, q = []; let hit = false; const out = (u, v) => Math.hypot((u - x) / rx, (v - y) / ry) >= 1;
  for (let k = 0; k < P.length; k += 2) {
    const i = k / 2; if (k) { // points in between, only where the circle is near
      const ax = P[k - 2], ay = P[k - 1], bx = P[k], by = P[k + 1], dx = (bx - ax) / rx, dy = (by - ay) / ry, L = Math.hypot(dx, dy), t = L ? Math.max(0, Math.min(1, (((x - ax) / rx) * dx + ((y - ay) / ry) * dy) / (L * L))) : 0;
      if (L > 0.3 && !out(ax + (bx - ax) * t, ay + (by - ay) * t)) { const n = Math.ceil(L / 0.15); for (let j = 1; j < n; j++) q.push([ax + ((bx - ax) * j) / n, ay + ((by - ay) * j) / n, F ? Math.round(F[i - 1] + ((F[i] - F[i - 1]) * j) / n) : 0]); }
    }
    q.push([P[k], P[k + 1], F ? F[i] : 0]);
  }
  const runs = []; let r = null; for (const s of q) if (out(s[0], s[1])) { if (!r) runs.push(r = []); r.push(s); } else { hit = true; r = null; }
  if (!hit) return null;
  return runs.filter((l) => l.length > 1).map((l) => ({ ...a, p: l.flatMap((s) => [+s[0].toFixed(4), +s[1].toFixed(4)]), ...(F ? { f: l.map((s) => s[2]) } : {}) }));
}
/** a quick to and fro over the same place: the box of it, or null */
export function scratch(p, own) {
  if (p.length < 24) return null; const X = p.filter((_, i) => !(i % 2)), Y = p.filter((_, i) => i % 2).map((v) => v / own), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y);
  const turns = (A, d) => { let n = 0, dir = 0, m = A[0]; for (const v of A) { if (dir >= 0 && v > m || dir <= 0 && v < m) { if (!dir && Math.abs(v - m) > d) dir = Math.sign(v - m); if (dir) m = v; } else if (Math.abs(v - m) > d) { dir = -dir; m = v; n++; } } return n; };
  const wide = Math.max(x1 - x0, y1 - y0); if (wide < 0.012) return null; const long = x1 - x0 >= y1 - y0 ? turns(X, (x1 - x0) * 0.35) : turns(Y, (y1 - y0) * 0.35);
  return long >= 5 ? [x0, y0 * own, x1, y1 * own] : null;
}
