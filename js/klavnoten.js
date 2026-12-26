// Notes above the keys in "Klavier": a piece of the files, in place of the names of the chords. Nothing but the sheet; it moves along,
// either with what is played on the keys or in tempo. PDF, pictures and texts scroll evenly.
// H: { box, ico, esc, toast, settings, save, list(), load(id), pick(title, html, onOk), onOpen(on) }   load → { name, sc } | { name, pages: [w => canvas] } 
import { layout } from './editor.js';
import { perform } from './express.js';
import { playOrder } from './navorder.js';

/** the places of a piece one after another: [{ t, set: tones that begin there }] */
export function stepsOf(notes) {
  const M = new Map(); for (const n of notes) { const t = Math.round(n.src ?? n.t); if (!M.has(t)) M.set(t, new Set()); M.get(t).add(n.m); } return [...M].sort((a, b) => a[0] - b[0]).map(([t, set]) => ({ t, set }));
}
/** follows somebody who plays from the notes: one hand alone, wrong tones, a skipped bar or a repeat are no obstacle */
export class Follower {
  constructor(steps, span = 192) { this.steps = steps; this.span = span; this.to(0); }
  to(i) { this.i = i; this.hit = new Set(); this.miss = 0; this.last = []; this.fresh = true; }
  toTick(t) { let b = 0; this.steps.forEach((s, i) => { if (Math.abs(s.t - t) < Math.abs(this.steps[b].t - t)) b = i; }); this.to(b); return this.steps[b]; }
  /** a key goes down; returns the place where the player is now */
  note(m) {
    const S = this.steps; if (!S.length) return null; this.last.push(m); if (this.last.length > 6) this.last.shift();
    const see = (same, max) => { for (let k = this.i; k < S.length && S[k].t - S[this.i].t <= max; k++) { if (k === this.i && this.hit.has(m)) continue; for (const x of S[k].set) if (same(x)) return k; } return -1; };
    let k = see((x) => x === m, this.span); if (k < 0) { k = see((x) => (x - m) % 12 === 0, this.span / 4); }
    if (k >= 0) { if (k !== this.i) { this.i = k; this.hit = new Set(); } this.hit.add(m); this.miss = 0; return S[k]; }
    // the tone does not belong here: after a few of them, look where these tones stand in a row
    if (++this.miss >= 3 && this.last.length >= 4) { const j = this.find(this.last.slice(-4)); if (j >= 0) { this.i = j; this.hit = new Set([m]); this.miss = 0; } }
    return S[this.i];
  }
  find(l) {
    const S = this.steps; let best = -1, far = 1e9;
    for (let s = 0; s < S.length; s++) { if (!S[s].set.has(l[0])) continue; let k = s, ok = true; for (let q = 1; q < l.length && ok; q++) { let j = l[q] === l[q - 1] ? k + 1 : k; while (j < S.length && S[j].t - S[k].t <= this.span / 2 && !S[j].set.has(l[q])) j++; if (j < S.length && S[j].t - S[k].t <= this.span / 2) k = j; else ok = false; } if (ok && Math.abs(k - this.i) < far) { best = k; far = Math.abs(k - this.i); } }
    return best;
  }
}

