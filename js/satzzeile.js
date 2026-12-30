// After a change in the Notensatz only the line with the changed bars is engraved again and put in the place of the
// old one – the rest of the sheet stays as it is. Every doubt (other number of lines, other edges …) returns false:
// then the whole section is drawn as before.
const U = 10; // drawing units per staff space

// the bars of a MusicXML text: { head, parts: [{ open, bars: [text] }] }
export function split(xml) {
  const i = xml.indexOf('<part id='); if (i < 0) return null;
  const parts = xml.slice(i).split(/(?=<part id=)/).map((p) => { const b = p.split(/(?=<measure )/), open = b.shift(); const n = b.length - 1; if (n >= 0) b[n] = b[n].replace(/<\/part>[\s\S]*$/, ''); return { open, bars: b }; });
  return { head: xml.slice(0, i), parts };
}
// changed bars; null = something else changed too
export function changes(a, b) {
  if (!a || !b || a.head !== b.head || a.parts.length !== b.parts.length) return null;
  const out = new Set();
  for (let p = 0; p < a.parts.length; p++) {
    const x = a.parts[p], y = b.parts[p]; if (x.open !== y.open || x.bars.length !== y.bars.length) return null;
    for (let m = 0; m < x.bars.length; m++) if (x.bars[m] !== y.bars[m]) out.add(m);
  }
  return [...out].sort((m, n) => m - n);
}
const SIGN = /<key>[\s\S]*?<\/key>|<time[ >][\s\S]*?<\/time>|<clef(?: number="(\d+)")?[^>]*>[\s\S]*?<\/clef>/g;
// key, metre and clefs in force after the bars from … to-1
function force(bars, from, to, f = { clef: {} }) {
  for (let m = from; m < to; m++) for (const q of bars[m].matchAll(SIGN)) { if (q[0].startsWith('<key')) f.key = q[0]; else if (q[0].startsWith('<time')) f.time = q[0]; else f.clef[q[1] || 1] = q[0]; }
  return f;
}
// The engraver forgets changes of clef and key in bars that are not drawn. So the first bar of the text gets what is
// in force at the first drawn bar, and the changes in between are left out. bars: one part from bar 0, from…to: the bars
// wanted, a: the first drawn one
function cut(bars, from, to, a) {
  const f = force(bars, 0, a), time = force(bars, 0, from).time, out = bars.slice(from, to + 1);
  if (!a) return out;
  // a new clef right at the beginning of the first drawn bar is simply the clef of the line
  out[a - from] = bars[a].replace(/<clef(?: number="(\d+)")?[^>]*>[\s\S]*?<\/clef>/g, (o, k, at) => {
    const st = k && `<staff>${k}</staff>`, before = bars[a].slice(0, at).match(/<note[ >][\s\S]*?<\/note>/g) || [];
    if (before.some((n) => !st || n.includes(st))) return o;
    f.clef[k || 1] = o; return '';
  }).replace(/<attributes>\s*<\/attributes>/g, '');
  const att = /<attributes>[\s\S]*?<\/attributes>/.exec(bars[0])[0].replace(/<key>[\s\S]*?<\/key>/, () => f.key).replace(/<time[ >][\s\S]*?<\/time>/, (o) => (from ? time : o)).replace(/<clef(?: number="(\d+)")?[^>]*>[\s\S]*?<\/clef>/g, (o, k) => f.clef[k || 1] || o);
  for (let i = 0; i < a - from; i++) {
    const first = from + i === 0; let n = 0;
    out[i] = out[i].replace(/<attributes>[\s\S]*?<\/attributes>/g, (o) => (first && !n++ ? '' : o.replace(/<key>[\s\S]*?<\/key>|<clef[ >][\s\S]*?<\/clef>/g, '')));
  }
  out[0] = out[0].replace(/^<measure [^>]*>\s*(<print [^>]*>)?/, (o) => o + att);
  return out;
}
// the whole text with a drawn section that begins later than the piece
export function fromBar(xml, a) {
  const S = a > 0 && split(xml); if (!S) return xml;
  return S.head + S.parts.map((p) => p.open + cut(p.bars, 0, p.bars.length - 1, a).join('') + '</part>').join('') + '</score-partwise>';
}
const count = (s, r) => (s.match(r) || []).length;
const open = (s) => count(s, /<(slur|slide|tuplet) type="start"|<wedge type="(cresc|dim)|<pedal type="start"|<octave-shift type="(up|down)|<ending [^>]*type="start"/g) - count(s, /<(slur|slide|tuplet) type="stop"|<wedge type="stop"|<pedal type="stop"|<octave-shift type="stop"|<ending [^>]*type="(stop|discontinue)"/g);
// the bars a…b as a piece of their own, with everything that reaches into them
function piece(S, a, b, lo, hi, abbr) {
  const n = S.parts[0].bars.length; let from = Math.max(0, a - 1), to = Math.min(n - 1, b + 2);
  // signs that began before this line belong to it as well
  const bal = S.parts.map(() => 0); lo = Math.max(0, lo); const at = [];
  for (let m = lo; m <= Math.min(hi, n - 1); m++) { at[m] = bal.every((v) => v <= 0); S.parts.forEach((p, i) => { bal[i] = Math.max(0, bal[i] + open(p.bars[m])); }); }
  while (from > lo && at[from] === false) from--;
  while (to < Math.min(hi, n - 1) && at[to + 1] === false) to++;
  let head = S.head;
  if (abbr) head = head.replace(/<part-name>[^<]*<\/part-name>(<part-abbreviation>([^<]*)<\/part-abbreviation>)?/g, (_, x, t) => `<part-name>${t || ''}</part-name>${x || ''}`);
  const xml = head + S.parts.map((p) => p.open + cut(p.bars, from, to, a).join('') + '</part>').join('') + '</score-partwise>';
  return { xml, from };
}

