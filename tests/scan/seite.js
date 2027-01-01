// Läuft im Browser: liest Blätter auf demselben Weg wie die App und vergleicht sie mit der richtigen Fassung.
import { recogniseSmart, toScore } from '/js/omr.js';
import { pick, mainSong } from '/js/omrblock.js';
import { layout, evLen, fromMusicXML, toMusicXML } from '/js/editor.js';
import { plausible, cards } from '/js/plausible.js';
import { autoFix } from '/js/plausauto.js';
import { checkText } from '/js/spell.js';
import { drawBar } from '/js/barview.js';

const NAME = ['C', 'Cis', 'D', 'Es', 'E', 'F', 'Fis', 'G', 'As', 'A', 'B', 'H'], WERT = { w: 'Ganze', h: 'Halbe', q: 'Viertel', e: 'Achtel', s: '16tel', t: '32tel', x: '64tel' };
const ton = (m) => NAME[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
const wert = (e) => (WERT[e.d] || e.d) + '.'.repeat(e.dots || 0) + (e.tup ? ' (Triole)' : '');

// je Zeile und Takt die Noten: Einsatz, Ton, Länge, Triole, Haltebogen
function takte(sc) {
  const L = layout(sc), out = L.staves.map(() => Array.from({ length: L.nMeas }, () => []));
  L.pv.forEach((pv) => pv.forEach((ps, gi) => ps.forEach((q) => {
    if (!q.first || q.e.gr || q.e.rest) return; const m = L.measAt(q.t + 0.01); if (!out[gi][m]) return;
    for (const n of q.e.n) out[gi][m].push({ t: Math.round(q.t - L.mStart[m]), m: n.m, l: Math.round(evLen(q.e)), tup: !!q.e.tup, tie: !!(q.e.tie || n.tie), w: wert(q.e) });
  })));
  out.forEach((s) => s.forEach((b) => b.sort((x, y) => x.t - y.t || x.m - y.m || x.l - y.l)));
  return { L, T: out, n: L.nMeas };
}
const sig = (b) => b.map((x) => `${x.t}:${x.m}:${x.l}${x.tup ? '3' : ''}${x.tie ? '~' : ''}`).join(' ');

// was in einem Takt anders ist
function unterschiede(ist, soll) {
  const A = [...ist], out = [], rest = [];
  for (const s of soll) {
    let i = A.findIndex((a) => a.t === s.t && a.m === s.m && a.l === s.l); if (i < 0) i = A.findIndex((a) => a.t === s.t && a.m === s.m); if (i < 0) { rest.push(s); continue; }
    const a = A.splice(i, 1)[0];
    if (a.tup !== s.tup) out.push(['Triole', `${ton(s.m)}: ${a.w} statt ${s.w}`]); else if (a.l !== s.l) out.push(['Notenwert', `${ton(s.m)}: ${a.w} statt ${s.w}`]);
    if (a.tie !== s.tie) out.push(['Haltebogen', `${ton(s.m)}: Haltebogen ${s.tie ? 'fehlt' : 'zu viel'}`]);
  }
  for (const s of rest) {
    let i = A.findIndex((a) => a.t === s.t); if (i >= 0) { const a = A.splice(i, 1)[0]; out.push(['Ton', `${ton(a.m)} statt ${ton(s.m)}`]); continue; }
    i = A.findIndex((a) => a.m === s.m); if (i >= 0) { A.splice(i, 1); out.push(['Einsatz', `${ton(s.m)} an der falschen Stelle`]); continue; }
    out.push(['fehlt', `${ton(s.m)} ${s.w} fehlt`]);
  }
  for (const a of A) out.push(['zu viel', `${ton(a.m)} ${a.w} zu viel`]);
  return out;
}
// Takte einander zuordnen, auch wenn einer fehlt oder zu viel ist: ist[j] gehört zu paar[j] (-1 = zu viel gelesen)
function zuordnen(A, B) {
  const n = A.n, k = B.n, S = A.T.length, C = (i, j) => { let w = 0, z = 0; for (let s = 0; s < S; s++) { const a = A.T[s][i], b = B.T[s][j]; w += Math.max(a.length, b.length, 1); z += Math.min(Math.max(a.length, b.length, 1), unterschiede(a, b).length); } return z / w; };
  const D = Array.from({ length: n + 1 }, () => new Float64Array(k + 1)), W = Array.from({ length: n + 1 }, () => new Uint8Array(k + 1)), G = 0.8;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) {
    if (!i && !j) continue; let b = 1e9, w = 0;
    if (i && j) { b = D[i - 1][j - 1] + C(i - 1, j - 1); w = 1; } if (i && D[i - 1][j] + G < b) { b = D[i - 1][j] + G; w = 2; } if (j && D[i][j - 1] + G < b) { b = D[i][j - 1] + G; w = 3; }
    D[i][j] = b; W[i][j] = w;
  }
  const paar = Array(n).fill(-1), fehlt = []; let i = n, j = k;
  while (i || j) { const w = W[i][j]; if (w === 1) paar[--i] = --j; else if (w === 2) i--; else fehlt.unshift(--j); }
  return { paar, fehlt };
}

