// The list of modules in index.html (modulepreload) that the start needs: all of them, no others, and all in the offline list of sw.js.
// node tests/start.test.mjs --schreiben   writes the list anew
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), read = (f) => fs.readFileSync(path.join(R, f), 'utf8'), seen = new Set();
const go = (f) => { if (seen.has(f)) return; seen.add(f); for (const m of read(f).matchAll(/^\s*(?:import|export)\s[^'"()]*?from\s*['"](\.[^'"]+)['"]|^\s*import\s*['"](\.[^'"]+)['"]/gm)) go(path.join(path.dirname(f), m[1] || m[2])); };
go('js/app.js'); const want = [...seen], html = read('index.html'), has = [...html.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map((m) => m[1]), sw = read('sw.js');
if (process.argv.includes('--schreiben')) { const line = want.map((f) => `<link rel="modulepreload" href="${f}">`).join(''), css = '<link rel="stylesheet" href="css/style.css">\n'; fs.writeFileSync(path.join(R, 'index.html'), html.replace(/(<link rel="modulepreload" href="[^"]+">)+\n/, '').replace(css, css + line + '\n')); console.log('geschrieben:', want.length); process.exit(0); }
const miss = want.filter((f) => !has.includes(f)), more = has.filter((f) => !seen.has(f)), off = want.filter((f) => !sw.includes(`'${f}'`));
if (miss.length || more.length || off.length) { console.error('fehlt in index.html:', miss, '\nzu viel in index.html:', more, '\nfehlt in SHELL (sw.js):', off, '\nBeheben: node tests/start.test.mjs --schreiben'); process.exit(1); }
console.log(`ok: ${want.length} Module`);
