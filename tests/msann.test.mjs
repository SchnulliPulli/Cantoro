// What was drawn in MobileSheets (js/msann.js): made-up tables, as far as the real ones are known
import assert from 'node:assert/strict';
import { annotationsOf, colour, onPage, outline, reach, readPoints, scaleOf, wayOf, WAYS } from '../js/msann.js';
const SZ = { i32: 4, f32: 4, i64: 8, f64: 8 }, set = (v, p, t, x, le) => (t === 'i32' ? v.setInt32(p, x, le) : t === 'f32' ? v.setFloat32(p, x, le) : t === 'f64' ? v.setFloat64(p, x, le) : v.setBigInt64(p, BigInt(x), le));
const blob = (W, segs) => { const n = segs.reduce((a, s) => a + SZ[W.n] + SZ[W.w] + s.p.length * SZ[W.pt] * (W.k / 2), 0), b = new Uint8Array(n), v = new DataView(b.buffer); let p = 0; const w = (t, x) => { set(v, p, t, x, W.le); p += SZ[t]; }; for (const s of segs) { w(W.n, s.p.length / 2); w(W.w, s.w); for (let i = 0; i < s.p.length; i += 2) { w(W.pt, s.p[i]); w(W.pt, s.p[i + 1]); if (W.k === 3) w(W.pt, 0.5); } } return b; };
const wave = (x, y, n) => Array.from({ length: n }, (_, i) => [x + i * 3.7, y + Math.sin(i / 2) * 9.3]).flat();
// every way of writing them is found again, or one that gives the same points
for (const W of WAYS) { const S = [[{ w: 3, p: wave(50, 100, 12) }], [{ w: 5, p: wave(200, 300, 7) }, { w: 4, p: wave(20, 700, 9) }], [{ w: 2, p: wave(100, 500, 33) }]], B = S.map((s) => blob(W, s)), g = wayOf(B); assert.ok(g, JSON.stringify(W)); S.forEach((s, i) => { const r = readPoints(B[i], g); assert.equal(r.length, s.length); r.forEach((q, j) => { assert.ok(Math.abs(q.w - s[j].w) < 0.01, JSON.stringify([W, g])); q.p.forEach((x, k) => assert.ok(Math.abs(x - s[j].p[k]) < 0.01)); }); }); }
assert.equal(wayOf([new Uint8Array(40).fill(7), new Uint8Array(33).fill(200)]), null); // nonsense stays nonsense
assert.deepEqual([colour(-65536), colour('#80ff0000'), colour(0), colour(255), colour('x')], [{ c: '#ff0000', o: 100 }, { c: '#ff0000', o: 50 }, { c: '#000000', o: 100 }, { c: '#0000ff', o: 100 }, null]);
const W = { le: false, n: 'i32', w: 'f32', pt: 'f32', k: 2 }, tab = {
  songs: [], annotationsbase: [1, 2, 3, 4, 5, 6, 7].map((id) => ({ id, songid: 9, page: id === 3 ? 1 : 0, layerid: id === 2 ? 8 : 7, version: 1 })), layers: [{ id: 7, name: 'Ich' }, { id: 8, name: 'Chor' }],
  drawannotations: [{ id: 1, baseid: 1, linecolor: -65536, linewidth: 4 }, { id: 2, baseid: 2, linecolor: 0x59ffff00 | 0, linewidth: 20, highlight: 1 }, { id: 5, baseid: 5, linecolor: -16777216, linewidth: 3, type: 'Rectangle' }, { id: 6, baseid: 6, linecolor: -16777216, linewidth: 3, type: 2 }],
  textboxannotations: [{ id: 1, baseid: 3, text: 'Atmen!\r\nleise', textcolor: -16776961, fontsize: 24, left: 100, top: 200, right: 300, bottom: 260 }], stampannotations: [{ id: 1, baseid: 4, stampindex: 12, x: 5, y: 5 }],
  annotationpoints: [{ id: 1, annotationid: 1, numpoints: 20, points: blob(W, [{ w: 4, p: wave(100, 100, 10) }, { w: 2, p: [...wave(100, 100, 10).slice(-2), 160, 160, 170, 170] }]) }, { id: 2, annotationid: 2, points: blob(W, [{ w: 20, p: wave(300, 1600, 8) }]) }, { id: 5, annotationid: 5, points: blob(W, [{ w: 3, p: [10, 10, 110, 60] }]) }, { id: 6, annotationid: 6, points: blob(W, [{ w: 3, p: [10, 10, 110, 60] }]) }],
};
const db = { tables: Object.keys(tab), rows: (t) => tab[t] || [], cols: (t) => Object.keys((tab[t] || [{}])[0] || {}) }, { by, info } = annotationsOf(db), L = by.get(9);
assert.equal(info.all, 7); assert.equal(info.lost, 3); assert.equal(L.length, 4); // lost: a stamp by number, a shape by number, a row without content
const p0 = L.filter((a) => a.page === 0), r = reach(p0), k = scaleOf([{ ...r, w: 595, h: 842 }], info.max); assert.equal(k, 2);
const out = onPage(p0, [595, 842], k, (id) => (id === 8 ? 1 : 0)); assert.equal(out.length, 3); const [pen, hl, box] = out;
assert.equal(pen.t, 'pen'); assert.equal(pen.c, '#ff0000'); assert.equal(pen.p.length / 2, 12); assert.equal(pen.f.length, 12); assert.ok(Math.abs(pen.p[0] - 100 / 1190) < 1e-3 && Math.abs(pen.w - 3.4) < 0.1);
assert.equal(hl.t, 'hl'); assert.equal(hl.l, 1); assert.equal(hl.o, 35); assert.equal(box.s, 'box');
const [txt] = onPage(L.filter((a) => a.page === 1), [595, 842], k); assert.deepEqual([txt.s, txt.c, txt.t], ['Atmen!\nleise', '#0000ff', 'stamp']); assert.ok(Math.abs(txt.x - 200 / 1190) < 1e-3);
assert.equal(scaleOf([{ x: 0.9, y: 0.8, w: 595, h: 842 }], 0.9), 0); assert.equal(scaleOf([{ x: 90000, y: 8, w: 595, h: 842 }], 90000), null);
tab.drawannotations[0].linewidth = null; const f = onPage(annotationsOf(db).by.get(9).slice(0, 1), [595, 842], k)[0]; assert.equal(f.f.length, 12); assert.ok(f.f[0] > f.f[11]); // pressure: thinner at the end
const o = outline(db); assert.ok(/annotationpoints/.test(o) && !/Atmen|Chor/.test(o)); assert.equal(annotationsOf({ tables: ['songs'], rows: () => [], cols: () => [] }).info.all, 0);
console.log('msann: ok');
