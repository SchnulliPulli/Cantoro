// Verses that are printed as running text under the notes, mostly photographed out of a book.

/** Text of a page that bulges, pulled straight: how far the lines rise or fall from one narrow column to the next is measured
 *  by laying the rows of ink of both over each other. h: height of the letters. → { gray, w, h, x0, y0 } or null */
export function flatten(full, x0, y0, x1, y1, h) {
  x0 = Math.max(0, Math.floor(x0)); x1 = Math.min(full.w, Math.ceil(x1)); y0 = Math.max(0, Math.floor(y0)); y1 = Math.min(full.h, Math.ceil(y1));
  const w = x1 - x0, H = y1 - y0, c = Math.max(6, Math.round(h * 1.8)), n = Math.floor(w / c), pad = Math.round(h * 5), A = Math.max(0, y0 - pad), B = Math.min(full.h, y1 + pad), R = B - A; if (n < 5 || H < h * 2) return null;
  const P = [], sm = Math.max(1, Math.round(h * 0.12)), wide = Math.round(h * 1.6);
  for (let i = 0; i < n; i++) {
    const p = new Float32Array(R), X = x0 + i * c;
    for (let y = 0; y < R; y++) { let m = 0, t = 0; for (let x = X; x < X + c; x += 2) { const v = full.gray[(A + y) * full.w + x]; m = Math.max(m, v); t += v; } p[y] = m - t / Math.ceil(c / 2); }
    const S = new Float32Array(R + 1); for (let y = 0; y < R; y++) S[y + 1] = S[y] + p[y];
    const mean = (y, r) => { const a = Math.max(0, y - r), b = Math.min(R, y + r + 1); return (S[b] - S[a]) / (b - a); }; P.push(p.map((_, y) => mean(y, sm) - mean(y, wide)));
  }
  const step = Math.max(4, Math.round(h * 2)), G = Math.ceil(R / step) + 1, reach = Math.round(h * 0.6), half = Math.round(h * 3), D = [];
  for (let i = 0; i + 1 < n; i++) {
    const a = P[i], b = P[i + 1], d = new Float32Array(G).fill(NaN);
    for (let g = 0; g < G; g++) {
      const m = g * step, lo = Math.max(reach, m - half), hi = Math.min(R - reach, m + half); if (hi - lo < h * 3) continue;
      let best = 0, at = NaN, aa = 0; for (let y = lo; y < hi; y++) aa += a[y] * a[y];
      for (let s = -reach; s <= reach; s++) { let ab = 0, bb = 0; for (let y = lo; y < hi; y++) { ab += a[y] * b[y + s]; bb += b[y + s] * b[y + s]; } const q = (ab / Math.sqrt(aa * bb + 1)) * (1 - Math.abs(s) / reach / 12); if (q > best) { best = q; at = s; } }
      if (best > 0.45 && aa / (hi - lo) > 9) d[g] = at;
    }
    D.push(d);
  }
  // the page bends evenly: the middle values of the neighbours to all sides
  const E = D.map((_, i) => {
    const e = new Float32Array(G);
    for (let g = 0; g < G; g++) {
      let v = []; for (let r = 1; r < 6 && v.length < 6; r++) { v = []; for (let j = Math.max(0, i - r); j <= Math.min(D.length - 1, i + r); j++) for (let q = Math.max(0, g - r); q <= Math.min(G - 1, g + r); q++) if (D[j][q] === D[j][q]) v.push(D[j][q]); }
      v.sort((p, q) => p - q); const k = v.length >> 2, m = v.slice(k, v.length - k); e[g] = m.length ? m.reduce((p, q) => p + q, 0) / m.length : 0;
    }
    return e;
  });
  const off = (i, y) => { const g = Math.max(0, Math.min(G - 1.001, y / step)), j = Math.floor(g), f = g - j; return E[i][j] * (1 - f) + E[i][j + 1] * f; }, mid = n >> 1, M = Array.from({ length: n }, () => new Float32Array(H));
  for (let y = 0; y < H; y++) {
    let v = y + y0 - A; M[mid][y] = v; for (let i = mid; i + 1 < n; i++) { v += off(i, v); M[i + 1][y] = v; }
    v = y + y0 - A; for (let i = mid; i > 0; i--) { v -= off(i - 1, v); M[i - 1][y] = v; }
  }
  const out = new Uint8ClampedArray(w * H);
  for (let x = 0; x < w; x++) {
    const p = Math.max(0, Math.min(n - 1.001, x / c - 0.5)), i = Math.floor(p), f = p - i;
    for (let y = 0; y < H; y++) { const Y = Math.max(0, Math.min(full.h - 1.001, A + M[i][y] * (1 - f) + M[i + 1][y] * f)), j = Math.floor(Y), t = Y - j; out[y * w + x] = full.gray[j * full.w + x + x0] * (1 - t) + full.gray[(j + 1) * full.w + x + x0] * t; }
  }
  return { gray: out, w, h: H, x0, y0 };
}

