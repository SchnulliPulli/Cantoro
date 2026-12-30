// One bar of one staff, drawn small: in the check after a scan it stands right under the piece of the scanned sheet,
// and its notes can be tapped. drawBar(box, sc, { gi, m, marks, words, tap })
import { loadOSMD } from './score.js';
import { layout, toMusicXML, evLen, VKEY, normKey, partKeyShift, decompose } from './editor.js';

// the bar as a little score of its own; at[v][i] = number of the event in the real staff
export function barScore(sc, gi, m, words = false) {
  const L = layout(sc), own = L.staves[gi]; if (!own || m < 0 || m >= L.nMeas) return null;
  let clef = own.s.clef, first = true; const at = [], st = {};
  let t0 = 0; for (const e of own.s.ev || []) { if (e.clef && t0 <= L.mStart[m] + 0.5) clef = e.clef; t0 += evLen(e); if (t0 > L.mStart[m] + 0.5) break; }
  VKEY.forEach((k, v) => {
    const ps = L.pv[v][gi].filter((q) => L.measAt(q.t + 0.01) === m); if (v && !ps.some((q) => !q.e.rest)) return;
    st[k] = []; at[v] = []; let t = L.mStart[m];
    for (const q of ps) {
      const e = JSON.parse(JSON.stringify(q.e)); for (const x of ['chord', 'dyn', 'hp', 'hpE', 'ped', 'pedE', 'ott', 'ottE', 'rp', 'txt', 'clef', 'reh', 'gliss']) delete e[x];
      if (!words) for (const x of Object.keys(e)) if (/^ly(r|\d)$/.test(x)) delete e[x];
      if (!e.tup && !e.gr) { e.d = q.d; e.dots = q.dots; } if (e.tie && q === ps[ps.length - 1]) delete e.tie;
      if (q.e.clef && q.t > L.mStart[m] + 0.5) e.clef = q.e.clef;
      st[k].push(e); at[v].push(q.ei); t += e.gr ? 0 : q.len;
    }
    { // slurs that come from the bar before or run on into the next one are drawn up to the edge note
      let on = false; for (const e of own.s[k] || []) { if (e === (ps[0] || {}).e) break; if (e.slE) on = false; if (e.slS) on = true; }
      const N = st[k].filter((e) => !e.rest && !e.gr); let a = on ? N[0] : null; st[k].forEach((e) => { const s = e.slS, z = e.slE; delete e.slS; delete e.slE; if (z && a && a !== e) { a.slS = true; e.slE = true; } if (z) a = null; if (s) a = e; });
      const z = N[N.length - 1]; if (a && z && a !== z) { a.slS = true; z.slE = true; }
    }
    const left = Math.round(L.mStart[m] + L.mLen[m] - t); if (left > 0.5) for (const p of decompose(left)) { st[k].push({ d: p.d, dots: p.dots || 0, rest: true, n: [], ...(L.pv.some((pv, w) => w !== v && pv[gi].some((q) => !q.e.rest && L.measAt(q.t + 0.01) === m)) ? { hid: true } : {}) }); at[v].push(-1); }
    first = false;
  });
  if (first) return null;
  const [beats, beatType] = L.mTime[m], full = Math.round((beats * 192) / beatType);
  return { at, sc: { title: '', beats, beatType, fifths: normKey((L.mKey[m] || 0) + partKeyShift(sc, own.pi)), tempo: 100, ...(L.mLen[m] !== full ? { pickup: L.mLen[m] } : {}), meas: {}, parts: [{ name: '', prog: 0, staves: [{ clef, ...(own.s.one ? { one: true } : {}), ev: [], ...st }] }] } };
}

