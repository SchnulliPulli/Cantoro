// Playback order of measures: repeats (also "play 3×"), voltas, D.C. / D.S., Fine, To Coda / Coda.
// Shared by the editor (its own model) and the score view (read from MusicXML).
// meas[i] = { bar: 'repS'|'repE'|'repSE'|'repB'|…, times, volta: '1' | '1,2' | '2', nav: 'segno'|'coda'|'tocoda'|'fine'|'dc'|'dcfine'|'dccoda'|'ds'|'dsfine'|'dscoda' }
// two different codas in one piece (𝄌 and 𝄌𝄌): 'coda2', 'tocoda2', 'dccoda2', 'dscoda2'; toCoda / toCoda2 = also leaves here for this coda
import { xmlDoc } from './xmldoc.js';

export function playOrder(sc, n) {
  const M = sc.meas || {};
  const A = (i) => M[i] || {};
  const order = [];
  const find = (nav, from = 0) => { for (let i = from; i < n; i++) if (A(i).nav === nav) return i; return -1; };
  // a piece with two coda signs and no "To Coda": the first one is the jump mark
  const codas = []; for (let i = 0; i < n; i++) if (A(i).nav === 'coda') codas.push(i);
  const two = (k) => A(k).nav === 'tocoda2' || A(k).toCoda2, one = (k) => A(k).nav === 'tocoda' || A(k).toCoda;
  let hasTo = false, has2 = false; for (let k = 0; k < n; k++) { if (one(k) || two(k)) hasTo = true; if (two(k)) has2 = true; }
  let want = 1; const taken = new Set(); // which coda the last D.C. / D.S. asks for; codas already played
  const isTo = (i) => (want === 2 && has2 ? two(i) : one(i)) || (!hasTo && codas.length > 1 && i === codas[0]);
  const codaAfter = (i) => {
    if (want === 2) for (let k = i + 1; k < n; k++) if (A(k).nav === 'coda2') return k;
    let first = -1; for (let k = i + 1; k < n; k++) if (A(k).nav === 'coda' && !(!hasTo && k === codas[0])) { if (!taken.has(k)) return k; if (first < 0) first = k; } return first;
  };
  let i = 0, pass = 1, repStart = 0, jumped = false, back = -1, guard = 0, from = -1;
  const used = new Set(); // each D.C. / D.S. is taken once
  while (i < n && guard++ < 20000) {
    const a = A(i);
    if ((a.bar === 'repS' || a.bar === 'repB' || A(i - 1).bar === 'repSE') && back !== i) { repStart = i; pass = 1; }
    back = -1;
    if (a.volta && jumped) {
      // after D.C. / D.S. only the last ending is played
      let k = i + 1; while (k < n && A(k).volta === a.volta) k++;
      if (A(k).volta && A(k).volta !== a.volta) { i++; continue; }
    } else if (a.volta) {
      const nums = String(a.volta).split(/[^0-9]+/).filter(Boolean).map(Number);
      if (nums.length && !nums.includes(pass)) { i++; continue; }
    }
    order.push(i);
    if (jumped && (a.nav === 'fine' || a.fine)) {
      // several movements in one file (aria da capo, then a chorale): go on after the D.C. / D.S.
      if (from + 1 < n) { i = from + 1; jumped = false; pass = 1; repStart = i; back = i; continue; }
      break;
    }
    if (jumped && isTo(i)) { const c = codaAfter(i); if (c > i) {
      taken.add(c); i = c;
      // another D.C. / D.S. further on: from here it goes on as at the beginning
      for (let k = c; k < n; k++) if (/^(dc|ds)/.test(A(k).nav || '') && !used.has(k)) { jumped = false; pass = 1; repStart = c; back = c; break; }
      continue;
    } }
    const repEnd = a.bar === 'repE' || a.bar === 'repSE' || a.bar === 'repB';
    if (repEnd && !jumped) {
      // with endings: back again as long as an ending exists for the next pass ("1,2." … "3.")
      const more = a.volta ? endingFor(A, i, n, pass + 1) : pass < Math.max(2, a.times || 2);
      if (more) { pass++; i = repStart; back = repStart; continue; }
      pass = 1;
    }
    if (!jumped && a.nav && /^(dc|ds)/.test(a.nav) && !used.has(i)) {
      used.add(i); from = i;
      jumped = true; pass = 1; want = /2$/.test(a.nav) ? 2 : 1;
      // D.C.: back to the start of this movement (after the last final barline before it)
      let s0 = 0; for (let k = i - 1; k >= 0; k--) if (A(k).bar === 'final') { s0 = k + 1; break; }
      let s = s0;
      if (a.nav.startsWith('ds')) { s = -1; for (let k = i; k >= s0; k--) if (A(k).nav === 'segno') { s = k; break; } if (s < 0) s = find('segno'); }
      i = Math.max(0, s); back = i;
      continue;
    }
    i++;
  }
  return order;
}

