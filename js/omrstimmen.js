// Choir scores whose lines change: four lines for a while, then the sopranos divide into two, or two choirs sing together for a
// page. A voice never gets lost then, and a line that is printed once for several voices is sung by all of them: "S" belongs to
// Sopran 1 and Sopran 2, a line for both choirs to both. What tells them apart: the letters in front of the lines, clefs, height.
const WOMEN = ['s', 'ms', 'a'], MEN = ['t', 'bar', 'b'], NAME = { s: 'Sopran', ms: 'Mezzosopran', a: 'Alt', t: 'Tenor', bar: 'Bariton', b: 'Bass' }, SHORT = { s: 'S', ms: 'Mez', a: 'A', t: 'T', bar: 'Bar', b: 'B' };
const KIND = [[/^(mezzo(sopran\w*)?|mez|ms)(?![a-z])/i, ['ms']], [/^(sopran\w*?|sopr|sop)(?=[^a-z]|I+$|$)/i, ['s']], [/^(alto|alti|alt|altus)(?![a-z])/i, ['a']], [/^(tenor[ei]?|tenöre|ten)(?![a-z])/i, ['t']], [/^(bariton\w*|bar)(?![a-z])/i, ['bar']], [/^(bass[eio]?|baß|bässe)(?![a-z])/i, ['b']],
  [/^(frauen\w*|women|damen)(?![a-z])/i, WOMEN], [/^(männer\w*|men|herren)(?![a-z])/i, MEN], [/^(gem\w*\s*chor|chor|choir|coro|tutti|alle|all|unis\w*)(?![a-z])/i, [...WOMEN, ...MEN]], [/^[S5$]/, ['s']], [/^A/, ['a']], [/^T/, ['t']], [/^[B8]/, ['b']]];
