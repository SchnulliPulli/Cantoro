// What is known about a piece: title, composer, work number, year … and what the notes themselves tell (key, time, voices,
// length, language). Found by itself as far as possible, the rest can be typed in. Used by the files, the search and the save dialog.
import { fromMusicXML, layout } from './editor.js';
import { perform } from './express.js';
import { keyed } from './tempo.js';

// field, label, hint
export const FIELDS = [
  ['composer', 'Komponist', 'z. B. Johann Sebastian Bach'], ['arranger', 'Bearbeitung / Satz', ''], ['lyricist', 'Text', 'Dichter oder Quelle'],
  ['opus', 'Werknummer', 'z. B. BWV 227 oder op. 27'], ['year', 'Jahr', ''], ['genre', 'Art', 'z. B. Motette, Lied, Sonate'], ['key', 'Tonart', 'z. B. G-Dur'], ['album', 'Buch / Album', ''],
  ['publisher', 'Verlag / Ausgabe', ''], ['editor', 'Herausgeber', ''], ['tags', 'Stichwörter', 'mit Komma getrennt'],
];
const KEYS = FIELDS.map((f) => f[0]);

// surname | first names | life | sign of the catalogue of works
const PEOPLE = `Bach|Johann Sebastian|1685–1750|BWV;Bach|Carl Philipp Emanuel|1714–1788|Wq;Bach|Johann Christian|1735–1782|;Beethoven|Ludwig van|1770–1827|WoO;Brahms|Johannes|1833–1897|;Bruckner|Anton|1824–1896|WAB;Buxtehude|Dieterich|1637–1707|BuxWV;Byrd|William|1543–1623|;Chopin|Frédéric|1810–1849|;Clementi|Muzio|1752–1832|;Couperin|François|1668–1733|;Czerny|Carl|1791–1857|;Debussy|Claude|1862–1918|;Diabelli|Anton|1781–1858|;Distler|Hugo|1908–1942|;Dvořák|Antonín|1841–1904|;Elgar|Edward|1857–1934|;Fauré|Gabriel|1845–1924|;Franck|César|1822–1890|;Gabrieli|Giovanni|1557–1612|;Gounod|Charles|1818–1893|;Grieg|Edvard|1843–1907|;Gruber|Franz Xaver|1787–1863|;Händel|Georg Friedrich|1685–1759|HWV;Hassler|Hans Leo|1564–1612|;Haydn|Joseph|1732–1809|Hob;Haydn|Michael|1737–1806|;Isaac|Heinrich|1450–1517|;Kuhlau|Friedrich|1786–1832|;Lasso|Orlando di|1532–1594|;Liszt|Franz|1811–1886|;Loewe|Carl|1796–1869|;Mahler|Gustav|1860–1911|;Mendelssohn Bartholdy|Felix|1809–1847|MWV;Mendelssohn|Felix|1809–1847|;Hensel|Fanny|1805–1847|;Monteverdi|Claudio|1567–1643|SV;Mozart|Wolfgang Amadeus|1756–1791|KV;Mozart|Leopold|1719–1787|;Mussorgski|Modest|1839–1881|;Pachelbel|Johann|1653–1706|;Palestrina|Giovanni Pierluigi da|1525–1594|;Pergolesi|Giovanni Battista|1710–1736|;Poulenc|Francis|1899–1963|;Praetorius|Michael|1571–1621|;Purcell|Henry|1659–1695|;Rachmaninow|Sergej|1873–1943|;Rameau|Jean-Philippe|1683–1764|;Ravel|Maurice|1875–1937|;Reger|Max|1873–1916|;Rheinberger|Josef Gabriel|1839–1901|;Rossini|Gioachino|1792–1868|;Saint-Saëns|Camille|1835–1921|;Satie|Erik|1866–1925|;Scarlatti|Domenico|1685–1757|;Schein|Johann Hermann|1586–1630|;Schubert|Franz|1797–1828|D;Schulz|Johann Abraham Peter|1747–1800|;Schumann|Clara|1819–1896|;Schumann|Robert|1810–1856|;Schütz|Heinrich|1585–1672|SWV;Silcher|Friedrich|1789–1860|;Strauss|Richard|1864–1949|;Strauss|Johann|1825–1899|;Tallis|Thomas|1505–1585|;Telemann|Georg Philipp|1681–1767|TWV;Tschaikowski|Pjotr Iljitsch|1840–1893|;Verdi|Giuseppe|1813–1901|;Victoria|Tomás Luis de|1548–1611|;Vivaldi|Antonio|1678–1741|RV;Vulpius|Melchior|1570–1615|;Wagner|Richard|1813–1883|WWV;Weber|Carl Maria von|1786–1826|;Wolf|Hugo|1860–1903|;Mercury|Freddie|1946–1991|`.split(';').map((l) => { const [last, first, life, sign] = l.split('|'); return { last, first, life, sign, name: `${first} ${last}` }; });
const plain = (t) => String(t || '').toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u');
export const people = () => PEOPLE.filter((p, i) => PEOPLE.findIndex((q) => q.life === p.life && q.first === p.first) === i).map((p) => p.name);
// "J. S. Bach (1685-1750)", "BACH, Johann Sebastian", "Johann_Sebastian_Bach" -> the person; null when it is not sure who is meant
export function person(text) {
  const t = plain(text).replace(/\(.*?\)|\d{4}/g, ' ').replace(/[^a-z]+/g, ' ').trim(); if (!t) return null; const w = t.split(' ');
  const life = (String(text).match(/(?:\(|\*\s*)(1[4-9]\d\d)|(1[4-9]\d\d)\s*[–-]/) || []).slice(1).find(Boolean); // years of life, not the year of the piece
  const hit = PEOPLE.filter((p) => { const l = plain(p.last).replace(/[^a-z]+/g, ' ').trim(); return (' ' + t + ' ').includes(' ' + l + ' '); }).map((p) => {
    const l = plain(p.last).replace(/[^a-z]+/g, ' ').trim().split(' '), f = plain(p.first).replace(/[^a-z]+/g, ' ').trim().split(' '), rest = w.filter((x) => !l.includes(x) && !/^(arr|von|van|di|da|de|by|musik|melodie|mus|composer|komponist)$/.test(x));
    const fits = rest.every((x) => f.some((y) => (x.length < 3 ? y.startsWith(x[0]) : y.startsWith(x) || x.startsWith(y)))) && (!life || !p.life || p.life.includes(life)); return { p, fits, n: rest.length + l.length };
  }).filter((q) => q.fits).sort((a, b) => b.n - a.n);
  if (!hit.length) return null; const same = hit.filter((q) => q.p.last === hit[0].p.last);
  if (same.length > 1 && w.length === 1) { const first = same.find((q) => /^(Johann Sebastian|Joseph|Wolfgang Amadeus|Robert)$/.test(q.p.first)); return first ? first.p : null; } // the bare surname: the best known one
  return hit[0].p;
}

// the number of a work: BWV 227, op. 27 Nr. 2, KV 545, D 911
const SIGNS = 'BWV|BuxWV|HWV|SWV|TWV|MWV|KV|K\\.?\\s?V\\.?|RV|WAB|WWV|WoO|Hob\\.?|Wq\\.?|SV|D\\.?';
// no (?<= anywhere in the app: Safari before 16.4 then does not start at all
const RE_WORK = new RegExp(`(?:^|[^\\p{L}\\d])(${SIGNS})\\s*((?:Anh\\.?\\s*)?[IVX]*\\s*[:.]?\\s*\\d{1,4}[a-z]?(?:[:/]\\d+)?)(?![\\p{L}\\d])`, 'u'), RE_OP = /(?:^|[^\p{L}])(?:op(?:us)?\.?)\s*(posth\.?|\d{1,3}[a-z]?)(?:\s*[,/]?\s*(?:n[ro]\.?|no\.?|№)\s*(\d{1,2}))?/iu;
const bare = (t) => t.replace(/^[^\p{L}]/u, ''); // without the character before it
export function workOf(text) {
  const t = String(text || '').replace(/_/g, ' '); let m = RE_WORK.exec(t);
  if (m && !(/^D/.test(m[1]) && !/^D\.?\s*\d{2,3}$/.test(bare(m[0]).trim()))) return { no: `${m[1].replace(/\s/g, '').replace(/^K\.?V\.?$/, 'KV').replace(/\.$/, (/^Hob/.test(m[1]) ? '.' : ''))} ${m[2].trim()}`, sign: m[1].replace(/[\s.]/g, ''), raw: bare(m[0]) };
  m = RE_OP.exec(t); return m ? { no: `op. ${m[1]}${m[2] ? ' Nr. ' + m[2] : ''}`, sign: '', raw: bare(m[0]) } : null;
}
const tidy = (t) => String(t || '').replace(/_+/g, ' ').replace(/\s{2,}/g, ' ').replace(/^[\s,;:–-]+|[\s,;:–(-]+$/g, '').trim();
// names of files: "IMSLP442259-PMLP152210-Johann_Sebastian_Bach-_Jesu__meine_Freude_BWV_227__editor-_Konrad_Ameln.pdf", "Bach - Menuett in G.pdf"
export function ofFileName(name) {
  let t = String(name || '').replace(/\.(pdf|musicxml|mxl|xml|capx?|msc[zx]|midi?|jpe?g|png|webp|cantoro|json)$/i, '').replace(/^[0-9a-f]{8}-(?=IMSLP)/, ''); const im = /^IMSLP\d+-/i.test(t); t = t.replace(/^IMSLP\d+-/i, '').replace(/^(PMLP|WIMA)[\w.]*?-/i, '');
  const o = {}; const ed = /[_ (]+(?:editor|ed|hrsg|herausgeber)[-.: _]+([\p{L}._ -]+)\)?$/iu.exec(t); if (ed) { o.editor = tidy(ed[1]); t = t.slice(0, ed.index); }
  t = t.replace(/__/g, ', ').replace(/_/g, ' '); const w = workOf(t); if (w) { o.opus = w.no; t = t.replace(w.raw, ' '); }
  const parts = t.split(/\s*[-–]\s+|\s+[-–]\s*/).map(tidy).filter(Boolean); if (parts.length < 2 && im) { const p = t.split('-').map(tidy).filter(Boolean); if (p.length > 1) parts.splice(0, parts.length, ...p); }
  const i = parts.length > 1 ? parts.findIndex((p) => person(p) && p.split(' ').length < 6) : -1; if (i >= 0) { o.composer = person(parts[i]).name; parts.splice(i, 1); }
  const ti = parts.filter((p) => !/^(scan|noten|score|partitur|voll|complete)$/i.test(p)).join(' – '); if (ti && /\p{L}{3}/u.test(ti) && !/^(scan|img|image|foto|dsc|document|dokument|screenshot|\d+)[\s_\d-]*$/i.test(ti)) o.title = ti; return o;
}

const MAJ = { '-7': 'Ces', '-6': 'Ges', '-5': 'Des', '-4': 'As', '-3': 'Es', '-2': 'B', '-1': 'F', 0: 'C', 1: 'G', 2: 'D', 3: 'A', 4: 'E', 5: 'H', 6: 'Fis', 7: 'Cis' }, MIN = { '-7': 'as', '-6': 'es', '-5': 'b', '-4': 'f', '-3': 'c', '-2': 'g', '-1': 'd', 0: 'a', 1: 'e', 2: 'h', 3: 'fis', 4: 'cis', 5: 'gis', 6: 'dis', 7: 'ais' };
const STOP = { Deutsch: 'der die das und ist nicht ich du mein dein wir uns ein eine zu den dem mit auf von es sei so in gott herr', Englisch: 'the and of my is you i to a in for we be with all that this thy his me', Latein: 'et in est deus dei domine domini sancta sanctus gloria qui tu nobis te ave jesu kyrie eleison agnus amen nostra', Französisch: 'le la les et de un une je tu mon dans est que pour ne pas des', Italienisch: 'il la che di e un una mio non con per amor si del mi ti', Spanisch: 'el la los que de y en un una mi por con es no se' };
// everything the notes themselves say
export function facts(sc) {
  const L = layout(sc), o = { bars: L.nMeas - (L.pickup ? 1 : 0), fifths: sc.fifths || 0, time: `${sc.beats}/${sc.beatType}` };
  // major or minor: the lowest note at the very end
  const end = []; let lo = 1e9, hi = 0; for (const x of L.staves) { if (x.s.clef === 'perc') continue; for (const k of ['ev', 'v2', 'v3', 'v4']) { let last = null; for (const e of x.s[k] || []) if (!e.rest && e.n && e.n.length) { last = e; for (const n of e.n) { lo = Math.min(lo, n.m); hi = Math.max(hi, n.m); } } if (last) end.push(...last.n.map((n) => n.m)); } }
  if (hi) { const f = L.mKey[L.nMeas - 1] || 0, M = (((f * 7) % 12) + 12) % 12, m = (M + 9) % 12, b = Math.min(...end) % 12, third = end.some((n) => n % 12 === (m + 4) % 12), minor = sc.mode === 'minor' || (b === m && !end.some((n) => n % 12 === (M + 7) % 12 && n % 12 !== (m + 3) % 12)) || (b === m && third); o.key = (minor ? MIN : MAJ)[sc.fifths || 0] + (minor ? '-Moll' : '-Dur'); o.lo = lo; o.hi = hi; }
  try { const s = perform(sc, { L, expr: { on: false, human: 0 } }).total; if (s > 0) o.sec = Math.round(s); } catch (e) { /* odd piece: without a length */ }
  // who sings or plays
  const N = sc.parts.map((p) => p.name || ''), V = { s: 0, a: 0, t: 0, b: 0 }; let other = 0;
  sc.parts.forEach((p) => { const n = p.name || '', two = /\bI\b.*\bII\b|1.*2/.test(n) || (p.staves.some((s) => (s.v2 || []).some((e) => !e.rest))) ? 2 : 1, k = /^(sopran|cantus|diskant|s\.?$|s\s*[12])/i.test(n) ? 's' : /^(alt|a\.?$|a\s*[12])/i.test(n) && !/sax|horn|fl/i.test(n) ? 'a' : /^(tenor|t\.?$|t\s*[12])/i.test(n) && !/sax|horn|pos/i.test(n) ? 't' : /^(ba(ss|ß|sso)|b\.?$|b\s*[12]|bariton)/i.test(n) && !/klar|clar|gitarr|continuo|horn/i.test(n) ? 'b' : ''; if (k) V[k] += /\bI\b.*\bII\b|1.*2/.test(n) ? two : 1; else other++; });
  const mix = 'S'.repeat(V.s) + 'A'.repeat(V.a) + 'T'.repeat(V.t) + 'B'.repeat(V.b); o.parts = N.filter(Boolean).slice(0, 24);
  o.cast = mix.length > 1 ? `Chor ${mix}` + (other ? ' + ' + (other === 1 ? N.find((n) => !/^(sopran|alt|tenor|ba)/i.test(n)) || '1 Stimme' : other + ' weitere') : '') : N.length === 1 ? (/^(stimme|part|voice|musicxml|melodie)?\s*\d*$/i.test(N[0]) ? (sc.parts[0].staves.length === 2 ? 'Klavier' : 'Eine Stimme') : N[0]) : N.length <= 3 && N.every((n) => n && !/^(stimme|part)\s*\d+$/i.test(n)) ? N.join(', ') : `${N.length} Stimmen`;
  // the language of the words
  const W = []; for (const p of sc.parts) for (const s of p.staves) { let w = ''; for (const e of s.ev) if (e.lyr) { w += e.lyr.replace(/^\d+\.\s*/, '').replace(/-$/, ''); if (!/-$/.test(e.lyr)) { W.push(plain(w).replace(/[^a-z]/g, '')); w = ''; } } if (W.length > 200) break; }
  if (W.length > 5) { let b = 0; for (const [k, l] of Object.entries(STOP)) { const set = new Set(l.split(' ')), n = W.filter((x) => set.has(x)).length / W.length; if (n > b && n > 0.08) { b = n; o.lang = k; } } o.words = true; }
  return o;
}
export const lenText = (s) => (s ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}` : '');
export const factLine = (f) => (f ? [f.key, f.time, f.bars && `${f.bars} Takte`, lenText(f.sec) && lenText(f.sec) + ' min', f.cast, f.lang].filter(Boolean) : []);

// everything known about a score; name: of the file it came from
export function metaOf(sc, name = (sc.scan && sc.scan.src) || '') {
  const m = { ...(sc.info || {}) }, file = ofFileName(name), set = (k, v) => { if (m[k] == null && v) m[k] = String(v).trim(); };
  let who = sc.composer || ''; const ar = /(?:,\s*)?\b(?:arr(?:angement|\.)?|satz|bearb(?:eitung|\.)?)\s*(?:von|by|:)?\s*:?\s*(.+)$/i.exec(who); if (ar) { set('arranger', ar[1]); who = who.slice(0, ar.index); }
  who = who.replace(/^(words and music|written|composed|music|musik|melodie|komponist)\s*(by|von|:)\s*/i, ''); const y = /(?:^|[,\s])(1[4-9]\d\d|20[0-2]\d)\s*$/.exec(who); if (y && !/[–-]\s*\d{4}\s*\)?$/.test(who)) { set('year', y[1]); who = who.slice(0, y.index); }
  if (m.arranger) { const q = /,?\s*(1[4-9]\d\d|20[0-2]\d)\s*$/.exec(m.arranger); if (q && !m.year) { m.year = q[1]; m.arranger = m.arranger.slice(0, q.index); } }
  const p = person(who); set('composer', p ? p.name : tidy(who.replace(/\s*\(\d{4}.*?\)/, ''))); set('lyricist', sc.lyricist);
  const w = workOf(sc.title) || workOf(sc.subtitle) || workOf(m.opus) || (sc.scan && workOf((sc.scan.head || []).join(' · '))); if (w) set('opus', w.no); set('opus', file.opus); set('composer', file.composer); set('editor', file.editor);
  if (m.composer == null || (!m.composer && !(sc.info && sc.info.composer === ''))) { const s = workOf(m.opus), q = s && s.sign && PEOPLE.find((x) => x.sign && x.sign.toLowerCase() === s.sign.toLowerCase()); if (q) { m.composer = q.name; m.guess = true; } }
  if (sc.copyright) { const c = sc.copyright.replace(/^©\s*/, ''); if (/verlag|edition|music|publish|press/i.test(c)) set('publisher', c.split('·')[0].slice(0, 80)); const e = /(?:herausgeber|hrsg\.?|herausgegeben von|edited by|editor)\s*:?\s*([^·,;]+)/i.exec(c); if (e) set('editor', e[1]); }
  const g = m.genre == null && /\b(motette|kantate|choral|lied|sonatine|sonate|menuett|minuet|walzer|valse|waltz|marsch|etüde|etude|nocturne|pr[äae]lude|präludium|fuge|fugue|messe|missa|requiem|kanon|canon|polonaise|mazurka|rondo|variationen|madrigal|spiritual|gospel|weihnachtslied|volkslied|oratorium|magnificat|psalm|konzert|suite|tango|blues|ballade)\b/i.exec([sc.title, sc.subtitle, m.genre].join(' ')); if (g) set('genre', { minuet: 'Menuett', valse: 'Walzer', waltz: 'Walzer', etude: 'Etüde', prelude: 'Präludium', fugue: 'Fuge', missa: 'Messe', canon: 'Kanon' }[g[1].toLowerCase()] || g[1][0].toUpperCase() + g[1].slice(1).toLowerCase());
  return m;
}
// the fields as they were typed in go into the score. The line at the top right of the sheet only changes when they say something else than before.
export function putMeta(sc, n) {
  const cur = pick(metaOf(sc)), info = { ...(sc.info || {}) }, p = {};
  for (const k of KEYS) { const v = (n[k] ?? cur[k] ?? '').trim(); if (k === 'composer' || k === 'lyricist') { if (!v && cur[k]) info[k] = ''; else delete info[k]; continue; } if (v) info[k] = v; else if (cur[k] || info[k] === '') info[k] = ''; else delete info[k]; }
  const c = (n.composer ?? cur.composer ?? '').trim(), a = (n.arranger ?? cur.arranger ?? '').trim();
  if (c !== (cur.composer || '') || a !== (cur.arranger || '') || (!sc.composer && (c || a))) p.composer = [c, a && 'Arr.: ' + a].filter(Boolean).join(', ');
  if ((n.lyricist ?? cur.lyricist ?? '') !== (cur.lyricist || '')) p.lyricist = n.lyricist || undefined;
  p.info = Object.keys(info).length ? info : undefined; return p;
}
// an entry of the files: what was found, and over it what was typed in there
export const shown = (m) => (m ? { ...pick(m), ...(m.own || {}) } : {});
export const pick = (o) => Object.fromEntries(KEYS.filter((k) => o && o[k]).map((k) => [k, String(o[k]).trim()]));
// a very long piece: only what stands in its head, without reading every note (that would stop a phone for seconds)
function headOf(xml) {
  const un = (t) => t.replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, '&').trim(), one = (re, s = xml) => { const m = re.exec(s); return m ? un(m[1]) : ''; };
  const head = xml.slice(0, 200000), f = { bars: 0, words: /<lyric\b/.test(xml) }, a = xml.indexOf('<part '), z = xml.indexOf('</part>', a); if (a < 0) return null; const part = xml.slice(a, z); f.bars = (part.match(/<measure[ >]/g) || []).length - (/<measure[^>]*implicit="yes"/.test(part.slice(0, 600)) ? 1 : 0);
  const kp = keyed(xml) || part, k = +one(/<fifths>([^<]*)/, kp) || 0, m = one(/<mode>([^<]*)/, kp); if (m) f.key = m === 'minor' ? MIN[k] + '-Moll' : MAJ[k] + '-Dur'; f.fifths = k; const b = one(/<beats>([^<]*)/, part), t = one(/<beat-type>([^<]*)/, part); if (b && t) f.time = `${b}/${t}`;
  f.parts = [...head.matchAll(/<part-name[^>]*>([\s\S]*?)<\/part-name>/g)].map((x) => un(x[1])).filter(Boolean).slice(0, 24); f.cast = f.parts.length > 1 ? `${f.parts.length} Stimmen` : f.parts[0] || '';
  const who = (t2) => one(new RegExp(`<creator[^>]*type="${t2}"[^>]*>([\\s\\S]*?)</creator>`), head); return { sc: { title: one(/<movement-title>([\s\S]*?)<\/movement-title>/, head) || one(/<work-title>([\s\S]*?)<\/work-title>/, head), composer: who('composer'), lyricist: who('lyricist'), copyright: one(/<rights[^>]*>([\s\S]*?)<\/rights>/, head) }, f };
}
export function fromXml(xml, name = '') { if (xml.length > 500000) { const h = headOf(xml); if (h) return { ...pick(metaOf(h.sc, name)), f: h.f }; } const sc = fromMusicXML(xml); return { ...pick(metaOf(sc, name)), f: facts(sc) }; }
// all words a search looks through
export const metaText = (m) => (m ? [...Object.values(shown(m)), m.f && m.f.key, m.f && m.f.cast, m.f && m.f.lang, m.f && m.f.time, ...((m.f && m.f.parts) || [])].filter(Boolean).join(' ') : '');

// filled in once for every entry; again when its file was changed
export const VER = 1;
export const stale = (r) => !r.meta || r.meta.v !== VER || r.meta.n !== r.data.byteLength;
export function fresh(r, found) { const old = r.meta || {}, own = { ...(old.own || {}) }; for (const k of Object.keys(own)) if (old.v && (found[k] || '') !== (old[k] || '')) delete own[k]; return { v: VER, n: r.data.byteLength, ...found, ...(Object.keys(own).length ? { own } : {}) }; }
