// Expressive performance of a score: dynamics, hairpins, rit./accel., fermatas, ornaments, grace notes,
// articulation, swing and slight human irregularity. One source for the notation editor, the practice
// player and the audio export – so a piece sounds the same everywhere.
import { xmlDoc } from './xmldoc.js';
import { GROUPS, techWords } from './spielart.js';
import { DIV, VKEY, evLen, layout, playOrder, soundShift, partKeyShift, normKey, diatonicShift, fromMusicXML } from './editor.js';

// how loud a level sounds against mf, in dB: from p to f about as much as on a real instrument, but still audible on a phone
const DB = [[0, -22], [0.22, -15], [0.32, -11.5], [0.43, -7.5], [0.55, -3.5], [0.65, 0], [0.8, 3], [0.92, 6.4], [1, 8]];
const dbOf = (v) => { let i = 1; while (i < DB.length - 1 && DB[i][0] < v) i++; const [a, x] = DB[i - 1], [b, y] = DB[i]; return x + ((y - x) * (Math.min(1, Math.max(0, v)) - a)) / (b - a); };
const lvOf = (d) => { let i = 1; while (i < DB.length - 1 && DB[i][1] < d) i++; const [a, x] = DB[i - 1], [b, y] = DB[i]; return Math.max(0.05, Math.min(1, a + ((b - a) * (d - x)) / (y - x))); };
// louder or softer by d dB, the same step for the ear at every level. Near the top it gives way, so f and ff stay apart
const lift = (v, d) => { if (!d) return v; const x = dbOf(v), room = 8 - x; return lvOf(d > 0 ? x + (room > 0.01 ? room * (1 - Math.exp(-d / room)) : 0) : x + d); };
const amp = (v) => 0.15 + 0.95 * Math.pow(v, 1.6); // the curve of the sound engine (touch of the keys)
// what the sound engine needs for a note of the performance: touch, loudness, swelling. base = volume of the voice
export function voiced(q, base = 0.65, rate = 1) {
  const v = Math.max(0.05, Math.min(1, (base * q.vel) / 0.65)), db = dbOf(q.vel);
  const x = { g: (Math.pow(10, db / 20) * amp(base)) / amp(v) };
  if (q.env) x.env = q.env.map(([t, ve]) => [t / rate, Math.pow(10, (dbOf(ve) - db) / 20)]);
  if (q.leg) x.leg = true;
  return [v, x];
}
// the same for drums, which know only one loudness
// in a chord of drums a roll belongs to the skins, hi-hat and bass drum go on in time
const rolls = (m) => ![42, 44, 46, 36, 35].includes(m);
export const drumVel = (q, base = 0.65) => Math.min(1.15, base * Math.pow(10, dbOf(q.vel) / 20));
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
const WORD_DYN = /(^|[\s(])(ppp|pp|p|mp|mf|f|ff|fff)(?=$|[\s.,)])/;
const allLists = (L) => L.staves.flatMap(({ s }, gi) => VKEY.map((k, v) => ({ gi, v, ev: s[k] || [] })).filter((x) => x.ev.length));

// all events of the score with their start tick
function scan(L) {
  const out = [];
  allLists(L).forEach(({ gi, v, ev }) => { let t = 0; ev.forEach((e, i) => { const len = evLen(e); out.push({ gi, v, ev, e, i, t, len }); t += len; }); });
  return out;
}

