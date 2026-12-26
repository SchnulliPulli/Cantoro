// Three pages of the dialog for a piece (neustueck.js): its pages, its sound tracks, its MIDI commands. Each one works on
// a copy of the view of the piece (W) and hands it back when the dialog is closed with OK.
import { turned } from './docview.js';
import { inkBox, cutDialog } from './stage.js';
import { ranges, midiRows } from './stagemore.js';
import { order } from './seiten.js';

const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const secs = (t) => { const p = String(t).trim().split(':').map((x) => parseFloat(x.replace(',', '.'))); return p.some((x) => isNaN(x)) || !p.length ? null : p.reduce((a, b) => a * 60 + b, 0); };
/** "1-4, 7" for pages in their order */
export function orderText(l) { const o = []; for (const n of l) { const q = o[o.length - 1]; if (q && q[1] === n - 1) q[1] = n; else o.push([n, n]); } return o.map(([a, b]) => (a === b ? `${a}` : b === a + 1 ? `${a}, ${b}` : `${a}-${b}`)).join(', '); }

/** H: { load(rec), paint, keep(rec, q), letGo(q), pieces, autoTrim(), toast, ico, esc } */
export function pagesTab(box, H, r, W) {
  const { ico } = H; let q0 = null, src = [], l = [], at = 0, now = r, changed = null, busy = false, again = false, dead = false, touched = false; const ink = new Map();
  const vis = () => l.filter((q) => !q.off), trim = () => (W.trim ?? (H.autoTrim() ? 1 : 0)) === 1, $ = (s) => box.querySelector(s);
  box.innerHTML = `<div class="ns-pages"><div class="ns-pv"><div class="ns-pic"></div><div class="ns-nav"><button class="tbtn" data-a="prev" title="Vorige Seite">${ico('left')}</button><input type="range" min="1" max="1" value="1" aria-label="Seite"><button class="tbtn" data-a="next" title="Nächste Seite">${ico('right')}</button><b class="ns-n"></b></div></div>
    <div class="ns-ed"><div class="ns-tools">${[['ccw', 'undo', 'Links drehen'], ['cw', 'redo', 'Rechts drehen'], ['cut', 'crop', 'Zuschneiden'], ['off', 'trash', 'Weglassen'], ['back', 'left', 'Nach vorn'], ['fore', 'right', 'Nach hinten']].map(([a, i, t]) => `<button data-a="${a}">${ico(i)}<span>${t}</span></button>`).join('')}</div>
    <label class="srow">Drehen und Zuschneiden für alle Seiten <input type="checkbox" data-all></label><label class="srow">Weiße Ränder abschneiden <input type="checkbox" data-trim></label>
    <label class="srow">Reihenfolge <input data-order inputmode="text" maxlength="400" aria-label="Reihenfolge der Seiten" title="Zum Beispiel 1-4, 2, 5. Seiten dürfen mehrfach vorkommen."></label>
    <div class="row-inline"><button class="mini" data-a="add">${ico('plus')} Datei anhängen</button><button class="mini" data-a="paper">${ico('rows')} Notenpapier</button><button class="mini" data-a="reset">${ico('undo')} Wie in der Datei</button></div><p class="muted small" role="status" data-s></p></div></div>`;
  const say = (t) => { $('[data-s]').textContent = t; };
  async function open(rec) { q0 = await H.load(rec); if (dead) { H.letGo(q0); return; } src = q0.src; }
  async function start() { say('Die Seiten werden geladen …'); try { await open(now); l = ((W.pages || []).filter((q) => q.p >= 0 && q.p < src.length)).map((q) => ({ ...q })); if (!vis().length) l = src.map((_, p) => ({ p })); say(''); draw(); } catch (e) { say('Die Seiten lassen sich nicht zeigen: ' + e.message); } }
  const cutOf = async (q) => {
    if (q.c) return q.c; if (!trim()) return [0, 0, 1, 1];
    if (!ink.has(q.p)) { const S = src[q.p], cv = document.createElement('canvas'); await H.paint(cv, S, 0, [0, 0, 1, 1], 420, Math.round(420 / S.ratio)); ink.set(q.p, inkBox(cv) || [0, 0, 1, 1]); }
    return turned(ink.get(q.p), q.r || 0);
  };
  const pic = async (q, w, c) => { const S = src[q.p], rot = q.r || 0, ratio = ((rot % 180 ? 1 / S.ratio : S.ratio) * (c[2] - c[0])) / (c[3] - c[1]), cv = document.createElement('canvas'); await H.paint(cv, S, rot, c, w, Math.max(1, Math.round(w / ratio))); return cv; };
  function draw() {
    const v = vis(), n = v.length; at = Math.max(0, Math.min(n - 1, at)); const S = $('input[type=range]'); S.max = n; S.value = at + 1; S.disabled = n < 2; $('.ns-n').textContent = `${at + 1} / ${n}`; $('[data-trim]').checked = trim();
    if (document.activeElement !== $('[data-order]')) $('[data-order]').value = orderText(v.map((q) => q.p + 1)); $('[data-a=off]').disabled = n < 2; $('[data-a=back]').disabled = $('[data-a=prev]').disabled = !at; $('[data-a=fore]').disabled = $('[data-a=next]').disabled = at >= n - 1; show();
  }
  async function show() { // one picture after the other; what was asked for last counts
    if (busy) { again = true; return; } busy = true;
    do { again = false; const q = vis()[at]; if (!q || !src[q.p]) break; try { const cv = await pic(q, 760, await cutOf(q)); if (!again && !dead) $('.ns-pic').replaceChildren(cv); } catch (e) { console.warn(e); } } while (again && !dead); busy = false;
  }
  async function append(get) {
    const L = await get(); if (!L || !L.length || dead) return; say('Wird angehängt …');
    try {
      const P = [await H.pieces.part({ ...now, view: { ...W, pages: l } })]; for (const x of L) P.push(await H.pieces.part(x)); const c = await H.pieces.compose(P); if (dead) return;
      changed = { data: c.data, ann: c.ann, file: String(now.file || now.name).replace(/\.[^.]+$/, '') + '.pdf', mime: 'application/pdf', edited: Date.now() }; now = { ...now, ...changed }; H.letGo(q0); ink.clear(); await open(now); const n0 = vis().length; l = order(c.view, src.length); W.marks = c.view.marks; if (!W.marks) delete W.marks; touched = true; at = n0; say(''); draw();
    } catch (e) { say('Das ging nicht: ' + e.message); }
  }
  box.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-a]'); if (!b || !src.length) return; const a = b.dataset.a, v = vis(), q = v[at], all = $('[data-all]').checked, some = all ? v : [q]; if (a === 'prev') at--; else if (a === 'next') at++;
    else touched = true;
    if (a === 'cw' || a === 'ccw') { const d = a === 'cw' ? 90 : 270; for (const x of some) { x.r = ((x.r || 0) + d) % 360; if (x.c) x.c = turned(x.c, d); if (!x.r) delete x.r; } }
    else if (a === 'cut') { cutDialog({ ...q, c: await cutOf(q) }, (c, every) => { for (const x of every || all ? v : [q]) x.c = (c || [0, 0, 1, 1]).slice(); draw(); }, await pic(q, 900, [0, 0, 1, 1])); return; }
    else if (a === 'off') { if (l.some((x) => x !== q && x.p === q.p)) l.splice(l.indexOf(q), 1); else q.off = 1; }
    else if (a === 'back' || a === 'fore') { const o = v[at + (a === 'fore' ? 1 : -1)]; if (!o) return; const i = l.indexOf(q), j = l.indexOf(o); l[i] = o; l[j] = q; at += a === 'fore' ? 1 : -1; }
    else if (a === 'reset') { l = src.map((_, p) => ({ p })); at = 0; }
    else if (a === 'add') { append(() => H.pieces.files('.pdf,image/*')); return; }
    else if (a === 'paper') { append(async () => [{ id: 'p', name: 'Notenpapier', file: 'p.pdf', mime: 'application/pdf', data: (await import('./paper.js')).paperPdf({ kind: 'one', pages: 1, title: '' }).buffer }]); return; }
    draw();
  });
  box.addEventListener('input', (e) => { if (e.target.type === 'range') { at = e.target.value - 1; draw(); } });
  box.addEventListener('change', (e) => {
    if (e.target.matches('[data-trim]')) { W.trim = e.target.checked ? 1 : 0; for (const q of l) delete q.c; touched = true; draw(); }
    else if (e.target.matches('[data-order]')) {
      const R = ranges(e.target.value, src.length); if (!R) { say(`Bitte Seiten von 1 bis ${src.length} angeben, zum Beispiel 1-4, 2, 5.`); return; } say(''); const pool = l.slice(), used = new Set();
      const n = R.map((p) => { const q = pool.find((x) => x.p === p && !used.has(x)) || pool.find((x) => x.p === p) || { p }; if (!used.has(q)) { used.add(q); delete q.off; return q; } return { ...q }; }); for (let p = 0; p < src.length; p++) if (!R.includes(p)) n.push({ p, off: 1 }); l = n; touched = true; e.target.blur(); draw();
    }
  });
  return {
    start, turnPage: (d) => { at += d; draw(); },
    read() { if (touched) { delete W.auto; if (l.length === src.length && l.every((q, i) => q.p === i && !q.r && !q.c && !q.off)) delete W.pages; else W.pages = l; } return changed; },
    stop(ok) { dead = true; if (q0) { if (ok && q0.src && q0.src.length) H.keep(now, q0); else H.letGo(q0); } },
  };
}

