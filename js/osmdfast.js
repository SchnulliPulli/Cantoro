// Speeds up OpenSheetMusicDisplay for repeated drawing (editing, zooming).
// To keep dynamics, words and slurs clear of the notes, OSMD draws every bar once more on a hidden canvas
// and reads the pixels back. That is a large part of the drawing time – but only bars whose content or
// width changed can give a new outline. The outlines are kept here and measured again only when needed.
// They are also computed from the drawing commands themselves instead of from pixels (Outline below).
import { xmlDoc } from './xmldoc.js';
import { patchSlurs } from './boegen.js';
import { patchRep, repeated } from './faulenzer.js';
import { patchHide } from './leerzeilen.js';
const cache = new Map();
const MAX = 4000;
export const skyStats = { hit: 0, miss: 0, off: false, reset: () => cache.clear() }; // for tests

const KEYS = ['clef', 'key', 'time', 'transpose', 'staff-details'];
// text of every bar plus the clef, key and time that are valid in it (all parts of one bar together)
function columns(xml) {
  const cols = [], parts = xml.split(/<part [^>]*>/).slice(1);
  parts.forEach((p, pi) => {
    const ctx = {};
    p.split(/<measure /).slice(1).forEach((m, i) => {
      const body = m.slice(m.indexOf('>') + 1); // without the number
      if (i > 0 && /<(clef|key|time|transpose|staff-details)[ >]/.test(body)) for (const k of KEYS) for (const x of body.match(new RegExp(`<${k}[ >][\\s\\S]*?</${k}>`, 'g')) || []) ctx[k + (/number="\d+"/.exec(x) || [''])[0]] = x;
      cols[i] = (cols[i] || '') + `¶${pi}` + Object.values(ctx).join('') + '¦' + body;
      if (i === 0) for (const k of KEYS) for (const x of body.match(new RegExp(`<${k}[ >][\\s\\S]*?</${k}>`, 'g')) || []) ctx[k + (/number="\d+"/.exec(x) || [''])[0]] = x;
    });
  });
  return cols;
}
const ids = new Map(); let nextId = 1; // long texts -> short numbers
const idOf = (s) => { let i = ids.get(s); if (!i) { if (ids.size > 6000) { ids.clear(); cache.clear(); } i = nextId++; ids.set(s, i); } return i; };

function keyOf(gm, cols, vis, before) {
  const sm = gm.parentSourceMeasure, st = gm.getVFStave && gm.getVFStave();
  if (!sm || !st || gm.IsExtraGraphicalMeasure || cols[sm.measureListIndex] == null) return null;
  const staff = gm.ParentStaff || gm.parentStaff;
  const mods = (st.modifiers || []).map((m) => `${m.getCategory ? m.getCategory() : ''}${Math.round((m.width || 0) * 10)}${m.type ?? ''}`).join(',');
  // a tie that ends here is drawn from the bar before
  const pm = before && before.parentSourceMeasure, tied = /<tie type="stop"/.test(cols[sm.measureListIndex]);
  const pre = !tied ? '' : pm && cols[pm.measureListIndex] ? `${idOf(cols[pm.measureListIndex])}:${before.getVFStave().getWidth().toFixed(3)}` : '-';
  return `${pre}|${idOf(cols[sm.measureListIndex])}|${staff ? staff.idInMusicSheet : '?'}|${st.getWidth().toFixed(3)}|${gm.PositionAndShape.Size.width.toFixed(4)}|${(st.getNoteStartX() - st.getX()).toFixed(2)}|${mods}|${vis}|${sm.multipleRestMeasures || 0}`;
}

