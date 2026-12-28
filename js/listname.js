// How a piece is written in the list of the files: "{titel} – {komponist} ({tonart})". Empty parts take their signs with them.
export const PARTS = [['titel', 'Titel'], ['komponist', 'Komponist'], ['nachname', 'Nachname'], ['satz', 'Satz'], ['opus', 'Werk'], ['tonart', 'Tonart'], ['takt', 'Taktart'], ['besetzung', 'Besetzung'], ['gattung', 'Gattung'], ['jahr', 'Jahr'], ['dauer', 'Dauer'], ['sammlung', 'Sammlung']], OLD = ['ordner'];
export const READY = [['', 'Titel'], ['{titel} – {komponist}', 'Titel – Komponist'], ['{komponist}: {titel}', 'Komponist: Titel'], ['{nachname}: {titel} ({opus})', 'Nachname: Titel (Werk)'], ['{titel} ({tonart})', 'Titel (Tonart)'], ['{titel} – {komponist} ({tonart})', 'Titel – Komponist (Tonart)']];
export function listName(fmt, v) {
  if (!fmt) return v.titel || ''; const E = '\u0001';
  let t = fmt.replace(/\{([a-zäöü]+)\}/gi, (m, k) => { k = k.toLowerCase(); return PARTS.some((p) => p[0] === k) || OLD.includes(k) ? String(v[k] || '').trim() || E : m; });
  t = t.replace(/[([][^()[\]\u0001]*\u0001[^()[\]]*[)\]]/g, (m) => { const w = m.slice(1, -1).split(/\s*([,·/;–-])\s*/).filter((x) => !x.includes(E) && !/^[,·/;–-]?$/.test(x)); return w.length ? m[0] + w.join(', ') + m[m.length - 1] : ''; });
  t = t.replace(/^\s*\u0001\s*[:,;·/–—-]*\s*/, '').replace(/\s*[:,;·/–—-]*\s*\u0001/g, '').replace(/\s+/g, ' ').trim(); return t || v.titel || '';
}