/** H: { store, toast, ico, esc, pop } */
export function soundTab(box, H, W) {
  const { ico, esc, store } = H, T = (W.tracks || (W.audio ? [{ id: W.audio, name: W.audioName || 'Aufnahme' }] : [])).map((t) => ({ ...t })), neu = []; let cur = W.audio || (T[0] && T[0].id) || null, A = null, url = '', raf = 0;
  const track = () => T.find((t) => t.id === cur), $ = (s) => box.querySelector(s), end = () => { cancelAnimationFrame(raf); if (A) { A.pause(); A.src = ''; } if (url) URL.revokeObjectURL(url); A = null; url = ''; };
  async function load() { end(); const id = cur; if (!id) return; const r = await store.get('recordings', id).catch(() => null); if (id !== cur) return; if (!r || !r.blob) { $('.ns-au') && ($('[data-s]').textContent = 'Die Aufnahme fehlt.'); return; } url = URL.createObjectURL(r.blob); A = new Audio(url); A.preservesPitch = true; A.playbackRate = W.rate || 1; A.volume = W.vol ?? 1; A.onloadedmetadata = tick; A.onended = () => { A.currentTime = (track() || {}).a || 0; tick(); }; }
  function draw() {
    const t = track();
    box.innerHTML = `<div class="ns-l">${T.length ? T.map((x) => `<div class="ns-t${x.id === cur ? ' on' : ''}" data-id="${esc(x.id)}"><button data-a="pick" title="Diese Tonspur gehört zum Stück">${ico(x.id === cur ? 'check' : 'wave')}<span>${esc(x.name)}</span></button><button class="tbtn" data-a="del" title="Entfernen">${ico('trash')}</button></div>`).join('') : '<p class="muted small">Noch keine Tonspur. Sie läuft beim Singen mit, zum Beispiel ein Playback oder eine Aufnahme der Probe.</p>'}</div>
      <div class="row-inline"><button class="mini" data-a="file">${ico('plus')} Audiodatei</button><button class="mini" data-a="rec">${ico('wave')} Aus Aufnahmen</button><input type="file" accept="audio/*" multiple hidden></div>
      ${t ? `<div class="ns-au"><div class="ns-nav"><button class="tbtn" data-a="home" title="Zum Anfang">${ico('undo')}</button><button class="btn primary" data-a="play" title="Start / Pause">${ico('play')}</button><input type="range" data-k="pos" min="0" max="1000" value="0" aria-label="Stelle"><b class="ns-n"></b></div>
      <div class="ns-2"><label class="srow">Anfang <span><input data-k="a" value="${t.a ? mmss(t.a) : ''}" placeholder="0:00" inputmode="numeric" maxlength="7"><button class="mini" data-a="a" title="Die Stelle übernehmen, die gerade zu hören ist">Hier</button></span></label><label class="srow">Ende <span><input data-k="b" value="${t.b ? mmss(t.b) : ''}" placeholder="bis zum Schluss" inputmode="numeric" maxlength="7"><button class="mini" data-a="b" title="Die Stelle übernehmen, die gerade zu hören ist">Hier</button></span></label>
      <label class="srow">Tempo <span><input type="range" data-k="rate" min="50" max="125" value="${Math.round((W.rate || 1) * 100)}"><output>${Math.round((W.rate || 1) * 100)} %</output></span></label><label class="srow">Lautstärke <span><input type="range" data-k="vol" min="0" max="100" value="${Math.round((W.vol ?? 1) * 100)}"><output>${Math.round((W.vol ?? 1) * 100)} %</output></span></label></div>
      <label class="srow">Beim Öffnen des Stücks gleich abspielen <input type="checkbox" data-k="auto"${W.autoplay ? ' checked' : ''}></label></div>` : ''}<p class="muted small" role="status" data-s></p>`;
    tick();
  }
  const tick = () => { cancelAnimationFrame(raf); if (!$('.ns-au')) return; const t = track() || {}, d = A && isFinite(A.duration) ? A.duration : 0, n = A ? A.currentTime : 0; if (A && !A.paused && t.b && n >= t.b) { A.pause(); A.currentTime = t.a || 0; } $('.ns-au .ns-n').textContent = `${mmss(n)} / ${mmss(d)}`; const p = $('[data-k=pos]'); if (document.activeElement !== p || (A && !A.paused)) p.value = d ? (n / d) * 1000 : 0; $('[data-a=play]').innerHTML = ico(A && !A.paused ? 'pause' : 'play'); if (A && !A.paused) raf = requestAnimationFrame(tick); };
  const add = (id, name) => { if (!T.some((t) => t.id === id)) T.push({ id, name }); cur = id; load(); draw(); };
  box.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, row = b.closest('.ns-t'), t = track(); if (b.closest('label')) e.preventDefault();
    if (a === 'pick') { cur = row.dataset.id; load(); draw(); } else if (a === 'del') { T.splice(T.findIndex((x) => x.id === row.dataset.id), 1); if (cur === row.dataset.id) { cur = T[0] ? T[0].id : null; load(); } draw(); }
    else if (a === 'file') $('input[type=file]').click();
    else if (a === 'rec') { const L = (await store.all('recordings')).filter((r) => r.kind === 'audio' && r.blob).sort((x, y) => y.created - x.created).slice(0, 30); if (!L.length) H.toast('Noch keine Tonaufnahmen vorhanden.'); else H.pop(b, L.map((r) => ['wave', esc(r.name), '', () => add(r.id, r.name)])); }
    else if (a === 'home' && A) { A.currentTime = t.a || 0; tick(); } else if (a === 'play' && A) { if (A.paused) { if (t.a && A.currentTime < t.a) A.currentTime = t.a; await A.play().catch((er) => H.toast(er.message, 3000)); } else A.pause(); tick(); }
    else if ((a === 'a' || a === 'b') && A) { t[a] = Math.round(A.currentTime * 10) / 10; if (t.a && t.b && t.b <= t.a) delete t[a === 'a' ? 'b' : 'a']; draw(); }
  });
  box.addEventListener('input', (e) => { const k = e.target.dataset.k, v = +e.target.value; if (k === 'pos' && A && A.duration) { A.currentTime = (v / 1000) * A.duration; tick(); } else if (k === 'rate') { W.rate = v / 100; if (A) A.playbackRate = W.rate; e.target.nextElementSibling.textContent = v + ' %'; } else if (k === 'vol') { W.vol = v / 100; if (A) A.volume = W.vol; e.target.nextElementSibling.textContent = v + ' %'; } });
  box.addEventListener('change', async (e) => {
    const x = e.target, k = x.dataset.k, t = track();
    if (x.type === 'file') { for (const f of x.files) { const id = 'a' + Date.now() + neu.length, name = f.name.replace(/\.[^.]+$/, ''); try { await store.put('recordings', { id, kind: 'audio', name, blob: f, mime: f.type || 'audio/mpeg', created: Date.now() }); neu.push(id); add(id, name); } catch (er) { H.toast('Speichern fehlgeschlagen: ' + er.message, 4000); } } }
    else if (k === 'auto') W.autoplay = x.checked; else if (k === 'a' || k === 'b') { const s = secs(x.value); if (s) t[k] = s; else delete t[k]; if (t.a && t.b && t.b <= t.a) delete t[k]; draw(); }
  });
  load(); draw();
  return {
    read() { const t = track(); if (t) Object.assign(W, { tracks: T, audio: t.id, audioName: t.name }); else for (const k of ['tracks', 'audio', 'audioName', 'rate', 'vol', 'autoplay']) delete W[k]; if (W.rate === 1) delete W.rate; if (W.vol === 1) delete W.vol; if (!W.autoplay) delete W.autoplay; },
    hush() { if (A) { A.pause(); tick(); } }, stop(ok) { end(); if (!ok) for (const id of neu) store.del('recordings', id).catch(() => {}); },
  };
}

