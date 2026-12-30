// Signs over and under the notes that the network has no word for: marcato ^ and staccatissimo (a wedge or a drop). They
// stand free, so the picture itself tells: every spot of ink near a head outside the staff is looked at by its shape.
// And accents: wide ones, as in old prints, look like a short hairpin to the network.
export const ART = { on: true, accent: 3 };
const Z = 3; // looked at three times as fine as the picture: the signs are only a few dots wide

function patch(img, x0, y0, x1, y1) {
  const W = Math.round((x1 - x0) * Z), H = Math.round((y1 - y0) * Z), v = new Float32Array(W * H), g = img.gray, w = img.w, h = img.h;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = x0 + i / Z, y = y0 + j / Z, a = Math.floor(x), b = Math.floor(y); if (a < 0 || b < 0 || a + 1 >= w || b + 1 >= h) continue;
    const p = x - a, q = y - b, k = b * w + a; v[j * W + i] = 1 - (g[k] * (1 - p) * (1 - q) + g[k + 1] * p * (1 - q) + g[k + w] * (1 - p) * q + g[k + w + 1] * p * q) / 255;
  }
  return { v, W, H };
}
function spots({ v, W, H }, T) {
  const seen = new Uint8Array(W * H), out = [];
  for (let s = 0; s < v.length; s++) if (!seen[s] && v[s] > T) {
    const st = [s], px = []; seen[s] = 1; let x0 = W, x1 = 0, y0 = H, y1 = 0;
    while (st.length) { const q = st.pop(), x = q % W, y = (q - x) / W; px.push(q); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, r = Y * W + X; if (X >= 0 && Y >= 0 && X < W && Y < H && !seen[r] && v[r] > T) { seen[r] = 1; st.push(r); } } }
    out.push({ x0, x1, y0, y1, px, side: !x0 || x1 === W - 1, top: !y0, low: y1 === H - 1 });
  }
  return out;
}
// what a free-standing spot is; s: space of the staff in dots of the patch, up: it stands above the note
export function shapeOf(c, W, s, up, v = null, deep = 0) {
  const w = (c.x1 - c.x0 + 1) / s, h = (c.y1 - c.y0 + 1) / s; if (h < 0.4 || h > 1.7 || w < 0.18 || w > 1.9) return null;
  const n = c.y1 - c.y0 + 1, rows = [...Array(n)].map(() => []); c.px.forEach((q) => rows[Math.floor(q / W) - c.y0].push(q % W));
  const y0 = c.y0, R = rows.map((l, j) => { l.sort((a, b) => a - b); let runs = 1; for (let i = 1; i < l.length; i++) if (l[i] - l[i - 1] > Math.max(1, s * 0.06)) runs++;
    // two legs: a lighter place between two dark ones, also where the picture is too blurred for a clear gap
    let two = runs === 2; if (v && !two && l.length > 4) { const o = (y0 + j) * W; let m = l[0]; for (const x of l) if (v[o + x] > v[o + m]) m = x; for (const d of [-1, 1]) { let lo = v[o + m], hi = 0; for (let x = m + d; x >= l[0] && x <= l[l.length - 1]; x += d) { if (v[o + x] < lo) lo = v[o + x]; hi = Math.max(hi, v[o + x] - lo); } if (hi > deep) two = true; } }
    return { a: l[0], b: l[l.length - 1], n: l.length, runs, two, w: l[l.length - 1] - l[0] + 1 }; }), mid = (c.x0 + c.x1) / 2, full = c.x1 - c.x0 + 1;
  if (!up) R.reverse(); // from the far end to the note
  const part = (f, u) => R.slice(Math.floor(f * n), Math.max(Math.floor(f * n) + 1, Math.ceil(u * n))), mean = (f, u, k = (r) => r.w) => { const l = part(f, u); return l.reduce((q, r) => q + k(r), 0) / l.length; };
  const share = (f, u, k) => { const l = part(f, u); return l.filter(k).length / l.length; }, fill = c.px.length / (full * n), wa = mean(0, 0.12), wb = mean(0.2, 0.4), wc = mean(0.45, 0.65), wd = mean(0.72, 0.9);
  // ^ : opens evenly towards the note, two legs from there on, often one thin and one thick (an A has a bar between them, a triangle is closed)
  if (w > 0.5 && h > 0.45 && w / h > 0.5 && w / h < 2.2 && wa < full * 0.5 && wb > wa * 1.15 && wc > wb * 1.1 && wd > wc * 0.97 && wd > full * 0.7 && Math.abs(mean(0, 0.12, (r) => (r.a + r.b) / 2) - mid) < full * 0.2
    && mean(0.72, 0.9, (r) => r.a) < mean(0.2, 0.4, (r) => r.a) - full * 0.03 && mean(0.72, 0.9, (r) => r.b) > mean(0.2, 0.4, (r) => r.b) + full * 0.1 && share(0, 0.25, (r) => !r.two) > 0.8 && share(0.62, 0.86, (r) => r.two) > 0.7) {
    const k = R.findIndex((r) => r.two), l = R.slice(k, Math.floor(n * 0.84)); if (l.filter((r) => !r.two).length <= l.length * 0.12) return 'strong-accent';
  }
  // wedge, drop: closed, broad at the far end, pointed towards the note
  if (w < 0.75 && h > 0.55 && h / w > 1.12 && h < 1.45 && fill > 0.4 && fill < 0.86 && share(0.08, 0.92, (r) => r.runs === 1 && Math.abs((r.a + r.b) / 2 - mid) < Math.max(full * 0.17, s * 0.09)) > 0.9) { const o = mean(0.06, 0.36), m = mean(0.36, 0.64), d = mean(0.72, 0.96); if (o > d * 1.4 && m > d * 1.1 && o > m) return 'staccatissimo'; }
  return null;
}
/** a drop above one single note is a letter (the f of a chord, the l of a word): the real ones come in rows, all of one size */
export const inRows = (L) => L.filter((o) => o.k !== 'staccatissimo' || L.some((q) => q !== o && q.k === o.k && q.st === o.st && Math.abs(q.h - o.h) < Math.max(q.h, o.h) * 0.3)).map(({ x, y, k, v }) => ({ x, y, k, v }));
/** all such signs of a page: [{ x, y, k, v }], in the way of the other articulations */
export function wedges(img, staves) {
  const out = []; if (!ART.on) return out;
  for (const st of staves) {
    const s = st.s, cols = []; for (const h of [...st.H].sort((a, b) => a.x - b.x)) { const c = cols[cols.length - 1]; if (c && h.x - c.x < s * 0.6) { c.y0 = Math.min(c.y0, h.y); c.y1 = Math.max(c.y1, h.y); } else cols.push({ x: h.x, y0: h.y, y1: h.y }); }
    for (const c of cols) for (const up of [true, false]) {
      const t = st.topAt(c.x), b = st.botAt(c.x), r = s * 1.9, near = up ? Math.min(t - s * 0.13, c.y0 - s * 0.55) : Math.max(b + s * 0.13, c.y1 + s * 0.55), y0 = up ? near - s * 5 : near, y1 = up ? near : near + s * 4;
      const P = patch(img, c.x - r, y0, c.x + r, y1); if (P.W < 5 || P.H < 5) continue;
      const l = Float32Array.from(P.v).sort(), paper = l[l.length >> 2], ink = l[Math.floor(l.length * 0.995)]; if (ink - paper < 0.22) continue;
      const z = s * Z;
      for (const T of [0.3, 0.45]) for (const [q, L] of spots(P, paper + (ink - paper) * T).filter((o) => o.px.length > z * z * 0.02).map((o, i, a) => [o, a])) {
        if (q.side || (up ? q.top : q.low)) continue; const k = shapeOf(q, P.W, z, up, P.v, (ink - paper) * 0.05); if (!k || (k !== 'strong-accent' && (up ? q.low : q.top))) continue; // the ^ often stands on the top line of the staff
        const x = c.x - r + (q.x0 + q.x1) / 2 / Z, y = y0 + (q.y0 + q.y1) / 2 / Z; if (Math.abs(x - c.x) > s * 0.8) continue;
        // letters stand side by side, these signs do not
        const h = q.y1 - q.y0; if (L.some((o) => o !== q && Math.min(o.y1, q.y1) - Math.max(o.y0, q.y0) > h * 0.4 && o.y1 - o.y0 > z * 0.4 && o.y1 - o.y0 < z * 2.6 && Math.max(o.x0 - q.x1, q.x0 - o.x1) < z * 0.75)) continue;
        if (!out.some((o) => Math.abs(o.x - x) < s * 0.4 && Math.abs(o.y - y) < s * 0.4)) out.push({ x, y, k, v: 1, st, h: h / z });
      }
    }
  }
  return out;
}
/** accents that were taken for short hairpins: > that is no longer than a wide accent and stands right at one note */
export function shortHairs(marks, staves, S) {
  const keep = [], arts = marks.arts;
  for (const h of marks.hair) {
    const l = h.x1 - h.x0, m = (h.x0 + h.x1) / 2, acc = arts.find((a) => a.k === 'accent' && a.x > h.x0 - S * 0.6 && a.x < h.x1 + S * 0.6 && Math.abs(a.y - h.y) < S * 0.8);
    if (h.type !== 'dim' || l > S * ART.accent) { keep.push(h); continue; }
    if (acc) continue;
    if (staves.some((st) => st.H.some((q) => Math.abs(q.x - m) < S * 1.15 && Math.abs(q.y - h.y) < S * 6.5))) arts.push({ x: m, y: h.y, k: 'accent', v: h.s }); else keep.push(h);
  }
  marks.hair = keep;
}
