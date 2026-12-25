// Right-click menus for the whole app; the browser's own menu never opens. The notation editor and the tabs of the
// pieces have menus of their own (js/app.js). Most entries press a button that is there anyway, so they always do the same.
// H: { pop(x, y, items), toast, score, noteBar(m), find(), folder(id, what), touch }
const $ = (id) => document.getElementById(id);
const usable = (b) => b && !b.disabled && !b.classList.contains('hidden');
const FIELD = 'input:not([type=checkbox], [type=radio], [type=range], [type=button], [type=file], [type=color]), textarea, [contenteditable=true]';

export function initKontext(H) {
  // [icon, text, shortcut, action] for a button of the page, left out when it is not usable just now
  const press = (icon, text, sel, root = document, key = '') => { const b = typeof sel === 'string' ? root.querySelector(sel) : sel; return usable(b) ? [icon, text, key, () => b.click()] : null; };
  const lines = (...groups) => groups.map((g) => g.filter(Boolean)).filter((g) => g.length).flatMap((g, i) => (i ? ['-', ...g] : g));

  function field(f) {
    const text = f.matches('textarea, [contenteditable=true]') || /^(text|search|url|tel|password|)$/.test(f.type), a = f.selectionStart, z = f.selectionEnd, some = text && a !== z, ro = f.readOnly || f.disabled, secret = f.type === 'password';
    const copy = (cut) => { f.focus(); if (text && a != null) f.setSelectionRange(a, z); if (!some) f.select(); document.execCommand(cut ? 'cut' : 'copy'); };
    const paste = async () => { try { const t = await navigator.clipboard.readText(); f.focus(); if (text && a != null) f.setSelectionRange(a, z); else if (f.select) f.select(); document.execCommand('insertText', false, t); } catch (e) { H.toast('Einfügen erlaubt der Browser hier nur mit Strg+V.', 2800); } };
    return lines([!ro && !secret && (some || !text) && ['cut', 'Ausschneiden', 'Strg+X', () => copy(true)], !secret && (some || !text) && f.value !== '' && ['copy', 'Kopieren', 'Strg+C', () => copy(false)], !ro && ['paste', 'Einfügen', 'Strg+V', paste]], [f.value !== '' && ['check', 'Alles auswählen', 'Strg+A', () => { f.focus(); f.select && f.select(); }], !ro && f.value !== '' && ['x', 'Leeren', '', () => { f.focus(); f.select && f.select(); document.execCommand('delete'); f.dispatchEvent(new Event('change', { bubbles: true })); }]]);
  }
  const picked = () => { const s = String(getSelection() || '').trim(); return s ? ['copy', 'Kopieren', 'Strg+C', () => document.execCommand('copy')] : null; };

  // areas, the first that fits; a list has a menu on a long press, too
  const AREAS = [
    ['#libList .item', true, (el, x, y) => { H.pop(x, y, el.querySelector('[data-a=more]')); return null; }],
    ['#libList .ft-f', true, (el) => H.folder(el.dataset.f)],
    ['#libFolders [data-f]', true, (el) => (/^(all|fav|edit)$/.test(el.dataset.f) ? null : lines([['folder', 'Öffnen', '', () => el.click()], ['pen', 'Umbenennen, verschieben, löschen …', '', () => { el.click(); setTimeout(() => { const b = document.querySelector('#libFolders [data-f=edit]'); if (b) b.click(); }, 250); }]]))],
    ['#demoList .item', true, (el) => [['play', 'Üben', '', () => el.click()], ['pen', 'Bearbeiten', '', () => { el.click(); setTimeout(() => H.edit(), 900); }]]],
    ['#recList .item', true, (el) => lines([press('play', el.querySelector('[data-a=play] use')?.getAttribute('href') === '#i-stop' ? 'Anhalten' : 'Abspielen', '[data-a=play]', el), press('music', 'In Noten umwandeln', '[data-a=notes]', el)], [press('text', 'Umbenennen', '.tx', el), press('download', 'Speichern', '[data-a=midi]', el), press('trash', 'Löschen', '[data-a=del]', el)])],
    ['#home [data-rec]', true, (el) => [['play', 'Üben', '', () => el.click()], ['pen', 'Bearbeiten', '', () => { el.click(); setTimeout(() => H.edit(), 900); }]]],
    ['#omrDocs .od', true, (el) => lines([press('cols', 'Vergleichen', '[data-go]', el), press('check', 'Prüfen', '[data-ck]', el), press('pen', 'Noten öffnen', '[data-ed]', el), press('folder', 'In Dateien speichern', '[data-sv]', el)], [press('download', 'Original speichern', '[data-of]', el), press('reload', 'Neu lesen', '[data-re]', el), press('trash', 'Löschen', '[data-del]', el)])],
    ['.omr-pg, #omrCanvas', false, (el) => {
      if (el.dataset.i) el.querySelector('.omr-th').click(); if ($('omrPgAct').classList.contains('hidden')) return null;
      return lines([press('redo', 'Drehen', '#omrTurn'), press('crop', 'Zuschneiden und entzerren', '#omrCrop'), press('book', 'Doppelseite teilen', '#omrSplit')], [press('left', 'Weiter nach vorn', '#omrPrev'), press('right', 'Weiter nach hinten', '#omrNext')], [press('search', 'Bild größer oder ganz', '#omrBig'), press('paste', 'Seite einfügen', '#omrPaste', document, 'Strg+V')], [press('trash', 'Seite löschen', '#omrDel')]);
    }],
    ['#tab-scan .omr-empty', false, () => lines([press('camera', 'Kamera', '#omrCamBtn'), ['folder', 'Foto oder PDF öffnen', '', () => $('omrFile').click()], press('paste', 'Einfügen', '#omrPaste', document, 'Strg+V')])],
    // the bar in the check dialog: the note under the pointer
    ['.nq-bar', false, async (el, x, y) => {
      el.dispatchEvent(new MouseEvent('click', { clientX: x, clientY: y, bubbles: true })); await new Promise((r) => setTimeout(r, 120));
      const box = $('nq'); if (!box) return null; const q = (i, t, a, k) => press(i, t, `[data-q="${a}"]`, box, k), n = box.querySelector('[data-q=rest]');
      return lines([q('up', 'Höher', 'up'), q('down', 'Tiefer', 'down')], [n && q('music', n.textContent, 'rest'), q('plus', 'Ton dazu', 'tone'), q('move', 'Haltebogen', 'tie')], [q('copy', 'Kopie davor', 'dup:-1'), q('copy', 'Kopie danach', 'dup:1'), q('left', 'Nach vorn', 'mv:-1'), q('right', 'Nach hinten', 'mv:1')], [q('undo', 'Rückgängig', 'undo'), q('trash', 'Entfernen', 'del'), q('layers', 'Stimme weg', 'vdel')]);
    }],
    ['#scanCmp', false, (el) => { const c = (i, t, a, k) => press(i, t, `[data-c="${a}"]`, el, k), sd = el.querySelector('[data-c=side]'); return lines([c('right', 'Nächste Seite', 'next'), c('left', 'Seite zurück', 'prev')], [c('zoomin', 'Größer', 'in'), c('zoomout', 'Kleiner', 'out'), sd && c(/unter/i.test(sd.textContent) ? 'rows' : 'cols', sd.textContent.trim(), 'side')], [el.querySelector('.sc-foot').offsetParent && c('pen', 'Im Notensatz bearbeiten', 'edit'), el.querySelector('.sc-ck').offsetParent && c('check', 'Prüfen', 'check')]); }],
    ['#osmd', false, (el, x, y) => {
      const S = H.score; if (!S.steps.length) return null; const m = S.measureAt(x, y), to = (f) => () => { S.gotoMeasure(m + 1); f && f(); };
      return lines(m == null ? [press('play', S.playing ? 'Pause' : 'Abspielen', '#playBtn', document, 'Leertaste')] : [`Takt ${H.noteBar(m)}`, S.playing ? press('pause', 'Pause', '#playBtn', document, 'Leertaste') : ['play', 'Ab hier spielen', '', to(() => $('playBtn').click())], ['repeat', 'Schleife ab hier', 'Alt+A', to(() => $('setA').click())], ['repeat', 'Schleife bis hier', 'Alt+B', to(() => $('setB').click())], $('loopOn').checked && ['x', 'Schleife aus', 'Alt+L', () => $('loopOn').click()], ['pen', 'Hier bearbeiten', '', to(() => H.edit())]], [press('zoomin', 'Größer', '#vZoomIn', document, '+'), press('zoomout', 'Kleiner', '#vZoomOut', document, '−'), press('expand', 'Vollbild zum Üben', '#focusBtn', document, 'F'), press('download', 'Als Audio speichern …', '#scoreAudioBtn')]);
    }],
    ['.docview', false, (el) => { const V = el.view, a = (i, t, n, k = '') => [i, t, k, () => V.action(n)]; if (!V || !V.rec || V.perf) return null; return lines([a('right', 'Nächste Seite', 'next', '→'), a('left', 'Vorherige Seite', 'prev', '←')], [a('zoomin', 'Größer', 'zin'), a('zoomout', 'Kleiner', 'zout'), a('expand', 'Ganze Seite oder Breite', 'fit')], [V.edit ? a('check', 'Fertig mit Einzeichnen', 'done', 'Esc') : a('pen', 'Einzeichnen', 'draw'), V.edit && a('undo', 'Letzte Anmerkung zurück', 'undo', 'Strg+Z')], [a('expand', V.stage ? 'Vollbild beenden' : 'Vollbild', 'show')]); }],
    ['#piano', false, (el) => (H.playing() ? null : lines([press('expand', 'Vollbild', '#kbFull', document, 'F'), press('piano', 'Klaviatur ein- oder ausklappen', '#kbFold')], [press('left', 'Oktave tiefer', '#octDown'), press('right', 'Oktave höher', '#octUp'), press('zoomin', 'Größere Tasten', '#keyWide'), press('zoomout', 'Kleinere Tasten', '#keyNarrow')], [press('layers', 'Zwei Tastaturen', '#pmDual'), press('metro', 'Metronom', '#kbMetro')]))],
  ];
  const general = () => lines([picked()], [['search', 'Suchen und Befehle', 'Strg+K', H.find], document.fullscreenEnabled && ['expand', document.fullscreenElement ? 'Vollbild beenden' : 'Vollbild', '', H.full], ['reload', 'Neu laden', '', H.reload]], [['gear', 'Einstellungen', 'Alt+6', () => H.tab('settings')], ['help', 'Tastenkürzel', 'F1', () => $('helpBtn').click()]]);

  document.addEventListener('contextmenu', async (e) => {
    if (e.defaultPrevented && !e.target.closest('#piano, .nq-bar, #omrTray, #omrCanvas')) return; // has a menu of its own, or none on purpose
    const t = e.target, f = t.closest(FIELD), touch = e.pointerType ? e.pointerType !== 'mouse' : H.touch;
    if (f && touch) return; // the handles for marking text on phones and tablets
    e.preventDefault(); const { clientX: x, clientY: y } = e;
    if (f) { H.pop(x, y, field(f)); return; }
    if (t.closest('#popMenu, #edCtx, #dtMenu, #toolsPop')) return;
    const A = AREAS.find(([s]) => t.closest(s));
    if (touch && !(A && A[1])) return;
    let items = A ? await A[2](t.closest(A[0]), x, y) : t.closest('dialog, .modal, .ed-props, .nq, .plaus, #cmdPal, .tour, #edSheet, .kb-bar') ? null : general();
    const a = t.closest('a[href]'); if (a) items = [['right', 'In neuem Tab öffnen', '', () => window.open(a.href, '_blank', 'noopener')], ['copy', 'Adresse kopieren', '', () => navigator.clipboard.writeText(a.href).catch(() => {})]];
    if (!items) items = A && A[1] ? null : [picked()].filter(Boolean);
    if (items && items.length) H.pop(x, y, items);
  });
}
