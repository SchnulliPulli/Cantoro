// A piece that is too long for one sheet is cut into several ones. In the files they lie together as one entry, a stack:
// its parts follow each other like the pieces of a set list. r.teil = number of the part, r.tn = its name, r.nm = the name
// the piece has on its own again when it leaves the stack (stackOf, stack, apart in js/mappe.js).
import { layout, evLen, measNo, openAt, fixSlurs, VKEY } from './editor.js';
import { partsOf } from './omrteile.js';

const copy = (x) => JSON.parse(JSON.stringify(x)), stavesOf = (sc) => sc.parts.flatMap((p) => p.staves), count = (l) => (l || []).filter((e) => !e.hid).length;
const BIG = 5000, GOOD = 2500; // events: from BIG on a phone takes very long to open the piece, GOOD opens quickly
/** how much there is to draw and to play */
export const weight = (sc) => stavesOf(sc).reduce((n, st) => n + VKEY.reduce((k, v) => k + count(st[v]), 0), 0);
export const tooBig = (sc) => weight(sc) > BIG;

// how much begins in every bar
function perBar(sc, L) {
  const W = Array(L.nMeas).fill(0); for (const st of stavesOf(sc)) for (const v of VKEY) { let t = 0; for (const e of st[v] || []) { if (!e.hid) W[Math.min(L.nMeas - 1, L.measAt(t + 0.01))]++; t += evLen(e); } } return W;
}
/** bars a part may not begin with: in the middle of a repeat, of its endings, or between a jump and its target */
export function shutBars(sc, n) {
  const M = sc.meas || {}, A = (m) => M[m] || {}, no = new Set(), lock = (a, b) => { for (let m = a + 1; m <= b; m++) no.add(m); }, head = (m) => { let k = m; while (k > 0 && !A(k).head) k--; return k; };
  let open = null, after = 0;
  for (let m = 0; m < n; m++) {
    const a = A(m); if (a.head && open == null) after = m; if (a.bar === 'repS' || a.bar === 'repB') open = m;
    if (a.bar === 'repE' || a.bar === 'repSE' || a.bar === 'repB') { lock(open ?? after, m); after = m + 1; open = a.bar === 'repSE' ? m + 1 : null; }
    if (a.volta && m) { let k = m; while (k > 0 && A(k - 1).volta) k--; lock(Math.max(0, k - 1), m); }
  }
  for (let m = 0; m < n; m++) {
    const J = /^(dc|ds)/.exec(A(m).nav || ''); if (!J) continue; let a = head(m), b = m;
    if (J[1] === 'ds') for (let k = m; k >= 0; k--) if (A(k).nav === 'segno') { a = k; break; }
    for (let k = a; k < n; k++) { if (k > m && A(k).head) break; if (/^coda/.test(A(k).nav || '')) b = Math.max(b, k); } lock(a, b);
  }
  return no;
}
// bars that go on with a tone of the bar before
function tiedBars(sc, L) {
  const at = new Map(L.mStart.map((t, m) => [Math.round(t), m])), out = new Map();
  for (const st of stavesOf(sc)) for (const v of VKEY) { let t = 0; for (const e of st[v] || []) { t += evLen(e); if (e.tie && at.has(Math.round(t))) { const m = at.get(Math.round(t)); out.set(m, (out.get(m) || 0) + 1); } } } return out;
}
/** first bars of n parts of about the same size, at places where the music lets go */
export function evenCuts(sc, n) {
  const L = layout(sc), N = L.nMeas, W = perBar(sc, L), no = shutBars(sc, N), M = sc.meas || {}, tied = tiedBars(sc, L), from = new Set((sc.scan && sc.scan.from) || []), sum = [0]; W.forEach((w) => sum.push(sum[sum.length - 1] + w + 0.5));
  const all = sum[N], size = all / n, out = [0];
  const nice = (m) => { const a = M[m] || {}, b = M[m - 1] || {}; return (a.head ? 60 : 0) + (/^(end|dbl|double|final|repE|repSE)/.test(b.bar || '') ? 30 : 0) + (a.reh ? 18 : 0) + (a.key != null || a.time ? 14 : 0) + (a.tempo ? 12 : 0) + (W[m - 1] <= L.staves.length * 1.2 ? 6 : 0) + (from.has(m) ? 8 : 0) - Math.min(30, (tied.get(m) || 0) * 10); };
  for (let i = 1; i < n; i++) {
    const want = (all * i) / n; let best = null; const last = out[out.length - 1];
    for (let m = last + 1; m < N; m++) { if (no.has(m)) continue; const off = Math.abs(sum[m] - want) / size, v = nice(m) - off * off * 400; if (!best || v > best.v) best = { m, v, off }; }
    if (best && best.off < 0.75) out.push(best.m);
  }
  return out;
}
/** the movements of a work; a movement that is too long itself is cut again */
export function headCuts(sc) {
  const H = partsOf(sc); if (H.length < 2) return null; const L = layout(sc), W = perBar(sc, L);
  return H.flatMap((h, i) => {
    const b = i + 1 < H.length ? H[i + 1].m : L.nMeas, w = W.slice(h.m, b).reduce((a, q) => a + q, 0); if (w <= BIG) return [{ m: h.m, n: h.n }];
    const C = evenCuts(cutPiece(sc, h.m, b).sc, Math.ceil(w / GOOD)); return C.map((m, k) => ({ m: h.m + m, n: C.length > 1 ? `${h.n} (${k + 1})` : h.n }));
  });
}
/** how many parts would be good */
export const goodCount = (sc) => Math.max(2, Math.min(40, Math.ceil(weight(sc) / GOOD)));

