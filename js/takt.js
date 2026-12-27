// A bar that is being corrected by hand may be too long or too short for a while: it is worked on as a draft
// and only goes back into the piece when its values add up again. No DOM in here.
import { VKEY, evLen, layout, tupGroups, tupRatio, decompose, DUR, normKey, partKeyShift } from './editor.js';

const nom = (e) => { const b = DUR[e.d].div; let l = b, add = b; for (let i = 0; i < (e.dots || 0); i++) { add /= 2; l += add; } return l; };
// not rounded: three eighths of a triplet are exactly a quarter
export const exact = (e) => { if (e.gr) return 0; const r = tupRatio(e); return r ? (nom(e) * r[1]) / r[0] : nom(e); };
const sum = (l) => l.reduce((s, e) => s + exact(e), 0), copy = (x) => JSON.parse(JSON.stringify(x));
const plain = (e) => e.rest && !e.gr && !e.tup;

// a tone that is moved jumps over the other tones of its chord and does not melt into them
export function stepTone(n, others, dir, move) {
  const m0 = n.m; for (let i = 0; i < 40; i++) { const m = move(n.m, dir); if (m === n.m) break; n.m = m; if (!others.some((o) => o !== n && o.m === m)) return true; }
  n.m = m0; return false;
}

// the bar around event ei of list ev (staff gi, voice v)
// the other voices of a staff that have notes in bar m: they hold the bar, a gap in this voice needs no rest
export const beside = (L, gi, v, m) => L.pv.flatMap((pv, w) => (w !== v && (pv[gi] || []).some((q) => !q.e.rest && !q.e.gr && L.measAt(q.t + 0.01) === m) ? [w] : []));
const hidden = (len) => decompose(Math.round(len)).map((p) => ({ d: p.d, dots: p.dots || 0, rest: true, n: [], hid: true }));
// a voice is taken out of a bar in which another one has notes; the first voice always carries the bar, so the other one takes its place
export function dropVoice(sc, gi, v, m) {
  const L = layout(sc), W = beside(L, gi, v, m), st = L.staves[gi].s, at = (w) => { const q = L.pv[w][gi].find((z) => L.measAt(z.t + 0.01) === m); return q ? draft(sc, gi, w, st[VKEY[w]], q.ei) : null; }; if (!W.length) return null;
  const A = at(v), B = v ? null : at(W[0]); if (!A || (!v && !B)) return null;
  if (B) { const gap = Math.max(0, A.need - sum(B.ev)), late = L.pv[W[0]][gi].find((z) => z.ei === B.a).t - L.mStart[m]; st.ev.splice(A.a, A.z - A.a, ...(late > 0.5 ? hidden(late) : []), ...B.ev, ...(gap - late > 0.5 ? hidden(gap - late) : [])); st[VKEY[W[0]]].splice(B.a, B.z - B.a, ...hidden(sum(B.ev))); }
  else st[VKEY[v]].splice(A.a, A.z - A.a, ...hidden(sum(A.ev)));
  return { v: v ? W[0] : 0, ei: v ? at(W[0]).a : A.a };
}

