// Doubtful bars of a scan for a language model that can see pictures (Claude, ChatGPT, Gemini …): the standard request and the
// way back. Nothing is sent from here: the user hands over a picture and this text and brings the answer back (js/kiui.js).
// An answer is foreign input: only what fits the small language below is read, and only bars that work out are taken.
// Pure module. Test: node tests/ki.test.mjs
//
// One voice of a bar is a line of signs:  F#4:4.  C5+E5:8/3  r:4  x:2  G4:2~  D5:8g
//   pitch as it is written on the sheet with every accidental that is in force; value 1 2 4 8 16 32 64, dots, /3 = triplet,
//   ~ = tied to the next note, g = grace note, r = rest, x = nothing printed here (further voices only)
import { layout, evLen, spell, decompose, openAt, putAt, fixSlurs, tupCount, normKey, partKeyShift, STEPS, STEP_PC, CLEFS, VKEY, measNo } from './editor.js';
import { barOf } from './gleich.js';
import { readings } from './lesart.js';
import { wordsOf, spread } from './spell.js';

const D = { w: 1, h: 2, q: 4, e: 8, s: 16, t: 32, x: 64 }, DN = Object.fromEntries(Object.entries(D).map(([k, v]) => [v, k])), cp = (x) => JSON.parse(JSON.stringify(x));
const LINES = { G: ['E4', 'F5'], G8: ['E3', 'F4'], G8a: ['E5', 'F6'], F: ['G2', 'A3'], C3: ['F3', 'G4'], C4: ['D3', 'E4'] }, ACC = { '-2': 'bb', '-1': 'b', 0: '', 1: '#', 2: '##' };
const keyAt = (sc, L, gi, m) => normKey((L.mKey[m] || 0) + partKeyShift(sc, L.staves[gi].pi));
const sum = (l) => l.reduce((a, e) => a + (e.gr ? 0 : evLen(e)), 0);
export function clefAt(sc, L, gi, m) { const s = L.staves[gi].s; let c = s.clef, t = 0; for (const e of s.ev || []) { if (t > L.mStart[m] + 0.5) break; if (e.clef) c = e.clef; t += evLen(e); } return c; }

const sign = (e, f) => (e.rest ? (e.hid ? 'x' : 'r') : e.n.map((n) => { const q = spell(n.m, f, n.p || 0); return q.step + ACC[q.alter] + q.oct; }).join('+')) + ':' + D[e.d] + '.'.repeat(e.dots || 0) + (e.tup ? '/' + tupCount(e.tup) : '') + (e.gr ? 'g' : '') + (e.tie && !e.rest ? '~' : '');
export const lineOf = (ev, f) => ev.map((e) => sign(e, f)).join(' ');
/** the voices of a bar as lines, or null: something runs over a bar line, or drums */
export function linesOf(sc, gi, m, L = layout(sc)) {
  if (!L.staves[gi] || !(m >= 0 && m < L.nMeas) || clefAt(sc, L, gi, m) === 'perc') return null; const b = barOf(sc, L, gi, m), f = b && keyAt(sc, L, gi, m); if (!b || b.V.some((l) => l.ev.some((e) => !D[e.d]))) return null;
  const out = []; for (const l of b.V) out[l.v] = lineOf(l.ev, f); for (let v = 0; v < out.length; v++) out[v] ||= ''; return out;
}

