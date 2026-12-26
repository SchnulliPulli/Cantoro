// The bar of the reading: goes on evenly, whatever steps the reading reports. Steps as measured on real sheets.
import { fortschritt } from '../js/fortschritt.js';
const N = [[0, 0], [0.29, 0.05], [0.31, 0.16], [0.44, 0.26], [0.54, 0.37], [0.6, 0.47], [0.67, 0.58], [0.75, 0.69], [0.79, 0.79], [0.94, 0.94], [0.95, 0.97], [1, 1]];
const T = [[0, 0.05], [0.66, 0.23], [0.81, 0.54], [0.85, 0.62], [0.87, 0.78], [0.88, 0.9], [1, 1]];
let bad = 0;
function run(name, { n, calm, a, b, before = 0, know, pause = 0 }, lim) {
  const ev = []; let tA = 0, tB = 0, wall = 0;
  for (let i = 0; i < n; i++) {
    const ta = a(i), tb = b(i), s = calm ? wall : tA; for (const [t, p] of N) ev.push([s + t * ta, i, 0, p]); const e = s + ta, s2 = calm ? e : Math.max(e, tB); for (const [t, p] of T) ev.push([s2 + t * tb, i, 1, p]);
    tA = calm ? 0 : Math.max(e, tB); tB = s2 + tb; wall = tB;
  }
  ev.sort((x, y) => x[0] - y[0]); let t = 0; const F = fortschritt({ n, calm, before, now: () => t, ...(know ? { know } : {}) }), X = []; let k = 0;
  if (pause) { F.hold(true); for (; t < pause; t += 200) F.tick(); const x = F.tick().x; if (x > 0.02 + before / (before + n)) { bad++; console.log('FEHLER', name, 'läuft beim Warten', x); } F.hold(false); for (const e of ev) e[0] += t; wall += t; }
  const t0 = t; for (; t <= wall + 200; t += 200) { while (k < ev.length && ev[k][0] <= t) { const e = ev[k++]; F.at(e[1], e[2], e[3]); } X.push(F.tick().x); }
  const L = X.length, b0 = before / (before + n), off = Math.max(...X.slice(0, -2).map((x, i) => Math.abs(x - (b0 + ((1 - b0) * i) / (L - 1))))), jump = Math.max(...X.slice(1, -2).map((x, i) => x - X[i])), back = X.some((x, i) => i && x < X[i - 1]);
  let still = 0, s = 0, base = X[0]; for (let i = 1; i < L - 2; i++) { if (X[i] - base < 0.003) s++; else { s = 0; base = X[i]; } still = Math.max(still, s); }
  const end = X[L - 3], ok = !back && X[L - 1] === 1 && off <= lim.off && jump <= lim.jump && still * 200 <= lim.still && end > (lim.end || 0.85); if (!ok) bad++;
  console.log(ok ? 'ok    ' : 'FEHLER', name, `Abweichung ${(off * 100).toFixed(0)} %, größter Sprung ${(jump * 100).toFixed(1)} %, Stillstand ${(still / 5).toFixed(1)} s, vor dem Ende ${(end * 100).toFixed(0)} %`);
  return F;
}
const mem = {}; const store = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
const c = (v) => () => v, dev = [[9000, 6000], [7500, 5500]];
run('eine Seite, übliches Tempo', { n: 1, calm: true, a: c(9000), b: c(6000), know: dev }, { off: 0.14, jump: 0.05, still: 1500 });
run('eine Seite, viel langsamer als erwartet', { n: 1, calm: true, a: c(40000), b: c(35000) }, { off: 0.45, jump: 0.04, still: 4000 });
run('eine Seite, viel schneller', { n: 1, calm: true, a: c(2500), b: c(1500) }, { off: 0.5, jump: 0.2, still: 1500, end: 0.5 });
run('14 Seiten, langsames Tablet', { n: 14, calm: true, a: (i) => 20000 + 5000 * (i % 3), b: (i) => 14000 + 3000 * (i % 2) }, { off: 0.1, jump: 0.02, still: 9000 });
const F = run('5 Seiten am PC, Text nebenher', { n: 5, a: (i) => (i ? 7000 : 9500), b: c(5500) }, { off: 0.12, jump: 0.03, still: 2000 });
run('weitergelesen: 7 von 14 fertig', { n: 7, before: 7, calm: true, a: c(8000), b: c(6000) }, { off: 0.12, jump: 0.03, still: 3000 });
run('erst warten, dann lesen', { n: 2, calm: true, a: c(8000), b: c(6000), pause: 20000 }, { off: 0.15, jump: 0.04, still: 2500 });
const slow = run('lernt', { n: 1, calm: true, a: c(40000), b: c(35000) }, { off: 0.45, jump: 0.04, still: 4000 }).learn(store);
run('beim nächsten Mal bekannt', { n: 1, calm: true, a: c(40000), b: c(35000), know: slow }, { off: 0.12, jump: 0.02, still: 2500 });
if (!mem['cantoro-scan-tempo']) { bad++; console.log('FEHLER nichts gemerkt'); }
console.log(bad ? bad + ' Fehler' : 'alles gut'); process.exit(bad ? 1 : 0);
