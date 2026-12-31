// Plausibility check of a score (after a scan, or for any piece): does the rhythm work out, do the voices
// stand under each other, are there odd leaps, notes out of range, sounds that fit no harmony, wrong keys?
// Every finding says where and why, most of them come with a correction to accept. Pure module (no DOM).
import { putVoices } from './ki.js';
import { layout, measNo, evLen, decompose, keyAlter, STEPS, STEP_PC, VKEY, soundShift, partKeyShift } from './editor.js';
import { sungLines, LEVELS } from './choir.js';
import { readings } from './lesart.js';
import { styleOf, notation, symbolAt, shortBar } from './plausnote.js';

const mod = (a, n) => ((a % n) + n) % n;
const CH = [[0, 4, 7], [0, 3, 7], [0, 3, 6], [0, 4, 8], [0, 4, 7, 10], [0, 4, 7, 11], [0, 3, 7, 10], [0, 3, 6, 10], [0, 3, 6, 9], [0, 5, 7], [0, 2, 7]];
// how many sounding pitch classes do not belong to the best fitting chord
function outside(pcs) { let b = 99; for (let r = 0; r < 12; r++) for (const c of CH) { const s = new Set(c.map((x) => (x + r) % 12)); let n = 0; for (const p of pcs) if (!s.has(p)) n++; if (n < b) b = n; } return b; }
// written place of a note (step + octave) and the key's note on a neighbouring place
const placeOf = (n) => { const base = n.m - (n.p || 0), pc = mod(base, 12), i = STEPS.findIndex((s) => STEP_PC[s] === pc); return i < 0 ? null : (Math.floor(base / 12) - 1) * 7 + i; };
const fromPlace = (pl, ka) => { const s = STEPS[mod(pl, 7)], a = ka[s]; return { m: (Math.floor(pl / 7) + 1) * 12 + STEP_PC[s] + a, p: Math.sign(a) }; };
const NAME_DE = (n) => { const pc = mod(n.m - (n.p || 0), 12), s = STEPS.find((q) => STEP_PC[q] === pc) || 'C'; const p = n.p || 0; const base = s === 'B' ? 'H' : s; return p > 0 ? base + 'is' : p < 0 ? (s === 'B' ? 'B' : s === 'E' ? 'Es' : s === 'A' ? 'As' : base + 'es') : base; };

// After a scan: one question per bar, whatever is doubtful in it and in however many staves. What is most likely right anyway
// (single words, a head between two places, a speck in an empty bar) is set aside as a trifle. Of the bars asked about on 84 test pages 8 of 10 were wrong
const BIG = /^(short|left|align|unsure|harm|number|metre|octave|tuplet|two)$/;
export function cards(list) {
  const big = [], small = [], at = new Map();
  for (const x of list) {
    if (!BIG.test(x.type) || x.speck || (x.type === 'align' && x.c < 1)) { small.push(x); continue; }
    const own = /^(number|metre|octave|tuplet)$/.test(x.type), f = own ? null : at.get(x.m); // about more than this bar: a question of its own
    if (!f) { x.peers = []; if (!own) at.set(x.m, x); big.push(x); } else f.peers.push(x);
  }
  // the staff with a correction to offer comes first
  return { big: big.map((x) => { const all = [x, ...x.peers], h = all.find((q) => q.fixes.length) || x; delete x.peers; h.peers = all.filter((q) => q !== h); return h; }), small };
}