// takes the drawing commands of one bar and keeps the highest and lowest point of every pixel column
const H = 300; // the height OSMD measures in; the staff begins at 100
let ruler = null;
const clear = (c) => typeof c === 'string' && (c === 'transparent' || /^#[0-9a-f]{6}00$/i.test(c) || /^rgba\(.*,\s*0(\.0+)?\)$/.test(c));
class Outline {
  constructor(w) {
    this.w = w; this.top = new Float64Array(w).fill(Infinity); this.bot = new Float64Array(w).fill(-Infinity);
    this.path = []; this.stack = []; this.lineWidth = 1; this.font = '10pt Arial'; this.fillStyle = this.strokeStyle = '#000'; this.cx = this.cy = this.sx = this.sy = 0;
    this.canvas = { width: w, height: H }; this.vexFlowCanvasContext = this;
  }
  col(c, a, b) { if (a < this.top[c]) this.top[c] = a; if (b > this.bot[c]) this.bot[c] = b; }
  seg(x0, y0, x1, y1) {
    if (x1 < x0) { let t = x0; x0 = x1; x1 = t; t = y0; y0 = y1; y1 = t; }
    if (x1 < 0 || x0 >= this.w || !(x1 - x0 < 1e6)) return;
    const c0 = Math.max(0, Math.floor(x0)), c1 = Math.min(this.w - 1, Math.max(c0, Math.ceil(x1) - 1));
    if (x1 - x0 < 1e-6) { this.col(c0, Math.min(y0, y1), Math.max(y0, y1)); return; }
    const k = (y1 - y0) / (x1 - x0);
    for (let c = c0; c <= c1; c++) { const a = y0 + k * (Math.max(x0, c) - x0), b = y0 + k * (Math.min(x1, c + 1) - x0); this.col(c, a < b ? a : b, a < b ? b : a); }
  }
  beginPath() { this.path = []; return this; }
  moveTo(x, y) { this.cx = this.sx = x; this.cy = this.sy = y; return this; }
  lineTo(x, y) { this.path.push(this.cx, this.cy, x, y); this.cx = x; this.cy = y; return this; }
  closePath() { return this.lineTo(this.sx, this.sy); }
  curve(f, size) { const n = size < 12 ? 5 : size < 60 ? 10 : 24; for (let i = 1; i <= n; i++) { const [x, y] = f(i / n); this.lineTo(x, y); } return this; }
  bezierCurveTo(a, b, c, d, x, y) { const X = this.cx, Y = this.cy; return this.curve((t) => { const u = 1 - t, p = u * u * u, q = 3 * u * u * t, r = 3 * u * t * t, s = t * t * t; return [p * X + q * a + r * c + s * x, p * Y + q * b + r * d + s * y]; }, Math.abs(x - X) + Math.abs(y - Y) + Math.abs(a - X)); }
  quadraticCurveTo(a, b, x, y) { const X = this.cx, Y = this.cy; return this.curve((t) => { const u = 1 - t; return [u * u * X + 2 * u * t * a + t * t * x, u * u * Y + 2 * u * t * b + t * t * y]; }, Math.abs(x - X) + Math.abs(y - Y)); }
  arc(x, y, r, a, b, ccw) { let d = b - a; if (!ccw && d < 0) d += 2 * Math.PI; if (ccw && d > 0) d -= 2 * Math.PI; if (this.path.length) this.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); else this.moveTo(x + r * Math.cos(a), y + r * Math.sin(a)); return this.curve((t) => [x + r * Math.cos(a + d * t), y + r * Math.sin(a + d * t)], 30); }
  rect(x, y, w, h) { this.moveTo(x, y); this.lineTo(x + w, y); this.lineTo(x + w, y + h); this.lineTo(x, y + h); return this.closePath(); }
  fill() { if (!clear(this.fillStyle)) { const p = this.path; for (let i = 0; i < p.length; i += 4) this.seg(p[i], p[i + 1], p[i + 2], p[i + 3]); } return this; }
  stroke() {
    if (clear(this.strokeStyle)) return this;
    const p = this.path, h = this.lineWidth / 2;
    for (let i = 0; i < p.length; i += 4) {
      const dx = p[i + 2] - p[i], dy = p[i + 3] - p[i + 1], l = Math.hypot(dx, dy); if (!l) continue;
      const nx = (-dy / l) * h, ny = (dx / l) * h;
      this.seg(p[i] + nx, p[i + 1] + ny, p[i + 2] + nx, p[i + 3] + ny); this.seg(p[i] - nx, p[i + 1] - ny, p[i + 2] - nx, p[i + 3] - ny);
      if (nx) { this.seg(p[i] - nx, p[i + 1] - ny, p[i] + nx, p[i + 1] + ny); this.seg(p[i + 2] - nx, p[i + 3] - ny, p[i + 2] + nx, p[i + 3] + ny); }
    }
    return this;
  }
  fillRect(x, y, w, h) { if (!clear(this.fillStyle)) { this.seg(x, y, x + w, y); this.seg(x, y + h, x + w, y + h); } return this; }
  clearRect() { return this; } clear() { return this; }
  measureText(t) { if (!ruler) ruler = document.createElement('canvas').getContext('2d'); ruler.font = this.font; return ruler.measureText(t); }
  fillText(t, x, y) { if (t && !clear(this.fillStyle)) { const m = this.measureText(t); this.seg(x, y - m.actualBoundingBoxAscent, x + m.width, y - m.actualBoundingBoxAscent); this.seg(x, y + m.actualBoundingBoxDescent, x + m.width, y + m.actualBoundingBoxDescent); } return this; }
  save() { this.stack.push([this.lineWidth, this.font, this.fillStyle, this.strokeStyle]); return this; }
  restore() { const s = this.stack.pop(); if (s) [this.lineWidth, this.font, this.fillStyle, this.strokeStyle] = s; return this; }
  setFont(f, size, w) { this.font = `${w || ''} ${size}pt ${f}`; return this; }
  setRawFont(f) { this.font = f; return this; }
  setFillStyle(c) { this.fillStyle = c; return this; } setStrokeStyle(c) { this.strokeStyle = c; return this; } setLineWidth(w) { this.lineWidth = w; return this; }
  setBackgroundFillStyle() { return this; } setShadowColor() { return this; } setShadowBlur() { return this; } setLineCap() { return this; } setLineDash() { return this; }
  openGroup() {} closeGroup() {} getGroup() {} add() {} glow() { return this; }
  scale() { throw new Error('scale'); } rotate() { throw new Error('rotate'); } translate() { throw new Error('translate'); }
}
// same result as OSMD's own routine: per pixel column the first and last row that is drawn on
function outlineOf(gm, unit) {
  const st = gm.getVFStave(), width = st.getWidth(), w = Math.floor(width);
  // a bar without any width (only a change of key at the end of a line): nothing to measure, and no reason to give up on all others
  if (!(w > 0)) { const n = Math.max(Math.ceil(gm.PositionAndShape.Size.width * unit) || 1, 1); return { skyLine: new Array(n).fill(0), bottomLine: new Array(n).fill(0) }; }
  gm.PositionAndShape.calculateAbsolutePositionsRecursive(0, 0);
  st.setX(0); st.setY(100); st.setWidth(w); gm.format(); st.setWidth(width);
  const c = new Outline(w);
  gm.draw(c);
  const n = Math.max(Math.ceil(gm.PositionAndShape.Size.width * unit), 1, w), sky = new Array(n).fill(0), bot = new Array(n).fill(0);
  let a = 0, b = H;
  for (let i = 0; i < w; i++) {
    const t = Math.floor(c.top[i] + 1e-3), l = Math.ceil(c.bot[i] - 1e-3) - 1;
    sky[i] = c.top[i] === Infinity || l < 0 || t >= H ? -1 : Math.max(0, t); bot[i] = sky[i] < 0 ? -1 : Math.min(H - 1, Math.max(l, t));
    if (sky[i] > a) a = sky[i]; if (sky[i] >= 0 && bot[i] < b) b = bot[i];
  }
  for (let i = 0; i < w; i++) if (sky[i] < 0) { sky[i] = a; bot[i] = b; }
  return { skyLine: sky, bottomLine: bot };
}

