// Song texts with chords: ChordPro files and plain texts with the chords above the words. Read, transposed and drawn as pages
// for the view "Singen & Aufführen".
const CH = /^\(?([A-H])([#b♯♭]?)((?:m|M|maj|min|dim|aug|sus|add|°|ø|\+|-|\d|[#b]\d|\(|\)|j|Δ)*)(?:\/([A-H])([#b♯♭]?))?\)?[*:]?$/;
export const isChord = (s) => CH.test(s) || /^(N\.?C\.?|%|\||\|\||\|:|:\|)$/.test(s);
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, H: 11, B: 11 }, SH = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], FL = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const pcOf = (l, a, de) => (PC[l] + (de && l === 'B' && !a ? -1 : 0) + (/[#♯]/.test(a) ? 1 : /[b♭]/.test(a) ? -1 : 0) + 12) % 12;

/** one chord moved by n semitones. o = { de: H and B as in German, flat: prefer flats } */
export function shift(ch, n, o = {}) {
  const m = CH.exec(ch); if (!m || !n) return ch; const nm = (l, a) => { const s = (o.flat ? FL : SH)[(pcOf(l, a, o.de) + n + 120) % 12]; return o.de ? (s === 'B' ? 'H' : s === 'Bb' ? 'B' : s) : s; };
  return (ch[0] === '(' ? '(' : '') + nm(m[1], m[2]) + m[3] + (m[4] ? '/' + nm(m[4], m[5]) : '') + (/[*:]$/.test(ch) ? ch.slice(-1) : '');
}
const FLAT = new Set([5, 10, 3, 8, 1]); // major keys written with flats

/** text → { title, sub, meta: { key, capo, tempo, time }, lines: [{ t: 'line', seg: [[chord, words]], part } | { t: 'head'|'note'|'mono'|'gap'|'page', s, part }], chords: [] } */
export function parse(text) {
  const S = { title: '', sub: '', meta: {}, lines: [], chords: [] }, L = String(text).replace(/^\ufeff/, '').replace(/\r\n?/g, '\n').split('\n'), pro = /\{\s*[a-z_]+\s*(:|\})/i.test(text) || /\[[A-H][#b]?[^\]\s]{0,8}\]/.test(text); let part = '', mono = false, first = null;
  const add = (x) => { if (part) x.part = part; S.lines.push(x); return x; };
  const start = (k, s) => { part = k; if (s) add({ t: 'head', s }); if (k === 'chorus' && first == null) first = S.lines.length; };
  for (let i = 0; i < L.length; i++) {
    const l = L[i].replace(/\t/g, '    '), d = pro && /^\s*\{\s*([a-z_]+)\s*(?::\s*(.*?))?\s*\}\s*$/i.exec(l);
    if (pro && /^\s*#/.test(l)) continue;
    if (d) {
      const k = d[1].toLowerCase(), v = d[2] || '';
      if (/^(title|t)$/.test(k)) S.title = v; else if (/^(subtitle|st|su|artist|composer|lyricist)$/.test(k)) S.sub = [S.sub, v].filter(Boolean).join(' · '); else if (/^(key|capo|tempo|time)$/.test(k)) S.meta[k] = v; else if (k === 'meta') { const m = /^(\w+)\s+(.*)$/.exec(v); if (m && /^(key|capo|tempo|time)$/.test(m[1])) S.meta[m[1]] = m[2]; }
      else if (/^(comment|c|ci|cb|comment_italic|comment_box|highlight)$/.test(k)) add({ t: 'note', s: v }); else if (/^(new_page|np|new_physical_page|npp)$/.test(k)) add({ t: 'page' });
      else if (/^(start_of_chorus|soc)$/.test(k)) start('chorus', v || 'Refrain'); else if (/^(start_of_verse|sov)$/.test(k)) start('verse', v); else if (/^(start_of_bridge|sob)$/.test(k)) start('bridge', v || 'Bridge'); else if (/^(start_of_tab|sot|start_of_grid|sog)$/.test(k)) { start('tab', v); mono = true; }
      else if (/^(end_of_\w+|eo[cvbtg])$/.test(k)) { if (part === 'chorus') S.chorus = S.lines.slice(first); part = ''; mono = false; first = null; }
      else if (k === 'chorus') { if (S.chorus && S.chorus.length) S.lines.push({ t: 'head', s: v || 'Refrain', part: 'chorus' }, ...S.chorus.map((x) => ({ ...x }))); else add({ t: 'note', s: v || 'Refrain' }); }
      continue;
    }
    if (mono) { add({ t: 'mono', s: l }); continue; }
    if (!l.trim()) { if (S.lines.length && S.lines[S.lines.length - 1].t !== 'gap') add({ t: 'gap' }); continue; }
    if (pro) { const seg = []; let c = '', at = 0; for (const m of l.matchAll(/\[([^\]]*)\]/g)) { const w = l.slice(at, m.index); if (w || c) seg.push([c, w]); c = m[1].trim(); at = m.index + m[0].length; } const w = l.slice(at); if (w || c) seg.push([c, w]); add({ t: 'line', seg }); continue; }
    // plain: a line of chords belongs to the words under it
    const W = l.trim().split(/\s+/), hd = /^\s*[\[(]?((?:strophe|vers(?:e)?|refrain|chorus|bridge|intro|outro|coda|zwischenspiel|solo)[^\])]{0,14})[\])]?:?\s*$/i.exec(l);
    if (hd) { part = /refrain|chorus/i.test(hd[1]) ? 'chorus' : ''; add({ t: 'head', s: hd[1] }); continue; }
    if (W.every(isChord) && W.some((x) => CH.test(x))) {
      const nx = (L[i + 1] || '').replace(/\t/g, '    '), words = nx.trim() && !nx.trim().split(/\s+/).every(isChord) ? nx : ''; if (words) i++; const at = [...l.matchAll(/\S+/g)].map((m) => [m.index, m[0]]), seg = []; if (at[0][0] > 0) seg.push(['', words.slice(0, at[0][0])]);
      at.forEach(([p, c], k) => { const e = k + 1 < at.length ? at[k + 1][0] : Infinity; seg.push([c, words.slice(p, e === Infinity ? undefined : e)]); }); add({ t: 'line', seg }); continue;
    }
    if (!S.title && !S.lines.length && l.trim().length < 60 && !(L[i + 1] || '').trim()) { S.title = l.trim(); continue; }
    add({ t: 'line', seg: [['', l]] });
  }
  while (S.lines.length && S.lines[S.lines.length - 1].t === 'gap') S.lines.pop();
  S.chords = [...new Set(S.lines.flatMap((x) => (x.seg || []).map((q) => q[0])).filter((c) => CH.test(c)))]; S.de = S.chords.some((c) => /^\(?H|\/H/.test(c)) || (/^H/.test(S.meta.key || '')); return S;
}

/** the pages: [{ ratio, img: canvas }]. o = { tr, size, screen: [w, h] | null, plain: without chords } */
export async function songPages(text, o = {}) {
  const S = parse(text), R = o.screen ? Math.max(0.42, Math.min(2.2, o.screen[0] / o.screen[1])) : 0.7071, W = R > 1.15 ? 2000 : 1500, H = Math.round(W / R), wide = R > 1.15 && S.lines.length > 16, cols = wide ? 2 : 1, M = Math.round(W * (o.screen ? 0.035 : 0.08));
  const small = o.screen && o.screen[0] < 600, f = Math.round((small ? 74 : wide ? 38 : 40) * (o.size || 1)), CW = (W - 2 * M - (cols - 1) * M) / cols, F = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', font = { words: `${f}px ${F}`, chord: `700 ${Math.round(f * 0.92)}px ${F}`, head: `700 ${Math.round(f * 0.82)}px ${F}`, note: `italic ${Math.round(f * 0.85)}px ${F}`, mono: `${Math.round(f * 0.72)}px ui-monospace, Menlo, Consolas, monospace` };
  const key = CH.exec(S.meta.key || S.chords[0] || 'C'), minor = key && /^m(?!aj)/.test(key[3] || ''), to = key ? (pcOf(key[1], key[2], S.de) + (o.tr || 0) + (minor ? 3 : 0) + 120) % 12 : 0, so = { de: S.de, flat: FLAT.has(to) }, tr = (c) => shift(c, o.tr || 0, so);
  const src = []; let cv, g, col, y, top = M;
  const page = () => { cv = document.createElement('canvas'); cv.width = W; cv.height = H; g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.textBaseline = 'alphabetic'; src.push({ ratio: W / H, img: cv }); col = 0; y = top = M; };
  const X = () => M + col * (CW + M), room = (h) => { if (y + h <= H - M) return; if (col + 1 < cols) { col++; y = top; } else page(); };
  const width = (s, k) => { g.font = font[k]; return g.measureText(s).width; }, put = (s, x, yy, k, c = '#111') => { g.font = font[k]; g.fillStyle = c; g.fillText(s, x, yy); };
  page();
  if (S.title || S.sub) {
    g.textAlign = 'center'; let tf = f * 1.5; for (; tf > f; tf *= 0.93) { g.font = `700 ${Math.round(tf)}px ${F}`; if (g.measureText(S.title).width < W - 2 * M) break; } g.fillStyle = '#111'; y += tf; g.fillText(S.title, W / 2, y);
    if (S.sub) { g.font = `${Math.round(f * 0.75)}px ${F}`; g.fillStyle = '#555'; y += f * 1.1; g.fillText(S.sub, W / 2, y, W - 2 * M); } g.textAlign = 'left';
    const info = [key && S.meta.key ? 'Tonart ' + tr(S.meta.key) : '', +S.meta.capo ? 'Kapo ' + S.meta.capo : '', S.meta.time || '', S.meta.tempo ? '♩ = ' + S.meta.tempo : ''].filter(Boolean).join('   '); if (info) { y += f * 1.1; put(info, M, y, 'note', '#555'); } y += f * 0.9; top = y;
  }
  const bar = (h) => { g.fillStyle = '#6d5efc'; g.fillRect(X() - f * 0.42, y, Math.max(3, f * 0.09), h); };
  for (const l of S.lines) {
    const ind = l.part === 'chorus' ? f * 0.35 : 0, side = (h) => { if (ind) bar(h); };
    if (l.t === 'page') { page(); continue; } if (l.t === 'gap') { y += f * 0.75; continue; }
    if (l.t !== 'line') { const k = l.t, h = f * (k === 'mono' ? 0.95 : 1.4), ws = k === 'mono' ? [l.s] : l.s.split(' '); let s = ''; for (const w of [...ws, null]) { if (w != null && (!s || width(s + ' ' + w, k) < CW - ind)) { s = s ? s + ' ' + w : w; continue; } room(h * (k === 'head' ? 3 : 1)); side(h); put(s, X() + ind, y + h * 0.75, k, k === 'head' ? '#4a3fd0' : k === 'note' ? '#555' : '#111'); y += h; s = w || ''; } continue; }
    // words with their chords, cut into pieces that may go to the next row
    const parts = []; for (const [c, w] of l.seg) { const ws = w.match(/\s*\S+\s*|\s+/g) || ['']; ws.forEach((x, i) => parts.push([i ? '' : c, x, i > 0 || /^\s/.test(x) || !parts.length || /\s$/.test(parts[parts.length - 1][1])])); }
    const has = !o.plain && l.seg.some((q) => q[0]), h = f * (has ? 2.3 : 1.35), only = l.seg.every((q) => !q[1].trim()), hh = only && has ? f * 1.4 : h; if (o.plain && only) continue; let row = [], x = 0; const flush = () => { if (!row.length) return; room(hh); side(hh); for (const [c, w, at] of row) { if (c && has) put(tr(c), X() + ind + at, y + f * 0.95, 'chord', '#c1121f'); if (!only) put(w, X() + ind + at, y + hh - f * 0.35, 'words'); } y += hh; row = []; x = 0; };
    for (const [c, w, brk] of parts) { const cw = c && has ? width(tr(c) + ' ', 'chord') : 0, ww = width(w, 'words'), need = Math.max(cw, only ? cw + f * 0.4 : ww); if (x && brk && x + Math.max(cw, width(w.trimEnd(), 'words')) > CW - ind) flush(); row.push([c, x ? w : w.trimStart(), x]); x += x || !/^\s/.test(w) ? need : Math.max(cw, width(w.trimStart(), 'words')); }
    flush();
  }
  return { src, song: S };
}
