// One line of the score with several voices (Sopran / Alt) becomes a line for each of them, and the other way round.
// What a sheet does not print is known: a rest that is not drawn (e.hid) or nothing at all in the lower voice means that
// only one voice is printed there, so both sing it; a printed rest stays a rest.
import { VKEY, evLen, measures, decomposeAt, asRests, tupGroups, fixSlurs } from './editor.js';
import { isKeys } from './choir.js';
import { partUnits } from './export.js';

const LYR = ['lyr', 'ly2', 'ly3', 'ly4', 'ly5', 'ly6'];
const sum = (l) => (l || []).reduce((a, e) => a + evLen(e), 0), copy = (x) => JSON.parse(JSON.stringify(x));
const timed = (ev) => { let t = 0; return (ev || []).map((e) => { const q = { e, t, z: t + evLen(e) }; t = q.z; return q; }); };
const startAt = (l, t) => l.find((q) => !q.e.gr && Math.abs(q.t - t) < 1);
const sounds = (l) => (l || []).some((e) => !e.rest);

// ---------- names ----------
export function namesFor(name, clef = 'G', n = 2) {
  const s = String(name || '').trim(), cut = s.split(/\s*(?:\/|\||\+|&|,|\bund\b)\s*/).filter(Boolean);
  if (cut.length === n) return cut;
  if (n === 2) {
    if (/frauen|women/i.test(s)) return ['Sopran', 'Alt'];
    if (/männer|\bmen\b/i.test(s)) return ['Tenor', 'Bass'];
    if (!s || /^(gemischter )?(chor|choir|stimme)\s*\d*$/i.test(s)) return clef === 'F' ? ['Tenor', 'Bass'] : ['Sopran', 'Alt'];
  }
  return Array.from({ length: n }, (_, i) => (/\d$/.test(s) ? s + 'abcd'[i] : `${s || 'Stimme'} ${i + 1}`));
}
export function nameOfBoth(a, b) {
  const f = /^(.*\D)\s*[1a]$/.exec(a || ''), g = /^(.*\D)\s*[2b]$/.exec(b || ''); if (f && g && f[1].trim() === g[1].trim()) return f[1].trim();
  const f2 = /^(.*\d)a$/.exec(a || ''), g2 = /^(.*\d)b$/.exec(b || ''); if (f2 && g2 && f2[1] === g2[1]) return f2[1];
  return [a, b].filter(Boolean).join(' / ');
}
const SHORT = { sopran: 'S', mezzosopran: 'Mez', alt: 'A', tenor: 'T', bariton: 'Bar', bass: 'B' };
const shortOf = (n) => { const m = /^(\D+?)\s*(\d*\w?)$/.exec(n), k = m && SHORT[m[1].toLowerCase()]; return k ? k + (m[2] || '') : null; };

// ---------- the lines of a piece ----------
/** lines that can be divided or put together: [{ gi, pi, si, name, voices, chords, clef, next }], next: the line below can join it */
export function linesOf(sc) {
  const out = []; let gi = 0; const units = partUnits(sc);
  sc.parts.forEach((p, pi) => p.staves.forEach((s, si) => {
    const g = gi++; if (isKeys(p) || p.ossia || p.tab || s.clef === 'perc') return;
    const u = units.find((q) => q.pi === pi && q.staves.length === 1 && q.staves[0] === si), used = VKEY.filter((k) => sounds(s[k]));
    out.push({ gi: g, pi, si, name: p.staves.length > 1 && u ? u.name : p.name || '', voices: used.length || 1, chords: used.length < 2 && (s[used[0] || 'ev'] || []).filter((e) => !e.rest && !e.gr && e.n.length > 1).length, clef: s.clef });
    // really two voices, or only two notes now and then?
    const num = (k) => (s[k] || []).filter((e) => !e.rest && !e.gr).length, o = out[out.length - 1]; o.much = used.length > 1 ? num(used[1]) > num(used[0]) * 0.12 : o.chords > num(used[0] || 'ev') * 0.12;
  }));
  const tr = (l) => JSON.stringify(sc.parts[l.pi].trans || null);
  out.forEach((l, i) => { const b = out[i + 1]; l.next = !!b && b.gi === l.gi + 1 && l.voices + b.voices <= VKEY.length && tr(l) === tr(b); });
  return out;
}
// every line a part of its own, so that it has a name
function alone(sc, pi) {
  const p = sc.parts[pi]; if (p.staves.length < 2) return; const u = partUnits(sc).filter((q) => q.pi === pi);
  sc.parts.splice(pi, 1, ...p.staves.map((s, i) => { const q = { ...copy({ ...p, staves: [] }), name: (u[i] && u[i].name) || `${p.name} ${i + 1}`, staves: [s] }; delete q.abbr; return q; }));
}
const place = (sc, gi) => { let g = gi; for (let pi = 0; pi < sc.parts.length; pi++) { const n = sc.parts[pi].staves.length; if (g < n) return [pi, g]; g -= n; } return null; };