export function setupReader(H) {
  const { box, ico, esc, settings } = H, S = () => settings.klavNoten || (settings.klavNoten = {}); let D = null, V = null, run = 0, sys = [], at = 0, F = null, play = null, more = null, want = 0, eye = null, hand = 0;
  box.innerHTML = `<div class="kn-b"><button class="kn-t" data-k="pick" title="Anderes Stück"><b></b>${ico('down')}</button><button data-k="play" title="Im Tempo mitlaufen" aria-label="Im Tempo mitlaufen">${ico('play')}</button><span class="kn-v"><button data-k="slow" aria-label="Langsamer">−</button><b></b><button data-k="fast" aria-label="Schneller">+</button></span><button data-k="follow" title="Folgt deinem Spiel auf den Tasten" aria-label="Folgt deinem Spiel">${ico('piano')}</button><button data-k="out" title="Kleiner" aria-label="Noten kleiner">${ico('zoomout')}</button><button data-k="in" title="Größer" aria-label="Noten größer">${ico('zoomin')}</button><button data-k="x" title="Noten schließen" aria-label="Noten schließen">${ico('x')}</button></div><div class="kn-s" tabindex="-1"></div>`;
  const q = (s) => box.querySelector(s), roll = q('.kn-s'), size = () => Math.max(0.5, Math.min(2.2, S().size || 1)), follows = () => S().follow !== false;
  const speed = () => (V ? Math.round(V.bpm * (S().rate?.[D.id] || 1)) : S().roll || 5);
  function face() {
    if (!D) return; q('.kn-t b').textContent = D.name; q('.kn-v b').textContent = speed(); q('.kn-v').title = V ? 'Tempo in Schlägen pro Minute' : 'Wie schnell das Blatt läuft'; const p = q('[data-k=play]'); p.classList.toggle('on', !!play); p.innerHTML = ico(play ? 'pause' : 'play'); const f = q('[data-k=follow]'); f.classList.toggle('hidden', !V); f.classList.toggle('on', follows()); f.setAttribute('aria-pressed', follows());
  }
  async function open(id) {
    const my = ++run; halt(); let d; try { d = await H.load(id); } catch (e) { d = null; H.toast('Das Stück lässt sich nicht öffnen: ' + e.message, 4000); } if (my !== run) return; if (!d) { if (!D) close(); return; }
    if (D && D.close) D.close(); D = { ...d, id }; V = null; at = 0; sys = []; F = null; S().id = id; H.save(); box.classList.remove('hidden'); H.onOpen(true);
    if (d.sc) { const L = layout(d.sc); let p = null; try { p = perform(d.sc, { L, order: playOrder(d.sc, L.nMeas), from: 0, to: Infinity, use: () => true, chordTones: () => [] }); } catch (e) { console.warn('Noten im Klavier:', e); } V = { L, end: L.mStart[L.nMeas - 1] + L.mLen[L.nMeas - 1], pos: p ? p.pos : [], total: p ? p.total : 0, bpm: d.sc.tempo || 90 }; F = new Follower(stepsOf(L.pv.flatMap((v) => v.flatMap((l) => { let was = null; return l.flatMap((x) => { const held = was && was.e !== x.e && was.e.tie ? (was.e.n || []).map((n) => n.m) : []; const o = !x.first || x.e.rest || x.e.gr ? [] : (x.e.n || []).filter((n) => !held.includes(n.m)).map((n) => ({ t: x.t, m: n.m })); was = x; return o; }); })))); }
    face(); await draw(); roll.scrollTop = 0;
  }
  function close() { halt(); run++; if (eye) eye.disconnect(); if (D && D.close) D.close(); D = V = F = null; sys = []; roll.replaceChildren(); delete S().id; H.save(); box.classList.add('hidden'); H.onOpen(false); }
  async function draw() {
    const my = run, w = roll.clientWidth; if (eye) eye.disconnect(); if (!w) { drawn = 0; return; } drawn = w; const same = () => my === run && drawn === w; const Z = size(); roll.dataset.z = Z;
    if (!V) {
      const L = D.pages.map(() => { const x = document.createElement('div'); x.className = 'kn-p'; x.style.width = Math.min(Z, 2) * 100 + '%'; return x; }); roll.replaceChildren(...L);
      eye = new IntersectionObserver((E) => { for (const e of E) if (e.isIntersecting && !e.target.firstChild && !e.target.busy) { const x = e.target; x.busy = true; D.pages[L.indexOf(x)](Math.min(2400, w * Z * Math.min(2, devicePixelRatio || 1))).then((c) => { if (same()) { x.style.aspectRatio = `${c.width || c.naturalWidth} / ${c.height || c.naturalHeight}`; x.replaceChildren(c); } }, () => { x.textContent = 'Diese Seite lässt sich nicht zeigen.'; }); } }, { root: roll, rootMargin: '900px' }); L.forEach((x) => eye.observe(x)); return;
    }
    const { draw: one } = await import('./scancmp.js'), sc = D.sc, n = V.L.nMeas, step = Math.max(1, Math.min(8, Math.round(w / (185 * Z)))), tail = document.createElement('p'), list = []; let m = 0, busy = false, seen = true, first = true, cap = 9; tail.className = 'kn-e'; tail.textContent = 'Noten werden gezeichnet …'; if (!sys.length) roll.replaceChildren(tail); want = V.L.measAt(at);
    more = async () => {
      if (busy) return; busy = true;
      while (m < n && (seen || m <= want) && same() && Z === size()) {
        const m0 = m, m1 = Math.min(n, m + step) - 1, r = await one(sc, m0, m1).catch((e) => (console.warn('Noten im Klavier:', e), null)); if (!same() || Z !== size()) return; m = m1 + 1; if (!r) continue;
        const d = document.createElement('div'); d.className = 'kn-y'; d.style.aspectRatio = `${r.w} / ${r.h}`; let k = Math.min(1.15 * Z, w / r.w); if (first) { const room = (roll.clientHeight - 14) / r.h; if (Z <= 1 && room < k) k = Math.max(room, k * 0.62); cap = k * 1.08; } k = Math.min(k, cap); d.style.width = Math.min(100, (r.w * k / w) * 100) + '%'; // a line fits into the window, all lines have about the same size
         d.append(r.svg); if (first) { roll.replaceChildren(tail); sys = list; first = false; } roll.insertBefore(d, tail); list.push({ d, r, m0, m1 }); eye.observe(tail); place(list.length === 1 && at === 0 ? false : m0 <= V.L.measAt(at) && m1 >= V.L.measAt(at));
        await new Promise((ok) => setTimeout(ok, 0)); seen = tail.getBoundingClientRect().top < roll.getBoundingClientRect().bottom + 700;
      }
      busy = false; if (m >= n) { eye.disconnect(); tail.textContent = ''; }
    };
    eye = new IntersectionObserver((E) => { seen = E[E.length - 1].isIntersecting; if (seen) more(); }, { root: roll, rootMargin: '700px' }); await more();
  }
  let drawn = 0;
  function place(go) {
    if (!V) return; const L = V.L, m = L.measAt(Math.min(at, V.end - 1)), y = sys.find((x) => m >= x.m0 && m <= x.m1); let c = roll.querySelector('.kn-c'); if (m + 4 > want) { want = m + 4; if (more) more(); } if (!y) return;
    if (!c || c.parentNode !== y.d) { if (c) c.remove(); c = document.createElement('i'); c.className = 'kn-c'; y.d.append(c); if (go) look(y); }
    const k = m - y.m0, B = y.r.bars[k], l = [...(y.r.pts[k] || [])], off = at - L.mStart[m]; if (!B) return; if (!l.length) l.push([0, B[0]]); l.push([L.mLen[m], B[1]]); let i = 0; while (i < l.length - 2 && l[i + 1][0] <= off + 0.01) i++; const [a, x] = l[i], [b, z] = l[i + 1]; c.style.left = (off <= a ? x : x + (z - x) * Math.min(1, (off - a) / Math.max(1, b - a))) * 100 + '%';
  }
  // the line that is played stands at the top, the next ones below it. Moved by hand: left alone for a moment
  function look(y) { if (performance.now() - hand < 2500) return; const r = y.d.getBoundingClientRect(), b = roll.getBoundingClientRect(); roll.scrollTo({ top: Math.max(0, roll.scrollTop + r.top - b.top - Math.max(6, Math.min(b.height - r.height, 40) / 2)), behavior: 'smooth' }); }
  const tickAt = (s) => { const P = V.pos; let a = 0, b = P.length - 1; while (a < b) { const c = (a + b + 1) >> 1; if (P[c][0] <= s) a = c; else b = c - 1; } const p = P[a], n = P[a + 1]; return !n ? p[1] : n[1] > p[1] ? p[1] + (n[1] - p[1]) * Math.min(1, (s - p[0]) / Math.max(0.001, n[0] - p[0])) : p[1]; };
  const secAt = (t) => { const p = V.pos; let b = 0; for (let i = 0; i < p.length; i++) { if (p[i][1] <= t + 1 && (p[i][1] > p[b][1] || p[b][1] > t + 1)) b = i; } return p[b] ? p[b][0] : 0; };
  function start() {
    if (V && !V.pos.length) return; if (V && at >= V.end - 200) at = 0; if (!V && roll.scrollTop >= roll.scrollHeight - roll.clientHeight - 2) roll.scrollTop = 0; play = { last: performance.now(), s: V ? secAt(at) : 0, y: roll.scrollTop }; hand = 0;
    const tick = (now) => { if (!play) return; const dt = Math.min(0.25, (now - play.last) / 1000); play.last = now;
      if (V) { play.s += dt * speed() / V.bpm; if (play.s >= V.total) { halt(); return; } at = tickAt(play.s); place(true); } else if (now - hand > 900) { play.y += dt * speed() * 5 * Math.max(0.5, roll.clientWidth / 700) * size(); roll.scrollTop = play.y; if (play.y >= roll.scrollHeight - roll.clientHeight) { halt(); return; } } else play.y = roll.scrollTop;
      play.raf = requestAnimationFrame(tick); };
    play.raf = requestAnimationFrame(tick); face();
  }
  function halt() { if (!play) return; cancelAnimationFrame(play.raf); play = null; if (F) F.toTick(at); face(); }
  async function picker() {
    const L = await H.list(), d = H.pick('Noten am Klavier', `<input type="search" class="kn-q" placeholder="Suchen …" aria-label="Stücke suchen"><div class="kn-l"></div>`), show = () => { const w = d.querySelector('.kn-q').value.trim().toLowerCase(); d.querySelector('.kn-l').innerHTML = L.filter((x) => (x.name + ' ' + x.sub).toLowerCase().includes(w)).slice(0, 80).map((x) => `<button data-id="${esc(x.id)}" class="${D && D.id === x.id ? 'on' : ''}">${ico(x.ic)}<b>${esc(x.name)}</b><small>${esc(x.sub)}</small></button>`).join('') || '<p class="muted small">Nichts gefunden.</p>'; };
    d.querySelector('.kn-q').oninput = show; show(); d.querySelector('.kn-l').onclick = (e) => { const b = e.target.closest('[data-id]'); if (b) { d.remove(); open(b.dataset.id); } };
  }
  q('.kn-b').onclick = (e) => {
    const b = e.target.closest('[data-k]'), k = b && b.dataset.k; if (!k) return;
    if (k === 'x') close(); else if (k === 'pick') picker(); else if (k === 'play') { if (play) halt(); else start(); }
    else if (k === 'follow') { S().follow = !follows(); H.save(); face(); H.toast(follows() ? 'Die Noten folgen deinem Spiel.' : 'Die Noten bleiben stehen, bis du sie bewegst.', 1800); }
    else if (k === 'in' || k === 'out') { S().size = Math.round(Math.max(0.5, Math.min(2.2, size() * (k === 'in' ? 1.2 : 1 / 1.2))) * 100) / 100; H.save(); draw(); }
    else if (V) { const v = Math.max(20, Math.min(300, speed() + (k === 'fast' ? 5 : -5))); (S().rate || (S().rate = {}))[D.id] = v / V.bpm; H.save(); face(); } else { S().roll = Math.max(1, Math.min(30, speed() + (k === 'fast' ? 1 : -1))); H.save(); face(); }
  };
  roll.onclick = (e) => {
    const y = V && sys.find((x) => x.d.contains(e.target)); if (!y) return; const r = y.d.getBoundingClientRect(), x = (e.clientX - r.left) / r.width; let best = null;
    y.r.bars.forEach((b, k) => { if (!b) return; for (const [t, a] of y.r.pts[k] || []) { const d = Math.abs(a + 0.008 - x) + (x < b[0] || x > b[1] ? 0.05 : 0); if (!best || d < best[0]) best = [d, V.L.mStart[y.m0 + k] + t]; } }); if (!best) return; at = best[1]; F.toTick(at); if (play) play.s = secAt(at); place(false);
  };
  for (const e of ['wheel', 'touchmove', 'pointerdown']) roll.addEventListener(e, () => { hand = performance.now(); }, { passive: true });
  let rt = 0; new ResizeObserver(() => { if (!D || Math.abs(roll.clientWidth - drawn) < 24) return; clearTimeout(rt); rt = setTimeout(() => { if (D && Math.abs(roll.clientWidth - drawn) >= 24) draw(); }, 200); }).observe(roll);
  return {
    open, close, halt, picker, name: () => (D ? D.name : ''), on: () => !!S().id, playing: () => !!play,
    /** the area is shown: the piece of the last time comes back */
    show: () => { if (S().id && !D) open(S().id); }, note: (m) => { if (!F || play || !follows()) return; const s = F.note(m); if (s) { at = s.t; place(true); } },
    steps: () => (F ? F.steps : []), tick: (t) => { if (F) at = F.toTick(t).t; place(true); },
    state: () => ({ at, sys: sys.length, i: F && F.i, playing: !!play, top: roll.scrollTop }),
  };
}
