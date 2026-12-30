// Notensatz: the tabs „Stück“ and „Ansicht“, the size at the bottom right (as in Üben) and the row for selections.
// Lists only; what happens is given by app.js. [icon, word, title, run, state?, shown?]
const btn = (c, id, esc) => `<button class="pbtn big" data-er="${id}" title="${esc(c[2])}"${c[4] ? ' aria-pressed="false"' : ''}><svg class="i"><use href="#i-${c[0]}"/></svg><span class="w">${esc(c[1])}</span></button>`;

export function setupTabs(H) {
  const { $, esc, editor, tabs } = H, acts = {}, row = {};
  for (const [name, secs] of Object.entries(tabs)) {
    const d = row[name] = document.createElement('div'); d.className = 'ed-row et hidden'; d.dataset.for = name;
    d.innerHTML = secs.map(([title, list], k) => `<div class="pal-sec bigs" data-l="${esc(title)}">${list.map((c, i) => (typeof c === 'string' ? c : (acts[name + k + '.' + i] = c, btn(c, name + k + '.' + i, esc)))).join('')}</div>`).join('');
    d.addEventListener('click', (e) => { const b = e.target.closest('[data-er]'); if (b) { acts[b.dataset.er][3](b); sync(); } });
    $('edPal').before(d);
  }
  // size: smaller, how large, larger – in the same place and shape as in Üben
  const pill = document.createElement('div'); pill.className = 'view-pill ed-pill'; pill.setAttribute('role', 'toolbar'); pill.setAttribute('aria-label', 'Größe');
  pill.innerHTML = '<button class="vp-b" data-z="out" title="Kleiner"><svg class="i"><use href="#i-zoomout"/></svg></button><button class="vp-size" data-z="menu" title="Größe wählen"><span></span><svg class="i sm"><use href="#i-down"/></svg></button><button class="vp-b" data-z="in" title="Größer (=)"><svg class="i"><use href="#i-zoomin"/></svg></button>';
  pill.addEventListener('pointerdown', (e) => e.stopPropagation());
  pill.addEventListener('click', (e) => {
    const b = e.target.closest('[data-z]'); if (!b) return; e.stopPropagation(); const z = b.dataset.z;
    if (z === 'menu') { const now = Math.round(editor.zoom * 100); H.menu(b, ['Größe', ...[50, 75, 100, 125, 150, 200].map((p) => ['zoomin', p + ' %', '', () => { editor.setZoom(p / 100 / editor.zoom); sync(); }, now === p]), 'Notenblatt', ...H.sheet()]); } else { editor.setZoom(z === 'in' ? 1.15 : 1 / 1.15); sync(); }
  });
  $('edSheet').after(pill);
  function sync() {
    pill.querySelector('.vp-size span').textContent = Math.round(editor.zoom * 100) + ' %';
    for (const d of Object.values(row)) if (!d.classList.contains('hidden')) d.querySelectorAll('[data-er]').forEach((b) => {
      const c = acts[b.dataset.er], on = !!(c[4] && c[4]()); b.classList.toggle('on', on); if (c[4]) b.setAttribute('aria-pressed', on); if (c[5]) b.classList.toggle('hidden', !c[5]());
    });
    const s = $('palMpl'); if (s && document.activeElement !== s) s.value = editor.view.mpl || 0;
  }
  editor.onZoom = sync; sync();
  return { sync };
}