// ---------- after the change the staff numbers are different ----------
// to(gi, v) -> [new staff, new voice]; more(gi) -> the staves that show the same place of the sheet
function renumber(sc, to, more, was) {
  if (sc.muted) { const m = new Set(sc.muted.flatMap((k) => { const [g, v] = k.split(':'); return v === '*' ? more(+g).map((x) => x + ':*') : [to(+g, +v).join(':')]; })); sc.muted = [...m]; }
  const S = sc.scan; if (!S) return; const g0 = (g) => to(g, 0)[0];
  S.lines = 1; delete S.sung; // a bar of the sheet and a line of the piece are no longer the same: no training pairs (js/lern.js)
  if (S.doubt) S.doubt = S.doubt.map((q) => [g0(q[0]), ...q.slice(1)]);
  if (S.auto) S.auto = S.auto.map((q) => { const [gi, v] = to(q.gi, q.v || 0); return { ...q, gi, v }; });
  if (S.ok) S.ok = S.ok.map((k) => { const q = k.split(':'); q[1] = g0(+q[1]); return q.join(':'); });
  if (S.bars) S.bars = S.bars.map((b) => { if (!b) return b; const seen = new Set(); return [...b.slice(0, 3), ...b.slice(3).flatMap((q) => more(q[0]).map((g) => [g, ...q.slice(1)])).filter((q) => !seen.has(q[0]) && seen.add(q[0]))]; });
  if (S.alt) S.alt = Object.fromEntries(Object.entries(S.alt).flatMap(([k, v]) => { const [g, m] = k.split(':'), l = more(+g); return l.length === 1 && !was.has(+g) ? [[l[0] + ':' + m, v]] : []; }));
  // single heads: found again by the note itself
  if (S.heads) { const st = sc.parts.flatMap((p) => p.staves); S.heads = S.heads.flatMap(([g, v, ei, ...r]) => { if (!was.has(g)) return [[to(g, v)[0], v, ei, ...r]]; const e = was.get(g)[v] && was.get(g)[v][ei]; for (const x of more(g)) for (let k = 0; k < VKEY.length; k++) { const i = (st[x][VKEY[k]] || []).indexOf(e); if (e && i >= 0) return [[x, k, i, ...r]]; } return []; }); }
}
const tone = (s) => Object.fromEntries(['snd', 'vol', 'pan'].filter((k) => s[k] != null).map((k) => [k, s[k]]));
const voicesOf = (s) => VKEY.map((k) => (s[k] || []).slice());

