// The files as a tree: folders and folders inside them, pieces are dragged into them or put there from a menu.
// H: { box, ico, esc, folders(), setFolders(list), save(), dialog(title, html, onOk), options(sel, skip), pop(x, y, items), row(rec), put(rec), all(), redraw(), toast }
const KEY = 'cantoro-libopen';
export function setupTree(H) {
  const { box, ico, esc } = H; let open = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')), drag = null;
  const keep = () => localStorage.setItem(KEY, JSON.stringify([...open])), kids = (p) => H.folders().filter((f) => (f.parent || null) === p).sort((a, b) => a.name.localeCompare(b.name, 'de', { numeric: true }));
  const under = (id, top) => { for (let f = H.folders().find((x) => x.id === id); f; f = H.folders().find((x) => x.id === f.parent)) if (f.id === top) return true; return false; };
  function add(parent = null, after = null) {
    H.dialog(parent ? 'Neuer Unterordner' : 'Neuer Ordner', `<label class="srow">Name <input id="fdName" maxlength="80" placeholder="z. B. Weihnachten"></label><label class="srow">In Ordner <select id="fdParent">${H.options(parent)}</select></label>`, (d) => {
      const name = d.querySelector('#fdName').value.trim(); if (!name) return false;
      const f = { id: 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name, parent: d.querySelector('#fdParent').value || null }; H.setFolders([...H.folders(), f]); H.save(); if (f.parent) open.add(f.parent); open.add(f.id); keep(); if (after) after(f); H.redraw();
    });
  }
  function change(f) {
    H.dialog('Ordner bearbeiten', `<label class="srow">Name <input id="fdName" maxlength="80" value="${esc(f.name)}"></label><label class="srow">In Ordner <select id="fdParent">${H.options(f.parent, f.id)}</select></label>`, (d) => { f.name = d.querySelector('#fdName').value.trim() || f.name; f.parent = d.querySelector('#fdParent').value || null; H.save(); H.redraw(); });
  }
  async function drop(f) {
    if (!confirm(`Ordner „${f.name}“ löschen? Die Stücke und Unterordner darin bleiben erhalten und wandern eine Ebene nach oben.`)) return;
    for (const x of H.folders()) if (x.parent === f.id) x.parent = f.parent || null;
    for (const r of await H.all()) if (r.folder === f.id) { r.folder = f.parent || ''; await H.put(r); }
    H.setFolders(H.folders().filter((x) => x.id !== f.id)); H.save(); H.redraw();
  }
  // many pieces at once
  async function fill(f) {
    const L = (await H.all()).sort((a, b) => a.name.localeCompare(b.name, 'de')), path = (r) => { const x = H.folders().find((q) => q.id === r.folder); return x ? x.name : ''; };
    H.dialog(`Stücke in „${esc(f.name)}“`, `<div class="ft-pick">${L.map((r) => `<label class="sw"><input type="checkbox" value="${r.id}"${r.folder === f.id ? ' checked' : ''}><span>${esc(r.name)}${path(r) && r.folder !== f.id ? ` <small>${esc(path(r))}</small>` : ''}</span></label>`).join('') || '<p class="muted small">Noch keine Stücke.</p>'}</div>`, async (d) => {
      const on = new Set([...d.querySelectorAll('.ft-pick input:checked')].map((i) => i.value)); for (const r of L) if (on.has(r.id) !== (r.folder === f.id)) { r.folder = on.has(r.id) ? f.id : ''; await H.put(r); } open.add(f.id); keep(); H.redraw();
    });
  }
  const menu = (f) => [[open.has(f.id) ? 'up' : 'down', open.has(f.id) ? 'Zuklappen' : 'Aufklappen', '', () => flip(f.id)], '-', ['check', 'Stücke hineinlegen …', '', () => fill(f)], ['plus', 'Neuer Unterordner …', '', () => add(f.id)], '-', ['share', 'Ordner senden …', '', () => H.send(f.id)], ['pen', 'Umbenennen, verschieben …', '', () => change(f)], ['trash', 'Ordner löschen', '', () => drop(f)]];
  const flip = (id) => { if (open.has(id)) open.delete(id); else open.add(id); keep(); H.redraw(); };
  function draw(recs, find) {
    const n = (id) => recs.filter((r) => r.folder && under(r.folder, id)).length, known = new Set(H.folders().map((f) => f.id)), top = document.createDocumentFragment();
    const part = (p, to, lv) => {
      for (const f of kids(p)) {
        const c = n(f.id), hit = find && H.folders().some((x) => x.name.toLowerCase().includes(find) && under(x.id, f.id)); if (find && !c && !hit) continue; const on = find ? true : open.has(f.id), el = document.createElement('div'); el.className = 'ft-f'; el.dataset.f = f.id; el.style.setProperty('--lv', lv); el.draggable = true; el.tabIndex = 0; el.setAttribute('role', 'treeitem'); el.setAttribute('aria-expanded', on);
        el.innerHTML = `<span class="ft-c">${ico('right')}</span>${ico('folder')}<b>${esc(f.name)}</b><small>${c}</small><button class="act" data-a="fm" title="Unterordner, umbenennen, löschen" aria-label="Menü zu ${esc(f.name)}">⋯</button>`;
        el.onclick = (e) => { const b = e.target.closest('[data-a]'); if (b) { const r = b.getBoundingClientRect(); H.pop(r.right, r.bottom + 2, menu(f)); } else flip(f.id); };
        el.onkeydown = (e) => { if (e.target === el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); flip(f.id); } };
        to.append(el); if (!on) continue; part(f.id, to, lv + 1); const own = recs.filter((r) => r.folder === f.id); own.forEach((r) => put(r, to, lv + 1));
        if (!own.length && !kids(f.id).length && !find) { const q = document.createElement('p'); q.className = 'ft-0 muted small'; q.style.setProperty('--lv', lv + 1); q.textContent = 'Noch leer. Stücke hineinziehen oder über ⋯ hineinlegen.'; to.append(q); }
      }
    };
    const put = (r, to, lv) => { const el = H.row(r); el.classList.add('ft-p'); el.dataset.id = r.id; el.dataset.in = known.has(r.folder) ? r.folder : ''; el.style.setProperty('--lv', lv); el.draggable = true; to.append(el); };
    const bar = document.createElement('div'); bar.className = 'ft-bar'; bar.innerHTML = `<button class="btn" data-a="new">${ico('plus')} Neuer Ordner</button>${H.folders().length ? `<button class="btn ghost" data-a="all">${open.size ? 'Alles zuklappen' : 'Alles aufklappen'}</button>` : ''}`;
    bar.onclick = (e) => { const a = e.target.closest('[data-a]'); if (!a) return; if (a.dataset.a === 'new') add(); else { open = new Set(open.size ? [] : H.folders().map((f) => f.id)); keep(); H.redraw(); } };
    top.append(bar); part(null, top, 0); const loose = recs.filter((r) => !r.folder || !known.has(r.folder));
    if (H.folders().length && !find) { const h = document.createElement('div'); h.className = 'ft-f ft-r'; h.dataset.f = ''; h.innerHTML = `<b>Ohne Ordner</b><small>${loose.length}</small>`; top.append(h); }
    loose.forEach((r) => put(r, top, 0)); box.replaceChildren(top);
  }
  // drag a piece or a folder onto a folder
  const over = (e) => { const t = e.target.closest('.ft-f, .ft-p'); if (!t || !drag) return null; if (t.classList.contains('ft-f')) return t; const r = drag.recs && t.dataset.id; return r ? box.querySelector(`.ft-f[data-f="${t.dataset.in || ''}"]`) : null; };
  const clear = () => box.querySelectorAll('.ft-on').forEach((x) => x.classList.remove('ft-on'));
  box.addEventListener('dragstart', (e) => { const p = e.target.closest('.ft-p'), f = e.target.closest('.ft-f[draggable=true]'); if (!p && !f) return; drag = p ? { recs: p.dataset.id } : { f: f.dataset.f }; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', drag.recs || drag.f); } catch (err) { /* ignore */ } });
  box.addEventListener('dragover', (e) => { if (!drag) return; clear(); const t = over(e); if (!t || (drag.f && (t.dataset.f === drag.f || (t.dataset.f && under(t.dataset.f, drag.f))))) return; e.preventDefault(); e.stopPropagation(); t.classList.add('ft-on'); });
  box.addEventListener('drop', async (e) => {
    if (!drag) return; const t = box.querySelector('.ft-on'), d = drag; drag = null; clear(); if (!t) return; e.preventDefault(); e.stopPropagation(); const to = t.dataset.f;
    if (d.f) { const f = H.folders().find((x) => x.id === d.f); if (f) f.parent = to || null; H.save(); } else { const r = (await H.all()).find((x) => x.id === d.recs); if (r) { r.folder = to; await H.put(r); } } if (to) { open.add(to); keep(); } H.redraw();
  });
  box.addEventListener('dragend', () => { drag = null; clear(); });
  return { draw, add, menuOf: (id) => { const f = H.folders().find((x) => x.id === id); return f ? menu(f) : [['plus', 'Neuer Ordner …', '', () => add()]]; } };
}
