// swiping between the tabs of the files
import assert from 'node:assert';
import { target } from '../js/libwisch.js';
const L = ['hist', 'mine', 'sets'];
assert.equal(target(L, 'mine', -150, 390, 200), 'sets');
assert.equal(target(L, 'mine', 150, 390, 200), 'hist');
assert.equal(target(L, 'mine', -60, 390, 120), 'sets', 'short and quick');
assert.equal(target(L, 'mine', -60, 390, 600), '', 'short and slow');
assert.equal(target(L, 'sets', -200, 390, 200), '', 'last tab');
assert.equal(target(L, 'hist', 200, 390, 200), '', 'first tab');
assert.equal(target(L, 'imslp', 200, 390, 200), '');
console.log('ok');
