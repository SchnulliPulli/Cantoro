// "Singen & Aufführen": every piece as pages to sing, rehearse and perform from. PDFs and pictures come as they are,
// notes are engraved here: on paper or to fit the screen, transposed, with the own voice marked or alone.
// Pen marks, places and jumps on notes are tied to bar and staff, so they stay there when the lines break elsewhere.
import { FOOT } from './fusszeile.js';
import { _render, partUnits, partScore, layoutOf } from './export.js';
import { transposeScore } from './compose.js';
import { sungLines, lines } from './choir.js';
import { perform } from './express.js';
import { layout } from './editor.js';
import { idOf, take, put as keepSheet } from './blattlager.js';

const KEEP = []; // the last sheets, engraved: [key, sheet]
const cut = (v) => +v.toFixed(4);

/** Which voices there are: [{ name, gis: staves of the whole score }] */
export function voices(sc) {
  const first = []; let g = 0; sc.parts.forEach((p) => { first.push(g); g += p.staves.length; });
  return partUnits(sc).map((u) => ({ name: u.name, gis: u.staves.map((si) => first[u.pi] + si) }));
}

/** The pages of a score. o = { tr: semitones, voice: number of the own voice | null, only: that voice alone, screen: [w, h] | null, size } */
export async function sheet(sc0, o = {}) {
  const key = JSON.stringify([o, sc0]), old = KEEP.findIndex((k) => k[0] === key); if (old >= 0) { KEEP.push(KEEP.splice(old, 1)[0]); return KEEP[KEEP.length - 1][1]; }
  let sc = JSON.parse(JSON.stringify(sc0)), map = null; const V = voices(sc), own = o.voice != null ? V[o.voice] : null;
  if (o.tr) transposeScore(sc, o.tr); const whole = sc;
  if (own && o.only && V.length > 1) { sc = partScore(sc, partUnits(sc)[o.voice]); map = own.gis; }
  const lay = layoutOf(sc), opt = { geo: true, zoom: lay.zoom * (o.size || 1) };
  if (o.screen) { // a page is as large as the screen: big notes, no margins to speak of
    const [w, h] = o.screen, k = w < 600 ? 0.72 : w < 900 ? 0.86 : 1; opt.paper = [(w * 595.28) / 794, (h * 595.28) / 794]; opt.zoom = k * (o.size || 1); opt.lay = { format: 'A4_P', mx: w < 600 ? 2.5 : 6, my: w < 600 ? 3 : 6, mpl: 0, lps: 0, bpp: 0, pageNo: false, foot: '', tsize: w < 600 ? 0.75 : 1, ...lay.scr }; // scr: set for the screen (js/notenform.js)
  }
  const at = idOf(`${localStorage.getItem('cantoro-ver') || ''}|${FOOT.mark ? '' : 'o'}|${key}`), had = await take(at); let P = had && had.pages; if (!P) { P = await _render.pages(sc, opt); setTimeout(() => keepSheet(at, P, P.geo), 1500); }
  const geo = (had ? had.geo : P.geo).map((b) => b && { ...b, st: Object.fromEntries(Object.entries(b.st).map(([g, v]) => [map ? map[g] ?? g : g, v])) });
  // a page becomes a picture when it is looked at; only the last few stay in the memory
  const open = [], src = P.map((p) => { const S = { ratio: p.w / p.h, img: null, load: async () => {
    if (S.img) return S.img; const img = new Image(), u = URL.createObjectURL(new Blob([typeof p.svg === 'string' ? p.svg : await p.svg()], { type: 'image/svg+xml' })); img.src = u;
    await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error('Seite konnte nicht gezeichnet werden')); }); S.img = img; open.push([S, u]); if (open.length > 8) { const [o, v] = open.shift(); URL.revokeObjectURL(v); o.img = null; } return img;
  } }; return S; });
  if (own && !(o.only && V.length > 1)) for (const [p, S] of src.entries()) { // a band behind the own staff, one per line
    S.hi = []; for (const b of geo) if (b && b.p === p) for (const g of own.gis) { const s = b.st[g]; if (s) S.hi.push([b.x, s[0] - s[1] * 0.5, b.w, s[1] * 2]); }
  }
  const s = { src, geo, sc: whole, key, sig: `${src.length}|${geo.map((b) => (b ? [b.p, cut(b.x), cut((Object.values(b.st)[0] || [0])[0])] : '-')).join(';')}`, voices: V, own };
  s.sig = String([...s.sig].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)); KEEP.push([key, s]);
  if (KEEP.length > 4) KEEP.shift(); return s;
}

