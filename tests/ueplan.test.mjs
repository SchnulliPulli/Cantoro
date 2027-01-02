// The practice plan (js/ueplan.js): hard places come back, what goes well comes back later and later
import assert from 'node:assert/strict';
import { judge, since, due, mark, dayOf, STEPS } from '../js/ueplan.js';
const P = { id: 'p', name: 'Ave' }, T = new Date(2026, 9, 24, 20).getTime(), day = (n) => dayOf(T, n), at = (n) => T + n * 864e5, s = (ok, wrong, missed = 0) => ({ ok, wrong, missed });
assert.equal(day(1), '2026-10-25'); assert.equal(dayOf(new Date(2026, 11, 31, 23, 59).getTime(), 1), '2027-01-01'); assert.equal(day(2), '2026-10-26'); // the clock goes back in between
assert.deepEqual(since({ 0: s(5, 1), 1: s(2, 0), 2: s(1, 0) }, { 0: s(3, 1), 1: s(2, 0), 2: s(9, 9) }), { 0: s(2, 0), 2: s(1, 0) }); // the map was cleared in between
let R = judge([], P, { 3: s(2, 3), 4: s(1, 2), 9: s(8, 0), 20: s(4, 1) }, T); assert.deepEqual(R.fresh.map((x) => [x.a, x.b, x.due]), [[4, 5, day(1)]]); assert.equal(due(R.list, day(0)).length, 0); assert.equal(due(R.list, day(1)).length, 1);
let L = R.list; R = judge(L, P, { 3: s(0, 4) }, T); assert.equal(R.list.length, 1); assert.equal(R.again.length + R.fresh.length, 0); // the same day: known already
R = judge(L, P, { 3: s(1, 0) }, at(1)); assert.equal(R.up.length, 0); // only touched
R = judge(L, P, { 3: s(3, 2), 4: s(4, 0) }, at(1)); assert.deepEqual([R.again.length, R.list[0].due, R.list[0].step], [1, day(2), 0]);
let d = 1; for (let i = 1; i < STEPS.length; i++) { R = judge(L, P, { 3: s(5, 0), 4: s(4, 0) }, at(d)); assert.equal(R.up.length, 1); L = R.list; d += STEPS[i]; assert.equal(L[0].due, day(d)); R = judge(L, P, { 3: s(5, 0), 4: s(4, 0) }, at(d - 1)); assert.equal(R.up.length + R.done.length, 0); }
R = judge(L, P, { 3: s(5, 0), 4: s(4, 0) }, at(d)); assert.deepEqual([R.done.length, R.list.length, R.fresh.length], [1, 0, 0]);
R = judge([], P, Object.fromEntries([0, 9, 19, 29, 39].map((m) => [m, s(1, 5)])), T); assert.equal(R.fresh.length, 3); assert.equal(judge(R.list, P, { 49: s(0, 9) }, T).fresh.length, 0); // not more than three a day
L = mark([{ id: 'p', a: 5, b: 6, due: day(0) }, { id: 'q', a: 5, b: 6, due: day(0) }], P, 4, 8, day(0), day(1)); assert.deepEqual(L.map((x) => [x.id, x.a]), [['q', 5], ['p', 4]]);
console.log('ueplan: ok');
