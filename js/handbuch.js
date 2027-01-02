// The manual inside the app: chapters on the left (on phones: first the list, then the chapter), search over everything
import { BUCH } from './handbuchtext.js';
import { demo } from './vorfuehrung.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '<kbd>$1</kbd>');
export function html(text) {
  return text.trim().split(/\n\s*\n/).map((p) => {
    const L = p.split('\n').map((l) => l.trim());
    if (L.every((l) => l.startsWith('- '))) return `<ul>${L.map((l) => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>`;
    if (L.every((l) => /^\d+\. /.test(l))) return `<ol>${L.map((l) => `<li>${inline(l.replace(/^\d+\. /, ''))}</li>`).join('')}</ol>`;
    return `<p>${inline(L.join(' '))}</p>`;
  }).join('');
}
const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f*`]/g, '').replace(/ß/g, 'ss');
/** all sections for a search: every word must occur, headings count more */
export function search(q) {
  const W = plain(q).split(/\s+/).filter(Boolean); if (!W.length) return [];
  const out = [];
  BUCH.forEach((c, ci) => c.items.forEach(([h, t], i) => {
    const H = plain(h), T = plain(t), N = plain(c.name); let n = 0;
    for (const w of W) { const s = (H.includes(w) ? 6 : 0) + (N.includes(w) ? 2 : 0) + (T.includes(w) ? 1 + Math.min(2, T.split(w).length - 2) * 0.5 : 0); if (!s) return; n += s; }
    out.push({ c: ci, i, n });
  }));
  return out.sort((a, b) => b.n - a.n);
}
/** entries for the search of the app */
export const entries = () => BUCH.flatMap((c) => c.items.map(([h], i) => ({ c: c.id, i, name: h, sub: c.name })));

let el = null, H = null, cur = 0, q = '';
const small = () => innerWidth < 760;
export const isOpen = () => !!el;
// true when there was something to go back to inside the manual
export function back() {
  if (!el) return false;
  if (q) { q = ''; el.querySelector('input').value = ''; draw(); return true; }
  if (small() && el.classList.contains('in')) { el.classList.remove('in'); el.querySelector('.hb-nav').focus(); return true; }
  close(); return true;
}
export function close() { if (!el) return; run.forEach((d) => d.stop()); run = []; el.remove(); el = null; q = ''; if (H && H.focus && H.focus.isConnected) H.focus.focus({ preventScroll: true }); }
// sections with a demonstration without words
const DEMO = { Schlagzeug: 'schlagzeug', Dirigieren: 'dirigieren', 'Der Stapel: ein langes Stück in Teilen': 'stapel', 'Übe-Plan': 'ueplan', 'Das erste Stück öffnen': 'datei', 'Ein Stück zeigen': 'blaettern', Loslegen: 'zeichnen', 'Setliste anlegen': 'setliste', Abspielen: 'hoeren', Tempo: 'tempo', 'Stimmen lauter, leiser, stumm': 'stimmen', Schleife: 'schleife', Tonspur: 'mitsingen', 'Tonspur und Text': 'mitsingen', Spielen: 'klavier', 'Noten eingeben': 'schreiben', 'Gute Vorlagen': 'kamera', Prüfen: 'erkennen' };
let run = []; const demos = (m) => { run.forEach((d) => d.stop()); run = [...m.querySelectorAll('[data-demo]')].map((e) => demo(e, e.dataset.demo)); };
const section = (c, i) => { const [h, t, a] = c.items[i], d = DEMO[h]; return `<section id="hb-${c.id}-${i}"><h3>${esc(h)}</h3>${d ? `<div class="hb-demo" data-demo="${d}"></div>` : ''}${html(t)}${a ? `<button class="btn" data-go="${a[1]}">${esc(a[0])}</button>` : ''}</section>`; };
function mark(root) {
  const W = plain(q).split(/\s+/).filter((w) => w.length > 1); if (!W.length) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), T = []; while (w.nextNode()) if (!w.currentNode.parentElement.closest('button')) T.push(w.currentNode);
  for (const n of T) {
    const s = n.data, l = [...s].map((c) => plain(c)[0] || c).join(''); if (l.length !== s.length) continue;
    const hit = []; for (const x of W) for (let i = l.indexOf(x); i >= 0; i = l.indexOf(x, i + x.length)) hit.push([i, i + x.length]);
    if (!hit.length) continue; hit.sort((a, b) => a[0] - b[0]);
    const f = document.createDocumentFragment(); let p = 0; for (const [a, b] of hit) { if (a < p) continue; f.append(s.slice(p, a)); const m = document.createElement('mark'); m.textContent = s.slice(a, b); f.append(m); p = b; } f.append(s.slice(p)); n.replaceWith(f);
  }
}
function draw(at = 0) {
  const nav = el.querySelector('.hb-nav'), main = el.querySelector('.hb-main'), c = BUCH[cur];
  nav.querySelectorAll('button').forEach((b, k) => { const on = !q && k === cur; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  el.classList.toggle('find', !!q);
  if (q) {
    const R = search(q);
    main.innerHTML = R.length ? `<p class="muted small">${R.length === 1 ? '1 Abschnitt' : R.length + ' Abschnitte'} gefunden</p>${R.slice(0, 25).map((r) => `<div class="hb-hit"><button class="hb-from" data-c="${r.c}" data-i="${r.i}">${H.ico(BUCH[r.c].ico)}${esc(BUCH[r.c].name)}</button>${section(BUCH[r.c], r.i)}</div>`).join('')}` : `<p>Dazu steht nichts im Handbuch. Versuche ein kürzeres oder anderes Wort.</p>`;
    mark(main); demos(main); main.scrollTop = 0; return;
  }
  const n = BUCH[cur + 1], p = BUCH[cur - 1];
  main.innerHTML = `<h2>${H.ico(c.ico)}<span>${esc(c.name)}</span></h2><p class="muted hb-sub">${esc(c.sub)}</p>`
    + (c.items.length > 3 ? `<div class="hb-toc">${c.items.map(([h], i) => `<button data-i="${i}">${esc(h)}</button>`).join('')}</div>` : '')
    + c.items.map((_, i) => section(c, i)).join('')
    + `<div class="hb-step">${p ? `<button class="btn" data-c="${cur - 1}">‹ ${esc(p.name)}</button>` : '<i></i>'}${n ? `<button class="btn" data-c="${cur + 1}">${esc(n.name)} ›</button>` : ''}</div>`;
  demos(main); main.scrollTop = 0; if (at) jump(at);
}
function jump(i) { const s = el.querySelector(`#hb-${BUCH[cur].id}-${i}`); if (s) { s.scrollIntoView({ block: 'start' }); s.classList.add('hb-flash'); } }
function goto(c, i = 0) { cur = c; q = ''; el.querySelector('input').value = ''; el.classList.add('in'); draw(i); }

