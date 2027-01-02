// 64ths: the network knows nothing shorter than a 32nd and reports both as "32nd". So the beams (or flags) of these
// notes are looked at once more in the picture. In old prints they often run into one black block, counting them is not
// enough: what counts is how deep the block at the end of the stem is. In spaces of the staff: three beams about 2.1,
// four 2.7 to 3.4. A 64th rest measures about 4.9 spaces, a 32nd rest 3.9.
export const BALKEN = { on: true, note: 2.6, rest: 4.4, soft: 0.05 };

const dark = (img, x, y) => { const i = Math.floor(x), j = Math.floor(y); if (i < 0 || j < 0 || i + 1 >= img.w || j + 1 >= img.h) return 0; const a = x - i, b = y - j, p = j * img.w + i, g = img.gray; return 1 - (g[p] * (1 - a) * (1 - b) + g[p + 1] * a * (1 - b) + g[p + img.w] * (1 - a) * b + g[p + img.w + 1] * a * b) / 255; };
const sure = (x, at) => { const v = 1 / (1 + Math.exp((at - x) / BALKEN.soft)); return v < 0.02 ? 0 : Math.min(0.98, v); };

// where ink begins around a sign: photos are lighter here and darker there
export function edge(img, q, s) {
  const l = []; for (let v = -3; v <= 3; v += 0.5) for (let u = -1.6; u <= 1.6; u += 0.4) l.push(dark(img, q.x + u * s, q.y + v * s)); l.sort((a, b) => a - b);
  const paper = l[Math.floor(l.length * 0.15)], ink = l[Math.floor(l.length * 0.95)]; return paper + (ink - paper) * 0.5;
}
// the beams at the stem of a head: { depth in spaces (0: no stem or none found), x of the stem, y0/y1 the block }; d = -1 stem up, 1 stem down
export function beamDepth(img, h, s, d) {
  const step = 0.5, E = edge(img, h, s); let best = null;
  for (let u = 0.3; u <= 0.95; u += 0.05) { // the stem stands right of the head when it goes up, left when it goes down
    const x = h.x - d * u * s; let y = h.y + d * s * 0.6, gap = 0, end = y;
    for (; Math.abs(y - h.y) < s * 9; y += d * step) { if (dark(img, x, y) > E * 0.9) { end = y; gap = 0; } else if ((gap += step) > s * 0.16) break; }
    const l = Math.abs(end - h.y); if (!best || l > best.l + 0.5) best = { l, a: x, b: x, end }; else if (l > best.l - 1.5) best.b = x;
  }
  if (!best || best.l < s * 2) return { depth: 0 };
  const xs = (best.a + best.b) / 2; let depth = 0, inner = best.end;
  for (const u of [-0.55, -0.42, -0.3, 0.3, 0.42, 0.55]) { // beside the stem, on either side: a beam may end here
    const x = xs + u * s, runs = []; let a = null;
    for (let y = best.end + d * s * 0.5; -d * (y - best.end) < Math.min(best.l - s * 0.62, s * 4.2); y -= d * step) { const on = dark(img, x, y) > E; if (on && a == null) a = y; if (!on && a != null) { runs.push([a, y]); a = null; } }
    if (a != null) runs.push([a, a]); // runs into something else: does not count
    const B = runs.filter(([p, q]) => Math.abs(q - p) > s * 0.3); if (!B.length || Math.abs(B[0][0] - best.end) > s * 0.9) continue;
    let z = B[0][1]; for (const [p, q] of B.slice(1)) { if (Math.abs(p - z) > s * 0.62) break; z = q; }
    const q = Math.abs(z - B[0][0]) / s; if (q > depth) { depth = q; inner = z; }
  }
  return { depth, x: xs, y0: Math.min(best.end, inner), y1: Math.max(best.end, inner) };
}
// height of a rest in spaces; staff lines are left out (dark right across)
export function restHeight(img, r, s) {
  const E = edge(img, r, s);
  const row = (y) => { let n = 0, k = 0, c = 0; for (let u = -1; u <= 1; u += 0.1) { n++; if (dark(img, r.x + u * s, y) > E) { k++; if (Math.abs(u) < 0.75) c++; } } return k / n > 0.7 ? null : c > 0; }; // the neighbour may stand close by
  const go = (d) => { let gap = 0, end = r.y; for (let y = r.y; Math.abs(y - r.y) < s * 3.5; y += d * 0.5) { const q = row(y); if (q) { end = y; gap = 0; } else if (q === false && (gap += 0.5) > s * 0.2) break; } return end; };
  return Math.abs(go(1) - go(-1)) / s;
}
/** Marks heads and rests that are 64ths: q.x4 = how sure (0 … 1), h.sx = where its stem stands */
export function fourBeams(img, staves) {
  if (!BALKEN.on) return;
  for (const st of staves) {
    const within = (o, b) => o.y > b.y0 - st.s * 0.2 && o.y < b.y1 + st.s * 0.2; let B = [];
    for (const h of st.H) { if (h.p.t < 0.25) continue; const d = h.attr.up >= h.attr.down ? -1 : 1, b = beamDepth(img, h, st.s, d), f = sure(b.depth, BALKEN.note); if (f) B.push({ ...b, h, d, f }); }
    // heads of the same kind right above or below the note are its own chord: then that was taken for a block
    B = B.filter((b) => !st.H.some((o) => o !== b.h && Math.abs(o.x - b.h.x) < st.s * 0.4 && within(o, b) && (o.k === b.h.k || b.h.p[o.k] > 0.2)));
    for (const b of B) { b.h.x4 = b.f; b.h.sx = b.x; }
    // the black block of four beams looks like a head now and then: on the wrong side of the stem, between two notes
    if (B.length) st.H = st.H.filter((o) => o.x4 || !B.some((b) => { const u = -b.d * (o.x - b.x); return b.f > 0.5 && u > st.s * 0.3 && u < st.s * 1.15 && within(o, b); }));
    for (const r of st.R) { if (r.p.Rt < 0.25) continue; const f = sure(restHeight(img, r, st.s), BALKEN.rest); if (f) r.x4 = f; }
  }
}
// the end of a stem, also of a thin and pale one (small or blurred pictures): it has to be darker than the paper on both sides
export function stemEnd(img, h, s, d, max = 9) {
  const l = []; for (let v = -3; v <= 3; v += 0.5) for (let u = -1.6; u <= 1.6; u += 0.4) l.push(dark(img, h.x + u * s, h.y + v * s)); l.sort((a, b) => a - b);
  const paper = l[Math.floor(l.length * 0.15)], ink = l[Math.floor(l.length * 0.95)] - paper, step = 0.5, on = (x, y) => { const c = dark(img, x, y); return c > paper + ink * 0.5 || (c > paper + ink * 0.18 && c - Math.min(dark(img, x - s * 0.35, y), dark(img, x + s * 0.35, y)) > ink * 0.12); };
  let best = null; for (let u = 0.3; u <= 0.95; u += 0.05) {
    const x = h.x - d * u * s; let y = h.y + d * s * 0.6, gap = 0, end = y, sum = 0;
    for (; Math.abs(y - h.y) < s * max; y += d * step) { if (on(x, y)) { end = y; gap = 0; sum += dark(img, x, y); } else if ((gap += step) > s * 0.2) break; }
    const n = Math.abs(end - h.y); if (n >= s * 2 && (!best || n > best.n + s * 0.25 || (n > best.n - s * 0.25 && sum / n > best.k))) best = { n, x, end, k: sum / n };
  }
  return best;
}
// how much of the straight line between the ends of two stems is ink. A beam is half a space thick, a staff line that happens to run there is not
export function beamInk(img, a, b, d, s) {
  const n = Math.max(8, Math.round((b.x - a.x) / s * 3)), E = Math.max(a.E, b.E); let on = 0;
  for (let k = 1; k < n; k++) { const x = a.x + ((b.x - a.x) * k) / n, y = a.end + ((b.end - a.end) * k) / n; if ([0, 0.15, -0.15, 0.3, -0.3, 0.45].some((u) => dark(img, x, y - d * s * (0.13 + u)) > E && dark(img, x, y - d * s * (0.37 + u)) > E)) on++; }
  return on / (n - 1);
}
// stems that hang on one beam, whatever their heads were read as: [[{ x, end, d, h: [heads] }, …], …], at least two each
function beamGroups(img, heads, s) {
  const stems = [], out = [];
  for (const h of [...heads].sort((a, b) => a.x - b.x)) {
    const d = h.attr.up >= h.attr.down ? -1 : 1, b = stemEnd(img, h, s, d); if (!b) continue;
    const o = stems.find((q) => q.d === d && Math.abs(q.x - b.x) < s * 0.45); if (o) { o.h.push(h); if (d * (b.end - o.end) > 0) o.end = b.end; } else stems.push({ x: b.x, end: b.end, d, h: [h], E: edge(img, h, s) });
  }
  for (const d of [-1, 1]) {
    let g = []; const l = stems.filter((q) => q.d === d), done = () => { if (g.length > 1) out.push(g); g = []; };
    l.forEach((a, i) => { g.push(a); const b = l[i + 1]; if (!b || b.x - a.x > s * 14 || beamInk(img, a, b, d, s) < 0.85) done(); });
  }
  return out;
}
/** Which notes hang on one beam: h.bj = 1 (joined to the next note on the right), 0 (the beam ends here); not set if it cannot be told.
    Shows where a group of five, six or seven begins and ends (js/omrscore.js) */
