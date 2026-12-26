// The files by registers (collections, composers, keys, places …), with filters, many pieces at once and an A–Z strip.
// A piece carries col: [names of collections], stars: 1–5, lvl: 1–5 (difficulty) beside its details (meta.js).
const LS = 'cantoro-reg';
export const REGS = [['all', 'Alle Stücke', 'music'], ['recent', 'Zuletzt gesungen', 'clock'], ['col', 'Sammlungen', 'layers'], ['composer', 'Komponisten', 'pen'], ['genre', 'Art', 'book'], ['key', 'Tonarten', 'key'], ['cast', 'Besetzung', 'mic'], ['tags', 'Stichwörter', 'note'], ['marks', 'Lesezeichen', 'pin'],
  ['arranger', 'Bearbeiter', 'pen'], ['lang', 'Sprachen', 'text'], ['year', 'Jahre', 'clock'], ['stars', 'Bewertung', 'spark'], ['lvl', 'Schwierigkeit', 'chart']];
const FIRST = ['all', 'recent', 'col', 'composer', 'genre', 'key', 'cast', 'tags', 'marks'], LVL = ['', 'sehr leicht', 'leicht', 'mittel', 'schwer', 'sehr schwer'];
const F_GROUPS = ['col', 'composer', 'genre', 'key', 'cast', 'tags', 'lang'], F_YES = [['audio', 'Tonspur'], ['ann', 'Eingezeichnetes'], ['set', 'In einer Setliste'], ['bpm', 'Tempo für das Metronom']];

/** what a piece has in a register */
export function valuesOf(r, k, shown) {
  const m = shown(r.meta), f = (r.meta && r.meta.f) || {};
  if (k === 'col') return r.col || []; if (k === 'stars') return r.stars ? ['★'.repeat(r.stars)] : []; if (k === 'lvl') return r.lvl ? [LVL[r.lvl]] : [];
  if (k === 'tags') return String(m.tags || '').split(/[,;]/).map((x) => x.trim()).filter(Boolean); if (k === 'key' || k === 'cast' || k === 'lang') return f[k] ? [f[k]] : [];
  return m[k] ? [String(m[k])] : [];
}
/** does the piece pass? F = { col: { how: 'in' | 'not' | 'none' | 'any', v: [..] }, stars: 3, lvl: 2, audio: 'yes' | 'no' … } */
export function passes(r, F, shown, has) {
  for (const k in F) {
    const q = F[k];
    if (k === 'stars') { if ((r.stars || 0) < q) return false; } else if (k === 'lvl') { if (!r.lvl || r.lvl > q) return false; } else if (k === 'kind') { if (has(r, k) !== (q === 'score')) return false; } else if (typeof q === 'string') { if (has(r, k) !== (q === 'yes')) return false; } else {
      const v = valuesOf(r, k, shown); if (q.how === 'none' ? v.length : q.how === 'any' ? !v.length : q.how === 'not' ? v.some((x) => q.v.includes(x)) : !v.some((x) => q.v.includes(x))) return false;
    }
  }
  return true;
}
/** "12 Amazing Grace", "Amazing Grace ..... 12", "Amazing Grace;12" → places; shift = page of the file on which page 1 stands */
export function readToc(text, shift = 1, pages = 1e9) {
  const out = [], bad = [];
  for (const l of String(text).split('\n')) {
    const t = l.trim(); if (!t) continue; const m = /^(\d{1,4})\s*[\s.;:,\t–-]\s*(\S.*)$/.exec(t), e = /^(.*?\S)[\s.;:,\t…–-]+(\d{1,4})$/.exec(t), n = e || m; if (!n) { bad.push(t); continue; }
    const p = +(e ? e[2] : m[1]) + shift - 2, name = (e ? e[1] : m[2]).replace(/[\s.…;,]+$/, '').slice(0, 60); if (p < 0 || p >= pages) bad.push(t); else out.push({ n: name, p, y: 0 });
  }
  return { out, bad };
}

