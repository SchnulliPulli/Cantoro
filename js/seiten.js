// Pieces made of several files: joining, inserting, taking pages out, dividing a songbook.
// The pages of a PDF are copied as they are (pdf-lib), pictures and engraved notes become pages of their own.
import { DocView, loadPdfjs, docKind } from './docview.js';
import { imagesPdf } from './export.js';
import { booklet, partOf } from './heft.js';

const lib = () => import('../vendor/pdflib/pdf-lib.esm.min.js');
const clone = (x) => JSON.parse(JSON.stringify(x || {}));

/** takes what is drawn, marked and ordered on the pages of one file over to another one. map: old page → new page, or null */
export function take(T, ann, view, map) {
  ann = clone(ann); view = clone(view); const A = T.ann, W = T.view, lay = new Map();
  const mine = Object.values(ann).flatMap((l) => (Array.isArray(l) ? l : [])), used = new Set(mine.map((a) => a.l || 0));
  for (const x of view.layers || []) { // layers of the same name become one
    if (!used.has(x.i)) continue; const L = W.layers || [{ i: 0, n: 'Ebene 1' }]; let t = L.find((q) => q.n === x.n && !!q.off === !!x.off);
    if (!t) { t = { ...x, i: Math.max(...L.map((q) => q.i)) + 1 }; W.layers = [...L, t]; } lay.set(x.i, t.i);
  }
  for (const p in ann) {
    const q = map(+p); if (q == null || !Array.isArray(ann[p])) continue; const l = [];
    for (const a of ann[p]) { const n = lay.get(a.l || 0) || 0; if (n) a.l = n; else delete a.l; if (a.s === 'clip' && a.q != null) { a.q = map(a.q); if (a.q == null) continue; } l.push(a); }
    if (l.length) A[q] = [...(A[q] || []), ...l];
  }
  const on = (l) => map(l) != null, put = (k, l) => { if (l.length) W[k] = [...(W[k] || []), ...l]; };
  put('marks', (view.marks || []).filter((m) => on(m.p)).map((m) => ({ ...m, p: map(m.p) })));
  put('links', (view.links || []).filter((q) => on(q.a[0]) && on(q.b[0])).map((q) => ({ ...q, a: [map(q.a[0]), ...q.a.slice(1)], b: [map(q.b[0]), ...q.b.slice(1)] })));
  put('btns', (view.btns || []).filter((q) => q.b && on(q.b[0])).map((q) => ({ ...q, b: [map(q.b[0]), ...q.b.slice(1)] })));
  return T;
}
/** the pages of a part in its own order, hidden ones left out */
export const order = (view, n) => { const l = ((view || {}).pages || []).filter((q) => !q.off && q.p >= 0 && q.p < n); return l.length ? l.map((q) => ({ ...q })) : Array.from({ length: n }, (_, p) => ({ p })); };