const PITCH = new Set(['harm', 'cross', 'place', 'leap', 'range', 'octave', 'lead', 'swap', 'tie', 'double']); // clapping and drums have a rhythm, no pitches
export function plausible(sc, { name = NAME_DE, max = 60 } = {}) {
  const L = layout(sc), out = [], ok = new Set((sc.scan && sc.scan.ok) || []);
  const add = (o) => { if (PITCH.has(o.type) && o.gi != null && L.staves[o.gi] && L.staves[o.gi].s.clef === 'perc') return; o.bar = measNo(L, o.m); o.id = `${o.type}:${o.gi}:${o.v || 0}:${o.m}:${o.key ?? ''}`; if (!ok.has(o.id)) out.push(o); };
  // events with their times
  const E = L.pv.map((pv) => pv.map((ps) => ps.filter((q) => q.first && !q.e.gr).map((q) => ({ gi: q.gi, v: q.v, ei: q.ei, e: q.e, t: q.t, len: evLen(q.e), m: L.measAt(q.t) }))));
  const all = E.flat(2), sound = all.filter((q) => !q.e.rest && q.e.n.length);
  const perc = (gi) => L.staves[gi].s.clef === 'perc', written = (gi, v) => L.staves[gi].s[VKEY[v]];
  // transposing instruments: what sounds, and the key as it stands in their part
  const shift = L.staves.map((s) => soundShift(sc, s.pi)), keyShift = L.staves.map((s) => partKeyShift(sc, s.pi)), ossia = (gi) => !!sc.parts[L.staves[gi].pi].ossia;
  const snd = (q, n) => mod(n.m + shift[q.gi], 12), kaOf = (q, m) => { let f = L.mKey[m] + keyShift[q.gi]; while (f > 7) f -= 12; while (f < -7) f += 12; return keyAlter(f); };
  const S = styleOf(sc, L, E, outside), syms = all.filter((q) => q.e.ch).sort((a, b) => a.t - b.t);
  const lab = (q) => ({ gi: q.gi, v: q.v, ei: q.ei, m: q.m });

  // ----- 1 rhythm: what did not work out while reading -----
  const done = new Set([...ok].map((k) => k.split(':')).filter((k) => /^(short|left|align|unsure|two)$/.test(k[0])).map((k) => k[1] + ':' + k[3]));
  // a scan: the network reads the place of a note very well (checked on 84 pages with known notes: of 260 questions about
  // single notes 19 were justified). So it is only asked where the picture and the music both speak for something else
  const scan = !!(sc.scan && sc.scan.bars), weak = new Set(((sc.scan && sc.scan.heads) || []).map((h) => h.slice(0, 4).join(':'))), isWeak = (q, n) => !scan || weak.has([q.gi, q.v, q.ei, n.m].join(':'));
  const upbeat = sc.pickup ? L.mLen[0] : 0;
  for (const [gi, m, c, fill, drop, off, gap2] of (sc.scan && sc.scan.doubt) || []) {
    if (!L.staves[gi] || m >= L.nMeas || done.has(gi + ':' + m)) continue;
    if (upbeat && m === L.nMeas - 1 && fill === upbeat && !drop) continue; // upbeat and last bar make one bar together
    if (S.metre && fill === S.metre.short && !drop) continue; // one message for the whole piece
    if (S.halves.has(m) && !drop && !off) continue; // one bar in two parts, around a repeat sign or a double line
    if (S.free && !drop && c < 4) continue;
    if (S.same.has(m) && !drop) {
      const q = gi === 0 && !S.free && m < L.nMeas - 1 && (E[0][0] || []).find((z) => z.m === m);
      if (q) add({ type: 'short', level: 2, ...lab(q), key: 'alle' + fill, msg: `Alle Stimmen sind hier gleich lang, aber kürzer als der Takt (es fehlt ${lenText(fill)}). Vielleicht ist der Takt so gedruckt.`, fixes: [{ label: 'Kurzen Takt so übernehmen', go: (s) => shortBar(s, L, m, fill) }] });
      continue;
    }
    const evs = (E[0][gi] || []).filter((q) => q.m === m); if (!evs.length) continue;
    if (perc(gi)) { // clapping, drums: no tones, only the rhythm. What this line does most often is offered
      const nP = out.length, pat = new Map(); for (const q of E[0][gi]) { const k = pat.get(q.m) || pat.set(q.m, []).get(q.m); k.push(q.e); } const key = (l) => l.map((e) => (e.rest ? 'r' : 'x') + e.d + (e.dots || 0)).join(' '), own = key(evs.map((q) => q.e)), cnt = new Map();
      for (const [b, l] of pat) if (b !== m && L.mLen[b] === L.mLen[m] && l.some((e) => !e.rest)) { const k = key(l); if (k !== own) { const z = cnt.get(k) || { n: 0, l }; z.n++; cnt.set(k, z); } }
      add({ type: 'unsure', level: 1, ...lab(evs[0]), key: 'c', msg: 'Der Rhythmus war hier schwer zu lesen. Vergleiche ihn mit dem Blatt.', fixes: [...cnt.values()].filter((z) => z.n > 1).sort((x, y) => y.n - x.n).slice(0, 2).map((z) => ({ label: 'Wie in anderen Takten dieser Zeile', pic: true, go: (s) => { const l = at(s, gi).ev; l.splice(evs[0].ei, evs.length, ...z.l.map((e) => ({ d: e.d, dots: e.dots || 0, rest: !!e.rest, n: (e.n || []).map((n) => ({ ...n })) }))); } })) }); if (out.length > nP) out[out.length - 1].c = c; continue;
    }
    const n0 = out.length, other = readings(sc, gi, m, 3, L).map(({ label, go }) => ({ label, go, pic: true })); // drawn beside the sheet, to choose from
    const rests = []; for (let i = evs.length - 1; i >= 0 && evs[i].e.rest; i--) rests.unshift(evs[i]);
    const gap = rests.reduce((a, q) => a + q.len, 0), notes = evs.slice(0, evs.length - rests.length);
    if (fill > 1 && gap >= fill - 1 && notes.length) {
      // the bar was too short: one note is probably longer than it was read
      const onset = new Map(); sound.filter((q) => q.m === m && q.gi !== gi).forEach((q) => onset.set(q.t, (onset.get(q.t) || 0) + 1));
      const cand = notes.map((q, i) => {
        if (q.e.tup) return null;
        const l = q.len + fill, d = decompose(l); if (d.length !== 1) return null;
        // times of the following notes with this correction: they should meet the other voices and the beats
        let s = 0, n = 0; for (const z of notes.slice(i + 1)) { const t = z.t + fill; s += (onset.get(t) || 0) * 2 + ((t - L.mStart[m]) % 48 === 0 ? 0.6 : (t - L.mStart[m]) % 24 === 0 ? 0.2 : 0) - (onset.get(z.t) || 0) * 2; n++; }
        return { q, d: d[0], s: n ? s / n : 0.3 + (onset.size ? 0 : 0.2) };
      }).filter(Boolean).sort((a, b) => b.s - a.s).slice(0, 2);
      const drops = rests.slice(-Math.max(1, decompose(fill).length));
      add({ type: 'short', level: 2, ...lab(notes[notes.length - 1]), key: fill, msg: `Es fehlte ${lenText(fill)}. Am Ende steht dafür jetzt eine Pause.`,
        fixes: other.length ? other : cand.map((k) => ({ label: `${notes.length > 1 ? ord(notes.indexOf(k.q)) + ' ' : ''}Note als ${valText(k.d)}`, go: (s) => { const ev = at(s, gi)[VKEY[0]]; const e = ev[k.q.ei]; e.d = k.d.d; if (k.d.dots) e.dots = k.d.dots; else e.dots = 0; drops.map((r) => r.ei).sort((a, b) => b - a).forEach((i) => ev.splice(i, 1)); } })) });
    } else if (drop > 0) add({ type: 'left', level: 2, ...lab(evs[0]), key: drop, speck: drop === 1 && evs.every((q) => q.e.rest), msg: `${drop === 1 ? 'Ein Zeichen passte' : drop + ' Zeichen passten'} nicht in den Takt und ${drop === 1 ? 'wurde' : 'wurden'} weggelassen.`, fixes: other });
    else if (gap2) add({ type: 'align', level: 1, ...lab(evs[0]), key: 'g', msg: 'Der Takt ging nicht auf. Ergänzt ist eine Pause, es kann aber auch eine Note länger sein.', fixes: other });
    else if (off > 0) add({ type: 'align', level: 1, ...lab(evs[0]), key: off, msg: 'Auf dem Blatt stehen Töne genau unter denen einer anderen Stimme, klingen hier aber früher oder später.', fixes: other });
    else if (c > 2.2) add({ type: 'unsure', level: 1, ...lab(evs[0]), key: 'c', msg: 'Die Notenwerte waren hier schwer zu lesen.', fixes: other });
    if (out.length > n0) out[out.length - 1].c = gap2 ? 9 : c;
  }

  // a sheet that a language model has read as a whole: bars that Cantoro has read in another way (js/ganzki.js)
  for (const { gi, m, v } of (sc.scan && sc.scan.two) || []) {
    const q = L.staves[gi] && (E[0][gi] || []).find((z) => z.m === m); if (!q || done.has(gi + ':' + m)) continue;
    add({ type: 'two', level: 2, ...lab(q), key: 'k', msg: 'Die KI hat diesen Takt anders gelesen als Cantoro. Was steht auf dem Blatt?', fixes: [{ label: 'So hat Cantoro gelesen', pic: true, go: (s) => putVoices(s, gi, m, v) }] });
  }

  // printed bar numbers that do not match the count
  for (const [m, n, d] of (sc.scan && sc.scan.nums) || []) if (m < L.nMeas) { const q = (E[0][0] || []).find((z) => z.m === m); if (q) add({ type: 'number', level: 2, ...lab(q), key: n, msg: `Auf dem Blatt steht hier Takt ${n}, gezählt ist es Takt ${measNo(L, m)}. Davor ${d > 0 ? (d === 1 ? 'fehlt wohl ein Takt.' : `fehlen wohl ${d} Takte.`) : (d === -1 ? 'ist wohl ein Takt zu viel (Taktstrich falsch gelesen).' : `sind wohl ${-d} Takte zu viel.`)}`, fixes: [] }); }

  // ----- 2 single notes: leaps and range -----
  const setNote = (q, ni, n) => (s) => { const e = at(s, q.gi)[VKEY[q.v]][q.ei]; e.n[ni] = { ...e.n[ni], m: n.m, p: n.p }; e.n.sort((a, b) => a.m - b.m); };
  const wide = new Set(), roles = {}, RG = LEVELS.laien.r;
  try { // four staves are only a choir if they say so (names, words) or lie like one; else a quartet would get voices
    const V = sungLines(sc).filter((l) => l.role && l.ns.length), says = /sopran|alt|tenor|bass|bariton|chor|choir|voice|gesang|stimme/i, said = V.some((l) => says.test(l.name || '') || l.ev.some((e) => e.lyr));
    const lies = (l) => { const r = RG[l.role], ms = l.ns.map((n) => n.m).sort((a, b) => a - b), c = ms[ms.length >> 1]; return { mid: c >= r[2] - 2 && c <= r[3] + 2, far: ms.filter((x) => x < r[0] - 4 || x > r[1] + 4).length / ms.length }; };
    const X = V.map(lies); if (said || (V.length && X.every((x) => x.mid && x.far < 0.03))) V.forEach((l, i) => { roles[l.gi + ':' + l.v] = l.role; if (X[i].far > 0.06) wide.add(l.gi + ':' + l.v); });
  } catch (e) { /* no voices */ }
  E.forEach((pv, v) => pv.forEach((evs, gi) => {
    if (perc(gi) || ossia(gi)) return;
    const leapy = S.leapy.has(gi + ':' + v);
    const N = evs.filter((q) => !q.e.rest), role = roles[gi + ':' + v], rg = role && !wide.has(gi + ':' + v) && RG[role];
    N.forEach((q, i) => {
      const topN = (z) => z.e.n[z.e.n.length - 1].m, x = topN(q), a = N[i - 1], b = N[i + 1];
      if (q.e.n.length === 1) {
        if (!leapy && a && b && isWeak(q, q.e.n[0]) && a.e.n.length === 1 && b.e.n.length === 1) {
          const A = topN(a), B = topN(b), da = x - A, db = x - B;
          if (Math.abs(A - B) <= 5 && Math.sign(da) === Math.sign(db) && Math.min(Math.abs(da), Math.abs(db)) > (role === 'Bass' || !role ? 12 : 9)) {
            const sh = da > 0 ? -12 : 12, better = Math.abs(x + sh - A) + Math.abs(x + sh - B) < Math.abs(da) + Math.abs(db) - 8;
            add({ type: 'leap', level: 1, ...lab(q), key: q.ei, ni: 0, msg: `${name(q.e.n[0])} springt weit ${da > 0 ? 'nach oben' : 'nach unten'} und gleich zurück.`, fixes: better ? [{ label: `Eine Oktave ${sh < 0 ? 'tiefer' : 'höher'}`, go: setNote(q, 0, { m: x + sh, p: q.e.n[0].p || 0 }) }] : [] });
            return;
          }
        }
        if (rg && isWeak(q, q.e.n[0]) && (x < rg[0] - 4 || x > rg[1] + 4)) add({ type: 'range', level: 1, ...lab(q), key: q.ei, ni: 0, msg: `${name(q.e.n[0])} liegt weit außerhalb der Lage ${role}.`, fixes: [{ label: `Eine Oktave ${x > rg[1] ? 'tiefer' : 'höher'}`, go: setNote(q, 0, { m: x + (x > rg[1] ? -12 : 12), p: q.e.n[0].p || 0 }) }] });
      }
    });
    // ties need the same pitch on both sides
    N.forEach((q, i) => { const b = N[i + 1]; if (q.e.tie && b && b.t === q.t + q.len && !q.e.n.some((n) => b.e.n.some((o) => o.m === n.m))) add({ type: 'tie', level: 1, ...lab(q), key: q.ei, msg: 'Haltebogen zwischen verschiedenen Tönen.', fixes: [{ label: 'Bindebogen daraus machen', auto: true, done: 'Haltebogen → Bindebogen', go: (s) => { const ev = at(s, gi)[VKEY[v]]; delete ev[q.ei].tie; ev[q.ei].slS = true; ev[b.ei].slE = true; } }, { label: 'Bogen entfernen', go: (s) => { delete at(s, gi)[VKEY[v]][q.ei].tie; } }] }); });
  }));

  // ----- 3 harmony: long notes on the beat that fit nothing, one place higher or lower they would -----
  const harm = sound.filter((q) => !perc(q.gi) && !ossia(q.gi) && !q.e.cue && !q.e.sl).sort((a, b) => a.t - b.t), times = [...new Set(harm.map((q) => q.t))];
  const voiceN = new Map(); harm.forEach((q) => { const k = q.gi + ':' + q.v; (voiceN.get(k) || voiceN.set(k, []).get(k)).push(q); });
  let lo = 0;
  if (!S.colour) for (const t of times) {
    const m = L.measAt(t), rel = t - L.mStart[m]; if (rel % 24) continue;
    while (lo < harm.length && harm[lo].t < t - 768) lo++;
    const on = []; for (let i = lo; i < harm.length && harm[i].t <= t; i++) if (harm[i].t + harm[i].len > t) on.push(harm[i]);
    const nt = on.flatMap((q) => q.e.n.map((n, ni) => ({ q, n, ni }))); if (nt.length < 3) continue;
    const pcs = new Set(nt.map((x) => snd(x.q, x.n))), o0 = outside(pcs); if (!o0) continue;
    const sy = symbolAt(syms, t); if (sy && [...pcs].every((p) => sy.has(p))) continue; // the chord symbol says so
    if (S.pedal(t)) continue; // pedal point
    // cross relation: the same step with and without accidental at the same time
    for (const x of nt) for (const y of nt) {
      if (x === y || x.q.t !== t || placeOf(x.n) == null || placeOf(y.n) == null) continue;
      if (mod(placeOf(x.n), 7) !== mod(placeOf(y.n), 7) || snd(x.q, x.n) === snd(y.q, y.n)) continue;
      if (shift[x.q.gi] !== shift[y.q.gi]) continue;
      const alt = { m: x.n.m - (x.n.p || 0) + (y.n.p || 0), p: y.n.p || 0 }, p2 = new Set(nt.map((z) => snd(z.q, z === x ? alt : z.n)));
      const inKey = (n) => mod(fromPlace(placeOf(n), kaOf(x.q, m)).m - n.m, 12) === 0;
      if (outside(p2) < o0 && x.q.len >= 24 && inKey(x.n) && !inKey(y.n)) add({ type: 'cross', level: 1, ...lab(x.q), key: x.q.ei + '.' + x.ni, ni: x.ni, msg: `${name(x.n)} klingt gleichzeitig mit ${name(y.n)}. Fehlt ein Vorzeichen?`, fixes: [{ label: `${name(alt)} statt ${name(x.n)}`, go: setNote(x.q, x.ni, alt) }] });
    }
    if (nt.length < 4 && new Set(nt.map((x) => x.q.gi + ':' + x.q.v)).size < 3) continue;
    for (const x of nt) {
      const q = x.q; if (q.t !== t || q.len < 48 || rel % 48) continue;
      if (outside(new Set(nt.filter((y) => y !== x).map((y) => snd(y.q, y.n)))) >= o0) continue; // not this one
      const vs = voiceN.get(q.gi + ':' + q.v), i = vs.indexOf(q), a = vs[i - 1], b = vs[i + 1];
      const nb = (z) => (z ? z.e.n.reduce((r, n) => (Math.abs(n.m - x.n.m) < Math.abs(r - x.n.m) ? n.m : r), 999) : null), A = nb(a), B = nb(b);
      if (B != null && Math.abs(B - x.n.m) <= 2 && A != null && Math.abs(A - x.n.m) <= 2) continue; // passing note, suspension, neighbour
      if (B != null && B < x.n.m && x.n.m - B <= 2) continue; // resolves downwards
      const pl = placeOf(x.n); if (pl == null) continue;
      if (sy && sy.has(snd(q, x.n))) continue;
      if (!isWeak(q, x.n)) continue;
      const ka = kaOf(q, m), alts = [pl - 1, pl + 1].map((z) => fromPlace(z, ka)).filter((n) => outside(new Set(nt.map((y) => snd(y.q, y === x ? n : y.n)))) === 0 && !q.e.n.some((o) => o.m === n.m));
      if (!alts.length) continue;
      const smooth = (n) => (A == null ? 0 : Math.abs(n.m - A)) + (B == null ? 0 : Math.abs(n.m - B));
      if (alts.every((n) => smooth(n) > smooth(x.n) + 1)) continue; // would sing worse than now
      alts.sort((p, r) => smooth(p) - smooth(r));
      add({ type: 'harm', level: 1, ...lab(q), key: q.ei + '.' + x.ni, ni: x.ni, msg: `${name(x.n)} passt zu keinem Akkord auf dieser Zählzeit und wird nicht aufgelöst.`, fixes: alts.map((n) => ({ label: `${name(n)} statt ${name(x.n)}`, go: setNote(q, x.ni, n) })) });
    }
  }

  // ----- heads that were read between two places: say so if the other one would fit better or as well -----
  for (const [gi, v, ei, mm, dir] of (sc.scan && sc.scan.heads) || []) {
    const q = E[v] && E[v][gi] && E[v][gi].find((z) => z.ei === ei); if (!q || q.e.rest) continue;
    const ni = q.e.n.findIndex((n) => n.m === mm); if (ni < 0) continue;
    const pl = placeOf(q.e.n[ni]); if (pl == null) continue;
    const n = fromPlace(pl + dir, kaOf(q, q.m)); if (q.e.n.some((o) => o.m === n.m)) continue;
    const on = harm.filter((z) => z.t <= q.t && z.t + z.len > q.t), set = (r) => outside(new Set(on.flatMap((z) => z.e.n.map((o, i) => snd(z, z === q && i === ni ? r : o)))));
    if (set(n) >= set(q.e.n[ni])) continue;
    add({ type: 'place', level: 1, ...lab(q), key: ei + '.' + ni, ni, msg: `${name(q.e.n[ni])} war schlecht zu lesen, der Kopf sitzt zwischen zwei Plätzen.`, fixes: [{ label: `${name(n)} statt ${name(q.e.n[ni])}`, go: setNote(q, ni, n) }] });
  }

  // chord symbols that have almost nothing in common with the notes under them
  if (!S.colour) for (const q of syms) { const sy = symbolAt(syms, q.t), nx = syms.find((z) => z.t > q.t), end = Math.min(q.t + 96, nx ? nx.t : 1e9), on = harm.filter((z) => z.t < end && z.t + z.len > q.t), pc = new Set(on.flatMap((z) => z.e.n.map((n) => snd(z, n)))); if (sy && pc.size >= 3 && [...pc].filter((p) => sy.has(p)).length <= 1) add({ type: 'symbol', level: 1, ...lab(q), key: 'ch' + q.ei, msg: 'Das Akkordsymbol passt nicht zu den Tönen darunter.', fixes: [{ label: 'Symbol entfernen', go: (s) => { delete at(s, q.gi)[VKEY[q.v]][q.ei].ch; } }] }); }
  notation({ sc, L, E, S, add, lab, name, roles, RG, perc });

  // ----- 4 key: the same accidental nearly every time -----
  if (!scan && !S.colour && !(sc.meas && Object.values(sc.meas).some((a) => a && a.key != null))) {
    const F = sc.fifths || 0, ord5 = 'FCGDAEB', cnt = (s, p) => sound.filter((q) => !perc(q.gi) && !shift[q.gi]).reduce((a, q) => { q.e.n.forEach((n) => { const pl = placeOf(n); if (pl != null && STEPS[mod(pl, 7)] === s) { a.n++; if ((n.p || 0) === p) a.k++; } }); return a; }, { n: 0, k: 0 });
    const tryKey = (nf) => { const up = nf > F, s = up ? (nf > 0 ? ord5[nf - 1] : ord5[7 + F]) : nf < 0 ? ord5[7 + nf] : ord5[F - 1], p = up ? (nf > 0 ? 1 : 0) : nf < 0 ? -1 : 0, c = cnt(s, p); if (c.n >= 6 && c.k >= c.n * 0.8) add({ type: 'key', level: 1, gi: 0, v: 0, ei: 0, m: 0, key: nf, msg: `${c.k} von ${c.n} ${s === 'B' ? 'H' : s} haben ein eigenes Vorzeichen. Vielleicht gehört es in die Tonart${p < 0 && F <= 1 ? ' (in alten Ausgaben fehlt in Moll oft ein ♭ am Anfang; dann passt es so)' : ''}.`, fixes: [{ label: `Tonart mit ${nf === 0 ? 'keinem Vorzeichen' : Math.abs(nf) + (nf > 0 ? ' ♯' : ' ♭')}`, go: (z) => { z.fifths = nf; } }] }); };
    if (F < 7) tryKey(F + 1); if (F > -7) tryKey(F - 1);
  }
  out.sort((a, b) => b.level - a.level || a.m - b.m || a.gi - b.gi);
  // one finding per place
  const seen = new Map();
  return out.filter((o) => { const k = o.gi + ':' + o.v + ':' + (scan && /^(short|left|align|unsure)$/.test(o.type) ? 'm' + o.m + (/^(short|unsure)$/.test(o.type) ? o.type : '') : o.level > 1 || o.type === 'align' || o.type === 'unsure' ? 'm' + o.m + o.type : o.ei + '.' + (o.ni ?? '')); if (seen.has(k)) return false; seen.set(k, o); return true; }).slice(0, max); // several staves in one bar: cards()
}
const at = (sc, gi) => sc.parts.flatMap((p) => p.staves)[gi];
const ord = (i) => ['Erste', 'Zweite', 'Dritte', 'Vierte', 'Fünfte', 'Sechste', 'Siebte', 'Achte'][i] || `${i + 1}.`;
const VN = { w: 'Ganze', h: 'Halbe', q: 'Viertel', e: 'Achtel', s: 'Sechzehntel', t: '32stel', x: '64stel' };
const valText = (d) => (d.dots ? (d.dots > 1 ? 'doppelt punktierte ' : 'punktierte ') : '') + VN[d.d];
const lenText = (l) => { const d = decompose(l); return d.length === 1 ? (d[0].dots ? 'eine ' : 'eine ') + valText(d[0]) : `${+(l / 48).toFixed(2)} Viertel`.replace('.', ','); };

