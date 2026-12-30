// The drum kit: a drawn kit to play with fingers, mouse, PC keys or a MIDI pad (Mehr → Schlagzeug), with a
// beat box below it, and the same kit in a small window over the notes in "Üben".
import { DRUMS, GROOVES, drumOf, kitDrum } from './drums.js';

/** PC keys: feet on the lowest row and the space bar, drums in the middle, cymbals on top */
export const DRUM_KEYS = {
  Space: 36, KeyX: 36, KeyM: 36, KeyZ: 44, KeyA: 37, KeyS: 38, KeyD: 38, KeyF: 43, KeyJ: 42, KeyK: 42, KeyL: 46,
  KeyQ: 56, KeyW: 52, KeyE: 55, KeyR: 49, KeyT: 50, KeyY: 47, KeyU: 47, KeyI: 57, KeyO: 51, KeyP: 53, KeyG: 54, KeyH: 39, KeyC: 63, KeyV: 63, KeyN: 70, KeyB: 36,
};
export const keyMap = (settings) => ({ ...DRUM_KEYS, ...(settings.drumKeys || {}) });
// ---------- the drawing ----------
// The kit is a picture made in 3D (training/bilder/schlagzeug.py): the drums, and below them every cymbal by itself, so that it can swing.
// Over it lie shapes that are struck and light up. [x, y in the picture file, where it hangs, size], all in points of the file
const PIC = 'icons/schlagzeug.webp', FW = 1700, FH = 1492, U = 1000 / FW;
const CYM = { 42: [0, 960, 110, 310, 279, 179, 146, 226], 49: [283, 960, 310, 27, 310, 220, 274, 72], 55: [597, 960, 730, 2, 182, 133, 483, 37], 57: [783, 960, 999, 18, 320, 226, 679, 69], 52: [1107, 960, 1312, 26, 283, 195, 853, 71], 51: [0, 1190, 1264, 301, 421, 302, 864, 255] };
const SHAPE = {'36': 'M594 396L591 375L582 355L565 338L542 324L514 315L485 312L455 315L428 324L405 338L389 355L379 375L377 396L383 416L395 434L413 450L435 461L460 468L486 471L513 468L538 461L560 450L577 434L589 416z',
  '38': 'M405 370L404 356L398 342L388 330L374 321L358 314L339 312L321 312L303 317L286 324L273 335L263 348L257 363L256 378L261 392L271 406L285 416L303 423L322 426L343 425L362 420L379 411L392 399L401 385z',
  '50': 'M468 198L467 186L462 175L454 165L444 158L432 152L418 150L404 150L391 154L380 160L370 168L364 178L361 190L361 202L365 213L373 223L384 232L396 237L410 240L425 239L438 235L450 229L459 220L465 209z',
  '47': 'M615 189L612 176L604 164L594 155L581 148L566 144L550 144L535 147L521 153L509 161L500 172L494 185L493 198L495 212L502 224L512 234L526 242L541 246L557 246L574 244L588 237L600 228L609 216L614 203z',
  '43': 'M774 373L767 358L755 344L739 332L720 324L699 320L677 319L657 323L638 330L622 340L611 353L604 368L603 384L608 401L618 416L634 429L654 439L676 445L700 446L723 442L743 433L760 421L770 406L775 390z',
  '42': 'M226 229L227 217L223 205L213 196L200 189L184 184L165 183L145 184L125 189L106 196L90 205L77 217L68 229L65 242L67 255L76 266L89 274L106 280L127 281L149 280L171 274L191 266L207 255L219 242z',
  '49': 'M364 90L364 74L357 58L346 44L330 32L311 23L289 18L266 17L244 19L224 26L206 36L193 49L185 65L183 82L188 99L199 114L215 128L236 138L260 143L284 144L308 140L330 132L346 120L358 106z',
  '55': 'M536 39L534 29L529 20L520 12L509 6L497 3L483 2L470 3L457 6L446 12L438 20L432 29L430 39L431 49L436 59L444 67L455 73L468 77L482 79L497 77L510 73L521 67L529 59L534 49z',
  '57': 'M774 62L766 46L753 32L736 22L715 14L692 11L669 12L646 17L626 26L609 38L597 52L590 69L589 86L594 102L605 117L622 130L644 138L668 143L694 142L718 137L740 127L758 113L770 97L775 80z',
  '52': 'M934 57L925 44L912 33L894 25L875 20L854 20L834 22L815 28L798 38L785 49L776 62L773 77L774 91L781 105L794 116L810 125L830 131L852 133L874 130L895 124L913 114L927 101L935 86L937 71z',
  '51': 'M984 240L970 219L950 202L924 188L895 180L865 177L835 180L808 187L783 200L764 216L750 235L744 257L746 279L756 301L773 321L798 337L828 348L862 354L896 352L928 343L955 329L976 309L988 287L990 263z',
  '53': 'M889 250L886 246L882 242L877 239L871 237L864 236L858 237L851 238L846 241L842 245L839 249L838 254L839 258L841 263L845 267L850 270L857 272L863 273L870 273L877 271L882 268L886 264L889 260L890 255z',
  '37': 'M412 371L411 354L404 340L393 327L378 316L360 310L340 307L320 308L300 312L282 321L267 332L256 346L250 362L249 379L254 395L265 409L280 421L300 429L321 432L344 431L365 425L384 415L398 402L408 387z'};