const jpg = (c) => new Promise((ok, no) => c.toBlob((b) => (b ? b.arrayBuffer().then((d) => ok({ w: c.width, h: c.height, data: new Uint8Array(d) })) : no(new Error('Zu wenig Speicher für dieses Bild'))), 'image/jpeg', 0.92));
export async function picture(blob) { const m = await createImageBitmap(blob), k = Math.min(1, 3000 / Math.max(m.width, m.height)), c = document.createElement('canvas'); c.width = Math.round(m.width * k); c.height = Math.round(m.height * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(m, 0, 0, c.width, c.height); m.close(); return jpg(c); }
// a protected or damaged PDF cannot be taken apart: its pages are taken over as pictures
async function pictures(bytes) {
  const js = await loadPdfjs(), pdf = await js.getDocument({ data: bytes.slice(), isEvalSupported: false }).promise, out = [];
  try { for (let i = 1; i <= pdf.numPages; i++) { const pg = await pdf.getPage(i), v = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: 1800 / v.width }), c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height); await pg.render({ canvasContext: c.getContext('2d'), viewport: vp, background: '#ffffff' }).promise; out.push(await jpg(c)); c.width = 0; pg.cleanup(); } } finally { pdf.destroy(); }
  return new Uint8Array(await imagesPdf(out).arrayBuffer());
}
async function read(bytes) {
  const { PDFDocument } = await lib(); try { const d = await PDFDocument.load(bytes, { updateMetadata: false }); d.getPages(); return d; } catch (e) { return PDFDocument.load(await pictures(bytes)); }
}
const save = async (d) => { const u = await d.save(); return u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength); };
/** several PDFs behind one another: { data, n: pages of each } */
export async function merge(files) {
  const D = await read(files[0]), n = [D.getPageCount()];
  for (const f of files.slice(1)) { let X = await read(f), P; try { P = await D.copyPages(X, X.getPageIndices()); } catch (e) { X = await read(await pictures(f)); P = await D.copyPages(X, X.getPageIndices()); } P.forEach((p) => D.addPage(p)); n.push(P.length); }
  return { data: await save(D), n };
}
/** only some pages of a PDF */
export async function pick(file, pages) {
  const { PDFDocument } = await lib(), D = await PDFDocument.create(); let X = await read(file), P; try { P = await D.copyPages(X, pages); } catch (e) { X = await read(await pictures(file)); P = await D.copyPages(X, pages); }
  P.forEach((p) => D.addPage(p)); return save(D);
}

