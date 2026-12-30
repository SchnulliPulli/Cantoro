// What is put right or confirmed in the check after a scan is kept as a pair: the piece of the sheet and the notes that
// really stand there. The recognition can be trained further with it (training/paare.py). Nothing leaves the device by itself.
import { layout, evLen, spell, VKEY, normKey, partKeyShift, fromMusicXML, toMusicXML } from './editor.js';
import { framed } from './ausschnitt.js';
import { putLern, dropLern, allLern, getScan, putScan } from './scanstore.js';

// all voices of one bar of one staff; n = [pitch, step on the staff (C4 = 28)], x = place of the sign on the page
const dia = (n, f) => { const q = spell(n.m, f, n.p); return q.oct * 7 + 'CDEFGAB'.indexOf(q.step); };
export function barOf(sc, L, gi, m) {
  const st = L.staves[gi]; if (!st || m >= L.nMeas) return null; const f = normKey((L.mKey[m] || 0) + partKeyShift(sc, st.pi));
  return VKEY.map((k, v) => ((L.pv[v] || [])[gi] || []).filter((q) => q.first && L.measAt(q.t + 0.01) === m).map(({ e }) => ({
    d: e.d, ...(e.dots ? { dots: e.dots } : {}), ...(e.tup ? { tup: e.tup } : {}), ...(e.gr ? { gr: 1 } : {}), ...(e.rest ? { rest: 1 } : { n: e.n.map((n) => [n.m, dia(n, f)]) }), ...(e.tie ? { tie: 1 } : {}), ...(e.sx != null ? { x: Math.round(e.sx) } : {}),
  }))).filter((l, v) => !v || l.some((e) => !e.rest));
}
const bare = (l) => (l || []).map((v) => v.map(({ x, ...e }) => e)), same = (a, b) => JSON.stringify(bare(a)) === JSON.stringify(bare(b));
function clefAt(st, t0) { let clef = st.clef, t = 0; for (const e of st.ev || []) { if (e.clef && t <= t0 + 0.5) clef = e.clef; t += evLen(e); if (t > t0 + 0.5) break; } return clef; }

