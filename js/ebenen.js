// What somebody else has written into a piece (the choirmaster, say) lies in layers of its own: it can be sent again and again
// and never touches what one has written oneself. view.layers[].by = 'sender:number of the layer there'.
const copy = (v) => JSON.parse(JSON.stringify(v ?? null));
export const count = (ann) => Object.entries(ann || {}).reduce((n, [, l]) => n + (Array.isArray(l) ? l.length : 0), 0);
/** mine, theirs: { ann, view }. by: { u: who sent it, n: name of the layer }. Returns { ann, view, n } with what was theirs in layers of its own */
export function join(mine, theirs, by) {
  const ann = copy(mine.ann) || {}, view = copy(mine.view) || {}, tv = theirs.view || {}, TL = tv.layers || [], from = new Map(), u = String(by.u).slice(0, 40);
  const L = view.layers && view.layers.length ? view.layers : [{ i: 0, n: 'Ebene 1' }], seen = (i) => { const q = TL.find((x) => x.i === i); return !(q && q.off); }; // what is hidden there is not meant for others
  const used = [...new Set(Object.values(theirs.ann || {}).flatMap((l) => (Array.isArray(l) ? l : []).map((a) => a.l || 0)))].filter(seen).sort((a, b) => a - b);
  const old = new Set(L.filter((x) => String(x.by || '').startsWith(u + ':')).map((x) => x.i)); for (const p in ann) if (Array.isArray(ann[p])) ann[p] = ann[p].filter((a) => !old.has(a.l || 0));
  for (const i of used) {
    const key = `${u}:${i}`, q = TL.find((x) => x.i === i), name = (used.length > 1 && q ? `${by.n} · ${q.n}` : by.n).slice(0, 40); let t = L.find((x) => x.by === key);
    if (!t) { t = { i: Math.max(0, ...L.map((x) => x.i)) + 1, n: name, by: key }; L.push(t); } else t.n = name; from.set(i, t.i);
  }
  const gone = L.filter((x) => old.has(x.i) && ![...from.values()].includes(x.i)); // a layer that is no longer sent
  const moved = !!(tv.sig && view.sig && tv.sig !== view.sig); if (!view.sig && tv.sig) view.sig = tv.sig; let n = 0;
  for (const [p, l] of Object.entries(theirs.ann || {})) for (const a of Array.isArray(l) ? l : []) { if (!from.has(a.l || 0)) continue; const c = { ...copy(a), l: from.get(a.l || 0) }, to = moved && c.k ? 'x' : p; (ann[to] = ann[to] || []).push(c); n++; }
  if (moved) view.sig = 'neu'; // the lines break elsewhere here: at the next opening everything looks for its bar (untie in sing.js)
  view.layers = L.filter((x) => !gone.includes(x)); if (gone.some((x) => x.i === view.lay)) delete view.lay; if (view.layers.length === 1 && !view.layers[0].i && view.layers[0].n === 'Ebene 1' && !view.layers[0].off) delete view.layers;
  for (const p in ann) if (Array.isArray(ann[p]) && !ann[p].length) delete ann[p];
  return { ann, view, n };
}
