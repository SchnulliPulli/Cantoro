// Cantoro choir and full score: piano reduction from the voices, check of ranges and breathing places.
import { DIV, VKEY, evLen, layout, measures, notateLine, soundShift, measNo } from './editor.js';

const KEYS = /klavier|piano|orgel|organ|cembalo|harpsi|harfe|harp|akkordeon|accord|keyboard|celesta|begleitung/i;
export const isKeys = (p) => KEYS.test(p.name || '');
export const roleOf = (name) => {
  const s = String(name || '').trim();
  return /mezzo/i.test(s) ? 'Mezzosopran' : /sopran/i.test(s) || /^S\s*(\d|I+|\.|$)/.test(s) ? 'Sopran' : /\balt\b|\balto|contralt/i.test(s) || /^A\s*(\d|I+|\.|$)/.test(s) ? 'Alt' : /tenor/i.test(s) || /^T\s*(\d|I+|\.|$)/.test(s) ? 'Tenor'
    : /barit/i.test(s) ? 'Bariton' : /\bb[aà]ss?[oe]?\b/i.test(s) && !/kontra|gitarre|guitar|e-bass|double/i.test(s) || /^B\s*(\d|I+|\.|$)/.test(s) ? 'Bass' : null;
};
// range and comfortable middle (sounding pitch)
export const LEVELS = {
  laien: { name: 'Laienchor', r: { Sopran: [60, 79, 64, 74], Mezzosopran: [57, 76, 61, 71], Alt: [55, 74, 59, 69], Tenor: [48, 67, 52, 64], Bariton: [43, 64, 48, 60], Bass: [40, 62, 45, 57] } },
  geuebt: { name: 'geübter Chor', r: { Sopran: [59, 81, 64, 76], Mezzosopran: [56, 79, 61, 73], Alt: [53, 76, 58, 71], Tenor: [47, 69, 52, 66], Bariton: [41, 66, 47, 62], Bass: [38, 64, 43, 59] } },
  kinder: { name: 'Kinder / Anfänger', r: { Sopran: [60, 76, 64, 72], Mezzosopran: [59, 74, 62, 70], Alt: [57, 72, 60, 69], Tenor: [50, 65, 53, 62], Bariton: [45, 62, 50, 59], Bass: [43, 60, 47, 56] } },
};

// all lines (staff and voice) with sounding notes; tied notes become one
export function lines(sc) {
  const out = [];
  let gi = 0;
  sc.parts.forEach((p, pi) => {
    const sh = soundShift(sc, pi);
    p.staves.forEach((s) => {
      VKEY.forEach((k, v) => {
        if (!s[k] || !s[k].some((e) => !e.rest && !e.cue)) return;
        const ns = [];
        let t = 0, held = new Map();
        s[k].forEach((e, ei) => {
          const L = evLen(e);
          if (!L) return;
          const now = new Map();
          if (!e.rest && !e.cue) for (const n of e.n) {
            const m = n.m + sh, h = held.get(m);
            if (h) { h.len = t + L - h.t; if (e.tie) now.set(m, h); } else { const q = { t, len: L, m, ei, p: sh ? 0 : n.p || 0 }; ns.push(q); if (e.tie) now.set(m, q); }
          }
          held = now; t += L;
        });
        out.push({ gi, pi, v, part: p, name: p.name || '', staff: s, ns, ev: s[k], end: t, mean: ns.reduce((a, n) => a + n.m * n.len, 0) / Math.max(1, ns.reduce((a, n) => a + n.len, 0)) });
      });
      gi++;
    });
  });
  return out;
}
const SOLO = /solo|flöte|flute|oboe|klarinette|clarinet|violin|geige|viola|cello|trompete|trumpet|horn|posaune|gitarre|guitar|schlag|drum|perc/i;
// the sung lines: known voice names, staves with words, otherwise all that is no instrument
export function sungLines(sc) {
  const all = lines(sc).filter((l) => !isKeys(l.part) && !l.part.ossia && l.staff.clef !== 'perc');
  const known = all.filter((l) => roleOf(l.name) || l.staff.ev.some((e) => e.lyr) || /chor|gesang|stimme|choir|voice|männer|frauen/i.test(l.name));
  const use = known.length ? known : all.filter((l) => !SOLO.test(l.name));
  // two voices in one staff: soprano/alto over tenor/bass
  const staves = [...new Set(use.map((l) => l.gi))];
  return use.map((l) => {
    let role = roleOf(l.name);
    const two = use.filter((x) => x.gi === l.gi).length === 2;
    if ((!role || two) && staves.length === 2 && staves.every((g) => use.filter((x) => x.gi === g).length === 2)) role = [['Sopran', 'Alt'], ['Tenor', 'Bass']][staves.indexOf(l.gi)][l.v ? 1 : 0];
    if (!role && staves.length === 4 && l.v === 0) role = ['Sopran', 'Alt', 'Tenor', 'Bass'][staves.indexOf(l.gi)];
    return { ...l, role };
  });
}