// where a list of events is cut; grace notes belong to the note behind them
const cutAt = (sc, ev, t) => { let i = openAt(sc, ev, t); while (i > 0 && ev[i - 1].gr) i--; return i; };
const PAIRS = [['hp', 'hpE'], ['ped', 'pedE'], ['ott', 'ottE']];
// signs that begin in one part and end in another one
function mend(ev) {
  fixSlurs(ev); for (const [a, b] of PAIRS) { let on = null; for (const e of ev) { if (e[b]) { if (on) on = null; else delete e[b]; } if (e[a]) { if (on) delete on[a]; on = e; } } if (on) delete on[a]; }
  const z = ev[ev.length - 1]; if (z && z.tie) delete z.tie;
}
/** the bars a … b - 1 as a piece of their own, with key, metre, tempo and clefs as they are there, and with its places on the scan */
export function cutPiece(sc, a, b) {
  const L = layout(sc), N = L.nMeas, t0 = L.mStart[a], t1 = b < N ? L.mStart[b] : Infinity, out = copy(sc), S = sc.scan, M = sc.meas || {}, was = new Map();
  stavesOf(out).forEach((st, gi) => {
    let clef = st.clef, t = 0; for (const e of st.ev || []) { if (t > t0 + 0.5) break; if (e.clef) { clef = e.clef; if (Math.abs(t - t0) < 0.5) delete e.clef; } t += evLen(e); } st.clef = clef;
    VKEY.forEach((key, v) => {
      const ev = st[key]; if (!ev) return; ev.forEach((e, i) => { e._i = i; }); let len = ev.reduce((n, e) => n + evLen(e), 0);
      if (v && len <= t0 + 0.5) { delete st[key]; return; } if (t1 < len - 0.5) ev.splice(cutAt(sc, ev, t1)); if (t0 > 0) ev.splice(0, cutAt(sc, ev, t0));
      len = 0; for (const e of ev) { if (e.rp && len < L.mLen[a] - 0.5) delete e.rp; len += evLen(e); } mend(ev); // a sign "the same bar again" needs its bar in the same part
      if (v && !ev.some((e) => !e.rest)) { delete st[key]; return; } ev.forEach((e, i) => { if (e._i != null) was.set(gi + ':' + v + ':' + e._i, i); delete e._i; });
    });
  });
  const meas = {}; for (const [k, q] of Object.entries(M)) if (+k >= a && +k < b) meas[k - a] = copy(q);
  if (a > 0) {
    let time = [sc.beats, sc.beatType], key = sc.fifths, tempo = sc.tempo, word = null; for (let m = 1; m <= a; m++) { const q = M[m]; if (!q) continue; if (q.time) time = q.time; if (q.key != null) key = q.key; if (q.tempo) { tempo = q.tempo; word = m === a ? q.tempoText || null : null; } else if (m === a && q.tempoText) word = q.tempoText; }
    [out.beats, out.beatType] = time; out.fifths = key; out.tempo = tempo; if (word) out.tempoText = word; else delete out.tempoText; delete out.pickup; out.no0 = measNo(L, a) - 1; delete out.verses;
    const q = meas[0]; if (q) { for (const k of ['time', 'key', 'tempo', 'tempoText', 'rel', 'brk', 'pbrk', 'clear']) delete q[k]; }
  }
  if (meas[0]) { delete meas[0].head; if (!Object.keys(meas[0]).length) delete meas[0]; } if (Object.keys(meas).length) out.meas = meas; else delete out.meas;
  let pages = null;
  if (S) {
    const inB = (m) => m >= a && m < b, ev = (g, v, i) => was.get(g + ':' + (v || 0) + ':' + i), B = (S.bars || []).slice(a, b), P = B.filter(Boolean).map((q) => q[0]), q = { ...copy(S), id: Math.random().toString(36).slice(2, 9) }; out.scan = q;
    if (S.bars) { const p0 = P.length ? Math.min(...P) : 0, p1 = P.length ? Math.max(...P) : 0; pages = [p0, p1]; q.bars = B.map((x) => x && [x[0] - p0, ...copy(x.slice(1))]); if (S.from) q.from = S.from.slice(p0, p1 + 1).map((m) => Math.max(0, Math.min(b - a, m - a))); if (S.hand) { q.hand = S.hand.filter((p) => p >= p0 && p <= p1).map((p) => p - p0); if (!q.hand.length) delete q.hand; } }
    if (S.doubt) q.doubt = S.doubt.filter((d) => inB(d[1])).map((d) => [d[0], d[1] - a, ...d.slice(2)]); if (S.nums) q.nums = S.nums.filter((d) => inB(d[0])).map((d) => [d[0] - a, ...d.slice(1)]);
    if (S.alt) q.alt = Object.fromEntries(Object.entries(S.alt).map(([k, v]) => [k.split(':').map(Number), v]).filter(([k]) => inB(k[1])).map(([k, v]) => [k[0] + ':' + (k[1] - a), copy(v)]));
    if (S.heads) q.heads = S.heads.filter((h) => ev(h[0], h[1], h[2]) != null).map((h) => [h[0], h[1], ev(h[0], h[1], h[2]), ...h.slice(3)]); if (S.two) q.two = S.two.filter((d) => inB(d.m)).map((d) => ({ ...copy(d), m: d.m - a }));
    if (S.ok) q.ok = S.ok.map((id) => { const x = id.split(':'); if (!(+x[3] >= a && +x[3] < b)) return null; if (x[0] === 'text' && x[4]) { const i = ev(x[1], x[2], x[4]); if (i == null) return null; x[4] = i; } x[3] = +x[3] - a; return x.join(':'); }).filter(Boolean);
    if (S.auto) q.auto = S.auto.filter((d) => inB(d.m)).map((d) => ({ ...copy(d), m: d.m - a, ...(d.ei != null ? { ei: ev(d.gi, d.v, d.ei) ?? 0 } : {}) }));
  }
  return { sc: out, pages };
}
/** list: [{ m: first bar, n: name }] → [{ sc, pages, tn, nm }], the first one carries the name of the whole piece */
export function pieces(sc, list, all = sc.title || 'Stück') {
  const L = layout(sc);
  return list.map((x, i) => { const p = cutPiece(sc, x.m, i + 1 < list.length ? list[i + 1].m : L.nMeas), tn = (x.n || '').trim() || `Teil ${i + 1}`, nm = `${all} – ${tn}`; p.sc.title = i ? nm : sc.title || all; if (!i) { if (!p.sc.subtitle && tn !== all && !/^Teil \d+$/.test(tn)) p.sc.subtitle = tn; } else delete p.sc.subtitle; return { ...p, tn, nm }; });
}

