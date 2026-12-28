// Collections: a piece in several of them, and the change from folders + names of collections (up to v195)
import assert from 'node:assert/strict';
import { insOf, setIns, moveIns, takeCols, colId } from '../js/sammlung.js';
import { mappen, bundle, toFront, apart, sameTitle } from '../js/mappe.js';
import { pathOf, mapFolders } from '../js/senden.js';

{ const r = { folder: 'a' }; assert.equal(setIns(r, ['b', 'a']), true); assert.deepEqual([r.folder, r.in], ['a', ['b']]); assert.equal(setIns(r, ['a', 'b']), false);
  assert.equal(moveIns(r, 'a', 'c'), true); assert.deepEqual(insOf(r), ['c', 'b']); moveIns(r, 'c', 'b'); assert.deepEqual([r.folder, 'in' in r], ['b', false]); moveIns(r, 'b', ''); assert.deepEqual(insOf(r), []); assert.equal(r.folder, '');
  moveIns(r, 'zz', 'a'); assert.deepEqual(insOf(r), ['a']); assert.equal(moveIns(r, '', 'a'), false); }
{ // old data: a name that is a folder already is that folder, the others become new ones; nothing is lost
  const F = [{ id: 'f1', name: 'Weihnachten', parent: null }, { id: 'f2', name: 'Alt', parent: 'f1' }], R = [{ id: 1, folder: 'f2', col: ['weihnachten', 'Kirchenchor'] }, { id: 2, folder: '', col: ['Kirchenchor '] }, { id: 3, folder: 'f1' }, { id: 4, folder: '', col: [] }, { id: 5, folder: 'f1', col: ['Alt', '', 7] }];
  const t = takeCols(R, F), k = colId('Kirchenchor'); assert.equal(t.made, 1); assert.deepEqual(F.at(-1), { id: k, name: 'Kirchenchor', parent: null }); assert.deepEqual(R.map(insOf), [['f2', 'f1', k], [k], ['f1'], [], ['f1', 'f2']]); assert.ok(R.every((r) => !('col' in r))); assert.equal(t.recs.length, 4); assert.equal(takeCols(R, F).recs.length, 0); }
{ // two devices change over on their own: the same collections, not two of each
  const one = [], two = []; takeCols([{ col: ['Chor A', 'Übung'] }], one); takeCols([{ col: ['Übung', 'Chor A'] }], two); assert.deepEqual(one.map((f) => f.id).sort(), two.map((f) => f.id).sort()); }
{ // sending: all collections of the pieces go along and are found again
  const all = [{ id: 'a', name: 'A', parent: null }, { id: 'b', name: 'B', parent: 'a' }, { id: 'c', name: 'C', parent: null }], r = { folder: 'b', in: ['c'] }, F = pathOf(insOf(r), all); assert.deepEqual(F.map((f) => f.id), ['b', 'a', 'c']); const mine = [{ id: 'x', name: 'A', parent: null }], m = mapFolders(F, mine); assert.deepEqual(insOf(r).map((i) => m.get(i)), ['b', 'c']); assert.equal(mine.find((f) => f.id === 'b').parent, 'x'); }
{ // several files of one piece
  const A = { id: 'a', name: 'Ave', added: 1, folder: 'f', in: ['g'], file: 'ave.pdf', fav: true }, B = { id: 'b', name: 'Ave (Notensatz)', added: 2, folder: '', file: 'ave.xml' }, C = { id: 'c', name: 'C', added: 3, folder: '', file: 'c.xml' }, R = [C, A, B], kind = (r) => (/pdf/.test(r.file) ? 'pdf' : 'score');
  assert.deepEqual(sameTitle(R, kind).map((l) => l.map((r) => r.id)), [['a', 'b']]); assert.deepEqual(bundle(A, [B]).map((r) => r.id), ['b']); assert.deepEqual([B.mp, insOf(B)], ['a', ['f', 'g']]); let M = mappen(R); assert.deepEqual(M.list.map((r) => r.id), ['c', 'a']); assert.deepEqual(M.of('b').map((r) => r.id), ['a', 'b']); assert.equal(sameTitle(R, kind).length, 0);
  bundle(C, [A], M); M = mappen(R); assert.deepEqual(M.list.map((r) => r.id), ['c']); assert.equal(M.of('a').length, 3); assert.ok(A.mp === 'c' && B.mp === 'c');
  toFront(B, M); M = mappen(R); assert.equal(M.list[0], B); assert.equal(B.name, 'C'); apart(B, M); M = mappen(R); assert.equal(M.list.length, 2); assert.equal(M.of(C.id).length + M.of(A.id).length, 4); assert.equal(M.of('b').length, 1);
  const X = [{ id: 'x', mp: 'weg', added: 2 }, { id: 'y', mp: 'weg', added: 1 }, { id: 'p', mp: 'q', added: 1 }, { id: 'q', mp: 'p', added: 2 }]; M = mappen(X); assert.equal(M.of('x').length, 2); assert.equal(M.list.filter((r) => 'xy'.includes(r.id)).length, 1); assert.ok(M.list.length >= 2 && M.list.length <= 3); } // the front one is gone, a circle does not hang
console.log('sammlung: ok');
