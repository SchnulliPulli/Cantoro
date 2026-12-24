// Öffnet die Werkstatt unsichtbar in Chrome auf der NVIDIA-Karte, mit mehreren Seiten gleichzeitig: node leser.mjs <Adresse> [Zahl]
// Stürzt etwas ab, endet das Programm mit 1. werkstatt.py startet es dann neu, schon Gelesenes bleibt.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const { chromium } = createRequire(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../tests/scan/package.json'))('playwright-core');
const [url, zahl = '3'] = process.argv.slice(2), n = +zahl;
let B = null;
const aus = async (s, code) => { if (s) console.log('Leser: ' + s); setTimeout(() => process.exit(code), 5000).unref(); try { if (B) await B.close(); } catch (e) { /* schon weg */ } process.exit(code); };
try {
  B = await chromium.launch({ channel: 'chrome', args: ['--force_high_performance_gpu'] });
  await Promise.all([...Array(n).keys()].map(async (i) => {
    const p = await (await B.newContext()).newPage(); p.setDefaultTimeout(0); p.on('crash', () => aus('Seite abgestürzt', 1));
    await p.goto(`${url}?teil=${i}/${n}`); await p.waitForFunction(() => /fertig/.test(document.getElementById('t').textContent), null, { polling: 1000 });
  }));
  await aus('', 0);
} catch (e) { await aus(String(e.message || e).split('\n')[0], 1); }
