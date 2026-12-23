// Scan-Test: liest Notenblätter mit der Erkennung aus diesem Ordner und zeigt Takt für Takt, was gelesen wurde.
//   node tests/scan/scan.mjs                 alle Blätter in .testdata
//   node tests/scan/scan.mjs lied1 lied2     nur Stücke, deren Name das enthält
//   node tests/scan/scan.mjs --beispiel      das mitgelieferte Beispielblatt
//   --merken   diese Lesung als Vergleichsstand speichern     --ohne-bilder   schneller, nur Zahlen
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const HIER = path.dirname(fileURLToPath(import.meta.url)), REPO = path.resolve(HIER, '../..'), arg = process.argv.slice(2), opt = (n) => arg.includes('--' + n), namen = arg.filter((a) => !a.startsWith('--')).map((a) => a.toLowerCase());
const falsch = arg.find((a) => a.startsWith('--') && !['--beispiel', '--merken', '--ohne-bilder'].includes(a)); if (falsch) ende(`Unbekannte Angabe: ${falsch}`);
const TEST = path.join(REPO, '.testdata'), QUELLE = opt('beispiel') ? path.join(HIER, 'beispiel') : TEST, ERG = path.join(TEST, 'ergebnis'), STAND = path.join(TEST, 'stand');
const BILD = /\.(png|jpe?g|webp|pdf)$/i, SOLL = /\.(musicxml|xml|mxl|capx)$/i;
function ende(t) { console.error(t); process.exit(2); }

// ein Stück = eine Datei, oder ein Unterordner mit mehreren Seiten (nach Namen sortiert)
function stuecke() {
  if (!fs.existsSync(QUELLE)) return [];
  const nach = (a, b) => a.localeCompare(b, 'de', { numeric: true }), out = [], E = fs.readdirSync(QUELLE, { withFileTypes: true }).sort((a, b) => nach(a.name, b.name));
  for (const e of E) {
    const p = path.join(QUELLE, e.name);
    if (e.isDirectory()) {
      if (['ergebnis', 'stand'].includes(e.name) || e.name.startsWith('.')) continue; const f = fs.readdirSync(p).sort(nach), b = f.filter((x) => BILD.test(x)); if (!b.length) continue;
      const s = f.find((x) => SOLL.test(x)); out.push({ name: e.name, dateien: b.map((x) => path.join(p, x)), soll: s && path.join(p, s) });
    } else if (BILD.test(e.name)) {
      const n = e.name.replace(/\.[^.]+$/, ''), s = E.find((x) => x.isFile() && SOLL.test(x.name) && x.name.replace(/\.[^.]+$/, '').toLowerCase() === n.toLowerCase());
      out.push({ name: out.some((q) => q.name.toLowerCase() === n.toLowerCase()) ? e.name : n, dateien: [p], soll: s && path.join(QUELLE, s.name) });
    }
  }
  return out.filter((s) => !namen.length || namen.some((n) => s.name.toLowerCase().includes(n)));
}

