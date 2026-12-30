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
const cym = (m, x, y, rx, ry, more = '') => `<g class="dk" data-m="${m}"><ellipse class="dk-cy" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/><ellipse class="dk-gr" cx="${x}" cy="${y}" rx="${rx * 0.66}" ry="${ry * 0.66}"/><ellipse class="dk-gr" cx="${x}" cy="${y}" rx="${rx * 0.2}" ry="${ry * 0.26}"/>${more}</g>`;
const tom = (m, x, y, rx, ry, h) => `<g class="dk" data-m="${m}"><path class="dk-sh" d="M${x - rx} ${y}v${h}a${rx} ${ry} 0 0 0 ${2 * rx} 0v${-h}z"/><ellipse class="dk-hd" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/></g>`;
const lab = (m, x, y) => `<text class="dk-t" data-l="${m}" x="${x}" y="${y}"></text>`;
const box = (m, x) => `<g class="dk" data-m="${m}"><rect class="dk-bx" x="${x}" y="572" width="164" height="60" rx="16"/></g>${lab(m, x + 82, 609)}`;
const stand = (x, y, b) => `<path class="dk-st" d="M${x} ${y}V${b}M${x} ${b - 30}l-34 30M${x} ${b - 30}l34 30"/>`;
const KIT = `<svg viewBox="0 0 1000 640" role="group" aria-label="Schlagzeug" xmlns="http://www.w3.org/2000/svg">
${stand(130, 300, 540)}${stand(265, 120, 540)}${stand(742, 110, 540)}${stand(880, 250, 540)}
<g class="dk" data-m="36"><circle class="dk-sh" cx="505" cy="405" r="146"/><circle class="dk-hd" cx="505" cy="405" r="128"/></g>${lab(36, 505, 440)}
${tom(50, 415, 205, 84, 52, 62)}${lab(50, 415, 212)}${tom(47, 600, 205, 88, 54, 66)}${lab(47, 600, 212)}
${tom(43, 755, 415, 112, 66, 92)}${lab(43, 755, 424)}
<g class="dk" data-m="37"><path class="dk-sh" d="M185 418v46a118 70 0 0 0 236 0v-46z"/><ellipse class="dk-rim" cx="303" cy="418" rx="118" ry="70"/></g><g class="dk" data-m="38"><ellipse class="dk-hd" cx="303" cy="418" rx="88" ry="50"/></g>${lab(38, 303, 427)}${lab(37, 303, 517)}
${cym(42, 128, 318, 104, 32)}${lab(42, 128, 326)}${cym(46, 128, 250, 104, 32)}${lab(46, 128, 258)}
<g class="dk" data-m="44"><rect class="dk-bx" x="76" y="496" width="104" height="58" rx="14"/></g>${lab(44, 128, 533)}
${cym(49, 238, 116, 128, 42)}${lab(49, 238, 124)}${cym(55, 500, 66, 84, 28)}${lab(55, 500, 74)}${cym(57, 742, 96, 112, 38)}${lab(57, 742, 104)}${cym(52, 916, 122, 80, 30)}${lab(52, 916, 130)}
${cym(51, 868, 262, 126, 46)}${lab(51, 868, 296)}<g class="dk" data-m="53"><ellipse class="dk-bl" cx="868" cy="250" rx="46" ry="22"/></g>${lab(53, 868, 257)}
${box(56, 30)}${box(54, 222)}${box(39, 414)}${box(70, 606)}${box(63, 798)}</svg>`;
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
  const flash = (m, cls = 'on', ms = 130) => { const k = kitDrum(m); if (k == null) return; all(k).forEach((e) => e.classList.add(cls)); const id = cls + k; clearTimeout(timers.get(id)); timers.set(id, setTimeout(() => all(k).forEach((e) => e.classList.remove(cls)), ms)); };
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