// ---------- tied to the bars ----------
// where a point stands: [bar, staff, part of the bar's width, staff heights below the top line]
export function anchor(geo, p, x, y) {
  let best = null; geo.forEach((b, m) => { if (!b || b.p !== p) return; const dx = Math.max(b.x - x, x - b.x - b.w, 0); for (const g in b.st) { const [t, h] = b.st[g], d = dx * 3 + Math.max(t - y, y - t - h, 0); if (!best || d < best.d) best = { d, m, g, k: [m, +g, cut((x - b.x) / b.w), +((y - t) / h).toFixed(3)] }; } });
  return best && best.d < 0.25 ? best.k : null;
}
export function place(geo, k) { const b = geo[k[0]], s = b && b.st[k[1]]; return s ? [b.p, b.x + k[2] * b.w, s[0] + k[3] * s[1], s[1]] : null; }
const first = (a) => (a.p ? [a.p[0], a.p[1]] : [a.x, a.y]);
/** before saving: everything on the sheet gets its bar */
export function tie(V, s) {
  for (const p in V.ann) if (p !== 'x') for (const a of V.ann[p] || []) { const k = anchor(s.geo, +p, ...first(a)); if (k) { a.k = k; a.q = [cut(s.geo[k[0]].st[k[1]][1]), cut(s.src[+p].ratio)]; } else delete a.k; }
  for (const m of V.view.marks || []) m.k = anchor(s.geo, m.p, m.x ?? 0.5, m.y || 0) || undefined;
  for (const L of V.view.links || []) L.k = [anchor(s.geo, ...L.a), anchor(s.geo, ...L.b)];
  for (const B of V.view.btns || []) B.k = anchor(s.geo, ...B.b) || undefined;
  V.view.sig = s.sig;
}
/** after opening: when the lines break elsewhere, everything moves along. What has no staff here waits in ann.x */
export function untie(V, s) {
  const v = V.view, all = Object.entries(V.ann).flatMap(([p, l]) => (l || []).map((a) => [p, a])); if (!v.sig || v.sig === s.sig) return;
  V.ann = {}; const put = (p, a) => (V.ann[p] = V.ann[p] || []).push(a), n = s.src.length;
  for (const [p, a] of all) {
    if (!a.k) { put(p === 'x' ? p : Math.min(+p, n - 1), a); continue; } const q = place(s.geo, a.k); if (!q) { put('x', a); continue; } const [x, y] = first(a), dx = q[1] - x, dy = q[2] - y;
    const [h0, r0] = a.q || [q[3], s.src[q[0]].ratio], h = q[3] / h0, w = (h * r0) / s.src[q[0]].ratio; // marks grow and shrink with the notes
    if (a.p) a.p = a.p.map((c, i) => cut(i % 2 ? q[2] + (c - y) * h : q[1] + (c - x) * w)); else { a.x = cut(a.x + dx); a.y = cut(a.y + dy); } if (a.w) a.w *= w; if (a.z) a.z *= w;
    put(q[0], a);
  }
  for (const m of v.marks || []) { const q = m.k && place(s.geo, m.k); if (q) { m.p = q[0]; m.x = cut(q[1]); m.y = cut(q[2]); } else m.p = Math.min(m.p, n - 1); }
  for (const L of v.links || []) ['a', 'b'].forEach((e, i) => { const q = L.k && L.k[i] && place(s.geo, L.k[i]); if (q) L[e] = [q[0], cut(q[1]), cut(q[2])]; else L[e][0] = Math.min(L[e][0], n - 1); });
  for (const B of v.btns || []) { const q = B.k && place(s.geo, B.k); if (q) B.b = [q[0], cut(q[1]), cut(q[2])]; else B.b[0] = Math.min(B.b[0], n - 1); }
  delete v.turns; if ((v.pages || []).length) delete v.pages; v.sig = s.sig;
}

// ---------- first tones, times ----------
/** the tone every voice starts with at bar m: [{ name, midi }] */
export function tones(sc, m = 0) {
  const L = layout(sc), t0 = L.mStart[m] || 0, song = sungLines(sc), txt = new Set(song.filter((l) => l.staff.ev.some((e) => e.lyr)).map((l) => l.gi)), sung = txt.size === 1 && L.staves.length > 2 ? song.filter((l) => txt.has(l.gi)) : song, /* a song with piano: only the voice */ use = sung.length ? sung : lines(sc), names = voices(sc), R = use.map((l) => l.role).filter(Boolean), uniq = new Set(R).size === R.length;
  return use.map((l) => { const n = l.ns.filter((q) => q.t >= t0).sort((a, b) => a.t - b.t || b.m - a.m)[0], many = use.filter((x) => x.gi === l.gi).length > 1; if (!n) return null; const u = names.find((x) => x.gis.includes(l.gi)); return { name: (l.role && uniq ? l.role : u ? u.name + (many ? ` ${l.v + 1}` : '') : l.name), midi: n.m, late: L.measAt(n.t) > m + 1 ? L.measAt(n.t) : 0, gi: l.gi }; }).filter(Boolean).map((x, i, A) => { const two = A.filter((y) => y.name === x.name); return two.length === 2 ? { ...x, name: `${x.name} ${two[0].gi === x.gi && two.indexOf(x) === 0 ? 'oben' : 'unten'}` } : x; }); // both staves of a piano
}
/** when which bar sounds: { total, at: [[seconds, bar]] } */
export function times(sc, expr) {
  const p = perform(sc, { expr: expr || { on: false, human: 0 } }), at = []; let was = -1;
  for (const [t, q, si] of p.pos.slice().sort((a, b) => a[0] - b[0])) if (si !== was) { was = si; at.push([t, p.L.measAt(q)]); }
  return { total: p.total, at };
}
