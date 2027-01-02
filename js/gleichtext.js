// Words that several voices share. Choir sheets print them once between two staves (soprano/alto, tenor/bass) or only below
// the first one: they are read for the staff above them, here the other voices get them too. A syllable goes to the note
// that sounds at the same time, and only voices that really move together are filled; an instrument never gets words.
import { evLen } from './editor.js';

const KEYS = ['lyr', 'ly2', 'ly3', 'ly4', 'ly5', 'ly6'];
const norm = (t) => t.toLowerCase().replace(/[^\p{L}]/gu, ''), tail = (t) => (/-$/.test(t) ? '-' : '');
const PLAYED = /klav|pian|orgel|organ|key|cemb|git|guit|viol|geige|brat|cell|kontrab|bass ?git|flöt|flut|oboe|klar|clar|fag|horn|tromp|pos|trom|pauk|schlag|drum|harf|continuo|sax/i, SOLO = /solo|melodie|kantor/i;
// notes of the first voice: t = beginning, z = end, cont = tied to the one before (no syllable of its own), in = inside a slur
function notes(ev) {
  const out = []; let t = 0, tie = false, slur = false;
  for (const e of ev) { if (e.gr) continue; const l = evLen(e); if (!e.rest) out.push({ e, t, z: t + l, cont: tie, in: slur }); if (e.slE || e.rest) slur = false; if (e.slS) slur = true; tie = !e.rest && !!e.tie; t += l; }
  return out;
}
const at = (N, t) => N.find((q) => Math.abs(q.t - t) < 1), sung = (N, k) => N.filter((q) => q.e[k]);
const words = (N) => N.some((q) => !q.e.hd && KEYS.some((k) => q.e[k])); // a shout at a cross-shaped head ("go!") is no line of words

/**
 * staves: [{ ev, v2 }], names: their names, spans: [[from, to], …] the lines of the sheet (null: the whole piece at once).
 * Returns the number of staves that got words.
 */
export function shareWords(staves, names = [], spans = null) {
  const all = staves.map((s) => notes(s.ev)), S = spans || [[0, Infinity]], cut = (N, [a, b]) => N.filter((q) => q.t >= a - 1 && q.t < b - 1); let got = 0;
  const gone = (k) => PLAYED.test(names[k] || '');
  // a voice that has words of its own in many lines is silent for a reason where it has none (held "Ooh")
  const own = all.map((N) => { const l = S.map((s) => cut(N, s)).filter((l) => l.length); return l.filter(words).length / Math.max(1, l.length); });
  for (let k = 1; k < staves.length; k++) {
    if ((spans && own[k] > 0.34) || gone(k) || gone(k - 1) || SOLO.test(names[k - 1] || '')) continue;
    // lines where only the staff above has words, and how well both move together there
    const L = []; let hit = 0, n = 0, back = 0, nb = 0, chords = 0;
    for (const s of S) {
      const A = cut(all[k - 1], s), B = cut(all[k], s); if (!B.length || words(B) || !words(A) || (staves[k].v2 || []).some((e) => KEYS.some((q) => e[q]))) continue;
      const W = sung(A, 'lyr').filter((q) => B.some((b) => q.t > b.t - 1 && q.t < b.z - 1)), h = W.filter((q) => at(B, q.t)).length, heard = B.filter((b) => !b.cont && A.some((a) => b.t > a.t - 1 && b.t < a.z - 1)), g = heard.filter((b) => at(A, b.t)).length;
      if (!W.length || h < W.length * 0.5) continue; L.push([A, B]); hit += h; n += W.length; back += g; nb += heard.length; chords += B.filter((b) => b.e.n.length > 2).length;
    }
    // a melody with an accompaniment below it also moves together now and then: three lines with one of them sung have to fit nearly everywhere
    const strict = staves.length < 4 && !/sopr|alt|ten|bass|bari|stimm|chor|frau|männ/i.test(names[k] || ''); if (n < 3 || hit < n * (strict ? 0.9 : 0.7) || back < nb * (strict ? 0.85 : 0.5) || chords > nb * 0.1) continue;
    for (const [A, B] of L) for (const key of KEYS) {
      let last = null; const W = sung(A, key);
      W.forEach((w, i) => {
        const next = W[i + 1] ? W[i + 1].t : Infinity, prev = i ? W[i - 1].t : -1, free = (q) => !q.cont && !q.e[key];
        let q = at(B, w.t); if (q && q.cont) q = null; q = q || B.find((b) => free(b) && b.t > w.t - 1 && b.t < Math.min(next, w.z) - 1) || B.find((b) => free(b) && b.t > prev + 1 && b.t < w.t && b.z > w.t + 1);
        if (q && free(q)) { q.e[key] = w.e[key]; last = q; } else if (last && last.e[key].endsWith('-') && B.some((b) => w.t > b.t - 1 && w.t < b.z - 1)) last.e[key] = last.e[key].slice(0, -1) + w.e[key]; // no note for the end of a word
      });
    }
    got++;
  }
  return got;
}

