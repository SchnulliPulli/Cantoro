// The craft of the arranger: richer chords, part writing for any number of voices with the melody in any of them, moving
// inner voices (passing notes, suspensions, neighbours) and accompaniments in many styles. Works on note lists
// { m, a, b } = pitch, from, to. The rules are the usual ones of harmony and counterpoint: contrary motion, no parallel
// fifths and octaves, leading notes rise, sevenths fall, wide spacing below, close above, one voice moves at a time.
import { DIV, KINDS, measures, notateLine } from './editor.js';
import { chordPcs, bassOf, voicing, barAt, modeOf } from './compose.js';

const pos = (x) => ((x % 12) + 12) % 12, TONIC = (f, minor) => pos(f * 7 + (minor ? 9 : 0));
const scale = (f, minor) => { const t = TONIC(f, minor); return new Set((minor ? [0, 2, 3, 5, 7, 8, 10, 11] : [0, 2, 4, 5, 7, 9, 11]).map((i) => (t + i) % 12)); };
export const dice = (seed) => { let s = (seed * 9301 + 49297) % 233280 || 1; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; };
export const HARMONY = { plain: 'Schlicht, wie sie sind', classic: 'Klassisch: Zwischendominanten, Vorhalte, fließender Bass', romantic: 'Romantisch: farbige Zwischenakkorde', pop: 'Pop: offene Akkorde, add9 und sus', jazz: 'Jazz: II–V, Septimen, Nonen' };
export const TEXTURE = {
  hymn: ['Choralsatz', 'alle im gleichen Rhythmus'], flow: ['Bewegte Stimmen', 'Durchgänge und Vorhalte'], tenor: ['Melodie in der Mitte', 'mit Oberstimme darüber'],
  hold: ['Melodie über Haltetönen', 'die anderen begleiten'], pulse: ['Melodie über Puls', 'wiederholte Töne darunter'], unison: ['Einstimmig', 'alle in Oktaven'], two: ['Zweistimmig', 'nur zwei Stimmen'],
};

