// What somebody wrote into printed music by hand: hairpins, breath marks, bows, accents, dynamics, words. Three ways to tell it
// from the print: coloured ink on the sheet, pencil that is much paler than the print, and what was drawn in the app itself.
// Everything found is only a proposal: it goes into the piece when the user says so (js/handnotizui.js).
export const KINDS = [['', 'Weglassen'], ['cresc', 'Crescendo-Gabel'], ['dim', 'Decrescendo-Gabel'], ['slur', 'Bogen'], ['breath-mark', 'Atemzeichen'], ['accent', 'Akzent'], ['tenuto', 'Tenuto'], ['staccato', 'Staccato'], ['fermata', 'Fermate'], ...['ppp', 'pp', 'p', 'mp', 'mf', 'f', 'ff', 'fff', 'sfz', 'fp'].map((k) => [k, k]), ['text', 'Text']];
const DYN = /^(p{1,3}|m[pf]|f{1,3}|sfz|fp)$/, LONG = /^(cresc|dim|slur)$/;

/** coloured strokes of a picture (RGBA, black print): { mask, n } or null when there are none, or when the whole print is coloured */
export function colourInk(d, w, h) {
  const N = w * h; let some = 0, all = 0; const V = [];
  // a look at every 37th point is enough to see that a sheet has no colour: that costs nearly nothing
  for (let i = 0; i < N; i += 37) { const j = i * 4, a = Math.max(d[j], d[j + 1], d[j + 2]), b = Math.min(d[j], d[j + 1], d[j + 2]); all++; if (b > 120) V.push((a - b) / a); if (a - b > 50) some++; }
  if (some < 12 || V.length < all * 0.4) return null; V.sort((a, b) => a - b); const tint = V[V.length >> 1]; if (tint > 0.35) return null; // the paper itself: yellowish on photos
  const raw = new Uint8Array(N); let black = 0;
  for (let i = 0, j = 0; i < N; i++, j += 4) { const a = Math.max(d[j], d[j + 1], d[j + 2]), b = Math.min(d[j], d[j + 1], d[j + 2]), g = (d[j] * 77 + d[j + 1] * 150 + d[j + 2] * 29) >> 8; if (a - b - tint * a > 48 && g < 190) raw[i] = 1; else if (g < 110) black++; }
  // coloured fringes of printed lines are one point thin
  const mask = new Uint8Array(N); let n = 0;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (raw[i] && raw[i - 1] + raw[i + 1] + raw[i - w] + raw[i + w] + raw[i - w - 1] + raw[i - w + 1] + raw[i + w - 1] + raw[i + w + 1] >= 5) { mask[i] = 1; n++; } }
  if (n < 60) return null;
  // a scanner leaves coloured seams along black lines, thin lines get a tint of their own: a stroke that hugs the print all the way or
  // has little colour is no ink
  const R = Math.max(3, Math.round(w / 500)), dark = (i) => { const j = i * 4; return Math.min(d[j], d[j + 1], d[j + 2]) < 100 && Math.max(d[j], d[j + 1], d[j + 2]) < 135 && !raw[i]; }; n = 0; let best = 0; const good = [];
  for (const c of parts(mask, w, h, 1)) { let by = 0, no = 0, col = 0, rim = 0; for (const i of c.px) if (!mask[i - 1] || !mask[i + 1] || !mask[i - w] || !mask[i + w]) rim++; const thick = (2 * c.px.length) / Math.max(1, rim); /* a highlighter, a printed bar, a thumb: wide areas */ for (let q = 0; q < c.px.length; q += 3) { const i = c.px[q], x = i % w, y = (i / w) | 0; no++; const j = i * 4; col += Math.max(d[j], d[j + 1], d[j + 2]) - Math.min(d[j], d[j + 1], d[j + 2]); let hit = false; for (let r = 1; r <= R && !hit; r++) hit = (x >= r && dark(i - r)) || (x + r < w && dark(i + r)) || (y >= r && dark(i - r * w)) || (y + r < h && dark(i + r * w)); if (hit) by++; } if (by > no * 0.5 || col < no * 78 || thick > w / 190 || Math.max(c.x1 - c.x0, c.y1 - c.y0) < w / 340) continue; else { c.col = col / no; good.push(c); if (c.px.length > w / 60) best = Math.max(best, c.col); } }
  if (best < 100) return null; mask.fill(0); const sure = good.filter((c) => c.col >= best * 0.6), tone = [0, 0, 0]; for (const c of sure) for (const i of c.px) { mask[i] = 1; for (let k = 0; k < 3; k++) tone[k] += d[i * 4 + k]; }
  // thin strokes are pale at their edges and break into pieces: every sure stroke grows into the points of the same colour around it,
  // and small pieces beside it belong to it. Never into dark points: that is the print it crosses
  const m0 = (tone[0] + tone[1] + tone[2]) / 3, hue = tone.map((v) => v - m0), H = Math.hypot(...hue) || 1, weak = new Uint8Array(N);
  for (let i = 0, j = 0; i < N; i++, j += 4) { if (mask[i]) { weak[i] = 1; continue; } const r = d[j], q = d[j + 1], b = d[j + 2], a = Math.max(r, q, b), z = Math.min(r, q, b); if (a < 140 || a - z - tint * a < 26) continue; const m = (r + q + b) / 3, l = Math.hypot(r - m, q - m, b - m) || 1; if (((r - m) * hue[0] + (q - m) * hue[1] + (b - m) * hue[2]) / (l * H) > 0.85) weak[i] = 1; }
  const reach = w / 60, close = (c) => sure.some((s) => c.x0 < s.x1 + reach && c.x1 > s.x0 - reach && c.y0 < s.y1 + reach / 2 && c.y1 > s.y0 - reach / 2);
  for (const c of parts(weak, w, h, 2)) { let own = 0, by = 0; for (const i of c.px) { if (mask[i]) own++; const y = (i / w) | 0, x = i % w; if (x > 1 && x < w - 2 && y > 1 && y < h - 2 && (dark(i - 2) || dark(i + 2) || dark(i - 2 * w) || dark(i + 2 * w))) by++; } if (own ? c.px.length < own * 6 + 40 : close(c) && by < c.px.length * 0.3 && c.px.length > 4) for (const i of c.px) mask[i] = 1; }
  for (let i = 0; i < N; i++) n += mask[i];
  return n > w / 60 && n < black * 0.6 && n < N * 0.01 ? { mask, n } : null;
}
/** the print without the coloured strokes: they are painted over with the paper around them */
export function without({ gray, w, h }, mask) {
  const o = gray.slice(), B = 48, light = new Map(), paper = (x, y) => { const k = ((y / B) | 0) * 4096 + ((x / B) | 0); let v = light.get(k); if (v == null) { const l = []; for (let q = ((y / B) | 0) * B; q < Math.min(h, (((y / B) | 0) + 1) * B); q += 3) for (let p = ((x / B) | 0) * B; p < Math.min(w, (((x / B) | 0) + 1) * B); p += 3) if (!mask[q * w + p]) l.push(gray[q * w + p]); l.sort((a, b) => a - b); light.set(k, (v = l.length ? l[Math.floor(l.length * 0.75)] : 255)); } return v; };
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (mask[i]) o[i] = paper(x, y); else if (gray[i] > 70 && (mask[i - 1] || mask[i + 1] || mask[i - w] || mask[i + w])) o[i] = Math.max(o[i], paper(x, y) - 6); }
  return { gray: o, w, h };
}

