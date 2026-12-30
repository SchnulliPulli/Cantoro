// Hides the lines of parts that rest through a whole system (page layout: "Leere Zeilen ausblenden").
// The engraver first works out every line as usual; just before it stacks them, the empty ones are taken out.
// As in printed scores: the first system shows all parts (hideTop after a scan: there as well), an instrument with two staves goes only as a whole.
const noNotes = (gm, R) => { const s = gm.parentSourceMeasure; if (!s) return true; /* only the new key or metre at the end of a line */ const id = gm.ParentStaff.idInMusicSheet; if (R.repBars && R.repBars.has(id + ':' + s.measureListIndex)) return false; return (gm.staffEntries || []).every((q) => q.graphicalVoiceEntries.every((v) => v.notes.every((n) => n.sourceNote.isRest()))); };
const words = (gm) => (((gm.parentSourceMeasure || {}).StaffLinkedExpressions || [])[gm.ParentStaff.idInMusicSheet] || []).length > 0;
// the top line also carries tempo, letters, jumps and brackets for everybody: when it goes, the line that is on top then takes them over
const SHARED = ['stavetempo', 'stavesection', 'repetitions', 'voltas'];
function handOver(from, to, u) {
  from.Measures.forEach((gm, i) => {
    const a = gm.stave, g = to.Measures[i], b = g && g.stave; if (!a || !b || !a.modifiers || !b.modifiers) return;
    const l = a.modifiers.filter((q) => q.getCategory && SHARED.includes(q.getCategory())); if (!l.length) return; a.modifiers = a.modifiers.filter((q) => !l.includes(q)); b.modifiers.push(...l); l.sort((p, q) => SHARED.indexOf(p.getCategory()) - SHARED.indexOf(q.getCategory()));
    // clear of the high notes, slurs and signs of the new line: it moves the marks up together
    const x = g.PositionAndShape.RelativePosition.x, sky = to.SkyLine, at = (A, B) => sky.slice(Math.max(0, Math.floor(A * u)), Math.ceil(B * u)), w = g.PositionAndShape.Size.width || 10;
    for (const q of l) {
      const c = q.getCategory(), end = c === 'repetitions' && q.symbol_type > 5, wide = c === 'voltas' ? w : Math.min(w, c === 'stavetempo' ? 9 : i ? 6 : 12), d = c === 'stavetempo' ? -2.7 : c === 'voltas' ? -3 : -0.7, s = at(end ? x + w - wide : x - 1, end ? x + w : x + wide), up = Math.min(0, ...s) - d; if (!s.length) continue;
      if (up < 0) { const k = 'shift_y' in q ? 'shift_y' : 'y_shift'; q[k] = (q[k] || 0) + up * 10; }
      const A = Math.max(0, Math.floor((end ? x + w - wide : x) * u)), B = Math.min(sky.length, Math.ceil((end ? x + w : x + wide) * u)), y = Math.min(d, ...s) - (c === 'stavetempo' ? 2.3 : 2); for (let j = A; j < B; j++) sky[j] = Math.min(sky[j], y);
    }
  });
  for (const q of (from.AbstractExpressions || []).splice(0)) { to.AbstractExpressions.push(q); const b = q.PositionAndShape; if (b && b.Parent && b.Parent.ChildElements) { const c = b.Parent.ChildElements, i = c.indexOf(b); if (i >= 0) c.splice(i, 1); b.Parent = to.PositionAndShape; to.PositionAndShape.ChildElements.push(b); } }
}
/** what is left out: hide true: every voice that rests through a whole line, false: nothing, no choice yet: only lines for clapping.
 *  Those stand only where somebody claps, in the first line as well. The app asks before voices are left out (seen: there are such lines) */
export function hideRule(R, l, top = false) { const h = l ? l.hide : null; R.HideEmptyLines = h !== false; R.HideOnlyClaps = h == null; R.HideFromFirst = !!top || !!(l && l.hideTop); }
const claps = (g) => g.every((l) => l.ParentStaff.StafflineCount === 1);
export function emptyLines(sys, R, first = false) {
  const L = sys.StaffLines, of = new Map(); for (const l of L) { const i = l.ParentStaff.ParentInstrument; (of.get(i) || of.set(i, []).get(i)).push(l); }
  const gone = [...of.values()].filter((g) => g.every((l) => l.Measures.every((gm) => noNotes(gm, R) && !words(gm)))).filter((g) => { if (claps(g)) return true; if (R.HideOnlyClaps) { R.RestSeen = (R.RestSeen || 0) + 1; return false; } return !first; }).flat(); return gone.length < L.length ? gone : [];
}
/** without a choice of its own a score leaves out voices that rest for a longer time (four bars and more); they come back in the line where they sing again.
 *  Every part must have notes somewhere: in a piece that is just being written no empty line disappears. */