/** a line back into notes; throws what is wrong with it, in words for the user */
export function eventsOf(line, f = 0) {
  const S = String(line == null ? '' : line).trim().split(/[\s,|]+/).filter(Boolean); if (S.length > 80) throw new Error('zu viele Zeichen');
  return S.map((s) => {
    const q = /^([^:]+):(\d+)(\.{0,2})(?:\/(\d+))?(g?~?|~g)$/.exec(s), d = q && DN[+q[2]]; if (!d) throw new Error(`„${s.slice(0, 20)}“ ist nicht lesbar`);
    const e = { d, dots: q[3].length, rest: /^[rx]$/i.test(q[1]), n: [] }; if (q[4]) { const n = +q[4]; if (n < 2 || n > 12 || n === 8) throw new Error(`„${s.slice(0, 20)}“ ist nicht lesbar`); e.tup = n === 3 ? true : n; }
    if (e.rest) { if (/^x$/i.test(q[1])) e.hid = true; return e; } if (q[5].includes('g')) e.gr = true; if (q[5].includes('~')) e.tie = true;
    for (const t of q[1].split('+')) {
      const z = /^([A-Ga-g])(##|bb|#|b|♯|♭|♮|n)?(-?\d)$/.exec(t); if (!z) throw new Error(`„${t.slice(0, 12)}“ ist kein Ton`);
      const step = z[1].toUpperCase(), a = { '##': 2, '#': 1, '♯': 1, b: -1, '♭': -1, bb: -2 }[z[2]] || 0, m = (+z[3] + 1) * 12 + STEP_PC[step] + a; if (m < 12 || m > 120) throw new Error(`„${t}“ liegt außerhalb`);
      const p = [0, Math.sign(a), a].find((p) => { const w = spell(m, f, p); return w.step === step && w.alter === a; }) || 0; if (!e.n.some((n) => n.m === m)) e.n.push({ m, p });
    }
    if (e.n.length > 10) throw new Error('zu viele Töne'); e.n.sort((x, y) => x.m - y.m); return e;
  });
}
const quarters = (t) => String(+(t / 48).toFixed(2)).replace('.', ',');
const gap = (len) => decompose(len).map((q) => ({ d: q.d, dots: q.dots || 0, rest: true, n: [], hid: true }));
/** all voices of an answer, checked against the length of the bar */
export function voicesOf(sc, gi, m, lines, L = layout(sc)) {
  if (!Array.isArray(lines) || !lines.length || lines.length > VKEY.length) throw new Error('keine Stimmen angegeben'); const f = keyAt(sc, L, gi, m), len = L.mLen[m];
  return lines.map((s, v) => {
    const ev = eventsOf(s, f), t = sum(ev); if (v && !ev.some((e) => !e.rest)) return null;
    if (t > len + 0.6 || (!v && t < len - 0.6)) throw new Error(`Der Takt geht nicht auf: ${quarters(t)} statt ${quarters(len)} Viertel`);
    if (v) { if (len - t > 0.6) ev.push(...gap(len - t)); } else ev.forEach((e) => { delete e.hid; }); return ev;
  });
}

const OWN = new Set(['d', 'dots', 'tup', 'tl', 'rest', 'n', 'gr', 'tie', 'hid']), MARK = /^(clef|reh|txt|dyn|ch|chord|lyr|ly\d|hp|hpE|ped|pedE|ott|ottE|rp)$/;
// words, dynamics, slurs and the place on the sheet stay with the note they belong to
function keep(old, neu) {
  const at = (l) => { let t = 0; return l.map((e) => { const q = { e, t }; t += e.gr ? 0 : evLen(e); return q; }); }, A = at(old), Z = at(neu), give = (o, e, only) => { for (const k of Object.keys(o)) if (!OWN.has(k) && e[k] === undefined && (!only || MARK.test(k))) e[k] = cp(o[k]); };
  const note = (q) => !q.e.rest && !q.e.gr, a = A.filter(note), z = Z.filter(note), pair = new Map(); if (a.length === z.length) a.forEach((o, i) => pair.set(o, z[i])); else { const used = new Set(); for (const o of a) { const n = z.find((q) => !used.has(q) && Math.abs(q.t - o.t) < 1); if (n) { used.add(n); pair.set(o, n); } } }
  for (const o of A) if (!note(o)) { const n = Z.find((q) => !note(q) && !!q.e.gr === !!o.e.gr && Math.abs(q.t - o.t) < 1 && ![...pair.values()].includes(q)); if (n) pair.set(o, n); }
  for (const [o, n] of pair) { give(o.e, n.e); if (o.e.gr && n.e.gr) n.e.gr = o.e.gr; if (!o.e.rest && !n.e.rest) n.e.n = n.e.n.map((x) => { const w = o.e.n.find((y) => y.m === x.m); return w ? { ...cp(w), p: x.p } : x; }); }
  for (const o of A) if (!pair.has(o) && Z.length) { const n = Z.reduce((b, q) => (Math.abs(q.t - o.t) < Math.abs(b.t - o.t) ? q : b)); give(o.e, n.e, true); }
}
function ties(ev, a, b) { for (let i = Math.max(0, a); i <= b && i < ev.length; i++) { const e = ev[i]; if (!e.tie || e.rest) continue; let j = i + 1; while (ev[j] && ev[j].gr) j++; if (!ev[j] || ev[j].rest || !e.n.some((n) => ev[j].n.some((q) => q.m === n.m))) delete e.tie; } }
/** puts the voices into the bar; false: it cannot be taken out as a whole */
export function putVoices(sc, gi, m, voices) {
  const L = layout(sc), b = barOf(sc, L, gi, m); if (!b || !voices[0]) return false; const st = L.staves[gi].s, T = L.mStart[m], len = L.mLen[m];
  for (let v = 0; v < VKEY.length; v++) {
    const old = b.V.find((l) => l.v === v), key = VKEY[v]; let neu = voices[v] ? cp(voices[v]) : null; if (!neu && !old) continue; neu ||= gap(len); let a;
    if (old) { keep(old.ev, neu); a = old.a; st[key].splice(a, old.ev.length, ...neu); }
    else { const ev = (st[key] ||= []), n0 = ev.length; a = openAt(sc, ev, T); for (let i = n0; i < ev.length; i++) if (ev[i].rest) ev[i].hid = true; putAt(sc, ev, a, neu); }
    ties(st[key], a - 1, a + neu.length - 1); fixSlurs(st[key]);
  }
  return true;
}

// ----- words: { word: true, gi, v, m, key, ei, t, text } text = as it was read, '' = a note without a syllable -----
const plain = (s) => String(s || '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N}\s'’‘`´.,;:!?"“”„()‿…-]/gu, '').replace(/[‐‑–—]/g, '-').replace(/\s+/g, ' ').trim();
const evOf = (sc, q) => { const s = sc.parts.flatMap((x) => x.staves)[q.gi]; return (s && s[VKEY[q.v]]) || []; };
/** the notes of the word as the piece is now (a correction before it may have moved them), or null */
export function wordAt(sc, q, all = wordsOf(sc)) {
  const { L, words } = all;
  if (!q.text) { const z = ((L.pv[q.v] || [])[q.gi] || []).find((z) => z.first && !z.e.rest && !z.e.gr && Math.abs(z.t - q.t) < 1 && !z.e[q.key]); return z ? { parts: [{ ei: z.ei, m: q.m, s: '' }], before: '', after: '' } : null; }
  const line = words.filter((o) => o.gi === q.gi && o.v === q.v && o.key === q.key), l = line.filter((o) => o.raw === q.text && o.parts[0].m === q.m); if (!l.length) return null;
  const o = l.reduce((a, b) => (Math.abs(b.parts[0].t - q.t) < Math.abs(a.parts[0].t - q.t) ? b : a)), i = line.indexOf(o), say = (r) => r.map((w) => w.raw).join(' '); return { parts: o.parts, before: say(line.slice(Math.max(0, i - 3), i)), after: say(line.slice(i + 1, i + 4)) };
}
/** the text of an answer over the notes of the word; throws in words for the user */
export function syllables(text, parts) {
  const t = plain(text).slice(0, 120), n = parts.length; if (!/[\p{L}\p{N}]/u.test(t)) throw new Error('Die KI erkennt hier keinen Text');
  const W = t.replace(/\s*-\s*/g, '-').split(' ').map((w) => w.split(/-+/).filter(Boolean)).filter((w) => w.length), S = W.flatMap((w, i) => w.map((s, k) => s + (k < w.length - 1 || (i === W.length - 1 && /-$/.test(t)) ? '-' : '')));
  if (S.length > n) throw new Error(`Zu viele Silben: ${S.length} statt ${n}`);
  if (S.length === 1 && n > 1 && !/-$/.test(t)) { const core = S[0].replace(/[^\p{L}'’]+$/gu, '').replace(/^[^\p{L}]+/gu, ''), c = core && spread(parts.map((p) => p.s), core); if (c && c.every(Boolean)) return c.map((x, i) => x + (i < n - 1 ? '-' : '')); }
  return S;
}
export function putWord(sc, q, syl, at = wordAt(sc, q)) { if (!at) return false; const ev = evOf(sc, q); at.parts.forEach((p, i) => { if (syl[i]) ev[p.ei][q.key] = syl[i]; else delete ev[p.ei][q.key]; }); return true; }
const asRead = (sc, q, at) => { const ev = evOf(sc, q); return at && at.parts.map((p) => ev[p.ei][q.key] || ''); };
// syllables as one text: "Welt sin-gen"
export const joined = (l) => l.reduce((a, s) => a + (a && !/-$/.test(a) ? ' ' : '') + s, '');

const SHARPS = ['F#', 'C#', 'G#', 'D#', 'A#', 'E#', 'B#'], FLATS = ['Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Cb', 'Fb'];
const keyText = (f) => (!f ? 'keine Vorzeichen' : `${Math.abs(f)} ${f > 1 ? 'Kreuze' : f > 0 ? 'Kreuz' : 'Be'} (${(f > 0 ? SHARPS : FLATS).slice(0, Math.abs(f)).join(', ')})`);
// which note of the bar is meant, in words: "2 von 3 (A4)"
function noteNo(ev, at, L, sc, q) { const p = at.parts[0], l = ((L.pv[q.v] || [])[q.gi] || []).filter((z) => z.first && z.t > L.mStart[q.m] - 0.5 && z.t < L.mStart[q.m] + L.mLen[q.m] - 0.5 && !z.e.rest && !z.e.gr), i = p ? l.findIndex((z) => z.ei === p.ei) : -1; if (i < 0) return 'ohne Text'; const w = spell(l[i].e.n[0].m, keyAt(sc, L, q.gi, q.m), l[i].e.n[0].p || 0); return `${i + 1} von ${l.length} (${w.step}${ACC[w.alter]}${w.oct})`; }
const EX = { line: 'G4:4. A4:8 B4:2', text: 'se-lig' }, HEAD = 'Du bist ein sehr genauer Notenleser.'; // the example in the request
/** the request for a round. items: [{ gi, m, name, msg }] bars, or words (see above) with { alt: [words] } */
export function request(sc, id, items) {
  let all = null; const L = layout(sc), W = items.filter((q) => q.word).length, B = items.length - W, count = (k, a, b) => (k === 1 ? a : `${k} ${b}`), one = items.map((q, i) => {
    if (q.word) {
      const at = wordAt(sc, q, (all ||= wordsOf(sc))) || { parts: [], before: '', after: '' }, ev = evOf(sc, q), n = at.parts.length, verse = q.key === 'lyr' ? 1 : +q.key.slice(2);
      return `### Ausschnitt ${i + 1} (Takt ${measNo(L, q.m)}, ${q.name}): Liedtext
- ${q.text ? `Bisher gelesen: "${joined(at.parts.map((p) => ev[p.ei][q.key] || ''))}"` : `Bisher gelesen: nichts. Es geht um die Note ${noteNo(ev, at, L, sc, q)}: Steht unter ihr eine Silbe? Wenn nicht (die vorige Silbe klingt weiter), ist die Antwort "text":""`}. Platz für ${n === 1 ? 'eine Silbe' : n + ' Silben'}${verse > 1 ? `. Gemeint ist die ${verse}. Textzeile` : ''}
${at.before || at.after ? `- Davor steht: "${at.before}". Danach steht: "${at.after}"\n` : ''}- Unklar: ${String(q.msg || 'Das Wort war schwer zu lesen.').replace(/\s+/g, ' ')}
${q.alt && q.alt.length ? `- Vermutung: ${q.alt.join('  oder  ')}\n` : ''}`;
    }
    const f = keyAt(sc, L, q.gi, q.m), l = linesOf(sc, q.gi, q.m, L) || [], alt = readings(sc, q.gi, q.m, 2, L).map((r) => lineOf(r.ev, f)), clef = clefAt(sc, L, q.gi, q.m), [lo, hi] = LINES[clef] || LINES.G;
    return `### Ausschnitt ${i + 1} (Takt ${measNo(L, q.m)}, ${q.name})
- Schlüssel: ${CLEFS[clef] || CLEFS.G}. Unterste Linie = ${lo}, oberste Linie = ${hi}
- Tonart: ${keyText(f)}. Taktart: ${L.mTime[q.m].join('/')}. Dieser Takt ist ${quarters(L.mLen[q.m])} Viertel lang
- Unklar: ${String(q.msg || 'Die Notenwerte waren schwer zu lesen.').replace(/\s+/g, ' ')}
${l.map((s, v) => (s ? `- Bisher gelesen, Stimme ${v + 1}: ${s}\n` : '')).join('')}${alt.length ? `- Andere mögliche Lesarten: ${alt.join('  oder  ')}\n` : ''}`;
  });
  return `${HEAD} Im beigefügten Bild ${items.length === 1 ? 'ist ein Ausschnitt' : `sind ${items.length} Ausschnitte`} aus einem eingescannten Notenblatt zu sehen, links oben nummeriert${W ? `: ${B ? `${count(B, 'ein Takt', 'Takte')} zum Notenlesen und ` : ''}${count(W, 'ein Wort', 'Wörter')} im Liedtext` : ''}. Eine Noten-Erkennung war sich dort nicht sicher. Lies jeden Ausschnitt selbst vom Bild ab und berichtige die bisherige Lesung.

## So gehst du vor
1. Lies nur den hellen Teil des Ausschnitts. Die blassen Ränder gehören zu den Nachbartakten.
2. Lies nur die Notenzeile in der Mitte. Darüber und darunter können andere Zeilen hineinragen.
3. Bestimme jeden Ton über Linie und Zwischenraum. Rechne von der angegebenen untersten Linie aus.
4. Bestimme jeden Notenwert an Kopf (hohl oder gefüllt), Hals, Fähnchen, Balken und Punkten. Achte auf Pausen und auf kleine Ziffern für Triolen.
5. Zähle nach: Stimme 1 muss den Takt genau füllen. Prüfe das bei jedem Takt, bevor du antwortest.
6. Rate nicht. Ist etwas nicht zu erkennen oder geht der Takt nicht auf, setze "sicher": false.
${W ? `
## Liedtext
Steht bei einem Ausschnitt „Liedtext“, lies nur das genannte Wort unter (selten über) den Noten, keine Töne. Die Nachbarwörter helfen dir, die Stelle zu finden.
- Schreibe es genau wie gedruckt, auch alte Schreibweisen, Großbuchstaben und Satzzeichen.
- Silben eines Wortes mit Bindestrich trennen: "se-lig". Zwei Wörter mit Leerzeichen: "der Welt". Nicht mehr Silben als angegeben.
- Geht das Wort nach der letzten Silbe weiter, endet der Text mit einem Bindestrich: "se-".
- Klangsilben wie "du", "uh" oder "dab" sind richtig und werden nicht in ein echtes Wort geändert.
` : ''}
## Schreibweise
Jede Stimme ist eine Zeile, die Zeichen sind durch Leerzeichen getrennt: Tonname:Notenwert
- Tonnamen international: C D E F G A B (B ist das deutsche H), dann # oder b, dann die Oktave. C4 ist das eingestrichene C.
- Schreibe jedes Vorzeichen aus, das gilt, auch die der Tonart und die weiter vorn im Takt. Bei einem Kreuz heißt der Ton also immer F#4, außer er ist aufgelöst.
- Schreibe die Töne so, wie sie auf dem Blatt stehen, nach den angegebenen Linien.
- Notenwerte: 1 Ganze, 2 Halbe, 4 Viertel, 8 Achtel, 16, 32, 64. Punkt dahinter = punktiert: G4:4.
- Akkord: C4+E4+G4:4   Pause: r:4   Triole: C5:8/3 (jede Note der Gruppe), Quintole: /5
- Haltebogen zur nächsten Note: G4:2~   Vorschlagsnote: D5:8g
- Zwei Stimmen in einer Zeile (Hälse nach oben und nach unten): Stimme 1 sind die Hälse nach oben, Stimme 2 die nach unten. Wo in Stimme 2 nichts gedruckt ist: x:4

## Antwort
Antworte nur mit einem Codeblock in genau diesem Aufbau, mit jedem Ausschnitt einmal, auch wenn die bisherige Lesung stimmt. "hinweis" ist ein kurzer Satz, was anders ist.
\`\`\`json
{"cantoro":1,"id":"${id}","takte":[${[B && { nr: items.findIndex((q) => !q.word) + 1, sicher: true, stimmen: [EX.line], hinweis: '' }, W && { nr: items.findIndex((q) => q.word) + 1, sicher: true, text: EX.text, hinweis: '' }].filter(Boolean).sort((a, b) => a.nr - b.nr).map((q) => JSON.stringify(q)).join(',')}]}
\`\`\`
"nr" ist die Nummer des Ausschnitts, nicht die Taktzahl.${W ? ' Bei einem Takt steht "stimmen", bei Liedtext steht "text".' : ''}

## Die Ausschnitte
${one.join('\n')}`.trim() + '\n';
}

/** the answer out of whatever was copied: { id, bars: [{ nr, sure, lines, note }] } */
export function answer(text) {
  text = String(text || ''); if (text.length > 200000) throw new Error('Das ist zu lang für eine Antwort.');
  const clean = (s) => s.replace(/[“”„‟]/g, '"').replace(/[\u00a0\u2009\u202f]/g, ' ').replace(/,\s*([}\]])/g, '$1'), tries = [...text.matchAll(/```[a-z]*\s*([\s\S]*?)```/gi)].map((q) => q[1]); tries.reverse(); tries.push(text);
  let j = null; for (const t of tries) { const a = t.search(/[{[]/), z = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']')); if (a < 0 || z <= a) continue; const s = t.slice(a, z + 1); for (const x of [s, clean(s)]) { try { j = JSON.parse(x); break; } catch (e) { /* the next way */ } } if (j) break; }
  const l = Array.isArray(j) ? j : j && (j.takte || j.bars); if (!Array.isArray(l) || !l.length) throw new Error('Darin ist keine Antwort im verlangten Format. Kopiere den ganzen Codeblock der KI.');
  const bars = l.slice(0, 64).filter((q) => q && typeof q === 'object' && (parseInt(q.nr, 10) > 0 || q.stimmen || q.text != null)).map((q) => ({ nr: parseInt(q.nr, 10) || 0, sure: q.sicher !== false && q.sicher !== 'false', lines: (Array.isArray(q.stimmen) ? q.stimmen : [q.stimmen]).filter((s) => typeof s === 'string').slice(0, 8), text: typeof q.text === 'string' ? q.text.slice(0, 200) : null, note: typeof q.hinweis === 'string' ? q.hinweis.slice(0, 200) : '' }));
  if (!bars.length) throw new Error('Darin steht kein Takt.');
  // the clipboard still holds the request: its example is no answer
  if (text.includes(HEAD) && bars.every((b) => b.text === EX.text || b.lines[0] === EX.line)) throw new Error('Das ist die Anweisung, nicht die Antwort. Kopiere im Chat, was die KI geschrieben hat.'); return { id: typeof j.id === 'string' ? j.id : '', bars };
}
// which answer belongs to which place. Models now and then write the number of the bar instead of the number of the picture, or count anew
function pairs(sc, L, items, bars) {
  const fits = (q, b) => (q.word ? b.text != null : b.lines.length > 0), out = items.map((q, i) => bars.find((b) => b.nr === i + 1 && fits(q, b)) || null), free = () => bars.filter((b) => !out.includes(b) && !out.some((o) => o && o.nr === b.nr && o.nr > 0));
  items.forEach((q, i) => { if (!out[i]) out[i] = free().find((b) => fits(q, b) && b.nr === measNo(L, q.m)) || null; });
  for (const word of [false, true]) { const I = items.map((q, i) => i).filter((i) => !out[i] && !!items[i].word === word), F = free().filter((b) => fits({ word }, b)); if (I.length && I.length === F.length) I.forEach((i, k) => { out[i] = F[k]; }); }
  return out.map((b, i) => b || bars.find((x) => x.nr === i + 1) || null);
}
/** what the answer means for the piece: per bar of the round { q, state: 'new' | 'same' | 'unsure' | 'bad' | 'none', voices, why, note, moved } and the piece with it */
export function compare(sc, round, ans) {
  const out = cp(sc), L = layout(sc), all = round.items.some((q) => q.word) ? wordsOf(sc) : null;
  // words first: their notes are counted, and a corrected bar may have more or fewer of them
  const list = [], mine = pairs(sc, L, round.items, ans.bars), jobs = round.items.map((q, i) => [q, i]).sort((a, b) => !!b[0].word - !!a[0].word); for (const [q, i] of jobs) list[i] = one(q, i);
  function one(q, i) {
    const a = mine[i], at = q.word ? wordAt(sc, q, all) : null, was = q.word ? asRead(sc, q, at) : linesOf(sc, q.gi, q.m, L), r = { q, state: 'none', note: a ? a.note : '', moved: !q.word && !!was && was.join('|') !== q.was, can: !!was, old: q.word && was ? joined(was) : undefined }; if (!a) return r;
    if (q.word) {
      if (!was) return { ...r, state: 'bad', why: 'Der Text wurde hier inzwischen geändert' };
      try { if (a.text == null) throw new Error('Dazu fehlt der Text in der Antwort');
        if (!q.text) { // a note without a syllable: there may be none, or the one that was read stands at the next note already
          const ev = evOf(sc, q), nx = ev.slice(at.parts[0].ei + 1).find((e) => !e.rest && !e.gr), bare = (s) => plain(s).toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''), t = bare(a.text), next = !!t && !!nx && !!nx[q.key] && bare(nx[q.key]) === t; if (!t || next) { r.voices = ['']; r.neu = ''; r.none = next ? 'next' : 'none'; r.next = next ? nx[q.key] : ''; r.state = 'same'; if (!a.sure) r.unsure = true; return r; }
        }
        r.voices = syllables(a.text, at.parts); r.old = joined(was); r.neu = joined(r.voices); putWord(out, q, r.voices, at); r.state = r.old === r.neu ? 'same' : 'new'; if (!a.sure) r.unsure = true; } catch (e) { r.state = a.sure ? 'bad' : 'unsure'; r.voices = null; r.why = e.message; }
      return r;
    }
    if (!was) return { ...r, state: 'bad', why: 'Dieser Takt lässt sich nicht einzeln ersetzen' };
    try { r.voices = voicesOf(sc, q.gi, q.m, a.lines, L); if (!putVoices(out, q.gi, q.m, r.voices)) throw new Error('Dieser Takt lässt sich nicht einzeln ersetzen'); r.state = (linesOf(out, q.gi, q.m) || []).join('|') === was.join('|') ? 'same' : 'new'; if (!a.sure) r.unsure = true; } catch (e) { r.state = 'bad'; r.voices = null; r.why = e.message; }
    if (!a.sure && r.state === 'bad') r.state = 'unsure'; return r;
  }
  return { list, sc: out };
}