// connected strokes: [{ x0, y0, x1, y1, n, px: [index …] }]
function parts(mask, w, h, least) {
  const seen = new Uint8Array(w * h), out = [], st = [];
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i] || seen[i]) continue; const c = { x0: 1e9, y0: 1e9, x1: -1, y1: -1, px: [] }; seen[i] = 1; st.push(i);
    while (st.length) { const q = st.pop(), x = q % w, y = (q / w) | 0; c.px.push(q); if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x; if (y < c.y0) c.y0 = y; if (y > c.y1) c.y1 = y;
      for (let b = Math.max(0, y - 1); b <= Math.min(h - 1, y + 1); b++) for (let a = Math.max(0, x - 1); a <= Math.min(w - 1, x + 1); a++) { const k = b * w + a; if (mask[k] && !seen[k]) { seen[k] = 1; st.push(k); } } }
    if (Math.max(c.x1 - c.x0, c.y1 - c.y0) + 1 >= least) out.push(c);
  }
  return out;
}
const long = (c, S) => c.x1 - c.x0 > S * 2.2 && (c.x1 - c.x0) > (c.y1 - c.y0) * 1.6;
// strokes that belong together: the two lines of a hairpin, the letters of a word
function groups(C, S) {
  let G = C.map((c) => ({ ...c, m: [c] })), go = true;
  const near = (a, b) => {
    const dx = Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1), dy = Math.max(a.y0, b.y0) - Math.min(a.y1, b.y1), la = a.m.some((c) => long(c, S)), lb = b.m.some((c) => long(c, S));
    if (la && lb) return a.m.length + b.m.length < 3 && -dx > Math.min(a.x1 - a.x0, b.x1 - b.x0) * 0.75 && dy < S * 2.2 && Math.max(a.y1, b.y1) - Math.min(a.y0, b.y0) < S * 4;
    if (la || lb) return dx < 0 && dy < 0 && a.m.length + b.m.length < 3 && Math.min(a.px.length, b.px.length) < Math.max(a.px.length, b.px.length) * 0.15;
    return (dx < S * 0.9 && dy < S * 0.35) || (dx < 0 && dy < S * 1.1 && Math.max(a.y1, b.y1) - Math.min(a.y0, b.y0) < S * 3.8) || (dx < S * 1.5 && -dy > Math.min(a.y1 - a.y0, b.y1 - b.y0) * 0.5);
  };
  while (go) { go = false; for (let i = 0; i < G.length && !go; i++) for (let j = i + 1; j < G.length; j++) if (near(G[i], G[j])) { const a = G[i], b = G[j]; G[i] = { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1), px: a.px.concat(b.px), m: a.m.concat(b.m) }; G.splice(j, 1); go = true; break; } }
  return G;
}
/** what one group of strokes looks like: 'cresc', 'dim', 'slur', 'line', 'ring', 'breath-mark', 'accent', 'text' */
export function shape(g, w, S) {
  const W = g.x1 - g.x0 + 1, H = g.y1 - g.y0 + 1, col = Array.from({ length: W }, () => []); for (const i of g.px) col[(i % w) - g.x0].push((i / w) | 0);
  const T = col.map((c) => { if (!c.length) return null; c.sort((a, b) => a - b); let r = 1; for (let i = 1; i < c.length; i++) if (c[i] - c[i - 1] > 1) r++; return { a: c[0], b: c[c.length - 1], r, n: c.length }; }), K = T.filter(Boolean), at = (f, z) => { const l = T.slice(Math.floor(W * f), Math.max(Math.floor(W * f) + 1, Math.ceil(W * z))).filter(Boolean).map((c) => c.b - c.a - c.n / c.r).sort((a, b) => a - b); return l.length ? l[l.length >> 1] / S : 0; };
  const thick = K.map((c) => c.n / c.r).sort((a, b) => a - b)[K.length >> 1] || 1, clean = K.filter((c) => c.r <= 2).length / K.length, full = K.length / W, l = at(0, 0.2), m = at(0.4, 0.6), r = at(0.8, 1);
  // closed all around: how much of the frame cannot be reached from outside
  if (W > S * 1.8 && H > S * 1.8) { const on = new Set(g.px), seen = new Uint8Array(W * H), st = []; const push = (x, y) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const k = y * W + x; if (seen[k] || on.has((y + g.y0) * w + x + g.x0)) return; seen[k] = 1; st.push(k); }; for (let x = 0; x < W; x++) { push(x, 0); push(x, H - 1); } for (let y = 0; y < H; y++) { push(0, y); push(W - 1, y); } while (st.length) { const k = st.pop(), x = k % W, y = (k / W) | 0; push(x - 1, y); push(x + 1, y); push(x, y - 1); push(x, y + 1); } let inn = 0; for (const v of seen) if (!v) inn++; if (inn - g.px.length > W * H * 0.45) return 'ring'; }
  if (clean > 0.85 && full > 0.8 && W > S * 0.7 && W > H * 1.05) {
    const open = r - l; if (Math.abs(open) > (W > S * 2.2 ? 0.45 : 0.35) && Math.min(l, r) < Math.max(l, r) * 0.55 && m > Math.min(l, r) - 0.15 && m < Math.max(l, r) + 0.15) return open > 0 ? (W > S * 2 ? 'cresc' : 'text') : W > S * 2.6 ? 'dim' : 'accent';
    if (Math.max(l, m, r) < 0.45 && W > S * 1.2 && K.every((c) => c.b - c.a < S * 0.75)) { const y = (f) => { const q = T.slice(Math.floor(W * f), Math.floor(W * f) + Math.max(2, W * 0.08)).filter(Boolean); return q.reduce((s, c) => s + (c.a + c.b) / 2, 0) / Math.max(1, q.length); }, bow = Math.abs(y(0.46) - (y(0.02) + y(0.9)) / 2); return bow > S * 0.3 && W > S * 1.8 ? 'slur' : 'line'; }
  }
  if (W < S * 2.1 && H > S * 0.5 && H < S * 3 && g.px.length < thick * S * 6.5) {
    const rows = Array.from({ length: H }, () => []); for (const i of g.px) rows[((i / w) | 0) - g.y0].push(i % w); const runs = rows.map((c) => { c.sort((a, b) => a - b); let n = c.length ? 1 : 0; for (let i = 1; i < c.length; i++) if (c[i] - c[i - 1] > 1) n++; return n; }), top = runs.slice(0, Math.ceil(H * 0.5)).filter((n) => n === 2).length / Math.ceil(H * 0.5), low = runs.slice(Math.ceil(H * 0.75)).filter((n) => n < 2).length / Math.max(1, runs.slice(Math.ceil(H * 0.75)).length);
    if (runs.every((n) => n < 2) && W < H * 1.1) return 'breath-mark'; // a comma, a short stroke
    if (top > 0.6 && low > 0.7 && runs.every((n) => n < 3)) return 'breath-mark'; // a V or a tick
  }
  return 'text';
}
// the strokes themselves, small: one row of bits after the other
const bits = (g, w) => { const W = g.x1 - g.x0 + 1, H = g.y1 - g.y0 + 1, b = new Uint8Array(Math.ceil((W * H) / 8)); for (const i of g.px) { const k = (((i / w) | 0) - g.y0) * W + (i % w) - g.x0; b[k >> 3] |= 1 << (k & 7); } let s = ''; for (const v of b) s += String.fromCharCode(v); return btoa(s); };
export const strokesOf = (it) => { const s = atob(it.m), n = it.w * it.h, o = new Uint8Array(n); for (let k = 0; k < n; k++) o[k] = (s.charCodeAt(k >> 3) >> (k & 7)) & 1; return o; };
/** mask: 0/1 per point. Returns [{ x, y, w, h, k, m }] */
export function entries(mask, w, h, S) {
  const C = parts(mask, w, h, S * 0.3), out = []; if (C.length > 900) return [];
  for (const g of groups(C, S)) { const W = g.x1 - g.x0 + 1, H = g.y1 - g.y0 + 1; if (Math.max(W, H) < S * 0.55 || W > S * 60 || H > S * 14) continue; const k = shape(g, w, S); out.push({ x: g.x0, y: g.y0, w: W, h: H, k, m: bits(g, w) }); }
  return out.sort((a, b) => a.y - b.y || a.x - b.x).slice(0, 120);
}
/** beside, over or under a staff: { x0, y0, x1, y1 } */
export const atStaff = (c, staves, S) => staves.some((s) => { if (c.x1 < s.left - S * 5 || c.x0 > s.right + S) return false; const x = Math.max(s.left, Math.min(s.right, (c.x0 + c.x1) / 2)); return c.y1 > s.topAt(x) - S * 7 && c.y0 < s.botAt(x) + S * 7; });
/** pencil: ink (0 … 1 per point, 1 = as black as the print), clear of the staves and everywhere much paler than the print around it */
export function pencil(ink, w, h, staves, S) {
  const mask = new Uint8Array(w * h); for (let i = 0; i < mask.length; i++) if (ink[i] > 0.22) mask[i] = 1;
  const C = parts(mask, w, h, S * 0.45).map((c) => { const v = c.px.map((i) => ink[i]).sort((a, b) => b - a); return { ...c, top: v[Math.floor(v.length * 0.1)] }; }), dark = C.map((c) => c.top).sort((a, b) => a - b), print = dark[Math.floor(dark.length * 0.6)] || 0; if (print < 0.8) return []; // a pale print: nothing to be told apart
  const some = C.filter((c) => c.top < print * 0.62 && c.px.length > S * 1.2); if (some.length > Math.max(14, C.length * 0.04)) return []; // the other side of the paper shines through, a shadow
  const pale = some.filter((c) => atStaff(c, staves, S));
  const m = new Uint8Array(w * h); for (const c of pale) for (const i of c.px) m[i] = 1; return entries(m, w, h, S).filter((e) => e.k !== 'line' && Math.max(e.w, e.h) > S * 0.9);
}