export function restHide(sc) {
  if (!sc || !sc.parts || sc.parts.length < 2) return false; const bar = (sc.time ? sc.time[0] * (192 / sc.time[1]) : 192) || 192; let long = false;
  for (const p of sc.parts) {
    const N = []; let end = 0; for (const s of p.staves) for (const k of ['ev', 'v2', 'v3', 'v4']) { let t = 0; for (const e of s[k] || []) { const l = e.gr ? 0 : ({ w: 192, h: 96, q: 48, e: 24, s: 12, t: 6, x: 3 }[e.d] || 0) * (e.dots ? 2 - 1 / 2 ** e.dots : 1); if (!e.rest) N.push([t, t + l]); t += l; } end = Math.max(end, t); }
    if (!N.length) return false; N.sort((a, b) => a[0] - b[0]); let at = 0; for (const [a, b] of N) { if (a - at >= bar * 4) long = true; at = Math.max(at, b); } if (end - at >= bar * 4) long = true;
  }
  return long;
}
let known = false;
export function patchHide(calc) {
  if (known) return; let P = Object.getPrototypeOf(calc); while (P && !Object.prototype.hasOwnProperty.call(P, 'calculateLyricsPosition')) P = Object.getPrototypeOf(P); if (!P) return; known = true;
  // KeepLine (editor): the line the cursor is in stays, also when it is empty. HideFromFirst: a section that does not begin with the piece
  // bar numbers: a little air above the staff, and above slurs and ties, which are worked out after them
  const nums = P.calculateMeasureNumberSkyline;
  P.calculateMeasureNumberSkyline = function (sys) {
    const l = sys.StaffLines[0], u = this.rules.SamplingUnit;
    // a rehearsal mark that is the bar number already says it
    for (const m of l.Measures) { const h = m.parentSourceMeasure && m.parentSourceMeasure.rehearsalExpression, k = h && String(h.label) === String(m.MeasureNumber) ? (sys.MeasureNumberLabels || []).findIndex((q) => q.Label && String(q.Label.text) === String(h.label)) : -1; if (h && k >= 0) { const [q] = sys.MeasureNumberLabels.splice(k, 1), c = q.PositionAndShape.Parent && q.PositionAndShape.Parent.ChildElements; if (c && c.includes(q.PositionAndShape)) c.splice(c.indexOf(q.PositionAndShape), 1); } }
    for (const q of sys.MeasureNumberLabels || []) { const b = q.PositionAndShape, x = b.RelativePosition.x - l.PositionAndShape.RelativePosition.x, sky = l.SkyLine.slice(Math.max(0, Math.floor((x + b.BorderLeft - 0.3) * u)), Math.ceil((x + b.BorderRight + 0.3) * u) + 1); b.RelativePosition.y = Math.min(b.RelativePosition.y, 0, ...sky) - 0.7; }
    return nums.apply(this, arguments);
  };
  const f = P.calculateLyricsPosition;
  P.calculateLyricsPosition = function () {
    const r = f.apply(this, arguments), R = this.rules; R.RestSeen = 0; if (!R.HideEmptyLines) return r;
    this.musicSystems.forEach((sys, i) => {
      const keep = R.KeepLine && R.KeepLine(), gone = emptyLines(sys, R, !i && !R.HideFromFirst).filter((l, _, all) => !keep || !all.some((o) => o.ParentStaff.ParentInstrument === l.ParentStaff.ParentInstrument && o.ParentStaff.idInMusicSheet === keep.id && o.Measures.some((gm) => gm.parentSourceMeasure && gm.parentSourceMeasure.measureListIndex === keep.m))); if (!gone.length) return; const L = sys.StaffLines, top = L[0];
      for (const l of gone) { L.splice(L.indexOf(l), 1); l.hiddenLine = true; const b = l.PositionAndShape; b.RelativePosition.y = 0; b.BorderTop = b.BorderBottom = b.BorderMarginTop = b.BorderMarginBottom = 0; }
      if (L[0] !== top) handOver(top, L[0], R.SamplingUnit);
      const lines = sys.SystemLines; for (let k = lines.length - 1; k >= 0; k--) { const m = lines[k].topMeasure; if (m && gone.includes(m.ParentStaffLine)) lines.splice(k, 1); }
      const labels = sys.labels; if (labels && labels.remove) for (const l of gone) labels.remove(l.ParentStaff.ParentInstrument);
      L[0].PositionAndShape.RelativePosition.y = 0;
      if (L[0] !== top) for (const q of sys.MeasureNumberLabels || []) { // bar numbers stay clear of the notes of the line that is on top now
        const b = q.PositionAndShape, u = R.SamplingUnit, x = b.RelativePosition.x - L[0].PositionAndShape.RelativePosition.x, sky = L[0].SkyLine.slice(Math.max(0, Math.floor((x + b.BorderLeft) * u)), Math.ceil((x + b.BorderRight) * u) + 1); if (sky.length) b.RelativePosition.y = Math.min(b.RelativePosition.y, Math.min(...sky) - b.BorderBottom);
      }
    });
    return r;
  };
}
