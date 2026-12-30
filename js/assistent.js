// The assistant beside the notes: a page of tiles, one page for each task, what it works on in the head, and after every
// change a line with "Anhören" and "Rückgängig". The page "Rhythmus" lives here too; its rules are in js/rhythmus.js.
import { PATTERNS, applyRhythm, drawRhythm, rhythmAt, rhythmOf, sounds, tapped } from './rhythmus.js';
import { layout, measNo, evLen } from './editor.js';
const $ = (id) => document.getElementById(id);
const HOME = [
  ['Schreiben', [['chords', 'music', 'Akkorde', 'zur Melodie finden'], ['ideas', 'spark', 'Wie weiter?', 'Ideen ab der gewählten Note'], ['rhythm', 'metro', 'Rhythmus', 'gleiche Töne, andere Werte'], ['second', 'plus', 'Zweite Stimme', 'in Terzen oder Sexten'], ['!lyrText', 'text', 'Liedtext', 'ganzen Text verteilen']]],
  ['Besetzung', [['acc', 'piano', 'Begleitung', 'aus den Akkorden'], ['!arrange', 'arr', 'Arrangieren', 'Chor, Streicher, Bläser …'], ['reduce', 'layers', 'Klavierauszug', 'alle Stimmen auf zwei Zeilen'], ['trans', 'sharp', 'Transponieren', 'ganzes Stück'], ['!lines', 'rows', 'Zeilen teilen', 'zwei Stimmen einer Zeile trennen']]],
  ['Prüfen', [['plaus', 'eye', 'Fehler suchen', 'Takte, Töne, Vorzeichen'], ['check', 'check', 'Stimmführung', 'Parallelen, Abstände'], ['choir', 'mic', 'Umfang und Atem', 'ist es gut singbar?'], ['ana', 'wave', 'Analyse', 'Stufen, Tonarten, Kadenzen'], ['!scanCmp', 'book', 'Mit Original', 'Blatt daneben legen', 'scan']]],
];
const TITLE = Object.fromEntries(HOME.flatMap((g) => g[1]).map((x) => [x[0], x[2]])), LOCAL = ['chords', 'ideas', 'rhythm', 'second'];
/** H: { editor, engine, ico, esc, toast, cmd(id), onOpen(page) } */
export function setupAssist(H) {
  const { editor, engine, ico, esc, toast } = H, box = $('edAssist'), body = box.querySelector('.ea-body'); let page = 'home', how = null, last = null, tap = null;
  // ---- pages
  function home() {
    $('eaHome').innerHTML = HOME.map(([g, l]) => `<h4 class="ea-g">${g}</h4><div class="ea-tiles">${l.filter((x) => x[4] !== 'scan' || (editor.sc.scan || {}).id).map(([k, i, n, t]) => `<button data-go="${k}">${ico(i)}<b>${n}</b><small>${t}</small></button>`).join('')}</div>`).join('');
  }
  function show(p = 'home') {
    if (!body.querySelector(`[data-eap="${p}"]`)) p = 'home'; if (p !== page) stopTap(); page = p; body.querySelectorAll('[data-eap]').forEach((d) => d.classList.toggle('hidden', d.dataset.eap !== p)); $('eaBack').classList.toggle('hidden', p === 'home'); $('eaTitle').textContent = TITLE[p] || 'Assistent'; box.querySelector('.ea-head b > svg').classList.toggle('hidden', p !== 'home'); $('eaDone').classList.add('hidden'); body.scrollTop = 0;
    if (p === 'home') home(); if (p === 'rhythm') rhythm(); H.onOpen && H.onOpen(p); sync();
  }
  function sync() {
    if (box.classList.contains('hidden')) { stopTap(); return; } const c = $('eaCtx'); if (page === 'home') { c.textContent = ''; return; }
    if (!LOCAL.includes(page)) { c.innerHTML = 'Gilt für das <b>ganze Stück</b>'; return; } const r = page === 'rhythm' ? regions() : null, L = layout(editor.sc);
    if (r) { if (!r.length) { c.textContent = 'Erst Noten auswählen, eine genügt für ihren Takt.'; return; } const a = Math.min(...r.map((q) => q.t0)), b = Math.max(...r.map((q) => q.t1)), m = measNo(L, L.measAt(a)), n = measNo(L, L.measAt(b - 1)); c.innerHTML = `Gilt für <b>${esc(r.length > 1 ? `${r.length} Stimmen` : editor.staffLabel(r[0].gi))}</b>, Takt ${m}${n !== m ? `–${n}` : ''}`; marks(); return; }
    const e = editor.selEv(); c.innerHTML = page === 'second' ? `Gilt für <b>${esc(editor.staffLabel(editor.staff))}</b>, ganze Zeile` : e ? `Gewählt: <b>${esc(editor.staffLabel(editor.staff))}</b>, Takt ${measNo(L, L.measAt(editor.timeOf(editor.staff, editor.sel - 1, editor.voice)))}` : 'Noch keine Note gewählt.';
  }
  box.addEventListener('click', (e) => {
    const g = e.target.closest('[data-go]'); if (g) { const k = g.dataset.go; if (k[0] === '!') H.cmd(k.slice(1)); else show(k); return; }
    if (e.target.closest('#eaBack')) { show('home'); return; }
    const d = e.target.closest('[data-d]'); if (d) { if (d.dataset.d === 'undo') { editor.undo(); last = null; $('eaDone').classList.add('hidden'); if (page === 'rhythm') marks(); } else if (editor.play) editor.stopPlay(); else editor.startPlay(true); }
  });
  // whatever changed the notes can be heard and taken back at once
  body.addEventListener('click', () => { const was = editor.undoStack[editor.undoStack.length - 1], n = editor.undoStack.length; setTimeout(() => { if (editor.undoStack.length !== n || editor.undoStack[editor.undoStack.length - 1] !== was) done(); }, 90); }, true);
  const done = (t = 'Geändert') => { const D = $('eaDone'); D.firstElementChild.textContent = t; D.classList.remove('hidden'); };

  // ---- rhythm
  // the places to work on: what is chosen, for a single note its bar. [{ gi, v, t0, t1 }]
  function regions() {
    if (last && last.key === stamp()) return last.r; const L = layout(editor.sc), by = new Map(); const it = editor.selItems(); if (!it.length) return [];
    for (const s of it) { const t = editor.timeOf(s.gi, s.ei - 1, s.v || 0), e = editor.list(s.gi, s.v || 0)[s.ei]; if (!e) continue; const k = s.gi + ':' + (s.v || 0), q = by.get(k) || by.set(k, { gi: s.gi, v: s.v || 0, t0: t, t1: t, n: 0 }).get(k); q.t0 = Math.min(q.t0, t); q.t1 = Math.max(q.t1, t + evLen(e)); q.n++; }
    const l = [...by.values()]; if (l.every((q) => q.n < 2)) for (const q of l) { const m = L.measAt(q.t0); q.t0 = L.mStart[m]; q.t1 = L.mStart[m] + L.mLen[m]; } return l.filter((q) => q.t1 > q.t0 && sounds(JSON.parse(JSON.stringify(editor.list(q.gi, q.v))), q.t0, q.t1).length);
  }
  const stamp = () => JSON.stringify([editor.sc.parts, editor.staff, editor.voice, editor.anchor, editor.sel, editor.msel]);
  const auto = (r) => { let ch = 0, n = 0, l = 0; for (const q of r) for (const e of editor.list(q.gi, q.v)) if (!e.rest) { n++; if (e.n.length > 2) ch++; l += evLen(e); } return n && (ch > n / 2 || l / n >= 96) ? 'harm' : 'order'; };
  function put(pat, name = 'Rhythmus') {
    const fresh = !(last && last.key === stamp()), R = regions(); if (!R.length) { toast('Erst Noten auswählen, eine genügt für ihren Takt.', 1800); return; } if (!fresh) editor.undo(); // another try replaces the one before
    const h = how || auto(R); editor.snapshot(); let n = 0, left = 0; for (const q of R) { const a = applyRhythm(editor.sc, q.gi, q.v, q.t0, q.t1, pat, h); if (a) { n += a.n; left += a.left; } }
    if (!n) { editor.undo(); toast('Dieser Rhythmus passt hier nicht hinein.', 2200); return; }
    const L = []; for (const q of R) { let t = 0; editor.list(q.gi, q.v).forEach((e, i) => { if (!e.gr && t >= q.t0 && t < q.t1) L.push({ gi: q.gi, v: q.v, ei: i }); t += evLen(e); }); }
    editor.changed(true); if (R.length === 1) { editor.staff = R[0].gi; editor.voice = R[0].v; editor.msel = []; editor.anchor = L[0].ei; editor.sel = L[L.length - 1].ei; editor.selByUser = true; editor.render(); editor.notify(); } else editor.setMulti(L);
    last = { key: stamp(), r: R, id: pat.id }; marks(); done(left ? `${left} ${left === 1 ? 'Ton hat' : 'Töne haben'} keinen Platz` : name);
  }
  function marks() { const id = last && last.key === stamp() ? last.id : null, r = regions(), h = how || (r.length ? auto(r) : 'order'); $('eaRhythm').querySelectorAll('[data-pat]').forEach((b) => b.classList.toggle('on', b.dataset.pat === id)); $('eaRhythm').querySelectorAll('[data-how]').forEach((b) => b.classList.toggle('on', b.dataset.how === h)); const S = $('rhFrom'); if (S) { const g = r.length ? r[0].gi : editor.staff, o = `<option value="">Wie in Zeile …</option>${editor.staves.map((q, i) => (i === g || !q.ev.some((e) => !e.rest) ? '' : `<option value="${i}">${esc(editor.staffLabel(i))}</option>`)).join('')}`; if (S.dataset.h !== o) { S.innerHTML = o; S.dataset.h = o; } } }
  function rhythm() {
    $('eaRhythm').innerHTML = `<section class="ea-sec"><div class="xt-sc rh-how" role="group" aria-label="Was mit den Tönen geschieht"><button data-how="order" title="Die Töne kommen der Reihe nach im neuen Rhythmus">Töne nacheinander</button><button data-how="harm" title="Was an der Stelle klingt, wird im neuen Rhythmus angeschlagen. Gut für Akkorde und Begleitung">Harmonie bleibt</button></div></section>
      ${PATTERNS.map(([g, l]) => `<section class="ea-sec"><h4>${g}</h4><div class="rh-l">${l.map((p) => `<button data-pat="${p.id}" title="${esc(p.name)}" aria-label="${esc(p.name)}">${drawRhythm(p)}</button>`).join('')}</div></section>`).join('')}
      <section class="ea-sec"><h4>Eigener Rhythmus</h4><div class="ea-row"><button class="btn" id="rhTap">${ico('hand')} Klopfen</button><div class="sel-wrap"><select id="rhFrom" aria-label="Rhythmus einer anderen Zeile übernehmen"></select></div><button class="btn ghost" id="rhClip" title="Den Rhythmus der kopierten Noten nehmen">${ico('paste')} Aus Kopie</button></div><div id="rhPad" class="rh-pad hidden" tabindex="0" role="button" aria-label="Hier klopfen"><b></b><small>Tippen oder Leertaste. Halten = lange Note</small><i></i></div></section>`;
    marks();
  }
  $('eaRhythm').addEventListener('click', (e) => {
    const p = e.target.closest('[data-pat]'), h = e.target.closest('[data-how]'); if (p) { const q = PATTERNS.flatMap((g) => g[1]).find((x) => x.id === p.dataset.pat); put(q, q.name); return; }
    if (h) { how = h.dataset.how; const id = last && last.key === stamp() && last.id, q = id && PATTERNS.flatMap((g) => g[1]).find((x) => x.id === id); if (q) put(q, q.name); else marks(); return; }
    if (e.target.closest('#rhTap')) { if (tap) stopTap(); else startTap(); return; }
    if (e.target.closest('#rhClip')) { const c = editor.clip; if (!c || !c.length) { toast('Erst Noten kopieren (Strg+C).', 2000); return; } const r = rhythmOf(c[0].ev); if (r.e.length) put({ ...r, id: 'clip' }, 'Rhythmus der Kopie'); }
  });
  $('eaRhythm').addEventListener('change', (e) => { if (e.target.id !== 'rhFrom' || e.target.value === '') return; const g = +e.target.value, R = regions(); e.target.value = ''; if (!R.length) { toast('Erst Noten auswählen, eine genügt für ihren Takt.', 1800); return; } const a = Math.min(...R.map((q) => q.t0)), b = Math.max(...R.map((q) => q.t1)), r = rhythmAt(editor.staves[g].ev, a, b); if (!r.e.length) { toast('In dieser Zeile steht dort nichts.', 2000); return; } put({ ...r, id: 'line' }, `Wie ${editor.staffLabel(g)}`); });

  // tapping: one bar is counted in, then every tap is a note
  const down = () => { if (tap && !tap.on) { tap.on = engine.now; $('rhPad').classList.add('hit'); } }, up = () => { if (tap && tap.on) { tap.l.push({ on: tap.on - tap.t0, off: engine.now - tap.t0 }); tap.on = 0; $('rhPad').classList.remove('hit'); } };
  const key = (e) => { if (e.code !== 'Space' || !tap) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.type === 'keydown') { if (!e.repeat) down(); } else up(); };
  async function startTap() {
    const R = regions(); if (!R.length) { toast('Erst Noten auswählen, eine genügt für ihren Takt.', 1800); return; } if (editor.play) editor.stopPlay(); if (engine.start) await engine.start(); const L = layout(editor.sc), m = L.measAt(R[0].t0), [n, d] = L.mTime[m], comp = d === 8 && n % 3 === 0 && n > 3, beat = comp ? 72 : 192 / d, per = Math.max(1, Math.round((n * 192) / d / beat));
    let bpm = editor.sc.tempo || 90; for (let i = 0; i <= m; i++) { const a = (editor.sc.meas || {})[i]; if (a && a.tempo) bpm = a.tempo; } const sec = Math.max(0.32, (beat / 48) * (60 / bpm)), bars = Math.max(1, Math.min(4, Math.round((R[0].t1 - R[0].t0) / L.mLen[m]))), lat = Math.min(0.25, (engine.ctx && engine.ctx.outputLatency) || 0), t = engine.now + 0.25;
    for (let i = 0; i < per * (bars + 1); i++) engine.click(t + i * sec, i % per === 0, i < per ? 1 : 0.6, 'auto');
    const pad = $('rhPad'); pad.classList.remove('hidden'); pad.focus(); pad.scrollIntoView({ block: 'nearest' }); $('rhTap').lastChild.textContent = ' Stopp'; tap = { t0: t + per * sec + lat, l: [], on: 0 }; const T = tap, end = tap.t0 + per * bars * sec;
    const tick = () => { if (tap !== T) return; const now = engine.now, k = Math.floor((now - T.t0) / sec), b = pad.querySelector('b'); b.textContent = k < 0 ? String(Math.max(1, per + k + 1)) : 'Jetzt klopfen'; pad.classList.toggle('go', k >= 0); pad.querySelector('i').style.width = `${Math.max(0, Math.min(100, ((now - T.t0) / (end - T.t0)) * 100))}%`; if (now < end + 0.12) { requestAnimationFrame(tick); return; } up(); const l = T.l; stopTap(); const p = l.length ? tapped(l, sec, beat, (n * 192) / d, bars) : null; if (!p || !p.e.length) { toast('Nichts geklopft.', 1800); return; } put({ ...p, id: 'tap' }, 'Geklopfter Rhythmus'); };
    tick();
  }
  function stopTap() { if (!tap) return; tap = null; engine.stopAll && engine.stopAll('auto'); const p = $('rhPad'); if (p) { p.classList.add('hidden'); p.classList.remove('hit', 'go'); $('rhTap').lastChild.textContent = ' Klopfen'; } }
  $('eaRhythm').addEventListener('pointerdown', (e) => { if (e.target.closest('#rhPad')) { e.preventDefault(); down(); } }); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, up); addEventListener('keydown', key, true); addEventListener('keyup', key, true);
  return { show, sync, put, get page() { return page; } };
}
