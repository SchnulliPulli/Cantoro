// Whole folders into the files (with the names of the folders as composer, collection …), pieces that are there twice,
// and places kept free for pieces whose notes are still missing.
import { lists, saveLists } from './setlist.js';

const NOTES = /\.(capx|musicxml|xml|mxl|midi?|pdf|png|jpe?g|webp|cho|crd|pro|chopro|chordpro|txt)$/i;
const MIME = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', txt: 'text/plain' };
const uid = (k) => k + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const same = (a, b) => { if (a.byteLength !== b.byteLength) return false; const n = a.byteLength, x = new Uint8Array(a), y = new Uint8Array(b); let i = 0; for (; i + 4096 < n; i += 4096) if (x[i] !== y[i]) return false; for (i = 0; i < n; i++) if (x[i] !== y[i]) return false; return true; };
const count = (n, a = 'Stück', b = 'Stücke') => `${n} ${n === 1 ? a : b}`;

/** all files of a folder with their path: [{ file, path: ['Bach', 'Motetten'], name }] (path without the folder itself) */
export async function walk(dir, path = [], out = [], signal = null) {
  for await (const h of dir.values()) {
    if (signal && signal.aborted) break; if (h.name.startsWith('.')) continue;
    if (h.kind === 'directory') { if (path.length < 12) await walk(h, [...path, h.name], out, signal); } else if (NOTES.test(h.name)) out.push({ get: () => h.getFile(), path, name: h.name });
  }
  return out;
}
/** "Bach - Jesu meine Freude" by the chosen pattern: { title, composer } */
export function splitName(n, how) {
  const base = n.replace(/\.[^.]+$/, '').replace(/_/g, ' ').trim(), m = /^(.+?)\s+[-–—]\s+(.+)$/.exec(base); if (!how || !m) return { title: base };
  return how === 'wt' ? { composer: m[1], title: m[2] } : { title: m[1], composer: m[2] };
}
/** two names that mean the same piece */
export const plain = (n) => String(n || '').toLowerCase().replace(/\.[a-z0-9]{2,8}$/, '').replace(/\((kopie|copy|pdf|notensatz|\d+)\)/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/[^\p{L}\p{N}]+/gu, '');
/** pieces that are there more than once: [{ same: true|false, list: [rec …] }], the one to keep first */
export function twins(recs, who, docKind) {
  const out = [], done = new Set(), used = new Set(lists().flatMap((l) => l.items.map((x) => x.id)));
  const worth = (r) => (used.has(r.id) ? 8 : 0) + (r.ann && Object.values(r.ann).some((l) => l && l.length) ? 16 : 0) + (r.view && Object.keys(r.view).length ? 4 : 0) + (r.fav ? 2 : 0) + (r.stars ? 1 : 0), best = (l) => l.sort((a, b) => worth(b) - worth(a) || a.added - b.added);
  const by = (f) => { const m = new Map(); for (const r of recs) { if (done.has(r.id) || r.leer) continue; const k = f(r); if (!k) continue; if (!m.has(k)) m.set(k, []); m.get(k).push(r); } return m.values(); };
  for (const g of by((r) => r.data.byteLength)) for (let i = 0; i < g.length; i++) { if (done.has(g[i].id)) continue; const l = [g[i], ...g.slice(i + 1).filter((r) => !done.has(r.id) && same(g[i].data, r.data))]; if (l.length > 1) { l.forEach((r) => done.add(r.id)); out.push({ same: true, list: best(l) }); } }
  for (const g of by((r) => plain(r.name) && docKind(r) + plain(r.name))) { const W = new Set(g.map((r) => plain(who(r))).filter(Boolean)); if (g.length > 1 && W.size < 2) out.push({ same: false, list: best(g) }); }
  return out;
}
/** the set lists name another piece from now on */
export function relink(from, to, name = null) { const L = lists(); let n = 0; for (const l of L) for (const x of l.items) if (x.id === from) { x.id = to; if (name) x.name = name; n++; } if (n) saveLists(L); return n; }