/** every key while the manual is open: nothing may reach the piano or the shortcuts behind it */
export function key(e) {
  e.stopImmediatePropagation();
  if (e.key === 'Escape') { e.preventDefault(); back(); }
  if (e.key !== 'Tab') return;
  const f = [...el.querySelectorAll('button, input')].filter((x) => x.offsetWidth), a = f[0], z = f[f.length - 1], n = document.activeElement;
  if (!el.contains(n) || (e.shiftKey ? n === a : n === z)) { e.preventDefault(); (e.shiftKey ? z : a).focus(); }
}

/** hooks: { ico, tab: the area that is open, go(where) }; to: chapter id, i: section */
export function open(hooks, to, i = 0) {
  if (el) close();
  H = { ...hooks, focus: document.activeElement };
  const here = BUCH.findIndex((c) => c.tab === hooks.tab);
  cur = Math.max(0, BUCH.findIndex((c) => c.id === to));
  el = document.createElement('div'); el.id = 'handbuch'; el.className = 'hb' + (to ? ' in' : ''); el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Handbuch');
  el.innerHTML = `<div class="hb-box"><header><button class="hb-back" title="Zurück zu den Kapiteln">${H.ico('left')}</button><b>Handbuch</b><label class="hb-find">${H.ico('search')}<input type="search" placeholder="Im Handbuch suchen" aria-label="Im Handbuch suchen" enterkeyhint="search"></label><button class="hb-x" title="Schließen (Esc)">${H.ico('x')}</button></header>
    <nav class="hb-nav" tabindex="-1">${BUCH.map((c, k) => `<button data-c="${k}">${H.ico(c.ico)}<span><b>${esc(c.name)}</b><small>${esc(c.sub)}</small></span>${k === here ? '<em>gerade offen</em>' : ''}</button>`).join('')}</nav><main class="hb-main" tabindex="-1"></main></div>`;
  document.body.append(el);
  el.addEventListener('click', (e) => {
    if (e.target === el || e.target.closest('.hb-x')) { close(); return; }
    if (e.target.closest('.hb-back')) { back(); return; }
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.go) { const g = H.go; close(); g(b.dataset.go); return; }
    if (b.dataset.c != null) { goto(+b.dataset.c, +(b.dataset.i || 0)); return; }
    if (b.dataset.i != null) jump(+b.dataset.i);
  });
  el.querySelector('input').addEventListener('input', (e) => { q = e.target.value.trim(); draw(); });
  draw(i);
  if (matchMedia('(pointer: fine)').matches) el.querySelector('input').focus(); else el.querySelector('.hb-main').focus({ preventScroll: true });
}
