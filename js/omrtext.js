// Text on a sheet of music: title, composer, lyricist, names of the voices, tempo words and "cresc." & co.
// Tesseract (vendor/tesseract, runs on the device) reads the words; where they stand says what they are.
const BASE = new URL('../vendor/tesseract/', import.meta.url).href;
let worker = null;
async function ocr() {
  if (!worker) worker = (async () => {
    const T = (await import('../vendor/tesseract/tesseract.esm.min.js')).default;
    return T.createWorker('deu', 1, { workerPath: BASE + 'worker.min.js', corePath: BASE + 'core.wasm.js', langPath: BASE.slice(0, -1), gzip: true, workerBlobURL: false, cacheMethod: 'none' });
  })().catch((e) => { worker = null; throw e; });
  return worker;
}
let idle = null;
const rest = () => { clearTimeout(idle); idle = setTimeout(async () => { const w = worker; worker = null; if (w) (await w).terminate(); }, 60000); };

// a piece of the page as a canvas: enlarged to a good letter size, paper white, staves wiped out if wanted
function cut(full, x0, y0, x1, y1, k, wipe = null) {
  x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(full.w, Math.ceil(x1)); y1 = Math.min(full.h, Math.ceil(y1));
  const w = x1 - x0, h = y1 - y0; if (w < 12 || h < 8) return null;
  // paper brightness per block of 32 pixels
  const B = 32, bw = Math.ceil(w / B), bh = Math.ceil(h / B), bg = new Float32Array(bw * bh);
  for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) { const v = []; for (let y = j * B; y < Math.min(h, j * B + B); y += 3) for (let x = i * B; x < Math.min(w, i * B + B); x += 3) v.push(full.gray[(y0 + y) * full.w + x0 + x]); v.sort((a, b) => a - b); bg[j * bw + i] = v[Math.floor(v.length * 0.8)] || 255; }
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }), D = g.createImageData(w, h), d = D.data;
  const dark = []; for (let i = 0; i < 4000; i++) { const x = (i * 7919) % w, y = (i * 104729) % h; dark.push(full.gray[(y0 + y) * full.w + x0 + x] / bg[Math.floor(y / B) * bw + Math.floor(x / B)]); } dark.sort((a, b) => a - b);
  const lo = Math.min(0.55, dark[40]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const gx = Math.max(0, Math.min(bw - 1.001, x / B - 0.5)), gy = Math.max(0, Math.min(bh - 1.001, y / B - 0.5)), i = Math.floor(gx), j = Math.floor(gy), fx = gx - i, fy = gy - j, i2 = Math.min(bw - 1, i + 1), j2 = Math.min(bh - 1, j + 1);
    const p = (bg[j * bw + i] * (1 - fx) + bg[j * bw + i2] * fx) * (1 - fy) + (bg[j2 * bw + i] * (1 - fx) + bg[j2 * bw + i2] * fx) * fy;
    const v = Math.max(0, Math.min(1, (full.gray[(y0 + y) * full.w + x0 + x] / p - lo) / (0.93 - lo))) * 255, q = (y * w + x) * 4;
    d[q] = d[q + 1] = d[q + 2] = v; d[q + 3] = 255;
  }
  g.putImageData(D, 0, 0);
  if (wipe) { g.fillStyle = '#fff'; wipe(g, x0, y0); }
  const o = document.createElement('canvas'), m = 20; o.width = Math.round(w * k) + 2 * m; o.height = Math.round(h * k) + 2 * m;
  const q = o.getContext('2d'); q.fillStyle = '#fff'; q.fillRect(0, 0, o.width, o.height); q.imageSmoothingQuality = 'high'; q.drawImage(c, m, m, w * k, h * k);
  o.back = (b) => ({ x0: (b.x0 - m) / k + x0, y0: (b.y0 - m) / k + y0, x1: (b.x1 - m) / k + x0, y1: (b.y1 - m) / k + y0 });
  return o;
}
export async function words(canvas, psm) {
  if (!canvas) return [];
  const w = await ocr();
  await w.setParameters({ tessedit_pageseg_mode: String(psm), user_defined_dpi: '300' });
  const r = await w.recognize(canvas, {}, { blocks: true, text: false });
  const out = [];
  (r.data.blocks || []).forEach((b, bi) => b.paragraphs.forEach((p) => p.lines.forEach((l, li) => l.words.forEach((q) => out.push({ t: q.text.trim(), c: q.confidence, ...canvas.back(q.bbox), line: bi * 100 + li, lh: (l.bbox.y1 - l.bbox.y0) })))));
  rest();
  return out.filter((q) => q.t);
}

