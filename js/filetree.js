// The files folder by folder, like in a file manager: the way to where you are, the folders in it, then the pieces in it.
// On wide screens all folders stand at the side as a tree. Dragging: js/ziehen.js, places to drop have data-to.
// H: { box, ico, esc, folders(), setFolders(list), save(), dialog(title, html, onOk), options(sel, skip), pop(x, y, items), row(rec), put(rec), all(), redraw(), toast, cur(), go(id), send(id), play(folder), toSet(folder) }
// The folders are called collections: a piece may lie in several of them (js/sammlung.js).
import { insOf, setIns, moveIns } from './sammlung.js';
const KEY = 'cantoro-libopen';
export function setupTree(H) {
  const { box, ico, esc } = H, open = new Set(JSON.parse(localStorage.getItem(KEY) || '[]'));
  const keep = () => localStorage.setItem(KEY, JSON.stringify([...open])), find1 = (id) => H.folders().find((x) => x.id === id);
  const kids = (p) => H.folders().filter((f) => (find1(f.parent) ? f.parent : '') === (p || '')).sort((a, b) => a.name.localeCompare(b.name, 'de', { numeric: true }));
  const under = (id, top) => { for (let f = find1(id); f; f = find1(f.parent)) if (f.id === top) return true; return false; };
  const inside = (r, top) => insOf(r).some((id) => under(id, top));
  const line = (id) => { const o = []; for (let f = find1(id); f; f = find1(f.parent)) o.unshift(f); return o; };
  const count = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  function add(parent = null, after = null) {
    H.dialog(parent ? 'Neue Untersammlung' : 'Neue Sammlung', `<label class="srow">Name <input id="fdName" maxlength="80" placeholder="z. B. Weihnachten"></label><label class="srow">Liegt in <select id="fdParent">${H.options(parent)}</select></label>`, async (d) => {
      const name = d.querySelector('#fdName').value.trim(); if (!name) return false;
      const f = { id: 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name, parent: d.querySelector('#fdParent').value || null }; H.setFolders([...H.folders(), f]); H.save(); if (f.parent) { open.add(f.parent); keep(); } if (after) await after(f); H.redraw();
    });
  }
  function change(f) {
    H.dialog('Sammlung bearbeiten', `<label class="srow">Name <input id="fdName" maxlength="80" value="${esc(f.name)}"></label><label class="srow">Liegt in <select id="fdParent">${H.options(f.parent, f.id)}</select></label>`, (d) => { f.name = d.querySelector('#fdName').value.trim() || f.name; f.parent = d.querySelector('#fdParent').value || null; H.save(); H.redraw(); });
  }
  async function drop(f) {
    if (!confirm(`Sammlung „${f.name}“ auflösen? Die Stücke bleiben erhalten. ${f.parent ? 'Sie und die Untersammlungen wandern eine Ebene nach oben.' : 'Untersammlungen wandern nach oben.'}`)) return;
    const here = H.cur() === f.id; for (const x of H.folders()) if (x.parent === f.id) x.parent = f.parent || null;
    for (const r of await H.all()) if (moveIns(r, f.id, f.parent || '')) await H.put(r);
    H.setFolders(H.folders().filter((x) => x.id !== f.id)); H.save(); if (here) H.go(f.parent || ''); else H.redraw();
  }
  // many pieces at once
  async function fill(f) {
    const L = (await H.all()).sort((a, b) => a.name.localeCompare(b.name, 'de')), is = (r) => insOf(r).includes(f.id), other = (r) => insOf(r).filter((id) => id !== f.id).map((id) => (find1(id) || {}).name).filter(Boolean).join(', ');
    H.dialog(`Stücke in „${esc(f.name)}“`, `<div class="ft-pick">${L.map((r) => `<label class="sw"><input type="checkbox" value="${r.id}"${is(r) ? ' checked' : ''}><span>${esc(r.name)}${other(r) ? ` <small>auch in ${esc(other(r))}</small>` : ''}</span></label>`).join('') || '<p class="muted small">Noch keine Stücke.</p>'}</div>`, async (d) => {
      const on = new Set([...d.querySelectorAll('.ft-pick input:checked')].map((i) => i.value)); for (const r of L) if (on.has(r.id) !== is(r)) { moveIns(r, on.has(r.id) ? '' : f.id, on.has(r.id) ? f.id : ''); await H.put(r); } H.redraw();
    });
  }
  /** in which collections do these pieces lie? One tick each; what only some of them have stays as it is until it is tapped */
  function choose(L, done = null) {
    const rows = (p, lv) => kids(p).flatMap((f) => [[f, lv], ...rows(f.id, lv + 1)]), all = rows('', 0), n = (id) => L.filter((r) => insOf(r).includes(id)).length;
    const row = (id, name, lv, k) => `<label class="sw" style="--lv:${lv}"><input type="checkbox" value="${esc(id)}"${k === L.length ? ' checked' : ''}${k && k < L.length ? ' data-some' : ''}><span>${esc(name)}</span></label>`;
    const d = H.dialog(L.length === 1 ? `Sammlungen für „${esc(L[0].name)}“` : `Sammlungen für ${L.length} Stücke`, `<p class="muted small">Ein Stück kann in mehreren liegen. Es bleibt ein einziges Stück.</p><div class="ft-pick tree">${all.map(([f, lv]) => row(f.id, f.name, lv, n(f.id))).join('')}</div><div class="ft-add"><input maxlength="80" placeholder="Neue Sammlung" aria-label="Name der neuen Sammlung"><button type="button" class="btn">${ico('plus')} Anlegen</button></div>`, async (x) => {
      fresh(); const made = []; for (const i of x.querySelectorAll('.ft-pick input')) { if (i.value[0] !== '+') continue; if (!i.checked) continue; const f = { id: 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: i.value.slice(1), parent: null }; made.push(f); i.value = f.id; } if (made.length) { H.setFolders([...H.folders(), ...made]); H.save(); }
      const box2 = [...x.querySelectorAll('.ft-pick input')].filter((i) => i.value[0] !== '+' && !i.indeterminate); let k = 0;
      for (const r of L) { const l = new Set(insOf(r)); for (const i of box2) if (i.checked) l.add(i.value); else l.delete(i.value); if (setIns(r, [...l])) { await H.put(r); k++; } }
      if (done) done(); H.redraw(); if (k) { const w = L.length === 1 ? insOf(L[0]).map((id) => (find1(id) || {}).name).filter(Boolean) : []; H.toast(L.length > 1 ? `${count(k, 'Stück', 'Stücke')} geändert.` : w.length ? `„${L[0].name}“ liegt in ${w.map((t) => `„${t}“`).join(', ')}.` : `„${L[0].name}“ liegt in keiner Sammlung mehr.`, 2600); }
    });
    d.querySelectorAll('[data-some]').forEach((i) => { i.indeterminate = true; }); const inp = d.querySelector('.ft-add input'), list = d.querySelector('.ft-pick');
    function fresh() { const t = inp.value.trim(); inp.value = ''; if (!t) return; const old = [...list.querySelectorAll('label')].find((q) => q.textContent.trim().toLowerCase() === t.toLowerCase()); if (old) { old.firstChild.checked = true; old.firstChild.indeterminate = false; old.scrollIntoView({ block: 'nearest' }); return; } list.insertAdjacentHTML('beforeend', row('+' + t, t, 0, L.length)); list.lastElementChild.scrollIntoView({ block: 'nearest' }); }
    d.querySelector('.ft-add button').onclick = () => { fresh(); inp.focus(); }; inp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); fresh(); } }; if (all.length && matchMedia('(pointer: coarse)').matches) setTimeout(() => inp.blur(), 60);
  }
  const menu = (f) => [...(H.cur() === f.id ? [] : [['folder', 'Öffnen', '', () => H.go(f.id)], '-']), ['play', 'Nacheinander öffnen', '', () => H.play(f)], ['rows', 'Neue Setliste daraus …', '', () => H.toSet(f)], '-', ['check', 'Stücke hineinlegen …', '', () => fill(f)], ['plus', 'Neue Untersammlung …', '', () => add(f.id)], '-', ['share', 'Sammlung senden …', '', () => H.send(f.id)], ['pen', 'Umbenennen, verschieben …', '', () => change(f)], ['trash', 'Sammlung auflösen', '', () => drop(f)]];

  const el = (cls, html) => { const x = document.createElement('div'); x.className = cls; x.innerHTML = html; return x; };
  function card(f, recs, find) {
    const n = recs.filter((r) => inside(r, f.id)).length, k = kids(f.id).length, way = find && f.parent ? line(f.parent).map((x) => x.name).join(' / ') : '';
    const c = el('ft-f', `<span class="ft-i">${ico('folder')}</span><span class="ft-t"><b>${esc(f.name)}</b><small>${way ? esc(way) : [n ? count(n, 'Stück', 'Stücke') : !k && 'leer', k && count(k, 'Untersammlung', 'Untersammlungen')].filter(Boolean).join(' · ')}</small></span><button class="act" data-a="fm" title="Füllen, umbenennen, auflösen" aria-label="Menü zu ${esc(f.name)}">⋯</button>`);
    c.dataset.f = c.dataset.to = c.dataset.drag = f.id; c.tabIndex = 0; c.setAttribute('role', 'button');
    c.onclick = (e) => { const b = e.target.closest('[data-a]'); if (b) { const r = b.getBoundingClientRect(); H.pop(r.right, r.bottom + 2, menu(f)); } else H.go(f.id); };
    c.onkeydown = (e) => { if (e.target === c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); H.go(f.id); } }; return c;
  }
  function draw(recs, find) {
    const here = find ? '' : H.cur(), f = find1(here), top = document.createDocumentFragment(), title = (t, n) => { const x = el('ft-h', `${t}<small>${n}</small>`); top.append(x); return x; };
    const bar = el(f ? 'ft-bar in' : 'ft-bar', `${f ? `<nav class="ft-way" aria-label="Weg zur Sammlung"><button data-to="${line(here).at(-2)?.id || ''}" class="ft-up" title="Eine Ebene höher" aria-label="Eine Ebene höher">${ico('left')}</button><button data-to="">Alle Sammlungen</button>${line(here).slice(0, -1).map((x) => `<i>›</i><button data-to="${x.id}">${esc(x.name)}</button>`).join('')}<i>›</i><b>${esc(f.name)}</b></nav>` : ''}${f ? `<button class="btn" data-a="new" title="Neue Untersammlung">${ico('plus')} <span>Neue Untersammlung</span></button>` : ''}${f ? `<button class="btn" data-a="menu" title="Diese Sammlung füllen, umbenennen, senden, auflösen" aria-label="Menü zu ${esc(f.name)}">⋯</button>` : ''}`);
    bar.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.a === 'new') add(here || null); else if (b.dataset.a) { const r = b.getBoundingClientRect(); H.pop(r.right, r.bottom + 2, menu(f)); } else H.go(b.dataset.to); };
    if (bar.children.length) top.append(bar);
    const F = find ? H.folders().filter((x) => x.name.toLowerCase().includes(find)) : kids(here), P = find ? recs : recs.filter((r) => { const l = insOf(r).filter(find1); return here ? l.includes(here) : !l.length; });
    if (F.length) { const h = title(here ? 'Untersammlungen' : 'Sammlungen', F.length); if (!f && !find) { h.insertAdjacentHTML('beforeend', `<button class="ft-new">${ico('plus')} Neue Sammlung</button>`); h.lastChild.onclick = () => add(null); } F.forEach((x) => top.append(card(x, recs, find))); }
    if (P.length) { if (F.length || here || find) title(find ? 'Stücke' : here ? 'Stücke in dieser Sammlung' : 'Stücke ohne Sammlung', P.length); P.forEach((r) => top.append(H.row(r))); }
    if (!F.length && !P.length) { const q = el('ft-0', find ? '<p>Nichts gefunden.</p>' : here ? `<p>Diese Sammlung ist noch leer.</p><button class="btn">${ico('check')} Stücke hineinlegen …</button>` : '<p>Hier sind noch keine Stücke.</p>'); if (f) q.lastChild.onclick = () => fill(f); top.append(q); }
    box.replaceChildren(top);
  }
  /** all folders below one another for the side of wide screens; on = the one that is shown */
  function side(recs, on) {
    line(on).slice(0, -1).forEach((f) => open.add(f.id)); const n = (id) => recs.filter((r) => inside(r, id)).length;
    const part = (p, lv) => kids(p).map((f) => { const k = kids(f.id).length, o = open.has(f.id); return `<div class="ft-n" style="--lv:${lv}">${k ? `<button class="ft-c${o ? ' op' : ''}" data-flip="${f.id}" aria-label="${o ? 'Zuklappen' : 'Aufklappen'}" aria-expanded="${o}">${ico('right')}</button>` : ''}<button class="${f.id === on ? 'on' : ''}" data-f="${f.id}" data-to="${f.id}" title="${esc(f.name)}">${ico('folder')}<span>${esc(f.name)}</span> <small>${n(f.id)}</small></button></div>${k && o ? part(f.id, lv + 1) : ''}`; }).join('');
    return part('', 0);
  }
  const flip = (id) => { if (open.has(id)) open.delete(id); else open.add(id); keep(); H.redraw(); };
  return { draw, side, flip, add, under, inside, choose, menuOf: (id) => { const f = find1(id); return f ? menu(f) : [['plus', 'Neue Sammlung …', '', () => add()]]; } };
}
