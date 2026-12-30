// Does the sung text make sense? Syllables are joined to words, the language is found out (also Latin and
// texts in two languages) and unknown words are compared with word lists (vendor/words, on the device).
// Nothing is changed here: every finding comes with proposals to choose from. Pure module (no DOM).
import { layout, measNo, evLen, VKEY } from './editor.js';

const BASE = new URL('../vendor/words/', import.meta.url).href;
export const LANG = { de: 'Deutsch', la: 'Latein', en: 'Englisch', it: 'Italienisch', fr: 'Französisch', es: 'Spanisch', nl: 'Niederländisch' };
// small words that give a language away
const FN = {
  de: 'der die das und ist nicht ein eine mit von zu den dem des ich du er wir ihr sie mein dein sein uns auf im am so wie auch dass für gott herr mich dich sich aus wenn nur noch doch euch dir mir alle zum zur bei nach o ach nun hat hab will denn wird was',
  la: 'et in deus dei deo domine dominus domini qui quae non est sanctus sancti gloria christe kyrie eleison te tu nobis pro cum spiritu patris filii agnus miserere pacem nos sunt ex ad per tuum tua meum mea ave maria amen omnes terra laudate jubilate cantate in excelsis dona requiem aeternam',
  en: 'the and of to is my thy thou thee you your in that with for be his her he she we our all are was not me when this from as it but have shall lord o a love will on so',
  it: 'la il di che è e non per una un mi ti del della con gli le lo se ma più mio mia sul nel al quel questa sono si da amor',
  fr: 'le la les de des et est un une que qui je tu il elle nous vous dans pour pas sur mon ma ton sa son au du ne en se ce mais plus dieu',
  es: 'el la los las de que y es un una en no por con mi tu su se me te al del más como para yo dios',
  nl: 'de het een en van ik je niet dat die in is op te zijn met voor maar mijn wij ons god heer der den',
};
const cache = {};
async function load(l) {
  return cache[l] || (cache[l] = (async () => {
    const r = await fetch(BASE + l + '.txt.gz'); if (!r.ok) throw new Error('Wortliste ' + l);
    const b = await r.arrayBuffer(), h = new Uint8Array(b, 0, 2), t = h[0] === 31 && h[1] === 139 ? await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text() : new TextDecoder().decode(b), m = new Map(); // some servers unpack it themselves
    t.split('\n').forEach((w, i) => { if (!m.has(w)) m.set(w, i); }); return m;
  })().catch((e) => { delete cache[l]; throw e; }));
}
const norm = (t) => t.toLowerCase().replace(/[’`´]/g, "'").replace(/ı/g, 'i').replace(/(\p{L})[.‿ ]+(?=\p{L})/gu, '$1.').replace(/[^\p{L}'.]/gu, '').replace(/^['.]+|['.]+$/g, '');

const KEYS = ['lyr', 'ly2', 'ly3', 'ly4', 'ly5', 'ly6'];
// all words of the score: { gi, v, key, parts: [{ ei, t, m, s }], raw, w }
export function wordsOf(sc) {
  const L = layout(sc), out = [];
  L.pv.forEach((pv, v) => pv.forEach((ps, gi) => {
    const ev = ps.filter((q) => q.first && !q.e.gr);
    for (const key of KEYS) {
      let cur = null;
      for (const q of ev) {
        const s = q.e[key]; if (!s || s === '_') continue;
        const hy = /-$/.test(s), t = s.replace(/-+$/, '');
        if (!cur) { cur = { gi, v, key, parts: [] }; out.push(cur); }
        cur.parts.push({ ei: q.ei, t: q.t, m: L.measAt(q.t), s: t });
        if (!hy) cur = null;
      }
    }
  }));
  out.forEach((o) => { o.raw = o.parts.map((p) => p.s).join(''); o.w = norm(o.raw); });
  return { L, words: out };
}
const SHARE = {}; for (const l of Object.keys(FN)) for (const w of new Set(FN[l].split(' '))) (SHARE[w] || (SHARE[w] = [])).push(l);
// a piece may have one language per verse line (German above, Latin below) or two mixed
export function languages(words) {
  const res = new Set();
  for (const key of KEYS) {
    const W = words.filter((o) => o.key === key).flatMap((o) => o.w.split("'")).filter(Boolean); if (!W.length) continue;
    const n = {}; for (const l of Object.keys(FN)) n[l] = 0;
    for (const w of W) { const S = SHARE[w]; if (S) S.forEach((l) => { n[l] += 1 / S.length; }); if (w.length > 4 && /(orum|arum|ibus|ntes|untur|antur|entur|tatis|ticum|[mnrtl]us|[mnrtld]um|[mnrtl]ae|[bcrt]avit)$/.test(w)) n.la += 0.7; }
    const all = W.join(''); if (/[äöüß]/.test(all)) n.de += 2; if (/[àòìù]/.test(all)) n.it += 1; if (/[çêœ]/.test(all)) n.fr += 2; if (/ñ/.test(all)) n.es += 3;
    if (n.nl < n.de * 1.5) n.nl = 0;
    const o = Object.entries(n).filter(([, k]) => k > 0).sort((a, b) => b[1] - a[1]);
    o.forEach(([l, k], q) => { if (!q || (q < 3 && k >= Math.max(2.5, o[0][1] * 0.4))) res.add(l); });
  }
  return [...res].slice(0, 4);
}

// is it a word? old spellings, elisions ("hüt'", "heil'ge"), endings and compounds count too
function isWord(w, lex, l) {
  if (lex.has(w)) return true;
  if (w.includes('.')) return w.split('.').every((x) => !x || isWord(x, lex, l));
  const has = (x) => x.length > 1 && lex.has(x), bareW = w.replace(/'/g, '');
  if (w.includes("'")) {
    if (has(bareW) || has(bareW + 'e') || has(w.replace(/'/g, 'e')) || has(w.replace(/'/g, 'i'))) return true;
    const p = w.split("'"); if (p.length === 2 && p[1].length > 1 && lex.has(p[1])) return true;
    if (p.length === 2 && p[0].length > 2 && lex.has(p[0])) return true;
  }
  if (l === 'de' || l === 'nl') {
    const v = [w.replace(/th/g, 't'), w.replace(/ß/g, 'ss'), w.replace(/ss/g, 'ß'), w.replace(/ey/g, 'ei'), w.replace(/^c/, 'k'), w.replace(/ie/g, 'i'), w.replace(/i(r|n|e)/g, 'ie$1'), w.replace(/ö/g, 'e'), w.replace(/y/g, 'i')];
    if (v.some((x) => x !== w && lex.has(x))) return true;
    for (const [e, r] of [['et', 't'], ['est', 'st'], ['ete', 'te'], ['e', ''], ['en', ''], ['er', ''], ['es', ''], ['em', ''], ['n', ''], ['s', ''], ['', 'e'], ['', 'en'], ['ig', 'ige'], ['ge', 'ige'], ['ger', 'iger'], ['gen', 'igen'], ['ner', 'ener'], ['st', 'en'], ['re', 'ere'], ['ren', 'eren']]) if (w.length > 4 && w.endsWith(e) && lex.has(w.slice(0, w.length - e.length) + r) && (e.length < 2 || w.length - e.length > 3)) return true;
    if (w.length > 6 && /(tag|rat|weg|not|tod|mut|lob|hof|ton|art|tat|los|voll)$/.test(w) && lex.get(w.replace(/s?(\w{3}|voll)$/, '')) < 30000) return true;
    for (let i = 3; i < w.length - 1 && w.length > 5; i++) if (/[^aeiouyäöü][nrl]/.test(w.slice(i - 1, i + 1)) && lex.has(w.slice(0, i) + 'e' + w.slice(i))) return true; // gold(e)nen, Dämm(e)rung
    { const k = /^(.{3,}?)e?(?:lein|chen)s?$/.exec(w); if (k) { const a = k[1], b = a.replace(/äu/g, 'au').replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u'); if ([a, a + 'e', a + 'en', b, b + 'e', b + 'en'].some((x) => lex.has(x))) return true; } } // Knäbelein, Vögelein, Glöckchen
    if (/^all(zu|e)/.test(w) && lex.has(w.slice(3))) return true;
    for (let i = 4; i <= w.length - 4; i++) { const a = w.slice(0, i), b = w.slice(i), A = lex.get(a) ?? (a.endsWith('s') ? lex.get(a.slice(0, -1)) : undefined), B = lex.get(b); if ((A < 30000 && B < 30000) || (i > 5 && w.length - i > 4 && A != null && B != null)) return true; if (/^(all|un|ver|be|ge|zu|her|hin|auf|aus|an|ein|um|vor|nach|ab)$/.test(w.slice(0, i - 1)) && lex.get(w.slice(i - 1)) < 40000) return true; }
  }
  if (l === 'la') { const x = w.replace(/j/g, 'i'), y = w.replace(/ae|oe|æ|œ/g, 'e'), z = w.replace(/^i(?=[aeou])/, 'j'); if (lex.has(x) || lex.has(z) || lex.has(y) || lex.has(w.replace(/æ/g, 'ae').replace(/œ/g, 'oe')) || (w.endsWith('que') && lex.has(w.slice(0, -3)))) return true; }
  if (l === 'en' && w.length > 3 && (has(w.replace(/(ed|es|s|est|eth|ing|ly|er)$/, '')) || has(w.replace(/(ed|eth|est|ing)$/, 'e')))) return true;
  return false;
}
// syllables that are only sung: dub dub dab, uuuu, schalala. They stand in no list and are no mistake
const SCAT = '(?:sch|sh|ts|tsch|tch|d[jnmr]|[bdfghjklmnprstvwyz]{0,2})(?:a+|o+|u+|e+|i+|ah|oh|uh|eh|ih|ay|ey|ee|oo|ou|ow|aw|äh|öh|üh|y)(?:h+|b|p|m+|n+|t|w|ng|bm|bn)?', SC1 = new RegExp(`^${SCAT}$`), SC2 = new RegExp(`^(?:${SCAT}){1,6}$`), HUM = /^(m+|h+m+|n+|n+g+|d[mn]+|tsch+|ts+|t?k+|sch+|ss+|pf+|psst|t+|p+|z+|dl?|ch+)$/;
export function sung(w, n = 1) { w = w.replace(/['.]/g, ''); return HUM.test(w) || /^[^aeiouyäöü]{0,3}([aeiouäöümn])\1{2,}[hmn]*$/.test(w) || /^(d[uao]+[bpmhn]?|du+w?|(sh|sch)?(la|ba|pa|da|na|ra)+|(sch|sh)[uo]+b?|[bdw][aou]+[hpwb]*|b[ou]p|be|[aou]+h*|hey|ho|yeah|yea|ooh|aah)+$/.test(w) || (n > 3 && (w.length < 6 ? SC1 : SC2).test(w)); }
// letters that look alike in print cost little
const LIKE = {}; for (const [s, c] of [['ec', 0.35], ['eo', 0.5], ['co', 0.45], ['un', 0.35], ['il', 0.35], ['it', 0.45], ['lt', 0.45], ['ij', 0.4], ['rt', 0.5], ['hb', 0.45], ['hn', 0.45], ['hk', 0.5], ['lk', 0.6], ['fs', 0.45], ['ft', 0.5], ['ao', 0.5], ['ae', 0.55], ['as', 0.55], ['uü', 0.2], ['oö', 0.2], ['aä', 0.2], ['nü', 0.45], ['ßb', 0.4], ['ßs', 0.5], ['vy', 0.5], ['vw', 0.55], ['gq', 0.4], ['gy', 0.6], ['rn', 0.5], ['mn', 0.6], ['uv', 0.5], ['zs', 0.6], ['cé', 0.4], ['eé', 0.15], ['eè', 0.15], ['aà', 0.15], ['iì', 0.15], ['oò', 0.15], ['uù', 0.15], ['eê', 0.15], ['pn', 0.6], ['dc', 0.7], ['cg', 0.6], ['sv', 0.6], ['so', 0.55], ['sc', 0.5], ['se', 0.55]]) LIKE[s[0] + s[1]] = LIKE[s[1] + s[0]] = c;
function cost(a, b, lim) {
  let P = null, p = [0]; for (let j = 1; j <= b.length; j++) p[j] = j * 0.9;
  for (let i = 1; i <= a.length; i++) {
    const c = [i * 0.9]; let mn = c[0];
    for (let j = 1; j <= b.length; j++) {
      const x = a[i - 1], y = b[j - 1]; let v = Math.min(p[j - 1] + (x === y ? 0 : LIKE[x + y] ?? 1), p[j] + 0.9, c[j - 1] + 0.9);
      if (P && j > 0) { // rn - m, cl - d, li - h, ii - u, in - m
        if (i > 1 && y === 'm' && /rn|in|ni|nn/.test(a[i - 2] + x)) v = Math.min(v, P[j - 1] + 0.45);
        if (i > 1 && y === 'd' && a[i - 2] + x === 'cl') v = Math.min(v, P[j - 1] + 0.4);
        if (j > 1 && x === 'u' && /li|il|ti|it|ii/.test(b[j - 2] + y)) v = Math.min(v, p[j - 2] + 0.45);
        if (i > 1 && /[uü]/.test(y) && a[i - 2] + x === 'ii') v = Math.min(v, P[j - 1] + 0.4);
      }
      if (j > 1 && x === 'm' && /rn|in|ni|li|hi/.test(b[j - 2] + y)) v = Math.min(v, p[j - 2] + 0.45);
      if (j > 1 && x === 'd' && b[j - 2] + y === 'cl') v = Math.min(v, p[j - 2] + 0.4);
      c[j] = v; if (v < mn) mn = v;
    }
    if (mn > lim) return 99;
    P = p; p = c;
  }
  return p[b.length];
}
const mask = (w) => { let m = 0; for (let i = 0; i < w.length; i++) m |= 1 << (w.charCodeAt(i) & 31); return m; };
const bits = (x) => { x -= (x >> 1) & 0x55555555; x = (x & 0x33333333) + ((x >> 2) & 0x33333333); return (((x + (x >> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24; };
const byLen = (lex, n) => { if (!lex.len) { lex.len = []; for (const [x, r] of lex) (lex.len[x.length] || (lex.len[x.length] = [])).push([x, r, mask(x)]); } return lex.len[n] || []; };
const looks = (a, b) => a.length === b.length && a !== b && [...a].every((c, i) => c === b[i] || LIKE[c + b[i]]) && [...a].filter((c, i) => c !== b[i]).length === 1;
function suggest(w, lexs, own) {
  const lim = Math.min(1.9, 0.35 + w.length * 0.17), out = new Map(), mw = mask(w), sp = lim > 1.7 ? 2 : 1;
  for (const lex of [...lexs, own]) for (let n = Math.max(2, w.length - sp); n <= w.length + sp; n++) for (const [x, r, mx] of byLen(lex, n)) {
    if (bits(mw ^ mx) > 6) continue;
    const mine = own.get(x) && x.length > 2, c = cost(w, x, mine ? lim + 0.6 : lim); if (c > (mine ? lim + 0.6 : lim)) continue;
    const s = c + Math.log10(r + 20) * 0.2 - (mine ? 0.7 : 0); if (!(out.get(x) <= s)) out.set(x, s);
  }
  return [...out].sort((a, b) => a[1] - b[1]).slice(0, 3);
}
// the new word over the same syllables: cuts are carried over letter by letter
export function spread(parts, neu) {
  const old = parts.join(''), core = old.replace(/^[^\p{L}]+|[^\p{L}'’]+$/gu, ''), pre = old.slice(0, old.indexOf(core)), post = old.slice(pre.length + core.length);
  if (/^\p{Lu}/u.test(core) && !(/^[JI]/.test(core) && neu[0] === 'l')) neu = neu[0].toUpperCase() + neu.slice(1); if (core.length > 2 && core === core.toUpperCase()) neu = neu.toUpperCase();
  const a = old, b = pre + neu + post, A = a.toLowerCase(), B = b.toLowerCase(), D = [...Array(a.length + 1)].map((_, i) => [...Array(b.length + 1)].map((_, j) => (i ? 0 : j) + (j ? 0 : i)));
  const sub = (i, j) => (A[i - 1] === B[j - 1] ? 0 : LIKE[A[i - 1] + B[j - 1]] ? 0.7 : 1);
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + sub(i, j));
  const map = []; for (let i = a.length, j = b.length; i >= 0;) { map[i] = j; if (!i) break; if (j && D[i][j] === D[i - 1][j - 1] + sub(i, j)) { i--; j--; } else if (D[i][j] === D[i - 1][j] + 1) i--; else j--; }
  let q = 0; const cut = parts.slice(0, -1).map((p) => map[(q += p.length)]); const all = [0, ...cut, b.length];
  return all.slice(1).map((x, i) => b.slice(all[i], x));
}
const list = (sc, gi, v) => sc.parts.flatMap((p) => p.staves)[gi][VKEY[v]];
function put(o, txt) { return (s) => { const ev = list(s, o.gi, o.v); o.parts.forEach((p, i) => { const t = txt[i]; if (t) ev[p.ei][o.key] = t + (i < o.parts.length - 1 ? '-' : ''); else delete ev[p.ei][o.key]; }); }; }

const norm2 = (sc) => `${sc.title || ''} ${sc.subtitle || ''}`.split(/[^\p{L}'’]+/u).map(norm).filter((w) => w.length > 2);
export async function checkText(sc, { max = 40 } = {}) {
  const { L, words } = wordsOf(sc), ok = new Set((sc.scan && sc.scan.ok) || []), out = [];
  if (words.length < 3) return out;
  const langs = languages(words), lx = [];
  for (const l of langs) { try { lx.push([l, await load(l)]); } catch (e) { /* offline without the list, or an old browser */ } }
  if (!lx.length) return out;
  const lexs = lx.map((q) => q[1]), good = new Map(), known = (w) => { if (!w) return true; if (!good.has(w)) good.set(w, lx.some(([l, x]) => isWord(w, x, l))); return good.get(w); };
  // every line in its own language: "fur" is English, under a German line it is a "für" whose dots got lost
  const plain = (w) => w.normalize('NFD').replace(/[\u0300-\u036f]/g, ''), rowLang = new Map(); { const G = new Map(); words.forEach((o) => { const k = o.gi + ':' + o.v + ':' + o.key; (G.get(k) || G.set(k, []).get(k)).push(o); }); for (const [k, l] of G) if (l.length > 14) { const q = languages(l); if (q.length === 1) rowLang.set(k, q[0]); } }
  const dots = (o) => { const l = rowLang.get(o.gi + ':' + o.v + ':' + o.key), x = l && lx.find((q) => q[0] === l); if (!x || o.w.length < 3 || /[^a-z]/.test(o.w)) return null; const mine = isWord(o.w, x[1], l) ? x[1].get(o.w) ?? 0 : 1e9; let b = null; /* the lists hold a few slips themselves: a rare word whose dotted twin is very common */ for (const [i, c] of [...o.w].entries()) { const u = { a: 'ä', o: 'ö', u: 'ü' }[c], w = u && o.w.slice(0, i) + u + o.w.slice(i + 1), r = w && x[1].get(w); if (r < 20000 && r * 50 < mine && plain(w) === o.w && (!b || r < b.r)) b = { w, r }; } return b && b.w; };
  // far too many unknown words: another language, then only the other voices can tell
  const cnt = {}; words.forEach((o) => { cnt[o.w] = (cnt[o.w] || 0) + 1; }); const hum = (w) => !!w && !known(w) && sung(w, cnt[w]);
  const long = words.filter((o) => o.w.length > 2 && !hum(o.w)), miss = long.filter((o) => !known(o.w)).length, sure = miss <= Math.max(3, long.length * 0.55);
  const own = new Map(); words.forEach((o) => { if (known(o.w) || (cnt[o.w] > 1 && hum(o.w))) own.set(o.w, (own.get(o.w) || 0) + 1); });
  norm2(sc).forEach((w) => { if (known(w)) own.set(w, (own.get(w) || 0) + 2); }); // the title often is the first line
  const at = new Map(); words.forEach((o) => { const k = o.parts[0].t; (at.get(k) || at.set(k, []).get(k)).push(o); });
  const seen = new Map(), add = (o, x) => { const p = x.p || o.parts[0]; const f = { type: 'text', level: 1, gi: o.gi, v: o.v, m: p.m, ei: p.ei, bar: measNo(L, p.m), ...x }; delete f.p; if (!ok.has(f.id)) out.push(f); return f; };
  const cap = (t) => t.replace(/[.,;:!?"“”„]+$/g, '');
  const nextOf = new Map(), last = new Map(); { const last1 = {}; words.forEach((o) => { const k = o.gi + ':' + o.v + ':' + o.key; if (last1[k]) { nextOf.set(last1[k], o); last.set(o, last1[k]); } last1[k] = o; }); }
  const used = new Set();
  // the syllables as a row of known words: clear if a capital letter or a small word (to the, und vor) shows the seam
  const pieces = (o) => {
    const P = o.parts.map((p) => p.s), n = P.length, best = [[]], word = (a, b) => norm(P.slice(a, b).join('')), fn = (w) => !!SHARE[w] && SHARE[w].some((l) => langs.includes(l));
    const fits = (w) => w.length > 1 && (fn(w) || (w.length > 2 && lx.some(([, q]) => q.get(w) < 20000)));
    for (let j = 1; j <= n; j++) for (let i = j - 1; i >= 0; i--) if (best[i] && fits(word(i, j)) && (!best[j] || best[i].length + 1 < best[j].length)) best[j] = [...best[i], j];
    const c = best[n]; if (!c || c.length < 2) return null;
    const cuts = c.slice(0, -1), all = [0, ...c], words = c.map((j, i) => P.slice(all[i], j).join(''));
    return { cuts, words, sure: cuts.some((i) => /^\P{L}*\p{Lu}\p{Ll}/u.test(P[i])) || words.some((w) => fn(norm(w)) && norm(w).length > 1) };
  };
  let nW = 0, tW = performance.now();
  for (const o of words) {
    if (++nW % 25 === 0 && performance.now() - tW > 30) { await new Promise((r) => setTimeout(r)); tW = performance.now(); } // stays responsive
    const um = sure && !used.has(o) && dots(o); if (um && !ok.has('word:' + o.w)) { if (!seen.has(o.w)) { seen.set(o.w, { also: [], say() {} }); const t = spread(o.parts.map((p) => p.s), um); add(o, { id: `text:${o.gi}:${o.v}:${o.parts[0].ei}:${o.key}`, key: o.key, edit: { gi: o.gi, v: o.v, key: o.key, parts: o.parts, text: o.raw }, msg: `Text „${o.raw}“: fehlen die Punkte?`, fixes: [{ label: cap(t.join('')), go: put(o, t), sure: true }] }); seen.delete(o.w); } continue; }
    if (used.has(o) || known(o.w) || hum(o.w) || (o.w.length < 2 && !/[^aeoiy]/.test(o.w))) continue;
    const id = 'word:' + o.w; if (ok.has(id)) continue;
    const fixes = [], n = nextOf.get(o);
    // two torn pieces with a slip in one of them: together they are a word sung elsewhere or in the title (se + Uig = selig)
    for (const [a, b] of [[last.get(o), o], [o, n]]) {
      if (!sure || !a || !b || used.has(a) || used.has(b) || /[.,;:!?]$/.test(a.raw) || (known(a.w) && known(b.w)) || (a.w.length < 2 && b.w.length < 2)) continue;
      const w = a.w + b.w; if (w.length < 5) continue; let h = null; for (const [x] of own) if (Math.abs(x.length - w.length) < 2 && x[0] === w[0]) { const c = cost(w, x, 1.3); if (c <= 1.3 && (!h || c < h.c)) h = { x, c }; }
      if (h) { fixes.push({ pair: [a, b], w: h.x, sure: true }); break; }
    }
    // the same place in another voice or verse line of the same words
    const mates = (at.get(o.parts[0].t) || []).filter((q) => q !== o && q.key === o.key && known(q.w) && cost(o.w, q.w, 3.2) <= Math.max(1, o.w.length * 0.4));
    if (mates.length && !fixes.length) { const q = mates[0]; if (q.w.length > 1) fixes.push({ w: q.w, mate: q, sure: true }); }
    // torn apart or stuck together
    if (sure && !(fixes[0] && fixes[0].pair) && n && /^\p{Ll}/u.test(n.raw) && !/[.,;:!?]$/.test(o.raw) && o.w.length + n.w.length > 3 && known(o.w + n.w)) fixes.unshift({ join: n });
    if (sure && !fixes.length && o.parts.length > 1) { const w = pieces(o); if (w) fixes.push(w); }
    if (sure && !fixes.length && o.parts.length > 1) for (let i = 1; i < o.parts.length; i++) { const a = norm(o.parts.slice(0, i).map((p) => p.s).join('')), b = norm(o.parts.slice(i).map((p) => p.s).join('')); const common = (x) => lx.some(([l, q]) => q.get(x) < 9000 && (x.length > 2 || SHARE[x] && SHARE[x].includes(l))); if (common(a) && common(b)) { fixes.push({ split: i }); break; } }
    if (sure || mates.length) for (const [w, s] of o.w.length > 2 ? suggest(o.w, lexs, own) : []) if (fixes.length < 3 && !fixes.some((f) => f.w === w) && s < 2.1) fixes.push({ w, sure: own.get(w) > 1 && s < 1.2, s });
    // one single good candidate for a word that does not exist as it was read
    if (fixes.length === 1 && fixes[0].s <= 1 && o.w.length > 4) fixes[0].sure = true;
    // letters that look alike on paper (Gelst – Geist), and only one word fits that way
    const like = fixes.filter((f) => f.w && o.w.length > 3 && looks(o.w, f.w)); if (like.length === 1 && like[0].s < 1.6) { fixes.splice(fixes.indexOf(like[0]), 1); fixes.unshift(like[0]); like[0].sure = true; }
    // two voices were read alike at the same place: that is what is printed, however strange it looks. Only letters that look alike can fool both
    if (o.w.length > 3 && (at.get(o.parts[0].t) || []).some((q) => q.gi !== o.gi && q.w === o.w)) { if (!like.length) continue; fixes.length = 1; }
    // unknown, nothing like it: only worth a question if it looks like a slip (no vowel, odd signs)
    const odd = !/[aeiouyäöüàèéìòùœæ]/.test(o.w) || /(.)\1\1/.test(o.w) || /\p{Ll}\p{Lu}/u.test(o.raw);
    if (!fixes.length && !(odd && o.w.length > 1) ) continue;
    const show = o.parts.map((p) => p.s).join('-'), F = [];
    for (const f of fixes) {
      if (f.pair) { const [a, b] = f.pair, P = [...a.parts, ...b.parts], t = spread(P.map((p) => p.s.toLowerCase()), /^\p{Lu}/u.test(a.raw) ? f.w[0].toUpperCase() + f.w.slice(1) : f.w); F.push({ label: `Ein Wort: ${cap(t.join(''))}`, go: put({ ...a, parts: P }, t), sure: true }); used.add(b); continue; }
      if (f.join) { F.push({ label: `Ein Wort: ${cap(o.raw)}${cap(f.join.raw)}`, go: (s) => { const e = list(s, o.gi, o.v)[o.parts[o.parts.length - 1].ei]; e[o.key] = e[o.key].replace(/-*$/, '-'); } }); used.add(f.join); continue; }
      if (f.cuts) { // several words that were joined by hyphens
        const t = f.words.map((w) => cap(w)).join(' '); F.push({ label: `${f.words.length === 2 ? 'Zwei' : f.words.length} Wörter: ${t}`, sure: f.sure, go: (s) => { const ev = list(s, o.gi, o.v); f.cuts.forEach((i) => { const e = ev[o.parts[i - 1].ei]; e[o.key] = e[o.key].replace(/-+$/, ''); }); } }); continue; }
      if (f.split) { const p = o.parts[f.split - 1]; F.push({ label: `Zwei Wörter: ${cap(o.parts.slice(0, f.split).map((q) => q.s).join(''))} ${cap(o.parts.slice(f.split).map((q) => q.s).join(''))}`, go: (s) => { const e = list(s, o.gi, o.v)[p.ei]; e[o.key] = e[o.key].replace(/-+$/, ''); } }); continue; }
      // the other voice also shows how the word is divided, if it has as many syllables
      const t = f.mate && f.mate.parts.length === o.parts.length ? f.mate.parts.map((p) => p.s) : spread(o.parts.map((p) => p.s), f.w);
      F.push({ label: cap(t.join('')), go: put(o, t), sure: f.sure });
    }
    const twin = seen.get(o.w); if (twin) { twin.also.push({ o, F }); continue; }
    const q = { also: [] }; seen.set(o.w, q);
    // the same slip in several places is one question
    F.forEach((f, i) => { const go = f.go; f.go = (s) => { go(s); q.also.forEach((a) => a.F[i] && a.F[i].label === F[i].label && a.F[i].go(s)); }; });
    const fnd = add(o, { id, key: o.key, edit: { gi: o.gi, v: o.v, key: o.key, parts: o.parts, text: o.raw }, fixes: F });
    q.say = () => { fnd.msg = `Text „${show}“: ${mates.length ? 'eine andere Stimme hat hier ein anderes Wort.' : 'kein bekanntes Wort (' + langs.map((l) => LANG[l]).join('/') + ').'}${q.also.length ? ` Kommt ${q.also.length + 1}× vor, wird überall geändert.` : ''}`; };
  }
  // a note without a syllable, although the other voices with the same rhythm have one here
  L.pv.forEach((pv, v) => pv.forEach((ps, gi) => {
    const N = ps.filter((q) => q.first && !q.e.gr && !q.e.rest && q.e.n.length); const mine = N.filter((q) => q.e.lyr).length; if (mine < 4 || mine < N.length * 0.4) return;
    let slur = false, prev = null;
    for (const q of N) {
      const free = !q.e.lyr && !slur && !(prev && prev.e.tie); if (q.e.slE) slur = false; if (q.e.slS) slur = true; const pr = prev; prev = q;
      if (!free || !pr || !pr.e.lyr || /-$/.test(pr.e.lyr) || pr.t + evLen(pr.e) !== q.t) continue;
      const cand = {}; const here = norm(pr.e.lyr); // only a voice that has just sung the same syllable has the same words
      const with_ = new Set(words.filter((o) => o.parts.some((p) => p.t === pr.t && norm(p.s) === here)).map((o) => o.gi + ':' + o.v));
      words.forEach((o) => { if (o.key === 'lyr' && (o.gi !== gi || o.v !== v) && with_.has(o.gi + ':' + o.v)) o.parts.forEach((p, i) => { if (p.t === q.t) { const t = p.s + (i < o.parts.length - 1 ? '-' : ''); cand[t] = (cand[t] || 0) + 1; } }); });
      const b = Object.entries(cand).sort((x, y) => y[1] - x[1])[0]; if (!b || b[1] < 2) continue;
      const m = L.measAt(q.t), ei = q.ei; add({ gi, v }, { p: { m, ei }, id: `text:${gi}:${v}:${m}:${ei}`, key: ei, msg: `Unter dieser Note fehlt eine Silbe. ${b[1]} andere Stimmen singen hier „${b[0].replace(/-$/, '')}“.`, fixes: [{ sure: Object.keys(cand).length === 1, label: `„${b[0]}“ einsetzen`, go: (s) => { list(s, gi, v)[ei].lyr = b[0]; } }] });
    }
  }));
  seen.forEach((q) => q.say());
  return out.sort((a, b) => a.m - b.m || a.gi - b.gi).slice(0, max);
}
