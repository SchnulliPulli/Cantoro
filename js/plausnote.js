// Plausibility, second part (used by js/plausible.js): signs that belong together and special ways of writing.
// styleOf() finds out what kind of piece it is, so that its habits are not reported as mistakes;
// notation() looks at tuplets, ties, slurs, hairpins, pedal, repeats, jumps, words, clefs, voices, cadences.
// Pure module (no DOM).
import { VKEY, tupGroups, tupCount, TUP_NAME, lyrOf, measLenOf, decompose, KINDS } from './editor.js';

const mod = (a, n) => ((a % n) + n) % n;
const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
const evAt = (s, gi, v) => s.parts.flatMap((p) => p.staves)[gi][VKEY[v]];
const top = (e) => Math.max(...e.n.map((n) => n.m)), low = (e) => Math.min(...e.n.map((n) => n.m));
const bars = (n) => (n === 1 ? 'einem Takt' : `${n} Takten`);

// ----- what kind of piece is it? -----
export function styleOf(sc, L, E, outside) {
  const sound = E.flat(2).filter((q) => !q.e.rest && q.e.n.length && L.staves[q.gi].s.clef !== 'perc'), S = {};
  // bars that did not work out: all by the same amount = another metre; many different = free rhythm (recitative, chant)
  const D = ((sc.scan && sc.scan.doubt) || []).filter((d) => d[3] > 1), perBar = new Map(); D.forEach(([, m, , f]) => { if (!perBar.has(m)) perBar.set(m, []); perBar.get(m).push(f); });
  const all = [...perBar].filter(([m, f]) => m > 0 && m < L.nMeas - 1 && f.length >= Math.max(1, L.staves.length * 0.6) && f.every((x) => x === f[0])).map(([m, f]) => [m, f[0]]), n = Math.max(1, L.nMeas - 2);
  const cnt = {}; all.forEach(([, f]) => { cnt[f] = (cnt[f] || 0) + 1; }); const best = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
  if (n >= 5 && best && best[1] > n * 0.55 && best[1] > all.length * 0.8) S.metre = { short: +best[0], n: best[1] };
  else if (n >= 5 && all.length > n * 0.5 && Object.keys(cnt).length > 2) S.free = all.length;
  // bars that share one bar length: before and after a repeat sign or a double line in the middle of a bar
  S.halves = new Set();
  const M = sc.meas || {}, fill = new Map(all), len = (m) => L.mLen[m], first = perBar.get(0), last = perBar.get(L.nMeas - 1), whole = (f) => f && f.every((x) => x === f[0]) && f[0];
  let rep = 0;
  for (let m = 0; m < L.nMeas; m++) {
    const b = (M[m] || {}).bar;
    if (/^rep(S|SE|B)$/.test(b || '') && b !== 'repSE') rep = m;
    const f = fill.get(m) || (m === L.nMeas - 1 ? whole(last) : 0), g = fill.get(m + 1), r = rep === 0 ? (sc.pickup ? len(1) - sc.pickup : whole(first)) : fill.get(rep);
    if (f && g && Math.abs(f + g - len(m)) < 1 && (/^(repE|repSE|double)$/.test(b || '') || (M[m + 1] || {}).bar === 'repS')) { S.halves.add(m); S.halves.add(m + 1); }
    if (f && r && Math.abs(f + r - len(m)) < 1 && /^rep(E|SE|B)$/.test(b || '')) { S.halves.add(m); S.halves.add(rep); }
    if (b === 'repSE') rep = m + 1;
  }
  // all voices equally short: printed like that. In the last bar nothing to say, elsewhere one message for all
  S.same = new Set([...perBar].filter(([, f]) => L.staves.length > 1 && f.length === L.staves.length && whole(f)).map(([m]) => m));
  if (whole(first) && whole(last) && Math.abs(whole(first) + whole(last) - len(0)) < 1) { S.halves.add(0); S.halves.add(L.nMeas - 1); }
  // harmony: jazz, pop and modern pieces live on sounds that a chorale would not have
  const T = [...new Set(sound.map((q) => q.t))].sort((a, b) => a - b).filter((t) => (t - L.mStart[L.measAt(t)]) % 48 === 0); let k = 0, odd = 0; const act = [...sound].sort((a, b) => a.t - b.t); let i0 = 0;
  for (const t of T) { while (i0 < act.length && act[i0].t < t - 768) i0++; const on = []; for (let i = i0; i < act.length && act[i].t <= t; i++) if (act[i].t + act[i].len > t) on.push(...act[i].e.n.map((x) => mod(x.m, 12))); if (new Set(on).size < 3) continue; k++; if (outside(new Set(on))) odd++; }
  S.colour = k >= 12 && odd > k * 0.38; // rich or modern harmony throughout
  // lines that leap all the time (broken chords, organ pedal, bass guitar): leaps are their style
  S.leapy = new Set();
  E.forEach((pv, v) => pv.forEach((evs, gi) => { const N = evs.filter((q) => !q.e.rest && q.e.n.length === 1); let c = 0; for (let i = 1; i < N.length; i++) if (Math.abs(top(N[i].e) - top(N[i - 1].e)) > 9) c++; if (c >= 4 && c > N.length * 0.05) S.leapy.add(gi + ':' + v); }));
  // the bass stays on one note (pedal point, drone): the chords above it are free
  S.pedal = (t) => { const on = act.filter((q) => q.t <= t && q.t + q.len > t); if (on.length < 3) return false; const b = on.reduce((x, q) => (low(q.e) < low(x.e) ? q : x)), m = low(b.e); if (b.len >= 192) return true; const N = E[b.v][b.gi].filter((q) => !q.e.rest), i = N.indexOf(b); let a = i, z = i; while (a > 0 && low(N[a - 1].e) === m) a--; while (z < N.length - 1 && low(N[z + 1].e) === m) z++; return N[z].t + N[z].len - N[a].t >= 336; };
  return S;
}

