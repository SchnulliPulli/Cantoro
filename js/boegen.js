// Slurs in the sheet music (OSMD). OSMD puts every slur above the notes as soon as there are lyrics, and bends it to
// one side. Here they follow the rules of engraving: on the side of the note heads (all stems up: below, otherwise above),
// starting and ending at the heads, evenly curved and clear of everything in between.
const ABOVE = 0, BELOW = 1;
const stemOf = (g) => { const v = g && g.vfnote && g.vfnote[0]; return v ? (v.getStemDirection ? v.getStemDirection() : v.stem_direction) : 0; };

function side(slur) {
  const S = slur.staffEntries, voice = slur.slur.StartNote.ParentVoiceEntry.ParentVoice, stems = [];
  if (S.some((e) => e.parentMeasure.hasMultipleVoices())) return null;
  for (const e of S) for (const v of e.graphicalVoiceEntries) if (v.parentVoiceEntry.ParentVoice === voice && !v.parentVoiceEntry.Notes.every((n) => n.isRest())) { const d = stemOf(v.notes[0]); if (d) stems.push(d); }
  return stems.length ? (stems.every((d) => d > 0) ? BELOW : ABOVE) : null;
}

function curve(slur, rules, own, place) {
  const S = slur.staffEntries, a = S[0], z = S[S.length - 1], line = a.parentMeasure.ParentStaffLine, C = line.SkyBottomLineCalculator, M = slur.slur;
  if (z.parentMeasure.ParentStaffLine !== line || line.ParentStaff.isTab) return false;
  let from = a.findGraphicalNoteFromNote(M.StartNote), to = z.findGraphicalNoteFromNote(M.EndNote);
  if ((!from && slur.graceStart) || (!to && slur.graceEnd)) return false; // grace notes: as before
  if (!from) from = a.findEndTieGraphicalNoteFromNoteWithStartingSlur(M.StartNote, M);
  place.call(slur, C, line);
  if (!(rules.SlurPlacementFromXML && (M.PlacementXml === ABOVE || M.PlacementXml === BELOW))) { const p = side(slur); if (p != null) slur.placement = p; }
  const up = slur.placement === ABOVE, s = up ? -1 : 1, P = own.call(slur, from, to, line, rules, C);
  let x0 = P.startX, x1 = P.endX, y0 = P.startY, y1 = P.endY;
  if (!from) x0 = Math.max(x0, a.parentMeasure.PositionAndShape.RelativePosition.x + (a.parentMeasure.beginInstructionsWidth || 0) - 0.5);
  // at the end of a stem the slur sits a little beside it
  const gap = (g) => (g && (stemOf(g) > 0) === up ? 0.35 : 0.55);
  y0 += s * gap(from); y1 += s * gap(to);
  if (x1 - x0 < 1) { const m = (x0 + x1) / 2; x0 = m - 0.5; x1 = m + 0.5; }
  const L = x1 - x0, steep = 0.45 * L; // not steeper than this: the end nearer to the staff gives way
  if (Math.abs(y1 - y0) > steep) { if ((y1 - y0) * s > 0) y0 = y1 - s * steep; else y1 = y0 - s * steep; }
  // what is in between: need(t) = distance from the straight line between the ends
  const arr = up ? line.SkyLine : line.BottomLine, U = C.SamplingUnit, N = [];
  for (let i = Math.max(0, Math.ceil((x0 + 1.1) * U)); i < Math.min(arr.length, (x1 - 1.1) * U); i++) {
    const t = ((i + 0.5) / U - x0) / L, d = (arr[i] - (y0 + (y1 - y0) * t)) * s; if ((up ? arr[i] > -0.12 : arr[i] < 4.12)) continue; // the lines of the staff themselves are no obstacle, the notes between them are looked at below
    if (Number.isFinite(d) && Math.abs(d) < 60) N.push([t, d + 0.2]);
  }
  for (const e of S.slice(1, -1)) for (const v of e.graphicalVoiceEntries) for (const g of v.notes) if (!g.sourceNote.isRest()) {
    const t = (e.parentMeasure.PositionAndShape.RelativePosition.x + e.PositionAndShape.RelativePosition.x - x0) / L; if (t < 0.02 || t > 0.98) continue; const st = (stemOf(g) > 0) === up && g.sourceNote.Length.RealValue < 1 ? 3 : 0.6, y = e.parentMeasure.PositionAndShape.RelativePosition.y + v.PositionAndShape.RelativePosition.y + g.PositionAndShape.RelativePosition.y + s * st; N.push([t, (y - (y0 + (y1 - y0) * t)) * s + 0.25]); }
  // a tie on the same side lies between the heads and the slur
  for (const e of S) for (const v of e.graphicalVoiceEntries) for (const g of v.notes) if (g.sourceNote.NoteTie && (stemOf(g) > 0) !== up) { const x = e.parentMeasure.PositionAndShape.RelativePosition.x + e.PositionAndShape.RelativePosition.x + 1.2; const t = (x - x0) / L; if (t > 0.05 && t < 0.95) { const y = e.parentMeasure.PositionAndShape.RelativePosition.y + v.PositionAndShape.RelativePosition.y + (up ? v.PositionAndShape.BorderTop : v.PositionAndShape.BorderBottom); N.push([t, (y - (y0 + (y1 - y0) * t)) * s + 1.2]); } }
  const flat = Math.min(1.9, 0.65 + 0.06 * L), most = flat + Math.min(1.5, 0.3 + 0.06 * L), k = L < 6 ? 0.25 : L < 18 ? 0.22 : Math.max(0.07, 3.96 / L);
  // a long slur rises at once and then runs flat: where along the curve a place lies
  const along = (x) => { if (L < 18) return x; let a = 0, b = 1; for (let i = 0; i < 12; i++) { const t = (a + b) / 2; if (3 * k * t * (1 - t) ** 2 + 3 * (1 - k) * t * t * (1 - t) + t ** 3 < x) a = t; else b = t; } return (a + b) / 2; }, rise = (x) => { const t = along(x); return 3 * t * (1 - t); };
  // height of the control points; what a nice curve cannot clear, the whole slur moves away
  let c = flat, off = 0;
  for (const [t, d] of N) c = Math.max(c, d / rise(t));
  if (c > most) { c = most; for (const [t, d] of N) off = Math.max(off, d - rise(t) * c); }
  y0 += s * off; y1 += s * off;
  const Pt = slur.bezierStartPt ? slur.bezierStartPt.constructor : a.PositionAndShape.RelativePosition.constructor, at = (t) => y0 + (y1 - y0) * t;
  slur.bezierStartPt = new Pt(x0, y0); slur.bezierStartControlPt = new Pt(x0 + k * L, at(k) + s * c);
  slur.bezierEndControlPt = new Pt(x1 - k * L, at(1 - k) + s * c); slur.bezierEndPt = new Pt(x1, y1);
  for (let i = Math.max(0, Math.floor(x0 * U)); i < Math.min(arr.length, Math.ceil(x1 * U)); i++) { const t = Math.max(0, Math.min(1, (i / U - x0) / L)), y = at(t) + s * rise(t) * c; arr[i] = up ? Math.min(arr[i], y) : Math.max(arr[i], y); }
  return true;
}

