// A long piece has more than a hundred thousand drawn elements; every change of the page would go through all of them, which
// stops a phone for seconds. So only the lines on and around the screen are in the page: the first are drawn at once, the
// others when they come near, and lines far away are taken out again (kept, so coming back costs nothing).
// The layout is complete from the start (heights, cursor, bars); only the ink comes and goes.
const FIRST = 4, NS = 'http://www.w3.org/2000/svg'; let run = null;
class Line { // one system
  constructor(d, s, draw) { this.d = d; this.b = d.backend; this.s = s; this.draw = draw; this.g = null; this.on = false; }
  get svg() { return this.b.getSvgElement ? this.b.getSvgElement() : null; }
  show() {
    const e = this.svg; if (this.on || !e) return false; this.on = true; if (this.g) { e.append(this.g); return false; }
    const n = e.childNodes.length; this.d.backend = this.b; this.draw.call(this.d, this.s);
    const g = document.createElementNS(NS, 'g'); g.append(...[...e.childNodes].slice(n)); e.append(g); this.g = g; return true;
  }
  hide() { if (this.on && this.g) { this.g.remove(); this.on = false; } }
  rows() { return this.s.GraphicalMeasures; }
}
export function patchDrawer(lib) {
  const D = lib && lib.MusicSheetDrawer; if (!D || D.__late) return; D.__late = true; const draw = D.prototype.drawMusicSystem, sheet = D.prototype.drawSheet;
  D.prototype.drawSheet = function (g) { if (run) run.list = []; return sheet.call(this, g); }; // laid out again: only the last drawing counts
  D.prototype.drawMusicSystem = function (s) { if (!run) { draw.call(this, s); return; } const x = new Line(this, s, draw); run.list.push(x); if (run.list.length <= run.first) x.show(); };
}
/** draws with fn, but no line yet: they come back as a list and are drawn with show(), one by one */
export function linesOf(fn) { const r = run = { list: [], first: 0 }; try { fn(); } finally { run = null; } return r.list; }
export class Late {
  constructor(H) { this.H = H; this.list = []; H.scroller().addEventListener('scroll', () => { if (this.list.length) this.next(this.H.busy() ? 60 : 0); }, { passive: true }); } // H: scroller, unit() px per unit, busy() sound is running, done(rows) newly drawn bars
  /** draw with fn; what is not on the screen waits */
  collect(on, fn) { this.drop(); run = on ? { list: [], first: FIRST } : null; const r = run; try { fn(); } finally { run = null; } if (r && r.list.length > FIRST) { this.list = r.list; this.next(60); } }
  drop() { clearTimeout(this.t); this.t = 0; this.list = []; }
  next(ms) { const at = performance.now() + ms; if (this.t && this.at <= at) return; clearTimeout(this.t); this.at = at; this.t = setTimeout(() => { this.t = 0; this.step(); }, ms); }
  step() {
    const sc = this.H.scroller(), c = sc.getBoundingClientRect(), u = this.H.unit(), tops = new Map(), H = c.height; if (!H) { this.next(700); return; } // hidden: later
    const top = (x) => { const e = x.svg; if (!e) return 0; if (!tops.has(e)) tops.set(e, e.getBoundingClientRect().top - c.top); return tops.get(e) + x.s.PositionAndShape.AbsolutePosition.y * u; };
    const Y = this.list.map(top), far = Y.map((y, i) => { const end = Y[i + 1] > y ? Y[i + 1] : y + H * 0.6; return end < 0 ? -end : Math.max(0, y - H); }), ord = far.map((f, i) => [f, i]).sort((a, b) => a[0] - b[0]);
    const near = H * (this.H.busy() ? 1.2 : 1.6), t = performance.now(), fresh = []; let more = false;
    for (const [f, i] of ord) { const x = this.list[i]; if (f > near) break; if (x.on) continue; if (performance.now() - t > 30) { more = f; break; } if (x.show()) fresh.push(...x.rows()); }
    if (more === false && !this.H.busy()) for (const [f, i] of ord) if (f > H * 4) this.list[i].hide();
    if (fresh.length) this.H.done(fresh);
    if (more !== false) this.next(more ? 40 : 0);
  }
}
