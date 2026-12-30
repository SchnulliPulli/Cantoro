// Verses that stand as text under a piece (sc.verses, one empty line between two verses): shown under the notes, printed
// at the end of the last page, and set under the notes on request.
import { syllables } from './omrscore.js';
import { VKEY } from './editor.js';
import { IMPRINT } from './omrblock.js';

export const split = (t) => (t || '').replace(/\r/g, '').split(/\n[ \t]*\n+/).map((s) => s.trim()).filter((s) => s && !(IMPRINT.test(s.split('\n')[0]) || (s.match(new RegExp(IMPRINT.source, 'gi')) || []).length > 1));
const no = (s) => +(/^(\d{1,2})[.)]/.exec(s) || [])[1] || 0;
/** the text out of a MusicXML file, without reading all of it */
export function ofXml(xml) { const m = /<miscellaneous-field name="verses">([\s\S]*?)<\/miscellaneous-field>/.exec(xml || ''); if (!m) return ''; const e = document.createElement('textarea'); e.innerHTML = m[1]; return e.value; }

/** the block under the notes; edit: called when it is tapped (in the editor) */
export function show(sheet, text, edit = null) {
  let b = sheet.querySelector(':scope > .verses'); const l = split(text); if (!l.length) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('section'); b.className = 'verses'; b.setAttribute('aria-label', 'Weitere Strophen'); sheet.appendChild(b); } else if (b !== sheet.lastElementChild) sheet.appendChild(b);
  b.onclick = (e) => { e.stopPropagation(); if (edit) edit(); }; b.classList.toggle('can', !!edit); b.title = edit ? 'Text ändern oder unter die Noten setzen' : '';
  if (b.dataset.t === text) return; b.dataset.t = text; b.replaceChildren(...l.map((s) => { const p = document.createElement('p'); p.textContent = s; return p; }));
}

/** the syllables of a verse as they are written under notes ("auf-", "ge-", "gan-", "gen,") */
export function syl(t) {
  const out = []; for (const w of t.replace(/^\d{1,2}[.)]\s*/, '').split(/\s+/)) { if (!/\p{L}/u.test(w)) { if (out.length && w) out[out.length - 1] += w; continue; }
    const p = w.split('-').filter(Boolean).flatMap((x) => syllables(x)); p.forEach((s, i) => out.push(s + (i < p.length - 1 ? '-' : ''))); }
  return out;
}
const label = (e, k) => +(/^(\d{1,2})\.\s/.exec(e[k] || '') || [])[1] || 0;
const KEYS = ['lyr', 'ly2', 'ly3', 'ly4', 'ly5', 'ly6'];
/** Verse i of the text under the notes that carry the first verse. Changes sc; answers { ok, have, need } */
export function under(sc, i) {
  const l = split(sc.verses), t = l[i]; if (!t) return { ok: false };
  const S = syl(t), all = sc.parts.flatMap((p) => p.staves).flatMap((s) => VKEY.map((k) => s[k] || [])), full = all.map((ev) => ev.filter((e) => !e.rest && e.lyr)).filter((N) => N.length), need = full.length ? Math.max(...full.map((N) => N.length)) : 0;
  if (!need) return { ok: false, have: S.length, need: 0 };
  // every voice that sings the words of the first verse gets the new one, too; short ones (a few words thrown in) do not
  const lines = full.filter((N) => N.length >= S.length); if (!lines.length) return { ok: false, have: S.length, need };
  const free = KEYS.find((k) => lines.every((N) => N.every((e) => !e[k]))); if (!free) return { ok: false, full: true };
  const n = no(t), was = lines[0], a = Math.min(...lines.map((N) => N.length)); if (!lines[0].some((e, q) => q < 1 && label(e, 'lyr')) && n && !KEYS.some((k) => was[0][k] && k !== 'lyr')) lines.forEach((N) => { N[0].lyr = '1.\u00a0' + N[0].lyr; });
  lines.forEach((N) => S.forEach((s, q) => { N[q][free] = (q === 0 && n ? n + '.\u00a0' : '') + s; }));
  // verses in the order of their numbers
  const used = KEYS.filter((k) => lines[0][0][k]), num = used.map((k) => label(lines[0][0], k));
  if (num.every(Boolean)) { const ord = used.map((k, q) => [num[q], k]).sort((x, y) => x[0] - y[0]).map((q) => q[1]); if (ord.some((k, q) => k !== used[q])) all.forEach((ev) => ev.forEach((e) => { const c = ord.map((k) => e[k]); used.forEach((k, q) => { if (c[q]) e[k] = c[q]; else delete e[k]; }); })); }
  l.splice(i, 1); if (l.length) sc.verses = l.join('\n\n'); else delete sc.verses;
  return { ok: true, have: S.length, need: a };
}

/** the verses as lines for a page: [{ x, y, t }] in columns, measured in letter sizes; null if there are none */
export function columns(text, width) {
  const l = split(text); if (!l.length) return null; const B = l.map((s) => s.split('\n').flatMap((q) => { const o = []; let c = ''; for (const w of q.split(/\s+/)) { if (c && (c.length + w.length) * 0.48 > width) { o.push(c); c = '   ' + w; } else c += (c ? ' ' : '') + w; } o.push(c); return o; }));
  const need = Math.max(...B.flat().map((q) => q.length)) * 0.5 + 3, cols = Math.max(1, Math.min(B.length, 3, Math.floor(width / need))), H = B.reduce((a, b) => a + b.length + 1, 0) / cols, out = [];
  let c = 0, y = 0, max = 0; const w = Math.min(width / cols, need + 2), x0 = (width - w * cols) / 2; for (const b of B) { if (c < cols - 1 && y && y + b.length / 2 > H) { c++; y = 0; } b.forEach((t, i) => out.push({ x: x0 + c * w, y: y + i, t })); y += b.length + 1; max = Math.max(max, y - 1); }
  return { lines: out, rows: max };
}
