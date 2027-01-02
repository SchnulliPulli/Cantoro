// Set lists: pieces of the files (notes, PDFs, pictures) in the order of a concert, a service or a rehearsal.
// A stack (js/teilen.js) is a temporary list: { id: piece, name: name of the part, st: 1 }.
// Kept as [{ id, name, items: [{ id: piece, name, note } | { brk: text }] }] in localStorage (part of every backup and of the sync).
import { mappen, stackOf } from './mappe.js';
import { range, clock, minutes, head, text as planText, tidy } from './probenplan.js'; // a rehearsal plan is a list with pr: 1
const KEY = 'cantoro-setlists';
export const lists = () => { try { const l = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
export const saveLists = (l) => { localStorage.setItem(KEY, JSON.stringify(l)); try { window.dispatchEvent(new CustomEvent('cantoro-data', { detail: { store: 'setlists' } })); } catch (e) { /* tests */ } };

export function setupSetlists({ box, pill, recs, open, pop, dialog, toast, esc, ico, line, ended = () => {}, book = null, send = null, log = () => {}, kind = () => 'score', practise = null }) {
  let cur = null, R = new Map(); // the list that is open for editing · pieces by id
  let run = null; // { id, i } the list that is being played
  let tmp = null; // pieces one after the other without a list of their own
  const get = (id) => (id === 'tmp' ? tmp : lists().find((x) => x.id === id)), put = (s) => s.id !== 'tmp' && saveLists(lists().map((x) => (x.id === s.id ? s : x)));
  const songs = (s) => s.items.filter((x) => !x.brk).length, title = (x) => ((x.mk || x.st) && x.name) || (R.get(x.id) || {}).name || x.name;
  const secs = (x) => { const r = R.get(x.id), v = (r && r.view) || {}; return x.brk || x.mk || !r ? 0 : v.dur || (r.meta && r.meta.f && r.meta.f.sec) || 0; }, length = (s) => { const t = s.items.reduce((a, x) => a + secs(x), 0), open = s.items.filter((x) => !x.brk && !secs(x)).length; return t ? `${open ? 'mindestens' : 'etwa'} ${Math.max(1, Math.round(t / 60))} Min.` : ''; };
  const plain = (s) => { if (s.pr) return planText(s, title); let n = 0; return s.name + '\n\n' + s.items.map((x) => (x.brk ? `– ${x.brk} –` : `${++n}. ${title(x)}${x.note ? ' (' + x.note + ')' : ''}`)).join('\n'); };
  const count = (n) => `${n} ${n === 1 ? 'Stück' : 'Stücke'}`;
  async function draw() {
    R = new Map((await recs()).map((r) => [r.id, r])); const L = lists(), s = cur && L.find((x) => x.id === cur);
    if (!s) {
      cur = null; box.innerHTML = `<div class="sl-top"><button class="btn primary" data-a="new">${ico('plus')} Neue Setliste</button><button class="btn" data-a="plan" title="Stücke, Takte und Uhrzeiten für die nächste Probe">${ico('clock')} Neuer Probenplan</button></div>` + (L.length ? '<div class="lib-list">' + L.map((x) => `<div class="item" data-id="${x.id}"><span class="ic">${ico(x.pr ? 'clock' : 'rows')}</span><div class="tx"><div class="t1">${esc(x.name)}</div><div class="t2">${x.pr ? 'Probenplan · ' + (head(x) ? esc(head(x)) + ' · ' : '') : ''}${count(songs(x))}${x.items.length ? ' · ' + esc(x.items.filter((q) => !q.brk).slice(0, 4).map(title).join(', ')) : ''}</div></div>${songs(x) ? `<button class="go-on" data-a="go">${ico('play')} Start</button>` : ''}<button class="act" data-a="more" title="Umbenennen, Kopieren, Löschen">⋯</button></div>`).join('') + '</div>' : `<div class="empt"><span>${ico('rows')}</span><b>Noch keine Setliste</b><p>Die Reihenfolge für Konzert, Gottesdienst oder Probe. Beim Spielen geht es am Ende eines Stücks gleich mit dem nächsten weiter.</p></div>`);
      return;
    }
    let n = 0; const C = s.pr ? clock(s) : null, sub = (x) => (s.pr ? [range(x), x.min && x.min + ' Min.'].filter(Boolean).join(' · ') : '');
    box.innerHTML = `<div class="sl-top"><button class="btn" data-a="all">${ico('left')} Alle</button><b class="sl-name">${esc(s.name)}<small>${esc((s.pr ? [head(s), minutes(s) ? `${minutes(s)} Min.` : '', C.end && `bis ${C.end}`] : [count(songs(s)), length(s)]).filter(Boolean).join(' · '))}</small></b><button class="btn" data-a="add">${ico('plus')} Stücke</button><button class="btn" data-a="brk">${s.pr ? `${ico('plus')} Punkt` : `${ico('hourglass')} Pause`}</button>${s.pr ? `<button class="btn" data-a="when">${ico('clock')} Wann, wo</button>` : ''}${songs(s) ? `<button class="btn primary" data-a="go">${ico('play')} Start</button>${s.pr ? `<button class="btn" data-a="text">${ico('share')} Teilen</button>` : ''}<button class="btn" data-a="more" title="Sortieren, Mischen, als Text teilen">⋯</button>` : ''}</div>` +
      (s.items.length ? '<div class="sl-list">' + s.items.map((x, i) => `<div class="sl-i${x.brk ? ' brk' : ''}${!x.brk && !R.has(x.id) ? ' gone' : ''}" data-i="${i}"><span class="sl-g" title="Ziehen zum Verschieben">⠿</span><span class="sl-n${s.pr ? ' t' : ''}">${s.pr ? C.at[i] : x.brk ? '' : ++n}</span><button class="sl-t" data-a="open"><b>${esc(x.brk || title(x))}</b><small>${esc(x.brk ? sub(x) : !R.has(x.id) ? 'nicht mehr in den Dateien' : s.pr ? [sub(x), x.note && '✎ ' + x.note].filter(Boolean).join(' · ') || 'Antippen: Takte und Dauer' : [x.note && '✎ ' + x.note, ...line(R.get(x.id))].filter(Boolean).join(' · '))}</small></button><button class="act" data-a="item" title="Notiz, Verschieben, Entfernen">⋯</button></div>`).join('') + '</div>' : '<p class="muted small">Noch leer. Über „Stücke“ wählst du aus deinen Dateien.</p>');
  }
  const newList = (items = []) => dialog('Neue Setliste', '<label class="srow">Name <input maxlength="80" placeholder="z. B. Weihnachtskonzert"></label>', (d) => { const n = d.querySelector('input').value.trim(); if (!n) return false; const s = { id: 'l' + Date.now().toString(36), name: n, items }; saveLists([...lists(), s]); if (items.length) toast(`In „${n}“ aufgenommen.`, 1800); else cur = s.id; draw(); }), $name = (d, n) => { d.querySelector('input').value = n; };
  const nextDay = () => { const d = new Date(Date.now() + 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const whenRows = (s) => `<label class="srow">Tag <input type="date" data-w="d" value="${esc(s.d || '')}"></label><label class="srow">Beginn <input type="time" data-w="at" value="${esc(s.at || '')}"></label><label class="srow">Ort <input maxlength="80" data-w="ort" value="${esc(s.ort || '')}" placeholder="z. B. Gemeindehaus"></label>`, whenOf = (d) => Object.fromEntries([...d.querySelectorAll('[data-w]')].map((x) => [x.dataset.w, x.value.trim()]));
  const newPlan = () => dialog('Neuer Probenplan', `<label class="srow">Name <input maxlength="80" data-n value="Probe"></label>${whenRows({ d: nextDay(), at: '19:30' })}`, (d) => { const n = d.querySelector('[data-n]').value.trim() || 'Probe', s = { id: 'l' + Date.now().toString(36), name: n, pr: 1, ...whenOf(d), items: [{ brk: 'Einsingen', min: 10 }] }; saveLists([...lists(), s]); cur = s.id; draw(); });
  const planWhen = (s) => dialog('Wann und wo', whenRows(s), (d) => { put({ ...s, ...whenOf(d) }); draw(); });
  /** bars, minutes and a remark of one line of a rehearsal plan */
  function planItem(s, i) {
    const x = s.items[i], r = R.get(x.id), pdf = !x.brk && r && kind(r) !== 'score', num = (k, v, hint = '') => `<input type="number" inputmode="numeric" min="1" data-p="${k}" value="${esc(v || '')}" placeholder="${hint}" class="n3" aria-label="${{ a: 'Von Takt', b: 'Bis Takt', pg: 'Seite', min: 'Minuten' }[k]}">`;
    dialog(esc(x.brk || title(x)), `${x.brk ? `<label class="srow">Text <input maxlength="80" data-p="brk" value="${esc(x.brk)}"></label>` : `<div class="srow">Takte <span class="row-inline">${num('a', x.a, 'von')} – ${num('b', x.b, 'bis')}</span></div>${pdf ? `<label class="srow">Seite im PDF ${num('pg', x.pg)}</label>` : ''}`}<label class="srow">Minuten ${num('min', x.min)}</label><label class="srow">Notiz <input maxlength="200" data-p="note" value="${esc(x.note || '')}" placeholder="z. B. nur Männer, auswendig"></label>`, (d) => {
      const v = Object.fromEntries([...d.querySelectorAll('[data-p]')].map((q) => [q.dataset.p, q.value.trim()])), n = { ...x, ...tidy(v), note: v.note }; if (x.brk) n.brk = v.brk || x.brk; for (const k of ['a', 'b', 'pg', 'min', 'note']) if (!n[k]) delete n[k]; s.items[i] = n; put(s); draw();
    });
  }
  const rename = (s) => dialog('Setliste umbenennen', `<label class="srow">Name <input maxlength="80" value="${esc(s.name)}"></label>`, (d) => { const n = d.querySelector('input').value.trim(); if (!n) return false; put({ ...s, name: n }); draw(); });
  function pickSongs(s) {
    const all = [...R.values()].sort((a, b) => a.name.localeCompare(b.name, 'de')), on = [];
    if (!all.length) { toast('Noch keine Stücke in den Dateien.'); return; }
    const d = dialog('Stücke aufnehmen', `<input type="search" placeholder="Suchen …" aria-label="Suchen"><div class="sl-pick">${all.map((r) => `<label class="sw" data-t="${esc((r.name + ' ' + line(r).join(' ')).toLowerCase())}"><input type="checkbox" value="${esc(r.id)}"> <span>${esc(r.name)}<small>${esc(line(r).join(' · '))}</small></span></label>`).join('')}</div>`, () => { const q = get(s.id); if (!on.length || !q) return; q.items.push(...on.map((id) => ({ id, name: R.get(id).name }))); put(q); draw(); });
    d.querySelector('[data-ok]').textContent = 'Aufnehmen';
    d.querySelector('[type=search]').oninput = (e) => { const w = e.target.value.toLowerCase().split(/\s+/).filter(Boolean); d.querySelectorAll('.sl-pick label').forEach((l) => l.classList.toggle('hidden', !w.every((x) => l.dataset.t.includes(x)))); };
    d.querySelector('.sl-pick').onchange = (e) => { const id = e.target.value, k = on.indexOf(id); if (e.target.checked) on.push(id); else if (k >= 0) on.splice(k, 1); d.querySelector('[data-ok]').textContent = on.length ? `${on.length} aufnehmen` : 'Aufnehmen'; }; // in the order they were ticked
  }
  // within the parts between the breaks
  function arrange(s, by) { const out = []; let part = []; const flush = () => { if (by) part.sort(by); else for (let i = part.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [part[i], part[j]] = [part[j], part[i]]; } out.push(...part); part = []; }; for (const x of s.items) if (x.brk) { flush(); out.push(x); } else part.push(x); flush(); if (run && run.id === s.id) run.i = out.indexOf(s.items[run.i]); s.items = out; put(s); draw(); }
  async function sendText(s) { const t = plain(s); if (navigator.share) { try { await navigator.share({ title: s.name, text: t }); return; } catch (e) { if (e.name === 'AbortError') return; } } try { await navigator.clipboard.writeText(t); toast('Als Text kopiert.', 1600); } catch (e) { prompt(s.pr ? 'Probenplan:' : 'Setliste:', t.replace(/\n+/g, ' | ')); } }
  const move = (s, i, j) => { if (j < 0 || j >= s.items.length) return; s.items.splice(j, 0, s.items.splice(i, 1)[0]); if (run && run.id === s.id) run.i = run.i === i ? j : run.i + (i < run.i && j >= run.i ? -1 : i > run.i && j <= run.i ? 1 : 0); put(s); draw(); };
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]'), a = b && b.dataset.a, it = e.target.closest('.item[data-id]'), s = get(cur || (it && it.dataset.id)), row = e.target.closest('.sl-i');
    if (a === 'new') newList(); else if (a === 'plan') newPlan(); else if (a === 'when') planWhen(s); else if (a === 'all') { cur = null; draw(); } else if (a === 'go') start(s.id); else if (a === 'add') pickSongs(s); else if (a === 'text') pop(b, [['text', 'Als Text (WhatsApp, E-Mail …)', '', () => sendText(s)], ...(send ? [['share', 'Mit Noten an Cantoro-Nutzer …', '', () => send(s)]] : [])]);
    else if (a === 'brk') { const t = prompt(s.pr ? 'Was steht an? (Pause, Ansagen …)' : 'Text für die Pause:', 'Pause'); if (t && t.trim()) { s.items.push({ brk: t.trim().slice(0, 80), ...(s.pr ? { min: 10 } : {}) }); put(s); draw(); } }
    else if (a === 'more') pop(b, [...(cur && songs(s) > 1 ? [['down', 'Sortieren A–Z', '', () => arrange(s, (x, y) => title(x).localeCompare(title(y), 'de', { numeric: true }))], ['repeat', 'Mischen', '', () => arrange(s)], '-'] : []), ...(songs(s) ? [...(send ? [['share', 'Mit Noten senden …', '', () => send(s)]] : []), ['text', s.pr ? 'Plan als Text teilen' : 'Als Text teilen', '', () => sendText(s)], ...(book ? [['book', 'Als Notenheft (PDF) …', '', () => book(s.items.filter((x) => !x.brk).map((x) => ({ id: x.id, mk: x.mk, note: x.note })), s.name)]] : [])] : []), ['pen', 'Umbenennen …', '', () => rename(s)], ['copy', 'Kopieren', '', () => { saveLists([...lists(), { ...s, id: 'l' + Date.now().toString(36), name: s.name + ' (Kopie)', items: s.items.map((x) => ({ ...x })) }]); draw(); }], ['trash', 'Löschen', '', () => { if (confirm(`${s.pr ? 'Probenplan' : 'Setliste'} „${s.name}“ löschen? Die Stücke bleiben erhalten.`)) { saveLists(lists().filter((x) => x.id !== s.id)); if (run && run.id === s.id) end(); draw(); } }]]);
    else if (row && a) {
      const i = +row.dataset.i, x = s.items[i]; if (a === 'open') { if (s.pr) planItem(s, i); else if (!x.brk && R.has(x.id)) start(s.id, i); return; }
      pop(b, [...(s.pr ? [['clock', 'Takte und Dauer …', '', () => planItem(s, i)], ...(!x.brk && R.has(x.id) ? [['play', 'In Noten öffnen', '', () => start(s.id, i)], ...(practise && x.a ? [['headphones', `${esc(range({ a: x.a, b: x.b }))} üben`, '', () => practise(x)]] : [])] : [])] : [['pen', x.brk ? 'Text ändern …' : 'Notiz …', '', () => { const t = prompt(x.brk ? 'Text für die Pause:' : 'Notiz zu diesem Stück (z. B. „nur Strophe 1+3“):', x.brk || x.note || ''); if (t == null) return; if (x.brk) x.brk = t.trim() || x.brk; else if (t.trim()) x.note = t.trim().slice(0, 200); else delete x.note; put(s); draw(); }]]), ['up', 'Nach oben', '', () => move(s, i, i - 1)], ['down', 'Nach unten', '', () => move(s, i, i + 1)], ['trash', 'Aus der Liste nehmen', '', () => { s.items.splice(i, 1); if (run && run.id === s.id && i < run.i) run.i--; put(s); draw(); }]]);
    } else if (it) { cur = it.dataset.id; draw(); }
  });
  // moving a row by its handle
  box.addEventListener('pointerdown', (e) => {
    const g = e.target.closest('.sl-g'); if (!g) return; e.preventDefault(); const row = g.closest('.sl-i'), L = row.parentElement, from = +row.dataset.i; row.classList.add('drag'); try { g.setPointerCapture(e.pointerId); } catch (err) { /* gone */ }
    const mv = (ev) => { const o = [...L.children].find((x) => x !== row && ev.clientY > x.getBoundingClientRect().top && ev.clientY < x.getBoundingClientRect().bottom); if (o) { const r = o.getBoundingClientRect(); if (ev.clientY < r.top + r.height / 2) { if (o.previousSibling !== row) o.before(row); } else if (o.nextSibling !== row) o.after(row); } };
    const up = () => { g.removeEventListener('pointermove', mv); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up); const to = [...L.children].indexOf(row), s = get(cur); if (s && to !== from) move(s, from, to); else row.classList.remove('drag'); };
    g.addEventListener('pointermove', mv); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
  });
  // ---------- playing ----------
  const at = () => { const s = run && get(run.id); return s && s.items[run.i] ? s : null; };
  function show() {
    const s = at(); pill.classList.toggle('hidden', !s); if (!s) return; const n = s.items.slice(0, run.i + 1).filter((x) => !x.brk).length;
    pill.innerHTML = `<button data-s="-1" title="Voriges Stück" aria-label="Voriges Stück">${ico('prev')}</button><button data-s="0" title="Setliste">${n}/${songs(s)}</button><button data-s="1" title="Nächstes Stück" aria-label="Nächstes Stück">${ico('next')}</button>`;
  }
  async function start(id, i = 0) { R = new Map((await recs()).map((r) => [r.id, r])); const s = get(id), k = s.items.findIndex((x, j) => j >= i && !x.brk && R.has(x.id)); if (k < 0) { toast('In dieser Setliste ist kein Stück, das noch da ist.'); return; } run = { id, i: k }; await go(); }
  async function go(brk = '', stay = false) { const s = at(); if (!s) { end(); return; } const x = s.items[run.i]; show(); log({ id: s.id, name: s.name, i: run.i, song: title(x), n: s.items.slice(0, run.i + 1).filter((q) => !q.brk).length, of: songs(s), ...(s.id === 'tmp' ? { items: s.items } : {}) }); await open(x.id, stay ? { ...x, stay } : x); show(); toast([brk, title(x), s.pr && range(x), x.note].filter(Boolean).join(' · '), x.note || brk || (s.pr && range(x)) ? 4500 : 1800); }
  /** goes on where a list was left; false when it is gone */
  async function resume(h, first = false) {
    if (at() && run.id === h.id && !first && (h.id !== 'tmp' || tmp.name === h.name)) { await go('', true); return true; } if (h.id === 'tmp') tmp = { id: 'tmp', name: h.name, items: h.items || [] }; const s = get(h.id); if (!s || !songs(s)) return false;
    if (first) { await start(h.id); return true; } R = new Map((await recs()).map((r) => [r.id, r])); let i = Math.min(h.i || 0, s.items.length - 1); if ((s.items[i].mk || s.items[i].st ? s.items[i].name : (R.get(s.items[i].id) || {}).name) !== h.song) { const k = s.items.findIndex((x) => !x.brk && title(x) === h.song); if (k >= 0) i = k; }
    if (s.items[i].brk || !R.has(s.items[i].id)) { await start(h.id, i); return true; } run = { id: h.id, i }; await go('', true); return true;
  }
  const edit = (id) => { cur = id; return draw(); };
  let busy = false;
  async function step(d) {
    const s = at(); if (!s || busy) return false; let j = run.i + d, brk = ''; for (; j >= 0 && j < s.items.length; j += d) { const x = s.items[j]; if (x.brk) brk = x.brk; else if (R.has(x.id)) break; }
    if (j < 0 || j >= s.items.length) { toast(d > 0 ? 'Ende der Setliste' : 'Das ist das erste Stück.', 1600); return true; }
    run.i = j; busy = true; try { await go(d > 0 ? brk : ''); } finally { busy = false; } return true;
  }
  function end() { run = null; show(); ended(); }
  pill.addEventListener('click', (e) => {
    const b = e.target.closest('[data-s]'); if (!b) return; const d = +b.dataset.s; if (d) step(d); else list(b);
  });
  const list = (b) => {
    const s = at(); if (!s) return; let n = 0;
    pop(b, [esc(s.name), ...s.items.map((x, i) => (x.brk ? esc(x.brk) : ['music', `${++n}. ${esc(title(x))}`, esc([s.pr && range(x), x.note].filter(Boolean).join(' · ')), () => { if (R.has(x.id)) { run.i = i; go(); } }, i === run.i])), '-', ['x', 'Setliste beenden', '', end]]);
  };
  // a stack goes into a list with all its parts
  const items = async (l) => { const M = mappen(await recs()); return l.flatMap((q) => { const S = q.mk ? [] : stackOf(M.of(q.id)[0], M); return S.length && S[0].id === q.id ? S.map((x) => ({ id: x.id, name: x.nm || x.name, st: 1 })) : [{ id: q.id, name: q.name, ...(q.mk ? { mk: q.mk } : {}) }]; }); };
  /** the stack a piece lies in becomes the list that runs, the piece itself is opened by the caller. false = it is no part of a stack */
  async function adopt(r, quiet = false) {
    if (!r || !r.teil || (at() && piece() === r.id)) return false; const l = await recs(), M = mappen(l), S = stackOf(M.of(r.id).find((x) => x.id === r.id), M); if (!S.length) { if (stacked()) end(); return false; }
    R = new Map(l.map((x) => [x.id, x])); const i = S.findIndex((x) => x.id === r.id), name = M.of(r.id)[0].name; tmp = { id: 'tmp', name, items: S.map((x) => ({ id: x.id, name: x.tn || x.nm || x.name, st: 1 })) }; run = { id: 'tmp', i }; show();
    if (!quiet) log({ id: 'tmp', name, i, song: title(tmp.items[i]), n: i + 1, of: S.length, items: tmp.items }); return true;
  }
  const piece = () => { const s = at(); return s ? s.items[run.i].id : null; }, stacked = () => { const s = at(); return !!s && !!s.items[run.i].st && s.id === 'tmp'; };
  // from the menu of a piece
  const addTo = async (r, btn) => { const L = lists(), it = await items([].concat(r)); if (!L.length) { newList(it); return; } pop(btn, ['In Setliste aufnehmen', ...L.map((s) => ['rows', esc(s.name), '', () => { s.items.push(...it.map((q) => ({ ...q }))); put(s); toast(`In „${esc(s.name)}“ aufgenommen.`, 1800); draw(); }]), '-', ['plus', 'Neue Setliste …', '', () => newList(it)]]); };
  const newFrom = async (l, n) => $name(newList(await items(l)), n), startItems = async (n, l) => { tmp = { id: 'tmp', name: n, items: await items(l) }; return start('tmp'); };
  const next = () => { const s = at(); if (!s) return null; const x = s.items.slice(run.i + 1).find((q) => !q.brk && R.has(q.id)); return x ? title(x) : ''; };
  const menu = (b) => { if (at()) { show(); list(b); return; } const L = lists(); if (!L.length) { toast('Noch keine Setliste. Du legst sie in den Dateien unter „Setlisten“ an.', 2600); return; } pop(b, ['Setliste starten', ...L.map((s) => ['rows', esc(s.name), count(songs(s)), () => start(s.id)])]); };
  // the pieces before and after the one on the stand
  const near = () => { const s = at(); if (!s) return []; const f = (l) => (l.find((q) => !q.brk && R.has(q.id)) || {}).id; return [f(s.items.slice(run.i + 1)), f(s.items.slice(0, run.i).reverse())].filter((x, i, a) => x && a.indexOf(x) === i); };
  return { adopt, stacked, resume, edit, near, next, menu, draw, lists, newFrom, startItems, step, end, addTo, start, running: () => !!at(), pos: () => { const s = at(); return s ? { name: s.name, song: title(s.items[run.i]), n: s.items.slice(0, run.i + 1).filter((x) => !x.brk).length, of: songs(s) } : null; }, piece };
}
