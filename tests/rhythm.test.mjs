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
// tapped on a touch screen: every key only ~90 ms, quarters stay quarters (no 16th + rests)
check('tapped quarters', [0, 1, 2, 3, 4].map((k) => ({ m: 60 + k, on: k * 0.5 + rnd() * 0.04, off: k * 0.5 + 0.09 })), '60@0-48 61@48-96 62@96-144 63@144-192 64@192-240');
// tapped: quarter, half rest, quarter, quarter / tapped half note
check('tapped with rest', [{ m: 60, on: 0, off: 0.1 }, { m: 62, on: 1.5, off: 1.6 }, { m: 64, on: 2.0, off: 2.1 }, { m: 65, on: 2.5, off: 2.6 }], '60@0-48 62@144-192 64@192-240 65@240-288');
check('tapped half', [{ m: 60, on: 0, off: 0.1 }, { m: 62, on: 0.5, off: 0.6 }, { m: 64, on: 1.5, off: 1.6 }, { m: 65, on: 2.0, off: 2.1 }], '60@0-48 62@48-144 64@144-192 65@192-240');
// two hands: bass half notes held under melody quarters
{
  const ns = [{ m: 48, on: 0, off: 0.95 }, { m: 72, on: 0, off: 0.45 }, { m: 74, on: 0.5, off: 0.95 }, { m: 43, on: 1.0, off: 1.95 }, { m: 76, on: 1.0, off: 1.45 }, { m: 77, on: 1.5, off: 1.95 }];
  const r = quantiseTake(ns, { beatSec, beatDiv, grid: 12, hands: true });
  const got = r.map((n) => `${n.m}h${n.h}@${n.a}-${n.b}`).join(' ');
  const want = '48h1@0-96 72h0@0-48 74h0@48-96 43h1@96-192 76h0@96-144 77h0@144-192';
  if (got !== want) { fail++; console.log('FAIL hands\n  got ', got, '\n  want', want); } else console.log('ok   hands');
}
// hands: melody dips below middle C, stays in the right hand
{
  const ns = [64, 62, 60, 59, 57, 59, 60].map((m, k) => ({ m, on: k * 0.5, off: k * 0.5 + 0.45 })).concat([{ m: 45, on: 0, off: 1.9 }, { m: 41, on: 2, off: 3.4 }]);
  const r = quantiseTake(ns, { beatSec, beatDiv, grid: 12, hands: true });
  const lh = r.filter((n) => n.h === 1).map((n) => n.m).join(',');
  if (lh !== '45,41') { fail++; console.log('FAIL hands melody low: LH =', lh); } else console.log('ok   hands melody low');
}
// triplets: three even attacks in a beat, next to ordinary eighths
check('triplet', [[60, 0, 1 / 3], [62, 1 / 3, 1 / 3], [64, 2 / 3, 1 / 3], [65, 1, 0.5], [67, 1.5, 0.5], [69, 2, 1]].map(([m, a, l]) => ({ m, on: a * 0.5 + rnd() * 0.02, off: (a + l) * 0.5 - 0.03 })), '60@0-16 62@16-32 64@32-48 65@48-72 67@72-96 69@96-144');
check('quarter triplet', [[60, 0, 2 / 3], [62, 2 / 3, 2 / 3], [64, 4 / 3, 2 / 3], [65, 2, 1]].map(([m, a, l]) => ({ m, on: a * 0.5, off: (a + l) * 0.5 - 0.03 })), '60@0-32 62@32-64 64@64-96 65@96-144');
// a held note under a moving melody in one hand goes to the second voice
{
  const ns = [{ m: 60, on: 0, off: 1.9 }, ...[67, 69, 71, 72].map((m, k) => ({ m, on: k * 0.5, off: k * 0.5 + 0.44 }))];
  const got = quantiseTake(ns, { beatSec, beatDiv, grid: 12, voices: true }).map((n) => `${n.m}${n.v ? 'v2' : ''}@${n.a}-${n.b}`).sort().join(' ');
  const want = '60v2@0-192 67@0-48 69@48-96 71@96-144 72@144-192';
  if (got !== want) { fail++; console.log('FAIL held voice\n  got ', got, '\n  want', want); } else console.log('ok   held voice');
}
process.exit(fail ? 1 : 0);
