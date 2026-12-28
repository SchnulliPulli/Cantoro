// The list of modules in index.html (modulepreload) that the start needs: all of them, no others, and all in the offline list of sw.js.
// And the rule which code the browser may run at all (Content-Security-Policy): only the app's own files and the few scripts
// in index.html, known by their checksum. A script brought in by a foreign file never runs, even if a text was not escaped somewhere.
// node tests/start.test.mjs --schreiben   writes both anew
import fs from 'node:fs'; import crypto from 'node:crypto'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), read = (f) => fs.readFileSync(path.join(R, f), 'utf8'), seen = new Set();
const go = (f) => { if (seen.has(f)) return; seen.add(f); for (const m of read(f).matchAll(/^\s*(?:import|export)\s[^'"()]*?from\s*['"](\.[^'"]+)['"]|^\s*import\s*['"](\.[^'"]+)['"]/gm)) go(path.join(path.dirname(f), m[1] || m[2])); };
go('js/app.js'); const want = [...seen], html = read('index.html'), has = [...html.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map((m) => m[1]), sw = read('sw.js');
const csp = (h) => ["default-src 'self'", `script-src 'self' 'unsafe-eval' blob: ${[...h.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${crypto.createHash('sha256').update(m[1].replace(/\r\n/g, '\n')).digest('base64')}'`).join(' ')}`,
  // unsafe-eval: the recognition models are WebAssembly, and Safari 15 allows that only under this name; the app itself never uses eval
  "worker-src 'self' blob:", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "media-src 'self' data: blob:", "font-src 'self' data: blob:", "connect-src 'self' https: http://localhost:* http://127.0.0.1:* data: blob:", "frame-src 'self' blob:", "object-src 'none'", "base-uri 'none'", "form-action 'self'"].join('; ');
const RULE = /(<meta http-equiv="Content-Security-Policy" content=")([^"]*)(">)/;
if (process.argv.includes('--schreiben')) { const line = want.map((f) => `<link rel="modulepreload" href="${f}">`).join(''), css = '<link rel="stylesheet" href="css/style.css">\n'; fs.writeFileSync(path.join(R, 'index.html'), html.replace(/(<link rel="modulepreload" href="[^"]+">)+\n/, '').replace(css, css + line + '\n').replace(RULE, (_, a, b, c) => a + csp(html) + c)); console.log('geschrieben:', want.length); process.exit(0); }
if ((RULE.exec(html) || [])[2] !== csp(html)) { console.error('Content-Security-Policy in index.html passt nicht mehr zu den Skripten dort.\nBeheben: node tests/start.test.mjs --schreiben'); process.exit(1); }
const miss = want.filter((f) => !has.includes(f)), more = has.filter((f) => !seen.has(f)), off = want.filter((f) => !sw.includes(`'${f}'`));
if (miss.length || more.length || off.length) { console.error('fehlt in index.html:', miss, '\nzu viel in index.html:', more, '\nfehlt in SHELL (sw.js):', off, '\nBeheben: node tests/start.test.mjs --schreiben'); process.exit(1); }
console.log(`ok: ${want.length} Module`);
