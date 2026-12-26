// How far the reading of a document is, as a share of the TIME it takes. The steps the reading reports are not evenly spread
// (nothing for the first quarter of a page, then ten steps at once), so they are translated into time, and between two steps
// the clock goes on. How long a page takes on this device is learned and kept for the next scan. Pure functions, test:
// tests/fortschritt.test.mjs
const KEY = 'cantoro-scan-tempo';
// reported step -> share of the time of this part, measured: [notes, words]
const WARP = [[[0, 0], [0.03, 0.2], [0.12, 0.28], [0.3, 0.44], [0.5, 0.61], [0.66, 0.76], [0.8, 0.9], [0.93, 0.97], [1, 1]], [[0, 0], [0.05, 0.02], [0.23, 0.55], [0.53, 0.77], [0.62, 0.86], [0.8, 0.93], [0.9, 0.96], [1, 1]]];
const warp = (k, p) => { const W = WARP[k]; for (let i = 1; i < W.length; i++) if (p <= W[i][0]) { const [a, b] = W[i - 1], [c, d] = W[i]; return b + ((d - b) * (p - a)) / (c - a); } return 1; };
const USUAL = [[9000, 6000], [7500, 5500]]; // ms of a document's first page (the network is loaded) and of the others: [notes, words]
const good = (t) => Array.isArray(t) && t.length === 2 && t.every((q) => Array.isArray(q) && q.length === 2 && q.every((v) => v >= 200 && v <= 300000));
export function tempo(s = globalThis.localStorage) { try { const t = JSON.parse(s.getItem(KEY)); return good(t) ? t : USUAL; } catch (e) { return USUAL; } }

/** n pages; before: pages of the document that were read earlier; calm: one thing after the other, otherwise the words of a
 *  page are read beside the notes of the next. at(i, part, p): reported step, tick(): → { x: 0..1 shown, left: ms } */
export function fortschritt({ n, before = 0, calm = false, know = tempo(), now = () => performance.now() }) {
  const P = Array.from({ length: n }, () => [0, 1].map(() => ({ t: 0, w: 0, on: false, end: 0 }))), E = know.map((q) => q.slice());
  let last = now(), ran = 0, x = 0, held = false;
  const usual = (i, k) => E[i ? 1 : 0][k];
  // slower or faster than usual: what the finished parts say, and the one that is running
  const ratio = (k) => { let a = 0, b = 0; P.forEach((q, i) => { const s = q[k]; if (s.end) { a += s.end; b += usual(i, k); } else if (s.w > 0.35) { a += s.t; b += usual(i, k) * s.w; } }); return b ? a / b : null; };
  const rest = (i, k, r) => {
    const s = P[i][k], e = usual(i, k) * r[k]; if (s.end) return 0; if (!s.on) return e;
    const own = s.w > 0.05 ? s.t / s.w : e, all = e + (own - e) * Math.min(1, s.w * 1.3), q = s.t / all, f = Math.max(s.w, Math.min(s.w + 0.6, q < 0.85 ? q : 1 - 0.15 * Math.exp(-(q - 0.85) / 0.15)));
    return all * (1 - f);
  };
  const left = () => {
    const a = ratio(0), b = ratio(1), r = [a ?? b ?? 1, b ?? a ?? 1]; if (calm) return P.reduce((s, _, i) => s + rest(i, 0, r) + rest(i, 1, r), 0);
    let A = 0, B = 0, C = 0; for (let i = 0; i < n; i++) { A = Math.max(A, C) + rest(i, 0, r); C = B; B = Math.max(A, B) + rest(i, 1, r); } return Math.max(A, B); // not more than two pages at a time
  };
  const clock = () => { const t = now(), d = Math.min(3000, Math.max(0, t - last)); last = t; if (held) return 0; ran += d; for (const q of P) for (const s of q) if (s.on && !s.end) s.t += d; return d; };
  return {
    at(i, k, p) { clock(); const s = P[i][k]; s.on = true; s.w = Math.max(s.w, warp(k, Math.min(1, p))); if (p >= 1 && !s.end) s.end = Math.max(1, s.t); },
    hold(on) { clock(); held = !!on; },
    tick() {
      const d = clock(), l = left(), goal = ran / Math.max(1, ran + l); if (P.every((q) => q[0].end && q[1].end)) x = 1;
      else if (d) { const slow = (0.5 * d * (1 - x)) / Math.max(1500, l); x = Math.min(0.99, x + Math.max(slow, (goal - x) * (1 - Math.exp(-d / 600)))); } // never back, never quite still, no jumps
      const b = before / Math.max(1, before + n); return { x: b + (1 - b) * x, left: l };
    },
    /** what this scan taught about the device */
    learn(s = globalThis.localStorage) {
      const o = E.map((q) => q.slice()); let some = false; for (const g of [0, 1]) for (const k of [0, 1]) { const v = P.filter((q, i) => (i ? 1 : 0) === g).map((q) => q[k].end).filter((e) => e > 250); if (v.length) { some = true; o[g][k] = Math.round(know === USUAL ? v.reduce((a, c) => a + c, 0) / v.length : (o[g][k] + v.reduce((a, c) => a + c, 0) / v.length) / 2); } }
      if (some && know === USUAL && n === 1) o[1] = o[1].map((v, k) => Math.round((v * o[0][k]) / USUAL[0][k])); // one page only: the others in the same proportion
      if (some && good(o)) try { s.setItem(KEY, JSON.stringify(o)); } catch (e) { /* full */ } return o;
    },
  };
}
