// Bigger operations on a score: chords spread over staves and gathered again, voices exchanged, notes with something in common,
// words out of and into the notes as plain text, tidying up. All of them work on the editor model; nothing here touches the page.
import { VKEY, layout, evLen, putAt, openAt, restsFrom, asRests, decompose, decomposeAt, measures, spanLen, fixSlurs, lyrOf, measNo, tupGroups } from './editor.js';
import { syl } from './verses.js';

const copy = (o) => JSON.parse(JSON.stringify(o)), LYR = ['lyr', 'ly2', 'ly3', 'ly4', 'ly5', 'ly6'];
const MARKS = [...LYR, 'dyn', 'hp', 'hpE', 'ch', 'fb', 'txt', 'txtBelow', 'fn', 'ped', 'pedE', 'ott', 'ottE', 'rp'];
export const lists = (sc) => { const o = []; let gi = 0; for (const p of sc.parts) for (const s of p.staves) { VKEY.forEach((k, v) => { if (v === 0 || s[k]) o.push({ gi, v, s, ev: s[k] }); }); gi++; } return o; };
const staves = (sc) => sc.parts.flatMap((p) => p.staves);
/** what stands between two times in one voice (copies); a voice that is too short counts as rests */
function piece(sc, ev, t0, t1) { const e = copy(ev || []); tupGroups(e); const a = openAt(sc, e, t0), b = openAt(sc, e, t1); return e.slice(a, b); }
function put(sc, s, v, t0, t1, evs) {
  const k = VKEY[v], ev = s[k] || (s[k] = []), a = openAt(sc, ev, t0), len = evs.reduce((q, e) => q + evLen(e), 0); if (len < t1 - t0) evs = [...evs, ...asRests(decompose(t1 - t0 - len))];
  putAt(sc, ev, a, evs); fixSlurs(ev); if (v && !ev.some((e) => !e.rest)) delete s[k];
}
const notes = (ev) => ev.some((e) => !e.rest);
const bare = (e) => { const q = copy(e); for (const k of MARKS) delete q[k]; return q; };