/** the notes know which signs belong to them (e.hw = begins here, e.hwE = ends here); collected: [{ it, gi, ev, i, j }] */
export function found(sc) {
  const out = []; let gi = -1;
  for (const p of sc.parts) for (const s of p.staves) { gi++; const ends = new Map(); s.ev.forEach((e, i) => (e.hwE || []).forEach((id) => ends.set(id, i))); s.ev.forEach((e, i) => (e.hw || []).forEach((it) => out.push({ it, gi, part: p.name, ev: s.ev, i, j: ends.has(it.id) ? ends.get(it.id) : i }))); }
  return out;
}
export const forget = (sc) => { for (const p of sc.parts) for (const s of p.staves) for (const e of s.ev) { delete e.hw; delete e.hwE; } };
/** one of them into the piece: k = kind (KINDS), t = the words. Returns whether it found its place */
export function build(f, k, t = '') {
  const e = f.ev[f.i]; if (!e || !k) return false;
  const z = f.ev[Math.max(f.j, f.i)], next = () => { let j = f.i + 1; while (j < f.ev.length && (f.ev[j].rest || f.ev[j].gr)) j++; return f.ev[j]; };
  if (LONG.test(k)) { let b = z === e ? next() : z; if (!b || e.rest) return false; const [A, B, v] = k === 'slur' ? ['slS', 'slE', true] : ['hp', 'hpE', k]; if (e[A] || b[B]) return false; e[A] = v; b[B] = true; return true; }
  if (DYN.test(k)) { e.dyn = k; return true; }
  if (k === 'text') { t = t.trim(); if (!t) return false; e.txt = e.txt && e.txt !== t ? e.txt + ' ' + t : t; return true; }
  if (e.rest && k !== 'fermata') return false; const A = e.art || (e.art = []); if (!A.includes(k)) A.push(k); return true;
}
const WORDS = ['cresc.', 'decresc.', 'dim.', 'rit.', 'accel.', 'a tempo', 'Atem', 'atmen', 'leise', 'laut', 'leiser', 'lauter', 'schneller', 'langsamer', 'nicht atmen', 'warten', 'halten', 'absprechen', 'Solo', 'Tutti', 'Sopran', 'Alt', 'Tenor', 'Bass', 'legato', 'staccato', 'piano', 'forte', 'dolce', 'ruhig', 'weich', 'Achtung', 'Dirigent', 'alle', 'Frauen', 'Männer'];
/** what the text recognition read in handwriting: a dynamic sign, a word that singers write, or what it says itself: [kind, text] */
export function meaning(t) {
  const q = t.replace(/[^\p{L}\p{N}.,!? -]/gu, '').trim(), s = q.toLowerCase().replace(/[^\p{L}]/gu, ''); if (!s) return ['text', '']; if (DYN.test(s)) return [s, '']; if (/^(mt|mj|ml)$/.test(s)) return ['mf', ''];
  const D = (a, b) => { const P = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { let u = P[0]; P[0] = i; for (let j = 1; j <= b.length; j++) { const v = P[j]; P[j] = Math.min(P[j] + 1, P[j - 1] + 1, u + (a[i - 1] === b[j - 1] ? 0 : 1)); u = v; } } return P[b.length]; };
  let b = null, bd = 1e9; for (const w of WORDS) { const d = D(s, w.toLowerCase().replace(/[^\p{L}]/gu, '')); if (d < bd) { bd = d; b = w; } } return ['text', bd <= Math.floor(s.length * 0.3) ? b : q];
}