/** Two voices that sing the same words at the same time were read twice: what one of them lost or read wrongly is taken from the other. */
export function agreeWords(staves, spans) {
  const all = staves.map((s) => notes(s.ev)), often = {}; let fixed = 0; for (const N of all) for (const q of sung(N, 'lyr')) { const t = norm(q.e.lyr); often[t] = (often[t] || 0) + 1; }
  const near = (a, b) => { let i = 0, j = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++; return Math.max(a.length, b.length) - i - j === 1; };
  const plan = [], votes = new Map(); for (const [a, b] of spans) for (let i = 0; i < all.length; i++) for (let j = 0; j < all.length; j++) {
    if (i === j) continue; const A = all[i].filter((q) => q.t >= a - 1 && q.t < b - 1), B = all[j].filter((q) => q.t >= a - 1 && q.t < b - 1), P = A.map((q) => [q, at(B, q.t)]).filter((p) => p[1]);
    const both = P.filter(([p, q]) => p.e.lyr && q.e.lyr), same = both.filter(([p, q]) => norm(p.e.lyr) === norm(q.e.lyr)).length; if (same < 4 || same < both.length * 0.75) continue;
    for (const [p, q] of P) {
      if (!q.e.lyr) continue; if (p.e.lyr) { const v = votes.get(p.e) || votes.set(p.e, { p, l: [], A }).get(p.e); v.l.push([q, B]); } const x = B.indexOf(q), y = A.indexOf(p);
      // one is missing, and the word before or after is the same in both
      if (!p.e.lyr) { const as = (m, n) => m && n && Math.abs(m.t - n.t) < 1 && m.e.lyr && n.e.lyr && norm(m.e.lyr) === norm(n.e.lyr) && tail(m.e.lyr) === tail(n.e.lyr); if (!p.cont && !p.in && (as(A[y - 1], B[x - 1]) || as(A[y + 1], B[x + 1]))) plan.push([p.e, q.e.lyr]); continue; }
      const u = norm(p.e.lyr), v = norm(q.e.lyr); if (u !== v && often[u] === 1 && often[v] > 2 && near(u, v)) plan.push([p.e, q.e.lyr]);
    }
  }
  // dots that got lost (Bur-, Star-) and scribble (gaaa): wrong, however often it was read. A mark behind a word is lost easily, but never invented by two
  const bare = (t) => t.normalize('NFD').replace(/\p{M}/gu, ''), slip = (u, v) => (bare(u) === bare(v) && u === bare(u) && v !== u) || (/(\p{L})\1\1/u.test(u) && !/(\p{L})\1\1/u.test(v) && u[0] === v[0] && Math.abs(u.length - v.length) < 2);
  // two other voices or more agree on another syllable, or on whether the word goes on, while the words before or after are the same
  for (const { p, l, A } of votes.values()) {
    const c = {}; for (const [q] of l) { const k = norm(q.e.lyr) + tail(q.e.lyr); (c[k] || (c[k] = [])).push(q); } const [k, w] = Object.entries(c).sort((x, y) => y[1].length - x[1].length)[0] || [];
    const mine = p.e.lyr, mark = (t) => (/[\p{L}]([,.;:!?])$/u.exec(t) || [])[1]; if (/\p{L}$/u.test(mine)) { const m = {}; for (const [q] of l) if (norm(q.e.lyr) === norm(mine) && mark(q.e.lyr)) m[mark(q.e.lyr)] = (m[mark(q.e.lyr)] || 0) + 1; const e = Object.entries(m).sort((x, y) => y[1] - x[1]); if (e.length && e[0][1] > 1 && !(e[1] && e[1][1] === e[0][1])) { plan.push([p.e, mine + e[0][0]]); continue; } }
    { const g = (c[norm(mine) + '-'] || []); if (/\p{L}\.?$/u.test(mine) && g.length > 1 && g.length === 1 + (c[norm(mine)] || []).length) { plan.push([p.e, mine.replace(/\.$/, '') + '-']); continue; } } // half of them without the hyphen: it gets lost, but is never invented
    if (!k || w.length < 2 || w.length <= 1 + ((c[norm(p.e.lyr) + tail(p.e.lyr)] || []).length) /* two against two: nobody knows */ || w.length < l.length * 0.6 || !norm(w[0].e.lyr) || k === norm(p.e.lyr) + tail(p.e.lyr)) continue; const u = norm(p.e.lyr), i = A.indexOf(p), B = l.find(([q]) => q === w[0])[1], j = B.indexOf(w[0]);
    const as = (m, n) => m && n && Math.abs(m.t - n.t) < 1 && m.e.lyr && n.e.lyr && norm(m.e.lyr) === norm(n.e.lyr); if (u === norm(w[0].e.lyr) || ((often[u] || 0) <= 1 || (slip(u, norm(w[0].e.lyr)) && often[u] < often[norm(w[0].e.lyr)])) && (as(A[i - 1], B[j - 1]) || as(A[i + 1], B[j + 1]))) plan.push([p.e, w[0].e.lyr]);
  }
  for (const [e, t] of plan) if (e.lyr !== t) { e.lyr = t; fixed++; }
  return fixed;
}