// ---------- one line -> a line for each voice ----------
const DROP = ['ch', 'fb', 'fing', 'stem', 'xs'];
const asRest = (e) => ({ d: e.d, ...(e.dots ? { dots: e.dots } : {}), ...(e.tup ? { tup: e.tup } : {}), ...(e.tl != null ? { tl: e.tl } : {}), rest: true, n: [] });
/** what the voice above sings from a to b, for the voice below; both: single notes are sung by both */
function below(src, a, b, both, MS) {
  const G = tupGroups(src.map((q) => q.e)), out = []; let t = a;
  const rest = (z) => { if (z - t > 0) out.push(...asRests(decomposeAt(t, z - t, MS, true))); t = z; };
  const span = (i) => { let k = i, j = i; if (G[i]) { while (k > 0 && G[k - 1] && !G[k].start && G[k - 1] !== null) k--; while (G[j] && !G[j].stop && src[j + 1]) j++; } return [src[k].t, src[j].z]; };
  let grace = [];
  src.forEach((q, i) => {
    if (q.e.gr) { if (q.t >= a - 0.5 && q.t < b - 0.5) grace.push(q.e); return; }
    const [x, y] = span(i), g = grace; grace = []; if (x < a - 0.5 || y > b + 0.5) return;
    rest(q.t); t = q.z;
    if (q.e.rest) { const r = asRest(q.e); out.push(r); return; }
    const chord = q.e.n.length > 1; if (!chord && !both) { out.push(asRest(q.e)); return; }
    const e = copy(q.e); DROP.forEach((k) => delete e[k]); if (e.txt && !/^(cresc|dim|decresc)/i.test(e.txt)) { delete e.txt; delete e.txtBelow; }
    if (chord) { const l = q.e.n.slice().sort((m, n) => n.m - m.m); q.e.n = [l[0]]; const low = new Set(l.slice(1).map((n) => n.m)); e.n = e.n.filter((n) => low.has(n.m)); }
    if (both) out.push(...g.map(copy)); out.push(e);
  });
  rest(b); return out;
}
// ties and slurs that lost their other end
function tidy(ev, end = true) {
  ev.forEach((e, i) => { if (!e.tie || e.gr) return; let j = i + 1; while (ev[j] && ev[j].gr) j++; const nx = ev[j]; if (!nx || nx.rest || !nx.n.some((n) => e.n.some((m) => m.m === n.m))) delete e.tie; });
  fixSlurs(ev); while (end && ev.length && ev[ev.length - 1].rest && !ev[ev.length - 1].tup) ev.pop(); return ev;
}
// words and signs that are printed once for both voices
function sharedSigns(A, B, MS) {
  const barOf = (t) => { let i = 0; while (i + 1 < MS.starts.length && MS.starts[i + 1] <= t + 0.5) i++; return i; };
  const tied = (l) => { const s = new Set(); l.forEach((q, i) => { if (i && l[i - 1].e.tie && !q.e.rest) s.add(q); }); return s; }, bars = (l) => { const o = new Map(); l.forEach((q) => { const m = barOf(q.t); if (!o.has(m)) o.set(m, []); o.get(m).push(q); }); return o; };
  const give = (X, Y) => {
    const bx = bars(X), by = bars(Y), cont = tied(Y);
    for (const [m, x] of bx) {
      const y = by.get(m); if (!y) continue; const free = (q, k) => !q.e.rest && !q.e.gr && !cont.has(q) && !q.e[k];
      for (const k of LYR) {
        if (y.some((q) => q.e[k])) continue; const W = x.filter((q) => q.e[k]); let last = null;
        W.forEach((w, i) => { const nx = W[i + 1] ? W[i + 1].t : Infinity, q = y.find((z) => free(z, k) && Math.abs(z.t - w.t) < 1) || y.find((z) => free(z, k) && z.t > w.t && z.t < Math.min(nx, w.z) - 0.5); if (q) { q.e[k] = w.e[k]; last = q; } else if (last && /-$/.test(last.e[k]) && y.some((z) => !z.e.rest && w.t >= z.t && w.t < z.z)) last.e[k] = last.e[k].slice(0, -1) + w.e[k]; });
      }
    }
  };
  give(A, B); give(B, A);
  let open = null;
  for (const q of A) {
    const o = startAt(B, q.t); if (q.e.gr) continue;
    if (o) { if (q.e.clef && !o.e.clef) o.e.clef = q.e.clef; if (q.e.rp && !o.e.rp) o.e.rp = q.e.rp; if (q.e.dyn && !o.e.dyn && !o.e.rest) o.e.dyn = q.e.dyn; }
    if (q.e.hpE && open) { if (o && !B.some((z) => (z.e.hp || z.e.hpE) && z.t >= open[1].t && z.t <= o.t)) { open[1].e.hp = open[0]; o.e.hpE = true; } open = null; }
    if (q.e.hp) open = o ? [q.e.hp, o] : null;
  }
}
/** names: for the new lines; both: where only one voice is printed, all sing it. Returns the number of lines */
export function splitLine(sc, gi, { names = null, both = true } = {}) {
  let at = place(sc, gi); if (!at) return 0; alone(sc, at[0]); at = place(sc, gi);
  const p = sc.parts[at[0]], s = p.staves[0], old = voicesOf(s), used = VKEY.filter((k) => sounds(s[k])), n = Math.max(2, used.length), nm = names && names.length === n ? names : namesFor(p.name, s.clef, n);
  const total = Math.max(0, ...used.map((k) => sum(s[k]))), MS = measures(sc, total + 1), L = [];
  for (let k = 0; k < n; k++) {
    const ev = used[k] ? s[used[k]].slice() : [];
    if (!k) { if (sum(ev) < total) ev.push(...asRests(decomposeAt(sum(ev), total - sum(ev), MS, true))); ev.forEach((e) => { delete e.stem; if (e.rest) delete e.hid; }); L.push(ev); continue; }
    // the places where this voice is not printed
    const src = timed(L[k - 1]), out = []; let gap = null, t = 0; const fill = (z) => { if (gap != null && z > gap) out.push(...below(src, gap, z, both, MS)); gap = null; };
    for (const e of ev) { if (e.rest && e.hid && !e.gr) { if (gap == null) gap = t; } else { fill(t); delete e.stem; out.push(e); } t += evLen(e); }
    if (gap == null) gap = t; fill(total); L.push(out);
  }
  for (let k = 1; k < n; k++) sharedSigns(timed(L[k - 1]), timed(L[k]), MS);
  const parts = L.map((ev, k) => {
    const q = { ...copy({ ...p, staves: [] }), name: nm[k] || `Stimme ${k + 1}`, staves: [{ ...tone(s), clef: s.clef, ev: tidy(ev) }] }; delete q.abbr; if (p.abbr) { const a = shortOf(q.name); if (a) q.abbr = a; }
    if (/tenor/i.test(q.name) && s.clef === 'F') { q.staves[0].clef = 'G8'; ev.forEach((e) => delete e.clef); } // a tenor of his own reads the treble clef with the 8
    return q;
  });
  sc.parts.splice(at[0], 1, ...parts);
  const add = n - 1, v2k = new Map(used.map((k, i) => [VKEY.indexOf(k), i]));
  renumber(sc, (g, v) => (g < gi ? [g, v] : g > gi ? [g + add, v] : [gi + (v2k.get(v) || 0), 0]), (g) => (g < gi ? [g] : g > gi ? [g + add] : L.map((_, i) => gi + i)), new Map([[gi, old]]));
  return n;
}