// chord tones of a written chord symbol
export const symbolAt = (list, t) => { let c = null; for (const q of list) { if (q.t > t) break; c = q; } if (!c || !KINDS[c.e.ch.k]) return null; return new Set([...KINDS[c.e.ch.k].iv.map((x) => mod(x + c.e.ch.r, 12)), ...(c.e.ch.b != null ? [mod(c.e.ch.b, 12)] : [])]); };

// another metre: the filled-up rests at the end of the bars go, bars that were full keep their length as free bars
function reMetre(s, L, short, [b, bt]) {
  const st = s.parts.flatMap((p) => p.staves), meas = s.meas || (s.meas = {}), drop = new Map();
  for (let m = 0; m < L.nMeas; m++) {
    const V = []; let ok = true;
    L.pv.forEach((pv, v) => pv.forEach((ps, gi) => {
      const q = ps.filter((x) => x.t >= L.mStart[m] && x.t < L.mStart[m] + L.mLen[m]); if (!q.length) return;
      let left = short; const cut = []; for (let i = q.length - 1; i >= 0 && left > 0 && q[i].e.rest && !q[i].e.gr; i--) { cut.push(q[i]); left -= q[i].len; }
      if (left > 0 || !cut.every((x) => x.first && x.last)) ok = false; else V.push({ gi, v, cut, back: -left });
    }));
    if (ok && V.length) V.forEach((x) => { const k = x.gi + ':' + x.v; if (!drop.has(k)) drop.set(k, []); drop.get(k).push(x); }); else if (m || !s.pickup) (meas[m] || (meas[m] = {})).cad = L.mLen[m];
  }
  for (const [k, l] of drop) { const [gi, v] = k.split(':'), ev = st[gi][VKEY[v]]; for (const { cut, back } of l.reverse()) { const at = cut[cut.length - 1].ei; ev.splice(at, cut.length, ...(back > 0 ? decompose(back).map((d) => ({ d: d.d, dots: d.dots || 0, rest: true, n: [] })) : [])); } }
  s.beats = b; s.beatType = bt; if (s.scan && s.scan.doubt) s.scan.doubt = s.scan.doubt.filter((d) => d[3] !== short);
}

// one bar that is shorter than its metre in all voices
export function shortBar(s, L, m, short) {
  const st = s.parts.flatMap((p) => p.staves);
  L.pv.forEach((pv, v) => pv.forEach((ps, gi) => {
    const q = ps.filter((x) => x.t >= L.mStart[m] && x.t < L.mStart[m] + L.mLen[m]), cut = []; let left = short;
    for (let i = q.length - 1; i >= 0 && left > 0 && q[i].e.rest && !q[i].e.gr; i--) { cut.push(q[i]); left -= q[i].len; }
    if (!cut.length || left > 0) return;
    st[gi][VKEY[v]].splice(cut[cut.length - 1].ei, cut.length, ...(left < 0 ? decompose(-left).map((d) => ({ d: d.d, dots: d.dots || 0, rest: true, n: [] })) : []));
  }));
  const M = s.meas || (s.meas = {}); (M[m] || (M[m] = {})).cad = L.mLen[m] - short;
  if (s.scan && s.scan.doubt) s.scan.doubt = s.scan.doubt.filter((d) => d[1] !== m);
}