SHAPE[37] += 'M238 380L246 428C270 482 374 482 398 428L408 380z';
Object.assign(SHAPE, { 46: 'M118 191C70 208 44 236 66 262C74 272 92 279 112 281C100 262 100 218 118 191z', 44: 'M224 490L256 490L248 562L212 562z' });
const lab = (m, x, y, c = '') => `<text class="dk-t${c}" data-l="${m}" x="${x}" y="${y}"></text>`;
const zone = (m) => `<g class="dk" data-m="${m}"><path class="dk-gl" d="${SHAPE[m]}"/></g>`;
const cym = (m, more, l) => { const [x, y, X, Y, w, h, cx, cy] = CYM[m]; return `<g class="dk-c" data-c="${m}" style="transform-origin:${cx}px ${cy}px"><svg x="${(X * U).toFixed(1)}" y="${(Y * U).toFixed(1)}" width="${(w * U).toFixed(1)}" height="${(h * U).toFixed(1)}" viewBox="${x} ${y} ${w} ${h}"><image href="${PIC}" width="${FW}" height="${FH}"/></svg>${zone(m)}${more.map(zone).join('')}</g>${l}`; };
const box = (m, x) => `<g class="dk" data-m="${m}"><rect class="dk-bx" x="${x}" y="574" width="164" height="58" rx="14"/></g>${lab(m, x + 82, 610, ' side')}`;
const KIT = `<svg viewBox="0 0 1000 640" role="group" aria-label="Schlagzeug" xmlns="http://www.w3.org/2000/svg"><svg width="1000" height="562" viewBox="0 0 ${FW} 956"><image href="${PIC}" width="${FW}" height="${FH}"/></svg>
${zone(36)}${lab(36, 486, 440, ' w')}${zone(37)}${zone(38)}${lab(38, 322, 378)}${lab(37, 322, 452, ' w')}${zone(50)}${lab(50, 415, 199)}${zone(47)}${lab(47, 555, 197)}${zone(43)}${lab(43, 688, 392)}${zone(44)}${lab(44, 262, 538, ' w')}
${cym(55, [], lab(55, 483, 68, ' w'))}${cym(49, [], lab(49, 273, 116, ' w'))}${cym(57, [], lab(57, 679, 114, ' w'))}${cym(52, [], lab(52, 853, 112, ' w'))}${cym(42, [46], lab(42, 166, 266, ' w') + lab(46, 96, 208, ' w'))}${cym(51, [53], lab(51, 866, 318, ' w') + lab(53, 866, 226, ' w'))}
${box(56, 30)}${box(54, 222)}${box(39, 414)}${box(70, 606)}${box(63, 798)}</svg>`;
const SWING = { 42: 42, 46: 42, 44: 42, 51: 51, 53: 51, 49: 49, 57: 57, 55: 55, 52: 52 };
const TALL = [36, 38, 43, 47, 50]; // room for the key below the name
const PADS = [49, 57, 51, 53, 50, 47, 43, 46, 37, 38, 39, 42, 36, 44, 54, 56]; // sixteen pads like on a drum machine