const numOf = (t) => (/^\d$/.test(t) ? +t : t.length);
/** "S", "A1", "T/B", "Sopran II", "S 1/2" -> [{ k: 's', n: 1 }, …] (n 0: no number); null: not the name of a voice */
export function voicesIn(text) {
  let s = String(text || '').replace(/[.:]/g, ' ').trim(); const out = [];
  while (s) {
    const m = KIND.map(([re, k]) => [re.exec(s), k]).find((q) => q[0]); if (!m) return null; s = s.slice(m[0][0].length);
    const n = /^\s*([1-4]|[Il|]{1,3})(?![a-z])(?:\s*[/+,&-]\s*([1-4]|[Il|]{1,3})(?![a-z]))?/.exec(s), N = n ? [numOf(n[1]), ...(n[2] ? [numOf(n[2])] : [])] : [0]; if (n) s = s.slice(n[0].length);
    for (const k of m[1]) for (const i of N) out.push({ k, n: i }); s = s.replace(/^[\s/+,&-]+|^\s*und\s+/, '');
  }
  return out.length && out.length < 9 ? out : null;
}
const cls = (c) => (/^(G8|C4)/.test(c) ? 1 : /^F/.test(c) ? 2 : c ? 0 : -1), RANK = { s: 0, ms: 0, a: 0, t: 1, bar: 2, b: 2 };
const fits = (line, part) => line.some((q) => q.k === part.k && (!q.n || !part.n || q.n === part.n));
/** systems: [{ idx, staves, r }]. null: always the same lines (or no choir), nothing to decide */
export function voiceLines(systems) {
  const big = Math.max(0, ...systems.map((s) => s.staves.length)); if (big < 3 || big > 16 || new Set(systems.map((s) => s.staves.length)).size < 2) return null;
  const mid = (st) => { const p = (st.H || []).map((h) => h.pos).sort((a, b) => a - b); return p.length ? (st.clef && cls(st.clef) === 2 ? 12 : cls(st.clef) === 1 ? 7 : 0) + p[p.length >> 1] : null; };
  const U = systems.map((sy) => { const T = sy.r.text || {}, lab = (i) => voicesIn((T.rim || {})[i]) || (((T.labels || {})[i] || []).length ? voicesIn(T.labels[i].join('/')) : null); return { sy, l: sy.staves.map((st, i) => ({ clef: st.fixClef || st.clef || '', lab: lab(sy.idx[i]), y: mid(st), sung: (T.lyr || []).some((q) => q.staff === sy.idx[i]) })) }; });
  // a letter that was not read: the systems with as many lines tell it
  const key = (l) => (l ? l.map((q) => q.k + q.n).join() : ''), same = (a, b) => a.l.length === b.l.length && a.l.every((q, i) => cls(q.clef) < 0 || cls(b.l[i].clef) < 0 || cls(q.clef) === cls(b.l[i].clef));
  const old = U.map((u) => u.l.map((q) => q.lab)); U.forEach((u) => u.l.forEach((q, i) => { const v = {}; U.forEach((o, n) => { if (same(u, o) && old[n][i]) { const t = key(old[n][i]); v[t] = v[t] || { n: 0, l: old[n][i] }; v[t].n++; } }); const b = Object.values(v).sort((x, y) => y.n - x.n)[0]; if (b && (!q.lab || b.n > (v[key(q.lab)] || { n: 0 }).n * 2)) q.lab = b.l; }));
  // the largest system that can be trusted shows all the voices
  const many = {}; U.forEach((u) => { many[u.l.length] = (many[u.l.length] || 0) + 1; }); const usual = +Object.entries(many).sort((a, b) => b[1] - a[1] || b[0] - a[0])[0][0];
  const order = (c) => c.every((q, i) => !i || q >= c[i - 1]), half = (u) => { const n = u.l.length / 2, c = u.l.map((q) => cls(q.clef)); return Number.isInteger(n) && n > 1 && c.slice(0, n).every((q, i) => q === c[n + i]) && order(c.slice(0, n)) && c[0] !== c[n - 1] ? n : 0; };
  const good = (u) => { const c = u.l.map((q) => cls(q.clef)), named = u.l.filter((q) => q.lab).length; return !c.includes(-1) && (order(c) || half(u)) && (named >= u.l.length * 0.6 || u.l.filter((q) => q.sung).length >= u.l.length * 0.5) && (many[u.l.length] > 1 || named >= u.l.length * 0.8 || (U.length < 5 && !u.l.some((q) => q.y == null))); };
  const ref = U.filter(good).sort((a, b) => b.l.length - a.l.length || b.l.filter((q) => q.lab).length - a.l.filter((q) => q.lab).length)[0]; if (!ref || ref.l.length < usual || ref.l.length < 3) return null;
  const N = ref.l.length, two = half(ref), all = U.filter((u) => same(u, ref)), P = ref.l.map((q, i) => { const Y = all.map((u) => u.l[i].y).filter((y) => y != null), l = q.lab && q.lab.length === 1 ? q.lab[0] : null; return { lab: q.lab, k: l && l.k, n: l ? l.n : 0, c: cls(q.clef), y: Y.length ? Y.reduce((a, b) => a + b, 0) / Y.length : null }; });
  const cost = (q, p) => { const c = cls(q.clef), a = c < 0 ? 0.4 : c === p.c ? 0 : c + p.c === 1 ? 1.2 : 3; return a + (q.lab && p.lab ? ((p.k ? fits(q.lab, p) : p.lab.some((o) => fits(q.lab, o))) ? -1 : 3) : 0) + (q.y != null && p.y != null ? Math.min(0.25, Math.abs(q.y - p.y) * 0.03) : 0); };
  const place = (u) => {
    const l = u.l, n = l.length, plain = l.every((q) => !q.lab || q.lab.every((o) => !o.n)); if (n === N && same(u, ref)) return l.map((_, i) => [i]);
    if (two && n === two && plain && l.every((q, i) => cls(q.clef) < 0 || cls(q.clef) === P[i].c)) return l.map((_, i) => [i, i + n]);
    const memo = new Map(), go = (i, j) => { // the cheapest way down: [cost, the parts of every line]
      if (i >= n) return [(N - j) * 0.8, []]; const id = i * 99 + j; if (memo.has(id)) return memo.get(id); let b = go(i + 1, j); b = [b[0] + 3.5, [[], ...b[1]]];
      if (j < N) { const s = go(i, j + 1); if (s[0] + 0.8 < b[0]) b = [s[0] + 0.8, s[1]]; let c = 0; for (let m = 1; j + m <= N && m <= (l[i].lab ? N : 2); m++) { c += cost(l[i], P[j + m - 1]) + (m > 1 ? (l[i].lab || (n > 2 && n > N - 3) ? 0.5 : 1.2) : 0); const r = go(i + 1, j + m); if (c + r[0] < b[0] - 1e-6) b = [c + r[0], [[...Array(m).keys()].map((q) => j + q), ...r[1]]]; } }
      memo.set(id, b); return b;
    }; return go(0, 0)[1];
  };
  const at = new Map(U.map((u) => [u.sy.staves, place(u)])); if (N === usual && ![...at.values()].some((a) => a.some((q) => q.length > 1))) return null;
  const clefs = P.map((_, j) => { const v = {}; U.forEach((u) => at.get(u.sy.staves).forEach((q, i) => { const c = q.includes(j) && u.l[i].clef; if (c) v[c] = (v[c] || 0) + (q.length > 1 ? 0.5 : 1); })); return (Object.entries(v).sort((a, b) => b[1] - a[1])[0] || ['G'])[0]; });
  const known = P.every((p) => p.k), no = (p, j) => { const g = P.filter((q) => q.k === p.k); return g.length < 2 ? '' : ' ' + (new Set(g.map((q) => q.n)).size === g.length && p.n ? p.n : g.indexOf(P[j]) + 1); };
  const called = (text) => { const out = P.map((p, j) => (known ? NAME[p.k] + no(p, j) : '')), a = at.get(systems[0].staves); a.forEach((q, i) => { const t = text[systems[0].idx[i]]; if (!t || /\d|\bI+\b/.test(t) && q.length > 1) return; q.forEach((j, m) => { out[j] = q.length > 1 ? `${t} ${m + 1}` : t; }); }); return out; };
  return { n: N, clefs, tenor: P.map((p) => p.k === 't'), at: (s) => at.get(s).map((q) => (q.length ? q[0] : -1)), more: (s) => at.get(s), names: called, abbr: known ? P.map((p, j) => SHORT[p.k] + no(p, j).trim()) : null };
}

