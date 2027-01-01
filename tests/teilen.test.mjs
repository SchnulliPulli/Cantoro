// Cutting a long piece into a stack of parts: node tests/teilen.test.mjs
import assert from 'node:assert/strict';
const { cutPiece, pieces, evenCuts, headCuts, shutBars, weight, tooBig } = await import('../js/teilen.js'), { layout } = await import('../js/editor.js'), { mappen, apart, stackOf, stack, toFront } = await import('../js/mappe.js');
const q = (m, o = {}) => ({ d: 'q', dots: 0, rest: false, n: [{ m, p: 0 }], ...o }), R = (d = 'w') => ({ d, dots: 0, rest: true, n: [] }), bar = (m, o) => [q(m, o), q(m + 2), q(m + 4), q(m + 5)];
const S = (name, clef, ev, o = {}) => ({ name, staves: [{ clef, ev, ...o }] }), bars = (n, f) => Array.from({ length: n }, (_, i) => f(i)).flat(), head = { title: 'Werk', composer: 'X', tempo: 90, beats: 4, beatType: 4, fifths: 0, mode: 'major', verses: 'v' };
{ // key, metre, tempo, clef and bar numbers as they are at the cut; signs across it end there
  const ev = bars(8, (i) => bar(60 + i)); ev[12].clef = 'G8'; ev[15].tie = true; ev[16].n[0].m = ev[15].n[0].m; ev[14].slS = true; ev[17].slE = true; ev[13].hp = 'cresc'; ev[18].hpE = true;
  const sc = { ...head, parts: [S('A', 'G', ev, { v2: [...bars(6, () => [R()]), ...bars(2, () => bar(50))] })], meas: { 2: { key: 2, tempo: 120, tempoText: 'Schnell' }, 4: { head: 'Zweiter' }, 5: { reh: 'B' }, 6: { time: [4, 4] } },
    scan: { id: 's', from: [0, 3, 6], bars: Array.from({ length: 8 }, (_, m) => [m < 3 ? 0 : m < 6 ? 1 : 2, 10, 90, [0, 5, 9]]), doubt: [[0, 1, 3], [0, 5, 3]], nums: [[6, 9, 1]], alt: { '0:5': 1 }, heads: [[0, 0, 21, 60, 1], [0, 0, 3, 60, 1]], ok: ['short:0:0:6', 'text:0:0:5:20', 'short:0:0:1'], auto: [{ gi: 0, m: 5, ei: 21 }] } };
  const [a, b] = pieces(sc, [{ m: 0, n: 'Erster' }, { m: 4, n: 'Zweiter' }]); assert.equal(layout(a.sc).nMeas, 4); assert.equal(layout(b.sc).nMeas, 4);
  assert.deepEqual([a.sc.title, b.sc.title, a.sc.subtitle, a.tn, b.nm], ['Werk', 'Werk – Zweiter', 'Erster', 'Erster', 'Werk – Zweiter']); assert.deepEqual([b.sc.fifths, b.sc.tempo, b.sc.tempoText, b.sc.no0, b.sc.verses], [2, 120, undefined, 4, undefined]);
  assert.equal(b.sc.parts[0].staves[0].clef, 'G8'); assert.equal(a.sc.parts[0].staves[0].v2, undefined); assert.equal(b.sc.parts[0].staves[0].v2.length, 10); assert.deepEqual(b.sc.meas, { 1: { reh: 'B' }, 2: { time: [4, 4] } });
  const A = a.sc.parts[0].staves[0].ev, B = b.sc.parts[0].staves[0].ev; assert.ok(!A[15].tie && !A[14].slS && !A[13].hp && !B[1].slE && !B[2].hpE); assert.deepEqual([...A, ...B].map((e) => e.n[0].m), ev.map((e) => e.n[0].m)); assert.ok(ev[15].tie); // the piece itself stays
  const s = b.sc.scan; assert.deepEqual(b.pages, [1, 2]); assert.deepEqual(s.bars.map((x) => x[0]), [0, 0, 1, 1]); assert.deepEqual(s.from, [0, 2]); assert.deepEqual([s.doubt, s.nums, s.alt, s.heads], [[[0, 1, 3]], [[2, 9, 1]], { '0:1': 1 }, [[0, 0, 5, 60, 1]]]); assert.deepEqual(s.ok, ['short:0:0:2', 'text:0:0:1:4']); assert.deepEqual(s.auto, [{ gi: 0, m: 1, ei: 5 }]); assert.notEqual(s.id, a.sc.scan.id);
}
{ // a note across the bar line is divided, grace notes go with their note, the pickup stays with the first part
  const sc = { ...head, pickup: 48, parts: [S('A', 'G', [q(60), ...bar(60).slice(0, 3), q(64, { d: 'h' }), q(65), q(66), { ...q(70), gr: true }, q(67), ...bar(62)])] }, L = layout(sc); assert.equal(L.nMeas, 4);
  const a = cutPiece(sc, 0, 2).sc, b = cutPiece(sc, 2, 4).sc; assert.equal(a.pickup, 48); assert.equal(b.pickup, undefined); assert.equal(b.no0, 1); assert.equal(layout(a).nMeas, 2); assert.equal(layout(b).nMeas, 2); assert.equal(b.parts[0].staves[0].ev[0].n[0].m, 64); assert.equal(b.parts[0].staves[0].ev.filter((e) => e.gr).length, 1);
  const c = cutPiece(sc, 3, 4).sc; assert.ok(c.parts[0].staves[0].ev.length >= 4);
}
{ // never inside a repeat, its endings or a jump
  const no = (meas, n = 12) => [...shutBars({ meas }, n)].sort((a, b) => a - b); assert.deepEqual(no({ 2: { bar: 'repS' }, 5: { bar: 'repE' } }), [3, 4, 5]); assert.deepEqual(no({ 3: { bar: 'repE' } }), [1, 2, 3]); assert.deepEqual(no({ 3: { head: 'B' }, 5: { bar: 'repE' } }), [4, 5]);
  assert.deepEqual(no({ 2: { bar: 'repS' }, 4: { bar: 'repSE' }, 6: { bar: 'repE' } }), [3, 4, 6]); assert.deepEqual(no({ 1: { bar: 'repS' }, 3: { volta: '1', bar: 'repE' }, 4: { volta: '2' } }), [2, 3, 4]); assert.deepEqual(no({ 4: { nav: 'segno' }, 7: { nav: 'dscoda' }, 9: { nav: 'coda' } }), [5, 6, 7, 8, 9]); assert.deepEqual(no({ 5: { head: 'Trio' }, 8: { nav: 'dcfine' } }), [6, 7, 8]);
}
{ // about the same size, where a section begins
  const sc = { ...head, parts: [S('A', 'G', bars(60, () => bar(60)))], meas: { 19: { bar: 'double' }, 20: { reh: 'B' }, 41: { reh: 'C' } } }; assert.deepEqual(evenCuts(sc, 3), [0, 20, 41]); assert.equal(headCuts(sc), null); assert.equal(weight(sc), 240); assert.ok(!tooBig(sc));
  sc.meas = { 0: { bar: 'repS' }, 59: { bar: 'repE' } }; assert.deepEqual(evenCuts(sc, 3), [0]); sc.meas = { 30: { head: 'Gloria' } }; assert.deepEqual(headCuts(sc), [{ m: 0, n: 'Werk' }, { m: 30, n: 'Gloria' }]);
  const big = { ...head, parts: [S('A', 'G', bars(1500, () => bar(60)))], meas: { 100: { head: 'Gloria' } } }; assert.ok(tooBig(big)); const H = headCuts(big); assert.equal(H[1].n, 'Gloria (1)'); assert.equal(H.length, 4);
}
{ // a stack in the files: in order, whatever stands in front; out of it a part has its own name again
  const rs = [3, 1, 2].map((t) => ({ id: 'r' + t, name: t === 1 ? 'Werk' : 'Werk – ' + t, nm: 'Werk – ' + t, tn: 'T' + t, teil: t, added: 5, ...(t === 1 ? {} : { mp: 'r1' }) })), pdf = { id: 'p', name: 'Werk', mp: 'r1', added: 1 }, M = mappen([...rs, pdf]);
  assert.equal(M.list.length, 1); assert.deepEqual(M.of('r3').map((r) => r.id), ['r1', 'r2', 'r3', 'p']); assert.deepEqual(stackOf(rs[0], M).map((r) => r.id), ['r1', 'r2', 'r3']); assert.deepEqual(stackOf(pdf, M), []);
  apart(rs[1], M); assert.equal(rs[1].name, 'Werk – 1'); assert.equal(rs[1].teil, undefined); const M2 = mappen([...rs, pdf]); assert.equal(M2.list.length, 2); assert.equal(M2.of('r3')[0].name, 'Werk'); assert.equal(stackOf(rs[0], M2).length, 2);
}
{ // pieces that are there already become a stack; another one in front takes the name of the whole
  const a = { id: 'a', name: 'Kyrie', added: 1 }, b = { id: 'b', name: 'Gloria', added: 2 }, p = { id: 'p', name: 'Gloria PDF', mp: 'b', added: 3 }, L = [a, b, p], C = stack([b, a], 'Messe', mappen(L)); assert.equal(C.length, 2);
  let M = mappen(L); assert.equal(M.list.length, 1); assert.deepEqual(stackOf(a, M).map((r) => [r.id, r.teil, r.tn, r.name]), [['b', 1, 'Gloria', 'Messe'], ['a', 2, 'Kyrie', 'Kyrie']]);
  toFront(a, M); M = mappen(L); assert.deepEqual([a.name, b.name], ['Messe', 'Gloria']); assert.deepEqual(stackOf(a, M).map((r) => r.id), ['b', 'a']);
}
console.log('teilen ok');