/** H: { midi: { send(list), learn(cb | null), openBy(rec) }, toast, ico } */
export function midiTab(box, H, r, W) {
  const { ico } = H, M = midiRows(ico); let learning = false;
  box.innerHTML = `<p class="muted small">Diese Befehle gehen beim Öffnen des Stücks an dein Keyboard oder deinen Synthesizer, zum Beispiel für den passenden Klang.</p><div class="mi-l">${(W.midi || []).map(M.row).join('')}</div><div class="row-inline"><button class="mini" data-m="add">${ico('plus')} Befehl</button><button class="mini" data-m="learn">${ico('piano')} Vom Gerät lernen</button><button class="mini" data-m="try">${ico('play')} Jetzt senden</button></div><p class="muted small" role="status" data-s></p><button class="btn" data-m="open">${ico('piano')} Mit einem Knopf am Keyboard öffnen …</button>`;
  const L = box.querySelector('.mi-l'), say = (t) => { box.querySelector('[data-s]').textContent = t; }; M.bind(L);
  const learn = (on) => { learning = on; box.querySelector('[data-m=learn]').classList.toggle('active', on); H.midi.learn(on ? (k) => { const n = +k.slice(2); L.insertAdjacentHTML('beforeend', M.row(/^pc/.test(k) ? { t: 'pc', ch: 1, v: n + 1 } : { t: 'cc', ch: 1, no: n, v: 127 })); say('Übernommen.'); learn(false); } : null); if (on) say('Wähle jetzt am Gerät den Klang oder bewege einen Regler.'); };
  box.addEventListener('click', async (e) => { const b = e.target.closest('[data-m]'), a = b && b.dataset.m; if (!a) return; if (a === 'add') L.insertAdjacentHTML('beforeend', M.row({ t: 'pc', ch: 1, v: 1 })); else if (a === 'learn') learn(!learning); else if (a === 'try') { const n = await H.midi.send(M.read(L)).catch(() => 0); say(n ? 'Gesendet.' : 'Kein MIDI-Gerät mit Eingang gefunden.'); } else H.midi.openBy(r); });
  return { read() { const l = M.read(L); if (l.length) W.midi = l; else delete W.midi; }, hush() { if (learning) learn(false); }, stop() { if (learning) learn(false); } };
}
