// The practice plan: hard places come back the next day, and then after longer and longer breaks until they are learnt.
// Kept as [{ id: piece, name, a, b: bars counted from 1, step, due: 'YYYY-MM-DD', seen: day of the last judgement, own }].
import { problemSpots } from './smart.js';
const KEY = 'cantoro-ueplan', MAX = 60, NEW = 3; // new places per piece and day: more would only discourage
export const STEPS = [1, 3, 7, 14, 30];
export const dayOf = (t = Date.now(), add = 0) => { const d = new Date(t); d.setDate(d.getDate() + add); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const load = () => { try { const l = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(l) ? l.filter((x) => x && x.id && x.a > 0 && x.b >= x.a) : []; } catch (e) { return []; } };
export const keep = (l) => { try { localStorage.setItem(KEY, JSON.stringify(l.slice(-MAX))); window.dispatchEvent(new CustomEvent('cantoro-data', { detail: { store: 'ueplan' } })); } catch (e) { /* full, or a test */ } };
const meets = (x, a, b) => x.a <= b && a <= x.b;
/** what is to be practised today, the longest waiting first */
export const due = (l, day = dayOf()) => l.filter((x) => x.due <= day).sort((x, y) => (x.due < y.due ? -1 : x.due > y.due ? 1 : x.a - y.a));
/** how often right, how often wrong since `from`. Both: { bar counted from 0: { ok, wrong, missed } } */
export function since(now, from) { const out = {}; for (const [m, s] of Object.entries(now || {})) { const o = (from && from[m]) || { ok: 0, wrong: 0, missed: 0 }, d = { ok: s.ok - o.ok, wrong: s.wrong - o.wrong, missed: s.missed - o.missed }; if (d.ok < 0 || d.wrong < 0 || d.missed < 0) out[m] = { ...s }; else if (d.ok + d.wrong + d.missed) out[m] = d; } return out; }
/** a place the singer or player chose: it comes back tomorrow */
export function mark(l, piece, a, b, day = dayOf(), next = dayOf(Date.now(), 1)) { const rest = l.filter((x) => !(x.id === piece.id && x.a >= a && x.b <= b)); return [...rest, { id: piece.id, name: piece.name, a, b, step: 0, due: next, seen: day, own: 1 }]; }
/** judges the places that were due and notes new ones. S: what happened in this run (since). Returns { list, up, again, done, fresh } */
export function judge(l, piece, S, t = Date.now()) {
  const day = dayOf(t), R = { list: l.map((x) => ({ ...x })), up: [], again: [], done: [], fresh: [] };
  for (const x of R.list) {
    if (x.id !== piece.id || x.due > day || x.seen === day) continue; let ok = 0, bad = 0, n = 0;
    for (let m = x.a - 1; m < x.b; m++) { const s = S[m]; if (!s) continue; n++; ok += s.ok; bad += s.wrong + s.missed; }
    if (n * 2 < x.b - x.a + 1 || ok + bad < 4) continue; // only touched, not practised
    x.seen = day; if (ok / (ok + bad) >= 0.9) { x.step++; if (x.step >= STEPS.length) { x.out = 1; R.done.push(x); } else { x.due = dayOf(t, STEPS[x.step]); R.up.push(x); } } else { x.step = 0; x.due = dayOf(t, 1); R.again.push(x); }
  }
  R.list = R.list.filter((x) => !x.out); let room = NEW - R.list.filter((x) => x.id === piece.id && !x.own && x.born === day).length;
  for (const s of problemSpots(S)) { if (room <= 0) break; if (R.list.some((x) => x.id === piece.id && meets(x, s.a, s.b)) || R.done.some((x) => meets(x, s.a, s.b))) continue; const x = { id: piece.id, name: piece.name, a: s.a, b: s.b, step: 0, due: dayOf(t, 1), seen: day, born: day }; R.list.push(x); R.fresh.push(x); room--; }
  return R;
}
export const bars = (x) => (x.a === x.b ? `Takt ${x.a}` : `Takt ${x.a}–${x.b}`);
const when = (d) => { const n = Math.round((new Date(d + 'T12:00') - new Date(dayOf() + 'T12:00')) / 864e5); return n <= 0 ? 'heute' : n === 1 ? 'morgen' : n < 7 ? `in ${n} Tagen` : n < 14 ? 'in einer Woche' : `in ${Math.round(n / 7)} Wochen`; };

/** H: { score, settings, save, piece() the open one or null, go(x) opens it with the loop, dialog, toast, esc, ico, names() -> Map id -> name, changed() } */
export function setupPlan(H) {
  const { esc, ico } = H; let from = null, key = '';
  const copy = (s) => JSON.parse(JSON.stringify(s || {})), on = () => H.settings.uePlan !== false;
  /** another piece is open: from here on it is counted anew */
  function opened() { const p = H.piece(); key = p ? p.id : ''; from = copy(H.score.measStats); }
  /** the music has stopped */
  function rest() {
    const p = H.piece(); if (!on() || !p || p.id !== key || !from) return; const S = since(H.score.measStats, from); if (!Object.keys(S).length) return; const l = load(), R = judge(l, p, S);
    if (!(R.up.length || R.again.length || R.done.length || R.fresh.length)) return; from = copy(H.score.measStats); keep(R.list); H.changed();
    const x = R.done[0] || R.up[0] || R.again[0] || R.fresh[0], more = R.fresh.length > 1 && x === R.fresh[0] ? ` und ${R.fresh.length - 1} weitere` : '';
    setTimeout(() => H.toast(R.done[0] ? `${bars(x)} sitzt. Aus dem Übe-Plan genommen.` : R.up[0] ? `${bars(x)} klappt! Kommt ${when(x.due)} wieder.` : `${bars(x)}${more} ${R.fresh.length > 1 && more ? 'kommen' : 'kommt'} morgen wieder dran.`, 3200), 1200);
  }
  function add(a, b) { const p = H.piece(); if (!p) { H.toast('Lege das Stück zuerst in den Dateien ab, dann lässt sich die Stelle merken.', 3200); return; } keep(mark(load(), p, a, b)); H.changed(); H.toast(`${bars({ a, b })} kommt morgen wieder dran.`, 2400); }
  const known = async (l) => { const N = await H.names(); return l.filter((x) => N.has(x.id)).map((x) => ({ ...x, name: N.get(x.id) })); };
  const row = (x, i, now) => `<div class="item up-r" data-i="${i}"><span class="ic">${ico('repeat')}</span><div class="tx"><div class="t1">${esc(x.name)}</div><div class="t2">${bars(x)}${now ? '' : ' · ' + when(x.due)}</div></div><button class="go-on" data-go>${ico('play')} Üben</button><button class="act" data-del title="Aus dem Übe-Plan nehmen" aria-label="Aus dem Übe-Plan nehmen">${ico('x')}</button></div>`;
  /** the whole plan in a window */
  async function show() {
    let L = await known(load()); const d = H.dialog('Übe-Plan', '<p class="muted small">Stellen, die beim Mitspielen oder Mitsingen nicht geklappt haben, kommen am nächsten Tag wieder. Klappen sie, werden die Abstände länger, bis sie sitzen.</p><div class="up-l"></div><label class="sw"><input type="checkbox" data-on><span>Schwere Stellen von selbst merken</span></label>', () => { });
    d.classList.add('up-dlg'); d.querySelector('[data-x]').remove(); d.querySelector('[data-ok]').textContent = 'Fertig'; const c = d.querySelector('[data-on]'); c.checked = on(); c.onchange = () => { H.settings.uePlan = c.checked; H.save(); };
    const draw = () => { const T = due(L), W = L.filter((x) => !T.includes(x)).sort((x, y) => (x.due < y.due ? -1 : 1)); L = [...T, ...W]; d.querySelector('.up-l').innerHTML = L.length ? (T.length ? '<p class="rg-t">Heute</p>' : '') + L.map((x, i) => (i === T.length ? '<p class="rg-t">Später</p>' : '') + row(x, i, i < T.length)).join('') : '<p class="muted">Noch keine Stelle gemerkt. In Üben kannst du unter „Schleife“ auch selbst eine merken.</p>'; }; draw();
    d.querySelector('.up-l').onclick = (e) => { const r = e.target.closest('.up-r'); if (!r) return; const x = L[+r.dataset.i]; if (e.target.closest('[data-del]')) { drop(x); L = L.filter((q) => q !== x); draw(); } else if (e.target.closest('[data-go]')) { d.remove(); H.go(x); } };
  }
  const drop = (x) => { keep(load().filter((q) => !(q.id === x.id && q.a === x.a && q.b === x.b))); H.changed(); };
  /** the line above the history: what is due today. Nothing due: nothing there */
  async function strip(box) {
    const T = due(await known(load())); box.querySelector('.up-s')?.remove(); if (!T.length) return; const el = document.createElement('div'); el.className = 'item up-s'; const x = T[0];
    el.innerHTML = `<span class="ic">${ico('repeat')}</span><div class="tx"><div class="t1">Heute üben: ${T.length === 1 ? 'eine Stelle' : T.length + ' Stellen'}</div><div class="t2">${esc(x.name)}, ${bars(x)}${T.length > 1 ? ' …' : ''}</div></div><button class="go-on">${ico('play')} Üben</button>`;
    el.onclick = (e) => { if (e.target.closest('.go-on')) H.go(x); else show(); }; box.querySelector('.up-s')?.remove(); box.prepend(el);
  }
  return { go: H.go, opened, rest, add, show, strip, next: async () => due(await known(load()))[0] || null };
}
