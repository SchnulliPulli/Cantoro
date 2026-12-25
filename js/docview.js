// PDF and image viewer for sheet music, with pen annotations (pencil, highlighter, eraser,
// musical stamps and text). Annotations are vectors per page in page-relative coordinates
// (0..1), so they stay in place at every zoom level and on every device.
//   ann = { [pageIndex]: [ { t: 'pen'|'hl', c: '#rrggbb', w: width (per 1000 of page width), p: [x, y, x, y, …] },
//                          { t: 'stamp', s: 'mf', x, y, z: size (per 1000) } ] }

const PDFJS = new URL('../vendor/pdfjs/pdf.min.mjs', import.meta.url).href;
const PDFJS_WORKER = new URL('../vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;
let pdfjsP = null;
// the pages of a PDF as pictures, large enough for the note recognition
export async function pdfPages(buf, { max = 150, width = 2000, onCount } = {}) {
  const pdfjs = await loadPdfjs();
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(buf.slice(0)), isEvalSupported: false }).promise;
  const n = Math.min(max, pdf.numPages);
  if (onCount) onCount(n, pdf.numPages);
  const pages = [...Array(n).keys()].map((i) => async (w = width) => {
    const pg = await pdf.getPage(i + 1), v1 = pg.getViewport({ scale: 1 }), v = pg.getViewport({ scale: w / Math.min(v1.width, v1.height) });
    const c = document.createElement('canvas'); c.width = Math.round(v.width); c.height = Math.round(v.height);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    await pg.render({ canvasContext: g, viewport: v }).promise; pg.cleanup();
    return c;
  });
  pages.close = () => pdf.destroy();
  return pages;
}
function loadPdfjs() {
  if (!pdfjsP) {
    pdfjsP = import(PDFJS).then((m) => { m.GlobalWorkerOptions.workerSrc = PDFJS_WORKER; return m; });
    pdfjsP.catch(() => { pdfjsP = null; });
  }
  return pdfjsP;
}

