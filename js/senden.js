// Sending pieces: one, several or a whole folder. Straight to another device with Cantoro (paar.js, without internet),
// through another app of the device (Quick Share, AirDrop, mail …) or as one file that Cantoro opens again.
import { zip } from './export.js';
import { unzip, isZip } from './zip.js';
import { insOf, setIns } from './sammlung.js';
import { join, count as marks } from './ebenen.js';
import { tidy } from './probenplan.js';

const MAX_N = 10, MAX_B = 45e6; // what browsers hand to other apps in one go
const mb = (b) => (b < 1e6 ? `${Math.max(1, Math.round(b / 1000))} KB` : `${(b / 1e6).toFixed(1).replace('.', ',')} MB`);
const count = (n) => (n === 1 ? 'ein Stück' : `${n} Stücke`);
const safe = (n) => String(n).replace(/[\\/:*?"<>|]/g, '').trim().slice(0, 100) || 'Noten';
const uid = (c = 's') => c + Date.now() + Math.random().toString(36).slice(2, 7);

/** files in heaps that can be handed on in one go */
export function heaps(files, n = MAX_N, bytes = MAX_B) { const out = []; let l = [], b = 0; for (const f of files) { if (l.length && (l.length >= n || b + f.size > bytes)) { out.push(l); l = []; b = 0; } l.push(f); b += f.size; } if (l.length) out.push(l); return out; }
/** the folders a set of pieces lies in, with all folders above; under `top` nothing above it */
export function pathOf(ids, all, top = null) { const out = new Map(); for (let id of ids) while (id) { const f = all.find((x) => x.id === id); if (!f || out.has(f.id)) break; out.set(f.id, { id: f.id, name: f.name, parent: f.id === top ? null : f.parent || null }); if (f.id === top) break; id = f.parent; } return [...out.values()]; }
/** folders from elsewhere: known ones by id or by the same name at the same place, the others are added. Returns id there -> id here */
export function mapFolders(theirs, mine) {
  const map = new Map(), left = theirs.slice(); let n = -1;
  while (left.length && left.length !== n) { n = left.length; for (const f of left.slice()) { if (f.parent && !map.has(f.parent) && left.some((x) => x.id === f.parent)) continue; const parent = map.get(f.parent) || null, k = mine.find((x) => x.id === f.id) || mine.find((x) => (x.parent || null) === parent && x.name === f.name); if (k) map.set(f.id, k.id); else { mine.push({ id: f.id, name: String(f.name).slice(0, 80), parent }); map.set(f.id, f.id); } left.splice(left.indexOf(f), 1); } }
  return map;
}

export function setupSend({ store, dialog, toast, esc, ico, folders, setFolders, download, pieces, booklet, openSheet, kind, redraw, paar, lists, setLists, show, free = async () => {} }) {
  // everything that belongs to a piece, without what only counts on this device
  const clean = (r) => { const { data, tab, S, sheet, placed, anchor, score, home, sing, shot, words, from, rev, ...m } = r; if (m.view) { m.view = { ...m.view }; for (const k of ['audio', 'audioName', 'tracks']) delete m.view[k]; } return JSON.parse(JSON.stringify(m)); };
  const names = () => { const used = new Set(); return (n) => { const m = /^(.*?)(\.[^.]*)?$/.exec(safe(n)); let x = m[0]; for (let i = 2; used.has(x.toLowerCase()); i++) x = `${m[1]} (${i})${m[2] || ''}`; used.add(x.toLowerCase()); return x; }; };
  const pathName = (id, all) => { const f = all.find((x) => x.id === id); return f ? (f.parent ? pathName(f.parent, all) : '') + safe(f.name) + '/' : ''; };

  // what was written in goes along as a layer with a name of its own, so that the others keep theirs
  const ls = (k, v) => { try { if (v == null) return localStorage.getItem(k) || ''; localStorage.setItem(k, v); } catch (e) { /* full */ } return ''; }, WHO = 'cantoro-ebene', whoName = () => ls(WHO), me = () => { let u = ls('cantoro-absender'); if (!u) { u = uid('u'); ls('cantoro-absender', u); } return u; };
  const mine = (r) => { const m = clean(r); delete m.gotE; if (whoName() && marks(r.ann)) m.by = { u: me(), n: whoName() }; return m; };
  /** L: records. o: { name, folder: id of the folder that is sent, list: set list } */
  function open(L, o = {}) {
    L = L.filter((r) => r && !r.leer); if (!L.length) { toast('Hier sind keine Noten zum Senden.', 2500); return; }
    const title = o.name || (L.length === 1 ? L[0].name : count(L.length)), only = L.every((r) => kind(r) === 'pdf'), F = pathOf(o.folder ? L.flatMap((r) => insOf(r).filter((id) => pathOf([id], folders(), o.folder).some((f) => f.id === o.folder))) : L.flatMap(insOf), folders(), o.folder || null);
    const d = dialog(`${esc(title)} senden`, `${L.length > 1 && o.name ? `<p class="muted small">${count(L.length)}${F.length > 1 ? ` in ${F.length} Sammlungen` : ''}</p>` : ''}<div class="sn-w">
      <button data-go="dev">${ico('plug')}<span><b>An ein anderes Gerät</b><small>Von Cantoro zu Cantoro im selben WLAN oder Hotspot. Mit Eingezeichnetem, Lesezeichen${F.length ? ' und Sammlungen' : ''}.</small></span></button>
      <button data-go="app">${ico('share')}<span><b>Mit einer App teilen</b><small>Quick Share, AirDrop, WhatsApp, E-Mail …</small></span></button>
      <button data-go="pack">${ico('download')}<span><b>Als eine Datei speichern</b><small>Ein Paket mit allem. In Cantoro mit „Öffnen“ laden.</small></span></button></div>
      <div class="sn-o hidden"><div class="seg sn-as" role="group" aria-label="Format"><button class="segb active" data-as="pdf">${only ? 'PDF' : 'Als PDF (für alle)'}</button><button class="segb" data-as="file">Originaldateien</button></div>
      <label class="sw sn-ann"><input type="checkbox" data-ann checked> <span>Mit Eingezeichnetem</span></label><button class="btn primary" data-go="app2">Weiter</button></div>${L.some((r) => marks(r.ann)) ? `<div class="sn-eb"><label class="sw"><input type="checkbox" data-eb${whoName() ? ' checked' : ''}><span>Mein Eingezeichnetes als eigene Ebene<small>Für Chorleitung: Die anderen behalten ihre eigenen Notizen, und beim nächsten Senden wird nur deine Ebene erneuert.</small></span></label><label class="srow${whoName() ? '' : ' hidden'}">Name der Ebene <input maxlength="30" data-en value="${esc(whoName() || 'Chorleitung')}"></label></div>` : ''}<p class="sn-say" role="status"></p>`, () => {});
    const eb = d.querySelector('[data-eb]'), en = d.querySelector('[data-en]'); if (eb) eb.onchange = en.oninput = () => { en.parentElement.classList.toggle('hidden', !eb.checked); ls(WHO, eb.checked ? en.value.trim() || 'Chorleitung' : ''); };
    d.classList.add('sn-dlg'); d.querySelector('[data-ok]').classList.add('hidden'); d.querySelector('[data-x]').textContent = 'Schließen'; let as = 'pdf', busy = false; const say = (t) => { d.querySelector('.sn-say').textContent = t; }, on = (b) => { busy = b; d.querySelectorAll('.sn-w, .sn-o').forEach((x) => x.classList.toggle('off', b)); };
    d.addEventListener('click', async (e) => {
      const a = e.target.closest('[data-as]'); if (a && !busy) { as = a.dataset.as; d.querySelectorAll('[data-as]').forEach((b) => b.classList.toggle('active', b === a)); d.querySelector('.sn-ann').classList.toggle('hidden', as !== 'pdf'); return; }
      const b = e.target.closest('[data-go]'); if (!b || busy) return; const go = b.dataset.go;
      if (go === 'app') { d.querySelector('.sn-o').classList.remove('hidden'); d.querySelector('.sn-w').classList.add('hidden'); return; }
      if (go === 'dev') { d.remove(); paar.gift(gift(L, F, o)); return; }
      on(true);
      try {
        if (go === 'pack') { const z = await pack(L, F, o, say, () => !d.isConnected); if (!z) return; download(z, `${safe(title)}.cantoro.zip`); d.remove(); toast(`Gespeichert (${mb(z.size)}). In Cantoro mit „Öffnen“ laden.`, 4000); }
        else { const files = as === 'pdf' ? await pdfs(L.filter((r) => !r.mp || !L.some((x) => x.id === r.mp)), d.querySelector('[data-ann]').checked, say, () => !d.isConnected) : await originals(L); if (!d.isConnected) return; hand(d, files, title); }
      } catch (x) { console.error(x); say('Das ging nicht: ' + x.message); on(false); }
    });
    return d;
  }
  async function originals(L) { const nm = names(), out = []; for (const r of L) { const x = await store.full(r); if (x) out.push(new File([x.data], nm(x.file || x.name), { type: x.mime || 'application/octet-stream' })); } return out; }
  async function pdfs(L, ann, say, stop) {
    const nm = names(), out = [];
    for (const [i, r] of L.entries()) {
      say(L.length > 1 ? `PDF ${i + 1} von ${L.length}: ${r.name}` : 'PDF wird erstellt …'); await new Promise((q) => setTimeout(q)); if (stop()) return []; const x = await store.full(r); if (!x) continue;
      const drawn = ann && Object.entries(x.ann || {}).some(([k, l]) => k !== 'x' && l && l.length), own = ((x.view || {}).pages || []).length > 0; let blob;
      if (kind(x) === 'pdf' && !drawn && !own) blob = new Blob([x.data]); // untouched: the file itself
      else if (kind(x) === 'pdf' || (kind(x) === 'img' && drawn)) { const { imagesPdf } = await import('./export.js'), b = await booklet([{ rec: x, name: x.name }], { title: x.name, list: false, numbers: false, ann, tell: () => {}, stop, open: openSheet }); if (!b || stop()) return []; blob = imagesPdf(b.imgs, { title: x.name }); }
      else blob = new Blob([(await pieces.part(x)).bytes]);
      out.push(new File([blob], nm(x.name + '.pdf'), { type: 'application/pdf' }));
    }
    say(''); return out;
  }
  /** hands the files to the system. After a long preparation the browser wants a fresh tap, so there is a button for every heap */
  function hand(d, files, title) {
    const size = files.reduce((a, f) => a + f.size, 0), can = (l) => { try { return !!(navigator.canShare && navigator.canShare({ files: l })); } catch (e) { return false; } }, ok = files.filter((f) => can([f])), H = heaps(ok), rest = files.filter((f) => !ok.includes(f)); let at = 0;
    const save = async (l) => { if (l.length === 1) download(l[0], l[0].name); else download(await zip(await Promise.all(l.map(async (f) => ({ name: f.name, data: new Uint8Array(await f.arrayBuffer()) })))), `${safe(title)}.zip`); toast('Auf dem Gerät gespeichert.', 2000); };
    const box = d.querySelector('.sn-w'); d.querySelector('.sn-o').remove(); box.classList.remove('hidden'); d.querySelector('.sn-say').textContent = '';
    const draw = () => {
      const h = H[at]; box.classList.remove('off'); box.innerHTML = `<p>${files.length === 1 ? esc(files[0].name) : `${files.length} Dateien`} · ${mb(size)}</p>${rest.length ? `<p class="muted small">${rest.length === files.length ? 'Dieser Browser gibt diese Dateien nicht direkt an andere Apps weiter' : `${rest.length === 1 ? 'Eine Datei lässt' : rest.length + ' Dateien lassen'} sich hier nicht direkt teilen`}. Speichere sie und teile sie dann aus deiner Dateien-App, oder sende sie als PDF.</p>` : ''}${h ? `<button class="btn primary" data-sh>${ico('share')} ${H.length > 1 ? `Teil ${at + 1} von ${H.length} teilen (${h.length})` : 'Jetzt teilen'}</button>` : ''}<button class="btn" data-sv>${ico('download')} Auf dem Gerät speichern</button>`;
      const s = box.querySelector('[data-sh]'); if (s) s.onclick = share; box.querySelector('[data-sv]').onclick = () => save(files);
    };
    const share = async () => { const h = H[at]; try { await navigator.share({ files: h }); at++; if (at >= H.length) { d.remove(); if (rest.length) save(rest); } else draw(); } catch (e) { if (e.name !== 'AbortError' && e.name !== 'NotAllowedError') { toast('Teilen ging nicht: ' + e.message, 4000); } } };
    draw(); if (H.length === 1 && navigator.userActivation && navigator.userActivation.isActive) share();
  }

  // ---------- one file with everything: a small backup that only holds these pieces ----------
  async function pack(L, F, o, say, stop) {
    const nm = {}, out = [], P = [];
    for (const [i, r] of L.entries()) {
      if (L.length > 3) { say(`Stück ${i + 1} von ${L.length} …`); await new Promise((q) => setTimeout(q)); } if (stop()) return null; const x = await store.full(r); if (!x) continue;
      const dir = pathName(insOf(x).find((id) => F.some((f) => f.id === id)) || '', F), path = 'Bibliothek/' + dir + (nm[dir] || (nm[dir] = names()))(x.file || x.name); out.push({ name: 'Cantoro/' + path, data: new Uint8Array(x.data) }); P.push({ ...mine(x), path });
    }
    const list = o.list ? [{ ...o.list, items: o.list.items.map((x) => ({ ...x })) }] : [], js = (v) => new TextEncoder().encode(JSON.stringify(v, null, 1));
    return new Blob([await zip([{ name: 'Cantoro/manifest.json', data: js({ format: 'cantoro-backup', v: 1, created: new Date().toISOString(), paket: true }) }, { name: 'Cantoro/Bibliothek/bibliothek.json', data: js({ v: 1, folders: F, lists: list, pieces: P }) }, ...out])], { type: 'application/zip' });
  }
  const isPack = (buf) => { if (!isZip(buf)) return false; try { const n = unzip(buf).names; return n.includes('Cantoro/manifest.json') && n.includes('Cantoro/Bibliothek/bibliothek.json') && !n.some((x) => /^Cantoro\/App\//.test(x)); } catch (e) { return false; } };
  async function openPack(buf) {
    const z = unzip(buf), lib = JSON.parse(await z.text('Cantoro/Bibliothek/bibliothek.json')), P = (lib.pieces || []).filter((p) => p.path && z.names.includes('Cantoro/' + p.path)); if (!P.length) { toast('In diesem Paket sind keine Noten.'); return; }
    const T = await receive({ n: P.length, name: '', folders: lib.folders || [], lists: lib.lists || [], ids: P.map((p) => p.id), names: P.map((p) => p.name), drawn: P.filter((p) => marks(p.ann)).length }); if (!T) return;
    for (const p of P) { if (!T.want(p.id)) continue; const { path, ...m } = p; await T.put(m, (await z.read('Cantoro/' + path)).slice().buffer); } T.done();
  }

  // ---------- taking in ----------
  /** asks once, then returns { want(id), put(meta, data), done() }; null: declined */
  async function receive({ n, name, folders: F = [], lists: SL = [], ids = [], names: N = [], drawn = 0 }) {
    const all = await store.list(), have = new Set(all.map((r) => r.id)), like = (id, nm) => all.find((r) => r.id === id && !r.leer) || all.find((r) => r.name === nm && !r.leer), twice = ids.filter((id, i) => have.has(id) || (drawn && like(id, N[i]))).length;
    const how = await new Promise((ok) => {
      let sent = false; const end = (v) => { if (!sent) { sent = true; ok(v); } };
      const d = dialog('Noten empfangen', `<p>${name ? `<b>${esc(name)}</b>: ` : ''}${n === 1 && N[0] ? `„${esc(N[0])}“` : count(n)}${F.length ? ` in ${F.length === 1 ? `der Sammlung „${esc(F[0].name)}“` : F.length + ' Sammlungen'}` : ''}. In deine Dateien übernehmen?</p>${n > 1 ? `<details class="sn-n"><summary>Welche Stücke?</summary><p class="muted small">${N.slice(0, 200).map(esc).join('<br>')}</p></details>` : ''}${twice ? `<label class="srow">${twice === 1 ? 'Ein Stück hast' : twice + ' Stücke hast'} du schon <select data-t>${drawn ? '<option value="join">meins behalten, Eintragungen dazu</option>' : ''}<option value="both">beide behalten</option><option value="skip">meins behalten</option><option value="new">meins ersetzen</option></select></label>` : ''}`, (x) => { const t = x.querySelector('[data-t]'); end(t ? t.value : 'both'); });
      d.classList.add('sn-in'); d.querySelector('[data-ok]').textContent = 'Übernehmen'; d.querySelector('[data-x]').textContent = 'Ablehnen'; new MutationObserver((m, ob) => { if (!d.isConnected) { ob.disconnect(); end(null); } }).observe(d.parentNode, { childList: true });
    });
    if (!how) return null; const mine = folders().slice(), map = mapFolders(F, mine); if (F.length) setFolders(mine); const to = new Map(); let k = 0, last = null, drew = 0;
    return {
      want: (id) => !(how === 'skip' && have.has(id)),
      put: async (meta, data) => {
        const by = meta.by && meta.by.u ? { u: String(meta.by.u), n: String(meta.by.n || 'Erhalten').slice(0, 30) } : null, had = how === 'join' ? like(meta.id, meta.name) : null;
        if (had) { // one's own piece stays. Newer notes are taken over as long as one has not changed them here
          await free(had.id); const x = await store.full(had), a = new Uint8Array(x.data), b = new Uint8Array(data), even = a.length === b.length && a.every((v, i) => v === b[i]), fresh = !even && had.id === meta.id && x.gotE != null && x.gotE === (x.edited || 0);
          if (even || fresh || (had.id === meta.id && kind(x) === 'score')) {
            const J = join(x, meta, by || { u: 'x', n: 'Erhalten' }); x.ann = J.ann; x.view = J.view; if (fresh) { x.data = data; x.file = String(meta.file || x.file); x.edited = x.gotE = meta.edited || Date.now(); if (meta.scan) x.scan = meta.scan; else delete x.scan; }
            await store.put('scores', x); to.set(meta.id, x.id); k++; drew += J.n; last = x; return;
          }
        }
        const id = !meta.id || (have.has(meta.id) && how === 'both') ? uid() : meta.id, old = have.has(id) ? all.find((r) => r.id === id) : null, r = { ...clean(meta), id, name: String(meta.name || 'Noten').slice(0, 200), data, added: Date.now(), opened: Date.now(), settings: meta.settings || {} }, at = insOf(meta).map((q) => map.get(q)).filter(Boolean); r.folder = ''; delete r.in; delete r.by; r.gotE = meta.edited || 0; if (by) { const V = { ...(r.view || {}) }; delete V.layers; delete V.lay; Object.assign(r, { ann: {}, view: V }); const J = join(r, meta, by); r.ann = J.ann; r.view = J.view; } setIns(r, at.length ? at : old ? insOf(old) : []);
        if (!old) r.fav = false; else r.fav = !!old.fav; if (r.mp) { const f = to.get(r.mp) || (have.has(r.mp) ? r.mp : ''); if (f && f !== id) r.mp = f; else delete r.mp; } await store.put('scores', r); to.set(meta.id, id); k++; last = r;
      },
      done: () => {
        if (SL.length) { const M = lists().slice(); for (const s of SL) { const items = (Array.isArray(s.items) ? s.items : []).filter((x) => x && typeof x === 'object').map((x) => { const q = { ...x, ...tidy(x) }; for (const f of ['a', 'b', 'pg', 'min']) if (!q[f]) delete q[f]; return q; }).map((x) => (x.brk ? { ...x, brk: String(x.brk).slice(0, 80) } : { ...x, id: to.get(x.id) || (have.has(x.id) ? x.id : null) })).filter((x) => x.brk || x.id); if (!items.length) continue; const n = { ...s, id: uid('l'), items, ...(s.pr ? { von: s.id } : {}) }, old = s.pr ? M.findIndex((q) => q.pr && (q.von === s.id || q.id === s.id)) : -1; if (old >= 0) M[old] = { ...n, id: M[old].id }; else M.push(n); } /* a rehearsal plan sent again takes the place of the older one */ setLists(M); }
        redraw(); toast(drew && how === 'join' ? `${k === 1 ? `„${last.name}“` : `${k} Stücke`}: ${drew} Eintragungen dazugelegt. Deine eigenen sind noch da.` : k ? `${k === 1 ? `„${last.name}“ liegt` : `${k} Stücke liegen`} in deinen Dateien.` : 'Alles war schon da.', 3200); if (k === 1 && last) show(last);
      },
    };
  }
  const gift = (L, F, o) => ({ head: { t: 'gift', n: L.length, name: o.name || '', folders: F, lists: o.list ? [o.list] : [], ids: L.map((r) => r.id), names: L.map((r) => r.name), drawn: L.filter((r) => marks(r.ann)).length }, title: o.name || (L.length === 1 ? L[0].name : count(L.length)), n: L.length, each: async (i) => { const x = await store.full(L[i]); return x ? { meta: mine(x), data: x.data } : null; }, id: (i) => L[i].id });
  return { open, isPack, openPack, receive };
}