/** the places from which one jumps, and where to: [{ m: bar, end: at its end, kind, to: bar, back: this is the goal, `to` the place one comes from }] */
export function jumpList(sc, n) {
  const M = sc.meas || {}, A = (i) => M[i] || {}, order = playOrder(sc, n), out = [], next = (m, kind) => { const l = []; for (let i = 0; i + 1 < order.length; i++) if (order[i] === m && order[i + 1] !== m + 1 && (kind !== 'coda' || order[i + 1] > m)) l.push(order[i + 1]); return l; };
  const at = (nav, after = -1) => { for (let i = after + 1; i < n; i++) if (A(i).nav === nav) return i; return -1; };
  for (let m = 0; m < n; m++) {
    const a = A(m), nav = a.nav || '', put = (kind, to, end = true) => { if (to >= 0 && to !== m && !out.some((q) => q.m === m && q.to === to && q.end === end)) out.push({ m, end, kind, to }); };
    if (/^(dc|ds)/.test(nav)) { const to = next(m, 'back').find((q) => q <= m); put(nav.slice(0, 2), to ?? (nav.startsWith('ds') ? at('segno') : 0)); }
    if (nav === 'tocoda' || a.toCoda) { const to = next(m, 'coda').find((q) => A(q).nav !== 'coda2'); put('coda', to ?? at('coda', m)); }
    if (nav === 'tocoda2' || a.toCoda2) { const to = next(m, 'coda').find((q) => A(q).nav === 'coda2'); put('coda', to ?? at('coda2', m)); }
  }
  // and back: from the segno or the coda to the place that leads there
  for (const q of [...out]) if (/^(segno|coda2?)$/.test(A(q.to).nav || '') && !out.some((o) => o.back && o.m === q.to)) out.push({ m: q.to, end: false, kind: A(q.to).nav, to: q.m, back: true });
  return out;
}

// does an ending of this group (this one or a later one) belong to pass p?
function endingFor(A, i, n, p) {
  for (let k = i; k < n && k < i + 64; k++) {
    const v = A(k).volta;
    if (!v) { if (k > i) break; continue; }
    if (String(v).split(/[^0-9]+/).filter(Boolean).map(Number).includes(p)) return true;
  }
  return false;
}

const CD = '(?:the\\s+)?(?:coda|𝄌|⊕)', RX = (t) => new RegExp(t, 'iu'), DS = 'd\\.?\\s*s\\.?|dal\\s+segno', DC = 'd\\.?\\s*c\\.?|da\\s+capo';
const SECOND = RX(`(?:2(?:\\.|nd)?|second|zweite)\\s*${CD}|${CD}\\s*(?:2|ii|𝄌|⊕)|⊕⊕`);
const NAV_RX = [[RX(`(?:${DS})\\s*al\\s*fine`), 'dsfine'], [RX(`(?:${DS})\\s*al\\s*(?:2\\.\\s*)?${CD}`), 'dscoda'], [RX(`^\\s*(?:${DS})\\s*$`), 'ds'],
  [RX(`(?:${DC})\\s*al\\s*fine`), 'dcfine'], [RX(`(?:${DC})\\s*al\\s*(?:2\\.\\s*)?${CD}`), 'dccoda'], [RX(`^\\s*(?:${DC})\\s*$`), 'dc'], [/^\s*fine\s*$/i, 'fine'],
  [RX(`(?:^|\\s)(?:to|zur?|al)\\s+(?:2\\.\\s*)?${CD}|^\\s*coda\\s*$`), 'tocoda']];