// ---------- two lines -> one ----------
const face = (l) => JSON.stringify(l.map(({ e }) => [e.d, e.dots || 0, !!e.rest, e.gr || 0, e.tup || 0, !!e.tie, (e.n || []).map((n) => n.m).sort()]));
/** the line gi and the one below it. Where both sing the same it is printed once. Returns false when they do not fit together */
export function joinLines(sc, gi, name = null) {
  const l = linesOf(sc).find((q) => q.gi === gi); if (!l || !l.next) return false;
  alone(sc, place(sc, gi)[0]); alone(sc, place(sc, gi + 1)[0]); const a = place(sc, gi)[0], P = sc.parts[a], Q = sc.parts[a + 1], A = P.staves[0], B = Q.staves[0], oa = voicesOf(A), ob = voicesOf(B);
  const up = VKEY.filter((k) => sounds(A[k])).map((k) => A[k]), low = VKEY.filter((k) => sounds(B[k])).map((k) => B[k]); if (!up.length) up.push(A.ev || []);
  const total = Math.max(0, ...[...up, ...low].map(sum)), MS = measures(sc, total + 1), full = (ev) => { const t = sum(ev); if (t < total) ev.push(...asRests(decomposeAt(t, total - t, MS, true))); return ev; };
  full(up[0]); const ta = timed(up[0]), nl = low.map((ev, k) => {
    full(ev); if (k || up.length > 1) return ev; const tb = timed(ev), cuts = MS.starts.filter((t) => t <= total && (t === 0 || (ta.some((q) => Math.abs(q.z - t) < 0.5) && tb.some((q) => Math.abs(q.z - t) < 0.5)))); if (cuts[cuts.length - 1] < total) cuts.push(total); const out = [];
    for (let i = 0; i + 1 < cuts.length; i++) {
      const cut = (l) => l.filter((q) => q.t >= cuts[i] - 0.5 && q.t < cuts[i + 1] - 0.5), x = cut(ta), y = cut(tb), quiet = y.every((q) => q.e.rest), words = y.some((q) => LYR.some((k) => { const o = startAt(x, q.t); return q.e[k] && (!o || o.e[k] !== q.e[k]); }));
      if (face(x) === face(y) && !words || (quiet && x.every((q) => q.e.rest))) { let t = cuts[i]; MS.starts.filter((q) => q > cuts[i] && q < cuts[i + 1]).concat(cuts[i + 1]).forEach((z) => { out.push(...asRests(decomposeAt(t, z - t, MS, true)).map((e) => ({ ...e, hid: true }))); t = z; }); continue; }
      for (const q of y) { const o = startAt(x, q.t); if (o) { for (const k of [...LYR, 'dyn', 'hp', 'hpE', 'txt']) if (q.e[k] && o.e[k] === q.e[k]) delete q.e[k]; } delete q.e.clef; delete q.e.rp; out.push(q.e); }
    }
    return out;
  });
  const clef = A.clef === B.clef ? A.clef : [A.clef, B.clef].includes('F') ? 'F' : 'G', vs = [...up, ...nl].slice(0, VKEY.length); if (clef !== A.clef) vs[0].forEach((e) => delete e.clef);
  const part = { ...P, name: name || nameOfBoth(P.name, Q.name), staves: [{ ...tone(A), clef }] }; delete part.abbr; const sa = shortOf(P.name), sb = shortOf(Q.name); if (P.abbr && sa && sb) part.abbr = sa + sb;
  vs.forEach((ev, k) => { tidy(ev, !k); // a rest at the end of the lower voice says that it is silent there
    if (!k || sounds(ev)) part.staves[0][VKEY[k]] = ev; }); if (!part.staves[0].ev) part.staves[0].ev = [];
  sc.parts.splice(a, 2, part);
  renumber(sc, (g, v) => (g <= gi ? [g, v] : g === gi + 1 ? [gi, Math.min(VKEY.length - 1, v + up.length)] : [g - 1, v]), (g) => [g <= gi ? g : g - 1], new Map([[gi, oa], [gi + 1, ob]]));
  return true;
}