const letters = (t) => (t.match(/\p{L}/gu) || []).length;
const TEMPO = /^(sehr|molto|poco|non|un|ziemlich|etwas|nicht|zu|grave|largo|larghetto|lento|adagio|andante|andantino|moderato|allegretto|allegro|vivace|vivo|presto|prestissimo|maestoso|langsam|schnell|rasch|mäßig|mässig|massig|bewegt|ruhig|feierlich|lebhaft|frisch|innig|zart|getragen|fließend|sostenuto|cantabile|con|moto|ma|assai|e|und|troppo|quasi|tempo|marcia|di|mit|swing|slow|fast|medium|ballad|sanft|leicht|kräftig|gehend|zügig|assai|giusto|comodo|espressivo|dolce)$/i;
const MAIN = /^(grave|largo|larghetto|lento|adagio|andante|andantino|moderato|allegretto|allegro|vivace|vivo|presto|prestissimo|maestoso|langsam|schnell|rasch|mäßig|mässig|bewegt|ruhig|feierlich|lebhaft|frisch|getragen|fließend|slow|swing|zügig|gehend)$/i;
const BPM = { grave: 44, largo: 50, larghetto: 62, lento: 54, adagio: 66, andante: 80, andantino: 84, moderato: 100, allegretto: 112, allegro: 132, vivace: 150, vivo: 150, presto: 176, prestissimo: 196, maestoso: 84, langsam: 60, schnell: 140, rasch: 132, mäßig: 96, mässig: 96, bewegt: 116, ruhig: 72, feierlich: 72, lebhaft: 132, frisch: 124, getragen: 66, fließend: 92, slow: 66, swing: 130, zügig: 120, gehend: 80 };
// words with a meaning for the players; OCR slips of one letter are forgiven
const WORDS = ['cresc.', 'crescendo', 'decresc.', 'decrescendo', 'dim.', 'diminuendo', 'rit.', 'ritardando', 'ritard.', 'riten.', 'ritenuto', 'rall.', 'rallentando', 'accel.', 'accelerando', 'dolce', 'legato', 'marcato', 'espr.', 'espressivo', 'simile', 'sempre', 'staccato', 'Solo', 'Tutti', 'tenuto', 'cantabile', 'Soli', 'unis.', 'pizz.', 'arco', 'Fine', 'morendo', 'calando', 'maestoso', 'stringendo'];
const norm = (t) => t.toLowerCase().replace(/[^\p{L}]/gu, '');
function dist(a, b) { const d = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const q = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } } return d[b.length]; }
function known(t) { const n = norm(t); if (n.length < 3) return null; let b = null, bd = 9; for (const w of WORDS) { const m = norm(w), d = dist(n, m); if (d < bd) { bd = d; b = w; } } return bd <= (n.length >= 5 ? 1 : 0) ? b : null; }

