// Small checks in the picture for what the network takes for notes or accidentals in dense music: to which of two staves a
// head between them belongs, the note of a metronome mark ("♩ = 100"), and the wavy line of an arpeggio.
const px = (img, x, y) => { const i = Math.round(x), j = Math.round(y); return i >= 0 && j >= 0 && i < img.w && j < img.h ? img.gray[j * img.w + i] : 255; };

// the ledger lines a head needs to belong to this staff: how many of them are there (0 … 1)
function ladder(img, h, st) {
  const s = st.s, t = st.topAt(h.x), b = st.botAt(h.x), up = h.y < t, n = Math.floor((up ? t - h.y : h.y - b) / s + 0.3); if (n < 1) return 1;
  let on = 0; for (let k = 1; k <= n; k++) {
    const y = up ? t - k * s : b + k * s; let best = 0;
    for (let j = -s * 0.25; j <= s * 0.25; j++) { const e = [-1, 1].map((d) => { let c = 0; for (const u of [0.72, 0.8, 0.88]) { const x = h.x + d * u * s; c += Math.min(px(img, x, y + j - s * 0.32), px(img, x, y + j + s * 0.32)) - px(img, x, y + j); } return c / 3; }); best = Math.max(best, Math.min(...e)); }
    if (best > Math.max(12, st.lineE * 0.4)) on++;
  }
  return on / n;
}
/** (head, its nearest staff) -> the staff on the other side if only that one has the ledger lines for it, else null */
export function between(img, staves, S) {
  return (h, st) => {
    const t = st.topAt(h.x), b = st.botAt(h.x), up = h.y < t, d = up ? t - h.y : h.y - b; if (d < S * 2.4) return null;
    const o = staves.filter((q) => q !== st && h.x > q.left && h.x < q.right).map((q) => ({ q, d: up ? h.y - q.botAt(h.x) : q.topAt(h.x) - h.y })).filter((q) => q.d > 0 && q.d < S * 9).sort((p, q) => p.d - q.d)[0];
    if (!o) return null; const a = ladder(img, h, st), c = ladder(img, h, o.q); return c > 0.7 && a < 0.35 ? o.q : null;
  };
}

/** Above the staff, an equals sign beside the head: a metronome mark or "♪ = ♪", no note to play */
export function equalSign(img, h, s, st) {
  const top = st.topAt(h.x); if (h.posF < -1.6 && ladder(img, h, st) > 0.6) return false; // stands on its ledger lines: a real note
  const y0 = h.y - s * 1.8, y1 = Math.min(h.y + s * 0.9, top - s * 0.25); if (y1 - y0 < s) return false;
  const l = []; for (let y = y0; y <= y1; y++) l.push(px(img, h.x, y)); const ink = Math.min(...l), E = ink + (255 - ink) * 0.55;
  const two = (x) => { const r = []; let a = null; for (let y = y0; y <= y1; y++) { const on = px(img, x, y) < E; if (on && a == null) a = y; if (!on && a != null) { r.push([a, y]); a = null; } } if (a != null) r.push([a, y1]); return r.length === 2 && r.every(([p, q]) => q - p < s * 0.45) && r[1][0] - r[0][1] > s * 0.12 && r[1][0] - r[0][1] < s * 0.75 ? r : null; };
  // stands free: nothing but paper on both sides, no stem, no head, no digit that touches it
  const blank = (x) => { for (let y = y0; y <= y1; y++) if (px(img, x, y) < E) return false; return true; };
  for (const d of [1, -1]) for (let u = 0.9; u < 3.6; u += 0.5 / s) {
    const at = (w) => h.x + d * w * s; if (!blank(at(u)) || !two(at(u + 1.5 / s))) continue; // the first column after a gap
    let w = u + 1.5 / s, n = 0; const r0 = two(at(w)); for (let r; (r = two(at(w))) && Math.abs(r[0][0] - r0[0][0]) < s * 0.13 && Math.abs(r[1][1] - r0[1][1]) < s * 0.13; w += 0.5 / s) n += 0.5;
    if (n > s * 0.5 && n < s * 1.9 && [0.5, 1, 1.5, 2].some((z) => blank(at(w + z / s)))) return true;
  }
  return false;
}

/** The wavy line in front of a broken chord: much taller than any accidental */
export function wiggle(img, q, s) {
  const l = []; for (let v = -1; v <= 1; v += 0.1) for (let u = -0.5; u <= 0.5; u += 0.1) l.push(px(img, q.x + u * s, q.y + v * s)); l.sort((a, b) => a - b);
  const ink = l[Math.floor(l.length * 0.05)], E = ink + (l[Math.floor(l.length * 0.9)] - ink) * 0.5;
  const row = (y) => { for (let u = -0.4; u <= 0.4; u += 0.1) if (px(img, q.x + u * s, y) < E) return true; return false; };
  const go = (d) => { let gap = 0, end = q.y; for (let y = q.y; Math.abs(y - q.y) < s * 5; y += d) { if (row(y)) { end = y; gap = 0; } else if (++gap > s * 0.25) break; } return Math.abs(end - q.y); };
  return go(1) + go(-1) > s * 3.5;
}