/** kit or pads in an element. hit(m, vel); the returned object lights drums up */
export function makeKit(box0, { hit, view = () => 'kit', keyOf = () => '' }) {
  box0.classList.add('dkit');
  let pts = new Map();
  const draw = () => {
    box0.innerHTML = view() === 'pads' ? `<div class="dk-pads">${PADS.map((m) => `<button type="button" class="dk dk-pad" data-m="${m}" tabindex="-1"><b data-l="${m}"></b></button>`).join('')}</div>` : KIT;
    box0.querySelectorAll('.dk').forEach((e) => { const d = drumOf(+e.dataset.m); e.setAttribute('aria-label', d.name); if (e.tagName === 'g') e.insertAdjacentHTML('afterbegin', `<title>${d.name}</title>`); });
    names();
  };
  const names = () => box0.querySelectorAll('[data-l]').forEach((t) => { const m = +t.dataset.l, k = keyOf(m), n = drumOf(m).short; if (t.tagName === 'B') t.innerHTML = `${n}${k ? `<kbd>${k}</kbd>` : ''}`; else { t.textContent = ''; const a = document.createElementNS('http://www.w3.org/2000/svg', 'tspan'); a.textContent = n; t.append(a); if (k) { const b = document.createElementNS('http://www.w3.org/2000/svg', 'tspan'); b.setAttribute('class', 'dk-k'); if (TALL.includes(m)) { b.setAttribute('x', t.getAttribute('x')); b.setAttribute('dy', '24'); } else b.setAttribute('dx', '7'); b.textContent = k; t.append(b); } } });
  const all = (m) => box0.querySelectorAll(`.dk[data-m="${m}"]`), timers = new Map();
  const swing = (k) => { const c = SWING[k] && box0.querySelector(`[data-c="${SWING[k]}"]`); if (!c || !c.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return; const a = k === 42 || k === 44 ? 0.5 : k === 53 ? 0.6 : 1.6; c.getAnimations && c.getAnimations().forEach((q) => q.cancel()); c.animate([0, 1, -0.75, 0.5, -0.3, 0.15, 0].map((f) => ({ transform: `rotate(${f * a}deg) scaleY(${1 - Math.abs(f) * a * 0.05})` })), { duration: k === 42 || k === 44 ? 300 : 1000, easing: 'ease-out' }); };
  const flash = (m, cls = 'on', ms = 130) => { const k = kitDrum(m); if (k == null) return; swing(k); all(k).forEach((e) => e.classList.add(cls)); const id = cls + k; clearTimeout(timers.get(id)); timers.set(id, setTimeout(() => all(k).forEach((e) => e.classList.remove(cls)), ms)); };
  const mark = (m, cls, on) => { const k = kitDrum(m); if (k != null) all(k).forEach((e) => e.classList.toggle(cls, !!on)); };
  // where it is struck and how hard the pen presses give the loudness: the middle of a drum is louder
  const strike = (e, g) => { const r = g.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5, mid = 1 - Math.min(1, 2 * Math.hypot(x, y)); return e.pointerType === 'pen' && e.pressure > 0 ? 0.35 + 0.65 * Math.min(1, e.pressure * 1.4) : 0.62 + 0.33 * mid; };
  box0.addEventListener('pointerdown', (e) => { const g = e.target.closest('.dk'); if (!g || e.button) return; e.preventDefault(); pts.set(e.pointerId, g); hit(+g.dataset.m, strike(e, g)); });
  // sliding over several drums plays them all, a mouse only with the button held
  box0.addEventListener('pointermove', (e) => { if (!pts.has(e.pointerId)) return; const t = document.elementFromPoint(e.clientX, e.clientY), g = t && box0.contains(t) ? t.closest('.dk') : null; if (g === pts.get(e.pointerId)) return; pts.set(e.pointerId, g); if (g) hit(+g.dataset.m, strike(e, g) * 0.85); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) addEventListener(n, (e) => pts.delete(e.pointerId));
  for (const n of ['touchstart', 'touchmove']) box0.addEventListener(n, (e) => { if (e.cancelable && e.target.closest('.dk')) e.preventDefault(); }, { passive: false });
  box0.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); });
  draw();
  return { flash, mark, draw, names, clear: () => box0.querySelectorAll('.dk').forEach((e) => { e.classList.remove('hint', 'mark', 'on', 'good', 'wrong'); }) };
}