/** the chords (or voices) of one staff, one note per staff: the highest stays, the others go below; missing staves are added */
export function explode(sc, gi, m0, m1) {
  const L = layout(sc), t0 = L.mStart[m0], t1 = L.mStart[m1] + L.mLen[m1], S = staves(sc)[gi], V = VKEY.map((k) => piece(sc, S[k], t0, t1)).filter((e, v) => v === 0 || notes(e)), byVoice = V.length > 1;
  const rows = byVoice ? V : Array.from({ length: Math.max(1, ...V[0].filter((e) => !e.gr).map((e) => e.n.length)) }, (_, k) => V[0].map((e) => { const q = k ? bare(e) : copy(e); if (e.rest) return q; const n = [...e.n].sort((a, b) => b.m - a.m); q.n = [copy(n[Math.min(k, n.length - 1)])]; if (k) for (const l of LYR) if (e[l]) q[l] = e[l]; return q; }));
  if (rows.length < 2) return { n: 1 };
  const x = L.staves[gi], name = sc.parts[x.pi].name; let added = 0;
  while (staves(sc).length < gi + rows.length) { sc.parts.push({ name: `${name || 'Stimme'} ${sc.parts.length - x.pi + 1}`, staves: [{ clef: S.clef, ev: [] }] }); added++; }
  const T = staves(sc); rows.forEach((r, k) => put(sc, T[gi + k], 0, t0, t1, r)); for (let v = 1; v < VKEY.length; v++) if (S[VKEY[v]]) put(sc, S, v, t0, t1, asRests(decompose(t1 - t0)));
  return { n: rows.length, added };
}
/** several staves into the first of them: as chords when the rhythm is the same, otherwise as voices */
export function implode(sc, gi, gi1, m0, m1) {
  const L = layout(sc), t0 = L.mStart[m0], t1 = L.mStart[m1] + L.mLen[m1], T = staves(sc).slice(gi, gi1 + 1), V = T.flatMap((s) => VKEY.map((k) => piece(sc, s[k], t0, t1))).filter((e) => notes(e));
  if (V.length < 2) return { n: V.length }; const sig = (r) => r.map((e) => `${e.d}${e.dots}${e.tup || ''}${e.rest ? 'r' : ''}${e.gr ? 'g' : ''}`).join(' '), same = V.every((r) => sig(r) === sig(V[0]));
  if (!same && V.length > 4) return { n: V.length, many: true };
  if (same) { const out = copy(V[0]); V.slice(1).forEach((r) => r.forEach((e, i) => { for (const n of e.n) if (!out[i].n.some((q) => q.m === n.m)) out[i].n.push(copy(n)); out[i].n.sort((a, b) => a.m - b.m); })); put(sc, T[0], 0, t0, t1, out); for (let v = 1; v < VKEY.length; v++) if (T[0][VKEY[v]]) put(sc, T[0], v, t0, t1, asRests(decompose(t1 - t0))); return { n: V.length, chords: true }; }
  V.forEach((r, v) => put(sc, T[0], v, t0, t1, v ? r.map((e) => { const q = copy(e); for (const k of LYR) delete q[k]; return q; }) : r)); return { n: V.length };
}
export function swapVoices(sc, gi, m0, m1, a = 0, b = 1) {
  const L = layout(sc), t0 = L.mStart[m0], t1 = L.mStart[m1] + L.mLen[m1], S = staves(sc)[gi], A = piece(sc, S[VKEY[a]], t0, t1), B = piece(sc, S[VKEY[b]], t0, t1); if (!notes(A) && !notes(B)) return false;
  put(sc, S, a, t0, t1, B); put(sc, S, b, t0, t1, A); return true;
}
/** the chosen notes into another voice of their staff; false when something else sounds there at the time */
export function toVoice(sc, items, v) {
  const by = new Map(); for (const s of items) if ((s.v || 0) !== v) { const k = s.gi + ':' + (s.v || 0); (by.get(k) || by.set(k, []).get(k)).push(s.ei); }
  if (!by.size) return { ok: false }; const T = staves(sc), jobs = [];
  for (const [k, l] of by) {
    const [gi, w] = k.split(':').map(Number), ev = T[gi][VKEY[w]], g = tupGroups(ev), all = new Set(l); for (const i of l) if (ev[i].tup && g[i]) { let a = i, b = i; while (a > 0 && !g[a].start) a--; while (b < ev.length - 1 && !g[b].stop) b++; for (let q = a; q <= b; q++) all.add(q); }
    const idx = [...all].sort((a, b) => a - b); for (const i of idx) { const t = spanLen(ev, 0, i - 1), n = evLen(ev[i]); if (!ev[i].rest && notes(piece(sc, T[gi][VKEY[v]], t, t + n))) return { ok: false, taken: true }; }
    jobs.push({ gi, w, idx });
  }
  let n = 0; for (const { gi, w, idx } of jobs) { const ev = T[gi][VKEY[w]], run = []; for (const i of idx) { const l = run[run.length - 1]; if (l && l[l.length - 1] === i - 1) l.push(i); else run.push([i]); }
    const cut = run.map((r) => { const t = spanLen(ev, 0, r[0] - 1), e = r.map((i) => copy(ev[i])); return { t, e, len: e.reduce((q, x) => q + evLen(x), 0) }; }); for (const c of cut) { put(sc, T[gi], v, c.t, c.t + c.len, c.e); n += c.e.filter((e) => !e.rest).length; }
    for (const c of cut) put(sc, T[gi], w, c.t, c.t + c.len, asRests(decompose(c.len))); }
  return { ok: true, n };
}

