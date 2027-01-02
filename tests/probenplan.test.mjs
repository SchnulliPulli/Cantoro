// Rehearsal plans (js/probenplan.js): times, text and what was typed
import assert from 'node:assert/strict';
import { range, clock, minutes, text, tidy } from '../js/probenplan.js';
const s = { name: 'Probe', d: '2026-10-27', at: '19:30', ort: 'Saal', items: [{ brk: 'Einsingen', min: 10 }, { id: 'a', name: 'Ave', a: 12, b: 30, min: 25, note: 'nur Männer' }, { brk: 'Pause', min: 10 }, { id: 'b', name: 'Kyrie', pg: 3 }, { id: 'c', name: 'Gloria', a: 5 }] };
assert.deepEqual(clock(s), { at: ['19:30', '19:40', '20:05', '20:15', ''], end: '' }); assert.equal(minutes(s), 45); s.items[3].min = 20; s.items[4].min = 205; assert.deepEqual(clock(s).at.slice(4), ['20:35']); assert.equal(clock(s).end, '0:00'); assert.deepEqual(clock({ items: [{ min: 5 }] }), { at: [''], end: '' });
assert.deepEqual([{ a: 12, b: 30 }, { a: 4, b: 4 }, { a: 5 }, { pg: 3 }, {}].map(range), ['Takt 12–30', 'Takt 4', 'ab Takt 5', 'Seite 3', '']);
const t = text(s, (x) => x.name); assert.match(t, /^Probe\nDi\., 27\. Oktober, 19:30 Uhr, Saal\n\n19:30 {2}Einsingen\n19:40 {2}Ave, Takt 12–30 – nur Männer\n/); assert.match(t, /\n0:00 {2}Ende$/); assert.match(text({ name: 'X', items: [{ id: 'a', name: 'Ave', min: 5 }] }, (x) => x.name), /^X\n\n• Ave \(5 Min\.\)$/);
assert.deepEqual(tidy({ a: '30', b: '12', pg: '', min: '7,4' }), { a: 12, b: 30, pg: 0, min: 7 }); assert.deepEqual(tidy({ a: '', b: '9', pg: '-2', min: 'x' }), { a: 9, b: 9, pg: 0, min: 0 });
console.log('probenplan: ok');