// ---------- the beat box: pure functions ----------
export const emptyBeat = () => ({ div: 12, bar: 192, bars: 1, h: {} });
/** a beat from the list, repeated to fill its bars */
export function beatOf(id, bars = 1) { const g = GROOVES[id], n = g.len / g.div, h = {}; for (const [m, l] of Object.entries(g.h)) { h[m] = []; for (let b = 0; b < bars; b++) l.forEach((s) => h[m].push(s + b * n)); } return { div: g.div, bar: g.len, bars, h }; }
export const stepsOf = (B) => (B.bar / B.div) * B.bars;
export function toggleStep(B, m, s, on = null) { const l = B.h[m] || (B.h[m] = []), i = l.indexOf(s); if (i >= 0 && on !== true) l.splice(i, 1); else if (i < 0 && on !== false) { l.push(s); l.sort((a, b) => a - b); } if (!l.length) delete B.h[m]; return B; }
/** more bars repeat what is there, fewer keep the first ones */
export function setBars(B, bars) { const n = B.bar / B.div, h = {}; for (const [m, l] of Object.entries(B.h)) { const x = []; for (let b = 0; b < bars; b++) l.forEach((s) => { if (Math.floor(s / n) === b % B.bars) x.push((s % n) + b * n); }); if (x.length) h[m] = x; } return { ...B, bars, h }; }
/** the step nearest to a moment in the loop (`pos` in 1/48 of a quarter) */
export const nearStep = (B, pos) => { const n = stepsOf(B); return ((Math.round(pos / B.div) % n) + n) % n; };
/** hits of one bar for js/drumgrid.js */
export const barOf = (B, b) => { const n = B.bar / B.div; return Object.entries(B.h).flatMap(([m, l]) => l.filter((s) => Math.floor(s / n) === b).map((s) => ({ t: (s - b * n) * B.div, m: +m }))); };

const ROWS = [49, 51, 46, 42, 50, 47, 43, 38, 37, 39, 36];
const KITS = [['drums', 'Schlagzeug'], ['drums-brush', 'Besen'], ['drums-808', 'Drumcomputer (808)'], ['synth', 'Einfach (ohne Aufnahmen)']];