// ---------- chords ----------
// melody notes that count while a chord sounds: long ones and those on a beat
const heard = (mel, a, b) => mel.filter((n) => n.a < b && n.b > a && (Math.min(n.b, b) - Math.max(n.a, a) >= DIV / 2)).map((n) => ({ pc: pos(n.m), w: Math.min(n.b, b) - Math.max(n.a, a) }));
const COLOUR = { dom7: [2, 9], dom9: [2, 9], dom13: [2, 9], maj7: [2, 9], maj9: [2, 9], add9: [2, 9], six: [2, 9], min7: [2, 5], min9: [2, 5], maj: [2, 9], min: [2, 5], d7s4: [2, 9], sus4: [2], sus2: [], hdim: [5], dim7: [2, 5, 8, 11] };
/** does the melody go with the chord? colours of the chord are fine, too */
export function fits(ch, mel, a, b, strict = false) {
  const P = chordPcs(ch), C = COLOUR[ch.k] || []; let ok = 0, all = 0;
  for (const h of heard(mel, a, b)) { all += h.w; if (P.has(h.pc)) ok += h.w; else if (!strict && C.includes(pos(h.pc - ch.r))) ok += h.w * 0.85; else if (h.w >= DIV) return false; }
  return !all || ok >= all * 0.7;
}
/** chords: [{ t, len, m, ch, own }] -> the same time filled with richer chords. own: chosen by hand, stays */
export function enrich(sc, mel, chords, level, rnd = () => 0.5) {
  if (!level || level === 'plain' || !chords.length) return chords.map((c) => ({ ...c, ch: { ...c.ch } }));
  const end = chords[chords.length - 1].t + chords[chords.length - 1].len, MS = measures(sc, end), minor = modeOf(sc, 0) === 'minor', jazz = level === 'jazz', pop = level === 'pop', rom = level === 'romantic';
  // the same chord over several bars counts as one long one
  const C = []; for (const c of chords) { const p = C[C.length - 1]; if (p && p.ch.r === c.ch.r && p.ch.k === c.ch.k && p.ch.b === c.ch.b && !c.own && !p.own && !c.set) p.len = c.t + c.len - p.t; else C.push({ ...c, ch: { ...c.ch } }); }
  const out = [], put = (t, len, ch, own) => len > 0 && out.push({ t, len, ch, own }), major = (k) => ['maj', 'dom7', 'maj7', 'dom9', 'six', 'add9', 'sus4'].includes(k), isMin = (k) => /^min/.test(k);
  C.forEach((c, i) => {
    const N = C[i + 1], B = barAt(MS, c.t), beat = B.beat, T = TONIC(B.key, minor), t1 = c.t + c.len, deg = pos(c.ch.r - T), last = i === C.length - 1;
    if (c.own || c.set) { put(c.t, c.len, c.ch, true); return; } // chosen by hand, or already complete with its bass
    let cut = 0, add = [];
    // a new chord on the way to the next one: it takes the last beat or the last half of a long chord
    const half = c.len >= 4 * beat ? 2 * beat : c.len >= 2 * beat ? beat : 0, try1 = (ch, w = half) => w && fits(ch, mel, t1 - w, t1) && (cut = w, add = [[w, ch]], true);
    if (N && !N.own && !N.set && half && N.ch.r !== c.ch.r) {
      const r = N.ch.r, V = { r: pos(r + 7), k: jazz ? (isMin(N.ch.k) ? 'd7b9' : 'dom9') : 'dom7' }, isV = c.ch.r === V.r, to = pos(r - T), two = { r: pos(r + 2), k: jazz ? (isMin(N.ch.k) ? 'hdim' : 'min9') : 'min7' };
      if (isV && major(c.ch.k)) { // a dominant: suspended or prepared by the second degree
        const w = c.len / 2 >= beat ? Math.round(c.len / 2 / beat) * beat : 0;
        if (w && (jazz || (rom && rnd() < 0.5)) && fits(two, mel, c.t, t1 - w)) { put(c.t, c.len - w, two); put(t1 - w, w, V); return; }
        if (w && !jazz && fits({ r: V.r, k: 'sus4' }, mel, c.t, t1 - w, true)) { put(c.t, c.len - w, { r: V.r, k: pop || rom ? 'd7s4' : 'sus4' }); put(t1 - w, w, { r: V.r, k: pop ? 'maj' : 'dom7' }); return; }
      } else if (!/dim/.test(N.ch.k) && !(c.ch.r === V.r)) {
        const w2 = half >= 2 * beat ? half / 2 : 0, target = to !== 0 || c.len >= 4 * beat;
        if (jazz && w2 && fits(two, mel, t1 - half, t1 - w2) && fits(V, mel, t1 - w2, t1)) { cut = half; add = [[w2, two], [w2, V]]; }
        else if (jazz && rnd() < 0.35 && try1({ r: pos(r + 1), k: 'dom7' })) { /* tritone instead of the dominant */ }
        else if (pop) { if (deg === 0 && to === 9) try1({ r: pos(T + 7), k: 'maj', b: pos(T + 11) }); else if (deg === 0 && to === 5) try1({ r: T, k: 'maj', b: pos(T + 4) }); else if (to === 0 && deg === 5 && rnd() < 0.6) try1({ r: pos(T + 7), k: 'd7s4' }); }
        else if (rom && deg === 5 && to === 0 && !minor && try1({ r: pos(T + 5), k: 'min6' })) { /* minor fourth degree */ }
        else if (rom && pos(r - c.ch.r) === 2 && try1({ r: pos(c.ch.r + 1), k: 'dim7' })) { /* chromatic step in the bass */ }
        else if (target && rnd() < (rom ? 0.95 : 0.75)) try1(V, half >= 2 * beat && !rom ? half / 2 : half);
      }
    }
    // the chord itself
    let k = c.ch.k; const plain3 = k === 'maj' || k === 'min' || k === 'dom7', a = c.t, b = t1 - cut, as = (x) => (fits({ ...c.ch, k: x }, mel, a, b) ? x : null);
    if (jazz && plain3) k = (last ? as(k === 'min' ? 'min6' : 'six') : k === 'min' ? as('min9') || as('min7') : k === 'dom7' || deg === 7 || (deg && deg !== 5 && N && N.ch.r === pos(c.ch.r + 5)) ? as('dom13') || as('dom9') || as('dom7') : as('maj9') || as('maj7')) || k;
    else if (pop && k === 'maj' && (deg === 0 || deg === 5) && !last) k = (rnd() < 0.7 && as('add9')) || k; else if (pop && k === 'min' && !last) k = as('min7') || k;
    else if (rom && !last && k === 'maj' && deg === 5 && !minor) k = as('maj7') || k; else if ((rom || level === 'classic') && k === 'min' && N && N.ch.r === pos(c.ch.r + 5) && !last) k = as('min7') || k;
    put(a, b - a, { ...c.ch, k }); let t = b; for (const [w, ch] of add) { put(t, w, ch); t += w; }
  });
  bassLine(out, MS, level);
  return byBar(sc, out, end);
}
// inversions, so that the bass walks in steps where the chords would jump; begin and end stand on the root
function bassLine(out, MS, level) {
  if (level === 'jazz') return; let D = null; const back = [];
  out.forEach((c, i) => {
    const iv = KINDS[c.ch.k].iv, first = i === 0, last = i === out.length - 1, free = !c.own && c.ch.b == null, down = c.t === barAt(MS, c.t).start, prevDom = i && /dom|d7/.test(out[i - 1].ch.k) && pos(out[i - 1].ch.r + 5) === c.ch.r;
    const O = free ? [[c.ch.r, 0]] : [[c.ch.b ?? c.ch.r, 0]]; if (free && !first && !last && iv[1] !== 5 && iv[1] !== 2) { O.push([pos(c.ch.r + iv[1]), down ? 0.9 : 0.6]); if (!down && c.len <= 2 * DIV) O.push([pos(c.ch.r + 7), 1.6]); if (iv[3] === 10 && !down) O.push([pos(c.ch.r + 10), 1.5]); }
    const E = O.map(([p, w]) => { if (!D) return { p, c: w, f: -1 }; let best = null; D.forEach((x, k) => { const d = Math.min(pos(p - x.p), pos(x.p - p)); const v = x.c + w + (d === 0 ? 0.5 : d <= 2 ? 0 : d === 5 ? 0.55 : d === 6 ? 1.5 : 0.8) + (prevDom && last && d !== 5 ? 2 : 0); if (!best || v < best.c) best = { p, c: v, f: k }; }); return best; });
    back.push(E); D = E;
  });
  if (!D) return; let k = D.reduce((a, x, i) => (x.c < D[a].c ? i : a), 0);
  for (let i = out.length - 1; i >= 0; i--) { const x = back[i][k]; if (x.p !== out[i].ch.r) out[i].ch.b = x.p; k = x.f; }
}
export function byBar(sc, list, end) {
  const MS = measures(sc, end), out = []; let m = 0;
  for (const c of list) for (let t = c.t, e = c.t + c.len; t < e;) { while (m + 1 < MS.n && MS.starts[m + 1] <= t) m++; const b = Math.min(e, MS.starts[m] + MS.lens[m]); if (b <= t) break; out.push({ t, len: b - t, m, ch: { ...c.ch }, ...(c.own ? { own: true } : {}) }); t = b; }
  return out;
}

