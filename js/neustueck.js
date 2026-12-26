// The dialog for pieces that have just been opened from files: title, folder, collection, set list, details, and for sheets
// their margins and tempo. Several files at once get what they have in common in one go. The pieces are already saved when
// it opens, so leaving it loses nothing.
import { form, read } from './metaui.js';
import { lists, saveLists } from './setlist.js';

const NEW = '+';
/** H: { store, dialog, esc, ico, folderOptions, addFolder(name) -> id, fields(r), readFields(d, r), metaRead, shown, docKind, sing: bool }
 *  resolves to where the piece is to be opened: 'show' | 'score' | 'edit' | 'scan' | 'keep', or null (as usual) */
export async function newPieces(H, recs) {
  const { esc } = H, one = recs.length === 1 ? recs[0] : null; for (const r of recs) if (!r.meta) try { await H.metaRead(r); } catch (e) { /* without details */ }
  const kinds = new Set(recs.map(H.docKind)), sheet = [...kinds].every((k) => k === 'pdf' || k === 'img'), notes = [...kinds].every((k) => k === 'score'), same = (k) => { const s = new Set(recs.map((r) => H.shown(r.meta)[k] || '')); return s.size === 1 ? [...s][0] : ''; };
  const v = one ? H.shown(one.meta) : Object.fromEntries(['composer', 'arranger', 'lyricist', 'opus', 'year', 'genre', 'publisher', 'editor', 'tags'].map((k) => [k, same(k)])), folder = recs[0].folder || '', open = localStorage.getItem('cantoro-newopen') || 'show';
  const where = [['show', H.sing ? 'Anzeigen' : 'Wie üblich öffnen'], ...(one && notes ? [['score', 'Üben'], ['edit', 'Im Notensatz bearbeiten']] : []), ...(one && sheet ? [['scan', 'Noten erkennen']] : []), ['keep', 'Nur ablegen']];
  return new Promise((ok) => {
    let end = null, done = false;
    const d = H.dialog(one ? 'Neues Stück' : `${recs.length} neue Stücke`, `<div class="np">
      ${one ? `<label class="srow">Titel <input id="npName" maxlength="200" value="${esc(one.name)}"></label>` : `<details class="np-names"${recs.length < 7 ? ' open' : ''}><summary>Titel der Stücke</summary><div>${recs.map((r, i) => `<input data-n="${i}" maxlength="200" aria-label="Titel ${i + 1}" value="${esc(r.name)}">`).join('')}</div></details><p class="muted small np-all">Was du unten einträgst, gilt für alle. Leere Felder ändern nichts.</p>`}
      <label class="srow">Ordner <select id="npFolder">${H.folderOptions(folder)}<option value="${NEW}">Neuer Ordner …</option></select></label><label class="srow hidden" id="npFNew">Name des Ordners <input maxlength="80" placeholder="z. B. Weihnachten"></label>
      <label class="srow">Setliste <select id="npSet"><option value="">Keine</option>${lists().map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}<option value="${NEW}">Neue Setliste …</option></select></label><label class="srow hidden" id="npSNew">Name der Setliste <input maxlength="80" placeholder="z. B. Weihnachtskonzert"></label>
      ${H.fields(one || {})}<label class="sw"><input type="checkbox" id="npFav"><span>Zu den Favoriten</span></label>
      ${form(v, { facts: one && one.meta && one.meta.f })}
      ${sheet ? `<div class="np-sheet"><label class="srow">Ränder <select id="npTrim"><option value="">Wie in den Einstellungen</option><option value="1">Weiße Ränder abschneiden</option><option value="0">Ganze Seiten zeigen</option></select></label><label class="srow">Tempo (Metronom) <input id="npBpm" type="number" inputmode="numeric" min="20" max="300" placeholder="z. B. 96"></label></div>` : ''}
      <label class="srow">Notiz <input id="npNote" maxlength="400" placeholder="steht beim Stück, z. B. Fassung vom Chorleiter"></label>
      <label class="srow">Danach <select id="npOpen">${where.map(([k, t]) => `<option value="${k}"${k === open ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      <label class="sw"><input type="checkbox" id="npAsk" checked><span>Bei neuen Stücken immer fragen</span></label></div>`, async (x) => {
      const q = (s) => x.querySelector(s); let f = q('#npFolder').value, list = null;
      if (f === NEW) { const n = q('#npFNew input').value.trim(); if (!n) { q('#npFNew input').focus(); return false; } f = H.addFolder(n); }
      if (q('#npSet').value === NEW && !q('#npSNew input').value.trim()) { q('#npSNew input').focus(); return false; }
      const m = read(x), bpm = q('#npBpm') ? Math.round(+q('#npBpm').value) : 0, trim = q('#npTrim') ? q('#npTrim').value : '', note = q('#npNote').value.trim(), extra = {}; H.readFields(x, extra);
      for (const [i, r] of recs.entries()) {
        r.name = (one ? q('#npName') : q(`[data-n="${i}"]`)).value.trim() || r.name; r.folder = f; if (q('#npFav').checked) r.fav = true;
        for (const k of ['stars', 'lvl', 'col']) if (extra[k]) r[k] = extra[k]; else if (one) delete r[k];
        const base = r.meta || (r.meta = {}), own = { ...(base.own || {}) }; for (const k in m) if (one ? m[k] !== (base[k] || '') : m[k] && m[k] !== (H.shown(base)[k] || '')) own[k] = m[k]; if (Object.keys(own).length) base.own = own;
        if (bpm >= 20 || trim || note) r.view = { ...(r.view || {}), ...(bpm >= 20 ? { bpm: Math.min(300, bpm) } : {}), ...(trim ? { trim: +trim } : {}), ...(note ? { note: { t: note, show: 1, s: 0 } } : {}) };
        await H.store.put('scores', r);
      }
      const L = lists(), it = recs.map((r) => ({ id: r.id, name: r.name })); if (q('#npSet').value === NEW) list = { id: 'l' + Date.now().toString(36), name: q('#npSNew input').value.trim(), items: it }; if (list) saveLists([...L, list]); else if (q('#npSet').value) { const s = L.find((y) => y.id === q('#npSet').value); if (s) { s.items.push(...it); saveLists(L); } }
      localStorage.setItem('cantoro-newopen', q('#npOpen').value); end = q('#npOpen').value; done = true;
    });
    d.classList.add('np-dlg'); const $ = (s) => d.querySelector(s); if (matchMedia('(pointer: coarse)').matches) setTimeout(() => { if (d.contains(document.activeElement)) document.activeElement.blur(); }, 60); // no on-screen keyboard over the dialog $('[data-ok]').textContent = 'Übernehmen'; $('[data-x]').textContent = 'Überspringen'; $('[data-x]').title = 'Das Stück ist schon gespeichert. Alles lässt sich später über ⋯ ändern';
    for (const [s, n] of [['#npFolder', '#npFNew'], ['#npSet', '#npSNew']]) $(s).onchange = (e) => { const on = e.target.value === NEW; $(n).classList.toggle('hidden', !on); if (on) $(n + ' input').focus(); };
    d.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter' && e.target.matches('input')) $('[data-ok]').click(); if (e.key === 'Escape') d.remove(); });
    const ask = $('#npAsk'); new MutationObserver((_, o) => { if (d.isConnected) return; o.disconnect(); H.keepAsking(ask.checked); ok(done ? end : null); }).observe(document.body, { childList: true });
  });
}
