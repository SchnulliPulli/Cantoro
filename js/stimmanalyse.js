// What a singing coach hears: measures sung tones and breath from the frames of the microphone.
// frame: { t (s), m (MIDI number with decimals, null = no tone), v (loudness, rms), c (0..1 how clear the tone is) }
const med = (a) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0), dev = (a) => { const m = avg(a); return Math.sqrt(avg(a.map((x) => (x - m) ** 2))); };
const fold = (c) => ((c % 1200) + 1800) % 1200 - 600, clamp = (x) => Math.max(0, Math.min(1, x)), db = (v) => 20 * Math.log10(Math.max(1e-5, v));
/** moving average over w seconds */
function smooth(P, w) { let a = 0, b = 0, s = 0; return P.map(([t]) => { while (b < P.length && P[b][0] <= t + w / 2) s += P[b++][1]; while (P[a][0] < t - w / 2) s -= P[a++][1]; return s / (b - a); }); }
/** the longest stretch of time without a gap longer than hole */
function longest(T, hole) { let best = 0, a = T[0], z = T[0], r = [a, a]; for (const t of T) { if (t - z > hole) a = t; z = t; if (z - a > best) { best = z - a; r = [a, z]; } } return { len: best, a: r[0], b: r[1] }; }

/** One held tone. target: MIDI number; the octave does not matter. Cents: + = too high. */
export function tone(F, target, { tol = 35 } = {}) {
  const V = F.filter((f) => f.m != null), run = V.length ? longest(V.map((f) => f.t), 0.18) : { len: 0 };
  if (run.len < 0.25) return { heard: false, len: run.len };
  const P = V.filter((f) => f.t >= run.a && f.t <= run.b).map((f) => [f.t, fold(100 * (f.m - target)), f.v, f.c]), lead = Math.min(0.25, run.len * 0.3), core = P.filter((p) => p[0] >= run.a + lead && p[0] <= run.b - Math.min(0.1, run.len * 0.1));
  const C = core.length > 3 ? core : P, off = med(C.map((p) => p[1])), slow = smooth(C, 0.36), rest = C.map((p, i) => p[1] - slow[i]), end = Math.max(1, Math.round(C.length * 0.3));
  // vibrato: a regular swing of 4 to 8 a second
  let vib = null; const amp = dev(rest) * Math.SQRT2;
  if (run.len > 1.1 && amp > 12) { let n = 0, up = rest[0] > 0; const X = []; rest.forEach((x, i) => { if ((x > 0) !== up && Math.abs(x) > 2) { up = !up; n++; X.push(C[i][0]); } }); const G = X.slice(1).map((x, i) => x - X[i]), rate = X.length > 4 ? (X.length - 1) / 2 / (X[X.length - 1] - X[0]) : 0; if (rate >= 3.8 && rate <= 8.5 && dev(G) < 0.45 * avg(G)) vib = { rate: +rate.toFixed(1), depth: Math.round(amp) }; }
  const lv = smooth(C.map((p) => [p[0], db(p[2])]), 0.2), first = P.filter((p) => p[0] < run.a + 0.16).map((p) => p[1]);
  return { heard: true, len: run.len, start: run.a, off: Math.round(off), hit: C.filter((p) => Math.abs(p[1]) <= tol + (vib ? vib.depth * 0.5 : 0)).length / C.length, wobble: Math.round(dev(slow)), drift: Math.round(med(slow.slice(-end)) - med(slow.slice(0, end))), scoop: Math.round(med(first) - off), even: +dev(lv).toFixed(1), loud: avg(C.map((p) => db(p[2]))), clear: avg(C.map((p) => p[3])), vib };
}
/** A long "s" or "f": only air, no tone. floor: loudness of the quiet room */
export function breath(F, floor = 0) {
  const gate = Math.max(0.0025, floor * 2.2), V = F.filter((f) => f.v > gate); if (V.length < 5) return { heard: false, len: 0 };
  const r = longest(V.map((f) => f.t), 0.25), C = V.filter((f) => f.t >= r.a + 0.3 && f.t <= r.b - 0.3); if (r.len < 0.8 || C.length < 5) return { heard: false, len: r.len };
  return { heard: true, len: r.len, even: +dev(smooth(C.map((f) => [f.t, db(f.v)]), 0.25)).toFixed(1), fade: +(med(C.slice(-Math.ceil(C.length / 4)).map((f) => db(f.v))) - med(C.slice(0, Math.ceil(C.length / 4)).map((f) => db(f.v)))).toFixed(1) };
}
/** marks 0..100 for the four abilities */
export const marks = {
  hit: (R) => 100 * avg(R.map((r) => (r.heard ? 0.55 * clamp(1 - (Math.abs(r.off) - 12) / 105) + 0.45 * r.hit : 0))),
  calm: (R) => { const H = R.filter((r) => r.heard); return H.length ? 100 * avg(H.map((r) => clamp(1 - (r.wobble - 9) / 42) * clamp(1 - (Math.abs(r.drift) - 18) / 90))) : 0; },
  even: (R) => { const H = R.filter((r) => r.heard); if (!H.length) return 0; const L = H.map((r) => r.loud); return 100 * avg(H.map((r) => clamp(1 - (r.even - 1.6) / 6))) * clamp(1 - (H.length > 1 ? dev(L) - 2.5 : 0) / 12); },
  air: (R) => { const H = R.filter((r) => r.heard); return H.length ? 100 * (0.7 * clamp(Math.max(...H.map((r) => r.len)) / 14) + 0.3 * clamp(1 - (Math.min(...H.map((r) => r.even)) - 1.5) / 6)) : 0; },
};
export const stars = (p) => (p >= 80 ? 3 : p >= 55 ? 2 : p >= 25 ? 1 : 0);