// remembers which drawn elements belong to which line (once, for all engravers)
let known = false;
export function patchDrawer(osmd) {
  let P = osmd.drawer; if (known || !P) return;
  while (P && !Object.prototype.hasOwnProperty.call(P, 'drawMusicSystem')) P = Object.getPrototypeOf(P);
  if (!P) return;
  known = true; const f = P.drawMusicSystem;
  P.drawMusicSystem = function (s) {
    let svg = null; try { svg = (this.backend || this.Backends[0]).getContext().svg; } catch (e) { /* no svg */ }
    const n = svg ? svg.childNodes.length : 0, r = f.apply(this, arguments);
    s.__nodes = svg ? [...svg.childNodes].slice(n) : null; s.__svg = svg;
    return r;
  };
}
const systems = (o) => o.GraphicSheet.MusicPages.flatMap((p) => p.MusicSystems);
const idx = (gm) => gm.parentSourceMeasure.measureListIndex;
const shiftBox = (b, dy) => { b.AbsolutePosition.y += dy; for (const c of b.ChildElements || b.childElements || []) shiftBox(c, dy); };
function wrap(s) {
  if (s.__g) return s.__g;
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('class', 'satz-zeile');
  return s.__g = g;
}
function shift(s, dy) {
  if (!dy) return;
  if (!s.__g) { const g = wrap(s); s.__nodes[0].before(g); g.append(...s.__nodes); }
  s.__dy = (s.__dy || 0) + dy; s.__g.setAttribute('transform', `translate(0 ${s.__dy * U})`);
  shiftBox(s.PositionAndShape, dy);
  for (const l of s.StaffLines) for (const gm of l.Measures) gm.__dy = (gm.__dy || 0) + dy;
}
const box = (s) => { const p = s.PositionAndShape, y = p.AbsolutePosition.y; return { y, a: y + p.BorderTop, b: y + p.BorderBottom, x: p.AbsolutePosition.x + p.BorderLeft }; };
const firstX = (s) => s.StaffLines[0].Measures[0].PositionAndShape.AbsolutePosition.x;

