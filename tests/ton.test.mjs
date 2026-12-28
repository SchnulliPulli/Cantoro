// Audio editor: cutting (js/tonkern.js) and effects (js/tonfx.js).   node tests/ton.test.mjs
import assert from 'node:assert/strict';
import * as K from '../js/tonkern.js'; import * as X from '../js/tonfx.js';
const { SR } = K, src = (...ch) => ({ numberOfChannels: ch.length, length: ch[0].length, sampleRate: SR, getChannelData: (i) => ch[i] });
const sine = (f, sec, a = 0.5, ph = 0) => Float32Array.from({ length: Math.round(sec * SR) }, (_, i) => a * Math.sin(2 * Math.PI * f * i / SR + ph));
const rms = (c, a = 0, b = c.length) => { let s = 0; for (let i = a; i < b; i++) s += c[i] * c[i]; return Math.sqrt(s / (b - a)); };
/** strength of one frequency */
const at = (c, f, a = 0, b = c.length) => { let x = 0, y = 0; for (let i = a; i < b; i++) { const w = 2 * Math.PI * f * i / SR; x += c[i] * Math.cos(w); y += c[i] * Math.sin(w); } return 2 * Math.hypot(x, y) / (b - a); };
const ramp = Float32Array.from({ length: 1000 }, (_, i) => i / 1000), S = { a: src(ramp) }, of = (id) => S[id], T = () => ({ clips: [K.newClip('a', 0, 0, 1000)] }), show = (t) => t.clips.map((c) => [c.at, c.off, c.len]);
{ // cutting, closing the gap, keeping it, putting back
  const t = T(); K.cutOut(t, 200, 300); assert.deepEqual(show(t), [[0, 0, 200], [200, 300, 700]]);
  const u = T(); K.cutOut(u, 200, 300, false); assert.deepEqual(show(u), [[0, 0, 200], [300, 300, 700]]);
  const c = K.sliceOf(T(), 200, 300); assert.deepEqual(c.map((x) => [x.at, x.off, x.len]), [[0, 200, 100]]); K.insertAt(t, 200, c, 100); assert.equal(K.joined(t.clips).length, 1); assert.equal(K.joined(t.clips)[0].len, 1000);
  K.insertAt(u, 50, c, 100, false); assert.deepEqual(show(u), [[0, 0, 50], [50, 200, 100], [150, 150, 50], [300, 300, 700]]); assert.equal(K.trackEnd(u), 1000);
}
{ // a cut never touches the source; the sound of a range is what it was
  const t = T(); K.splitAt(t, 333); K.splitAt(t, 334); const [o] = K.rangeSound(t, 0, 1000, of); assert.deepEqual([...o], [...ramp]); assert.deepEqual(K.filled({ clips: [K.newClip('a', 500, 0, 100)] }, 0, 550), [500, 550]);
}
{ // moving over another clip, trimming back to the full sound
  const p = { tracks: [K.newTrack('1', [K.newClip('a', 0, 0, 400), K.newClip('a', 600, 0, 400)]), K.newTrack('2')] }, [A, B] = p.tracks; K.moveClip(p, A.clips[1].id, A.id, 300); assert.deepEqual(show(A), [[0, 0, 300], [300, 0, 400]]);
  K.moveClip(p, A.clips[1].id, B.id, -50); assert.deepEqual([show(A), show(B)], [[[0, 0, 300]], [[0, 0, 400]]]);
  const S2 = { clips: [K.newClip('a', 1000, 0, 2000)] }, id = S2.clips[0].id; K.trimClip(S2, id, 'l', 1500, 2000); assert.deepEqual(show(S2), [[1500, 500, 1500]]); K.trimClip(S2, id, 'l', 0, 2000); assert.deepEqual(show(S2), [[1000, 0, 2000]]); K.trimClip(S2, id, 'r', 99999, 2000); assert.equal(S2.clips[0].len, 2000);
}
{ // a hard cut in a wave gets ramps, a smooth one does not
  const w = sine(220, 1); S.w = src(w); const hard = { clips: [K.newClip('w', 0, 0, 10000), K.newClip('w', 10000, 20050, 10000)] }, P = K.pieces(hard, of); assert.ok(P[0].out > 0 && P[1].in > 0 && P[0].in === 0);
  const [o] = K.rangeSound(hard, 0, 20000, of); let j = 0; for (let i = 9990; i < 10010; i++) j = Math.max(j, Math.abs(o[i] - o[i - 1])); assert.ok(j < 0.05, 'Knacken ' + j);
  const t = { clips: [K.newClip('w', 0, 0, SR)] }; S.q = src(w.slice(10000, 20000)); K.replaceRange(t, 10000, 20000, 'q', 10000); assert.ok(K.pieces(t, of).every((c) => !c.in && !c.out)); assert.deepEqual([...K.rangeSound(t, 0, SR, of)[0]], [...w]);
}
{ // 16 bit there and back, picture, edges
  const w = sine(300, 0.5, 1.4), b = K.unpack(K.pack(src(w, w)))[1]; let d = 0; w.forEach((v, i) => { d = Math.max(d, Math.abs(v - b[i])); }); assert.ok(d < 5e-5);
  const P = K.peaksOf(src(w)); for (const [a, e] of [[0, 100], [0, 5000], [0, 22050]]) { const [lo, hi] = K.span(src(w), P, a, e); assert.ok(Math.abs(hi - 1.4) < 0.4 && lo <= 0); }
  const q = new Float32Array(SR * 2); q.set(sine(200, 0.5), SR); const [x, y] = K.soundEdges([q]); assert.ok(Math.abs(x - SR * 0.92) < 200 && Math.abs(y - SR * 1.58) < 200);
}
{ // levels
  const w = [sine(200, 1, 0.1)]; assert.ok(Math.abs(X.peak(X.normalize(w, { to: -1 })) - K.db(-1)) < 1e-3); const f = X.fade(w)[0]; assert.ok(rms(f, 0, 4000) < 0.01 && rms(f, 40000, 44000) > 0.06); assert.equal(X.reverse(w)[0][0], w[0][SR - 1]);
}
{ // hum and rumble go, the tone stays
  const m = sine(440, 1.5, 0.3).map((v, i) => v + 0.3 * Math.sin(2 * Math.PI * 50 * i / SR) + 0.2 * Math.sin(2 * Math.PI * 100 * i / SR)), [h] = X.hum([m]); const a = SR / 2 | 0; assert.ok(at(h, 50, a) < 0.03 && at(h, 100, a) < 0.03 && at(h, 440, a) > 0.27);
  const [r] = X.rumble([sine(20, 1, 0.5)]); assert.ok(rms(r, a) < 0.01);
}
{ // the same left and right disappears, the rest stays
  const v = sine(500, 1, 0.4), g = sine(900, 1, 0.3), [l] = X.center([v.map((x, i) => x + g[i]), v]); assert.ok(at(l, 500, 20000) < 0.02 && at(l, 900, 20000) > 0.15);
}
{ // noise: quieter pauses, the tone keeps its strength
  let z = 7; const rnd = () => { z = (z * 16807) % 2147483647; return z / 1073741823.5 - 1; }, n = SR * 3, x = Float32Array.from({ length: n }, (_, i) => 0.02 * rnd() + (i > SR && i < 2 * SR ? 0.3 * Math.sin(2 * Math.PI * 440 * i / SR) : 0)), [y] = X.denoise([x], { by: 20 });
  const q = 20 * Math.log10(rms(y, 5000, 38000) / rms(x, 5000, 38000)); assert.ok(q < -14, 'Rauschen ' + q); assert.ok(Math.abs(at(y, 440, 50000, 80000) / 0.3 - 1) < 0.05);
}
for (const ratio of [0.7, 1.35]) { // tempo: new length, same pitch and strength, left and right stay together
  const L = sine(330, 2, 0.4), R = sine(330, 2, 0.2), [a, b] = X.stretch([L, R], { ratio }), n = a.length; assert.equal(n, Math.round(L.length * ratio)); const p = n >> 2, q = n - p; assert.ok(Math.abs(at(a, 330, p, q) - 0.4) < 0.04, 'Stärke ' + at(a, 330, p, q)); assert.ok(Math.abs(rms(b, p, q) / rms(a, p, q) - 0.5) < 0.01);
}
for (const by of [-5, 4]) { // pitch: same length, new tone
  const f = 440 * 2 ** (by / 12), [a] = X.pitch([sine(440, 1.5, 0.4)], { by }); assert.equal(a.length, 66150); assert.ok(at(a, f, 15000, 50000) > 0.35, by + ': ' + at(a, f, 15000, 50000)); assert.ok(at(a, 440, 15000, 50000) < 0.03);
}
{ const x = sine(1000, 1, 0.5), [y] = X.resample([x], 48000 / SR); assert.equal(y.length, Math.round(SR * SR / 48000)); assert.ok(Math.abs(at(y, 1000 * 48000 / SR, 4000, 36000) - 0.5) < 0.01); }
// ---------- volume curves, fades, marks ----------
{ const t = { clips: [K.newClip('a', 0, 0, 1000)], env: [[100, 0], [500, -10], [900, 0]] }; assert.equal(K.envAt(t.env, 300), -5); assert.equal(K.envAt(t.env, 0), 0); K.cutOut(t, 200, 400); assert.ok(Math.abs(K.envAt(t.env, 300) + 10) < 1e-9 && Math.abs(K.envAt(t.env, 199) + 2.5) < 0.05 && K.envAt(t.env, 700) === 0); assert.ok(t.env.every((p, i, l) => !i || p[0] >= l[i - 1][0]));
  const u = { clips: [K.newClip('a', 0, 0, 1000)], env: [[0, 0], [1000, -20]] }; S.r5 = src(ramp.slice(0, 200)); K.replaceRange(u, 400, 600, 'r5', 200); assert.deepEqual(u.env, [[0, 0], [1000, -20]]); K.replaceRange(u, 400, 600, 'r5', 100); assert.deepEqual(u.env[1], [900, -20]); }
{ S.o = src(new Float32Array(1000).fill(1)); const c = { ...K.newClip('o', 0, 0, 1000), fi: 400, fo: 200 }, t = { clips: [c] }, [o] = K.rangeSound(t, 0, 1000, of); assert.ok(Math.abs(o[200] - 0.5) < 0.01 && o[500] === 1 && Math.abs(o[900] - 0.5) < 0.01); K.splitAt(t, 500); assert.ok(t.clips[0].fi === 400 && !t.clips[0].fo && !t.clips[1].fi && t.clips[1].fo === 200); const [q] = K.rangeSound(t, 0, 1000, of); assert.deepEqual([...q], [...o]); assert.deepEqual(K.fades({ len: 300, fi: 400, fo: 200 }), { fi: 200, fo: 100 }); }
{ S.o = src(new Float32Array(9000).fill(1)); const l = K.newClip('o', 0, 0, 4000), r = K.newClip('o', 4000, 4000, 4000); const x = K.crossfade(l, r, of, 1000); assert.equal(x.b - x.a, 1000); assert.ok(x.ch[0].every((v) => v >= 0.99 && v < 1.42)); assert.equal(K.crossfade(l, { ...r, off: 0 }, of, 400), null); }
{ const y = new Float32Array(SR * 10), w = sine(300, 10, 0.4); y.set(w.subarray(0, SR * 3)); y.set(w.subarray(SR * 5.5, SR * 10), SR * 5.5); const P = K.pauses([y]); assert.equal(P.length, 1); assert.ok(Math.abs(P[0][0] / SR - 3) < 0.11 && Math.abs(P[0][1] / SR - 5.5) < 0.11); assert.deepEqual(K.parts([{ x: SR * 4, name: 'B' }], SR * 10).map((p) => [p.name, p.a, p.b]), [['Anfang', 0, SR * 4], ['B', SR * 4, SR * 10]]); assert.deepEqual(K.shiftMarks([{ x: 5 }, { x: 15 }, { x: 30 }], 10, 20, -10).map((m) => m.x), [5, 20]); }
// ---------- dynamics, colour ----------
{ const w = sine(997, 3, 0.1); assert.ok(Math.abs(X.lufs([w, w]) + 20) < 0.2, 'LUFS ' + X.lufs([w, w])); const l = X.loud([w, w], { to: -14 }); assert.ok(Math.abs(X.lufs(l) + 14) < 0.3); }
{ const w = sine(200, 1, 0.8), [o] = X.limit([w], { push: 6, to: -3 }), top = Math.max(...o.map(Math.abs)); assert.ok(top <= 0.709 && top > 0.68, 'Grenze ' + top); }
{ const w = Float32Array.from([...sine(300, 1, 0.8), ...sine(300, 1, 0.05)]), [o] = X.compress([w], { from: -24, ratio: 4, up: 6 }); assert.ok(rms(o, 20000, 40000) / rms(o, 60000, 80000) < 9 && rms(o, 60000, 80000) > 0.06); const [g] = X.gate([w], { from: -20, by: 30 }); assert.ok(rms(g, 20000, 40000) > 0.5 && rms(g, 65000, 80000) < 0.003); }
{ const w = Float32Array.from([...sine(300, 8, 0.5), ...sine(300, 8, 0.08)]), [o] = X.level([w], { by: 100 }); assert.ok(rms(o, SR * 4, SR * 7) / rms(o, SR * 13, SR * 15) < 1.5); }
{ const a = sine(300, 1, 0.3), s = sine(8000, 1, 0.3), w = a.map((v, i) => v + (i > 20000 && i < 30000 ? s[i] : 0)), [o] = X.deess([w], { by: 12 }); assert.ok(at(o, 8000, 23000, 29000) < 0.17 && Math.abs(at(o, 300, 0, 15000) - 0.3) < 0.02); }
{ const w = sine(440, 1, 0.3), d = w.slice(); d[10000] += 0.6; d[10001] -= 0.5; d[30000] -= 0.7; const [o] = X.declick([d]); let e = 0; o.forEach((v, i) => { e = Math.max(e, Math.abs(v - w[i])); }); assert.ok(e < 0.06, 'Knackser ' + e); const [q] = X.declick([w]); assert.ok(q.every((v, i) => Math.abs(v - w[i]) < 0.02)); }
{ const w = sine(300, 1, 0.5), z = sine(5000, 1, 0.5), m = w.map((v, i) => v + z[i]); const [t] = X.band([m], { lo: 1000, hi: 20000 }); assert.ok(at(t, 300, 9000, 40000) < 0.02 && at(t, 5000, 9000, 40000) > 0.47); assert.equal(X.width([w], { by: 150 }).length, 2); assert.equal(X.chorus([w]).length, 2); assert.ok(Math.max(...X.drive([w], { by: 50 })[0]) < 0.8); }
// ---------- the voice: pitch, tones of the key, second voice, tempo ----------
{ const V = (list) => { const o = []; let ph = 0; for (const [m, sec] of list) { const n = Math.round(sec * SR); for (let i = 0; i < n; i++) { const f = 440 * 2 ** ((m + 0.25 * Math.sin((2 * Math.PI * 5.5 * i) / SR) - 69) / 12); ph += (2 * Math.PI * f) / SR; let v = 0; for (let k = 1; k < 9; k++) v += Math.sin(k * ph) / k; o.push(v * 0.2 * Math.min(1, i / 900, (n - i) / 900)); } } return Float32Array.from(o); };
  const w = V([[60.35, 0.8], [63.7, 0.8], [66.7, 0.8]]), P = X.FX.pitches([w])[0], mid = (Q, s) => { const l = [...Q.slice(s * 100 - 20, s * 100 + 20)].filter((v) => v === v); return l.reduce((a, v) => a + v, 0) / l.length; };
  for (const [s, m] of [[0.4, 60.35], [1.2, 63.7], [2, 66.7]]) assert.ok(Math.abs(mid(P, s) - m) < 0.08, `gehört ${mid(P, s)} statt ${m}`);
  const [o] = X.tune([w], { root: 0, scale: 'dur', by: 1 }), Q = X.FX.pitches([o])[0]; for (const [s, m] of [[0.4, 60], [1.2, 64], [2, 67]]) assert.ok(Math.abs(mid(Q, s) - m) < 0.12, `gerichtet ${mid(Q, s)} statt ${m}`); assert.ok(Math.abs(rms(o, 10000, 30000) / rms(w, 10000, 30000) - 1) < 0.2); let j = 0, jw = 0; for (let i = 5000; i < 30000; i++) { j = Math.max(j, Math.abs(o[i] - o[i - 1])); jw = Math.max(jw, Math.abs(w[i] - w[i - 1])); } assert.ok(j < jw * 1.7, 'Knacken');
  const [t] = X.tune([w], { root: 0, scale: 'dur', step: 2 }), R = X.FX.pitches([t])[0]; for (const [s, m] of [[0.4, 64], [1.2, 67], [2, 71]]) assert.ok(Math.abs(mid(R, s) - m) < 0.15, `zweite Stimme ${mid(R, s)} statt ${m}`); assert.throws(() => X.tune([new Float32Array(SR)]), /keine einzelne Stimme/); }
{ const o = new Float32Array(SR * 20), step = (60 / 96) * SR; for (let k = 0; k * step < o.length - 3000; k++) for (let i = 0; i < 3000; i++) o[Math.round(k * step + 9000) % o.length + i < o.length ? Math.round(k * step + 9000) + i : 0] += Math.sin(i * (k % 4 ? 0.05 : 0.03)) * Math.exp(-i / 700) * 0.6; const b = X.beat([o]); assert.ok(Math.abs(b.bpm - 96) < 0.3, 'Tempo ' + b.bpm); const d = ((b.at - 9000) % step + step) % step; assert.ok(Math.min(d, step - d) < 1300, 'Schlag ' + d); }
console.log('ok: Audio-Editor');
