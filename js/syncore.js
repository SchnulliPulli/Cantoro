// Two-way sync between this device and a storage (Google Drive, NAS via WebDAV or Synology).
// Pure logic, no browser APIs: the storage ("backend") and this device's data ("local") are passed in.
//
// The storage holds the data as readable files (Bibliothek/…, Notensatz/…, Aufnahmen/…) plus
// cantoro-sync.json: one entry per item with its hash, change time, file path and small metadata.
// Each device remembers per item the local and remote hash of its last sync ("base"); comparing
// both sides with it tells who changed what (three-way merge):
//   only here changed   → upload (or delete there)
//   only there changed  → take over (or delete here)
//   both changed        → the newer change wins; lists (tabs, folders) are merged
// A device syncing for the first time takes everything over and never deletes or overwrites.

export const INDEX = 'cantoro-sync.json';
export const enc = new TextEncoder();

export function sig(u8) { let h = 0x811c9dc5; for (let i = 0; i < u8.length; i++) { h ^= u8[i]; h = Math.imul(h, 0x01000193); } return u8.length + ':' + (h >>> 0).toString(36); }
// JSON with sorted keys: equal data gives an equal hash on every device
export function canon(v) {
  if (Array.isArray(v)) return '[' + v.map((x) => (x === undefined ? 'null' : canon(x))).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
  return JSON.stringify(v === undefined ? null : v);
}
export const hashItem = (meta, dh) => sig(enc.encode(canon(meta === undefined ? null : meta))) + '|' + (dh || '');
export const kindOf = (k) => (k.startsWith('p:') ? 'piece' : k.startsWith('d:') ? 'doc' : k.startsWith('r:') ? 'rec' : k.startsWith('ls:') ? 'ls' : /^s[op]?:/.test(k) ? 'scan' : k);

/** so many pieces gone at once is hardly meant: an accident, a broken storage or somebody else at the device */
export const tooMany = (gone, all) => gone >= 8 && gone > all * 0.25;

export async function readIndex(B) {
  const b = await B.get(INDEX);
  if (!b) return null;
  const j = JSON.parse(typeof b === 'string' ? b : await b.text());
  if (j.app !== 'cantoro') throw new Error('cantoro-sync.json gehört nicht zu Cantoro');
  j.items = j.items || {}; j.devices = j.devices || {};
  return j;
}

// a free file path in the storage: same name for another item → "name [key].ext"
function freePath(want, k, used) {
  const other = used.get(want);
  if (!other || other === k) return want;
  const m = /^(.*?)(\.[^./]+(?:\.json)?)?$/.exec(want);
  return `${m[1]} [${k.replace(/^[a-z]+:/, '')}]${m[2] || ''}`;
}

/**
 * @param o.backend  { get(path) → Blob|string|null, put(path, data, type), del(path) }
 * @param o.local    { items() → Map(key → { h, meta, dh?, path?, type?, getData?() }),
 *                     apply(key, remoteEntry, bytes|null, localItem), remove(key), merge?(key, localItem, remoteEntry) → meta|null }
 * @param o.base     { items: { key: { l, r } } } of the last sync with this storage, or null (first time)
 * @param o.skip     key → true: neither sent nor fetched nor deleted
 * @param o.device   { id, name }
 * @param o.gone     many pieces have disappeared: undefined → stop with an error (e.many), 'delete' → delete them everywhere, 'keep' → bring them back
 * @param o.localChangedAt  time of the last change on this device (wins against an older remote change)
 */