export function beamLinks(img, staves) {
  for (const st of staves) {
    const s = st.s, stems = [];
    for (const h of [...st.H].sort((a, b) => a.x - b.x)) {
      if (h.k === 'grace' || h.p.e + h.p.s + h.p.t < 0.5) continue; const d = h.attr.up >= h.attr.down ? -1 : 1, b = stemEnd(img, h, s, d); if (!b) { stems.push({ x: h.x, d, none: true }); continue; }
      const o = stems.find((q) => q.d === d && !q.none && Math.abs(q.x - b.x) < s * 0.45); // the heads of a chord share a stem
      if (o) { o.h.push(h); if (d * (b.end - o.end) > 0) o.end = b.end; } else stems.push({ x: b.x, end: b.end, d, h: [h], E: edge(img, h, s) });
    }
    const ink = (a, b, d) => beamInk(img, a, b, d, s);
    for (const d of [-1, 1]) {
      const l = stems.filter((q) => q.d === d), far = (a, b) => !b || b.x - a.x > s * 14, put = (a, v) => a.h.forEach((h) => { h.bj = v; });
      // the figure of the group is printed at the beam, right where the stem in the middle ends: that stem looks too long
      for (let i = 0; i + 2 < l.length; i++) {
        const [a, m, b] = l.slice(i, i + 3); if (a.none || m.none || b.none || far(a, m) || far(m, b)) continue; const y = a.end + ((b.end - a.end) * (m.x - a.x)) / (b.x - a.x), over = d * (m.end - y);
        if (over > s * 0.3 && over < s * 3.5 && ink(a, b, d) > 0.85) m.end = y;
      }
      l.forEach((a, i) => { const b = l[i + 1]; if (a.none || (b && b.none)) return; const f = far(a, b) ? 0 : ink(a, b, d); if (f > 0.85) put(a, 1); else if (f < 0.6) put(a, 0); });
    }
  }
}

