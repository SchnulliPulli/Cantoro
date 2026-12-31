// Schlagzeug lesen (js/omrtrommel.js): Schlüssel, Kreuzköpfe und Zuordnung, gezeichnet in ein leeres Bild, S = 10 Punkte
import assert from 'node:assert/strict';
import { drumClef, drumStaves, drumsOf } from '../js/omrtrommel.js';
const w = 400, h = 160, S = 10, TOP = 60;
const paint = (lines) => {
  const gray = new Uint8Array(w * h).fill(255);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (const [a, b, c, d, r] of lines) {
    const l = (c - a) ** 2 + (d - b) ** 2, t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / l)), e = Math.hypot(x - a - t * (c - a), y - b - t * (d - b)) - r;
    if (e < 0.5) gray[y * w + x] = Math.min(gray[y * w + x], e < -0.5 ? 0 : 255 * (e + 0.5));
  }
  return { gray, w, h };
};
const five = [0, 1, 2, 3, 4].map((k) => [10, TOP + k * S, 390, TOP + k * S, 0.5]);
const block = (x) => { const o = []; for (let i = 0; i < 4; i++) o.push([x + i, TOP + S, x + i, TOP + 3 * S, 0.6]); return o; };
const clef = [...block(20), ...block(28)];
const cross = (x, pos) => { const y = TOP + pos * S / 2; return [[x - 4.5, y - 4.5, x + 4.5, y + 4.5, 0.7], [x - 4.5, y + 4.5, x + 4.5, y - 4.5, 0.7], [x + 5, y - 4, x + 5, y - 34, 0.6]]; };
const staff = () => ({ s: S, left: 10, right: 390, topAt: () => TOP, botAt: () => TOP + 4 * S, posAt: (x, y) => (y - TOP) / (S / 2), H: [], A: [{ x: 60 }], R: [], C: [], D: [], cand: [], bars: [390] });
assert.ok(drumClef(paint([...five, ...clef]), staff()), 'zwei Balken: Schlagzeugschlüssel');
assert.equal(drumClef(paint([...five, ...block(20)]), staff()), null, 'ein Balken allein');
assert.equal(drumClef(paint([...five, [22, 45, 22, 115, 3], [32, 45, 32, 115, 1]]), staff()), null, 'durchgehende Striche (C-Schlüssel, Klammer)');
assert.equal(drumClef(paint(five), staff()), null, 'leere Zeile');
{ // Kreuze auf einer Schlagzeugzeile werden Köpfe, auf jeder anderen Zeile sieht hier niemand nach
  const xs = [100, 150, 200, 250], im = paint([...five, ...clef, ...xs.flatMap((x) => cross(x, -1))]), st = staff(); drumStaves(im, [st]);
  assert.ok(st.perc, 'Schlagzeugzeile'); assert.equal(st.A.length, 0, 'keine Vorzeichen'); assert.deepEqual(st.H.map((q) => [Math.round(q.x / 10) * 10, q.pos, q.hd]).sort((a, b) => a[0] - b[0]), xs.map((x) => [x, -1, 'x']), 'vier Kreuze');
  const o = staff(); drumStaves(paint([...five, ...xs.flatMap((x) => cross(x, -1))]), [o]); assert.ok(!o.perc && !o.H.length && o.A.length === 1, 'ohne Schlüssel bleibt alles, wie es war');
  const b = staff(); b.C = [{ k: 'F', x: 24, y: 70, v: 0.6 }]; assert.equal(drumStaves(im, [b]), 0, 'das Netz sieht einen Bassschlüssel: kein Schlagzeug'); assert.ok(!b.perc);
}
{ // Platz und Form → Trommel, zwei Gewohnheiten beim Hi-Hat
  const X = (pos, hd = 'x') => ({ pos, hd }), N = (pos) => ({ pos }), a = drumsOf([X(-1), X(-1), X(-1)]), b = drumsOf([X(1), X(1), X(1), X(0)]);
  assert.deepEqual([a(X(-1)), a(X(-2)), a(N(3)), a(N(7)), a(X(9)), a(X(-1, 'circle-x'))], [42, 49, 38, 36, 44, 46], 'Hi-Hat über der Zeile');
  assert.deepEqual([b(X(1)), b(X(0)), b(N(3))], [42, 51, 38], 'Hi-Hat im obersten Zwischenraum');
}
console.log('ok');
