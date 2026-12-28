// What was drawn in MobileSheets (pen, highlighter, texts, stamps, lines) as drawings of Cantoro (js/docview.js).
// The layout of these tables is not documented. Known are the names of the tables (AnnotationsBase with SongId and Page, DrawAnnotations,
// TextboxAnnotations, StampAnnotations, AnnotationPoints, Layers) and that a list of points begins with their number and the width of the line.
// The rest is found from the data: a way of reading counts only if it fits the lists exactly. What is not understood is counted, never guessed.

const low = (t) => String(t).toLowerCase(), pick = (r, re) => { for (const k of Object.keys(r)) if (re.test(k) && r[k] != null && r[k] !== '') return r[k]; return null; };
const num = (v) => (v == null || v === '' || typeof v === 'object' || !Number.isFinite(+v) ? null : +v);
const ID = /^(base_?id|annotations?_?id|annotationsbase_?id)$/;

// ---------- lists of points ----------
const size = { i32: 4, f32: 4, i64: 8, f64: 8 }, get = (v, p, t, le) => (t === 'i32' ? v.getInt32(p, le) : t === 'f32' ? v.getFloat32(p, le) : t === 'f64' ? v.getFloat64(p, le) : Number(v.getBigInt64(p, le)));
export const WAYS = []; // both numbers are equally long, says the maker of MobileSheets in his forum
 for (const le of [false, true]) for (const n of ['i32', 'i64', 'f64', 'f32']) for (const w of ['f32', 'f64', 'i32', 'i64']) for (const pt of ['f32', 'f64']) for (const k of [2, 3]) if (size[n] === size[w]) WAYS.push({ le, n, w, pt, k });
/** one list read in one way: [{ w, p: [x, y, …], f: [pressure …] | null }] or null when it does not come out even */
export function readPoints(b, W) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), out = [], s = size[W.pt] * W.k; let p = 0; if (!b.byteLength) return null;
  while (p < b.byteLength) {
    if (p + size[W.n] + size[W.w] > b.byteLength) return null; const n = get(v, p, W.n, W.le); p += size[W.n]; const w = get(v, p, W.w, W.le); p += size[W.w];
    if (!Number.isInteger(n) || n < 1 || n > 2e5 || !(w >= 0 && w < 5000) || (w > 0 && w < 1e-6) || p + n * s > b.byteLength) return null; const q = { w, p: [], f: W.k === 3 ? [] : null };
    for (let i = 0; i < n; i++, p += s) { const x = get(v, p, W.pt, W.le), y = get(v, p + size[W.pt], W.pt, W.le); if (!fine(x) || !fine(y)) return null; q.p.push(x, y); if (q.f) { const f = get(v, p + 2 * size[W.pt], W.pt, W.le); if (!(f >= 0 && f <= 1000)) return null; q.f.push(f); } } out.push(q);
  } return out;
}
const fine = (x) => Number.isFinite(x) && Math.abs(x) < 1e5 && (x === 0 || Math.abs(x) > 1e-7);
/** the way that fits all (nearly all) of the lists; null = none does */
export function wayOf(blobs) { const L = blobs.length > 60 ? blobs.filter((_, i) => i % Math.ceil(blobs.length / 60) === 0) : blobs; let best = null, top = 0; if (!L.length) return null; for (const W of WAYS) { let n = 0; for (const b of L) if (readPoints(b, W)) n++; if (n > top) { top = n; best = W; } } return top >= L.length * 0.8 ? best : null; }

