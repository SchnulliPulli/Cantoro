// A long piece: the lines on the screen are drawn at once, all others afterwards in small steps, nearest first.
// The layout is complete from the start (heights, cursor, bars); only the ink comes later.
const FIRST = 4; let run = null;
export function patchDrawer(lib) {
  const D = lib && lib.MusicSheetDrawer; if (!D || D.__late) return; D.__late = true; const draw = D.prototype.drawMusicSystem;
  D.prototype.drawMusicSystem = function (s) { if (run && run.n++ >= FIRST) { run.list.push({ d: this, b: this.backend, s, go() { this.d.backend = this.b; draw.call(this.d, this.s); } }); return; } draw.call(this, s); };
}
export class Late {
  constructor(H) { this.H = H; this.list = []; } // H: scroller, unit() px per unit, busy() sound is running, done()
  /** draw with fn; what is not on the screen waits */
  collect(on, fn) { this.drop(); run = on ? { n: 0, list: [] } : null; const r = run; try { fn(); } finally { run = null; } if (r && r.list.length) { this.list = r.list; this.next(60); } }
  drop() { clearTimeout(this.t); this.list = []; }
  /** all that is missing, now (print, export) */
  finish() { if (!this.list.length) return; clearTimeout(this.t); const l = this.list; this.list = []; l.forEach((x) => x.go()); this.H.done(); }
  next(ms) { clearTimeout(this.t); this.t = setTimeout(() => this.step(), ms); }
  step() {
    const sc = this.H.scroller(), c = sc.getBoundingClientRect(), u = this.H.unit(), tops = new Map(); if (!c.height) { this.next(700); return; } // hidden: later
    const far = (x) => { const e = x.b.getSvgElement ? x.b.getSvgElement() : null; if (!e) return 0; if (!tops.has(e)) tops.set(e, e.getBoundingClientRect().top - c.top); const y = tops.get(e) + x.s.PositionAndShape.AbsolutePosition.y * u; return y < 0 ? -y : Math.max(0, y - c.height * 0.5); };
    const l = this.list.map((x) => [far(x), x]).sort((a, b) => a[0] - b[0]), busy = this.H.busy(), t = performance.now(); let k = 0;
    for (; k < l.length && (!k || performance.now() - t < 45); k++) { if (busy && l[k][0] > c.height * 3) break; l[k][1].go(); }
    const gone = new Set(l.slice(0, k).map((x) => x[1])); this.list = this.list.filter((x) => !gone.has(x));
    if (!this.list.length) this.H.done(); else this.next(!k ? 600 : l[k] && l[k][0] < c.height ? 0 : 25);
  }
}