/** notes that have something in common with the given one. how: which things must be the same or present; where: a filter (gi, v, m) */
export function similar(sc, e0, n0, how, where = () => true) {
  const L = layout(sc), out = [], art = (e) => [...(e.art || [])].sort().join(); for (const { gi, v, ev } of lists(sc)) {
    let t = 0; ev.forEach((e, ei) => {
      const m = L.measAt(t); t += evLen(e); if (!where(gi, v, m) || !!e.rest !== !!(how.rest || (e0 && e0.rest && !how.any))) return;
      if (how.len && (e.d !== e0.d || (e.dots || 0) !== (e0.dots || 0) || (e.tup || 0) !== (e0.tup || 0) || !!e.gr !== !!e0.gr)) return; if (how.art && art(e) !== art(e0)) return; if (how.chord && !(e.n.length > 1)) return; if (how.lyr && !LYR.some((k) => e[k])) return; if (how.dyn && !(e.dyn || e.hp)) return;
      if (how.pitch || how.name) { const h = e.n.map((n, ni) => ((how.pitch ? n.m === n0.m : n.m % 12 === n0.m % 12) ? ni : -1)).filter((q) => q >= 0); if (!h.length) return; if (h.length < e.n.length) { h.forEach((ni) => out.push({ gi, v, ei, ni })); return; } } out.push({ gi, v, ei });
    }); } return out;
}

export const STRIP = [['lyr', 'Liedtext', LYR], ['ch', 'Akkordsymbole und Generalbass', ['ch', 'fb']], ['dyn', 'Lautstärke und Gabeln', ['dyn', 'hp', 'hpE']], ['art', 'Artikulation und Verzierungen', ['art', 'trem']], ['sl', 'Bindebögen', ['slS', 'slE']], ['fing', 'Fingersätze', ['fing']], ['txt', 'Texte und Angaben', ['txt', 'txtBelow']], ['ped', 'Pedalzeichen', ['ped', 'pedE']], ['ott', 'Oktavklammern', ['ott', 'ottE']], ['look', 'Notenköpfe und Farben', ['hd', 'col']]];
export function strip(sc, what, where = () => true) {
  const keys = STRIP.filter((q) => what.includes(q[0])).flatMap((q) => q[2]), L = layout(sc); let n = 0;
  for (const { gi, v, ev } of lists(sc)) { let t = 0; ev.forEach((e) => { const m = L.measAt(t); t += evLen(e); if (where(gi, v, m)) for (const k of keys) if (k in e) { delete e[k]; n++; } }); fixSlurs(ev); } return n;
}

