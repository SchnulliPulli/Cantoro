// Full scores: every page shows only the instruments that play, so a line has to find its part again. The short names in
// front of the lines, the clefs, the words below and the order together tell which one it is.
// Nothing here touches small scores (songs, choir, piano): they keep the simple way of js/omrscore.js.
const BIG = 7;
const KIND = [ // sign, how it is printed (small letters, dots and spaces gone), name, sung?
  ['picc', /^(picc?|ott|kl(eine)?fl)/, 'Piccolo'], ['fl', /^(f[l1i]|gr(oße)?fl)/, 'Flöte'], ['ob', /^[o0][bh]/, 'Oboe'], ['eh', /^(cor(no)?ingl|englh)/, 'Englischhorn'], ['bcl', /^(clb|b(ass)?kl|clbasso)/, 'Bassklarinette'], ['cl', /^(c[l1i]|k[l1]ar)/, 'Klarinette'],
  ['cfg', /^(cfg|cfag|kfa?g|contraf|kontraf)/, 'Kontrafagott'], ['fg', /^(f[ge]|fag|bsn|bassoon)/, 'Fagott'], ['cor', /^(cor|corn|h[oö]rn|hr|hn)/, 'Horn'], ['tbn', /^(tb[nil]|tromb|pos|trb)/, 'Posaune'], ['tr', /^(tr|trp|trba|tpt)/, 'Trompete'], ['tuba', /^(tuba|oph|bt?ba|cimb)/, 'Tuba'],
  ['timp', /^(tim|pk|pauk|tmp)/, 'Pauken'], ['cassa', /^(gr?c|cassa|grtr|bassdr|bd)/, 'Große Trommel'], ['arpa', /^(arp|harf|harp|hfe)/, 'Harfe'], ['org', /^(org)/, 'Orgel'], ['pf', /^(pf|piano|klav|pfte)/, 'Klavier'],
  ['ms', /^(ms|mez|mezz)/, 'Mezzosopran', 1], ['vla', /^([vy][l1i]a|viola|br|bratsch)/, 'Viola'], ['vc', /^(v[ce]|cel|vlc|violonc)/, 'Violoncello'], ['cb', /^(c[bh]|kb|contrab|kontrab|db|cbh)/, 'Kontrabass'], ['vl', /^([vy]+[l1i]?|viol|vn|vv)$|^(viol|geig)/, 'Violine'],
  ['s', /^(s|sop.*|sopr.*)$/, 'Sopran', 1], ['a', /^(a|alt.*|contralto)$/, 'Alt', 1], ['t', /^(t|ten.*)$/, 'Tenor', 1], ['bar', /^(bar.*)$/, 'Bariton', 1], ['b', /^(b|bass?|basso|ba[bs8]|bass?[bs]?)$/, 'Bass', 1],
];
const SHORT = { picc: 'Picc.', fl: 'Fl.', ob: 'Ob.', eh: 'Eh.', bcl: 'Bkl.', cl: 'Klar.', cfg: 'Kfg.', fg: 'Fg.', cor: 'Hr.', tbn: 'Pos.', tr: 'Trp.', tuba: 'Tuba', timp: 'Pk.', cassa: 'Gr. Tr.', arpa: 'Hfe.', org: 'Org.', pf: 'Klav.', ms: 'Ms.', vla: 'Vla.', vc: 'Vc.', cb: 'Kb.', vl: 'Vl.', s: 'S', a: 'A', t: 'T', bar: 'Bar.', b: 'B' };
const VOC = new Set(KIND.filter((k) => k[3]).map((k) => k[0])), NAME = Object.fromEntries(KIND.map((k) => [k[0], k[2]]));
// how an instrument is tuned: "Klar.(B)", "Hörner in F", "Trpt. in Es" -> name of js/editor.js' TRANSP ('' = as it sounds)
const TUNE = { B: 'B', BB: 'B', 8: 'B', '6': 'B', A: 'A', ES: 'Es', EB: 'Es', D: 'D', F: 'F', G: 'G', C: 'C', E: 'E', H: 'H', AS: 'As', DES: 'Des' };
export function tuneOf(words) { const m = /(?:[([{]\s*|\bin\s+)(Es|Eb|As|Des|Bb|[A-H86])\b\s*[)\]}]?/.exec(words.map((q) => q.t).join(' ')); return m ? TUNE[m[1].toUpperCase()] || '' : ''; }
/** the words in front of a line: [{t, c}] -> { k: sign, solo } or null */
export function kindOf(words) {
  const solo = words.some((q) => /^solo/i.test(q.t)); let best = null; const all = new Set();
  // "Gr. C.", "M. S.", "Cor. ingl.": two words, one name. "S." above "A." stay two
  { const j = words.map((q) => q.t).join(' '), m = /\b(gr?\.? ?c\b|gran cassa|kl(eine)?\.? ?fl|k\. ?-? ?fag|m\. ?s\b|c(or)?\.? ?ingl|cl\.? ?b\b|c\.? ?f(a?g)\b|b\.? ?(cl|kl)\b)/i.exec(j); if (m && words.length > 1) { const t = m[0].toLowerCase(); return { k: /^g/.test(t) ? 'cassa' : /^kl/.test(t) ? 'picc' : /^k/.test(t) ? 'cfg' : /^m/.test(t) ? 'ms' : /ingl/.test(t) ? 'eh' : /f/.test(t) ? 'cfg' : 'bcl', solo }; } }
  for (const [i, q] of words.entries()) {
    if (i && /^in$/i.test(words[i - 1].t)) continue; // "in A": how it is tuned
    if (/^[([{]/.test(q.t) || q.c < 20) continue; // "(A)": how it is tuned
    const t = q.t.toLowerCase().replace(/[©€]/g, 'c').replace(/ß/g, 'b').replace(/[^\p{L}\d]/gu, '').replace(/^(\d+u?)+(?=\p{L}{2})/u, ''); if (!t || (t.length === 1 && q.c < 55) || /^solo/.test(t)) continue;
    const m = KIND.find((k) => k[1].test(t)); if (m) all.add(m[0]); if (m && (!best || q.c > best.c)) best = { k: m[0], c: q.c };
  }
  if (all.has('picc') && all.has('fl')) best = { k: 'fl' }; else if (all.has('vc') && all.has('cb')) best = { k: 'vc' }; else if (all.has('s') && all.has('a')) best = { k: 's', both: true }; // two on one line
  return best ? { k: best.k, solo, ...(best.both ? { both: true } : {}) } : solo ? { k: '', solo } : null;
}

// The order of a score is fixed, only what is silent is missing. [sign, clefs it is written in (others are unlikely), how much
// it takes to believe in it]; two entries of a sign = two lines. '!' = a soloist
const G = 'G', F = 'F', WOOD = [['picc', G, 0.6], ['fl', G], ['fl', G, 1], ['ob', G], ['ob', G, 1], ['eh', G, 1.5], ['cl', G], ['cl', G, 1], ['bcl', G, 1.5], ['fg', 'F C4'], ['fg', 'F C4', 0.3], ['cfg', F, 1.5]],
  BRASS = [['cor', 'G F'], ['cor', 'G F', 0.3], ['tr', G, 0.2], ['tr', G, 0.8], ['tbn', 'F C4 C3', 0.4], ['tbn', 'F C4 C3', 0.6], ['tbn', F, 1], ['tuba', F, 0.8]], DRUM = [['timp', F, 0.2], ['cassa', 'F P G', 1], ['arpa', G, 1.5], ['arpa', F, 1.5]],
  VOICE = [['s!', 'G C1', 0.5], ['ms!', 'G C1', 0.5], ['a!', 'G C3', 0.9], ['t!', 'G C4', 0.5], ['bar!', F, 1], ['b!', F, 0.5], ['s', 'G C1'], ['a', 'G C3'], ['t', 'G C4'], ['b', F]], ORGAN = [['org', G, 1.5], ['org', F, 1.5], ['pf', G, 1.5], ['pf', F, 1.5]], HIGH = [['vl', G], ['vl', G], ['vla', 'C3']], LOW = [['vc', 'F C4 G'], ['vc', 'F C4 G', 1], ['cb', F]];
const ORDER = [[WOOD, BRASS, DRUM, VOICE, ORGAN, HIGH, LOW], [WOOD, BRASS, DRUM, HIGH, VOICE, ORGAN, LOW], [WOOD, BRASS, DRUM, HIGH, LOW, VOICE, ORGAN], [HIGH, WOOD, BRASS, DRUM, VOICE, LOW, ORGAN], [WOOD, BRASS, DRUM, VOICE, HIGH, LOW, ORGAN]].map((l) => l.flat().map(([k, clef, dear = 0], no) => ({ k: k.replace('!', ''), solo: k.endsWith('!'), sung: VOC.has(k.replace('!', '')), clef: clef.split(' '), dear, no })));
const STRING = new Set(['vl', 'vla', 'vc', 'cb']);

/** which part every line belongs to; systems: [{staves: [staff], idx: [number on the page], r: page}]. null: no orchestra, or the same lines everywhere */
export function layout(systems) {
  const size = systems.map((s) => s.staves.length); if (Math.max(0, ...size) < BIG ) return null;
  const S = systems.map((sy) => { const T = sy.r.text || {}, L = new Set((T.lyr || []).filter((q) => !q.up && (q.w || []).length > 1).map((q) => q.staff)); return { sy, l: sy.staves.map((st, i) => { const q = (T.rows || {})[sy.idx[i]] || {}; return { k: q.k || '', solo: !!q.solo, both: !!q.both, tune: /^(cl|bcl)$/.test(q.k) && !/^(A|Es|C|)$/.test(q.tune || '') ? 'B' : q.tune || '', clef: st.fixClef || st.clef || '', words: L.has(sy.idx[i]) }; }) }; });
  // harp, organ and piano stand on two lines, the name at one of them or between
  S.forEach((s) => s.l.forEach((q, i) => { const n = s.l[i + 1], b = s.l[i - 1]; if (!/^(arpa|org|pf)$/.test(q.k)) return; if (q.clef[0] === 'G' && n && !n.k && n.clef[0] === 'F') n.k = q.k; else if (q.clef[0] === 'F' && b && !b.k && b.clef[0] === 'G') b.k = q.k; }));
  // a page without names has the same lines as the one before, when their clefs are the same: it takes over its names
  const named = (s) => s.l.filter((q) => q.k).length >= s.l.length * 0.4, full = S.map(named), off = (a, b) => a.l.reduce((n, q, i) => n + (q.clef && b.l[i].clef && q.clef[0] !== b.l[i].clef[0] ? 1 : 0), 0);
  S.forEach((s, i) => { if (full[i] && s.l.every((q) => q.k)) return; let b = null; for (let d = 1; d < S.length && !b; d++) for (const o of [S[i - d], S[i + d]]) if (o && !b && full[S.indexOf(o)] && o.l.length === s.l.length && off(s, o) <= s.l.length * 0.08 && s.l.filter((q, n) => q.k && o.l[n].k && !o.l[n].soft && q.k !== o.l[n].k).length <= s.l.length * 0.08) b = o; if (b) s.l.forEach((q, n) => { const o = b.l[n]; if (!q.k && o.k && !o.soft) { q.k = o.k; q.soft = true; q.solo = o.solo; q.both = o.both; if (!q.tune) q.tune = o.tune; } }); });
  S.forEach((s) => s.l.forEach((q, i) => { q.next = !!(s.l[i - 1] && s.l[i - 1].both); })); // sopranos and altos share a line: the next one is the tenor
  if (new Set(S.flatMap((s) => s.l.map((q) => q.k)).filter((k) => k && !VOC.has(k))).size < 3) return null;
  // what is named nowhere in the whole piece hardly plays along; the choir, strings and usual wind may do without a name
  const seen = {}; S.forEach((s) => s.l.forEach((q) => { if (q.k) seen[q.k] = (seen[q.k] || 0) + 1; })); const often = (k) => seen[k] > (S.length > 3 ? Math.max(1, S.length * 0.01) : 0);
  // soloists: only where a name stands twice in a line of staves, "Solo" or a mezzo-soprano is printed. A choir has all its voices
  const twice = S.some((s) => s.l.some((q, i) => VOC.has(q.k) && (q.solo || q.k === 'ms' || s.l.some((o, n) => n > i + 1 && o.k === q.k)))), choir = ['s', 'a', 't', 'b'].some(often), known = (m) => (m.sung ? (m.solo ? twice && (often(m.k) || m.k !== 'a') : choir || often(m.k)) : often(m.k));
  const cost = (m, s) => m.dear + (known(m) ? 0 : m.dear ? 4 : 2) + (s.k ? (s.k === m.k ? -4 : s.soft ? 3 : 5) : 0) + (!s.clef ? 0 : m.clef.some((c) => c === s.clef || (c[0] === s.clef[0] && c[0] !== 'C')) ? 0 : 3) + (s.next && m.k === 'a' ? 3 : 0) + (s.words ? (m.sung ? -2 : 5) : m.sung ? 0.4 : 0) + (m.sung && s.solo !== m.solo && s.solo ? 2 : 0);
  function align(M, l) { // the cheapest way down the order -> for every line the part or -1
    const n = l.length, m = M.length, D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1)), W = Array.from({ length: n + 1 }, () => new Uint8Array(m + 1));
    for (let i = n; i >= 0; i--) for (let j = m; j >= 0; j--) {
      const skip = j < m ? D[i][j + 1] + (STRING.has(M[j].k) ? 0.4 : 0.05) : 0; if (i === n) { D[i][j] = skip; continue; } let b = D[i + 1][j] + 9, w = 1;
      if (j < m) { if (skip < b) { b = skip; w = 2; } const e = D[i + 1][j + 1] + cost(M[j], l[i]); if (e <= b) { b = e; w = 3; } } D[i][j] = b; W[i][j] = w;
    }
    const at = []; let i = 0, j = 0; while (i < n) { const w = W[i][j]; if (w === 2) j++; else { at.push(w === 3 ? j : -1); i++; if (w === 3) j++; } } return { at, c: D[0][0] };
  }
  let M = null, best = 1e9; for (const o of ORDER) { const c = S.reduce((a, s) => a + align(o, s.l).c, 0); if (c < best) { best = c; M = o; } }
  // what hardly ever turned up was a mistake: once more without it
  for (let k = 0; k < 3; k++) {
    const used = M.map(() => 0); S.forEach((s) => align(M, s.l).at.forEach((j) => { if (j >= 0) used[j]++; })); const keep = M.filter((m, j) => used[j] > Math.max(0, (S.length > 12 ? 1 : 0), S.length * 0.02)); if (keep.length === M.length) break; M = keep;
  }
  const at = new Map(S.map((s) => [s.sy.staves, align(M, s.l).at]));
  // the names have to agree with it, otherwise it is another kind of score (recorders, a big band …)
  { let all = 0, ok = 0, named = 0, n = 0; S.forEach((s) => s.l.forEach((q, i) => { n++; if (!q.k || q.soft) return; named++; const m = M[at.get(s.sy.staves)[i]]; all++; if (m && m.k === q.k) ok++; })); if (ok < all * 0.7 || (new Set(size).size < 2 && named < n * 0.5)) return null; }
  const clefs = M.map((m, j) => { const v = {}; S.forEach((s) => at.get(s.sy.staves).forEach((q, i) => { const c = q === j && s.l[i].clef; if (c && m.clef.some((x) => x[0] === c[0])) v[c] = (v[c] || 0) + 1; })); return (Object.entries(v).sort((a, b) => b[1] - a[1])[0] || [m.clef[0]])[0]; });
  const solo = M.some((m) => m.sung && !m.solo), names = M.map((m) => { const g = M.filter((q) => q.k === m.k && q.solo === m.solo); return NAME[m.k] + (m.solo && solo ? ' solo' : '') + (g.length > 1 ? ' ' + (g.indexOf(m) + 1) : ''); });
  const line = new Map(S.map((s) => [s.sy.staves, s.l])), abbr = M.map((m, j) => { const n = /\d$/.exec(names[j]); return SHORT[m.k] + (m.solo && solo ? ' solo' : '') + (n ? ' ' + n[0] : ''); });
  // two lines of a harp, an organ or a piano are one instrument
  const pair = M.map((m, j) => /^(arpa|org|pf)$/.test(m.k) && !!M[j + 1] && M[j + 1].k === m.k && clefs[j][0] === 'G' && clefs[j + 1][0] === 'F');
  return { abbr, pair, kinds: M.map((m) => m.k), tunes: (staves) => line.get(staves).map((q) => q.tune), n: M.length, clefs, names, sung: M.map((m) => m.sung), tenor: M.map((m) => m.k === 't'), at: (staves) => at.get(staves) };
}
const systemsOf = (res) => res.filter((r) => r.staves.length).flatMap((r) => r.systems.map((sy) => ({ idx: sy.staves, r, staves: sy.staves.map((i) => r.staves[i]) })));
/** for the choice after reading: how many lines, how many of them are sung; null for small scores */
export function rowsIn(results) { const L = layout(systemsOf(results)); return L && { n: L.n, sung: L.sung.filter(Boolean).length, names: L.names }; }
/** leaves only some parts in a score that was put together; keep: [true, false …] in the order of the staves */
export function onlyRows(sc, keep) {
  const to = []; let n = 0; keep.forEach((k, i) => { to[i] = k ? n++ : -1; }); if (!n || n === keep.length) return sc; let i = 0;
  sc.parts = sc.parts.map((p) => ({ ...p, staves: p.staves.filter(() => keep[i++]) })).filter((p) => p.staves.length); const S = sc.scan; if (!S) return sc; const row = (l) => (l || []).filter((q) => to[q[0]] >= 0).map((q) => [to[q[0]], ...q.slice(1)]);
  delete S.sung; S.doubt = row(S.doubt); if (S.auto) S.auto = S.auto.filter((q) => to[q.gi] >= 0).map((q) => ({ ...q, gi: to[q.gi] })); if (S.ok) S.ok = S.ok.map((k) => k.split(':')).filter((k) => to[k[1]] >= 0).map((k) => [k[0], to[k[1]], ...k.slice(2)].join(':'));
  S.heads = row(S.heads); S.bars = (S.bars || []).map((b) => b && [...b.slice(0, 3), ...row(b.slice(3))]); if (S.alt) S.alt = Object.fromEntries(Object.entries(S.alt).map(([k, v]) => [k.split(':'), v]).filter(([k]) => to[k[0]] >= 0).map(([k, v]) => [to[k[0]] + ':' + k[1], v])); return sc;
}