/** One word right after a tone */
export function quick(r) {
  if (!r.heard) return ['none', 'Ich habe dich nicht gehört.'];
  if (Math.abs(r.off) <= 25) return ['ok', r.wobble > 35 ? 'Der Ton stimmt. Halte ihn noch ruhiger.' : 'Genau getroffen.'];
  if (Math.abs(r.off) <= 60) return [r.off > 0 ? 'high' : 'low', r.off > 0 ? 'Fast. Ein kleines bisschen tiefer.' : 'Fast. Ein kleines bisschen höher.'];
  return [r.off > 0 ? 'high' : 'low', Math.abs(r.off) > 130 ? 'Das war ein anderer Ton. Hör noch einmal genau hin.' : r.off > 0 ? 'Zu hoch. Lass den Ton etwas sinken.' : 'Zu tief. Denke den Ton von oben an.'];
}
/** One praise and one piece of advice for a whole exercise */
export function advice(kind, R) {
  const H = R.filter((r) => r.heard); if (!H.length) return { good: '', tip: 'Ich habe dich kaum gehört. Geh näher ans Gerät oder sing etwas lauter.' };
  if (kind === 'air') {
    const L = Math.max(...H.map((r) => r.len)), e = Math.min(...H.map((r) => r.even)), f = med(H.map((r) => r.fade));
    return { good: L >= 12 ? `${L.toFixed(0)} Sekunden, das ist ein langer Atem.` : e < 2.5 ? 'Die Luft strömt schön gleichmäßig.' : `Du hast ${L.toFixed(0)} Sekunden geschafft.`, tip: f < -7 ? 'Am Anfang geht viel Luft weg. Beginne leiser und teile sie ein.' : e >= 3.5 ? 'Lass die Luft gleichmäßig strömen, wie aus einem kleinen Loch im Reifen.' : L < 8 ? 'Atme tief in den Bauch, die Schultern bleiben unten. Morgen schaffst du eine Sekunde mehr.' : 'Halte die Rippen beim Ausatmen lange weit.' };
  }
  const off = avg(H.map((r) => (Math.abs(r.off) < 130 ? r.off : 0))), drift = avg(H.map((r) => r.drift)), wob = med(H.map((r) => r.wobble)), scoop = med(H.map((r) => r.scoop)), ev = med(H.map((r) => r.even)), ok = H.filter((r) => Math.abs(r.off) <= 30).length, vib = H.map((r) => r.vib).filter(Boolean), L = H.map((r) => r.loud), jump = H.length > 2 ? dev(L) : 0;
  const good = ok === R.length ? 'Alle Töne getroffen.' : ok >= R.length * 0.6 ? `${ok} von ${R.length} Tönen getroffen.` : wob < 16 ? 'Du hältst den Ton ruhig.' : ev < 2 ? 'Deine Lautstärke ist gleichmäßig.' : vib.length ? 'Dein Vibrato schwingt schön frei.' : 'Gut, dass du dranbleibst.';
  const T = [ // [how bad 0.., text]
    [R.length > H.length ? 2.2 * (R.length - H.length) / R.length : 0, 'Einige Töne habe ich nicht gehört. Setze mutig ein.'], [Math.abs(off) / 22, off < 0 ? 'Du singst meist etwas zu tief. Bleib im Gesicht wach und denke den Ton von oben.' : 'Du singst meist etwas zu hoch. Nimm Druck weg und lass den Kiefer locker.'],
    [Math.abs(drift) / 28, drift < 0 ? 'Zum Ende sinkt der Ton. Halte den Atemfluss bis zuletzt.' : 'Zum Ende steigt der Ton. Schiebe nicht nach, lass ihn einfach liegen.'], [wob / 26, 'Der Ton wackelt noch. Stell dir eine gerade Linie vor und lass die Luft gleichmäßig fließen.'],
    [scoop < 0 ? -scoop / 55 : 0, 'Du rutschst von unten in den Ton. Höre ihn erst innerlich, dann setze ihn direkt an.'], [ev / 4.2, 'Die Lautstärke schwankt. Bleib gleich laut bis zum Ende.'], [kind === 'vowel' ? jump / 3.2 : 0, 'Die Vokale sind verschieden laut. Öffne den Mund bei i und u ein wenig mehr.'],
  ].sort((a, b) => b[0] - a[0]);
  return { good, tip: T[0][0] > 0.75 ? T[0][1] : 'Weiter so. Probiere es beim nächsten Mal etwas höher oder leiser.' };
}