/** tied notes of one pitch and rests next to each other become as few note values as the beats allow. Returns how many signs are gone */
export function regroup(sc, where = () => true) {
  const L = layout(sc), total = L.mStart[L.nMeas - 1] + L.mLen[L.nMeas - 1], MS = measures(sc, total + 1), own = [...MARKS, 'art', 'slS', 'slE', 'gl', 'trem', 'fing'], tone = (e) => e.n.map((n) => n.m).sort().join(); let gone = 0;
  for (const { gi, v, ev } of lists(sc)) {
    let t = 0; for (let i = 0; i < ev.length;) {
      const e = ev[i], m = L.measAt(t); let j = i, len = evLen(e); const plain = (x) => x && !x.tup && !x.gr && !x.trS && !x.trE && !x.sl;
      if (plain(e) && where(gi, v, m)) while (plain(ev[j + 1]) && L.measAt(t + len) === m && !!ev[j + 1].rest === !!e.rest && !!ev[j + 1].hid === !!e.hid && (e.rest ? !own.some((k) => ev[j + 1][k]) : ev[j].tie && tone(ev[j + 1]) === tone(e) && !own.some((k) => k !== 'slE' && k !== 'hpE' && k !== 'pedE' && k !== 'ottE' && ev[j + 1][k]) && !own.some((k) => /E$/.test(k) && ev[j][k]))) { j++; len += evLen(ev[j]); }
      if (j > i) {
        const parts = decomposeAt(t, len, MS, !!e.rest); if (parts.length < j - i + 1) {
          const last = ev[j]; ev.splice(i, j - i + 1, ...parts.map((p, k) => { const q = k ? { ...copy({ rest: e.rest, n: e.n, ...(e.hid ? { hid: true } : {}), ...(e.hd ? { hd: e.hd } : {}), ...(e.col ? { col: e.col } : {}) }) } : copy(e); q.d = p.d; q.dots = p.dots; delete q.tie; for (const z of ['slE', 'hpE', 'pedE', 'ottE']) { delete q[z]; if (k === parts.length - 1 && (last[z] || (e[z] && last === e))) q[z] = last[z]; } if (!e.rest && (k < parts.length - 1 || last.tie)) q.tie = true; return q; })); gone += j - i + 1 - parts.length; j = i + parts.length - 1;
        }
      }
      for (let k = i; k <= j; k++) t += evLen(ev[k]); i = j + 1;
    }
  } return gone;
}
/** one bar becomes two at the time t (from its beginning); false when that is not possible */
export function splitBar(sc, m, t) {
  const L = layout(sc), len = L.mLen[m]; if (!(t > 0 && t < len) || (m === 0 && L.pickup)) return false; const M = sc.meas || {}, N = {}; for (const [k, a] of Object.entries(M)) N[+k > m ? +k + 1 : k] = a;
  const a = { ...(N[m] || {}) }, b = { cad: len - t }; if (a.bar && a.bar !== 'repS') { b.bar = a.bar === 'repSE' ? 'repE' : a.bar; if (a.bar === 'repSE') a.bar = 'repS'; else delete a.bar; } for (const k of ['volta']) if (a[k]) b[k] = a[k]; a.cad = t; N[m] = a; N[m + 1] = b; sc.meas = N; return true;
}
/** the same instruments, metre, key and page, without a note */
export function blankLike(sc) {
  const o = copy(sc); for (const k of ['scan', 'pickup', 'meas', 'verses', 'composer', 'lyricist', 'arranger', 'copyright', 'subtitle', 'no0', 'work', 'opus', 'muted', 'tempoText', 'flow', 'meta']) delete o[k]; o.composer = ''; o.title = 'Neues Stück'; for (const p of o.parts) p.staves = p.staves.map((s) => { const q = { ...s, ev: [] }; for (const k of VKEY.slice(1)) delete q[k]; return q; }); return o;
}

// ----- words as plain text -----
export const sung = (ev) => { const o = []; let tie = false, bow = false; ev.forEach((e) => { if (e.gr) return; if (e.rest) { tie = false; return; } const go = tie || (bow && !lyrOf(e)); if (e.slE) bow = false; if (!go) o.push(e); tie = !!e.tie; if (e.slS) bow = true; }); return o; };
export function wordsOf(ev, verse = 1) { let t = ''; for (const e of ev) { const s = !e.rest && lyrOf(e, verse); if (s) t += /-$/.test(s) ? s.slice(0, -1) : s + ' '; } return t.replace(/\u00a0/g, ' ').trim(); }
/** the text onto the notes from place `from` on: one syllable for every note that begins anew (tied notes and the inside of a bow are passed over) */
export function wordsTo(ev, text, verse = 1, from = 0, whole = true) {
  const k = verse === 1 ? 'lyr' : 'ly' + verse, S = text.replace(/\s*\n+\s*/g, ' ').split(/\s+/).filter(Boolean).some((w) => /\p{L}-\p{L}/u.test(w)) ? text.trim().split(/\s+/).flatMap((w) => { const p = w.split('-').filter(Boolean); return p.map((s, i) => s + (i < p.length - 1 ? '-' : '')); }) : syl(text), N = sung(ev).filter((e) => ev.indexOf(e) >= from);
  if (whole) ev.forEach((e, i) => { if (i >= from) delete e[k]; }); let n = 0; for (const e of N) { if (n >= S.length) break; if (S[n] !== '_') e[k] = S[n]; n++; } return { have: S.length, set: n, room: N.length };
}

