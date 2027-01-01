// The folder of one piece ("Mappe"): the PDF, the notes read from it, pictures, a text … lie together and count as one piece.
// Every file stays a record of its own (own drawings, own pages). r.mp = id of the record that stands in front; that one has none.
import { insOf, setIns } from './sammlung.js';

/** { list: the records in front, in the given order, of(id) → all records of the folder that id lies in, the one in front first } */
export function mappen(recs) {
  const by = new Map(recs.map((r) => [r.id, r])), G = new Map();
  const key = (r) => { let k = r.id, m = r.mp; for (let n = 0; m && m !== r.id && n < 8; n++) { k = m; m = (by.get(m) || {}).mp; } return k; };
  for (const r of recs) { const k = key(r); if (!G.has(k)) G.set(k, []); G.get(k).push(r); }
  const at = new Map(), list = []; for (const [k, l] of G) { l.sort((a, b) => (b.id === k) - (a.id === k) || (a.teil || 1e6) - (b.teil || 1e6) || (a.added || 0) - (b.added || 0)); for (const r of l) at.set(r.id, l); } // the front one is gone: the oldest takes its place
  for (const r of recs) if (at.get(r.id)[0] === r) list.push(r); return { list, of: (id) => at.get(id) || [] };
}
/** puts them together; front = the record in front. Returns the changed records */
export function bundle(front, others, M = null) {
  const L = [front, ...others].flatMap((r) => (M && M.of(r.id).length ? M.of(r.id) : [r])), out = []; if (front.mp) { delete front.mp; out.push(front); }
  for (const r of new Set(L)) { if (r === front) continue; let c = r.mp !== front.id; r.mp = front.id; if (setIns(r, insOf(front))) c = true; if (c && !out.includes(r)) out.push(r); } return out;
}
/** another one in front: it takes over what counts for the piece as a whole */
export function toFront(r, M) {
  const L = M.of(r.id), old = L[0]; if (old === r) return []; const out = bundle(r, L.filter((x) => x !== r));
  r.name = old.name; r.fav = old.fav; if (old.teil && old.nm) old.name = old.nm; // a part of a stack has a name of its own (js/teilen.js)
  for (const k of ['stars', 'lvl']) if (old[k] != null) r[k] = old[k]; setIns(r, insOf(old)); if (old.meta && old.meta.own) r.meta = { ...(r.meta || {}), own: { ...old.meta.own, ...((r.meta || {}).own || {}) } };
  return [...new Set([r, ...out])];
}
/** out of the folder; when the front one leaves, the next one takes its place */
export function apart(r, M) {
  const L = M.of(r.id); if (L.length < 2) return []; const own = () => { if (!r.teil) return; if (r.nm) r.name = r.nm; delete r.teil; delete r.tn; delete r.nm; }; // a part of a stack (js/teilen.js)
  if (L[0] !== r) { delete r.mp; own(); return [r]; } const out = toFront(L[1], M); delete r.mp; own(); return [...new Set([...out, r])];
}

/** the parts of the stack a piece lies in, in order; [] = it is no part of one. r.teil = number, r.tn = name in the stack, r.nm = name on its own */
export function stackOf(r, M) { if (!r || !r.teil) return []; const l = M.of(r.id).filter((x) => x.teil && !x.leer).sort((a, b) => a.teil - b.teil); return l.length > 1 ? l : []; }
/** pieces that follow each other become one stack; the first one stands in front and carries the name of the whole. Returns the changed records */
export function stack(L, name, M) { const own = L.map((r) => (r.teil && r.nm) || r.name); const out = bundle(L[0], L.slice(1), M); L.forEach((r, i) => { r.nm = own[i]; r.tn = own[i]; r.teil = i + 1; r.name = i ? own[i] : name; }); return [...new Set([...L, ...out])]; }

const ORDER = { pdf: 0, img: 1, score: 2, text: 3 };
const plain = (n) => String(n || '').toLowerCase().replace(/\.[a-z0-9]{2,8}$/, '').replace(/\((kopie|copy|pdf|notensatz|xml|\d+)\)/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/[^\p{L}\p{N}]+/gu, '');
/** pieces with the same title but different kinds of files that do not lie together yet: [[front, …others]] */
export function sameTitle(recs, kind) {
  const M = mappen(recs), T = new Map(); for (const r of M.list) { if (r.leer) continue; const k = plain(r.name); if (k.length > 2) T.set(k, [...(T.get(k) || []), r]); }
  return [...T.values()].filter((l) => l.length > 1 && l.length < 9 && new Set(l.flatMap((r) => M.of(r.id).map(kind))).size > 1).map((l) => l.sort((a, b) => ORDER[kind(a)] - ORDER[kind(b)] || (a.added || 0) - (b.added || 0)));
}

