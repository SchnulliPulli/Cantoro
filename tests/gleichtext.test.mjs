// node tests/gleichtext.test.mjs – Liedtext, der einmal für zwei Stimmen gedruckt ist
import assert from 'node:assert/strict';
import { shareWords, agreeWords, levelVerses, evenRows } from '../js/gleichtext.js';
const N = (d, lyr, x = {}) => ({ d, dots: 0, rest: false, n: [{ m: 60, p: 0 }], ...(lyr ? { lyr } : {}), ...x }), R = (d) => ({ d, dots: 0, rest: true, n: [] });
const T = (s) => s.ev.map((e) => e.lyr || (e.rest ? '.' : '_')).join(' ');
{ // Alt singt mit dem Sopran, hat aber eine Note mehr
  const S = { ev: [N('q', 'Glo-'), N('q', 'ri-'), N('h', 'a'), R('q'), N('q', 'in'), N('h', 'terra')] }, A = { ev: [N('q'), N('q'), N('q'), N('q'), R('q'), N('q'), N('h')] };
  assert.equal(shareWords([S, A], ['Sopran', 'Alt']), 1); assert.equal(T(A), 'Glo- ri- a _ . in terra'); }
{ // nie an Klavier oder Geige, nie vom Solo an den Chor
  const mk = () => ({ ev: ['a-', 'b', 'c', 'd'].map((t) => N('q', t)) }), leer = () => ({ ev: [1, 2, 3, 4].map(() => N('q')) });
  for (const [a, b] of [['Sopran', 'Klavier'], ['Sopran', 'Violine'], ['Solo', 'Sopran']]) { const l = leer(); assert.equal(shareWords([mk(), l], [a, b]), 0); assert.equal(T(l), '_ _ _ _'); } }
{ // andere Bewegung (Begleitung mit Achteln): kein Text
  const S = { ev: ['a-', 'b', 'c', 'd'].map((t) => N('q', t)) }, B = { ev: Array.from({ length: 8 }, () => N('e')) }; assert.equal(shareWords([S, B], ['Melodie 1', 'Zeile 2']), 0); }
{ // gebundene Note bekommt keine Silbe; eigener Text bleibt
  const S = { ev: [N('h', 'Come,'), N('h', 'o'), N('h', 'come'), N('h', 'now')] }, A = { ev: [N('h', null, { tie: true }), N('h'), N('h'), N('h')] }; shareWords([S, A], ['Sopran', 'Alt']); assert.equal(T(A), 'Come, _ come now');
  const B = { ev: [N('h', 'Ah'), N('h'), N('h'), N('h')] }; assert.equal(shareWords([S, B], ['Tenor', 'Bass']), 0); assert.equal(T(B), 'Ah _ _ _'); }
{ // zweimal gelesen: verlorene und falsche Silbe
  const W = ['o', 'come', 'let', 'us', 'come', 'to', 'him', 'come'], S = { ev: W.map((t) => N('q', t)) }, B = { ev: W.map((t, i) => N('q', i === 4 ? 'com' : i === 5 ? null : t)) }; agreeWords([S, B], [[0, 384]]); assert.equal(T(B), W.join(' ')); assert.equal(T(S), W.join(' ')); }
{ // drei gegen einen: ein Rest („l‘“), ein fehlender Bindestrich und ein halbes Wort
  const W = ['Knä-', 'be-', 'lein', 'soll', 'uns-', 'rer', 'Freud', 'sein,'], mk = () => ({ ev: W.map((t) => N('q', t)) }), S = { ev: ['Knä', 'be-', 'l‘', 'soll', 'uns-', 'rer', 'Freud', 'n,'].map((t) => N('q', t)) };
  agreeWords([S, mk(), mk(), mk()], [[0, 384]]); assert.equal(T(S), W.join(' '));
  const X = { ev: ['O', 'komm', 'du', 'mein', 'Heiland', 'aller', 'Welt', 'an'].map((t) => N('q', t)) }; agreeWords([X, mk(), mk(), mk()], [[0, 384]]); assert.equal(T(X), 'O komm du mein Heiland aller Welt an', 'anderer Text bleibt'); }
{ // verlorene Umlautpunkte und Gekritzel, auch wenn zwei Stimmen sie haben; ein verlorenes Satzzeichen
  const W = ['sei', 'mein', 'Bür-', 'ge', 'schla-', 'fe', 'ganz', 'dir!'], mk = (x = {}) => ({ ev: W.map((t, i) => N('q', x[i] || t)) }), L = [mk({ 2: 'Bur-' }), mk({ 6: 'gaaa' }), mk({ 7: 'dir' }), mk({ 2: 'Bur-' }), mk({ 6: 'gaaa' })];
  agreeWords(L, [[0, 384]]); for (const s of L) assert.equal(T(s), W.join(' ')); }
{ // zwei Strophen auf zwei Achteln: beide gehören an die erste
  const a = N('e', 'Du'), b = N('e', null, { ly2: 'Brich' }), s = { ev: [a, b, N('q', 'an')] }; assert.equal(levelVerses([s]), 1); assert.equal(a.lyr + a.ly2 + (b.ly2 || ''), 'DuBrich');
  const c = N('q', 'Du'), d = N('q', null, { ly2: 'Brich' }); assert.equal(levelVerses([{ ev: [c, d] }]), 0, 'Viertel bleiben'); }
{ // zerfallene und zusammengeklebte Wörter in den Zeilen eines Systems, bevor die Noten dazukommen
  const row = (staff, t) => { let at = 0; return { staff, verse: 1, w: t.split(' ').map((q) => { const hy = q.endsWith('-'), s = hy ? q.slice(0, -1) : q, x0 = at; at += s.length * 6 + 6; return { t: s, hy, x0, x1: at - 6, x: (x0 + at - 6) / 2, c: 90 }; }) }; }, str = (r) => r.w.map((q) => q.t + (q.hy ? '-' : '')).join(' ');
  const W = 'nicht ver- tre- ten? Wie gibst du Stär- ke', R = [row(0, W), row(1, W.replace('Wie', 'Wi e').replace('Stär', 'Star')), row(2, W), row(3, W.replace('gibst du', 'gibstdu'))], G = evenRows(R, 10);
  for (const r of G) assert.equal(str(r), W); assert.notEqual(str(R[1]), W, 'das Gelesene selbst bleibt'); assert.equal(G[0], R[0]);
  const M = evenRows([row(0, 'feel like that’s what you wan- na do'), ...[1, 2, 3].map((i) => row(i, 'feel like that’s whatyou wan- na do'))], 10); assert.equal(str(M[0]), 'feel like that’s what you wan- na do', 'ganze Wörter werden nie verklebt');
  const O = [row(0, 'ich bin so müd vom Seuf- zen'), row(1, 'ich bin so müd vom Seuf- zen'), row(2, 'ich bin nun da und will nach Haus')]; assert.equal(evenRows(O, 10)[2], O[2], 'anderer Text bleibt');
  const V = [1, 2, 3, 4].map((i) => ({ ev: ['die', 'ses', 'schwa-', 'che', 'Kind', 'soll'].map((t, j) => N('q', t + (!j && i < 3 ? '-' : ''))) })); agreeWords(V, [[0, 384]]); for (const s of V) assert.equal(T(s), 'die- ses schwa- che Kind soll'); }
console.log('gleichtext ok');