/** empty bars at the end go; answers how many */
export function trimEnd(sc) {
  const L = layout(sc); let last = 0; for (const { ev } of lists(sc)) { let t = 0; for (const e of ev) { if (!e.rest) last = Math.max(last, t + 1); t += evLen(e); } } if (!last) return 0;
  let m = L.nMeas - 1; while (m > 0 && L.mStart[m] >= last) m--; const n = L.nMeas - 1 - m; if (!n) return 0; const end = L.mStart[m] + L.mLen[m];
  for (const { ev } of lists(sc)) { const i = ev.reduce((q, e) => q + evLen(e), 0) > end ? openAt(sc, ev, end) : ev.length; ev.splice(i); }
  let bar = null; for (const k of Object.keys(sc.meas || {})) if (+k > m) { if (sc.meas[k].bar) bar = sc.meas[k].bar; delete sc.meas[k]; } if (bar && !((sc.meas || {})[m] || {}).bar) (sc.meas || (sc.meas = {}))[m] = { ...(sc.meas[m] || {}), bar }; return n;
}
/** rehearsal marks in order again: letters, numbers or the number of the bar */
export function renumber(sc, how = 'abc') { const L = layout(sc), M = Object.keys(sc.meas || {}).map(Number).filter((k) => sc.meas[k].reh).sort((a, b) => a - b); M.forEach((m, i) => { sc.meas[m] = { ...sc.meas[m], reh: how === '123' ? String(i + 1) : how === 'bar' ? String(measNo(L, m)) : (i > 25 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + (i % 26)) }; }); return M.length; }
/** notes of the clipboard twice or half as long */
export function stretch(rows, f) { const D = 'whqestx', out = copy(rows); for (const r of out) for (const e of r.ev) { const k = D.indexOf(e.d) - (f > 1 ? 1 : -1); if (k < 0 || k >= D.length) return null; e.d = D[k]; } return out; }

/** which staff plays in which bar, with the marks above: the overview of a piece */
export function overview(sc) {
  const L = layout(sc), rows = L.staves.map((x) => ({ name: sc.parts[x.pi].name || `Stimme ${x.pi + 1}`, on: new Array(L.nMeas).fill(0) })); for (const { gi, ev } of lists(sc)) { let t = 0; for (const e of ev) { if (!e.rest) rows[gi].on[L.measAt(t)] += e.n.length; t += evLen(e); } }
  const M = sc.meas || {}, marks = []; for (let m = 0; m < L.nMeas; m++) { const a = M[m] || {}, l = [a.head, a.reh, a.tempoText || (a.tempo && '♩ = ' + a.tempo), a.time && a.time.join('/'), a.key != null && 'Tonart'].filter(Boolean); if (l.length) marks.push([m, l.join(' · '), !!(a.reh || a.head)]); } return { n: L.nMeas, rows, marks, no: (m) => measNo(L, m) };
}

// ----- names and colours in the note heads -----
const HUE = ['#d92b2b', '#e0562a', '#e8871e', '#c9a400', '#9aa800', '#3f9e3a', '#17967a', '#1286b8', '#2f62d0', '#5b45c9', '#8a3bbd', '#c23a8c'];
/** osmd: the drawn sheet; opt: { names, colors }; name(midi): what is written into the head */
export function heads(osmd, { names = false, colors = false }, name) {
  const gs = osmd && osmd.GraphicSheet; if (!gs) return; const NS = 'http://www.w3.org/2000/svg';
  for (const row of gs.MeasureList || []) for (const gm of row || []) for (const se of (gm && gm.staffEntries) || []) for (const ve of se.graphicalVoiceEntries || []) for (const gn of ve.notes || []) {
    const sn = gn.sourceNote; if (!sn || !sn.Pitch || !gn.vfnote || sn.isRest()) continue; let g; try { g = gn.vfnote[0].getAttribute('el'); if (!g || !g.querySelectorAll) g = gn.getSVGGElement(); } catch (e) { continue; } if (!g) continue;
    const hs = g.querySelectorAll('.vf-notehead'), h = hs[gn.vfnoteIndex || 0]; if (!h) continue; const m = sn.halfTone + 12, old = h.querySelector('.hd-n'); if (old) old.remove();
    if (colors) h.querySelectorAll('path').forEach((p) => { p.setAttribute('fill', HUE[m % 12]); p.setAttribute('stroke', HUE[m % 12]); }); if (!names) continue;
    let b; try { b = h.getBBox(); } catch (e) { continue; } if (!b.width) continue; const open = sn.Length.RealValue >= 0.5, t = document.createElementNS(NS, 'text'), s = name(m); t.setAttribute('class', 'hd-n'); t.setAttribute('x', b.x + b.width / 2); t.setAttribute('y', b.y + b.height / 2); t.setAttribute('dy', '.35em'); t.setAttribute('text-anchor', 'middle'); t.setAttribute('font-size', (b.height * (s.length > 1 ? 0.72 : 0.92)).toFixed(1)); t.setAttribute('font-family', 'Arial, sans-serif'); t.setAttribute('font-weight', '700'); t.setAttribute('style', `pointer-events:none;fill:${open ? '#111' : '#fff'};stroke:${open ? '#fff' : 'none'};stroke-width:${open ? b.height * 0.16 : 0};paint-order:stroke`); t.textContent = s; h.appendChild(t);
  }
}