// ---------- time: score tick -> seconds (straight through the piece, no repeats) ----------
export function timeline(sc, L = layout(sc), { on = true, swing = null, relative = false, rub = 0 } = {}) {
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
    // the same word in several voices, not always on the same beat: one instruction
    const seenAt = {}, use = marks.filter((k) => { if (!/^(rit|accel|meno|piu)$/.test(k.kind)) return true; const p = seenAt[k.kind], m = L.measAt(k.t); if (p != null && k.t - p < L.mLen[m]) return false; seenAt[k.kind] = k.t; return true; });
    // rit. and accel. are for a moment: the old tempo comes back, also without an "a tempo". What follows close by goes on
    // from there, but never slower and slower through the whole piece
    let base = 1, now = 1, until = -1; const lim = (x) => Math.max(0.5, Math.min(1.7, x));
    use.forEach((k, i) => {
      if (k.kind === 'atempo') { base = now = 1; until = -1; speed.fill(1, k.t); return; }
      if (k.kind === 'meno' || k.kind === 'piu') { base = lim(base * (k.kind === 'meno' ? 0.85 : 1.15)); now = base; until = -1; speed.fill(base, k.t); return; }
      const next = use[i + 1], stop = next ? next.t : total, from = k.t <= until ? now : base;
      const m = L.measAt(k.t);
      let end = Math.min(stop, k.t + 2 * L.mLen[m]);
      // up to the next barline
      const me = L.measAt(Math.max(k.t, end - 1)); end = Math.min(stop, L.mStart[me] + L.mLen[me]);
      const target = lim(from * (k.kind === 'rit' ? 1 - (end >= total ? 0.36 : 0.27) * k.k : 1 + 0.25 * k.k));
      for (let t = k.t; t < end; t++) { const x = (t - k.t) / Math.max(1, end - k.t); speed[t] = from + (target - from) * Math.pow(x, k.kind === 'rit' ? 1.3 : 1); }
      const near = next && stop - end <= (next.kind === k.kind ? 0 : 2 * L.mLen[me]); // it stays there up to an "a tempo" or another change close by
      if (near) { speed.fill(target, end, stop); speed.fill(base, stop); now = target; until = stop; } else { speed.fill(base, end); until = -1; }
    });
    items.forEach(({ e, t, len, gi }) => {
      const a = e.art || [];
      if (a.includes('fermata') && len) { const k = 1 + Math.min(0.9, 110 / len); for (let x = t; x < t + len; x++) hold[x] = Math.max(hold[x], k); }
      if (a.includes('caesura')) extra.set(t + len, DIV * 0.8);
      void gi;
    });
  }
  if (rub) { // breathing tempo: a phrase moves on in the middle and gives way at its end; the piece comes to rest
    const lead = leadOf(L);
    for (const p of lead ? phrases(L, lead) : []) {
      const beat = (4 * DIV) / (L.mTime[L.measAt(p.t0)] || [4, 4])[1], len = p.t1 - p.t0; if (len < beat * 3) continue;
      for (let t = p.t0; t < p.t1 && t < total; t++) { const x = (t - p.t0) / len, z = p.close ? Math.max(0, 1 - (p.t1 - t) / beat) : 0; speed[t] *= 1 + rub * (0.045 * Math.sin(Math.PI * x) - 0.027 - 0.07 * z); }
    }
    // the first beat of a bar is given a little more time, and no two bars are exactly alike
    for (let m = 0; m < n; m++) {
      const beat = (4 * DIV) / L.mTime[m][1], one = Math.min(L.mLen[m], beat), free = 1 + rub * 0.022 * rnd(m, 5, 3), rest = L.mLen[m] - one; if (rest < one) continue;
      for (let o = 0; o < L.mLen[m]; o++) speed[L.mStart[m] + o] *= free * (o < one ? 1 - rub * 0.05 : 1 + (rub * 0.05 * one) / rest);
    }
    const last = n - 1, a = n > 5 ? L.mStart[last - 1] + L.mLen[last - 1] / 2 : total; let own = false; // unless the end already has its own instructions
    for (let t = Math.floor(a); t < total; t++) if (hold[t] > 1 || Math.abs(speed[t] - 1) > 0.12) own = true;
    if (!own) for (let t = Math.floor(a); t < total; t++) speed[t] *= 1 - rub * 0.2 * ((t - a) / (total - a));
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
  items.forEach((x) => { if (x.e.dyn || x.e.hp || x.e.hpE || (x.e.txt && (WORD_DYN.test(x.e.txt) || RX.cresc.test(x.e.txt) || RX.dim.test(x.e.txt)))) byStaff[x.gi].push(x); });
  // one part on two staves (piano): dynamics written at one of them count for both
  const src = L.staves.map((st, gi) => {
    if (byStaff[gi].length) return byStaff[gi];
    const own = L.staves.flatMap((o, g) => (o.pi === st.pi ? byStaff[g] : [])); if (own.length) return own;
    // nothing written in this part (dynamics often stand only above the choir): it goes along with the nearest one
    let best = []; L.staves.forEach((o, g) => { if (byStaff[g].length && (!best.length || Math.abs(g - gi) < Math.abs(best.g - gi))) { best = byStaff[g].slice(); best.g = g; } });
    return best;
  });
  const curves = src.map((list) => {
    const lv = [];
    [...list].sort((a, b) => a.t - b.t).forEach((x) => {
      const w = !VEL[x.e.dyn] && x.e.dyn !== 'fp' && x.e.txt && WORD_DYN.exec(x.e.txt), was = lv.length ? lv[lv.length - 1].v : 0.65; // "sempre pp", "più f", "p dolce"
      if (w) lv.push({ t: x.t, v: /pi[uù]/i.test(x.e.txt) ? Math.max(0.25, Math.min(1, was + (w[2][0] === 'f' ? 0.1 : -0.1))) : /meno/i.test(x.e.txt) ? Math.max(0.25, Math.min(1, was + (w[2][0] === 'f' ? -0.1 : 0.1))) : /poco/i.test(x.e.txt) && w[2] === 'f' ? 0.74 : VEL[w[2]] });
      else if (VEL[x.e.dyn] != null || x.e.dyn === 'fp') lv.push({ t: x.t, v: x.e.dyn === 'fp' ? VEL.p : VEL[x.e.dyn] });
    });
    const ramps = [];
    list.forEach((x) => {
      if (x.e.hp) {
        // its end may stand in another voice of the staff; without one it lasts two bars at most
        let t1 = x.t + x.len, end = false;
        for (let j = x.i, t = x.t; j < x.ev.length && !end; j++) { if (j > x.i && x.ev[j].hp) break; t += evLen(x.ev[j]); end = !!x.ev[j].hpE; if (end) t1 = t; }
        if (!end) { const z = list.filter((q) => q.gi === x.gi && q.v !== x.v && q.e.hpE && q.t + q.len > x.t).sort((a, b) => a.t - b.t)[0], nx = list.filter((q) => q.t > x.t && (q.e.hp || VEL[q.e.dyn])).sort((a, b) => a.t - b.t)[0]; t1 = Math.min(z ? z.t + z.len : x.t + 2 * L.mLen[L.measAt(x.t)], nx ? nx.t : Infinity); }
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
      let to = base + (p.r.up ? 0.25 : -0.22);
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

// ---------- phrases: where a voice breathes, and how a phrase is shaped ----------
// the voice that leads: the one with words, otherwise the top one that has enough notes
function leadOf(L) {
  const A = allLists(L).filter((x) => L.staves[x.gi].s.clef !== 'perc').map((x) => ({ ...x, k: x.ev.filter((e) => !e.rest && !e.gr).length, w: x.ev.filter((e) => e.lyr).length }));
  const most = Math.max(0, ...A.map((x) => x.k)); return A.find((x) => x.w > x.k * 0.4 && x.k > most * 0.3) || A.find((x) => x.k > most * 0.4) || null;
}
function phrases(L, { gi, ev }) {
  const out = []; let cur = null, t = 0, open = false, tied = false; const top = (e) => Math.max(...e.n.map((n) => n.m));
  const close = (end, real) => { if (cur && cur.k.length) { cur.t1 = end; cur.close = real; out.push(cur); } cur = null; };
  ev.forEach((e, i) => {
    const len = evLen(e); if (e.gr) return;
    if (e.rest) { if (len >= DIV / 2) close(t, true); t += len; return; }
    if (e.slE) open = false; if (e.slS) open = true;
    const m = L.measAt(t), bar = L.mLen[m], beat = (4 * DIV) / L.mTime[m][1];
    // a long stretch without any sign: a new phrase at the beginning of a bar, best after a long note
    if (cur && !tied && !open && t === L.mStart[m] && t - cur.t0 >= bar * 2 - 1) { const p = cur.k[cur.k.length - 1], n = t - cur.t0; if (n >= bar * 4 - 1 || (p && p.len >= beat * 2)) close(t, p && p.len >= beat * 2); }
    if (!cur) cur = { gi, t0: t, k: [] };
    cur.k.push({ e, i, t, len, m: top(e) }); t += len; tied = !!e.tie;
    const a = e.art || [], w = !e.tie && /[.,;:!?]["“”»«)]?$/.test(e.lyr || '');
    if (a.includes('breath-mark') || a.includes('caesura') || a.includes('fermata') || (w && len >= beat)) close(t, true);
  });
  close(t, true); return out;
}
// how much louder or softer (dB) each note is than written: towards the highest note of the phrase and away from it again,
// the top of every figure stands out, leaps and syncopations are leaned on, slurs start with weight and end lightly
function shaping(L) {
  const S = new Map(), lim = (x, a) => Math.max(-a, Math.min(a, x));
  allLists(L).forEach((x) => {
    if (L.staves[x.gi].s.clef === 'perc') return;
    for (const p of phrases(L, x)) {
      const K = p.k, len = Math.max(1, p.t1 - p.t0), hi = Math.max(...K.map((q) => q.m)), mid = K.reduce((a, q) => a + q.m, 0) / K.length;
      const c = K.filter((q) => q.m === hi).map((q) => (q.t - p.t0) / len), pk = Math.min(0.8, Math.max(0.3, c.sort((a, b) => Math.abs(a - 0.6) - Math.abs(b - 0.6))[0]));
      K.forEach((q, i) => {
        const m = L.measAt(q.t), beat = (4 * DIV) / L.mTime[m][1], o = q.t - L.mStart[m], a = K[i - 1], b = K[i + 1], last = i === K.length - 1;
        const x0 = (q.t - p.t0) / len, arc = x0 < pk ? x0 / pk : 1 - (x0 - pk) / (1 - pk);
        let d = 0;
        if (K.length > 2) d += 4.6 * (0.6 * Math.sin((arc * Math.PI) / 2) - 0.28) + 1.2 * lim((q.m - mid) / 7, 1);
        // the figure: the notes within two beats around
        let n = 0, sum = 0; for (let j = i; j >= 0 && q.t - K[j].t <= 2 * beat; j--) { n++; sum += K[j].m; } for (let j = i + 1; j < K.length && K[j].t - q.t <= 2 * beat; j++) { n++; sum += K[j].m; }
        if (n > 2) d += 1.4 * lim((q.m - sum / n) / 4, 1);
        if (a && b && q.m > a.m && q.m >= b.m && q.m - Math.min(a.m, b.m) >= 3) d += 1.1; // its top
        else if (a && q.m - a.m >= 5) d += 0.8; // a leap up
        if (o % beat && q.len > beat / 2 && o % beat + q.len > beat && (!a || a.len < q.len)) d += 2.6; // syncopation
        else if (a && b && q.len >= 2 * Math.max(a.len, b.len)) d += 0.7; // a long note among short ones
        if (last && K.length > 2) d -= 1.4;
        if (q.e.slS) d += 0.8; if (q.e.slE && !q.e.slS) d -= 1.2;
        S.set(q.e, { d: lim(d, 6), end: last && p.close });
      });
    }
  });
  return S;
}
// weight of the beats (dB): 4/4 strong - light - half strong - light, 3/4 strong - light - light, 6/8 in two.
// how: 'auto' by the metre, '24' backbeat (pop, jazz), 'one' only the first beat, 'none'
export const BEATS = [['auto', 'Nach Taktart (1 und 3, im 3/4 die 1)'], ['24', 'Auf 2 und 4 (Pop, Jazz)'], ['one', 'Nur auf der 1'], ['none', 'Keine']];
function stress([num, den], o, len, how = 'auto') {
  if (how === 'none') return 0;
  const beat = (4 * DIV) / den, big = den >= 8 && num % 3 === 0 && num > 3 ? 3 * beat : beat, n = Math.round(len / big), k = o / big;
  const back = how === '24' && n % 2 === 0 && n >= 2;
  if (o % big) return o % beat ? -3.4 : big > beat ? -2.8 : o % (beat / 2) ? -3.6 : -3.2;
  if (back) return k % 2 ? 3.6 : k ? -1.6 : -0.6;
  if (o === 0) return 4.4;
  if (how === 'one') return -1.8;
  return n % 2 === 0 && n > 2 && k * 2 === n ? 2.2 : n === 2 ? 0.4 : k === n - 1 ? -1.8 : -2.2;
}
// the plan of the whole piece (dB per tick): high, full and lively phrases are louder, a repeated one is an echo,
// it builds up towards a louder phrase. Written dynamics come first: near them the plan steps back.
function planOf(L, items) {
  const n = L.nMeas, total = n ? L.mStart[n - 1] + L.mLen[n - 1] : 0, out = new Float32Array(total + 1), lead = leadOf(L), P = lead ? phrases(L, lead) : [];
  if (P.length < 2) return out;
  const snd = items.filter((x) => !x.e.rest && !x.e.gr).sort((a, b) => a.t - b.t);
  const f = P.map((p) => {
    let w = 0, hi = 0, k = 0, vo = 0; p.k.forEach((q) => { w += q.len; hi += q.len * q.m; });
    for (const x of snd) { if (x.t >= p.t1) break; if (x.t + x.len <= p.t0) continue; if (x.t >= p.t0) k++; vo += Math.min(p.t1, x.t + x.len) - Math.max(p.t0, x.t); }
    const len = p.t1 - p.t0; return [hi / w, Math.max(...p.k.map((q) => q.m)), k / len, vo / len];
  });
  const Z = f[0].map((_, c) => { const a = f.map((x) => x[c]), m = a.reduce((x, y) => x + y, 0) / a.length, sd = Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length), lo = [1.2, 1.2, 0.004, 0.3][c]; return a.map((x) => Math.max(-1.6, Math.min(1.6, (x - m) / Math.max(sd, lo)))); });
  const E = P.map((_, i) => 0.4 * Z[0][i] + 0.35 * Z[1][i] + 0.25 * Z[2][i] + 0.35 * Z[3][i]);
  const sig = P.map((p) => p.k.map((q) => `${q.m}:${q.len}`).join());
  P.forEach((p, i) => { if (i && sig[i] === sig[i - 1]) E[i] = E[i - 1] - 1.1; });
  const z = P.length - 1, end = P[z].k[P[z].k.length - 1]; if (z > 2 && end.m <= f[z][0]) E[z] -= 0.4; // comes to rest
  const mean = E.reduce((a, b) => a + b, 0) / E.length, top = Math.max(0.9, ...E.map((x) => Math.abs(x - mean))), G = Math.min(1, P.length / 4) * 4.6;
  const V = E.map((x) => (G * (x - mean)) / top);
  P.forEach((p, i) => {
    const nx = V[i + 1], to = P[i + 1] ? P[i + 1].t0 : total;
    for (let t = i ? p.t0 : 0; t < to; t++) { const x = (t - p.t0) / Math.max(1, to - p.t0); out[t] = V[i] + (nx > V[i] && x > 0.5 ? (nx - V[i]) * (x - 0.5) : 0); }
  });
  const S = new Float32Array(total + 1), h = DIV; let sum = 0; // no steps between phrases
  for (let t = -h; t <= total; t++) { if (t + h <= total) sum += out[Math.min(total - 1, t + h)]; if (t - h - 1 >= 0) sum -= out[Math.min(total - 1, t - h - 1)]; if (t >= 0) S[t] = sum / (Math.min(total, t + h) - Math.max(0, t - h) + 1); }
  const marks = items.filter((x) => x.e.dyn || x.e.hp || x.e.hpE || (x.e.txt && (WORD_DYN.test(x.e.txt) || RX.cresc.test(x.e.txt) || RX.dim.test(x.e.txt)))).map((x) => x.t).sort((a, b) => a - b);
  if (marks.length) { let q = -1; for (let t = 0; t <= total; t++) { while (marks[q + 1] <= t) q++; if (q >= 0) S[t] *= 0.3 + 0.4 * Math.min(1, Math.max(0, (t - marks[q]) / (4 * DIV) - 6) / 10); } }
  return S;
}

// reproducible "random" number -1..1
// How much every note is leaned on, in dB: the metre is only the ground. Who plays by heart leans on what matters – where
// many voices begin together, on long notes, on a suspension, on the sung stress of a word – and passes over the rest.
// Every second bar is lighter, runs carry on without a bump on every beat, and what leads to the next one grows.
const LIGHT = new Set('der die das und ist ein eine einen einem den dem des im in an am zu zum zur von vom mit auf für so wie es er sie wir ihr ich du nur the a an and of to is in on for with my thy his her our et in de la le les il lo e di un una'.split(' '));
export function leaning(L, how = 'auto') {
  const S = new Map(), firm = how !== 'auto', at = new Map(), lists = allLists(L).filter((x) => L.staves[x.gi].s.clef !== 'perc'); let voices = 0;
  for (const x of lists) { let t = 0, any = false; for (const e of x.ev) { const len = evLen(e); if (!e.rest && !e.gr && !e.cue) { any = true; (at.get(t) || at.set(t, []).get(t)).push({ e, gi: x.gi }); } t += len; } if (any) voices++; }
  // what sounds when: for suspensions and changes of harmony
  const T = [...at.keys()].sort((a, b) => a - b), snd = [];
  for (const x of lists) { let t = 0; for (const e of x.ev) { const len = evLen(e); if (!e.rest && !e.gr) snd.push([t, t + len, e]); t += len; } } snd.sort((a, b) => a[0] - b[0]);
  const chord = new Map(); { let live = [], q = 0; for (const t of T) { while (q < snd.length && snd[q][0] <= t) live.push(snd[q++]); live = live.filter((z) => z[1] > t); chord.set(t, [...new Set(live.flatMap((z) => z[2].n.map((n) => n.m)))].sort((a, b) => a - b)); } }
  // pairs of bars: counted from where the phrases begin
  const vote = [0, 0]; for (const x of lists.slice(0, 1)) for (const p of phrases(L, x)) { const m = L.measAt(p.t0), o = p.t0 - L.mStart[m]; vote[(m + (o > L.mLen[m] / 2 ? 1 : 0)) % 2]++; } const odd = vote[1] > vote[0] ? 1 : 0;
  for (const x of lists) {
    let t = 0, prev = null, word = false; const ev = x.ev;
    ev.forEach((e, i) => {
      const len = evLen(e), t0 = t; t += len; if (e.gr) return; if (e.rest || !e.n.length) { prev = null; return; }
      const m = L.measAt(t0), full = (4 * DIV * L.mTime[m][0]) / L.mTime[m][1], beat = (4 * DIV) / L.mTime[m][1], o = t0 - L.mStart[m] + (m === 0 && L.pickup ? full - L.mLen[0] : 0), b = stress(L.mTime[m], o, full, how);
      let d = b; const nx = ev.slice(i + 1).find((q) => !q.gr), top = Math.max(...e.n.map((n) => n.m)), C = chord.get(t0) || [], share = (at.get(t0) || []).length / Math.max(1, voices);
      if (!firm) {
        if (b > 0) {
          d *= 0.62 + 0.22 * Math.min(1, len / (beat * 1.5)) + (voices > 1 ? 0.26 * share : 0.16);
          if (o === 0) d += (m - odd) % 2 ? -1.1 : 0.4; // light bar, heavy bar
          if (prev && len <= beat / 2 && prev.len <= beat / 2) d *= 0.72; // inside a run
        } else {
          const step = prev && Math.abs(prev.top - top) <= 2, flow = prev && prev.len <= beat && len <= beat;
          d *= step && flow ? 0.58 : 0.8; if (len > beat) d *= 0.6;
          const left = full - o; if (o && left <= beat + 1 && nx && !nx.rest) d += 0.9 * (1 - (left - len) / (beat * 2)); // leads over the bar line
        }
        if (prev && prev.top === top && len <= beat && b <= 0) d -= 0.5; // the same note again
      }
      // a suspension is leaned on, its resolution is let go
      const down = nx && !nx.rest && nx.n && nx.n.length ? top - Math.max(...nx.n.map((n) => n.m)) : 0, harsh = (n, l) => l.some((q) => { const k = Math.abs(n - q) % 12; return q !== n && (k === 1 || k === 11 || k === 2 || k === 10); });
      if (o % beat === 0 && (down === 1 || down === 2) && C.length > 2 && harsh(top, C)) { const z = chord.get(t0 + len) || []; if (z.length > 2 && !harsh(top - down, z)) { d += 1.6; S.set(nx, -1.5); } }
      // sung: the stress of the word (its first syllable), light endings and small words
      if (e.lyr) { const w = e.lyr.replace(/^\d+\.\s*/, ''), hy = /-$/.test(w), c = w.toLowerCase().replace(/[^\p{L}]/gu, ''), pre = /^(ge|be|ver|er|ent|zer|emp|miss|re|de|con|pro)$/.test(c); if (!word && hy) d += pre ? -0.5 : 1.1; else if (word && /^[^aeiouyäöü]*e[nrlms]?t?$/.test(c)) d -= 1; else if (!word && !hy) d += LIGHT.has(c) ? -0.8 : 0.5; word = hy; } else if (!(prev && (prev.e.slS || prev.e.tie))) word = false;
      S.set(e, Math.max(-5, Math.min(6, d + (S.get(e) || 0)))); prev = { top, len, e };
    });
  }
  return S;
}
// a slow wandering instead of dice for every note: nobody is louder and softer at random from one note to the next
const drift = (g, x, c) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return rnd(g, i, c) * (1 - u) + rnd(g, i + 1, c) * u; };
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

// words that change the way of playing until the next one: staccato, legato, marcato, sostenuto …; a plain "ten." means one note
function mannerOf(L) {
  const by = L.staves.map(() => []), one = L.staves.map(() => []);
  scan(L).forEach(({ gi, t, e }) => { if (!e.txt) return; const s = e.txt, k = /non legato|\bord(\.|inario)|\bnormal/i.test(s) ? '' : /\bportato|\bmezzo.?stacc/i.test(s) ? 'port' : /\bstacc(\.|ato)?/i.test(s) ? 'stacc' : /\blegato|\bcantabile/i.test(s) ? 'legato' : /\bmarc(\.|ato|$|\s)/i.test(s) ? 'marc' : /\bsost(\.|enuto)|\b(sempre|simile) ten(\.|uto)?/i.test(s) ? 'ten' : /\bten(\.|uto)?(?=$|[\s,)])/i.test(s) ? 'ten1' : null;
    if (k != null) L.staves.forEach((o, g) => { if (o.pi === L.staves[gi].pi && (k !== 'ten1' || g === gi)) (k === 'ten1' ? one : by)[g].push([t, k]); }); });
  by.forEach((a) => a.sort((x, y) => x[0] - y[0]));
  return (gi, t) => { if (one[gi].some(([a]) => a === t)) return 'ten'; let k = ''; for (const [a, b] of by[gi]) { if (a > t) break; k = b; } return k; };
}
// "pizz." … "arco", "con sord." … "senza sord.", "trem.", "gestopft", "sul pont." … (js/spielart.js): for all staves of the instrument
function techOf(L) {
  const by = L.staves.map(() => Object.fromEntries(GROUPS.map((g) => [g, []]))), last = (l, t) => { let k = ''; for (const [a, b] of l) { if (a > t) break; k = b; } return k; };
  scan(L).forEach(({ gi, t, e }) => { const w = e.txt && techWords(e.txt); if (w) L.staves.forEach((o, g) => { if (o.pi === L.staves[gi].pi) for (const k of Object.keys(w)) by[g][k].push([t, w[k]]); }); });
  by.forEach((o) => GROUPS.forEach((g) => o[g].sort((a, b) => a[0] - b[0]))); return (gi, t) => GROUPS.map((g) => last(by[gi][g], t)).filter(Boolean).join(' ');
}
// pedal: until when a note that ends at t1 goes on sounding
function pedalOf(L) {
  const by = new Map();
  scan(L).filter((x) => x.e.ped || x.e.pedE).sort((a, b) => a.t - b.t).forEach((x) => {
    const pi = L.staves[x.gi].pi, A = by.get(pi) || by.set(pi, []).get(pi), o = A[A.length - 1];
    if (x.e.ped) { if (o && o[1] === Infinity) o[1] = x.t; A.push([x.t, Infinity]); }
    if (x.e.pedE && A.length && A[A.length - 1][1] === Infinity) A[A.length - 1][1] = x.t + x.len;
  });
  by.forEach((A) => A.forEach((p) => { if (p[1] === Infinity) p[1] = p[0] + L.mLen[L.measAt(p[0])]; }));
  return (pi, t0, t1) => { const p = (by.get(pi) || []).find(([a, b]) => t1 > a && t1 < b && t0 >= a - 1); return p ? p[1] : 0; };
}

// ---------- the performance ----------
// -> { notes: [{ t, dur, m, vel, gi, v, ei, src, meas, perc, main }], pos: [[t, tick]], events: [{ t, gi, v, i }], clicks: [{ t, accent }], total }
export function perform(sc, opt = {}) {
  const L = opt.L || layout(sc);
  const ex = { ...FULL, ...(opt.expr || {}) };
  const from0 = opt.from || 0, to0 = opt.to == null ? Infinity : opt.to;
  const order = opt.order || playOrder(sc, L.nMeas);
  // with a click, or when somebody plays along, the beat stays even
  const clock = timeline(sc, L, { on: ex.on, swing: ex.swing, rub: opt.metro || ex.steady ? 0 : ex.human || 0 });
  const feel = ex.human ? shaping(L) : new Map(), lean = ex.human ? leaning(L, ex.beat) : new Map(), H = Math.min(1.3, (ex.human || 0) * 1.5), manner = ex.on ? mannerOf(L) : () => '', pedal = ex.on ? pedalOf(L) : () => 0, techAt = techOf(L);
  const loud0 = ex.on ? loudness(sc, L) : () => 0.65, plan = H ? planOf(L, scan(L)) : null, loud = plan ? (gi, t) => lift(loud0(gi, t), H * plan[Math.max(0, Math.min(plan.length - 1, Math.round(t)))]) : loud0;
  const items = scan(L).filter((x) => !opt.use || opt.use(x.gi, x.v));
  const byMeas = new Map();
  items.forEach((x) => { const m = L.measAt(x.t); (byMeas.get(m) || byMeas.set(m, []).get(m)).push(x); });
  const chordsT = scan(L).filter((x) => x.e.ch).map((x) => [x.t, x.e.ch]).sort((a, b) => a[0] - b[0]);
  const chordAt = (t) => { let c = null; for (const [ct, ch] of chordsT) { if (ct > t) break; c = ch; } return c; };
  const slur = new Map(); // which events lie under a slur (not its last note)
  allLists(L).forEach(({ ev }) => { let on = false; ev.forEach((e) => { if (e.slE) on = false; if (e.slS) on = true; if (on) slur.set(e, true); }); });
  const notes = [], pos = [], events = [], clicks = [];
  // a held note follows a hairpin: [[seconds, level], ...] – used by sounds that can swell
  const swell = (gi, t, ln, v0, sec, e, T, nx) => {
    if (e.dyn === 'fp') return { env: [[0, v0], [0.12, v0], [0.4, VEL.p]] };
    if ((e.dyn === 'sf' || e.dyn === 'sfz') && sec > 0.5) return { env: [[0, v0], [0.1, v0], [0.45, Math.max(0.2, loud(gi, t + 1))]] };
    if (sec < 0.45) return {};
    const a = loud(gi, t), k = Math.max(2, Math.min(12, Math.round(ln / (DIV / 2)))), P = []; let lo = 0, hi = 0; const go = H && feel.get(e) && feel.get(nx) ? H * 0.03 * Math.max(-1.5, Math.min(1.5, (feel.get(nx).d - feel.get(e).d) / 2)) : 0; // a held note leads on to the next one
    for (let q = 0; q <= k; q++) { const x = q / k, d = loud(gi, Math.min(t + ln - 1, t + ln * x)) - a + (H && sec > 0.9 ? H * 0.05 * (Math.sin(Math.PI * Math.min(1, x * 1.15)) - 0.5 * x) : 0) + go * x; lo = Math.min(lo, d); hi = Math.max(hi, d); P.push([T(t + ln * x) - T(t), Math.max(0.12, Math.min(1, v0 + d))]); }
    return hi - lo > 0.02 ? { env: P } : {};
  };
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
    const seen = new Set(), joined = si > 0 && order[si - 1] === m - 1; let z = si; while (order[z + 1] === order[z] + 1) z++;
    const runEnd = Math.min(to0, L.mStart[order[z]] + L.mLen[order[z]]); // ties hold up to the next jump
    for (const { gi, v, ev, e, i, t, len } of byMeas.get(m) || []) {
      if (t < from || t >= to) continue;
      if (!seen.has(t)) { seen.add(t); pos.push([T(t), t, si]); }
      const st = L.staves[gi], sh = soundShift(sc, st.pi), perc = st.s.clef === 'perc';
      events.push({ t: T(t), gi, v, i });
      let vel = loud(gi, t);
      const art = e.art || [], how = ex.on ? manner(gi, t) : '';
      if (ex.on) {
        if (e.dyn === 'sf' || e.dyn === 'sfz') vel = Math.max(vel + 0.22, 0.85);
        if (e.dyn === 'fp') vel = VEL.f;
        if (art.includes('accent')) vel += 0.13;
        if (art.includes('strong-accent')) vel += 0.2;
        else if (how === 'marc' && !art.includes('accent')) vel += 0.08;
        if (!art.includes('accent') && !art.includes('strong-accent') && (art.includes('tenuto') || how === 'ten')) vel += 0.05; // leaned on, softer than an accent
      }
      let jit = 0, weak = false;
      if (ex.human) {
        const o = t - L.mStart[m] + (m === 0 && L.pickup ? (4 * DIV * L.mTime[0][0]) / L.mTime[0][1] - L.mLen[0] : 0), sh0 = feel.get(e), one = (4 * DIV) / L.mTime[m][1], bt = stress(L.mTime[m], o, one * L.mTime[m][0], ex.beat), st0 = lean.get(e) ?? bt; weak = bt < 0;
        vel = lift(vel, H * (st0 + (sh0 ? sh0.d : 0) + 0.35 * rnd(gi * 4 + v, i, si) + 0.8 * drift(gi * 4 + v, t / one / 2, si)));
        jit = ex.human * (0.007 * rnd(gi * 4 + v, i, si + 99) + 0.009 * drift(5, t / one, si + 99)); // mostly together, a little apart
      }
      vel = Math.max(0.12, Math.min(1, vel));
      const tech = techAt(gi, t), push = (mm, tt, dur, ve, main, extra) => notes.push({ t: Math.max(0, tt), dur: Math.max(0.03, dur), m: mm, vel: Math.max(0.08, Math.min(1, ve)), gi, v, ei: i, src: t, meas: m, main, ...(perc ? { perc: true } : tech ? { tech } : {}), ...(extra || {}) });
      if (!e.rest && e.sl) {
        const ch = opt.chordTones && chordAt(t);
        if (ch) opt.chordTones(ch).forEach((mm) => push(mm + sh, T(t), (T(t + len) - T(t)) * 0.85, vel * 0.8, mm + sh));
      } else if (!e.rest && !e.cue && !e.gr) {
        const prev = ev[i - 1];
        // grace notes before this note
        let g = i - 1; while (g >= 0 && ev[g].gr) g--;
        const graces = ev.slice(g + 1, i);
        const back = graces.length && ev[g] ? ev[g] : prev;
        const held = back && back.tie && !back.rest && (t > from || joined);
        const ms = e.n.filter((n) => !(held && back.n.some((p) => p.m === n.m && !p.nt)));
        // every note of a chord is held for itself
        const until = (n) => { let j = i, l = len; while (ev[j] && ev[j].tie && t + l < runEnd) { let k = j + 1; while (ev[k] && ev[k].gr) k++; const o = ev[j].n.find((p) => p.m === n.m); if (!ev[k] || ev[k].rest || !o || o.nt || !ev[k].n.some((p) => p.m === n.m)) break; j = k; l += evLen(ev[j]); } return [j, l]; };
        let j = i, L2 = len; ms.forEach((n) => { const q = until(n); if (q[1] > L2) [j, L2] = q; });
        const t0 = T(t) + jit, sec = T(t + L2) - T(t);
        let lead = 0;
        if (graces.length && ms.length) {
          const long = graces[graces.length - 1].gr === 'app';
          const each = long ? Math.min(0.5, (sec * 0.5) / graces.length) : Math.min(perc ? 0.035 : 0.08, sec / 4 / graces.length);
          graces.forEach((ge, k) => ge.n.forEach((n) => { const st0 = long ? t0 + k * each : t0 - (graces.length - k) * each; push(n.m + sh, st0, each * 1.05, vel * (long ? 0.95 : perc ? 0.55 : 0.8), ms[0].m + sh, { grace: true }); }));
          if (long) lead = graces.length * each;
        }
        const last = ev[j], la = last.art || [], way = how, nx0 = ev[j + 1], end = (feel.get(last) || {}).end;
        const under = slur.has(last) || (way === 'legato' && nx0 && !nx0.rest), again = nx0 && !nx0.rest && nx0.n.some((p) => ms.some((n) => n.m === p.m));
        const dots = art.includes('staccato'), line = art.includes('tenuto') || (way === 'ten' && !under);
        const gap = (share, most) => 1 - Math.min(share, most / Math.max(0.05, sec)); // set apart: a share of the note, on long notes never more than a short breath
        const f = art.includes('staccatissimo') ? 0.3 : dots && art.includes('tenuto') ? 0.78 : dots ? (slur.has(e) ? 0.7 : 0.45) : line ? 1 : art.includes('strong-accent') ? gap(0.3, 0.2) : way === 'port' ? gap(0.22, 0.2) : way === 'marc' && !under ? gap(0.2, 0.14) : la.includes('caesura') ? 0.72 : la.includes('breath-mark') ? 0.8 : way === 'stacc' && L2 <= DIV ? 0.5 : under ? (again ? 0.92 : 1.01) : la.includes('fermata') ? 0.98 : H && end && nx0 && !nx0.rest ? 0.86 : 0.94;
        const over = H && under && !again && nx0 ? Math.min(0.05, sec * 0.12) : 0, leg = !!(prev && !prev.rest && !prev.gr && slur.has(prev)) || (way === 'legato' && prev && !prev.rest);
        const tops = ms.length ? Math.max(...e.n.map((n) => n.m)) : 0, low = H && !perc && gi > 0 && L.staves[gi - 1].pi === st.pi, under2 = low ? -1.4 * H - (ms.length > 1 && weak ? 1.2 * H * Math.min(2, ms.length - 1) : 0) : 0; // chords after the beat stay light
        // the melody stands out from chord and accompaniment
        const arp = art.includes('arpeggiate') ? Math.min(0.045, sec / (ms.length + 1)) : 0, roll = (k) => (e.arD ? ms.length - 1 - k : k) * arp; // a rolled chord goes up, with an arrow down it starts at the top
        const F = normKey(L.mKey[m] + partKeyShift(sc, st.pi));
        const A = e.trS && ev[i + 1] && ev[i + 1].trE ? e : e.trE && prev && prev.trS ? prev : null;
        if (A && ms.length && !perc) { // tremolo between two notes: both sound in turn through both written lengths
          const B = ev[ev.indexOf(A) + 1], step = Math.max(0.055, T(t + 24 / 2 ** (A.trS - 1)) - T(t)), cnt = Math.max(2, 2 * Math.round((sec - lead) / step / 2)), each = (sec - lead) / cnt;
          for (let q = 0; q < cnt; q++) { const X = q % 2 ? B : A; X.n.forEach((n, k) => push(n.m + sh, t0 + lead + q * each, each * 1.02, vel * (q ? 0.86 : 1), (X === e && ms[k] ? ms[k].m : ms[0].m) + sh)); }
        } else ms.forEach((n, k) => {
          const mm = n.m + sh, w = t0 + lead + roll(k) + (H && !perc && !arp ? 0.009 * H * (1 + rnd(gi * 4 + v, i * 7 + k, si)) * (n.m === tops ? 0 : 1) : 0), [jn, ln] = until(n), sn = jn === j ? sec : T(t + ln) - T(t);
          let d = (sn - lead - roll(k)) * (jn === j ? f : 0.96) + over;
          const pe = pedal(st.pi, t, t + ln); if (pe) d = Math.max(d, Math.min(T(t) + 6, T(Math.min(pe, runEnd))) - w);
          const vel1 = n.gh ? vel * (perc ? 0.42 : 0.6) : under2 || n.m !== tops ? lift(vel, under2 + (H && n.m !== tops && !perc ? -1.6 * H : 0)) : vel, x = { ...(leg ? { leg } : {}), ...(ex.on && !perc ? swell(gi, t, ln, vel1, sn, e, T, nx0) : {}) };
          const orn = ex.on && !perc && k === ms.length - 1 ? ornament(art, n.m, sec - lead, F) : null;
          if (e.trem && !orn && (!perc || rolls(n.m) || !ms.some((o) => rolls(o.m)))) { // measured tremolo in practice: eighths, 16ths, 32nds – fast ones simply as fast as it sounds good
            const step = Math.max(0.055, (T(t + 24 / 2 ** (e.trem - 1)) - T(t)) || 0.06), cnt = Math.max(2, Math.round((sec - lead) / step)), each = (sec - lead) / cnt;
            const whole = e.trem >= 3 && !perc; // bowed strings play a fast one in one go (bow in js/spielart.js)
            for (let q = 0; q < cnt; q++) push(mm, w + q * each, each * 0.95, vel1 * (q ? perc ? 0.62 : 0.86 : 1), mm, whole ? { tri: q, ...(q ? {} : { trd: Math.max(0.05, d), ...(x.env ? { tre: x.env } : {}) }) } : undefined);
            return;
          }
          if (orn) { orn.forEach(([p, dt, dd], q) => push(p + sh, w + dt, dd * 0.98, vel * (q ? 0.88 : 1), mm)); return; }
          push(mm, w, d, vel1, mm, x);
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
  const doc = xmlDoc(xml);
  let gi = 0, id = 0;
  doc.querySelectorAll('score-partwise > part').forEach((part) => {
    const n = Math.max(1, ...[...part.querySelectorAll('attributes > staves')].map((x) => +x.textContent || 1));
    const tab = new Set([...part.querySelectorAll('attributes > clef')].filter((c) => (c.querySelector('sign') || {}).textContent === 'TAB').map((c) => +(c.getAttribute('number') || 1)));
    for (let k = 1; k <= n; k++) ids[id++] = tab.has(k) ? -1 : gi++;
  });
  const p = perform(sc, { L, expr, order: Array.from({ length: L.nMeas }, (_, i) => i) });
  const start = new Map(p.events.map((e) => [`${e.gi}:${e.v}:${e.i}`, e.t]));
  const map = new Map(), drumsAt = new Map();
  p.notes.forEach((n) => {
    if (n.perc) { const k = `${n.meas}:${n.src - L.mStart[n.meas]}:${n.gi}`; (drumsAt.get(k) || drumsAt.set(k, []).get(k)).push(n.m); }
    const key = `${n.meas}:${n.src - L.mStart[n.meas]}:${n.gi}:${n.main}`;
    const a = map.get(key) || map.set(key, []).get(key);
    if (a.length && (a[0].v !== n.v || n.chord)) return; // two voices on the same note: once
    a.push({ dt: n.t - start.get(`${n.gi}:${n.v}:${n.ei}`), dur: n.dur, m: n.m, vel: n.vel, v: n.v, gi: n.gi, ...(n.env ? { env: n.env } : {}), ...(n.leg ? { leg: true } : {}), ...(n.tech ? { tech: n.tech } : {}), ...(n.tri != null ? { tri: n.tri, trd: n.trd, tre: n.tre } : {}) });
  });
  const clock = timeline(sc, L, { on: expr.on, swing: expr.swing, relative: true, rub: expr.steady ? 0 : expr.human || 0 }), loud = expr.on ? loudness(sc, L) : () => 0.65;
  return {
    sc, L, nMeas: L.nMeas,
    notes: (staff, meas, off, midi) => map.get(`${meas}:${Math.round(off * 4 * DIV)}:${ids[staff]}:${midi}`) || null,
    drums: (staff, meas, off) => drumsAt.get(`${meas}:${Math.round(off * 4 * DIV)}:${ids[staff]}`) || [],
    level: (staff, meas, off) => (ids[staff] >= 0 && meas < L.nMeas ? loud(ids[staff], L.mStart[meas] + off * 4 * DIV) : 0.65),
    // stretched length (in whole notes) of a stretch inside a measure
    span: (meas, a, b) => { if (meas >= L.nMeas) return b - a; const s = L.mStart[meas]; return (clock.at(s + b * 4 * DIV) - clock.at(s + a * 4 * DIV)) / 4; },
  };
}
