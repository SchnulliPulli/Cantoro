// What a singing coach sees: mouth, head and shoulders, measured from points that were found in the picture of the camera.
const D = 180 / Math.PI, avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0), med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };
/** face: 478 points (0..1), w/h: size of the picture. Lengths are in distances between the outer corners of the eyes, angles in degrees. */
export function face(P, w, h) {
  const p = (i) => [P[i].x * w, P[i].y * h, P[i].z * w], d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), eye = d(p(33), p(263)) || 1, top = p(10), chin = p(152), l = p(33), r = p(263);
  return { open: d(p(13), p(14)) / eye, wide: d(p(61), p(291)) / eye, up: Math.atan2(top[2] - chin[2], chin[1] - top[1]) * D, tilt: Math.atan2(r[1] - l[1], r[0] - l[0]) * D, turn: Math.atan2(r[2] - l[2], Math.hypot(r[0] - l[0], r[1] - l[1])) * D, eye: eye / w, x: (top[0] + chin[0]) / 2 / w, y: (top[1] + chin[1]) / 2 / h };
}
/** body: 33 points. sh: height of the shoulders in shoulder widths (more = lower), slope: degrees */
export function body(P, w, h) {
  const a = P[11], b = P[12]; if (!a || !b || (a.visibility ?? 1) < 0.5 || (b.visibility ?? 1) < 0.5 || Math.max(a.y, b.y) > 1.02) return null;
  const x = (a.x - b.x) * w, y = (a.y - b.y) * h, W = Math.hypot(x, y) || 1; return { sh: ((a.y + b.y) / 2) * h / W, slope: Math.atan2(y, Math.abs(x)) * D, W: W / w };
}
/** the relaxed look at the start: every later frame is compared with it */
export function rest(F) { const A = F.filter((f) => f.f), B = F.filter((f) => f.b); if (A.length < 4) return null; const m = (k) => med(A.map((f) => f.f[k])); return { open: m('open'), wide: m('wide'), up: m('up'), tilt: m('tilt'), sh: B.length ? med(B.map((f) => f.b.sh)) : null, slope: B.length ? med(B.map((f) => f.b.slope)) : null }; }
/** live marks for the picture: [id, text, good?] */
export function live(f, N) {
  const o = []; if (!f || !f.f) return [['none', 'Ich sehe dein Gesicht nicht', false]]; const u = N ? f.f.up - N.up : 0;
  o.push(['head', Math.abs(f.f.tilt) > 9 ? 'Kopf ist schief' : u > 11 ? 'Kinn etwas tiefer' : u < -14 ? 'Kinn etwas höher' : 'Kopf gerade', Math.abs(f.f.tilt) <= 9 && u <= 11 && u >= -14]);
  if (f.b) { const lift = N && N.sh != null ? N.sh - f.b.sh : 0; o.push(['sh', Math.abs(f.b.slope) > 5 ? 'Schultern gleich hoch' : lift > 0.07 ? 'Schultern fallen lassen' : 'Schultern locker', Math.abs(f.b.slope) <= 5 && lift <= 0.07]); } return o;
}
/** What was seen while singing. notes: [{ m, a, b, s }] with times like the frames (t). Returns [[how clear 0.., advice]], the clearest first */
export function seen(kind, F, N, notes = []) {
  const A = F.filter((f) => f.f), T = []; if (!N || A.length < 6) return [];
  const at = (n) => A.filter((f) => f.t >= n.a + (n.b - n.a) * 0.25 && f.t <= n.b - (n.b - n.a) * 0.1), of = (S, k) => { const L = notes.filter((n) => S.includes(n.s)).flatMap(at); return L.length > 3 ? med(L.map((f) => f.f[k])) : null; };
  if (kind === 'air') { // F only holds the time of breathing in
    const B = F.filter((f) => f.b); if (N.sh != null && B.length > 5) { const lift = N.sh - med(B.slice(-Math.ceil(B.length / 3)).map((f) => f.b.sh)); T.push([lift / 0.08, 'Beim Einatmen gehen deine Schultern hoch. Lass sie liegen und atme in den Bauch.']); } return done(T);
  }
  const a = of(['a', 'na'], 'open'), i = of(['i', 'e'], 'wide'), u = of(['u', 'o'], 'wide');
  if (a != null) T.push([(0.24 - a) / 0.09, kind === 'vowel' ? 'Öffne den Mund beim a weiter, etwa zwei Finger breit. Der Kiefer fällt einfach nach unten.' : 'Dein Mund ist fast zu. Lass den Kiefer locker nach unten fallen, dann klingt der Ton freier.']);
  if (i != null) T.push([(i / N.wide - 1.12) / 0.1, 'Bei i und e ziehst du den Mund breit. Lass die Mundwinkel locker und forme den Vokal innen.']); if (u != null && kind === 'vowel') T.push([(u / N.wide - 0.9) / 0.08, 'Runde die Lippen bei o und u mehr, wie zu einem Kuss.']);
  if (notes.length > 1) { const s = [...notes].sort((x, y) => x.m - y.m), lo = at(s[0]), hi = at(s[s.length - 1]); if (lo.length > 2 && hi.length > 2 && s[s.length - 1].m - s[0].m >= 3) T.push([(med(hi.map((f) => f.f.up)) - med(lo.map((f) => f.f.up)) - 2) / 6, 'Bei hohen Tönen hebst du das Kinn. Lass den Kopf ruhig und denke den Ton nach vorn.']); }
  T.push([(avg(A.map((f) => f.f.up)) - N.up - 3) / 8, 'Dein Kinn ist etwas zu hoch. Mach den Nacken lang, dann wird der Hals frei.'], [Math.abs(med(A.map((f) => f.f.tilt))) / 10, 'Du hältst den Kopf schief. Richte ihn gerade aus, das entspannt den Hals.']);
  const B = F.filter((f) => f.b); if (N.sh != null && B.length > 5) T.push([(N.sh - med(B.map((f) => f.b.sh))) / 0.09, 'Deine Schultern sind hochgezogen. Lass sie beim Singen locker hängen.']); return done(T);
}
const done = (T) => T.filter((x) => x[0] > 1).sort((x, y) => y[0] - x[0]);
export const praise = (F, N) => (N && F.filter((f) => f.f).length > 10 ? 'Kopf und Mund sehen locker aus.' : '');
