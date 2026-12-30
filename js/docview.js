// PDF and image viewer for sheet music, with pen annotations (pencil, highlighter, eraser,
// musical stamps and text). Annotations are vectors per page in page-relative coordinates
// (0..1), so they stay in place at every zoom level and on every device.
//   ann = { [pageIndex]: [ { t: 'pen'|'hl', c: '#rrggbb', w: width (per 1000 of page width), p: [x, y, x, y, …] },
//                          { t: 'stamp', s: 'mf', x, y, z: size (per 1000) },
//                          { t: 'shape', s: 'line'|'arrow'|'box'|'ring'|'cresc'|'dim', p: [x1, y1, x2, y2], c, w } ] }   each with l: number of its layer (none = the first)
//   view = { pages: [{ p: page of the file, r: turned by 0|90|180|270, c: [l, t, r, b] cut to this part, off }],
//            links: [{ a: [page, x, y], b: [page, x, y] }], marks: [{ n: name, p, y }], … (stage.js) }
// Annotations, marks and links always belong to the page of the file and its uncut, unturned picture.

import { penButton } from './stiftknopf.js';
import { onPages } from './sprung.js';
import { TOOLDEF, loadOpts, saveOpts, setHtml, sample, cutLine, scratch } from './werkzeug.js';
// the "legacy" build of pdf.js 4.10.38: the other one needs Safari 17.4. Rewritten for Safari 15
const PDFJS = new URL('../vendor/pdfjs/pdf-15.min.js', import.meta.url).href;
const PDFJS_WORKER = new URL('../vendor/pdfjs/pdf-worker-15.min.js', import.meta.url).href;
let pdfjsP = null;
// the pages of a PDF as pictures, large enough for the note recognition
export async function pdfPages(buf, { max = 1000, width = 2000, onCount } = {}) {
  const pdf = await openPdf(buf);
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
const SMALL = 1150; // width of the quick picture of a page
const TOUCH = matchMedia('(pointer: coarse)').matches;
const within = (p, ms) => { let t = 0; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(Object.assign(new Error('Das dauert zu lange.'), { slow: true })), ms); })]).finally(() => clearTimeout(t)); };
// Safari does not try a module again that could not be loaded once ("Importing a module script failed"), not before the page is loaded anew.
// So: 1 as usual, 2 under another address, 3 past every cache and as a file in the memory
const blobOf = async (u) => { const r = await fetch(u, { cache: 'no-store' }); if (!r.ok) throw new Error('HTTP ' + r.status); return URL.createObjectURL(new Blob([await r.text()], { type: 'text/javascript' })); };
const WAYS = [async () => [PDFJS, PDFJS_WORKER], async () => ['?n=' + Date.now()].flatMap((q) => [PDFJS + q, PDFJS_WORKER + q]), () => Promise.all([blobOf(PDFJS), blobOf(PDFJS_WORKER)])];
let pdfWay = 0;
function loadPdfjs() {
  if (!pdfjsP) {
    pdfjsP = WAYS[pdfWay]().then(async ([lib, worker]) => { const m = await import(lib); m.GlobalWorkerOptions.workerSrc = worker; return m; });
    pdfjsP.catch(() => { pdfjsP = null; });
  }
  return pdfjsP;
}
/** opens a PDF (ArrayBuffer or bytes) */
export async function openPdf(buf) {
  for (let n = 0; ; n++) {
    let lib = null; const way = pdfWay;
    try { lib = await loadPdfjs(); return await lib.getDocument({ data: new Uint8Array(buf.slice(0)), isEvalSupported: false }).promise; } catch (e) {
      if (lib && !/worker|module|import/i.test(e.message)) throw e; // the file itself is broken
      console.warn('PDF-Leser', way, e); if (way === pdfWay) { pdfjsP = null; pdfWay = (way + 1) % WAYS.length; } if (n >= WAYS.length - 1) throw new Error('Der PDF-Leser ließ sich nicht laden. Prüfe die Internetverbindung und lade die App neu.');
    }
  }
}