/** the page Mehr → Schlagzeug */
export function setupTrommel({ box, engine, settings, save, ico, esc, toast, keyName, toScore }) {
  const S = settings.drums || (settings.drums = {}); let B = S.beat && S.beat.h ? S.beat : beatOf('rock'), run = null, learn = false, learnM = null, gone = null;
  const bpm = () => S.bpm || 100, keep = () => { S.beat = B; save(); if (gone && Object.keys(B.h).length) { gone = null; sync(); } };
  const keyOf = (m) => { if (!hasKeys()) return ''; const l = Object.entries(keyMap(settings)).filter(([, x]) => x === m).map(([c]) => (c === 'Space' ? 'Leer' : keyName(c))); return l.slice(0, 2).join(' '); };
  const hasKeys = () => matchMedia('(any-pointer: fine)').matches || S.keys;
  box.innerHTML = `<div class="tr-top"><div class="seg" role="group" aria-label="Ansicht"><button class="segb" data-v="kit">Schlagzeug</button><button class="segb" data-v="pads">Pads</button></div>
    <div class="sel-wrap"><select data-a="kit" aria-label="Klang des Schlagzeugs">${KITS.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select></div>
    <button class="btn ghost tr-learn" data-a="learn" aria-pressed="false">${ico('keyboard')} Tasten ändern</button></div>
    <p class="tr-tip" role="status"></p><div class="tr-kit"></div>
    <div class="tr-beat"><div class="tr-bar"><button class="btn primary" data-a="play">${ico('play')} <span>Abspielen</span></button>
      <label class="tr-f">Tempo <input type="number" data-a="bpm" min="30" max="260" inputmode="numeric"></label>
      <div class="sel-wrap"><select data-a="groove" aria-label="Rhythmus"><option value="">Rhythmus wählen …</option>${Object.entries(GROOVES).map(([k, g]) => `<option value="${k}">${esc(g.name)}</option>`).join('')}</select></div>
      <div class="sel-wrap"><select data-a="bars" aria-label="Länge">${[1, 2, 4].map((n) => `<option value="${n}">${n} Takt${n > 1 ? 'e' : ''}</option>`).join('')}</select></div>
      <div class="sel-wrap"><select data-a="grid" aria-label="Raster"><option value="12">Sechzehntel</option><option value="24">Achtel</option><option value="16">Triolen</option></select></div>
      <label class="chip tgl"><input type="checkbox" data-a="over"><span>Mitschreiben</span></label><label class="chip tgl"><input type="checkbox" data-a="click"><span>Klick</span></label>
      <button class="btn ghost" data-a="clear">${ico('trash')} Leeren</button><button class="btn" data-a="score">${ico('pen')} In den Notensatz</button></div>
    <div class="tr-grid" role="grid" aria-label="Rhythmus im Raster"></div></div>`;
  const q = (a) => box.querySelector(`[data-a="${a}"]`), grid = box.querySelector('.tr-grid'), tip = box.querySelector('.tr-tip');
  const kit = makeKit(box.querySelector('.tr-kit'), { hit: (m, v) => play(m, v), view: () => S.view || 'kit', keyOf });
  box.querySelector('.tr-learn').classList.toggle('hidden', !hasKeys());
  const say = () => { tip.textContent = learn ? (learnM ? `Jetzt die Taste für „${drumOf(learnM).name}“ drücken.` : 'Trommel antippen, dann die Taste drücken. Noch einmal auf „Tasten ändern“ beendet es.') : ''; tip.classList.toggle('hidden', !learn); };
  function drawGrid() {
    const n = stepsOf(B), per = B.bar / B.div, beat = 48 / B.div, rows = [...new Set([...ROWS, ...Object.keys(B.h).map(Number)])];
    rows.sort((a, b) => DRUMS.findIndex((d) => d.m === a) - DRUMS.findIndex((d) => d.m === b));
    grid.style.setProperty('--n', n);
    grid.innerHTML = rows.map((m) => `<div class="tr-row" role="row"><button class="tr-n" data-m="${m}" title="${esc(drumOf(m).name)} anhören">${esc(drumOf(m).short)}</button>${Array.from({ length: n }, (_, s) => `<button class="tr-s${s % per === 0 ? ' b1' : s % beat === 0 ? ' b' : ''}${(B.h[m] || []).includes(s) ? ' on' : ''}" data-m="${m}" data-s="${s}" aria-label="${esc(drumOf(m).short)}, Feld ${s + 1}" aria-pressed="${(B.h[m] || []).includes(s)}"></button>`).join('')}</div>`).join('');
  }
  const sync = () => { q('clear').innerHTML = gone && !Object.keys(B.h).length ? `${ico('undo')} Zurückholen` : `${ico('trash')} Leeren`; q('kit').value = S.kit || 'drums'; q('bpm').value = bpm(); q('bars').value = B.bars; q('grid').value = B.div; q('click').checked = !!S.click; q('over').checked = !!S.over; box.querySelectorAll('[data-v]').forEach((b) => { const on = b.dataset.v === (S.view || 'kit'); b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); }); };
  const cell = (m, s) => grid.querySelector(`.tr-s[data-m="${m}"][data-s="${s}"]`);
  const paint = (m, s) => { const c = cell(m, s); if (!c) { drawGrid(); return; } const on = (B.h[m] || []).includes(s); c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); };
  // ----- playing -----
  function play(m, vel = 0.8) {
    engine.init().then(() => engine.wake && engine.wake()); engine.playDrum(m, vel, engine.now); kit.flash(m);
    if (learn) { learnM = kitDrum(m); say(); return; }
    if (run && S.over) { const sec = 60 / bpm() / 48, len = B.bar * B.bars, s = nearStep(B, (((engine.heardNow ?? engine.now) - run.t0) / sec % len + len) % len), k = kitDrum(m); if (k != null && !(B.h[k] || []).includes(s)) { toggleStep(B, k, s, true); run.skip = `${k}:${s}`; paint(k, s); keep(); } }
  }
  async function start() {
    await engine.init(); if (engine.wake) await engine.wake(); await engine.loadDrums();
    if (run) return;
    const t0 = engine.now + 0.12; run = { t0, k: 0, at: t0, bpm: bpm() }; run.id = setInterval(pump, 25); pump(); ui();
  }
  function halt() { if (!run) return; clearInterval(run.id); run = null; grid.querySelectorAll('.cur').forEach((e) => e.classList.remove('cur')); ui(); }
  const ui = () => { const b = q('play'); b.innerHTML = `${ico(run ? 'stop' : 'play')} <span>${run ? 'Stopp' : 'Abspielen'}</span>`; b.classList.toggle('on', !!run); };
  function pump() {
    if (!run) return; const n = stepsOf(B);
    while (run && run.at < engine.now + 0.14) {
      const sec = 60 / bpm() / 48, s = run.k % n, at = run.at, per = B.bar / B.div;
      if (s === 0) run.t0 = at;
      for (const [m, l] of Object.entries(B.h)) if (l.includes(s)) { if (run.skip === `${m}:${s}`) { run.skip = null; continue; } engine.playDrum(+m, s % (48 / B.div) === 0 ? 0.8 : 0.62, at); later(at, () => kit.flash(+m)); }
      if (S.click && s % Math.max(1, 48 / B.div) === 0) engine.click(at, s % per === 0, 0.8);
      later(at, () => { grid.querySelectorAll('.cur').forEach((e) => e.classList.remove('cur')); grid.querySelectorAll(`.tr-s[data-s="${s}"]`).forEach((e) => e.classList.add('cur')); });
      run.k = (run.k + 1) % n; run.at += B.div * sec;
    }
  }
  const later = (at, f) => { const r = run; setTimeout(() => { if (run === r) f(); }, Math.max(0, (at - (engine.heardNow ?? engine.now)) * 1000)); };
  // ----- buttons -----
  box.addEventListener('click', (e) => {
    const v = e.target.closest('[data-v]'), s = e.target.closest('.tr-s'), n = e.target.closest('.tr-n'), a = e.target.closest('button[data-a]');
    if (v) { S.view = v.dataset.v; save(); sync(); kit.draw(); } else if (s) { const m = +s.dataset.m; toggleStep(B, m, +s.dataset.s); paint(m, +s.dataset.s); keep(); if (!run && (B.h[m] || []).includes(+s.dataset.s)) { engine.init().then(() => engine.playDrum(m, 0.8, engine.now)); kit.flash(m); } } else if (n) play(+n.dataset.m, 0.8);
    else if (a) {
      const k = a.dataset.a;
      if (k === 'play') { if (run) halt(); else start(); }
      if (k === 'learn') { learn = !learn; learnM = null; a.classList.toggle('on', learn); a.setAttribute('aria-pressed', learn); S.keys = S.keys || learn; say(); kit.names(); }
      if (k === 'clear') { if (gone && !Object.keys(B.h).length) { B = gone; gone = null; } else { gone = B; B = { ...B, h: {} }; } keep(); drawGrid(); sync(); }
      if (k === 'score') { if (!Object.keys(B.h).length) toast('Es steht noch kein Schlag im Raster.', 2400); else { halt(); toScore(B, bpm()); } }
    }
  });
  box.addEventListener('change', (e) => {
    const a = e.target.dataset.a, v = e.target.value; if (!a) return;
    if (a === 'kit') { S.kit = v; engine.drumKit = v; engine.init().then(() => engine.loadDrums()).then(() => { engine.playDrum(38, 0.8, engine.now); }); }
    if (a === 'bpm') { S.bpm = Math.max(30, Math.min(260, Math.round(+v) || 100)); e.target.value = S.bpm; }
    if (a === 'groove' && v) { B = beatOf(v, B.bars); e.target.value = ''; drawGrid(); sync(); if (run) { run.k = 0; run.at = Math.max(run.at, engine.now); } }
    if (a === 'bars') { B = setBars(B, +v); drawGrid(); if (run) run.k %= stepsOf(B); }
    if (a === 'grid') { const d = +v, h = {}; for (const [m, l] of Object.entries(B.h)) h[m] = [...new Set(l.map((s) => Math.round((s * B.div) / d)))].filter((s) => s * d < B.bar * B.bars); B = { ...B, div: d, h }; drawGrid(); if (run) { run.k = 0; } }
    if (a === 'over') S.over = e.target.checked; if (a === 'click') S.click = e.target.checked;
    keep();
  });
  sync(); drawGrid(); say();
  return {
    play, halt, kit, show: () => { engine.init().then(() => engine.loadDrums()).catch(() => {}); kit.names(); },
    /** a PC key: true when the kit has used it */
    key(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return false;
      if (learn && learnM && /^(Key|Digit|Space|Comma|Period|Slash|Semicolon|Quote|Bracket|Backslash|Minus|Equal|Intl|Numpad|Arrow)/.test(e.code)) { settings.drumKeys = { ...(settings.drumKeys || {}), [e.code]: learnM }; save(); kit.names(); toast(`„${e.code === 'Space' ? 'Leertaste' : keyName(e.code)}“ spielt jetzt: ${drumOf(learnM).name}`, 2200); learnM = null; say(); return true; }
      const m = keyMap(settings)[e.code]; if (m == null) return false; if (!e.repeat) { if (!S.keys) { S.keys = true; kit.names(); box.querySelector('.tr-learn').classList.remove('hidden'); } play(m, e.shiftKey ? 1 : 0.8); } return true;
    },
  };
}

