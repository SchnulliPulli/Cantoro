// Cantoro harmonic analysis of a score: chords, keys and modulations together (best path over all beats),
// scale degrees and functions, cadences at the phrase ends.
import { DIV, KINDS, evLen, layout, spell, stepName, chordLabel, rootSpell } from './editor.js';
import { lines } from './choir.js';

const mod = (n, m = 12) => ((n % m) + m) % m;
const SUB = { 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 9: '₉' };
// key: tonic pitch class + 12 for minor
// key signature; of two spellings (gis / as) the one closer to the signature of the piece
const FIFTHS = (k, near = 0) => { const pc = k % 12, f = mod((k > 11 ? pc + 3 : pc) * 7); return [f, f - 12].filter((x) => Math.abs(x) <= 7).sort((a, b) => Math.abs(a - near) - Math.abs(b - near) || Math.abs(a) - Math.abs(b))[0]; };
// chord with its bass spelled as a tone of the chord (E/G#, not E/Ab)
function named(ch, f, naming) {
  const c = { ...ch };
  if (ch.b != null && ch.b !== ch.r) {
    const STEPS = 'CDEFGAB', PC = [0, 2, 4, 5, 7, 9, 11], r = rootSpell(ch.r, f), i = KINDS[ch.k].iv.indexOf(mod(ch.b - ch.r));
    if (i > 0) { const st = (STEPS.indexOf(r.step) + (i === 1 && ch.k === 'sus4' ? 3 : i === 1 && ch.k === 'sus2' ? 1 : i * 2)) % 7, al = mod(ch.b - PC[st] + 6) - 6; if (Math.abs(al) === 1) c.bs = al; }
  }
  return chordLabel(c, f, naming);
}
export function keyName(k, naming = 'de', fifths = null) {
  const f = fifths == null ? FIFTHS(k) : fifths, s = spell(60 + (k % 12), f, 0), minor = k > 11, n = naming === 'en' ? stepName(s.step, s.alter, naming) : s.step === 'B' ? (s.alter < 0 ? 'B' : 'H') : s.step + (s.alter > 0 ? 'is' : s.alter < 0 ? (/[AE]/.test(s.step) ? 's' : 'es') : '');
  return naming === 'en' ? `${n} ${minor ? 'minor' : 'major'}` : minor ? `${n[0].toLowerCase()}${n.slice(1)}-Moll` : `${n}-Dur`;
}
const FAM = { maj: 'M', dom7: 'D', dom9: 'D', maj7: 'M', six: 'M', add9: 'M', min: 'm', min7: 'm', min6: 'm', dim: 'o', dim7: 'o', hdim: 'o', aug: '+', sus4: 's', sus2: 's' };
// chord in a key -> { deg, fn, cost } ; cost: how foreign it is
const MAJ = {
  0: { M: ['I', 'T', 0] }, 2: { m: ['ii', 'Sp', 0.02], o: ['ii', 's⁶', 0.3] }, 4: { m: ['iii', 'Dp', 0.08] }, 5: { M: ['IV', 'S', 0], m: ['iv', 's', 0.3] }, 7: { M: ['V', 'D', 0], D: ['V', 'D', -0.04], s: ['V', 'D', 0.05] },
  9: { m: ['vi', 'Tp', 0.02] }, 11: { o: ['vii', 'D̸', 0.02] }, 8: { M: ['♭VI', 'sP', 0.4] }, 10: { M: ['♭VII', 'dP', 0.4] }, 3: { M: ['♭III', 'tP', 0.45] }, 1: { M: ['♭II', 'sG', 0.4] },
};
const MIN = {
  0: { m: ['i', 't', 0], M: ['I', 'T', 0.28] }, 2: { o: ['ii', 's⁶', 0.03], m: ['ii', 'Sp', 0.3] }, 3: { M: ['III', 'tP', 0.04], '+': ['III', 'tP', 0.2] }, 5: { m: ['iv', 's', 0], M: ['IV', 'S', 0.22] }, 7: { M: ['V', 'D', 0], D: ['V', 'D', -0.04], m: ['v', 'd', 0.12], s: ['V', 'D', 0.06] },
  8: { M: ['VI', 'sP', 0.03] }, 10: { M: ['VII', 'dP', 0.08], D: ['VII', 'dP', 0.12] }, 11: { o: ['vii', 'D̸', 0.02] }, 1: { M: ['♭II', 'sG', 0.3] },
};
function inKey(ch, k) {
  const minor = k > 11, iv = mod(ch.r - k), F = FAM[ch.k] || 'M', T = (minor ? MIN : MAJ)[iv], e = T && T[F];
  if (e) return { deg: e[0], fn: e[1], cost: e[2] };
  // secondary dominants: dominant or diminished chord a fifth above / a semitone below a degree of the key
  const goal = F === 'D' || F === 'M' ? mod(iv + 5) : F === 'o' ? mod(iv + 1) : null;
  if (goal != null && goal !== 0) {
    const t = (minor ? MIN : MAJ)[goal], g = t && (t.M && t.M[2] < 0.2 ? t.M : t.m && t.m[2] < 0.2 ? t.m : null);
    if (g) return { deg: F === 'o' ? 'vii' : 'V', of: g[0], goal, fn: `(${F === 'o' ? 'D̸' : 'D'}`, fnOf: g[1], cost: F === 'M' ? 0.3 : 0.2 };
  }
  return { deg: null, cost: 0.75 };
}
const DETECT = ['maj', 'min', 'dom7', 'min7', 'maj7', 'dim', 'hdim', 'dim7', 'sus4'];

