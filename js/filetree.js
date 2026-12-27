// The files folder by folder, like in a file manager: the way to where you are, the folders in it, then the pieces in it.
// On wide screens all folders stand at the side as a tree. Dragging: js/ziehen.js, places to drop have data-to.
// H: { box, ico, esc, folders(), setFolders(list), save(), dialog(title, html, onOk), options(sel, skip), pop(x, y, items), row(rec), put(rec), all(), redraw(), toast, cur(), go(id), send(id) }
const KEY = 'cantoro-libopen';
export function setupTree(H) {
  const { box, ico, esc } = H, open = new Set(JSON.parse(localStorage.getItem(KEY) || '[]'));
  const keep = () => localStorage.setItem(KEY, JSON.stringify([...open])), find1 = (id) => H.folders().find((x) => x.id === id);
  const kids = (p) => H.folders().filter((f) => (find1(f.parent) ? f.parent : '') === (p || '')).sort((a, b) => a.name.localeCompare(b.name, 'de', { numeric: true }));
  const under = (id, top) => { for (let f = find1(id); f; f = find1(f.parent)) if (f.id === top) return true; return false; };
  const line = (id) => { const o = []; for (let f = find1(id); f; f = find1(f.parent)) o.unshift(f); return o; };
  const count = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  function add(parent = null, after = null) {
    H.dialog(parent ? 'Neuer Unterordner' : 'Neuer Ordner', `<label class="srow">Name <input id="fdName" maxlength="80" placeholder="z. B. Weihnachten"></label><label class="srow">In Ordner <select id="fdParent">${H.options(parent)}</select></label>`, async (d) => {
      const name = d.querySelector('#fdName').value.trim(); if (!name) return false;
      const f = { id: 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name, parent: d.querySelector('#fdParent').value || null }; H.setFolders([...H.folders(), f]); H.save(); if (f.parent) { open.add(f.parent); keep(); } if (after) await after(f); H.redraw();
    });
  }
  function change(f) {
    H.dialog('Ordner bearbeiten', `<label class="srow">Name <input id="fdName" maxlength="80" value="${esc(f.name)}"></label><label class="srow">In Ordner <select id="fdParent">${H.options(f.parent, f.id)}</select></label>`, (d) => { f.name = d.querySelector('#fdName').value.trim() || f.name; f.parent = d.querySelector('#fdParent').value || null; H.save(); H.redraw(); });
  }
  async function drop(f) {
    if (!confirm(`Ordner „${f.name}“ löschen? Die Stücke und Unterordner darin bleiben erhalten und wandern eine Ebene nach oben.`)) return;
    const here = H.cur() === f.id; for (const x of H.folders()) if (x.parent === f.id) x.parent = f.parent || null;
    for (const r of await H.all()) if (r.folder === f.id) { r.folder = f.parent || ''; await H.put(r); }
    H.setFolders(H.folders().filter((x) => x.id !== f.id)); H.save(); if (here) H.go(f.parent || ''); else H.redraw();
  }
  // many pieces at once
  async function fill(f) {
    const L = (await H.all()).sort((a, b) => a.name.localeCompare(b.name, 'de')), path = (r) => { const x = find1(r.folder); return x ? x.name : ''; };
    H.dialog(`Stücke in „${esc(f.name)}“`, `<div class="ft-pick">${L.map((r) => `<label class="sw"><input type="checkbox" value="${r.id}"${r.folder === f.id ? ' checked' : ''}><span>${esc(r.name)}${path(r) && r.folder !== f.id ? ` <small>${esc(path(r))}</small>` : ''}</span></label>`).join('') || '<p class="muted small">Noch keine Stücke.</p>'}</div>`, async (d) => {
      const on = new Set([...d.querySelectorAll('.ft-pick input:checked')].map((i) => i.value)); for (const r of L) if (on.has(r.id) !== (r.folder === f.id)) { r.folder = on.has(r.id) ? f.id : ''; await H.put(r); } H.redraw();
    });
  }
  const menu = (f) => [...(H.cur() === f.id ? [] : [['folder', 'Öffnen', '', () => H.go(f.id)], '-']), ['check', 'Stücke hineinlegen …', '', () => fill(f)], ['plus', 'Neuer Unterordner …', '', () => add(f.id)], '-', ['share', 'Ordner senden …', '', () => H.send(f.id)], ['pen', 'Umbenennen, verschieben …', '', () => change(f)], ['trash', 'Ordner löschen', '', () => drop(f)]];

  const el = (cls, html) => { const x = document.createElement('div'); x.className = cls; x.innerHTML = html; return x; };
  function card(f, recs, find) {
    const n = recs.filter((r) => r.folder && under(r.folder, f.id)).length, k = kids(f.id).length, way = find && f.parent ? line(f.parent).map((x) => x.name).join(' / ') : '';
    const c = el('ft-f', `<span class="ft-i">${ico('folder')}</span><span class="ft-t"><b>${esc(f.name)}</b><small>${way ? esc(way) : [n ? count(n, 'Stück', 'Stücke') : !k && 'leer', k && count(k, 'Ordner', 'Ordner')].filter(Boolean).join(' · ')}</small></span><button class="act" data-a="fm" title="Unterordner, umbenennen, löschen" aria-label="Menü zu ${esc(f.name)}">⋯</button>`);
    c.dataset.f = c.dataset.to = c.dataset.drag = f.id; c.tabIndex = 0; c.setAttribute('role', 'button');
    c.onclick = (e) => { const b = e.target.closest('[data-a]'); if (b) { const r = b.getBoundingClientRect(); H.pop(r.right, r.bottom + 2, menu(f)); } else H.go(f.id); };
    c.onkeydown = (e) => { if (e.target === c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); H.go(f.id); } }; return c;
  }
  function draw(recs, find) {
    const here = find ? '' : H.cur(), f = find1(here), top = document.createDocumentFragment(), title = (t, n) => { const x = el('ft-h', `${t}<small>${n}</small>`); top.append(x); return x; };
    const bar = el(f ? 'ft-bar in' : 'ft-bar', `${f ? `<nav class="ft-way" aria-label="Weg zum Ordner"><button data-to="${line(here).at(-2)?.id || ''}" class="ft-up" title="Eine Ebene höher" aria-label="Eine Ebene höher">${ico('left')}</button><button data-to="">Alle Ordner</button>${line(here).slice(0, -1).map((x) => `<i>›</i><button data-to="${x.id}">${esc(x.name)}</button>`).join('')}<i>›</i><b>${esc(f.name)}</b></nav>` : ''}${f ? `<button class="btn" data-a="new" title="Neuer Ordner">${ico('plus')} <span>Neuer Ordner</span></button>` : ''}${f ? `<button class="btn" data-a="menu" title="Diesen Ordner füllen, umbenennen, senden, löschen" aria-label="Menü zu ${esc(f.name)}">⋯</button>` : ''}`);
    bar.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.a === 'new') add(here || null); else if (b.dataset.a) { const r = b.getBoundingClientRect(); H.pop(r.right, r.bottom + 2, menu(f)); } else H.go(b.dataset.to); };
    if (bar.children.length) top.append(bar);
    const F = find ? H.folders().filter((x) => x.name.toLowerCase().includes(find)) : kids(here), P = find ? recs : recs.filter((r) => (find1(r.folder) ? r.folder : '') === here);
    if (F.length) { const h = title('Ordner', F.length); if (!f && !find) { h.insertAdjacentHTML('beforeend', `<button class="ft-new">${ico('plus')} Neuer Ordner</button>`); h.lastChild.onclick = () => add(null); } F.forEach((x) => top.append(card(x, recs, find))); }
    if (P.length) { if (F.length || here || find) title(find ? 'Stücke' : here ? 'Stücke in diesem Ordner' : 'Stücke ohne Ordner', P.length); P.forEach((r) => top.append(H.row(r))); }
    if (!F.length && !P.length) { const q = el('ft-0', find ? '<p>Nichts gefunden.</p>' : here ? `<p>Dieser Ordner ist noch leer.</p><button class="btn">${ico('check')} Stücke hineinlegen …</button>` : '<p>Hier sind noch keine Stücke.</p>'); if (f) q.lastChild.onclick = () => fill(f); top.append(q); }
    box.replaceChildren(top);
  }
  /** all folders below one another for the side of wide screens; on = the one that is shown */
  function side(recs, on) {
    line(on).slice(0, -1).forEach((f) => open.add(f.id)); const n = (id) => recs.filter((r) => r.folder && under(r.folder, id)).length;
    const part = (p, lv) => kids(p).map((f) => { const k = kids(f.id).length, o = open.has(f.id); return `<div class="ft-n" style="--lv:${lv}">${k ? `<button class="ft-c${o ? ' op' : ''}" data-flip="${f.id}" aria-label="${o ? 'Zuklappen' : 'Aufklappen'}" aria-expanded="${o}">${ico('right')}</button>` : ''}<button class="${f.id === on ? 'on' : ''}" data-f="${f.id}" data-to="${f.id}" title="${esc(f.name)}">${ico('folder')}<span>${esc(f.name)}</span> <small>${n(f.id)}</small></button></div>${k && o ? part(f.id, lv + 1) : ''}`; }).join('');
    return part('', 0);
  }
  const flip = (id) => { if (open.has(id)) open.delete(id); else open.add(id); keep(); H.redraw(); };
  return { draw, side, flip, add, under, menuOf: (id) => { const f = find1(id); return f ? menu(f) : [['plus', 'Neuer Ordner …', '', () => add()]]; } };
}
