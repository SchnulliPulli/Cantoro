// „oo“ unter den Noten an der Form erkennen: node tests/silben.test.mjs
import { rings } from '../js/omrsilben.js';
let bad = 0; const ok = (a, t) => { if (!a) { bad++; console.log('FALSCH', t); } };
const W = 400, H = 60, S = 12, blank = () => new Uint8ClampedArray(W * H).fill(255);
const ring = (g, cx, cy, r, th = 2) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = Math.hypot(x - cx, y - cy); if (d <= r && d >= r - th) g[y * W + x] = 0; } }, bar = (g, x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) g[y * W + x] = 0; };
{ const g = blank(); ring(g, 60, 30, 6); ring(g, 75, 30, 6); ok(rings(g, W, H, S).length === 1, 'oo'); }
{ const g = blank(); ring(g, 60, 28, 8); ring(g, 77, 30, 6); const r = rings(g, W, H, S); ok(r.length === 1 && r[0].big, 'Oo'); }
{ const g = blank(); ring(g, 60, 30, 6); ring(g, 75, 30, 6); bar(g, 80, 34, 300, 35); ok(rings(g, W, H, S).length === 1, 'oo mit Linie daran'); }
{ const g = blank(); bar(g, 44, 18, 46, 36); ring(g, 60, 30, 6); ring(g, 75, 30, 6); bar(g, 86, 18, 88, 36); ok(!rings(g, W, H, S).length, 'look ist kein oo'); }
{ const g = blank(); ring(g, 60, 30, 6); ring(g, 75, 30, 6); bar(g, 79, 14, 81, 36); ok(!rings(g, W, H, S).length, 'od ist kein oo'); }
{ const g = blank(); ring(g, 60, 30, 6); ring(g, 120, 30, 6); ok(!rings(g, W, H, S).length, 'zwei einzelne Ringe'); }
{ const g = blank(); ring(g, 60, 30, 6); ring(g, 60, 19, 6); ring(g, 75, 30, 6); ring(g, 75, 19, 6); ok(!rings(g, W, H, S).length, '88'); }
console.log(bad ? bad + ' Fehler' : 'silben ok'); process.exit(bad ? 1 : 0);