export function setupEinlesen(H) {
  const { store, dialog, toast, esc, ico } = H;
  // ---------- a whole folder ----------
  async function pickFolder() {
    let L, root;
    if (window.showDirectoryPicker) {
      let dir; try { dir = await showDirectoryPicker({ id: 'noten' }); } catch (e) { if (e.name !== 'AbortError') toast('Der Ordner lässt sich nicht öffnen: ' + e.message, 4000); return; }
      root = dir.name; const stop = new AbortController(), D = wait('Ordner wird gelesen …', stop); try { L = await walk(dir, [], [], stop.signal); } catch (e) { D.remove(); toast('Der Ordner lässt sich nicht lesen: ' + e.message, 4000); return; } if (stop.signal.aborted) return; D.remove();
    } else {
      const F = await new Promise((ok) => { const i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.webkitdirectory = true; i.onchange = () => ok([...i.files]); i.oncancel = () => ok([]); i.click(); }); if (!F.length) return;
      [L, root] = fromFiles(F);
    }
    ask(L, root);
  }
  const fromFiles = (F) => { let root = ''; const L = F.filter((f) => NOTES.test(f.name) && !f.name.startsWith('.')).map((f) => { const p = (f.webkitRelativePath || f.name).split('/'); p.pop(); root = root || p[0] || ''; return { get: async () => f, path: p.slice(1), name: f.name }; }); return [L, root]; };
  function wait(t, stop) { const D = dialog(t, '<div class="ms-run"><b></b><small></small><progress></progress></div>', () => true); D.querySelector('[data-ok]').classList.add('hidden'); D.querySelector('[data-x]').addEventListener('click', () => stop.abort()); D.onclick = null; return D; }
  function ask(L, root) {
    if (!L.length) { toast('In diesem Ordner sind keine Noten, die Cantoro lesen kann.', 4000); return; }
    const deep = Math.min(3, Math.max(...L.map((x) => x.path.length))), dash = L.filter((x) => / [-–—] /.test(x.name)).length;
    const names = (k) => [...new Set(L.map((x) => x.path[k]).filter(Boolean))], opt = [['folder', 'Ordner in den Dateien'], ['who', 'Komponist'], ['col', 'Sammlung'], ['genre', 'Gattung'], ['', 'nicht übernehmen']];
    const D = dialog('Ordner einlesen', `<p><b>${count(L.length, 'Datei', 'Dateien')}</b> in „${esc(root || 'Auswahl')}“ gefunden.</p>
      <label class="srow">In Ordner <input data-o maxlength="80" value="${esc(root)}" placeholder="ohne Ordner"></label>
      ${Array.from({ length: deep }, (_, k) => `<label class="srow"><span>${k ? `Ordner darin${k > 1 ? ' (3. Stufe)' : ''}` : 'Unterordner'}<br><small class="muted el-ex">${esc(names(k).slice(0, 3).join(', '))}${names(k).length > 3 ? ' …' : ''}</small></span><select data-l="${k}">${opt.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>`).join('')}
      ${dash ? `<label class="srow"><span>Dateiname<br><small class="muted el-ex">${esc(L.find((x) => / [-–—] /.test(x.name)).name)}</small></span><select data-f><option value="">nur Titel</option><option value="wt">Komponist – Titel</option><option value="tw">Titel – Komponist</option></select></label>` : ''}
      <label class="srow sw"><span>Doppelte überspringen</span><input type="checkbox" data-d checked></label>
      <p class="muted small">Die Dateien im Ordner bleiben, wie sie sind. Cantoro legt Kopien an.</p>`, (d) => { const v = (s) => { const e = d.querySelector(s); return e ? e.value : ''; }; run(L, { base: v('[data-o]').trim(), lev: Array.from({ length: deep }, (_, k) => v(`[data-l="${k}"]`)), how: v('[data-f]'), skip: d.querySelector('[data-d]').checked }); });
    D.querySelector('[data-ok]').textContent = 'Einlesen';
  }
  async function run(L, o) {
    const stop = new AbortController(), D = wait('Ordner wird eingelesen …', stop), [b, sm, pr] = D.querySelector('.ms-run').children, seen = new Map(), bad = [], twice = []; let n = 0, k = 0, full = false; pr.max = L.length; pr.value = 0;
    const keep = (r) => { const l = seen.get(r.data.byteLength); if (l) l.push(r.id); else seen.set(r.data.byteLength, [r.id]); };
    if (o.skip) for (const r of await store.all('scores')) keep(r);
    const F = H.folders(), dirs = new Map(); let madeDir = false;
    const dir = (path) => { let up = null, key = ''; for (const nm of path) { key += '/' + nm; if (!dirs.has(key)) { let f = F.find((x) => (x.parent || null) === up && x.name === nm); if (!f) { f = { id: uid('fo'), name: nm, parent: up }; F.push(f); madeDir = true; } dirs.set(key, f.id); } up = dirs.get(key); } return up || ''; };
    for (const x of L) {
      if (stop.signal.aborted || full) break; b.textContent = `${++k} von ${L.length}`; sm.textContent = x.name; pr.value = k; if (k % 8 === 0) await new Promise((r) => setTimeout(r));
      try {
        const f = await x.get(), data = await f.arrayBuffer(); if (!data.byteLength) { bad.push(x.name + ' (leer)'); continue; }
        if (/\.xml$/i.test(x.name) && !/<score-(partwise|timewise)/.test(new TextDecoder().decode(data.slice(0, 4000)))) { bad.push(x.name + ' (keine Noten)'); continue; }
        if (o.skip) { let had = false; for (const id of seen.get(data.byteLength) || []) { const r = await store.get('scores', id); if (r && same(r.data, data)) { had = true; break; } } if (had) { twice.push(x.name); continue; } }
        const own = {}, col = [], path = o.base ? [o.base] : []; x.path.forEach((nm, i) => { const how = i < o.lev.length ? o.lev[i] : o.lev.includes('folder') ? 'folder' : ''; if (how === 'folder') path.push(nm); else if (how === 'who') own.composer = nm; else if (how === 'col') col.push(nm); else if (how === 'genre') own.genre = nm; });
        const s = splitName(x.name, o.how); if (s.composer) own.composer = s.composer; const now = Date.now(), r = { id: uid('s'), name: s.composer ? s.title : H.niceName(x.name), file: x.name, mime: f.type || MIME[x.name.split('.').pop().toLowerCase()] || '', data, added: now, opened: f.lastModified || now, fav: false, settings: {}, ann: {}, folder: dir(path) };
        if (Object.keys(own).length) r.meta = { own }; if (col.length) r.col = col; await store.put('scores', r); if (o.skip) keep(r); n++;
      } catch (e) { if (/quota/i.test(e.name + e.message)) full = true; bad.push(`${x.name}: ${e.message}`); }
    }
    if (madeDir) H.saveFolders(); D.remove(); H.redraw();
    const more = (t, l) => (l.length ? `<details class="muted small"><summary>${t}</summary>${l.slice(0, 300).map(esc).join('<br>')}</details>` : '');
    const E = dialog(stop.signal.aborted ? 'Angehalten' : full ? 'Der Speicher ist voll' : 'Fertig', `<p><b>${count(n)}</b> eingelesen.</p>${more(`${twice.length} ${twice.length === 1 ? 'war' : 'waren'} schon da`, twice)}${more(`${bad.length} nicht übernommen`, bad)}`, () => true); E.querySelector('[data-x]').remove();
  }
  // ---------- twice in the files ----------
  async function doubles() {
    const G = twins(await store.all('scores'), H.who, H.docKind); if (!G.length) { toast('Kein Stück ist doppelt.', 2400); return; }
    const day = (r) => new Date(r.added).toLocaleDateString('de-DE'), size = (r) => (r.data.byteLength > 1e6 ? (r.data.byteLength / 1e6).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(r.data.byteLength / 1e3)) + ' kB'), notes = (r) => { const n = r.ann ? Object.values(r.ann).reduce((a, l) => a + (l ? l.length : 0), 0) : 0; return n ? `✎ ${n}` : ''; };
    const D = dialog('Doppelte Stücke', `<p class="muted small">Angekreuzte Stücke werden gelöscht. Setlisten nehmen dann das Stück, das bleibt.</p><div class="dp-l">${G.map((g, i) => `<fieldset><legend>${g.same ? 'Gleicher Inhalt' : 'Gleicher Name, anderer Inhalt'}</legend>${g.list.map((r, k) => `<label><input type="checkbox" data-g="${i}" data-k="${k}"${g.same && k && !notes(r) ? ' checked' : ''}><span><b>${esc(r.name)}</b><small class="muted">${[esc(H.folderPath(r.folder)), day(r), size(r), notes(r)].filter(Boolean).join(' · ')}</small></span></label>`).join('')}</fieldset>`).join('')}</div>`, async (d) => {
      const kill = [...d.querySelectorAll('input:checked')].map((x) => [+x.dataset.g, +x.dataset.k]); if (!kill.length) return true;
      const all = G.filter((g, i) => g.list.every((_, k) => kill.some((q) => q[0] === i && q[1] === k))); if (!confirm(`${count(kill.length)} löschen?${all.length ? `\n\nAchtung: Von „${all[0].list[0].name}“ bleibt dann keine Fassung übrig.` : ''}`)) return false;
      for (const [i, k] of kill) {
        const g = G[i], r = g.list[k], stay = g.list.find((_, q) => !kill.some((z) => z[0] === i && z[1] === q));
        if (stay) { relink(r.id, stay.id); if (g.same && (r.fav && !stay.fav || (r.col || []).some((c) => !(stay.col || []).includes(c)))) { const now = await store.get('scores', stay.id); now.fav = stay.fav = now.fav || r.fav; now.col = stay.col = [...new Set([...(now.col || []), ...(r.col || [])])]; if (!now.col.length) delete now.col; await store.put('scores', now); } }
        await store.del('scores', r.id); H.gone(r.id, stay || null);
      }
      H.redraw(); toast(`${count(kill.length)} gelöscht.`, 2000); return true;
    });
    const ok = D.querySelector('[data-ok]'), tell = () => { const n = D.querySelectorAll('input:checked').length; ok.textContent = n ? `${n} löschen` : 'Schließen'; }; D.addEventListener('change', tell); tell();
  }
  // ---------- places kept free ----------
  const blank = (name, who = '') => ({ id: uid('s'), name, file: name.replace(/[\\/:*?"<>|]/g, '') + '.cho', mime: 'text/plain', data: new TextEncoder().encode(`{title: ${name}}\n${who ? `{subtitle: ${who}}\n` : ''}\nFür dieses Stück gibt es noch keine Noten.\n`).buffer, added: Date.now(), opened: Date.now(), fav: false, settings: {}, ann: {}, folder: H.folder(), leer: 1, ...(who ? { meta: { own: { composer: who } } } : {}) });
  function placeholders() {
    const L = lists(), D = dialog('Platzhalter anlegen', `<textarea class="st-t" rows="7" placeholder="Ein Stück je Zeile, z. B.&#10;Locus iste – Anton Bruckner&#10;Abendlied"></textarea><label class="srow">In Setliste <select data-s><option value="">keine</option><option value="+">Neue Setliste …</option>${L.map((l) => `<option value="${esc(l.id)}">${esc(l.name)}</option>`).join('')}</select></label><label class="srow hidden" data-nn>Name <input maxlength="80" placeholder="z. B. Adventskonzert"></label><p class="muted small">Die Noten reichst du später nach. Der Platz in der Setliste bleibt.</p>`, async (d) => {
      const T = d.querySelector('textarea').value.split('\n').map((t) => t.trim()).filter(Boolean); if (!T.length) return false; const R = T.slice(0, 200).map((t) => { const s = splitName(t + '.x', 'tw'); return blank(s.title.slice(0, 200), s.composer || ''); }); for (const r of R) await store.put('scores', r);
      const s = d.querySelector('[data-s]').value; if (s) { const A = lists(); let l = A.find((x) => x.id === s); if (s === '+') { l = { id: uid('l'), name: d.querySelector('[data-nn] input').value.trim() || 'Neue Setliste', items: [] }; A.push(l); } if (l) { l.items.push(...R.map((r) => ({ id: r.id, name: r.name }))); saveLists(A); } }
      H.redraw(); toast(`${count(R.length, 'Platzhalter', 'Platzhalter')} angelegt.`, 2000); return true;
    });
    D.querySelector('[data-ok]').textContent = 'Anlegen'; D.querySelector('textarea').focus(); D.querySelector('[data-s]').onchange = (e) => D.querySelector('[data-nn]').classList.toggle('hidden', e.target.value !== '+');
  }
  /** the notes for a kept place: a file, or a piece that is there already */
  async function fill(r) {
    const all = (await store.all('scores')).filter((x) => !x.leer).sort((a, b) => a.name.localeCompare(b.name, 'de')); let to = null;
    const near = all.filter((x) => { const a = plain(x.name), b = plain(r.name); return a && b && (a.includes(b) || b.includes(a)); });
    const D = dialog(esc(r.name), `<p>Hier fehlen noch die Noten.</p><button class="btn primary" data-file>${ico('folder')} Datei vom Gerät …</button>${all.length ? `<div class="el-in"><input type="search" placeholder="Oder ein Stück aus den Dateien suchen …" aria-label="Stück suchen"></div><div class="el-l lib-list"></div>` : ''}`, () => true); D.querySelector('[data-ok]').classList.add('hidden');
    const box = D.querySelector('.el-l'), show = (q = '') => { if (!box) return; const w = q.toLowerCase().split(/\s+/).filter(Boolean), l = w.length ? all.filter((x) => w.every((z) => `${x.name} ${H.who(x)}`.toLowerCase().includes(z))) : near; box.innerHTML = l.slice(0, 30).map((x) => `<button class="item" data-id="${esc(x.id)}"><div class="tx"><div class="t1">${esc(x.name)}</div><div class="t2">${esc([H.who(x), H.folderPath(x.folder)].filter(Boolean).join(' · '))}</div></div></button>`).join(''); }; show();
    D.addEventListener('input', (e) => { if (e.target.type === 'search') show(e.target.value); });
    D.addEventListener('click', async (e) => {
      if (e.target.closest('[data-file]')) { D.remove(); H.swap(r); return; } const b = e.target.closest('[data-id]'); if (!b || to) return; to = all.find((x) => x.id === b.dataset.id); D.remove();
      relink(r.id, to.id, to.name); await store.del('scores', r.id); H.gone(r.id, to); H.redraw(); toast(`„${to.name}“ steht jetzt an dieser Stelle.`, 2400);
    });
  }
  return { pickFolder, doubles, placeholders, fill, ask, fromFiles };
}
