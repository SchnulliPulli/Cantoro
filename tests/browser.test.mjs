// Nothing in the app that keeps an older browser (Safari 15) from starting it: node tests/browser.test.mjs
import { readFileSync, readdirSync } from 'node:fs';
const R = new URL('../', import.meta.url), read = (f) => readFileSync(new URL(f, R), 'utf8'), bad = [];
for (const f of [...readdirSync(new URL('js/', R)).filter((x) => x.endsWith('.js')).map((x) => 'js/' + x), ...readdirSync(new URL('vendor/pdfjs/', R)).filter((x) => x.endsWith('.js')).map((x) => 'vendor/pdfjs/' + x), 'sw.js']) {
  const t = read(f).replace(/^\s*\/\/.*$/gm, '');
  if (/\(\?<[=!]/.test(t)) bad.push(f + ': (?<= oder (?<!'); if (/\bstatic\s*\{/.test(t)) bad.push(f + ': static {');
}
// a comment at the end of a line must not hide code that was meant to run
for (const f of readdirSync(new URL('js/', R)).filter((x) => x.endsWith('.js'))) read('js/' + f).split('\n').forEach((l, i) => { const c = /(?:^|[\s;{}])\/\/ (.*)$/.exec(l); if (c && /[;}]/.test(c[1]) && /\bif \(|\breturn\b[^.]*;|\b(const|let) \w+ ?=|\bawait |\w\.\w+\([^)]*\);|=> \{/.test(c[1])) bad.push(`js/${f}:${i + 1}: Code im Kommentar`); });
// every mixed colour is one that js/altgeraet.js can work out
const C = '(?:var\\([^()]*\\)|#[0-9a-fA-F]+|transparent)', css = read('css/style.css');
const left = css.replace(new RegExp(`color-mix\\(in srgb, ${C} [\\d.]+%, ${C}\\)`, 'g'), '').replace(/color-mix\(in srgb, var\([^()]*\) calc\([^()]*\([^()]*\)[^()]*\), transparent\)/g, '').match(/color-mix.{0,80}/g);
if (left) bad.push('css: ' + left.join(' | '));
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log('ok');
