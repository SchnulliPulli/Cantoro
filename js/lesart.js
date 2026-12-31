// Other readings of a doubtful bar after a scan, the most likely first. Two sources: a rest that was only filled in
// belongs to the note beside it, and what the reader itself had in second place (scan.alt, js/omrscore.js).
// Every reading is a whole bar, so that the check can draw it next to the sheet. Pure module (no DOM).
import { layout, evLen, decompose, VKEY, TUP_NAME } from './editor.js';
import { barOf } from './gleich.js';

const OWN = ['d', 'dots', 'tup', 'tl', 'rest', 'n', 'gr', 'tie'], VN = { w: 'Ganze', h: 'Halbe', q: 'Viertel', e: 'Achtel', s: 'Sechzehntel', t: '32stel', x: '64stel' };
const cp = (x) => JSON.parse(JSON.stringify(x)), sig = (l) => l.map((e) => (e.rest ? 'r' : e.n.map((n) => n.m).sort().join('+')) + '/' + Math.round(evLen(e) * 10)).join(' ');
const val = (e) => (e.dots ? (e.dots > 1 ? 'doppelt punktierte ' : 'punktierte ') : '') + VN[e.d] + (e.tup > 3 ? ` (${TUP_NAME[e.tup] || 'Gruppe'})` : e.tup ? (/[lb]e?$/.test(VN[e.d]) && e.d === 'h' ? 'ntriole' : 'triole') : '');
// puts a reading into the bar; words, dynamics and slurs stay with the sign they belong to
export function setBar(sc, gi, m, ev) {
  const L = layout(sc), b = barOf(sc, L, gi, m); if (!b || b.V.length !== 1) return false;
  const old = b.V[0].ev, st = sc.parts.flatMap((p) => p.staves)[gi][VKEY[0]], neu = cp(ev);
  const keep = (e, o) => { for (const k of Object.keys(o)) if (!OWN.includes(k) && e[k] === undefined) e[k] = cp(o[k]); if (!e.rest && !o.rest && e.n.length === o.n.length) e.n = cp(o.n); if (o.tie && !e.rest) e.tie = true; };
  const left = old.filter((o) => { const e = o.sx != null && neu.find((q) => q.sx === o.sx && !!q.rest === !!o.rest); if (e) keep(e, o); return !e; });
  // signs of notes that are gone: to the first note
  const a = neu.find((e) => !e.rest) || neu[0]; for (const o of left) for (const k of Object.keys(o)) if (!OWN.includes(k) && k !== 'sx' && a[k] === undefined && /^(clef|reh|txt|dyn|ch|chord|lyr|ly\d)$/.test(k)) a[k] = cp(o[k]);
  st.splice(b.V[0].a, old.length, ...neu); return true;
}
// "2. Note als Halbe", "Pause nach der 1. Note"
function words(old, neu) {
  const N = neu.filter((e) => !e.rest), out = [], num = (e) => `${N.indexOf(e) + 1}. Note`, by = new Map(old.filter((e) => e.sx != null).map((e) => [e.sx, e]));
  const T = neu.filter((e) => e.tup && !(by.get(e.sx) || {}).tup); if (T.length > 1) out.push(`Noten als ${val({ ...T[0], dots: 0 })}`);
  for (const e of neu) {
    if (e.sx == null) continue; const o = by.get(e.sx);
    if (!o) out.push(e.rest ? 'mit Pause' : `${num(e)} dazu`);
    else if (!e.rest && !T.includes(e) && (o.d !== e.d || (o.dots || 0) !== (e.dots || 0) || !!o.tup !== !!e.tup)) out.push(`${num(e)} als ${val(e)}`);
    else if (e.rest && (o.d !== e.d || (o.dots || 0) !== (e.dots || 0))) out.push(`Pause als ${val(e)}`);
  }
  for (const o of old) if (o.sx != null && !neu.some((e) => e.sx === o.sx)) out.push(o.rest ? 'ohne Pause' : 'ohne eine Note');
  const f = (l) => { let t = 0; const r = []; for (const e of l) { if (e.rest && e.sx == null) r.push([t, e]); t += evLen(e); } return r; }, fo = f(old), z = f(neu).find(([t]) => !fo.some(([u]) => Math.abs(t - u) < 1));
  if (z) { const i = neu.slice(0, neu.indexOf(z[1])).filter((e) => !e.rest).length; out.push(i ? `Pause nach der ${i}. Note` : 'Pause am Anfang'); }
  return out.length ? out.slice(0, 2).join(', ') + (out.length > 2 ? ' …' : '') : 'Andere Aufteilung';
}
export function readings(sc, gi, m, max = 3, L = null) {
  const S = sc.scan; if (!S) return []; L ||= layout(sc); const b = barOf(sc, L, gi, m); if (!b || b.V.length !== 1) return [];
  const old = b.V[0].ev, seen = new Set([sig(old)]), out = [], len = L.mLen[m];
  const add = (ev, c) => { const s = sig(ev), sum = ev.reduce((a, e) => a + (e.gr ? 0 : evLen(e)), 0); if (seen.has(s) || Math.abs(sum - len) > 0.6 || !ev.some((e) => !e.rest)) return; seen.add(s); out.push({ ev, c, label: words(old, ev) }); };
  // 1 the filled-up time belongs to the note before it or after it (half notes read as quarters are the usual case, missed dots are rarer)
  for (let i = 0; i < old.length; i++) {
    if (!old[i].rest || old[i].sx != null || old[i].tup) continue; let j = i, g = 0; while (old[j] && old[j].rest && old[j].sx == null && !old[j].tup) g += evLen(old[j++]);
    for (const [k, c] of [[i - 1, j < old.length ? 2 : 3], [j, 2.6]]) { const e = old[k]; if (!e || e.gr || e.tup) continue; const d = decompose(evLen(e) + g); if (d.length === 1) { const l = cp(old); l[k].d = d[0].d; l[k].dots = d[0].dots || 0; l.splice(i, j - i); add(l, c + (d[0].dots ? 1.2 : 0)); } }
    i = j;
  }
  // 2 second places of the reader, as far as the signs are still the same
  const xs = new Set(old.filter((e) => e.sx != null).map((e) => e.sx));
  const drum = sc.parts.flatMap((p) => p.staves)[gi].clef === 'perc';
  for (const a of (!drum && S.alt && S.alt[gi + ':' + m]) || []) if (a.c < 5.6 && [...xs].filter((x) => a.ev.some((e) => e.sx === x)).length >= xs.size - 1) add(cp(a.ev), a.c);
  return out.sort((p, q) => p.c - q.c).slice(0, max).map((r) => ({ ...r, go: (s) => setBar(s, gi, m, r.ev) }));
}
