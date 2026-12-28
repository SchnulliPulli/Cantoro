// node tests/syncore.test.mjs – two-way sync between devices through a shared storage
import assert from 'node:assert/strict';
import { syncRun, hashItem, sig, enc, canon } from '../js/syncore.js';

// storage in memory
function memStore() {
  const files = new Map();
  return {
    files,
    async get(p) { return files.has(p) ? files.get(p) : null; },
    async put(p, d) { files.set(p, typeof d === 'string' ? d : new TextDecoder().decode(d)); },
    async del(p) { files.delete(p); },
  };
}
// a device: plain map key → { meta, data? (string) }; lists "tabs" are merged
function device(name) {
  const db = new Map();
  let changedAt = 0;
  const dev = {
    db, base: null, id: name,
    set(k, meta, data) { db.set(k, { meta, data }); changedAt = Date.now() + (dev.clock = (dev.clock || 0) + 1); },
    del(k) { db.delete(k); changedAt = Date.now() + (dev.clock = (dev.clock || 0) + 1); },
    local: {
      async items() {
        const m = new Map();
        for (const [k, v] of db) {
          const dh = v.data != null ? sig(enc.encode(v.data)) : undefined;
          m.set(k, { meta: v.meta, dh, h: hashItem(v.meta, dh), path: v.data != null ? 'files/' + k.replace(':', '_') + '.txt' : undefined, getData: async () => enc.encode(v.data) });
        }
        return m;
      },
      async apply(k, R, bytes, l) { db.set(k, { meta: R.meta, data: bytes ? new TextDecoder().decode(bytes) : l ? db.get(k).data : undefined }); },
      async remove(k) { db.delete(k); },
      merge(k, l, R) { if (k !== 'tabs') return null; return [...new Set([...(l.meta || []), ...(R.meta || [])])]; },
    },
    async sync(B) {
      const r = await syncRun({ backend: B, local: dev.local, base: dev.base, device: { id: name, name }, localChangedAt: changedAt });
      dev.base = r.base;
      return r.res;
    },
  };
  return dev;
}
const snap = (d) => JSON.stringify([...d.db.entries()].sort());

let n = 0;
const test = async (name, fn) => { await fn(); n++; console.log('✓', name); };

await test('many pieces gone at once: stop, bring back or delete', async () => {
  const B = memStore(), a = device('A'), b = device('B'); for (let i = 0; i < 12; i++) a.set('p:' + i, { name: 'S' + i }, 'N' + i); await a.sync(B); await b.sync(B);
  const again = async (d, gone) => { const r = await syncRun({ backend: B, local: d.local, base: d.base, gone, device: { id: d.id, name: d.id }, localChangedAt: Date.now() + 1e6 }); d.base = r.base; return r.res; };
  a.del('p:0'); a.del('p:1'); await a.sync(B); await b.sync(B); assert.equal(b.db.size, 10); // a few: as always
  for (let i = 2; i < 12; i++) a.del('p:' + i); await assert.rejects(a.sync(B), (e) => e.many && e.many.here === 10); await b.sync(B); assert.equal(b.db.size, 10);
  await again(a, 'keep'); assert.equal(a.db.size, 10); assert.equal(snap(a), snap(b));
  for (let i = 2; i < 12; i++) a.del('p:' + i); await again(a, 'delete'); await assert.rejects(b.sync(B), (e) => e.many && e.many.there === 10); assert.equal(b.db.size, 10);
  await again(b, 'keep'); await a.sync(B); assert.equal(a.db.size, 10); assert.equal(snap(a), snap(b));
});
await test('canon sorts keys', () => { assert.equal(canon({ b: 1, a: [1, { d: 2, c: 3 }] }), '{"a":[1,{"c":3,"d":2}],"b":1}'); });

await test('first device uploads, second takes over', async () => {
  const S = memStore(), A = device('A'), Bd = device('B');
  A.set('p:1', { name: 'Ave' }, 'XML1'); A.set('ls:x', 'v1'); A.set('tabs', ['d1']);
  let r = await A.sync(S);
  assert.equal(r.pushed, 3);
  assert.ok(S.files.has('files/p_1.txt'));
  Bd.set('tabs', ['d9']); Bd.set('ls:x', 'B-default');
  r = await Bd.sync(S);
  assert.equal(Bd.db.get('p:1').data, 'XML1');
  assert.equal(Bd.db.get('ls:x').meta, 'v1', 'a new device takes the stored value');
  assert.deepEqual(Bd.db.get('tabs').meta.slice().sort(), ['d1', 'd9'], 'tabs are merged');
  // A now gets the merged tabs, nothing else changes
  r = await A.sync(S);
  assert.deepEqual(A.db.get('tabs').meta.slice().sort(), ['d1', 'd9']);
  assert.equal(r.pushed, 0);
  // steady state: nothing to do on either side
  assert.deepEqual([(await A.sync(S)).pushed, (await Bd.sync(S)).pushed, (await A.sync(S)).pulled], [0, 0, 0]);
});

