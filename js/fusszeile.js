// What stands below the notes: foot line, page number, copyright notice, footnotes and the small sign of the app on
// recognised sheets. The same for paper (js/export.js) and, as a short block at the end, for the sheets on the screen.
export const FOOT = { mark: true }; // the sign can be switched off in the settings
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', VK = ['ev', 'v2', 'v3', 'v4'], esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const supNo = (n) => String(n).replace(/\d/g, (d) => SUP[d]);
export const isRead = (sc) => !!(sc && (sc.omr || sc.scan)); // read from a picture or PDF
/** footnotes in the order of the bars, from top to bottom: [{ e, m, gi, n, t }]; at(e list, gi) gives the bar of every event. The same text gets the same number */
export function footNotes(sc, L) {
  const out = []; if (!L) return out;
  sc.parts.flatMap((p) => p.staves).forEach((s, gi) => VK.forEach((k, vi) => { if (!s[k] || !s[k].some((e) => e.fn)) return; const P = L.pv[vi] && L.pv[vi][gi]; for (const q of P || []) if (q.e.fn) out.push({ e: q.e, t0: q.t, gi, m: Math.max(0, L.mStart.findLastIndex ? L.mStart.findLastIndex((t) => t < q.t + 0.5) : L.mStart.filter((t) => t < q.t + 0.5).length - 1), t: String(q.e.fn).trim() }); }));
  out.sort((a, b) => a.t0 - b.t0 || a.gi - b.gi); const no = new Map(); for (const f of out) { if (!no.has(f.t)) no.set(f.t, no.size + 1); f.n = no.get(f.t); } return out;
}
const uniq = (l) => [...new Map(l.map((f) => [f.n, f])).values()].sort((a, b) => a.n - b.n);
const wrap = (t, per) => String(t).split('\n').flatMap((z) => { const o = []; let l = ''; for (let w of z.split(/\s+/)) { while (w.length > per) { if (l) { o.push(l); l = ''; } o.push(w.slice(0, per)); w = w.slice(per); } if (l && l.length + 1 + w.length > per) { o.push(l); l = w; } else l = l ? l + ' ' + w : w; } if (l || !z) o.push(l); return o; });
const on = (at, i, n) => (at === 'first' ? i === 0 : at === 'last' ? i === n - 1 : at !== 'none');
const FS = 10.5, LH = 13.5; // px on a page 794 px wide
/** the lines above the lowest one, from top to bottom: [{ t, an, small }] */
export function lowLines(lay, { copy = '', notes = [], i = 0, n = 1, width = 700 }) {
  const per = Math.max(24, Math.floor(width / (FS * 0.47))), out = [];
  for (const f of uniq(notes)) wrap(f.t, per - 4).forEach((t, k) => out.push({ t: k ? t : `${supNo(f.n)} ${t}`, an: 'start', in: k ? 6 : 0 }));
  if (lay.note && on(lay.noteAt || 'last', i, n)) wrap(lay.note, per).forEach((t) => out.push({ t, an: 'start' }));
  if (copy && on(lay.copyAt || 'all', i, n)) wrap(copy, per).forEach((t) => out.push({ t, an: 'middle' }));
  if (lay.foot && lay.foot.length > per * 0.36) wrap(lay.foot, per).forEach((t) => out.push({ t, an: 'start' }));
  if (out.length && uniq(notes).length) out.unshift({ rule: true });
  return out;
}
/** millimetres the lines need below the notes; 0: only the lowest line */
export const lowRoom = (lines) => (lines.length ? 6 + (lines.reduce((a, l) => a + (l.rule ? 0.4 : 1), 0) + 1) * (LH / 3.78) : 0);
// the sign: like the imprint of a publisher, a small note and the name in spaced capitals, in the light grey of fine print. Every letter
// stands by itself, so that it looks the same on the screen, on paper and in a PDF. right end at x, on the line y, k: units per px
const CAP = { C: 0.667, A: 0.722, N: 0.722, T: 0.611, O: 0.722, R: 0.667 }, NAME = 'CANTORO', SG = 6.6, GAP = 1.35;
export const signWidth = [...NAME].reduce((a, c) => a + CAP[c] * SG + GAP, -GAP) + 8.4;
export function signSvg(x, y, k, fill = '#8c8c8c') {
  let q = x - signWidth * k; const n = q, o = [`<g transform="translate(${n.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(4)})"><path fill="${fill}" d="M3.5 -7.6h.55c.1 1.5 2.3 1.9 1.65 4.1c-.2 -1.2 -.9 -1.6 -1.65 -1.75v3.95c0 .85 -.95 1.55 -2 1.55c-.95 0 -1.6 -.45 -1.6 -1.15c0 -.85 .95 -1.55 2 -1.55c.4 0 .8 .08 1.05 .25z"/></g>`]; q += 8.4 * k;
  for (const c of NAME) { o.push(`<text x="${q.toFixed(2)}" y="${y.toFixed(1)}" font-size="${(SG * k).toFixed(2)}" font-family="'Times New Roman', Times, 'Liberation Serif', serif" fill="${fill}">${c}</text>`); q += (CAP[c] * SG + GAP) * k; }
  return o.join('');
}
const word = (x, y, t, an, fs, fill = '#333') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${an}" font-size="${fs.toFixed(2)}" font-family="'Times New Roman', Times, 'Liberation Serif', serif" fill="${fill}">${esc(t)}</text>`;
/** everything below the notes of page i as SVG. vb: [x, y, w, h], k: units per px, mx: margin in px */
export function lowSvg(lay, { vb, k, mx, i, n, copy, notes, sign }) {
  const m = Math.max(mx, 20), l = vb[0] + m * k, r = vb[0] + vb[2] - m * k, y0 = vb[1] + vb[3] - Math.max(10, Math.min(lay.my, 13) * 0.45 * 3.78) * k, W = (r - l) / k, L = lowLines(lay, { copy, notes, i, n, width: W }), c = vb[0] + vb[2] / 2, o = [];
  let y = y0 - L.reduce((a, q) => a + (q.rule ? 0.4 : 1), 0) * LH * k;
  for (const q of L) { if (q.rule) { o.push(`<path d="M${l.toFixed(1)} ${(y - 9 * k).toFixed(1)}h${(120 * k).toFixed(1)}" stroke="#555" stroke-width="${(0.7 * k).toFixed(2)}" fill="none"/>`); y += 0.4 * LH * k; continue; } o.push(word(q.an === 'middle' ? c : l + (q.in || 0) * k, y, q.t, q.an, FS * k)); y += LH * k; }
  const foot = lay.foot && !L.some((q) => !q.rule && q.t && lay.foot.startsWith(q.t)) ? lay.foot : ''; if (foot) o.push(word(l, y0, foot, 'start', FS * k));
  if (lay.pageNo && n > 1) o.push(word(c, y0, `– ${i + 1} –`, 'middle', FS * k));
  if (sign) o.push(signSvg(r, y0, k));
  return o.join('');
}
/** the same at the end of a sheet on the screen: footnotes, notice, sign */
export function lowBlock(el, sc, notes) {
  let d = el.querySelector(':scope > .sheet-low'); const lay = (sc && sc.layout) || {}, N = uniq(notes || []), copy = sc && lay.copyAt !== 'none' ? sc.copyright || '' : '', s = isRead(sc) && FOOT.mark;
  if (!N.length && !lay.note && !s && !(copy && (N.length || lay.copyAt))) { if (d) d.remove(); return; }
  if (!d) { d = document.createElement('div'); d.className = 'sheet-low'; } if (d !== el.lastElementChild) el.append(d);
  d.innerHTML = N.map((f) => `<p>${supNo(f.n)} ${esc(f.t)}</p>`).join('') + (lay.note ? `<p>${esc(lay.note)}</p>` : '') + (copy && lay.copyAt ? `<p class="c">${esc(copy)}</p>` : '') + (s ? `<p class="s"><svg width="${Math.ceil(signWidth) + 1}" height="11" viewBox="0 -9 ${Math.ceil(signWidth) + 1} 11" role="img" aria-label="Cantoro">${signSvg(signWidth, 0, 1)}</svg></p>` : '');
}
/** the same facts out of a MusicXML file, without reading the notes: { sc: { omr, copyright }, notes } */
export function lowRead(xml) {
  const un = (t) => t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, '&'), c = /<rights[^>]*>([^<]*)<\/rights>/.exec(xml), notes = [];
  if (xml.includes('<footnote')) { let n = 0; for (const m of xml.matchAll(/<words[^>]*>([⁰¹²³⁴-⁹]+)<\/words>|<footnote[^>]*>([^<]*)<\/footnote>/g)) { if (m[1]) n = +[...m[1]].map((d) => SUP.indexOf(d)).join(''); else if (n) { notes.push({ n, t: un(m[2]).trim() }); n = 0; } } }
  return { sc: { omr: /name="cantoro-read"/.test(xml), copyright: c ? un(c[1]).trim() : '' }, notes };
}