// calc: a calculator of OSMD; its slurs get the curve from above
export function patchSlurs(calc) {
  let P = Object.getPrototypeOf(calc); while (P && !Object.prototype.hasOwnProperty.call(P, 'calculateSlurs')) P = Object.getPrototypeOf(P);
  if (!P || P.__slurs) return; P.__slurs = true;
  const all = P.calculateSlurs, mark = P.calculateRehearsalMark;
  // letters and numbers in boxes stand over the slurs, not in them
  if (mark) P.calculateRehearsalMark = function (m) {
    mark.apply(this, arguments); if (!m.rehearsalExpression) return; const T = 10;
    for (const g of (this.graphicalMusicSheet.MeasureList[Math.max(0, m.MeasureNumber - this.graphicalMusicSheet.MeasureList[0][0].MeasureNumber)] || [])) {
      const v = g && g.getVFStave && g.getVFStave(), q = v && (v.modifiers || []).find((o) => o.getCategory && o.getCategory() === 'stavesection' && !o.lifted); if (!q) continue; q.lifted = true; const l = g.ParentStaffLine, u = this.rules.SamplingUnit; if (!l) return;
      const h = q.font.size * 1.5, x0 = g.PositionAndShape.RelativePosition.x + (q.x - v.x) / T, w = Math.max(18, String(q.section).length * q.font.size * 0.62 + 6) / T, a = Math.max(0, Math.floor((x0 - 0.3) * u)), b = Math.ceil((x0 + w + 0.3) * u), foot = (v.getYForTopText(3) + 19 + q.shift_y + 3 - v.getYForLine(0)) / T; // lower edge of the box
      const free = Math.min(0, ...l.SkyLine.slice(a, b)) - 0.4, up = Math.max(0, foot - free); q.shift_y -= up * T; for (let i = a; i < Math.min(b, l.SkyLine.length); i++) l.SkyLine[i] = Math.min(l.SkyLine[i], foot - up - h / T); return;
    }
  };
  P.calculateSlurs = function () {
    const line = this.musicSystems && this.musicSystems[0] && this.musicSystems[0].StaffLines[0]; let T = line && Object.getPrototypeOf(line);
    while (T && !Object.prototype.hasOwnProperty.call(T, 'addSlurToStaffline')) T = Object.getPrototypeOf(T);
    if (T && !T.__slurs) {
      T.__slurs = true; const add = T.addSlurToStaffline;
      T.addSlurToStaffline = function (g) {
        const G = Object.getPrototypeOf(g);
        if (!G.__own) { G.__own = true; const old = G.calculateCurve, se = G.calculateStartAndEnd, pl = G.calculatePlacement; G.calculateCurve = function (rules) { try { if (curve(this, rules, se, pl)) return; } catch (e) { console.warn('slur', e); } old.call(this, rules); }; }
        return add.call(this, g);
      };
    }
    return all.call(this);
  };
}