// the bars that differ between two states of the piece
export function changedBars(a, b) {
  const A = layout(a), B = layout(b), out = []; if (A.nMeas !== B.nMeas || A.staves.length !== B.staves.length) return out;
  for (let gi = 0; gi < B.staves.length; gi++) for (let m = 0; m < B.nMeas; m++) if (!same(barOf(a, A, gi, m), barOf(b, B, gi, m))) out.push({ gi, m });
  return out;
}
// which bar of the first reading a bar of today is; -1: put in later. Bars that were put in or taken out shift the ones behind them
function oldBars(a, A, b, B) {
  if (A.nMeas === B.nMeas) return [...Array(B.nMeas).keys()];
  const sig = (sc, L) => [...Array(L.nMeas).keys()].map((m) => JSON.stringify(L.staves.map((_, gi) => bare(barOf(sc, L, gi, m))))), x = sig(a, A), y = sig(b, B), n = x.length, k = y.length, T = Array.from({ length: n + 1 }, () => new Uint16Array(k + 1)), out = Array(k).fill(-1);
  for (let i = n - 1; i >= 0; i--) for (let j = k - 1; j >= 0; j--) T[i][j] = x[i] === y[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
  const gap = (i0, i1, j0, j1) => { if (i1 - i0 === j1 - j0) for (let q = 0; q < j1 - j0; q++) out[j0 + q] = i0 + q; }; let i = 0, j = 0, pi = 0, pj = 0;
  while (i < n && j < k) if (x[i] === y[j]) { gap(pi, i, pj, j); out[j++] = i++; pi = i; pj = j; } else if (T[i + 1][j] >= T[i][j + 1]) i++; else j++;
  gap(pi, n, pj, k); return out;
}
/** bars that are different from what was read and not collected yet, wherever they were changed: { list: [{ gi, m, k, sig }], of: number of all bars } */
export async function laterBars(sc) {
  await line; const S = sc.scan, r = S && S.id && !S.lines && (await getScan(S.id)); if (!r || !r.first) return null; const first = JSON.parse(r.first); if (!first.scan || !first.scan.bars) return null;
  const A = layout(first), B = layout(sc), list = []; if (A.staves.length !== B.staves.length || A.nMeas !== first.scan.bars.length) return { list, of: 0 };
  let c = null, C = null; try { c = fromMusicXML(toMusicXML(first)); C = layout(c); if (C.nMeas !== A.nMeas || C.staves.length !== A.staves.length) C = null; } catch (e) { /* only compared with the reading itself */ } // a piece from the files has been through a file
  const at = oldBars(first, A, sc, B), kept = new Map((await allLern()).map((q) => [q.id, q])), no = r.no || {};
  for (let m = 0; m < B.nMeas; m++) for (let gi = 0; gi < B.staves.length; gi++) {
    const k = at[m]; if (k < 0) continue; const ev = barOf(sc, B, gi, m); if (same(ev, barOf(first, A, gi, k)) || (C && same(ev, barOf(c, C, gi, k)))) continue;
    const q = kept.get(`${S.id}:${gi}:${k}`), sig = JSON.stringify(bare(ev)); if ((q && same(q.ev, ev)) || no[gi + ':' + k] === sig) continue; list.push({ gi, m, k, sig, bar: first.scan.bars[k] });
  }
  return { list, of: B.nMeas * B.staves.length };
}
/** changes that were no reading errors are not offered again */
export async function notRead(id, list) { const r = await getScan(id); if (r) await putScan({ ...r, no: { ...(r.no || {}), ...Object.fromEntries(list.map((q) => [q.gi + ':' + q.k, q.sig])) } }); }
let line = Promise.resolve();
// list: [{ gi, m }]; how: 'fix' put right, 'ok' confirmed, 'back' undone: only takes away what is as it was read. by: 'ki' a language model
// read it and the user compared it with the sheet (js/kiui.js), so that training can leave it out. bitmap(im, x, y, w, h) gives a piece of a page
export function keepBars(sc, imgs, list, how, bitmap, by = null) {
  if (sc.scan && sc.scan.whole) by = by || sc.scan.whole; // the whole sheet was read by a language model
  const S = sc.scan; if (!S || !S.id || !S.bars || S.lines || !imgs || !list.length) return line;
  const now = JSON.parse(JSON.stringify(sc));
  return (line = line.then(async () => {
    const L = layout(now), late = list.every((q) => q.k != null); if (!late && L.nMeas !== S.bars.length) return; // bars were put in or taken out: the places do not fit any more
    const r = await getScan(S.id), first = r ? JSON.parse(r.first) : null, F = first && layout(first), out = [], gone = [], had = how === 'ok' ? new Map((await allLern()).map((q) => [q.id, q])) : null;
    for (const { gi, m, k = m, bar = S.bars[m] } of list) {
      const b = framed(bar, gi), st = b && b.slice(3).find((q) => q[0] === gi), im = b && imgs[b[0]]; if (!st || !im) continue;
      const id = `${S.id}:${gi}:${k}`, ev = barOf(now, L, gi, m), old = F && (late || F.nMeas === L.nMeas) ? barOf(first, F, gi, k) : null;
      if (how !== 'ok' && old && same(old, ev)) { gone.push(id); continue; } if (how === 'back') continue; // taken back
      const was = had && had.get(id), ki = by || (was && was.by && same(was.ev, ev) ? was.by : null);
      const h = st[2] - st[1], x0 = Math.max(0, Math.round(b[1] - h)), x1 = Math.min(im.w, Math.round(b[2] + h)), y0 = Math.max(0, Math.round(st[1] - h * 1.6)), y1 = Math.min(im.h, Math.round(st[2] + h * 1.6)), w = x1 - x0, hh = y1 - y0; if (w < 20 || hh < 20) continue;
      const c = document.createElement('canvas'); c.width = w; c.height = hh; const p = await bitmap(im, x0, y0, w, hh); c.getContext('2d').drawImage(p, 0, 0); if (p.close) p.close();
      const blob = await new Promise((ok) => c.toBlob(ok, 'image/png')); c.width = c.height = 0; if (!blob) continue;
      const rel = (l) => l && l.map((v) => v.map((e) => (e.x != null ? { ...e, x: e.x - x0 } : e))), [beats, beatType] = L.mTime[m];
      out.push({ id, at: Date.now(), how, ...(ki ? { by: ki } : {}), ...((S.hand || []).includes(b[0]) ? { hand: 1 } : {}), w, h: hh, bar: [Math.round(b[1]) - x0, Math.round(b[2]) - x0], staff: [st[1] - y0, st[2] - y0], clef: clefAt(L.staves[gi].s, L.mStart[m]), fifths: normKey((L.mKey[m] || 0) + partKeyShift(now, L.staves[gi].pi)), beats, beatType, len: L.mLen[m], ev: rel(ev), old: rel(old), blob });
    }
    if (out.length) await putLern(out); if (gone.length) await dropLern(gone);
  }).catch((e) => console.warn('Trainingspaare:', e)));
}
// everything as one file for the training package
export async function lernZip(zip) {
  await line; const l = await allLern(), files = [], list = [];
  for (const { blob, ...r } of l) { const name = `bilder/${r.id.replace(/[^\w-]+/g, '_')}.png`; files.push({ name, data: new Uint8Array(await blob.arrayBuffer()) }); list.push({ ...r, bild: name }); }
  files.unshift({ name: 'paare.json', data: new TextEncoder().encode(JSON.stringify({ format: 'cantoro-paare', v: 1, paare: list })) });
  return { n: list.length, blob: zip(files) };
}
