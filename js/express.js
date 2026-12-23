// Expressive performance of a score: dynamics, hairpins, rit./accel., fermatas, ornaments, grace notes,
// articulation, swing and slight human irregularity. One source for the notation editor, the practice
// player and the audio export – so a piece sounds the same everywhere.
import { DIV, VKEY, evLen, layout, playOrder, soundShift, partKeyShift, normKey, diatonicShift, fromMusicXML } from './editor.js';

export const VEL = { ppp: 0.22, pp: 0.32, p: 0.43, mp: 0.55, mf: 0.65, f: 0.8, ff: 0.92, fff: 1 };
export const SWINGS = [[0, 'Gerade'], [0.56, 'Leicht'], [0.6, 'Mittel'], [0.667, 'Triolisch (2:1)'], [0.72, 'Stark']];
const FULL = { on: true, human: 0 };

const RX = {
  rit: /\b(rit(\.|ard|en|$|\s)|rall|allarg|slentand|calando|morendo|smorz|langsamer werd|verbreiter|zurückhalt)/i,
  accel: /\b(accel|string\.|stringendo|affrett|schneller werd|drängend|beschleunig)/i,
  atempo: /(a tempo|tempo (primo|i\b|1)|im tempo|tempo wie)/i,
  meno: /\b(meno mosso|etwas langsamer|un poco meno)/i,
  piu: /\b(pi[uù] mosso|etwas schneller|etwas bewegter)/i,
  cresc: /\b(cresc|lauter werd)/i,
  dim: /\b(dim(\.|in|$|\s)|decresc|leiser werd)/i,
};
const allLists = (L) => L.staves.flatMap(({ s }, gi) => VKEY.map((k, v) => ({ gi, v, ev: s[k] || [] })).filter((x) => x.ev.length));

// all events of the score with their start tick
function scan(L) {
  const out = [];
  allLists(L).forEach(({ gi, v, ev }) => { let t = 0; ev.forEach((e, i) => { const len = evLen(e); out.push({ gi, v, ev, e, i, t, len }); t += len; }); });
  return out;
}