export function notation({ sc, L, E, S, add, lab, name, roles, RG, perc }) {
  const M = sc.meas || {}, nM = L.nMeas, first = (m) => { for (const g of E[0]) { const q = g.find((z) => z.m === m); if (q) return q; } return null; };
  // one page of a longer piece: words, ties, slurs and repeats may go on on the next page
  const goesOn = !/^(final|repE|repB)$/.test((M[nM - 1] || {}).bar || '') && !!(sc.scan || nM > 3), endT = L.mStart[nM - 1];
  const atBar = (m, o) => { const q = first(m); if (q) add({ ...lab(q), m, ...o }); };
  const setM = (m, f) => (s) => { const a = (s.meas = s.meas || {})[m] || (s.meas[m] = {}); f(a); };
  const lines = []; E.forEach((pv, v) => pv.forEach((evs, gi) => { if (evs.length) lines.push({ gi, v, evs, ev: L.staves[gi].s[VKEY[v]], part: sc.parts[L.staves[gi].pi], perc: perc(gi), role: roles[gi + ':' + v] }); }));

  // ----- whole piece: metre and free rhythm -----
  if (S.metre) {
    const l = measLenOf(sc.beats, sc.beatType) - S.metre.short, t = { 48: [1, 4], 72: [3, 8], 96: [2, 4], 144: [3, 4], 192: [4, 4], 216: [9, 8], 240: [5, 4], 288: [6, 4], 120: [5, 8], 168: [7, 8] }[l];
    if (t) atBar(0, { type: 'metre', level: 2, key: l, msg: `In ${bars(S.metre.n)} fehlt immer gleich viel. Das Stück steht vermutlich im ${t.join('/')}-Takt, nicht im ${sc.beats}/${sc.beatType}-Takt.`, fixes: [{ label: `${t.join('/')}-Takt daraus machen`, go: (s) => reMetre(s, L, S.metre.short, t) }] });
  }
  if (S.free) atBar(0, { type: 'free', level: 1, key: 'f', msg: `${S.free} Takte haben verschiedene Längen. Vielleicht ein Rezitativ, ein Choral ohne feste Takte oder eine Kadenz: Solche Takte lassen sich als „freie Länge“ setzen.`, fixes: [] });

  for (const l of lines) {
    const { gi, v, evs, ev } = l, tg = ev.some((e) => e.tup) ? tupGroups(ev) : [];
    const go = (f) => (s) => f(evAt(s, gi, v), s);
    const N = evs.filter((q) => !q.e.rest && q.e.n.length);
    // ----- tuplets that are not full -----
    let run = null;
    evs.forEach((q, i) => {
      const g = tg[q.ei]; if (g && g.start) run = q;
      const nx = evs[i + 1], gn = nx && tg[nx.ei];
      if (g && g.miss > 0.5 && (!gn || gn.start)) {
        const c = tupCount(q.e.tup), a = run || q, from = a.ei, to = q.ei;
        add({ type: 'tuplet', level: 2, ...lab(a), key: a.ei, msg: `${TUP_NAME[c] || 'Gruppe'} ist nicht vollständig: Es fehlt mindestens eine Note oder Pause.`, fixes: [{ label: 'Als normale Notenwerte schreiben', go: go((e) => { for (let j = from; j <= to; j++) if (e[j]) { delete e[j].tup; delete e[j].tl; } }) }] });
      }
    });
    // ----- one chord, the same note twice; one tone written as two -----
    for (const q of N) {
      const ns = q.e.n, d = ns.findIndex((n, i) => ns.some((o, j) => j < i && o.m === n.m));
      if (d >= 0 && !l.perc) { const a = ns.find((o, j) => j < d && o.m === ns[d].m), sp = (a.p || 0) !== (ns[d].p || 0); add({ type: 'double', level: 1, ...lab(q), key: q.ei + '.' + d, ni: d, msg: sp ? `${name(a)} und ${name(ns[d])} sind derselbe Ton, zweimal geschrieben.` : `${name(ns[d])} steht im Akkord doppelt.`, fixes: [{ label: 'Einen davon entfernen', auto: true, done: 'Doppelten Ton entfernt', go: go((e) => { e[q.ei].n.splice(d, 1); }) }] }); }
    }
    // ----- ties -----
    N.forEach((q, i) => {
      if (!q.e.tie || l.perc) return; const b = N[i + 1], end = q.t + q.len;
      if (!b || b.t > end + 0.5) { if (l.role && (b || !goesOn) && !/^(repE|repSE|repB)$/.test((M[q.m] || {}).bar || '') && !(M[q.m] || {}).volta) add({ type: 'tieend', level: 1, ...lab(q), key: q.ei, msg: 'Der Haltebogen führt zu keiner Note.', fixes: [{ label: 'Bogen entfernen', auto: true, done: 'Bogen ohne Ziel entfernt', go: go((e) => { delete e[q.ei].tie; }) }] }); return; } // instruments: let it ring
      for (const n of q.e.n) { const j = b.e.n.findIndex((o) => o.m === n.m && (o.p || 0) !== (n.p || 0)); if (j >= 0 && L.mKey[q.m] === L.mKey[b.m]) { add({ type: 'enh', level: 1, ...lab(b), key: b.ei + '.' + j, ni: j, msg: `Der gebundene Ton heißt erst ${name(n)}, dann ${name(b.e.n[j])}.`, fixes: [{ label: `Beide als ${name(n)}`, go: go((e) => { e[b.ei].n[j].p = n.p || 0; }) }, { label: `Beide als ${name(b.e.n[j])}`, go: go((e) => { const o = e[q.ei].n.find((x) => x.m === n.m); if (o) o.p = b.e.n[j].p || 0; }) }] }); break; } }
    });
    // ----- slurs, hairpins, pedal: a beginning needs an end -----
    const pair = (a, z, what, label) => {
      let open = null;
      for (const q of evs) {
        if (q.e[z] && !open && !(q.e[a] && z !== a)) { if (!evs.some((o) => o.t < q.t && o.e[a])) add({ type: 'span', level: 1, ...lab(q), key: z + q.ei, msg: `${what} endet hier, hat aber keinen Anfang.`, fixes: [{ label: `${label} entfernen`, auto: true, done: `${label} ohne Anfang entfernt`, go: go((e) => { delete e[q.ei][z]; }) }] }); }
        if (q.e[a] && q.e[z] && !open) continue; // begins and ends on one note
        if (q.e[z]) open = null;
        if (q.e[a]) { if (open && a !== 'slS') bad(open); open = q; }
      }
      if (open && !(goesOn && open.t >= endT - (L.mLen[nM - 1] || 0) * 2)) bad(open);
      function bad(q) { if (L.staves[gi].s[VKEY[1 - v]] && (L.staves[gi].s[VKEY[1 - v]] || []).some((e) => e[z])) return; add({ type: 'span', level: 1, ...lab(q), key: a + q.ei, msg: `${what} beginnt hier, hat aber kein Ende.`, fixes: [{ label: `${label} entfernen`, auto: true, done: `${label} ohne Ende entfernt`, go: go((e) => { delete e[q.ei][a]; }) }] }); }
    };
    pair('slS', 'slE', 'Ein Bindebogen', 'Bogen'); pair('hp', 'hpE', 'Eine Gabel (cresc./decresc.)', 'Gabel'); if (evs.some((q) => q.e.pedE)) pair('ped', 'pedE', 'Das Pedal', 'Pedalzeichen');
    // ----- signs that need a note -----
    for (const q of evs) if (q.e.rest && q.e.art && q.e.art.some((a) => !/fermata|breath-mark|caesura/.test(a))) add({ type: 'restart', level: 1, ...lab(q), key: q.ei, msg: 'Ein Spielzeichen (Akzent, Staccato …) steht bei einer Pause.', fixes: [{ label: 'Zeichen entfernen', auto: true, done: 'Spielzeichen an einer Pause entfernt', go: go((e) => { e[q.ei].art = e[q.ei].art.filter((a) => /fermata|breath-mark|caesura/.test(a)); }) }] });
    // ----- words -----
    for (let vs = 1; vs <= 6; vs++) {
      const W = N.filter((q) => lyrOf(q.e, vs)); if (W.length < 3) continue; const f = vs === 1 ? 'lyr' : 'ly' + vs;
      N.forEach((q, i) => { if (i && N[i - 1].e.tie && lyrOf(q.e, vs) && N[i - 1].e.n.some((a) => q.e.n.some((b) => b.m === a.m)) && N[i - 1].t + N[i - 1].len >= q.t - 0.5) add({ type: 'tiesyl', level: 1, ...lab(q), key: f + q.ei, msg: `Die Silbe „${lyrOf(q.e, vs)}“ steht unter einer angebundenen Note, die nicht neu gesungen wird.`, fixes: !lyrOf(N[i + 1] ? N[i + 1].e : {}, vs) && N[i + 1] ? [{ label: 'Silbe zur nächsten Note', go: go((e) => { e[N[i + 1].ei][f] = e[q.ei][f]; delete e[q.ei][f]; }) }] : [] }); });
      const z = W[W.length - 1]; if (!(goesOn && z.m >= nM - 1) && /[^-]-$/.test(lyrOf(z.e, vs))) add({ type: 'sylend', level: 1, ...lab(z), key: f + z.ei, msg: `Nach „${lyrOf(z.e, vs)}“ fehlt der Rest des Wortes.`, fixes: [{ label: 'Trennstrich entfernen', go: go((e) => { e[z.ei][f] = e[z.ei][f].replace(/-$/, ''); }) }] });
      // several new notes in a row without a syllable and without a slur, in a line that is sung syllable by syllable
      const i0 = N.indexOf(W[0]), i1 = N.indexOf(z), mid = N.slice(i0, i1 + 1); let on = false, bare = [];
      const gaps = [], flush = () => { if (bare.length >= 3) gaps.push(bare); bare = []; }, tell = () => { if (gaps.length > 2 || W.length < mid.length * 0.9) return; gaps.forEach((bare) => add({ type: 'nosyl', level: 1, ...lab(bare[0]), key: f + bare[0].ei, msg: `${bare.length} Noten ohne Silbe und ohne Bogen. Fehlt hier Text?`, fixes: [] })); };
      mid.forEach((q, i) => { if (q.e.slS) on = true; const held = i && mid[i - 1].e.tie; if (lyrOf(q.e, vs) || on || held || /_$/.test(lyrOf((mid[i - 1] || q).e, vs) || '')) flush(); else bare.push(q); if (q.e.slE) on = false; }); flush(); tell();
    }
    // ----- clef and octave of the whole line -----
    if (l.role && RG[l.role] && !l.perc && v === 0 && N.length >= 8) {
      const c = L.staves[gi].s.clef, m0 = med(N.map((q) => top(q.e))), r = RG[l.role], inside = (x) => x >= r[2] - 2 && x <= r[3] + 2;
      if (!inside(m0) && !evs.some((q) => q.e.clef)) {
        const o = [-12, 12].find((x) => inside(m0 + x));
        const other = c === 'G' && o === -12 && /Tenor|Bari|Bass/.test(l.role) ? 'G8' : c === 'G8' && o === 12 ? 'G' : null;
        if (o && (!sc.scan || other === 'G8')) add({ type: 'octave', level: 2, ...lab(N[0]), key: 'o', msg: `${l.role} liegt durchgehend eine Oktave zu ${o < 0 ? 'hoch' : 'tief'}.${other === 'G8' ? ' Unter dem Schlüssel steht wohl eine kleine 8.' : ''}`, fixes: [{ label: `Alles eine Oktave ${o < 0 ? 'tiefer' : 'höher'}`, go: (s) => { const st = s.parts.flatMap((p) => p.staves)[gi]; VKEY.forEach((k) => (st[k] || []).forEach((e) => (e.n || []).forEach((n) => { n.m += o; }))); if (other) st.clef = other; } }] });
      }
    }
  }

  // ----- two voices in one staff written the wrong way round -----
  L.staves.forEach((_, gi) => {
    const A = E[0][gi], B = E[1] && E[1][gi]; if (!A || !B || !B.length || perc(gi)) return; let n = 0, x = 0, at = null;
    for (const q of B) { if (q.e.rest) continue; const a = A.find((z) => z.t === q.t && !z.e.rest); if (!a) continue; n++; if (top(a.e) < low(q.e)) { x++; at = at || a; } }
    if (n >= 8 && x > n * 0.8) add({ type: 'swap', level: 1, ...lab(at), key: 's', msg: 'Die Oberstimme liegt fast immer unter der Unterstimme. Die Stimmen sind wohl vertauscht.', fixes: [{ label: 'Stimmen tauschen', go: (s) => { const q = s.parts.flatMap((p) => p.staves)[gi], a = q.ev; q.ev = q.v2; q.v2 = a; } }] });
  });

  // ----- signs that all voices have at one place -----
  const sung = lines.filter((l) => l.v === 0 && !l.perc && (l.role || lines.filter((q) => q.v === 0).length >= 3)), many = sung.length >= 3;
  if (many) {
    const T = new Map(); sung.forEach((l) => l.evs.forEach((q) => { if (!T.has(q.t)) T.set(q.t, []); T.get(q.t).push(q); }));
    for (const [, qs] of T) {
      if (qs.length < 3) continue;
      const D = qs.filter((q) => q.e.dyn); if (D.length >= 3 && sung.some((l) => l.role)) { const c = {}; D.forEach((q) => { c[q.e.dyn] = (c[q.e.dyn] || 0) + 1; }); const b = Object.entries(c).sort((x, y) => y[1] - x[1])[0], w = D.filter((q) => q.e.dyn !== b[0]); if (w.length === 1 && b[1] >= 2 && b[1] >= D.length - 1 && /f/.test(w[0].e.dyn) !== /f/.test(b[0])) add({ type: 'dyn', level: 1, ...lab(w[0]), key: 'd' + w[0].ei, msg: `Hier steht ${w[0].e.dyn}, in den anderen Stimmen ${b[0]}.`, fixes: [{ label: `${b[0]} statt ${w[0].e.dyn}`, auto: b[1] >= 3, go: (s) => { evAt(s, w[0].gi, w[0].v)[w[0].ei].dyn = b[0]; } }] }); }
      const F = (q) => (q.e.art || []).includes('fermata'), f = qs.filter(F), z = qs.filter((q) => !F(q));
      if (f.length >= 3 && z.length === 1 && qs.length === sung.length && z[0].len === f[0].len) add({ type: 'ferm', level: 1, ...lab(z[0]), key: 'f' + z[0].ei, msg: 'Alle anderen Stimmen haben hier eine Fermate.', fixes: [{ label: 'Fermate setzen', auto: true, done: 'Fermate ergänzt', go: (s) => { const e = evAt(s, z[0].gi, z[0].v)[z[0].ei]; (e.art || (e.art = [])).push('fermata'); } }] });
    }
  }

  // ----- repeats, endings, jumps -----
  const nav = {}; let open = 0, opened = -1;
  for (let m = 0; m < nM; m++) {
    const a = M[m] || {}, b = a.bar;
    if (a.nav) (nav[a.nav] || (nav[a.nav] = [])).push(m);
    if (b === 'repS' || b === 'repB') { if (open) atBar(opened, { type: 'rep', level: 1, key: 'S' + opened, msg: 'Die Wiederholung beginnt hier, ihr Ende fehlt.', fixes: [{ label: 'Zeichen entfernen', go: setM(opened, (q) => { delete q.bar; }) }, { label: `Ende vor Takt ${m + (L.pickup ? 0 : 1) + (L.no0 || 0)}`, go: setM(m - 1, (q) => { q.bar = q.bar === 'repS' ? 'repB' : 'repE'; }) }] }); open = 1; opened = m; }
    if (/^rep(E|SE|B)$/.test(b || '')) { open = 0; if (b === 'repSE') { open = 1; opened = m + 1; } }
    if (a.volta) {
      const w = String(a.volta), nx = M[m + 1] && M[m + 1].volta;
      if (/^1/.test(w) && String(nx || '') !== w) { // last bar of the first ending
        if (!/^rep(E|SE|B)$/.test(b || '') && nx) atBar(m, { type: 'volta', level: 1, key: 'r' + m, msg: 'Am Ende der ersten Klammer fehlt das Wiederholungszeichen.', fixes: [{ label: 'Zeichen setzen', go: setM(m, (q) => { q.bar = 'repE'; }) }] });
        if (!nx && w === '1' && m < nM - 1) atBar(m, { type: 'volta', level: 1, key: 'n' + m, msg: 'Nach der ersten Klammer fehlt die zweite.', fixes: [{ label: 'Nächster Takt als Klammer 2', go: setM(m + 1, (q) => { q.volta = '2'; }) }] });
      }
      if (/^2/.test(w) && !/^1/.test(w) && !(M[m - 1] && M[m - 1].volta)) atBar(m, { type: 'volta', level: 1, key: 'f' + m, msg: 'Zweite Klammer ohne erste.', fixes: [{ label: 'Klammer entfernen', go: (s) => { for (let k = m; s.meas[k] && String(s.meas[k].volta || '') === w; k++) delete s.meas[k].volta; } }] });
    }
  }
  if (open && !goesOn && opened < nM && opened >= 0) atBar(opened, { type: 'rep', level: 1, key: 'S' + opened, msg: 'Die Wiederholung beginnt hier, ihr Ende fehlt.', fixes: [{ label: 'Ende im letzten Takt', go: setM(nM - 1, (q) => { q.bar = 'repE'; }) }, { label: 'Zeichen entfernen', go: setM(opened, (q) => { if (q.bar === 'repSE') q.bar = 'repE'; else delete q.bar; }) }] });
  const has = (k) => nav[k] && nav[k].length, say = (k, msg) => atBar(nav[k][0], { type: 'nav', level: 1, key: k, msg, fixes: [] });
  const DSS = ['ds', 'dsfine', 'dscoda', 'dscoda2'], leaves = Object.values(M).some((a) => a && (/^tocoda/.test(a.nav || '') || a.toCoda || a.toCoda2));
  for (const k of DSS) if (has(k) && !has('segno')) say(k, 'Dal Segno, aber das Segno-Zeichen 𝄋 fehlt.');
  for (const k of ['dcfine', 'dsfine']) if (has(k) && !has('fine')) say(k, '„al Fine“, aber „Fine“ steht nirgends.');
  for (const k of ['dccoda', 'dscoda', 'dccoda2', 'dscoda2']) if (has(k)) { if (!has('coda') && !has('coda2')) say(k, '„al Coda“, aber das Coda-Zeichen 𝄌 fehlt.'); else if (!leaves && (nav.coda || []).length < 2) say(k, '„al Coda“, aber die Absprungstelle („To Coda“) fehlt.'); }
  if (has('segno') && !DSS.some(has)) say('segno', 'Ein Segno-Zeichen 𝄋, aber kein Dal Segno (D.S.).');

  // ----- minor: the leading note of the last cadence without its sharp -----
  if (!S.colour) {
    const K = L.mKey[nM - 1], tonic = mod(9 + 7 * K, 12), snd = E.flat(2).filter((q) => !q.e.rest && q.e.n.length && !perc(q.gi)), end = Math.max(0, ...snd.map((q) => q.t + q.len)), fin = snd.filter((q) => q.t + q.len >= end - 0.5), f0 = fin.length ? Math.max(...fin.map((q) => q.t)) : 0;
    if (fin.length >= 3 && mod(Math.min(...fin.map((q) => low(q.e))), 12) === tonic && fin.some((q) => q.e.n.some((n) => mod(n.m, 12) === mod(tonic + 3, 12) || mod(n.m, 12) === mod(tonic + 4, 12)))) {
      const lt = mod(tonic - 1, 12), sub = mod(tonic - 2, 12), pre = snd.filter((q) => q.t < f0 && q.t + q.len >= f0 - 0.5);
      const raised = snd.some((q) => q.t < f0 - 96 && q.e.n.some((n) => mod(n.m, 12) === lt));
      if (raised && pre.length >= 3 && mod(Math.min(...pre.map((q) => low(q.e))), 12) === mod(tonic + 7, 12) && !pre.some((q) => q.e.n.some((n) => mod(n.m, 12) === lt))) for (const q of pre) q.e.n.forEach((n, ni) => {
        if (mod(n.m, 12) !== sub) return; const nx = E[q.v][q.gi].find((z) => z.t >= f0 - 0.5 && !z.e.rest); if (!nx || !nx.e.n.some((z) => z.m === n.m + 2)) return;
        const r = { ...n, m: n.m + 1, p: (n.p || 0) + 1 }; add({ type: 'lead', level: 1, ...lab(q), key: q.ei + '.' + ni, ni, msg: `${name(n)} vor dem Schlussakkord: Der Leitton ist sonst erhöht. Fehlt ein Vorzeichen?`, fixes: [{ label: `${name(r)} statt ${name(n)}`, go: (s) => { evAt(s, q.gi, q.v)[q.ei].n[ni] = r; } }] });
      });
    }
  }
}