/** what a publisher prints below the notes is no verse */
export const IMPRINT = /©|copyright|all righ[a-z]+ res|\bmusic publishing|universal[a-z ]{0,12} music|\bmusikverlag|verlag\b|\berscheint in|herausgegeben von|\bwww\s?\.|\bisbn|genehmigung (?:des|der|von)|alle rechte vorb/i;
const plain = (t) => t.toLowerCase().replace(/[^\p{L}]/gu, '');
/** do two texts begin alike? For titles that are the first words of the song */
export function alike(a, b) {
  a = plain(a); b = plain(b); const n = Math.min(a.length, b.length, 24); if (n < 9) return false; a = a.slice(0, n); b = b.slice(0, n); let p = [...Array(n + 1).keys()];
  for (let i = 1; i <= n; i++) { const q = [i]; for (let j = 1; j <= n; j++) q[j] = Math.min(q[j - 1] + 1, p[j] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; }
  return p[n] <= n * 0.3;
}
/** where the songs of a page begin: the line above a system is the same as its first words. [{ sys, title }]; line(i): sung words, above(i): lines of print */
export function songsOf(n, line, above) {
  const out = []; for (let i = 0; i < n; i++) { const t = line(i); if (plain(t).length < 9) continue; const l = above(i).find((q) => plain(q.t).length > 8 && alike(q.t, t)); if (l) out.push({ sys: i, title: l.t.trim() }); }
  return out;
}
/** "Text: … 1630; …" under a song, also "Text: … Melodie: … Satz A: …" in one line. null: another line */
export function credit(t) {
  if (!/^(text|worte|melodie|weise|musik|satz)\b/i.test(t)) return null; const o = {}, sets = [];
  for (const q of t.replace(/([.,;/]\.?\s*)(?=(?:text|worte|melodie|weise|musik|satz)(?:\s+(?:und\s+\p{L}+|[A-Z\d]))?\s*[:;]:?)/giu, '$1\0').split('\0')) {
    const m = /^(text|worte|melodie|weise|musik|satz)( und (melodie|weise|satz|musik))?(?: ([A-Z\d]))?\s*[:;]:?\s*(.{4,})$/i.exec(q.trim()); if (!m) continue;
    const s = m[5].split(/;|\s*©/)[0].replace(/[\s.,/]+$/, '').replace(/(\b\p{Lu})$/u, '$1.').trim(), k = m[1] + (m[3] || ''); if (!s) continue; if (/text|worte/i.test(k)) o.lyricist = o.lyricist || s; if (/melodie|weise|musik/i.test(k) && !/\bNr\b/.test(s)) o.composer = o.composer || s; if (/satz/i.test(k)) sets.push(s + (m[4] ? ` (${m[4]})` : ''));
  }
  if (sets.length) o.arranger = sets.join(', '); return Object.keys(o).length ? o : /^(text|worte|melodie|weise|musik|satz)( und \S+)?\s*:/i.test(t) ? {} : null;
}
/** lines of print → a verse with one line for each line of the poem. Hymnals divide them by strokes */
export const strokes = (t) => (t.match(/\s\/|\/\s/g) || []).length;
export function verse(T) {
  const run = T.join('\n').replace(/(\p{L})-\n(\p{Ll})/gu, '$1$2').replace(/\n/g, ' ');
  return run.replace(/([,;])[;!'’`1I]+(?=\s|$)/g, '$1').replace(/(\p{Ll})\.(?=\p{Ll}{2})/gu, '$1 ').split(/\s*\/\s*/).map((q) => q.replace(/^[^\p{L}»«„"'’(]+/u, '').trim()).filter(Boolean).join('\n').replace(/([.!?»«“”])\s+\S{1,2}$/, '$1').replace(/\s+\d{1,2}$/, '');
}
const mid = (l) => { const s = [...l].sort((a, b) => a - b); return s[s.length >> 1]; };
/** Verses as running text are read once more, line by line over the full width of the column: this way no word gets lost.
 *  F: the straight picture, L: lines read before ({ w: words, x0, x1 }), px: page → picture, h: height of the letters there,
 *  read(x0, y0, x1, y1): words of one line in the picture. → [{ no, T: lines, y0, y1 }], one for each verse, or null */
export async function paragraphs(L, h, px, read) {
  if (L.reduce((n, l) => n + strokes(l.t), 0) < 3) return null;
  const at = L.map((l) => { const g = l.w.filter((q) => q.c > 55 && /\p{L}{2}/u.test(q.t)).map((q) => ({ x0: px(q.x0, 0), x1: px(q.x1, 0), y: (px(q.y0, 1) + px(q.y1, 1)) / 2 })); return g.length ? { x0: g[0].x0, x1: g[g.length - 1].x1, y: mid(g.map((q) => q.y)), n: g.length } : null; }).filter(Boolean).sort((a, b) => a.y - b.y);
  // the edges of the column: the line, perhaps a leaning one, at which most rows begin and end; numbers in the margin stand outside
  const edge = (key, d) => { let b = { n: 0 }; for (let m = -12; m <= 12; m++) for (const p of at) { const c = p[key] - (m / 100) * p.y, n = at.filter((q) => { const e = (q[key] - c - (m / 100) * q.y) * d; return e > -h * 0.25 && e < h * 0.8; }).length - Math.abs(m) * 0.02; if (n > b.n + 0.01) b = { n, c, m: m / 100 }; } return (y) => b.c + b.m * y; };
  const xa = edge('x0', 1), xb = edge('x1', -1), Y = [];
  for (const l of at) { const o = Y[Y.length - 1]; if (o && l.y - o.y < h * 0.7) { if (l.n > o.n) { o.y = l.y; o.n = l.n; } } else Y.push({ y: l.y, n: l.n }); }
  if (Y.length < 2) return null; const pitch = mid(Y.slice(1).map((l, i) => l.y - Y[i].y));
  const R = await Promise.all(Y.map(async (l) => {
    const w = (await read(xa(l.y) - h * 0.7, l.y - pitch * 0.62, xb(l.y) + h * 0.7, l.y + pitch * 0.62)).filter((q) => q.t.trim()).sort((a, b) => a.x0 - b.x0); while (w.length && !/[\p{L}\d]/u.test(w[0].t) && w[0].t !== '/') w.shift();
    return { y: l.y, x1: w.length ? px(w[w.length - 1].x1, 0) : 0, t: tidy(w.map((q) => q.t).join(' ')) };
  }));
  const out = []; let last = null;
  for (const r of R) {
    if (!/\p{L}{2}/u.test(r.t)) continue;
    const end = !last || (!/[-/]$/.test(last.t) && (r.y - last.y > pitch * 1.18 || (last.x1 < xb(last.y) - (xb(last.y) - xa(last.y)) * 0.12 && /[.!?][»«"“”’']*$/.test(last.t))) && /^[^\p{L}]*\p{Lu}/u.test(r.t)), num = /^(\d{1,2})[.)]?\s+(?=\p{Lu})/u.exec(r.t);
    if (end || (num && !/\/$/.test(last.t))) out.push({ no: num ? +num[1] : 0, T: [], y0: r.y - pitch / 2 }); out[out.length - 1].T.push(num ? r.t.slice(num[0].length) : r.t); out[out.length - 1].y1 = r.y + pitch / 2; last = r;
  }
  return out.map((p) => ({ ...p, T: p.T })).filter((p) => strokes(p.T.join(' ')) > 0 || p.no);
}
/** small things a reader of print gets wrong at the strokes between the lines */
const tidy = (t) => t.replace(/ı/g, 'i').replace(/\s[|)I]\s/g, ' / ').replace(/\s\/(?=[\p{L}.»„])\.?\s*/gu, ' / ').replace(/\/-|\/_/g, '/ ').replace(/(^|\s)[—–]+(?=\p{L})/gu, '$1').replace(/([,.;:!?])[!'’`]*\s*[\dlI!'’`]\s+(?=\p{L})/gu, '$1 / ').replace(/([,;])[!'’`]+(?=\s)/g, '$1').replace(/([,;:.!?])\s*(?:['’`]|[JlI]\s*[-’'.])\s*(?=\p{L})/gu, '$1 / ').replace(/\s0(?=\s)/g, ' O').replace(/[|\\{}\[\]<>=*@#+~_^]/g, '').replace(/\(?Strophe \d+ folgt.*$/i, '').replace(/\s+([,.;:!?])/g, '$1').replace(/\s{2,}/g, ' ').trim();

/** the songs on the pages of a scan, in their order: [{ title, from: [page, system] }]. What stands before the first title goes on from an earlier page */
export function songsIn(results) {
  const out = []; let seen = false;
  results.forEach((r, p) => { const s = (r.text && r.text.songs) || []; (r.systems || []).forEach((_, i) => { const g = s.find((q) => q.sys === i); if (g) out.push({ title: g.title, from: [p, i] }); else if (!seen) out.push({ title: '', from: [p, i] }); seen = true; }); });
  return out;
}
/** only song i of these pages, with its own verses and names */
export function pick(results, i) {
  const S = songsIn(results), a = S[i], b = S[i + 1]; if (!a) return results; const no = (p, s) => p * 1000 + s, A = no(...a.from), B = b ? no(...b.from) : 1e9, inside = (p, s) => { const n = no(p, s); return n >= A && n < B; };
  const last = []; let l = -1; results.forEach((r, p) => { last[p] = l; if (r.systems.length) l = no(p, r.systems.length - 1); }); const mine = (p, after) => (after >= 0 ? inside(p, after) : last[p] >= A && last[p] < B); let first = true;
  return results.map((r, p) => {
    const systems = r.systems.filter((_, s) => inside(p, s)), t = r.text, ry = r.rhythm ? { rhythm: r.rhythm.filter((q) => inside(p, q.sys)).map((q) => ({ ...q, sys: systems.indexOf(r.systems[q.sys]) })) } : {}; if (!t) return { ...r, systems, ...ry }; const at = r.systems.map((_, s) => s).filter((s) => inside(p, s)), st = new Set(systems.flatMap((s) => s.staves));
    const y = (s, up) => { const q = r.systems[s] && r.staves[r.systems[s].staves[up ? 0 : r.systems[s].staves.length - 1]]; return q ? (up ? Math.min(...q.pts.map((o) => o.t)) : Math.max(...q.pts.map((o) => o.b))) : null; }, y0 = at.length && at[0] ? y(at[0] - 1) : -1e9, y1 = at.length && at[at.length - 1] + 1 < r.systems.length ? y(at[at.length - 1] + 1, true) : 1e9;
    const shift = (l) => (l || []).filter((q) => at.includes(q.sys)).map((q) => ({ ...q, sys: at.indexOf(q.sys) }));
    const text = { ...t, lyr: (t.lyr || []).filter((q) => st.has(q.staff)), marks: (t.marks || []).filter((q) => q.y == null || (q.y > y0 && q.y < y1)), stanzas: (t.stanzas || []).filter((q) => (q.after == null ? at.length : mine(p, q.after))), credits: (t.credits || []).filter((q) => mine(p, q.after)), nums: shift(t.nums), reh: shift(t.reh), ...(t.nav ? { nav: shift(t.nav) } : {}) };
    if (first && at.length) { first = false; if (a.title && at[0]) { text.title = a.title; for (const k of ['subtitle', 'composer', 'lyricist', 'names', 'tempoText', 'bpm']) delete text[k]; } } return { ...r, systems, ...ry, text };
  });
}
/** a stroke between two lines was not seen: a verse with fewer lines than the others is divided at a comma, where the others end a line. count(t): syllables */
export function even(T, count) {
  const L = T.map((t) => t.split('\n')), cnt = {}; L.forEach((l) => { cnt[l.length] = (cnt[l.length] || 0) + 1; }); const n = +Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a] || b - a)[0]; if (T.length < 2 || n < 3) return T;
  const like = L.filter((l) => l.length === n), ref = Array.from({ length: n }, (_, i) => mid(like.map((l) => count(l[i]))));
  return L.map((l) => {
    l = [...l]; while (l.length < n) {
      const c = l.map(count); let best = null; for (let i = 0; i < l.length; i++) if (c[i] > ref[i] * 1.4) { const re = /[,;:.!?]\s+(?=\p{L})/gu; let m; while ((m = re.exec(l[i]))) { const a = l[i].slice(0, m.index + 1), d = Math.abs(count(a) - ref[i]); if (!best || d < best.d - 0.01) best = { i, d, a, b: l[i].slice(m.index + m[0].length) }; } if (best) break; }
      if (!best || best.d > 2) break; l.splice(best.i, 1, best.a, best.b);
    }
    return l.join('\n');
  });
}
/** the number between two verses was not seen: one is twice as long as the others. It is divided where a sentence ends */
export function apart(list) {
  const P = list.filter((q) => q.poem), len = (q) => q.t.split('\n').length, m = Math.min(...P.map(len)); if (P.length < 2 || m < 4) return list;
  return list.flatMap((q) => {
    const l = q.t.split('\n'); if (!q.poem || l.length < m * 1.7 || l.length > m * 2.4) return [q]; let best = null;
    for (let i = m - 2; i <= m + 1 && i < l.length; i++) { const x = /^(.*[.!?][»“”"’']?)\s+(?:[^\p{L}]*\p{L}{1,2}\s*[-–—]\s*)?(\p{Lu}.*)$/u.exec(l[i]), d = Math.abs(i - m + 1); if (x && (!best || d < best.d)) best = { d, a: [...l.slice(0, i), x[1]], b: [x[2], ...l.slice(i + 1)] }; else if (/[.!?][»“”"’']?$/.test(l[i]) && l[i + 1] && (!best || d < best.d)) best = { d, a: l.slice(0, i + 1), b: l.slice(i + 1) }; }
    return best && best.a.length > 2 && best.b.length > 2 ? [{ ...q, t: best.a.join('\n') }, { ...q, no: 0, t: best.b.join('\n') }] : [q];
  });
}
/** what a dark margin leaves at the end of the last line: letters and digits mixed, capitals within a word */
export const tail = (t) => { const l = t.split('\n'), w = l[l.length - 1].split(' '), i = w.findIndex((q) => /\p{L}\d|\d\p{L}|\p{Lu}[.,]?\p{Lu}{2}/u.test(q)); if (i > 1) { l[l.length - 1] = w.slice(0, i).join(' '); return l.join('\n'); } return t; };
/** verses of all pages with their numbers; under: how many stand under the notes. Those without a readable number are counted on */
export function numbered(list, under) {
  const out = []; let n = Math.max(1, under); for (const q of apart(list).map((x) => (x.poem ? { ...x, t: tail(x.t) } : x))) {
    const o = q.no && out.find((p) => p.no === q.no); if (o && !q.poem && !o.t.includes(q.t)) { o.t += '\n' + q.t; continue; } if (o && !q.poem) continue;
    const no = q.poem ? (q.no > n && q.no < n + 4 ? q.no : n + 1) : q.no || 0; if (q.poem) n = no; out.push({ no, t: q.t }); }
  return out;
}
/** the song that is shown without asking: the first one whose beginning is on the pages; -1: everything belongs together */
export function mainSong(results) {
  const S = songsIn(results), i = S.findIndex((q) => q.title); return i >= 0 && (S.length > 1 || results.some((r) => ((r.text && r.text.stanzas) || []).some((q) => q.after < 0))) ? i : -1;
}