export const docKind = (rec) => {
  const f = String((rec && (rec.file || rec.name)) || '');
  if (/\.pdf$/i.test(f) || (rec && rec.mime === 'application/pdf')) return 'pdf';
  if (/\.(png|jpe?g|webp|gif|bmp|heic|avif)$/i.test(f) || (rec && /^image\//.test(rec.mime || ''))) return 'img';
  if (isText(f)) return 'text';
  return 'score';
};
export const isText = (f) => /\.(cho|crd|chopro|chordpro|pro|txt)$/i.test(f); // words with chords (songtext.js)

const COLORS = ['#e5383b', '#2563eb', '#16a34a', '#111111', '#f59e0b'];
const STAMPS = [
  ['’', 'Atemzeichen'], ['fermata', 'Fermate'], ['p', 'piano'], ['mp', 'mezzopiano'], ['mf', 'mezzoforte'], ['f', 'forte'], ['ff', 'fortissimo'],
  ['cresc.', 'crescendo'], ['dim.', 'diminuendo'], ['rit.', 'ritardando'], ['a tempo', 'a tempo'], ['♯', 'Kreuz'], ['♭', 'B'], ['♮', 'Auflösung'],
  ['pp', 'pianissimo'], ['ppp', ''], ['fff', ''], ['sfz', 'sforzato'], ['fp', 'fortepiano'], ['>', 'Akzent'], ['–', 'Tenuto'], ['•', 'Staccato'], ['bowd', 'Abstrich'], ['bowu', 'Aufstrich'], ['segno', 'Segno'], ['coda', 'Coda'], ['Ped.', 'Pedal'], ['↑', 'höher singen'], ['↓', 'tiefer singen'], ['‿', 'verbinden'], ['✕', 'nicht atmen, weglassen'], ['✓', 'erledigt'], ['solo', 'solo'], ['tutti', 'tutti'], ['div.', 'geteilt'], ['unis.', 'zusammen'],
  ['1', 'Finger 1'], ['2', 'Finger 2'], ['3', 'Finger 3'], ['4', 'Finger 4'], ['5', 'Finger 5'], ['👓', 'Aufpassen!'], ['!', 'Achtung'], ['?', 'Frage'],
];
// signs no font can be trusted with, as lines in a square of 24
const DRAWN = { bowd: 'M5 19V6h14v13', bowu: 'M6 5l6 15 6-15', segno: 'M17 7c-2-4-9-3-9 1 0 5 9 3 9 8 0 4-8 5-10 1M19 4 5 20M6 11.5h.1M18 12.5h.1', coda: 'M12 5a5 7 0 1 0 .1 0M12 2v20M3 12h18' };
const stampFace = (s) => (s === 'fermata' ? '<span class="dv-ferm">𝄐</span>' : DRAWN[s] ? shapeIco(`<path d="${DRAWN[s]}"/>`) : esc(s));
const ownStamps = () => { try { return JSON.parse(localStorage.getItem('cantoro-dv-stamps') || '[]'); } catch (e) { return []; } };
const SHAPES = [['line', 'Linie', '<path d="M4 20 20 4"/>'], ['arrow', 'Pfeil', '<path d="M4 20 19 5M10 5h9v9"/>'], ['box', 'Kasten', '<rect x="4" y="6" width="16" height="12"/>'], ['ring', 'Kreis', '<ellipse cx="12" cy="12" rx="8" ry="6"/>'], ['cresc', 'Lauter werden (Gabel)', '<path d="M21 6 3 12l18 6"/>'], ['dim', 'Leiser werden (Gabel)', '<path d="m3 6 18 6-18 6"/>'],
  ['fill', 'Farbig hinterlegen', '<rect x="3" y="6" width="18" height="12" fill="currentColor" opacity=".45"/>'], ['cover', 'Abdecken (weiß)', '<rect x="3" y="6" width="18" height="12" fill="#fff" stroke-dasharray="3 3"/>'], ['staff', 'Notenlinien', '<path d="M3 5h18M3 8.5h18M3 12h18M3 15.5h18M3 19h18"/>'], ['grand', 'Klaviersystem', '<path d="M3 4v16M21 4v16M3 4h18M3 6.5h18M3 9h18M3 15h18M3 17.5h18M3 20h18"/>'], ['clip', 'Ausschnitt kopieren: Rahmen ziehen, dann verschieben', '<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/><rect x="8" y="9" width="8" height="6"/>']];
const shapeIco = (d) => `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ico = (n) => `<svg class="i"><use href="#i-${n}"/></svg>`;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** a cut-out [l, t, r, b] on a page turned by r degrees */
export const turned = (c, r) => { for (let k = ((r % 360) + 360) % 360; k > 0; k -= 90) c = [1 - c[3], c[0], 1 - c[1], c[2]].map((v) => +v.toFixed(4)); return c; };
// the eraser end of a pen, or its button held down (S Pen, Wacom, Surface)
const rubs = (e) => e.pointerType === 'pen' && !!((e.buttons & 62) || e.button === 5 || e.button === 2);
// pressure 0..100 for every point (f); the line is as thick as chosen at a normal pressure of one half
const press = (e) => Math.round(100 * (e.pressure || 0.5)), thick = (f) => 0.2 + 1.2 * (f / 100) ** 0.6;
/** pens without a sensor always report the same: then a plain line is enough */
const even = (a) => { delete a.far; if (a.f && a.f.every((x) => Math.abs(x - a.f[0]) < 3)) delete a.f; return a; };
function inkLine(c, p, f) {
  const w = c.lineWidth; let x = p[0], y = p[1];
  for (let k = 2; k < p.length; k += 2) {
    const i = k / 2, last = k + 2 >= p.length, mx = last ? p[k] : (p[k] + p[k + 2]) / 2, my = last ? p[k + 1] : (p[k + 1] + p[k + 3]) / 2;
    c.lineWidth = Math.max(0.6, w * thick(f[i] ?? 50)); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(p[k], p[k + 1], mx, my); c.stroke(); x = mx; y = my;
  }
}
/** the room a drawn line takes, in 0..1 of the page [l, t, r, b]; kept as long as the line is the same */
const rooms = new WeakMap();
function room(a) {
  const p = a.p, n = p.length, o = rooms.get(a); if (o && o.p === p && o.n === n && o.x === p[0] && o.y === p[1] && o.u === p[n - 2] && o.v === p[n - 1]) return o.b;
  const b = [9, 9, -9, -9]; for (let k = 0; k < n; k += 2) { if (p[k] < b[0]) b[0] = p[k]; if (p[k] > b[2]) b[2] = p[k]; if (p[k + 1] < b[1]) b[1] = p[k + 1]; if (p[k + 1] > b[3]) b[3] = p[k + 1]; }
  rooms.set(a, { p, n, x: p[0], y: p[1], u: p[n - 2], v: p[n - 1], b }); return b;
}
const isLine = (a) => a.t === 'pen' || a.t === 'hl';
const isMark = (a) => a.t === 'hl' || (a.t === 'shape' && a.s === 'fill'), isLid = (a) => a.t === 'shape' && (a.s === 'cover' || (a.s === 'clip' && !!a.r)); // colour that lies behind the print; paper that hides it
export class DocView {
  constructor(root, { onSave, toast, onClose, onOmr, onEnd, onEsc } = {}) {
    this.root = root;
    this.onSave = onSave; this.toast = toast || (() => {}); this.onClose = onClose; this.onOmr = onOmr; this.onEnd = onEnd; this.onEsc = onEsc;
    this.mode = localStorage.getItem('cantoro-dv-mode') || 'scroll'; // scroll | page | split (between two pages: the lower half of this one above the upper half of the next) | half (the next page covers the upper half) | two
    this.pos = 0; this.half = false; this.stage = false; this.view = {};
    this.extra = null; // stage.js: { menu(btn), marks(btn), run(), key(e) }
    this.rec = null; this.pdf = null; this.img = null;
    this.pages = []; // [{ el, cv, an, w, h, rendered, ratio }]
    this.ann = {};
    this.undo = []; this.redo = [];
    this.tool = 'none'; // none | pen | hl | erase | stamp | text | shape | pick
    this.opt = loadOpts(); this.stamp = 'mf'; this.shape = 'cresc'; this.sel = null;
    this.zoom = 1;
    this.fit = localStorage.getItem('cantoro-dv-fit') || 'page'; // page = whole page visible (turn with a pedal), width = page width
    this.penOnly = false; this.penDown = false; this.penAt = -1e9; // the drawing layer was opened by the pen: fingers and the palm do nothing on the sheet
    this.stock = new Map(); // files read ahead or a moment ago
    this.build();
  }

  // colour and width belong to the tool
  optOf() { return this.opt[/^(none|link|pick|erase)$/.test(this.tool) ? (this.opt[this.lastTool] && this.lastTool) || 'pen' : this.tool]; }
  get color() { return this.optOf().c; }
  set color(c) { this.optOf().c = c; saveOpts(this.opt); this.optDraw(); }
  get width() { return this.optOf().w || 2.2; }
  build() {
    const r = this.root; r.view = this;
    r.className = 'docview hidden';
    r.innerHTML = `
      <div class="dv-top">
        <button class="dv-b dv-files" data-a="files" title="Zu den Dateien">${ico('folder')}</button>
        <div class="dv-title"><b></b><small></small></div>
        <button class="dv-b" data-a="draw" title="Einzeichnen: Stift, Marker, Zeichen, Text (auch: Stift aufsetzen oder mit zwei Fingern tippen)">${ico('pen')}<span>Einzeichnen</span></button>
        <button class="dv-b" data-a="marks" title="Lesezeichen und Sprünge">${ico('pin')}<span>Lesezeichen</span></button>
        <button class="dv-b" data-a="klav" title="Kleines Klavier auf dem Blatt">${ico('piano')}<span>Klavier</span></button>
        <button class="dv-b dv-fmt" data-a="form" title="Noten formatieren: Größe, Takte je Zeile, Abstände, Taktzahlen">${ico('text')}<span>Format</span></button>
        <button class="dv-b" data-a="view" title="Ansicht und Seiten">${ico('eye')}<span>Ansicht</span></button>
        <button class="dv-b dv-more" data-a="use" title="Notiz, Knöpfe, Drucken, Noten erkennen, Üben, Stimmgerät …">${ico('menu')}<span>Mehr</span></button>
        <button class="dv-b dv-full" data-a="show" title="Vollbild">${ico('expand')}</button>
      </div>
      <div class="dv-tools">
        <div class="dt-h">
          <button class="dv-b dv-done" data-a="done" title="Fertig mit Einzeichnen (Esc)">${ico('check')}<span>Fertig</span></button>
          <button class="dv-b" data-a="undo" title="Rückgängig (Strg+Z)">${ico('undo')}</button>
          <button class="dv-b" data-a="redo" title="Wiederholen (Strg+Y)">${ico('redo')}</button>
          <button class="dv-b dv-paste hidden" data-a="paste" title="Einfügen (Strg+V)">${ico('paste')}</button>
          <span class="dt-gap"></span>
          <button class="dv-b dv-lay" data-a="layers" title="Ebenen: Eingezeichnetes ein- und ausblenden">${ico('layers')}</button>
          <button class="dv-b" data-a="clear" title="Diese Ebene auf dieser Seite leeren">${ico('trash')}</button>
          <button class="dv-b" data-a="prev" title="Vorherige Seite">${ico('left')}</button>
          <button class="dv-b" data-a="next" title="Nächste Seite">${ico('right')}</button>
        </div>
        <div class="dt-b">
          <div class="dt-t">
            <button class="dv-t on" data-t="none" title="Nur blättern und verschieben">${ico('hand')}<span>Bewegen</span></button>
            <button class="dv-t" data-t="pen" title="Stift">${ico('pen')}<span>Stift</span></button>
            <button class="dv-t" data-t="hl" title="Textmarker">${ico('marker')}<span>Marker</span></button>
            <button class="dv-t" data-t="stamp" title="Musik-Zeichen setzen"><span class="dv-stamp-l">mf</span><span>Zeichen</span></button>
            <button class="dv-t" data-t="shape" title="Linien, Pfeile, Kästen, Gabeln"><span class="dv-shape-l">${shapeIco(SHAPES[4][2])}</span><span>Form</span></button>
            <button class="dv-t" data-t="text" title="Text">${ico('text')}<span>Text</span></button>
            <button class="dv-t" data-t="erase" title="Radierer (auch: zweimal kurz mit dem Stift tippen, Stift-Taste oder Stift-Rückseite)">${ico('eraser')}<span>Radierer</span></button>
            <button class="dv-t" data-t="pick" title="Eingezeichnetes antippen: verschieben, ändern, löschen">${ico('pointer')}<span>Auswahl</span></button>
          </div>
          <div class="dt-c">
            <span class="dv-colors">${COLORS.map((c, i) => `<button class="dv-c${i ? '' : ' on'}" data-c="${c}" style="--c:${c}" title="Farbe"></button>`).join('')}<label class="dv-c dv-own" title="Eigene Farbe"><input type="color" value="#8b5cf6" aria-label="Eigene Farbe"></label></span>
            <button class="dv-b dv-w" data-a="set" title="Stärke, Deckkraft und mehr (auch: Werkzeug noch einmal antippen)"></button>
            <button class="dv-b dv-star" data-a="keep" title="Dieses Werkzeug mit Farbe und Stärke als Favorit merken">☆</button><span class="dv-favs"></span>
          </div>
        </div>
      </div>
      <div class="dv-stamps hidden"></div><div class="dv-set hidden"></div><div class="dv-rub hidden"></div>
      <div class="dv-stamps dv-shapes hidden">${SHAPES.map(([s, t, d]) => `<button data-s="${s}" title="${t}">${shapeIco(d)}</button>`).join('')}</div>
      <div class="dv-pick hidden"><button data-p="less" title="Kleiner">−</button><button data-p="more" title="Größer">+</button><button data-p="text" title="Text ändern">${ico('text')}</button><button data-p="copy" title="Verdoppeln">2×</button><button data-p="clip" title="Kopieren, auch für eine andere Seite (Strg+C)">${ico('copy')}</button><button data-p="cut" title="Ausschneiden (Strg+X)">${ico('cut')}</button><button data-p="left" title="Ein wenig nach links">${ico('left')}</button><button data-p="up" title="Ein wenig nach oben">${ico('up')}</button><button data-p="down" title="Ein wenig nach unten">${ico('down')}</button><button data-p="right" title="Ein wenig nach rechts">${ico('right')}</button><button data-p="del" title="Löschen">${ico('trash')}</button></div>
      <div class="dv-scroll"><div class="dv-pages"></div></div>
      <div class="dv-foot">
        <div class="df-s">
          <button class="dv-b df-set hidden" data-a="back" title="Voriges Stück der Setliste">${ico('prev')}</button>
          <button class="dv-b" data-a="prev" title="Vorherige Seite (←, Bild↑)">${ico('left')}</button>
          <input type="range" min="1" max="1" value="1" aria-label="Seite">
          <button class="dv-b df-n" data-a="overview" title="Alle Seiten"></button>
          <button class="dv-b" data-a="next" title="Nächste Seite (→, Bild↓, Leertaste, Fußpedal)">${ico('right')}</button>
          <button class="dv-b df-set hidden" data-a="song" title="Nächstes Stück der Setliste">${ico('next')}</button>
          <span class="df-z"><button class="dv-b" data-a="zout" title="Kleiner">${ico('zoomout')}</button><button class="dv-b dv-fit" data-a="fit" title="Ganze Seite / Seitenbreite">${ico('expand')}</button><button class="dv-b" data-a="zin" title="Größer">${ico('zoomin')}</button></span>
          <div class="df-pre hidden"></div>
        </div>
        <div class="df-b">
          <button data-a="run" title="Mitlaufen: Begleitung, Tonspur, von selbst blättern">${ico('play')}<span>Mitlaufen</span></button>
          <button data-a="tones" title="Anfangstöne angeben">${ico('fork')}<span>Töne</span></button>
          <button data-a="metro" title="Metronom an / aus">${ico('metro')}<span>Metronom</span></button>
          <button data-a="sets" title="Setliste">${ico('rows')}<span>Setliste</span></button>
          <button class="df-go" data-a="perf" title="Aufführmodus: nur das Blatt. Tippen blättert, alles andere ist gesperrt">${ico('lock')}<span>Aufführen</span></button>
        </div>
      </div>
      <div class="dv-busy hidden">Lädt …</div>`;
    this.scroller = r.querySelector('.dv-scroll');
    this.pagesEl = r.querySelector('.dv-pages');
    for (const b of ['.dv-top', '.dv-foot']) r.querySelector(b).addEventListener('click', (e) => { const a = e.target.closest('[data-a]'); if (a) this.action(a.dataset.a, a); });
    r.querySelector('.dv-tools').addEventListener('click', (e) => {
      const t = e.target.closest('[data-t]');
      if (t) { if (t.dataset.t === 'erase' && performance.now() - (this.rubbed || -1e4) < 400) return; const k = t.dataset.t, same = this.tool === k && performance.now() - (this.rubDown || -1e4) > 1000, open = !this.root.querySelector('.dv-set').classList.contains('hidden'); this.setTool(k); this.rubDown = 0; if (same && this.opt[k]) { this.setPanel(!open); return; } if (k === 'stamp') this.stampPicker(true); if (k === 'shape') this.shapePicker(true); return; }
      const c = e.target.closest('[data-c]');
      if (c) { this.color = c.dataset.c; this.colorOn(); if (this.sel) this.change((a) => { a.c = this.color; }); else if (this.tool === 'none' || this.tool === 'erase') this.setTool('pen'); return; }
      const a = e.target.closest('[data-a]'); if (a) this.action(a.dataset.a, a);
    });
    this.stampDraw(); this.favDraw(); this.bindSet();
    r.querySelector('.dv-own input').oninput = (e) => { this.color = e.target.value; this.colorOn(); if (this.sel) this.change((a) => { a.c = this.color; }); else if (this.tool === 'none' || this.tool === 'erase') this.setTool('pen'); };
    r.querySelector('.dv-stamps').addEventListener('click', (e) => {
      const b = e.target.closest('[data-s]'); if (!b) return; let s = b.dataset.s;
      if (s === '+') { s = (prompt('Eigenes Zeichen (kurzer Text):', '') || '').trim().slice(0, 24); if (!s) return; if (!STAMPS.some((x) => x[0] === s)) localStorage.setItem('cantoro-dv-stamps', JSON.stringify([...ownStamps().filter((x) => x !== s), s].slice(-24))); this.stampDraw(); }
      this.stamp = s; this.stampPicker(false); this.setTool('stamp');
    });
    r.querySelector('.dv-stamps').addEventListener('contextmenu', (e) => { const b = e.target.closest('.own'); if (!b) return; e.preventDefault(); e.stopPropagation(); if (confirm(`Eigenes Zeichen „${b.dataset.s}“ entfernen?`)) { localStorage.setItem('cantoro-dv-stamps', JSON.stringify(ownStamps().filter((x) => x !== b.dataset.s))); this.stampDraw(); } });
    r.querySelector('.dv-favs').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) this.useTool(this.favs()[+b.dataset.i]); });
    r.querySelector('.dv-favs').addEventListener('contextmenu', (e) => { const b = e.target.closest('[data-i]'); if (!b) return; e.preventDefault(); e.stopPropagation(); if (confirm('Diesen Favoriten entfernen?')) { localStorage.setItem('cantoro-dv-favs', JSON.stringify(this.favs().filter((_, i) => i !== +b.dataset.i))); this.favDraw(); } });
    r.querySelector('.dv-shapes').addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (!b) return; this.shape = b.dataset.s; this.shapePicker(false); this.setTool('shape'); if (this.shape === 'clip') this.toast('Ziehe einen Rahmen um die Stelle. Die Kopie kannst du dann verschieben oder auf einer anderen Seite einfügen.', 4000); });
    r.querySelector('.dv-pick').addEventListener('click', (e) => {
      const b = e.target.closest('[data-p]'), k = b && b.dataset.p; if (!k || !this.sel) return; const [p, a] = this.sel;
      if (k === 'del') { this.pushUndo(); this.ann[p] = this.ann[p].filter((x) => x !== a); this.select(null); this.redraw(p); this.save(); }
      else if (k === 'copy') { this.pushUndo(); const n = JSON.parse(JSON.stringify(a)); this.move(n, 0.02, 0.02); this.ann[p].push(n); this.select([p, n]); this.redraw(p); this.save(); }
      else if (k === 'clip' || k === 'cut') this.toClip(k === 'cut');
      else if (/^(left|right|up|down)$/.test(k)) this.nudge(k);
      else if (k === 'text') { const t = prompt('Text:', a.s); if (t && t.trim()) this.change((q) => { q.s = t.trim().slice(0, 200); }); }
      else { const f = k === 'more' ? 1.2 : 1 / 1.2; this.change((q) => { if (q.z) q.z = Math.max(8, Math.min(160, q.z * f)); else { const [x0, y0, x1, y1] = this.box(q), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; q.p = q.p.map((v, i) => +(i % 2 ? cy + (v - cy) * f : cx + (v - cx) * f).toFixed(4)); } }); }
    });
    { let t = 0; const stop = () => clearInterval(t); r.querySelector('.dv-pick').addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-p]'), k = b && b.dataset.p; stop(); if (/^(left|right|up|down)$/.test(k || '')) { let n = 0; t = setInterval(() => { if (++n > 4) this.nudge(k, true); }, 90); } }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) r.querySelector('.dv-pick').addEventListener(n, stop); }
    this.scroller.addEventListener('scroll', () => { this.updatePageNo(); this.lazyRender(); }, { passive: true });
    new ResizeObserver(() => { const s = this.scroller; if (this.penDown || (this.air && this.air.busy())) { this.wait = true; return; } if (this.rec && s.clientWidth && (Math.abs(s.clientWidth - (this.lastW || 0)) > 20 || (this.fit === 'page' && Math.abs(s.clientHeight - (this.lastH || 0)) > 20))) { const at = this.cur || 0, was = this.now; this.layout(); if (this.fit === 'page' || this.paged || was !== this.now) this.goTo(at, 0, true); } }).observe(this.scroller);
    this.keyH = (e) => this.onKey(e); const awake = () => { if (document.hidden || !this.rec) return; for (const t of [60, 900]) setTimeout(() => this.look2(), t); }; document.addEventListener('visibilitychange', awake); addEventListener('pageshow', awake);
    this.bindPen(); this.bindTaps(); this.bindPinch(); this.bindFingers();
  }

  async open(rec) {
    if (this.rec) { this.hold(); this.close(true); }
    this.rec = rec; this.less = 1; this.seen = null; this.moved = null;
    this.ann = rec.ann && typeof rec.ann === 'object' ? JSON.parse(JSON.stringify(rec.ann)) : {};
    this.view = rec.view && typeof rec.view === 'object' ? JSON.parse(JSON.stringify(rec.view)) : {};
    this.undo = []; this.redo = []; this.sel = null; this.clips = new Map();
    this.root.classList.toggle('sheet', !!rec.sheet); this.root.classList.toggle('songtext', !!rec.words);
    this.root.classList.remove('hidden'); if (this.extra) this.setStage(true); // the bare sheet from the first moment on, nothing else is shown before
    clearTimeout(this.busyT); this.busyT = setTimeout(() => this.root.querySelector('.dv-busy').classList.remove('hidden'), this.held ? 500 : 0);
    document.addEventListener('keydown', this.keyH, true);
    this.pagesEl.innerHTML = '';
    this.pages = []; this.src = []; this.pdf = null; this.img = null; this.zoom = 1; this.cur = 0; this.pos = 0; this.half = false;
    this.setTool('none');
    const src = [], mine = () => this.rec === rec;
    try {
      if (rec.sheet) { // notes or a text with chords: engraved into pages (sing.js)
        src.push(...await rec.sheet()); if (!mine()) return;
        if (rec.placed) rec.placed(this);
      } else {
        const q = await this.fetch(rec); if (!mine()) { this.keep(rec, q); return; }
        this.pdf = q.pdf; this.img = q.img; src.push(...q.src);
      }
      this.src = src; this.auto = null;
      if (this.extra && this.extra.ready) { await this.extra.ready(); if (!mine()) return; }
      if (this.goOn && this.goOn.id === rec.id) rec.dvPage = this.goOn.p; this.goOn = null; // after a crash: the page that was open
      this.buildPages(rec.dvPage || 0);
      this.extra && this.extra.opened && this.extra.opened(); if (this.onMove) this.onMove();
    } catch (e) {
      if (!mine()) return;
      this.toast('Dokument konnte nicht geöffnet werden: ' + e.message, 5000);
      this.close();
    } finally {
      if (mine() || !this.rec) { clearTimeout(this.busyT); this.root.querySelector('.dv-busy').classList.add('hidden'); }
    }
  }
  // ----- quick changes from one piece to the next: neighbours in a set list are read before they are needed -----
  stockKey(rec) { const d = rec.data; return `${rec.id}|${(d && d.byteLength) || 0}|${rec.edited || ''}`; }
  // reading a file never waits for ever: after a while a second try with a fresh worker, then an error that is told
  async load(rec) { for (let n = 0; ; n++) { try { return await within(this.read(rec), n ? 40000 : 20000); } catch (e) { if (n || !e.slow) throw e; } } }
  async read(rec) {
    const buf = rec.data instanceof ArrayBuffer ? rec.data : rec.data && rec.data.buffer ? rec.data.buffer : rec.data;
    if (docKind(rec) === 'pdf') {
      const pdf = await openPdf(buf), src = [];
      for (let i = 1; i <= pdf.numPages; i++) { const pg = await pdf.getPage(i), vp = pg.getViewport({ scale: 1 }); src.push({ ratio: vp.width / vp.height, pg }); }
      return { pdf, img: null, src };
    }
    const img = new Image(); img.decoding = 'async';
    await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error('Bild konnte nicht gelesen werden')); img.src = URL.createObjectURL(new Blob([buf], { type: rec.mime || 'image/*' })); });
    return { pdf: null, img, src: [{ ratio: img.naturalWidth / img.naturalHeight, img }] };
  }
  fetch(rec) { const k = this.stockKey(rec), s = this.stock.get(k); if (s) { this.stock.delete(k); return s; } return this.load(rec); }
  keep(rec, q) { this.stock.set(this.stockKey(rec), Promise.resolve(q)); this.thin(3); }
  thin(n) { for (const [k, s] of this.stock) { if (this.stock.size <= n) break; this.stock.delete(k); s.then((q) => this.letGo(q)).catch(() => {}); } }
  letGo(q) { if (q.img && q.img.src.startsWith('blob:')) URL.revokeObjectURL(q.img.src); if (q.pdf) { try { q.pdf.destroy(); } catch (e) { /* ignore */ } } }
  async preload(rec) {
    const k = this.stockKey(rec); if (this.rec && this.stockKey(this.rec) === k) return;
    if (!this.stock.has(k)) { const s = this.load(rec); s.catch(() => this.stock.delete(k)); this.stock.set(k, s); this.thin(3); }
    const s = this.stock.get(k); if (s) await this.prime(rec, (await s).src);
  }
  // the first page (or two) is painted beforehand, in the size it will have
  async prime(rec, src) {
    const l = (((rec.view || {}).pages) || []).filter((q) => !q.off && q.p >= 0 && q.p < src.length), two = this.looks(src) === 'two' && this.scroller.clientWidth > this.scroller.clientHeight;
    for (const q of (l.length ? l : src.map((_, p) => ({ p }))).slice(0, two ? 2 : 1)) {
      const S = src[q.p], rot = ((q.r || 0) % 360 + 360) % 360, c = this.cutOf(q, rec.view || {}), ratio = ((rot % 180 ? 1 / S.ratio : S.ratio) * Math.max(0.05, c[2] - c[0])) / Math.max(0.05, c[3] - c[1]), w = this.pageW(ratio, two ? 2 : 1); if (!(w > 0)) return;
      const h1 = Math.round(w / ratio), d = this.dpr(w, h1), pw = Math.round(w * d), ph = Math.round(h1 * d), k = [pw, ph, rot, c].join(), cv = document.createElement('canvas'); if (S.pre && S.pre.k === k) continue;
      await this.paint(cv, S, rot, c, pw, ph); S.pre = { k, cv };
    }
  }
  // how sharp a page of w × h is painted: as the screen shows it, but never more than a device can hold
  dpr(w = 0, h = 0) { const d = Math.min(window.devicePixelRatio || 1, 2.5), most = (TOUCH ? 8e6 : 16e6) * (this.less || 1); return w * h * d * d > most ? Math.sqrt(most / (w * h)) : d; }
  // the page that was there stays until the next one is painted
  hold() {
    const sc = this.scroller, R = sc.getBoundingClientRect(); this.unhold(true); if (!R.width) return; const cv = document.createElement('canvas'), d = Math.min(this.dpr(), 2), g = cv.getContext('2d'); let n = 0;
    cv.className = 'dv-hold'; cv.width = Math.round(R.width * d); cv.height = Math.round(R.height * d); cv.style.cssText = `left:${sc.offsetLeft}px;top:${sc.offsetTop}px;width:${R.width}px;height:${R.height}px`; g.scale(d, d);
    for (const P of this.pages) {
      if (!P.cv.width || P.el.classList.contains('dv-off') || !this.onScreen(P)) continue; const r = P.el.getBoundingClientRect(), cut = parseFloat(P.el.style.getPropertyValue('--cut')) / 100 || 0.5, C = P.el.classList; g.save(); g.beginPath();
      g.rect(r.left - R.left, r.top - R.top + (C.contains('dv-low') ? cut * r.height : 0), r.width, r.height * (C.contains('dv-low') ? 1 - cut : C.contains('dv-next2') ? cut : C.contains('dv-over') ? 0.5 : 1)); g.clip();
      g.fillStyle = '#fff'; g.fillRect(r.left - R.left, r.top - R.top, r.width, r.height); g.drawImage(P.cv, r.left - R.left, r.top - R.top, r.width, r.height); if (P.mk.width) { g.globalCompositeOperation = 'multiply'; g.drawImage(P.mk, r.left - R.left, r.top - R.top, r.width, r.height); g.globalCompositeOperation = 'source-over'; } if (P.an.width) g.drawImage(P.an, r.left - R.left, r.top - R.top, r.width, r.height); g.restore(); n++;
    }
    if (!n) return; this.held = cv; this.root.appendChild(cv); this.heldT = setTimeout(() => this.unhold(), 8000);
  }
  unhold(now = false) { const h = this.held; clearTimeout(this.heldT); if (!h) return; this.held = null; if (now) h.remove(); else { h.classList.add('go'); setTimeout(() => h.remove(), 180); } }
  // the pages in the order, turned and cut as the user wants them; without own order all pages of the file
  // what is shown of a page: cut by hand, or the white margins taken off by itself (stage.js finds them)
  cutOf(q, v = this.view) { if (q.c) return q.c; const b = this.trims && this.trims(v) ? ((v === this.view && this.auto) || (v.auto && v.auto.v === 2 ? v.auto : {}))[q.p] : null; return b ? turned(b, q.r || 0) : [0, 0, 1, 1]; }
  // new margins for pages that are already standing there; the place being read stays where it is
  recut(list) {
    const at = this.pages[this.cur || 0], sc = this.scroller, d = at && at.h ? (sc.scrollTop - at.el.offsetTop) / at.h : 0; let n = 0;
    for (const P of this.pages) if (!P.q.c && list.includes(P.src)) { const c = this.cutOf(P.q); if (c.join() === P.c.join()) continue; P.c = c; P.cw = c[2] - c[0]; P.ch = c[3] - c[1]; P.ratio = ((P.rot % 180 ? 1 / P.own : P.own) * P.cw) / P.ch; P.auto = true; P.rendered = 0; P.gapK = null; n++; }
    if (!n) return; this.restoring = true; this.layout(); this.placePins(); if (!this.paged && at) sc.scrollTop = at.el.offsetTop + d * at.h; this.restoring = false; this.lazyRender();
  }
  pageList() { const n = this.src.length, l = (this.view.pages || []).filter((q) => q.p >= 0 && q.p < n); return l.some((q) => !q.off) ? l : this.src.map((_, p) => ({ p })); }
  buildPages(at = this.cur || 0) {
    this.pagesEl.innerHTML = ''; this.pages = [];
    for (const q of this.pageList()) if (!q.off) this.addPage(q);
    this.placePins();
    const i = Math.max(0, Math.min(this.pages.length - 1, at));
    this.restoring = true; this.now = this.looks(); this.pos = this.now === 'two' ? i - (i % 2) : i; this.half = false; this.layout(); this.restoring = false;
    if (i) this.goTo(i, 0, true); else this.scroller.scrollTop = 0;
  }
  saveView(patch) { Object.assign(this.view, patch); for (const k in this.view) if (this.view[k] == null) delete this.view[k]; this.dirtyView = true; this.save(); }
  close(next = false) {
    this.extra && this.extra.closing && this.extra.closing();
    this.flush();
    document.removeEventListener('keydown', this.keyH, true);
    if (!next) { this.unhold(true); this.root.classList.add('hidden'); this.setStage(false); }
    this.pagesEl.innerHTML = '';
    if (this.painting && this.painting.task) { try { this.painting.task.cancel(); } catch (e) { /* done */ } }
    if ((this.pdf || this.img) && this.src.length) { const q = { pdf: this.pdf, img: this.img, src: this.src }; this.keep(this.rec, q); } if (!next) this.thin(1); // the last piece stays at hand: opened again it is there at once
    this.pdf = null; this.img = null; this.pages = [];
    const rec = this.rec; this.rec = null;
    if (!next && this.onClose) this.onClose(rec);
  }
  get open_() { return !!this.rec; }

  // what is shown now: the way chosen, or on a big screen held sideways two pages side by side (pair, set in stage.js)
  looks(src = this.src) {
    const s = this.scroller, W = s.clientWidth, H = s.clientHeight; if (!W) return this.now || this.mode; if (this.solo || !this.pair || !this.pair() || W <= H || W < 800 || H < 480) return this.mode;
    const l = src === this.src ? this.pageList().filter((q) => !q.off) : src.map((_, p) => ({ p })), wide = l.filter((q) => ((q.r || 0) % 180 ? 1 / src[q.p].ratio : src[q.p].ratio) > 1.05).length; return l.length > 1 && wide < l.length / 2 ? 'two' : this.mode; // pages lying across are wide enough alone
  }
  get paged() { return (this.now || this.mode) !== 'scroll'; }
  get halves() { return /^(half|split)$/.test(this.now || this.mode); }
  addPage(q) {
    const i = this.pages.length, S = this.src[q.p], rot = ((q.r || 0) % 360 + 360) % 360, c = this.cutOf(q);
    const el = document.createElement('div');
    el.className = 'dv-page-el dv-wait';
    const cv = document.createElement('canvas'); cv.className = 'dv-cv';
    const an = document.createElement('canvas'); an.className = 'dv-an';
    const mk = document.createElement('canvas'); mk.className = 'dv-mk'; mk.width = mk.height = 0; // the marker: only tints the page below, black stays black
    el.append(cv, mk, an); cv.addEventListener('contextrestored', () => this.look2()); el.addEventListener('click', () => { if (el.classList.contains('dv-bad')) this.look2(); });
    this.pagesEl.appendChild(el);
    const cw = Math.max(0.05, c[2] - c[0]), ch = Math.max(0.05, c[3] - c[1]);
    const P = { i, q, auto: !q.c && c.join() !== '0,0,1,1', src: q.p, rot, c, cw, ch, el, cv, an, mk, own: S.ratio, ratio: ((rot % 180 ? 1 / S.ratio : S.ratio) * cw) / ch, S, rendered: 0 };
    this.pages.push(P);
    this.bindDraw(P);
  }
  // a point of the file's page → where it stands on the shown page (0..1), and back
  fwd(P, x, y) { const [a, b] = P.rot === 90 ? [1 - y, x] : P.rot === 180 ? [1 - x, 1 - y] : P.rot === 270 ? [y, 1 - x] : [x, y]; return [(a - P.c[0]) / P.cw, (b - P.c[1]) / P.ch]; }
  inv(P, u, v) { const a = u * P.cw + P.c[0], b = v * P.ch + P.c[1]; return P.rot === 90 ? [b, 1 - a] : P.rot === 180 ? [1 - a, 1 - b] : P.rot === 270 ? [1 - b, a] : [a, b]; }
  pageW(ratio, cols = 1, zoom = 1) { const W = this.scroller.clientWidth, H = this.scroller.clientHeight, room = (W - 16 - (cols - 1) * 4) / cols; return Math.round((this.fit === 'page' && H ? Math.min(room, (H - (this.paged ? 8 : 20)) * ratio) : Math.min(room, 1400)) * zoom); }
  layout() {
    const W = this.scroller.clientWidth;
    if (!W) return;
    this.lastW = W; const now = this.looks(); if (now !== this.now) { const at = this.cur || 0; this.now = now; this.half = false; this.pos = now === 'two' ? at - (at % 2) : at; }
    const H = this.scroller.clientHeight, paged = this.paged; this.lastH = H;
    this.root.classList.toggle('paged', paged); this.root.classList.toggle('zoomed', this.zoom > 1.01); this.root.dataset.mode = now;
    this.root.querySelector('.dv-fit').textContent = this.fit === 'page' ? '↔' : '↕';
    this.root.querySelector('.dv-fit').title = this.fit === 'page' ? 'Seitenbreite' : 'Ganze Seite';
    this.cols = now === 'two' && W > H && this.pages.length > 1 ? 2 : 1;
    for (const P of this.pages) {
      const w = this.pageW(P.ratio, this.cols, this.zoom);
      P.w = w; P.h = Math.round(w / P.ratio);
      P.el.style.width = w + 'px'; P.el.style.height = P.h + 'px';
      if (!this.live && P.rendered !== w) P.rendered = 0;
    }
    this.show();
    if (this.live) return;
    this.lazyRender();
    this.updatePageNo();
  }
  // page by page: only the current page (or two, or the next one coming in from the top) is on the screen
  show() {
    for (const P of this.pages) {
      const on = !this.paged || (P.i >= this.pos && P.i < this.pos + this.cols), over = this.paged && this.half && P.i === this.pos + 1;
      const sp = this.now === 'split'; P.el.classList.toggle('dv-off', !on && !over); P.el.classList.toggle('dv-over', over && !sp); P.el.classList.toggle('dv-next2', over && sp); P.el.classList.toggle('dv-low', on && sp && this.half && this.cols === 1);
    }
    const cut = this.now === 'split' && this.half && this.cols === 1; this.pagesEl.classList.toggle('dv-split', cut); if (cut) this.cutSplit();
  }
  // where a page is cut: in the white between two lines of notes, as close to the middle as possible
  gap(P, from, to) {
    const k = P.rendered && P.cv.width ? `${from}|${to}|${P.cv.width}` : ''; if (!k) return (from + to) / 2; if (P.gapK === k) return P.gapV;
    const c = document.createElement('canvas'), w = c.width = 90, h = c.height = 700, g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(P.cv, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data, a = Math.round(from * h), b = Math.round(to * h), ink = []; for (let y = a; y <= b; y++) { let s = 0; for (let x = 0; x < w; x++) s += 255 - d[(y * w + x) * 4 + 1]; ink.push(s / 255); }
    let best = 1e9, at = 0; for (let i = 0; i < ink.length; i++) { let s = 0; for (let j = -5; j <= 5; j++) s += ink[Math.max(0, Math.min(ink.length - 1, i + j))]; s += Math.abs(i - (ink.length - 1) / 2) * 0.02; if (s < best) { best = s; at = i; } }
    P.gapK = k; return (P.gapV = (a + at) / h);
  }
  cutSplit() {
    const A = this.pages[this.pos], B = this.pages[this.pos + 1]; if (!A || !B) return;
    const a = this.gap(A, 0.4, 0.6), low = (1 - a) * A.h, room = Math.max(this.scroller.clientHeight - 12, A.h), most = Math.min(0.62, (room - low) / B.h), b = this.gap(B, Math.min(0.38, most - 0.06), most);
    A.el.style.setProperty('--cut', (a * 100).toFixed(2) + '%'); B.el.style.setProperty('--cut', (b * 100).toFixed(2) + '%'); B.el.style.setProperty('--low', Math.round(low + 4) + 'px');
    this.pagesEl.style.setProperty('--sh', Math.round(low + b * B.h + 8) + 'px'); this.pagesEl.style.setProperty('--sw', Math.max(A.w, B.w) + 'px');
  }
  visiblePages() {
    const near = (a, b) => Math.abs(a.i - this.pos) - Math.abs(b.i - this.pos) || b.i - a.i;
    // two turns ahead and one back stand there ready painted
    if (this.paged) return this.pages.filter((P) => P.i >= this.pos - this.cols && P.i < this.pos + (this.cols === 2 && TOUCH ? 2 : 3) * this.cols).sort(near);
    const top = this.scroller.scrollTop, bot = top + this.scroller.clientHeight, mid = (top + bot) / 2, far = (P) => Math.abs(P.el.offsetTop + P.h / 2 - mid);
    const H = bot - top; return this.pages.filter((P) => P.el.offsetTop + P.h > top - Math.max(400, H) && P.el.offsetTop < bot + Math.max(400, H * 2)).sort((a, b) => far(a) - far(b));
  }
  lazyRender() {
    const vis = this.visiblePages(); if (this.seen !== this.cur) { if (this.seen != null) { const t = performance.now(); this.fast = t - (this.moved || -1e4) < 700; this.moved = t; } this.seen = this.cur; } for (const P of vis) this.rough(P);
    // one page after the other, the one being looked at first; a page nobody looks at any more is dropped halfway
    const top = vis.find((P) => P.rendered !== P.w && this.onScreen(P)); if (this.painting && top && this.painting !== top && (this.painting.spare || this.painting.el && !this.onScreen(this.painting)) && this.painting.task) { try { this.painting.task.cancel(); } catch (e) { /* done */ } }
    this.pump();
    // pages far away give their memory back
    let left = TOUCH ? 45e6 : 120e6; const px = (P) => P.cv.width * P.cv.height + P.an.width * P.an.height + P.mk.width * P.mk.height; for (const P of vis) left -= px(P);
    for (const P of this.pages.filter((P) => P.cv.width && P.w && !vis.includes(P)).sort((a, b) => Math.abs(a.i - this.cur) - Math.abs(b.i - this.cur))) { left -= px(P); if (left < 0 || Math.abs(P.i - this.cur) > 6) this.drop(P); }
  }
  drop(P) { P.rendered = 0; P.rough = false; if (!P.task) this.tidy(P.S); P.el.classList.add('dv-wait'); P.cv.width = P.cv.height = P.an.width = P.an.height = P.mk.width = P.mk.height = 0; }
  onScreen(P) { if (this.paged) return P.i >= this.pos && P.i < this.pos + Math.max(this.cols, this.half ? 2 : 1); const a = this.scroller.scrollTop; return P.el.offsetTop + P.h > a && P.el.offsetTop < a + this.scroller.clientHeight; }
  async pump() {
    if (this.pumping) return; this.pumping = true; try { await this.pumpAll(); } finally { this.pumping = false; }
  }
  async pumpAll() {
    for (;;) {
      const P = this.live ? null : this.visiblePages().filter((q) => q.rendered !== q.w && q.bad !== q.w && (this.onScreen(q) || !this.penBusy())).sort((a, b) => this.onScreen(b) - this.onScreen(a))[0];
      if (!P) { if (!await this.makeSmall()) return; continue; }
      const calm = (this.fast ? (P.rough ? 420 : 60) : P.rough && !this.onScreen(P) ? 250 : 0) - (performance.now() - (this.moved || -1e4)); if (calm > 0) { await new Promise((r) => setTimeout(r, calm)); continue; } // while pages fly past none of them is painted
      this.painting = P; try { await within(this.renderPage(P), (this.patience || 15000) * (1 + (P.fail || 0))); } catch (e) { await this.stuck(P); } if (P.err) { P.err = false; await this.failed(P, P.w); } this.painting = null;
      await new Promise((r) => setTimeout(r)); // taps in between are answered at once
    }
  }
  // ----- a small picture of every page, made while nothing else is to do: it stands there at once when pages are turned, the
  // sharp one follows. Scans of 600 dpi take seconds to unpack. With it the piece stays readable even if the PDF part fails -----
  async makeSmall() {
    if (!this.rec || !(this.pdf || this.rec.sheet) || document.hidden || this.live || this.penBusy()) return false; const at = (this.pages[this.cur || 0] || {}).src || 0, dist = (i) => (i >= at ? i - at : (at - i) * 2);
    const next = this.src.map((S, i) => i).filter((i) => !this.src[i].pic && !this.src[i].dull && dist(i) < 40).sort((a, b) => dist(a) - dist(b))[0]; if (next == null) return false;
    const S = this.src[next], w = Math.round(SMALL * Math.min(1, Math.sqrt(S.ratio / 0.7))), job = { spare: true }, cv = document.createElement('canvas'); this.painting = job;
    try { await within(this.paint(cv, S, 0, [0, 0, 1, 1], w, Math.round(w / S.ratio), job), 20000); await this.snap(S, cv); } catch (e) { if (!e || e.name !== 'RenderingCancelledException') { S.dull = true; try { if (job.task) job.task.cancel(); } catch (x) { /* done */ } if (e && e.slow) await this.revive(); } }
    if (!this.pages.some((P) => P.S === S && P.rendered)) this.tidy(S); cv.width = cv.height = 0; this.painting = null; await new Promise((r) => setTimeout(r, 60)); return true;
  }
  tidy(S) { try { if (S.pg) S.pg.cleanup(); } catch (e) { /* still in use */ } } // the unpacked pictures of a page are big
  snap(S, cv) { return new Promise((ok) => cv.toBlob((b) => { if (b) S.pic = b; else S.dull = true; ok(); }, 'image/jpeg', 0.82)); }
  small(S, from) { const w = Math.min(from.width, SMALL), c = document.createElement('canvas'); c.width = w; c.height = Math.round((w * from.height) / from.width); c.getContext('2d').drawImage(from, 0, 0, c.width, c.height); this.snap(S, c); }
  async rough(P) {
    if (P.rough || P.roughing || !P.S.pic || !P.el.classList.contains('dv-wait')) return; P.roughing = true;
    try {
      const img = await createImageBitmap(P.S.pic), tmp = document.createElement('canvas'), pw = Math.max(40, Math.min(Math.round(P.w * this.dpr(P.w, P.h)), Math.round(SMALL * P.cw))); await this.paint(tmp, { img }, P.rot, P.c, pw, Math.round((pw * P.h) / P.w)); img.close();
      if (!P.el.classList.contains('dv-wait') || !this.pages.includes(P)) return; P.cv.width = tmp.width; P.cv.height = tmp.height; P.cv.getContext('2d').drawImage(tmp, 0, 0); P.rough = true; P.el.classList.remove('dv-wait'); this.drawAnn(P); if (this.held && this.onScreen(P)) this.unhold();
    } catch (e) { console.warn(e); } finally { P.roughing = false; }
  }
  // a page that does not get ready must not hold up the others: its painting is given up and the file is read again
  async stuck(P) { try { if (P.task) P.task.cancel(); } catch (e) { /* done */ } P.task = null; P.rendered = 0; await this.failed(P, P.w); }
  async failed(P, w) {
    P.fail = (P.fail || 0) + 1; if (!this.rec || !this.pages.includes(P)) return;
    for (const q of this.pages) if (q !== P && q.rendered && !this.onScreen(q)) this.drop(q); this.thin(0); // memory first
    if (P.fail > 1) this.less = Math.max(0.2, (this.less || 1) * 0.6); if (P.fail > 3) { P.bad = w; P.el.classList.add('dv-bad'); return; } await this.revive();
  }
  async revive() {
    const rec = this.rec, old = this.pdf; if (!old) return;
    try { const q = await within(this.read(rec), 20000); if (this.rec !== rec || this.pdf !== old) { this.letGo(q); return; } this.src.forEach((S, i) => { if (q.src[i]) S.pg = q.src[i].pg; }); this.pdf = q.pdf; this.letGo({ pdf: old }); } catch (e) { console.warn('Neu lesen:', e); }
  }
  // pictures the system has thrown away while another app was in front are painted again
  look2() { let n = 0; for (const P of this.pages) if (P.cv.width) { let ok = true; try { const g = P.cv.getContext('2d'); ok = !(g.isContextLost && g.isContextLost()) && g.getImageData(P.cv.width >> 1, P.cv.height >> 1, 1, 1).data[3] > 0; } catch (e) { ok = false; } if (!ok) { if (P.task) { P.rough = false; P.cv.width = P.cv.height = 0; P.el.classList.add('dv-wait'); } else this.drop(P); n++; } } for (const P of this.pages) if (P.bad) { P.bad = 0; P.fail = 0; P.el.classList.remove('dv-bad'); n++; } if (this.rec) this.lazyRender(); return n; }
  // paints a page of the file, turned and cut, into a canvas of pw × ph
  async paint(cv, S, rot, c, pw, ph, P = null) {
    const cw = c[2] - c[0], ch = c[3] - c[1], pic = S.load ? await S.load() : S.img;
    cv.width = pw; cv.height = ph;
    const g = cv.getContext('2d'); if (!g) throw new Error('zu wenig Speicher');
    if (S.pg) {
      const rotation = (S.pg.rotate + rot) % 360, v1 = S.pg.getViewport({ scale: 1, rotation }), scale = pw / (v1.width * cw);
      const task = S.pg.render({ canvasContext: g, viewport: S.pg.getViewport({ scale, rotation, offsetX: -c[0] * v1.width * scale, offsetY: -c[1] * v1.height * scale }), background: '#ffffff' });
      if (P) P.task = task;
      await task.promise;
    } else {
      const RW = pw / cw, RH = ph / ch, side = rot % 180;
      g.fillStyle = '#fff'; g.fillRect(0, 0, pw, ph);
      g.translate(-c[0] * RW + RW / 2, -c[1] * RH + RH / 2); g.rotate((rot * Math.PI) / 180);
      const w = side ? RH : RW, h = side ? RW : RH; g.drawImage(pic, -w / 2, -h / 2, w, h);
      if (S.hi) { g.globalCompositeOperation = 'multiply'; g.fillStyle = '#ffe27a'; for (const [x, y, a, b] of S.hi) g.fillRect((x - 0.5) * w, (y - 0.5) * h, a * w, b * h); g.globalCompositeOperation = 'source-over'; } // the own voice
      g.setTransform(1, 0, 0, 1, 0, 0);
    }
  }
  async renderPage(P) {
    const w = P.w, h = P.h;
    P.rendered = w;
    const dpr = this.dpr(w, h);
    const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    try {
      if (P.task) { try { P.task.cancel(); } catch (e) { /* ignore */ } }
      let tmp = P.S.pre && P.S.pre.k === [pw, ph, P.rot, P.c].join() ? P.S.pre.cv : null; P.S.pre = null;
      if (!tmp) { tmp = document.createElement('canvas'); await this.paint(tmp, P.S, P.rot, P.c, pw, ph, P); }
      P.task = null;
      if (P.rendered !== w) return; // re-laid out meanwhile
      P.cv.width = pw; P.cv.height = ph;
      P.cv.getContext('2d').drawImage(tmp, 0, 0); P.el.classList.remove('dv-wait'); P.rough = false; if ((P.S.pg || P.S.load) && !P.S.hi && !P.S.pic && !P.rot && P.c.join() === '0,0,1,1' && pw >= 700) this.small(P.S, tmp); if (this.mode === 'split' && this.half && (P.i === this.pos || P.i === this.pos + 1)) this.cutSplit();
    } catch (e) { if (P.rendered === w) P.rendered = 0; if (e && e.name !== 'RenderingCancelledException') { console.warn(e); P.err = true; } return; }
    P.fail = 0; P.an.width = P.an.height = P.mk.width = P.mk.height = 0; // room for marks only where there are some
    this.drawAnn(P); if (this.held && this.pages.includes(P) && this.onScreen(P)) this.unhold();
  }
  // the current page as a sharp picture for the note recognition (about 1800 px wide, white background)
  async pageImage(i = this.srcNow()) {
    const S = this.src[i];
    if (!S) return null;
    const c = document.createElement('canvas');
    const W = 1800;
    try {
      if (S.pg) {
        const vp1 = S.pg.getViewport({ scale: 1 });
        const vp = S.pg.getViewport({ scale: W / vp1.width });
        c.width = Math.round(vp.width); c.height = Math.round(vp.height);
        await S.pg.render({ canvasContext: c.getContext('2d'), viewport: vp, background: '#ffffff' }).promise;
      } else if (this.img) {
        const sc = Math.min(1, 2400 / this.img.naturalWidth);
        c.width = Math.round(this.img.naturalWidth * sc); c.height = Math.round(this.img.naturalHeight * sc);
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
        g.drawImage(this.img, 0, 0, c.width, c.height);
      } else return null;
    } catch (e) { this.toast('Seite konnte nicht gelesen werden: ' + e.message, 3000); return null; }
    return c;
  }
  srcNow() { const P = this.pages[this.cur || 0]; return P ? P.src : 0; }
  updatePageNo() {
    if (!this.pages.length) return;
    let cur = 0;
    if (this.paged) cur = Math.min(this.pos + (this.half ? 1 : 0), this.pages.length - 1);
    else { const mid = this.scroller.scrollTop + this.scroller.clientHeight * 0.35; if (this.scroller.scrollTop > 2) for (const P of this.pages) if (P.el.offsetTop <= mid) cur = P.i; }
    const was = this.cur; this.cur = cur;

    if (this.extra && this.extra.pageNo) this.extra.pageNo(cur);
    if (this.rec && !this.restoring && this.rec.dvPage !== cur) { this.rec.dvPage = cur; this.dirtyMeta = true; }
    if (was !== cur && !this.restoring && this.extra && this.extra.turned) this.extra.turned(cur);
    if (this.onMove && !this.restoring) this.onMove();
  }
  // shows page i; y (0..1) is the place on it that has to be seen
  goTo(i, y = 0, now = false) {
    const P = this.pages[Math.max(0, Math.min(this.pages.length - 1, i))]; if (!P) return;
    if (this.paged) { this.pos = this.cols === 2 ? P.i - (P.i % 2) : P.i; this.half = false; this.show(); this.scroller.scrollTop = Math.max(0, P.el.offsetTop + y * P.h - this.scroller.clientHeight * 0.3); }
    else this.scroller.scrollTo({ top: Math.max(0, P.el.offsetTop - 8 + (y ? y * P.h - this.scroller.clientHeight * 0.25 : 0)), behavior: now ? 'auto' : 'smooth' });
    this.updatePageNo(); this.lazyRender();
  }
  // one step on or back. Returns false at the end of the piece
  step(d) {
    const n = this.pages.length;
    if (this.halves && this.cols === 1) {
      if (d > 0) { if (this.half) { this.half = false; this.pos++; } else if (this.pos + 1 < n) this.half = true; else return false; }
      else if (this.half) this.half = false; else if (this.pos > 0) { this.pos--; this.half = true; } else return false;
    } else { const p = d < 0 && this.pos > 0 ? Math.max(0, this.pos - this.cols) : this.pos + d * this.cols; if (p < 0 || p >= n) return false; this.pos = p; }
    this.show(); this.scroller.scrollTop = d > 0 || this.scroller.scrollHeight <= this.scroller.clientHeight + 2 ? 0 : this.scroller.scrollHeight;
    this.updatePageNo(); this.lazyRender(); return true;
  }
  turn(d) {
    if (this.remote && this.remote(d)) return; // several devices side by side (js/paar.js)
    // turned again while the sheet is still rolling: it is there at once, so that no turn gets lost
    const sc = this.scroller, on = this.aim && performance.now() - this.aim.t < 600 ? this.aim : null; if (on) { sc.scrollTo({ top: on.y, behavior: 'instant' }); if (!this.paged) this.updatePageNo(); } this.aim = null;
    const roll = (y) => { y = Math.max(0, Math.min(sc.scrollHeight - sc.clientHeight, y)); this.aim = { y, t: performance.now() }; sc.scrollTo({ top: y, behavior: on ? 'instant' : 'smooth' }); }, P = this.pages[this.cur || 0];
    if (!P) return;
    const viewBottom = sc.scrollTop + sc.clientHeight, H = sc.clientHeight * 0.85;
    if (this.paged) {
      if (d > 0 && viewBottom < sc.scrollHeight - 30) { roll(sc.scrollTop + H); return; }
      if (d < 0 && sc.scrollTop > 30) { roll(sc.scrollTop - H); return; }
      if (!this.step(d)) this.atEnd(d);
      return;
    }
    if (d > 0 && P.el.offsetTop + P.h > viewBottom + 30) { roll(sc.scrollTop + H); return; }
    if (d < 0 && P.el.offsetTop < sc.scrollTop - 30) { roll(sc.scrollTop - H); return; }
    const i = P.i + d; if (i < 0 || i >= this.pages.length) this.atEnd(d); else { this.goTo(i, 0, !!on); this.aim = { y: Math.max(0, this.pages[i].el.offsetTop - 8), t: performance.now() }; }
  }
  atEnd(d) { if (this.onEnd) this.onEnd(d); }
  setMode(m) { const at = this.cur || 0; this.mode = m; localStorage.setItem('cantoro-dv-mode', m); this.half = false; this.now = this.looks(); this.pos = this.now === 'two' ? at - (at % 2) : at; this.layout(); this.goTo(at, 0, true); }
  // stage: nothing but the sheet. A tap in the middle brings the controls back
  // Two layers may lie over it: the overview (over: where am I, what sounds) and the drawing tools (edit). In the performance
  // mode everything but turning is locked
  setEdit(on, tool = null) {
    on = !!on; if (this.perf && on || !!this.edit === on) return; if (on && this.over) this.setOver(false);
    this.edit = on; clearTimeout(this.penT); this.setPenOnly(on && this.penNear()); this.penShut = on ? 0 : performance.now(); this.root.classList.toggle('edit', on); this.setTool(on ? tool || this.lastTool || 'pen' : 'none'); if (this.extra && this.extra.edited) this.extra.edited(on);
  }
  // ----- the pen -----
  // over the sheet or on it a moment ago: what touches the glass now is the palm
  /** the pen writes, rubs or is over the sheet: nothing that costs time may start now. With the S Pen's button held Chrome reports no touch */
  penBusy(ms = 850) { return this.penNear(ms) || !!(this.air && this.air.busy()); }
  penNear(ms = 700) { return this.penDown || performance.now() - this.penAt < ms; }
  setPenOnly(on) { this.penOnly = !!on; this.root.classList.toggle('pen-only', this.penOnly); }
  penOpens() { return !this.edit && !this.perf && this.tool === 'none' && !(this.extra && this.extra.penStay && this.extra.penStay()); }
  /** the pen has begun: the tools come with it, right after the first dot is painted. They lie over the sheet, nothing moves.
   *  Not where they would open under the pen (the next stroke would hit a button): there they wait until it rests */
  penOpen(y) {
    if (!this.penOpens()) return; const r = this.root.getBoundingClientRect(); if (y < r.top + 90 || y > r.bottom - 150) return;
    requestAnimationFrame(() => { if (!this.rec || !this.penOpens()) return; const at = this.rubP; this.setEdit(true, 'pen'); if (at) this.rubAt({ clientX: at[0], clientY: at[1] }); }); // the ring of the eraser stays
  }
  bindPen() {
    const sc = this.scroller; let over = 0, away = 0;
    const near = (on) => this.root.classList.toggle('pen-near', on);
    const seen = (e) => {
      if (e.pointerType !== 'pen') return; const t = performance.now(), gone = t - this.penAt > 700; this.penAt = t; near(true); clearTimeout(away); away = setTimeout(() => { near(this.penDown); if (!this.penBusy() && this.rec) this.lazyRender(); }, 900);
      const J = this.painting; if (gone && J && J.task && (J.spare || (J.el && !this.onScreen(J)))) try { J.task.cancel(); } catch (x) { /* done */ } // painted in advance: later
      if (e.type === 'pointerdown') { if (this.palm) this.palm(); this.penDown = true; this.live = false; clearTimeout(this.penT); } else if (!e.buttons) this.penDown = false;
      if (this.edit && !this.penOnly) this.setPenOnly(true);
      if (e.type === 'pointermove' && !e.buttons && !this.penDown) { // held over the sheet: the layer opens before the first stroke
        if (gone) { over = t; if (t - (this.penShut || 0) > 1500) this.penShut = 0; } else if (!this.penShut && over && t - over > 180 && this.penOpens()) { over = 0; this.setEdit(true, 'pen'); }
      }
    };
    for (const n of ['pointerdown', 'pointermove', 'pointerup']) sc.addEventListener(n, (e) => { seen(e); if (e.pointerType === 'pen') this.root.classList.toggle('pen-rub', rubs(e) || this.air.busy()); }, true);
    // the S Pen's button in Chrome on Android (stiftknopf.js): rubs out while it is held, a click in the air changes the tool
    let at = null, box = new Map(); const rect = (P) => { let r = box.get(P); if (!r) box.set(P, r = P.an.getBoundingClientRect()); return r; }; // read once per rub: nothing moves meanwhile, and reading after every move of the ring costs a new layout each time
    const page = (e) => this.pages.find((P) => { if (!P.rendered) return false; const r = rect(P); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; });
    this.air = penButton(sc, {
      on: () => !!this.rec && !this.perf && this.opt.erase.btn !== 'none',
      aim: (e) => this.rubAt(e), hide: () => this.rubAt(null), lift: () => { at = null; }, did: () => this.erasing, back: () => { this.doUndo(); this.redo = []; this.erasing = false; },
      start: () => { this.erasing = false; at = null; box.clear(); this.root.classList.add('pen-rub'); },
      rub: (e) => {
        if (!this.edit) this.penOpen(e.clientY); this.rubAt(e); const P = page(e); if (!P) { at = null; return; } const b = rect(P), [x, y] = this.inv(P, (e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height), R = this.rubR(P), o = at && at.P === P ? at : { x, y };
        const n = Math.min(40, Math.ceil(Math.hypot(x - o.x, (y - o.y) / P.own) / (R * 0.8))) || 1; for (let j = 1; j <= n; j++) this.eraseAt(P, o.x + ((x - o.x) * j) / n, o.y + ((y - o.y) * j) / n); at = { P, x, y };
      },
      end: () => { if (this.erasing) this.save(); this.erasing = false; at = null; this.rubAt(null); this.root.classList.remove('pen-rub'); },
      click: () => {
        const T = this.opt.erase.btn, to = this.edit && this.tool === T ? (T !== 'pen' && /^(pen|hl)$/.test(this.lastTool) && this.lastTool !== T ? this.lastTool : 'pen') : T;
        if (this.edit) this.setTool(to); else { this.setEdit(true, to); this.setPenOnly(true); } this.toast(to === 'erase' ? 'Radierer' : to === 'hl' ? 'Marker' : 'Stift', 900);
      },
    });
    // for pens without a button (Apple Pencil): the eraser works as long as a finger holds its button
    const rb = this.root.querySelector('.dv-t[data-t=erase]'); let held = 0, was = '';
    rb.addEventListener('pointerdown', () => { held = performance.now(); was = this.tool === 'erase' ? '' : this.tool; if (was) { this.setTool('erase'); this.rubDown = held; } });
    for (const n of ['pointerup', 'pointercancel']) rb.addEventListener(n, () => { if (was && was !== 'none' && performance.now() - held > 450) { const t = was; setTimeout(() => this.setTool(t), 0); this.rubbed = performance.now(); } });
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { if (e.pointerType === 'pen') { this.penDown = false; this.penUp = performance.now(); } }, true);
    // while the pen writes the browser must not start to move the sheet: that would end the stroke
    sc.addEventListener('touchstart', (e) => { if ((this.penOnly || this.penNear() || (e.touches[0] && e.touches[0].touchType === 'stylus')) && !e.target.closest('.dv-pin, .dv-sb') && e.cancelable) e.preventDefault(); }, { passive: false, capture: true });
    sc.addEventListener('contextmenu', (e) => { if (this.penOnly || this.penNear()) { e.preventDefault(); e.stopPropagation(); } }, true);
  }
  setOver(on) { if (on) this.setEdit(false); this.over = on; this.root.classList.toggle('over', on); if (this.extra && this.extra.over) this.extra.over(on); }
  setPerf(on) { if (this.perf === on) return; this.setEdit(false); if (on) this.setStage(true); this.perf = on; this.root.classList.toggle('perf', on); if (on) { this.setOver(false); if (this.zoom !== 1) this.setZoom(1); this.toast('Aufführmodus: Tippen blättert weiter, am linken Rand zurück. Der Knopf unten rechts zeigt die Schnellwahl.', 4500); } else this.toast('Aufführmodus beendet', 1200); if (this.extra && this.extra.perfed) this.extra.perfed(on); }
  /** out of the sheet: straight back to the files */
  leave() { if (this.perf) this.setPerf(false); if (this.extra) this.extra.files(); else this.setStage(false); }
  setStage(on) { if (this.stage === on) return; this.setEdit(false); if (!on) { this.perf = false; this.root.classList.remove('perf'); } this.stage = on; this.root.classList.toggle('stage', on); this.setOver(false); if (on) { this.setTool('none'); const n = +localStorage.getItem('cantoro-dv-hint2') || 0; if (n < 3) { localStorage.setItem('cantoro-dv-hint2', n + 1); this.toast('Rand: blättern · Mitte: Übersicht · Stift darüberhalten oder zwei Finger: Einzeichnen', 3200); } } if (this.extra && this.extra.staged) this.extra.staged(on); }
  // taps at the left and right edge turn the page, a tap in the middle hides or shows the controls; swiping turns, too
  bindTaps() {
    const sc = this.scroller; let d = null, drawn = 0;
    const at = (x, y) => { const r = sc.getBoundingClientRect(), u = (x - r.left) / r.width; if (this.extra && this.extra.zone && this.extra.zone(u, (y - r.top) / r.height)) return; if (this.perf) this.turn(u < 0.25 ? -1 : 1); else if ((this.paged || this.stage) && (u < 0.25 || u > 0.75)) this.turn(u < 0.5 ? -1 : 1); else if (this.edit) return; else if (this.extra) this.setOver(!this.over); };
    const free = (e) => (this.tool === 'none' || (this.tool === 'link' && !!this.onPick)) && !this.penOnly && !this.penNear(); // the palm never turns a page
    for (const n of ['wheel', 'pointermove']) sc.addEventListener(n, (e) => { if (n === 'wheel' || e.buttons) this.aim = null; }, { passive: true });
    sc.addEventListener('pointerdown', (e) => { if (e.pointerType === 'pen') drawn = e.timeStamp; d = d && d.id !== e.pointerId && e.timeStamp - d.at < 600 ? { many: true, id: e.pointerId, at: e.timeStamp } : { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp, touch: e.pointerType === 'touch' }; }, true);
    sc.addEventListener('pointerup', (e) => {
      const q = d; d = null; if (!q || q.many || this.live || q.id !== e.pointerId || !free(e) || !q.touch) return;
      const dx = e.clientX - q.x, dy = e.clientY - q.y;
      // a finger counts when it lifts: the click that follows gets lost when the page under it has just been turned
      if (Math.hypot(dx, dy) < 12 && this.tool === 'none' && e.timeStamp - q.at < 500 && !e.target.closest('.dv-pin, .dv-sb') && performance.now() - (this.pinched || -1e4) > 350) { this.tapped = performance.now(); at(e.clientX, e.clientY); return; }
      if (this.paged && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5 && sc.scrollWidth <= sc.clientWidth + 2) { this.swiped = e.timeStamp; this.turn(dx < 0 ? 1 : -1); }
    }, true);
    sc.addEventListener('click', (e) => {
      if (e.target.closest('.dv-pin, .dv-sb') || this.penOnly || this.penNear() || e.timeStamp - drawn < 700 || e.pointerType === 'pen' || e.timeStamp - (this.swiped || -1e4) < 60 || performance.now() - (this.pinched || -1e4) < 350) return;
      if (this.tool === 'link') { const P = this.pages.find((x) => x.an === e.target); if (P && this.onPick) { const r = P.an.getBoundingClientRect(); this.onPick(P, this.inv(P, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height)); } return; }
      if (this.tool !== 'none' || performance.now() - (this.tapped || -1e4) < 700 || (!this.paged && !this.stage)) return;
      at(e.clientX, e.clientY);
    });
  }
  bindPinch() {
    const sc = this.scroller, two = (e) => { const [a, b] = e.touches; return { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 }; }; let g = null, raf = 0, fin = 0, t0 = 0;
    sc.addEventListener('touchstart', (e) => { if (e.touches.length > 1) { if (!fin) t0 = performance.now(); fin = Math.max(fin, e.touches.length); } if (e.touches.length !== 2) return; e.preventDefault(); if (this.penNear(this.penOnly ? 1200 : 700)) { fin = 0; return; } if (this.perf) { this.pinched = performance.now(); return; } g = { ...two(e), z: this.zoom }; this.live = true; }, { passive: false });
    sc.addEventListener('touchmove', (e) => {
      if (!g || e.touches.length < 2) return; e.preventDefault(); if (this.penDown) return; const n = two(e);
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (!g) return; sc.scrollLeft -= n.x - g.x; sc.scrollTop -= n.y - g.y; g.x = n.x; g.y = n.y; this.setZoom((g.z * n.d) / g.d, n.x, n.y); });
    }, { passive: false });
    const end = (e) => { if (!e.touches.length && fin) { const n = fin, z = !g || Math.abs(this.zoom - g.z) < 0.02; fin = 0; if (z && performance.now() - t0 < (n > 2 ? 450 : 300) && this.tool === 'none' && !this.penOnly && !this.penNear()) { this.pinched = performance.now(); if (this.extra && this.extra.fingers) this.extra.fingers(n); } } if (!g || e.touches.length > 1) return; g = null; cancelAnimationFrame(raf); raf = 0; this.live = false; this.pinched = performance.now(); this.layout(); };
    sc.addEventListener('touchend', end); sc.addEventListener('touchcancel', end);
  }
  /** from the pen (or marker) to the eraser and back; by = 'hl': from the pen to the marker and back */
  swapTool(by = 'erase') {
    const to = this.tool !== by ? by : by === 'erase' && /^(pen|hl)$/.test(this.lastTool) ? this.lastTool : 'pen'; this.setTool(to); this.toast(to === 'erase' ? 'Radierer' : to === 'hl' ? 'Marker' : 'Stift', 900);
  }
  /** Two to four fingers tapped while the drawing tools are open. The resting hand is told apart: its places come one after the other,
      lie close together or are large, it stays longer, and the pen is on the glass meanwhile. A hand that already lies there does not count. */
  bindFingers() {
    const sc = this.scroller; let T = null, n0 = null; const stop = () => { T = n0 = null; };
    sc.addEventListener('pointerdown', (e) => { if (!T && e.pointerType === 'touch' && e.isPrimary) n0 = this.undo.length; }, true); // before the first finger draws anything
    sc.addEventListener('touchstart', (e) => {
      if (!this.edit || this.perf) { stop(); return; } const now = e.timeStamp; if (!T) T = { t: now, on: new Map(), all: [] };
      for (const q of e.changedTouches) { if (q.touchType === 'stylus' || Math.max(q.radiusX || 0, q.radiusY || 0) > 45) T.bad = true; T.on.set(q.identifier, [q.clientX, q.clientY]); T.all.push([q.clientX, q.clientY]); }
      if (now - T.t > 180 || this.penDown || now - (this.penUp || -1e4) < 250) T.bad = true;
      if (T.all.length > 1 && !T.bad) { if (this.palm) this.palm(); if (n0 != null && this.undo.length > n0) { while (this.undo.length > n0) this.doUndo(); this.redo = []; } } // what the first finger has just drawn goes again
    }, { passive: true });
    sc.addEventListener('touchmove', (e) => { if (T) for (const q of e.changedTouches) { const o = T.on.get(q.identifier); if (o && Math.hypot(q.clientX - o[0], q.clientY - o[1]) > 16) T.bad = true; } }, { passive: true });
    sc.addEventListener('touchend', (e) => {
      if (!T) return; for (const q of e.changedTouches) T.on.delete(q.identifier); if (T.on.size) return; const A = T.all, ok = !T.bad && !this.penDown && e.timeStamp - T.t < 450; stop();
      if (ok && this.edit && A.length > 1 && A.length < 5 && A.every((a, i) => A.every((b, j) => i === j || Math.hypot(a[0] - b[0], a[1] - b[1]) > 30)) && this.extra && this.extra.fingers) this.extra.fingers(A.length, true);
    });
    sc.addEventListener('touchcancel', stop);
  }
  // jump marks on the pages: a tap on the first of a pair leads to the second
  placePins() {
    this.pagesEl.querySelectorAll('.dv-pin, .dv-sb').forEach((x) => x.remove());
    (this.view.btns || []).forEach((B, k) => { for (const P of this.pages) if (P.src === B.b[0]) { const [u, v] = this.fwd(P, B.b[1], B.b[2]); if (u < -0.02 || v < -0.02 || u > 1.02 || v > 1.02) continue; const b = document.createElement('button'); b.className = 'dv-sb'; b.dataset.k = k; b.style.cssText = `left:${u * 100}%;top:${v * 100}%`; if (this.extra && this.extra.face) this.extra.face(b, B, k); P.el.appendChild(b); } });
    (this.view.links || []).forEach((L, k) => ['a', 'b'].forEach((end) => {
      for (const P of this.pages) if (P.src === L[end][0]) {
        const [u, v] = this.fwd(P, L[end][1], L[end][2]); if (u < -0.02 || v < -0.02 || u > 1.02 || v > 1.02) continue;
        const b = document.createElement('button'); b.className = `dv-pin ${end}${L.r ? ' both' : ''}${L.n ? ' named' : ''}`; b.dataset.k = k; b.style.cssText = `left:${u * 100}%;top:${v * 100}%;--h:${L.h ?? (k * 67 + 210) % 360}`; b.textContent = end === 'a' ? L.n || k + 1 : L.r ? '↩' + (L.n ? ' ' + L.n : '') : '●';
        b.title = end === 'a' ? `Springt zum Ziel${L.n ? ': ' + L.n : ''}` : L.r ? 'Zurück zum Ausgangspunkt' : `Ziel von Sprung ${k + 1}`; b.onclick = () => (end === 'a' ? this.jump(k) : L.r ? this.jump(k, true) : 0); b.oncontextmenu = (e) => { e.preventDefault(); e.stopPropagation(); if (!this.perf && this.extra && this.extra.linkMenu) this.extra.linkMenu(b, k); }; P.el.appendChild(b);
      }
    }));
    onPages(this, this.rec && this.rec.S);
  }
  jump(k, back = false) {
    const L = (this.view.links || [])[k], to = L && (back ? L.a : L.b); if (!L) return false; this.goSrc(to[0], to[1], to[2]);
    this.pagesEl.querySelectorAll(`.dv-pin.${back ? 'a' : 'b'}[data-k="${k}"]`).forEach((b) => { b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); }); return true;
  }
  // a place of the file: the page that shows it, preferably the next one from here
  goSrc(p, x, y, now = false) { const L = this.pages.filter((P) => P.src === p), P = L.find((q) => q.i >= (this.cur || 0)) || L[0]; if (!P) { this.toast('Diese Seite ist gerade ausgeblendet.'); return; } this.goTo(P.i, Math.max(0, Math.min(1, this.fwd(P, x, y)[1])), now); }
  action(a, btn) {
    if (a === 'close') this.close();
    else if (a === 'prev') this.turn(-1);
    else if (a === 'next') this.turn(1);
    else if (a === 'zin') this.setZoom(this.zoom * 1.2);
    else if (a === 'zout') this.setZoom(this.zoom / 1.2);
    else if (a === 'fit') { if (this.zoom === 1) { this.fit = this.fit === 'page' ? 'width' : 'page'; localStorage.setItem('cantoro-dv-fit', this.fit); } this.setZoom(1); }
    else if (a === 'undo') this.doUndo();
    else if (a === 'redo') this.doUndo(true);
    else if (a === 'paste') this.paste();
    else if (a === 'keep') this.keepTool();
    else if (a === 'set') this.setPanel(this.root.querySelector('.dv-set').classList.contains('hidden'));
    else if (a === 'omr') this.pageImage().then((c) => { if (c && this.onOmr) this.onOmr(c, { name: this.rec.name || 'Dokument', page: this.srcNow() + 1, id: this.rec.id, count: this.src.length, pageImage: (i) => this.pageImage(i) }); });
    else if (a === 'stage') { if (this.stage) this.leave(); else this.setStage(true); }
    else if (a === 'draw') this.setEdit(!this.edit);
    else if (a === 'done') this.setEdit(false);
    else if (a === 'klav') { if (this.extra && this.extra.act) this.extra.act('klav'); }
    else if (/^(metro|rec|song|back)$/.test(a)) { if (this.extra) this.extra.act(a); }
    else if (a === 'show' && this.stage) this.leave();
    else if (a === 'show') { this.setStage(true); if (this.stage && this.onShow) this.onShow(); }
    else if (a === 'perf') { this.setPerf(true); if (this.onShow) this.onShow(); }
    else if (this.extra && typeof this.extra[a] === 'function' && /^(view|form|marks|run|tones|voice|layers|overview|lock|note|btns|recs|find|files|use|send|sets)$/.test(a)) this.extra[a](btn);
    else if (a === 'clear') {
      const i = this.srcNow();
      const id = this.layer(), L = (this.ann[i] || []).filter((q) => (q.l || 0) !== id); if (L.length === (this.ann[i] || []).length) return;
      this.pushUndo(); this.select(null);
      if (L.length) this.ann[i] = L; else delete this.ann[i];
      this.pages.forEach((P) => P.src === i && this.drawAnn(P));
      this.save();
    }
  }
  // zooms so that the point (x, y) of the window stays where it is
  setZoom(z, x, y) {
    const sc = this.scroller, r = sc.getBoundingClientRect(); if (x == null) { x = r.left + r.width / 2; y = r.top + r.height / 2; }
    z = Math.max(this.paged ? 1 : 0.4, Math.min(4, z)); if (Math.abs(z - 1) < 0.03) z = 1;
    let P = null, d = 1e9; for (const q of this.pages) { if (q.el.classList.contains('dv-off')) continue; const e = q.el.getBoundingClientRect(), k = Math.max(e.top - y, y - e.bottom, 0) + Math.max(e.left - x, x - e.right, 0); if (k < d) { d = k; P = q; } }
    if (!P) return; const e = P.el.getBoundingClientRect(), u = (x - e.left) / e.width, v = (y - e.top) / e.height;
    this.zoom = z; this.layout(); const n = P.el.getBoundingClientRect(); sc.scrollLeft += n.left + u * n.width - x; sc.scrollTop += n.top + v * n.height - y;
    if (!this.live) this.lazyRender();
  }
  setTool(t) {
    if (!/^(none|link)$/.test(t) && !this.edit && !this.perf) { this.setEdit(true, t); return; }
    if (t === 'link') this.setEdit(false); if (!/^(none|link|pick|erase)$/.test(t)) this.lastTool = t;
    this.tool = t; this.root.querySelector('.dv-stamp-l').innerHTML = stampFace(this.stamp); this.root.querySelector('.dv-shape-l').innerHTML = shapeIco(SHAPES.find((q) => q[0] === this.shape)[2]);
    this.root.querySelectorAll('.dv-t').forEach((b) => b.classList.toggle('on', b.dataset.t === t));
    this.root.classList.toggle('drawing', t !== 'none' && t !== 'link'); this.root.classList.toggle('picking', t === 'link');
    if (t !== 'stamp') this.stampPicker(false); if (t !== 'shape') this.shapePicker(false); if (t !== 'pick') this.select(null);
    this.setPanel(false); this.colorOn(); this.optDraw(); if (t !== 'erase') this.rubAt(null);
  }
  // ----- settings of a tool: a second tap on it -----
  setTab() { return this.opt[this.tool] ? this.tool : this.opt[this.lastTool] ? this.lastTool : 'pen'; }
  optDraw() { const b = this.root.querySelector('.dv-w'); if (b) { const t = this.setTab(); b.innerHTML = sample(t, this.opt[t]); b.parentElement.querySelector('.dv-own').style.setProperty('--c', COLORS.includes(this.color) ? '' : this.color); } const p = this.root.querySelector('.ds-p'); if (p) p.innerHTML = sample(this.setTab(), this.opt[this.setTab()]); }
  setPanel(on) { const b = this.root.querySelector('.dv-set'); if (on) { this.stampPicker(false); this.shapePicker(false); const t = this.setTab(); b.dataset.t = t; b.innerHTML = setHtml(t, this.opt[t], { press: !this.noPress }) + (t === 'stamp' || t === 'shape' ? `<button class="btn" data-ds="more">${t === 'stamp' ? 'Anderes Zeichen …' : 'Andere Form …'}</button>` : ''); } b.classList.toggle('hidden', !on); }
  bindSet() {
    const b = this.root.querySelector('.dv-set'), put = (k, v) => { const t = b.dataset.t; this.opt[t][k] = v; saveOpts(this.opt); this.optDraw(); if (this.sel && t !== 'erase') { /* the chosen mark stays as it is */ } };
    b.addEventListener('input', (e) => { const k = e.target.dataset.o; if (!k) return; put(k, +e.target.value); const o = e.target.nextElementSibling; o.textContent = e.target.value.replace('.', ',') + (k === 'o' ? ' %' : ''); });
    b.addEventListener('change', (e) => { const k = e.target.dataset.on; if (!k) return; if (k === 'press') { this.noPress = !e.target.checked; if (this.extra && this.extra.press) this.extra.press(e.target.checked); } else put(k, e.target.checked ? 1 : 0); });
    b.addEventListener('click', (e) => {
      const g = e.target.closest('[data-ok]'), d = e.target.closest('[data-ds]'); if (g) { put(g.dataset.ok, g.dataset.v); g.parentElement.querySelectorAll('.segb').forEach((x) => x.classList.toggle('active', x === g)); } if (!d) return;
      const t = b.dataset.t; if (d.dataset.ds === 'x') this.setPanel(false); else if (d.dataset.ds === 'std') { this.opt[t] = { ...TOOLDEF[t] }; saveOpts(this.opt); this.colorOn(); this.optDraw(); this.setPanel(true); } else { this.setPanel(false); if (t === 'stamp') this.stampPicker(true); else this.shapePicker(true); }
    });
    this.scroller.addEventListener('pointerdown', () => { if (!b.classList.contains('hidden')) this.setPanel(false); }, true);
    // the eraser shows how far it reaches: while it rubs, and when a mouse or a pen is held over the sheet
    this.scroller.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'touch') return; const by = e.pointerType === 'pen' && (e.buttons & 62); if (!this.air.busy()) this.rubAt((this.tool === 'erase' || by) && e.target.classList.contains('dv-an') ? e : null); });
    this.scroller.addEventListener('pointerleave', () => this.rubAt(null));
  }
  /** the ring of the eraser. It never reads the layout: many points arrive between two pictures */
  rubAt(e) {
    const o = this.rubEl || (this.rubEl = this.root.querySelector('.dv-rub')); if (!o) return; if (!e) { this.rubP = null; o.classList.add('hidden'); return; }
// at once and without a layer of its own: with the pen's button held, some tablets left such a layer standing where it was
    this.rubP = [e.clientX, e.clientY]; const r = this.opt.erase.r; if (o.r !== r) { o.r = r; o.style.width = o.style.height = 2 * r + 'px'; } o.style.left = Math.round(e.clientX - r) + 'px'; o.style.top = Math.round(e.clientY - r) + 'px'; o.classList.remove('hidden');
  }
  colorOn() { this.root.querySelectorAll('.dv-c').forEach((b) => b.classList.toggle('on', b.dataset.c ? b.dataset.c === this.color : !COLORS.includes(this.color))); }
  stampDraw() { this.root.querySelector('.dv-stamps').innerHTML = STAMPS.map(([s, t]) => `<button data-s="${esc(s)}" title="${esc(t || s)}">${stampFace(s)}</button>`).join('') + ownStamps().map((s) => `<button class="own" data-s="${esc(s)}" title="${esc(s)} (lange drücken: entfernen)">${esc(s)}</button>`).join('') + '<button data-s="+" title="Eigenes Zeichen">+</button>'; }
  // favourites: a tool with its colour, width and sign
  favs() { try { return JSON.parse(localStorage.getItem('cantoro-dv-favs') || '[]'); } catch (e) { return []; } }
  favDraw() { const I = { pen: ico('pen'), hl: ico('marker'), text: ico('text') }; this.root.querySelector('.dv-favs').innerHTML = this.favs().map((f, i) => `<button class="dv-f" data-i="${i}" style="--c:${esc(f.c)}" title="Favorit (lange drücken: entfernen)">${f.t === 'stamp' ? stampFace(f.s) : f.t === 'shape' ? shapeIco((SHAPES.find((q) => q[0] === f.s) || SHAPES[0])[2]) : I[f.t] || ''}</button>`).join(''); }
  keepTool() {
    const t = this.tool; if (!/^(pen|hl|stamp|shape|text)$/.test(t)) { this.toast('Wähle zuerst ein Werkzeug, eine Farbe und die Stärke. Der Stern merkt sie sich.', 3000); return; }
    const f = { t, c: this.color, o: { ...this.opt[t] }, ...(t === 'stamp' ? { s: this.stamp } : t === 'shape' ? { s: this.shape } : {}) }, l = this.favs(), k = JSON.stringify(f); if (l.some((x) => JSON.stringify(x) === k)) { this.toast('Das ist schon ein Favorit.', 1500); return; }
    localStorage.setItem('cantoro-dv-favs', JSON.stringify([...l, f].slice(-10))); this.favDraw(); this.toast('Als Favorit gemerkt. Lange drücken entfernt ihn wieder.', 2200);
  }
  useTool(f) { if (!f) return; this.opt[f.t] = { ...this.opt[f.t], ...(f.o || { c: f.c, ...(f.t === 'pen' || f.t === 'shape' ? { w: f.w } : {}) }) }; saveOpts(this.opt); if (f.t === 'stamp') this.stamp = f.s; if (f.t === 'shape') this.shape = f.s; this.setTool(f.t); }
  // copying a mark to another page or another piece
  toClip(cut) {
    if (!this.sel) return; const [p, a] = this.sel; this.clip = { a: JSON.parse(JSON.stringify(a)), rec: this.rec.id }; delete this.clip.a.l; this.root.querySelector('.dv-paste').classList.remove('hidden');
    if (cut) { this.pushUndo(); this.ann[p] = this.ann[p].filter((x) => x !== a); this.select(null); this.redraw(p); this.save(); } this.toast(`${cut ? 'Ausgeschnitten' : 'Kopiert'}. Gehe zur Seite und tippe auf „Einfügen“.`, 2400);
  }
  paste() {
    if (!this.clip) return; const P = this.pages[this.cur || 0]; if (!P) return; if (this.clip.a.s === 'clip' && this.clip.rec !== this.rec.id) { this.toast('Ein Ausschnitt geht nur innerhalb desselben Stücks.', 2600); return; }
    const a = JSON.parse(JSON.stringify(this.clip.a)), [x0, y0, x1, y1] = this.box(a, P.own), v = this.scroller.getBoundingClientRect(), r = P.an.getBoundingClientRect(), my = (Math.max(v.top, r.top) + Math.min(v.bottom, r.bottom)) / 2, [cx, cy] = this.inv(P, 0.5, Math.max(0.05, Math.min(0.95, (my - r.top) / r.height)));
    this.pushUndo(); this.move(a, cx - (x0 + x1) / 2, cy - (y0 + y1) / 2); this.add(P.src, a); this.setTool('pick'); this.select([P.src, a]); this.redraw(P.src); this.save();
  }
  nudge(k, more = false) { if (!this.sel) return; const [p, a] = this.sel, P = this.pages.find((q) => q.src === p) || { own: 0.7, rot: 0 }, d = 0.0016, v = { left: [-d, 0], right: [d, 0], up: [0, -d * P.own], down: [0, d * P.own] }[k]; if (!more && !(this.nudged && performance.now() - this.nudged < 900)) this.pushUndo(); this.nudged = performance.now(); this.move(a, v[0], v[1]); this.redraw(p); this.save(); }
  // a part of a page of the file as a picture; true when it is there
  clipPic(a) {
    const k = a.q + '|' + a.r.join(), c = this.clips.get(k); if (c) return c; const S = this.src[a.q], [x0, y0, x1, y1] = a.r, w = Math.max(40, Math.round(1700 * (x1 - x0))), h = Math.max(10, Math.round((w * (y1 - y0)) / (x1 - x0) / S.ratio)), cv = document.createElement('canvas'), o = { cv, ok: false }; this.clips.set(k, o);
    o.wait = this.paint(cv, S, 0, a.r, w, h).then(() => { o.ok = true; if (this.clips.get(k) === o) this.pages.forEach((P) => P.rendered && (this.ann[P.src] || []).some((x) => x.s === 'clip') && this.drawAnn(P)); }).catch(() => { this.clips.delete(k); }); return o;
  }
  clipsReady(p) { return Promise.all((this.ann[p] || []).filter((a) => a.s === 'clip').map((a) => this.clipPic(a).wait)); }
  shapePicker(on) { this.root.querySelector('.dv-shapes').classList.toggle('hidden', !on); if (on) { this.stampPicker(false); this.setPanel(false); } }
  stampPicker(on) { if (on) { this.shapePicker(false); this.setPanel(false); } this.root.querySelector('.dv-stamps').classList.toggle('hidden', !on); }
  onKey(e) {
    if (!this.rec || !this.root.offsetWidth || e.altKey && /^Digit/.test(e.code)) return;
    if (e.defaultPrevented || (e.target.closest && e.target.closest('input, textarea, select')) || document.querySelector('.lib-dlg, #popMenu:not(.hidden)')) return;
    if (this.extra && this.extra.key && this.extra.key(e)) { e.preventDefault(); e.stopPropagation(); return; }
    const k = e.key;
    let used = true;
    if (k === 'Escape') { if (!this.root.querySelector('.dv-set').classList.contains('hidden')) this.setPanel(false); else if (!this.root.querySelector('.dv-stamps').classList.contains('hidden')) this.stampPicker(false); else if (!this.root.querySelector('.dv-shapes').classList.contains('hidden')) this.shapePicker(false); else if (this.sel) this.select(null); else if (this.edit) this.setEdit(false); else if (this.tool !== 'none') this.setTool('none'); else if (this.extra && this.extra.esc && this.extra.esc()) { /* a panel */ } else if (this.perf) this.setPerf(false); else if (this.over) this.setOver(false); else if (this.stage) this.leave(); else if (this.onEsc) this.onEsc(); else this.close(); }
    else if (this.sel && /^Arrow/.test(k) && !e.altKey) this.nudge(k.slice(5).toLowerCase());
    // the keys pedals send. A key that is held turns one page, not many; in the performance view the arrows up and down turn, too
    else if (['PageDown', 'ArrowRight', ' '].includes(k) || (k === 'Enter' && !(e.target.closest && e.target.closest('button, a, [tabindex]'))) || k === 'ArrowDown' && (e.altKey || this.paged || this.stage)) { if (!e.repeat && !(this.extra && this.extra.twice && this.extra.twice('next'))) this.turn(1); }
    else if (k === 'PageUp' || k === 'ArrowLeft' || k === 'ArrowUp' && (e.altKey || this.paged || this.stage)) { if (!e.repeat && !(this.extra && this.extra.twice && this.extra.twice('prev'))) this.turn(-1); }
    else if (k === 'Home') this.goTo(0);
    else if (k === 'End') this.goTo(this.pages.length - 1);
    else if ((e.ctrlKey || e.metaKey) && (k === 'z' || k === 'Z')) this.doUndo(e.shiftKey);
    else if ((e.ctrlKey || e.metaKey) && (k === 'y' || k === 'Y')) this.doUndo(true);
    else if ((e.ctrlKey || e.metaKey) && /^[cx]$/i.test(k) && this.sel) this.toClip(/x/i.test(k));
    else if ((e.ctrlKey || e.metaKey) && /^v$/i.test(k) && this.clip) this.paste();
    else if ((k === 'Delete' || k === 'Backspace') && this.sel) this.root.querySelector('[data-p=del]').click();
    else if ((e.ctrlKey || e.metaKey) && (k === '+' || k === '=')) this.setZoom(this.zoom * 1.2);
    else if ((e.ctrlKey || e.metaKey) && k === '-') this.setZoom(this.zoom / 1.2);
    else used = false;
    if (used) { e.preventDefault(); e.stopPropagation(); }
  }

  // ----- annotations -----
  // layers: view.layers = [{ i: number, n: name, off }], view.lay = the one that is written on. Without any there is just one
  layer() { const L = this.view.layers || [], q = L.find((x) => x.i === (this.view.lay || 0)); return q ? q.i : 0; }
  hidden(a) { const q = (this.view.layers || []).find((x) => x.i === (a.l || 0)); return !!(q && q.off); }
  add(p, a) { const l = this.layer(), q = (this.view.layers || []).find((x) => x.i === l); if (l) a.l = l; if (q && q.off) { delete q.off; this.saveView({}); this.pages.forEach((P) => this.drawAnn(P)); } (this.ann[p] = this.ann[p] || []).push(a); }
  redraw(p) { this.pages.forEach((q) => q.src === p && q.rendered && this.drawAnn(q)); }
  // the chosen mark: [page of the file, mark]
  select(s) { const was = this.sel; this.sel = s; const b = this.root.querySelector('.dv-pick'); b.classList.toggle('hidden', !s); if (s) b.querySelector('[data-p=text]').hidden = s[1].t !== 'stamp'; if (was) this.redraw(was[0]); if (s) this.redraw(s[0]); }
  change(f) { this.pushUndo(); f(this.sel[1]); this.redraw(this.sel[0]); this.save(); }
  move(a, dx, dy) { if (a.p) a.p = a.p.map((v, i) => +(v + (i % 2 ? dy : dx)).toFixed(4)); else { a.x = +(a.x + dx).toFixed(4); a.y = +(a.y + dy).toFixed(4); } }
  box(a, own = 0.7) {
    if (a.p) { const X = a.p.filter((_, i) => !(i % 2)), Y = a.p.filter((_, i) => i % 2); return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; }
    const L = String(a.s).split('\n'), w = (a.z / 1000) * Math.max(0.6, Math.max(...L.map((s) => s.length)) * (a.s.length > 3 ? 0.3 : 0.5)), h = ((a.z / 1000) * own * (a.s.length > 3 ? 0.6 : 1) * L.length); return [a.x - w / 2, a.y - h / 2, a.x + w / 2, a.y + h / 2];
  }
  hit(P, x, y, rx = 0.014, one = null) {
    const ry = rx * P.own; let best = null, bd = 1;
    for (const a of one ? [one] : (this.ann[P.src] || []).slice().reverse()) {
      if (this.hidden(a)) continue; let d = 9;
      if (a.t === 'stamp' || /^(fill|cover|clip|staff|grand)$/.test(a.s)) { const b = this.box(a, P.own); d = Math.max(b[0] - x, x - b[2], 0) / rx + Math.max(b[1] - y, y - b[3], 0) / ry; }
      else for (const l of this.lines(a)) for (let k = 0; k < l.length - 2 || k === 0; k += 2) { const ax = l[k] / rx, ay = l[k + 1] / ry, bx = (l[k + 2] ?? l[k]) / rx, by = (l[k + 3] ?? l[k + 1]) / ry, L = (bx - ax) ** 2 + (by - ay) ** 2, t = L ? Math.max(0, Math.min(1, ((x / rx - ax) * (bx - ax) + (y / ry - ay) * (by - ay)) / L)) : 0; d = Math.min(d, Math.hypot(x / rx - ax - t * (bx - ax), y / ry - ay - t * (by - ay))); }
      if (one && /^(pen|hl)$/.test(a.t) && this.opt.erase.how !== 'part') d -= a.w / 2000 / rx;
      if (d < bd) { bd = d; best = a; }
    }
    return best;
  }
  // a mark as lines, on the page of the file
  lines(a) {
    if (a.t !== 'shape') return [a.p]; const [x, y, u, v] = a.p, X = Math.min(x, u), Y = Math.min(y, v), W = Math.abs(u - x), H = Math.abs(v - y), m = (y + v) / 2, g = Math.max(H, 0.012) / 2;
    if (a.s === 'staff' || a.s === 'grand') { const L = []; for (const [t, k] of a.s === 'staff' ? [[Y, H]] : [[Y, H * 0.36], [Y + H * 0.64, H * 0.36]]) for (let i = 0; i < 5; i++) L.push([X, t + (k * i) / 4, X + W, t + (k * i) / 4]); return a.s === 'staff' ? L : [...L, [X, Y, X, Y + H], [X + W, Y, X + W, Y + H]]; }
    if (/^(box|fill|cover|clip)$/.test(a.s)) return [[X, Y, X + W, Y, X + W, Y + H, X, Y + H, X, Y]];
    if (a.s === 'ring') return [Array.from({ length: 41 }, (_, i) => { const t = (i / 40) * Math.PI * 2; return [X + W / 2 + (Math.cos(t) * W) / 2, Y + H / 2 + (Math.sin(t) * H) / 2]; }).flat()];
    if (a.s === 'cresc') return [[X + W, m - g, X, m, X + W, m + g]]; if (a.s === 'dim') return [[X, m - g, X + W, m, X, m + g]];
    return [[x, y, u, v]];
  }
  pushUndo() { this.redo = []; this.undo.push(JSON.stringify(this.ann)); if (this.undo.length > 80) this.undo.shift(); }
  doUndo(again = false) {
    const s = (again ? this.redo : this.undo).pop();
    if (s == null) return;
    (again ? this.undo : this.redo).push(JSON.stringify(this.ann)); this.select(null);
    this.ann = JSON.parse(s);
    this.pages.forEach((P) => this.drawAnn(P));
    this.save();
  }
  save() {
    // the whole file is written with it: not between two strokes, but after 20 seconds at the latest
    const t = performance.now(); this.dirtyAt = this.dirtyAt || t; clearTimeout(this.saveT);
    const go = () => { if (this.penBusy(1500) && performance.now() - this.dirtyAt < 20000) this.saveT = setTimeout(go, 500); else this.flush(); }; this.saveT = setTimeout(go, 600);
  }
  flush() {
    clearTimeout(this.saveT); this.dirtyAt = 0;
    if (!this.rec) return;
    const now = JSON.stringify(this.ann);
    if (now === JSON.stringify(this.rec.ann || {}) && !this.dirtyMeta && !this.dirtyView) return;
    if (this.rec.anchor) this.rec.anchor(this);
    this.rec.ann = JSON.parse(JSON.stringify(this.ann));
    if (this.dirtyView || this.rec.anchor) this.rec.view = JSON.parse(JSON.stringify(this.view));
    this.dirtyMeta = this.dirtyView = false;
    this.onSave && this.onSave(this.rec);
  }
  // with the next picture. gone: only these lines went away, so only their place has to be painted again
  drawSoon(P, gone = null) {
    if (!gone) P.part = null; else if (!P.soon || P.part) { const B = P.part || [9, 9, -9, -9]; for (const a of gone) { const b = room(a), g = (a.w || 0) / 1000 + 0.004, h = g * P.own; B[0] = Math.min(B[0], b[0] - g); B[1] = Math.min(B[1], b[1] - h); B[2] = Math.max(B[2], b[2] + g); B[3] = Math.max(B[3], b[3] + h); } P.part = B; }
    if (!P.soon) P.soon = requestAnimationFrame(() => { P.soon = 0; const B = P.part; P.part = null; if (P.rendered) this.drawAnn(P, P.now || null, B); });
  }
  drawAnn(P, live = P.now || null, part = null) {
    if (!P.cv.width) return; const some = live || (this.ann[P.src] || []).length || (this.sel && this.sel[0] === P.src);
    const M = P.mk; if (!some) { if (P.an.width) P.an.width = P.an.height = 0; if (M && M.width) M.width = M.height = 0; return; } if (P.an.width !== P.cv.width || P.an.height !== P.cv.height) { P.an.width = P.cv.width; P.an.height = P.cv.height; }
    const c = P.an.getContext('2d'); if (!c) return;
    const W = P.an.width, H = P.an.height;
    let list = (this.ann[P.src] || []).filter((a) => !this.hidden(a)).concat(live ? [live] : []);
    // the marker goes onto its own layer behind everything drawn; only on a covered place (white paper or a copied piece on top) it stays above that
    const low = new Set(), lids = []; if (M) for (const a of list) { if (isLid(a)) lids.push(this.box(a, P.own)); else if (isMark(a)) { const b = lids.length && this.box(a, P.own); if (!b || !lids.some((q) => q[0] < b[2] && q[2] > b[0] && q[1] < b[3] && q[3] > b[1])) low.add(a); } }
    if (M && !low.size) { if (M.width) M.width = M.height = 0; } else if (M && (M.width !== W || M.height !== H)) { M.width = W; M.height = H; }
    const m = low.size ? M.getContext('2d') : null, both = m ? [c, m] : [c];
    const U = P.rot % 180 ? H / P.ch : W / P.cw, at = (x, y) => { const q = this.fwd(P, x, y); return [q[0] * W, q[1] * H]; }; // U = width of the whole, unturned page
    both.forEach((g) => g.save()); if (part) { const a = at(part[0], part[1]), b = at(part[2], part[3]), x = Math.floor(Math.min(a[0], b[0])) - 2, y = Math.floor(Math.min(a[1], b[1])) - 2, w = Math.ceil(Math.max(a[0], b[0])) + 2 - x, h = Math.ceil(Math.max(a[1], b[1])) + 2 - y; both.forEach((g) => { g.beginPath(); g.rect(x, y, w, h); g.clip(); g.clearRect(x, y, w, h); }); list = list.filter((a) => { if (!isLine(a)) return true; const b = room(a), g = (a.w || 0) / 1000 + 0.004, h = g * P.own; return b[0] - g < part[2] && b[2] + g > part[0] && b[1] - h < part[3] && b[3] + h > part[1]; }); } else both.forEach((g) => g.clearRect(0, 0, W, H));
    const top = c; for (const a of list) {
      const c = m && low.has(a) ? m : top;
      if (a.t === 'pen' || a.t === 'hl') {
        c.save();
        c.globalAlpha = a.o ? a.o / 100 : a.t === 'hl' ? 0.35 : 1;
        c.globalCompositeOperation = a.t === 'hl' ? 'multiply' : 'source-over';
        c.strokeStyle = a.c; c.lineWidth = Math.max(1, (a.w / 1000) * U);
        c.lineCap = a.t === 'hl' ? 'butt' : 'round'; c.lineJoin = 'round';
        c.beginPath();
        const p = []; for (let k = 0; k < a.p.length; k += 2) p.push(...at(a.p[k], a.p[k + 1]));
        if (a.f && p.length > 2) { inkLine(c, p, a.f); c.restore(); continue; }
        c.moveTo(p[0], p[1]);
        if (p.length === 2) c.lineTo(p[0] + 0.1, p[1]);
        for (let k = 2; k < p.length; k += 2) {
          // smooth: quadratic curves through the midpoints
          if (k + 2 < p.length) { const mx = (p[k] + p[k + 2]) / 2, my = (p[k + 1] + p[k + 3]) / 2; c.quadraticCurveTo(p[k], p[k + 1], mx, my); }
          else c.lineTo(p[k], p[k + 1]);
        }
        c.stroke();
        c.restore();
      } else if (a.t === 'shape') {
        c.save(); c.strokeStyle = c.fillStyle = a.c; c.lineWidth = Math.max(1, (a.w / 1000) * U); c.lineCap = c.lineJoin = 'round'; if (a.o) c.globalAlpha = a.o / 100; if (a.d) c.setLineDash(a.d === 'dash' ? [c.lineWidth + U * 0.008, c.lineWidth + U * 0.006] : [0.1, c.lineWidth * 1.9]);
        if (/^(fill|cover|clip)$/.test(a.s)) {
          const [x, y, u, v] = this.box(a), A = at(x, y), B = at(u, y), D = at(x, v), C = at(u, v), way = () => { c.beginPath(); [A, B, C, D].forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](...q)); c.closePath(); };
          if (a.s === 'clip' && a.r) { const o = this.clipPic(a); if (o.ok) { const n = o.cv; c.setTransform((B[0] - A[0]) / n.width, (B[1] - A[1]) / n.width, (D[0] - A[0]) / n.height, (D[1] - A[1]) / n.height, A[0], A[1]); c.drawImage(n, 0, 0); c.setTransform(1, 0, 0, 1, 0, 0); } }
          else if (a.s === 'clip') { way(); c.setLineDash([U * 0.008, U * 0.005]); c.stroke(); } else { way(); if (a.s === 'fill') { c.globalAlpha = 0.3; c.globalCompositeOperation = 'multiply'; } else c.fillStyle = '#fff'; c.fill(); }
          c.restore(); continue;
        }
        if (/^(staff|grand)$/.test(a.s)) c.lineWidth = Math.max(1, U * 0.0011);
        for (const l of this.lines(a)) { c.beginPath(); for (let k = 0; k < l.length; k += 2) c.lineTo(...at(l[k], l[k + 1])); c.stroke(); }
        if (a.s === 'arrow') { c.setLineDash([]); const [x, y] = at(a.p[2], a.p[3]), [x0, y0] = at(a.p[0], a.p[1]), t = Math.atan2(y - y0, x - x0), h = (0.006 + a.w / 250) * U; c.beginPath(); c.moveTo(x + h * 0.2 * Math.cos(t), y + h * 0.2 * Math.sin(t)); for (const s of [-1, 1]) c.lineTo(x - h * Math.cos(t + s * 0.45), y - h * Math.sin(t + s * 0.45)); c.closePath(); c.fill(); }
        c.restore();
      } else if (a.t === 'stamp') {
        const size = (a.z / 1000) * U;
        c.save();
        c.fillStyle = a.c || '#e5383b'; c.strokeStyle = a.c || '#e5383b';
        c.textAlign = 'center'; c.textBaseline = 'middle';
        const [x, y] = at(a.x, a.y);
        if (a.s === 'fermata') {
          c.lineWidth = size * 0.09; c.beginPath(); c.arc(x, y + size * 0.15, size * 0.45, Math.PI, 0); c.stroke();
          c.beginPath(); c.arc(x, y + size * 0.05, size * 0.08, 0, Math.PI * 2); c.fill();
        } else if (DRAWN[a.s]) {
          const k = size / 26; c.translate(x - 12 * k, y - 12 * k); c.scale(k, k); c.lineWidth = 2.2; c.lineCap = c.lineJoin = 'round'; c.stroke(new Path2D(DRAWN[a.s]));
        } else {
          const dyn = /^(p{1,3}|mp|mf|f{1,3}|sfz|fp)$/.test(a.s);
          if (a.k != null) c.font = `${/i/.test(a.k) ? 'italic ' : ''}${/b/.test(a.k) ? 'bold ' : ''}${Math.round(size * (a.s.length > 3 ? 0.6 : 1))}px Georgia, "Times New Roman", serif`;
          else c.font = `${dyn ? 'italic bold ' : a.s.length > 2 ? 'italic ' : 'bold '}${Math.round(size * (a.s.length > 3 ? 0.6 : 1))}px ${dyn || a.s.length > 2 ? 'Georgia, "Times New Roman", serif' : 'system-ui, sans-serif'}`;
          const T = String(a.s).split('\n'), lh = size * (a.s.length > 3 ? 0.6 : 1) * 1.2; T.forEach((s, i) => c.fillText(s, x, y + (i - (T.length - 1) / 2) * lh));
        }
        c.restore();
      }
    }
    if (this.sel && this.sel[0] === P.src && !this.printing) { const b = this.box(this.sel[1], P.own), g = 0.008, q = [at(b[0] - g, b[1] - g * P.own), at(b[2] + g, b[3] + g * P.own)]; c.save(); c.setLineDash([U * 0.008, U * 0.005]); c.lineWidth = Math.max(1.5, U * 0.002); c.strokeStyle = '#6d5efc'; c.strokeRect(Math.min(q[0][0], q[1][0]), Math.min(q[0][1], q[1][1]), Math.abs(q[1][0] - q[0][0]), Math.abs(q[1][1] - q[0][1])); c.restore(); }
    both.forEach((g) => g.restore());
  }
  // point on the page of the file in 0..1
  rel(P, e) { const r = P.an.getBoundingClientRect(); return this.inv(P, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); }
  /** the reach of the eraser as a part of the page's width */
  rubR(P) { return this.opt.erase.r / (P.rot % 180 ? P.h / P.ch : P.w / P.cw); }
  eraseAt(P, x, y) {
    const list = this.ann[P.src], O = this.opt.erase, R = this.rubR(P); if (!list || !list.length) return false;
    const far = (a) => { const b = room(a), g = R + (a.w || 0) / 1000 + 0.004, h = g * P.own; return x < b[0] - g || x > b[2] + g || y < b[1] - h || y > b[3] + h; };
    const gone = list.filter((a) => a !== this.spare && (!O.only || a.t === O.only) && !(isLine(a) && far(a)) && this.hit(P, x, y, R, a)); if (!gone.length) return false; let keep = list;
    if (O.how === 'part') { keep = list.flatMap((a) => (!gone.includes(a) ? [a] : a.t === 'pen' || a.t === 'hl' ? cutLine(a, x, y, R, P.own) || [a] : [])); if (keep.length === list.length && keep.every((a, i) => a === list[i])) return false; }
    else keep = list.filter((a) => !gone.includes(a));
    if (!this.erasing) { this.pushUndo(); this.erasing = true; }
    this.ann[P.src] = keep; this.drawSoon(P, gone.every(isLine) ? gone : null); return true;
  }
  bindDraw(P) {
    const an = P.an;
    let cur = null, pid = null, down = null;
    an.addEventListener('pointerdown', (e) => {
      const penBtn = rubs(e) || (e.pointerType === 'pen' && this.air.held());
      let tool = penBtn && this.opt.erase.btn !== 'none' ? this.opt.erase.btn : this.tool;
      // the pen draws even in "Ansehen" (a pen is for writing); in a layer it has opened, fingers and the palm do not count
      if (tool === 'none' && e.pointerType === 'pen' && !this.perf) tool = 'pen'; if (this.perf) tool = 'none';
      if (tool === 'none' || tool === 'link') return;
      const pen = e.pointerType === 'pen'; if (pen) this.penOpen(e.clientY); if (!pen && (this.penOnly || this.penNear()) && e.pointerType === 'touch') return;
      if (cur && !pen) return; // one stroke at a time
      e.preventDefault();
      try { an.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      const [x, y] = this.rel(P, e);
      // it was the resting hand after all: the pen came down, or the system took the touch back
      if (e.pointerType === 'touch') this.palm = () => { this.palm = null; if (!cur) return; const a = cur; cur = null; pid = null; P.now = null; this.rubAt(null); if (a.erase) { if (this.erasing) { this.doUndo(); this.redo = []; } this.erasing = false; } else if (!a.drag) this.drawAnn(P); };
      pid = e.pointerId; down = { t: performance.now(), x: e.clientX, y: e.clientY, n: this.undo.length };
      if (tool === 'pick') { const a = this.hit(P, x, y); this.select(a ? [P.src, a] : null); cur = a ? { drag: a, x, y } : null; if (!a) pid = null; return; }
      if (tool === 'erase') { this.erasing = false; this.rubAt(e); this.eraseAt(P, x, y); cur = { erase: true, x, y }; return; }
      const own = pen && !this.noPress && tool === 'pen' && this.opt.pen.o === 100; // the line follows the pressure of the pen
      if (tool === 'stamp' || tool === 'text') {
        let s = this.stamp;
        if (tool === 'text') { s = prompt('Text für die Anmerkung ( | beginnt eine neue Zeile):', ''); if (!s) { pid = null; return; } s = s.slice(0, 200).replace(/\s*\|\s*/g, '\n'); }
        this.pushUndo();
        this.add(P.src, { t: 'stamp', s, x: +x.toFixed(4), y: +y.toFixed(4), z: this.opt[tool].z, c: this.opt[tool].c, ...(tool === 'text' ? { k: this.opt.text.k } : {}) });
        this.drawAnn(P); this.save();
        pid = null;
        return;
      }
      if (tool === 'shape') { if (this.shape === 'clip' && this.rec.sheet) { this.toast('Ausschnitte gehen in PDFs und Bildern. Noten kopierst du im Editor.', 3200); pid = null; return; } const v = [+x.toFixed(4), +y.toFixed(4)]; const O = this.opt.shape; cur = { t: 'shape', s: this.shape, c: O.c, w: O.w, ...(O.o < 100 ? { o: O.o } : {}), ...(O.d && !/^(fill|cover|clip|staff|grand)$/.test(this.shape) ? { d: O.d } : {}), p: [...v, ...v] }; return; }
      const O = this.opt[tool]; cur = { t: tool, c: O.c, w: O.w, ...(tool === 'hl' || O.o < 100 ? { o: O.o } : {}), p: [+x.toFixed(4), +y.toFixed(4)], ...(own ? { f: [press(e)] } : {}) };
      P.now = cur; this.drawAnn(P, cur);
    });
    an.addEventListener('pointermove', (e) => {
      if (pid !== e.pointerId || !cur) return;
      if (this.live && e.pointerType === 'touch' && !cur.erase && !cur.drag) { cur = null; pid = null; P.now = null; this.drawAnn(P); return; } // a second finger: zooming, not writing
      e.preventDefault(); if (down) cur.far = Math.max(cur.far || 0, Math.hypot(e.clientX - down.x, e.clientY - down.y));
      if (!cur.erase && /^(pen|hl)$/.test(cur.t) && this.opt.erase.btn === 'erase' && rubs(e)) { const a = cur; cur = { erase: true }; P.now = null; if (a.p.length > 4) { this.pushUndo(); this.add(P.src, even(a)); this.save(); this.spare = a; } this.erasing = false; this.redraw(P.src); } // the button was pressed while writing
      if (cur.drag || cur.t === 'shape') {
        const [x, y] = this.rel(P, e); if (cur.drag) { if (!cur.moved) { if (Math.hypot(x - cur.x, (y - cur.y) / P.own) < 0.006) return; cur.moved = true; this.pushUndo(); } this.move(cur.drag, x - cur.x, y - cur.y); cur.x = x; cur.y = y; } else { cur.p[2] = +x.toFixed(4); cur.p[3] = +y.toFixed(4); if (/^(line|arrow)$/.test(cur.s) && Math.abs(cur.p[3] - cur.p[1]) < 0.012) cur.p[3] = cur.p[1]; }
        if (!this.raf) this.raf = requestAnimationFrame(() => { this.raf = null; this.drawAnn(P, cur && cur.t === 'shape' ? cur : null); }); return;
      }
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const ev of evs.length ? evs : [e]) {
        const [x, y] = this.rel(P, ev);
        if (cur.erase) { this.rubAt(ev); const R = this.rubR(P), n = Math.min(40, Math.ceil(Math.hypot(x - (cur.x ?? x), (y - (cur.y ?? y)) / P.own) / (R * 0.8))) || 1; for (let j = 1; j <= n; j++) this.eraseAt(P, cur.x == null ? x : cur.x + ((x - cur.x) * j) / n, cur.y == null ? y : cur.y + ((y - cur.y) * j) / n); cur.x = x; cur.y = y; continue; }
        const n = cur.p.length; if (cur.t === 'hl' && this.opt.hl.flat) { cur.p = [cur.p[0], cur.p[1], +(P.rot % 180 ? cur.p[0] : x).toFixed(4), +(P.rot % 180 ? y : cur.p[1]).toFixed(4)]; continue; }
        if (Math.abs(cur.p[n - 2] - x) + Math.abs(cur.p[n - 1] - y) < 0.0015) continue;
        cur.p.push(+x.toFixed(4), +y.toFixed(4)); if (cur.f) cur.f.push(Math.round((cur.f[cur.f.length - 1] * 2 + press(ev)) / 3)); // a little smoothed
      }
      if (!cur.erase) {
        if (!this.raf) this.raf = requestAnimationFrame(() => { this.raf = null; if (cur && !cur.erase) this.drawAnn(P, cur); });
      }
    });
    const end = (e) => {
      if (pid !== e.pointerId) return; if (e.pointerType === 'touch') { if (e.type === 'pointercancel' && this.palm) { this.palm(); if (!cur) return; } this.palm = null; }
      // two quick taps with the pen: from the pen to the eraser and back. The dot of the first tap goes again
      if (e.pointerType === 'pen' && e.type === 'pointerup' && this.edit && this.opt.erase.two && cur && !cur.drag && (cur.erase ? this.tool === 'erase' : /^(pen|hl)$/.test(cur.t))) {
        const T = this.tapAt, now = performance.now(), tap = down && now - down.t < 220 && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 7 && (cur.far || 0) < 7;
        if (tap && T && now - T.t < 420 && Math.hypot(e.clientX - T.x, e.clientY - T.y) < 16) {
          this.tapAt = null; if (this.undo.length > T.n) { this.undo.length = T.n + 1; this.doUndo(); this.redo = []; } this.erasing = false; pid = null; cur = null; P.now = null; this.rubAt(null); this.redraw(P.src);
          this.swapTool(); return;
        }
        this.tapAt = tap ? { t: now, x: e.clientX, y: e.clientY, n: down.n } : null;
      }
      pid = null; P.now = null; this.rubAt(null);
      if (e.pointerType === 'pen') { // if the tools are not there yet, they come once the pen rests
        clearTimeout(this.penT); if (this.wait) { this.wait = false; this.penT = setTimeout(() => { this.layout(); this.goTo(this.cur || 0, 0, true); }, 700); }
        else if (this.penOpens()) this.penT = setTimeout(() => { if (this.rec && !this.penDown && this.penOpens()) this.setEdit(true, 'pen'); }, 600);
      }
      if (cur && cur.erase) { if (this.erasing) this.save(); this.erasing = false; this.spare = null; cur = null; return; }
      if (cur && cur.drag) { if (cur.moved) { this.save(); this.redraw(P.src); } cur = null; return; }
      if (cur && cur.t === 'shape' && Math.hypot(cur.p[2] - cur.p[0], (cur.p[3] - cur.p[1]) / P.own) < 0.012) { cur = null; this.drawAnn(P); return; }
      const box = cur && cur.t === 'pen' && this.opt.pen.scr && scratch(cur.p, P.own); if (box) {
        const in_ = (x, y) => x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3], gone = (this.ann[P.src] || []).filter((a) => !this.hidden(a) && (a.p ? this.lines(a).flatMap((l) => { const o = []; for (let k = 0; k < l.length; k += 2) o.push(in_(l[k], l[k + 1])); return o; }).filter(Boolean).length >= Math.max(1, a.p.length * 0.15) || this.hit(P, (box[0] + box[2]) / 2, (box[1] + box[3]) / 2) === a : in_(a.x, a.y)));
        if (gone.length) { this.pushUndo(); this.ann[P.src] = this.ann[P.src].filter((a) => !gone.includes(a)); cur = null; this.save(); this.redraw(P.src); return; }
      }
      if (cur && cur.p.length >= 2) {
        this.pushUndo();
        if (cur.s === 'clip') { const b = this.box(cur); if (b[2] - b[0] < 0.01 || b[3] - b[1] < 0.005) { cur = null; this.redraw(P.src); return; } cur.p = b.slice(); cur.r = b.slice(); cur.q = P.src; }
        this.add(P.src, even(cur));
        this.save(); if (cur.s === 'clip') { const a = cur; this.move(a, 0.012, 0.012); this.setTool('pick'); this.select([P.src, a]); this.toast('Kopie liegt oben auf: ziehen, oder „Kopieren“ und auf einer anderen Seite einfügen.', 3600); }
      }
      cur = null;
      this.pages.forEach((q) => q.src === P.src && q.rendered && this.drawAnn(q));
    };
    an.addEventListener('pointerup', end);
    an.addEventListener('pointercancel', end);
    an.addEventListener('contextmenu', (e) => { if (this.tool !== 'none') e.preventDefault(); });
  }
}
