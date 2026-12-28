// Collections: a piece in several of them, and the change from folders + names of collections (up to v195)
import assert from 'node:assert/strict';
import { insOf, setIns, moveIns, takeCols, colId } from '../js/sammlung.js';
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
console.log('sammlung: ok');
