// The tempo of a piece and where it changes. Read from the file itself: the drawing library knows a tempo for whole bars only,
// takes "half = 60" for "quarter = 60" and overlooks changes that stand outside of a text.
// A list of changes: [{ m: bar from 0, o: place in the bar in whole notes, bpm: quarters per minute, w: words }]
import { xmlDoc } from './xmldoc.js';
const UNIT = { whole: 4, half: 2, quarter: 1, eighth: 0.5, '16th': 0.25, '32nd': 0.125, breve: 8 };
export const WORDS = [['prestissimo', 200], ['presto', 176], ['vivacissimo', 168], ['vivace', 150], ['vivo', 150], ['allegretto', 116], ['allegro', 132], ['moderato', 104], ['andantino', 92], ['andante', 84], ['adagietto', 72], ['adagio', 66], ['larghetto', 62], ['largo', 50], ['lento', 54], ['grave', 44], ['maestoso', 88],
  ['sehr schnell', 160], ['schnell', 138], ['rasch', 132], ['lebhaft', 132], ['bewegt', 112], ['mäßig', 100], ['ruhig', 76], ['sehr langsam', 48], ['langsam', 58]];
/** beats per minute that usually go with a word, 0 = no tempo word */
export const ofWords = (t) => { const s = ' ' + String(t || '').toLowerCase() + ' ', w = WORDS.find(([k]) => new RegExp(`[^\\p{L}]${k}[^\\p{L}]`, 'u').test(s)); return w ? w[1] : 0; };
const kid = (el, n) => [...el.children].find((c) => c.tagName === n), num = (t) => { const l = String(t || '').match(/\d+(?:[.,]\d+)?/g); if (!l) return 0; const v = l.slice(0, 2).map((x) => +x.replace(',', '.')); return v.length > 1 && /\d\s*[-–]\s*\d/.test(t) ? (v[0] + v[1]) / 2 : v[0]; };
const near = (v) => { const r = Math.round(v * 100) / 100; return r >= 5 && r <= 1000 ? r : 0; };
/** quarters per minute in a <direction> or <sound> of MusicXML, 0 = none. The printed mark counts, not the hidden one */
export function tempoIn(el, now = 0) {
  const snd = el.tagName === 'sound' ? el : el.querySelector('sound[tempo]'), s = snd ? near(+snd.getAttribute('tempo')) : 0, me = el.querySelector('metronome'); if (!me) return s;
  const u = []; for (const c of me.children) { if (c.tagName === 'beat-unit') u.push(UNIT[c.textContent.trim()] || 1); else if (c.tagName === 'beat-unit-dot' && u.length) u[u.length - 1] *= u[u.length - 1] % 0.375 === 0 && !Number.isInteger(Math.log2(u[u.length - 1])) ? 7 / 6 : 1.5; }
  const per = kid(me, 'per-minute'), n = per ? num(per.textContent) : 0; if (n && u.length) return near(n * u[0]); // half = 60 is quarter = 120
  if (u.length > 1 && !s && now) return near((now * u[1]) / u[0]); // the old quarter = the new half
  return s;
}
/** all tempo marks of a MusicXML file, the first one always at the start; guess: nothing was written there */
export function writtenTempi(xml) {
  const doc = typeof xml === 'string' ? xmlDoc(xml) : xml, at = new Map(); let words = '';
  for (const part of doc.querySelectorAll('score-partwise > part')) {
    let div = 1, m = -1;
    for (const bar of part.children) {
      if (bar.tagName !== 'measure') continue; m++; const some = bar.querySelector('sound[tempo], metronome, words'); let pos = 0, last = 0;
      for (const el of bar.children) {
        const t = el.tagName; if (t === 'attributes') { const d = kid(el, 'divisions'); if (d) div = +d.textContent || div; continue; } if (!some) continue;
        const len = () => { const d = kid(el, 'duration'); return d ? (+d.textContent || 0) / div / 4 : 0; };
        if (t === 'note') { if (!kid(el, 'chord') && !kid(el, 'grace')) { last = pos; pos += len(); } } else if (t === 'backup') pos -= len(); else if (t === 'forward') pos += len();
        else if (t === 'direction' || t === 'sound') {
          const off = t === 'direction' ? kid(el, 'offset') : null, o = Math.max(0, Math.round((pos + (off ? (+off.textContent || 0) / div / 4 : 0)) * 1e4) / 1e4), key = m * 1000 + o, w = [...el.querySelectorAll('words')].map((x) => x.textContent.trim()).join(' ');
          if (!m && !o && !words && ofWords(w)) words = w; const before = [...at.entries()].filter(([k]) => k < key).sort((a, b) => b[0] - a[0])[0], bpm = tempoIn(el, before ? before[1].bpm : 0) || (/tempo\s*(primo|i\b|1)/i.test(w) && at.size ? [...at.entries()].sort((a, b) => a[0] - b[0])[0][1].bpm : 0) || (m && !el.querySelector('dynamics') && w.length < 30 && ofWords(w)) || 0;
          if (bpm && (!at.has(key) || el.querySelector('metronome'))) at.set(key, { m, o, bpm, ...(w ? { w } : {}) });
        }
      } void last;
    }
  }
  const l = [...at.entries()].sort((a, b) => a[0] - b[0]).map((x) => x[1]).filter((x, i, a) => !i || x.bpm !== a[i - 1].bpm);
  if (!l.length || l[0].m || l[0].o > 0.01) { const f = l[0] && !l[0].m ? l.shift() : null; l.unshift({ m: 0, o: 0, bpm: f ? f.bpm : ofWords(words) || 90, ...(f ? {} : { guess: true }) }); }
  return l;
}
/** the tempo at a place */
export const bpmAt = (l, m, o = 0) => { let b = l.length ? l[0].bpm : 100; for (const x of l) if (x.m < m || (x.m === m && (x.o || 0) <= o + 1e-4)) b = x.bpm; else break; return b; };
/** in order, one per place, nothing impossible, no change that is none */
export const tidy = (l) => { const M = new Map(); for (const x of l) if (x && x.m >= 0 && x.bpm > 0) M.set(x.m * 1000 + (x.o || 0), { ...x, bpm: Math.max(20, Math.min(400, Math.round(x.bpm))) }); return [...M.entries()].sort((a, b) => a[0] - b[0]).map((x) => x[1]); };
/** the changes of a score of the editor, and the way back. A change in the middle of a bar counts from the nearer bar line */
export const ofScore = (sc) => [{ m: 0, o: 0, bpm: sc.tempo || 90, ...(sc.tempoText ? { w: sc.tempoText } : {}) }, ...Object.entries(sc.meas || {}).filter(([m, a]) => +m > 0 && a && a.tempo).map(([m, a]) => ({ m: +m, o: 0, bpm: a.tempo, ...(a.tempoText ? { w: a.tempoText } : {}) }))].sort((a, b) => a.m - b.m);
export function intoScore(sc, list) {
  const l = tidy(list.map((x) => (x.o ? { ...x, m: x.m + (x.o >= 0.5 ? 1 : 0), o: 0 } : x))), M = sc.meas || (sc.meas = {}), at = new Map(l.map((x) => [x.m, x]));
  if (at.has(0)) { if (sc.tempo !== at.get(0).bpm && sc.tempoText && !at.get(0).w) delete sc.tempoText; sc.tempo = at.get(0).bpm; }
  for (const k of Object.keys(M)) if (M[k] && M[k].tempo && !at.has(+k)) { delete M[k].tempo; delete M[k].tempoText; delete M[k].rel; if (!Object.keys(M[k]).length) delete M[k]; }
  for (const x of l) if (x.m > 0) { const a = M[x.m] || (M[x.m] = {}); if (a.tempo !== x.bpm) { a.tempo = x.bpm; delete a.rel; } if (x.w && !a.tempoText) a.tempoText = x.w; }
  return sc;
}
/** The list to change: one line per tempo. H: { list(), set(list), here(): bar from 0, bars, no(m) -> number shown, bar(number) -> m, ico, own(): changed by hand, reset() } */
export function tempoList(box, H) {
  box.classList.add('tpl');
  const draw = () => {
    const l = H.list(), at = H.here(), has = l.some((x) => x.m === at && !(x.o > 0.01)); let cur = 0; l.forEach((x, i) => { if (x.m <= at) cur = i; });
    box.innerHTML = `${l.map((x, i) => `<div class="tl-r${i === cur && l.length > 1 ? ' on' : ''}" data-i="${i}">${x.m || x.o ? `<label>${x.o > 0.01 ? 'mitten in Takt' : 'ab Takt'} <input type="number" inputmode="numeric" data-k="m" min="2" max="${H.no(H.bars - 1)}" value="${H.no(x.m)}"></label>` : '<span>Anfang</span>'}<label class="tl-b">♩ = <input type="number" inputmode="numeric" data-k="bpm" min="20" max="400" value="${Math.round(x.bpm)}"></label><button type="button" class="tbtn" data-a="del" title="Diesen Wechsel entfernen" aria-label="Wechsel entfernen"${x.m || x.o ? '' : ' style="visibility:hidden"'}>${H.ico('trash')}</button></div>`).join('')}
      <div class="tl-f"><button type="button" class="btn" data-a="add">${H.ico('plus')} ${has || !at ? 'Tempowechsel' : `Ab Takt ${H.no(at)}`}</button>${H.own && H.own() ? '<button type="button" class="btn ghost" data-a="org">Wie in den Noten</button>' : ''}</div>`;
  };
  box.onclick = (e) => {
    const b = e.target.closest('[data-a]'); if (!b) return; const l = H.list().map((x) => ({ ...x })), a = b.dataset.a, at = H.here();
    if (a === 'del') l.splice(+b.closest('.tl-r').dataset.i, 1); else if (a === 'org') { H.reset(); draw(); return; }
    else { let m = at; while (m < H.bars && (!m || l.some((x) => x.m === m && !(x.o > 0.01)))) m++; if (m >= H.bars) return; l.push({ m, o: 0, bpm: bpmAt(l, m) }); H.set(tidy(l)); draw(); const i = H.list().findIndex((x) => x.m === m), q = box.querySelector(`[data-i="${i}"] [data-k=bpm]`); if (q) { q.focus(); q.select(); } return; }
    H.set(tidy(l)); draw();
  };
  box.onchange = (e) => { const k = e.target.dataset.k; if (!k) return; const l = H.list().map((x) => ({ ...x })), x = l[+e.target.closest('.tl-r').dataset.i], v = Math.round(+e.target.value); if (k === 'bpm') { if (v) x.bpm = v; delete x.guess; delete x.w; } else { const m = H.bar(v); if (m > 0 && m < H.bars) { x.m = m; x.o = 0; } } H.set(tidy(l)); draw(); };
  box.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } };
  draw(); return draw;
}
/** the beginning of the first part that has a key: drums and clapping have none */
export function keyed(xml) { for (let a = xml.indexOf('<part '), n = 0; a >= 0 && n < 60; a = xml.indexOf('<part ', a + 6), n++) { const s = xml.slice(a, a + 6000); if (!/<sign>percussion</.test(s.slice(0, (s.indexOf('</attributes>') + 1 || s.length)))) return s; } return ''; }
