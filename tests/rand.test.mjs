// White margins: what is cut off a page and what never is.  node tests/rand.test.mjs
import { printed } from '../js/rand.js';
const W = 420, H = 594; let bad = 0; const ok = (v, t, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FEHL', t, x); };
const page = (v = 250) => new Uint8Array(W * H).fill(v), rect = (L, x0, y0, x1, y1, v = 30) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) L[y * W + x] = v; };
const staff = (L, y, x0 = 60, x1 = 360) => { for (let i = 0; i < 5; i++) rect(L, x0, y + i * 4, x1, y + i * 4 + 1, 90); for (let x = x0 + 8; x < x1; x += 17) { rect(L, x, y + (x % 5) * 3, x + 4, y + (x % 5) * 3 + 3); rect(L, x + 3, y + (x % 5) * 3 - 10, x + 4, y + (x % 5) * 3); } };
const text = (L, x0, y, x1) => { for (let x = x0; x < x1; x += 4) rect(L, x, y, x + 2, y + 6, 60); };
const sheet = () => { const L = page(); text(L, 150, 60, 270); for (const y of [100, 180, 260, 340]) staff(L, y); return L; };
const holds = (q, x0, y0, x1, y1) => q && q[0] * W <= x0 && q[1] * H <= y0 && q[2] * W >= x1 && q[3] * H >= y1, tight = (q) => q && q[0] > 0.09 && q[1] > 0.05 && q[2] < 0.91 && q[3] < 0.68;
let q = printed(sheet(), W, H); ok(holds(q, 60, 60, 360, 357) && tight(q), 'sauberes Blatt: Titel und Noten bleiben, die Ränder gehen', q);
let L = sheet(); text(L, 120, 570, 300); text(L, 380, 14, 392); q = printed(L, W, H); ok(holds(q, 60, 60, 360, 357) && tight(q), 'Fußzeile und Seitenzahl zählen nicht', q);
L = sheet(); rect(L, 0, 575, W, H, 225); rect(L, 0, 0, 7, H, 20); for (let i = 0; i < 120; i++) L[((i * 7919) % H) * W + ((i * 104729) % W)] = 40; q = printed(L, W, H); ok(holds(q, 60, 60, 360, 357) && q[2] - q[0] < 0.95 && q[3] < 0.9, 'farbiger Streifen, schwarzer Rand und Flecken', q);
L = sheet(); text(L, 60, 420, 200); text(L, 60, 432, 210); text(L, 60, 444, 190); q = printed(L, W, H); ok(holds(q, 60, 60, 360, 450), 'Strophen unter den Noten bleiben', q);
L = sheet(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) L[y * W + x] *= 1 - 0.55 / (1 + Math.exp(-(x + y - 420) / 25)); q = printed(L, W, H); ok(!q || holds(q, 60, 60, 360, 357), 'Schatten auf dem Blatt: keine Note geht verloren', q);
L = sheet(); for (let y = 0; y < H; y++) for (let x = 230; x < W; x++) L[y * W + x] *= 0.35; q = printed(L, W, H); ok(!q || holds(q, 60, 60, 360, 357), 'harter Schatten mitten durch die Zeilen', q);
L = sheet(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (x < 30 || x > 390 || y < 35 || y > 560) L[y * W + x] = 50 + ((x * 31 + y * 17) % 14); q = printed(L, W, H); ok(holds(q, 60, 60, 360, 357) && tight(q), 'Foto auf dem Tisch: der Tisch geht weg', q);
ok(printed(page(), W, H) === null, 'leere Seite bleibt ganz');
process.exit(bad ? 1 : 0);