// ----- one line of the sheet, several voices -----
const DROP = ['ch', 'hw', 'hwE', 'fb'], deep = (e) => JSON.parse(JSON.stringify(e));
/**
 * What each of n voices sings in a bar that is printed for all of them. a, b: the events of the upper and the lower voice of the line
 * (b may be empty). Two voices on the line: the upper one goes to the first half, the lower one to the others; a note with one stem
 * for both (nothing printed in the lower voice) belongs to both. Two notes on one stem: the higher one to the first.
 * Returns [[[event, the event it comes from], …], …]
 */
export function shared(a, b, n, len) {
  const two = b.some((e) => !e.rest), T = (l) => { let t = 0; return l.map((e) => { const q = { e, t, z: t + (e.gr ? 0 : len(e)) }; t = q.z; return q; }); }, A = T(a), B = T(b);
  // where one of the voices has nothing in print, it sings with the other one
  const fill = (X, Y) => { const out = []; for (let i = 0; i < X.length; i++) {
    if (!(X[i].e.rest && X[i].e.hid)) { out.push(X[i].e); continue; } let j = i; while (X[j + 1] && X[j + 1].e.rest && X[j + 1].e.hid) j++;
    const t0 = X[i].t, t1 = X[j].z, M = Y.filter((q) => q.t > t0 - 1 && (q.e.gr ? q.t < t1 - 1 : q.z < t1 + 1)), W = M.filter((q) => !q.e.gr); if (W.length && !W.some((q) => q.e.hid) && Math.abs(W[0].t - t0) < 1 && Math.abs(W[W.length - 1].z - t1) < 1) out.push(...M.map((q) => q.e)); else out.push(...X.slice(i, j + 1).map((q) => q.e)); i = j;
  } return out; }, up = two ? fill(A, B) : a, low = two ? fill(B, A) : a;
  return Array.from({ length: n }, (_, k) => {
    const src = k >= n / 2 ? low : up, m = two ? (k >= n / 2 ? k - Math.ceil(n / 2) : k) : k, of = two ? Math.ceil(n / 2) : n;
    return src.map((e) => { const q = deep(e); if (k) DROP.forEach((d) => delete q[d]); if (e.rest) delete q.hid; if (k && q.txt && !/^(cresc|dim|decresc)/i.test(q.txt)) delete q.txt; if (of > 1 && !e.rest && e.n.length > 1) { const s = [...q.n].sort((x, y) => y.m - x.m); q.n = m < of - 1 ? [s[Math.min(m, s.length - 1)]] : s.slice(Math.min(m, s.length - 1)).reverse(); } return [q, e]; });
  });
}
