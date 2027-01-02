// Notensatz: Was im Editor gesetzt ist, steht nach dem Speichern (MusicXML) und Öffnen noch da.
// Läuft im Browser (MusicXML lesen geht nur dort); ohne Playwright wird der Test ausgelassen.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
let pw; for (const at of [import.meta.url, new URL('./scan/x.js', import.meta.url)]) for (const n of ['playwright', 'playwright-core']) try { pw = pw || createRequire(at)(n); } catch { /* nächster */ }
if (!pw) { console.log('satz: ausgelassen, Playwright fehlt (npm install in tests/scan)'); process.exit(0); }
const root = new URL('../', import.meta.url), type = { js: 'text/javascript', html: 'text/html' };
const srv = createServer(async (q, r) => { const f = q.url.slice(1).split('?')[0]; if (f === 'leer.html') { r.writeHead(200, { 'content-type': 'text/html' }); r.end('<!doctype html>'); return; } try { const d = await readFile(new URL(f, root)); r.writeHead(200, { 'content-type': type[f.split('.').pop()] || 'application/octet-stream' }); r.end(d); } catch { r.writeHead(404); r.end(); } });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const run = async () => {
  const { newScore, toMusicXML, fromMusicXML, layout } = await import('/js/editor.js');
  const assert = { ok: (x, m) => { if (!x) throw new Error(m); }, equal: (a, b, m = '') => { if (a !== b) throw new Error(`${m}: ${a} statt ${b}`); }, deepEqual: (a, b) => assert.equal(JSON.stringify(a), JSON.stringify(b)) };
  const N = (d, x = {}) => ({ d, dots: 0, rest: false, n: [{ m: 71, p: 0 }], ...x });
  const piece = (ev, [b, bt] = [4, 4], meas) => { const s = newScore('voice'); s.parts = [{ name: 'A', staves: [{ clef: 'G', ev }] }]; s.beats = b; s.beatType = bt; if (meas) s.meas = meas; return s; };
  const again = (s) => fromMusicXML(toMusicXML(s)), beams = (s) => [...toMusicXML(s).matchAll(/<beam number="1">(\w)/g)].map((m) => m[1]).join('');
  // Balken, die von Hand getrennt oder verbunden wurden
  for (const [time, d, n] of [[[6, 8], 'e', 12], [[4, 4], 'e', 16], [[4, 4], 's', 32]]) {
    assert.ok(!again(piece(Array.from({ length: n }, () => N(d)), time)).parts[0].staves[0].ev.some((e) => e.bm || '_b' in e), 'übliche Balken bleiben ohne Angabe');
    for (const at of [1, 2, 3, 4, 5]) for (const bm of ['break', 'join']) { const ev = Array.from({ length: n }, () => N(d)); ev[at].bm = bm; const s = piece(ev, time); assert.equal(beams(again(s)), beams(s), `${time} ${d} ${bm} ${at}`); }
  }
  // Doppelkreuz: F mit zwei Kreuzen bleibt F und wird kein G
  { const s = piece([{ d: 'w', dots: 0, rest: false, n: [{ m: 67, p: 2 }] }]); assert.ok(/<step>F<\/step>\s*<alter>2<\/alter>/.test(toMusicXML(s)), 'Doppelkreuz geschrieben'); assert.deepEqual(again(s).parts[0].staves[0].ev[0].n.map((n) => [n.m, n.p]), [[67, 2]]); }
  // Akkordnoten ohne eigene Angabe der Stimme gehören zur Stimme der ersten Note
  { const x = toMusicXML(piece([{ d: 'w', dots: 0, rest: false, n: [{ m: 60, p: 0 }, { m: 64, p: 0 }, { m: 67, p: 0 }] }])), y = x.replace(/(<note[^>]*>\s*<chord\/>[\s\S]*?<\/note>)/g, (n) => n.replace(/<voice>\d+<\/voice>/, '')).replace(/<voice>1<\/voice>/g, '<voice>5</voice>'); assert.ok(x !== y, 'Stimme entfernt'); assert.deepEqual(fromMusicXML(y).parts[0].staves[0].ev[0].n.map((n) => n.m), [60, 64, 67]); }
  // geteilter erster Takt: Die Taktart bleibt
  { const r = again(piece(Array.from({ length: 18 }, () => N('e')), [6, 8], { 0: { cad: 72 } })); assert.deepEqual([r.beats, r.beatType, r.meas], [6, 8, { 0: { cad: 72 } }]); }
  // leere Takte am Ende gehören zum Stück
  { const s = piece([...Array.from({ length: 4 }, () => N('q')), { d: 'w', dots: 0, rest: true, n: [] }, { d: 'w', dots: 0, rest: true, n: [] }]); assert.equal(layout(again(s)).nMeas, 3); }
  { const s = piece([1, 2, 3].map(() => ({ d: 'w', dots: 0, rest: true, n: [] }))); assert.equal(layout(again(s)).nMeas, 3); }
  // Oktavklammer: Paar und klingender Ton bleiben, offene Klammern werden nicht geschrieben
  { const ev = Array.from({ length: 8 }, (_, i) => N('q', { n: [{ m: 84 + i, p: 0 }] })); ev[1].ott = '8va'; ev[5].ottE = true; const r = again(piece(ev)).parts[0].staves[0].ev; assert.deepEqual([r[1].ott, r[5].ottE, r[4].n[0].m], ['8va', true, 88]); delete ev[5].ottE; assert.ok(!toMusicXML(piece(ev)).includes('octave-shift'), 'offene Klammer'); }
  // Faulenzer: Zeichen bleibt, folgt dem Takt davor, fremde leere Takte bekommen Noten
  { const F = await import('/js/faulenzer.js'); const s = piece([60, 62, 64, 65].map((m) => N('q', { n: [{ m, p: 0 }] }))); assert.equal(F.setRep(s, 0, 1), ''); assert.equal(F.setRep(s, 0, 2), ''); const ev = s.parts[0].staves[0].ev; assert.deepEqual(again(s).parts[0].staves[0].ev.map((e) => !!e.rp), ev.map((e) => !!e.rp)); ev[1].n[0].m = 67; F.syncReps(s, { gi: 0, m: 0 }); assert.equal(ev[9].n[0].m, 67); assert.equal(F.repBars(s).size, 2); ev[5].n[0].m = 50; F.syncReps(s, { gi: 0, m: 1 }); assert.deepEqual([...F.repBars(s)], ['0:2']);
    const x = toMusicXML(s).replace(/<attributes><measure-style>[\s\S]*?<\/attributes>/g, ''), i = x.lastIndexOf('<measure '), j = x.indexOf('<note', i); const leer = x.slice(0, j) + '<attributes><measure-style><measure-repeat type="start">1</measure-repeat></measure-style></attributes><note><rest measure="yes"/><duration>192</duration><voice>1</voice></note></measure></part></score-partwise>'; assert.equal((F.fillRepeats(leer).match(/<pitch>/g) || []).length, 12); }
};
const b = await pw.chromium.launch(process.env.CANTORO_BROWSER ? { executablePath: process.env.CANTORO_BROWSER } : {});
try { const p = await b.newPage(); await p.goto(`http://127.0.0.1:${srv.address().port}/leer.html`); await p.evaluate(run); console.log('satz ok'); } finally { await b.close(); srv.close(); }
