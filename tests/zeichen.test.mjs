// Zeichen an Noten nach ihrer Form (js/omrart.js): gezeichnet in ein leeres Bild, S = 10 Punkte
import assert from 'node:assert/strict';
import { wedges, inRows, shortHairs } from '../js/omrart.js';
const w = 200, h = 200, S = 10;
const paint = (...lines) => { // jede Linie: x0 y0 x1 y1 halbe Breite am Anfang, am Ende
  const gray = new Uint8Array(w * h).fill(255);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (const [a, b, c, d, r, q = r] of lines) {
    const l = (c - a) ** 2 + (d - b) ** 2, t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / l)), e = Math.hypot(x - a - t * (c - a), y - b - t * (d - b)) - (r + t * (q - r));
    if (e < 0.5) gray[y * w + x] = Math.min(gray[y * w + x], e < -0.5 ? 0 : 255 * (e + 0.5));
  }
  return { gray, w, h };
};
const st = () => [{ s: S, H: [{ x: 100, y: 110 }], topAt: () => 100, botAt: () => 140 }];
const kinds = (...l) => wedges(paint(...l), st()).map((o) => o.k);
assert.deepEqual(kinds([95, 88, 100, 78, 0.6], [100, 78, 105, 88, 1.3]), ['strong-accent'], 'Marcato');
assert.deepEqual(kinds([100, 79, 100, 88, 2, 0.4]), ['staccatissimo'], 'Keil');
assert.deepEqual(kinds([100, 85, 101, 85, 1.5]), [], 'Punkt');
assert.deepEqual(kinds([94, 85, 106, 85, 0.8]), [], 'Strich');
assert.deepEqual(kinds([95, 80, 105, 84, 0.7], [105, 84, 95, 88, 0.7]), [], 'Akzent');
assert.deepEqual(kinds([100, 78, 100, 89, 0.8]), [], 'gerader Strich');
assert.deepEqual(kinds(), [], 'leer');
const mk = (hair, arts = []) => { const m = { hair, arts }; shortHairs(m, st(), S); return [m.hair.length, m.arts.length]; };
assert.deepEqual(mk([{ x0: 90, x1: 112, y: 85, type: 'dim', s: 1 }]), [0, 1], 'kurz an einer Note: Akzent');
assert.deepEqual(mk([{ x0: 60, x1: 140, y: 85, type: 'dim', s: 1 }]), [1, 0], 'lang: Gabel');
assert.deepEqual(mk([{ x0: 90, x1: 112, y: 85, type: 'cresc', s: 1 }]), [1, 0], 'öffnet sich: Gabel');
assert.deepEqual(mk([{ x0: 90, x1: 112, y: 85, type: 'dim', s: 1 }], [{ k: 'accent', x: 100, y: 85 }]), [0, 1], 'nicht doppelt');
const keil = (st, h) => ({ x: 1, y: 1, k: 'staccatissimo', v: 1, st, h }), a = {}, b = {};
assert.equal(inRows([keil(a, 1)]).length, 0, 'ein einzelner Keil ist ein Buchstabe');
assert.equal(inRows([keil(a, 1), keil(b, 1)]).length, 0, 'zwei in verschiedenen Zeilen');
assert.equal(inRows([keil(a, 1), keil(a, 1.1)]).length, 2, 'eine Reihe');
console.log('Zeichen: ok');