/** the other way round with the stems; notes under one beam turn together. dir: 'u' | 'd' | '' = by itself again | null = the other way. Returns how many */
export function stems(sc, items, dir = null) {
  const L = layout(sc), S = staves(sc), by = new Map(); for (const q of items) { const k = q.gi + ':' + (q.v || 0); (by.get(k) || by.set(k, new Set()).get(k)).add(q.ei); } let n = 0;
  for (const [k, set] of by) {
    const [gi, v] = k.split(':').map(Number), ev = S[gi][VKEY[v]] || [], T = []; let t = 0; for (const e of ev) { T.push(t); t += evLen(e); }
    const small = (e) => e && !e.rest && !e.gr && 'esxy'.includes(e.d[0]) && e.d !== 'w', beat = (i) => Math.floor(T[i] / 48); for (const i of [...set]) { if (!small(ev[i])) continue; for (const d of [-1, 1]) for (let j = i + d; small(ev[j]) && beat(j) === beat(i); j += d) set.add(j); }
    const other = VKEY.some((q, i) => i !== v && (S[gi][q] || []).some((e) => !e.rest)), auto = (e) => (other ? (v % 2 ? 'd' : 'u') : e.n.reduce((a, x) => a + x.m, 0) / e.n.length >= ({ F: 50, C3: 60, C4: 57, G8: 59, G8a: 83 }[S[gi].clef] || 71) ? 'd' : 'u');
    const l = [...set].map((i) => ev[i]).filter((e) => e && !e.rest); if (!l.length) continue; const to = dir != null ? dir : (l[0].st || auto(l[0])) === 'u' ? 'd' : 'u'; for (const e of l) { if (to) e.st = to; else delete e.st; n++; }
  } return n;
}
/** only one side of what was copied goes onto the notes from index a on (up to b): 'lyr' the words, 'sign' dynamics, articulation, slurs, 'pitch' the tones. Returns how many notes got something */
export const PASTE = { lyr: LYR, sign: ['dyn', 'hp', 'hpE', 'art', 'trem', 'slS', 'slE', 'txt', 'txtBelow', 'fing', 'ped', 'pedE'] };
export function pasteOnly(ev, a, b, clip, what) {
  const heads = (l) => l.filter((e, i) => !e.rest && !e.gr && !(l[i - 1] && l[i - 1].tie && !l[i - 1].rest)), src = heads(clip), dst = heads(ev).filter((e) => { const i = ev.indexOf(e); return i >= a && (b == null || i <= b); }); let n = 0; if (!src.length) return 0;
  for (let i = 0; i < Math.min(src.length, dst.length); i++) {
    if (what === 'pitch') { const j = ev.indexOf(dst[i]); let k = j; do { ev[k].n = copy(src[i].n); } while (ev[k].tie && ev[k + 1] && !ev[k + 1].rest && ++k); n++; continue; }
    let hit = false; for (const k of PASTE[what]) if (k in src[i]) { dst[i][k] = copy(src[i][k]); hit = true; } if (hit) n++;
  }
  fixSlurs(ev); return n;
}
