import { quantiseTake } from '../js/rhythm.js';
const beatSec = 0.5, beatDiv = 48;
let fail = 0;
const fmt = (r) => r.map((n) => `${n.m}@${n.a}-${n.b}`).join(' ');
const check = (name, notes, want, opts = {}) => {
  const r = quantiseTake(notes, { beatSec, beatDiv, grid: 12, ...opts });
  const got = fmt(r);
  if (got !== want) { fail++; console.log('FAIL', name, '\n  got ', got, '\n  want', want); } else console.log('ok  ', name);
};
const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647 - 0.5); })();
// quarters, released early (detached), with timing jitter ±40 ms and 80 ms touch latency
check('detached quarters + latency', [0, 1, 2, 3].map((k) => ({ m: 60 + k, on: k * 0.5 + 0.08 + rnd() * 0.08, off: k * 0.5 + 0.08 + 0.22 }) ), '60@0-48 61@48-96 62@96-144 63@144-192');
// quarter, quarter rest, quarter
check('quarter rest kept', [{ m: 60, on: 0.01, off: 0.42 }, { m: 62, on: 1.0, off: 1.45 }], '60@0-48 62@96-144');
// eighths
check('eighths', [0, 1, 2, 3].map((k) => ({ m: 60 + k, on: k * 0.25 + rnd() * 0.04, off: k * 0.25 + 0.2 })), '60@0-24 61@24-48 62@48-72 63@72-96');
// chord rolled by 50 ms stays one chord
check('rolled chord', [{ m: 60, on: 0.0, off: 0.9 }, { m: 64, on: 0.03, off: 0.9 }, { m: 67, on: 0.055, off: 0.9 }, { m: 72, on: 1.0, off: 1.9 }], '60@0-96 64@0-96 67@0-96 72@96-192');
// brushed neighbour key (20 ms) dropped
check('ghost brush', [{ m: 60, on: 0, off: 0.45 }, { m: 61, on: 0.01, off: 0.03 }, { m: 62, on: 0.5, off: 0.95 }], '60@0-48 62@48-96');
// dotted quarter + eighth
check('dotted', [{ m: 60, on: 0.0, off: 0.7 }, { m: 62, on: 0.76, off: 0.98 }, { m: 64, on: 1.0, off: 1.45 }], '60@0-72 62@72-96 64@96-144');
// sixteenths when really played
check('16ths', [0, 1, 2, 3].map((k) => ({ m: 60 + k, on: k * 0.125, off: k * 0.125 + 0.1 })), '60@0-12 61@12-24 62@24-36 63@36-48');
process.exit(fail ? 1 : 0);