// OSMD reads the file and builds its bars in one go: for a long piece in two steps, with one parsed document for everybody
export async function readIn(O, x, title) {
  if (typeof x !== 'string' || x.length < 60000 || !x.startsWith('<?xml')) return O.load(x, title);
  const rest = () => new Promise((r) => setTimeout(r, 12)), doc = xmlDoc(x); await rest(); let due = false; O.updateGraphic = () => { due = true; };
  try { await O.load(doc, title); } finally { delete O.updateGraphic; }
  O.__cols = /<score-partwise/.test(x.slice(0, 2000)) ? x : null; if (due) { await rest(); O.updateGraphic(); } await rest();
}
const GHOST = '#000001';
const ghosts = (x) => {
  if (typeof x === 'string') return x.includes('parentheses="yes"') ? x.replace(/<notehead [^>]*parentheses="yes"[^>]*>/g, `<notehead color="${GHOST}">`) : x;
  if (x && x.querySelectorAll) x.querySelectorAll('notehead[parentheses=yes]').forEach((h) => { h.removeAttribute('parentheses'); h.setAttribute('color', GHOST); });
  return x;
};
export function patchSkyline(lib) {
  const O = lib && lib.OpenSheetMusicDisplay;
  if (!O || O.__sky) return;
  O.__sky = true;
  const load = O.prototype.load, render = O.prototype.render;
  O.prototype.load = function (xml, ...a) { xml = ghosts(xml); this.EngravingRules.RepetitionEndInstructionXShiftAsPercentOfStaveWidth = 0; /* D.C., D.S. and Fine end at their barline, not in the next bar */ this.__cols = typeof xml === 'string' && /<score-partwise/.test(xml.slice(0, 2000)) ? xml : null; if (this.EngravingRules) this.EngravingRules.repBars = repeated(xml); const T = this.EngravingRules && this.EngravingRules.ChordSymbolLabelTexts; if (T && T.forEach) { const l = []; T.forEach((k, v) => { if (v === 'maj6') l.push(k); }); l.forEach((k) => T.setValue(k, '6')); } for (const q of (this.EngravingRules && this.EngravingRules.CustomChords) || []) if (q.alternateName === '69') q.alternateName = '6/9'; // F6, not Fmaj6
    return load.call(this, xml, ...a); };
  // also for laying out in several steps (js/pagelay.js), which does not go through render()
  O.prototype.quick = function () {
    // from 80 bars on OSMD would use WebGL: reading back from the graphics card takes far longer than the canvas
    if (this.rules) this.rules.SkyBottomLineWebGLMinMeasures = Infinity;
    const calc = this.graphic && this.graphic.calculator;
    if (calc) { patchCalc(calc); patchSlurs(calc); patchRep(calc); patchHide(calc); }
    patchText(this); if (calc) calc.__osmd = this;
  };
  O.prototype.render = function (...a) {
    this.quick();
    try { return render.apply(this, a); } finally { patchCursor(this); }
  };
  // the outline of a note sign never changes: measure each one once per size
  function patchGlyph(lines) {
    if (O.__glyph) return;
    for (const l of lines) for (const gm of l.Measures) for (const m of (gm.getVFStave() || {}).modifiers || []) for (const v of Object.values(m)) {
      const G = v && typeof v === 'object' && v.constructor;
      if (!G || typeof G.getOutlineBoundingBox !== 'function') continue;
      O.__glyph = true;
      const f = G.getOutlineBoundingBox, memo = new WeakMap();
      G.getOutlineBoundingBox = function (outline, scale, x, y) {
        if (x || y || !outline || typeof outline !== 'object') return f.call(this, outline, scale, x, y);
        let per = memo.get(outline); if (!per) memo.set(outline, per = new Map());
        let b = per.get(scale); if (!b) per.set(scale, b = f.call(this, outline, scale, x, y));
        return new b.constructor(b.x, b.y, b.w, b.h);
      };
      return;
    }
  }
  // ghost notes: OSMD does not know heads in brackets. The colour passes the sign on (see ghosts), the head draws its brackets itself
  function patchHeads(lines) {
    if (O.__heads) return;
    for (const l of lines) for (const gm of l.Measures) for (const e of gm.staffEntries || []) for (const v of e.graphicalVoiceEntries) for (const g of v.notes) {
      const h = g.vfnote && g.vfnote[0] && (g.vfnote[0].note_heads || [])[0]; if (!h) continue;
      O.__heads = true; const P = Object.getPrototypeOf(h), draw = P.draw;
      P.draw = function () {
        const r = draw.call(this), st = this.style || {}; if (st.fillStyle !== GHOST) return r;
        const c = this.context, x = this.getAbsoluteX(), w = this.width || 11, y = this.y; c.save(); c.setFillStyle(GHOST);
        for (const s of [-1, 1]) { const a = s < 0 ? x - 2 : x + w + 2; c.beginPath(); c.moveTo(a, y - 7); c.quadraticCurveTo(a + s * 6, y, a, y + 7); c.quadraticCurveTo(a + s * 4, y, a, y - 7); c.closePath(); c.fill(); }
        c.restore(); return r;
      };
      return;
    }
  }
  // the heights of the notes: OSMD goes through the whole voice of the piece for every single bar
  function patchNotes(lines) {
    if (O.__notes) return; const gm = lines[0].Measures[0]; let P = gm && Object.getPrototypeOf(gm);
    while (P && !Object.prototype.hasOwnProperty.call(P, 'correctNotePositions')) P = Object.getPrototypeOf(P);
    if (!P) return; O.__notes = true;
    const f = P.correctNotePositions;
    P.correctNotePositions = function () {
      const own = []; for (const e of this.staffEntries) for (const g of e.graphicalVoiceEntries) own.push(g.parentVoiceEntry);
      this.getVoicesWithinMeasure = () => [{ VoiceEntries: own }];
      try { return f.call(this); } finally { delete this.getVoicesWithinMeasure; }
    };
  }
  // the coloured stripe of the cursor is a picture: made anew only when its width or colour changes
  function patchCursor(osmd) {
    for (const c of osmd.cursors || []) { if (c.__style) continue; c.__style = true; const f = c.updateStyle; let k = ''; c.updateStyle = function (w, o) { const q = this.cursorElement.width + JSON.stringify(o || this.cursorOptions); if (q === k && this.cursorElement.src) return; k = q; return f.call(this, w, o); }; }
  }
  // measuring a text in the page makes the browser lay everything out: once per text and font is enough
  function patchText(osmd) {
    if (O.__text) return;
    const be = osmd.drawer && osmd.drawer.Backends && osmd.drawer.Backends[0], c = be && be.getContext && be.getContext();
    if (!c || !c.svg) return;
    let P = Object.getPrototypeOf(c);
    while (P && !Object.prototype.hasOwnProperty.call(P, 'measureText')) P = Object.getPrototypeOf(P);
    if (!P) return;
    O.__text = true;
    const f = P.measureText, memo = new Map();
    P.measureText = function (t) {
      const a = this.attributes, k = [t, a['font-family'], a['font-size'], a['font-weight'], a['font-style']].join('|');
      const m = memo.get(k);
      if (m) return m;
      const r = f.call(this, t);
      if (r.width) { if (memo.size > 3000) memo.clear(); memo.set(k, { x: r.x, y: r.y, width: r.width, height: r.height }); }
      return r;
    };
  }
  function patchCalc(calc) {
    let P = Object.getPrototypeOf(calc);
    while (P && !Object.prototype.hasOwnProperty.call(P, 'calculateSkyBottomLines')) P = Object.getPrototypeOf(P);
    if (!P || P.__sky) return;
    P.__sky = true;
    const orig = P.calculateSkyBottomLines;
    P.calculateSkyBottomLines = function () {
      const osmd = this.__osmd;
      if (skyStats.off || !osmd || !osmd.__cols) return orig.call(this);
      let done = false;
      try { const it = fast(this, osmd, orig); for (let r; !(r = it.next()).done || (done = r.value, false);); } catch (e) { console.warn('skyline', e); }
      return done ? undefined : orig.call(this);
    };
    // the same in small steps (score.js: prepare)
    P.skySteps = function* () {
      const osmd = this.__osmd; if (skyStats.off || !osmd || !osmd.__cols) { orig.call(this); return; }
      let done = false; try { done = yield* fast(this, osmd, orig); } catch (e) { console.warn('skyline', e); }
      if (!done) orig.call(this);
    };
  }
  function* fast(calc, osmd, orig) {
    if (typeof osmd.__cols === 'string') osmd.__cols = columns(osmd.__cols);
    const lines = calc.musicSystems.flatMap((s) => s.StaffLines), R = calc.rules;
    if (!lines.length) return false;
    patchGlyph(lines); patchNotes(lines); patchHeads(lines);
    const vis = osmd.Sheet.Instruments.map((i) => (i.Visible ? 1 : 0)).join('');
    const want = lines.map((l) => l.Measures.map((gm, i) => ({ gm, key: keyOf(gm, osmd.__cols, vis, l.Measures[i - 1]) })));
    const miss = want.flat().filter((w) => !w.key || !cache.has(w.key));
    skyStats.hit += want.flat().length - miss.length; skyStats.miss += miss.length;
    // the original routine also puts every bar at the same place and spreads the notes over its width:
    // same for the kept ones – first, because a tie is drawn from the note in the bar before
    const fresh = new Set(miss);
    for (const w of want.flat()) {
      if (fresh.has(w)) continue;
      const st = w.gm.getVFStave(), width = st.getWidth();
      w.gm.PositionAndShape.calculateAbsolutePositionsRecursive(0, 0);
      st.setX(0); st.setY(100); st.setWidth(Math.floor(width)); w.gm.format(); st.setWidth(width);
      for (const v of Object.values(w.gm.vfVoices || {})) for (const t of v.getTickables()) if (t.setStave) t.setStave(st); // their heights
    }
    yield;
    if (miss.length) {
      // the original routine, but only for these bars
      const systems = calc.musicSystems, min = R.SkyBottomLineBatchMinMeasures;
      const measure = (ws) => {
        let got = null;
        for (const w of ws) { const st = w.gm.getVFStave(); if (st && st.y) st.setY(0); } // outlines are kept as if every bar stood at the top
        calc.musicSystems = [{ StaffLines: [{ ParentMusicSystem: { rules: R }, Measures: ws.map((w) => w.gm), SkyBottomLineCalculator: { updateLines: (r) => { got = r; } } }] }];
        R.SkyBottomLineBatchMinMeasures = 1; R.SkyBottomLineWebGLMinMeasures = Infinity;
        try { orig.call(calc); } finally { calc.musicSystems = systems; R.SkyBottomLineBatchMinMeasures = min; }
        return got && got.length === ws.length ? got : null;
      };
      let got = null;
      if (!skyStats.pixels) { got = []; for (const w of miss) { if (got.length % 6 === 5) yield; try { got.push(outlineOf(w.gm, R.SamplingUnit)); } catch (e) { skyStats.why = e; got.push(null); } } }
      const odd = got ? miss.filter((_, i) => !got[i]) : miss; // something unusual in a bar: the original routine, for that bar only
      if (odd.length) { const m = measure(odd); if (!m) return false; skyStats.odd = (skyStats.odd || 0) + odd.length; if (got) odd.forEach((w, i) => { got[miss.indexOf(w)] = m[i]; }); else got = m; }
      if (cache.size > MAX) for (const k of cache.keys()) { if (cache.size <= MAX * 0.7) break; if (!want.some((l) => l.some((w) => w.key === k))) cache.delete(k); }
      miss.forEach((w, i) => { w.r = got[i]; if (w.key) cache.set(w.key, got[i]); });
    }
    lines.forEach((l, i) => l.SkyBottomLineCalculator.updateLines(want[i].map((w) => w.r || cache.get(w.key))));
    return true;
  }
}