await test('edits, metadata-only changes and deletions travel both ways', async () => {
  const S = memStore(), A = device('A'), Bd = device('B');
  A.set('p:1', { name: 'Ave', fav: false }, 'XML1'); A.set('p:2', { name: 'Gloria' }, 'XML2');
  await A.sync(S); await Bd.sync(S);
  A.set('p:1', { name: 'Ave', fav: true }, 'XML1'); // only metadata
  const r1 = await A.sync(S);
  assert.equal(r1.pushed, 1);
  const r2 = await Bd.sync(S);
  assert.equal(r2.pulled, 1);
  assert.equal(Bd.db.get('p:1').meta.fav, true);
  Bd.del('p:2');
  await Bd.sync(S);
  assert.ok(!S.files.has('files/p_2.txt'), 'file removed in the storage');
  await A.sync(S);
  assert.ok(!A.db.has('p:2'), 'deleted on the other device too');
  Bd.set('p:1', { name: 'Ave', fav: true }, 'XML1-edited');
  await Bd.sync(S); await A.sync(S);
  assert.equal(A.db.get('p:1').data, 'XML1-edited');
  assert.equal(snap(A), snap(Bd));
});

await test('conflict: newer change wins; deleted vs. edited keeps the edit', async () => {
  const S = memStore(), A = device('A'), Bd = device('B');
  A.set('ls:k', 'a0'); A.set('p:1', { name: 'X' }, 'one');
  await A.sync(S); await Bd.sync(S);
  A.set('ls:k', 'fromA');
  await new Promise((r) => setTimeout(r, 5));
  Bd.set('ls:k', 'fromB'); // later
  await A.sync(S);
  const r = await Bd.sync(S);
  assert.equal(r.conflicts, 1);
  assert.equal(Bd.db.get('ls:k').meta, 'fromB');
  await A.sync(S);
  assert.equal(A.db.get('ls:k').meta, 'fromB');
  // A deletes p:1, B edits it at the same time → the edit survives everywhere
  A.del('p:1'); Bd.set('p:1', { name: 'X' }, 'two');
  await A.sync(S); await Bd.sync(S); await A.sync(S);
  assert.equal(A.db.get('p:1').data, 'two');
  assert.equal(snap(A), snap(Bd));
});

await test('same file name for two items gets a unique path', async () => {
  const S = memStore(), A = device('A');
  const items = A.local.items;
  A.local.items = async () => { const m = await items(); for (const v of m.values()) if (v.path) v.path = 'Bibliothek/Ave.xml'; return m; };
  A.set('p:1', {}, 'one'); A.set('p:2', {}, 'two');
  await A.sync(S);
  assert.deepEqual([...S.files.keys()].filter((p) => p.startsWith('Bibliothek')).sort(), ['Bibliothek/Ave [2].xml', 'Bibliothek/Ave.xml']);
});

await test('pictures from an older version get their new name, the old file goes', async () => {
  const B = memStore(), A = device('A'), C = device('C'), named = (d, end) => { const f = d.local.items; d.local.items = async () => { const m = await f(); for (const x of m.values()) if (x.path) x.path = x.path.replace(/\.txt.*$/, end); return m; }; return () => { d.local.items = f; }; };
  const back = named(A, '.jpg'); A.set('s:1', { t: 1 }, 'bild'); await A.sync(B); assert.ok(B.files.has('files/s_1.jpg')); back();
  named(A, '.jpg.scan'); named(C, '.jpg.scan'); A.set('p:x', { t: 2 }, 'x'); await A.sync(B);
  assert.ok(B.files.has('files/s_1.jpg.scan')); assert.ok(!B.files.has('files/s_1.jpg')); assert.equal(B.files.get('files/s_1.jpg.scan'), 'bild');
  await C.sync(B); assert.equal(C.db.get('s:1').data, 'bild');
});
await test('a concurrent write by another device makes the run retry', async () => {
  const S = memStore(), A = device('A'), Bd = device('B');
  A.set('ls:a', 1); await A.sync(S);
  Bd.set('ls:b', 2);
  const get = S.get;
  let reads = 0;
  // another device writes between our first read and our write
  S.get = async (p) => { if (p === 'cantoro-sync.json' && ++reads === 2) { const j = JSON.parse(S.files.get(p)); j.rev++; S.files.set(p, JSON.stringify(j)); } return get(p); };
  await assert.rejects(() => Bd.sync(S), (e) => e.retry);
  S.get = get;
  await Bd.sync(S); await A.sync(S);
  assert.equal(A.db.get('ls:b').meta, 2);
});

console.log(`\n${n} Tests ok`);