export function setupPieces({ store, dialog, toast, esc, ico, open, metaRead, redraw, show }) {
  const uid = () => 's' + Date.now() + Math.random().toString(36).slice(2, 7), pdfName = (n) => n.replace(/[\\/:*?"<>|]/g, '') + '.pdf';
  /** any piece as a PDF with what belongs to its pages: { name, bytes, ann, view } */
  async function part(rec) {
    rec = rec.data && !rec.data.light ? rec : await store.full(rec); if (!rec) throw new Error('Ein Stück gibt es nicht mehr.'); const k = docKind(rec), o = { name: rec.name, rec };
    if (k === 'pdf') return { ...o, bytes: new Uint8Array(rec.data), ann: rec.ann, view: rec.view };
    if (k === 'img') return { ...o, bytes: new Uint8Array(await imagesPdf([await picture(new Blob([rec.data], { type: rec.mime || 'image/*' }))], { title: rec.name }).arrayBuffer()), ann: rec.ann, view: rec.view };
    const r = await booklet([{ rec, name: rec.name }], { title: rec.name, list: false, numbers: false, ann: true, tell: () => {}, stop: () => false, open }); return { ...o, bytes: new Uint8Array(await imagesPdf(r.imgs, { title: rec.name }).arrayBuffer()), ann: {}, view: {}, cut: true };
  }
  /** the first part stays as it is, the others follow. pages: own order counted over all parts */
  async function compose(parts, { pages = null, names = false } = {}) {
    const { data, n } = await merge(parts.map((p) => p.bytes)), T = { ann: clone(parts[0].ann), view: clone(parts[0].view) }; delete T.view.auto; let at = 0; const L = [];
    parts.forEach((p, i) => {
      const off = at, l = order(p.view, n[i]); at += n[i]; L.push(...l.map((q) => ({ ...q, p: q.p + off }))); const has = (p.view && p.view.marks || []).length;
      if (names && !has) (T.view.marks || (T.view.marks = [])).push({ n: p.name.slice(0, 60), p: l[0].p + off, y: 0 }); if (i) take(T, p.ann, p.view, (q) => q + off);
    });
    T.view.pages = pages || L; if (T.view.pages.every((q, i) => q.p === i && !q.r && !q.c && !q.off) && T.view.pages.length === at) delete T.view.pages; T.view.tocAsk = 1; return { data, ...T };
  }
  const running = (t) => { const d = dialog(t, '<div class="ms-run"><small>Das kann bei großen Dateien einen Moment dauern.</small><progress></progress></div>', () => false); d.querySelector('.end').remove(); d.onclick = null; return d; };
  /** several pieces (or files that are not in the library yet) become one */
  function join(recs, { fresh = false } = {}) {
    const L = recs.slice(), into = !fresh && /^(pdf|img)$/.test(docKind(L[0]));
    const d = dialog('Zu einem Stück zusammenfügen', `<p class="muted small">Die Reihenfolge änderst du mit den Pfeilen.${fresh ? '' : ' Die einzelnen Stücke bleiben erhalten.'}</p><div class="jn-l"></div><label class="srow">Name <input data-n maxlength="120" value="${esc(L[0].name)}"></label>${into ? `<label class="sw"><input type="radio" name="jn" value="new" checked> <span>Neues Stück anlegen</span></label><label class="sw"><input type="radio" name="jn" value="in"> <span data-in></span></label>` : ''}<label class="sw"><input type="checkbox" data-m checked> <span>Jeder Anfang wird ein Lesezeichen</span></label>`, async (x) => {
      if (L.length < 2) { toast('Dafür braucht es mindestens zwei Stücke.'); return false; } const name = x.querySelector('[data-n]').value.trim() || L[0].name, how = x.querySelector('[name=jn]:checked'), inn = !!how && how.value === 'in', names = x.querySelector('[data-m]').checked; x.remove(); const w = running('Wird zusammengefügt …');
      try {
        const P = []; for (const r of L) P.push(await part(r)); const r = await compose(P, { names }), first = P[0].rec;
        if (inn) { await show({ ...first, ...r, file: pdfName(first.file.replace(/\.[^.]+$/, '')), mime: 'application/pdf', edited: Date.now() }); toast(`In „${first.name}“ eingefügt.`, 2400); }
        else { const n = { id: uid(), name, file: pdfName(name), mime: 'application/pdf', added: Date.now(), opened: Date.now(), fav: false, settings: {}, folder: first.folder || '', ...r }; if (first.in) n.in = first.in.slice(); if (first.meta && first.meta.own && first.meta.own.composer) n.meta = { own: { composer: first.meta.own.composer } }; await metaRead(n); await store.put('scores', n); redraw(); await show(n, true); toast(`„${name}“ liegt in den Dateien.`, 2400); }
      } catch (e) { toast('Zusammenfügen ging nicht: ' + e.message, 5000); } finally { w.remove(); }
    }), B = d.querySelector('.jn-l'), ok = d.querySelector('[data-ok]'); ok.textContent = 'Zusammenfügen';
    const draw = () => { B.innerHTML = L.map((r, i) => `<div class="jn-r" data-i="${i}"><b>${i + 1}</b><span>${esc(r.name)}</span><button class="mini" data-a="-1" title="Nach oben"${i ? '' : ' disabled'}>${ico('up')}</button><button class="mini" data-a="1" title="Nach unten"${i < L.length - 1 ? '' : ' disabled'}>${ico('down')}</button><button class="mini" data-a="x" title="Weglassen">${ico('x')}</button></div>`).join(''); const t = d.querySelector('[data-in]'); if (t) { t.textContent = L[0] ? `An „${L[0].name}“ anhängen` : ''; const can = L[0] && /^(pdf|img)$/.test(docKind(L[0])), r = d.querySelector('[name=jn][value=in]'); r.disabled = !can; if (!can) d.querySelector('[name=jn]').checked = true; } ok.disabled = L.length < 2; };
    B.onclick = (e) => { const b = e.target.closest('[data-a]'); if (!b) return; const i = +b.closest('[data-i]').dataset.i, a = b.dataset.a; if (a === 'x') L.splice(i, 1); else { const j = i + +a; [L[i], L[j]] = [L[j], L[i]]; } draw(); }; draw();
  }
  /** files from the device as records, not kept */
  function files(accept) { return new Promise((done) => { const i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.accept = accept || ''; i.oncancel = () => done([]); i.onchange = async () => { const F = [...i.files].sort((a, b) => a.name.localeCompare(b.name, 'de', { numeric: true })); done(await Promise.all(F.map(async (f) => ({ id: uid(), name: f.name.replace(/\.[^.]+$/, ''), file: f.name, mime: f.type || '', data: await f.arrayBuffer(), ann: {}, view: {} })))); }; i.click(); }); }
  /** some pages as a file of their own. pages: [{ p, r, c }] */
  async function excerpt(rec, pages, ann = rec.ann, marks = false) {
    const P = await part(rec), use = [...new Set(pages.map((q) => q.p))].sort((a, b) => a - b), map = (p) => { const i = use.indexOf(p); return i < 0 ? null : i; }, T = take({ ann: {}, view: {} }, ann, { ...rec.view, ...(marks ? {} : { marks: [] }) }, map);
    T.view.pages = pages.map((q) => ({ ...q, p: map(q.p) })); if (T.view.pages.every((q, i) => q.p === i && !q.r && !q.c) && T.view.pages.length === use.length) delete T.view.pages; for (const k of ['trim', 'clean']) if (rec.view && rec.view[k] != null) T.view[k] = rec.view[k]; T.view.tocAsk = 1; return { data: await pick(P.bytes, use), ...T, mime: 'application/pdf' };
  }
  /** a songbook becomes single pieces, one for each place */
  function divide(rec, n) {
    const M = ((rec.view || {}).marks || []).filter((m) => m.p < n).slice().sort((a, b) => a.p - b.p || (a.y || 0) - (b.y || 0));
    const d = dialog('In einzelne Stücke teilen', `<p class="muted small">Jedes Lesezeichen wird ein eigenes Stück mit seinen Seiten. Alle kommen in die Sammlung „${esc(rec.name)}“. Das Ganze bleibt, wie es ist.</p><div class="jn-l">${M.map((m, i) => `<label class="sw"><input type="checkbox" data-i="${i}" checked> <span>${esc(m.n)} <small class="muted">S. ${m.p + 1}</small></span></label>`).join('')}</div>`, async (x) => {
      const l = [...x.querySelectorAll('[data-i]:checked')].map((q) => M[+q.dataset.i]); if (!l.length) return false; x.remove(); const w = running('Wird geteilt …'), sm = w.querySelector('small'); let k = 0;
      try { for (const m of l) { sm.textContent = `${k + 1} von ${l.length}: ${m.n}`; const [a, b0] = partOf([{ n: '\0', p: m.p }, ...M], '\0', n), nx = M.find((q) => q.p > m.p), b = nx && (nx.y || 0) > 0.08 ? Math.min(n - 1, b0 + 1) : b0, own = rec.meta && rec.meta.own && rec.meta.own.composer, L = order(rec.view, n).filter((q) => q.p >= a && q.p <= b), r = await excerpt(rec, L.length ? L : Array.from({ length: b - a + 1 }, (_, i) => ({ p: a + i }))), y = { id: uid(), name: m.n, file: pdfName(m.n), added: Date.now(), opened: Date.now(), fav: false, settings: {}, folder: rec.folder || '', ...(rec.in ? { in: rec.in.slice() } : {}), col: [rec.name.slice(0, 60)], ...(own ? { meta: { own: { composer: own } } } : {}), ...r }; await metaRead(y); await store.put('scores', y); k++; } } catch (e) { toast('Teilen ging nicht weiter: ' + e.message, 5000); } finally { w.remove(); redraw(); }
      if (k) toast(`${k} Stücke liegen in den Dateien.`, 2600);
    }); d.querySelector('[data-ok]').textContent = 'Teilen';
  }
  return { part, compose, join, files, excerpt, divide };
}
