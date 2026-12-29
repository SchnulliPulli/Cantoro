// Bars put right or confirmed in the check are sent to the maker's own store for training the recognition, in the background and
// without a login. Only with the consent given in the privacy notice (js/datenschutz.js), and only once ZIEL is filled in.
// The other side is cloudflare/worker.js, which checks everything again.
import { allLern, putLern } from './scanstore.js';

export const ZIEL = 'https://cantoro-paare.cantoro.workers.dev'; // address of the worker, e.g. https://cantoro-paare.NAME.workers.dev (see cloudflare/README.md)
const KEY = 'cantoro-ds', STAND = ZIEL ? 2 : 1; // 2: the notice speaks of the upload, too
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null') || {}; } catch (e) { return {}; } };
export const canGive = () => !!ZIEL;
export const asked = () => (read().v || 0) >= STAND;
export const gives = () => !!ZIEL && (read().v || 0) >= 2 && read().up === true;
export function decide(up) { localStorage.setItem(KEY, JSON.stringify({ v: STAND, up: !!(ZIEL && up), at: new Date().toISOString().slice(0, 10) })); if (gives()) soon(4000); }

const hex = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('');
const b64 = async (blob) => { const b = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
const MAX = { n: 30, size: 1_500_000 }, LAST = { n: 30, size: 60_000 }; // what is sent while the page closes must be below 64 KB

/** the next parcel: { list: the pairs, text: what is sent }; ready made for the moment the page is closed */
async function parcel(open, { n, size }) {
  const list = [], out = []; let sum = 60;
  for (const r of open) {
    if (r.blob.size * 1.4 + 600 > size - sum) { if (out.length || size > 1e6 && r.blob.size < 380_000) { if (out.length) break; } else continue; }
    const { blob, old, up, id, at, ...q } = r, o = { ...q, id: await hex(id), at: Math.round(at / 60000) * 60000, old: old || null, png: await b64(blob) }, l = JSON.stringify(o).length + 1;
    if (sum + l > size) { if (out.length) break; continue; } sum += l; list.push(r); out.push(o); if (out.length >= n) break;
  }
  return out.length ? { list, text: JSON.stringify({ format: 'cantoro-paare', v: 1, paare: out }) } : null;
}
// bars a language model has read are marked. An older worker drops the mark, so they wait until it says that it knows it
let kann = null; // what the worker already knows: bars read by an AI (ki), bars of handwritten sheets (hand)
const known = async () => { if (!kann) try { const r = await fetch(ZIEL.replace(/\/$/, '') + '/', { mode: 'cors', credentials: 'omit', referrerPolicy: 'origin', cache: 'no-store' }); if (r.ok) kann = await r.json(); } catch (e) { /* asked again next time */ } return kann || {}; };
const openOnes = async () => { const l = (await allLern()).filter((r) => r.up !== r.at && r.up !== -1); if (!l.some((r) => r.by || r.hand)) return l; const k = await known(); return l.filter((r) => (!r.by || k.ki === true) && (!r.hand || k.hand === true)); };
const send = (text, keepalive = false) => fetch(ZIEL.replace(/\/$/, '') + '/paare', { method: 'POST', body: text, headers: { 'Content-Type': 'text/plain' }, mode: 'cors', credentials: 'omit', referrerPolicy: 'origin', cache: 'no-store', keepalive });
// marks what has arrived; a bar put right again in the meantime counts as new
async function done(list, bad = []) { const now = new Map((await allLern()).map((r) => [r.id, r])); await putLern(list.map((r, i) => [r, i]).filter(([r]) => now.has(r.id) && now.get(r.id).at === r.at).map(([r, i]) => ({ ...now.get(r.id), up: bad.includes(i) ? -1 : r.at }))); }

let timer = 0, busy = false, wait = 60_000, ready = null;
export function soon(ms = 8000) { if (!gives()) return; clearTimeout(timer); timer = setTimeout(run, ms); }
async function run() {
  if (busy || !gives()) return; if (navigator.onLine === false) return; busy = true; // tried again as soon as there is a network
  try {
    for (let k = 0; k < 12 && gives(); k++) {
      const p = await parcel(await openOnes(), MAX); if (!p) break;
      const r = await send(p.text); if (r.status === 400) { await done(p.list, p.list.map((_, i) => i)); continue; } if (!r.ok) throw new Error(String(r.status));
      await done(p.list, (await r.json()).abgelehnt || []); wait = 60_000; await new Promise((q) => setTimeout(q, 3500));
    }
    await prepare();
  } catch (e) { wait = Math.min(wait * 3, 6 * 3600_000); soon(wait); } finally { busy = false; }
}
async function prepare() { ready = gives() ? await parcel(await openOnes(), LAST).catch(() => null) : null; }
/** new pairs are there */
export function fresh() { if (!gives()) return; prepare(); soon(20_000); }
export function start() {
  if (!ZIEL) return; soon(25_000); setInterval(() => soon(0), 15 * 60_000); addEventListener('online', () => soon(5000));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'hidden' || busy || !ready || !gives()) return; const p = ready; ready = null; send(p.text, true).then(async (r) => { if (r.ok) await done(p.list, (await r.json()).abgelehnt || []); }).catch(() => {}); });
}