// all notes of the bar in one voice, in the order in which they stand on the sheet. clean: nothing sounds together and the bar
// adds up, so it was one voice all along. wipe: the bars of the other voices, they become empty
export function joined(sc, gi, v, ei) {
  const L = layout(sc), st = L.staves[gi].s, sel = st[VKEY[v]][ei], m = draft(sc, gi, v, st[VKEY[v]], ei).m, Q = [], wipe = []; let D = null;
  L.pv.forEach((pv, w) => { const l = (pv[gi] || []).filter((q) => q.first && L.measAt(q.t + 0.01) === m); if (!l.length) return; const d = draft(sc, gi, w, st[VKEY[w]], l[0].ei); if (w) wipe.push(d); else D = d; l.forEach((q) => { if (!q.e.hid) Q.push({ e: copy(q.e), t: q.t, w, own: q.e === sel, no: Q.length }); }); });
  if (!D || !wipe.length || !Q.some((q) => q.w && !q.e.rest)) return null; const N = Q.filter((q) => !q.e.rest || q.e.gr), H = Q.filter((q) => !q.e.gr && !q.e.rest), bar = sc.scan && sc.scan.bars && sc.scan.bars[m], z = bar && bar.slice(3).find((q) => q[0] === gi), S = z ? (z[2] - z[1]) / 4 : 0, byX = S > 0 && H.every((q) => q.e.sx != null);
  // rests that are really printed go along when the bar needs them
  const R = Q.filter((q) => q.e.rest && !q.e.gr && (!byX || q.e.sx != null)), len = (l) => sum(l.map((q) => q.e)), use = (Math.abs(len([...N, ...R]) - D.need) < 0.6 ? [...N, ...R] : N).sort((a, b) => (byX && a.e.sx != null && b.e.sx != null ? a.e.sx - b.e.sx : a.t - b.t) || a.w - b.w || a.no - b.no);
  const near = (a, b) => (byX ? Math.abs(a.e.sx - b.e.sx) < S * 0.7 : Math.abs(a.t - b.t) < 0.6), out = []; let clean = true;
  for (const q of use) { const p = out[out.length - 1]; if (p && !p.e.rest && !q.e.rest && !p.e.gr && !q.e.gr && near(p, q)) { clean = false; if (Math.abs(exact(p.e) - exact(q.e)) < 0.6) { q.e.n.forEach((n) => { if (!p.e.n.some((o) => o.m === n.m)) p.e.n.push(n); }); p.e.n.sort((a, b) => a.m - b.m); p.own = p.own || q.own; continue; } } out.push(q); }
  D.ev = out.map((q) => q.e); D.i = Math.max(0, out.findIndex((q) => q.own)); D.wipe = wipe; D.oth = []; D.clean = clean && byX && !over(D); return D;
}
// another voice carries the bar: this one may stop before its end, the place stays empty
export const padded = (D) => { const g = D.need - sum(D.ev); return D.oth && D.oth.length && D.least == null && g > 0.5 && Math.abs(g / 3 - Math.round(g / 3)) < 0.03 ? [...D.ev, ...hidden(g)] : D.ev; };
export const blank = (D) => hidden(sum(D.ev));

export function draft(sc, gi, v, ev, ei) {
  const L = layout(sc), T = []; let t = 0; ev.forEach((e, i) => { T[i] = t; t += evLen(e); }); T[ev.length] = t;
  const m = L.measAt(T[ei] + 0.01), from = L.mStart[m], end = from + L.mLen[m];
  let a = ei, z = ei + 1; while (a > 0 && T[a - 1] >= from - 0.5) a--; while (z < ev.length && T[z] < end - 0.5) z++;
  while (z < ev.length && ev[z - 1].gr && !ev[z].gr) z--; // grace notes before the next bar line belong to the note behind it
  if (z <= ei) z = ei + 1;
  const open = z >= ev.length && T[z] < end - 0.5; // the voice stops within this bar
  return { gi, v, m, a, z, need: Math.round(Math.max(end, T[z]) - T[a]), least: open && v ? 0 : null, oth: beside(L, gi, v, m), ev: copy(ev.slice(a, z)), old: JSON.stringify(ev.slice(a, z)), i: ei - a, ni: null, undo: [] };
}
// > 0: too long, < 0: too short, 0: fits
export function over(D) {
  const d = sum(D.ev) - D.need; if (Math.abs(d) < 0.6) return 0; if (d < 0 && (D.least != null || (D.oth && D.oth.length))) return 0; return d;
}
const NAMES = [[192, 'Ganze'], [144, 'punktierte Halbe'], [96, 'Halbe'], [72, 'punktierte Viertel'], [48, 'Viertel'], [36, 'punktierte Achtel'], [32, 'Triolen-Viertel'], [24, 'Achtel'], [18, 'punktierte Sechzehntel'], [16, 'Triolen-Achtel'], [12, 'Sechzehntel'], [8, 'Triolen-Sechzehntel'], [6, 'Zweiunddreißigstel'], [3, 'Vierundsechzigstel']];
export function howMuch(d) {
  const x = Math.abs(d), n = NAMES.find(([l]) => Math.abs(l - x) < 0.6); if (n) return 'eine ' + n[1];
  for (const [l, w] of [[48, 'Viertel'], [24, 'Achtel'], [16, 'Triolen-Achtel'], [12, 'Sechzehntel'], [8, 'Triolen-Sechzehntel'], [6, 'Zweiunddreißigstel'], [3, 'Vierundsechzigstel']]) if (Math.abs(x / l - Math.round(x / l)) < 0.03) return `${Math.round(x / l)} ${w}`;
  return 'ein Stück';
}
export const says = (d) => (d > 0 ? `${howMuch(d).replace(/^e/, 'E')} zu viel im Takt` : `Im Takt fehlt noch ${howMuch(d)}`).replace(/fehlt noch (\d)/, 'fehlen noch $1');