// ----- drawn in the app: the lines are known point by point, nothing has to be looked for in the picture -----
/** a point of the page as it came in (0 … 1) -> its place in the picture that was read (r.way, r.asked: js/omrnet.js, along) */
export function placer(r) {
  let { w, h } = r.asked; const F = [], turn = (q) => { q = ((q % 4) + 4) % 4; if (!q) return; const W = w, H = h; F.push(([x, y]) => (q === 1 ? [H - 1 - y, x] : q === 2 ? [W - 1 - x, H - 1 - y] : [y, W - 1 - x])); if (q % 2) [w, h] = [h, w]; };
  const w0 = w, h0 = h; turn(r.way[0]);
  if (r.way[1] || r.way[2]) { const c = Math.cos(r.way[1]), s = Math.sin(r.way[1]), sh = Math.tan(r.way[2]), a = w, b = h, W = Math.round(a * Math.abs(c) + b * (Math.abs(s) + Math.abs(sh))), H = Math.round(b * Math.abs(c) + a * Math.abs(s)); F.push(([x, y]) => { const u = x - a / 2, v = y - b / 2, dy = s * u + c * v; return [c * u - s * v + W / 2 + sh * dy, dy + H / 2]; }); w = W; h = H; }
  if (r.way[3]) turn(2); const k = r.img.w / w; return (x, y) => { let p = [x * w0, y * h0]; for (const f of F) p = f(p); return [p[0] * k, p[1] * k]; };
}
const STAMP = { '’': 'breath-mark', fermata: 'fermata', '>': 'accent', '–': 'tenuto', '•': 'staccato' };
/** list: the annotations of this page (js/docview.js) -> entries like those of coloured ink */
export function fromApp(r, list) {
  const at = placer(r), { w, h } = r.img, S = r.S, m = new Uint8Array(w * h), out = [];
  const line = (M, p) => { for (let i = 0; i < p.length; i++) { const [a, b] = p[i], [c, d] = p[i + 1] || p[i], n = Math.ceil(Math.max(Math.abs(c - a), Math.abs(d - b))) + 1; for (let k = 0; k <= n; k++) { const X = Math.round(a + ((c - a) * k) / n), Y = Math.round(b + ((d - b) * k) / n); for (const [e, f] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (X + e >= 0 && Y + f >= 0 && X + e < w && Y + f < h) M[(Y + f) * w + X + e] = 1; } } };
  const pts = (l) => { const o = []; for (let k = 0; k + 1 < l.length; k += 2) o.push(at(l[k], l[k + 1])); return o; }, known = (p, k, t) => { const M = new Uint8Array(w * h); line(M, p); const e = entries(M, w, h, S)[0]; if (e) out.push({ ...e, k, ...(t ? { t } : {}) }); };
  for (const a of list || []) {
    if (a.t === 'pen') line(m, pts(a.p));
    else if (a.t === 'shape' && /^(cresc|dim)$/.test(a.s)) { const [x, y, u, v] = a.p, X = Math.min(x, u), Z = Math.max(x, u), c = (y + v) / 2, g = Math.max(Math.abs(v - y), 0.012) / 2; known(pts(a.s === 'cresc' ? [Z, c - g, X, c, Z, c + g] : [X, c - g, Z, c, X, c + g]), a.s); }
    else if (a.t === 'stamp') { const s = String(a.s).trim(), k = STAMP[s] || (DYN.test(s) ? s : /\p{L}{2}/u.test(s) ? 'text' : ''); if (!k) continue; const [x, y] = at(a.x, a.y), z = S * 0.8; known([[x - z, y - z], [x + z, y - z], [x + z, y + z], [x - z, y + z], [x - z, y - z]], k, s.replace(/\s*\n\s*/g, ' ')); }
  }
  return [...entries(m, w, h, S), ...out];
}