export function setupRegister(H) {
  const { box, reg, bar, az, fbtn, chips, esc, ico, pop, dialog, toast, store, shown, sets, docKind } = H, $ = (d, s) => d.querySelector(s);
  let S = {}; try { S = JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) { S = {}; } if (!Array.isArray(S.on) || !S.on.length) S.on = FIRST; if (!S.r130) { S.r130 = 1; if (!S.on.includes('recent')) S.on = ['all', 'recent', ...S.on.filter((k) => k !== 'all')]; } let cur = S.cur === 'col' || S.on.includes(S.cur) ? S.cur : 'all', grp = null, F = S.f || {}, sel = null, all = [], view = [];
  const keep = () => { localStorage.setItem(LS, JSON.stringify({ r130: 1, on: S.on, cur, f: F, saved: S.saved })); }, saved = () => S.saved || (S.saved = []);
  const setIds = () => new Set(sets.lists().flatMap((l) => l.items.map((x) => x.id))); let inSet = new Set();
  const has = (r, k) => k === 'kind' ? docKind(r) === 'score' : k === 'audio' ? !!(r.view && r.view.audio) : k === 'bpm' ? !!(r.view && r.view.bpm) : k === 'ann' ? Object.values(r.ann || {}).some((l) => l && l.length) : inSet.has(r.id);
  const nameOf = (k) => (REGS.find((x) => x[0] === k) || F_YES.find((x) => x[0] === k) || ['', k])[1], cmp = (a, b) => a.localeCompare(b, 'de', { numeric: true, sensitivity: 'base' });
  const colNames = () => [...new Set(all.flatMap((r) => r.col || []))].sort(cmp), put = async (l) => { for (const r of l) await store.put('scores', r); };
  const count = (n) => `${n} ${n === 1 ? 'Stück' : 'Stücke'}`;

  // ---------- registers ----------
  function top(tree) {
    reg.classList.toggle('hidden', all.length < 2 && !S.cur); const on = (k) => !tree && k === cur && (k !== 'all' || !H.folder());
    reg.innerHTML = REGS.filter((x) => S.on.includes(x[0]) && x[0] !== 'col').map(([k, t, i]) => `<button data-r="${k}" role="tab" aria-selected="${on(k)}" class="${on(k) ? 'on' : ''}">${ico(i)} ${t}</button>`).join('') + `<button data-r="+" class="more">${ico('plus')} Mehr Register …</button>`;
  }
  const go = (k, keepFolder) => {
    if (k === '+') { dialog('Register', `<p class="muted small">Nach welchen Angaben möchtest du die Stücke durchsehen?</p>${REGS.slice(1).filter(([q]) => q !== 'col').map(([q, t]) => `<label class="sw"><input type="checkbox" value="${q}"${S.on.includes(q) ? ' checked' : ''}> <span>${t}</span></label>`).join('')}`, (d) => { S.on = ['all', ...[...d.querySelectorAll('input:checked')].map((x) => x.value)]; if (!S.on.includes(cur)) cur = 'all'; keep(); H.redraw(); }); return; }
    cur = k; grp = null; keep(); if (!keepFolder) H.plain(k); H.redraw();
  };
  reg.onclick = (e) => { const b = e.target.closest('[data-r]'); if (b) go(b.dataset.r); };
  // ---------- filter ----------
  const text = (k, q) => (k === 'kind' ? (q === 'score' ? 'Nur Noten' : 'Nur PDF, Bilder, Text') : k === 'stars' ? `ab ${'★'.repeat(q)}` : k === 'lvl' ? `höchstens ${LVL[q]}` : typeof q === 'string' ? `${nameOf(k)}: ${q === 'yes' ? 'ja' : 'nein'}` : `${nameOf(k)}: ${q.how === 'none' ? 'ohne' : q.how === 'any' ? 'vorhanden' : (q.how === 'not' ? 'nicht ' : '') + q.v.join(', ')}`);
  function chipRow() { const L = Object.entries(F); chips.classList.toggle('hidden', !L.length); chips.innerHTML = L.length ? L.map(([k, q]) => `<button data-k="${k}" title="Filter entfernen">${esc(text(k, q))} ${ico('x')}</button>`).join('') + (L.length > 1 ? '<button data-k="*" class="all">Alle entfernen</button>' : '') : ''; fbtn.classList.toggle('on', !!L.length); }
  chips.onclick = (e) => { const b = e.target.closest('[data-k]'); if (!b) return; if (b.dataset.k === '*') F = {}; else delete F[b.dataset.k]; keep(); H.redraw(); };
  function filterDialog() {
    const list = (k) => { const n = new Map(); for (const r of all) for (const v of valuesOf(r, k, shown)) n.set(v, (n.get(v) || 0) + 1); return [...n].sort((a, b) => cmp(a[0], b[0])); };
    const group = (k) => { const L = list(k), q = F[k]; if (!L.length && !q) return ''; const how = q ? q.how : ''; return `<fieldset data-g="${k}"><legend>${nameOf(k)}</legend><select aria-label="${nameOf(k)}"><option value="">egal</option>${[['in', 'eines davon'], ['not', 'keines davon'], ['any', 'irgendeine Angabe'], ['none', 'ohne Angabe']].map(([v, t]) => `<option value="${v}"${v === how ? ' selected' : ''}>${t}</option>`).join('')}</select><div class="rg-v">${L.map(([v, c]) => `<button type="button" data-v="${esc(v)}" class="${q && q.v && q.v.includes(v) ? 'on' : ''}">${esc(v)} <small>${c}</small></button>`).join('')}</div></fieldset>`; };
    const sel1 = (k, t, o) => `<label class="srow">${t} <select data-s="${k}">${o.map(([v, n]) => `<option value="${v}"${String(F[k] ?? '') === String(v) ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`;
    const d = dialog('Filter', `${saved().length ? `<div class="rg-sv">${saved().map((x, i) => `<span><button type="button" data-sv="${i}">${esc(x.n)}</button><button type="button" data-sx="${i}" title="Filter löschen">${ico('x')}</button></span>`).join('')}</div>` : ''}${F_GROUPS.map(group).join('')}<div class="rg-2">${sel1('kind', 'Datei', [['', 'egal'], ['score', 'Noten'], ['doc', 'PDF, Bilder, Text']])}${sel1('stars', 'Bewertung', [['', 'egal'], ...[1, 2, 3, 4, 5].map((n) => [n, 'ab ' + '★'.repeat(n)])])}${sel1('lvl', 'Schwierigkeit', [['', 'egal'], ...[1, 2, 3, 4, 5].map((n) => [n, 'höchstens ' + LVL[n]])])}${F_YES.map(([k, t]) => sel1(k, t, [['', 'egal'], ['yes', 'ja'], ['no', 'nein']])).join('')}</div><button type="button" class="mini" data-keep>${ico('plus')} Diesen Filter merken …</button>`, (x) => { F = read(x); keep(); H.redraw(); });
    $(d, '.modal-card').classList.add('rg-dlg'); $(d, '[data-ok]').textContent = 'Anwenden';
    const read = (x) => { const o = {}; x.querySelectorAll('[data-g]').forEach((g) => { const how = $(g, 'select').value, v = [...g.querySelectorAll('.rg-v .on')].map((b) => b.dataset.v); if (how === 'any' || how === 'none') o[g.dataset.g] = { how }; else if (how && v.length) o[g.dataset.g] = { how, v }; }); x.querySelectorAll('[data-s]').forEach((s) => { if (s.value) o[s.dataset.s] = /^\d$/.test(s.value) ? +s.value : s.value; }); return o; };
    d.addEventListener('click', (e) => {
      const v = e.target.closest('[data-v]'), s = e.target.closest('[data-sv]'), x = e.target.closest('[data-sx]');
      if (v) { v.classList.toggle('on'); const w = $(v.closest('[data-g]'), 'select'), any = v.parentElement.querySelector('.on'); if (any && !/^(in|not)$/.test(w.value)) w.value = 'in'; else if (!any) w.value = ''; }
      else if (s) { F = JSON.parse(JSON.stringify(saved()[+s.dataset.sv].f)); keep(); d.remove(); H.redraw(); } else if (x) { saved().splice(+x.dataset.sx, 1); keep(); x.parentElement.remove(); d.querySelectorAll('[data-sv]').forEach((b, i) => { b.dataset.sv = i; b.nextElementSibling.dataset.sx = i; }); }
      else if (e.target.closest('[data-keep]')) { const f = read(d); if (!Object.keys(f).length) { toast('Wähle zuerst etwas aus.'); return; } const n = prompt('Name für den Filter:', Object.entries(f).map(([k, q]) => text(k, q)).join(', ').slice(0, 40)); if (!n || !n.trim()) return; S.saved = [...saved().filter((q) => q.n !== n.trim()), { n: n.trim().slice(0, 60), f }]; keep(); toast('Filter gemerkt.', 1400); }
    });
  }
  fbtn.onclick = filterDialog;
  // ---------- the list ----------
  const letter = (t) => { const c = String(t || '').trim().normalize('NFD').replace(/^[^\p{L}\d]+/u, '')[0] || '#'; return /\d/.test(c) ? '#' : c.toUpperCase(); };
  function strip(keyOf) {
    const rows = [...box.querySelectorAll('[data-l]')]; const L = keyOf ? [...new Set(rows.map((x) => x.dataset.l))] : []; const on = L.length > 2 && rows.length > 11; az.classList.toggle('hidden', !on); az.innerHTML = on ? L.map((l) => `<button data-l="${esc(l)}">${esc(l)}</button>`).join('') + '<button data-l="?" title="Zufälliges Stück" aria-label="Zufälliges Stück">?</button>' : '';
  }
  const jump = (l) => { const x = box.querySelector(`[data-l="${CSS.escape(l)}"]`); if (x) x.scrollIntoView({ block: 'start' }); };
  az.addEventListener('click', (e) => { const b = e.target.closest('[data-l]'); if (!b) return; if (b.dataset.l !== '?') { jump(b.dataset.l); return; } const L = [...box.querySelectorAll('.item')], x = L[Math.floor(Math.random() * L.length)]; box.querySelectorAll('.lucky').forEach((q) => q.classList.remove('lucky')); if (x) { x.classList.add('lucky'); x.scrollIntoView({ block: 'center' }); } });
  az.addEventListener('pointermove', (e) => { if (!e.buttons) return; const b = document.elementFromPoint(e.clientX, e.clientY), l = b && b.closest && b.closest('#libAz [data-l]'); if (l && l.dataset.l !== '?') jump(l.dataset.l); });
  const places = (l, q = '') => l.flatMap((r) => ((r.view && r.view.marks) || []).map((m) => ({ r, m }))).filter((x) => !q || q.split(/\s+/).every((w) => (x.m.n + ' ' + x.r.name).toLowerCase().includes(w)));
  const place = ({ r, m }) => { const el = document.createElement('div'); el.className = 'item'; el.dataset.l = letter(m.n); el.innerHTML = `<span class="ic">${ico('pin')}</span><div class="tx"><div class="t1">${esc(m.n)}</div><div class="t2">${esc(r.name)}${docKind(r) === 'pdf' ? ` · Seite ${m.p + 1}` : ''}</div></div><button class="act" data-a="more" title="In eine Setliste aufnehmen">⋯</button>`; el.onclick = (e) => { const b = e.target.closest('[data-a]'); if (b) pop(b, [['rows', 'In Setliste aufnehmen …', '', () => sets.addTo({ id: r.id, name: m.n, mk: m.n }, b)], ['music', 'Ganzes Stück öffnen', '', () => H.open(r)]]); else H.openAt(r, m); }; return el; };
  /** the pieces that pass the filter */
  function filter(l, every, tree) { all = every; inSet = setIds(); if (!l.length && !every.length) F = {}; top(tree); chipRow(); return Object.keys(F).length ? l.filter((r) => passes(r, F, shown, has)) : l; }
  /** draws a register; false = the plain list */
  function draw(l, q, sort, row) {
    view = l; if (cur === 'all') return false; box.replaceChildren();
    if (cur === 'marks') { const L = places(l).sort((a, b) => cmp(a.m.n, b.m.n)); L.forEach((x) => box.append(place(x))); if (!L.length) box.innerHTML = '<p class="muted small">Noch keine Lesezeichen. Beim Singen unter „Stellen und Sprünge“ merkst du dir Stellen, z. B. die Lieder in einem Liederbuch. Hier öffnest du sie direkt.</p>'; strip(true); return true; }
    if (cur === 'recent') { const L = l.filter((r) => r.sung).sort((a, b) => b.sung - a.sung).slice(0, 60), day = (t) => { const d = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5); return d < 1 ? 'Heute' : d === 1 ? 'Gestern' : d < 7 ? 'Diese Woche' : d < 31 ? 'Letzte Wochen' : 'Früher'; }; let h = ''; for (const r of L) { const t = day(r.sung); if (t !== h) { h = t; const p = document.createElement('p'); p.className = 'rg-t'; p.textContent = t; box.append(p); } box.append(row(r)); } if (!L.length) box.innerHTML = '<p class="muted small">Hier stehen die Stücke, die du unter „Singen“ geöffnet hast, das letzte zuerst.</p>'; strip(false); return true; }
    const G = new Map(); for (const r of l) for (const v of valuesOf(r, cur, shown)) { if (!G.has(v)) G.set(v, []); G.get(v).push(r); }
    const by = (n) => (cur === 'composer' || cur === 'arranger' ? n.split(' ').pop() + ' ' + n : cur === 'lvl' ? String(LVL.indexOf(n)) : n);
    if (grp != null && !G.has(grp)) grp = null;
    const nm = nameOf(cur);
    if (grp == null) {
      if (cur === 'col') { const b = document.createElement('div'); b.className = 'ft-bar'; b.innerHTML = `<button class="btn">${ico('plus')} Neue Sammlung</button>`; b.firstChild.onclick = () => { start(); toast('Wähle Stücke aus und tippe dann unten auf „Sammlung“.', 3200); }; box.append(b); }
      const N = [...G.keys()].sort((a, b) => cmp(by(a), by(b)));
      for (const n of N) { const el = document.createElement('div'), L = G.get(n); el.className = 'item rg-g'; el.dataset.l = letter(by(n)); el.innerHTML = `<span class="ic">${ico(REGS.find((x) => x[0] === cur)[2])}</span><div class="tx"><div class="t1">${esc(n)}</div><div class="t2">${count(L.length)} · ${esc(L.slice(0, 3).map((r) => r.name).join(', '))}</div></div><button class="act" data-a="more" title="Mehr">⋯</button>`; el.onclick = (e) => { const b = e.target.closest('[data-a]'); if (b) groupMenu(b, n, L); else { grp = n; H.redraw(); H.top(); } }; box.append(el); }
      if (!N.length) { const p = document.createElement('p'); p.className = 'muted small'; p.textContent = cur === 'col' ? 'Eine Sammlung ist eine kleine eigene Bibliothek, z. B. für jeden Chor. Ein Stück kann in mehreren liegen.' : `Noch keine Angaben zu „${nm}“. Du ergänzt sie am Stück über ⋯, auch für viele Stücke auf einmal.`; box.append(p); }
      strip(true); return true;
    }
    const L = G.get(grp).sort(sort), h = document.createElement('div'); h.className = 'rg-h'; h.innerHTML = `<button class="btn" data-b>${ico('left')} ${nm}</button><b>${esc(grp)}</b><button class="btn primary" data-p>${ico('play')} Nacheinander</button><button class="btn" data-m aria-label="Mehr">⋯</button>`;
    $(h, '[data-b]').onclick = () => { grp = null; H.redraw(); }; $(h, '[data-p]').onclick = () => sets.startItems(grp, L); $(h, '[data-m]').onclick = (e) => groupMenu(e.currentTarget, grp, L); box.append(h);
    for (const r of L) { const x = row(r); x.dataset.l = letter(r.name); box.append(x); } strip(true); return true;
  }
  function groupMenu(b, n, L) {
    pop(b, [['play', 'Nacheinander öffnen', '', () => sets.startItems(n, L)], ['rows', 'Neue Setliste daraus …', '', () => sets.newFrom(L, n)], ['check', 'Alle auswählen', '', () => { start(L); }], ...(cur === 'col' ? ['-', ['pen', 'Umbenennen …', '', async () => { const t = prompt('Name der Sammlung:', n); if (!t || !t.trim() || t.trim() === n) return; for (const r of L) r.col = [...new Set(r.col.map((c) => (c === n ? t.trim() : c)))]; await put(L); if (grp === n) grp = t.trim(); H.redraw(); }], ['trash', 'Sammlung auflösen', '', async () => { if (!confirm(`Sammlung „${n}“ auflösen? Die Stücke bleiben erhalten.`)) return; for (const r of L) { r.col = r.col.filter((c) => c !== n); if (!r.col.length) delete r.col; } await put(L); grp = null; H.redraw(); }]] : [])]);
  }
  /** after the plain list or the tree was drawn: letters, places that match the search, ticks */
  function after(l, q, keyOf) {
    view = l; if (keyOf) { const m = new Map(l.map((r) => [r.id, r])); box.querySelectorAll('.item[data-rec]').forEach((x) => { const r = m.get(x.dataset.rec); if (r) x.dataset.l = letter(keyOf(r)); }); }
    if (q) { const P = places(all, q).slice(0, 40); if (P.length) { const h = document.createElement('p'); h.className = 'rg-t'; h.textContent = 'Stellen in Stücken'; box.append(h, ...P.map((x) => { const e = place(x); delete e.dataset.l; return e; })); } }
    strip(keyOf);
  }
  // ---------- many pieces at once ----------
  const picked = () => all.filter((r) => sel && sel.has(r.id));
  function ticks() { const root = box.closest('.library'); root.classList.toggle('seling', !!sel); bar.classList.toggle('hidden', !sel); box.querySelectorAll('.item[data-rec]').forEach((x) => { const on = !!sel && sel.has(x.dataset.rec); x.classList.toggle('sel', on); if (sel) x.setAttribute('aria-selected', on); else x.removeAttribute('aria-selected'); }); if (!sel) return; const n = sel.size; bar.classList.toggle('none', !n); $(bar, '[data-n]').textContent = n ? `${n} ausgewählt` : 'Tippe Stücke an'; }
  function start(l = []) { sel = new Set(l.map((r) => r.id)); if (cur !== 'all' && grp == null) { cur = 'all'; H.plain('all'); keep(); } H.redraw(); }
  const stop = () => { sel = null; ticks(); };
  bar.innerHTML = `<b data-n></b><button data-s="all">${ico('check')}<span>Alle</span></button><i></i><button data-s="play">${ico('play')}<span>Öffnen</span></button><button data-s="set">${ico('rows')}<span>Setliste</span></button><button data-s="col">${ico('layers')}<span>Sammlung</span></button><button data-s="edit">${ico('pen')}<span>Angaben</span></button><button data-s="book">${ico('book')}<span>Notenheft</span></button><button data-s="share">${ico('share')}<span>Teilen</span></button><button data-s="del">${ico('trash')}<span>Löschen</span></button><button data-s="x" title="Auswahl beenden">${ico('x')}</button>`;
  box.addEventListener('click', (e) => { if (!sel) return; const x = e.target.closest('.item[data-rec]'); if (!x) return; e.preventDefault(); e.stopPropagation(); const id = x.dataset.rec; if (sel.has(id)) sel.delete(id); else sel.add(id); ticks(); }, true);
  bar.onclick = async (e) => {
    const b = e.target.closest('[data-s]'), a = b && b.dataset.s; if (!a) return; if (a === 'x') { stop(); return; }
    if (a === 'all') { const ids = [...box.querySelectorAll('.item[data-rec]')].map((x) => x.dataset.rec), every = ids.every((i) => sel.has(i)); for (const i of ids) if (every) sel.delete(i); else sel.add(i); ticks(); return; }
    const L = picked(); if (!L.length) { toast('Erst Stücke antippen.', 1500); return; }
    if (a === 'play') { stop(); sets.startItems(count(L.length), L); } else if (a === 'set') sets.addTo(L, b); else if (a === 'col') colMenu(L, b); else if (a === 'edit') batch(L); else if (a === 'share') share(L); else if (a === 'book') H.book(L.map((r) => ({ id: r.id })), 'Notenheft');
    else if (a === 'del') { if (!confirm(`${count(L.length)} aus den Dateien löschen?`)) return; for (const r of L) await store.del('scores', r.id); stop(); H.redraw(); toast(`${count(L.length)} gelöscht.`, 1800); }
  };
  function colMenu(L, b) {
    const add = async (n, on) => { for (const r of L) { const c = new Set(r.col || []); if (on) c.add(n); else c.delete(n); if (c.size) r.col = [...c]; else delete r.col; } await put(L); H.redraw(); toast(on ? `In „${n}“ aufgenommen.` : `Aus „${n}“ genommen.`, 1600); };
    const N = colNames(); pop(b, [...(N.length ? ['Sammlungen', ...N.map((n) => { const on = L.every((r) => (r.col || []).includes(n)); return ['layers', esc(n), '', () => add(n, !on), on]; }), '-'] : []), ['plus', 'Neue Sammlung …', '', () => { const n = prompt('Name der Sammlung:', ''); if (n && n.trim()) add(n.trim().slice(0, 60), true); }]]);
  }
  // the same details for many pieces; what is left empty stays as it is
  function batch(L) {
    const opt = (l) => l.map(([v, t]) => `<option value="${v}">${t}</option>`).join('');
    dialog(`Angaben für ${count(L.length)}`, `<p class="muted small">Was leer bleibt, ändert sich nicht.</p>${[['composer', 'Komponist'], ['arranger', 'Bearbeitung / Satz'], ['lyricist', 'Text'], ['genre', 'Art'], ['publisher', 'Verlag / Ausgabe'], ['tags', 'Stichwörter dazu (mit Komma)']].map(([k, t]) => `<label class="srow">${t} <input data-m="${k}" maxlength="200" list="${/^(composer|arranger)$/.test(k) ? 'rgWho' : ''}"></label>`).join('')}<datalist id="rgWho">${[...new Set(all.flatMap((r) => valuesOf(r, 'composer', shown)))].map((n) => `<option value="${esc(n)}">`).join('')}</datalist><div class="rg-2"><label class="srow">Ordner <select data-o="folder"><option value="-">nicht ändern</option>${H.folders()}</select></label><label class="srow">Bewertung <select data-o="stars">${opt([['-', 'nicht ändern'], ['', 'keine'], ...[1, 2, 3, 4, 5].map((n) => [n, '★'.repeat(n)])])}</select></label><label class="srow">Schwierigkeit <select data-o="lvl">${opt([['-', 'nicht ändern'], ['', 'keine Angabe'], ...[1, 2, 3, 4, 5].map((n) => [n, LVL[n]])])}</select></label><label class="srow">Favorit <select data-o="fav">${opt([['-', 'nicht ändern'], ['1', 'ja'], ['', 'nein']])}</select></label></div>`, async (d) => {
      const M = [...d.querySelectorAll('[data-m]')].map((i) => [i.dataset.m, i.value.trim()]).filter((x) => x[1]), O = [...d.querySelectorAll('[data-o]')].map((i) => [i.dataset.o, i.value]).filter((x) => x[1] !== '-');
      for (const r of L) {
        if (M.length) { if (H.stale(r)) await H.metaRead(r); const own = r.meta.own || {}; for (const [k, v] of M) own[k] = k === 'tags' ? [...new Set([...valuesOf(r, 'tags', shown), ...v.split(/[,;]/).map((x) => x.trim()).filter(Boolean)])].join(', ') : v; r.meta.own = own; }
        for (const [k, v] of O) if (k === 'folder') r.folder = v; else if (k === 'fav') r.fav = !!v; else if (v) r[k] = +v; else delete r[k];
      }
      await put(L); H.redraw(); toast(`${count(L.length)} geändert.`, 1600);
    });
  }
  async function share(L) {
    L = (await Promise.all(L.map((r) => store.full(r)))).filter(Boolean);
    const used = new Set(), files = L.map((r) => { let n = r.file || r.name; for (let i = 2; used.has(n); i++) n = (r.file || r.name).replace(/(\.[^.]*)?$/, ` (${i})$1`); used.add(n); return new File([r.data], n, { type: r.mime || 'application/octet-stream' }); });
    if (navigator.canShare && navigator.canShare({ files })) { try { await navigator.share({ files }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    if (files.length === 1) { H.download(files[0], files[0].name); return; }
    H.download(await H.zip(L.map((r, i) => ({ name: files[i].name, data: new Uint8Array(r.data) }))), 'Cantoro-Noten.zip'); toast('Als ZIP gespeichert.', 1800);
  }
  /** fields in the dialog of one piece */
  const fields = (r) => `<div class="rg-2"><label class="srow">Bewertung <select id="pdStars">${[['', 'keine'], ...[1, 2, 3, 4, 5].map((n) => [n, '★'.repeat(n)])].map(([v, t]) => `<option value="${v}"${(r.stars || '') === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label><label class="srow">Schwierigkeit <select id="pdLvl">${LVL.map((t, i) => `<option value="${i || ''}"${(r.lvl || 0) === i ? ' selected' : ''}>${t || 'keine Angabe'}</option>`).join('')}</select></label></div><label class="srow">Sammlungen <input id="pdCol" list="pdCols" maxlength="300" placeholder="mit Komma getrennt, z. B. Kirchenchor" value="${esc((r.col || []).join(', '))}"><datalist id="pdCols">${colNames().map((n) => `<option value="${esc(n)}">`).join('')}</datalist></label>`;
  const readFields = (d, r) => { const s = +$(d, '#pdStars').value, l = +$(d, '#pdLvl').value, c = [...new Set($(d, '#pdCol').value.split(',').map((x) => x.trim()).filter(Boolean))]; if (s) r.stars = s; else delete r.stars; if (l) r.lvl = l; else delete r.lvl; if (c.length) r.col = c; else delete r.col; };
  const about = (r) => [r.stars && '★'.repeat(r.stars), r.lvl && LVL[r.lvl], ...(r.col || [])].filter(Boolean);
  return { go, cur: () => (REGS.find((x) => x[0] === cur) || REGS[0]).slice(1), regs: () => REGS.filter((x) => S.on.includes(x[0])), filter, draw, after, ticks, start, stop, fields, readFields, about, colMenu, share, selecting: () => !!sel, reg: () => cur, words: (r) => [...(r.col || []), r.lvl && LVL[r.lvl]].filter(Boolean).join(' ') };
}
