// What is put right or confirmed in the check after a scan is kept as a pair: the piece of the sheet and the notes that
// really stand there. The recognition can be trained further with it (training/paare.py). Nothing leaves the device by itself.
import { layout, evLen, spell, VKEY, normKey, partKeyShift } from './editor.js';
import { putLern, dropLern, allLern, getScan } from './scanstore.js';

// all voices of one bar of one staff; n = [pitch, step on the staff (C4 = 28)], x = place of the sign on the page
const dia = (n, f) => { const q = spell(n.m, f, n.p); return q.oct * 7 + 'CDEFGAB'.indexOf(q.step); };
export function barOf(sc, L, gi, m) {
  const st = L.staves[gi]; if (!st || m >= L.nMeas) return null; const f = normKey((L.mKey[m] || 0) + partKeyShift(sc, st.pi));
  return VKEY.map((k, v) => ((L.pv[v] || [])[gi] || []).filter((q) => q.first && L.measAt(q.t + 0.01) === m).map(({ e }) => ({
    d: e.d, ...(e.dots ? { dots: e.dots } : {}), ...(e.tup ? { tup: e.tup } : {}), ...(e.gr ? { gr: 1 } : {}), ...(e.rest ? { rest: 1 } : { n: e.n.map((n) => [n.m, dia(n, f)]) }), ...(e.tie ? { tie: 1 } : {}), ...(e.sx != null ? { x: Math.round(e.sx) } : {}),
  }))).filter((l, v) => !v || l.some((e) => !e.rest));
}
const same = (a, b) => { const f = (l) => JSON.stringify((l || []).map((v) => v.map(({ x, ...e }) => e))); return f(a) === f(b); };
function clefAt(st, t0) { let clef = st.clef, t = 0; for (const e of st.ev || []) { if (e.clef && t <= t0 + 0.5) clef = e.clef; t += evLen(e); if (t > t0 + 0.5) break; } return clef; }

// the bars that differ between two states of the piece
export function changedBars(a, b) {
  const A = layout(a), B = layout(b), out = []; if (A.nMeas !== B.nMeas || A.staves.length !== B.staves.length) return out;
  for (let gi = 0; gi < B.staves.length; gi++) for (let m = 0; m < B.nMeas; m++) if (!same(barOf(a, A, gi, m), barOf(b, B, gi, m))) out.push({ gi, m });
  return out;
}
let line = Promise.resolve();
// list: [{ gi, m }]; how: 'fix' put right, 'ok' confirmed. bitmap(im, x, y, w, h) gives a piece of a page
export function keepBars(sc, imgs, list, how, bitmap) {
  const S = sc.scan; if (!S || !S.id || !S.bars || !imgs || !list.length) return line;
  const now = JSON.parse(JSON.stringify(sc));
  return (line = line.then(async () => {
    const L = layout(now); if (L.nMeas !== S.bars.length) return; // bars were put in or taken out: the places do not fit any more
    const r = await getScan(S.id), first = r ? JSON.parse(r.first) : null, F = first && layout(first), out = [], gone = [];
    for (const { gi, m } of list) {
      const b = S.bars[m], st = b && b.slice(3).find((q) => q[0] === gi), im = b && imgs[b[0]]; if (!st || !im) continue;
      const id = `${S.id}:${gi}:${m}`, ev = barOf(now, L, gi, m), old = F && F.nMeas === L.nMeas ? barOf(first, F, gi, m) : null;
      if (how === 'fix' && old && same(old, ev)) { gone.push(id); continue; } // taken back
      const h = st[2] - st[1], x0 = Math.max(0, Math.round(b[1] - h)), x1 = Math.min(im.w, Math.round(b[2] + h)), y0 = Math.max(0, Math.round(st[1] - h * 1.6)), y1 = Math.min(im.h, Math.round(st[2] + h * 1.6)), w = x1 - x0, hh = y1 - y0; if (w < 20 || hh < 20) continue;
      const c = document.createElement('canvas'); c.width = w; c.height = hh; const p = await bitmap(im, x0, y0, w, hh); c.getContext('2d').drawImage(p, 0, 0); if (p.close) p.close();
      const blob = await new Promise((ok) => c.toBlob(ok, 'image/png')); c.width = c.height = 0; if (!blob) continue;
      const rel = (l) => l && l.map((v) => v.map((e) => (e.x != null ? { ...e, x: e.x - x0 } : e))), [beats, beatType] = L.mTime[m];
      out.push({ id, at: Date.now(), how, w, h: hh, bar: [Math.round(b[1]) - x0, Math.round(b[2]) - x0], staff: [st[1] - y0, st[2] - y0], clef: clefAt(L.staves[gi].s, L.mStart[m]), fifths: normKey((L.mKey[m] || 0) + partKeyShift(now, L.staves[gi].pi)), beats, beatType, len: L.mLen[m], ev: rel(ev), old: rel(old), blob });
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
