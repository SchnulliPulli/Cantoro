// Score display (OpenSheetMusicDisplay) + practice playback engine.
import { writtenTempi, bpmAt, keyed } from './tempo.js';
import { Late, patchDrawer } from './nachzeichnen.js';
import { hideRule } from './leerzeilen.js';
import { soundFor } from './sounds.js';
import { colour, bow, needed } from './orchester.js';
import { soundsIn } from './editor.js';
import { unzip, isZip, decodeText } from './zip.js';
import { readCapx, roleOf } from './capella.js';
import { playOrder, navFromXML } from './navorder.js';
import { expressionOf, voiced, drumVel } from './express.js';
import { patchOssia } from './editor.js';
import { patchSkyline, readIn } from './osmdfast.js';
import { tenorClef } from './musicxml.js';
import { fillRepeats } from './faulenzer.js';
import { xmlDoc } from './xmldoc.js';
import { DRUM, drumFrom, drumHeight, drumIdx, drumLike } from './drums.js';
import { layOut, layReset, partLines, tooTall } from './pagelay.js';

const OSMD_URL = new URL('../vendor/osmd-schritte.min.js', import.meta.url).href;
let osmdPromise = null;
export function loadOSMD() {
  if (window.opensheetmusicdisplay) return Promise.resolve(window.opensheetmusicdisplay);
  if (!osmdPromise) {
    osmdPromise = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = OSMD_URL;
      s.onload = () => { patchSkyline(window.opensheetmusicdisplay); patchOssia(window.opensheetmusicdisplay); res(window.opensheetmusicdisplay); };
      s.onerror = () => { osmdPromise = null; rej(new Error('Notenanzeige konnte nicht geladen werden (offline?)')); };
      document.head.appendChild(s);
    });
  }
  return osmdPromise;
}

// Convert any supported file to MusicXML text
// without <?xml at the beginning OSMD would take the notes for an address
export async function fileToMusicXML(buf, name) { const t = String(await fileText(buf, name)).replace(/^[\uFEFF\s]+/, ''), xml = /^<(!DOCTYPE|!--|score-)/i.test(t) ? '<?xml version="1.0" encoding="UTF-8"?>\n' + t : t; return tenorClef(fillRepeats(xml), /\.capx?$/i.test(name)); }
async function fileText(buf, name) {
  const lower = name.toLowerCase();
  if (/\.midi?$/.test(lower) || (buf.byteLength > 14 && new Uint8Array(buf, 0, 4).every((b, i) => b === [0x4d, 0x54, 0x68, 0x64][i]))) {
    const { midiToMusicXML } = await import('./midifile.js');
    return midiToMusicXML(buf, name.replace(/\.[^.]+$/, '').replace(/_/g, ' '));
  }
  if (lower.endsWith('.capx') || lower.endsWith('.cap')) {
    if (lower.endsWith('.cap') && !isZip(buf)) throw new Error('Das alte capella-Format .cap (binär) wird nicht unterstützt. Bitte in capella als .capx speichern.');
    return readCapx(buf, name);
  }
  if (/\.msc[zx]$/.test(lower)) return (await import('./mscz.js')).readMscz(buf);
  if (isZip(buf)) {
    const z = unzip(buf);
    if (z.find((n) => /\.mscx$/i.test(n))) return (await import('./mscz.js')).readMscz(buf);
    if (z.find((n) => /score\.xml$/i.test(n)) && !z.find((n) => /container\.xml$/i.test(n))) return readCapx(buf, name);
    let root = null;
    const cont = z.find((n) => /META-INF\/container\.xml$/i.test(n));
    if (cont) {
      const m = /full-path="([^"]+)"/.exec(await z.text(cont));
      if (m) root = m[1];
    }
    if (!root) root = z.find((n) => !n.startsWith('META-INF') && /\.(xml|musicxml)$/i.test(n));
    if (!root) throw new Error('Keine MusicXML-Datei im Archiv gefunden');
    return z.text(root);
  }
  const text = decodeText(new Uint8Array(buf));
  if (/<score\b[^>]*CapXML/i.test(text.slice(0, 2000))) return readCapx(buf, name);
  if (/<museScore\b/.test(text.slice(0, 2000))) return (await import('./mscz.js')).msToXml(text);
  if (!/<score-(partwise|timewise)/.test(text)) throw new Error('Unbekanntes Dateiformat. Unterstützt: MusicXML (.musicxml, .xml, .mxl), MuseScore (.mscz, .mscx), capella (.capx) und MIDI (.mid)');
  return text;
}

// parts without a name would be shown with their internal id ("Instr. P1f3…")
function namedParts(xml) {
  const n = (xml.match(/<score-part\b/g) || []).length; let i = 0;
  return xml.replace(/<score-part\b[^>]*\bid="([^"]*)"[^>]*>[\s\S]*?<\/score-part>/g, (sp, id) => {
    i++;
    const m = /<part-name\b[^>]*>([\s\S]*?)<\/part-name>|<part-name\b[^>]*\/>/.exec(sp);
    if (m && m[1] && m[1].trim()) return sp;
    const at = xml.indexOf(`<part id="${id}"`), two = at > 0 && /<staves>\s*[2-9]/.test(xml.slice(at, at + 6000));
    const tag = `<part-name>${two ? 'Klavier' : n > 1 ? `Stimme ${i}` : 'Stimme'}</part-name>`;
    return m ? sp.replace(m[0], tag) : sp.replace(/^(<score-part\b[^>]*>)/, `$1${tag}`);
  });
}
// CSS zoom that also counts in getBoundingClientRect (current browsers); others draw again as before
let zoomOk = null;
const cssZoom = () => { if (zoomOk == null) { const d = document.createElement('div'), i = document.createElement('div'); d.style.cssText = 'position:absolute;visibility:hidden;zoom:2'; i.style.cssText = 'width:10px;height:1px'; d.append(i); document.body.append(d); zoomOk = Math.round(i.getBoundingClientRect().width) === 20; d.remove(); } return zoomOk; };
/** staves (counted through all parts) with the percussion clef */
function drumStaves(xml) {
  const out = new Set(); if (typeof xml !== 'string' || !/>\s*percussion\s*</.test(xml)) return out;
  let id = 0;
  xmlDoc(xml).querySelectorAll('score-partwise > part').forEach((p) => {
    const n = Math.max(1, ...[...p.querySelectorAll('attributes > staves')].map((x) => +x.textContent || 1));
    p.querySelectorAll('attributes > clef').forEach((c) => { if (((c.querySelector('sign') || {}).textContent || '').trim() === 'percussion') out.add(id + (+c.getAttribute('number') || 1) - 1); });
    id += n;
  });
  return out;
}
/** notes of a staff with several voices that stand there alone: the other voices, whose rest is not printed either, sing them as well (n.un) */
export function unison(raw, voices, printed) {
  for (const s of raw) for (const n of s.notes) { const V = voices[n.staff]; if (!V || V.length < 2 || !V.includes(n.v)) continue; const o = V.filter((v) => v !== n.v && !(printed.get(n.staff + ':' + v) || []).some(([a, b]) => a < s.ts + 1e-4 && b > s.ts + 1e-4)); if (o.length) n.un = o; }
}
export class ScorePlayer {
  constructor({ container, engine, hooks }) {
    this.container = container;
    this.engine = engine;
    this.hooks = hooks; // mark(midi, cls, on), clearMarks(), ensureVisible(midis), flashWrong(midi), onState(), onStats(), onStep()
    this.osmd = null;
    this.steps = [];
    this.pos = 0;
    this.playing = false;
    this.mode = 'listen'; // listen | along | wait | sing
    this.sing = null; this.singOwn = 0; this.lead = false; // the singer's voice { staff, v }, how loud the app plays it, listening with it in front
    this.rate = 1;
    this.practice = new Set([0, 1]); // staves the user plays
    this.accomp = true;
    this.metronome = false;
    this.countIn = true;
    this.loop = { on: false, a: 1, b: 4 };
    this.timers = new Set();
    this.staffMix = []; // [{vol, mute, solo}]
    this.stats = { ok: 0, wrong: 0, missed: 0 };
    this.zoom = 1;
    this.singInput = false; // input comes from the microphone (one voice)
    this.octaveFree = false; // accept the right note in any octave
    this.speedUp = { on: false, step: 5, max: 100 };
    this.adaptive = false; // smart tempo: faster after clean loop passes, slower after messy ones
    this.measStats = {}; // measure index -> {ok, wrong, missed}
    this.pass = { ok: 0, wrong: 0, missed: 0 };
    this.target = null; // currently sounding practice note {midi, start, end}
    this.intonation = null; // per-note intonation log for singing
    // view like a PDF reader: page format + size; follow the music while playing
    this.view = { format: 'Endless', fit: 'width' }; // fit: 'width' | 'page' | number (zoom)
    this.baseZoom = 1;
    this.autoScroll = true;
    this.acc = { on: false, inst: 'grand', vol: 0.6 }; // automatic accompaniment from chords / figured bass
    this.accByMeas = null; // per measure: [{off, dur, midis, vel}]
    this.playRepeats = true; // follow repeats, voltas, D.C. / D.S. / Coda while playing
    this.skipRests = false; // rush through long rests where nothing sounds (else: skip button)
    this.userScrollAt = 0;
  }