// the room at the end of the bar: fill it with rests, or shorten the rests that stand there. false: not possible
export function canFit(D) { const d = over(D); if (!d) return false; if (Math.abs(d / 3 - Math.round(d / 3)) > 0.03) return false; if (d < 0) return true; let s = 0; for (let i = D.ev.length - 1; i > 0 && plain(D.ev[i]); i--) s += exact(D.ev[i]); return s >= d - 0.6; }
function fit(D) {
  if (!canFit(D)) return; let d = Math.round(over(D)), got = 0; if (d > 0) while (got < d) got += exact(D.ev.pop());
  D.ev.push(...decompose(d > 0 ? got - d : -d).map((p) => ({ d: p.d, dots: p.dots || 0, rest: true, n: [] }))); D.i = Math.min(D.i, D.ev.length - 1);
}
// several notes and rests next to each other: D.r = [from, to], D.anc = where the selection began
export function span(D) { return D.r ? [D.r[0], Math.min(D.r[1], D.ev.length - 1)] : [D.i, D.i]; }
export function reach(D, i) { D.anc ??= D.i; D.i = Math.max(0, Math.min(D.ev.length - 1, i)); D.r = [Math.min(D.anc, D.i), Math.max(D.anc, D.i)]; D.ni = null; }
export function single(D) { D.r = null; D.anc = null; }
// a copy has the notes and values, not the place on the sheet, words or bows of the original
const twin = (e) => ({ d: e.d, dots: e.dots || 0, ...(e.tup ? { tup: copy(e.tup) } : {}), ...(e.gr ? { gr: copy(e.gr) } : {}), ...(e.tie ? { tie: true } : {}), rest: !!e.rest, n: (e.n || []).map((q) => ({ m: q.m, p: q.p || 0 })) });
// two neighbouring notes change places: syllables and the ends of bows stay where they are, a clef stays in front
export function keepPlace(ev, a, b) {
  const x = ev[a[1]], y = ev[b[1]], swap = (k) => { const q = x[k]; if (y[k] == null) delete x[k]; else x[k] = y[k]; if (q == null) delete y[k]; else y[k] = q; };
  if (a[0] === a[1] && b[0] === b[1] && !x.rest && !y.rest) for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) if (/^ly(r|\d)$/.test(k) || k === 'slS' || k === 'slE' || k === 'bm') swap(k);
  const cl = ev[a[0]].clef; if (cl != null) { delete ev[a[0]].clef; if (ev[b[0]].clef == null) ev[b[0]].clef = cl; }
}
// H: { fifths, move(m, steps), acc(n, a), ref() } – what the editor knows about pitches. Returns a word when it does not work
export function apply(D, op, val, H) {
  const ev = D.ev, e = ev[D.i], sel = D.ni != null && e.n[D.ni] ? [e.n[D.ni]] : e.n;
  if (op === 'undo') { const u = D.undo.pop(); if (u) { D.ev = JSON.parse(u.ev); D.i = u.i; D.ni = u.ni; D.r = u.r; D.anc = u.anc; } return ''; }
  const before = { ev: JSON.stringify(ev), i: D.i, ni: D.ni, r: D.r, anc: D.anc }, [a0, b0] = span(D), many = b0 > a0, G = ev.slice(a0, b0 + 1), one = D.ni != null ? sel[0] : null; let say = '';
  const sort = () => { e.n.sort((x, y) => x.m - y.m); e.n = e.n.filter((n, i) => !i || n.m !== e.n[i - 1].m || n === one); if (one) D.ni = e.n.indexOf(one); };
  if (op === 'dup') { // in front of or behind the marked notes; the copy is marked then
    const c = G.map(twin), z = c[c.length - 1], l = G[G.length - 1], back = +val > 0; if (l.tie) { if (back) delete l.tie; else delete z.tie; }
    ev.splice(back ? b0 + 1 : a0, 0, ...c); const s = back ? b0 + 1 : a0; D.i = s + c.length - 1; D.ni = null; if (many) { D.anc = s; D.r = [s, D.i]; }
  } else if (op === 'del' && D.oth && D.oth.length && !G.some((q) => q.gr || (q.tup && !q.rest)) && !(one && e.n.length > 1)) {
    // another voice goes through the bar: what is deleted leaves its place empty, nothing moves
    G.forEach((q) => { for (const k of Object.keys(q)) if (!['d', 'dots', 'tup', 'sx'].includes(k)) delete q[k]; q.rest = true; q.n = []; q.hid = true; }); single(D); D.ni = null;
    const near = ev.map((q, i) => [q, Math.abs(i - a0) - (i > a0 ? 0.5 : 0), i]).filter(([q]) => !q.hid).sort((x, y) => x[1] - y[1])[0]; if (near) D.i = near[2];
  } else if (many && (op === 'up' || op === 'down')) { const dir = op === 'up' ? 1 : -1; G.forEach((q) => { q.n.forEach((n) => { n.m = H.move(n.m, dir); n.p = 0; }); q.n = q.n.filter((n, i) => !i || n.m !== q.n[i - 1].m); }); }
  else if (many && op === 'd') G.forEach((q) => { q.d = val; q.dots = 0; });
  else if (many && op === 'dot') { const on = G.some((q) => !q.dots && q.d !== 'x'); G.forEach((q) => { q.dots = on && q.d !== 'x' ? 1 : 0; }); }
  else if (many && op === 'rest') { const on = G.some((q) => !q.rest); if (!on) return 'Das sind schon Pausen.'; G.forEach((q) => { q.rest = true; q.n = []; delete q.tie; }); }
  else if (many && op === 'del') { if (G.length >= ev.length) return 'Ein Takt braucht mindestens eine Note oder Pause.'; ev.splice(a0, G.length); D.i = Math.min(a0, ev.length - 1); D.ni = null; single(D); }
  else if (many && op === 'mv') { const j = a0 + +val; if (j < 0 || b0 + +val >= ev.length) return ''; ev.splice(a0, G.length); ev.splice(j, 0, ...G); D.i += +val; D.anc += +val; D.r = [j, b0 + +val]; }
  else if (op === 'up' || op === 'down') { const dir = op === 'up' ? 1 : -1; if (one) { stepTone(one, e.n, dir, H.move); one.p = 0; } else e.n.forEach((n) => { n.m = H.move(n.m, dir); n.p = 0; }); sort(); }
  else if (op === 'acc') { const was = sel.map((n) => ({ ...n })); sel.forEach((n) => H.acc(n, +val)); if (one && e.n.some((n) => n !== one && n.m === one.m)) { Object.assign(one, was[0]); say = 'Diesen Ton hat der Akkord schon.'; } sort(); }
  else if (op === 'd') { e.d = val; e.dots = 0; }
  else if (op === 'dot') e.dots = e.dots || e.d === 'x' ? 0 : 1;
  else if (op === 't3') {
    if (!val) { const g = tupGroups(ev); let a = D.i, b = D.i; while (a > 0 && !(g[a] && g[a].start) && (ev[a - 1].tup || ev[a - 1].gr)) a--; while (ev[b + 1] && !(g[b] && g[b].stop) && (ev[b + 1].tup || ev[b + 1].gr)) b++; for (let i = a; i <= b; i++) { delete ev[i].tup; delete ev[i].tl; } }
    else if (e.tup) { e.d = val; e.dots = 0; } // one note of the group: quarter and eighth in one triplet
    else for (let i = D.i, n = 0; i < ev.length && n < 3; i++) { if (ev[i].gr) continue; if (ev[i].tup) break; ev[i].d = val; ev[i].dots = 0; ev[i].tup = true; n++; }
  } else if (op === 'rest') { e.rest = !e.rest; e.n = e.rest ? [] : [{ m: H.ref(), p: 0 }]; delete e.tie; delete e.hid; D.ni = null; }
  else if (op === 'tone') { const n = { m: e.n[e.n.length - 1].m, p: 0 }; stepTone(n, e.n, 1, (m) => H.move(m, 2)); e.n.push(n); D.ni = e.n.length - 1; }
  else if (op === 'ins') { const n = { d: e.d, dots: e.dots || 0, ...(e.tup ? { tup: e.tup } : {}), rest: false, n: e.rest ? [{ m: H.ref(), p: 0 }] : e.n.map((q) => ({ m: q.m, p: q.p || 0 })) }; ev.splice(D.i + 1, 0, n); D.i++; D.ni = null; }
  else if (op === 'insr') { ev.splice(D.i, 0, { d: e.d, dots: e.dots || 0, ...(e.tup ? { tup: e.tup } : {}), rest: true, n: [] }); D.ni = null; }
  else if (op === 'mv') { // words, bows and a clef stay at their place; a triplet moves as a whole and is not torn apart
    const g = tupGroups(ev), grp = (i) => { let a = i, b = i; if (ev[i].tup) { while (a > 0 && !(g[a] && g[a].start) && ev[a - 1].tup) a--; while (ev[b + 1] && !(g[b] && g[b].stop) && ev[b + 1].tup) b++; } return [a, b]; };
    const A = grp(D.i), k = D.i + +val; if (!ev[k]) return +val < 0 ? 'Davor steht nichts mehr.' : 'Danach kommt nichts mehr.'; const inside = k >= A[0] && k <= A[1], a = inside ? [D.i, D.i] : A, t = +val < 0 ? a[0] - 1 : a[1] + 1; if (!ev[t]) return 'Weiter geht es hier nicht.'; const b = inside ? [k, k] : grp(t), [x, y] = +val < 0 ? [b, a] : [a, b];
    keepPlace(ev, x, y); ev.splice(x[0], y[1] - x[0] + 1, ...ev.slice(y[0], y[1] + 1), ...ev.slice(x[0], x[1] + 1)); D.i = ev.indexOf(e); }
  else if (op === 'tie') { const nx = ev[D.i + 1]; if (e.tie) delete e.tie; else if (nx && !nx.rest && e.n.every((n) => nx.n.some((q) => q.m === n.m))) e.tie = true; else return 'Ein Haltebogen braucht danach dieselbe Note.'; }
  else if (op === 'del') { if (one && e.n.length > 1) e.n.splice(D.ni, 1); else if (ev.length > 1) { ev.splice(D.i, 1); D.i = Math.min(D.i, ev.length - 1); } else return 'Das ist die letzte Note im Takt.'; D.ni = null; }
  else if (op === 'fit') { fit(D); D.ni = null; single(D); }
  else return '';
  D.ev.forEach((q, i) => { delete q.tl; const nx = D.ev[i + 1]; if (q.tie && nx && (nx.rest || !q.n.some((n) => nx.n.some((o) => o.m === n.m)))) delete q.tie; });
  // places that were left empty give way to longer notes
  for (let more = over(D), i = D.ev.length - 1; more > 0.6 && i >= 0; i--) { const q = D.ev[i]; if (!q.hid || i === D.i || q.tup) continue; const l = exact(q), left = Math.max(0, l - more), n = left > 0.5 ? hidden(left) : []; if (Math.abs(left / 3 - Math.round(left / 3)) > 0.03) continue; D.ev.splice(i, 1, ...n); if (D.i > i) D.i += n.length - 1; more -= l - left; }
  D.undo.push(before); return say;
}
// a little piece with just this bar, for the picture
export function picture(sc, D, side = {}) {
  const L = layout(sc), own = L.staves[D.gi], [beats, beatType] = L.mTime[D.m], full = Math.max(6, Math.round(sum(D.ev))), len = D.oth && D.oth.length ? Math.max(full, Math.round(L.mLen[D.m])) : full; let clef = own.s.clef, t = 0;
  for (const e of own.s.ev || []) { if (e.clef && t <= L.mStart[D.m] + 0.5) clef = e.clef; t += evLen(e); if (t > L.mStart[D.m] + 0.5) break; }
  const ev = copy(D.ev), st = {}, idx = {}; // idx: which event of the piece a note of another voice is
  ev.forEach((e) => { delete e.clef; delete e.chord; });
  if (len > full) ev.push(...hidden(len - full));
  // the other voices stay in the picture
  for (const w of D.oth || []) { if (side && side[w]) { st[VKEY[w]] = copy(side[w].ev); const g = len - sum(st[VKEY[w]]); if (g > 0.5) st[VKEY[w]].push(...hidden(g)); continue; } const l = L.pv[w][D.gi].filter((q) => L.measAt(q.t + 0.01) === D.m), late = l[0].t - L.mStart[D.m]; idx[w] = [...(late > 0.5 ? hidden(late).map(() => -1) : []), ...l.map((q) => q.ei)]; st[VKEY[w]] = [...(late > 0.5 ? hidden(late) : []), ...l.map((q) => { const e = { ...copy(q.e), ...(q.e.tup || q.e.gr ? {} : { d: q.d, dots: q.dots }) }; for (const k of ['clef', 'chord', 'dyn', 'hp', 'hpE', 'ped', 'pedE', 'txt', 'reh', 'gliss', 'slS', 'slE', ...(q === l[l.length - 1] ? ['tie'] : [])]) delete e[k]; for (const k of Object.keys(e)) if (/^ly(r|\d)$/.test(k)) delete e[k]; return e; })]; const g = len - sum(st[VKEY[w]]); if (g > 0.5) st[VKEY[w]].push(...hidden(g)); }
  st[VKEY[D.v]] = ev; const at = st.ev ? D.v : 0; if (!st.ev) { st.ev = ev; if (D.v) delete st[VKEY[D.v]]; }
  return { title: '', beats, beatType, fifths: normKey((L.mKey[D.m] || 0) + partKeyShift(sc, own.pi)), tempo: 100, pickup: len, meas: {}, parts: [{ name: '', prog: 0, staves: [{ clef, ...st }] }], draftVoice: at, voiceOf: VKEY.map((k, w) => (!st[k] ? null : !w && at !== D.v ? D.v : w)), idx };
}