export function analyse(sc, { symbols = 'auto' } = {}) {
  const L = layout(sc), all = lines(sc).filter((l) => l.staff.clef !== 'perc' && !l.part.ossia && l.part.auto !== 'reduction');
  if (!all.length) return null;
  const end = Math.max(...all.map((l) => l.end));
  // beats
  const seg = [];
  for (let m = 0; m < L.nMeas; m++) {
    const [bn, bt] = L.mTime[m], beat = bt === 8 && bn % 3 === 0 && bn > 3 ? 72 : bt === 2 ? 48 : bn === 3 && bt === 8 ? 72 : 192 / bt;
    for (let a = 0; a < L.mLen[m]; a += beat) { const t = L.mStart[m] + a; if (t < end) seg.push({ t, len: Math.min(beat, L.mLen[m] - a), m, a }); }
  }
  // chord symbols, when the piece has them
  const sy = [];
  L.staves.forEach(({ s }) => { let t = 0; (s.ev || []).forEach((e) => { if (e.ch) sy.push({ t, ch: e.ch }); t += evLen(e); }); });
  sy.sort((a, b) => a.t - b.t);
  const useSy = symbols === true || (symbols === 'auto' && sy.length >= Math.max(3, L.nMeas / 2));
  const notes = all.flatMap((l) => l.ns).sort((a, b) => a.t - b.t);
  let p0 = 0;
  const cand = seg.map((g) => {
    const b = g.t + g.len, w = new Array(12).fill(0);
    let low = null, tot = 0, top = null;
    while (p0 < notes.length && notes[p0].t < g.t - 192 * 4) p0++;
    for (let i = p0; i < notes.length && notes[i].t < b; i++) {
      const n = notes[i], ov = Math.min(b, n.t + n.len) - Math.max(g.t, n.t);
      if (ov <= 0) continue;
      const wt = ov * (n.t === g.t ? 1.5 : n.t < g.t ? 1.15 : ov < 24 ? 0.6 : 0.85);
      w[mod(n.m)] += wt; tot += wt;
      if (n.t <= g.t + g.len / 3) { if (low == null || n.m < low) low = n.m; if (top == null || n.m > top) top = n.m; }
    }
    g.low = low; g.top = top; g.w = w; g.tot = tot;
    if (useSy) {
      const s = [...sy].reverse().find((x) => x.t <= g.t) || null;
      if (s) return [{ r: s.ch.r, k: s.ch.k, b: s.ch.b, e: 1 }];
    }
    if (!tot) return [];
    const out = [];
    for (let r = 0; r < 12; r++) for (const k of DETECT) {
      const iv = KINDS[k].iv;
      let s = 0;
      for (let pc = 0; pc < 12; pc++) if (w[pc]) s += iv.includes(mod(pc - r)) ? w[pc] : -0.8 * w[pc];
      if (!w[r]) s -= 0.4 * tot;
      if (!w[(r + iv[1]) % 12]) s -= 0.22 * tot;
      if (low != null && mod(low) === r) s += 0.2 * tot;
      if (iv.length > 3 && w[(r + iv[3]) % 12] < 0.12 * tot) s -= 0.35 * tot;
      if (k === 'sus4') s -= 0.18 * tot; if (k === 'dim7') s -= 0.05 * tot; if (k === 'maj7' || k === 'min7') s -= 0.07 * tot;
      out.push({ r, k, e: s / tot });
    }
    return out.sort((x, y) => y.e - x.e).slice(0, 7);
  });
  // best path over (key, chord); beats without notes keep the state
  const sig = seg.map((g) => { const f = L.mKey[g.m]; return [mod(f * 7), mod(f * 7 + 9) + 12]; });
  const dist = (a, b) => { const d = Math.abs(FIFTHS(a) - FIFTHS(b)) % 12, e = Math.min(d, 12 - d); return e === 0 ? 0.9 : 0.85 + e * 0.17; };
  const D = Array.from({ length: 24 }, (_, a) => Array.from({ length: 24 }, (_, b) => (a === b ? 0 : dist(a, b))));
  let prev = null;
  const steps = [];
  seg.forEach((g, i) => {
    const C = cand[i];
    if (!C.length) return;
    const st = [];
    for (let k = 0; k < 24; k++) for (const c of C) {
      const q = inKey(c, k);
      st.push({ k, c, q, e: c.e * 1.5 - q.cost * 1.5 + (/^(I|i)$/.test(q.deg || '') ? 0.1 : q.deg === 'V' && !q.of ? 0.05 : 0) + (sig[i].includes(k) ? 0.05 : 0) + (i === seg.length - 1 && /^(I|i)$/.test(q.deg || '') ? 0.6 : 0), i });
    }
    if (!prev) st.forEach((s) => { s.v = s.e + (/^(I|i)$/.test(s.q.deg || '') ? 0.25 : 0); });
    else {
      const best = Array.from({ length: 24 }, (_, k) => prev.filter((p) => p.k === k).reduce((a, p) => (!a || p.v > a.v ? p : a), null));
      const down = g.a === 0;
      for (const s of st) {
        let bv = -Infinity, bp = null;
        const go = (p, extra) => {
          const same = p.c.r === s.c.r && p.c.k === s.c.k;
          let v = p.v + extra - (same ? 0 : down ? 0.12 : 0.24);
          if (!same && p.k === s.k && p.q.deg && s.q.deg) {
            // dominant to tonic, subdominant to dominant … and a secondary dominant to its goal
            const d = mod(p.c.r - s.k), e = mod(s.c.r - s.k);
            if (p.q.of) v += mod(s.c.r - s.k) === p.q.goal ? 0.12 : -0.1;
            else if ((d === 7 || d === 11) && e === 0) v += FAM[p.c.k] === 'D' || d === 11 ? 0.35 : 0.22;
            else if ((d === 5 || d === 2) && (e === 7 || e === 0)) v += 0.1;
            else if (d === 7 && e === 5) v -= 0.1;
          }
          if (v > bv) { bv = v; bp = p; }
        };
        for (const p of prev) if (p.k === s.k) go(p, 0);
        for (let k = 0; k < 24; k++) if (k !== s.k && best[k]) go(best[k], -D[k][s.k]);
        s.v = bv + s.e; s.p = bp;
      }
    }
    prev = st;
    steps.push(st);
  });
  if (!prev) return null;
  const path = [];
  for (let s = prev.reduce((a, x) => (x.v > a.v ? x : a)); s; s = s.p) path.unshift(s);
  // chords: the same one goes on; a new bass alone gives a new inversion
  const chords = [];
  for (const s of path) {
    const g = seg[s.i], iv = KINDS[s.c.k].iv, bpc = s.c.b != null ? s.c.b : g.low != null ? mod(g.low) : s.c.r, bi = iv.indexOf(mod(bpc - s.c.r)), last = chords[chords.length - 1];
    const inv = bi > 0 ? bi : 0;
    if (last && last.k === s.k && last.ch.r === s.c.r && last.ch.k === s.c.k && (last.inv === inv || bi < 0)) { last.end = g.t + g.len; last.top = g.top ?? last.top; continue; }
    // triad and its seventh chord: one label, the seventh is added at its place
    chords.push({ t: g.t, end: g.t + g.len, m: g.m, a: g.a, k: s.k, ch: { r: s.c.r, k: s.c.k, ...(inv ? { b: bpc } : {}) }, inv, q: s.q, top: g.top });
  }
  chords.forEach((c) => { Object.assign(c, label(c)); c.f = FIFTHS(c.k, L.mKey[c.m]); });
  // keys: a region counts as a modulation when it lasts, else it is a short tonicisation
  const keys = [];
  chords.forEach((c) => { const l = keys[keys.length - 1]; if (l && l.k === c.k) l.end = c.end; else keys.push({ k: c.k, t: c.t, end: c.end, m: c.m, f: c.f }); });
  return { chords, keys, cadences: cadences(sc, L, chords, all), L, source: useSy ? 'symbols' : 'notes' };
}
function label(c) {
  const { q, ch, inv, k } = c, n = KINDS[ch.k].iv.length, seven = n > 3 && !['six', 'min6', 'add9'].includes(ch.k);
  const fig = seven ? ['⁷', '⁶₅', '⁴₃', '²'][inv] || '⁷' : ['', '⁶', '⁶₄'][inv] || '';
  const mark = ch.k === 'hdim' ? 'ø' : FAM[ch.k] === 'o' ? '°' : FAM[ch.k] === '+' ? '+' : '';
  if (!q.deg) return { roman: '–', func: '–' };
  const roman = q.deg + mark + (ch.k === 'sus4' ? '⁴' : fig) + (q.of ? '/' + q.of : '');
  // cadential six-four chord: a dominant with suspensions
  const low = inv ? { 1: ch.k === 'sus4' ? SUB[4] : SUB[3], 2: SUB[5], 3: SUB[7] }[inv] || '' : '';
  let func = q.of ? `${q.fn}${seven ? '⁷' : ''}${low})` : q.fn + (seven && !/D̸/.test(q.fn) && !/⁶/.test(q.fn) ? '⁷' : /D̸/.test(q.fn) ? '⁷' : '') + (ch.k === 'sus4' ? '⁴' : '') + low;
  void k;
  return { roman, func };
}
// phrase ends: fermata, rest or breath in the top line, punctuation in the words, repeat, end of the piece
function cadences(sc, L, chords, all) {
  const ends = new Map(), M = sc.meas || {};
  const add = (t, w) => ends.set(t, Math.max(ends.get(t) || 0, w));
  const top = all.slice().sort((a, b) => b.mean - a.mean)[0];
  let t = 0;
  top.ev.forEach((e, i) => {
    const n = evLen(e), nx = top.ev[i + 1];
    if (!e.rest && n) {
      if ((e.art || []).includes('fermata')) add(t + n, 3);
      else if (!nx || (nx.rest && evLen(nx) >= DIV)) add(t + n, 2);
      else if ((e.art || []).some((a) => a === 'breath-mark' || a === 'caesura')) add(t + n, 2);
      else if (/[.;:!?]["“”»«)]*$/.test(e.lyr || '')) add(t + n, 2);
      else if (/,$/.test(e.lyr || '') && n >= DIV) add(t + n, 1);
    }
    t += n;
  });
  for (let m = 0; m < L.nMeas; m++) if (M[m] && /final|double|repE|repSE/.test(M[m].bar || '')) add(L.mStart[m] + L.mLen[m], 2);
  add(Math.max(...all.map((l) => l.end)), 3);
  const out = [];
  for (const [e] of [...ends].sort((a, b) => a[0] - b[0])) {
    const i = chords.reduce((a, c, j) => (c.t < e ? j : a), -1);
    if (i < 0) continue;
    const c = chords[i];
    // triad and seventh or another bass of the same root count as one chord
    let j = i - 1; while (j >= 0 && chords[j].ch.r === c.ch.r && FAM[chords[j].ch.k] === FAM[c.ch.k]) j--;
    // the six-four chord before a dominant belongs to it
    const p = chords[j], d = mod(c.ch.r - c.k), pd = p && p.k === c.k ? mod(p.ch.r - c.k) : p ? mod(p.ch.r - c.k) : null;
    if (c.inv === 2) continue;
    let type = null;
    const dom = p && ((pd === 7 && /M|D|s/.test(FAM[p.ch.k])) || (pd === 11 && FAM[p.ch.k] === 'o'));
    if (d === 0 && dom) type = c.inv === 0 && p.inv === 0 && pd === 7 && chords[i].top != null && mod(chords[i].top) === c.ch.r ? ['Ganzschluss', 'vollkommen'] : ['Ganzschluss', c.inv === 0 && p.inv === 0 && pd === 7 ? 'unvollkommen' : 'mit Umkehrung'];
    else if (d === 0 && p && pd === 5) type = ['Plagalschluss', ''];
    else if (d === 7 && /M|D/.test(FAM[c.ch.k])) type = ['Halbschluss', p && pd === (c.k > 11 ? 5 : -1) && p.inv === 1 ? 'phrygisch' : ''];
    else if (dom && (d === 9 || d === 8)) type = ['Trugschluss', ''];
    if (!type) continue;
    if (out.length && out[out.length - 1].i === i) continue;
    out.push({ i, t: c.t, m: L.measAt(c.t), f: c.f, type: type[0], add: type[1], k: c.k, from: p ? p.roman : '', to: c.roman });
  }
  return out;
}
// labels for the score: [{ t, txt }]; what: roman | func | both | chords
export function labels(A, what = 'roman', naming = 'de') {
  const out = [];
  let k = null;
  A.chords.forEach((c) => {
    const kn = (x) => { const n = keyName(x, naming, c.f); return naming === 'en' ? n.split(' ')[0] + (x > 11 ? 'm' : '') : n.replace(/-(Dur|Moll)$/, ''); };
    const key = c.k !== k ? kn(c.k) + ': ' : '';
    k = c.k;
    const s = what === 'func' ? c.func : what === 'chords' ? named(c.ch, c.f, naming) : c.roman;
    out.push({ t: c.t, txt: key + s, ...(what === 'both' ? { txt2: c.func } : {}) });
  });
  return out;
}
// the degree of every melody note in the key of its place (1–7, with accidentals)
const DEG = { maj: ['1', '♭2', '2', '♭3', '3', '4', '♯4', '5', '♭6', '6', '♭7', '7'], min: ['1', '♭2', '2', '3', '♯3', '4', '♯4', '5', '6', '♯6', '7', '♯7'] };
export function degrees(A, sc, gi) {
  const st = lines(sc).filter((l) => l.gi === gi && l.v === 0)[0], out = [];
  if (!st) return out;
  let j = 0, last = -1;
  st.ns.slice().sort((a, b) => a.t - b.t || b.m - a.m).forEach((n) => {
    if (n.t === last) return; last = n.t;
    while (j + 1 < A.chords.length && A.chords[j + 1].t <= n.t) j++;
    const k = A.chords[j].k;
    out.push({ t: n.t, gi, txt: DEG[k > 11 ? 'min' : 'maj'][mod(n.m - k)] });
  });
  return out;
}
export const chordText = (c, naming = 'de') => named(c.ch, c.f, naming);