  async init() {
    if (this.osmd) return;
    const lib = await loadOSMD();
    // the scroll box (#osmd) holds a page element that OSMD draws into; its width is the page size
    this.scroller = this.container;
    this.page = document.createElement('div');
    this.page.className = 'sheet-page';
    this.scroller.prepend(this.page);
    patchDrawer(lib);
    this.osmd = new lib.OpenSheetMusicDisplay(this.page, { percussionOneLineCutoff: 0,
      autoResize: false,
      backend: 'svg',
      drawTitle: true,
      drawComposer: true,
      drawCredits: false,
      drawPartNames: true,
      drawPartAbbreviations: true,
      followCursor: false,
      autoBeam: true,
      pageFormat: this.view.format,
      pageBackgroundColor: '#ffffff',
      cursorsOptions: [{ type: 0, color: '#7468ff', alpha: 0.45, follow: false }],
    });
    this.osmd.EngravingRules.RenderSingleHorizontalStaffline = false;
    // the user scrolls by hand: auto-scroll waits a moment
    const manual = () => { this.userScrollAt = performance.now(); };
    ['wheel', 'touchmove'].forEach((ev) => this.scroller.addEventListener(ev, manual, { passive: true }));
    this.scroller.addEventListener('keydown', (e) => { if (/^(PageUp|PageDown|ArrowUp|ArrowDown)$/.test(e.key)) manual(); });
    // re-layout when the available size changes (fit to width / whole page)
    // compared with the size the sheet was last drawn at: a piece loaded while the view was hidden
    // (width 0, e.g. while "Bearbeiten" was shown) is drawn again as soon as it becomes visible
    let rt = null;
    this.renderedW = 0; this.renderedH = 0;
    new ResizeObserver(() => this.checkSize()).observe(this.scroller);
    this.checkSize = () => {
      const w = this.scroller.clientWidth, h = this.scroller.clientHeight;
      if (!w || !h || this.loading || !this.steps.length) return;
      if (Math.abs(w - this.renderedW) < 8 && (this.view.fit !== 'page' || Math.abs(h - this.renderedH) < 8)) return;
      if (this.renderedW && this.rescale()) return;
      clearTimeout(rt);
      // turning the device: first the old picture in the new size, then the new lines
      if (this.renderedW && cssZoom()) this.page.style.zoom = this.cz * Math.min(1, w / this.renderedW);
      rt = setTimeout(() => requestAnimationFrame(() => setTimeout(() => this.redo())), this.renderedW ? 180 : 0);
    };
    // tap on a measure to jump there
    this.container.addEventListener('click', (e) => {
      if (!this.steps.length || this.container.dataset.noJump) return;
      const hit = this.noteAt(e.clientX, e.clientY);
      if (hit) this.gotoStep(hit.step);
      else { const m = this.measureAt(e.clientX, e.clientY); if (m != null) this.gotoMeasure(m + 1); }
    });
  }

  measureAt(cx, cy) {
    const gs = !this.moving && this.osmd && this.osmd.GraphicSheet;
    const svgs = [...this.page.querySelectorAll('svg')];
    if (!svgs.length || !gs) return null;
    const pages = gs.MusicPages || [];
    const u = 10 * this.osmd.zoom * (this.cz || 1);
    for (const row of gs.MeasureList || []) {
      for (const gm of row || []) {
        if (!gm || !gm.PositionAndShape || (gm.ParentStaffLine && gm.ParentStaffLine.hiddenLine)) continue;
        const sys = gm.ParentMusicSystem;
        const pi = sys && sys.Parent ? Math.max(0, pages.indexOf(sys.Parent)) : 0;
        const svg = svgs[pi] || svgs[0];
        const r = svg.getBoundingClientRect();
        const x = (cx - r.left) / u, y = (cy - r.top) / u;
        const b = gm.PositionAndShape;
        const ax = b.AbsolutePosition.x, ay = b.AbsolutePosition.y;
        if (x >= ax + b.BorderLeft && x <= ax + b.BorderRight && y >= ay + b.BorderTop - 2 && y <= ay + b.BorderBottom + 2) {
          return gm.parentSourceMeasure ? gm.parentSourceMeasure.measureListIndex : null;
        }
      }
    }
    return null;
  }

  // the note (step) under the mouse / finger: nearest note column in the measure that was hit
  noteAt(cx, cy) {
    const gs = !this.moving && this.osmd && this.osmd.GraphicSheet;
    const svgs = [...this.page.querySelectorAll('svg')];
    if (!svgs.length || !gs || !this.steps.length) return null;
    const pages = gs.MusicPages || [];
    const u = 10 * this.osmd.zoom * (this.cz || 1);
    let best = null;
    for (const row of gs.MeasureList || []) {
      for (const gm of row || []) {
        if (!gm || !gm.PositionAndShape || (gm.ParentStaffLine && gm.ParentStaffLine.hiddenLine)) continue;
        const sys = gm.ParentMusicSystem;
        const pi = sys && sys.Parent ? Math.max(0, pages.indexOf(sys.Parent)) : 0;
        const r = (svgs[pi] || svgs[0]).getBoundingClientRect();
        const x = (cx - r.left) / u, y = (cy - r.top) / u;
        const b = gm.PositionAndShape;
        const ax = b.AbsolutePosition.x, ay = b.AbsolutePosition.y;
        if (!(x >= ax + b.BorderLeft && x <= ax + b.BorderRight && y >= ay + b.BorderTop - 2 && y <= ay + b.BorderBottom + 2)) continue;
        // all staves of this system/measure column count, so a click between staves still finds the beat
        const col = (row || []).filter(Boolean);
        for (const g of col) {
          for (const se of g.staffEntries || []) {
            const src = se.sourceStaffEntry;
            if (!src || !se.PositionAndShape) continue;
            const ts = src.AbsoluteTimestamp ? src.AbsoluteTimestamp.RealValue : null;
            if (ts == null) continue;
            const d = Math.abs(se.PositionAndShape.AbsolutePosition.x - x);
            if (!best || d < best.d) best = { d, ts };
          }
        }
        break;
      }
      if (best) break;
    }
    if (!best) return null;
    // the step starting at that time (or the last one before it)
    // (with repeats a measure is played several times: take the pass nearest to the current position)
    const st = this.steps;
    let ci = -1, srcB = -Infinity;
    for (const s of st) { const src = s.src ?? s.ts; if (src <= best.ts + 1e-6 && src > srcB) { srcB = src; ci = s.ci; } }
    let step = -1, bd = Infinity;
    st.forEach((s, i) => { if (s.ci === ci) { const d = Math.abs(i - Math.max(0, this.pos)); if (d < bd) { bd = d; step = i; } } });
    return step < 0 ? null : { step, ts: best.ts };
  }

  gotoStep(i) {
    const was = this.active;
    if (was) this.pause();
    this.seek(Math.max(0, Math.min(this.steps.length - 1, i)));
    if (was) this.play();
  }

