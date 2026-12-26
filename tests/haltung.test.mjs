// node tests/haltung.test.mjs
import assert from 'node:assert';
import { face, body, rest, live, seen } from '../js/haltung.js';
// a simple head: only the points that are used, turned about the axis between the ears (up: degrees, chin up = +)
const head = ({ up = 0, tilt = 0, open = 0.02, wide = 0.6 } = {}) => { const P = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5, z: 0 })), a = up * Math.PI / 180, b = tilt * Math.PI / 180, E = 0.2, set = (i, x, y, z) => { const y1 = y * Math.cos(a) + z * Math.sin(a), z1 = -y * Math.sin(a) + z * Math.cos(a); P[i] = { x: 0.5 + x * Math.cos(b) - y1 * Math.sin(b), y: 0.5 + x * Math.sin(b) + y1 * Math.cos(b), z: z1 }; }; set(33, -E / 2, -0.04, 0); set(263, E / 2, -0.04, 0); set(10, 0, -0.15, 0); set(152, 0, 0.15, 0); set(13, 0, 0.08, 0); set(14, 0, 0.08 + open * E, 0); set(61, -wide * E / 2, 0.08, 0); set(291, wide * E / 2, 0.08, 0); return face(P, 1, 1); };
const near = (a, b, d, m) => assert(Math.abs(a - b) <= d, `${m}: ${a} / ${b}`);
near(head({ up: 12 }).up, 12, 0.5, 'chin up'); near(head({ tilt: 10 }).tilt, 10, 0.5, 'tilt'); near(head({ open: 0.3 }).open, 0.3, 0.02, 'open');
const sh = (y, d = 0) => { const P = Array.from({ length: 33 }, () => ({ x: 0, y: 0, z: 0, visibility: 1 })); P[11] = { x: 0.7, y: y + d, visibility: 1 }; P[12] = { x: 0.3, y, visibility: 1 }; return body(P, 1, 1); };
const seq = (n, f, b = () => sh(0.8), t0 = 0) => Array.from({ length: n }, (_, i) => ({ t: t0 + i * 0.1, f: head(f(i)), b: b(i) })), N = rest(seq(10, () => ({}))); near(N.sh, 2, 0.01, 'shoulders');
const notes = ['a', 'e', 'i', 'o', 'u'].map((s, i) => ({ m: 60, a: i, b: i + 1, s })), first = (x) => (x[0] || [0, ''])[1], shape = { a: { open: 0.32 }, e: { open: 0.18, wide: 0.64 }, i: { open: 0.1, wide: 0.64 }, o: { open: 0.2, wide: 0.5 }, u: { open: 0.08, wide: 0.45 } }, sung = (o = {}) => seq(50, (i) => ({ ...shape['aeiou'[Math.floor(i / 10)]], ...o }));
assert.equal(seen('vowel', sung(), N, notes).length, 0, 'good singing: nothing to say'); assert(first(seen('vowel', sung({ open: 0.05 }), N, notes)).includes('Mund beim a')); assert(first(seen('vowel', sung({ wide: 0.6 }), N, notes)).includes('Runde')); assert(first(seen('vowel', sung({ wide: 0.8 }), N, notes)).match(/breit|Runde/)); assert(first(seen('hold', sung({ tilt: 14 }), N, [])).includes('schief'));
assert(first(seen('scale', seq(40, (i) => ({ open: 0.3, up: i < 20 ? 0 : 12 })), N, [{ m: 60, a: 0, b: 2, s: 'na' }, { m: 67, a: 2, b: 4, s: 'na' }])).includes('hohen Tönen'));
assert(first(seen('air', seq(30, () => ({}), (i) => sh(0.8 - i * 0.002)), N)).includes('Schultern')); assert.equal(seen('air', seq(30, () => ({})), N).length, 0); assert.equal(seen('hold', [], N).length, 0);
assert(live({ f: head(), b: sh(0.8) }, N).every((x) => x[2])); assert(!live({ f: head({ up: 20 }), b: sh(0.8, 0.06) }, N).some((x) => x[2])); assert.equal(live({ f: null })[0][0], 'none');
console.log('haltung ok');
