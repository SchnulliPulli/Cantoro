// Dialogs and commands for the operations in extra.js. H: { editor, dialog, toast, esc, cmd, popMenu, settings, save, noteName, download, openCmd }
import * as X from './extra.js';
import { layout, measNo, VKEY, evLen, HEADS, measLenOf } from './editor.js';
export function setupExtra(H) {
  const { editor, dialog, toast, esc, cmd } = H;
  // the bars and staves that are chosen; without a selection the bar at the cursor
  function span() {
    const L = layout(editor.sc), it = editor.selItems(), l = it.length ? it : [{ gi: editor.staff, v: editor.voice, ei: Math.max(0, editor.sel) }]; let a = 1e9, b = 0, g0 = 1e9, g1 = 0;
    for (const s of l) { let t = 0; const ev = editor.list(s.gi, s.v || 0); for (let i = 0; i < s.ei && i < ev.length; i++) t += evLen(ev[i]); const m = Math.min(L.nMeas - 1, L.measAt(t)); a = Math.min(a, m); b = Math.max(b, m); g0 = Math.min(g0, s.gi); g1 = Math.max(g1, s.gi); }
    return { L, a, b, g0, g1, n: l.length, one: l.length < 2, txt: a === b ? `Takt ${measNo(L, a)}` : `Takt ${measNo(L, a)}–${measNo(L, b)}` };
  }
  const perc = (gi) => editor.staves[gi] && editor.staves[gi].clef === 'perc';
  // changes the score; what f answers decides whether it stays
  function change(f) { editor.snapshot(); let r; try { r = f(editor.sc); } catch (e) { console.warn(e); r = false; } if (r === false) { editor.restore(editor.undoStack.pop()); return false; } editor.anchor = null; editor.msel = []; editor.sel = Math.min(editor.sel, editor.ev.length - 1); editor.changed(); return r; }
  const scope = (def) => `<div class="xt-sc" role="radiogroup" aria-label="Wo">${[['all', 'Ganzes Stück'], ['staff', 'Diese Zeile'], ['bars', 'Markierte Takte']].map(([k, n]) => `<label><input type="radio" name="xtSc" value="${k}"${k === def ? ' checked' : ''}><span>${n}</span></label>`).join('')}</div>`;
  const whereOf = (d, s) => { const w = d.querySelector('[name=xtSc]:checked').value, gi = editor.staff; return w === 'all' ? undefined : w === 'staff' ? (g) => g === gi : (g, v, m) => m >= s.a && m <= s.b && (s.g0 === s.g1 && s.one ? g === s.g0 : g >= s.g0 && g <= s.g1); };

  function explode() {
    const s = span(); if (perc(s.g0)) { toast('Das geht nur mit Tonhöhen.'); return; }
    const r = change((sc) => { const q = X.explode(sc, s.g0, s.a, s.b); return q.n < 2 ? false : q; });
    toast(r ? `${s.txt}: auf ${r.n} Zeilen verteilt${r.added ? `, ${r.added} neu angelegt` : ''}.` : 'Hier stehen keine Akkorde und keine zweite Stimme.', 2600);
  }
  function implode() {
    const s = span(); let g1 = s.g1; if (g1 === s.g0) g1 = Math.min(editor.staves.length - 1, s.g0 + 1); if (g1 === s.g0) { toast('Darunter steht keine Zeile, die dazu könnte.'); return; }
    let many = false; const r = change((sc) => { const q = X.implode(sc, s.g0, g1, s.a, s.b); many = q.many; return q.n < 2 || q.many ? false : q; });
    toast(r ? `${s.txt}: ${r.n} Stimmen ${r.chords ? 'als Akkorde' : 'als eigene Stimmen'} in „${editor.staffLabel(s.g0)}“. Die anderen Zeilen sind geblieben.` : many ? 'Mehr als vier Stimmen mit verschiedenem Rhythmus passen nicht in eine Zeile.' : 'Es muss in mindestens zwei Zeilen etwas stehen.', 3400);
  }
  function swap() { const s = span(), r = change((sc) => X.swapVoices(sc, s.g0, s.a, s.b)); toast(r ? `${s.txt}: Stimme 1 und 2 getauscht.` : 'Hier ist nichts zum Tauschen.', 2000); }
  function toVoice(v) {
    const it = editor.selItems().map((q) => ({ ...q })); if (!it.length) { toast('Erst Noten auswählen.'); return; } let why = null;
    const r = change((sc) => { const q = X.toVoice(sc, it, v); why = q; return q.ok ? q : false; }); if (r) { editor.voice = v; editor.sel = Math.min(editor.sel, editor.ev.length - 1); editor.render(); editor.notify(); }
    toast(r ? `${r.n} ${r.n === 1 ? 'Note ist' : 'Noten sind'} jetzt in Stimme ${v + 1}.` : why && why.taken ? `In Stimme ${v + 1} stehen dort schon Noten.` : `Die Auswahl ist schon in Stimme ${v + 1}.`, 2400);
  }
  function similar() {
    const e = editor.selEv(), s = span(); if (!e) { toast('Erst eine Note auswählen.'); return; } const tn = editor.targetNotes()[0], n = tn ? tn.n : (e.n || [])[0];
    const O = e.rest ? [['len', 'Gleiche Länge']] : [['len', 'Gleicher Notenwert'], ['pitch', 'Gleiche Tonhöhe'], ['name', 'Gleicher Tonname, jede Oktave'], ['art', (e.art || []).length ? 'Gleiche Artikulation' : 'Auch ohne Artikulation'], ['chord', 'Nur Akkorde'], ['lyr', 'Mit Liedtext'], ['dyn', 'Mit Lautstärke oder Gabel']];
    const pickOf = (d) => X.similar(editor.sc, e, n, Object.fromEntries([...d.querySelectorAll('.xt-c input:checked')].map((i) => [i.value, true])), whereOf(d, s));
    const d = dialog(e.rest ? 'Ähnliche Pausen auswählen' : 'Ähnliche Noten auswählen', `<div class="xt-c">${O.map(([k, t], i) => `<label class="sw"><input type="checkbox" value="${k}"${i ? '' : ' checked'}><span>${t}</span></label>`).join('')}</div>${scope('all')}<p class="muted small" data-n></p>`, (x) => { const l = pickOf(x); if (!l.length) { toast('Nichts gefunden.'); return false; } editor.setMulti(l); toast(`${l.length} ausgewählt. Jede Änderung gilt jetzt für alle.`, 2400); });
    const show = () => { const c = pickOf(d).length; d.querySelector('[data-n]').textContent = c === 1 ? '1 Treffer' : `${c} Treffer`; }; d.querySelector('[data-ok]').textContent = 'Auswählen'; d.addEventListener('change', show); show();
  }
  function strip() {
    const s = span(), d = dialog('Zeichen entfernen', `<div class="xt-c">${X.STRIP.map(([k, t]) => `<label class="sw"><input type="checkbox" value="${k}"><span>${t}</span></label>`).join('')}</div>${scope(s.one ? 'all' : 'bars')}`, (x) => {
      const w = [...x.querySelectorAll('.xt-c input:checked')].map((i) => i.value); if (!w.length) return false; const wh = whereOf(x, s), n = change((sc) => X.strip(sc, w, wh) || false); toast(n ? 'Entfernt. Rückgängig holt alles zurück.' : 'Davon steht dort nichts.', 2400);
    }); d.querySelector('[data-ok]').textContent = 'Entfernen';
  }
  function words() {
    const ev = editor.ev, v0 = editor.verse || 1, from = Math.max(0, editor.range() ? editor.range()[0] : 0), txt = (v) => X.wordsOf(ev, v);
    const d = dialog('Liedtext als Text', `<label class="srow">Strophe <select id="xtV">${[1, 2, 3, 4, 5, 6].map((v) => `<option value="${v}"${v === v0 ? ' selected' : ''}>${v}.</option>`).join('')}</select></label><textarea id="xtT" rows="7" spellcheck="false" placeholder="Text hier einfügen. Silben trennt die App selbst, oder mit - von Hand: Hal-le-lu-ja. Ein _ lässt eine Note aus.">${esc(txt(v0))}</textarea>
      <label class="sw"><input type="checkbox" id="xtF"><span>Erst ab der gewählten Note</span></label><p class="muted small">Für „${esc(editor.staffLabel(editor.staff))}“. Gebundene Noten bekommen keine eigene Silbe.</p><button class="btn" data-copy>Text kopieren</button>`, (x) => {
      const v = +x.querySelector('#xtV').value, t = x.querySelector('#xtT').value, gi = editor.staff, vo = editor.voice; let r = null;
      const ok = change((sc) => { r = X.wordsTo(sc.parts.flatMap((p) => p.staves)[gi][VKEY[vo]], t, v, x.querySelector('#xtF').checked ? from : 0); return true; });
      if (ok) toast(r.have > r.set ? `${r.set} Silben stehen unter den Noten, für ${r.have - r.set} fehlen Noten.` : r.room > r.set ? `${r.set} Silben verteilt. ${r.room - r.set} Noten sind ohne Text.` : 'Der Text passt genau auf die Noten.', 3200);
    });
    d.querySelector('[data-ok]').textContent = 'Auf Noten verteilen'; d.querySelector('#xtV').onchange = (e) => { d.querySelector('#xtT').value = txt(+e.target.value); };
    d.querySelector('[data-copy]').onclick = async () => { try { await navigator.clipboard.writeText(d.querySelector('#xtT').value); toast('Text kopiert.', 1500); } catch (e) { d.querySelector('#xtT').select(); toast('Text ist markiert, bitte selbst kopieren.', 2000); } };
    d.addEventListener('keydown', (e) => e.stopPropagation());
  }
  function trim() { const n = change((sc) => X.trimEnd(sc) || false); toast(n ? `${n} ${n === 1 ? 'leerer Takt' : 'leere Takte'} am Ende entfernt.` : 'Am Ende stehen keine leeren Takte.', 2000); }
  function renum() {
    dialog('Studierzeichen neu zählen', `<label class="srow">Art <select id="xtR"><option value="abc">A, B, C …</option><option value="123">1, 2, 3 …</option><option value="bar">Taktzahlen</option></select></label>`, (x) => { const n = change((sc) => X.renumber(sc, x.querySelector('#xtR').value) || false); toast(n ? `${n} Studierzeichen neu gezählt.` : 'Das Stück hat noch keine Studierzeichen.', 2200); });
  }
  function pasteAs(f) { const c = editor.clip; if (!c || !c.length) { toast('Zwischenablage ist leer'); return; } const r = X.stretch(c, f); if (!r) { toast('Dafür gibt es keinen passenden Notenwert.'); return; } editor.clip = r; try { editor.paste(); } finally { editor.clip = c; } }
  function view() {
    const o = X.overview(editor.sc), at = span().a, top = Math.max(1, ...o.rows.flatMap((r) => r.on)), W = Math.max(8, Math.min(26, Math.floor(560 / o.n)));
    const d = dialog('Übersicht', `<p class="muted small">Antippen springt in den Takt.</p><div class="xt-ov"><div class="xt-m">${o.marks.map(([m, t, r]) => `<button data-m="${m}" class="${r ? 'reh' : ''}"><small>${o.no(m)}</small> ${esc(t)}</button>`).join('')}</div><div class="xt-g" style="--n:${o.n};--w:${W}px"><i></i>${Array.from({ length: o.n }, (_, m) => `<b>${(m === 0 || o.no(m) % (W < 14 ? 10 : 5) === 0) && o.no(m) ? o.no(m) : ''}</b>`).join('')}${o.rows.map((r, g) => `<i title="${esc(r.name)}">${esc(r.name)}</i>${r.on.map((c, m) => `<button data-m="${m}" data-g="${g}" class="${m === at && g === editor.staff ? 'on' : ''}" style="--a:${c ? (0.35 + 0.65 * Math.min(1, c / top * 1.6)).toFixed(2) : 0}" aria-label="${esc(r.name)}, Takt ${o.no(m)}"></button>`).join('')}`).join('')}</div></div>`, () => {});
    d.querySelector('.modal-card').classList.add('wide'); d.querySelector('[data-ok]').remove(); d.querySelector('[data-x]').textContent = 'Schließen'; const on = d.querySelector('.xt-g .on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' });
    d.addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (!b) return; d.remove(); if (b.dataset.g != null && +b.dataset.g !== editor.staff) editor.setStaff(+b.dataset.g, 0); editor.gotoMeasure(o.no(+b.dataset.m)); });
  }
  // the chosen bars as a picture, for a text or a message
  async function picture() {
    const s = span(), sc = JSON.parse(JSON.stringify(editor.sc)), L = s.L; try {
      const { _render } = await import('./export.js'), t0 = L.mStart[s.a], t1 = L.mStart[s.b] + L.mLen[s.b];
      const E = await import('./editor.js');
      const M = sc.meas || (sc.meas = {}), carry = { time: null, key: null }; for (let m = 0; m <= s.a; m++) if (M[m]) { if (M[m].time) carry.time = M[m].time; if (M[m].key != null) carry.key = M[m].key; }
      for (const q of sc.parts.flatMap((p) => p.staves)) for (const k of VKEY.slice(1)) if (q[k] && !q[k].some((e) => !e.rest)) delete q[k]; // an empty second voice would show rests
      const cut = (a, b) => { for (const { ev } of X.lists(sc)) { const i = E.openAt(sc, ev, a), j = E.openAt(sc, ev, b); ev.splice(i, j - i); E.fixSlurs(ev); } };
      const total = L.mStart[L.nMeas - 1] + L.mLen[L.nMeas - 1]; if (t1 < total) cut(t1, total); if (t0 > 0) cut(0, t0);
      const N = {}; for (const [k, a] of Object.entries(M)) if (+k >= s.a && +k <= s.b) { const q = { ...a }; delete q.brk; delete q.pbrk; N[k - s.a] = q; } sc.meas = N; if (s.a > 0) { delete sc.pickup; if (carry.time) { [sc.beats, sc.beatType] = carry.time; delete (N[0] || {}).time; } if (carry.key != null) { sc.fifths = carry.key; delete (N[0] || {}).key; } sc.no0 = measNo(L, s.a) - 1; }
      if (s.g0 !== s.g1 || !s.one) { let g = 0; sc.parts = sc.parts.filter((p) => { const a = g; g += p.staves.length; return a <= s.g1 && g > s.g0; }); }
      for (const k of ['title', 'subtitle', 'composer', 'lyricist', 'copyright', 'verses', 'scan', 'tempoText', 'page', 'flow']) delete sc[k]; sc.title = '';
      const [p] = await _render.pages(sc, { format: 'Endless', zoom: 1, credits: false, multiRest: false }), c = trimWhite(await _render.toCanvas(p, 3)), blob = await new Promise((ok) => c.toBlob(ok, 'image/png'));
      if (navigator.clipboard && window.ClipboardItem) try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); toast(`${s.txt} als Bild kopiert. Jetzt im anderen Programm einfügen.`, 3000); return; } catch (e) { /* not allowed: as a file */ }
      H.download(blob, `${(editor.sc.title || 'Noten').replace(/[\\/:*?"<>|]/g, '')} ${s.txt}.png`, 'image/png'); toast(`${s.txt} als Bild gespeichert.`, 2400);
    } catch (e) { console.warn(e); toast('Das Bild ließ sich nicht erstellen.', 3000); }
  }
  function trimWhite(c) {
    const g = c.getContext('2d', { willReadFrequently: true }), { width: w, height: h } = c, D = g.getImageData(0, 0, w, h).data; let x0 = w, x1 = 0, y0 = h, y1 = 0; for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (D[(y * w + x) * 4] < 235) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 <= x0) return c; const p = 24, o = document.createElement('canvas'); x0 = Math.max(0, x0 - p); y0 = Math.max(0, y0 - p); o.width = Math.min(w, x1 + p) - x0; o.height = Math.min(h, y1 + p) - y0; const q = o.getContext('2d'); q.fillStyle = '#fff'; q.fillRect(0, 0, o.width, o.height); q.drawImage(c, -x0, -y0); return o;
  }

  // shape and colour of the chosen notes, e.g. crosses for spoken words, a diamond for a harmonic, one colour for a voice
  function look() {
    const l = editor.targets().filter((e) => !e.rest); if (!l.length) { toast('Erst Noten auswählen.'); return; } const e0 = l[0], C = [['', 'Schwarz', '#111'], ['#d32f2f', 'Rot'], ['#1565c0', 'Blau'], ['#2e7d32', 'Grün'], ['#ef6c00', 'Orange'], ['#7b1fa2', 'Violett'], ['#8a8a8a', 'Grau']];
    const P = { '': '<ellipse cx="12" cy="12" rx="6.5" ry="4.6" fill="currentColor" transform="rotate(-20 12 12)"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', diamond: '<path d="M12 5l7 7-7 7-7-7z" fill="currentColor"/>', triangle: '<path d="M12 5l8 13H4z" fill="currentColor"/>', square: '<path d="M6 6h12v12H6z" fill="currentColor"/>', 'circle-x': '<circle cx="12" cy="12" r="7.5"/><path d="M7 7l10 10M17 7L7 17"/>' };
    const d = dialog('Notenkopf und Farbe', `<p class="muted small">Für ${l.length === 1 ? 'die gewählte Note' : l.length + ' gewählte Noten'}.</p><div class="xt-hd" role="group" aria-label="Notenkopf">${[['', 'Normal'], ...HEADS].map(([k, n]) => `<button type="button" data-h="${k}" class="${(e0.hd || '') === k ? 'on' : ''}"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.2">${P[k]}</svg><small>${n}</small></button>`).join('')}</div><div class="xt-cl" role="group" aria-label="Farbe">${C.map(([k, n, c]) => `<button type="button" data-c="${k}" class="${(e0.col || '') === k ? 'on' : ''}" title="${n}" aria-label="${n}" style="--c:${c || k}"></button>`).join('')}<label title="Eigene Farbe"><input type="color" value="${e0.col || '#00838f'}"></label></div>`, () => {
      const h = d.querySelector('[data-h].on').dataset.h, c = col; const n = change(() => { let k = 0; for (const e of l) { if ((e.hd || '') !== h) { if (h) e.hd = h; else delete e.hd; k++; } if ((e.col || '') !== c) { if (c) e.col = c; else delete e.col; k++; } } return k || false; }); if (n && h) toast('Der neue Kopf ändert nur das Aussehen, nicht den Klang.', 2200);
    }); let col = e0.col || ''; const mark = () => d.querySelectorAll('[data-c]').forEach((b) => b.classList.toggle('on', b.dataset.c === col)); if (editor.isPerc()) d.querySelector('.xt-hd').remove();
    d.addEventListener('click', (e) => { const h = e.target.closest('[data-h]'), c = e.target.closest('[data-c]'); if (h) d.querySelectorAll('[data-h]').forEach((b) => b.classList.toggle('on', b === h)); if (c) { col = c.dataset.c; mark(); } }); d.querySelector('[type=color]').oninput = (e) => { col = e.target.value; mark(); }; d.querySelector('[data-ok]').textContent = 'Übernehmen';
  }
  // rests that need not be seen, e.g. in the second voice of a choir
  function hideRests() {
    const s = span(); let on = null; const L = s.L, hit = []; X.lists(editor.sc).forEach(({ gi, v, ev }) => { if (gi < s.g0 || gi > s.g1) return; let t = 0; for (const e of ev) { const m = L.measAt(t); t += evLen(e); if (e.rest && !e.gr && m >= s.a && m <= s.b) hit.push(e); } });
    const own = editor.targets().filter((e) => e.rest), l = own.length ? own : hit; if (!l.length) { toast('Hier stehen keine Pausen.'); return; } const any = hit.some((e) => e.hid);
    change(() => { on = own.length ? !l[0].hid : !any; for (const e of on ? l : hit) { if (on) e.hid = true; else delete e.hid; } }); toast(on ? `${l.length === 1 ? 'Die Pause ist' : l.length + ' Pausen sind'} jetzt unsichtbar. Derselbe Befehl zeigt sie wieder.` : `${s.txt}: Alle Pausen sind wieder zu sehen.`, 2800);
  }
  function regroup() { const s = span(), r = change((sc) => X.regroup(sc, s.one ? undefined : (g, v, m) => g >= s.g0 && g <= s.g1 && m >= s.a && m <= s.b) || false); toast(r ? `${s.one ? 'Ganzes Stück' : s.txt}: ${r} ${r === 1 ? 'Zeichen' : 'Zeichen'} weniger, der Klang ist gleich.` : 'Hier lässt sich nichts zusammenfassen.', 2600); }
  function splitBar() {
    const s = span(), e = editor.selEv(); if (!e) { toast('Wähle die Note, mit der der neue Takt beginnen soll.'); return; } const t = editor.timeOf(editor.staff, editor.sel - 1, editor.voice), m = s.L.measAt(t), at = t - s.L.mStart[m];
    const r = change((sc) => X.splitBar(sc, m, at)); toast(r ? 'Takt geteilt. „Takte verbinden“ macht es rückgängig.' : 'Wähle eine Note mitten im Takt. Mit ihr beginnt dann der neue Takt.', 2800);
  }
  function joinBars() {
    const s = span(), L = s.L, a = s.a, b = s.b > a ? s.b : a + 1; if (b >= L.nMeas) { toast('Danach kommt kein Takt mehr.'); return; } if (a === 0 && L.pickup) { toast('Der Auftakt lässt sich nicht verbinden.'); return; } if (b - a > 3) { toast('Bitte höchstens vier Takte markieren.'); return; }
    let sum = 0; for (let m = a; m <= b; m++) sum += L.mLen[m]; editor.cadenza(a, b, sum); const M = editor.sc.meas[a]; if (M && M.cad === measLenOf(L.mTime[a][0], L.mTime[a][1])) { delete M.cad; if (!Object.keys(M).length) delete editor.sc.meas[a]; editor.changed(); } toast('Takte verbunden.', 1600);
  }
  const G = 'Werkzeuge';
  cmd('look', G, 'Notenkopf und Farbe …', look); cmd('hideRest', G, 'Pausen unsichtbar machen oder wieder zeigen', hideRests); cmd('regroup', G, 'Rhythmus zusammenfassen (übergebundene Noten und Pausen)', regroup); cmd('splitBar', G, 'Takt vor der gewählten Note teilen', splitBar); cmd('joinBar', G, 'Takte verbinden', joinBars); cmd('blankLike', G, 'Neues Stück mit gleicher Besetzung', () => H.fresh(X.blankLike(editor.sc)));
  cmd('repitch', G, 'Töne neu eingeben, Rhythmus behalten', () => { editor.setRepitch(); toast(editor.repitch ? 'Spiele oder tippe die neuen Töne ab der gewählten Note. Der Rhythmus bleibt.' : 'Normale Eingabe', 3000); }, { on: () => !!editor.repitch });
  cmd('explode', G, 'Akkorde auf mehrere Zeilen verteilen', explode); cmd('implode', G, 'Mehrere Zeilen in eine zusammenfassen', implode);
  cmd('vSwap', G, 'Stimme 1 und 2 tauschen', swap); [0, 1, 2, 3].forEach((v) => cmd('toV' + (v + 1), G, `Auswahl in Stimme ${v + 1} verschieben`, () => toVoice(v)));
  cmd('similar', G, 'Ähnliche Noten auswählen …', similar); cmd('strip', G, 'Zeichen entfernen (Text, Bögen, Dynamik …) …', strip); cmd('lyrText', G, 'Liedtext als Text einfügen oder kopieren …', words);
  cmd('pasteDbl', G, 'Einfügen, doppelt so lange Notenwerte', () => pasteAs(2)); cmd('pasteHalf', G, 'Einfügen, halb so lange Notenwerte', () => pasteAs(0.5)); cmd('copyImg', G, 'Auswahl als Bild kopieren', picture);
  cmd('trimEnd', G, 'Leere Takte am Ende entfernen', trim); cmd('rehNum', G, 'Studierzeichen neu zählen …', renum); cmd('overview', G, 'Übersicht: Stimmen und Takte …', view);
  cmd('hdNames', G, 'Notennamen in den Notenköpfen', () => headSet({ headNames: !H.settings.headNames }), { on: () => !!H.settings.headNames }); cmd('hdColors', G, 'Notenköpfe nach Tonnamen färben', () => headSet({ headColors: !H.settings.headColors }), { on: () => !!H.settings.headColors });
  function headSet(p) { Object.assign(H.settings, p); H.save(); H.redraw(); }
  return { headSet };
}
/** what the menu "Werkzeuge" shows, in groups */
export const MENU = ['Eingabe', 'repitch', 'lyrText', 'blankLike', 'Noten', 'look', 'hideRest', 'regroup', 'Takte', 'splitBar', 'joinBar', 'Stimmen', 'explode', 'implode', 'vSwap', 'toV1', 'toV2', 'Auswahl', 'similar', 'pasteDbl', 'pasteHalf', 'copyImg', 'Aufräumen', 'strip', 'trimEnd', 'rehNum', 'Ansicht', 'overview', 'hdNames', 'hdColors'];