// ---------- part writing ----------
/** mel: notes of the melody { m, a, b, e, held }; ranges [[lo, hi, mid]] top to bottom; at: index of the voice with the melody.
 *  how: 'melody' (every syllable), 'beat', 'chord' (only when the chord changes); prev: where the section before ended ({ v, ch, key }) -> note lists of all voices, .end = the last chord */
// a voice that steps on is better than one that keeps singing the same tone (compared with Bach's chorales)
const W = { step: 0.05, same: 0.5, stay: 1.2 };
export function setVoices(sc, mel, chords, { ranges, at = 0, how = 'melody', bass = true, rnd = () => 0.5, words = false, colour = false, prev = null }) {
  const K = ranges.length, end = Math.max(chords[chords.length - 1].t + chords[chords.length - 1].len, ...mel.map((n) => n.b)), MS = measures(sc, end), minor = modeOf(sc, 0) === 'minor', S = [], cuts = new Set(chords.map((c) => c.t));
  const chAt = (t) => { let lo = 0, hi = chords.length - 1; while (lo < hi) { const q = (lo + hi + 1) >> 1; if (chords[q].t <= t) lo = q; else hi = q - 1; } return chords[lo]; };
  mel.forEach((n, i) => {
    const p = S[S.length - 1], B = barAt(MS, n.a), onBeat = (n.a - B.start) % B.beat === 0, gap = !i || mel[i - 1].b < n.a;
    const own = gap || cuts.has(n.a) || (how === 'melody' ? (words ? !!n.syl || onBeat : n.b - n.a >= DIV / 4 && (onBeat || n.b - n.a >= DIV / 2)) : how === 'beat' ? onBeat : false);
    if (own) S.push({ a: n.a, b: n.b, s: n.m, n, key: B.key }); else if (p) p.b = n.b;
    for (const c of chords) if (c.t > n.a && c.t < n.b) { S[S.length - 1].b = c.t; S.push({ a: c.t, b: n.b, s: n.m, n: null, key: barAt(MS, c.t).key }); }
  });
  if (!S.length) return ranges.map(() => []);
  const states = (q) => {
    const c = q.ch, iv = KINDS[c.k].iv, P = chordPcs(c), third = pos(c.r + iv[1]), sev = iv.length > 3 && iv[3] !== 14 ? pos(c.r + iv[3]) : null, lead = pos(TONIC(q.key, minor) + 11), need = iv.length > 4 || iv[3] === 14 ? pos(c.r + iv[iv.length - 1]) : null, wantB = c.b != null ? pos(c.b) : null;
    const out = [], v = new Array(K); v[at] = q.s;
    const cand = ranges.map(([lo, hi], i) => { const l = []; for (let m = lo; m <= hi; m++) if (P.has(pos(m)) || (i === K - 1 && bass && pos(m) === wantB)) l.push(m); return l; });
    const go = (i) => {
      if (i < 0) {
        const cnt = (p) => v.reduce((a, x) => a + (pos(x) === p ? 1 : 0), 0); let cost = 0;
        if (!cnt(third)) cost += K < 3 ? 1.5 : 5; if (!cnt(c.r)) cost += K < 3 ? 0.4 : K < 4 || iv.length > 3 ? 1.2 : 3; if (sev != null && !cnt(sev)) cost += K < 4 ? 1 : 2.4; if (need != null && !cnt(need) && !P.has(-1)) cost += colour ? 0.9 : 0.2;
        if (iv.length < 4 && !cnt(pos(c.r + iv[2]))) cost += K < 4 ? 0.4 : 1.2; if (sev != null && cnt(sev) > 1) cost += 4; if (cnt(third) > 1) cost += /^(maj|dom|six|add)/.test(c.k) ? 1.6 : 0.5; if (cnt(lead) > 1) cost += 5;
        for (let j = 0; j + 1 < K; j++) { const d = v[j] - v[j + 1], low = bass && j === K - 2; if (d === 0) cost += 1.6; else if (d === 1) cost += 4; else if (d === 2 && !colour) cost += 0.8; if (!low && d > 12) cost += 3 + (d - 12) * 0.5; if (low && d > 14) cost += (d - 14) * 0.12; if (v[j + 1] < 50 && d < 5 && d) cost += (5 - d) * 0.5; }
        if (K === 2 && [1, 2, 5, 6].includes(pos(v[0] - v[1]))) cost += 2;
        ranges.forEach(([, , mid], j) => { if (j !== at) cost += Math.abs(v[j] - mid) * (j === K - 1 && bass ? 0.03 : 0.045); });
        if (bass && K > 2 && at !== K - 1) { const b = pos(v[K - 1]); if (wantB != null ? b !== wantB : b !== c.r) cost += wantB != null ? 7 : b === third ? 1.7 : 4; }
        out.push({ v: v.slice(), cost: cost + rnd() * 0.25 }); return;
      }
      if (i === at) { if (i < K - 1 && v[i] < v[i + 1]) return; go(i - 1); return; }
      const top = i < at ? Math.min(...[ranges[i][1]]) : q.s - (at - i), min = i < K - 1 ? v[i + 1] : -1, floor = i < at ? q.s : -1;
      for (const m of cand[i]) { if (m < min || m < floor) continue; if (i > at && m > q.s) break; if (m > top && i < at) break; if (i < K - 1 && m - v[i + 1] > (i === K - 2 && bass ? 21 : 14)) break; v[i] = m; go(i - 1); }
    };
    go(K - 1); return out.sort((x, y) => x.cost - y.cost).slice(0, 90);
  };
  const move = (p, n, P, N) => {
    let c = 0; const same = P.ch.r === N.ch.r && P.ch.k === N.ch.k, T = TONIC(P.key, minor), lead = pos(T + 11), sev = KINDS[P.ch.k].iv[3];
    for (let i = 0; i < K; i++) {
      if (i === at) continue; const d = Math.abs(n[i] - p[i]), low = bass && i === K - 1;
      c += (d <= 2 ? d * W.step : d * (low ? 0.07 : 0.17)) + (d ? 0 : same ? W.same : W.stay) + (d > 7 ? (low && d === 12 ? 0.5 : 2.4) : d > 4 && !low ? 0.7 : 0) + (d === 6 ? 0.9 : 0) + (i === 0 && !d ? 0.35 : 0);
      if (!same && p[i] % 12 === lead && N.ch.r === T && n[i] - p[i] !== 1) c += low ? 2 : 1; if (!same && sev >= 9 && sev < 12 && pos(p[i]) === pos(P.ch.r + sev) && ![0, -1, -2].includes(n[i] - p[i])) c += 4;
      if (i && n[i] > p[i - 1]) c += 0.8; if (i < K - 1 && n[i] < p[i + 1]) c += 0.8;
    }
    if (same && bass && at !== K - 1 && p[K - 1] !== n[K - 1]) c += 0.4;
    for (let i = 0; i < K; i++) for (let j = i + 1; j < K; j++) { const a = n[i] - p[i], b = n[j] - p[j]; if (!a || !b || (a > 0) !== (b > 0)) { if (a && b && j === K - 1 && i === 0) c -= 0.35; continue; } const x = pos(p[i] - p[j]), y = pos(n[i] - n[j]); if (x === y && (y === 7 || y === 0)) c += 14; else if (!i && j === K - 1 && (y === 7 || y === 0) && Math.abs(a) > 2) c += 1.2; }
    return c;
  };
  let beam = prev ? [{ v: prev.v, cost: 0, total: 0, from: null }] : null, last = prev; const way = [];
  for (const q of S) {
    q.ch = chAt(q.a).ch; let st = states(q);
    if (!st.length && q.ch.b != null) { const { b, ...rest } = q.ch; q.ch = rest; st = states(q); }
    if (!st.length) { const w = new Array(K); w[at] = q.s; for (let i = at + 1; i < K; i++) { let m = Math.min(w[i - 1], ranges[i][1]); while (m > ranges[i][0] && !chordPcs(q.ch).has(pos(m))) m--; w[i] = Math.min(w[i - 1], m); } for (let i = at - 1; i >= 0; i--) { let m = Math.max(w[i + 1], ranges[i][0]); while (m < ranges[i][1] && !chordPcs(q.ch).has(pos(m))) m++; w[i] = m; } st = [{ v: w, cost: 8 }]; }
    beam = st.map((x) => { if (!beam) return { ...x, total: x.cost, from: null }; let best = null; for (const y of beam) { const w = y.total + move(y.v, x.v, last, q); if (!best || w < best[0]) best = [w, y]; } return { ...x, total: best[0] + x.cost, from: best[1] }; }).sort((x, y) => x.total - y.total).slice(0, 40);
    last = q; way.push(q);
  }
  let z = beam[0]; for (let i = way.length - 1; i >= 0; i--) { way[i].v = z.v; z = z.from; }
  const all = ranges.map((_, k) => { if (k === at) return mel; const l = []; for (const q of way) { const p = l[l.length - 1]; if (p && p.b === q.a && p.m === q.v[k] && (!q.n || (how !== 'melody' && !(words && q.n.syl && how === 'beat')))) { p.b = q.b; continue; } l.push({ m: q.v[k], a: q.a, b: q.b, ch: q.ch, key: q.key, src: q.n && q.n.src }); } return l; });
  { const q = way[way.length - 1]; all.end = { v: q.v, ch: q.ch, key: q.key }; } return all;
}

