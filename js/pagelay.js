// Page layout for paper and screen: bars per line, lines per page, bars per page, margins in millimetres,
// distances, text sizes. Works on a loaded sheet (OSMD) by setting its rules and its line / page breaks,
// so the same settings hold for print, PDF, preview and the view for practising.
import { restHide } from './leerzeilen.js';
export const PAGE_FORMATS = { A4_P: ['A4 hoch', 595.28, 841.89], A4_L: ['A4 quer', 841.89, 595.28], A5_P: ['A5 hoch', 419.53, 595.28], A5_L: ['A5 quer', 595.28, 419.53], A3_P: ['A3 hoch', 841.89, 1190.55], A3_L: ['A3 quer', 1190.55, 841.89], Letter_P: ['Letter hoch', 612, 792], Letter_L: ['Letter quer', 792, 612], Original: ['wie Original (Zeilen, Seiten)', 595.28, 841.89] };
// sys / staff: factor of the usual distance; mpl, lps, bpp: 0 = automatic; mx, my: margins in mm
export const LAY0 = { format: 'A4_P', zoom: 1, margin: 1, sys: 1, staff: 1, multiRest: false, mpl: 0, lps: 0, bpp: 0, spread: true, fit: false, last: false, title: true, tsize: 1, lyr: 1, nums: '', names: 'auto', pageNo: true, foot: '', note: '', noteAt: 'last', copyAt: '', hide: false };
const num = (v, d, a, b) => (Number.isFinite(+v) ? Math.max(a, Math.min(b, +v)) : d);
export function cleanLay(l) {
  const o = { ...LAY0, ...l };
  o.zoom = num(o.zoom, 1, 0.3, 3); o.sys = num(o.sys, 1, 0.2, 5); o.staff = num(o.staff, 1, 0.3, 4); o.tsize = num(o.tsize, 1, 0.4, 2.5); o.lyr = num(o.lyr, 1, 0.5, 2);
  o.mpl = Math.round(num(o.mpl, 0, 0, 40)); o.lps = Math.round(num(o.lps, 0, 0, 40)); o.bpp = Math.round(num(o.bpp, 0, 0, 400));
  const m = num(o.margin, 1, 0, 4) * 13; o.mx = num(o.mx ?? m, m, 0, 60); o.my = num(o.my ?? m, m, 0, 60);
  if (o.mpl && o.lps) o.bpp = 0;
  if (!PAGE_FORMATS[o.format]) o.format = 'A4_P';
  return o;
}
export const layoutOf = (sc) => cleanLay(sc.layout && sc.layout.hide != null ? sc.layout : { ...sc.layout, hide: restHide(sc) });
// the parts can have their own page layout (sc.layoutP); without one they follow the score, but break their lines freely
export const partLayoutOf = (sc) => cleanLay({ ...(sc.layout || {}), mpl: 0, lps: 0, bpp: 0, multiRest: true, brk: false, ...(sc.layoutP || {}) });