const clean = (ws) => ws.map((q) => q.t).join(' ').replace(/\s+([,.;:)])/g, '$1').replace(/^[^\p{L}\p{N}(„"©]+|[^\p{L}\p{N}).!?“"]+$/gu, '').replace(/\s{2,}/g, ' ').trim();
// words -> lines of text; words far apart in one row (title left, composer right) are separate lines
function rows(ws, S) {
  const L = [];
  for (const q of [...ws].sort((a, b) => a.x0 - b.x0)) {
    const y = (q.y0 + q.y1) / 2, h = q.y1 - q.y0;
    const l = L.filter((r) => q.x0 - r.x1 < Math.max(S * 2.2, r.h * 1.6) && Math.abs(r.y - y) < Math.max(r.h, h) * 0.5).sort((a, b) => b.x1 - a.x1)[0];
    if (l) { l.w.push(q); l.x1 = Math.max(l.x1, q.x1); l.y = (l.y * (l.w.length - 1) + y) / l.w.length; l.h = Math.max(l.h, h); } else L.push({ w: [q], x0: q.x0, x1: q.x1, y, h });
  }
  L.forEach((l) => { l.t = clean(l.w); l.c = l.w.reduce((a, q) => a + q.c * q.t.length, 0) / l.w.reduce((a, q) => a + q.t.length, 0); });
  return L.filter((l) => (letters(l.t) >= 3 && l.c > 55) || (/1[4-9]\d\d\D+(1[4-9]|20)\d\d/.test(l.t) && l.c > 35));
}
const name = (t) => t.replace(/\((.*?)\)/g, '').trim();
function heading(L, res, S, out) {
  const l0 = Math.min(...res.staves.map((s) => s.left)), r0 = Math.max(...res.staves.map((s) => s.right)), W = r0 - l0, mid = (l0 + r0) / 2, first = res.staves[0];
  const isTempo = (l) => { const w = l.t.replace(/[^\p{L}\s]/gu, ' ').split(/\s+/).filter(Boolean); return w.length && w.some((q) => MAIN.test(q)) && w.every((q) => TEMPO.test(q)); };
  let rest = L.slice();
  const take = (f) => { const i = rest.findIndex(f); return i < 0 ? null : rest.splice(i, 1)[0]; };
  const tl = take(isTempo);
  if (tl) { out.tempoText = tl.t.replace(/[^\p{L}\s.]/gu, '').trim(); const m = tl.t.split(/\s+/).find((q) => MAIN.test(q)); if (m) out.bpm = BPM[m.toLowerCase()]; }
  // key words
  const kw = [['lyricist', /^(text|worte|words|lyrics|dichtung|t)\s*(und melodie|von|by|:|\.:?)+\s*/i], ['arranger', /^(satz|arr\.?|arrangement|arrangiert|bearb\.?|bearbeitung|chorsatz|s)\s*(von|by|:|\.:?|\s)+\s*/i], ['composer', /^(musik|music|melodie|weise|mel|komponist|m)\s*(von|by|:|\.:?)+\s*/i]];
  for (const [k, re] of kw) { let l; while ((l = take((q) => re.test(q.t) && letters(q.t.replace(re, '')) > 3))) out[k] = (out[k] ? out[k] + ', ' : '') + l.t.replace(re, '').trim(); }
  // the title: the biggest letters, rather in the middle than at the right edge
  const cx = (l) => (l.x0 + l.x1) / 2, right = (l) => l.x1 > r0 - W * 0.12 && cx(l) > l0 + W * 0.6;
  const cap = (l) => { const h = l.w.filter((q) => letters(q.t) > 1).map((q) => q.y1 - q.y0).sort((a, b) => a - b); return h[h.length >> 1] || l.h; };
  const cand = rest.filter((l) => letters(l.t) >= 3 && !/©|copyright|verlag|verlag|www\.|isbn/i.test(l.t));
  cand.forEach((l) => { l.s = cap(l) * (1 + 0.35 * (1 - Math.min(1, Math.abs(cx(l) - mid) / (W * 0.5)))) * (right(l) ? 0.6 : 1); });
  const ti = cand.sort((a, b) => b.s - a.s)[0];
  if (ti && (ti.s > S * 1.1 || cand.length === 1 || !right(ti))) { out.title = ti.t; rest = rest.filter((l) => l !== ti); }
  // composer: at the right; years below the name belong to it
  const rs = rest.filter((l) => right(l) && !/©|copyright/i.test(l.t) && !(ti && l.y > ti.y + S * 40)).sort((a, b) => a.y - b.y);
  if (!out.composer) { const c = rs.find((l) => letters(l.t) >= 4); if (c) { out.composer = name(c.t); out.cl = c; rest = rest.filter((l) => l !== c); } }
  const yr = out.cl && rest.find((l) => l.y > out.cl.y && l.y - out.cl.y < S * 6 && l.x0 < out.cl.x1 + S && l.x1 > out.cl.x0 - S && /1[4-9]\d\d/.test(l.t)); delete out.cl; if (yr && out.composer) { const m = yr.t.match(/(1[4-9]\d\d)\D+((?:1[4-9]|20)\d\d)/); if (m) out.composer += ` (${m[1]}–${m[2]})`; rest = rest.filter((l) => l !== yr); }
  const ar = rest.find((l) => right(l) && letters(l.t) >= 4 && /^\p{Lu}/u.test(l.t)); if (ar && !out.arranger && out.composer && /arr|satz|bearb/i.test(ar.t)) { out.arranger = ar.t; rest = rest.filter((l) => l !== ar); }
  // left: the poet (a name), if the title stands in the middle; other small lines near the title: subtitle
  const isName = (t) => /^(\p{Lu}[\p{L}.'-]*\s+){1,3}\p{Lu}[\p{L}'-]+$/u.test(name(t));
  if (ti && !out.lyricist) { const l = rest.find((q) => cx(q) < l0 + W * 0.33 && isName(q.t) && q.y > ti.y && Math.abs(cx(ti) - mid) < W * 0.2); if (l) { out.lyricist = l.t; rest = rest.filter((q) => q !== l); } }
  if (ti) { const u = rest.filter((l) => !right(l) && letters(l.t) >= 5 && l.c > 70 && Math.abs(l.y - ti.y) < S * 9).sort((a, b) => Math.abs(a.y - ti.y) - Math.abs(b.y - ti.y))[0]; if (u && !isTempo(u) && u.t !== ti.t) out.subtitle = u.t; }
  if (out.arranger) { out.composer = (out.composer ? out.composer + ', ' : '') + (/arr|satz|bearb/i.test(out.arranger) ? out.arranger : 'Arr.: ' + out.arranger); }
  void first;
}
// the words of a page; page 1 also has title, names … Everything in pixels of res.img
export async function readTexts(res, { first = true, onProgress = null } = {}) {
  const full = res.full, out = { names: {}, marks: [], lyr: [] };
  if (!full || !res.staves.length) return out;
  const k = res.img.w / full.w, S0 = res.S, S = S0 / k, z = Math.max(1, Math.min(2.6, 22 / S)), P = onProgress || (() => {});
  const scale = (ws) => ws.map((q) => ({ ...q, x0: q.x0 * k, x1: q.x1 * k, y0: q.y0 * k, y1: q.y1 * k }));
  const st = res.staves, sy0 = res.systems[0].staves.map((i) => st[i]), yT = Math.min(...sy0.map((s) => Math.min(...s.pts.map((p) => p.t)))) / k;
  P(0.05);
  // the whole page without the staves: words for the players, lyrics, the copyright line
  const wipe = (g, x0, y0) => st.forEach((s) => { const p = s.pts.map((q) => ({ x: q.x / k - x0, t: q.t / k - y0 - S * 0.2, b: q.b / k - y0 + S * 0.2 })); g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(q.x, q.t) : g.moveTo(q.x, q.t))); [...p].reverse().forEach((q) => g.lineTo(q.x, q.b)); g.fill(); });
  const A = scale(await words(cut(full, Math.min(...st.map((s) => s.left)) / k - S, yT - S * 7, full.w, full.h, z, wipe), 11)); P(0.3);
  if (first) {
    const T = scale(await words(cut(full, 0, 0, full.w, yT - S * 0.6, z), 3)); P(0.4);
    // the line right above the first staff (tempo) once more, the big title next to it disturbs
    const B = scale(await words(cut(full, 0, yT - S * 6, full.w * 0.75, yT - S * 0.4, z * 1.2), 11)).filter((q) => q.y0 > (yT - S * 5.6) * k);
    for (const q of [...A, ...B]) if (q.c > 70 && q.y1 < yT * k && !T.some((o) => o.c > 40 && o.x0 < q.x1 && o.x1 > q.x0 && o.y0 < q.y1 && o.y1 > q.y0)) T.push(q);
    // numbers after "=": the metronome mark
    const near = T.filter((q) => q.y1 > (yT - S * 7) * k), eq = near.map((q) => q.t).join(' ').match(/=\s*(?:ca\.?\s*)?(\d{2,3})\b/);
    heading(rows(T.filter((q) => q.c > 40 && !/^[^\p{L}\p{N}©/&–-]+$/u.test(q.t)), S0), res, S0, out);
    if (eq && +eq[1] >= 30 && +eq[1] <= 240) out.bpm = +eq[1];
    // names in front of the first system
    const lf = Math.min(...sy0.map((s) => s.left)) / k, a = sy0[0], e = sy0[sy0.length - 1];
    const N = scale(await words(cut(full, 0, a.pts[0].t / k - S * 2, lf - S * 0.5, e.pts[0].b / k + S * 2, z), 11)).filter((q) => q.c > 45 && /[\p{L}|]/u.test(q.t));
    const L = []; for (const q of N) { const y = (q.y0 + q.y1) / 2; const idx = res.systems[0].staves; let b = null, bd = S0 * 3.2; idx.forEach((i) => { const m = (st[i].pts[0].t + st[i].pts[0].b) / 2, d = Math.abs(m - y); if (d < bd) { bd = d; b = i; } }); if (b == null) b = 'brace'; (L[b] || (L[b] = [])).push(q); }
    for (const i of Object.keys(L)) {
      const g = L[i].sort((p, q) => (Math.abs(p.y0 - q.y0) < S0 ? p.x0 - q.x0 : p.y0 - q.y0)).map((q) => q.t);
      let t = g.join(' ').replace(/(?<=\p{L}\s)[|l1!](?=\s|$)/gu, 'I').replace(/(?<=\p{L}\s)(ll|Il|lI|\|\||1l|l1|I1|1I|N|H|U)(?=\s|$)/gu, 'II').replace(/[|\[\]{}_~“”"]/g, '').replace(/\s{2,}/g, ' ').trim();
      if (letters(t) >= 1 && t.length <= 28 && (letters(t) >= 2 || /^[SATB]\.?$/.test(t))) out.names[i] = t;
    }
    // "Basso I I": one stroke too many, or a II torn apart – the other names tell
    for (const i of Object.keys(out.names)) { const m = /^(.*\p{L}) I I$/u.exec(out.names[i]); if (m) out.names[i] = m[1] + (Object.values(out.names).includes(m[1] + ' II') ? ' I' : ' II'); }
    P(0.5);
  }
  const used = new Set();
  for (const q of A) { const w = q.c > 20 && known(q.t); if (w) { used.add(q); out.marks.push({ x: q.x0, y: (q.y0 + q.y1) / 2, t: w }); } }
  const last = Math.max(...st.map((s) => s.bottom)), foot = rows(A.filter((q) => q.y0 > last + S0 * 2 && q.c > 50), S0);
  if (first) { const c = foot.find((l) => /©|copyright/i.test(l.t)); if (c) { const i = c.t.search(/©|copyright/i); out.copyright = c.t.slice(i).replace(/^[©\s]+/, '© ').slice(0, 120); } }
  // lyrics: rows of words below a staff, at about the same distance everywhere on the page
  const at = []; // {i, d}
  res.systems.forEach((sy) => sy.staves.forEach((i, j) => {
    const s = st[i], nx = sy.staves[j + 1] != null ? st[sy.staves[j + 1]] : null;
    const big = A.filter((q) => !used.has(q) && letters(q.t) >= 2 && q.c > 60 && (() => { const x = (q.x0 + q.x1) / 2, y = (q.y0 + q.y1) / 2; return x > s.left && x < s.right + S0 * 2 && y > s.botAt(x) + S0 * 0.6 && y < Math.min(s.botAt(x) + S0 * 14, nx ? nx.topAt(x) - S0 * 0.4 : 1e9); })())
      .map((q) => ((q.y0 + q.y1) / 2 - s.botAt((q.x0 + q.x1) / 2)) / S0).sort((a, b) => a - b);
    let c = null; for (const d of big) { if (c && d - c.d < 0.75) { c.n++; c.v.push(d); c.d = c.v[c.v.length >> 1]; } else { c = { i, d, n: 1, v: [d] }; at.push(c); } }
  }));
  const ok = at.filter((c) => c.n >= 3 && new Set(at.filter((o) => o.n >= 3 && Math.abs(o.d - c.d) < 1.6).map((o) => o.i)).size >= Math.max(1, st.length * 0.3));
  const n0 = ok.reduce((a, c) => a + c.n, 0), N0 = st.reduce((a, s) => a + s.H.length, 0);
  if (n0 > N0 * 0.12) {
    let done = 0; const verse = {};
    for (const c of ok) { // every row once more on its own, bigger: far fewer slips
      const s = st[c.i], x0 = s.left - S0, x1 = s.right + S0 * 2, ym = (s.botAt(s.left) + s.botAt(s.right)) / 2 + c.d * S0;
      const row = scale(await words(cut(full, x0 / k, (ym - S0 * 1.25) / k, x1 / k, (ym + S0 * 1.25) / k, Math.max(z, Math.min(3, 34 / S)), wipe), 7)).filter((q) => q.c > 32 && q.x0 > s.left + S0 * 3);
      // sure words of the first pass that are missing here
      for (const q of A) if (q.c > 75 && letters(q.t) >= 2 && !used.has(q) && q.x0 > s.left + S0 * 3 && Math.abs((q.y0 + q.y1) / 2 - s.botAt((q.x0 + q.x1) / 2) - c.d * S0) < S0 * 0.7 && !row.some((o) => o.x0 < q.x1 && o.x1 > q.x0)) row.push(q);
      row.sort((a, b) => a.x0 - b.x0); const w = [];
      P(0.5 + (0.5 * ++done) / ok.length);
      for (const q of row) {
        if (/^[-–—_.~]+$/.test(q.t)) { if (w.length) w[w.length - 1].hy = true; continue; }
        const t = q.t.replace(/[|\\{}\[\]<>=*@#©/+]/g, '').replace(/^[-–.,;:'’‚`]+/, (m) => { if (/[-–]/.test(m) && w.length) w[w.length - 1].hy = true; return ''; });
        const ps = t.replace(/(\p{Ll}{2})(\p{Lu}\p{Ll})/gu, '$1\u0001$2').split(/([-–\u0001])/); let q0 = 0;
        ps.forEach((p, n) => { if (n % 2) return; const x = q.x0 + ((q.x1 - q.x0) * (q0 + p.length / 2)) / Math.max(1, t.length); q0 += p.length + 1; if (letters(p) && !(letters(p) === 1 && q.c < 55 && ps.length === 1)) w.push({ t: p, x, hy: n < ps.length - 1 && ps[n + 1] !== '\u0001', c: q.c }); });
      }
      if (w.length >= 3) out.lyr.push({ staff: c.i, verse: (verse[c.i] = (verse[c.i] || 0) + 1), w });
    }
  }
  // lyrics everywhere or nowhere: a few stray words are none
  const n = out.lyr.reduce((a, r) => a + r.w.length, 0), N = st.reduce((a, s) => a + s.H.length, 0);
  if (n < N * 0.2) out.lyr = [];
  P(1);
  return out;
}
