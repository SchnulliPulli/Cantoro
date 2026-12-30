// Works in several parts (motets, requiem, oratorio, sonata): where a new part begins, what it is called, and the
// tempo words that stand in the middle of a sheet. The page is read in omrtext.js, the bars are found in omrscore.js.
import { labelOf } from './omrklavier.js';
const letters = (t) => (t.match(/\p{L}/gu) || []).length;
/** a word for the kind of piece; the name of the piece stands below it: Motette „Mein Odem ist schwach“ */
export const KIND = /^(\p{L}+ )?(motett?en?|motets?|kantate|cantata|choral|choräle|chorale|lied|lieder|chor|chorus|arie|aria|duett|duetto|terzett|quartett|rezitativ|recitativ[eo]?|sonate|sonata|psalm|hymne|hymnus|madrigal|messe|missa|requiem|suite|konzert|concerto|fuge|präludium)$/iu;
/** "Nr. 3", "No. 12a", "IV.", "7." in front of a title or alone */
export const NUM = /^((nr|no|n[°º]|num(ero)?)\s*\.?\s*\d{1,3}\s*[a-z]?|\d{1,2}\s*[a-z]?|[IVX]{1,5}|(erster|zweiter|dritter|vierter|1st|2nd|3rd)\s+(teil|satz|part))\s*[.:)–-]?(\s+|$)/i;
/** the quotation marks around a whole name are not part of it */
export const bare = (t) => { const s = String(t || '').trim(), a = s.replace(/^[„“”"'‚,»«]+\s*/, '').replace(/\s*[“”"'‘»«]+$/, ''); return a !== s && !/[„“”"»«]/.test(a) ? a : s; };
export const plain = (t) => String(t || '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

// "24 Solo": a bar number and the name of a voice
const voices = (t) => { const w = t.split(/[^\p{L}]+/u).filter(Boolean); return w.some((q) => labelOf(q)) && w.every((q) => labelOf(q) || /^(oder|or|und|and|tutti)$/i.test(q)); };
/** the lines of print above a system → { title, kind, num, big } or null. h: height of small print there, mid and W: middle and width of the staves */
export function partTitle(L, { S, h, mid, W, skip = () => false }) {
  const cap = (l) => { const a = l.w.filter((q) => letters(q.t) > 1).map((q) => q.y1 - q.y0).sort((p, q) => p - q); return a[a.length >> 1] || l.h; }, cx = (l) => (l.x0 + l.x1) / 2;
  const use = L.filter((l) => letters(l.t) >= 2 && l.c > 58 && !/©|copyright|verlag|www\.|isbn|zu eigen|gewidmet|dedicated|^dem |^der .*gesellschaft/i.test(l.t) && !voices(l.t) && !skip(l) && (Math.abs(cx(l) - mid) < W * 0.2 || (NUM.test(l.t) && l.x0 < mid)) && l.x1 - l.x0 < W * 0.85);
  const row = use.map((l) => ({ ...l, cap: cap(l), num: NUM.test(l.t) })), big = row.filter((l) => l.cap > h * 1.25 || l.num).sort((a, b) => b.cap - a.cap); if (!big.length) return null;
  let t = big[0]; if (letters(t.t) < 4 && !t.num) return null; const near = (a, b) => b.y > a.y && b.y - a.y < Math.max(a.cap, b.cap) * 3.2, o = { big: +(t.cap / h).toFixed(2), num: row.some((l) => l.num), y: t.y };
  if (KIND.test(t.t) || (t.num && letters(t.t.replace(NUM, '')) < 3)) { const u = row.filter((l) => l !== t && near(t, l) && letters(l.t) > 3 && l.cap > h * 1.05).sort((a, b) => a.y - b.y)[0]; if (u) { if (t.num) o.pre = t.t.trim(); else o.kind = t.t; t = u; } }
  else { const u = row.find((l) => l !== t && near(l, t) && (KIND.test(l.t) || (l.num && letters(l.t.replace(NUM, '')) < 3))); if (u) { if (u.num) o.pre = u.t.trim(); else o.kind = u.t; } }
  o.title = ((o.pre ? o.pre.replace(/[.:]?$/, '. ').replace(/\.\. /, '. ') : '') + bare(t.t)).replace(/\s{2,}/g, ' ').slice(0, 90); delete o.pre; return o;
}

/** the parts of a scan: cand = [{ bar, title, num, big, room, top }], ends(bar): a double bar line stands before it. A running head on every page is none. */
export function keepParts(cand, ends) {
  const n = {}; for (const c of cand) if (!ends(c.bar)) n[plain(c.title)] = (n[plain(c.title)] || 0) + 1;
  const out = []; for (const c of cand.sort((a, b) => a.bar - b.bar)) { if (c.bar && !ends(c.bar) && (n[plain(c.title)] > 1 || !(c.num ? c.room > 9 : c.big > 1.5 && c.room > 13))) continue; if (!out.some((q) => q.bar === c.bar)) out.push(c); }
  return out.length > 1 || (out[0] && out[0].bar) ? out : [];
}

/** the parts of a piece in the app: [{ m: bar, n: name }], the first one has the name of the piece */
export function partsOf(sc) {
  const M = sc.meas || {}, L = Object.keys(M).map(Number).filter((m) => M[m].head).sort((a, b) => a - b).map((m) => ({ m, n: M[m].head })); if (!L.length) return [];
  return L[0].m > 0 ? [{ m: 0, n: sc.title || 'Anfang' }, ...L] : L;
}
