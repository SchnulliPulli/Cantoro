// Songs and choir pieces with a piano below them. The systems differ: solo and piano, choir and piano, all together. The two
// lowest lines are the piano when their barlines run through from one to the other but not up to the voices. It is always
// the last part, and the lines above it look for their voice by clef and by the name that is printed at them.
// Orchestra scores have their own way (js/omrpartitur.js).
const LABEL = [[/^solo$|^mezzosopran$/, 'Solo'], [/^kinderchor$|^kinder$|^children/, 'Kinderchor'], [/^gemeinde$/, 'Gemeinde'], [/^frauenchor$|^frauen$|^women$/, 'Frauen'], [/^männerchor$|^männer$|^men$/, 'Männer'], [/^sopr(an(o|e)?)?$/, 'Sopran'], [/^alto?$/, 'Alt'], [/^ten(ore?)?$/, 'Tenor'], [/^bass?o?$|^baß$/, 'Bass'], [/^bar(iton)?$/, 'Bariton']];
export const labelOf = (t) => { const s = t.toLowerCase().replace(/[^\p{L}]/gu, ''), l = LABEL.find((q) => q[0].test(s)); return l ? l[1] : ''; };

/** does this system end with a piano? join: for every gap between two lines, how many of the barlines run through it */
export function pianoBelow(sy) {
  const n = sy.staves.length, J = sy.join; if (n < 2 || !J || J.length < n - 1) return false; const [a, b] = sy.staves.slice(-2), c = (s) => s.fixClef || s.clef || '?';
  return J[n - 2] >= 0.5 && (n === 2 ? /^[G?]/.test(c(a)) && /^[F?]/.test(c(b)) : J[n - 3] < 0.4 && J[n - 3] < J[n - 2] * 0.6) && c(a) !== 'G8' && /^[GF?]/.test(c(b));
}
/** systems as in toScoreNet: [{ idx, staves, join, r }]. null: no piano below voices */
export function withPiano(systems) {
  const many = systems.filter((s) => s.staves.length > 2), yes = many.filter(pianoBelow); if (!yes.length || yes.length < many.length * 0.7) return null;
  const known = new Set(yes), size = Math.max(0, ...yes.map((s) => s.staves.length)), U = systems.map((sy) => { const n = sy.staves.length, p = known.has(sy) || pianoBelow(sy) || (n > 2 && n <= size && /^F/.test(sy.staves[n - 1].clef || '') && /^G$/.test(sy.staves[n - 2].clef || '')); return { sy, p, l: sy.staves.slice(0, p ? -2 : n) }; });
  // as many voices as the largest system has; one that turns up a single time in a long piece may be a mistake
  const cnt = {}; U.forEach((u) => { cnt[u.l.length] = (cnt[u.l.length] || 0) + 1; }); let nUp = Math.max(...Object.keys(cnt).map(Number)); while (nUp > 1 && (cnt[nUp] || 0) < Math.max(1, U.length > 6 ? 2 : 1)) nUp--; if (nUp < 1) return null;
  const vote = (l) => { const v = {}; l.forEach((c) => { if (c) v[c] = (v[c] || 0) + 1; }); return (Object.entries(v).sort((a, b) => b[1] - a[1])[0] || [''])[0]; }, full = U.filter((u) => u.l.length === nUp), clefs = Array.from({ length: nUp }, (_, k) => vote(full.map((u) => u.l[k].clef)) || 'G');
  const names = (sy, i) => { const l = ((sy.r.text || {}).labels || {})[sy.idx[i]] || []; return l; }, called = clefs.map((_, k) => new Set(full.flatMap((u) => names(u.sy, k))));
  const at = new Map(), SATB = /^(Sopran|Alt|Tenor|Bass|Bariton|Frauen|Männer)$/, choir = nUp > 1 && clefs[nUp - 1][0] === 'F' && clefs[nUp - 2][0] === 'G'; // women and men of the choir stay together, a missing voice is one above them
  let last = null; for (const u of U) {
    const n = u.l.length, own = (i) => names(u.sy, i), cost = (i, k) => { const c = u.l[i].clef, l = own(i); return (!c ? 0.5 : c === clefs[k] ? 0 : c[0] === clefs[k][0] ? 0.6 : 3) + (l.length ? (l.some((t) => called[k].has(t)) ? -2 : called.some((q) => l.some((t) => q.has(t))) ? 2 : 0) : 0) + (last && last.n === n && last.a[i] !== k ? 0.3 : 0) + (choir && i === n - 2 && k === nUp - 2 && /^F/.test(u.l[n - 1].clef || '') ? -1 : 0) + (l.some((t) => SATB.test(t)) && [...called[k]].some((t) => !SATB.test(t)) && ![...called[k]].some((t) => SATB.test(t)) ? 1.5 : 0); };
    const memo = {}, go = (i, k) => { if (i >= n || k >= nUp) return { c: (n - i) * 3, a: Array(n - i).fill(-1) }; const q = i + ',' + k; if (memo[q]) return memo[q]; const a = go(i + 1, k + 1), b = go(i, k + 1), d = go(i + 1, k); return (memo[q] = [{ c: a.c + cost(i, k), a: [k, ...a.a] }, { c: b.c + 0.01, a: b.a }, { c: d.c + 3, a: [-1, ...d.a] }].reduce((x, y) => (y.c < x.c ? y : x))); };
    const a = go(0, 0).a; if (n) last = { n, a }; at.set(u.sy.staves, u.p ? [...a, nUp, nUp + 1] : a);
  }
  // names: what is printed most often at the lines of a voice; two on one staff stand together
  const title = clefs.map((c, k) => { const v = {}; U.forEach((u) => at.get(u.sy.staves).forEach((q, i) => { if (q === k) new Set(names(u.sy, i)).forEach((t) => { v[t] = (v[t] || 0) + 1; }); })); return v; });
  const pair = choir, used = new Set(), out = title.map((v, k) => {
    const T = Object.keys(v), has = (a, b) => T.includes(a) && T.includes(b); let t = has('Sopran', 'Alt') ? 'Sopran / Alt' : has('Tenor', 'Bass') ? 'Tenor / Bass' : T.includes('Solo') && !used.has('Solo') ? 'Solo' /* "Tenor oder Mezzosopran, Solo" */ : Object.entries(v).filter(([q]) => !used.has(q)).sort((a, b) => b[1] - a[1]).map((q) => q[0])[0] || '';
    if (pair && nUp > 2 && nUp < 5 && k >= nUp - 2 && !/ \/ /.test(t)) t = k === nUp - 1 ? 'Tenor / Bass' : 'Sopran / Alt'; used.add(t); return t;
  });
  if (!out[0]) out[0] = nUp === 1 ? 'Gesang' : 'Solo'; out.forEach((t, k) => { if (!t) out[k] = `Stimme ${k + 1}`; });
  const silent = U.some((u) => new Set(at.get(u.sy.staves).filter((k) => k >= 0)).size < nUp + 2);
  const short = { Kinderchor: 'Kinder', 'Sopran / Alt': 'S / A', 'Tenor / Bass': 'T / B', Klavier: 'Klav.' };
  return { n: nUp + 2, keys: true, silent, abbr: [...out, 'Klavier'].map((t) => short[t] || t), clefs: [...clefs, 'G', 'F'], names: [...out, 'Klavier'], sung: [...out.map(() => true), false], tenor: Array(nUp + 2).fill(false), at: (s) => at.get(s) };
}