// ---------- moving inner voices ----------
const sounding = (l, t) => { let lo = 0, hi = l.length - 1; while (lo <= hi) { const q = (lo + hi) >> 1; if (l[q].b <= t) lo = q + 1; else if (l[q].a > t) hi = q - 1; else return l[q]; } return null; };
/** voices: note lists; melody stays. much 0…1: how many places move */
export function enliven(sc, voices, at, { much = 0.6, rnd = () => 0.5, words = false } = {}) {
  const K = voices.length, end = Math.max(...voices.flatMap((l) => l.map((n) => n.b))), MS = measures(sc, end), minor = modeOf(sc, 0) === 'minor', busy = new Map(), V = voices.map((l, i) => (i === at ? l : l.map((n) => ({ ...n }))));
  // a new tone m in voice i from a to b, coming from p and going to n: does it go with the others?
  const good = (i, m, a, b, p, n) => { for (let j = 0; j < K; j++) { if (j === i) continue; const x = sounding(V[j], a + 0.5), before = sounding(V[j], a - 0.5), after = sounding(V[j], b + 0.5); if (!x) continue; if (j < i ? m >= x.m : m <= x.m) return false; const d = Math.abs(m - x.m); if (d === 1 || d % 12 === 1) return false; const par = (u, y, u2, y2) => u !== u2 && y !== y2 && (u2 > u) === (y2 > y) && pos(u - y) === pos(u2 - y2) && [0, 7].includes(pos(u - y)); if (before && p != null && par(p, before.m, m, x.m)) return false; if (after && n != null && par(m, x.m, n, after.m)) return false; } return true; };
  const room = (t, k) => (busy.get(t) || 0) < k, take = (t) => busy.set(t, (busy.get(t) || 0) + 1);
  for (let i = K - 1; i >= 0; i--) {
    if (i === at) continue; const l = V[i], o = [];
    // new tones only where no parallels arise with any other voice, from the tone before to the one after next
    const add = (k, list) => {
      const p = o.slice(-2), z = l.slice(k + 1, k + 3), a = p.length ? p[0].a : l[k].a, b = z.length ? z[z.length - 1].b : l[k].b, rest = V.filter((_, j) => j !== i).map((x) => { let lo = 0, hi = x.length; while (lo < hi) { const q = (lo + hi) >> 1; if (x[q].b <= a) lo = q + 1; else hi = q; } const w = []; while (lo < x.length && x[lo].a < b) w.push(x[lo++]); return w; });
      if (faults([[...p, ...list, ...z], ...rest]) > faults([[...p, l[k], ...z], ...rest])) return false; o.push(...list); return true;
    };
    for (let k = 0; k < l.length; k++) {
      const n = l[k], N = l[k + 1], P = o[o.length - 1], B = barAt(MS, n.a), beat = B.beat, len = n.b - n.a, sc2 = scale(n.key ?? B.key, minor), joined = N && N.a === n.b, d = joined ? N.m - n.m : 0, bar = Math.floor(n.a / beat);
      // suspension: the tone before is held (sung again) on the strong beat and falls by a step
      if (P && P.b === n.a && P.m - n.m > 0 && P.m - n.m <= 2 && len >= beat && (n.a - B.start) % (2 * beat) === 0 && i < K - 1 && room(bar, 1) && rnd() < much * 0.9) {
        const w = len >= 2 * beat && rnd() < 0.5 ? beat : beat / 2; let ok = good(i, P.m, n.a, n.a + w, P.m, n.m); for (let j = 0; ok && j < K - 1; j++) if (j !== i) { const x = sounding(V[j], n.a + 0.5); if (x && pos(x.m) === pos(n.m)) ok = false; }
        if (ok && add(k, [{ ...n, m: P.m, b: n.a + w, slS: true, tie: !words }, { ...n, a: n.a + w, src: null, slE: true }])) { take(bar); continue; }
      }
      // passing notes fill a third (in the bass also a fourth), late in the note
      if (joined && Math.abs(d) >= 3 && Math.abs(d) <= (i === K - 1 ? 5 : 4) && len >= beat && room(bar, 2) && rnd() < much) {
        const s = Math.sign(d), mid = []; for (let m = n.m + s; m !== N.m; m += s) if (sc2.has(pos(m))) mid.push(m); const w = len >= 2 * beat && mid.length === 1 ? beat : beat / 2, pick = mid.length === 1 ? mid : mid.length === 2 && len >= 1.5 * beat ? mid : [];
        const u = pick.length === 2 ? beat / 2 : w, st = n.b - u * pick.length;
        if (pick.length && st > n.a && pick.every((m, q) => good(i, m, st + q * u, st + (q + 1) * u, q ? pick[q - 1] : n.m, pick[q + 1] ?? N.m)) && add(k, [{ ...n, b: st, slS: true }, ...pick.map((m, q) => ({ ...n, m, a: st + q * u, b: st + (q + 1) * u, src: null, ...(q === pick.length - 1 ? { slE: true } : {}) }))])) { take(bar); continue; }
      }
      // a long tone moves to its neighbour and back while the melody rests on one
      const M = sounding(V[at], n.a + len / 2); if (len >= 3 * beat && i < K - 1 && room(bar + 1, 1) && M && M.b - M.a >= 2 * beat && rnd() < much * 0.8) {
        const up = [1, 2].map((x) => n.m + x).find((m) => sc2.has(pos(m))), dn = [1, 2].map((x) => n.m - x).find((m) => sc2.has(pos(m))), a = n.a + beat, x = [dn, up].find((m) => m != null && good(i, m, a, a + beat, n.m, n.m));
        if (x != null && add(k, [{ ...n, b: a, slS: true }, { ...n, m: x, a, b: a + beat, src: null }, { ...n, a: a + beat, src: null, slE: true }])) { take(bar + 1); continue; }
      }
      o.push(n);
    }
    V[i] = o;
  }
  return V;
}