export const docKind = (rec) => {
  const f = String((rec && (rec.file || rec.name)) || '');
  if (/\.pdf$/i.test(f) || (rec && rec.mime === 'application/pdf')) return 'pdf';
  if (/\.(png|jpe?g|webp|gif|bmp|heic|avif)$/i.test(f) || (rec && /^image\//.test(rec.mime || ''))) return 'img';
  return 'score';
};

const COLORS = ['#e5383b', '#2563eb', '#16a34a', '#111111', '#f59e0b'];
const STAMPS = [
  ['’', 'Atemzeichen'], ['fermata', 'Fermate'], ['p', 'piano'], ['mp', 'mezzopiano'], ['mf', 'mezzoforte'], ['f', 'forte'], ['ff', 'fortissimo'],
  ['cresc.', 'crescendo'], ['dim.', 'diminuendo'], ['rit.', 'ritardando'], ['a tempo', 'a tempo'], ['♯', 'Kreuz'], ['♭', 'B'], ['♮', 'Auflösung'],
  ['1', 'Finger 1'], ['2', 'Finger 2'], ['3', 'Finger 3'], ['4', 'Finger 4'], ['5', 'Finger 5'], ['👓', 'Aufpassen!'], ['!', 'Achtung'], ['?', 'Frage'],
];
const ico = (n) => `<svg class="i"><use href="#i-${n}"/></svg>`;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export class DocView {
  constructor(root, { onSave, toast, onClose, onOmr } = {}) {
    this.root = root;
    this.onSave = onSave; this.toast = toast || (() => {}); this.onClose = onClose; this.onOmr = onOmr;
    this.rec = null; this.pdf = null; this.img = null;
    this.pages = []; // [{ el, cv, an, w, h, rendered, ratio }]
    this.ann = {};
    this.undo = [];
    this.tool = 'none'; // none | pen | hl | erase | stamp | text
    this.color = COLORS[0]; this.width = 2.2; this.stamp = 'mf';
    this.zoom = 1;
    this.fit = localStorage.getItem('cantoro-dv-fit') || 'page'; // page = whole page visible (turn with a pedal), width = page width
    this.penSeen = false;
    this.build();
  }

  build() {
    const r = this.root;
    r.className = 'docview hidden';
    r.innerHTML = `
      <div class="dv-top">
        <button class="dv-b" data-a="close" title="Zurück (Esc)">${ico('x')}</button>
        <div class="dv-title"></div>
        <span class="dv-page"></span>
        <button class="dv-b" data-a="prev" title="Vorherige Seite (←, Bild↑)">‹</button>
        <button class="dv-b" data-a="next" title="Nächste Seite (→, Bild↓, Leertaste, Fußpedal)">›</button>
        <button class="dv-b" data-a="zout" title="Kleiner">−</button>
        <button class="dv-b dv-fit" data-a="fit" title="Ganze Seite / Seitenbreite">↔</button>
        <button class="dv-b" data-a="zin" title="Größer">+</button>
        <button class="dv-b dv-omr" data-a="omr" title="Diese Seite in bearbeitbare Noten umwandeln (Noten-Erkennung)">${ico('music')}<span>Noten erkennen</span></button>
      </div>
      <div class="dv-tools">
        <button class="dv-t on" data-t="none" title="Blättern / ansehen">${ico('hand')}<span>Ansehen</span></button>
        <button class="dv-t" data-t="pen" title="Stift">${ico('pen')}<span>Stift</span></button>
        <button class="dv-t" data-t="hl" title="Textmarker">${ico('marker')}<span>Marker</span></button>
        <button class="dv-t" data-t="stamp" title="Musik-Zeichen setzen">${ico('music')}<span class="dv-stamp-l">mf</span></button>
        <button class="dv-t" data-t="text" title="Text">${ico('text')}<span>Text</span></button>
        <button class="dv-t" data-t="erase" title="Radierer (auch: Stift-Taste / Stift-Rückseite)">${ico('eraser')}<span>Radierer</span></button>
        <span class="dv-sep"></span>
        <span class="dv-colors">${COLORS.map((c, i) => `<button class="dv-c${i ? '' : ' on'}" data-c="${c}" style="--c:${c}" title="Farbe"></button>`).join('')}</span>
        <select class="dv-w" title="Strichstärke"><option value="1.2">fein</option><option value="2.2" selected>mittel</option><option value="4">dick</option></select>
        <span class="dv-sep"></span>
        <button class="dv-b" data-a="undo" title="Rückgängig (Strg+Z)">${ico('undo')}</button>
        <button class="dv-b" data-a="clear" title="Alle Anmerkungen dieser Seite löschen">${ico('trash')}</button>
      </div>
      <div class="dv-stamps hidden">${STAMPS.map(([s, t]) => `<button data-s="${esc(s)}" title="${esc(t)}">${s === 'fermata' ? '<span class="dv-ferm">𝄐</span>' : esc(s)}</button>`).join('')}</div>
      <div class="dv-scroll"><div class="dv-pages"></div></div>
      <div class="dv-busy hidden">Lädt …</div>`;
    this.scroller = r.querySelector('.dv-scroll');
    this.pagesEl = r.querySelector('.dv-pages');
    r.querySelector('.dv-top').addEventListener('click', (e) => {
      const a = e.target.closest('[data-a]'); if (!a) return;
      this.action(a.dataset.a);
    });
    r.querySelector('.dv-tools').addEventListener('click', (e) => {
      const t = e.target.closest('[data-t]');
      if (t) { this.setTool(t.dataset.t === this.tool && t.dataset.t !== 'none' && t.dataset.t !== 'stamp' ? 'none' : t.dataset.t); if (t.dataset.t === 'stamp') this.stampPicker(true); return; }
      const c = e.target.closest('[data-c]');
      if (c) { this.color = c.dataset.c; r.querySelectorAll('.dv-c').forEach((b) => b.classList.toggle('on', b === c)); if (this.tool === 'none' || this.tool === 'erase') this.setTool('pen'); return; }
      const a = e.target.closest('[data-a]'); if (a) this.action(a.dataset.a);
    });
    r.querySelector('.dv-w').onchange = (e) => { this.width = +e.target.value; };
    r.querySelector('.dv-stamps').addEventListener('click', (e) => {
      const b = e.target.closest('[data-s]'); if (!b) return;
      this.stamp = b.dataset.s;
      r.querySelector('.dv-stamp-l').textContent = this.stamp === 'fermata' ? '𝄐' : this.stamp;
      this.stampPicker(false);
      this.setTool('stamp');
    });
    this.scroller.addEventListener('scroll', () => { this.updatePageNo(); this.lazyRender(); }, { passive: true });
    new ResizeObserver(() => { if (this.rec && Math.abs(this.scroller.clientWidth - (this.lastW || 0)) > 20) this.layout(); }).observe(this.scroller);
    this.keyH = (e) => this.onKey(e);
  }

  async open(rec) {
    this.rec = rec;
    this.ann = rec.ann && typeof rec.ann === 'object' ? JSON.parse(JSON.stringify(rec.ann)) : {};
    this.undo = [];
    this.root.querySelector('.dv-title').textContent = rec.name || 'Dokument';
    this.root.classList.remove('hidden');
    this.root.querySelector('.dv-busy').classList.remove('hidden');
    document.addEventListener('keydown', this.keyH, true);
    this.pagesEl.innerHTML = '';
    this.pages = []; this.pdf = null; this.img = null; this.zoom = 1; this.cur = 0;
    this.setTool('none');
    try {
      const kind = docKind(rec);
      const buf = rec.data instanceof ArrayBuffer ? rec.data : rec.data && rec.data.buffer ? rec.data.buffer : rec.data;
      if (kind === 'pdf') {
        const pdfjs = await loadPdfjs();
        this.pdf = await pdfjs.getDocument({ data: new Uint8Array(buf.slice(0)), isEvalSupported: false }).promise;
        for (let i = 1; i <= this.pdf.numPages; i++) {
          const pg = await this.pdf.getPage(i);
          const vp = pg.getViewport({ scale: 1 });
          this.addPage(vp.width / vp.height, pg);
        }
      } else {
        const url = URL.createObjectURL(new Blob([buf], { type: rec.mime || 'image/*' }));
        const img = new Image();
        img.decoding = 'async';
        await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error('Bild konnte nicht gelesen werden')); img.src = url; });
        this.img = img;
        this.addPage(img.naturalWidth / img.naturalHeight, null);
      }
      const last = rec.dvPage || 0;
      this.restoring = true;
      this.layout();
      this.restoring = false;
      if (last && this.pages[last]) { this.scroller.scrollTop = this.pages[last].el.offsetTop - 8; this.updatePageNo(); this.lazyRender(); }
    } catch (e) {
      this.toast('Dokument konnte nicht geöffnet werden: ' + e.message, 5000);
      this.close();
    } finally {
      this.root.querySelector('.dv-busy').classList.add('hidden');
    }
  }
  close() {
    this.flush();
    document.removeEventListener('keydown', this.keyH, true);
    this.root.classList.add('hidden');
    this.pagesEl.innerHTML = '';
    if (this.img && this.img.src.startsWith('blob:')) URL.revokeObjectURL(this.img.src);
    if (this.pdf) { try { this.pdf.destroy(); } catch (e) { /* ignore */ } }
    this.pdf = null; this.img = null; this.pages = [];
    const rec = this.rec; this.rec = null;
    this.onClose && this.onClose(rec);
  }
  get open_() { return !!this.rec; }

  addPage(ratio, pg) {
    const i = this.pages.length;
    const el = document.createElement('div');
    el.className = 'dv-page-el';
    const cv = document.createElement('canvas'); cv.className = 'dv-cv';
    const an = document.createElement('canvas'); an.className = 'dv-an';
    el.append(cv, an);
    this.pagesEl.appendChild(el);
    const P = { i, el, cv, an, ratio, pg, rendered: 0 };
    this.pages.push(P);
    this.bindDraw(P);
  }
  layout() {
    const W = this.scroller.clientWidth;
    if (!W) return;
    this.lastW = W;
    const H = this.scroller.clientHeight;
    this.root.querySelector('.dv-fit').textContent = this.fit === 'page' ? '↔' : '↕';
    this.root.querySelector('.dv-fit').title = this.fit === 'page' ? 'Seitenbreite' : 'Ganze Seite';
    for (const P of this.pages) {
      const full = this.fit === 'page' && H ? Math.min(W - 16, (H - 20) * P.ratio) : Math.min(W - 16, 1400);
      const w = Math.round(full * this.zoom);
      P.w = w; P.h = Math.round(w / P.ratio);
      P.el.style.width = w + 'px'; P.el.style.height = P.h + 'px';
      P.rendered = 0;
    }
    this.lazyRender();
    this.updatePageNo();
  }
  visiblePages() {
    const top = this.scroller.scrollTop, bot = top + this.scroller.clientHeight;
    return this.pages.filter((P) => P.el.offsetTop + P.h > top - 400 && P.el.offsetTop < bot + 400);
  }
  lazyRender() {
    for (const P of this.visiblePages()) if (P.rendered !== P.w) this.renderPage(P);
  }
  async renderPage(P) {
    const w = P.w, h = P.h;
    P.rendered = w;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    try {
      if (P.pg) {
        const vp1 = P.pg.getViewport({ scale: 1 });
        const vp = P.pg.getViewport({ scale: pw / vp1.width });
        const tmp = document.createElement('canvas'); tmp.width = pw; tmp.height = ph;
        if (P.task) { try { P.task.cancel(); } catch (e) { /* ignore */ } }
        P.task = P.pg.render({ canvasContext: tmp.getContext('2d'), viewport: vp, background: '#ffffff' });
        await P.task.promise;
        P.task = null;
        if (P.rendered !== w) return; // re-laid out meanwhile
        P.cv.width = pw; P.cv.height = ph;
        P.cv.getContext('2d').drawImage(tmp, 0, 0);
      } else if (this.img) {
        P.cv.width = pw; P.cv.height = ph;
        const c = P.cv.getContext('2d');
        c.fillStyle = '#fff'; c.fillRect(0, 0, pw, ph);
        c.drawImage(this.img, 0, 0, pw, ph);
      }
    } catch (e) { if (e && e.name !== 'RenderingCancelledException') console.warn(e); return; }
    P.an.width = pw; P.an.height = ph;
    this.drawAnn(P);
  }
  // the current page as a sharp picture for the note recognition (about 1800 px wide, white background)
  async pageImage(i = this.cur || 0) {
    const P = this.pages[i];
    if (!P) return null;
    const c = document.createElement('canvas');
    const W = 1800;
    try {
      if (P.pg) {
        const vp1 = P.pg.getViewport({ scale: 1 });
        const vp = P.pg.getViewport({ scale: W / vp1.width });
        c.width = Math.round(vp.width); c.height = Math.round(vp.height);
        await P.pg.render({ canvasContext: c.getContext('2d'), viewport: vp, background: '#ffffff' }).promise;
      } else if (this.img) {
        const sc = Math.min(1, 2400 / this.img.naturalWidth);
        c.width = Math.round(this.img.naturalWidth * sc); c.height = Math.round(this.img.naturalHeight * sc);
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
        g.drawImage(this.img, 0, 0, c.width, c.height);
      } else return null;
    } catch (e) { this.toast('Seite konnte nicht gelesen werden: ' + e.message, 3000); return null; }
    return c;
  }
  updatePageNo() {
    if (!this.pages.length) return;
    const mid = this.scroller.scrollTop + this.scroller.clientHeight * 0.35;
    let cur = 0;
    for (const P of this.pages) if (P.el.offsetTop <= mid) cur = P.i;
    this.cur = cur;
    this.root.querySelector('.dv-page').textContent = `${cur + 1} / ${this.pages.length}`;
    if (this.rec && !this.restoring && this.rec.dvPage !== cur) { this.rec.dvPage = cur; this.dirtyMeta = true; }
  }
  goPage(d) {
    const i = Math.max(0, Math.min(this.pages.length - 1, (this.cur || 0) + d));
    const P = this.pages[i];
    // within a tall page: scroll a screen first, then to the next page
    if (d > 0 && P && this.pages[this.cur] && i === this.cur) return;
    if (P) this.scroller.scrollTo({ top: P.el.offsetTop - 8, behavior: 'smooth' });
  }
  turn(d) {
    const sc = this.scroller, P = this.pages[this.cur || 0];
    if (!P) return;
    const pageBottom = P.el.offsetTop + P.h, viewBottom = sc.scrollTop + sc.clientHeight;
    if (d > 0 && pageBottom > viewBottom + 30) { sc.scrollBy({ top: sc.clientHeight * 0.85, behavior: 'smooth' }); return; }
    if (d < 0 && P.el.offsetTop < sc.scrollTop - 30) { sc.scrollBy({ top: -sc.clientHeight * 0.85, behavior: 'smooth' }); return; }
    this.goPage(d);
  }
  action(a) {
    if (a === 'close') this.close();
    else if (a === 'prev') this.turn(-1);
    else if (a === 'next') this.turn(1);
    else if (a === 'zin') this.setZoom(this.zoom * 1.2);
    else if (a === 'zout') this.setZoom(this.zoom / 1.2);
    else if (a === 'fit') { if (this.zoom === 1) { this.fit = this.fit === 'page' ? 'width' : 'page'; localStorage.setItem('cantoro-dv-fit', this.fit); } this.setZoom(1); }
    else if (a === 'undo') this.doUndo();
    else if (a === 'omr') this.pageImage().then((c) => { if (c && this.onOmr) this.onOmr(c, { name: this.rec.name || 'Dokument', page: (this.cur || 0) + 1, id: this.rec.id, count: this.pages.length, pageImage: (i) => this.pageImage(i) }); });
    else if (a === 'clear') {
      const i = this.cur || 0;
      if (!(this.ann[i] || []).length) return;
      this.pushUndo();
      delete this.ann[i];
      const P = this.pages[i]; if (P) this.drawAnn(P);
      this.save();
    }
  }
  setZoom(z) {
    const sc = this.scroller, rel = sc.scrollHeight ? sc.scrollTop / sc.scrollHeight : 0;
    this.zoom = Math.max(0.4, Math.min(4, z));
    this.layout();
    sc.scrollTop = rel * sc.scrollHeight;
  }
  setTool(t) {
    this.tool = t;
    this.root.querySelectorAll('.dv-t').forEach((b) => b.classList.toggle('on', b.dataset.t === t));
    this.root.classList.toggle('drawing', t !== 'none');
    if (t !== 'stamp') this.stampPicker(false);
  }
  stampPicker(on) { this.root.querySelector('.dv-stamps').classList.toggle('hidden', !on); }
  onKey(e) {
    if (!this.rec) return;
    if (e.target.closest && e.target.closest('input, textarea, select')) return;
    const k = e.key;
    let used = true;
    if (k === 'Escape') { if (!this.root.querySelector('.dv-stamps').classList.contains('hidden')) this.stampPicker(false); else if (this.tool !== 'none') this.setTool('none'); else this.close(); }
    else if (k === 'PageDown' || k === 'ArrowRight' || k === ' ' || k === 'ArrowDown' && e.altKey) this.turn(1);
    else if (k === 'PageUp' || k === 'ArrowLeft' || k === 'ArrowUp' && e.altKey) this.turn(-1);
    else if (k === 'Home') this.scroller.scrollTo({ top: 0 });
    else if (k === 'End') this.scroller.scrollTo({ top: this.scroller.scrollHeight });
    else if ((e.ctrlKey || e.metaKey) && (k === 'z' || k === 'Z')) this.doUndo();
    else if ((e.ctrlKey || e.metaKey) && (k === '+' || k === '=')) this.setZoom(this.zoom * 1.2);
    else if ((e.ctrlKey || e.metaKey) && k === '-') this.setZoom(this.zoom / 1.2);
    else used = false;
    if (used) { e.preventDefault(); e.stopPropagation(); }
  }

  // ----- annotations -----
  pushUndo() { this.undo.push(JSON.stringify(this.ann)); if (this.undo.length > 80) this.undo.shift(); }
  doUndo() {
    const s = this.undo.pop();
    if (s == null) return;
    this.ann = JSON.parse(s);
    this.pages.forEach((P) => this.drawAnn(P));
    this.save();
  }
  save() {
    clearTimeout(this.saveT);
    this.saveT = setTimeout(() => this.flush(), 600);
  }
  flush() {
    clearTimeout(this.saveT);
    if (!this.rec) return;
    const now = JSON.stringify(this.ann);
    if (now === JSON.stringify(this.rec.ann || {}) && !this.dirtyMeta) return;
    this.rec.ann = JSON.parse(now);
    this.dirtyMeta = false;
    this.onSave && this.onSave(this.rec);
  }
  drawAnn(P, live = null) {
    const c = P.an.getContext('2d');
    const W = P.an.width, H = P.an.height;
    if (!W) return;
    c.clearRect(0, 0, W, H);
    const list = (this.ann[P.i] || []).concat(live ? [live] : []);
    for (const a of list) {
      if (a.t === 'pen' || a.t === 'hl') {
        c.save();
        c.globalAlpha = a.t === 'hl' ? 0.35 : 1;
        c.globalCompositeOperation = a.t === 'hl' ? 'multiply' : 'source-over';
        c.strokeStyle = a.c; c.lineWidth = Math.max(1, (a.w / 1000) * W);
        c.lineCap = a.t === 'hl' ? 'butt' : 'round'; c.lineJoin = 'round';
        c.beginPath();
        const p = a.p;
        c.moveTo(p[0] * W, p[1] * H);
        if (p.length === 2) c.lineTo(p[0] * W + 0.1, p[1] * H);
        for (let k = 2; k < p.length; k += 2) {
          // smooth: quadratic curves through the midpoints
          if (k + 2 < p.length) { const mx = (p[k] + p[k + 2]) / 2, my = (p[k + 1] + p[k + 3]) / 2; c.quadraticCurveTo(p[k] * W, p[k + 1] * H, mx * W, my * H); }
          else c.lineTo(p[k] * W, p[k + 1] * H);
        }
        c.stroke();
        c.restore();
      } else if (a.t === 'stamp') {
        const size = (a.z / 1000) * W;
        c.save();
        c.fillStyle = a.c || '#e5383b'; c.strokeStyle = a.c || '#e5383b';
        c.textAlign = 'center'; c.textBaseline = 'middle';
        const x = a.x * W, y = a.y * H;
        if (a.s === 'fermata') {
          c.lineWidth = size * 0.09; c.beginPath(); c.arc(x, y + size * 0.15, size * 0.45, Math.PI, 0); c.stroke();
          c.beginPath(); c.arc(x, y + size * 0.05, size * 0.08, 0, Math.PI * 2); c.fill();
        } else {
          const dyn = /^(p|mp|mf|f|ff)$/.test(a.s);
          c.font = `${dyn ? 'italic bold ' : a.s.length > 2 ? 'italic ' : 'bold '}${Math.round(size * (a.s.length > 3 ? 0.6 : 1))}px ${dyn || a.s.length > 2 ? 'Georgia, "Times New Roman", serif' : 'system-ui, sans-serif'}`;
          c.fillText(a.s, x, y);
        }
        c.restore();
      }
    }
  }
  // point on page P in 0..1
  rel(P, e) { const r = P.an.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; }
  eraseAt(P, x, y) {
    const list = this.ann[P.i];
    if (!list || !list.length) return false;
    const rx = 0.018, ry = rx * P.ratio;
    const hit = (a) => {
      if (a.t === 'stamp') return Math.abs(a.x - x) < rx * 1.6 && Math.abs(a.y - y) < ry * 1.6;
      for (let k = 0; k < a.p.length; k += 2) if (Math.abs(a.p[k] - x) < rx && Math.abs(a.p[k + 1] - y) < ry) return true;
      return false;
    };
    const keep = list.filter((a) => !hit(a));
    if (keep.length === list.length) return false;
    if (!this.erasing) { this.pushUndo(); this.erasing = true; }
    this.ann[P.i] = keep;
    this.drawAnn(P);
    return true;
  }
  bindDraw(P) {
    const an = P.an;
    let cur = null, pid = null;
    an.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'pen') this.penSeen = true;
      const penBtn = e.pointerType === 'pen' && ((e.buttons & 32) || (e.buttons & 2));
      let tool = penBtn ? 'erase' : this.tool;
      // the pen draws even in "Ansehen" (a pen is for writing); with a pen around, fingers only scroll
      if (tool === 'none' && e.pointerType === 'pen') tool = 'pen';
      if (tool === 'none') return;
      if (e.pointerType === 'touch' && this.penSeen) return;
      e.preventDefault();
      try { an.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      const [x, y] = this.rel(P, e);
      pid = e.pointerId;
      if (tool === 'erase') { this.erasing = false; this.eraseAt(P, x, y); cur = { erase: true }; return; }
      if (tool === 'stamp' || tool === 'text') {
        let s = this.stamp;
        if (tool === 'text') { s = prompt('Text für die Anmerkung:', ''); if (!s) { pid = null; return; } s = s.slice(0, 60); }
        this.pushUndo();
        (this.ann[P.i] = this.ann[P.i] || []).push({ t: 'stamp', s, x: +x.toFixed(4), y: +y.toFixed(4), z: tool === 'text' ? 22 : 34, c: this.color });
        this.drawAnn(P); this.save();
        pid = null;
        return;
      }
      cur = { t: tool, c: tool === 'hl' ? (this.color === '#111111' ? '#f59e0b' : this.color) : this.color, w: tool === 'hl' ? 14 : this.width * (e.pointerType === 'pen' && e.pressure ? 0.6 + e.pressure * 0.8 : 1), p: [+x.toFixed(4), +y.toFixed(4)] };
      this.drawAnn(P, cur);
    });
    an.addEventListener('pointermove', (e) => {
      if (pid !== e.pointerId || !cur) return;
      e.preventDefault();
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const ev of evs.length ? evs : [e]) {
        const [x, y] = this.rel(P, ev);
        if (cur.erase) { this.eraseAt(P, x, y); continue; }
        const n = cur.p.length;
        if (Math.abs(cur.p[n - 2] - x) + Math.abs(cur.p[n - 1] - y) < 0.0015) continue;
        cur.p.push(+x.toFixed(4), +y.toFixed(4));
      }
      if (!cur.erase) {
        if (!this.raf) this.raf = requestAnimationFrame(() => { this.raf = null; if (cur && !cur.erase) this.drawAnn(P, cur); });
      }
    });
    const end = (e) => {
      if (pid !== e.pointerId) return;
      pid = null;
      if (cur && cur.erase) { if (this.erasing) this.save(); this.erasing = false; cur = null; return; }
      if (cur && cur.p.length >= 2) {
        this.pushUndo();
        (this.ann[P.i] = this.ann[P.i] || []).push(cur);
        this.save();
      }
      cur = null;
      this.drawAnn(P);
    };
    an.addEventListener('pointerup', end);
    an.addEventListener('pointercancel', end);
    an.addEventListener('contextmenu', (e) => { if (this.tool !== 'none' || this.penSeen) e.preventDefault(); });
  }
}