/** Handwriting only: heads are often tiny there, the network finds them but takes some in the middle of a beam for quarter or
    grace notes. What hangs on a beam is an eighth or shorter: such a head gets the value of the others on the same beam */
export function beamValues(img, staves) {
  let n = 0;
  for (const st of staves) {
    const s = st.s, short = (h) => h.p.e + h.p.s + h.p.t, G = beamGroups(img, st.H.filter((h) => h.k !== 'w'), s);
    for (const g of G) {
      const H = g.flatMap((q) => q.h), sure = H.filter((h) => h.k !== 'grace' && short(h) > 0.5 && short(h) > h.p.q + h.p.h); if (!sure.length || sure.length < H.length * 0.34) continue;
      const m = {}; for (const v of ['e', 's', 't']) m[v] = sure.reduce((a, h) => a + h.p[v], 0) / sure.length; const best = m.e >= m.s && m.e >= m.t ? 'e' : m.s >= m.t ? 's' : 't';
      for (const h of H) if (!sure.includes(h)) { const own = short(h) > 0.45 ? h.p : null, p = { ...h.p, h: 0.02, q: 0.05, grace: 0 }; for (const v of ['e', 's', 't']) p[v] = Math.max(0.02, own ? (own[v] + m[v]) / 2 : m[v]); h.p = p; h.k = best; n++; }
    }
  }
  return n;
}

/** Two dots behind a note or rest: the network only says "dotted". h.dd = 1 (a second dot beside the first), 0 (only one), not set where no dot was found */
export function twoDots(img, staves) {
  for (const st of staves) for (const h of [...st.H, ...st.R]) {
    if (h.k === 'grace' || !(h.attr.dot > 0.35)) continue;
    const s = st.s, E = edge(img, h, s), ink = (x, y) => dark(img, x, y) > E;
    // a dot: dark in the middle, paper all around it. Gives its middle
    const dot = (x0, y0, r, need) => {
      let n = 0, sx = 0, sy = 0, x = x0, y = y0;
      for (let pass = 0; pass < 3; pass++) { // the window may have caught only a part of it: once more around its middle
        n = sx = sy = 0; for (let v = -r; v <= r; v += 0.08) for (let u = -r; u <= r; u += 0.08) if (ink(x + u * s, y + v * s)) { n++; sx += u; sy += v; } if (!n) return null; x += (sx / n) * s; y += (sy / n) * s;
      }
      const a = n * 0.0064; if (a < 0.05 || a > 0.4 || !ink(x, y)) return null;
      let free = 0; for (let k = 0; k < 12; k++) { const w = (k * Math.PI) / 6; if (!ink(x + Math.cos(w) * s * 0.36, y + Math.sin(w) * s * 0.36)) free++; } return free >= need ? { x, y, a } : null;
    };
    let one = null; for (const v of [0, -0.5, 0.5]) { for (let u = 0.85; u <= 1.9 && !one; u += 0.1) one = dot(h.x + u * s, h.y + v * s, 0.3, 11); if (one) break; }
    if (!one) continue; let two = null; for (let u = 0.5; u <= 1.1 && !two; u += 0.1) { const q = dot(one.x + u * s, one.y, 0.3, 12); if (q && Math.abs(q.y - one.y) < s * 0.12 && q.x - one.x > s * 0.45 && q.a > one.a * 0.65 && q.a < one.a * 1.5) two = q; }
    h.dd = two ? 1 : 0;
  }
}