// ---------- time: score tick -> seconds (straight through the piece, no repeats) ----------
export function timeline(sc, L = layout(sc), { on = true, swing = null, relative = false } = {}) {
  const M = sc.meas || {};
  const n = L.mStart.length, total = n ? L.mStart[n - 1] + L.mLen[n - 1] : 0;
  const speed = new Float32Array(total + 1).fill(1), hold = new Float32Array(total + 1).fill(1), extra = new Map();
  const items = scan(L);
  if (on) {
    const marks = [];
    const seen = new Set();
    const text = (t, s) => {
      if (!s) return;
      const kind = RX.atempo.test(s) ? 'atempo' : RX.rit.test(s) ? 'rit' : RX.accel.test(s) ? 'accel' : RX.meno.test(s) ? 'meno' : RX.piu.test(s) ? 'piu' : null;
      if (!kind || seen.has(kind + t)) return;
      seen.add(kind + t);
      marks.push({ t, kind, k: /molto|viel/i.test(s) ? 1.45 : /poco|etwas|leicht/i.test(s) ? 0.55 : 1 });
    };
    items.forEach((x) => text(x.t, x.e.txt));
    for (let m = 1; m < n; m++) if (M[m] && M[m].tempo) marks.push({ t: L.mStart[m], kind: 'atempo' });
    for (let m = 1; m < n; m++) if (M[m] && M[m].tempoText && !M[m].tempo) text(L.mStart[m], M[m].tempoText);
    marks.sort((a, b) => a.t - b.t || (a.kind === 'atempo' ? -1 : 1));
    let base = 1;
    marks.forEach((k, i) => {
      if (k.kind === 'atempo') { base = 1; speed.fill(1, k.t); return; }
      if (k.kind === 'meno' || k.kind === 'piu') { base *= k.kind === 'meno' ? 0.85 : 1.15; speed.fill(base, k.t); return; }
      const next = marks[i + 1], stop = next ? next.t : total;
      const m = L.measAt(k.t);
      let end = Math.min(stop, k.t + 2 * L.mLen[m]);
      // up to the next barline
      const me = L.measAt(Math.max(k.t, end - 1)); end = Math.min(stop, L.mStart[me] + L.mLen[me]);
      const target = base * (k.kind === 'rit' ? 1 - (end >= total ? 0.36 : 0.27) * k.k : 1 + 0.25 * k.k);
      for (let t = k.t; t < end; t++) { const x = (t - k.t) / Math.max(1, end - k.t); speed[t] = base + (target - base) * Math.pow(x, k.kind === 'rit' ? 1.3 : 1); }
      // it stays there when an "a tempo" (or another change) follows; otherwise the old tempo comes back
      if (next && next.kind !== 'rit') speed.fill(target, end, stop); else speed.fill(base, end);
      if (next && next.kind === 'rit') { base = target; speed.fill(base, end); }
    });
    items.forEach(({ e, t, len, gi }) => {
      const a = e.art || [];
      if (a.includes('fermata') && len) { const k = 1 + Math.min(0.9, 110 / len); for (let x = t; x < t + len; x++) hold[x] = Math.max(hold[x], k); }
      if (a.includes('caesura')) extra.set(t + len, DIV * 0.8);
      void gi;
    });
  }
  const cum = new Float64Array(total + 1);
  let c = 0, bpm = relative ? 60 : sc.tempo || 90;
  for (let m = 0; m < n; m++) {
    if (!relative && M[m] && M[m].tempo && m > 0) bpm = M[m].tempo;
    const spd = 60 / bpm / DIV;
    for (let t = L.mStart[m], e = t + L.mLen[m]; t < e && t < total; t++) {
      cum[t] = c;
      c += (spd * hold[t]) / speed[t];
      if (extra.has(t + 1)) c += extra.get(t + 1) * spd;
    }
  }
  cum[total] = c;
  const sw = swing != null ? swing : sc.swing || 0;
  // swing: the off-beat eighth comes later; triplet positions (every 16 ticks) stay where they are
  const warp = (t) => {
    if (!sw || sw <= 0.5) return t;
    const m = L.measAt(Math.min(t, total - 1)), o = t - L.mStart[m], q = Math.floor(o / DIV) * DIV, r = o - q;
    if (L.mTime[m] && L.mTime[m][1] >= 8 && L.mTime[m][0] % 3 === 0) return t; // 6/8, 9/8, 12/8
    if (r % 16 === 0 && r % 24) return t;
    return L.mStart[m] + q + (r <= 24 ? (r / 24) * sw : sw + ((r - 24) / 24) * (1 - sw)) * DIV;
  };
  const at = (t) => {
    if (t <= 0) return 0;
    if (t >= total) return c + (t - total) * (60 / bpm / DIV);
    const x = warp(t), i = Math.floor(x);
    return cum[i] + (cum[i + 1] - cum[i]) * (x - i);
  };
  return { at, total, bpmAt: (m) => { let b = sc.tempo || 90; for (let k = 1; k <= m; k++) if (M[k] && M[k].tempo) b = M[k].tempo; return b; } };
}

// ---------- loudness: per staff a curve of dynamics, hairpins and "cresc." texts ----------
export function loudness(sc, L = layout(sc)) {
  const items = scan(L);
  const byStaff = L.staves.map(() => []);
  items.forEach((x) => { if (x.e.dyn || x.e.hp || x.e.hpE || (x.e.txt && (RX.cresc.test(x.e.txt) || RX.dim.test(x.e.txt)))) byStaff[x.gi].push(x); });
  // one part on two staves (piano): dynamics written at one of them count for both
  const src = L.staves.map((st, gi) => {
    if (byStaff[gi].length) return byStaff[gi];
    return L.staves.flatMap((o, g) => (o.pi === st.pi ? byStaff[g] : []));
  });
  const curves = src.map((list) => {
    const lv = list.filter((x) => VEL[x.e.dyn] != null || x.e.dyn === 'fp').map((x) => ({ t: x.t, v: x.e.dyn === 'fp' ? VEL.p : VEL[x.e.dyn] })).sort((a, b) => a.t - b.t);
    const ramps = [];
    list.forEach((x) => {
      if (x.e.hp) {
        let t1 = x.t + x.len;
        for (let j = x.i, t = x.t; j < x.ev.length; j++) { t += evLen(x.ev[j]); t1 = t; if (x.ev[j].hpE) break; }
        ramps.push({ a: x.t, b: t1, up: x.e.hp !== 'dim' });
      } else if (x.e.txt && !x.e.dyn) {
        const up = RX.cresc.test(x.e.txt), dn = RX.dim.test(x.e.txt);
        if (up || dn) { const nx = lv.find((k) => k.t > x.t); const m = L.measAt(x.t); ramps.push({ a: x.t, b: Math.min(nx ? nx.t : Infinity, x.t + 4 * L.mLen[m]), up }); }
      }
    });
    ramps.sort((a, b) => a.a - b.a);
    let base = 0.65;
    const pts = [...lv.map((k) => ({ t: k.t, lv: k.v })), ...ramps.map((r) => ({ t: r.a, r }))].sort((a, b) => a.t - b.t || (a.r ? 1 : -1));
    const seg = [];
    pts.forEach((p) => {
      if (p.lv != null) { base = p.lv; seg.push({ t: p.t, from: base, to: base, end: p.t }); return; }
      const nx = lv.find((k) => k.t >= p.r.b - 1 && k.t <= p.r.b + DIV * 4);
      let to = base + (p.r.up ? 0.18 : -0.18);
      if (nx && (p.r.up ? nx.v > base : nx.v < base)) to = nx.v;
      to = Math.max(0.2, Math.min(1, to));
      seg.push({ t: p.t, from: base, to, end: p.r.b }); base = to;
    });
    return (t) => {
      let s = null;
      for (const x of seg) { if (x.t > t) break; s = x; }
      if (!s) return 0.65;
      return s.end <= s.t || t >= s.end ? s.to : s.from + ((s.to - s.from) * (t - s.t)) / (s.end - s.t);
    };
  });
  return (gi, t) => curves[gi](t);
}