/** H: { store, dialog, toast, esc, ico, pop, kind(r), badge(r), redraw(), choose(notId, ok), rec(file) → record or error, open(r), use(r, 'score' | 'edit' | 'keys'), reco(r), save(r), gone(id) } */
export function setupMappe(H) {
  const { store, dialog, toast, esc, ico, kind } = H, put = async (l) => { for (const r of l) await store.put('scores', r); }, now = async () => mappen(await store.list());
  const what = (r) => { const k = kind(r), e = (String(r.file || '').split('.').pop() || '').toLowerCase(); return k === 'pdf' ? (/^x/.test(r.id) ? 'PDF, aus den Noten gemacht' : 'PDF') : k === 'img' ? 'Bild' : k === 'text' ? 'Text mit Akkorden' : r.scan || r.src ? 'Erkannte Noten' : { mid: 'MIDI', midi: 'MIDI', capx: 'Noten (capella)', mscz: 'Noten (MuseScore)', mscx: 'Noten (MuseScore)' }[e] || 'Noten (MusicXML)'; };
  async function join(id, more) { const M = await now(), f = M.of(id)[0], l = more.map((i) => M.of(i)[0]).filter((r) => r && r !== f); if (!f || !l.length) return 0; await put(bundle(f, l, M)); H.redraw(); return l.length; }
  /** the window of one piece with all its files */
  async function show(id) {
    let M = await now(), L = M.of(id); if (!L.length) return;
    const d = dialog('', `<p class="muted small mp-say"></p><div class="mp-l"></div><div class="mp-b"><button type="button" class="btn" data-m="file">${ico('plus')} Datei vom Gerät</button><button type="button" class="btn" data-m="lib">${ico('folder')} Stück aus den Dateien</button><button type="button" class="btn" data-m="omr">${ico('omr')} Noten erkennen</button></div>`, () => {});
    d.classList.add('mp-dlg'); d.querySelector('[data-x]').remove(); d.querySelector('[data-ok]').textContent = 'Fertig'; const box = d.querySelector('.mp-l'), sheet = () => L.find((r) => /^(pdf|img)$/.test(kind(r)) && !r.leer);
    const draw = async (keep = L[0] && L[0].id) => {
      M = await now(); L = M.of(keep); if (!L.length) { d.remove(); return; } d.querySelector('h3').textContent = L[0].name; d.querySelector('.mp-say').textContent = L.length > 1 ? L.filter((r) => r.teil).length > 1 ? 'Ein Stapel: Die Teile folgen aufeinander wie in einer Setliste. Mit den Pfeilen am Blatt geht es zum nächsten Teil.' : `${L.length} Dateien gehören zu diesem Stück. „Noten“ öffnet die vorderste, „Üben“ und „Editor“ nehmen die erkannten oder gesetzten Noten.` : 'Lege hier alles zusammen, was zu diesem Stück gehört: PDF, erkannte Noten, Bilder, Text. In den Dateien bleibt es ein Eintrag.';
      box.innerHTML = L.map((r, i) => `<div class="mp-r" data-id="${esc(r.id)}" role="button" tabindex="0">${H.badge(r)}<span><b>${esc(r.teil ? `${r.teil}. ${r.tn || r.name}` : what(r))}</b><small>${r.teil ? esc(what(r)) + ' · ' : ''}${i ? '' : L.length > 1 ? 'steht vorn · ' : ''}${esc(r.file || r.name)}</small></span><button type="button" class="act" data-m="more" aria-label="Mehr">⋯</button></div>`).join('');
      d.querySelector('[data-m=omr]').classList.toggle('hidden', !sheet() || L.some((r) => kind(r) === 'score'));
    };
    const go = (f) => { d.remove(); f(); };
    d.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('.mp-r')) e.target.click(); if (e.key === 'Escape') d.remove(); });
    d.addEventListener('click', async (e) => {
      const row = e.target.closest('.mp-r'), r = row && L.find((x) => x.id === row.dataset.id), m = (e.target.closest('[data-m]') || { dataset: {} }).dataset.m;
      if (m === 'more') {
        const sc = kind(r) === 'score', b = e.target.closest('[data-m]');
        H.pop(b, [['sheet', 'Noten anzeigen', '', () => go(() => H.open(r))], ...(sc ? [['play', 'Üben', '', () => go(() => H.use(r, 'score'))], ['pen', 'Im Editor öffnen', '', () => go(() => H.use(r, 'edit'))]] : [['omr', 'Noten erkennen …', '', () => go(() => H.reco(r))]]), '-',
          ...(L.length > 1 && r !== L[0] ? [['up', 'Nach vorn stellen', '', async () => { await put(toFront(r, M)); H.redraw(); await draw(r.id); }]] : []), ...(L.length > 1 ? [['x', 'Aus der Mappe nehmen', '', async () => { const other = L.find((x) => x !== r); await put(apart(r, M)); H.redraw(); toast(`„${r.name}“ steht wieder allein.`, 2200); await draw(other.id); }]] : []),
          ['download', 'Originaldatei speichern', '', () => H.save(r)], ['trash', 'Diese Datei löschen', '', async () => { if (!confirm(`${what(r)} „${r.file || r.name}“ löschen?${L.length > 1 ? ' Die anderen Dateien bleiben.' : ''}`)) return; const other = L.find((x) => x !== r); if (other) await put(apart(r, M)); await store.del('scores', r.id); H.redraw(); if (other) await draw(other.id); else d.remove(); }]]);
      } else if (r) go(() => H.open(r));
      else if (m === 'omr') go(() => H.reco(sheet()));
      else if (m === 'lib') H.choose(L[0].id, async (recs) => { const n = await join(L[0].id, recs.map((x) => x.id)); if (n) toast(`${n === 1 ? 'Ein Stück' : n + ' Stücke'} dazugelegt.`, 2000); await draw(); }, { title: 'Stück dazulegen', ok: 'Dazulegen', skip: (r) => L.some((x) => x.id === r.id) || M.of(r.id)[0].id !== r.id });
      else if (m === 'file') { const i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.onchange = async () => { let k = 0; for (const f of i.files) try { const n = await H.rec(f, L[0]); await store.put('scores', n); k += await join(L[0].id, [n.id]); } catch (er) { toast(`${f.name}: ${er.message}`, 5000); } if (k) toast(`${k === 1 ? 'Eine Datei' : k + ' Dateien'} dazugelegt.`, 2000); H.redraw(); await draw(); }; i.click(); }
    });
    await draw(L[0].id); if (document.activeElement && d.contains(document.activeElement)) document.activeElement.blur();
  }
  /** several pieces picked in the list */
  async function together(recs) {
    const M = await now(), L = [...new Set(recs.map((r) => M.of(r.id)[0]).filter(Boolean))].sort((a, b) => ORDER[kind(a)] - ORDER[kind(b)]); if (L.length < 2) { toast('Dafür braucht es mindestens zwei Stücke.', 2000); return; }
    recs = [...new Set(recs.map((r) => M.of(r.id)[0]).filter(Boolean))]; const S = recs.flatMap((r) => { const l = stackOf(r, M); return l.length ? l : [r]; }); // in the order they were picked
    const d = dialog('Zu einer Mappe zusammenlegen', `<p class="muted small">Die Dateien bleiben, wie sie sind, zählen aber als ein Stück.</p><label class="sw"><input type="radio" name="mph" value="" checked><span>Dasselbe Stück <small>zum Beispiel PDF und Noten</small></span></label><label class="sw"><input type="radio" name="mph" value="s"><span>Stapel <small>Teile, die aufeinander folgen wie in einer Setliste</small></span></label><div class="mp-st hidden"><label class="srow">Name <input type="text" maxlength="120" value="${esc(recs[0].name)}"></label><ol>${S.map((r) => `<li>${esc(r.teil ? r.nm || r.name : r.name)}</li>`).join('')}</ol></div><p class="muted small mp-v">Welche soll vorn stehen? Sie gibt der Mappe Titel und Sammlungen.</p><div class="mp-p">${L.map((r, i) => `<label class="sw"><input type="radio" name="mpf" value="${esc(r.id)}"${i ? '' : ' checked'}><span>${esc(r.name)} <small>${esc(what(r))}</small></span></label>`).join('')}</div>`, async (x) => {
      if (x.querySelector('[name=mph]:checked').value) { await put(stack(S, x.querySelector('.mp-st input').value.trim() || recs[0].name, M)); H.redraw(); toast('Liegen jetzt als Stapel in den Dateien.', 2200); return; }
      const f = x.querySelector('[name=mpf]:checked').value; await join(f, L.map((r) => r.id).filter((i) => i !== f)); toast('Liegen jetzt zusammen in einer Mappe.', 2200); }); d.querySelector('[data-ok]').textContent = 'Zusammenlegen';
    d.addEventListener('change', (e) => { if (e.target.name !== 'mph') return; const s = !!e.target.value; d.querySelector('.mp-st').classList.toggle('hidden', !s); d.querySelectorAll('.mp-v, .mp-p').forEach((x) => x.classList.toggle('hidden', s)); });
  }
  /** offers to put pieces with the same title together */
  async function same() {
    const all = await store.list(), G = sameTitle(all, kind); if (!G.length) { toast('Keine Stücke mit gleichem Titel und verschiedenen Dateien gefunden.', 3000); return; }
    const d = dialog('Gleiche Titel zusammenlegen', `<p class="muted small">Zum Beispiel ein PDF und die Noten dazu. Jede Zeile wird eine Mappe, gelöscht wird nichts.</p><div class="ft-pick">${G.map((l, i) => `<label class="sw"><input type="checkbox" value="${i}" checked><span>${esc(l[0].name)} <small>${esc([...new Set(l.map(what))].join(' + '))}</small></span></label>`).join('')}</div>`, async (x) => {
      let k = 0; const M = mappen(all); for (const i of x.querySelectorAll('input:checked')) { const l = G[+i.value]; await put(bundle(l[0], l.slice(1), M)); k++; } if (!k) return false; H.redraw(); toast(k === 1 ? 'Eine Mappe angelegt.' : `${k} Mappen angelegt.`, 2200);
    }); d.querySelector('[data-ok]').textContent = 'Zusammenlegen';
  }
  /** the notes to practise with, when `id` is a PDF or a picture; null = there are none */
  async function notes(id) { return (await now()).of(id).find((r) => kind(r) === 'score' && !r.leer) || null; }
  return { show, join, together, same, notes, now };
}
