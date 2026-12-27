// Search in IMSLP / Petrucci Music Library (free sheet music). Only runs when the user searches.
// 1. IMSLP, asked by our worker because it does not answer other pages; 2. else Wikidata, which knows the
// IMSLP pages of many works; 3. else a link to the search page. The scores themselves are loaded on imslp.org
// (their terms must be accepted there); back in Cantoro one tap opens the PDF.
import { ZIEL } from './spende.js';
const IM = 'https://imslp.org/', WD = 'https://www.wikidata.org/w/api.php';
export const pageUrl = (t) => IM + 'wiki/' + encodeURIComponent(t.replace(/ /g, '_')).replace(/%2F/g, '/').replace(/%2C/g, ',').replace(/%3A/g, ':');
export const searchUrl = (q) => IM + 'index.php?title=Special:Search&fulltext=Search&search=' + encodeURIComponent(q);
// "Selig sind die Toten, Op.115 (Mendelssohn, Felix)" -> title and composer
export function split(t) { const m = /^(.*?)\s*\(([^()]*,[^()]*)\)\s*$/.exec(t); return m ? { title: m[1], by: m[2].split(',').map((x) => x.trim()).reverse().join(' ') } : { title: t.replace(/^Category:/, ''), by: '' }; }

async function ask(url, p, signal) {
  const u = new URL(url); Object.entries({ ...p, format: 'json', origin: '*' }).forEach(([k, v]) => u.searchParams.set(k, v));
  const r = await fetch(u, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const j = await r.json(); if (j.error) throw new Error(j.error.info || 'Fehler'); return j;
}
// the worker of this app (cloudflare/worker.js) asks IMSLP for us; an older worker does not know the question
let off = false;
async function viaWorker(way, q, signal) {
  const r = await fetch(`${ZIEL}${way}?q=${encodeURIComponent(q)}`, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (r.status === 404) off = true; if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json();
}
async function viaWikidata(q, signal) {
  const [a, b] = await Promise.all([
    ask(WD, { action: 'query', list: 'search', srsearch: `${q} haswbstatement:P839`, srlimit: '40' }, signal),
    ask(WD, { action: 'wbsearchentities', search: q, language: 'de', uselang: 'de', limit: '20' }, signal).catch(() => ({ search: [] })),
  ]);
  const ids = [...new Set([...a.query.search.map((s) => s.title), ...b.search.map((s) => s.id)])].slice(0, 50); if (!ids.length) return [];
  const e = (await ask(WD, { action: 'wbgetentities', ids: ids.join('|'), props: 'claims|labels', languages: 'de|en' }, signal)).entities;
  return ids.flatMap((id) => {
    const c = e[id] && e[id].claims && e[id].claims.P839; if (!c) return [];
    const v = c[0].mainsnak.datavalue && c[0].mainsnak.datavalue.value; if (!v) return [];
    const t = v.replace(/_/g, ' '), l = e[id].labels || {}, n = (l.de || l.en || {}).value, s = split(t);
    return [/^Category:/.test(t) ? { title: n || s.title, by: '', all: true, url: pageUrl(t) } : { ...s, also: n && n !== s.title ? n : '', url: pageUrl(t) }];
  });
}
// -> { list: [{title, by, also, all, url, page}], from: 'imslp' | 'wikidata' }
export async function searchImslp(q, signal) {
  if (ZIEL && !off) {
    try { return { list: (await viaWorker('/noten', q, signal)).werke.map((t) => ({ ...split(t), page: t, url: pageUrl(t) })), from: 'imslp' }; } catch (e) { if (e.name === 'AbortError') throw e; }
  }
  return { list: await viaWikidata(q, signal), from: 'wikidata' };
}
const PART = [[/^Full Scores/, 'Partituren'], [/^Vocal Scores/, 'Klavierauszüge'], [/^Piano Scores/, 'Klavierauszüge'], [/^Parts/, 'Einzelstimmen'], [/^Arrangements/, 'Bearbeitungen'], [/^Librett/, 'Texte'], [/^Scores and Parts/, 'Noten'], [/^Scores/, 'Partituren'], [/^(Sketches|Manuscripts|Autograph)/, 'Handschriften']];
/** the editions of a work, in groups: [[name, [{nr, name, info, url}]]] */
export async function editions(page, signal) {
  const l = (await viaWorker('/noten/werk', page, signal)).ausgaben, G = new Map();
  for (const a of l) {
    const [h, ...sub] = a.teil.split(' · '), g = (PART.find(([r]) => r.test(h)) || [0, h || 'Noten'])[1]; if (!G.has(g)) G.set(g, []);
    G.get(g).push({ nr: a.nr, name: a.name.replace(/^Complete Score\b/, 'Ganzes Werk').replace(/^Complete Parts\b/, 'Alle Stimmen'), info: [sub.join(' · '), a.seiten + (a.seiten === 1 ? ' Seite' : ' Seiten'), a.mb ? String(a.mb).replace('.', ',') + ' MB' : ''].filter(Boolean).join(' · '), url: IM + 'wiki/Special:ImagefromIndex/' + a.nr });
  }
  return [...G];
}

// ----- the way back: which score was opened on imslp.org -----
const WAIT = 'cantoro-imslp';
export const waiting = () => { try { const w = JSON.parse(localStorage.getItem(WAIT)); return w && Date.now() - w.at < 3600e3 ? w : null; } catch (e) { return null; } };
export const letGo = () => localStorage.removeItem(WAIT);
/** the search and its results. H: { form, input, box, esc, ico, open(files) } */
export function setupImslp({ form, input, box, esc, ico, open }) {
  let run = null, card = null;
  async function search(q) {
    q = q.trim(); if (!q) return; input.value = q; if (run) run.abort(); const me = (run = new AbortController());
    const more = `<p class="small"><a href="${esc(searchUrl(q))}" data-work="" target="_blank" rel="noopener noreferrer">„${esc(q)}“ direkt auf imslp.org suchen</a></p>`; box.innerHTML = '<p class="muted small">Sucht …</p>'; const stop = setTimeout(() => me.abort(), 15000);
    try {
      const { list, from } = await searchImslp(q, me.signal); if (run !== me) return;
      box.innerHTML = (list.length ? list.map((r) => `<div class="im-w"><a class="im-row" href="${esc(r.url)}" data-work="${esc(r.title)}" data-by="${esc(r.by)}"${r.page ? ` data-page="${esc(r.page)}" aria-expanded="false"` : ''} target="_blank" rel="noopener noreferrer"><b>${esc(r.title)}</b><small>${esc([r.by, r.also, r.all ? 'Alle Werke' : ''].filter(Boolean).join(' · '))}</small></a></div>`).join('') : '<p class="muted small">Hier nichts gefunden. Versuche den Originaltitel oder den Komponisten.</p>') + (from === 'wikidata' ? '<p class="muted small">Gefunden über Wikidata, dort sind nicht alle Werke verzeichnet.</p>' : '') + more;
    } catch (e) { if (run === me) box.innerHTML = `<p class="muted small">${navigator.onLine === false ? 'Dafür ist eine Internetverbindung nötig.' : 'Die Suche ist gerade nicht erreichbar.'}</p>` + more; } finally { clearTimeout(stop); }
  }
  async function unfold(a) {
    const w = a.parentElement, old = w.querySelector('.im-ed'); if (old) { old.remove(); a.setAttribute('aria-expanded', 'false'); return; }
    const d = document.createElement('div'); d.className = 'im-ed'; d.innerHTML = '<p class="muted small">Lädt die Ausgaben …</p>'; w.append(d); a.setAttribute('aria-expanded', 'true');
    const { work, by } = a.dataset, page = `<p class="small"><a href="${esc(a.href)}" data-work="${esc(work)}" data-by="${esc(by)}" target="_blank" rel="noopener noreferrer">Seite des Werks auf imslp.org</a></p>`;
    try {
      const G = await editions(a.dataset.page, AbortSignal.timeout(20000));
      d.innerHTML = (G.length ? G.map(([g, l], i) => `<details${i ? '' : ' open'}><summary>${esc(g)} <small>${l.length}</small></summary>${l.map((x) => `<a class="im-pdf" href="${esc(x.url)}" data-nr="${x.nr}" data-work="${esc(work)}" data-by="${esc(by)}" data-ed="${esc(x.name)}" target="_blank" rel="noopener noreferrer">${ico('download')}<span><b>${esc(x.name)}</b><small>${esc(x.info)}</small></span></a>`).join('')}</details>`).join('') : '<p class="muted small">Zu diesem Werk gibt es kein PDF.</p>') + page;
    } catch (e) { d.innerHTML = '<p class="muted small">Die Ausgaben sind gerade nicht erreichbar.</p>' + page; }
  }
  form.addEventListener('submit', (e) => { e.preventDefault(); search(input.value); });
  box.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-work]'); if (!a) return; if (a.dataset.page && !e.ctrlKey && !e.metaKey) { e.preventDefault(); unfold(a); return; }
    const { nr, work, by, ed } = a.dataset; localStorage.setItem(WAIT, JSON.stringify({ at: Date.now(), nr: +nr || 0, title: work || '', by: by || '', ed: ed && !/^Ganzes Werk/.test(ed) ? ed : '' }));
  });
  async function pick() {
    let l = null; if (window.showOpenFilePicker) try { l = await Promise.all((await window.showOpenFilePicker({ id: 'imslp', startIn: 'downloads', multiple: true, types: [{ description: 'Noten', accept: { 'application/pdf': ['.pdf'] } }] })).map((h) => h.getFile())); } catch (e) { if (e.name === 'AbortError') return; }
    if (l) { hide(); open(l); return; } const i = document.createElement('input'); i.type = 'file'; i.accept = '.pdf,application/pdf'; i.multiple = true; i.onchange = () => { if (i.files.length) { hide(); open([...i.files]); } }; i.click();
  }
  const hide = () => { if (card) card.remove(); card = null; };
  /** back from imslp.org: one tap opens the PDF */
  function back() {
    const w = waiting(); if (document.hidden || card || !w || w.no || Date.now() - w.at < 2500) return; card = document.createElement('div'); card.className = 'im-back'; card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', 'Geladene Noten öffnen');
    card.innerHTML = `<div><b>PDF geladen?</b><small>${w.title ? `„${esc(w.title)}“ liegt bei deinen Downloads.` : 'Es liegt bei deinen Downloads.'}</small></div><button type="button" class="btn primary">${ico('folder')} Öffnen</button><button type="button" class="btn icon ghost" aria-label="Schließen">${ico('x')}</button>`;
    const [a, b] = card.querySelectorAll('button'); a.onclick = pick; b.onclick = () => { localStorage.setItem(WAIT, JSON.stringify({ ...w, no: 1 })); hide(); }; document.body.append(card);
  }
  document.addEventListener('visibilitychange', back); addEventListener('focus', back);
  return { search, pick, hide };
}