// what the question is about in a few words, and what to look at on the sheet (shown in the check)
const VAL = ['Notenwert unklar', 'Vergleiche Köpfe (hohl oder gefüllt), Fähnchen, Balken und Punkte.'], TON = ['Ton unklar', 'Sitzt der Kopf auf einer Linie oder dazwischen? Steht ein ♯, ♭ oder ♮ davor?'];
const HELP = {
  two: ['Zwei Lesungen', 'Vergleiche beide Fassungen Note für Note mit dem Blatt.'],
  short: ['Takt zu kurz', 'Schau, ob eine Note hohl ist, einen Punkt hat oder ob wirklich eine Pause dasteht.'], left: ['Zeichen weggelassen', 'Zähle die Noten und Pausen oben und unten. Was fehlt, ergänzt du mit „+ Note“, „+ Ton“ oder „+ Pause“.'],
  align: ['Einsatz unklar', 'Was auf dem Blatt genau untereinander steht, erklingt zusammen. Oft ist die Note davor länger.'], unsure: VAL, tuplet: ['Triole unvollständig', 'Steht eine 3 über oder unter der Gruppe? Gehört noch eine Note oder Pause dazu?'],
  number: ['Taktzahl passt nicht', 'Sieh dir die Takte davor an: Fehlt ein Taktstrich oder ist einer zu viel?'], metre: ['Taktart', 'Sieh am Anfang der ersten Zeile nach.'], free: ['Freie Taktlängen', ''],
  harm: TON, cross: ['Vorzeichen?', 'Steht direkt vor der Note oder früher im Takt ein ♯, ♭ oder ♮?'], place: TON, leap: ['Großer Sprung', 'Zähle die Hilfslinien nach.'], range: ['Ungewöhnliche Lage', 'Stimmt der Schlüssel? Steht eine kleine 8 darunter?'], octave: ['Oktavlage', 'Steht unter dem Schlüssel eine kleine 8?'], lead: ['Vorzeichen?', 'Steht vor der Note ein ♯ oder ♮?'],
  key: ['Tonart', 'Zähle die Vorzeichen am Anfang der Zeile.'], tie: ['Bogen', 'Verbindet er zwei gleiche Töne (Haltebogen) oder verschiedene (Bindebogen)?'], span: ['Bogen oder Gabel', 'Geht das Zeichen in der nächsten Zeile weiter?'], text: ['Liedtext', ''], tiesyl: ['Liedtext', ''], sylend: ['Liedtext', 'Geht das Wort in der nächsten Zeile weiter?'], nosyl: ['Liedtext', 'Steht unter diesen Noten Text?'],
  rep: ['Wiederholung', 'Suche den Doppelpunkt am Taktstrich.'], volta: ['Klammer 1 / 2', ''], nav: ['Sprungzeichen', ''], swap: ['Stimmen vertauscht', 'Hälse nach oben sind die Oberstimme.'], dyn: ['Dynamik', ''], symbol: ['Akkordsymbol', ''],
};
export const helpOf = (x) => { const h = HELP[x.type] || ['', '']; return { head: h[0], tip: h[1] }; };