/** what words above a staff mean for the order: 'D.S. al Coda' → 'dscoda', 'To Coda 2' → 'tocoda2' */
export const navOfWords = (w) => { const r = NAV_RX.find(([rx]) => rx.test(w)); return r ? r[1] + (/coda$/.test(r[1]) && SECOND.test(w.replace(/^\s*\d+(?:st|nd|rd|th|\.)\s*(?:time|x|mal)\s*/i, '')) ? '2' : '') : null; };
/** put one more jump mark on a bar: a sign at its beginning and "To Coda" at its end can both be there, and the way to two codas */
export function addNav(a, nav) {
  if (!nav || a.nav === nav) return; const k = { tocoda: 'toCoda', tocoda2: 'toCoda2' }[nav], was = { tocoda: 'toCoda', tocoda2: 'toCoda2' }[a.nav];
  if (!a.nav) a.nav = nav; else if (k) a[k] = true; else if (was) { a[was] = true; a.nav = nav; } else if (/^(segno|coda2?)$/.test(a.nav) && !/^(segno|coda2?)$/.test(nav)) a.nav = nav;
}

// repeat / jump structure of a MusicXML score (first part): { meas: {i: attrs}, n, any }
export function navFromXML(xmlOrDoc) {
  const doc = typeof xmlOrDoc === 'string' ? xmlDoc(xmlOrDoc) : xmlOrDoc;
  const part = doc.querySelector('part');
  const meas = {};
  if (!part) return { meas, n: 0, any: false };
  const MA = (m) => meas[m] || (meas[m] = {});
  let volta = null, any = false;
  const ms = [...part.children].filter((c) => c.localName === 'measure');
  ms.forEach((m, mi) => {
    for (const el of m.getElementsByTagName('*')) {
      const tag = el.localName;
      if (tag === 'ending') {
        const ty = el.getAttribute('type');
        if (ty === 'start') volta = (el.getAttribute('number') || '1').replace(/\s/g, '');
        else if (volta) { MA(mi).volta = volta; volta = null; }
        any = true;
      } else if (tag === 'repeat') {
        const a = MA(mi);
        if (el.getAttribute('direction') === 'forward') a.bar = a.bar === 'repE' ? 'repSE' : 'repS';
        else { a.bar = a.bar === 'repS' ? 'repB' : 'repE'; const t = +el.getAttribute('times'); if (t > 2) a.times = t; }
        any = true;
      } else if (tag === 'bar-style' && el.textContent.trim() === 'light-heavy' && el.parentElement.getAttribute('location') !== 'left') {
        const a = MA(mi); if (!a.bar) a.bar = 'final';
      } else if (tag === 'segno' && el.parentElement && el.parentElement.localName === 'direction-type') { MA(mi).nav = 'segno'; any = true; }
      else if (tag === 'coda' && el.parentElement && el.parentElement.localName === 'direction-type') { const two = el.parentElement.querySelectorAll('coda').length > 1 || /2/.test(el.parentElement.parentElement.querySelector('sound')?.getAttribute('coda') || ''); if (!MA(mi).nav) MA(mi).nav = two ? 'coda2' : 'coda'; any = true; }
      else if (tag === 'words') {
        const nav = navOfWords(el.textContent.trim());
        if (nav) { addNav(MA(mi), nav); any = true; }
      } else if (tag === 'sound') {
        const a = MA(mi);
        if (el.getAttribute('dacapo') === 'yes' && !/^dc/.test(a.nav || '')) a.nav = 'dc';
        if (el.getAttribute('dalsegno') && !/^ds/.test(a.nav || '')) a.nav = 'ds';
        if (el.getAttribute('tocoda')) { const k = /2/.test(el.getAttribute('tocoda')) ? 'tocoda2' : 'tocoda', f = k === 'tocoda' ? 'toCoda' : 'toCoda2'; if (a.nav !== k && !a[f]) { if (a.nav) a[f] = true; else a.nav = k; } }
        if (el.getAttribute('fine') && !a.nav) a.nav = 'fine';
        if (el.getAttribute('fine') && a.nav && a.nav !== 'fine') a.fine = true;
        if (el.getAttribute('segno') && !a.nav) a.nav = 'segno';
        if (el.getAttribute('coda') && !a.nav) a.nav = /2/.test(el.getAttribute('coda')) ? 'coda2' : 'coda';
        if (['dacapo', 'dalsegno', 'tocoda', 'fine', 'segno', 'coda'].some((x) => el.hasAttribute(x))) any = true;
      }
    }
    if (volta) MA(mi).volta = volta;
  });
  // "D.C. al Coda" / "D.S. al Coda": a later coda sign marks the coda; "fine" with D.C. al Fine
  return { meas, n: ms.length, any };
}