const holen = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error('Nicht gefunden: ' + u); return r; };
async function seiten(datei) {
  if (/\.pdf$/i.test(datei)) return (await import('/js/docview.js')).pdfPages(await (await holen(datei)).arrayBuffer());
  return [async () => createImageBitmap(await (await holen(datei)).blob())];
}

let S = null;
// eine Seite oder mehrere als ein Stück lesen
export async function lesen(dateien, soll) {
  const alle = []; for (const d of dateien) alle.push(...await seiten(d));
  const rs = [], zeit = []; let how = '';
  for (const hol of alle) {
    const t = performance.now(), src = await hol(), r = await recogniseSmart(src, null, null); if (src.close) src.close();
    if (r.classic) console.warn('Netz lief nicht, altes Verfahren: ' + r.classic);
    if (r.net && r.staves.length) try { r.text = await (await import('/js/omrtext.js')).readTexts(r, { first: !rs.some((q) => q.staves.some((s) => s.H.length)) || alle.length <= 6 }); } catch (e) { console.warn('Text: ' + e.message); }
    if (r.full) r.full = { w: r.full.w, h: r.full.h }; rs.push(r); zeit.push(Math.round((performance.now() - t) / 100) / 10);
  }
  try { how = (await import('/js/omrnet.js')).how(); } catch (e) { /* altes Verfahren */ }
  if (!rs.some((r) => r.staves.length)) return { leer: true, seiten: rs.length, zeit };
  const lied = mainSong(rs), sc = toScore(lied < 0 ? rs : pick(rs, lied)); if (!sc) return { leer: true, seiten: rs.length, zeit }; // nur Text oder Bilder
  const auto = await autoFix(sc, checkText), A = takte(sc), K = cards([...plausible(sc, { max: 999 }), ...await checkText(sc)]);
  const frage = new Map(); for (const x of K.big) for (const q of [x, ...(x.peers || [])]) frage.set(q.gi + ':' + q.m, q.msg);
  S = { sc, A, bild: rs.map((r) => r.img), gut: null, B: null, Z: null };
  const out = {
    seiten: rs.length, zeit, how, takte: A.n, zeilen: A.T.length, stimmen: sc.parts.map((p) => p.name), titel: sc.title, auto: auto.map((a) => a.bar + ': ' + a.t), kleinigkeiten: K.small.length, fragen: K.big.length,
    lesung: A.T.map((s) => s.map(sig)), xml: toMusicXML(sc), liste: [],
  };
  let U = null;
  if (soll) {
    const gut = fromMusicXML(await (await import('/js/score.js')).fileToMusicXML(await (await holen(soll)).arrayBuffer(), soll)), B = takte(gut);
    if (B.T.length !== A.T.length) out.passtNicht = `gelesen ${A.T.length} Notenzeilen, richtig sind ${B.T.length}`;
    else { S.gut = gut; S.B = B; S.Z = zuordnen(A, B); U = (gi, m) => (S.Z.paar[m] < 0 ? [['Takt', 'Takt zu viel gelesen']] : unterschiede(A.T[gi][m], B.T[gi][S.Z.paar[m]])); out.fehlendeTakte = S.Z.fehlt.map((j) => j + 1); out.solltakte = B.n * B.T.length; out.sollnoten = B.T.flat(2).length; }
  }
  for (let m = 0; m < A.n; m++) for (let gi = 0; gi < A.T.length; gi++) out.liste.push({ m, gi, takt: m + 1, name: zeilenName(sc, gi), frage: frage.get(gi + ':' + m) || '', fehler: U ? U(gi, m) : null, paar: S.Z ? S.Z.paar[m] : null });
  return out;
}
function zeilenName(sc, gi) { let i = 0; for (const p of sc.parts) for (let k = 0; k < p.staves.length; k++, i++) if (i === gi) return p.staves.length > 1 ? `${p.name} ${k + 1}` : p.name || 'Zeile ' + (gi + 1); return ''; }

