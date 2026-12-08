// Playback order of measures: repeats (also "play 3×"), voltas, D.C. / D.S., Fine, To Coda / Coda.
// Shared by the editor (its own model) and the score view (read from MusicXML).
// meas[i] = { bar: 'repS'|'repE'|'repSE'|'repB'|…, times, volta: '1' | '1,2' | '2', nav: 'segno'|'coda'|'tocoda'|'fine'|'dc'|'dcfine'|'dccoda'|'ds'|'dsfine'|'dscoda' }

export function playOrder(sc, n) {
  const M = sc.meas || {};
  const A = (i) => M[i] || {};
  const order = [];
  const find = (nav, from = 0) => { for (let i = from; i < n; i++) if (A(i).nav === nav) return i; return -1; };
  // a piece with two coda signs and no "To Coda": the first one is the jump mark
  const codas = []; for (let i = 0; i < n; i++) if (A(i).nav === 'coda') codas.push(i);
  const hasTo = find('tocoda') >= 0;
  const isTo = (i) => A(i).nav === 'tocoda' || A(i).toCoda || (!hasTo && codas.length > 1 && i === codas[0]);
  const codaAfter = (i) => { for (let k = i + 1; k < n; k++) if (A(k).nav === 'coda' && !isTo(k)) return k; return -1; };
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
    if (jumped && isTo(i)) { const c = codaAfter(i); if (c > i) { i = c; continue; } }
    const repEnd = a.bar === 'repE' || a.bar === 'repSE' || a.bar === 'repB';
    if (repEnd && !jumped) {
      // with endings: back again as long as an ending exists for the next pass ("1,2." … "3.")
      const more = a.volta ? endingFor(A, i, n, pass + 1) : pass < Math.max(2, a.times || 2);
      if (more) { pass++; i = repStart; back = repStart; continue; }
      pass = 1;
    }
    if (!jumped && a.nav && /^(dc|ds)/.test(a.nav) && !used.has(i)) {
      used.add(i); from = i;
      jumped = true; pass = 1;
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

// does an ending of this group (this one or a later one) belong to pass p?
function endingFor(A, i, n, p) {
  for (let k = i; k < n && k < i + 64; k++) {
    const v = A(k).volta;
    if (!v) { if (k > i) break; continue; }
    if (String(v).split(/[^0-9]+/).filter(Boolean).map(Number).includes(p)) return true;
  }
  return false;
}

const NAV_RX = [[/d\.?\s*s\.?\s*al\s*fine/i, 'dsfine'], [/d\.?\s*s\.?\s*al\s*coda/i, 'dscoda'], [/^\s*(d\.?\s*s\.?|dal\s+segno)\s*$/i, 'ds'],
  [/d\.?\s*c\.?\s*al\s*fine/i, 'dcfine'], [/d\.?\s*c\.?\s*al\s*coda/i, 'dccoda'], [/^\s*(d\.?\s*c\.?|da\s+capo)\s*$/i, 'dc'], [/^\s*fine\s*$/i, 'fine'], [/to\s+coda|al\s+coda\s*$|^\s*coda\s*$/i, 'tocoda']];
export const navOfWords = (w) => { const r = NAV_RX.find(([rx]) => rx.test(w)); return r ? r[1] : null; };

// repeat / jump structure of a MusicXML score (first part): { meas: {i: attrs}, n, any }
export function navFromXML(xmlOrDoc) {
  const doc = typeof xmlOrDoc === 'string' ? new DOMParser().parseFromString(xmlOrDoc, 'application/xml') : xmlOrDoc;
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
      else if (tag === 'coda' && el.parentElement && el.parentElement.localName === 'direction-type') { if (!MA(mi).nav) MA(mi).nav = 'coda'; any = true; }
      else if (tag === 'words') {
        const nav = navOfWords(el.textContent.trim());
        if (nav) { const a = MA(mi); if (nav === 'tocoda' && a.nav === 'coda') a.toCoda = true; else if (!a.nav || a.nav === 'segno' || a.nav === 'coda') a.nav = nav; any = true; }
      } else if (tag === 'sound') {
        const a = MA(mi);
        if (el.getAttribute('dacapo') === 'yes' && !/^dc/.test(a.nav || '')) a.nav = 'dc';
        if (el.getAttribute('dalsegno') && !/^ds/.test(a.nav || '')) a.nav = 'ds';
        if (el.getAttribute('tocoda') && a.nav !== 'tocoda') { if (a.nav) a.toCoda = true; else a.nav = 'tocoda'; }
        if (el.getAttribute('fine') && !a.nav) a.nav = 'fine';
        if (el.getAttribute('fine') && a.nav && a.nav !== 'fine') a.fine = true;
        if (el.getAttribute('segno') && !a.nav) a.nav = 'segno';
        if (el.getAttribute('coda') && !a.nav) a.nav = 'coda';
        if (['dacapo', 'dalsegno', 'tocoda', 'fine', 'segno', 'coda'].some((x) => el.hasAttribute(x))) any = true;
      }
    }
    if (volta) MA(mi).volta = volta;
  });
  // "D.C. al Coda" / "D.S. al Coda": a later coda sign marks the coda; "fine" with D.C. al Fine
  return { meas, n: ms.length, any };
}