// ---------- colours ----------
/** numbers as Android writes them (alpha first), or text: { c: '#rrggbb', o: 0..100 } */
export function colour(v) {
  let n = null, a = 255; if (typeof v === 'string') { const m = /^(?:#|0x)?([0-9a-f]{6}|[0-9a-f]{8})$/i.exec(v.trim()); if (m && (/^(#|0x)/i.test(v.trim()) || /[a-f]/i.test(v))) { n = parseInt(m[1], 16); if (m[1].length === 8) a = n >>> 24; } else if (/^-?\d+$/.test(v.trim())) v = +v; } if (n == null) { if (num(v) == null) return null; n = Math.trunc(+v); if (n < 0 || n > 0xffffff) a = (n >>> 24) & 255; }
  return { c: '#' + ((n >>> 0) & 0xffffff).toString(16).padStart(6, '0'), o: Math.round((a / 255) * 100) };
}

// ---------- the tables ----------
/** Map(id of the song → [{ page, layer, kind, … in the unit of the database }]) with info: { all, lost, why } */
export function annotationsOf(db) {
  const T = db.tables, out = new Map(), info = { all: 0, lost: 0, layers: new Map(), max: 0 }; const base = T.find((t) => /^annotations?_?base$/.test(t)) || T.find((t) => /^annotations?$/.test(t)); if (!base) return { by: out, info };
  const B = new Map(); for (const r of db.rows(base)) B.set(r.id ?? r.rowid, r); info.all = B.size; if (!B.size) return { by: out, info };
  const LT = T.find((t) => /^(annotation_?)?layers?$/.test(t)); if (LT) for (const r of db.rows(LT)) info.layers.set(r.id ?? r.rowid, String(pick(r, /^(name|title)$/) || 'Ebene').slice(0, 40));
  const extra = (re) => { const m = new Map(), t = T.find((x) => re.test(x)); if (t) for (const r of db.rows(t)) { const k = pick(r, ID) ?? r.id ?? r.rowid; if (!m.has(k)) m.set(k, r); } return m; };
  const draw = extra(/^draw_?annotations?$/), text = extra(/^text_?(box)?_?annotations?$/), stamp = extra(/^stamp_?annotations?$/), PT = T.find((t) => /^annotations?_?points?$/.test(t)), pts = new Map();
  if (PT) for (const r of db.rows(PT)) { const k = pick(r, ID) ?? r.id ?? r.rowid, b = Object.values(r).find((x) => x instanceof Uint8Array); if (b) pts.set(k, [...(pts.get(k) || []), b]); }
  for (const [k, r] of [...draw, ...text, ...stamp]) if (!pts.has(k)) { const b = Object.values(r).find((x) => x instanceof Uint8Array && x.length >= 16 && !(x[0] === 0x89 && x[1] === 0x50)); if (b) pts.set(k, [b]); }
  const way = wayOf([...pts.values()].flat()); info.way = way; const seen = (p) => { for (const x of p) if (Math.abs(x) > info.max) info.max = Math.abs(x); };
  for (const [id, b] of B) {
    const song = pick(b, /^songs?_?id$/), page = num(pick(b, /^(page|pagenum|pagenumber|page_?index)$/)); if (song == null || page == null || page < 0) { info.lost++; continue; }
    const d = draw.get(id), t = text.get(id), s = stamp.get(id), r = { ...b, ...(d || t || s || {}) }, seg = way ? (pts.get(id) || []).map((x) => readPoints(x, way)).filter(Boolean).flat() : [], A = { page, layer: pick(b, /^layers?_?id$|^layer$/) };
    const col = colour(pick(r, /^(line|pen|stroke|text|fore|font|ink)_?colou?r$/) ?? pick(r, /^colou?r$/) ?? pick(r, /^fill_?colou?r$/)) || { c: '#000000', o: 100 }; A.c = col.c; let o = num(pick(r, /^(alpha|opacity)$/)); if (o != null && o > 0) o = o <= 1 ? o * 100 : o > 100 ? (o / 255) * 100 : o; A.o = Math.max(5, Math.min(100, Math.round(o && o < 100 ? o : col.o || 100)));
    const kind = [pick(r, /^(type|draw_?type|draw_?mode|mode|shape|shape_?type|tool|subtype)$/)].filter((x) => typeof x === 'string').join(' ').toLowerCase(), box = rect(r);
    const hl = Object.keys(r).some((k) => /highlight|blend/.test(k) && num(r[k]) > 0) || /highl/.test(kind); A.w = num(pick(r, /^(line|pen|stroke)_?(width|size|thickness)$|^thickness$/));
    if (t && pick(r, /^(text|value|content)$/) != null) { A.kind = 'text'; A.s = String(pick(r, /^(text|value|content)$/)).replace(/\r\n?/g, '\n').slice(0, 400); A.size = num(pick(r, /^(font|text)_?size$/)); A.box = box || rectOf(seg.flatMap((q) => q.p)); if (!A.s.trim() || !A.box) { info.lost++; continue; } seen(A.box); }
    else if (s) { const w = pick(r, /^(text|symbol|character|value)$/); A.box = box || rectOf(seg.flatMap((q) => q.p)); if (typeof w !== 'string' || !w.trim() || w.length > 60 || /[\\/]|\.(png|svg|jpe?g)$/i.test(w) || !A.box) { info.lost++; continue; } A.kind = 'text'; A.stamp = true; A.s = w; A.size = num(pick(r, /^(font|text|stamp)?_?size$/)); seen(A.box); }
    else if (seg.length) {
      const S = /rect|square|box/.test(kind) ? 'box' : /ellip|circle|oval/.test(kind) ? 'ring' : /arrow/.test(kind) ? 'arrow' : /decresc|dimin/.test(kind) ? 'dim' : /cresc/.test(kind) ? 'cresc' : /line/.test(kind) ? 'line' : '', all = seg.flatMap((q) => q.p); A.hl = hl || (A.o < 75 && (A.w || seg[0].w) > 0);
      if (S) { A.kind = 'shape'; A.s = S; const z = S === 'line' || S === 'arrow' ? [...all.slice(0, 2), ...all.slice(-2)] : rectOf(all); A.p = z; A.w = A.w ?? seg[0].w; }
      else if (all.length === 4) { const w = Math.abs(all[2] - all[0]), h = Math.abs(all[3] - all[1]); if (Math.min(w, h) > Math.max(w, h) * 0.08) { info.lost++; continue; } A.kind = 'shape'; A.s = 'line'; A.p = all; A.w = A.w ?? seg[0].w; } // two corners far apart: a frame, an ellipse or an arrow, no telling which
      else { A.kind = 'pen'; A.seg = joined(seg); } seen(all);
    } else { info.lost++; continue; }
    out.set(song, [...(out.get(song) || []), A]);
  } return { by: out, info };
}
function rect(r) {
  const n = (re) => num(pick(r, re)), x = n(/^(x|left|x1|posx|xpos|startx)$/), y = n(/^(y|top|y1|posy|ypos|starty)$/); if (x == null || y == null) return null;
  const x2 = n(/^(right|x2|endx)$/) ?? x + (n(/^(width|w)$/) || 0), y2 = n(/^(bottom|y2|endy)$/) ?? y + (n(/^(height|h)$/) || 0); return [Math.min(x, x2), Math.min(y, y2), Math.max(x, x2), Math.max(y, y2)];
}
function rectOf(p) { if (p.length < 2) return null; const X = p.filter((_, i) => !(i % 2)), Y = p.filter((_, i) => i % 2), m = (f, l) => l.reduce((a, b) => f(a, b)); return [m(Math.min, X), m(Math.min, Y), m(Math.max, X), m(Math.max, Y)]; }
// pen pressure is kept as many short pieces of different width: one stroke again
function joined(seg) {
  const out = []; for (const s of seg) { const l = out[out.length - 1], n = s.p.length / 2; if (l && l.p[l.p.length - 2] === s.p[0] && l.p[l.p.length - 1] === s.p[1]) { for (let i = 1; i < n; i++) { l.p.push(s.p[2 * i], s.p[2 * i + 1]); l.ws.push(s.w); } } else out.push({ p: [...s.p], ws: Array(n).fill(s.w), f: s.f }); } return out;
}

// ---------- onto the page ----------
const SCALES = [1, 96 / 72, 100 / 72, 2, 150 / 72, 200 / 72, 3, 300 / 72, 4, 400 / 72, 600 / 72];
/** how large a page is in the unit of the database, against its size in points. items: [{ x, y: largest values on a page, w, h }]. 0 = parts of the page */
export function scaleOf(items, max) {
  if (max <= 1.5) return 0; const L = items.filter((i) => i.w && i.h && (i.x > 1 || i.y > 1)); if (!L.length) return null; const ok = (k) => L.filter((i) => i.x <= i.w * k * 1.03 && i.y <= i.h * k * 1.03).length >= L.length * 0.97; return SCALES.find(ok) || null;
}
/** the drawings of one page: list of annotationsOf, size [w, h] in points, k from scaleOf; layer(id) → number */
export function onPage(list, [w, h], k, layer = () => 0) {
  const W = k ? w * k : 1, H = k ? h * k : 1, out = [], r4 = (x) => Math.round(x * 1e4) / 1e4, XY = (p) => p.map((v, i) => r4(v / (i % 2 ? H : W))), wide = (v, d) => Math.max(0.6, Math.min(60, Math.round(((v > 0 ? v / W : d / 1000) * 1000) * 10) / 10)), on = (p) => p.every((v) => v > -0.1 && v < 1.1);
  const put = (a, A) => { const l = layer(A.layer); if (l) a.l = l; a.ms = 1; out.push(a); };
  for (const A of list) {
    if (A.kind === 'text') { const [x1, y1, x2, y2] = A.box, n = A.s.split('\n').length, long = A.s.length > 3 ? 0.6 : 1, z = Math.max(10, Math.min(200, (A.size > 0 ? (A.size / W) * 1000 : y2 > y1 ? ((y2 - y1) / W / n / 1.25) * 1000 : 18) / long)), wd = x2 > x1 ? (x1 + x2) / 2 / W : x1 / W + (Math.max(...A.s.split('\n').map((t) => t.length)) * z * long * 0.25) / 1000, y = y2 > y1 ? (y1 + y2) / 2 / H : y1 / H; if (on([wd, y])) put({ t: 'stamp', s: A.s, x: r4(wd), y: r4(y), z: Math.round(z), c: A.c }, A); }
    else if (A.kind === 'shape') { const p = XY(A.p); if (on(p)) put({ t: 'shape', s: A.s, p, c: A.c, w: wide(A.w, 3), ...(A.o < 100 ? { o: A.o } : {}) }, A); }
    else for (const s of A.seg) {
      const p = XY(s.p); if (!on(p)) continue; if (p.length === 2) p.push(p[0] + 0.0005, p[1]); const ws = s.ws.map((x) => wide(A.w && s.ws.every((q) => q === s.ws[0]) ? A.w : x, 3)), m = Math.max(...ws), a = { t: A.hl ? 'hl' : 'pen', c: A.c, w: m, p, ...(A.hl || A.o < 100 ? { o: A.o < 100 ? A.o : 40 } : {}) };
      if (!A.hl && ws.some((x) => x < m * 0.95)) a.f = ws.map((x) => Math.round(100 * Math.max(0, (x / m - 0.2) / 1.2) ** (1 / 0.6))).slice(0, p.length / 2); // thick() in js/docview.js, turned round
      put(a, A);
    }
  } return out;
}
/** largest values on a page, for scaleOf */
export function reach(list) { let x = 0, y = 0; for (const A of list) { const p = A.box || A.p || A.seg.flatMap((s) => s.p); for (let i = 0; i < p.length; i += 2) { x = Math.max(x, p[i]); y = Math.max(y, p[i + 1]); } } return { x, y }; }
/** what the tables look like, to improve the reading: names of columns, kinds and ranges of values, the beginning of two lists of points. Never a text or a title */
export function outline(db) {
  const L = []; for (const t of db.tables.filter((x) => /annot|layer/.test(x))) { const R = db.rows(t); L.push(`${t}: ${R.length} Zeilen`); for (const c of db.cols(t)) { const v = R.map((r) => r[c]).filter((x) => x != null), n = v.filter((x) => typeof x === 'number'), b = v.filter((x) => x instanceof Uint8Array), s = v.length - n.length - b.length; L.push(`  ${c}: ${[n.length && `Zahl ${n.reduce((a, x) => Math.min(a, x))} bis ${n.reduce((a, x) => Math.max(a, x))}, ${new Set(n).size} verschiedene`, s && `Text ${s}-mal`, b.length && `Daten ${b.slice(0, 2).map((x) => `${x.length} Bytes ${[...x.subarray(0, 40)].map((q) => q.toString(16).padStart(2, '0')).join('')}`).join(' | ')}`].filter(Boolean).join('; ') || 'leer'}`); } } return L.join('\n') || 'Keine Tabellen mit Eingezeichnetem.';
}