/** plan: [{ gi, do: 'split' | 'join', names }]; from the last line up, so the numbers stay right */
export function arrangeLines(sc, plan, both = true) {
  let n = 0; for (const q of plan.slice().sort((a, b) => b.gi - a.gi)) if (q.do === 'split' ? splitLine(sc, q.gi, { names: q.names, both }) : joinLines(sc, q.gi)) n++; return n;
}

// ---------- the window ----------
/** H: { sc, esc, ico, at: staff to begin with | null, done(plan, both) } */
export function openLines(H) {
  const { esc, ico } = H, L = linesOf(H.sc), P = new Map(), d = document.createElement('div'), can = (l) => l.voices > 1 || l.chords > 0; let both = true;
  const base = (l) => namesFor(l.name, l.clef, Math.max(2, l.voices)), set = (l, v) => { if (v === 'split') P.set(l.gi, { gi: l.gi, do: v, names: base(l) }); else if (v === 'join') { P.set(l.gi, { gi: l.gi, do: v }); P.delete(l.gi + 1); } else P.delete(l.gi); };
  const first = L.find((l) => l.gi === H.at); if (first && can(first)) set(first, 'split');
  d.className = 'modal ln-dlg'; d.tabIndex = -1; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Stimmen auf Zeilen verteilen');
  const draw = () => {
    const top = d.querySelector('.ln-in') ? d.querySelector('.ln-in').scrollTop : 0, more = L.filter((l) => l.much && !P.has(l.gi)), split = [...P.values()].some((q) => q.do === 'split');
    d.innerHTML = `<div class="modal-card"><header><h3>Stimmen auf Zeilen verteilen</h3><button class="tbtn" data-x title="Schließen (Esc)" aria-label="Schließen">${ico('x')}</button></header><div class="ln-in">${L.length ? '' : '<p class="muted">In diesem Stück gibt es keine Stimmen, die sich aufteilen lassen. Das Klavier bleibt immer zusammen.</p>'}${L.map((l) => {
      const q = P.get(l.gi), under = (P.get(l.gi - 1) || {}).do === 'join', n = Math.max(2, l.voices), say = l.much ? (l.voices > 1 ? `${l.voices} Stimmen in einer Zeile` : 'eine Stimme, oft zwei Töne zugleich') : can(l) ? 'eine Stimme, selten zweistimmig' : 'eine Stimme';
      return `<div class="ln-row${under ? ' off' : ''}"><div class="ln-h"><span><b>${esc(l.name || 'Stimme')}</b><small>${under ? 'kommt in die Zeile darüber' : say}</small></span><select data-gi="${l.gi}" aria-label="${esc(l.name || 'Stimme')}"${under ? ' disabled' : ''}><option value="">So lassen</option><option value="split"${q && q.do === 'split' ? ' selected' : ''}>Auf ${n === 2 ? 'zwei' : n === 3 ? 'drei' : 'vier'} Zeilen</option>${l.next ? `<option value="join"${q && q.do === 'join' ? ' selected' : ''}>Mit der Zeile darunter zusammen</option>` : ''}</select></div>${q && q.do === 'split' ? `<div class="ln-n">${q.names.map((x, i) => `<input type="text" data-n="${l.gi}:${i}" value="${esc(x)}" aria-label="Name der ${i + 1}. Zeile" spellcheck="false">`).join('')}</div>` : ''}</div>`;
    }).join('')}${split ? `<label class="srow sw ln-both"><span>Wo nur eine Stimme gedruckt ist, singen beide <small class="muted">Aus: Die untere Stimme hat dort Pause.</small></span><input type="checkbox" data-both${both ? ' checked' : ''}></label>` : ''}</div>
    <div class="ln-f">${more.length > 1 || (more.length && P.size) ? `<button class="btn" data-all>${P.size ? 'Auch die übrigen' : 'Alle'} mehrstimmigen aufteilen</button>` : ''}<button class="btn primary" data-ok${P.size ? '' : ' disabled'}>Übernehmen</button></div></div>`;
    d.querySelector('.ln-in').scrollTop = top;
  };
  const shut = () => d.remove(), back = () => { const s = document.activeElement && d.contains(document.activeElement); if (!s) d.focus({ preventScroll: true }); };
  d.addEventListener('change', (e) => { const t = e.target; if (t.dataset.gi) { const g = t.dataset.gi; set(L.find((l) => l.gi === +g), t.value); draw(); const s = d.querySelector(`[data-gi="${g}"]`); if (s) s.focus({ preventScroll: true }); } else if (t.dataset.both != null) both = t.checked; });
  d.addEventListener('input', (e) => { const k = e.target.dataset.n; if (k) { const [g, i] = k.split(':').map(Number); P.get(g).names[i] = e.target.value.trim(); } });
  d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-x]')) return shut(); if (e.target.closest('[data-all]')) { L.forEach((l) => { if (l.much && !P.has(l.gi) && (P.get(l.gi - 1) || {}).do !== 'join') set(l, 'split'); }); draw(); back(); } else if (e.target.closest('[data-ok]')) { shut(); H.done([...P.values()], both); } });
  d.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); shut(); } e.stopPropagation(); });
  draw(); document.body.append(d); d.focus({ preventScroll: true });
}