// osmd: the drawn sheet, second: an engraver of its own for single lines, S: the bars as they are now, ch: the changed ones,
// win: drawn section, rules: settings of the layout, tick: beginning of a bar. Gives the exchanged bars or false
export async function redraw({ osmd, second, S, ch, win, zoom, rules, tick }) {
  const G = osmd.GraphicSheet; if (!G || !G.MusicPages.length) return false;
  const all = systems(osmd); if (!all.length || all.some((s) => !s.__nodes || !s.__nodes.length)) return false;
  if (!all[0].__bars) all.forEach((s) => { const m = s.StaffLines[0].Measures.filter((gm) => gm.parentSourceMeasure).map(idx); s.__bars = [m[0], m[m.length - 1]]; });
  const hit = [...new Set(ch.map((m) => all.findIndex((s) => m >= s.__bars[0] && m <= s.__bars[1])).filter((k) => k >= 0))];
  const total = all.reduce((n, s) => n + s.__bars[1] - s.__bars[0] + 1, 0), mine = hit.reduce((n, k) => n + all[k].__bars[1] - all[k].__bars[0] + 1, 0);
  if (!hit.length) return true; // only bars outside the drawn part
  if (mine > total * 0.6 || hit.length > 3) return false;
  const lo = win ? win.a - 2 : 0, hi = win ? win.b + 2 : 1e9, done = [];
  for (const k of hit) {
    const old = all[k], [a, b] = old.__bars, last = k === all.length - 1;
    const P = piece(S, a, b, lo, hi, k > 0), R = second.EngravingRules;
    rules(R, a, P.from); R.MinMeasureToDrawIndex = a - P.from; R.MaxMeasureToDrawIndex = b - P.from; R.StretchLastSystemLine = !last || osmd.EngravingRules.StretchLastSystemLine;
    second.setOptions({ drawPartNames: k === 0 || /<part-abbreviation>/.test(S.head) });
    await second.load(P.xml); second.zoom = zoom; second.render();
    const got = systems(second); if (got.length !== 1 || !got[0].__nodes || !got[0].__nodes.length) return false;
    const s = got[0], ms = s.StaffLines[0].Measures.filter((gm) => gm.parentSourceMeasure).map(idx);
    if (ms[0] !== a - P.from || ms[ms.length - 1] !== b - P.from || s.StaffLines.length !== old.StaffLines.length || Math.abs(firstX(s) - firstX(old)) > 0.3) return false;
    done.push({ k, s, a, from: P.from, list: second.GraphicSheet.MeasureList, nodes: s.__nodes });
    s.__nodes.forEach((n) => n.remove());
  }
  // all lines fit: exchange them
  const pageOf = (s) => G.MusicPages.find((q) => q.MusicSystems.includes(s)); // every page is a picture of its own
  for (const d of done) {
    const old = all[d.k], s = d.s, o = box(old), g = wrap(s), svg = old.__svg, pg = pageOf(old), mate = (i) => all[i] && pg.MusicSystems.includes(all[i]) ? all[i] : null; s.__svg = svg; s.__bars = old.__bars;
    g.append(...d.nodes); (old.__g || old.__nodes[0]).before(g); if (old.__g) old.__g.remove(); else old.__nodes.forEach((n) => n.remove());
    s.StaffLines.forEach((l) => l.Measures.forEach((gm) => { gm.__t = tick(d.from); }));
    shift(s, o.y - box(s).y);
    // room to the neighbours: only when it gets tight the lines below move
    pg.MusicSystems[pg.MusicSystems.indexOf(old)] = s; all[d.k] = s;
    const prev = mate(d.k - 1) ? box(mate(d.k - 1)) : null, n0 = box(s), gap = prev ? Math.min(o.a - prev.b, 2.5) : Math.min(0, o.a - 1);
    const up = prev ? Math.max(0, prev.b + gap - n0.a) : Math.max(0, Math.min(o.a, 1) - n0.a);
    let grow = 0; const next = mate(d.k + 1) && box(mate(d.k + 1));
    if (next) grow = Math.max(0, n0.b + up + Math.min(next.a - o.b, 2.5) - next.a); else grow = Math.max(0, n0.b + up - o.b);
    shift(s, up); for (let i = d.k + 1; mate(i); i++) shift(all[i], grow);
    if (grow) { const v = svg.viewBox.baseVal, f = svg.height.baseVal.value / v.height, h = v.height + grow * U; svg.setAttribute('viewBox', `${v.x} ${v.y} ${v.width} ${h}`); svg.setAttribute('height', h * f); }
    for (let m = s.__bars[0]; m <= s.__bars[1]; m++) G.MeasureList[m] = d.list[m - d.from];
  }
  return done.map((d) => d.list.slice(d.a - d.from, d.s.__bars[1] - d.from + 1));
}
