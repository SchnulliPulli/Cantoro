// Several pieces (a set list, chosen files) as one PDF: contents, all pages one after the other, numbered.
import { DocView } from './docview.js';

const FONT = 'Inter, system-ui, sans-serif';
/** the pages of a piece that belong to a place in a book: from that mark to the next one */
export function partOf(marks, name, n) {
  const m = (marks || []).find((x) => x.n === name); if (!m) return null;
  const next = marks.map((x) => x.p).filter((p) => p > m.p).sort((a, b) => a - b)[0]; return [m.p, Math.min(n, next ?? n) - 1];
}
/** which page of the booklet every piece begins on; two columns are not needed: 34 lines fit on a page */
export function plan(L, contents, per = 34) { const head = contents ? Math.ceil(L.length / per) : 0; let p = head; return { head, at: L.map((x) => { const q = p + 1; p += x.n; return q; }), total: p }; }

const jpg = async (c) => ({ w: c.width, h: c.height, data: new Uint8Array(await (await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.88))).arrayBuffer()) });
function fit(g, t, w) { if (g.measureText(t).width <= w) return t; while (t.length > 1 && g.measureText(t + ' …').width > w) t = t.slice(0, -1); return t.trim() + ' …'; }
function contents(title, L, P, per = 34) {
  const W = 1240, H = 1754, out = [];
  for (let k = 0; k < P.head; k++) {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#111';
    g.font = `700 54px ${FONT}`; g.textAlign = 'center'; if (!k) g.fillText(fit(g, title, W - 240), W / 2, 190); g.textAlign = 'left';
    L.slice(k * per, (k + 1) * per).forEach((x, i) => {
      const y = 300 + i * 40, no = String(P.at[k * per + i]); g.font = `600 27px ${FONT}`; const w = g.measureText(no).width; g.fillText(no, W - 130 - w, y);
      const name = fit(g, x.name, W - 420); g.fillText(name, 130, y); let r = 130 + g.measureText(name).width + 14; g.font = `400 23px ${FONT}`; g.fillStyle = '#555';
      const who = [x.who, x.note].filter(Boolean).join(' · '), room = W - 130 - w - 60 - r; if (who && room > 120) { const s = fit(g, who, room); g.fillText(s, r, y); r += g.measureText(s).width + 14; }
      g.fillStyle = '#999'; for (let q = W - 150 - w; q > r; q -= 11) g.fillRect(q, y - 3, 3, 3); g.fillStyle = '#111';
    }); out.push(c);
  } return out;
}

/** L: [{ rec, name, who, note, mk }]; H.open(rec) prepares a record for the viewer. Returns { imgs, marks } or null when stopped */
export async function booklet(L, { title, list, numbers, ann, tell, stop, open }) {
  const box = document.createElement('div'); box.className = 'docview'; box.style.cssText = 'position:fixed;left:-20000px;top:0;width:900px;height:1200px;visibility:hidden'; document.body.appendChild(box);
  const V = new DocView(box, {}), parts = []; V.save = () => {}; V.flush = () => {};
  try {
    for (const [k, x] of L.entries()) {
      tell(`${k + 1} von ${L.length}: ${x.name}`); if (stop()) return null; let bad = ''; V.toast = (t) => { bad = t; };
      await V.open(await open(x.rec)); document.removeEventListener('keydown', V.keyH, true); if (!V.pages.length) throw new Error(bad || `„${x.name}“ lässt sich nicht öffnen.`);
      let use = V.pages; if (x.mk) { const s = partOf(V.view.marks, x.mk, V.src.length); if (s) use = V.pages.filter((P) => P.src >= s[0] && P.src <= s[1]); } const pics = [];
      for (const P of use) {
        if (stop()) return null; const w = P.ratio > 1 ? 2000 : 1500, h = Math.round(w / P.ratio), c = document.createElement('canvas'); await V.paint(c, P.S, P.rot, P.c, w, h);
        if (ann) { await V.clipsReady(P.src); const an = document.createElement('canvas'); an.width = w; an.height = h; V.printing = true; V.drawAnn({ ...P, an }); V.printing = false; c.getContext('2d').drawImage(an, 0, 0); } pics.push(c);
      }
      x.n = pics.length; if (numbers) x.pics = pics; else x.imgs = await Promise.all(pics.map(jpg)); parts.push(x);
      if (numbers) { // the numbers are known: contents pages depend only on how many pieces there are
        const from = plan(L.map((q) => ({ n: q.n || 0 })), list).at[k]; pics.forEach((c, i) => { const g = c.getContext('2d'), s = Math.round(c.width / 58), t = String(from + i); g.font = `600 ${s}px ${FONT}`; const w = g.measureText(t).width, y = c.height - s * 0.7, px = (c.width - w) / 2; g.fillStyle = '#fff'; g.fillRect(px - s * 0.5, y - s, w + s, s * 1.35); g.fillStyle = '#333'; g.fillText(t, px, y); }); x.imgs = await Promise.all(pics.map(jpg)); delete x.pics;
      }
    }
    const P = plan(parts, list), head = list ? await Promise.all(contents(title, parts, P).map(jpg)) : [];
    return { imgs: [...head, ...parts.flatMap((x) => x.imgs)], marks: parts.map((x, i) => ({ n: x.name.slice(0, 60), p: P.at[i] - 1, y: 0 })) };
  } finally { V.close(true); document.removeEventListener('keydown', V.keyH, true); box.remove(); }
}
