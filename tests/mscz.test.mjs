// MuseScore files (js/mscz.js), read in a real browser. node tests/mscz.test.mjs (needs playwright)
import assert from 'node:assert'; import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'), root = new URL('..', import.meta.url);
const srv = createServer(async (q, r) => { try { const p = new URL('.' + q.url.split('?')[0], root), b = await readFile(p); r.writeHead(200, { 'Content-Type': /\.m?js$/.test(p.pathname) ? 'text/javascript' : /css$/.test(p.pathname) ? 'text/css' : 'text/plain' }); r.end(b); } catch (e) { r.writeHead(404); r.end(); } });
await new Promise((ok) => srv.listen(0, ok)); const url = `http://localhost:${srv.address().port}/`, b = await chromium.launch(), p = await b.newPage(); await p.goto(url + 'css/style.css');
const read = async (f) => p.evaluate(async (t) => { const S = await import('/js/score.js'), E = await import('/js/editor.js'); return E.fromMusicXML(await S.fileToMusicXML(new TextEncoder().encode(t).buffer, 'a.mscx')); }, await readFile(new URL('tests/fixtures/' + f, root), 'utf8'));
try {
  const a = await read('musescore4.mscx'), ev = a.parts[0].staves[0].ev, tones = (l) => l.filter((e) => !e.rest).map((e) => e.n.map((n) => n.m).join('+')).join(' ');
  assert.equal(a.title, 'Testlied'); assert.equal(a.parts.length, 2); assert.equal(a.parts[0].staves.length, 2); assert.equal(a.pickup, 48); assert.equal(a.fifths, -1); assert.equal(Math.round(a.tempo), 90);
  assert.equal(tones(ev).split(' ').slice(0, 5).join(' '), '60 65 67 69 70'); assert.ok(ev[1].tup); assert.equal(a.parts[0].staves[0].v2.filter((e) => !e.rest)[0].n[0].m, 72); // 60 under an 8va, which sounds an octave higher
  assert.equal(tones(a.parts[0].staves[1].ev), '41+48 41');
  const z = await read('musescore2.mscx'); assert.ok(z.parts.length && z.parts[0].staves[0].ev.some((e) => !e.rest));
  console.log('MuseScore: alles richtig gelesen');
} finally { await b.close(); srv.close(); }