/**
 * The lines of words in one system of the sheet, before the syllables go to their notes: a word that fell apart ("Wi e"), two that
 * stick together ("michnicht") or scribble in one voice is put right when two other voices or more have the same there.
 * rows: [{ staff, verse, up, w: [{ t, hy, x, x0, x1 }] }]; returns new rows, the ones handed in stay as they are. page: all rows of the page, to know its words.
 */
export function evenRows(rows, S, page = rows) {
  const bare = (t) => t.normalize('NFD').replace(/\p{M}/gu, ''), str = (l) => l.map((q) => q.n).join(''), close = (u, v) => {
    if (u === v) return true; if (bare(u) === bare(v)) return u === bare(u); if (Math.min(u.length, v.length) < 3) return false;
    let p = Array.from({ length: v.length + 1 }, (_, j) => j); for (let i = 1; i <= u.length; i++) { const c = [i]; for (let j = 1; j <= v.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (u[i - 1] === v[j - 1] ? 0 : 1)); p = c; } return p[v.length] <= Math.max(1, v.length * 0.34);
  };
  const W = rows.map((r) => r.w.map((w) => ({ w, n: norm(w.t) })));
  const often = {}; for (const l of page) for (const q of l.w) { const n = norm(q.t); often[n] = (often[n] || 0) + 1; }
  return rows.map((r, k) => {
    const A = W[k], prop = new Map(); if (r.up || A.length < 4) return r;
    rows.forEach((o, j) => {
      if (j === k || o.up || o.verse !== r.verse || o.staff === r.staff) return; const B = W[j], n = A.length, m = B.length;
      // the longest row of words that are the same at the same place
      const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1)), eq = (a, b) => A[a].n && A[a].n === B[b].n && Math.abs(A[a].w.x - B[b].w.x) < S * 3.5;
      for (let a = n - 1; a >= 0; a--) for (let b = m - 1; b >= 0; b--) L[a][b] = eq(a, b) ? L[a + 1][b + 1] + 1 : Math.max(L[a + 1][b], L[a][b + 1]);
      const P = [[-1, -1]]; for (let a = 0, b = 0; a < n && b < m;) if (eq(a, b) && L[a][b] === L[a + 1][b + 1] + 1) P.push([a++, b++]); else if (L[a + 1][b] >= L[a][b + 1]) a++; else b++;
      if (P.length - 1 < Math.max(3, Math.min(n, m) * 0.35)) return; P.push([n, m]);
      for (let i = 0; i + 1 < P.length; i++) {
        const [a, b] = P[i], [c, d] = P[i + 1], mine = A.slice(a + 1, c), its = B.slice(b + 1, d); if (!mine.length || !its.length || its.some((q, x) => !q.n || (x < its.length - 1 && /\p{L}\.$/u.test(q.w.t)))) continue;
        if (its.length < mine.length && mine.every((q) => q.n.length > 1)) continue; // whole words or syllables are not stuck together
        if (mine.length > 6 || its.length > 5 || (mine.length === its.length && bare(str(mine)) !== bare(str(its)))) continue; // one syllable against one: agreeWords, when the notes are known
        if (Math.abs(mine[0].w.x0 - its[0].w.x0) > S * 2.5 || Math.abs(mine[mine.length - 1].w.x1 - its[its.length - 1].w.x1) > S * 2.5 || !close(str(mine), str(its))) continue;
        const key = `${a + 1}|${c}|${its.map((q) => q.n + (q.w.hy ? '-' : '')).join(' ')}`, e = prop.get(key) || prop.set(key, { a: a + 1, c, its, n: 0, part: mine.length === 1 && its.length > 1 && str(mine) === str(its) && its.every((q) => q.n.length > 1 && !q.w.hy && often[q.n] > 1) }).get(key); e.n++;
      }
    });
    const ok = [...prop.values()].filter((e) => e.n > 1 || e.part).sort((p, q) => q.n - p.n), take = []; for (const e of ok) if (!take.some((q) => e.a < q.c && q.a < e.c)) take.push(e); if (!take.length) return r;
    const w = [...r.w]; w.no = r.w.no; take.sort((p, q) => q.a - p.a).forEach((e) => { const end = (/[,.;:!?]+$/.exec(r.w[e.c - 1].t) || [''])[0]; w.splice(e.a, e.c - e.a, ...e.its.map((q, i) => ({ ...q.w, t: i === e.its.length - 1 && end && !q.w.hy && !/[,.;:!?]$/.test(q.w.t) ? q.w.t + end : q.w.t }))); });
    return { ...r, w };
  });
}

/** Two verses below one voice, and on two short notes that belong together one verse stands at the first, the other at the second:
 *  they were printed below each other and belong to the same note, the first one. */
export function levelVerses(staves) {
  let n = 0; for (const s of staves) for (const ev of [s.ev, s.v2]) {
    const N = notes(ev || []); for (let i = 0; i + 1 < N.length; i++) {
      const a = N[i], b = N[i + 1], A = KEYS.filter((k) => a.e[k]), B = KEYS.filter((k) => b.e[k]); if (!A.length || !B.length || a.cont || b.cont || Math.abs(a.z - b.t) > 1 || a.z - a.t > 25 || b.z - b.t > 25 || Math.round(a.t) % 48 || A.some((k) => B.includes(k))) continue;
      for (const k of B) { a.e[k] = b.e[k]; delete b.e[k]; } n++;
    }
  } return n;
}
