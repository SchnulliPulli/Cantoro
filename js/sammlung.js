// Collections: they look like folders ({ id, name, parent } in the list of folders), but a piece may lie in several of them.
// r.folder = the first one (the backup folder and the synced storage keep the file there, once), r.in = [the others].
// Up to v195 there were folders and, beside them, collections as names in r.col. takeCols() turns those into the one kind.

/** all collections of a piece */
export const insOf = (r) => [...new Set([r.folder, ...(Array.isArray(r.in) ? r.in : [])].filter(Boolean))];
/** sets them; the first one stays the first if it is still there, so that the file does not move in the backup. true = changed */
export function setIns(r, ids) {
  const was = insOf(r), l = [...new Set(ids.filter(Boolean))], a = l.includes(r.folder) ? [r.folder, ...l.filter((x) => x !== r.folder)] : l;
  if (a.join('|') === was.join('|')) return false; r.folder = a[0] || ''; if (a.length > 1) r.in = a.slice(1); else delete r.in; return true;
}
/** out of `from`, into `to` (either may be empty). true = changed */
export function moveIns(r, from, to) { let l = insOf(r); const k = l.indexOf(from); if (from && k >= 0 && to && !l.includes(to)) l[k] = to; else { l = l.filter((x) => x !== from); if (to) l.push(to); } return setIns(r, l); }

// the same name gives the same id on every device: two devices that change over on their own do not end up with two of each
const low = (n) => String(n).trim().toLowerCase();
export function colId(name) { let h = 0x811c9dc5; for (const c of low(name)) { h ^= c.codePointAt(0); h = Math.imul(h, 0x01000193); } return 'k' + (h >>> 0).toString(36) + low(name).length.toString(36); }
/** names in r.col → collections. folders is added to; returns { recs: the changed pieces, made: number of new collections } */
export function takeCols(recs, folders) {
  const out = { recs: [], made: 0 }, map = new Map();
  const find = (name) => {
    const k = low(name); if (map.has(k)) return map.get(k); const same = folders.filter((f) => low(f.name) === k), top = same.find((f) => !f.parent);
    let f = top || (same.length === 1 ? same[0] : null); if (!f) { f = { id: colId(name), name: String(name).trim().slice(0, 80), parent: null }; const twin = folders.find((x) => x.id === f.id); if (twin) f = twin; else { folders.push(f); out.made++; } }
    map.set(k, f.id); return f.id;
  };
  for (const r of recs) { if (!('col' in r)) continue; const l = (Array.isArray(r.col) ? r.col : []).filter((n) => typeof n === 'string' && n.trim()); delete r.col; setIns(r, [...insOf(r), ...l.map(find)]); out.recs.push(r); }
  return out;
}
