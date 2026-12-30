// "Oo" and "oo" under the notes (choir pieces): two letters alone in a wide gap are no words for the reader of texts, it
// leaves them out. They are found by their shape: two rings of ink side by side, nothing else next to them.
const med = (l) => l.sort((a, b) => a - b)[l.length >> 1];
/** the pairs of rings in a grey picture, letters about S high: [{ x0, x1, y0, y1, big }] (test: tests/silben.test.mjs) */
export function rings(g, w, h, S) {
  const v = []; for (let i = 0; i < g.length; i += 11) v.push(g[i]); if (v.length < 50) return []; v.sort((a, b) => a - b); const paper = v[Math.floor(v.length * 0.7)], ink = v[Math.floor(v.length * 0.003)]; if (paper - ink < 50) return [];
  const T = paper - (paper - ink) * 0.42, lab = new Int32Array(w * h), st = new Int32Array(w * h), C = [];
  // the line that holds the syllable touches the second ring: it goes, as far as nothing stands on it
  g = g.slice(); for (let y = 1; y < h - 1; y++) for (let x = 0; x < w; x++) {
    if (g[y * w + x] > T) continue; let e = x; while (e + 1 < w && g[y * w + e + 1] <= T) e++; if (e - x < S * 2) { x = e; continue; }
    for (let q = x; q <= e; q++) { let a = y, b = y; while (a > 0 && g[(a - 1) * w + q] <= T) a--; while (b < h - 1 && g[(b + 1) * w + q] <= T) b++; if (b - a > S * 0.4) continue; let free = true; for (let u = Math.max(0, Math.round(a - S * 1.1)); u < a && free; u++) if (g[u * w + q] <= T) free = false; if (free) for (let u = a; u <= b; u++) g[u * w + q] = 255; }
    x = e;
  }
  for (let i0 = 0; i0 < w * h; i0++) {
    if (lab[i0] || g[i0] > T) continue; const id = C.length + 1, o = { id, x0: w, x1: 0, y0: h, y1: 0, n: 0 }; let n = 0; st[n++] = i0; lab[i0] = id;
    while (n) { const q = st[--n], x = q % w, y = (q - x) / w; o.n++; if (x < o.x0) o.x0 = x; if (x > o.x1) o.x1 = x; if (y < o.y0) o.y0 = y; if (y > o.y1) o.y1 = y; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const X = x + a, Y = y + b, r = Y * w + X; if (X >= 0 && Y >= 0 && X < w && Y < h && !lab[r] && g[r] <= T) { lab[r] = id; st[n++] = r; } } }
    if (o.n > 3) C.push(o); else C.push({ ...o, tiny: true });
  }
  const ring = (o) => {
    const W = o.x1 - o.x0 + 1, H = o.y1 - o.y0 + 1; if (o.tiny || H < S * 0.6 || H > S * 2.1 || W < H * 0.72 || W > H * 1.25 || o.x0 < 1 || o.x1 > w - 2 || o.y0 < 1 || o.y1 > h - 2) return false;
    // from the middle outwards: white, then ink once, and the ink about as far away as on a round letter
    const cx = (o.x0 + o.x1) / 2, cy = (o.y0 + o.y1) / 2, th = []; for (let a = 0; a < 24; a++) {
      const dx = Math.cos((a * Math.PI) / 12), dy = Math.sin((a * Math.PI) / 12); let r = 0, on = -1, off = -1; for (; r < S * 1.6; r += 0.5) { const x = Math.round(cx + dx * r), y = Math.round(cy + dy * r), k = x >= 0 && y >= 0 && x < w && y < h && lab[y * w + x] === o.id; if (k && on < 0) on = r; if (!k && on >= 0) { off = r; break; } }
      if (on < 0 || off < 0) return false; const e = Math.hypot((dx * off) / (W / 2), (dy * off) / (H / 2)); if (e < 0.72 || e > 1.3 || on < Math.min(W, H) * 0.13) return false; th.push(off - on);
    }
    // nothing sticks out (a, d, q, 6, 9) and nothing stands inside (e, 8)
    let out = 0, inn = 0; for (let y = o.y0; y <= o.y1; y++) for (let x = o.x0; x <= o.x1; x++) { if (lab[y * w + x] !== o.id) continue; const e = Math.hypot((x - cx) / (W / 2), (y - cy) / (H / 2)); if (e > 1.22) out++; if (e < 0.3) inn++; }
    return out < o.n * 0.05 && inn < o.n * 0.03;
  };
  const R = C.filter(ring), out = [];
  for (const b of R) for (const a of R) {
    const hb = b.y1 - b.y0 + 1, ha = a.y1 - a.y0 + 1, gap = b.x0 - a.x1; if (a === b || gap < -1 || gap > hb * 0.55 || Math.abs(a.y1 - b.y1) > hb * 0.2 || ha < hb * 0.88 || ha > hb * 1.75) continue;
    // alone: no other letter close by (a comma, a hyphen or the line that holds the syllable may follow)
    if (C.some((q) => q !== a && q !== b && !q.tiny && q.y1 - q.y0 > hb * 0.5 && q.y1 > a.y0 && q.y0 < b.y1 && q.x1 > a.x0 - hb * 0.75 && q.x0 < b.x1 + hb * 0.75)) continue;
    out.push({ x0: a.x0, x1: b.x1, y0: Math.min(a.y0, b.y0), y1: Math.max(a.y1, b.y1), big: ha > hb * 1.15, h: hb });
  }
  return out;
}
/** looks between all lines of a page and adds what is missing to the words (out.lyr) */
export async function syllables(res, full, k, out, breath) {
  const st = res.staves, S0 = res.S, S = S0 / k, found = [];
  for (const sy of res.systems) for (const [j, i] of sy.staves.entries()) {
    const s = st[i], lo = st[sy.staves[j + 1]], x0 = Math.max(0, Math.round(s.left / k)), x1 = Math.min(full.w, Math.round(s.right / k + S * 2)), w = x1 - x0; if (w < S * 8 || s.one) continue; await breath();
    const xm = (s.left + s.right) / 2, room = Math.min(lo ? (lo.topAt(xm) - s.botAt(xm)) / S0 - 0.4 : 9, 9), H = Math.round(room * S); if (room < 2) continue; const g = new Uint8ClampedArray(w * H).fill(255), y0 = new Float32Array(w);
    for (let x = 0; x < w; x++) { y0[x] = s.botAt((x + x0) * k) / k + S * 0.4; for (let y = 0; y < H; y++) { const Y = y0[x] + y, q = Math.floor(Y), f = Y - q; if (q >= 0 && q < full.h - 1) g[y * w + x] = full.gray[q * full.w + x + x0] * (1 - f) + full.gray[(q + 1) * full.w + x + x0] * f; } }
    for (const r of rings(g, w, H, S)) {
      const a = (r.x0 + x0) * k, b = (r.x1 + x0) * k, y = y0[(r.x0 + r.x1) >> 1] * k + ((r.y0 + r.y1) / 2) * k; if (a < s.left + S0 * 2) continue;
      if ([s, lo].some((t) => t && t.H.some((n) => n.x > a - S0 * 0.6 && n.x < b + S0 * 0.6 && Math.abs(n.y - y) < S0 * 0.8))) continue; // two heads side by side
      found.push({ i, d: 0.4 + (r.y1 - r.h / 2) / S, w: { t: r.big ? 'Oo' : 'oo', x: (a + b) / 2, x0: a, x1: b, hy: false, c: 88 } });
    }
  }
  if (found.length < 2) return 0; const L = out.lyr; let n = 0;
  for (const i of new Set(found.map((f) => f.i))) {
    const mine = found.filter((f) => f.i === i), d = med(mine.map((f) => f.d));
    for (const f of mine) {
      if (Math.abs(f.d - d) > 1) continue; const at = (q) => q.x0 < f.w.x1 + S0 * 0.4 && q.x1 > f.w.x0 - S0 * 0.4;
      if (L.some((l) => (l.staff === i && !l.up ? Math.abs(l.d - f.d) < 1 : l.up && Math.abs(st[l.staff].botAt(f.w.x) + l.d * S0 - st[i].botAt(f.w.x) - f.d * S0) < S0) && l.w.some((q) => at(q) && /^[oOuU0Q]+/.test(q.t)))) continue; // it was read
      let l = L.find((q) => q.staff === i && !q.up && Math.abs(q.d - f.d) < 1); if (!l) { l = { staff: i, d, verse: 1, w: [] }; L.push(l); }
      l.w = [...l.w.filter((q) => !at(q)), f.w].sort((a, b) => a.x - b.x); n++;
    }
  }
  return n;
}