/** the small kit over the notes in "Üben": lights up what is written, can be played along */
export function setupKitWindow({ settings, save, ico, hit, keyName, area, onChange = () => {} }) {
  const S = () => settings.drumWin || (settings.drumWin = {}), el = document.createElement('div'); el.id = 'miniDrum'; el.className = 'mini-kb mini-dr hidden'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Schlagzeug');
  el.innerHTML = `<div class="mk-h"><b>Schlagzeug</b><span class="mk-g" aria-hidden="true"></span><button data-k="v" title="Schlagzeug oder Pads">${ico('grid')}</button><button data-k="x" title="Schließen" aria-label="Schließen">${ico('x')}</button></div><div class="mk-dk"></div><div class="mk-s" title="Größe ändern"></div>`;
  document.body.appendChild(el); const keys = () => matchMedia('(any-pointer: fine)').matches;
  const kit = makeKit(el.querySelector('.mk-dk'), { hit, view: () => S().view || 'kit', keyOf: (m) => { if (!keys()) return ''; const l = Object.entries(keyMap(settings)).filter(([c, x]) => x === m && c !== 'Space').map(([c]) => keyName(c)); return l.slice(0, 2).join(' '); } });
  /** without a place of its own: bottom right over the sheet, above the play controls */
  const fit = () => {
    const s = S(), W = innerWidth, H = innerHeight, a = area(), w = Math.max(220, Math.min(W - 8, s.w || Math.min(440, a.r - a.l - 12))), h = Math.max(180, Math.min(H - 8, s.h || Math.min(w * 0.64 + 56, (a.b - a.t) * 0.62)));
    const x = s.x == null ? a.r - w - 6 : s.x * (W - w), y = s.y == null ? a.b - h : s.y * (H - h);
    el.style.cssText = `left:${Math.round(Math.max(4, Math.min(W - w - 4, x)))}px;top:${Math.round(Math.max(4, Math.min(H - h - 4, y)))}px;width:${Math.round(w)}px;height:${Math.round(h)}px`;
  };
  const drag = (grip, move) => grip.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button') || e.button) return; e.preventDefault(); const r = el.getBoundingClientRect(), id = e.pointerId; try { grip.setPointerCapture(id); } catch (x) { /* gone already */ }
    const go = (p) => { if (p.pointerId === id) { move(r, p.clientX - e.clientX, p.clientY - e.clientY); fit(); } }, stop = (p) => { if (p.pointerId !== id) return; grip.removeEventListener('pointermove', go); grip.removeEventListener('pointerup', stop); grip.removeEventListener('pointercancel', stop); save(); };
    grip.addEventListener('pointermove', go); grip.addEventListener('pointerup', stop); grip.addEventListener('pointercancel', stop);
  });
  const place = (x, y, w, h) => { S().x = Math.max(0, Math.min(1, x / Math.max(1, innerWidth - w))); S().y = Math.max(0, Math.min(1, y / Math.max(1, innerHeight - h))); };
  drag(el.querySelector('.mk-h'), (r, dx, dy) => place(r.left + dx, r.top + dy, r.width, r.height));
  drag(el.querySelector('.mk-s'), (r, dx, dy) => { const w = Math.max(220, Math.min(innerWidth - r.left - 4, r.width + dx)), h = Math.max(180, Math.min(innerHeight - r.top - 4, r.height + dy)); S().w = Math.round(w); S().h = Math.round(h); place(r.left, r.top, w, h); });
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (!b) return; if (b.dataset.k === 'x') show(false); else { S().view = S().view === 'pads' ? 'kit' : 'pads'; save(); kit.draw(); } });
  addEventListener('resize', () => { if (open()) fit(); });
  const open = () => !el.classList.contains('hidden');
  let want = false;
  function show(on, keep = true) { want = on; if (keep) { S().off = !on; save(); } el.classList.toggle('hidden', !on); if (on) fit(); else kit.clear(); onChange(on); }
  return { kit, show, open, keys: () => keyMap(settings), hide: () => { if (open()) { el.classList.add('hidden'); kit.clear(); } }, back: () => { if (want) { el.classList.remove('hidden'); fit(); } }, el };
}