let host = null, osmd = null, busy = null, last = null; const want = new Map();
export function drawBar(box, sc, o) {
  if (!o.alt && last && last.of === o.gi + ':' + o.m && !box.firstChild) put(box, last, o); // the old picture until the new one is ready
  want.set(box, [sc, o]); return busy || (busy = (async () => {
    try {
      const lib = await loadOSMD();
      while (want.size) { const [b, [s, q]] = want.entries().next().value; want.delete(b); if (!b.isConnected) continue; try { const p = await paint(lib, s, q); if (p) { if (!q.alt) last = p; put(b, p, q); } b.classList.toggle('hidden', !p); } catch (e) { console.warn('Takt:', e); b.classList.add('hidden'); } }
    } finally { busy = null; }
  })());
}
let lx = 0, ly = 0, at = 0;
function put(box, p, { tap }) {
  const svg = p.svg.cloneNode(true); box.replaceChildren(svg);
  // notes on the same place (two voices in unison): each tap takes the next one
  box.onclick = !tap ? null : (e) => {
    const c = svg.getScreenCTM(); if (!c) return; const x = (e.clientX - c.e) / c.a, y = (e.clientY - c.f) / c.d; const D = p.items.map((q) => ({ q, d: Math.hypot(q.x - x, (q.y - y) * (q.rest ? 0.3 : 0.6)) })).filter((z) => z.d < 45).sort((a, b) => a.d - b.d); if (!D.length) return;
    const same = D.filter((z) => Math.hypot(z.q.x - D[0].q.x, z.q.y - D[0].q.y) < 5); at = Math.hypot(e.clientX - lx, e.clientY - ly) < 14 ? at + 1 : 0; lx = e.clientX; ly = e.clientY;
    tap(same[at % same.length].q);
  };
}
// where the head was really drawn: the graphical position is sometimes the same for all notes of a chord
const place = (gn) => {
  const p = gn.PositionAndShape.AbsolutePosition, g = gn.sourceNote.ParentVoiceEntry.IsGrace; let x = p.x * 10, y = p.y * 10;
  try { const f = gn.vfnote[0], b = f.getYs()[gn.vfnoteIndex || 0], a = f.getAbsoluteX(); if (isFinite(b)) y = b; if (g && isFinite(a)) x = a + 5; } catch (e) { /* not drawn */ }
  return { x, y };
};
async function paint(lib, sc, { gi, m, marks = [], words }) {
  const B = barScore(sc, gi, m, words); if (!B) return null;
  if (!host) { host = document.createElement('div'); host.setAttribute('aria-hidden', 'true'); host.style.cssText = 'position:absolute;left:-9999px;top:0;width:1500px;height:400px;overflow:hidden;visibility:hidden;contain:strict'; document.body.append(host); }
  if (!osmd) { osmd = new lib.OpenSheetMusicDisplay(host, { backend: 'svg', autoResize: false, drawTitle: false, drawSubtitle: false, drawComposer: false, drawLyricist: false, drawCredits: false, drawPartNames: false, drawMeasureNumbers: false, autoBeam: false, coloringMode: 0, percussionOneLineCutoff: 0 }); osmd.EngravingRules.MetronomeMarksDrawn = false; }
  const mk = marks.filter((q) => q.gi === gi).flatMap((q) => { const i = (B.at[q.v || 0] || []).indexOf(q.ei); return i < 0 ? [] : [{ ...q, gi: 0, ei: i }]; });
  await osmd.load(toMusicXML(B.sc, { view: true, marks: mk })); osmd.zoom = 1; osmd.render();
  const svg = host.querySelector('svg'); if (!svg) return null;
  const L = layout(B.sc), items = [], gr = new Map();
  for (const row of osmd.GraphicSheet.MeasureList || []) for (const gm of row || []) for (const se of (gm && gm.staffEntries) || []) for (const gve of se.graphicalVoiceEntries || []) {
    const ns = (gve.notes || []).map((gn) => ({ gn, ...place(gn) })).sort((a, b) => b.y - a.y); if (!ns.length) continue;
    const s = ns[0].gn.sourceNote, ve = s.ParentVoiceEntry; 
    const v = ((ve && ve.ParentVoice ? ve.ParentVoice.VoiceId : 1) - 1) % 4, t = Math.round(s.getAbsoluteTimestamp().RealValue * 192), q = ve && ve.IsGrace ? (L.pv[v][0] || []).filter((z) => z.e.gr)[(gr.set(v, (gr.get(v) ?? -1) + 1), gr.get(v))] : (L.pv[v][0] || []).find((z) => Math.abs(z.t - t) < 1.5 && !z.e.gr), ei = q ? B.at[v][q.ei] : -1; if (ei < 0 || q.e.hid) continue;
    ns.forEach((n, ni) => items.push({ x: n.x, y: n.y, v, ei, ni: q.e.n.length > 1 ? ni : null, rest: !!q.e.rest }));
  }
  let bb = null; for (const g of svg.children) { const r = g.getBBox && g.getBBox(); if (!r || !r.width || r.width > 1450) continue; const z = bb || (bb = { a: 1e9, b: 1e9, c: -1e9, d: -1e9 }); z.a = Math.min(z.a, r.x); z.b = Math.min(z.b, r.y); z.c = Math.max(z.c, r.x + r.width); z.d = Math.max(z.d, r.y + r.height); }
  if (!bb) return null; const out = svg.cloneNode(true); out.removeAttribute('style'); out.setAttribute('viewBox', `${bb.a - 8} ${bb.b - 8} ${bb.c - bb.a + 16} ${bb.d - bb.b + 16}`); out.setAttribute('width', '100%'); out.setAttribute('height', '100%'); out.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  return { svg: out, items, of: gi + ':' + m };
}