export async function syncRun(o) {
  const B = o.backend, L = o.local, now = o.now || Date.now;
  const loaded = await readIndex(B);
  const remote = loaded || { app: 'cantoro', v: 1, rev: 0, at: 0, devices: {}, items: {} };
  const startRev = remote.rev || 0;
  const first = !o.base;
  const bItems = { ...((o.base && o.base.items) || {}) };
  const loc = await L.items();
  if (o.gone !== 'delete') {
    const all = Object.keys(bItems).filter((k) => k.startsWith('p:') && !(o.skip && o.skip(k))), here = all.filter((k) => !loc.has(k) && remote.items[k]), there = all.filter((k) => loc.has(k) && !remote.items[k]);
    if (o.gone === 'keep') for (const k of [...here, ...there]) delete bItems[k]; // as if never synced: what one side still has comes to the other
    else if (tooMany(here.length, all.length) || tooMany(there.length, all.length)) { const e = new Error('Angehalten: Auf einmal fehlen viele Stücke'); e.many = { here: here.length, there: there.length }; throw e; }
  }
  const nb = {};
  const res = { pushed: 0, pulled: 0, removedHere: 0, removedThere: 0, conflicts: 0, kinds: new Set(), errors: [] };
  const used = new Map();
  for (const [k, R] of Object.entries(remote.items)) if (R.path) used.set(R.path, k);
  const reread = []; // keys whose local hash must be read again after taking them over
  let dirty = false;
  // the tab list last: it may only name tabs that are already here
  const keys = [...new Set([...loc.keys(), ...Object.keys(remote.items), ...Object.keys(bItems)])].sort((a, b) => (a === 'tabs') - (b === 'tabs'));

  // the layout of the files was changed on this device (or on none): then files with unchanged content move, too. When it was
  // changed on another one, this device learns that first and leaves the files alone
  const kS = 'ls:cantoro-songdirs', hS = (loc.get(kS) || {}).h, mayMove = hS === (remote.items[kS] || {}).h || hS !== (bItems[kS] || {}).l && !!hS;
  const moved = (l, R) => mayMove && l.path.startsWith('Lieder/') !== R.path.startsWith('Lieder/');
  const push = async (k, l, R, meta = l && l.meta, h = l && l.h) => {
    if (!l && meta === undefined) {
      if (R && R.path) { try { await B.del(R.path); } catch (e) { /* gone already */ } used.delete(R.path); }
      delete remote.items[k]; dirty = true; res.removedThere++;
      return;
    }
    let path;
    if (l && l.path) {
      path = freePath(l.path, k, used);
      if (!R || R.dh !== l.dh || R.path !== path) await B.put(path, await l.getData(), l.type);
      if (R && R.path && R.path !== path) { try { await B.del(R.path); } catch (e) { /* ignore */ } used.delete(R.path); }
      used.set(path, k);
    }
    // t = when it was changed (not when it was uploaded): an older edit synced late must not beat a newer one
    remote.items[k] = { h, t: Math.min(now(), o.localChangedAt || Infinity), dh: (l && l.dh) || undefined, path, meta, dev: o.device && o.device.id };
    dirty = true; res.pushed++; res.kinds.add(kindOf(k));
  };
  const pull = async (k, l, R) => {
    if (!R) { await L.remove(k); res.removedHere++; res.kinds.add(kindOf(k)); reread.push(k); return true; }
    let data = null;
    if (R.path && (!l || l.dh !== R.dh)) {
      const b = await B.get(R.path);
      if (!b) { res.errors.push(R.path + ' fehlt im Speicher'); return false; }
      data = typeof b === 'string' ? enc.encode(b) : new Uint8Array(await b.arrayBuffer());
    }
    await L.apply(k, R, data, l);
    res.pulled++; res.kinds.add(kindOf(k)); reread.push(k);
    return true;
  };

  for (const k of keys) {
    const l = loc.get(k), R = remote.items[k], b = bItems[k];
    if (o.skip && o.skip(k)) { if (b) nb[k] = b; continue; } // this device leaves these alone
    const Lh = l ? l.h : null, Rh = R ? R.h : null;
    if (Lh === Rh) {
      if (Lh) nb[k] = { l: Lh, r: Rh };
      // the same content, only the file has a new kind of name now (pictures of scans, see scanstore.js)
      if (Lh && l.path && R.path && (R.path + '.scan' === l.path || moved(l, R))) try { await push(k, l, R); } catch (e) { if (e && e.fatal) throw e; res.errors.push(`${k}: ${e && e.message}`); }
      continue;
    }
    let act;
    if (!b) act = !l ? 'pull' : !R ? 'push' : first ? 'first' : 'conflict';
    else {
      const lc = Lh !== b.l, rc = Rh !== b.r;
      if (!lc && !rc) { nb[k] = b; continue; }
      act = lc && !rc ? 'push' : rc && !lc ? 'pull' : !l ? 'pull' : !R ? 'push' : 'conflict';
    }
    try {
      if (act === 'first' || act === 'conflict') {
        if (act === 'conflict') res.conflicts++;
        const m = l && R && L.merge ? L.merge(k, l, R) : null;
        if (m) {
          // lists: both sides' entries are kept
          const h = hashItem(m);
          await L.apply(k, { ...R, meta: m, h }, null, l);
          await push(k, null, R, m, h);
          reread.push(k); res.kinds.add(kindOf(k));
          nb[k] = { l: null, r: h };
          continue;
        }
        // a new device takes the stored state; otherwise the newer change wins
        act = act === 'first' || (R.t || 0) >= (o.localChangedAt || 0) ? 'pull' : 'push';
      }
      if (act === 'push') { await push(k, l, R); nb[k] = l ? { l: Lh, r: Lh } : undefined; if (!l) delete nb[k]; }
      else if (await pull(k, l, R)) nb[k] = { l: null, r: Rh };
      else if (b) nb[k] = b;
    } catch (e) {
      if (e && e.fatal) throw e;
      res.errors.push(`${k}: ${e && e.message}`);
      if (b) nb[k] = b;
    }
  }
  // what the taken-over items look like here (their local hash can differ from the remote one)
  if (reread.length) {
    const loc2 = await L.items();
    for (const k of reread) {
      const l2 = loc2.get(k);
      if (!nb[k]) continue;
      if (!l2 && !remote.items[k]) { delete nb[k]; continue; }
      nb[k] = { l: l2 ? l2.h : null, r: remote.items[k] ? remote.items[k].h : null };
    }
  }
  if (dirty) {
    // someone else wrote in the meantime: their index must not be lost – the caller runs again
    const again = loaded ? await readIndex(B) : null;
    if (again && (again.rev || 0) !== startRev) { const e = new Error('Ein anderes Gerät gleicht gerade ab'); e.retry = true; throw e; }
    remote.rev = startRev + 1; remote.at = now();
    if (o.device) remote.devices[o.device.id] = { name: o.device.name, last: now() };
    await B.put(INDEX, JSON.stringify(remote), 'application/json');
  }
  return { base: { items: nb, rev: remote.rev, at: now() }, res, devices: remote.devices, rev: remote.rev };
}