// Ausschnitt vom Blatt wie im Prüfdialog der App
function ausschnitt(m, gi) {
  const b = S.sc.scan && S.sc.scan.bars && S.sc.scan.bars[m], im = b && S.bild[b[0]], st = b && b.slice(3).find((q) => q[0] === gi); if (!im || !st) return null;
  const h = st[2] - st[1], y0 = Math.max(0, Math.round(st[1] - h * 1.1)), y1 = Math.min(im.h, Math.round(st[2] + h * 1.1)), x0 = Math.max(0, b[1]), x1 = Math.min(im.w, b[2]); if (x1 - x0 < 10 || y1 - y0 < 10) return null;
  const c = document.createElement('canvas'); c.width = x1 - x0; c.height = y1 - y0; const g = c.getContext('2d'), d = g.createImageData(c.width, c.height);
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) { const v = im.gray[(y0 + y) * im.w + x0 + x], i = (y * c.width + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0); const i = new Image(); i.src = c.toDataURL('image/png'); return i;
}
// Karten für diese Takte: oben das Blatt, darunter die Lesung, bei Fehlern auch die richtige Fassung
export async function karten(liste) {
  const root = document.getElementById('k'); root.replaceChildren();
  const el = (t, k, x) => { const e = document.createElement(t); if (k) e.className = k; if (x != null) e.textContent = x; return e; };
  const zeichne = async (box, sc, gi, m) => { for (let i = 0; i < 3 && !box.firstChild; i++) await drawBar(box, sc, { gi, m, marks: [] }); if (!box.firstChild) box.textContent = '(leer)'; };
  for (const q of liste) {
    const falsch = q.fehler && q.fehler.length, c = el('section', 'karte' + (falsch ? ' falsch' : q.frage ? ' frage' : '')); root.append(c);
    c.append(el('h2', '', `Takt ${q.takt} · ${q.name}`)); const p = ausschnitt(q.m, q.gi); if (p) { await p.decode(); c.append(p); } else c.append(el('p', '', '(kein Ausschnitt)'));
    const a = el('div', 'takt'); c.append(el('small', '', 'gelesen'), a); await zeichne(a, S.sc, q.gi, q.m);
    if (falsch && q.paar >= 0) { const b = el('div', 'takt'); c.append(el('small', '', 'richtig'), b); await zeichne(b, S.gut, q.gi, q.paar); }
    if (falsch) c.append(el('p', 'msg', q.fehler.map((f) => f[1]).join(' · '))); if (q.frage) c.append(el('p', 'msg', 'Frage: ' + q.frage));
  }
  return root.innerHTML;
}
window.scan = { lesen, karten };
