// node tests/gleichtext.test.mjs – Liedtext, der einmal für zwei Stimmen gedruckt ist
import assert from 'node:assert/strict';
import { shareWords, agreeWords, levelVerses } from '../js/gleichtext.js';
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
console.log('gleichtext ok');