// ---------- piano reduction ----------
// all voices on two staves, playable: held notes stay held, at most two voices per hand
export function reduction(sc, { from = 'sung' } = {}) {
  let src = from === 'sung' ? sungLines(sc) : lines(sc).filter((l) => !isKeys(l.part) && l.staff.clef !== 'perc' && !l.part.ossia);
  if (src.length < 1) return null;
  src = src.slice().sort((a, b) => b.mean - a.mean);
  const total = Math.max(...src.map((l) => l.end)), MS = measures(sc, total);
  const nR = src.length === 1 ? 1 : Math.ceil(src.length / 2);
  const items = [];
  src.forEach((l, k) => l.ns.forEach((n) => items.push({ t: n.t, b: n.t + n.len, m: n.m, p: n.p, k, hand: src.length < 3 ? (n.m >= 60 || (k === 0 && l.mean >= 59) ? 0 : 1) : k < nR ? 0 : 1 })));
  items.sort((a, b) => a.t - b.t || b.m - a.m);
  const at = (t, hand) => items.filter((x) => x.hand === hand && x.t <= t && x.b > t);
  // a hand reaches a tenth: the inner note goes to the other hand, else the lowest note up an octave
  let moved = 0, octave = 0;
  for (const t of [...new Set(items.map((x) => x.t))]) {
    let L = at(t, 1), R = at(t, 0);
    const span = (a) => (a.length ? Math.max(...a.map((x) => x.m)) - Math.min(...a.map((x) => x.m)) : 0);
    for (let g = 0; g < 3 && span(L) > 16; g++) {
      const top = L.reduce((a, x) => (x.m > a.m ? x : a));
      if (top.t !== t || span([...R, top]) > 14) break;
      top.hand = 0; moved++; L = at(t, 1); R = at(t, 0);
    }
    for (let g = 0; g < 3 && span(R) > 16; g++) {
      const low = R.reduce((a, x) => (x.m < a.m ? x : a));
      if (low.t !== t || span([...L, low]) > 14) break;
      low.hand = 1; moved++; L = at(t, 1); R = at(t, 0);
    }
    if (span(L) > 16) { const lo = L.reduce((a, x) => (x.m < a.m ? x : a)); if (lo.t === t) { lo.m += 12; octave++; } }
  }
  // chords from any set of notes: a new chord wherever something begins or ends
  const chords = (its, a, b) => {
    const cuts = [...new Set([a, b, ...its.flatMap((x) => [x.t, x.b])])].filter((t) => t >= a && t <= b).sort((x, y) => x - y), out = [];
    for (let i = 0; i + 1 < cuts.length; i++) {
      const s = its.filter((x) => x.t <= cuts[i] && x.b > cuts[i]);
      const ms = [...new Set(s.map((x) => x.m))].sort((x, y) => x - y), p = out[out.length - 1];
      const fresh = s.some((x) => x.t === cuts[i]);
      if (p && !fresh && ms.join() === p.ms.join()) { p.b = cuts[i + 1]; continue; } // an end of a doubled tone
      // tied over when nothing that sounds on is struck again
      if (p && p.ms.length) p.tie = p.ms.some((m) => ms.includes(m)) && p.ms.filter((m) => ms.includes(m)).every((m) => s.some((x) => x.m === m && x.t < cuts[i]) && !s.some((x) => x.m === m && x.t === cuts[i]));
      out.push({ a: cuts[i], b: cuts[i + 1], ms });
    }
    return out;
  };
  const write = (segs) => {
    const ev = [];
    const ns = segs.flatMap((s) => s.ms.map((m) => ({ m, a: s.a, b: s.b })));
    if (!ns.length) return null;
    notateLine(sc, ev, ns, 0);
    // ties between the chords and the spelling in the key of the bar
    const real = segs.filter((s) => s.ms.length), ends = new Map(real.map((s) => [s.b, s]));
    let t = 0;
    ev.forEach((e, q) => {
      const b = t + evLen(e), s = ends.get(b);
      if (!e.rest) { e.n.forEach((n) => { const o = items.find((x) => x.m === n.m && x.t <= t && x.b > t); if (o && o.p) n.p = o.p; }); if (s && s.tie && ev[q + 1] && !ev[q + 1].rest) e.tie = true; }
      t = b;
    });
    return ev;
  };
  const staff = (hand) => {
    const one = [], two = [];
    let any2 = false;
    for (let m = 0; m < MS.n; m++) {
      const a = MS.starts[m], b = a + MS.lens[m];
      const its = items.filter((x) => x.hand === hand && x.t < b && x.b > a).map((x) => ({ ...x, t0: x.t }));
      const voices = [...new Set(its.map((x) => x.k))].sort((x, y) => x - y);
      const sig = (k) => its.filter((x) => x.k === k).map((x) => x.t + '-' + x.b).join();
      const cut = (q) => q.map((s) => ({ ...s, a: Math.max(a, s.a), b: Math.min(b, s.b) }));
      if (voices.length < 2 || voices.every((k) => sig(k) === sig(voices[0]))) one.push(...cut(chords(its, a, b)));
      else {
        // the outer voice alone (soprano above, bass below), the others together
        any2 = true;
        const solo = hand === 0 ? voices[0] : voices[voices.length - 1];
        const A = its.filter((x) => x.k === solo), B = its.filter((x) => x.k !== solo);
        one.push(...cut(chords(hand === 0 ? A : B, a, b)));
        two.push(...cut(chords(hand === 0 ? B : A, a, b)));
      }
    }
    // over the barline: the same notes, all of them going on
    const link = (segs) => segs.forEach((s, i) => { const n = segs[i + 1]; if (n && s.b === n.a && !s.tie) { const c = s.ms.filter((m) => n.ms.includes(m)); if (c.length && c.every((m) => items.some((x) => x.hand === hand && x.m === m && x.t < n.a && x.b > n.a) && !items.some((x) => x.hand === hand && x.m === m && x.t === n.a))) s.tie = true; } });
    link(one); link(two);
    const ms = items.filter((x) => x.hand === hand).map((x) => x.m), mean = ms.reduce((x, y) => x + y, 0) / Math.max(1, ms.length);
    const st = { clef: hand === 0 ? (mean < 57 ? 'F' : 'G') : mean > 62 ? 'G' : 'F', ev: write(one) || [] };
    const v2 = any2 && write(two);
    if (v2) st.v2 = v2;
    return st;
  };
  return { part: { name: 'Klavierauszug', auto: 'reduction', staves: [staff(0), staff(1)] }, voices: src.length, moved, octave };
}