const KEYS = ['PageLeftMargin', 'PageRightMargin', 'PageTopMargin', 'PageBottomMargin', 'MinimumDistanceBetweenSystems', 'MinSkyBottomDistBetweenSystems', 'StaffDistance', 'BetweenStaffDistance', 'LyricsHeight', 'VerticalBetweenLyricsDistance', 'SheetTitleHeight', 'SheetSubtitleHeight', 'SheetComposerHeight', 'SheetAuthorHeight', 'RenderMeasureNumbers', 'MeasureNumberLabelOffset', 'StretchLastSystemLine', 'RenderPartNames', 'RenderPartAbbreviations', 'NewSystemAtXMLNewSystemAttribute', 'NewSystemAtXMLNewPageAttribute', 'NewPageAtXMLNewPageAttribute', 'VoiceSpacingMultiplierVexflow'];
const PX_MM = 794 / 210;
function rules(osmd, L, f, s, page) {
  const R = osmd.EngravingRules, B = osmd.layBase || (osmd.layBase = Object.fromEntries(KEYS.map((k) => [k, R[k]])));
  for (const k of KEYS) R[k] = B[k];
  if (page) { const u = PX_MM / 10 / osmd.zoom * (page.k || 1); R.PageLeftMargin = R.PageRightMargin = L.mx * u; R.PageTopMargin = L.my * u; R.PageBottomMargin = Math.max(L.my, L.pageNo || L.foot ? 9 : 0, L.low || 0) * u; } // the foot line needs its place
  R.MinimumDistanceBetweenSystems = B.MinimumDistanceBetweenSystems * L.sys * s; R.MinSkyBottomDistBetweenSystems = B.MinSkyBottomDistBetweenSystems * L.sys * s;
  R.StaffDistance = B.StaffDistance * L.staff; R.BetweenStaffDistance = B.BetweenStaffDistance * L.staff;
  R.LyricsHeight = B.LyricsHeight * L.lyr;
  for (const k of ['SheetTitleHeight', 'SheetSubtitleHeight', 'SheetComposerHeight', 'SheetAuthorHeight']) if (B[k]) R[k] = B[k] * L.tsize;
  const tl = ((osmd.Sheet.Title || {}).text || '').length, tw = osmd.container.offsetWidth / osmd.zoom / 10 - R.PageLeftMargin - R.PageRightMargin; if (tl * R.SheetTitleHeight * 0.5 > tw) R.SheetTitleHeight = Math.max(1.5, tw / (tl * 0.5)); // a long title stays on the paper
  if (L.nums === 'none') R.RenderMeasureNumbers = false; else if (L.nums) R.MeasureNumberLabelOffset = L.nums === 'all' ? 1 : 1e6;
  R.StretchLastSystemLine = !!L.last; R.HideEmptyLines = !!L.hide; R.HideFromFirst = !!L.hideTop;
  if (L.names === 'none') R.RenderPartNames = R.RenderPartAbbreviations = false; else if (L.names === 'first') R.RenderPartAbbreviations = false;
}
// the two halves of OSMD's render(): working out the positions, and drawing them
function calc(osmd) {
  const R = osmd.EngravingRules; osmd.sheet.pageWidth = osmd.container.offsetWidth / osmd.zoom / 10;
  R.PageHeight = R.PageFormat && !R.PageFormat.IsUndefined ? osmd.sheet.pageWidth / R.PageFormat.aspectRatio : 100001;
  if (osmd.quick) osmd.quick(); osmd.graphic.reCalculate(); return osmd.graphic.MusicPages;
}
function draw(osmd) {
  const cur = osmd.drawingParameters.drawCursors; if (cur) osmd.graphic.Cursors.length = 0;
  if (osmd.drawer) osmd.drawer.clear(); osmd.createOrRefreshRenderBackend(); osmd.needBackendUpdate = false; osmd.drawer.setZoom(osmd.zoom); osmd.drawer.drawSheet(osmd.graphic); osmd.enableOrDisableCursors(cur); if (cur) osmd.cursors.forEach((c) => c.update()); osmd.zoomUpdated = false; osmd.EngravingRules.RenderCount++;
}
function breaks(osmd, b, page) { const S = osmd.Sheet.SourceMeasures; S.forEach((m, i) => { m.printNewSystemXml = b[i] > 0; m.printNewPageXml = b[i] === 2 && !!page; }); const R = osmd.EngravingRules; R.NewSystemAtXMLNewSystemAttribute = R.NewSystemAtXMLNewPageAttribute = true; R.NewPageAtXMLNewPageAttribute = !!page; }
// The first layout of layOut() in small steps, so a long piece does not block the page; layOut() then takes over the result
export async function preLay(osmd, lay, { page = null, own = true, keep = false } = {}) {
  const c = osmd.graphic && osmd.graphic.calculator, L = cleanLay(lay), S = osmd.Sheet.SourceMeasures; if (!c || !c.calculateSteps || !S.length || !S[0] || keep || L.mpl || (page && (L.lps || L.bpp))) return;
  if (!osmd.layBrk || osmd.layBrk.of !== osmd.Sheet) osmd.layBrk = { of: osmd.Sheet, b: S.map((m) => (m.printNewPageXml ? 2 : m.printNewSystemXml ? 1 : 0)) };
  const heads = osmd.partStarts || [], b = own ? osmd.layBrk.b.map((v, i) => v || (heads.includes(i) ? 1 : 0)) : S.map((_, i) => (heads.includes(i) ? 1 : 0)), R = osmd.EngravingRules;
  rules(osmd, L, 1, 1, page); breaks(osmd, b, page); osmd.sheet.pageWidth = osmd.container.offsetWidth / osmd.zoom / 10; R.PageHeight = R.PageFormat && !R.PageFormat.IsUndefined ? osmd.sheet.pageWidth / R.PageFormat.aspectRatio : 100001; if (osmd.quick) osmd.quick();
  let t = performance.now(); for (const it = c.calculateSteps(); !it.next().done;) if (performance.now() - t > 40) { await new Promise((r) => setTimeout(r)); t = performance.now(); }
  c.calculate = function () { delete this.calculate; };
}
const systems = (P) => P.reduce((n, p) => n + p.MusicSystems.length, 0);
const firstBar = (s) => s.GraphicalMeasures[0][0].parentSourceMeasure.measureListIndex;