/** parallel fifths and octaves between any two voices */
export function faults(voices) {
  const at = [...new Set(voices.flatMap((l) => l.map((n) => n.a)))].sort((a, b) => a - b); let bad = 0, prev = null; const ix = voices.map(() => 0);
  for (const t of at) {
    const now = voices.map((l, k) => { while (ix[k] < l.length && l[ix[k]].b <= t) ix[k]++; const n = l[ix[k]]; return n && n.a <= t ? n.m : null; });
    if (prev) for (let i = 0; i < now.length; i++) for (let j = i + 1; j < now.length; j++) { const a = prev[i], b = prev[j], c = now[i], d = now[j]; if (a == null || b == null || c == null || d == null || a === c || b === d || (c > a) !== (d > b)) continue; const x = Math.abs(a - b) % 12; if ((x === 7 || x === 0) && x === Math.abs(c - d) % 12) bad++; }
    prev = now;
  }
  return bad;
}

// ---------- accompaniments ----------
export const STYLE = { calm: 'Ruhig, gehaltene Akkorde', pulse: 'Akkord auf jedem Schlag', oompah: 'Bass und Akkord im Wechsel', arpeggio: 'Fließend, gebrochene Akkorde', ballad: 'Ballade', romantic: 'Romantisch, weite Bögen', pop: 'Pop, mit Vorziehern', gospel: 'Gospel, volle Akkorde', bossa: 'Bossa nova', swing: 'Swing mit laufendem Bass' };
/** two hands: { r, l } note lists. fill: melody, whose long notes get a little answer; loud: fuller with octaves */
export function accompaniment(sc, chords, style, { fill = null, loud = false, rnd = () => 0.5, from = 0 } = {}) {
  const R = [], Lh = [], end = chords.length ? chords[chords.length - 1].t + chords[chords.length - 1].len : 0, MS = measures(sc, end), minor = modeOf(sc, 0) === 'minor', e8 = DIV / 2; let prev = null, lastB = null;
  const put = (H, a, b, ms) => { if (b - a >= 6) for (const m of new Set(ms)) H.push({ m, a, b }); };
  // the bass goes the short way
  const bassNear = (ch) => { const p = pos(ch.b ?? ch.r), O = [24, 36, 48].map((o) => o + p).filter((m) => m >= 28 && m <= 52); const b = O.sort((x, y) => (lastB == null ? Math.abs(x - 40) - Math.abs(y - 40) : Math.abs(x - lastB) + Math.abs(x - 40) * 0.3 - Math.abs(y - lastB) - Math.abs(y - 40) * 0.3))[0]; lastB = b; return b; };
  chords.forEach((c, i) => {
    if (c.t < from) return; const Q = barAt(MS, c.t), beat = Q.beat, t0 = c.t, t1 = c.t + c.len, big = beat > DIV, b = bassNear(c.ch), N = chords[i + 1], last = !N, P = chordPcs(c.ch), v = voicing(c.ch, prev, 57, 76); prev = v;
    const five = [7, 6, 8].map((x) => bassOf({ r: c.ch.r }, 0) + x).map(pos).find((p) => P.has(p)), f = five == null ? b : [b + 12, b].map((x) => x - pos(x) + five).filter((x) => x > b && x - b < 13)[0] ?? b, tones = [...Array(40).keys()].map((x) => b + 5 + x).filter((m) => P.has(pos(m)) && m < 74), oct = b >= 43 ? [b - 12, b] : [b, b + 12];
    const full = loud ? [...v, ...(v[0] + 12 <= 79 ? [v[0] + 12] : [])] : v;
    if (last || style === 'calm') { put(R, t0, t1, full); put(Lh, t0, t1, loud || last ? oct : b + 12 <= 52 ? [b, b + 12] : [b]); return; }
    if (style === 'pulse') { for (let t = t0; t < t1; t += beat) put(R, t, Math.min(t1, t + beat), full); put(Lh, t0, t1, loud ? oct : [b]); return; }
    if (style === 'gospel') { // full chords, the bass steps to the next chord
      for (let t = t0, k = 0; t < t1; t += big ? beat / 3 : beat, k++) put(R, t, Math.min(t1, t + (big ? beat / 3 : beat)), k % (big ? 3 : 2) || !k ? full : full.slice(1)); const w = c.len >= 2 * beat ? beat : 0, nb = N ? pos((N.ch.b ?? N.ch.r) - b) : 0; put(Lh, t0, t1 - w, oct); if (w) { const st = nb && nb <= 6 ? 1 : -1, tgt = st > 0 ? b + nb : b - (12 - nb), S = scale(Q.key, minor); let x = tgt - st; while (!S.has(pos(x)) && Math.abs(x - tgt) < 3) x -= st; put(Lh, t1 - w, t1, nb ? [x] : oct); } return;
    }
    if (style === 'swing') { // walking bass: root, chord tones, then a half step into the next root; chords on the off beats
      const n = Math.max(1, Math.round((t1 - t0) / beat)), nx = N ? (() => { const p = pos(N.ch.b ?? N.ch.r); return [b - 7, b + 5].map((x) => { let m = x; while (pos(m) !== p) m++; return m; }).filter((m) => m >= 28 && m <= 52).sort((x, y) => Math.abs(x - b) - Math.abs(y - b))[0] ?? b; })() : b, up = nx >= b, w = [b]; const T = [...Array(25).keys()].map((x) => b - 12 + x).filter((m) => P.has(pos(m)) && m >= 28 && m <= 55 && m !== b).sort((x, y) => (up ? x - y : y - x)).filter((m) => (up ? m > b : m < b));
      for (let k = 1; k < n - 1; k++) w.push(T[(k - 1) % Math.max(1, T.length)] ?? b); if (n > 1) w.push(nx + (up ? -1 : 1) === w[w.length - 1] ? nx + (up ? 1 : -1) : nx + (up ? -1 : 1)); w.forEach((m, k) => put(Lh, t0 + k * beat, Math.min(t1, t0 + (k + 1) * beat), [m])); lastB = w[w.length - 1];
      for (let k = 0; k < n; k++) { const g = Math.round((t0 + k * beat - Q.start) / beat); if (g % 2 === 0 && !big) put(R, t0 + k * beat + e8 * (g % 4 ? 1 : 2) - (g % 4 ? 0 : 0), Math.min(t1, t0 + k * beat + e8 * (g % 4 ? 2 : 3)), v); else if (big) put(R, t0 + k * beat + (2 * beat) / 3, t0 + (k + 1) * beat, v); } return;
    }
    if (style === 'bossa' && !big) { const n = Math.round((t1 - t0) / DIV); for (let k = 0; k < n; k += 2) { put(Lh, t0 + k * DIV, t0 + k * DIV + 1.5 * DIV, [b]); if (k + 1 < n) put(Lh, t0 + (k + 1.5) * DIV, t0 + (k + 2) * DIV, [f]); } const bar2 = Q.m % 2; for (const x of bar2 ? [1, 2.5] : [0, 1.5, 3]) { const t = t0 + x * DIV; if (t < t1) put(R, t, Math.min(t1, t + (x === 1.5 || x === 1 ? 1.5 : 1) * DIV), v); } return; }
    if (style === 'pop' && !big) { const n = Math.round((t1 - t0) / DIV), H = n >= 4 ? [[0, 1.5], [1.5, 2.5], [2.5, 3.5], [3.5, 4]] : n === 3 ? [[0, 1.5], [1.5, 2.5], [2.5, 3]] : n === 2 ? [[0, 1.5], [1.5, 2]] : [[0, n]]; for (let o = 0; o + H[H.length - 1][1] <= n + 0.01; o += Math.max(1, H[H.length - 1][1])) H.forEach(([x, y]) => put(R, t0 + (o + x) * DIV, Math.min(t1, t0 + (o + y) * DIV), full)); if (n > 1) { put(Lh, t0, t0 + Math.min(1.5, n - 0.5) * DIV, oct); put(Lh, t0 + Math.min(1.5, n - 0.5) * DIV, t1, [b]); } else put(Lh, t0, t1, oct); return; }
    if (style === 'oompah') { const nb = Math.round(Q.len / beat); for (let t = t0; t < t1; t += beat) { const n = Math.round((t - Q.start) / beat), down = n === 0 || (nb === 4 && n === 2) || t === t0; if (big) { put(Lh, t, t + e8, [down ? b : f]); put(R, t + e8, t + 2 * e8, v); put(R, t + 2 * e8, t + 3 * e8, v); } else if (down) put(Lh, t, Math.min(t1, t + beat), [n === 2 && nb === 4 && t !== t0 ? f : b]); else put(R, t, Math.min(t1, t + beat), v); } return; }
    if (style === 'romantic' || style === 'arpeggio' || style === 'pop' || style === 'bossa') { // wide waves in the left hand, up and down again
      const n = Math.round((t1 - t0) / e8), wave = [b, f, ...tones.filter((m) => m > f + 2)].slice(0, style === 'romantic' ? 6 : 4), g = [...wave, ...wave.slice(1, -1).reverse()]; for (let k = 0; k < n; k++) put(Lh, t0 + k * e8, Math.min(t1, t0 + (k + 1) * e8), [g[(k % Math.max(big ? 6 : 8, 1)) % g.length]]);
      if (style === 'romantic' && c.len >= 2 * beat) { put(R, t0, t1 - beat, loud ? full : v); put(R, t1 - beat, t1, v.slice(-2)); } else put(R, t0, t1, full); return;
    }
    put(Lh, t0, t1, loud ? oct : [b]); for (let t = t0, k = 0; t < t1; t += e8, k++) put(R, t, Math.min(t1, t + e8), k % 2 ? v.slice(1) : [v[0]]);
  });
  // where the melody holds on, the right hand answers with a small figure above
  if (fill) for (const n of fill) { const Q = barAt(MS, n.a), beat = Q.beat, g = n.b - n.a; if (g < 3 * beat || beat > DIV || n.a < from) continue; const s = n.b - 2 * beat, c = chords.filter((x) => x.t <= s).pop(), P = c && chordPcs(c.ch); if (!P || rnd() > 0.7 || c.t + c.len < n.b) continue; const l = []; for (let m = 67; m < 88 && l.length < 5; m++) if (P.has(pos(m))) l.push(m); const F = rnd() < 0.5 ? [l[0], l[1], l[2], l[1]] : [l[2], l[1], l[0], l[1]]; for (let k = R.length - 1; k >= 0; k--) { if (R[k].a >= s && R[k].a < n.b) R.splice(k, 1); else if (R[k].b > s && R[k].a < s) R[k].b = s; } F.forEach((m, k) => R.push({ m, a: s + k * e8, b: s + (k + 1) * e8 })); }
  return { r: R, l: Lh };
}
