// Search in IMSLP / Petrucci Music Library (free sheet music). Only runs when the user searches.
// 1. IMSLP itself, if it lets other pages ask; 2. else Wikidata, which knows the IMSLP pages of many
// works; 3. else a link to the search page. The scores themselves are opened on imslp.org (their
// terms must be accepted there), the downloaded PDF is then opened or scanned here.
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
let imOff = false; // IMSLP refused once: do not ask again
async function viaImslp(q, signal) {
  const j = await ask(IM + 'api.php', { action: 'query', list: 'search', srsearch: q, srnamespace: '0', srlimit: '30' }, signal);
  return j.query.search.map((s) => ({ ...split(s.title), url: pageUrl(s.title) }));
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
// -> { list: [{title, by, also, all, url}], from: 'imslp' | 'wikidata' }
export async function searchImslp(q, signal) {
  if (!imOff) {
    try { return { list: await viaImslp(q, signal), from: 'imslp' }; } catch (e) { if (e.name === 'AbortError') throw e; if (navigator.onLine !== false) imOff = true; }
  }
  return { list: await viaWikidata(q, signal), from: 'wikidata' };
}
