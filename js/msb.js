// Backups of MobileSheets (.msb, .msf, .mss): a container with a SQLite database and the files of the songs one after the other.
// The container itself is not documented, so nothing here relies on its layout: the database is found by its header, the files
// by their own beginnings together with the names the database (or the container) gives. Everything is read in slices, a backup
// may be larger than the memory. Nothing is ever written to it.

import { annotationsOf, onPage, reach, scaleOf } from './msann.js';

// ---------- SQLite, reading only ----------
const u16 = (d, p) => (d[p] << 8) | d[p + 1], u32 = (d, p) => ((d[p] << 24) | (d[p + 1] << 16) | (d[p + 2] << 8) | d[p + 3]) >>> 0;
export const SQL_HEAD = 'SQLite format 3\0';
export function openSql(d) {
  const page = u16(d, 16) === 1 ? 65536 : u16(d, 16), use = page - d[20], code = { 2: 'utf-16le', 3: 'utf-16be' }[u32(d, 56)] || 'utf-8', dec = new TextDecoder(code);
  if (!(page >= 512) || (page & (page - 1))) throw new Error('Datenbank unlesbar');
  const varint = (p) => { let v = 0; for (let i = 0; i < 9; i++) { const b = d[p + i]; if (i === 8) return [v * 256 + b, 9]; v = v * 128 + (b & 127); if (b < 128) return [v, i + 1]; } return [v, 9]; };
  // the content of a cell, put together from its overflow pages
  function payload(p, n) {
    const max = use - 35; if (n <= max) return d.subarray(p, p + n);
    const min = Math.floor(((use - 12) * 32) / 255) - 23, k = min + ((n - min) % (use - 4)), own = k <= max ? k : min, out = new Uint8Array(n); out.set(d.subarray(p, p + own)); let at = own, q = u32(d, p + own), guard = 0;
    while (q && at < n && guard++ < 1e6) { const o = (q - 1) * page, m = Math.min(n - at, use - 4); if (o + page > d.length) break; out.set(d.subarray(o + 4, o + 4 + m), at); at += m; q = u32(d, o); } return out;
  }
  function record(b) {
    const vi = (p) => { let v = 0; for (let i = 0; i < 9; i++) { const x = b[p + i]; if (i === 8) return [v * 256 + x, 9]; v = v * 128 + (x & 127); if (x < 128) return [v, i + 1]; } return [v, 9]; };
    const [hl, n] = vi(0); let h = n, p = hl; const out = [], dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
    while (h < hl) {
      const [t, k] = vi(h); h += k; const L = t < 5 ? t : t === 5 ? 6 : t < 8 ? 8 : t < 12 ? 0 : (t - (t % 2 ? 13 : 12)) / 2; if (p + L > b.length) { out.push(null); p += L; continue; }
      if (!t) out.push(null); else if (t === 8 || t === 9) out.push(t - 8); else if (t === 7) out.push(dv.getFloat64(p)); else if (t === 6) out.push(Number(dv.getBigInt64(p))); else if (t < 6) { let v = b[p] > 127 ? b[p] - 256 : b[p]; for (let i = 1; i < L; i++) v = v * 256 + b[p + i]; out.push(v); } else out.push(t % 2 ? dec.decode(b.subarray(p, p + L)) : b.slice(p, p + L)); p += L;
    } return out;
  }
  function* walk(no, deep = 0) {
    const o = (no - 1) * page; if (no < 1 || o + page > d.length || deep > 40) return; const h = o + (no === 1 ? 100 : 0), kind = d[h], n = u16(d, h + 3), first = h + (kind === 5 ? 12 : 8);
    if (kind !== 5 && kind !== 13) return;
    for (let i = 0; i < n; i++) { let p = o + u16(d, first + 2 * i); if (kind === 5) { yield* walk(u32(d, p), deep + 1); continue; } const [len, a] = varint(p); p += a; const [id, b] = varint(p); p += b; yield [id, record(payload(p, len))]; }
    if (kind === 5) yield* walk(u32(d, h + 8), deep + 1);
  }
  // the names of the columns from "CREATE TABLE …"
  function columns(sql) {
    const s = sql.slice(sql.indexOf('(') + 1, sql.lastIndexOf(')')), parts = []; let deep = 0, q = '', cur = '';
    for (const c of s) { if (q) { if (c === q) q = ''; cur += c; continue; } if (c === '"' || c === "'" || c === '`') { q = c; cur += c; continue; } if (c === '[') q = ']'; if (c === '(') deep++; if (c === ')') deep--; if (c === ',' && !deep) { parts.push(cur); cur = ''; } else cur += c; } parts.push(cur);
    return parts.map((t) => t.trim()).filter((t) => t && !/^(constraint|primary\s+key|unique|check|foreign\s+key)\b/i.test(t)).map((t) => { const m = /^(?:"([^"]+)"|\[([^\]]+)\]|`([^`]+)`|'([^']+)'|(\S+))/.exec(t); return { name: m[1] || m[2] || m[3] || m[4] || m[5], key: /^\S+\s+integer\s+(not\s+null\s+)?primary\s+key/i.test(t.replace(/^("[^"]+"|\[[^\]]+\]|`[^`]+`)/, 'x')) }; });
  }
  const tables = new Map(); for (const [, r] of walk(1)) if (r[0] === 'table' && typeof r[4] === 'string' && !/^sqlite_/.test(r[1])) tables.set(r[1].toLowerCase(), { name: r[1], root: r[3], cols: columns(r[4]) });
  return {
    version: u32(d, 60), tables: [...tables.keys()], cols: (t) => ((tables.get(t.toLowerCase()) || {}).cols || []).map((c) => c.name.toLowerCase()),
    // rows as { column in lower case: value }, in the order of their numbers
    rows(t) { const T = tables.get(t.toLowerCase()); if (!T) return []; const out = []; for (const [id, r] of walk(T.root)) { const o = { rowid: id }; T.cols.forEach((c, i) => { o[c.name.toLowerCase()] = c.key && r[i] == null ? id : r[i] === undefined ? null : r[i]; }); out.push(o); } return out; },
  };
}

// ---------- what is known about the songs ----------
const val = (r, ...n) => { for (const k of n) if (r[k] != null && r[k] !== '') return r[k]; return null; };
const dirOf = (p) => (String(p || '').split(/[\\/]/).slice(-2, -1)[0] || '').toLowerCase().normalize('NFC');
const baseOf = (p) => String(p || '').split(/[\\/]/).pop().trim();
const extOf = (n) => (/\.([a-z0-9]{1,8})$/i.exec(n) || [, ''])[1].toLowerCase();
const SHEET = /^(pdf|jpe?g|png|webp|gif|bmp|txt|cho|crd|chordpro|chopro|pro|onsong|tab|musicxml|mxl|xml|mid|midi)$/, SOUND = /^(mp3|m4a|aac|ogg|oga|opus|wav|flac|wma|mp4|3gp|amr)$/, TEXT = /^(txt|cho|crd|chordpro|chopro|pro|onsong|tab)$/;
// "1-3,5,2" -> [0,1,2,4,1]
export function pageOrder(t) { const o = []; for (const m of String(t || '').matchAll(/(\d+)(?:\s*-\s*(\d+))?/g)) { const a = +m[1], b = m[2] ? +m[2] : a; if (!a || Math.abs(b - a) > 3000) continue; for (let i = a; a <= b ? i <= b : i >= b; i += a <= b ? 1 : -1) o.push(i - 1); } return o; }
export function songsOf(db) {
  const T = db.tables, first = (...n) => n.find((t) => T.includes(t)), songs = new Map();
  for (const r of db.rows('songs')) { const id = val(r, 'id', 'songid', 'rowid'); songs.set(id, { id, title: String(val(r, 'title', 'name', 'sorttitle') || 'Ohne Titel').trim(), stars: +val(r, 'stars', 'rating') || 0, lvl: +val(r, 'difficulty') || 0, dur: +val(r, 'duration') || 0, tags: String(val(r, 'keywords') || ''), custom: [val(r, 'custom'), val(r, 'custom2')].filter((x) => typeof x === 'string' && x.trim()), files: [], audio: [], marks: [], notes: [], people: {}, col: [] }); }
  const song = (r) => songs.get(val(r, 'songid', 'song_id', 'songs_id'));
  for (const t of ['files', 'images', 'songfiles']) if (T.includes(t)) for (const r of db.rows(t)) { const s = song(r), path = val(r, 'path', 'filepath', 'file', 'filename'); if (s && path) s.files.push({ path: String(path), name: baseOf(path), size: +val(r, 'filesize', 'size') || 0, order: String(val(r, 'pageorder', 'pages') || ''), count: +val(r, 'sourcefilepagecount', 'pagecount') || 0 }); }
  for (const t of ['audiofiles', 'audio']) if (T.includes(t)) for (const r of db.rows(t)) { const s = song(r), path = val(r, 'file', 'path', 'filepath', 'filename'); if (s && path) s.audio.push({ path: String(path), name: baseOf(path), title: String(val(r, 'title', 'name') || '') || baseOf(path).replace(/\.[^.]+$/, ''), size: +val(r, 'filesize', 'size') || 0 }); }
  // everything of the kind "a table with names, a table that ties them to songs": composers, artists, genres, keys, collections …
  const KINDS = [['composer', /^composers?$/], ['artist', /^artists?$/], ['genre', /^genres?$/], ['key', /^keys?$/], ['col', /^collections?$/], ['book', /^(books?|albums?)$/], ['year', /^years?$/], ['source', /^source_?types?$/], ['group', /^customgroups?$/]];
  for (const [kind, re] of KINDS) {
    const t = T.find((x) => re.test(x)); if (!t) continue; const names = new Map(db.rows(t).map((r) => [val(r, 'id', 'rowid'), String(val(r, 'name', 'title', 'value', 'year') ?? '').trim()])), stem = t.replace(/s$/, ''), isId = (c) => c === stem + 'id' || c === t + 'id' || c === stem + '_id';
    for (const l of T) { if (l === t) continue; const c = db.cols(l), k = c.find(isId); if (!k || !c.some((x) => /^songs?_?id$/.test(x))) continue; for (const r of db.rows(l)) { const s = song(r), n = names.get(r[k]); if (s && n && l !== 'audiofiles') (s.people[kind] || (s.people[kind] = [])).push(n); } }
    if (db.cols('songs').some(isId)) for (const r of db.rows('songs')) { const s = songs.get(val(r, 'id', 'rowid')), n = names.get(r[db.cols('songs').find(isId)]); if (s && n) (s.people[kind] || (s.people[kind] = [])).push(n); }
  }
  const each = (t, f) => { if (t) for (const r of db.rows(t)) { const s = song(r); if (s) f(s, r); } };
  each(first('bookmarks', 'bookmark'), (s, r) => { const n = val(r, 'name', 'title'), p = +val(r, 'pagenum', 'page', 'pagenumber'); if (n && p >= 0) s.marks.push({ n: String(n).slice(0, 60), p }); });
  each(first('songnotes', 'notes'), (s, r) => { const n = val(r, 'notes', 'note', 'text'); if (n) s.notes.push(String(n)); });
  each(first('tempos', 'tempo'), (s, r) => { const n = +val(r, 'tempo', 'bpm', 'value'); if (n >= 20 && n <= 400 && !s.bpm) s.bpm = Math.round(n); });
  each(first('metronomesettings', 'metronome'), (s, r) => { const n = +val(r, 'tempo', 'bpm'), b = +val(r, 'sig1', 'beats', 'beatspermeasure'); if (n >= 20 && n <= 400 && !s.bpm) s.bpm = Math.round(n); if (b >= 1 && b <= 12) s.beats = b; });
  const sets = [], sl = first('setlists', 'setlist'), ls = T.find((t) => t !== sl && /^setlists?_?songs?$/.test(t));
  if (sl) { const by = new Map(); for (const r of db.rows(sl)) { const s = { name: String(val(r, 'name', 'title') || 'Setliste').trim(), items: [] }; by.set(val(r, 'id', 'rowid'), s); sets.push(s); } const order = ls && db.cols(ls).find((c) => /^(position|sortorder|orderindex|songorder|idx|index|displayorder)$/.test(c)); const R = ls ? db.rows(ls) : []; if (order) R.sort((a, b) => a[order] - b[order]); for (const r of R) { const s = by.get(val(r, 'setlistid', 'setlist_id')), q = song(r); if (s && q) s.items.push(q.id); } }
  return { songs: [...songs.values()], sets: sets.filter((s) => s.items.length) };
}

// ---------- the files in the container ----------
const lat = new TextDecoder('latin1'), utf8 = new TextDecoder('utf-8'), read = async (b, a, z) => new Uint8Array(await b.slice(Math.max(0, a), Math.min(b.size, z)).arrayBuffer());
const START = new Uint8Array(256); for (const c of [0x25, 0xff, 0x89, 0x47, 0x52, 0x49, 0x4f, 0x66, 0x50, 0x3c, 0x4d, 0x53, 0x42]) START[c] = 1;
// what begins here? strong: the beginning is unmistakable
function begins(d, i) {
  const is = (t, o = 0) => { for (let k = 0; k < t.length; k++) if (d[i + o + k] !== t.charCodeAt(k)) return false; return true; };
  switch (d[i]) {
    case 0x25: return is('%PDF-') ? 'pdf' : ''; case 0x89: return is('PNG', 1) ? 'png' : ''; case 0x47: return is('GIF8') ? 'gif' : ''; case 0x49: return is('ID3') ? 'mp3' : ''; case 0x4f: return is('OggS') ? 'ogg' : ''; case 0x66: return is('fLaC') ? 'flac' : '';
    case 0x52: return is('RIFF') ? (is('WAVE', 8) ? 'wav' : is('WEBP', 8) ? 'webp' : '') : ''; case 0x50: return is('PK\x03\x04') ? 'zip' : ''; case 0x3c: return is('<?xml') || is('<score') ? 'xml' : ''; case 0x4d: return is('MThd') ? 'mid' : ''; case 0x53: return is(SQL_HEAD) ? 'sql' : ''; case 0x42: return d[i + 1] === 0x4d ? 'bmp' : '';
    case 0xff: return d[i + 1] === 0xd8 && d[i + 2] === 0xff ? 'jpg' : (d[i + 1] & 0xe6) === 0xe2 && (d[i + 2] & 0xf0) !== 0xf0 ? 'mp3' : ''; default: return '';
  }
}
const FITS = { pdf: ['pdf'], png: ['png', 'jpg', 'jpeg'], jpg: ['jpg', 'jpeg', 'png'], gif: ['gif'], webp: ['webp'], bmp: ['bmp'], mp3: ['mp3'], aac: ['aac'], ogg: ['ogg', 'oga', 'opus'], flac: ['flac'], wav: ['wav'], mp4: ['m4a', 'mp4', '3gp', 'aac'], xml: ['xml', 'musicxml'], zip: ['mxl'], mid: ['mid', 'midi'], sql: [] };
// does a file of this kind end at z?
async function endsAt(b, kind, z, strict) {
  if (z > b.size) return false; const t = await read(b, z - 1100, z), n = t.length;
  if (kind === 'pdf') return strict ? /%%EOF[\s\0]{0,8}$/.test(lat.decode(t.subarray(-16))) : lat.decode(t).lastIndexOf('%%EOF') >= 0; if (kind === 'jpg') { let i = n; while (i > 0 && n - i < 64 && t[i - 1] === 0) i--; return t[i - 2] === 0xff && t[i - 1] === 0xd9; } if (kind === 'png') return lat.decode(t.subarray(n - 12)).includes('IEND'); if (kind === 'gif') return t[n - 1] === 0x3b; if (kind === 'xml') return /<\/score-(partwise|timewise)>\s*$/.test(lat.decode(t)); return null; // no telling
}
// names that end shortly before a file: [name, where it ends (distance to the end of the bytes)]
function namesBefore(d, known) {
  const out = []; for (const [t, w] of [[lat.decode(d), 1], ...[0, 1].map((o) => [new TextDecoder('utf-16le').decode(d.subarray(o + (d.length - o) % 2)), 2])]) {
    for (const m of t.matchAll(/\.(pdf|jpe?g|png|webp|gif|bmp|txt|cho|crd|chordpro|chopro|pro|onsong|tab|musicxml|mxl|xml|midi?|mp3|m4a|aac|ogg|oga|opus|wav|flac|wma|mp4|3gp|amr)(?![A-Za-z0-9])/gi)) {
      const z = m.index + m[0].length; let a = z; while (a > 0 && z - a < 400 && t.charCodeAt(a - 1) >= 32 && t.charCodeAt(a - 1) !== 0xfffd && (w === 1 || t.charCodeAt(a - 1) < 0x3000)) a--;
      const raw = t.slice(a, z), dec = w === 1 ? utf8.decode(d.subarray(a, z)) : raw, cut = Math.max(dec.lastIndexOf('/'), dec.lastIndexOf('\\')); let name = dec.slice(cut + 1), full = name;
      if (known) { let hit = ''; const low = name.toLowerCase().normalize('NFC'); for (let i = 0; i < low.length - 3; i++) if (known.has(low.slice(i))) { hit = low.slice(i); break; } if (!hit) continue; name = hit; }
      else if (cut < 0 && w === 1) { // a byte with the length may look like a letter
        const by = new TextEncoder().encode(name); for (let i = 1; i < Math.min(5, by.length); i++) if (d[a + i - 1] === by.length - i) { full = utf8.decode(by.subarray(i)); break; } name = full;
      }
      out.push({ name, dir: dirOf(dec), gap: (t.length - z) * w });
    }
  } return out.sort((p, q) => p.gap - q.gap);
}
const STOP = (sig) => { if (sig && sig.aborted) throw new DOMException('Abgebrochen', 'AbortError'); };
/** find the files: known = Map(name in small letters -> { size }) or null; skip = [[from, to]] (the database) */
async function findFiles(b, known, skip, { tell = () => {}, signal, multi = new Map() } = {}) {
  // files with the same name in several folders are told apart by the folder
  const keyOf = (x) => { const m = multi.get(x.name); if (!m) return x.name; const free = m.filter((q) => !found.has(q.key)); return (free.find((q) => q.dir === x.dir) || free[0] || m[0]).key; };
  const found = new Map(), used = [...skip], CH = 4 << 20, BACK = 1200; let pos = 0, buf = null, at = 0; const learnt = new Map();
  let open = null; // a file whose end is not known yet: it reaches to the next one
  const close = async (z) => {
    if (!open) return; const o = open; open = null; let end = z;
    if (o.kind === 'pdf' || o.kind === 'jpg' || o.kind === 'png') { const want = o.kind === 'pdf' ? '%%EOF' : o.kind === 'jpg' ? '\xff\xd9' : 'IEND'; let q = z; while (q > o.at) { const a = Math.max(o.at, q - (1 << 20)), t = lat.decode(await read(b, a, q)), raw = o.kind === 'jpg' ? byteLast(await read(b, a, q)) : t.lastIndexOf(want); if (raw >= 0) { end = a + raw + (o.kind === 'pdf' ? 5 : o.kind === 'jpg' ? 2 : 8); if (o.kind === 'pdf') { const w = await read(b, end, end + 2); if (w[0] === 13 && w[1] === 10) end += 2; else if (w[0] === 10 || w[0] === 13) end++; } break; } if (a === o.at) break; q = a + 8; } }
    found.set(o.name, { blob: b.slice(o.at, end), kind: o.kind }); used.push([o.at, end]);
  };
  while (pos < b.size) {
    STOP(signal); const gap = skip.find(([a, z]) => pos >= a && pos < z); if (gap) { pos = gap[1]; buf = null; }
    if (pos >= b.size) break; if (!buf || pos >= at + buf.length - 16) { if (buf && at + buf.length >= b.size) break; at = pos; buf = await read(b, at, at + CH); tell(at / b.size); }
    const n = Math.min(buf.length, b.size - at), stop = skip.map(([a]) => a).filter((a) => a > pos).sort((x, y) => x - y)[0] ?? Infinity; let i = pos - at, hit = -1, kind = '';
    const last = at + n >= b.size ? n : n - 16; for (; i < last && at + i < stop; i++) { if (START[buf[i]] && (kind = begins(buf, i))) { hit = i; break; } if (buf[i] === 0x66 && buf[i + 1] === 0x74 && buf[i + 2] === 0x79 && buf[i + 3] === 0x70 && i >= 4) { hit = i - 4; kind = 'mp4'; break; } }
    if (hit < 0) { pos = Math.min(at + Math.max(i, 1), stop); if (pos === at + n && at + n >= b.size) break; continue; }
    const p = at + hit, near = await (p - BACK >= at ? buf.subarray(hit - BACK, hit) : read(b, p - BACK, p)), weak = kind === 'mp3' && buf[hit] === 0xff || kind === 'bmp' || kind === 'zip', step = () => { pos = p + (kind === 'mp4' ? 9 : 1); };
    if (kind === 'sql' || !near.subarray(weak ? -100 : 0).includes(0x2e)) { step(); continue; }
    const L = namesBefore(near, known).filter((x) => (FITS[kind] || []).includes(extOf(x.name)) && !found.has(keyOf(x)) && x.gap < (weak ? 48 : known ? 900 : 300)), x = L[0]; if (!x) { step(); continue; }
    const key = keyOf(x), want = known && known.get(key), tail = near.subarray(near.length - Math.min(near.length, x.gap + (known ? 0 : 0))); let size = 0;
    // the size: as in the database, or a number that stands between the name and the file (or before the name)
    if (want && want.size && (await endsAt(b, kind, p + want.size)) !== false) size = want.size;
    if (!size) for (const [area, off] of [[tail, 0], [near.subarray(Math.max(0, near.length - x.gap - x.name.length * 2 - 16)), 0]]) {
      const c = new DataView(area.buffer, area.byteOffset, area.byteLength), cand = []; for (let q = area.length - 4; q >= off; q--) for (const le of [false, true]) { cand.push(c.getUint32(q, le)); if (q + 8 <= area.length) { const hi = c.getUint32(le ? q + 4 : q, le), lo = c.getUint32(le ? q : q + 4, le); if (hi < 256) cand.push(hi * 4294967296 + lo); } }
      const good = [...new Set(cand)].filter((s) => s > 60 && p + s <= b.size).sort((u, v) => v - u); for (const s of good.slice(0, 60)) { const e = await endsAt(b, kind, p + s, true); if (e || (e === null && (p + s === b.size || (await headAfter(b, p + s, known))))) { size = s; break; } } if (size) break;
    }
    await close(p - x.gap);
    if (size) { found.set(key, { blob: b.slice(p, p + size), kind }); used.push([p, p + size]); const w = `${x.gap}`; learnt.set(w, (learnt.get(w) || 0) + 1); pos = p + size; if (pos < at || pos >= at + buf.length) buf = null; }
    else { open = { name: key, at: p, kind }; pos = p + 5; }
  }
  await close(Math.min(b.size, ...skip.map(([a]) => a).filter((a) => open && a > open.at)));
  // plain text has no beginning of its own: look for the names in what is left, and for a size right before the text
  if (known) {
    const miss = [...known].filter(([n]) => TEXT.test(extOf(n)) && !found.has(n)); used.sort((a, z) => a[0] - z[0]); let q = 0, sum = 0; const rest = []; for (const [a, z] of [...used, [b.size, b.size]]) { if (a > q && sum < 64 << 20) { rest.push([q, a]); sum += a - q; } q = Math.max(q, z); }
    const gaps = [...learnt].sort((a, z) => z[1] - a[1]).map((x) => +x[0]);
    if (miss.length) for (const [a, z] of rest) {
      const d = await read(b, a, z), t = lat.decode(d); STOP(signal);
      for (const [n, w] of miss) { if (found.has(n)) continue; for (const by of [lat.decode(new TextEncoder().encode(w.name)), [...w.name].map((c) => c + '\0').join('')]) { let i = t.indexOf(by); while (i >= 0 && !found.has(n)) { const e = i + by.length, dv = new DataView(d.buffer, d.byteOffset, d.length); for (const g of [...new Set([...gaps, ...Array(25).keys()])]) { let s = 0; if (w.size && e + g + w.size <= d.length) s = w.size; else if (g >= 4 && e + g <= d.length) { const c = [dv.getUint32(e + g - 4), dv.getUint32(e + g - 4, true), ...(g >= 8 ? [dv.getUint32(e + g - 8, true)] : [])].filter((x) => x > 0 && e + g + x <= d.length); s = c.sort((u, v) => u - v)[0] || 0; } if (!s) continue; const body = d.subarray(e + g, e + g + s); if (body.subarray(0, 4000).some((c) => c < 9 || (c > 13 && c < 32))) continue; found.set(n, { blob: b.slice(a + e + g, a + e + g + s), kind: 'txt' }); break; } i = t.indexOf(by, e); } } }
    }
  }
  return found;
}
const byteLast = (d) => { for (let i = d.length - 2; i >= 0; i--) if (d[i] === 0xff && d[i + 1] === 0xd9) return i; return -1; };
const headAfter = async (b, p, known) => namesBefore(await read(b, p, p + 700), known).length > 0;

// ---------- opening the container ----------
async function unzipBlob(b) { // the list at the end of a ZIP; only what is asked for is unpacked
  const t = await read(b, b.size - 65557, b.size), v = new DataView(t.buffer); let e = t.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) return null;
  const n = v.getUint32(e + 12, true), o = v.getUint32(e + 16, true), d = await read(b, o, o + n), w = new DataView(d.buffer), out = []; let p = 0; if (o === 0xffffffff) return null;
  while (p + 46 <= d.length && w.getUint32(p, true) === 0x02014b50) { const nl = w.getUint16(p + 28, true), name = utf8.decode(d.subarray(p + 46, p + 46 + nl)), m = w.getUint16(p + 10, true), cs = w.getUint32(p + 20, true), off = w.getUint32(p + 42, true); out.push({ name, get: async () => { const h = new DataView((await read(b, off, off + 30)).buffer), a = off + 30 + h.getUint16(26, true) + h.getUint16(28, true), s = b.slice(a, a + cs); return m ? new Response(s.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob() : s; } }); p += 46 + nl + w.getUint16(p + 30, true) + w.getUint16(p + 32, true); }
  return out.filter((x) => !/\/$/.test(x.name));
}
async function findDb(b, { tell = () => {}, signal } = {}) {
  const CH = 8 << 20; for (let a = 0; a < b.size; a += CH - 100) {
    STOP(signal); tell(a / b.size); const d = await read(b, a, a + CH); let i = -1;
    while ((i = d.indexOf(0x53, i + 1)) >= 0) if (d[i + 1] === 0x51 && begins(d, i) === 'sql' && i + 100 <= d.length) {
      const page = u16(d, i + 16) === 1 ? 65536 : u16(d, i + 16), n = u32(d, i + 28), size = page * n; if (page < 512 || page & (page - 1) || !n) continue; const from = a + i, to = Math.min(b.size, from + size);
      try { const db = openSql(await read(b, from, to)); if (db.tables.includes('songs')) return { db, range: [from, to] }; } catch (e) { console.warn('Datenbank', e); }
    }
  } return null;
}
/** files: one backup, or the unpacked database together with the files of the songs. -> { songs, sets, files: Map(name -> Blob), missing, db } */
export async function openBackup(list, o = {}) {
  let files = [...list]; const loose = new Map(); let main = null, db = null;
  for (let turn = 0; turn < 3; turn++) { // packed as a whole?
    if (files.length !== 1) break; const h = await read(files[0], 0, 4);
    if (h[0] === 0x1f && h[1] === 0x8b) files = [await new Response(files[0].stream().pipeThrough(new DecompressionStream('gzip'))).blob()];
    else if (h[0] === 0x50 && h[1] === 0x4b && h[2] === 3) { const z = await unzipBlob(files[0]); if (!z) break; files = []; for (const x of z) { STOP(o.signal); const q = await x.get(); q.name || Object.defineProperty(q, 'name', { value: x.name }); files.push(q); } } else break;
  }
  if (!files.length) throw new Error('Die Datei ist leer.');
  if (files.length > 1) { for (const f of files) { const h = await read(f, 0, 16); if (!db && lat.decode(h) === SQL_HEAD) { const q = await findDb(f, o); if (q) { db = q; continue; } } if (!db && /\.ms[bfs]$/i.test(f.name || '')) { main = f; continue; } const n = baseOf(f.name).toLowerCase().normalize('NFC'); if (loose.has(n)) loose.get(n).push(f); else loose.set(n, [f]); } } else main = files[0];
  if (!db && main) db = await findDb(main, { ...o, tell: (x) => o.tell && o.tell(x * 0.3) }); const found = new Map(); let songs, sets = [];
  let ink = null; if (db) { ({ songs, sets } = songsOf(db.db)); try { ink = annotationsOf(db.db); } catch (e) { console.warn('Eingezeichnetes', e); } } else if (!main) throw new Error('Darin ist keine Datenbank von MobileSheets.');
  const known = db ? new Map() : null, byName = new Map(); if (known) for (const s of songs) for (const f of [...s.files, ...s.audio]) {
    const n = f.name.toLowerCase().normalize('NFC'), p = f.path.toLowerCase().normalize('NFC'), l = byName.get(n) || []; let e = l.find((q) => q.path === p); if (!e) { e = { path: p, dir: dirOf(p), key: l.length ? n + '\n' + p : n }; l.push(e); byName.set(n, l); }
    f.key = e.key; known.set(e.key, { size: f.size, name: f.name });
  }
  const multi = new Map([...byName].filter(([, l]) => l.length > 1));
  for (const [n, l] of loose) { if (!known) found.set(n, l[0]); else for (const e of byName.get(n) || []) found.set(e.key, l.find((f) => f.dir && f.dir === e.dir) || l[0]); }
  if (main && (!known || [...known.keys()].some((n) => !found.has(n)))) for (const [n, f] of await findFiles(main, known, db && files.length === 1 ? [db.range] : [], { ...o, multi, tell: (x) => o.tell && o.tell(0.3 + x * 0.7) })) found.set(n, f.blob);
  if (!db) { // only names: every sheet is a song, a sound file belongs to the sheet with the same name
    const all = [...found.keys()], stem = (n) => n.replace(/\.[^.]+$/, '').toLowerCase(); songs = all.filter((n) => SHEET.test(extOf(n))).map((n, i) => ({ id: i + 1, title: n.replace(/\.[^.]+$/, '').replace(/_/g, ' '), files: [{ name: n, path: n, order: '' }], audio: all.filter((x) => SOUND.test(extOf(x)) && stem(x) === stem(n)).map((x) => ({ name: x, title: x.replace(/\.[^.]+$/, '') })), marks: [], notes: [], people: {}, col: [], custom: [], tags: '' }));
    if (!songs.length) throw new Error('Darin sind keine Noten zu finden. Ist das eine Sicherung von MobileSheets?');
  }
  const get = (n) => { const k = n && n.key; if (k) return found.get(k); n = n.name || n; return found.get(n) || found.get(n.toLowerCase().normalize('NFC')); }, missing = []; for (const s of songs) { const l = s.files.filter((f) => SHEET.test(extOf(f.name))); s.lost = !l.length || l.some((f) => !get(f)); if (s.lost) missing.push(s.title); }
  return { songs, sets, get, missing, ink: ink && ink.info.all ? ink : null, sql: db ? db.db : null, db: !!db, sounds: songs.reduce((n, s) => n + s.audio.filter((a) => get(a)).length, 0) };
}
/** what a file looks like from outside, for looking into a backup that was not understood. A few bytes between the files are in it, which can hold parts of file names */
export async function describe(f, signal) {
  const hex = (d) => [...d].map((x) => x.toString(16).padStart(2, '0')).join(' '), n = {}, at = []; const CH = 4 << 20;
  for (let a = 0; a < Math.min(f.size, 256 << 20); a += CH) { STOP(signal); const d = await read(f, a, a + CH + 16); for (let i = 0; i < Math.min(CH, d.length - 16); i++) if (START[d[i]] && d[i] !== 0xff && d[i] !== 0x42) { const k = begins(d, i); if (k) { n[k] = (n[k] || 0) + 1; if (at.length < 6) at.push([k, a + i]); } } }
  const L = [`Endung ${extOf(f.name || '')}, ${f.size} Bytes`, 'Anfang ' + hex(await read(f, 0, 48)), 'Gefunden ' + (Object.entries(n).map((x) => x.join(' ')).join(', ') || 'nichts')]; for (const [k, p] of at) L.push(`${k} bei ${p}, davor ${hex(await read(f, p - 24, p))}`); return L.join('\n');
}

// ---------- into the files of Cantoro ----------
const MIME = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', bmp: 'image/bmp', mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', mp4: 'audio/mp4', '3gp': 'audio/3gpp', ogg: 'audio/ogg', oga: 'audio/ogg', opus: 'audio/ogg', wav: 'audio/wav', flac: 'audio/flac' };
const hash = (t) => { let a = 0x811c9dc5, b = 5381; for (let i = 0; i < t.length; i++) { a = Math.imul(a ^ t.charCodeAt(i), 0x01000193); b = (Math.imul(b, 33) + t.charCodeAt(i)) | 0; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
/** H: { store, folder, metaRead, imagesPdf, picture(blob) -> { w, h, data }, lists, saveLists, sounds, setlists, tell, signal } */
export async function takeOver(P, H) {
  const res = { pieces: 0, had: 0, books: 0, sounds: 0, sets: 0, failed: [] }, of = new Map(), seen = new Set(), had = async (kind, id) => seen.has(id) || (!!(await H.store.get(kind, id)) && !!seen.add(id)), now = Date.now(); let n = 0;
  // several songs out of one PDF: one piece with a mark for each of them, not a copy of the whole book each time
  const byFile = new Map(); for (const s of P.songs) { const f = s.files.length === 1 && extOf(s.files[0].name) === 'pdf' && (s.files[0].key || s.files[0].name.toLowerCase()); if (f) byFile.set(f, [...(byFile.get(f) || []), s]); }
  const put = async (rec, own) => { rec.meta = { own }; if (!Object.keys(own).length) delete rec.meta; try { await H.metaRead(rec); } catch (e) { /* later */ } await H.store.put('scores', rec); seen.add(rec.id); };
  const info = (s) => { const q = s.people, own = {}, a = (l) => [...new Set(l || [])].join(', '); if (a(q.composer)) own.composer = a(q.composer); if (a(q.artist)) { if (!own.composer) own.composer = a(q.artist); else own.arranger = a(q.artist); } if (a(q.genre)) own.genre = a(q.genre); if (a(q.year)) own.year = a(q.year); if (a(q.book)) own.publisher = a(q.book); const t = a([...String(s.tags || '').split(/[,;]/), ...(q.source || []), ...(q.group || []), ...(q.key || []).map((k) => 'Tonart ' + k), ...(s.custom || [])].map((x) => x.trim()).filter(Boolean)); if (t) own.tags = t; return own; };
  const base = (s, file, mime, data, name) => ({ name: (name || s.title).slice(0, 120), file, mime, data, added: now - n, opened: 0, fav: false, settings: {}, ann: {}, folder: (s.people && (s.people.col || []).length) ? '' : H.folder, ...(s.stars ? { stars: Math.max(1, Math.min(5, Math.round(s.stars))) } : {}), ...(s.lvl ? { lvl: Math.max(1, Math.min(5, Math.round(s.lvl))) } : {}), ...(s.people && s.people.col ? { col: [...new Set(s.people.col)] } : {}) });
  const clean = (t) => String(t).replace(/[\\/:*?"<>|\x00-\x1f]/g, '').trim().slice(0, 100) || 'Noten';
  async function extras(s) { // sound tracks, note, tempo
    const v = {}, tr = []; if (H.sounds) for (const a of s.audio) { const b = P.get(a); if (!b) continue; const id = 'a' + hash(a.name + b.size); if (!(await had('recordings', id))) { await H.store.put('recordings', { id, kind: 'audio', name: a.title, blob: new Blob([await b.arrayBuffer()], { type: MIME[extOf(a.name)] || 'audio/mpeg' }), mime: MIME[extOf(a.name)] || 'audio/mpeg', created: now }); seen.add(id); res.sounds++; } tr.push({ id, name: a.title }); }
    if (tr.length) { v.tracks = tr; v.audio = tr[0].id; v.audioName = tr[0].name; } if (s.notes.length) v.note = { t: s.notes.join('\n\n').slice(0, 4000), show: 1, s: 0 }; if (s.bpm) v.bpm = s.bpm; if (s.beats) v.beats = s.beats; const d = s.dur > 36000 ? s.dur / 1000 : s.dur; if (d >= 5 && d < 36000) v.dur = Math.round(d); return v;
  }
  // ---- what was drawn (js/msann.js)
  const by = H.ink !== false && P.ink ? P.ink.by : new Map(), isPic = (f) => /^(jpe?g|png|webp|gif|bmp)$/.test(extOf(f.name)); res.ink = 0; res.inkBad = 0;
  // page n of the song → file and page in it
  const spot = (files, n) => { for (let i = 0; i < files.length; i++) { const o = isPic(files[i]) ? [0] : pageOrder(files[i].order), len = o.length || files[i].count || (i === files.length - 1 ? Infinity : 1); if (n < len) return { i, p: o.length ? o[n] : n }; n -= len; } return null; };
  const sheets = (s) => s.files.filter((f) => SHEET.test(extOf(f.name)) && P.get(f)), sizes = async (f, L) => { try { return await H.sizes(P.get(f), isPic(f) ? 'pic' : extOf(f.name), L); } catch (e) { console.warn('Seitengröße', f.name, e); return new Map(); } };
  /** → [{ i: file, p: page, list, size }] */
  async function placed(s) { const files = sheets(s), G = new Map(), out = []; for (const A of by.get(s.id) || []) { const q = spot(files, A.page); if (!q) { res.inkBad++; continue; } const k = q.i + ' ' + q.p; if (!G.has(k)) G.set(k, { ...q, list: [] }); G.get(k).list.push(A); } for (const i of new Set([...G.values()].map((x) => x.i))) { const L = [...G.values()].filter((x) => x.i === i); if (!isPic(files[i]) && extOf(files[i].name) !== 'pdf') { res.inkBad += L.reduce((a, x) => a + x.list.length, 0); continue; } const z = await sizes(files[i], L.map((x) => x.p)); for (const x of L) { const size = z.get(x.p); if (size) out.push({ ...x, size, pic: isPic(files[i]) }); else res.inkBad += x.list.length; } } return out; }
  let K = null; if (by.size) { // the unit is the same everywhere: found from the pieces with the most drawings
    const L = []; for (const s of P.songs.filter((x) => by.has(x.id)).sort((a, b) => by.get(b.id).length - by.get(a.id).length).slice(0, 12)) { STOP(H.signal); for (const x of await placed(s)) L.push({ ...reach(x.list), w: x.size[0], h: x.size[1], pic: x.pic }); } res.inkBad = 0;
    const k = (l) => scaleOf(l, P.ink.info.max), a = k(L.filter((x) => !x.pic)), b = k(L.filter((x) => x.pic)); K = (pic) => (pic ? b ?? a : a ?? b); res.scale = [a, b];
  }
  /** the drawings of these songs into the pieces; at(file, page) → [piece, page in it] */
  async function draw(songs, at) {
    for (const s of songs) { if (!by.has(s.id)) continue; const all = by.get(s.id), ids = [...new Set(all.map((A) => A.layer).filter((x) => x != null))]; for (const x of await placed(s)) {
      const to = at(x.i, x.p), k = K(x.pic); if (!to || k == null) { res.inkBad += x.list.length; continue; } const [rec, p] = to; rec.view = rec.view || {}; rec.ann = rec.ann || {};
      const layer = (id) => { if (ids.length < 2 || id == null) return 0; const L = rec.view.layers || (rec.view.layers = [{ i: 0, n: 'Ebene 1' }]), n = P.ink.info.layers.get(id) || 'Ebene ' + (ids.indexOf(id) + 1); let q = L.find((y) => y.n === n); if (!q) { if (L.length === 1 && !L[0].ms) { L[0] = { i: 0, n, ms: 1 }; return 0; } q = { i: Math.max(...L.map((y) => y.i)) + 1, n }; L.push(q); } return q.i; };
      const l = onPage(x.list, x.size, k, layer); if (l.length) rec.ann[p] = [...(rec.ann[p] || []), ...l]; const lines = x.list.filter((A) => A.kind !== 'pen').length + x.list.filter((A) => A.kind === 'pen').reduce((a, A) => a + A.seg.length, 0); res.ink += l.length; res.inkBad += Math.max(0, lines - l.length);
    } }
  }
  /** a piece that was taken over before: collections and drawings it does not have yet */
  async function late(id0, songs, at) {
    const r = await H.store.get('scores', id0); if (!r) return; let c = false; const cols = [...new Set(songs.flatMap((s) => (s.people && s.people.col) || []))]; if (cols.length && !(r.in || []).length && (!r.folder || r.folder === H.folder)) { r.folder = ''; r.col = cols; c = true; }
    if (songs.some((s) => by.has(s.id))) { const R = [r]; for (let k = 1; k < 9; k++) { const q = await H.store.get('scores', id0 + '-' + k); if (!q) break; R.push(q); } const drawn = R.flatMap((q) => Object.values(q.ann || {}).filter(Array.isArray).flat()); if (!drawn.length || (H.again && drawn.every((a) => a.ms))) { for (const q of R) q.ann = {}; const n = res.ink; await draw(songs, (i, p) => at(R, i, p)); if (res.ink > n) { res.late = (res.late || 0) + 1; for (const q of R.slice(1)) await H.store.put('scores', q); c = true; } } else res.inkHad = true; }
    if (c) await H.store.put('scores', r);
  }
  const done = new Set();
  for (const s of P.songs) {
    STOP(H.signal); H.tell && H.tell(n++ / P.songs.length, s.title); if (done.has(s)) continue; done.add(s);
    try {
      const files = s.files.filter((f) => SHEET.test(extOf(f.name)) && P.get(f)), f0 = files[0]; if (!f0) { res.failed.push(s.title); continue; } const same = byFile.get(f0.key || f0.name.toLowerCase()) || [s], b0 = P.get(f0), id0 = 'ms' + hash(f0.name + '|' + b0.size + (same.length > 1 ? '' : '|' + s.title));
      if (same.length > 1 && files.length === 1) {
        same.forEach((q) => { done.add(q); of.set(q.id, { id: id0, name: q.title, mk: q.title.slice(0, 60) }); }); if (await had('scores', id0)) { res.had += same.length; await late(id0, same, (R, i, p) => [R[0], p]); continue; }
        const marks = []; let notes = [], tr = {}; for (const q of same) { const o = pageOrder(q.files[0].order), a = o.length ? o[0] : 0; marks.push({ n: q.title.slice(0, 60), p: a }); q.marks.forEach((m) => marks.push({ n: `${q.title}: ${m.n}`.slice(0, 60), p: o.length ? o[Math.min(o.length - 1, Math.max(0, m.p - 1))] : Math.max(0, m.p - 1) })); const e = await extras(q); if (e.note) notes.push(q.title + ': ' + e.note.t); if (e.tracks) tr = { tracks: [...(tr.tracks || []), ...e.tracks], audio: tr.audio || e.audio, audioName: tr.audioName || e.audioName }; }
        const rec = { id: id0, ...base({ people: { col: same.flatMap((q) => q.people.col || []) } }, clean(f0.name), 'application/pdf', await b0.arrayBuffer(), f0.name.replace(/\.pdf$/i, '').replace(/_/g, ' ')), view: { marks: marks.sort((a, b) => a.p - b.p), ...tr, ...(notes.length ? { note: { t: notes.join('\n\n').slice(0, 4000), show: 0, s: 0 } } : {}) } };
        const cs = [...new Set(same.flatMap((q) => q.people.composer || []))]; await draw(same, (i, p) => [rec, p]); await put(rec, cs.length === 1 ? { composer: cs[0] } : {}); res.books++; res.pieces += same.length; continue;
      }
      const joined = files.length > 1 && files.every(isPic), at = (R, i, p) => (joined ? [R[0], i] : R[i] ? [R[i], p] : null); of.set(s.id, { id: id0, name: s.title }); if (await had('scores', id0)) { res.had++; await late(id0, [s], at); continue; }
      const own = info(s), view = await extras(s), pics = files.filter((f) => /^(jpe?g|png|webp|gif|bmp)$/.test(extOf(f.name))); let k = 0;
      const jobs = joined ? ['pics'] : files, R = [];
      for (const f of jobs) {
        let rec; if (f === 'pics') { const L = []; for (const q of pics) L.push(await H.picture(P.get(q))); rec = base(s, clean(s.title) + '.pdf', 'application/pdf', await H.imagesPdf(L, { title: s.title, composer: own.composer || '' }).arrayBuffer()); }
        else { const e = extOf(f.name), txt = TEXT.test(e); rec = base(s, clean(txt || jobs.length < 2 ? s.title : s.title + ' ' + (k + 1)) + '.' + (txt && e !== 'txt' ? 'cho' : e), MIME[e] || (txt ? 'text/plain' : ''), await P.get(f).arrayBuffer(), k ? `${s.title} (${k + 1})` : ''); }
        const v = k ? {} : { ...view }, o = f === 'pics' ? [] : pageOrder(f.order); if (o.length && !(f.count && o.length === f.count && o.every((p, i) => p === i)) && extOf(f.name) === 'pdf') v.pages = o.map((p) => ({ p }));
        if (!k && s.marks.length) v.marks = s.marks.map((m) => ({ n: m.n, p: o.length ? o[Math.min(o.length - 1, Math.max(0, m.p - 1))] : Math.max(0, m.p - 1) })); if (Object.keys(v).length) rec.view = v; R.push({ id: k ? id0 + '-' + k : id0, ...(k ? { mp: id0 } : {}), ...rec }); k++;
      } await draw([s], (i, p) => at(R, i, p)); for (const r of R) await put(r, { ...own }); res.pieces++;
    } catch (e) { if (e.name === 'AbortError' || /quota/i.test(e.name + e.message)) throw e; console.warn('MobileSheets', s.title, e); res.failed.push(s.title); }
  }
  if (H.setlists && P.sets.length) { const L = H.lists(); for (const s of P.sets) { const items = s.items.map((i) => of.get(i)).filter(Boolean), id = 'lm' + hash(s.name + P.sets.indexOf(s)), at = L.findIndex((x) => x.id === id); if (!items.length || at >= 0) continue; L.push({ id, name: s.name.slice(0, 80), items: items.map((x) => ({ ...x })) }); res.sets++; } H.saveLists(L); }
  return res;
}