// reproducible "random" number -1..1
const rnd = (a, b, c) => { let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263) ^ Math.imul(c + 13, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return (((h ^ (h >>> 16)) >>> 0) / 2147483648) - 1; };

// pitches and lengths (share of the note) of an ornament
function ornament(art, m, sec, fifths) {
  const up = diatonicShift(m, 1, fifths), dn = diatonicShift(m, -1, fifths);
  const q = Math.min(0.075, sec / 4);
  if (art.includes('trill-mark')) {
    let k = Math.max(3, Math.round(sec / 0.075)); if (k % 2 === 0) k--;
    return Array.from({ length: k }, (_, i) => [i % 2 ? up : m, (i * sec) / k, sec / k]);
  }
  if (art.includes('mordent')) return [[m, 0, q], [dn, q, q], [m, 2 * q, sec - 2 * q]];
  if (art.includes('inverted-mordent')) return [[m, 0, q], [up, q, q], [m, 2 * q, sec - 2 * q]];
  if (art.includes('turn')) {
    const s0 = sec > 0.45 ? sec * 0.5 : 0, r = Math.min(0.11, (sec - s0) / 4);
    const out = s0 ? [[m, 0, s0]] : [];
    [up, m, dn].forEach((p, i) => out.push([p, s0 + i * r, r]));
    out.push([m, s0 + 3 * r, sec - s0 - 3 * r]);
    return out;
  }
  return null;
}

