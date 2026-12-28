// The dialog for a piece: right after it has been opened from a file, and later on to change it. Three pages: details, pages
// (PDF and pictures), sound tracks with MIDI. Several new files at once get what they have in common in one go. New pieces are
// already saved when it opens, so leaving it loses nothing.
import { form, read } from './metaui.js';
import { lists, saveLists } from './setlist.js';
import { FIELDS } from './meta.js';

const NEW = '+', LVL = ['keine Angabe', 'sehr leicht', 'leicht', 'mittel', 'schwer', 'sehr schwer'];
/** H: { store, dialog, esc, ico, toast, pop, folderOptions, addFolder(name) -> id, metaRead, shown, docKind, sing: bool, doc: { load, paint, keep, letGo }, pieces, midi, autoTrim, drop(recs) }
 *  resolves to where the piece is to be opened: 'show' | 'score' | 'edit' | 'scan' | 'keep', or null (as usual); with edit: true when something was saved */
export async function newPieces(H, recs, { edit = false, tab = 'info' } = {}) {
  const { esc, ico } = H, one = recs.length === 1 ? recs[0] : null; for (const r of recs) if (!r.meta) try { await H.metaRead(r); } catch (e) { /* without details */ }
  const kinds = new Set(recs.map(H.docKind)), sheet = [...kinds].every((k) => k === 'pdf' || k === 'img'), notes = [...kinds].every((k) => k === 'score'), same = (k) => { const s = new Set(recs.map((r) => H.shown(r.meta)[k] || '')); return s.size === 1 ? [...s][0] : ''; };
  const v = one ? H.shown(one.meta) : Object.fromEntries(FIELDS.map(([k]) => [k, same(k)])), folder = recs[0].folder || '', open = localStorage.getItem('cantoro-newopen') || 'show', view = one ? JSON.parse(JSON.stringify(one.view || {})) : {};
  const where = [['show', H.sing ? 'Anzeigen' : 'Wie üblich öffnen'], ...(one && notes ? [['score', 'Üben'], ['edit', 'Im Notensatz bearbeiten']] : []), ['keep', 'Nur ablegen']];
  const cols = [...new Set((await H.store.list().catch(() => [])).flatMap((r) => r.col || []))].sort((a, b) => a.localeCompare(b, 'de')), has = one ? lists().filter((s) => s.items.some((x) => x.id === one.id)).map((s) => s.id) : [];
  // things to tap on instead of a list to open: several may be on
  const chips = (k, name, L, on, ph) => `<div class="srow ns-row ns-${k}"><span>${name}</span><div class="ns-chips" data-c="${k}">${L.map(([id, t]) => `<button type="button" class="${on.includes(id) ? 'on' : ''}" aria-pressed="${on.includes(id)}" data-id="${esc(id)}">${esc(t)}</button>`).join('')}<button type="button" class="add" title="${esc(ph)}">${ico('plus')} Neu</button><input class="hidden" maxlength="80" placeholder="${esc(ph)}" aria-label="${esc(ph)}"></div></div>`;
  const TABS = [['info', 'Angaben', 'pen'], ...(one && sheet ? [['pages', 'Seiten', 'layers']] : []), ...(one ? [['sound', 'Audio &amp; MIDI', 'wave']] : [])];
  return new Promise((ok) => {
    let end = null, done = false, read2 = false, stars = (one && one.stars) || 0; const T = {};
    const d = H.dialog(edit ? 'Stück bearbeiten' : one ? 'Neues Stück' : `${recs.length} neue Stücke`, `<div class="np">
      <section data-p="info">${one ? `<label class="srow">Titel <input id="npName" maxlength="200" value="${esc(one.name)}"></label>` : `<details class="np-names"${recs.length < 7 ? ' open' : ''}><summary>Titel der Stücke</summary><div>${recs.map((r, i) => `<input data-n="${i}" maxlength="200" aria-label="Titel ${i + 1}" value="${esc(r.name)}">`).join('')}</div></details><p class="muted small np-all">Was du unten einträgst, gilt für alle. Leere Felder ändern nichts.</p>`}
      <div class="srow"><span>Bewertung</span><div class="ns-stars" role="radiogroup" aria-label="Bewertung">${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-star="${n}" title="${n} von 5">★</button>`).join('')}</div></div>
      ${chips('set', 'Setlisten', lists().map((s) => [s.id, s.name]), has, 'Name der Setliste')}${chips('col', 'Sammlungen', cols.map((n) => [n, n]), (one && one.col) || [], 'Name der Sammlung')}
      <label class="srow">Ordner <select id="npFolder">${H.folderOptions(folder)}<option value="${NEW}">Neuer Ordner …</option></select></label><label class="srow hidden" id="npFNew">Name des Ordners <input maxlength="80" placeholder="z. B. Weihnachten"></label>
      ${form(v, { facts: one && one.meta && one.meta.f })}
      <details class="meta-more"${one && (one.lvl || (view.note && view.note.t) || view.bpm) ? ' open' : ''}><summary>Üben und Anzeigen</summary><label class="srow">Schwierigkeit <select id="npLvl">${LVL.map((t, i) => `<option value="${i || ''}"${((one && one.lvl) || 0) === i ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      ${sheet ? `${one ? '' : '<label class="srow">Ränder <select id="npTrim"><option value="">Wie in den Einstellungen</option><option value="1">Weiße Ränder abschneiden</option><option value="0">Ganze Seiten zeigen</option></select></label>'}<label class="srow">Tempo (Metronom) <input id="npBpm" type="number" inputmode="numeric" min="20" max="300" placeholder="z. B. 96" value="${view.bpm || ''}"></label>` : ''}
      <label class="srow">Notiz <input id="npNote" maxlength="400" placeholder="steht beim Stück, z. B. Fassung vom Chorleiter" value="${esc((view.note && view.note.t) || '')}"></label><label class="srow">Zu den Favoriten <input type="checkbox" id="npFav"${one && one.fav ? ' checked' : ''}></label></details>
      ${edit ? '' : `<label class="srow">Danach <select id="npOpen">${where.map(([k, t]) => `<option value="${k}"${k === open ? ' selected' : ''}>${t}</option>`).join('')}</select></label><label class="srow">Bei neuen Stücken immer fragen <input type="checkbox" id="npAsk" checked></label><button type="button" class="mini danger" id="npDrop">${ico('trash')} ${one ? 'Doch nicht aufnehmen' : 'Doch nicht aufnehmen'}</button>`}</section>
      ${TABS.slice(1).map(([k]) => `<section data-p="${k}" class="hidden"></section>`).join('')}</div>`, async (x) => {
      const scan = read2, q = (s) => x.querySelector(s); let f = q('#npFolder').value; x.querySelectorAll('.ns-chips > input:not(.hidden)').forEach(take);
      if (f === NEW) { const n = q('#npFNew input').value.trim(); if (!n) { go('info'); q('#npFNew input').focus(); return false; } f = H.addFolder(n); }
      const m = read(x), bpm = q('#npBpm') ? Math.round(+q('#npBpm').value) : 0, trim = q('#npTrim') ? q('#npTrim').value : '', note = q('#npNote').value.trim(), lvl = +q('#npLvl').value, col = on('col'); let file = null; for (const k in T) { const c = T[k].read(); if (c) file = c; }
      for (const [i, r] of recs.entries()) {
        r.name = (one ? q('#npName') : q(`[data-n="${i}"]`)).value.trim() || r.name; r.folder = f; if (one || q('#npFav').checked) r.fav = q('#npFav').checked;
        if (stars) r.stars = stars; else if (one) delete r.stars; if (lvl) r.lvl = lvl; else if (one) delete r.lvl; if (one) { if (col.length) r.col = col; else delete r.col; } else if (col.length) r.col = [...new Set([...(r.col || []), ...col])];
        const base = r.meta || (r.meta = {}), own = { ...(base.own || {}) }; for (const k in m) if (one ? m[k] !== (base[k] || '') : m[k] && m[k] !== (H.shown(base)[k] || '')) own[k] = m[k]; else if (one) delete own[k]; if (Object.keys(own).length) base.own = own; else delete base.own;
        const W = one ? view : { ...(r.view || {}) }; if (bpm >= 20) W.bpm = Math.min(300, bpm); else if (one && q('#npBpm')) delete W.bpm; if (trim) W.trim = +trim; if (note) W.note = { show: 1, s: 0, ...(W.note || {}), t: note }; else if (one) delete W.note; if (Object.keys(W).length) r.view = W; else delete r.view;
        if (file) { Object.assign(r, file); r.meta.n = file.data.byteLength; } await H.store.put('scores', r);
      }
      const S = on('set'), L = lists(), it = () => recs.map((r) => ({ id: r.id, name: r.name })); let mod = false;
      for (const s of L) { const want = S.includes(s.id), is = one && has.includes(s.id); if (want && !is) { s.items.push(...it()); mod = true; } else if (!want && is) { s.items = s.items.filter((y) => y.id !== one.id); mod = true; } }
      for (const n of S.filter((id) => id[0] === NEW)) { L.push({ id: 'l' + Date.now().toString(36) + L.length, name: n.slice(1), items: it() }); mod = true; } if (mod) saveLists(L);
      if (!edit) { localStorage.setItem('cantoro-newopen', q('#npOpen').value); end = q('#npOpen').value; } else end = true; if (scan) end = 'scan'; done = true;
    });
    d.classList.add('np-dlg'); const $ = (s) => d.querySelector(s), card = $('.modal-card'), okB = $('[data-ok]'), x = $('[data-x]');
    if (matchMedia('(pointer: coarse)').matches) setTimeout(() => { if (d.contains(document.activeElement)) document.activeElement.blur(); }, 60); // no on-screen keyboard over the dialog
    okB.textContent = 'OK'; x.textContent = edit ? 'Abbrechen' : 'Überspringen'; if (!edit) x.title = 'Das Stück ist schon gespeichert. Alles lässt sich später ändern'; const head = document.createElement('div'); head.className = 'ns-h'; head.append(x, $('h3'), okB); $('.row-inline.end').remove();
    card.prepend(head); if (TABS.length > 1) head.insertAdjacentHTML('afterend', `<div class="ns-tabs" role="tablist">${TABS.map(([k, t, i]) => `<button type="button" role="tab" data-tab2="${k}">${ico(i)}<span>${t}</span></button>`).join('')}</div>`);
    // one tap from every page: save everything and read the notes
    if (one && sheet) { card.insertAdjacentHTML('beforeend', edit ? `<div class="ns-f"><button type="button" class="btn primary" id="npScan">${ico('omr')} Speichern und Noten erkennen</button></div>` : `<div class="ns-f ask"><p><b>Noten erkennen?</b> Dann kannst du das Stück anhören, üben und ändern. Das geht auch später.</p><div><button type="button" class="btn" id="npNo">Nein, nur das Blatt</button><button type="button" class="btn primary" id="npScan">${ico('omr')} Ja, erkennen</button></div></div>`); if (!edit) { okB.classList.add('hidden'); $('#npNo').onclick = () => okB.click(); } $('#npScan').onclick = () => { read2 = true; okB.click(); setTimeout(() => { read2 = false; }, 0); }; }
    // ----- the pages -----
    const go = (k) => {
      d.querySelectorAll('[data-tab2]').forEach((b) => { b.classList.toggle('on', b.dataset.tab2 === k); b.setAttribute('aria-selected', b.dataset.tab2 === k); }); d.querySelectorAll('.np > section').forEach((s) => s.classList.toggle('hidden', s.dataset.p !== k)); $('.np').scrollTop = 0; for (const n in T) if (n !== k && T[n].hush) T[n].hush();
      if (k !== 'info' && !T[k]) { const box = $(`section[data-p="${k}"]`); box.innerHTML = '<p class="muted small">Einen Moment …</p>'; T[k] = { read() { return null; }, stop() {} }; import('./stuecktabs.js').then((M) => { if (!d.isConnected) return; const C = { ...H, ...H.doc }; T[k] = k === 'pages' ? M.pagesTab(box, C, one, view) : both(M, box, C); if (T[k].start) T[k].start(); }).catch((e) => { box.textContent = e.message; }); }
    };
    d.addEventListener('click', (e) => {
      const t = e.target.closest('[data-tab2]'), s = e.target.closest('[data-star]'), c = e.target.closest('.ns-chips > button'); if (t) go(t.dataset.tab2);
      if (s) { stars = stars === +s.dataset.star ? 0 : +s.dataset.star; star(); }
      if (c && c.classList.contains('add')) { const i = c.nextElementSibling; i.classList.remove('hidden'); c.classList.add('hidden'); i.focus(); } else if (c) { c.classList.toggle('on'); c.setAttribute('aria-pressed', c.classList.contains('on')); }
      if (e.target.closest('#npDrop')) { if (confirm(one ? `„${one.name}“ nicht aufnehmen?` : 'Diese Stücke nicht aufnehmen?')) { end = 'keep'; done = false; H.drop(recs).then(() => { gone = true; d.remove(); }); } }
    });
    const both = (M, box, C) => { box.innerHTML = '<h4 class="ns-sub">Audio</h4><div></div><h4 class="ns-sub">MIDI</h4><div></div>'; const [a, b] = box.querySelectorAll(':scope > div'), l = [M.soundTab(a, C, view), M.midiTab(b, C, one, view)]; return { read() { for (const t of l) t.read(); return null; }, hush() { for (const t of l) t.hush(); }, stop(ok) { for (const t of l) t.stop(ok); } }; };
    let gone = false; const star = () => d.querySelectorAll('[data-star]').forEach((b) => b.classList.toggle('on', +b.dataset.star <= stars)), on = (k) => [...d.querySelectorAll(`.ns-chips[data-c="${k}"] > .on`)].map((b) => b.dataset.id);
    function take(i) { const n = i.value.trim(); i.value = ''; i.classList.add('hidden'); const add = i.previousElementSibling; add.classList.remove('hidden'); if (!n) return; const old = [...i.parentElement.querySelectorAll('[data-id]')].find((b) => b.textContent.toLowerCase() === n.toLowerCase()); if (old) { old.classList.add('on'); return; } const b = document.createElement('button'); b.type = 'button'; b.className = 'on'; b.dataset.id = i.parentElement.dataset.c === 'set' ? NEW + n : n; b.textContent = n; add.before(b); }
    d.querySelectorAll('.ns-chips > input').forEach((i) => { i.addEventListener('blur', () => take(i)); i.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); take(i); } }); });
    $('#npFolder').onchange = (e) => { const n = e.target.value === NEW; $('#npFNew').classList.toggle('hidden', !n); if (n) $('#npFNew input').focus(); };
    d.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter' && e.target.matches('section[data-p=info] input')) okB.click(); if (e.key === 'Escape') d.remove(); }); d.onclick = null; // a tap beside it must not throw anything away
    star(); go(TABS.some((t) => t[0] === tab) ? tab : tab === 'midi' ? 'sound' : 'info');
    const ask = $('#npAsk'); new MutationObserver((_, o) => { if (d.isConnected) return; o.disconnect(); for (const k in T) T[k].stop(done); if (ask) H.keepAsking(ask.checked); ok(gone ? 'gone' : done ? end : null); }).observe(document.body, { childList: true });
  });
}