// lays the loaded sheet out and draws it. page: { k } paper (null: endless view); own: the breaks of the piece count,
// keep: exactly these lines and pages, as on the original
// says how it came out: { f: size actually used / wanted size, pages: [[bars per line]], fits }
// a system with many staves can be higher than the page, its lower staves would be cut off: how much smaller it has to be
export function tooTall(osmd) {
  const R = osmd.EngravingRules, H = osmd.sheet && R.PageFormat && !R.PageFormat.IsUndefined ? osmd.sheet.pageWidth / R.PageFormat.aspectRatio : R.PageHeight; let k = 1; if (!(H < 100000)) return 1;
  for (const p of (osmd.GraphicSheet || osmd.graphic).MusicPages) { const q = p.MusicSystems[p.MusicSystems.length - 1]; if (!q) continue; const y = q.PositionAndShape.RelativePosition.y + q.PositionAndShape.BorderBottom; if (y > H - 0.8) k = Math.min(k, (H - Math.min(R.PageBottomMargin, 3)) / y); }
  return k;
}
// soft (view on the screen): the notes never get smaller than this share; then fewer bars and lines are taken than wanted (res.got)
export function layOut(osmd, lay, { page = null, own = true, keep = false, ms = 9000, soft = 0 } = {}) {
  const L = cleanLay(lay), want = { mpl: L.mpl, lps: L.lps }, S = osmd.Sheet.SourceMeasures, zoom = osmd.zoom, t0 = performance.now();
  if (!S.length || !S[0]) { osmd.render(); return null; }
  const N = S.length, up = S[0].ImplicitMeasure ? 1 : 0, real = (i) => !S[i].isReducedToMultiRest && !(i === 0 && up);
  if (!osmd.layBrk || osmd.layBrk.of !== osmd.Sheet) osmd.layBrk = { of: osmd.Sheet, b: S.map((m) => (m.printNewPageXml ? 2 : m.printNewSystemXml ? 1 : 0)) };
  const heads = osmd.partStarts || [], mine = own ? osmd.layBrk.b.map((v, i) => v || (heads.includes(i) ? 1 : 0)) : S.map((_, i) => (heads.includes(i) ? 1 : 0)), // the parts of a large work begin on a new line
    forced = !!(keep || L.mpl || (page && (L.lps || L.bpp)));
  const put = (b) => breaks(osmd, b, page);
  let f = 1, s = 1, x = 1, P, fits = true, tight = false;
  let b0 = mine; const go = (b) => { b0 = b; osmd.zoom = zoom * f; rules(osmd, L, f, s, page); if (x < 1) osmd.EngravingRules.VoiceSpacingMultiplierVexflow *= x; put(b); P = calc(osmd); };
  // how much smaller the lines have to be to take their bars, and the pages to take their lines
  const wide = (b) => {
    const M = osmd.graphic.MeasureList, room = osmd.sheet.pageWidth - osmd.EngravingRules.PageLeftMargin - osmd.EngravingRules.PageRightMargin; let k = 1, w = 0;
    for (let i = 0; i <= N; i++) { if (i === N || b[i]) { if (w) k = Math.min(k, room / (w + 7)); w = 0; if (i === N) break; } const g = (M[i] || []).filter(Boolean); w += Math.max(0, ...g.map((m) => (m.minimumStaffEntriesWidth || 0) + (m.endInstructionsWidth || 0))); } return k;
  };
  const tall = (b) => {
    const R = osmd.EngravingRules, room = R.PageHeight - R.PageTopMargin - R.PageBottomMargin, Q = P.flatMap((p) => p.MusicSystems), top = Q[0].PositionAndShape.RelativePosition.y - R.PageTopMargin; let k = 1, h = Math.max(0, top), n = 0;
    Q.forEach((q, i) => { const a = q.PositionAndShape; if (i && b[firstBar(q)] === 2) { h = 0; n = 0; } h += a.BorderBottom - Math.min(0, a.BorderTop) + (n ? R.MinSkyBottomDistBetweenSystems : 0); n++; k = Math.min(k, room / h); }); return k;
  };
  if (!forced || osmd.EngravingRules.AutoGenerateMultipleRestMeasuresFromRestMeasures) go(mine); // also finds out which bars are joined into a long rest
  const bars = S.map((_, i) => i).filter(real);
  if (soft && L.mpl) { // as many bars as fit into the line at a size that can still be read
    if (!P) go(mine); let n = L.mpl; const brk = () => { const b = mine.slice(); let c = 0; for (let i = 0; i < N; i++) { if (b[i]) c = 0; if (real(i)) { if (c === n) { b[i] = 1; c = 0; } c++; } } return b; };
    while (n > 1 && wide(brk()) < soft) n--; L.mpl = n;
  }
  if (soft && page && L.lps) { // straight to about the right size, instead of getting there in many small steps
    if (!P) go(mine); const R = osmd.EngravingRules, h = P.flatMap((p) => p.MusicSystems.map((q) => q.PositionAndShape.BorderBottom - Math.min(0, q.PositionAndShape.BorderTop))).sort((a, b) => a - b), m = h[Math.floor(h.length * 0.8)] + R.MinSkyBottomDistBetweenSystems * 0.6;
    const room = R.PageHeight - R.PageTopMargin - R.PageBottomMargin; if (room / (L.lps * m) < soft) L.lps = Math.max(1, Math.floor(room / (soft * m)));
    const k = room / (L.lps * m); if (k < 1) { f = Math.max(soft, k); s = 0.6; }
  }
  if (forced) for (;;) {
    let b = mine.slice(), wantP = 0, lines = 0, base = b;
    if (L.mpl) { let n = 0; for (let i = 0; i < N; i++) { if (b[i]) n = 0; if (real(i)) { if (n === L.mpl) { b[i] = 1; n = 0; } n++; } } }
    if (page && L.bpp && !L.lps) {
      // pages of the same number of bars
      let n = 0; if (!L.mpl) b = b.map((x) => (x === 2 ? 2 : 0));
      for (let i = 0; i < N; i++) { if (b[i] === 2) n = 0; if (real(i)) { if (n === L.bpp) { b[i] = 2; n = 0; } n++; } }
      if (!L.mpl) { // evenly filled lines: as many as are needed
        const cut = [0, ...b.map((x, i) => (x === 2 && i ? i : 0)).filter(Boolean), N]; go(b); const st = P.flatMap((p) => p.MusicSystems.map(firstBar));
        for (let q = 0; q + 1 < cut.length; q++) {
          const l = bars.filter((i) => i >= cut[q] && i < cut[q + 1]), k = Math.max(1, st.filter((i) => i >= cut[q] && i < cut[q + 1]).length);
          for (let j = 1; j < k; j++) { const i = l[Math.ceil((l.length * j) / k)]; if (i != null && !b[i]) b[i] = 1; }
        }
      }
    } else if (page && L.lps) {
      if (L.mpl || b.some((x, i) => i && x)) { base = b.slice(); lines = L.mpl ? 1 + b.filter((x, i) => i && x).length : 0; }
      go(b); let n = 0; for (const i of P.flatMap((p) => p.MusicSystems.map(firstBar))) { if (!i) { n = 1; continue; } if (b[i] === 2) n = 0; else if (n === L.lps) { b[i] = 2; n = 0; } else b[i] = 1; n++; }
    }
    go(b); const wantS = 1 + b.filter((x, i) => i && x).length, n = systems(P); wantP = page ? 1 + b.filter((x, i) => i && x === 2).length : P.length;
    const okS = n <= (lines || wantS), okP = !page || !(L.lps || L.bpp || keep) || P.length <= wantP;
    fits = okS && okP; const late = performance.now() - t0 > ms; if (fits || (!soft && (f < 0.3 || late))) break;
    if (soft && okS) { const k = tall(b); if (s <= 0.6 && (f * k < soft || late)) { if (late || L.lps <= 1) { L.lps = 0; f = Math.max(soft, Math.min(f, f * k)); go(base); fits = true; break; } L.lps = Math.max(1, Math.min(L.lps - 1, Math.floor((L.lps * f * k) / soft))); continue; } }
    else if (soft && f <= soft) { fits = true; break; }
    if (okS && s > 0.6) { s = 0.6; continue; } // closer together before smaller
    const k = okS ? tall(b) : wide(lines ? base : b); if (!okS) s = 1;
    f *= Math.max(soft ? 0.2 : 0.6, Math.min(0.96, k * 1.02)); if (soft) f = Math.max(soft, f);
  }
  if (page) for (let q = 0; q < 5; q++) { const k = tooTall(osmd); if (k >= 1 || f < 0.2) break; f *= k * 0.985; go(b0); }
  if (page && L.fit && !keep && !L.lps && !L.bpp && P.length > 1) { const f0 = f, s0 = s, b1 = b0; tight = squeeze(osmd, P, b1, N, real, { go, P: () => P, set: (a, b, c) => { f = f0 * a; s = Math.min(s0, b); x = c; } }); if (!tight) { f = f0; s = s0; x = 1; go(b1); } }
  if (page && L.spread) spread(osmd, P, keep || L.lps || L.bpp);
  draw(osmd);
  const res = { f, fits, want, tight, got: { mpl: L.mpl, lps: Math.min(want.lps, Math.max(L.lps, ...P.map((p) => p.MusicSystems.length))) }, zoom: osmd.zoom, pages: P.map((p) => p.MusicSystems.map((q) => { const a = firstBar(q), z = q.GraphicalMeasures[q.GraphicalMeasures.length - 1][0].parentSourceMeasure.measureListIndex; let n = 0; for (let i = a; i <= z; i++) if (!(i === 0 && up)) n++; return n; })) };
  return res;
}
/** only a few bars on the last page: how many and from which page on they could go, otherwise null. pages: bars per line of every page */
export function tailOf(pages) {
  const n = pages.length; if (n < 2) return null; const sum = (p) => p.reduce((a, b) => a + b, 0), last = sum(pages[n - 1]), before = sum(pages[n - 2]);
  return last && pages[n - 1].length <= 2 && last <= Math.max(3, before * 0.42) ? { bars: last, page: n } : null;
}
// The last few bars go to the page before: its lines take a bar more each by standing closer. All pages before stay as they are.
// Tried from what is hardly seen to what is seen a little; if nothing helps, everything stays (false)
function squeeze(osmd, P0, own, N, real, { go, P, set }) {
  const t = tailOf(P0.map((p) => p.MusicSystems.map((q) => { const a = firstBar(q), z = q.GraphicalMeasures[q.GraphicalMeasures.length - 1][0].parentSourceMeasure.measureListIndex; let n = 0; for (let i = a; i <= z; i++) if (real(i)) n++; return n; }))); if (!t) return false;
  const T = P0.length, starts = P0.map((p) => p.MusicSystems.map(firstBar)), from = starts[T - 2][0]; if (own[starts[T - 1][0]] === 2) return false; // a page break set by hand
  const head = own.map(() => 0); starts.slice(0, T - 1).forEach((p, k) => p.forEach((i, j) => { if (i) head[i] = j || !k ? 1 : 2; }));
  const n0 = starts[T - 2].length, t0 = performance.now(), keep = [...starts[T - 2], ...starts[T - 1]].filter((i) => i > from && own[i]), M = osmd.graphic.MeasureList, R = osmd.EngravingRules, room = osmd.sheet.pageWidth - R.PageLeftMargin - R.PageRightMargin - 7;
  const w = M.map((g) => Math.max(0, ...(g || []).filter(Boolean).map((m) => (m.minimumStaffEntriesWidth || 0) + (m.endInstructionsWidth || 0))));
  // the bars of both pages over n lines, as even as possible; lines the user has set stay
  const even = (n) => {
    const I = []; for (let i = from; i < N; i++) I.push(i); const S = [0]; I.forEach((i, k) => S.push(S[k] + w[i])); const C = [[0]], B = [[]];
    for (let l = 1; l <= n; l++) { C[l] = []; B[l] = []; for (let k = l; k <= I.length; k++) { let b = Infinity, at = -1; for (let j = l - 1; j < k; j++) { const c = C[l - 1][j]; if (c == null || keep.some((q) => q > I[j] && q <= I[k - 1])) continue; const v = Math.max(c, S[k] - S[j]); if (v < b) { b = v; at = j; } } if (at >= 0) { C[l][k] = b; B[l][k] = at; } } }
    if (C[n][I.length] == null) return null; const b = head.slice(); for (let i = from + 1; i < N; i++) b[i] = 0; for (let l = n, k = I.length; l > 1; l--) { k = B[l][k]; b[I[k]] = 1; } return { b, w: C[n][I.length] };
  };
  const E = [n0, n0 + 1, n0 + 2].map(even);
  for (const [f, q, x] of [[1, 0.7, 1], [1, 0.7, 0.9], [0.96, 0.6, 0.9], [0.92, 0.5, 0.84], [0.88, 0.45, 0.84]]) for (const [k, e] of E.entries()) {
    if (!e || e.w * (0.25 + 0.75 * x) * 0.97 > room / f) continue; if (performance.now() - t0 > 7000) return false;
    set(f, q, x); go(e.b); const Q = P(); if (Q.length === T - 1 && Q[T - 2].MusicSystems.length === n0 + k && tooTall(osmd) >= 1) return true;
  }
  return false;
}
// the lines of a full page are spread down to the lower margin
function spread(osmd, P, fixed) {
  const R = osmd.EngravingRules;
  P.forEach((p, i) => {
    const Q = p.MusicSystems, n = Q.length; if (n < 2) return;
    const z = Q[n - 1].PositionAndShape, room = R.PageHeight - R.PageBottomMargin - (z.RelativePosition.y + z.BorderBottom); if (room <= 0.3) return;
    const d = Math.min(room / (n - 1), fixed ? 40 : 9); // the last page keeps its lines together
    if (i === P.length - 1 && (!fixed || n < (P[0].MusicSystems.length || 1)) && P.length > 1 || (P.length === 1 && !fixed && room > R.PageHeight * 0.25)) return;
    Q.forEach((q, k) => { const b = q.PositionAndShape; b.RelativePosition.y += d * k; b.calculateAbsolutePositionsRecursive(p.PositionAndShape.AbsolutePosition.x, p.PositionAndShape.AbsolutePosition.y); });
  });
}
// "3 Seiten · 4 Takte je Zeile · 5 Zeilen und 20 Takte je Seite"
export function layWords(r, zoom = 1) {
  if (!r) return ''; const span = (a) => { const x = Math.min(...a), y = Math.max(...a); return x === y ? `${x}` : `${x}–${y}`; }, P = r.pages, full = P.length > 1 ? P.slice(0, -1) : P, l = full.flat();
  const one = (n, a, b) => `${n} ${n === '1' ? a : b}`;
  return `${P.length === 1 ? 'Eine Seite' : P.length + ' Seiten'} · ${one(span(l), 'Takt', 'Takte')} je Zeile · ${one(span(full.map((p) => p.length)), 'Zeile', 'Zeilen')} und ${span(full.map((p) => p.reduce((x, y) => x + y, 0)))} Takte je Seite` + (r.f < 0.995 ? ` · Noten auf ${Math.round(zoom * r.f * 100)} % verkleinert, damit alles passt` : '') + (r.fits ? '' : ' · passt nicht ganz, nimm weniger Takte oder Zeilen');
}
// back to the rules and breaks the sheet had before
/** without wishes of one's own: only the parts of a large work begin on a new line. true if there are any */
export function partLines(osmd, heads) {
  osmd.partStarts = heads || []; const S = osmd.Sheet && osmd.Sheet.SourceMeasures; if (!S || !osmd.partStarts.length) return false;
  if (!osmd.layBrk || osmd.layBrk.of !== osmd.Sheet) osmd.layBrk = { of: osmd.Sheet, b: S.map((m) => (m.printNewPageXml ? 2 : m.printNewSystemXml ? 1 : 0)) };
  S.forEach((m, i) => { m.printNewSystemXml = osmd.partStarts.includes(i); m.printNewPageXml = false; }); osmd.EngravingRules.NewSystemAtXMLNewSystemAttribute = true; return true;
}
export function layReset(osmd) {
  if (!osmd) return;
  osmd.EngravingRules.HideEmptyLines = osmd.EngravingRules.HideFromFirst = false; if (osmd.layBase) for (const k of KEYS) osmd.EngravingRules[k] = osmd.layBase[k];
  if (osmd.layBrk && osmd.layBrk.of === osmd.Sheet) osmd.Sheet.SourceMeasures.forEach((m, i) => { const b = osmd.layBrk.b[i]; m.printNewSystemXml = b > 0; m.printNewPageXml = b === 2; });
}