// ---------- the performance ----------
// -> { notes: [{ t, dur, m, vel, gi, v, ei, src, meas, perc, main }], pos: [[t, tick]], events: [{ t, gi, v, i }], clicks: [{ t, accent }], total }
export function perform(sc, opt = {}) {
  const L = opt.L || layout(sc);
  const ex = { ...FULL, ...(opt.expr || {}) };
  const from0 = opt.from || 0, to0 = opt.to == null ? Infinity : opt.to;
  const order = opt.order || playOrder(sc, L.nMeas);
  const clock = timeline(sc, L, { on: ex.on, swing: ex.swing });
  const loud = ex.on ? loudness(sc, L) : () => 0.65;
  const items = scan(L).filter((x) => !opt.use || opt.use(x.gi, x.v));
  const byMeas = new Map();
  items.forEach((x) => { const m = L.measAt(x.t); (byMeas.get(m) || byMeas.set(m, []).get(m)).push(x); });
  const chordsT = scan(L).filter((x) => x.e.ch).map((x) => [x.t, x.e.ch]).sort((a, b) => a[0] - b[0]);
  const chordAt = (t) => { let c = null; for (const [ct, ch] of chordsT) { if (ct > t) break; c = ch; } return c; };
  const slur = new Map(); // which events lie under a slur (not its last note)
  allLists(L).forEach(({ ev }) => { let on = false; ev.forEach((e) => { if (e.slE) on = false; if (e.slS) on = true; if (on) slur.set(e, true); }); });
  const notes = [], pos = [], events = [], clicks = [];
  let figPrev = null; // thorough bass: the hand moves on from its last chord
  let base = 0;
  order.forEach((m, si) => {
    const from = si === 0 ? Math.max(L.mStart[m], from0) : L.mStart[m], to = Math.min(L.mStart[m] + L.mLen[m], to0);
    if (to <= from) return;
    const s0 = clock.at(from), T = (t) => base + clock.at(t) - s0;
    if (opt.metro) {
      const beat = (4 * DIV) / L.mTime[m][1], miss = m === 0 && L.pickup ? (L.mTime[0][0] * beat) - L.mLen[0] : 0;
      for (let b = Math.ceil((from - L.mStart[m] + miss) / beat) * beat - miss + L.mStart[m]; b < to; b += beat) clicks.push({ t: T(b), accent: b - L.mStart[m] + miss === 0 });
    }
    const seen = new Set();
    for (const { gi, v, ev, e, i, t, len } of byMeas.get(m) || []) {
      if (t < from || t >= to) continue;
      if (!seen.has(t)) { seen.add(t); pos.push([T(t), t]); }
      const st = L.staves[gi], sh = soundShift(sc, st.pi), perc = st.s.clef === 'perc';
      events.push({ t: T(t), gi, v, i });
      let vel = loud(gi, t);
      const art = e.art || [];
      if (ex.on) {
        if (e.dyn === 'sf' || e.dyn === 'sfz') vel = Math.max(vel + 0.22, 0.85);
        if (e.dyn === 'fp') vel = VEL.f;
        if (art.includes('accent')) vel += 0.13;
        if (art.includes('strong-accent')) vel += 0.2;
      }
      let jit = 0;
      if (ex.human) {
        const beat = (4 * DIV) / L.mTime[m][1], o = t - L.mStart[m];
        vel += ex.human * (o === 0 ? 0.03 : o % beat ? -0.02 : 0) + ex.human * 0.045 * rnd(gi * 4 + v, i, si);
        jit = ex.human * 0.009 * rnd(gi * 4 + v, i, si + 99);
      }
      vel = Math.max(0.12, Math.min(1, vel));
      const push = (mm, tt, dur, ve, main, extra) => notes.push({ t: Math.max(0, tt), dur: Math.max(0.03, dur), m: mm, vel: Math.max(0.08, Math.min(1, ve)), gi, v, ei: i, src: t, meas: m, main, ...(perc ? { perc: true } : {}), ...(extra || {}) });
      if (!e.rest && e.sl) {
        const ch = opt.chordTones && chordAt(t);
        if (ch) opt.chordTones(ch).forEach((mm) => push(mm + sh, T(t), (T(t + len) - T(t)) * 0.85, vel * 0.8, mm + sh));
      } else if (!e.rest && !e.cue && !e.gr) {
        const prev = ev[i - 1];
        // grace notes before this note
        let g = i - 1; while (g >= 0 && ev[g].gr) g--;
        const graces = ev.slice(g + 1, i);
        const back = graces.length && ev[g] ? ev[g] : prev;
        const ms = e.n.filter((n) => !(back && back.tie && !back.rest && back.n.some((p) => p.m === n.m) && t > from));
        let j = i, L2 = len;
        while (ev[j] && ev[j].tie && ev[j + 1] && !ev[j + 1].rest && !ev[j + 1].gr && t + L2 < to0) { L2 += evLen(ev[j + 1]); j++; }
        const t0 = T(t) + jit, sec = T(t + L2) - T(t);
        let lead = 0;
        if (graces.length && ms.length) {
          const long = graces[graces.length - 1].gr === 'app';
          const each = long ? Math.min(0.5, (sec * 0.5) / graces.length) : Math.min(0.08, sec / 4 / graces.length);
          graces.forEach((ge, k) => ge.n.forEach((n) => { const st0 = long ? t0 + k * each : t0 - (graces.length - k) * each; push(n.m + sh, st0, each * 1.05, vel * (long ? 0.95 : 0.8), ms[0].m + sh, { grace: true }); }));
          if (long) lead = graces.length * each;
        }
        const last = ev[j], la = last.art || [];
        const f = art.includes('staccatissimo') ? 0.3 : art.includes('staccato') ? (slur.has(e) ? 0.7 : 0.45) : art.includes('tenuto') ? 1 : la.includes('caesura') ? 0.72 : la.includes('breath-mark') ? 0.8 : slur.has(last) ? 1.01 : la.includes('fermata') ? 0.98 : 0.94;
        const arp = art.includes('arpeggiate') ? Math.min(0.045, sec / (ms.length + 1)) : 0;
        const F = normKey(L.mKey[m] + partKeyShift(sc, st.pi));
        ms.forEach((n, k) => {
          const mm = n.m + sh, w = t0 + lead + k * arp, d = (sec - lead - k * arp) * f;
          const orn = ex.on && !perc && k === ms.length - 1 ? ornament(art, n.m, sec - lead, F) : null;
          if (e.trem && !orn) { // measured tremolo in practice: eighths, 16ths, 32nds – fast ones simply as fast as it sounds good
            const step = Math.max(0.055, (T(t + 24 / 2 ** (e.trem - 1)) - T(t)) || 0.06), cnt = Math.max(2, Math.round((sec - lead) / step)), each = (sec - lead) / cnt;
            for (let q = 0; q < cnt; q++) push(mm, w + q * each, each * 0.95, vel * (q ? 0.86 : 1), mm);
            return;
          }
          if (orn) { orn.forEach(([p, dt, dd], q) => push(p + sh, w + dt, dd * 0.98, vel * (q ? 0.88 : 1), mm)); return; }
          push(mm, w, d, vel, mm);
          const nx = ev[j + 1];
          if (k === 0 && last.gl && nx && !nx.rest && nx.n.length) {
            const b = nx.n[0].m + sh, steps = Math.abs(b - mm) - 1, le = evLen(last), span = (T(t + L2) - T(t + L2 - le)) * 0.55, g0 = t0 + sec - span;
            for (let s = 1; s <= steps; s++) push(mm + Math.sign(b - mm) * s, g0 + (span * (s - 1)) / Math.max(1, steps), Math.max(0.05, span / Math.max(1, steps)), vel * 0.6, mm);
          }
        });
      }
      if (e.fb && !e.rest && opt.playChords && opt.figured) {
        const cols = opt.figured(e.fb, Math.min(...e.n.map((n) => n.m)), L.mKey[m] || 0, figPrev) || [];
        if (cols.length) figPrev = cols[cols.length - 1];
        cols.forEach((c, q) => { const a = t + (len * q) / cols.length, z = t + (len * (q + 1)) / cols.length; c.forEach((mm) => push(mm + sh, T(a), (T(Math.min(z, to)) - T(a)) * 0.95, 0.32, mm + sh, { chord: true })); });
      }
      if (e.ch && opt.playChords && opt.chordTones) {
        let l2 = len, j = i + 1; const ml = L.mLen[m];
        while (ev[j] && !ev[j].ch && l2 < ml) { l2 += evLen(ev[j]); j++; }
        opt.chordTones(e.ch).forEach((mm) => push(mm + sh, T(t), (T(t + Math.min(l2, ml)) - T(t)) * 0.95, 0.32, mm + sh, { chord: true }));
      }
    }
    base += clock.at(to) - s0;
  });
  notes.sort((a, b) => a.t - b.t);
  return { notes, pos, events, clicks, total: base, L };
}

