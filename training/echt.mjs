// Test mit echten Scans: liest jede Seite mit der App und gibt die Lesung als Zahlen aus. Auswertung in echt.py.
//   node echt.mjs lesen <Ordner mit PNGs> <Zielordner> [Ordner mit neuem Netz] [--nvidia] [--ohne-text] [--teil 0/2] [--nur Muster] [--app Ordner]
//   node echt.mjs wahr  <Ordner mit Lösungen (.capx, .musicxml, .mxl)> <Zielordner>
//   node echt.mjs xml   <Ordner mit .capx, auch Unterordner> <Zielordner> [--ohne "Muster|Muster"]   für neue Trainingsseiten
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const HIER = path.dirname(fileURLToPath(import.meta.url)), REPO = path.resolve(HIER, '..');
const opt = process.argv.slice(2), nv = opt.includes('--nvidia'), stumm = opt.includes('--ohne-text'), ti = opt.indexOf('--teil'), oi = opt.indexOf('--ohne'), ohne = oi < 0 ? null : new RegExp(opt[oi + 1], 'i'), [teil, von] = ti < 0 ? [0, 1] : opt[ti + 1].split('/').map(Number);
const [was, quelle, ziel, netz] = opt.filter((a, i) => !a.startsWith('--') && (ti < 0 || i !== ti + 1) && (oi < 0 || i !== oi + 1) && opt[i - 1] !== '--app' && opt[i - 1] !== '--nur');
if (!['lesen', 'wahr', 'xml'].includes(was) || !quelle || !ziel) { console.error('Aufruf: node echt.mjs lesen|wahr|xml <Quelle> <Ziel> [neues Netz]'); process.exit(2); }
const ai = opt.indexOf('--app'), APP = ai < 0 ? REPO : path.resolve(opt[ai + 1]); // andere Fassung der App zum Vergleich
const { chromium } = createRequire(path.join(REPO, 'tests/scan/package.json'))('playwright-core');
const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.wasm': 'application/wasm', '.css': 'text/css' };
// die Lösung geht durch denselben Weg wie eine geöffnete Datei
const ZUSATZ = `
window.scan.wahr = async (u) => { const sc = fromMusicXML(await (await import('/js/score.js')).fileToMusicXML(await (await holen(u)).arrayBuffer(), u)), B = takte(sc); return { zeilen: B.T.map((_, gi) => zeilenName(sc, gi)), lesung: B.T.map((s) => s.map(sig)) }; };
window.scan.xml = async (u) => (await import('/js/score.js')).fileToMusicXML(await (await holen(u)).arrayBuffer(), u);`;
const server = http.createServer((q, a) => {
  const u = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (u === '/__scan') { a.writeHead(200, { 'content-type': 'text/html' }); return a.end('<!doctype html><div id="k"></div>'); }
  let f = path.join(APP, u); if (u.startsWith('/__q/')) f = path.join(quelle, u.slice(5)); else if (netz && u.startsWith('/vendor/omr/') && fs.existsSync(path.join(netz, path.basename(u)))) f = path.join(netz, path.basename(u));
  fs.readFile(f, (e, d) => { a.writeHead(e ? 404 : 200, { 'content-type': TYP[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); a.end(e ? '' : u === '/tests/scan/seite.js' ? (stumm ? String(d).replace('if (r.net && r.staves.length) try', 'if (0) try') : d) + ZUSATZ : d); });
});
await new Promise((r) => server.listen(0, '127.0.0.1', r)); fs.mkdirSync(ziel, { recursive: true });
const B = await chromium.launch({ channel: 'chrome', args: nv ? ['--force_high_performance_gpu'] : [] }), url = `http://127.0.0.1:${server.address().port}`;
const muster = was === 'xml' ? /\.capx$/i : was === 'wahr' ? /\.(capx|musicxml|mxl)$/i : /\.png$/i, L = fs.readdirSync(quelle, { recursive: was === 'xml' }).map((f) => f.split(path.sep).join('/')).filter((f) => muster.test(f) && !(ohne && ohne.test(f)) && (!opt.includes('--nur') || new RegExp(opt[opt.indexOf('--nur') + 1]).test(f))).sort().filter((_, i) => i % von === teil);
const neu = async () => { const p = await B.newPage(); p.setDefaultTimeout(180000); await p.goto(url + '/__scan'); await p.addScriptTag({ type: 'module', url: '/tests/scan/seite.js' }); await p.waitForFunction(() => window.scan && window.scan.wahr); return p; };
let p = await neu(), n = 0; const t0 = Date.now();
for (const f of L) {
  const aus = path.join(ziel, was === 'xml' ? f.replaceAll('/', '_').replace(/\.capx$/i, '.musicxml') : f + '.json'); if (fs.existsSync(aus)) continue;
  if (n++ && n % 15 === 0) { await p.close(); p = await neu(); }
  let r; try { r = await p.evaluate(([w, u]) => (w === 'xml' ? scan.xml(u) : w === 'wahr' ? scan.wahr(u) : scan.lesen([u], null).then((x) => ({ leer: !!x.leer, zeilen: x.zeilen, takte: x.takte, fragen: x.fragen, how: x.how, lesung: x.lesung || [], xml: x.xml }))), [was, '/__q/' + f.split('/').map(encodeURIComponent).join('/')]); }
  catch (e) { console.log(f, 'FEHLER', String(e.message).split('\n')[0].slice(0, 160)); await p.close().catch(() => {}); p = await neu(); continue; }
  fs.writeFileSync(aus + '.tmp', typeof r === 'string' ? r : JSON.stringify(r)); fs.renameSync(aus + '.tmp', aus);
}
console.log(`${n} Dateien in ${Math.round((Date.now() - t0) / 1000)} s`); await B.close(); server.close();
