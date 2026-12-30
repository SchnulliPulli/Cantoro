// Hides the lines of parts that rest through a whole system (page layout: "Leere Zeilen ausblenden").
// The engraver first works out every line as usual; just before it stacks them, the empty ones are taken out.
// As in printed scores: the first system shows all parts (hideTop after a scan: there as well), an instrument with two staves goes only as a whole.
const noNotes = (gm, R) => { const s = gm.parentSourceMeasure, id = gm.ParentStaff.idInMusicSheet; if (R.repBars && R.repBars.has(id + ':' + s.measureListIndex)) return false; return (gm.staffEntries || []).every((q) => q.graphicalVoiceEntries.every((v) => v.notes.every((n) => n.sourceNote.isRest()))); };
const words = (gm) => ((gm.parentSourceMeasure.StaffLinkedExpressions || [])[gm.ParentStaff.idInMusicSheet] || []).length > 0;
// the top line also carries tempo, letters and brackets for everybody
const forAll = (gm) => { const s = gm.parentSourceMeasure; return (s.TempoExpressions || []).length > 0 || !!s.rehearsalExpression || (s.FirstRepetitionInstructions || []).length > 0 || (s.LastRepetitionInstructions || []).length > 0; };
export function emptyLines(sys, R) {
  const L = sys.StaffLines, of = new Map(); for (const l of L) { const i = l.ParentStaff.ParentInstrument; (of.get(i) || of.set(i, []).get(i)).push(l); }
  const gone = [...of.values()].filter((g) => g.every((l) => l.Measures.every((gm) => noNotes(gm, R) && !words(gm) && !(l === L[0] && forAll(gm))))).flat(); return gone.length < L.length ? gone : [];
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
    for (const q of sys.MeasureNumberLabels || []) { const b = q.PositionAndShape, x = b.RelativePosition.x - l.PositionAndShape.RelativePosition.x, sky = l.SkyLine.slice(Math.max(0, Math.floor((x + b.BorderLeft - 0.3) * u)), Math.ceil((x + b.BorderRight + 0.3) * u) + 1); b.RelativePosition.y = Math.min(b.RelativePosition.y, 0, ...sky) - 0.7; }
    return nums.apply(this, arguments);
  };
  const f = P.calculateLyricsPosition;
  P.calculateLyricsPosition = function () {
    const r = f.apply(this, arguments), R = this.rules; if (!R.HideEmptyLines) return r;
    this.musicSystems.forEach((sys, i) => {
      if (!i && !R.HideFromFirst) return; const keep = R.KeepLine && R.KeepLine(), gone = emptyLines(sys, R).filter((l, _, all) => !keep || !all.some((o) => o.ParentStaff.ParentInstrument === l.ParentStaff.ParentInstrument && o.ParentStaff.idInMusicSheet === keep.id && o.Measures.some((gm) => gm.parentSourceMeasure.measureListIndex === keep.m))); if (!gone.length) return; const L = sys.StaffLines, top = L[0];
      for (const l of gone) { L.splice(L.indexOf(l), 1); l.hiddenLine = true; const b = l.PositionAndShape; b.RelativePosition.y = 0; b.BorderTop = b.BorderBottom = b.BorderMarginTop = b.BorderMarginBottom = 0; }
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
