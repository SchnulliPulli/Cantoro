// Singing along: is the sung note the written one? Works on the pitch frames of echo.js.
// frame: { t (s, when it was sung), f (Hz), c (0..1), alt [[f, c]], lev, floor, y (what the speaker played) }

export const VERDICT = { ok: 'getroffen', high: 'zu hoch', low: 'zu tief', other: 'anderer Ton', none: 'nicht gehört' };
// with several voices at once (mehrstimmig.js): 'mix' = lies in the overtones of another voice, does not count
// tol: how many cents beside the note still count; need: for how much of the note. find: it is enough to reach the note at some point
export const LEVELS = {
  anfang: { tol: 90, need: 0.2, find: true, name: 'Anfänger', what: 'Ungefähr der richtige Ton genügt' }, leicht: { tol: 60, need: 0.35, find: true, name: 'Leicht', what: 'Kleine Fehler zählen nicht' },
  normal: { tol: 40, need: 0.45, name: 'Mittel', what: 'Der Ton soll stimmen' }, genau: { tol: 26, need: 0.55, name: 'Fortgeschritten', what: 'Sauber getroffen und gehalten' }, profi: { tol: 15, need: 0.65, name: 'Profi', what: 'Fast genau und bis zum Ende gehalten' },
};
const mid = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };
const fold = (c) => ((c % 1200) + 1800) % 1200 - 600;

/** is somebody singing in this frame? loud enough for the room and against what is left of the speaker */
export const voiced = (f, gate = 0.0015) => f.c > 0.6 && f.lev > Math.max(gate, 1.6 * (f.floor || 0), 0.15 * (f.y || 0));

/** cents from the written note, or null. others: MIDI notes the speaker plays at the same time */
export function deviation(f, note, { hz = (m) => 440 * 2 ** ((m - 69) / 12), octave = true, others = [], gate } = {}) {
  if (!voiced(f, gate)) return null; const cents = (q) => { const c = 1200 * Math.log2(q / hz(note)); return octave ? fold(c) : c; };
  const near = (f.alt || []).find(([q, c]) => c >= 0.72 * f.c && c > 0.45 && Math.abs(cents(q)) < 130); if (near) return cents(near[0]);
  // what sounds exactly like another voice of the accompaniment is more likely the speaker than the singer
  if (others.some((m) => m !== note && Math.abs(fold(1200 * Math.log2(f.f / hz(m)))) < 35) && f.lev < 0.6 * (f.y || 0)) return null; return cents(f.f);
}

/** in the first seconds the app does not know its own loudspeaker well: a weak tone then may be a rest of it. Such a note does not
 *  count, neither as hit nor as mistake. F: frames with age (s, how long the speaker has been learned) and delay */
export function doubtful(F) {
  const l = F.filter((f) => f.age != null && f.y > 0); if (!l.length) return false; const age = mid(l.map((f) => f.age)), late = mid(l.map((f) => f.delay || 0)) > 0.2; // Bluetooth: until the delay was found nothing could be learned
  return (late && age < 2) || (age < (late ? 8 : 3.5) && mid(l.map((f) => f.lev / f.y)) < 0.45);
}

/** the verdict on one note. F: the frames from its beginning to its end; n: { m, a, b } in seconds. o.ask(f, n): another way to find the cents */
export function judge(F, n, o = {}) {
  const L = LEVELS[o.level] || LEVELS.normal, len = n.b - n.a, lead = Math.min(0.12, len * 0.3), D = o.ask ? F.map((f) => [f.t, o.ask(f, n)]).filter((x) => x[1] !== undefined) : F.map((f) => [f.t, deviation(f, n.m, { ...o, others: n.others })]), core = D.filter(([t]) => t >= n.a + lead && t <= n.b - Math.min(0.05, len * 0.1)), v = core.filter((x) => x[1] != null && x[1] !== 'mix');
  if (o.ask && core.filter((x) => x[1] === 'mix').length > 0.5 * core.length) return { v: 'mix' };
  if (!core.length || v.length < Math.max(1, 0.4 * core.length)) return { v: 'none', part: core.length ? v.length / core.length : 0 };
  const dev = mid(v.map((x) => x[1])), hit = v.filter((x) => Math.abs(x[1]) <= L.tol + (L.find ? 0 : 12)).length / v.length, first = D.find((x) => x[1] != null && x[1] !== 'mix' && Math.abs(x[1]) < 130), late = first ? first[0] - n.a : null;
  const res = (k) => ({ v: k, dev: Math.round(dev), late, hit }); if (hit >= L.need && (L.find || Math.abs(dev) <= L.tol)) return res('ok');
  // the middle is right but the note was not held: on which side did it leave?
  if (Math.abs(dev) < 130) { const off = Math.abs(dev) > L.tol ? dev : mid(v.map((x) => x[1]).filter((x) => Math.abs(x) > L.tol + 12)) || dev; return res(off > 0 ? 'high' : 'low'); } return res('other');
}

/** what to say after a run. R: [{ v, dev, late, meas }] */
export function summary(R) {
  R = R.filter((r) => r.v !== 'mix');
  const n = R.length, c = (k) => R.filter((r) => r.v === k).length, ok = c('ok'), heard = R.filter((r) => r.v !== 'none'), near = heard.filter((r) => Math.abs(r.dev) < 130).map((r) => r.dev), drift = near.length >= 4 ? near.reduce((a, b) => a + b, 0) / near.length : 0, late = mid(heard.filter((r) => r.late != null).map((r) => r.late)) ?? 0;
  const M = new Map(); for (const r of R) { const q = M.get(r.meas) || { meas: r.meas, n: 0, bad: 0 }; q.n++; if (r.v !== 'ok') q.bad++; M.set(r.meas, q); } const B = [...M.values()].sort((a, b) => a.meas - b.meas);
  let worst = null; for (let i = 0; i < B.length; i++) for (let k = i; k < Math.min(B.length, i + 4); k++) { const s = B.slice(i, k + 1), bad = s.reduce((a, x) => a + x.bad, 0), all = s.reduce((a, x) => a + x.n, 0), w = bad / (all + 1.5); if (bad >= 2 && bad / all >= 0.34 && (!worst || w > worst.w)) worst = { a: B[i].meas, b: B[k].meas, w }; }
  const tips = []; if (n && c('none') > n * 0.5) tips.push('Ich habe dich kaum gehört. Sing näher am Gerät, stelle den Lautsprecher leiser oder nimm Kopfhörer.'); else { if (drift > 14) tips.push(`Du singst im Schnitt etwas zu hoch (${Math.round(drift)} Cent).`); if (drift < -14) tips.push(`Du singst im Schnitt etwas zu tief (${Math.round(-drift)} Cent). Denk den Ton höher und stütze ihn bis zum Ende.`); if (late > 0.22) tips.push('Deine Einsätze kommen meist etwas spät. Atme einen Schlag früher.'); }
  return { n, ok, high: c('high'), low: c('low'), other: c('other'), none: c('none'), pct: n ? Math.round((100 * ok) / n) : 0, drift: Math.round(drift), late, worst, tips };
}
