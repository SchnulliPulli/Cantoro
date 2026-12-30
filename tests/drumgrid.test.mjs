// node tests/drumgrid.test.mjs – Schlagzeug-Raster: Schlagarten, Rhythmen, Fills
import assert from 'node:assert/strict';
import { newScore, layout, evLen, VKEY } from '../js/editor.js';
import { barHits, writeBar, grooveHits, fillHits, crashIn } from '../js/drumgrid.js';
import { GROOVES, FILLS, drumOf } from '../js/drums.js';
const T = (h) => h.map(({ t, m, acc, gh, roll, fl }) => [t, m, acc || 0, gh || 0, roll || 0, fl || 0].join(':')).sort().join(' ');
// ein Akzent gilt für alles, was die Hände zugleich schlagen
const N = (h) => h.map((x) => (!drumOf(x.m).foot && h.some((y) => y.acc && y.t === x.t) ? { ...x, acc: 1 } : x));
const sc = newScore('drums');
const H = [{ t: 0, m: 42 }, { t: 0, m: 36 }, { t: 48, m: 38, acc: 1 }, { t: 60, m: 38, gh: 1 }, { t: 96, m: 38, roll: 3 }, { t: 96, m: 42 }, { t: 144, m: 38, fl: 1 }, { t: 168, m: 43, fl: 2 }];
writeBar(sc, 0, 0, H); assert.equal(T(barHits(sc, 0, 0).hits), T(H));
// Schreiben, was gelesen wurde, ändert nichts; auch zwei Takte weiter nicht
writeBar(sc, 0, 0, barHits(sc, 0, 0).hits); writeBar(sc, 0, 2, H); assert.equal(T(barHits(sc, 0, 0).hits), T(H)); assert.equal(T(barHits(sc, 0, 2).hits), T(H)); assert.equal(barHits(sc, 0, 1).hits.length, 0);
writeBar(sc, 0, 0, [{ t: 0, m: 38 }]); assert.equal(T(barHits(sc, 0, 0).hits), '0:38:0:0:0:0'); assert.ok(!sc.parts[0].staves[0].ev.slice(0, 4).some((e) => e.gr)); assert.equal(T(barHits(sc, 0, 2).hits), T(H));
for (const [id, g] of Object.entries(GROOVES)) { const h = grooveHits(id, g.len); assert.ok(h.length && h.every((x) => x.t < g.len && drumOf(x.m)), id); assert.equal(new Set(h.map((x) => x.t + ':' + x.m)).size, h.length, id + ' doppelt'); const s = newScore('drums'); s.beats = g.len / 48; if (g.len % 48) { s.beats = g.len / 24; s.beatType = 8; } writeBar(s, 0, 0, h); assert.equal(T(barHits(s, 0, 0).hits), T(N(h)), id); const L = layout(s); for (const k of VKEY) if (s.parts[0].staves[0][k]) assert.equal(s.parts[0].staves[0][k].reduce((a, e) => a + evLen(e), 0), L.mLen[0], id + k); }
for (const [id, f] of Object.entries(FILLS)) { const h = fillHits(grooveHits('rock', 192), id, 192); assert.ok(h.every((x) => x.t >= 0 && x.t < 192), id); assert.ok(!h.some((x) => x.t >= 192 - f.len && x.m === 42), id); const s = newScore('drums'); writeBar(s, 0, 0, h); assert.equal(T(barHits(s, 0, 0).hits), T(N(h)), id); const w = fillHits(grooveHits('walzer', 144), id, 144); assert.ok(w.every((x) => x.t >= 0 && x.t < 144), id); }
{ const c = crashIn(grooveHits('rock', 192)).filter((h) => h.t === 0).map((h) => h.m).sort(); assert.deepEqual(c, [36, 49]); }
{ const s = newScore('clap'); assert.equal(s.parts[0].staves[0].one, true); writeBar(s, 0, 0, [{ t: 0, m: 39 }, { t: 48, m: 39 }]); assert.equal(barHits(s, 0, 0).hits.length, 2); }
console.log('drumgrid ok');