// ---------- ranges and breathing places ----------
// time in seconds at a score position (tempo marks of the bars, no rit.)
function clock(sc, L) {
  const at = [0];
  let bpm = sc.tempo || 100;
  const sp = [];
  for (let m = 0; m < L.nMeas; m++) { const A = (sc.meas || {})[m]; if (A && A.tempo) bpm = A.tempo; sp[m] = 60 / bpm / DIV; at[m + 1] = at[m] + L.mLen[m] * sp[m]; }
  return (t) => { const m = Math.min(L.nMeas - 1, L.measAt(t)); return at[m] + (t - L.mStart[m]) * sp[m]; };
}
export function choirCheck(sc, { level = 'laien', breath = 10 } = {}) {
  const L = layout(sc), sec = clock(sc, L), R = (LEVELS[level] || LEVELS.laien).r;
  const voices = [], issues = [];
  for (const l of sungLines(sc)) {
    const lo = Math.min(...l.ns.map((n) => n.m)), hi = Math.max(...l.ns.map((n) => n.m)), r = l.role && R[l.role];
    const info = { gi: l.gi, v: l.v, name: l.name, role: l.role, lo, hi, range: r || null, out: 0, edge: 0, longest: 0, breaths: 0 };
    voices.push(info);
    if (r) {
      let run = null;
      const all = l.ns.reduce((a, n) => a + n.len, 0);
      const flush = () => { if (run && run.s > 6) issues.push({ gi: l.gi, v: l.v, ei: run.ei, type: 'tess', msg: `${Math.round(run.s)} s durchgehend ${run.d > 0 ? 'hoch' : 'tief'} – anstrengend` }); run = null; };
      l.ns.forEach((n) => {
        if (n.m < r[0] || n.m > r[1]) { info.out++; issues.push({ gi: l.gi, v: l.v, ei: n.ei, type: 'range', msg: n.m < r[0] ? 'zu tief' : 'zu hoch', m: n.m }); }
        const d = n.m > r[3] ? 1 : n.m < r[2] ? -1 : 0;
        if (d) info.edge += n.len / all;
        if (!d) flush(); else { if (run && run.d !== d) flush(); run = run || { d, s: 0, ei: n.ei }; run.s += sec(n.t + n.len) - sec(n.t); }
      });
      flush();
    }
    // phrases: from breath to breath (rests from an eighth, breath marks, caesura, fermata)
    const T = []; let t = 0;
    l.ev.forEach((e, ei) => { const len = evLen(e); T.push({ t, len, e, ei }); t += len; });
    const words = l.v === 0 && l.ev.some((e) => e.lyr);
    let a = null;
    const phrase = (p0, p1) => {
      const s = sec(p1.t + p1.len) - sec(p0.t);
      info.longest = Math.max(info.longest, s);
      if (s <= breath + 0.5) return;
      // the best place: not inside a word or a tie, after punctuation, a long note or a barline, not too early or late
      let best = null;
      for (const x of T.slice(T.indexOf(p0), T.indexOf(p1))) {
        const e = x.e; if (!x.len || e.tie || e.tup) continue;
        const d = sec(x.t + x.len) - sec(p0.t), rest = s - d;
        if (d < 2.5 || rest < 2 || d > breath + 0.5) continue;
        const end = x.t + x.len, m = L.measAt(end - 1), bar = end === L.mStart[m] + L.mLen[m];
        const next = T.slice(x.ei + 1).find((q) => q.len);
        let w = -Math.abs(d - Math.min(breath * 0.85, s / 2)) * 0.35;
        if (bar) w += 1.2;
        w += Math.min(2, (sec(end) - sec(x.t)) * 1.1);
        if (words) {
          const ly = syllableAt(l.ev, x.ei);
          if (ly && /[.;:!?]["“”»«)]*$/.test(ly)) w += 5; else if (ly && /,["“”»«)]*$/.test(ly)) w += 4;
          if (ly && /[-‐–]$/.test(ly)) w -= 9;
          if (next && !next.e.rest && !next.e.lyr) w -= 4; // still the same syllable (melisma)
        }
        if (e.slS || (x.e.sl)) w -= 0.6;
        if (!best || w > best.w) best = { w, x };
      }
      if (!best) { issues.push({ gi: l.gi, v: l.v, ei: p0.ei, type: 'breath', msg: `${s.toFixed(0)} s ohne Atemstelle – chorisch atmen` }); return; }
      const ly = words && syllableAt(l.ev, best.x.ei), m = measNo(L, L.measAt(best.x.t));
      info.breaths++;
      issues.push({ gi: l.gi, v: l.v, ei: best.x.ei, type: 'breath', at: best.x.ei, msg: `${s.toFixed(0)} s ohne Atemstelle – Vorschlag: nach ${ly ? `„${ly}“` : 'dieser Note'} in Takt ${m}` });
      const nx = T.slice(best.x.ei + 1).find((q) => q.len);
      if (nx) phrase(nx, p1);
    };
    let last = null;
    for (const x of T) {
      if (!x.len) continue;
      if (x.e.rest) { if (a && x.len >= DIV / 2) { phrase(a, last); a = null; } else if (a) last = x; continue; }
      a = a || x; last = x;
      if (!x.e.tie && (x.e.art || []).some((q) => q === 'breath-mark' || q === 'caesura' || q === 'fermata')) { phrase(a, x); a = null; }
    }
    if (a) phrase(a, last);
  }
  return { voices, issues: issues.sort((x, y) => x.gi - y.gi || x.v - y.v || x.ei - y.ei) };
}
function syllableAt(ev, ei) { for (let i = ei; i >= 0 && !ev[i].rest; i--) if (ev[i].lyr) return ev[i].lyr; return null; }
// breath marks at all suggested places
export function addBreaths(sc, issues) {
  const st = sc.parts.flatMap((p) => p.staves);
  let n = 0;
  issues.forEach((x) => { if (x.at == null) return; const e = st[x.gi][VKEY[x.v || 0]][x.at]; if (!e || e.rest) return; const a = e.art || []; if (!a.includes('breath-mark')) { e.art = [...a, 'breath-mark']; n++; } });
  return n;
}
