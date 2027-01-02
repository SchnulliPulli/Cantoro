// Dichter Klaviersatz in der Erkennung: node tests/klaviersatz.test.mjs
import assert from 'node:assert/strict';
import { gather, apart, crossBeams } from '../js/omrquer.js';
import { between, equalSign, wiggle } from '../js/omrkopf.js';
import { twoDots } from '../js/omrbalken.js';

const S = 12;
const page = (w, h) => { const img = { w, h, gray: new Uint8Array(w * h).fill(255) }; img.box = (x0, y0, x1, y1) => { for (let y = Math.round(y0); y < y1; y++) for (let x = Math.round(x0); x < x1; x++) img.gray[y * w + x] = 0; }; img.disc = (x, y, a, b = a) => { for (let j = Math.floor(-b); j <= b; j++) for (let i = Math.floor(-a); i <= a; i++) if ((i / a) ** 2 + (j / b) ** 2 <= 1) img.gray[Math.round(y + j) * w + Math.round(x + i)] = 0; }; return img; };
const staff = (img, top) => { for (let k = 0; k < 5; k++) img.box(0, top + k * S - 1, img.w, top + k * S + 1); return { s: S, left: 0, right: img.w, lineE: 200, topAt: () => top, botAt: () => top + 4 * S, posAt: (x, y) => ((y - top) / S) * 2, H: [], R: [] }; };
const head = (img, st, x, y, a = {}) => { img.disc(x, y, S * 0.6, S * 0.45); const h = { x, y, k: 'e', v: 0.9, p: { w: 0, h: 0, q: 0.05, e: 0.9, s: 0.05, t: 0 }, attr: { up: 0, down: 0.95, dot: 0, trip: 0, tie: 0, ...a } }; h.posF = st.posAt(x, y); h.pos = Math.round(h.posF); st.H.push(h); return h; };

{ // ein Balken unter beiden Zeilen: vier Noten, zwei davon oben
  const img = page(500, 420), A = staff(img, 60), B = staff(img, 220), end = 330, N = [[100, 244, B], [150, 232, B], [200, 84, A], [250, 72, A]].map(([x, y, st]) => { const h = head(img, st, x, y); img.box(x - S * 0.6, y, x - S * 0.6 + 2, end); return h; });
  img.box(100 - S * 0.6, end - S * 0.5, 250 - S * 0.6 + 2, end); const own = head(img, A, 400, 84); img.box(400 - S * 0.6, 84, 400 - S * 0.6 + 2, 84 + S * 3.5);
  assert.equal(crossBeams(img, [A, B], [{ staves: [0, 1] }]), 1); assert.ok(N.every((h) => h.cg === N[0].cg && h.cg)); assert.equal(own.cg, undefined);
  const e = (h) => ({ x: h.x, dir: 1, h: [h], p: h.p }), ev = [[e(N[2]), e(N[3])], [e(N[0]), e(N[1])]]; assert.ok(gather(ev, S)); assert.equal(ev[0].length, 0); assert.equal(ev[1].length, 4);
  const sol = [{ v: [[], []] }, { v: [ev[1].map((q, i) => ({ e: q, t: i * 24, l: 24, d: 'e' })), []] }], x = apart(sol);
  assert.deepEqual(sol[0].v[0].map((q) => q.t), [48, 72]); assert.deepEqual(sol[1].v[0].map((q) => q.t), [0, 24]); assert.deepEqual([...x].sort(), [0, 1]);
}
{ // zwei Zeilen mit eigenen Balken: nichts gehört zusammen
  const img = page(500, 420), A = staff(img, 60), B = staff(img, 220);
  for (const [st, y] of [[A, 84], [B, 244]]) { for (const x of [100, 150]) { head(img, st, x, y); img.box(x - S * 0.6, y, x - S * 0.6 + 2, y + 42); } img.box(100 - S * 0.6, y + 36, 150 - S * 0.6 + 2, y + 42); }
  assert.equal(crossBeams(img, [A, B], [{ staves: [0, 1] }]), 0); const ev = [[{ x: 1, dir: 1, h: [A.H[0]] }], [{ x: 1, dir: 1, h: [B.H[0]] }]]; assert.equal(gather(ev, S), false); assert.equal(ev[0].length, 1);
}
{ // ein Punkt, zwei Punkte, ein Punkt vor dem nächsten Zeichen
  const img = page(600, 200), st = staff(img, 60), one = head(img, st, 100, 90, { dot: 0.9 }), two = head(img, st, 200, 90, { dot: 0.9 }), sign = head(img, st, 300, 90, { dot: 0.9 }), none = head(img, st, 400, 90);
  for (const x of [115, 215, 224, 315]) img.disc(x, 90, 2.4); img.box(323, 86, 326, 110); twoDots(img, [st]);
  assert.equal(one.dd, 0); assert.equal(two.dd, 1); assert.equal(sign.dd, 0); assert.equal(none.dd, undefined);
}
{ // „♩ = 100“ ist keine Note, eine hohe Note neben einem Balken schon
  const img = page(500, 300), st = staff(img, 120), m = head(img, st, 100, 100, { up: 1, down: 0 }); img.box(106, 60, 108, 100); img.box(125, 92, 137, 94); img.box(125, 98, 137, 100);
  assert.equal(equalSign(img, m, S, st), true);
  const n = head(img, st, 300, 100); img.box(293, 100, 295, 150); assert.equal(equalSign(img, n, S, st), false);
  const g = head(img, st, 400, 84); for (const y of [108, 96, 84]) { img.box(388, y - 1, 412, y + 1); img.box(425, y - 1, 437, y + 1); } assert.equal(equalSign(img, g, S, st), false); // steht auf ihren Hilfslinien
}
{ // ein Kopf zwischen zwei Zeilen gehört dorthin, wo seine Hilfslinien sind
  const img = page(300, 420), A = staff(img, 40), B = staff(img, 220), y = 220 - S * 6; for (let k = 1; k <= 6; k++) img.box(88, 220 - k * S - 1, 112, 220 - k * S + 1);
  const h = head(img, A, 100, y); assert.equal(between(img, [A, B], S)(h, A), B); const k = head(img, A, 200, 40 + S * 5); img.box(188, 40 + S * 5 - 1, 212, 40 + S * 5 + 1); assert.equal(between(img, [A, B], S)(k, A), null);
}
{ // Schlangenlinie vor einem gebrochenen Akkord, und ein Auflösungszeichen
  const img = page(200, 200); for (let y = 40; y < 120; y++) img.box(60 + Math.sin(y / 2) * 2, y, 63 + Math.sin(y / 2) * 2, y + 1); img.box(120, 64, 122, 96); img.box(128, 70, 130, 100);
  assert.equal(wiggle(img, { x: 61, y: 80 }, S), true); assert.equal(wiggle(img, { x: 125, y: 82 }, S), false);
}
console.log('Klaviersatz: ok');