// ---------- for the practice player: the same expression, looked up by measure, position, staff and pitch ----------
export function expressionOf(xml, expr) {
  const sc = fromMusicXML(xml);
  const L = layout(sc);
  // staves in the file include tablature staves, the model does not
  const ids = [];
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  let gi = 0, id = 0;
  doc.querySelectorAll('score-partwise > part').forEach((part) => {
    const n = Math.max(1, ...[...part.querySelectorAll('attributes > staves')].map((x) => +x.textContent || 1));
    const tab = new Set([...part.querySelectorAll('attributes > clef')].filter((c) => (c.querySelector('sign') || {}).textContent === 'TAB').map((c) => +(c.getAttribute('number') || 1)));
    for (let k = 1; k <= n; k++) ids[id++] = tab.has(k) ? -1 : gi++;
  });
  const p = perform(sc, { L, expr, order: Array.from({ length: L.nMeas }, (_, i) => i) });
  const start = new Map(p.events.map((e) => [`${e.gi}:${e.v}:${e.i}`, e.t]));
  const map = new Map();
  p.notes.forEach((n) => {
    const key = `${n.meas}:${n.src - L.mStart[n.meas]}:${n.gi}:${n.main}`;
    const a = map.get(key) || map.set(key, []).get(key);
    if (a.length && (a[0].v !== n.v || n.chord)) return; // two voices on the same note: once
    a.push({ dt: n.t - start.get(`${n.gi}:${n.v}:${n.ei}`), dur: n.dur, m: n.m, vel: n.vel, v: n.v, gi: n.gi });
  });
  const clock = timeline(sc, L, { on: expr.on, swing: expr.swing, relative: true });
  return {
    sc, L, nMeas: L.nMeas,
    notes: (staff, meas, off, midi) => map.get(`${meas}:${Math.round(off * 4 * DIV)}:${ids[staff]}:${midi}`) || null,
    // stretched length (in whole notes) of a stretch inside a measure
    span: (meas, a, b) => { if (meas >= L.nMeas) return b - a; const s = L.mStart[meas]; return (clock.at(s + b * 4 * DIV) - clock.at(s + a * 4 * DIV)) / 4; },
  };
}
