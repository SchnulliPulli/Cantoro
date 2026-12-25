// Singing along: is the sung note the written one? Works on the pitch frames of echo.js.
// frame: { t (s, when it was sung), f (Hz), c (0..1), alt [[f, c]], lev, floor, y (what the speaker played) }

export const VERDICT = { ok: 'getroffen', high: 'zu hoch', low: 'zu tief', other: 'anderer Ton', none: 'nicht gehört' };
export const LEVELS = { leicht: { tol: 60, need: 0.35, name: 'locker' }, normal: { tol: 40, need: 0.45, name: 'normal' }, genau: { tol: 22, need: 0.55, name: 'genau' } };
const mid = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };
const fold = (c) => ((c % 1200) + 1800) % 1200 - 600;

/** is somebody singing in this frame? loud enough for the room and against what is left of the speaker */
export const voiced = (f, gate = 0.004) => f.c > 0.6 && f.lev > Math.max(gate, 1.6 * (f.floor || 0), 0.15 * (f.y || 0));

/** cents from the written note, or null. others: MIDI notes the speaker plays at the same time */
export function deviation(f, note, { hz = (m) => 440 * 2 ** ((m - 69) / 12), octave = true, others = [], gate } = {}) {
  if (!voiced(f, gate)) return null; const cents = (q) => { const c = 1200 * Math.log2(q / hz(note)); return octave ? fold(c) : c; };
  const near = (f.alt || []).find(([q, c]) => c >= 0.72 * f.c && c > 0.45 && Math.abs(cents(q)) < 130); if (near) return cents(near[0]);
  // what sounds exactly like another voice of the accompaniment is more likely the speaker than the singer
  if (others.some((m) => m !== note && Math.abs(fold(1200 * Math.log2(f.f / hz(m)))) < 35) && f.lev < 0.6 * (f.y || 0)) return null; return cents(f.f);
}

/** the verdict on one note. F: the frames from its beginning to its end; n: { m, a, b } in seconds */
export function judge(F, n, o = {}) {
  const L = LEVELS[o.level] || LEVELS.normal, len = n.b - n.a, lead = Math.min(0.12, len * 0.3), D = F.map((f) => [f.t, deviation(f, n.m, { ...o, others: n.others })]), core = D.filter(([t]) => t >= n.a + lead && t <= n.b - Math.min(0.05, len * 0.1)), v = core.filter((x) => x[1] != null);
  if (!core.length || v.length < Math.max(1, 0.4 * core.length)) return { v: 'none', part: core.length ? v.length / core.length : 0 };
  const dev = mid(v.map((x) => x[1])), hit = v.filter((x) => Math.abs(x[1]) <= L.tol + 12).length / v.length, first = D.find((x) => x[1] != null && Math.abs(x[1]) < 130), late = first ? first[0] - n.a : null;
  const res = (k) => ({ v: k, dev: Math.round(dev), late, hit }); if (Math.abs(dev) <= L.tol && hit >= L.need) return res('ok'); if (Math.abs(dev) < 130) return res(dev > 0 ? (Math.abs(dev) <= L.tol ? 'ok' : 'high') : Math.abs(dev) <= L.tol ? 'ok' : 'low'); return res('other');
}

/** what to say after a run. R: [{ v, dev, late, meas }] */
export function summary(R) {
  const n = R.length, c = (k) => R.filter((r) => r.v === k).length, ok = c('ok'), heard = R.filter((r) => r.v !== 'none'), near = heard.filter((r) => Math.abs(r.dev) < 130).map((r) => r.dev), drift = near.length >= 4 ? near.reduce((a, b) => a + b, 0) / near.length : 0, late = mid(heard.filter((r) => r.late != null).map((r) => r.late)) ?? 0;
  const M = new Map(); for (const r of R) { const q = M.get(r.meas) || { meas: r.meas, n: 0, bad: 0 }; q.n++; if (r.v !== 'ok') q.bad++; M.set(r.meas, q); } const B = [...M.values()].sort((a, b) => a.meas - b.meas);
  let worst = null; for (let i = 0; i < B.length; i++) for (let k = i; k < Math.min(B.length, i + 4); k++) { const s = B.slice(i, k + 1), bad = s.reduce((a, x) => a + x.bad, 0), all = s.reduce((a, x) => a + x.n, 0), w = bad / (all + 1.5); if (bad >= 2 && bad / all >= 0.34 && (!worst || w > worst.w)) worst = { a: B[i].meas, b: B[k].meas, w }; }
  const tips = []; if (n && c('none') > n * 0.5) tips.push('Ich habe dich kaum gehört. Sing näher am Gerät, stelle den Lautsprecher leiser oder nimm Kopfhörer.'); else { if (drift > 14) tips.push(`Du singst im Schnitt etwas zu hoch (${Math.round(drift)} Cent).`); if (drift < -14) tips.push(`Du singst im Schnitt etwas zu tief (${Math.round(-drift)} Cent). Denk den Ton höher und stütze ihn bis zum Ende.`); if (late > 0.22) tips.push('Deine Einsätze kommen meist etwas spät. Atme einen Schlag früher.'); }
  return { n, ok, high: c('high'), low: c('low'), other: c('other'), none: c('none'), pct: n ? Math.round((100 * ok) / n) : 0, drift: Math.round(drift), late, worst, tips };
}
