// What was open last: pieces and set lists, newest first. Kept as [{ t: 'p', id, at } | { t: 's', id, name, i, n, of, song, at }].
const KEY = 'cantoro-verlauf', MAX = 80;
const load = () => { try { const l = JSON.parse(localStorage.getItem(KEY) || 'null'); return Array.isArray(l) ? l : null; } catch (e) { return null; } };
const same = (a, b) => a.t === b.t && a.id === b.id && (a.id !== 'tmp' || a.name === b.name);
/** the entries that still exist, with names. Without a history of its own the pieces tell when they were opened */
export function entries(log, recs, lists) {
  const R = new Map(recs.map((r) => [r.id, r])), L = new Map(lists.map((s) => [s.id, s])), l = log || recs.filter((r) => r.sung || r.opened > r.added).map((r) => ({ t: 'p', id: r.id, at: r.sung || r.opened })).sort((a, b) => b.at - a.at).slice(0, MAX);
  return l.map((x) => (x.t === 'p' ? R.has(x.id) && { ...x, name: R.get(x.id).name, rec: R.get(x.id) } : x.id === 'tmp' ? (x.items || []).some((q) => R.has(q.id)) && x : L.has(x.id) && { ...x, name: L.get(x.id).name })).filter(Boolean);
}
const day = (t) => { const d = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5); return d < 1 ? 'Heute' : d === 1 ? 'Gestern' : d < 7 ? 'Diese Woche' : d < 31 ? 'Letzte Wochen' : 'Früher'; };

export function setupVerlauf({ box, esc, ico, pop, toast, row, lists, open, edit }) {
  let all = []; const put = (l) => { try { localStorage.setItem(KEY, JSON.stringify(l.slice(0, MAX))); } catch (e) { /* full */ } };
  const now = (recs) => entries(load(), recs, lists()), base = () => load() || entries(null, all, []).map(({ t, id, at }) => ({ t, id, at }));
  function add(x) { const n = { ...x, at: Date.now() }; put([n, ...base().filter((q) => !same(q, n))]); }
  const drop = (x) => { put(base().filter((q) => !same(q, x))); draw(all); };
  function draw(recs) {
    all = recs; const L = now(recs); let h = ''; box.replaceChildren();
    if (!L.length) { box.innerHTML = '<p class="muted small">Hier stehen die Stücke und Setlisten, die du geöffnet hast, das letzte zuerst.</p>'; return; }
    for (const x of L) {
      const t = day(x.at); if (t !== h) { h = t; const p = document.createElement('p'); p.className = 'rg-t'; p.textContent = t; box.append(p); }
      if (x.t === 'p') { box.append(row(x.rec)); continue; }
      const el = document.createElement('div'); el.className = 'item'; el.dataset.set = x.id; el.innerHTML = `<span class="ic">${ico('rows')}</span><div class="tx"><div class="t1">${esc(x.name)}</div><div class="t2">Setliste · ${x.n} von ${x.of}: ${esc(x.song || '')}</div></div><button class="go-on" data-a="go">${ico('play')} Weiter</button><button class="act" data-a="more" title="Mehr">⋯</button>`;
      el.onclick = (e) => { const b = e.target.closest('[data-a=more]'); if (b) pop(b, [['play', 'Weiter bei „' + esc(x.song || '') + '“', '', () => open(x)], ['prev', 'Von vorn beginnen', '', () => open(x, true)], ...(x.id !== 'tmp' ? [['pen', 'Setliste ansehen, ändern', '', () => edit(x.id)]] : []), ['x', 'Aus dem Verlauf nehmen', '', () => drop(x)]]); else open(x); }; box.append(el);
    }
    const c = document.createElement('button'); c.className = 'btn'; c.innerHTML = `${ico('trash')} Verlauf leeren`; c.onclick = () => { if (confirm('Verlauf leeren? Stücke und Setlisten bleiben erhalten.')) { put([]); draw(all); toast('Verlauf geleert.', 1400); } }; box.append(c);
  }
  return { add, draw, last: (recs) => { all = recs; return now(recs)[0] || null; }, go: open };
}