  // ---------- view: page format, size, auto-scroll ----------
  static PAGES = { A4_P: [794, 1123], A4_L: [1123, 794], Letter_P: [816, 1056], Letter_L: [1056, 816] };
  // lines and pages of the sheet the piece comes from (print marks and page size in the MusicXML)
  static breaksOf(xml) {
    const s = typeof xml === 'string' ? xml : '', a = s.search(/<part[ >]/), b = s.indexOf('</part>', a), one = a >= 0 ? s.slice(a, b < 0 ? undefined : b) : '';
    const pages = (one.match(/<print[^>]*new-page="yes"/g) || []).length;
    const lines = (one.match(/<print[^>]*new-(system|page)="yes"/g) || []).length;
    const h = /<page-height>\s*([\d.]+)/.exec(s), w = /<page-width>\s*([\d.]+)/.exec(s), r = h && w ? w[1] / h[1] : 0;
    const heads = []; if (/font-size="(1[5-9]|2\d)/.test(one)) one.split(/<measure[ >]/).slice(1).forEach((m, i) => { if (i && [...m.split('<note')[0].matchAll(/<words([^>]*)>/g)].some((q) => /font-weight="bold"/.test(q[1]) && /font-size="(1[5-9]|2\d)/.test(q[1]))) heads.push(i); });
    return { heads, lines: lines + 1, pages: pages + 1, any: lines > 0, ratio: r > 0.4 && r < 2.5 ? r : 210 / 297 };
  }
  layoutView() {
    const orig = this.view.format === 'Original', br = this.breaks || ScorePlayer.breaksOf('');
    const paged = this.view.format !== 'Endless';
    this.scroller.classList.toggle('paged', paged);
    let z;
    if (!paged) {
      this.page.style.width = '';
      z = typeof this.view.fit === 'number' ? this.view.fit : this.baseZoom;
    } else {
      const [pw] = this.pageSize(); z = this.pageZoom();
      // OSMD takes the page width from its container: exactly one page wide while it draws
      this.page.style.width = Math.round(pw * z) + 'px';
      this.page.style.padding = '0';
    }
    this.zoom = Math.max(0.25, Math.min(3, z));
    if (this.osmd) {
      this.osmd.setOptions({ pageFormat: orig ? 'A4_P' : this.view.format, newSystemFromXML: orig && br.any, newPageFromXML: orig && br.any });
      if (orig) this.osmd.setCustomPageFormat(Math.round(br.ratio * 1000), 1000);
      this.osmd.zoom = this.zoom;
    }
  }
  // as on the original: the notes get smaller until every line and every page takes what stood there
  fitOriginal() {
    const br = this.breaks;
    if (this.origKey !== br) { this.origKey = br; this.origF = 1; }
    let f = this.origF || 1; const t0 = performance.now();
    for (;;) {
      this.osmd.zoom = this.zoom * f;
      this.osmd.render();
      const P = this.osmd.GraphicSheet.MusicPages, n = P.reduce((a, p) => a + p.MusicSystems.length, 0);
      if ((n <= br.lines && P.length <= br.pages) || f < 0.42 || performance.now() - t0 > 6000) break;
      f *= Math.max(0.78, Math.min(0.94, Math.sqrt(br.lines / n)));
    }
    this.origF = f;
  }
  // own bars per line, lines per page or distances
  ownLay() { const l = this.lay || {}; return !!(l.mpl || l.lps || (l.sys && l.sys !== 1) || (l.staff && l.staff !== 1)); }
  renderSheet() {
    this.prep = (this.prep || 0) + 1; // a layout still under way in small steps is out of date now
    this.late = this.late || new Late({ scroller: () => this.scroller, unit: () => 10 * this.osmd.zoom * (this.cz || 1), busy: () => this.playing, done: (rows) => { if (this.onDrawn) this.onDrawn({ GraphicSheet: { MeasureList: rows } }); } });
    const n = this.osmd.Sheet ? this.osmd.Sheet.SourceMeasures.length * this.osmd.Sheet.Staves.length : 0; this.late.collect(n > 40, () => this.renderAll());
  }
  // hide: { hide, hideTop } of the piece: voices that rest through a whole line are left out there
  noEmpty() { hideRule(this.osmd.EngravingRules, this.hide); }
  renderAll() {
    this.layRes = null; clearTimeout(this.zoomT); this.page.style.zoom = ''; this.cz = 1;
    layReset(this.osmd); this.noEmpty();
    this.layoutView();
    this.previewZoom(1);
    if (this.view.format === 'Original' && this.breaks && this.breaks.any && !this.ownLay()) this.fitOriginal();
    else if ((this.osmd.partStarts = (this.breaks && this.breaks.heads) || [], this.ownLay())) this.layRes = layOut(this.osmd, { nums: '', mx: 13, my: 13, spread: false, ...this.lay, ...this.hide }, { page: this.view.format === 'Endless' ? null : { k: this.zoom }, own: this.view.format === 'Original', ms: 5000, soft: this.view.format === 'Endless' ? 0.45 : 0.34 });
    else { partLines(this.osmd, this.osmd.partStarts); this.osmd.render(); }
    // no staff may be cut off at the bottom of a page
    if (this.view.format !== 'Endless') for (let i = 0; i < 5; i++) { const k = tooTall(this.osmd); if (k >= 1 || this.osmd.zoom < 0.08) break; this.osmd.zoom *= k * 0.985; this.osmd.render(); if (this.view.format === 'Original') this.origF = this.osmd.zoom / this.zoom; }
    if (this.onDrawn) this.onDrawn(this.osmd);
    this.drawnZoom = this.drawnK = this.zoom;
    this.renderedW = this.scroller.clientWidth; this.renderedH = this.scroller.clientHeight;
    // afterwards the pages may flow side by side when there is room (like a PDF reader)
    this.page.style.width = '';
    this.page.style.padding = '';
  }
  // pages have the same lines at every size: a new size needs no new drawing, only a new scale.
  // Drawing a long choir piece again takes a phone many seconds, in which nothing moves
  rescale() {
    if (this.view.format === 'Endless' || !this.osmd || this.loading || !this.steps.length || !this.drawnK || !cssZoom()) return false;
    const sc = this.scroller, rel = sc.scrollHeight ? sc.scrollTop / sc.scrollHeight : 0, was = this.zoom;
    const z = this.pageZoom(); this.zoom = this.drawnZoom = z; this.cz = z / this.drawnK;
    this.previewZoom(1); this.page.style.zoom = Math.abs(this.cz - 1) > 1e-3 ? this.cz : '';
    this.renderedW = sc.clientWidth; this.renderedH = sc.clientHeight;
    if (was !== z) sc.scrollTop = rel * sc.scrollHeight;
    if (this.playing && this.autoScroll) this.scrollToCursor(true);
    return true;
  }
  pageSize() { const br = this.breaks || ScorePlayer.breaksOf(''); return this.view.format === 'Original' ? (br.ratio < 1 ? [794, 794 / br.ratio] : [1123, 1123 / br.ratio]) : ScorePlayer.PAGES[this.view.format] || ScorePlayer.PAGES.A4_P; }
  pageZoom() {
    const [pw, ph] = this.pageSize(), aw = (this.scroller.clientWidth || 800) - 28, ah = (this.scroller.clientHeight || 600) - 28, f = this.view.fit;
    return Math.max(0.25, Math.min(3, typeof f === 'number' ? f : f === 'page' ? Math.min(aw / pw, ah / ph) : aw / pw));
  }
  setView(patch) {
    const paged = this.view.format; Object.assign(this.view, patch);
    if (paged !== this.view.format || !this.rescale()) this.redrawSoon();
  }
  // a long piece takes a moment: the choice is shown first, then the sheet is drawn, once for all quick changes
  redrawSoon(wait = 0) {
    if (!this.steps.length || !this.osmd) { this.layoutView(); return; }
    clearTimeout(this.soonT); this.hooks.onBusy && this.hooks.onBusy(true);
    this.soonT = setTimeout(() => requestAnimationFrame(() => { this.soonT = setTimeout(async () => { try { await this.redo(true); } finally { this.hooks.onBusy && this.hooks.onBusy(false); } }); }), wait);
  }
  // the sheet is enlarged at once as a picture; it is laid out anew when the fingers rest, so
  // zooming also works while playing
  zoomBy(k) {
    const z = Math.max(0.25, Math.min(3, this.zoom * k));
    this.view.fit = Math.round(z * 100) / 100;
    if (!this.osmd || this.loading || !this.steps.length) { this.zoom = this.view.fit; return; }
    this.zoom = this.view.fit;
    this.previewZoom(this.zoom / (this.drawnZoom || this.zoom));
    clearTimeout(this.zoomT);
    this.zoomT = setTimeout(() => { if (!this.rescale()) this.redo(true); }, 180);
  }
  previewZoom(f) {
    this.page.style.transformOrigin = '0 0';
    this.page.style.transform = Math.abs(f - 1) > 1e-3 ? `scale(${f})` : '';
  }
  // keep the cursor in view (top third), like turning pages; pauses briefly after manual scrolling
  scrollToCursor(ignoreUser = false) {
    const el = this.osmd && this.osmd.cursor && this.osmd.cursor.cursorElement;
    if (!el || el.style.display === 'none' || this.moving) return; // being laid out anew: the places are not final yet
    if (!ignoreUser && performance.now() - this.userScrollAt < 3500) return;
    const sc = this.scroller;
    const r = el.getBoundingClientRect(), c = sc.getBoundingClientRect();
    if (!r.height) return;
    const top = r.top - c.top, bot = r.bottom - c.top;
    if (top >= c.height * 0.06 && bot <= c.height * 0.82) return;
    const target = Math.max(0, sc.scrollTop + top - c.height * 0.18);
    sc.scrollTo({ top: target, behavior: Math.abs(target - sc.scrollTop) > c.height * 2 ? 'auto' : 'smooth' });
  }

  // key signature (fifths, mode) at the beginning of the piece, read from the MusicXML
  static keyOf(xml) {
    const f = /<key[^>]*>[\s\S]*?<fifths>\s*(-?\d+)\s*<\/fifths>(?:[\s\S]*?<mode>\s*(\w+)\s*<\/mode>)?[\s\S]*?<\/key>/.exec(keyed(xml) || xml);
    return { fifths: f ? +f[1] : 0, mode: f && f[2] ? f[2].toLowerCase() : 'major' };
  }

  // between the big steps of a long piece the page shows that it is alive
  breathe(xml) { return xml.length > 60000 ? new Promise((r) => setTimeout(r, xml.length > 400000 ? 40 : 12)) : null; }
  get long() { const S = this.osmd && this.osmd.Sheet; return !!S && S.SourceMeasures.length * S.Staves.length > 40; }
  // Laying out a long piece takes a phone many seconds. Here it is done in steps of a moment, so taps, the picture and the
  // sound go on; the drawing that follows takes over the result. Says no when something else came in between
  async prepare() {
    const O = this.osmd, c = O && O.graphic && O.graphic.calculator, run = this.prep = (this.prep || 0) + 1; if (!c || !c.calculateSteps || !this.long || this.ownLay() || (this.view.format === 'Original' && this.breaks && this.breaks.any)) return true;
    if (this.late) this.late.drop(); const zoom = this.page.style.zoom; layReset(O); this.noEmpty(); if (this.view.format === 'Endless' || !zoom) this.layoutView(); this.page.style.zoom = ''; const w = this.page.offsetWidth; this.page.style.zoom = zoom; if (!w) return true;
    partLines(O, (O.partStarts = (this.breaks && this.breaks.heads) || [])); if (O.quick) O.quick();
    const R = O.EngravingRules, vis = () => O.Sheet.Instruments.map((i) => +i.Visible).join(''), key = () => [O.zoom, this.page.offsetWidth, vis(), JSON.stringify(R.PageFormat && R.PageFormat.idString)].join(), g = O.graphic, was = [O.zoom, vis()].join();
    O.sheet.pageWidth = w / O.zoom / 10; R.PageHeight = R.PageFormat && !R.PageFormat.IsUndefined ? O.sheet.pageWidth / R.PageFormat.aspectRatio : 100001;
    const want = [O.zoom, w, vis(), JSON.stringify(R.PageFormat && R.PageFormat.idString)].join(); let t = performance.now(); delete c.calculate; this.moving = run;
    try { for (const it = c.calculateSteps(); !it.next().done;) if (performance.now() - t > 40) { await new Promise((r) => setTimeout(r)); if (run !== this.prep || O.graphic !== g || was !== [O.zoom, vis()].join()) return run === this.prep; t = performance.now(); } } finally { if (this.moving === run) this.moving = 0; }
    c.calculate = function () { delete this.calculate; if (key() !== want) this.calculate(); }; return true;
  }
  async load(xml, title) {
    this.stop(true); if (this.late) this.late.drop();
    await this.init();
    this.loading = true; // no re-layout (resize observer) while the new piece is read
    try {
      if (typeof xml === 'string') xml = namedParts(xml);
      this.breaks = ScorePlayer.breaksOf(xml); this.origKey = null;
      const draw = async (x) => {
        await readIn(this.osmd, typeof x === 'string' ? x.replace(/<tremolo type="(start|stop)"/g, '<tremolo type="single"') : x, title); // beams between two notes cannot be drawn, strokes can
        try { this.nav = navFromXML(x); } catch (e) { this.nav = null; }
        await this.breathe(xml); await this.prepare(); this.renderSheet(); await this.breathe(xml);
      };
      try { await draw(xml); } catch (err) {
        // the drawing library stumbles over something: open a tidied copy without added chord symbols instead
        console.warn('Noten werden bereinigt', err);
        try {
          const E = await import('./editor.js');
          const x = E.toMusicXML(E.fromMusicXML(xml)).replace(/<harmony[\s\S]*?<\/harmony>/g, '');
          await draw(x); xml = x;
        } catch (e) { throw err; }
      }
    } finally { this.loading = false; }
    this.osmd.cursor.show();
    this.xml = xml; await this.breathe(xml);
    try { this.written = writtenTempi(xml); } catch (e) { console.warn('Tempo', e); this.written = null; }
    await this.breathe(xml); this.buildExpression(); await this.breathe(xml);
    this.buildSteps();
    this.staves = this.describeStaves();
    this.staffMix = this.staves.map(() => ({ vol: 0.8, mute: false, solo: false }));
    this.practice = new Set(this.defaultPractice());
    this.pos = 0;
    this.seek(0);
    this.resetStats();
    this.hooks.onState();
    this.checkSize && this.checkSize(); // drawn while hidden or resized meanwhile: draw again
  }

  // dynamics, rit./accel., fermatas, ornaments, swing (js/express.js); without it every note sounds alike
  buildExpression() {
    this.expression = null; this.feltSteady = this.steady;
    const ex = this.hooks.expr ? this.hooks.expr() : null;
    if (!this.xml || !ex || !(ex.on || ex.human || ex.swing)) return;
    ex.steady = this.steady; // an even beat for the click and for playing along
    try { this.expression = expressionOf(this.xml, ex); } catch (e) { console.warn('Ausdruck', e); }
  }
  get steady() { return this.metronome || this.mode !== 'listen' || !!this.acc.on; }
  // click, play-along or accompaniment switched on or off: free or even tempo, also while it plays
  refreshFeel() {
    if (!this.expression || !this.steps.length) return;
    const ex = this.hooks.expr ? this.hooks.expr() : {}; if (!ex.human || this.feltSteady === this.steady) { this.feltSteady = this.steady; return; }
    this.rebuildLive();
  }
  // new expression without stopping: the music goes on at the same place
  rebuildLive(same = false) {
    const run = this.playing && !this.barrier, now = this.engine.now, old = this.steps.map((s) => s.t).concat(this.totalT), cur = run ? (now - this.t0) * this.rate : 0;
    if (!same) this.buildExpression(); this.retime();
    if (!run) return;
    let i = 0; while (i < old.length - 2 && old[i + 1] <= cur) i++;
    const neu = this.steps.map((s) => s.t).concat(this.totalT), f = Math.min(1, Math.max(0, (cur - old[i]) / ((old[i + 1] - old[i]) || 1)));
    if (cur >= 0) this.t0 = now - (neu[i] + f * (neu[i + 1] - neu[i])) / this.rate;
  }
  setExpression() {
    if (this.playing && this.barrier) this.pause();
    if (this.steps.length) this.rebuildLive(); else this.buildExpression();
    this.hooks.onState();
  }
  // seconds (at 100 %) from a step to a place `d` whole notes later in the same measure
  secFrom(s, d) {
    const x = this.expression;
    if (!x || s.meas >= x.nMeas) return d * s.spw;
    const o = s.ts - s.measStart;
    return x.span(s.meas, o, o + d) * s.spw;
  }

  // playback times of all steps. Long stretches where nothing sounds (multi-measure rests while
  // an orchestra plays) are shortened to one bar, so practice does not stall for a minute.
  retime() {
    const raw = this.steps;
    if (!raw.length) { this.totalT = 0; return; }
    raw.forEach((s) => { s.fast = false; });
    if (this.skipRests) {
      let until = 0, i = 0;
      while (i < raw.length) {
        const s = raw[i];
        if (s.notes.length || s.ts < until - 1e-9) {
          for (const n of s.notes) until = Math.max(until, s.ts + n.len);
          i++; continue;
        }
        let j = i;
        while (j < raw.length && !raw[j].notes.length) j++;
        const end = j < raw.length ? raw[j].ts : raw[raw.length - 1].measEnd;
        const bar = raw[i].measEnd - raw[i].measStart || 1;
        if (end - raw[i].ts > 2.01 * bar) {
          // keep the last bar before the entry in real time (count-in), rush through the rest
          for (let k = i; k < j; k++) if (raw[k].ts < end - bar - 1e-9) raw[k].fast = true;
        }
        i = j;
      }
    }
    let t = 0;
    for (const s of raw) {
      s.t = t;
      t += s.fast ? Math.min(0.12, s.dur * s.spw) : this.secFrom(s, s.dur);
    }
    this.totalT = t;
  }

  // a long rest of the voices that are heard right now (muted voices do not count): where does the
  // music go on? -> { to: step one bar before the next entry, bars } or null
  restSkipTarget(idx = this.pos) {
    const st = this.steps;
    const s = st[idx];
    if (!s || s.fast) return null;
    const heard = (n) => !n.tied && (this.staffGain(n.staff) > 0 || this.isPractice(n.staff));
    if (s.notes.some(heard)) return null;
    // nothing may still be ringing from before
    for (let k = idx - 1; k >= 0 && k >= idx - 200; k--) {
      if (st[k].notes.some((n) => heard(n) && st[k].ts + n.len > s.ts + 1e-9)) return null;
      if (s.ts - st[k].ts > 8) break;
    }
    let j = idx + 1;
    while (j < st.length && !st[j].notes.some(heard)) j++;
    const end = j < st.length ? st[j].ts : st[st.length - 1].measEnd;
    const bar = s.measEnd - s.measStart || 1;
    if (end - s.ts <= 2.01 * bar) return null;
    let to = idx;
    while (to + 1 < st.length && st[to + 1].ts <= end - bar + 1e-9) to++;
    if (to <= idx) return null;
    return { to: Math.min(to, st.length - 1), bars: Math.max(1, Math.round((end - s.ts) / bar)), end: j };
  }

  skipRest() {
    const r = this.restSkipTarget();
    if (!r) return false;
    this.gotoStep(r.to);
    return true;
  }

  setSkipRests(on) {
    this.skipRests = on;
    if (!this.steps.length) return;
    const was = this.active;
    if (was) this.pause();
    this.retime();
    this.seek(this.pos);
    if (was) this.play();
    this.hooks.onState();
  }

  describeStaves() {
    const out = [];
    const sheet = this.osmd.Sheet;
    let gi = 0;
    sheet.Instruments.forEach((ins) => {
      const name = ins.Name || '';
      ins.Staves.forEach((st, si) => {
        const role = roleOf(name);
        let label = name || 'Notenzeile';
        if (ins.Staves.length === 2) label = (si === 0 ? 'Rechte Hand' : 'Linke Hand') + (sheet.Instruments.length > 1 && name ? ` (${name})` : '');
        else if (ins.Staves.length > 2) label = `${name || 'Zeile'} ${si + 1}`;
        out.push({ id: st.idInMusicSheet ?? gi, label, role, instrument: ins });
        gi++;
      });
    });
    return out;
  }

  defaultPractice() {
    // piano scores: both hands; choir: nothing preselected except first staff
    const isChoir = this.staves.some((s) => s.role !== 'Instrument');
    if (isChoir) return [(this.staves.find((x) => !/^(klatsch|clap)/i.test(x.label || '')) || this.staves[0])?.id ?? 0];
    if (this.staves.length <= 2) return this.staves.map((s) => s.id);
    return [this.staves[0].id];
  }

  // the same, but a long piece is laid out in small steps first
  async redo(keepPlace = false) {
    if (!this.osmd || this.loading) return; if (this.steps.length && this.long && !await this.prepare()) return;
    this.rerender(keepPlace);
  }
  rerender(keepPlace = false) {
    if (!this.osmd || this.loading) return;
    if (!this.steps.length) { this.layoutView(); return; }
    // keep the reading position (relative) when the size changes
    // drawing takes a moment on slow devices: hand the next seconds of music to the audio thread before
    if (this.playing) { this.boost = 4; this.tick(); this.boost = 0; }
    const sc = this.scroller, rel = sc.scrollHeight ? sc.scrollTop / sc.scrollHeight : 0;
    const keepAuto = this.autoScroll;
    this.autoScroll = false; // no jumping while re-drawing
    this.renderSheet();
    this.osmd.cursor.show();
    const p = this.pos;
    this.pos = -1;
    this.seek(p);
    this.autoScroll = keepAuto;
    if (p === 0 && !this.playing) sc.scrollTop = 0; // at the beginning: show title and first line
    else if (this.playing && keepAuto) this.scrollToCursor(true);
    else sc.scrollTop = rel * sc.scrollHeight;
  }

  setInstrumentVisible(staffIdx, visible) {
    const s = this.staves[staffIdx];
    if (!s) return;
    s.instrument.Visible = visible;
    const p = this.pos;
    this.renderSheet();
    this.osmd.cursor.show();
    this.pos = -1;
    this.seek(p);
  }

  /** which drum a head on a percussion staff is: from the piece itself, else by its place and head */
  drumAt(n, staff, meas, off) {
    const p = n.displayStepUnpitched != null ? n.displayStepUnpitched : n.Pitch.FundamentalNote, oct = (n.displayOctaveUnpitched != null ? n.displayOctaveUnpitched : n.Pitch.Octave) + 3, step = { 0: 'C', 2: 'D', 4: 'E', 5: 'F', 7: 'G', 9: 'A', 11: 'B' }[p] || 'C';
    const raw = { 0: 'circle-x', 1: 'diamond', 6: 'triangle', 8: 'x' }[n.Notehead && n.Notehead.Shape] || '', l = this.expression ? this.expression.drums(staff, meas, off) : [], idx = drumIdx({ step, oct }), at = l.filter((m) => drumHeight(m) === idx), guess = drumFrom(step, oct, raw);
    return at.includes(guess) || !at.length ? guess : at[0];
  }
  /** a drum struck on a pad, a key or the drawn kit (General MIDI number) */
  userDrum(m) { this.userNote(DRUM + m); }
  get hasDrums() { return !!this.steps && this.steps.some((s) => s.notes.some((n) => n.midi >= DRUM)); }
  get onlyDrums() { return this.hasDrums && this.steps.every((s) => s.notes.every((n) => n.midi >= DRUM)); }
  buildSteps() {
    const osmd = this.osmd;
    const cursor = osmd.cursor;
    const sheet = osmd.Sheet;
    const defBpm = sheet.DefaultStartTempoInBpm || sheet.userStartTempoInBPM || 100;
    const wasHidden = cursor.hidden; cursor.hidden = true; // only reading: nothing is drawn on the way
    cursor.reset();
    const raw = [], perc = drumStaves(this.xml);
    let guard = 0;
    const printed = new Map(); // what stands in print for each voice of a staff, rests as well
    while (!cursor.Iterator.EndReached && guard++ < 50000) {
      const it = cursor.Iterator;
      const ts = it.currentTimeStamp.RealValue;
      const meas = it.CurrentMeasureIndex;
      const sm = it.CurrentMeasure;
      const measStart = sm ? sm.AbsoluteTimestamp.RealValue : ts;
      const measEnd = sm ? measStart + sm.Duration.RealValue : ts;
      const own = this.tempi || this.written, bpm = own ? bpmAt(own, meas, ts - measStart) : (sm && sm.TempoInBPM) || defBpm;
      const ts2 = sm && sm.ActiveTimeSignature;
      const notes = [];
      for (const ve of it.CurrentVoiceEntries || []) {
        if (ve.IsGrace) continue;
        for (const n of ve.Notes) {
          if (n.ParentStaffEntry && !(n.isRest() && n.PrintObject === false)) { const k = n.ParentStaffEntry.ParentStaff.idInMusicSheet + ':' + (ve.ParentVoice ? ve.ParentVoice.VoiceId : 0); (printed.get(k) || printed.set(k, []).get(k)).push([ts, ts + n.Length.RealValue]); }
          if (n.isRest() || !n.Pitch) continue;
          const tie = n.NoteTie;
          const tied = !!(tie && tie.StartNote !== n);
          let len = n.Length.RealValue;
          if (tie && !tied && tie.Notes) len = tie.Notes.reduce((a, x) => a + x.Length.RealValue, 0);
          const staff = n.ParentStaffEntry.ParentStaff.idInMusicSheet;
          const inst = n.ParentStaffEntry.ParentStaff.ParentInstrument;
          const drum = perc.has(staff) ? DRUM + this.drumAt(n, staff, meas, ts - measStart) : 0;
          notes.push({ midi: drum || n.halfTone + 12 + ((inst && inst.PlaybackTranspose) || 0), len, staff, tied, cue: !!n.IsCueNote, v: ve.ParentVoice ? ve.ParentVoice.VoiceId : 0, src: n });
        }
      }
      raw.push({ ts, meas, measStart, measEnd, bpm, notes, num: ts2 ? ts2.Numerator : 4, den: ts2 ? ts2.Denominator : 4 });
      cursor.next();
    }
    // two voices on one staff (soprano and alto): each can be made louder or softer
    const vs = new Map(); for (const s of raw) for (const n of s.notes) { const m = vs.get(n.staff) || vs.set(n.staff, new Map()).get(n.staff); m.set(n.v, (m.get(n.v) || 0) + 1); }
    this.staffVoices = {}; for (const [st, m] of vs) { const all = [...m.values()].reduce((a, b) => a + b, 0); this.staffVoices[st] = [...m].filter(([, n]) => n >= Math.max(4, all * 0.06)).map(([v]) => v).sort((a, b) => a - b); }
    // where only one of the two voices of a staff is printed (no rest of the other), both sing it: n.un = the other voices
    unison(raw, this.staffVoices, printed);
    raw.forEach((s, i) => {
      const nx = raw[i + 1];
      let dur = nx && nx.ts > s.ts ? nx.ts - s.ts : s.measEnd - s.ts;
      if (dur <= 0) dur = Math.max(0.0625, ...s.notes.map((n) => n.len));
      s.dur = dur;
      s.spw = 240 / s.bpm; // seconds per whole note
    });
    raw.forEach((s, i) => { s.ci = i; s.src = s.ts; s.src0 = s.measStart; });
    this.steps = this.unfold(raw);
    this.retime();
    // notes per measure (for a calm keyboard view while playing)
    this.measNotes = [];
    for (const st of raw) { const a = this.measNotes[st.meas] || (this.measNotes[st.meas] = []); for (const n of st.notes) if (!n.tied) a.push(n); }
    this.measureCount = sheet.SourceMeasures.length;
    cursor.reset(); cursor.hidden = wasHidden; cursor.update();
    this.pos = 0; this.cpos = 0;
  }

  // repeats, voltas, D.C. / D.S. al Fine / al Coda: the steps in playing order (a step keeps its
  // cursor index ci and source time src; ts / measStart / measEnd are the unfolded times)
  unfold(lin) {
    const nav = this.nav;
    this.playOrder = null;
    if (!nav || !nav.any || !this.playRepeats) return lin;
    const byM = new Map();
    for (const s of lin) { const a = byM.get(s.meas) || []; a.push(s); byM.set(s.meas, a); }
    const nM = Math.max(nav.n, ...lin.map((s) => s.meas + 1));
    const order = playOrder(nav, nM).filter((m) => byM.has(m));
    if (!order.length) return lin;
    this.playOrder = order;
    const out = [];
    let off = lin[0].measStart, pass = new Map();
    for (const m of order) {
      const grp = byM.get(m);
      const len = grp[0].measEnd - grp[0].measStart;
      const k = (pass.get(m) || 0) + 1; pass.set(m, k);
      for (const s of grp) out.push({ ...s, ts: off + (s.ts - s.measStart), measStart: off, measEnd: off + len, pass: k });
      off += len;
    }
    return out;
  }

  // tempo changes set for practising (null: as written), also while it plays
  setTempi(list) {
    this.tempi = list && list.length ? list : null; const l = this.tempi || this.written; if (!l) return;
    for (const s of this.steps) { s.bpm = bpmAt(l, s.meas, s.src - s.src0); s.spw = 240 / s.bpm; }
    if (this.steps.length) this.rebuildLive(true); this.hooks.onState(); // the expression does not depend on the tempo: working it out again would stop a long piece for seconds
  }

  // ---------- navigation ----------
  seek(idx) {
    if (!this.steps.length) return;
    idx = Math.max(0, Math.min(this.steps.length - 1, idx));
    const c = this.osmd.cursor;
    if (idx === this.pos) { this.hooks.onStep(); return; }
    const ci = this.steps[idx].ci ?? idx;
    if (this.pos < 0 || this.cpos == null) this.cpos = -1;
    if (ci === this.cpos + 1 && this.pos >= 0) c.next();
    else if (ci !== this.cpos || this.pos < 0) {
      // walk there without drawing every place on the way
      const hid = c.hidden; c.hidden = true;
      if (ci < this.cpos || this.pos < 0 || this.cpos < 0) { c.reset(); this.cpos = 0; }
      for (let i = this.cpos; i < ci; i++) c.next();
      c.hidden = hid; c.update();
    }
    this.cpos = ci;
    this.pos = idx;
    if (this.autoScroll) this.scrollToCursor(!this.playing);
    this.hooks.onStep();
  }

  currentMeasure() { return this.steps[this.pos] ? this.steps[this.pos].meas + 1 : 1; }

  stepOfMeasure(m) {
    const i = this.steps.findIndex((s) => s.meas >= m - 1);
    return i < 0 ? this.steps.length - 1 : i;
  }

  // one bar on or back in playing order (also inside repeats); back first goes to the start of this bar
  stepBar(dir) {
    if (!this.steps.length) return;
    const st = this.steps, startOf = (i) => { while (i > 0 && st[i - 1].measStart === st[i].measStart) i--; return i; };
    const cur = startOf(this.pos);
    let to;
    if (dir > 0) { to = this.pos + 1; while (to < st.length && startOf(to) === cur) to++; if (to >= st.length) to = cur; }
    else {
      // while playing: shortly after the barline means the bar before
      const late = this.pos > cur && (!this.playing || st[this.pos].ts - st[cur].ts > (st[cur].measEnd - st[cur].measStart) * 0.3);
      to = late || !cur ? cur : startOf(cur - 1);
    }
    const was = this.active;
    if (was) this.pause();
    this.seek(to);
    if (was) this.play();
  }

  gotoMeasure(m) {
    const was = this.active;
    if (was) this.pause();
    this.seek(this.stepOfMeasure(Math.max(1, Math.min(this.measureCount, m))));
    if (was) this.play();
  }

  loopRange() {
    const a = Math.max(1, Math.min(this.loop.a, this.loop.b));
    const b = Math.max(this.loop.a, this.loop.b);
    const ls = this.stepOfMeasure(a);
    // the loop ends where the playing order leaves the measure range (also at a repeat jump back)
    let le = this.steps.findIndex((s, i) => i > ls && (s.meas > b - 1 || s.meas < a - 1 || (s.meas < this.steps[i - 1].meas && b > a)));
    if (le < 0) le = this.steps.length;
    return [ls, le];
  }

  // ---------- practice helpers ----------
  isPractice(staff) { return this.mode === 'sing' ? !!this.sing && [this.sing, ...(this.sing.more || [])].some((g) => g.staff === staff) : this.mode !== 'listen' && this.practice.has(staff); }

  staffGain(staff) {
    const m = this.staffMix[this.staves.findIndex((s) => s.id === staff)];
    if (!m) return 0.8;
    const anySolo = this.staffMix.some((x) => x.solo);
    if (m.mute || (anySolo && !m.solo)) return 0;
    return m.vol;
  }

  // the slider as real loudness: 100 % = as written, half way down about a quarter of the sound (12 dB), up to 150 %
  loud(staff, v, un = null) {
    const m = this.staffMix[this.staves.findIndex((s) => s.id === staff)]; if (!m) return 1; const k = (this.staffVoices && this.staffVoices[staff]) || [], w = k.length > 1 && m.vv ? Math.max(...[v, ...(un || [])].map((x) => m.vv[k.indexOf(x)] ?? 1)) : 1, f = (r) => (r > 1 ? Math.pow(r, 1.3) : r * r);
    return f(m.vol / 0.8) * f(w);
  }

  markCls(staff) {
    if (this.staves.length === 2 || this.staves.length === 1) return staff === 0 ? 'mark-r' : 'mark-l';
    return this.practice.has(staff) ? 'mark-r' : 'mark-auto';
  }

  /** the note the singer has to sing: one voice of one staff, in a chord the outer note */
  isMine(n, s) { return this.mineOf(n, s) >= 0; }
  /** which of the sung voices it belongs to: 0 the own one, 1 … those singing along (sing.more), -1 none */
  mineOf(n, s) { const g = this.sing; if (!g) return -1; if (this.isOf(g, n, s)) return 0; return g.more ? g.more.findIndex((q) => this.isOf(q, n, s)) + 1 || -1 : -1; }
  isOf(g, n, s) {
    const of = (x) => g.v == null || x.v === g.v || !!(x.un && x.un.includes(g.v));
    if (n.staff !== g.staff || n.cue || n.tied || !of(n)) return false; const l = s.notes.filter((x) => x.staff === g.staff && !x.cue && !x.tied && of(x)), k = (this.staffVoices && this.staffVoices[g.staff]) || [], low = g.v != null && k.indexOf(g.v) > 0;
    return n === l.reduce((a, b) => ((low ? b.midi < a.midi : b.midi > a.midi) ? b : a));
  }
  /** a sung note has been judged */
  sungNote(v, meas) { const k = v === 'ok' ? 'ok' : v === 'none' ? 'missed' : 'wrong'; this.stats[k]++; this.count(k, meas); this.hooks.onStats(); }

  expectedOf(s) {
    const ms = [...new Set(s.notes.filter((n) => !n.tied && !n.cue && this.isPractice(n.staff)).map((n) => n.midi))];
    if (this.singInput && ms.length > 1) return [Math.max(...ms)];
    return ms;
  }

  // notes the user has to start with (first practice notes from the current position)
  startingNotes() {
    for (let i = this.pos; i < this.steps.length; i++) {
      const ms = [...new Set(this.steps[i].notes.filter((n) => !n.tied && !n.cue && this.practice.has(n.staff)).map((n) => n.midi))];
      if (ms.length) return this.singInput || ms.length > 1 ? [Math.max(...ms)] : ms;
    }
    return [];
  }

  matches(expected, midi) {
    if (expected === midi) return true;
    if (expected >= DRUM || midi >= DRUM) return expected >= DRUM && midi >= DRUM && drumLike(expected - DRUM, midi - DRUM);
    return this.octaveFree && ((expected - midi) % 12 + 12) % 12 === 0;
  }

  resetStats() { this.stats = { ok: 0, wrong: 0, missed: 0 }; this.pass = { ok: 0, wrong: 0, missed: 0 }; this.hooks.onStats(); }

  // per-measure bookkeeping for problem-spot detection and adaptive tempo
  count(kind, meas) {
    if (meas == null) meas = this.steps[this.pos] ? this.steps[this.pos].meas : 0;
    const m = this.measStats[meas] || (this.measStats[meas] = { ok: 0, wrong: 0, missed: 0 });
    m[kind]++;
    this.pass[kind]++;
    this.hooks.onMeasure && this.hooks.onMeasure(meas, m);
  }

  // beats from the (complete) bar's start to this step; an upbeat bar counts from its end
  beatPos(s) {
    const len = s.measEnd - s.measStart, full = s.num / s.den;
    const miss = s.meas === 0 && len < full - 1e-6 ? full - len : 0;
    return (s.ts - s.measStart + miss) * s.den;
  }
  // ---------- timing ----------
  later(ctxTime, fn) {
    const ms = Math.max(0, (ctxTime - this.engine.now) * 1000);
    const id = setTimeout(() => { this.timers.delete(id); fn(); }, ms);
    this.timers.add(id);
  }

  // the sound of a staff: null = the sound chosen in the app
  soundOf(staff) {
    const vs = this.voiceSound || 'app';
    if (vs === 'app') return null;
    const i = this.staves.findIndex((x) => x.id === staff), st = this.staves[i], voice = !!st && st.role !== 'Instrument';
    if (vs === 'each' && this.staffMix[i] && this.staffMix[i].snd) return this.staffMix[i].snd === 'app' ? null : this.staffMix[i].snd;
    if (vs === 'each' || vs === 'auto') return (st && soundFor(st.label)) || (voice ? 'choir' : 'grand');
    return voice && vs !== 'piano' ? vs : 'grand';
  }
  // sounds chosen in the Notensatz and saved in the file, one for each staff; null: none
  fileSounds() {
    let l = null; try { l = typeof this.xml === 'string' ? soundsIn(this.xml) : null; } catch (e) { /* the sound of the app */ } if (!l) return null;
    const ins = [...new Set(this.staves.map((s) => s.instrument))]; return this.staves.map((s) => (l[ins.indexOf(s.instrument)] || [])[this.staves.filter((x) => x.instrument === s.instrument).indexOf(s)] || null);
  }
  panOf(staff) { const m = this.staffMix[this.staves.findIndex((s) => s.id === staff)]; return (m && m.pan) || 0; }
  // playing, or about to (the sounds are being loaded)
  get active() { return this.playing || (!!this.starting && !this.stopReq); }
  async play() {
    if (!this.steps.length || this.playing) return;
    if (this.starting) { this.stopReq = false; return; } // starts at the place chosen last
    this.starting = true; this.stopReq = false;
    try { await this.engine.init(); await this.engine.ensure([...needed(this.staves.map((s) => this.soundOf(s.id) || this.engine.instrument), typeof this.xml === 'string' ? this.xml : ''), this.acc.on ? this.acc.inst : 'grand'].filter((x) => x !== 'grand')); if (this.mode === 'sing' && !(await this.hooks.singStart())) this.stopReq = true; } finally { this.starting = false; }
    if (this.stopReq || this.playing) { this.hooks.onState(); return; }
    if (this.hooks.room) this.hooks.room(); this.refreshFeel();
    const ctx = this.engine.ctx;
    this.playing = true;
    this.barrier = false;
    this.waitIdx = this.lastWait = -1;
    this.waitTok = (this.waitTok || 0) + 1;
    this.windows = [];
    let start = this.pos;
    if (start >= this.steps.length - 1 && !this.loop.on) start = 0;
    if (this.loop.on) {
      const [ls, le] = this.loopRange();
      if (start < ls || start >= le) start = ls;
    }
    if (start !== this.pos) this.seek(start);
    this.schedIdx = start; this.accFrom = null;
    if (this.conduct && this.conductor) { this.schedIdx = start; this.conductor.start(start); this.hooks.onState(); return; } // js/dirigieren.js
    let lead = 0.12;
    const now = ctx.currentTime; // read once: the clock runs on while the clicks are made
    const st = this.steps[start];
    if (this.countIn) {
      const beatSec = (st.spw / st.den) / this.rate;
      // the count leads into the place where the music starts: before an upbeat or in the middle of a
      // bar the beats of that bar before it are counted (4/4 with one beat upbeat: 1 2 3 – play)
      const pos = Math.max(0, this.beatPos(st)), whole = Math.floor(pos + 1e-6), part = pos - whole;
      const n = whole >= 2 ? whole : whole + st.num;
      for (let i = 0; i < n; i++) this.engine.click(now + lead + i * beatSec, (n - i - whole) % st.num === 0, 1, 'auto');
      if (part > 1e-3) this.engine.click(now + lead + n * beatSec, whole === 0, 1, 'auto');
      lead += (n + part) * beatSec;
    }
    this.startAt = now + lead;
    this.t0 = now + lead - st.t / this.rate;
    this.interval = setInterval(() => this.tick(), 40);
    this.tick();
    this.hooks.onState();
  }

  pause() {
    if (this.starting) this.stopReq = true;
    if (!this.playing) return;
    this.playing = false; if (this.conductor) this.conductor.stop();
    clearInterval(this.interval);
    for (const id of this.timers) clearTimeout(id);
    this.timers.clear();
    this.engine.stopAll('auto');
    this.hooks.clearMarks();
    this.target = null;
    this.hooks.onTarget && this.hooks.onTarget(null);
    this.barrier = false;
    this.waitIdx = this.lastWait = -1;
    this.waitTok = (this.waitTok || 0) + 1;
    this.hooks.onState();
  }

  stop(silent) {
    this.pause();
    if (!this.steps.length) return;
    const target = this.loop.on ? this.loopRange()[0] : 0;
    if (!silent) this.seek(target);
    this.hooks.onState();
  }

  setRate(r) {
    if (this.playing && this.engine.ctx && !this.barrier) {
      const now = this.engine.now;
      const cur = (now - this.t0) * this.rate;
      this.t0 = now - cur / r;
    }
    this.rate = r;
  }

  tick() {
    if (!this.playing) return;
    const now = this.engine.now;
    // generous look-ahead: drawing the score or the keyboard must not starve the audio
    // (background tabs only tick about once a second)
    const ahead = now + (document.hidden ? 2.5 : this.boost || 0.6);
    // play-along: count missed notes
    if (this.mode === 'along' && this.windows.length) {
      this.windows = this.windows.filter((w) => {
        if (w.hit) return false;
        if (now > w.when + w.tol) { this.stats.missed++; this.count('missed', w.meas); this.hooks.onStats(); return false; }
        return true;
      });
    }
    while (this.playing && !this.barrier) {
      const [ls, le] = this.loop.on ? this.loopRange() : [0, this.steps.length];
      if (this.schedIdx >= le) {
        const endT = le < this.steps.length ? this.steps[le].t : this.totalT;
        if (this.loop.on) {
          this.t0 += (endT - this.steps[ls].t) / this.rate;
          this.schedIdx = ls;
          const p = this.pass, tot = p.ok + p.wrong + p.missed;
          const acc = tot ? p.ok / tot : null;
          this.pass = { ok: 0, wrong: 0, missed: 0 };
          if (this.hooks.onPass && acc != null) this.hooks.onPass(acc);
          if (this.adaptive && acc != null && tot >= 3) {
            const r2 = acc >= 0.9 ? Math.min(1.2, this.rate + 0.05) : acc < 0.7 ? Math.max(0.4, this.rate - 0.05) : this.rate;
            if (Math.abs(r2 - this.rate) > 1e-6) {
              const wall = this.t0 + this.steps[ls].t / this.rate;
              this.rate = r2;
              this.t0 = wall - this.steps[ls].t / r2;
              this.hooks.onRate && this.hooks.onRate(r2, acc);
            }
            continue;
          }
          if (this.speedUp.on && this.rate < this.speedUp.max / 100 - 1e-6) {
            const wall = this.t0 + this.steps[ls].t / this.rate;
            const r2 = Math.min(this.speedUp.max / 100, this.rate + this.speedUp.step / 100);
            this.rate = r2;
            this.t0 = wall - this.steps[ls].t / r2;
            this.hooks.onRate && this.hooks.onRate(r2);
          }
          continue;
        }
        this.barrier = true;
        this.later(this.t0 + endT / this.rate + 0.05, () => { this.pause(); this.seek(0); this.hooks.onEnd && this.hooks.onEnd(); });
        break;
      }
      const s = this.steps[this.schedIdx];
      const when = this.t0 + s.t / this.rate;
      if (when > ahead) break;
      const idx = this.schedIdx;
      this.schedIdx++;
      if (this.mode === 'wait' && this.expectedOf(s).length) {
        this.barrier = true;
        const tok = this.waitTok;
        this.later(when, () => { if (tok === this.waitTok) this.enterWait(idx); });
        break;
      }
      this.scheduleStep(idx, when);
    }
  }

  scheduleStep(idx, when, skipPractice = false) {
    const s = this.steps[idx];
    const spw = s.spw / this.rate;
    const e = this.engine;
    const tr = this.hooks.transpose ? this.hooks.transpose() : 0;
    for (const n of s.notes) {
      if (n.tied) continue;
      const sing = this.mode === 'sing', practice = sing ? this.isMine(n, s) : !n.cue && this.isPractice(n.staff);
      const lead = sing ? (practice ? this.singOwn : this.singOwn > 1 ? 0.35 : 1) : this.mode === 'listen' && this.lead && this.sing ? (this.isMine(n, s) ? 1.15 : 0.3) : 1; // one voice in front of the others
      if (practice && skipPractice) continue;
      const gain = this.staffGain(n.staff);
      const audible = (!practice || this.mode === 'listen') && (practice || this.mode === 'listen' || this.accomp) && gain > 0 || (sing && practice && lead > 0);
      const dur = n.len * spw;
      if (audible) {
        // sound per piece: 'app' = the app's instrument; otherwise voices sing (choir/ooh) or play piano, accompaniment stays piano
        const inst = this.soundOf(n.staff), soft = inst && inst !== 'grand' ? 0.32 : 0.25;
        const loud = (gain > 0 ? this.loud(n.staff, n.v, n.un) : 1) * lead * (this.conduct && this.conductor ? this.conductor.gain : 1), pan = this.panOf(n.staff), amp = (x) => ({ ...(x || {}), g: ((x && x.g) || 1) * loud, ...(pan ? { pan } : {}) });
        const drum = n.midi >= DRUM ? n.midi - DRUM : 0, perf = this.expression && this.expression.notes(n.staff, s.meas, s.ts - s.measStart, drum || n.midi);
        if (drum && !perf) e.playDrum(drum, drumVel({ vel: this.expression ? this.expression.level(n.staff, s.meas, s.ts - s.measStart) : 0.65 }, soft + 0.48) * loud, when);
        else if (perf) {
          const g0 = soft + 0.48;
          for (const q0 of perf) {
            const q = bow(q0, inst || e.instrument); if (!q) continue;
            const [v0, x] = voiced(q, g0, this.rate), w = Math.max(e.now, when + q.dt / this.rate);
            if (this.expression.L.staves[q.gi] && this.expression.L.staves[q.gi].s.clef === 'perc') e.playDrum(q.m, drumVel(q, g0) * loud, w);
            else if (inst || q.tech) e.playNoteAs(colour(inst || e.instrument, q.tech), q.m + tr, v0, w, q.dur / this.rate, amp(x));
            else e.playNote(q.m + tr, v0, w, q.dur / this.rate, amp(x));
          }
        } else {
          const [v0, x] = this.expression ? voiced({ vel: this.expression.level(n.staff, s.meas, s.ts - s.measStart) }, soft + 0.48) : [soft + 0.48];
          if (!inst) e.playNote(n.midi + tr, v0, when, dur * 0.97, amp(x)); else e.playNoteAs(inst, n.midi + tr, v0, when, dur * 0.97, amp(x));
        }
      }
      const cls = this.markCls(n.staff);
      if (practice && this.mode === 'along') {
        this.windows.push({ midi: n.midi, when, tol: Math.min(0.35, Math.max(0.15, dur * 0.6)), hit: false, meas: s.meas });
      }
      if (sing && practice) this.hooks.onSing({ k: this.mineOf(n, s), m: n.midi + tr, a: when, b: when + dur, meas: s.meas, src: n.src, others: s.notes.filter((x) => x !== n).map((x) => x.midi + tr) });
      if (practice && !sing && this.mode !== 'listen' && this.expectedOf(s).includes(n.midi)) {
        const tgt = { midi: n.midi, start: when, end: when + dur };
        this.later(when, () => { this.target = tgt; this.hooks.onTarget && this.hooks.onTarget(tgt); });
        this.later(when + dur, () => { if (this.target === tgt) { this.target = null; this.hooks.onTarget && this.hooks.onTarget(null); } });
      }
      if (gain > 0 || practice) {
        this.later(when, () => this.hooks.mark(n.midi, cls, true));
        this.later(when + Math.max(0.06, dur * 0.92), () => this.hooks.mark(n.midi, cls, false));
      }
    }
    if (this.metronome && !s.fast && !this.conduct) this.scheduleClicks(s, when);
    if (this.acc.on && this.accByMeas && !s.fast) {
      if (this.accFrom !== idx - 1 && idx > 0 && this.accFrom !== idx) this.accInto(idx, when, tr);
      this.scheduleAcc(idx, when, tr);
      this.accFrom = idx;
    }
    const tok = this.waitTok;
    this.later(when, () => {
      if (tok !== this.waitTok) return; // the player is already further on
      this.seek(idx);
      const use = (n) => (this.mode === 'listen' ? this.staffGain(n.staff) > 0 : this.isPractice(n.staff));
      const prac = s.notes.filter((n) => !n.tied && use(n)).map((n) => n.midi);
      if (prac.length) this.hooks.ensureVisible(prac, this.windowNotes(s.meas, use));
    });
  }

  // accompaniment events that fall between this step and the next one
  // entering in the middle of a chord (jump, loop, start inside a bar): it sounds for the rest of its time
  accInto(idx, when, tr) {
    const s = this.steps[idx], evs = this.accByMeas[s.meas], o0 = s.ts - s.measStart, spw = s.spw / this.rate;
    for (const ev of evs || []) if (ev.off < o0 - 1e-6 && ev.off + ev.dur > o0 + 0.06) for (const m of ev.midis) this.engine.playNoteAs(this.acc.inst, m + tr, Math.min(1, ev.vel * this.acc.vol * 1.6), when, (ev.off + ev.dur - o0) * spw * 0.98);
  }
  scheduleAcc(idx, when, tr = 0) {
    const s = this.steps[idx];
    const evs = this.accByMeas[s.meas];
    if (!evs || !evs.length) return;
    const nx = this.steps[idx + 1];
    const o0 = s.ts - s.measStart;
    const o1 = nx && nx.meas === s.meas && nx.ts > s.ts ? nx.ts - s.measStart : s.measEnd - s.measStart;
    const spw = s.spw / this.rate;
    for (const ev of evs) {
      if (ev.off < o0 - 1e-6 || ev.off >= o1 - 1e-6) continue;
      const at = when + this.secFrom(s, ev.off - o0) / this.rate;
      const dur = Math.max(0.08, ev.dur * spw * 0.98);
      // plucked sounds roll a full chord a little from below, like a player does
      const roll = ev.midis.length > 2 && /harpsi|guitar|lute|harp/.test(this.acc.inst) ? 0.022 : 0;
      ev.midis.forEach((m, i) => this.engine.playNoteAs(this.acc.inst, m + tr, Math.min(1, ev.vel * this.acc.vol * 1.6), at + i * roll, dur - i * roll));
    }
  }

  // the notes of this and the next few measures: the keyboard shows a stable range instead of chasing every note
  windowNotes(meas, use, span = 4) {
    const out = [];
    for (let m = meas; m < meas + span && m < (this.measNotes || []).length; m++) for (const n of this.measNotes[m] || []) if (use(n)) out.push(n.midi);
    return out;
  }

  scheduleClicks(s, when) {
    const beat = 1 / s.den;
    const rel = this.beatPos(s) * beat;
    let k = Math.ceil(rel / beat - 1e-6);
    for (;;) {
      const b = k * beat;
      if (b >= rel + s.dur - 1e-6) break;
      const tt = when + this.secFrom(s, b - rel) / this.rate;
      this.engine.click(tt, Math.abs(b) < 1e-6, 1, 'auto');
      k++;
    }
  }

  enterWait(idx) {
    if (!this.playing) return;
    const s = this.steps[idx];
    this.seek(idx);
    this.waitIdx = this.lastWait = idx;
    this.waitTok++;
    this.expected = new Set(this.expectedOf(s));
    this.hit = new Set();
    this.waitStart = performance.now();
    // accompaniment for this step now
    this.scheduleStep(idx, this.engine.now + 0.01, true);
    for (const m of this.expected) this.hooks.mark(m, 'hint', true);
    this.hooks.ensureVisible([...this.expected]);
    if (this.singInput) {
      const top = Math.max(...this.expected);
      this.target = { midi: top, start: this.engine.now, end: Infinity };
      this.hooks.onTarget && this.hooks.onTarget(this.target);
      // a singer may already hold the right pitch (legato): accept after a short moment
      const sung = this.hooks.currentSung && this.hooks.currentSung();
      if (sung != null && this.matches(top, sung)) {
        const w = this.waitIdx;
        setTimeout(() => { if (this.waitIdx === w && this.hooks.currentSung && this.matches(top, this.hooks.currentSung())) this.userNote(this.hooks.currentSung()); }, 160);
      }
    }
    this.hooks.onState();
  }

  finishWait() {
    for (const m of this.expected) this.hooks.mark(m, 'hint', false);
    const s = this.steps[this.waitIdx];
    if (this.singInput) { this.target = null; this.hooks.onTarget && this.hooks.onTarget(null); }
    this.stats.ok++;
    this.count('ok', s.meas);
    this.hooks.onStats();
    this.t0 = this.engine.now - s.t / this.rate;
    this.waitIdx = -1;
    this.barrier = false;
    this.tick();
  }

  // wait mode: whoever plays the next right key before its time takes the music along
  waitAhead(midi) {
    if (this.lastWait < 0 || this.singInput) return;
    const end = this.loop.on ? this.loopRange()[1] : this.steps.length;
    let i = this.lastWait + 1;
    while (i < end && !this.expectedOf(this.steps[i]).length) i++;
    if (i >= end || !this.expectedOf(this.steps[i]).some((x) => this.matches(x, midi))) return;
    this.barrier = true;
    this.schedIdx = i + 1;
    this.enterWait(i);
  }

  // user input from keyboard / MIDI
  userNote(midi) {
    if (!this.playing) return;
    if (this.mode === 'wait' && this.waitIdx < 0) this.waitAhead(midi);
    if (this.mode === 'wait' && this.waitIdx >= 0) {
      const exp = [...this.expected].find((x) => this.matches(x, midi));
      if (exp != null) {
        this.hit.add(midi);
        this.hooks.mark(exp, 'hint', false);
        this.expected.delete(exp);
        this.hooks.flashOk && this.hooks.flashOk(midi);
        if (!this.expected.size) this.finishWait();
      } else if (!this.hit.has(midi)) {
        this.stats.wrong++;
        this.count('wrong', this.steps[this.waitIdx] && this.steps[this.waitIdx].meas);
        this.hooks.onStats();
        this.hooks.flashWrong(midi);
      }
      return;
    }
    if (this.mode === 'along') {
      const now = this.engine.now;
      const w = this.windows.find((x) => !x.hit && this.matches(x.midi, midi) && Math.abs(now - x.when) <= x.tol);
      if (w) { w.hit = true; this.stats.ok++; this.count('ok', w.meas); this.hooks.flashOk && this.hooks.flashOk(midi); }
      else if (now < (this.startAt || 0) - 0.35) return; // still counting in
      else { this.stats.wrong++; this.count('wrong'); this.hooks.flashWrong(midi); }
      this.hooks.onStats();
    }
  }
}