const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.pdf': 'application/pdf', '.wasm': 'application/wasm' };
const STIL = `body{margin:0;padding:12px;background:#eee;color:#111;font:14px system-ui,sans-serif}#k,.k{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;align-items:start}.karte{background:#fff;border:2px solid #ccc;border-radius:8px;padding:8px}.karte.falsch{border-color:#d22}.karte.frage{border-color:#e90}.karte h2{font-size:14px;margin:0 0 4px}.karte img{display:block;width:100%;height:210px;object-fit:contain}.takt{height:120px}.takt svg{width:100%;height:100%}.karte small{color:#666}.msg{margin:4px 0 0;color:#a00;font-size:13px}`;
const kopf = (t) => `<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(t)}</title><style>${STIL}</style>`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// kleiner Server nur für diesen Rechner
const server = http.createServer((q, a) => {
  const u = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (u === '/__scan') { a.writeHead(200, { 'content-type': 'text/html' }); return a.end(kopf('Scan-Test') + '<div id="k"></div>'); }
  const f = path.join(REPO, u); if (f !== REPO && !f.startsWith(REPO + path.sep)) { a.writeHead(403); return a.end(); }
  fs.readFile(f, (e, d) => { if (e) { a.writeHead(404); return a.end(); } a.writeHead(200, { 'content-type': TYP[path.extname(f).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' }); a.end(d); });
});

async function browser() {
  let pw; try { pw = await import('playwright-core'); } catch (e) {
    console.log('Einmalig: playwright-core wird installiert …'); const r = spawnSync('npm', ['install', '--no-audit', '--no-fund'], { cwd: HIER, stdio: 'inherit', shell: process.platform === 'win32' });
    if (r.status) ende('Das hat nicht geklappt. Bitte in tests/scan einmal „npm install“ ausführen.'); pw = await import('playwright-core');
  }
  const wege = [process.env.CANTORO_BROWSER && { executablePath: process.env.CANTORO_BROWSER }, { channel: 'chrome' }, { channel: 'msedge' }, {}, { executablePath: '/opt/pw-browsers/chromium' }].filter(Boolean);
  for (const w of wege) try { return await (pw.chromium || pw.default.chromium).launch(w); } catch (e) { /* nächster */ }
  ende('Kein Browser gefunden. Bitte Chrome oder Edge installieren oder den Pfad in CANTORO_BROWSER angeben.');
}

const S = stuecke();
if (!S.length) ende(namen.length ? 'Kein Blatt mit diesem Namen gefunden.' : `Keine Blätter gefunden. Lege Bilder oder PDFs in ${TEST} (richtige Fassung mit gleichem Namen als .musicxml, .mxl oder .capx dazu) oder probiere --beispiel.`);
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}`, B = await browser(), web = (f) => '/' + path.relative(REPO, f).split(path.sep).map(encodeURIComponent).join('/');
const G = { takte: 0, falsch: 0, noten: 0, fragen: 0, treffer: 0, art: {} }; let schlechter = 0, fehler = 0; const zeilen = [];
fs.mkdirSync(ERG, { recursive: true });
for (const s of S) {
  const p = await B.newPage({ viewport: { width: 1400, height: 900 } }); p.setDefaultTimeout(0); p.on('console', (m) => m.type() === 'warning' && /Netz lief|Text:/.test(m.text()) && console.log('  ' + m.text()));
  try {
    await p.goto(url + '/__scan'); await p.addScriptTag({ type: 'module', url: '/tests/scan/seite.js' }); await p.waitForFunction(() => window.scan);
    const r = await p.evaluate(([d, x]) => scan.lesen(d, x), [s.dateien.map(web), s.soll ? web(s.soll) : null]);
    if (r.leer) { console.log(`${s.name}: keine Notenzeilen gefunden`); zeilen.push([s.name, 'keine Notenzeilen gefunden', false]); fehler++; continue; }
    const ziel = path.join(ERG, s.name); fs.rmSync(ziel, { recursive: true, force: true }); fs.mkdirSync(ziel, { recursive: true });
    const L = r.liste, bad = L.filter((q) => q.fehler && q.fehler.length), fr = L.filter((q) => q.frage);
    // Vergleich mit der gemerkten Lesung
    const st = path.join(STAND, s.name + '.json'), alt = fs.existsSync(st) ? JSON.parse(fs.readFileSync(st, 'utf8')) : null; let anders = [], mehr = '';
    if (alt) {
      if (alt.lesung.length !== r.lesung.length || alt.lesung[0].length !== r.lesung[0].length) mehr = `Aufbau anders als gemerkt: ${alt.lesung.length} Zeilen × ${alt.lesung[0].length} Takte`;
      else anders = L.filter((q) => alt.lesung[q.gi][q.m] !== r.lesung[q.gi][q.m]); if (alt.falsch != null && r.solltakte && bad.length > alt.falsch) schlechter++;
    }
    if (opt('merken')) { fs.mkdirSync(STAND, { recursive: true }); fs.writeFileSync(st, JSON.stringify({ falsch: r.solltakte ? bad.length : null, lesung: r.lesung })); }
    let t = `${r.zeilen} Zeilen × ${r.takte} Takte · ${r.zeit.join(' + ')} s (${r.how}) · ${r.fragen} Fragen, ${r.auto.length} selbst berichtigt`;
    if (r.passtNicht) t += ` · Vergleich nicht möglich: ${r.passtNicht}`;
    if (r.solltakte) {
      const art = {}; bad.forEach((q) => q.fehler.forEach(([k]) => { art[k] = (art[k] || 0) + 1; G.art[k] = (G.art[k] || 0) + 1; }));
      t += ` · ${bad.length} von ${L.length} Takten falsch` + (Object.keys(art).length ? ` (${Object.entries(art).map(([k, v]) => `${k} ${v}`).join(', ')})` : '') + (r.fehlendeTakte.length ? ` · fehlende Takte: ${r.fehlendeTakte.join(', ')}` : '');
      G.takte += L.length; G.falsch += bad.length; G.noten += r.sollnoten; G.fragen += fr.length; G.treffer += fr.filter((q) => q.fehler.length).length;
    }
    if (alt) t += ` · gegenüber gemerkt: ${mehr || anders.length + ' Takte anders gelesen'}${alt.falsch != null && r.solltakte ? ` (falsch ${alt.falsch} → ${bad.length})` : ''}`;
    console.log(`${s.name}: ${t}`); for (const q of bad.slice(0, 12)) console.log(`   Takt ${q.takt} ${q.name}: ${q.fehler.map((f) => f[1]).slice(0, 5).join(' · ')}`); if (bad.length > 12) console.log(`   … und ${bad.length - 12} weitere, siehe ergebnis.json`);
    fs.writeFileSync(path.join(ziel, 'gelesen.musicxml'), r.xml);
    fs.writeFileSync(path.join(ziel, 'ergebnis.json'), JSON.stringify({ stueck: s.name, titel: r.titel, stimmen: r.stimmen, zeilen: r.zeilen, takte: r.takte, sekunden: r.zeit, berichtigt: r.auto, fehlendeTakte: r.fehlendeTakte, anders: anders.map((q) => ({ takt: q.takt, stimme: q.name, vorher: alt.lesung[q.gi][q.m], jetzt: r.lesung[q.gi][q.m] })), falsch: bad.map((q) => ({ takt: q.takt, stimme: q.name, fehler: q.fehler.map((f) => f[1]), gefragt: !!q.frage })), fragen: fr.map((q) => ({ takt: q.takt, stimme: q.name, frage: q.frage })) }, null, 1));
    if (!opt('ohne-bilder')) {
      let html = ''; for (let i = 0; i < L.length; i += 12) { html += await p.evaluate((l) => scan.karten(l), L.slice(i, i + 12)); await p.screenshot({ path: path.join(ziel, `takte-${String(i / 12 + 1).padStart(2, '0')}.png`), fullPage: true }); }
      fs.writeFileSync(path.join(ziel, 'index.html'), `${kopf(s.name)}<p><a href="../index.html">Alle Stücke</a></p><h1>${esc(s.name)}</h1><p>${esc(t)}</p><div class="k">${html}</div>`);
    }
    zeilen.push([s.name, t, !opt('ohne-bilder')]);
  } catch (e) { fehler++; const m = String(e.message).split('\n')[0]; console.log(`${s.name}: FEHLER ${m}`); zeilen.push([s.name, 'FEHLER ' + m, false]); } finally { await p.close(); }
}
await B.close(); server.close();
let summe = `${S.length} Stücke`; if (G.takte) summe += ` · mit richtiger Fassung: ${G.falsch} von ${G.takte} Takten falsch (${(100 * G.falsch / G.takte).toFixed(1)} %) · ${G.noten} Noten · Fehlerarten: ${Object.entries(G.art).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ') || 'keine'} · ${G.treffer} der falschen Takte würden in der App abgefragt`;
console.log('\n' + summe); if (opt('merken')) console.log('Als Vergleichsstand gemerkt.');
fs.writeFileSync(path.join(ERG, 'index.html'), `${kopf('Scan-Test')}<h1>Scan-Test</h1><p>${esc(summe)}</p><ul>${zeilen.map(([n, t, l]) => `<li>${l ? `<a href="${encodeURIComponent(n)}/index.html">${esc(n)}</a>` : esc(n)}: ${esc(t)}</li>`).join('')}</ul>`);
console.log('Ansehen: ' + path.join(ERG, 'index.html')); if (schlechter) console.log(`${schlechter} Stück(e) schlechter als gemerkt.`);
process.exit(fehler || schlechter ? 1 : 0);