/** the window. H: { sc, dialog, esc, folders: html of the options or null, why, whole: text of the other button, done({ list, folder, set }), no() } */
export function openParts(H) {
  const { sc, esc } = H, L = layout(sc), N = L.nMeas, heads = headCuts(sc), from = (sc.scan && sc.scan.from) || [], bars = (sc.scan && sc.scan.bars) || []; let how = heads ? 'head' : 'even', n = Math.min(goodCount(sc), N), list = [], done = false;
  const d = H.dialog('In Teile aufteilen', `<p class="muted small">${esc(H.why || 'Ein langes Stück öffnet sich am Handy langsam. In Teilen geht alles schnell.')} In den Dateien bleibt es ein Eintrag: ein Stapel, den du wie eine Setliste durchgehst.</p>
    <div class="teil-how seg${heads ? '' : ' hidden'}" role="group" aria-label="Wie aufteilen"><button type="button" class="segb" data-h="head">Nach Sätzen</button><button type="button" class="segb" data-h="even">Gleich lang</button></div>
    <div class="teil-n"><button type="button" class="btn" data-n="-1" aria-label="Weniger Teile">−</button><b></b><button type="button" class="btn" data-n="1" aria-label="Mehr Teile">+</button></div><div class="teil-l"></div>
    ${H.folders ? `<label class="srow">Sammlung <select data-f>${H.folders}</select></label>` : ''}`, async (x) => {
    if (list.length < 2) return false; done = true; const ok = x.querySelector('[data-ok]'); ok.disabled = true; ok.textContent = 'Einen Moment …'; await new Promise((r) => setTimeout(r, 30));
    try { await H.done({ list, folder: H.folders ? x.querySelector('[data-f]').value : null}); } catch (e) { done = false; ok.disabled = false; ok.textContent = 'Aufteilen'; throw e; }
  });
  d.classList.add('teil-dlg'); d.querySelector('[data-ok]').textContent = 'Aufteilen'; if (H.whole) d.querySelector('[data-x]').textContent = H.whole;
  const make = () => { list = how === 'head' ? heads.map((h) => ({ ...h })) : evenCuts(sc, n).map((m, i) => ({ m, n: `Teil ${i + 1}` })); };
  const page = (m) => { const b = bars[m] || bars[m + 1]; return b ? b[0] + 1 : 0; };
  const draw = () => {
    d.querySelectorAll('[data-h]').forEach((b) => { b.classList.toggle('active', b.dataset.h === how); b.setAttribute('aria-pressed', b.dataset.h === how); }); d.querySelector('.teil-n').classList.toggle('hidden', how === 'head'); d.querySelector('.teil-n b').textContent = `${list.length} ${list.length === 1 ? 'Teil' : 'Teile'}`; d.querySelector('[data-ok]').disabled = list.length < 2;
    d.querySelector('.teil-l').innerHTML = list.map((x, i) => { const e = (i + 1 < list.length ? list[i + 1].m : N) - 1, p = page(x.m), q = page(e); return `<label><em>${i + 1}</em><input maxlength="120" data-i="${i}" value="${esc(x.n)}" aria-label="Name von Teil ${i + 1}"><small>Takt ${measNo(L, x.m)}–${measNo(L, e)}${p ? `<br>Seite ${p}${q > p ? '–' + q : ''}` : ''}</small></label>`; }).join('') || ''; if (list.length < 2) d.querySelector('.teil-l').innerHTML = '<p class="muted small">Hier gibt es keine gute Stelle zum Teilen, zum Beispiel weil alles in einer Wiederholung steht.</p>';
  };
  d.addEventListener('click', (e) => { const h = e.target.closest('[data-h]'), k = e.target.closest('[data-n]'); if (h) { how = h.dataset.h; make(); draw(); } if (k) { const s = +k.dataset.n, was = list.length; for (let i = 0; i < 12; i++) { const m = n + s; if (m < 2 || m > Math.min(60, N)) break; n = m; make(); if (list.length !== was) break; } draw(); } });
  d.addEventListener('input', (e) => { if (e.target.dataset.i) list[+e.target.dataset.i].n = e.target.value; }); d.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') d.remove(); });
  new MutationObserver((m, ob) => { if (!d.isConnected) { ob.disconnect(); if (!done && H.no) H.no(); } }).observe(document.body, { childList: true });
  make(); draw(); setTimeout(() => { if (document.activeElement && d.contains(document.activeElement)) document.activeElement.blur(); }, 60); return d;
}
