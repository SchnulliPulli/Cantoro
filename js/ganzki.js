// A whole sheet read by a language model that can see pictures (Claude, ChatGPT, Gemini …): the request with every rule of
// reading, and the way back: the answer is MusicXML, is counted bar by bar, repaired where a bar does not add up, and compared
// with what Cantoro has read itself. Nothing is sent from here (js/ganzkiui.js). An answer is foreign input. Pure module.
// Test: node tests/ganzki.test.mjs
import { layout, evLen, measNo, VKEY } from './editor.js';
import { barOf } from './gleich.js';

const cp = (x) => JSON.parse(JSON.stringify(x)), MAX = 25e6;

/** o: { pages: number, title, own: the piece as Cantoro has read it, or null } */
export function wholeRequest({ pages = 1, title = '', own = null } = {}) {
  let hint = ''; if (own) {
    const L = layout(own), n = L.nMeas, names = own.parts.map((p) => `${p.name}${p.staves.length > 1 ? ` (${p.staves.length} Notenzeilen)` : ''}`).join(', ');
    hint = `\n## Was eine einfache Noten-Erkennung gesehen hat (nur als Hilfe, sie kann sich irren)\n- Stimmen von oben nach unten: ${names}\n- Takte insgesamt: ${n}${own.pickup ? ' (der erste ist ein Auftakt)' : ''}\n- Taktart am Anfang: ${own.beats}/${own.beatType}. Vorzeichen am Anfang: ${own.fifths === 0 ? 'keine' : Math.abs(own.fifths) + (own.fifths > 0 ? ' Kreuze' : ' b')}\nStimmt etwas davon nicht mit dem Blatt überein, gilt das Blatt.\n`;
  }
  return `Du bist ein erfahrener Notensetzer und liest Noten sehr genau ab. ${pages > 1 ? `Beigefügt sind ${pages} Seiten eines Notenblatts, in dieser Reihenfolge` : 'Beigefügt ist eine Seite mit Noten'}${title ? `: „${String(title).replace(/\s+/g, ' ').slice(0, 120)}“` : ''}. Übertrage das ganze Stück vollständig in eine MusicXML-Datei. Lies alles vom Blatt ab. Ergänze nichts aus dem Gedächtnis, auch wenn du das Stück kennst: Es kann ein anderer Satz, eine andere Tonart oder eine andere Fassung sein.
${hint}
## So gehst du vor
1. Verschaffe dir zuerst einen Überblick: Wie viele Systeme hat jede Seite, welche Zeilen gehören zusammen (Klammer oder durchgehender Strich am linken Rand), welche Stimme steht in welcher Zeile, wie viele Takte hat jedes System?
2. Lies dann System für System und darin Takt für Takt, jede Stimme einzeln.
3. Prüfe jeden Takt, bevor du weitergehst: Ergibt die Summe der Notenwerte in jeder Stimme genau die Taktlänge? Was auf dem Blatt genau untereinander steht, erklingt gleichzeitig.
4. Zähle am Ende nach: Jede Stimme hat gleich viele Takte, und gedruckte Taktzahlen stimmen mit deiner Zählung überein.
5. Rate nicht. Kannst du eine Stelle nicht lesen, schreibe das Wahrscheinlichste und setze in diesen Takt den Kommentar <!-- unsicher: was unklar ist -->.

## Zeilen und Stimmen
- Ein System sind alle Zeilen, die gleichzeitig erklingen. Lies nicht die zweite Zeile als Fortsetzung der ersten.
- Fehlt in einem System eine Stimme, weil sie Pause hat, bekommt sie dort ganze Pausen. Ordne die übrigen Zeilen nach Schlüssel, Namen am Rand und Lage zu, nicht nach ihrer Nummer.
- Zwei Zeilen mit geschweifter Klammer sind ein Klavier: ein <part> mit <staves>2</staves>.
- Stehen in einer Zeile zwei Stimmen (Hälse nach oben und nach unten), sind das <voice>1</voice> (oben) und <voice>2</voice> (unten), mit <backup> dazwischen. Ein gemeinsamer Hals mit mehreren Köpfen ist ein Akkord (<chord/>).
- Eine Zeile mit nur einer Linie oder mit Kreuzköpfen ist Klatschen, Sprechen oder Schlagzeug: Schlüssel percussion, <unpitched> und <notehead>x</notehead>.

## Töne
- Bestimme jeden Ton über Linie und Zwischenraum. Violinschlüssel: unterste Linie E4, oberste F5. Bassschlüssel: G2 und A3. Altschlüssel: F3 und G4.
- Steht unter dem Violinschlüssel eine kleine 8 (üblich beim Tenor), klingt alles eine Oktave tiefer: unterste Linie E3. Schreibe dann <clef-octave-change>-1</clef-octave-change> und die klingenden Töne. Singt ein Tenor im Violinschlüssel ohne 8, notiere trotzdem mit -1.
- Achte auf Schlüsselwechsel mitten in der Zeile, auch kleine Schlüssel vor dem Taktstrich.
- Vorzeichen am Zeilenanfang gelten für alle Oktaven, bis neue kommen. Ein Vorzeichen vor einer Note gilt bis zum Taktende nur in dieser Zeile und dieser Oktave, bei einem Haltebogen auch in den nächsten Takt hinein. Ein Auflösungszeichen hebt beides auf.
- <alter> steht an jedem Ton, der erhöht oder erniedrigt klingt, also auch bei Vorzeichen der Tonart. Das Zeichen <accidental> nur dort, wo es gedruckt ist.
- Zähle Hilfslinien genau. Prüfe Sprünge, die größer als eine Oktave sind.

## Notenwerte
- Kopf ohne Hals: Ganze. Hohler Kopf mit Hals: Halbe. Gefüllter Kopf: Viertel. Jedes Fähnchen und jeder Balken halbiert.
- Ein Punkt rechts neben dem Kopf verlängert um die Hälfte, zwei Punkte um drei Viertel. Ein Punkt über oder unter dem Kopf ist Staccato und verlängert nicht.
- Pausen: Die ganze Pause hängt an der Linie, die halbe liegt auf ihr. Eine ganze Pause allein im Takt füllt den ganzen Takt, egal welche Taktart: <rest measure="yes"/>.
- Eine Zahl über einer Gruppe (3, 5, 6, 7) ist eine Triole oder andere X-Tole, auch ohne Klammer: <time-modification> an jede Note der Gruppe.
- Kleine Noten vor einer großen sind Vorschläge: <grace/>, ohne <duration>.
- Achte auf Taktwechsel innerhalb des Stücks. ¢ ist 2/2, C ist 4/4. Dauert ein Takt länger oder kürzer als seine Nachbarn, suche nach einer neuen Taktart.
- Auftakt: Ist der erste Takt zu kurz, heißt er <measure number="0" implicit="yes">.

## Bögen
- Ein Bogen zwischen zwei gleichen Tönen direkt nacheinander ist ein Haltebogen: <tie> und <tied>. Alle anderen sind Bindebögen: <slur>.
- Ein Bogen, der am Zeilenende offen ist, geht in der nächsten Zeile weiter. Schreibe ihn als einen Bogen.

## Liedtext
- Jede Silbe steht unter ihrer Note: <lyric number="1"><syllabic>begin</syllabic><text>Al</text></lyric>. syllabic ist single, begin, middle oder end. Bindestriche gehören nicht in <text>.
- Mehrere Textzeilen untereinander sind Strophen: number="1", "2", "3". Die Ziffer der Strophe gehört nicht in den Text.
- Steht der Text einmal zwischen zwei Zeilen und beide singen ihn im gleichen Rhythmus, bekommen ihn beide Stimmen.
- Klangsilben wie „oo“, „ah“, „du“ oder „dm“ sind Text und werden genau übernommen. Hinweise in Klammern wie „(hum)“ auch.
- Schreibe Wörter wie gedruckt, auch alte Schreibweisen und Umlaute.
- Kein Liedtext sind: Tempo- und Vortragsangaben (rit., poco rit., a tempo, cresc., dim., Solo), Seitenzahlen, Verlag und Copyright.

## Weitere Zeichen
- Dynamik (p, mp, f, sfz …) als <dynamics>, Gabeln als <wedge>, jeweils an der Note, unter oder über der sie anfangen und enden.
- Tempo- und Vortragsangaben als <words>, Metronomangaben als <metronome> und zusätzlich <sound tempo="…"/>.
- Akzente, Staccato, Tenuto, Fermaten, Atemzeichen und Triller an ihrer Note.
- Wiederholungen: <repeat direction="forward"/> und "backward", Klammern 1. und 2. als <ending>. Segno, Coda, D.S., D.C., Fine als <direction> mit <sound>.
- Akkordsymbole über den Noten als <harmony>. Buchstaben und Ziffern im Kasten als <rehearsal>.
- Titel, Komponist, Text und Satz aus dem Kopf der ersten Seite in <work-title> und <creator type="composer">, "lyricist", "arranger".

## Form der Antwort
- Nur eine vollständige, gültige MusicXML-Datei (score-partwise, Version 3.1) in einem Codeblock oder als Datei zum Herunterladen. Kein Text davor oder danach.
- <divisions>24</divisions>. Jede Note mit <duration>, <voice> und <type>, bei mehreren Zeilen <staff>.
- Schreibe platzsparend: kein <stem>, kein <beam>, keine Positionen (default-x …), kein <print>, keine Einrückung.
- Kürze nichts ab. „usw.“, „…“ oder „weitere Takte ähnlich“ machen die Datei unbrauchbar.
- Passt das Stück nicht in eine Antwort, teile es nach Takten auf: Jede Antwort ist dann eine eigene vollständige Datei mit allen Stimmen, aber nur den Takten dieses Teils, mit den richtigen Taktnummern. Schreibe unter den Codeblock „Teil 1 von 3“ und warte, bis ich „weiter“ schreibe.
`;
}

/** the MusicXML in an answer: with words around it, in code blocks, cut into several parts. Throws in words for the user */
export function xmlOf(text) {
  let s = String(text == null ? '' : text); if (s.length > MAX) throw new Error('Diese Antwort ist zu groß.');
  s = s.replace(/^\uFEFF/, '').replace(/^[ \t]*```[a-z]*[ \t]*$/gim, ''); if (!/<score-partwise/.test(s) && /&lt;score-partwise/.test(s)) s = s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  if (/<score-timewise/.test(s)) throw new Error('Die Antwort ist „score-timewise“. Bitte die KI, es als „score-partwise“ zu schreiben.');
  const at = [...s.matchAll(/<score-partwise\b/g)].map((m) => m.index); if (!at.length) throw new Error('In dieser Antwort steht keine MusicXML-Datei.');
  const docs = at.map((a, i) => { const q = s.slice(a, at[i + 1] ?? s.length), e = q.indexOf('</score-partwise>'); if (e < 0) throw new Error(at.length > 1 ? `Teil ${i + 1} der Antwort ist nicht vollständig.` : 'Die Antwort bricht mitten in der Datei ab. Bitte die KI, das Stück in mehreren Teilen zu schreiben, und füge alle Teile untereinander ein.'); return q.slice(0, e + 17); });
  if (docs.some((d) => /<!DOCTYPE|<!ENTITY/i.test(d))) throw new Error('Diese Datei enthält etwas, das nicht hineingehört.');
  return '<?xml version="1.0" encoding="UTF-8"?>\n' + docs.reduce(join);
}
const partsOf = (x) => [...x.matchAll(/<part(\s[^>]*)>([\s\S]*?)<\/part>/g)].map((m) => ({ at: m.index, head: `<part${m[1]}>`, body: m[2], all: m[0], id: (/\bid="([^"]*)"/.exec(m[1]) || [0, ''])[1] }));
const measOf = (b) => [...b.matchAll(/<measure\b([^>]*?)(?:\/>|>([\s\S]*?)<\/measure>)/g)].map((m) => ({ all: m[0], attr: m[1], body: m[2] || '', no: (/\bnumber="([^"]*)"/.exec(m[1]) || [0, ''])[1] }));
// the next part of a long answer goes on where the last one stopped; bars that are in both count once
function join(a, b) {
  const A = partsOf(a), B = partsOf(b); if (A.length !== B.length) throw new Error(`Die Teile passen nicht zusammen: einmal sind es ${A.length} Stimmen, einmal ${B.length}.`);
  let out = a; A.forEach((p, i) => { const q = B.find((z) => z.id === p.id) || B[i], M = measOf(p.body), last = Math.max(0, ...M.map((m) => parseInt(m.no, 10) || 0)), N = measOf(q.body), first = parseInt((N[0] || {}).no, 10) || 0, more = first > 1 ? N.filter((m) => !(parseInt(m.no, 10) <= last)) : N; out = out.replace(p.all, () => `${p.head}${p.body}${more.map((m) => m.all).join('')}</part>`); });
  return out;
}

const num = (s, t, d = 0) => { const m = new RegExp(`<${t}>\\s*(-?[\\d.]+)\\s*</${t}>`).exec(s); return m ? +m[1] : d; };
const plain = (s) => s.replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').trim();
/**
 * counts every bar of every part; a bar that is too long loses what runs over, a bar that is too short gets a rest, so that the
 * bars after it stay in place. → { xml, parts: [names], bars, notes, bad: [{ part, staff, m, no, have, want }] (quarters), unsure: [{ part, m, no, text }] }
 */
export function counted(xml) {
  const names = Object.fromEntries([...xml.matchAll(/<score-part\b[^>]*\bid="([^"]*)"[^>]*>([\s\S]*?)<\/score-part>/g)].map((m) => [m[1], plain((/<part-name\b[^>]*>([\s\S]*?)<\/part-name>/.exec(m[2]) || [0, ''])[1])]));
  const P = partsOf(xml).map((p, i) => ({ ...p, name: names[p.id] || `Stimme ${i + 1}`, M: measOf(p.body) })); if (!P.length || !P[0].M.length) throw new Error('In dieser Datei stehen keine Takte.');
  const bars = Math.max(...P.map((p) => p.M.length)), bad = [], unsure = []; let notes = 0, g0 = 0;
  // 1 how long is every bar
  for (const p of P) { let div = 1, sig = [4, 4], st = 1; p.g0 = g0; for (const m of p.M) {
    m.T = [...m.body.matchAll(/<(note|backup|forward|attributes)(?:\s[^>]*)?>[\s\S]*?<\/\1>|<!--([\s\S]*?)-->/g)].map((q) => ({ s: q[0], at: q.index, tag: q[1] || 'c', c: q[2] })); let pos = 0, max = 0, len = 0;
    for (const q of m.T) {
      if (q.tag === 'attributes') { div = num(q.s, 'divisions', div) || 1; st = num(q.s, 'staves', st) || st; const t = /<time\b[^>]*>[\s\S]*?<beats>\s*(\d+)\s*<\/beats>\s*<beat-type>\s*(\d+)/.exec(q.s); if (t && +t[1] && +t[2]) sig = [+t[1], +t[2]]; continue; }
      if (q.tag === 'c') { const u = /^\s*unsicher\s*:?\s*([\s\S]*)/i.exec(q.c); if (u) unsure.push({ part: p.name, m: p.M.indexOf(m), no: m.no, text: u[1].trim().slice(0, 200), gi: g0 }); continue; }
      q.d = num(q.s, 'duration'); q.chord = /<chord\b/.test(q.s); q.grace = /<grace\b/.test(q.s); q.rest = /<rest\b/.test(q.s); if (q.tag === 'backup') { pos = Math.max(0, pos - q.d); continue; }
      if (q.tag === 'forward') { pos += q.d; max = Math.max(max, pos); continue; } if (!q.rest) notes++; if (q.chord || q.grace) continue; if (/<rest\b[^>]*measure="yes"/.test(q.s)) q.full = true; pos += q.d; max = Math.max(max, pos); if (q.full && !len) len = -1;
    }
    m.div = div; m.sig = (sig[0] * 4) / sig[1]; m.time = sig; m.have = max / div; m.whole = len === -1 && m.T.filter((q) => q.tag === 'note').every((q) => q.full); m.imp = /implicit="yes"/.test(m.attr);
  } g0 += st; p.st = st; }
  // 2 what the bar should have: the metre, but all parts together may agree on less (upbeat, a bar cut by a repeat sign)
  const eq = (a, b) => Math.abs(a - b) < 0.02;
  for (let i = 0; i < bars; i++) {
    const R = P.map((p) => p.M[i]).filter(Boolean), L = R.filter((m) => !m.whole && m.have), sig = R[0].sig, one = L.length && L.every((m) => eq(m.have, L[0].have)) ? L[0].have : 0, want = one && one < sig ? one : i === 0 && L.length && L.every((m) => m.have < sig) ? Math.max(...L.map((m) => m.have)) : sig;
    const long = L.length > 1 && one > sig + 0.02 && one <= 16 && eq(one * 8, Math.round(one * 8)) ? one : 0; // every part agrees on more: a change of metre was missed, no note is thrown away
    P.forEach((p) => { const m = p.M[i]; if (!m) return; if (long) { m.want = m.have; if (!m.whole) { m.long = long; bad.push({ part: p.name, gi: p.g0, m: i, no: m.no, have: +m.have.toFixed(2), want: +sig.toFixed(2), kept: true }); } return; } m.want = m.whole || !m.have ? (m.whole ? m.have : want) : want; if (!m.whole && !eq(m.have, want)) bad.push({ part: p.name, gi: p.g0, m: i, no: m.no, have: +m.have.toFixed(2), want: +want.toFixed(2) }); });
  }
  for (const p of P) if (p.M.length !== bars) bad.push({ part: p.name, gi: p.g0, m: p.M.length, no: '', bars: p.M.length, all: bars });
  // 3 mend
  let out = xml; for (const p of P) if (p.M.some((m) => m.long || (!m.whole && !eq(m.have, m.want)))) out = out.replace(p.all, () => p.head + p.M.map((m) => (m.long ? m.all.replace(/>/, () => `><attributes><time print-object="no"><beats>${Math.round(m.long * 8)}</beats><beat-type>32</beat-type></time></attributes>`) : m.whole || eq(m.have, m.want) ? m.all : `<measure${m.attr}>${mend(m)}</measure>`)).join('') + '</part>');
  return { xml: out, parts: P.map((p) => p.name), bars, notes, bad, unsure };
}
function mend(m) {
  const end = Math.round(m.want * m.div); let out = '', last = 0, real = 0, wrote = 0, max = 0, cut = false;
  for (const q of m.T) {
    out += m.body.slice(last, q.at); last = q.at + q.s.length; if (q.tag === 'attributes' || q.tag === 'c' || q.grace) { out += q.s; continue; }
    if (q.tag === 'backup') { real = Math.max(0, real - q.d); if (wrote > real) out += `<backup><duration>${wrote - real}</duration></backup>`; wrote = real; cut = false; continue; }
    if (q.chord) { if (!cut) out += wrote < real ? q.s.replace(/<type\b[^>]*>[^<]*<\/type>|<dot\s*\/>/g, '') : q.s; continue; } const from = real; real += q.d; cut = false; if (real <= end) { out += q.s; wrote = real; max = Math.max(max, wrote); continue; }
    if (q.tag === 'forward' || from >= end) { cut = true; continue; } out += q.s.replace(/<duration>[^<]*/, `<duration>${end - from}`).replace(/<type\b[^>]*>[^<]*<\/type>|<dot\s*\/>/g, ''); wrote = end; max = Math.max(max, wrote); // the sign that runs over gets the time that is left
  }
  out += m.body.slice(last); if (max < end) out += (wrote < max ? `<forward><duration>${max - wrote}</duration></forward>` : '') + rest(end - max, ''); return out;
}
const rest = (d, s) => `<note><rest/><duration>${d}</duration><voice>${num(s, 'voice', 1)}</voice>${/<staff>/.test(s) ? `<staff>${num(s, 'staff', 1)}</staff>` : ''}</note>`;

const no = (b) => (b.no !== '' ? `Takt ${b.no}` : `der ${b.m + 1}. Takt`), q = (x) => String(+x.toFixed(2)).replace('.', ',');
export const badText = (b) => (b.all ? `${b.part}: ${b.bars} Takte, die anderen haben ${b.all}` : `${b.part}, ${no(b)}: ${q(b.have)} statt ${q(b.want)} Viertel`);
/** asks the model to look again at what does not add up. diff: [{ name, bar }] where Cantoro reads something else */
export function askAgain(c, diff = []) {
  return `Danke. Ich habe die Datei Takt für Takt geprüft. Bitte sieh dir diese Stellen noch einmal genau auf dem Blatt an:\n${c.bad.length ? `\nTakte, die nicht aufgehen:\n${c.bad.slice(0, 80).map((b) => '- ' + badText(b)).join('\n')}\n` : ''}${diff.length ? `\nHier hat eine zweite Erkennung etwas anderes gelesen (sie kann sich auch irren):\n${diff.slice(0, 80).map((d) => `- ${d.name}, Takt ${d.bar}`).join('\n')}\n` : ''}\nBerichtige, was falsch ist, und lass alles andere unverändert. Schreibe danach die ganze Datei noch einmal vollständig, in derselben Form wie vorher.`;
}

// what sounds in a bar: start, length and pitch of every note, no matter how the voices are written
function sounds(sc, L, gi, m) { const b = barOf(sc, L, gi, m); if (!b) return null; const out = []; for (const v of b.V) { let t = 0; for (const e of v.ev) { if (e.gr) continue; const l = evLen(e); if (!e.rest) for (const n of e.n) out.push(`${Math.round(t)}/${Math.round(l)}/${n.m}`); t += l; } } return [...new Set(out)].sort().join(' '); }
// which bar of the one reading is which of the other, when one of them has a bar more or less: the best way through both
function aligned(a, b) {
  const set = (l) => l.map((s) => new Set(String(s || '').split(' ').filter(Boolean))), X = a.map(set), Y = b.map(set), n = X.length, k = Y.length;
  const like = (p, q) => { let same = 0, all = 0; for (let g = 0; g < p.length; g++) { for (const s of p[g]) if (q[g].has(s)) same++; all += Math.max(p[g].size, q[g].size); } return all ? same / all : 0.3; };
  const D = Array.from({ length: n + 1 }, () => new Float64Array(k + 1)), M = X.map((p) => Y.map((q) => like(p, q))); for (let i = 1; i <= n; i++) for (let j = 1; j <= k; j++) D[i][j] = Math.max(D[i - 1][j], D[i][j - 1], D[i - 1][j - 1] + M[i - 1][j - 1] + 0.02);
  const to = Array(n).fill(null); let hit = 0; for (let i = n, j = k; i && j;) { if (D[i][j] === D[i - 1][j - 1] + M[i - 1][j - 1] + 0.02) { to[--i] = --j; if (M[i][j] > 0.25) hit++; } else if (D[i][j] === D[i - 1][j]) i--; else j--; } return { to, hit };
}
const voices = (b) => { const out = []; for (const v of b.V) out[v.v] = cp(v.ev); return Array.from({ length: Math.min(VKEY.length, out.length) }, (_, i) => out[i] || null); };
/**
 * the answer beside Cantoro's own reading. Same staves and bars: the sheet stays linked with the piece, and every bar that is read
 * in two ways becomes a question with both. → { sc, fits, same, diff: [{ gi, m, name, bar }], text }
 */
export function beside(ai, own, bad = []) {
  const sc = cp(ai); sc.omr = true; if (!own || !own.scan) return { sc, fits: false, same: 0, diff: [], text: '' };
  const A = layout(sc), B = layout(own), S = own.scan, nSt = A.staves.length; if (nSt !== B.staves.length) return { sc, fits: false, same: 0, diff: [], text: `Die KI hat ${nSt} Notenzeilen je System gelesen, Cantoro ${B.staves.length}.` };
  const snd = (x, L) => Array.from({ length: L.nMeas }, (_, m) => L.staves.map((_, gi) => sounds(x, L, gi, m))), a = snd(sc, A), b = snd(own, B), { to, hit } = A.nMeas === B.nMeas ? { to: a.map((_, m) => m), hit: a.length } : aligned(a, b);
  if (hit < Math.max(1, Math.min(A.nMeas, B.nMeas) * 0.6)) return { sc, fits: false, same: 0, diff: [], text: `Die KI zählt ${A.nMeas} Takte, Cantoro ${B.nMeas}, und nur wenige davon gleichen sich.` };
  const two = [], diff = []; let same = 0; const weak = new Set((S.doubt || []).map((d) => d[0] + ':' + d[1])), off = new Set(bad.filter((b) => !b.all).map((b) => b.gi + ':' + b.m));
  for (let gi = 0; gi < nSt; gi++) for (let m = 0; m < A.nMeas; m++) {
    const o = to[m]; if (o == null) continue; if (A.staves[gi].s.clef === 'perc' && B.staves[gi].s.clef === 'perc') { same++; continue; } if (a[m][gi] === b[o][gi]) { same++; continue; }
    const mine = barOf(own, B, gi, o); if (weak.has(gi + ':' + o) && !off.has(gi + ':' + m)) { same++; continue; } // Cantoro was not sure itself, and the answer adds up
    diff.push({ gi, m, name: sc.parts[A.staves[gi].pi].name, bar: measNo(A, m) }); if (mine && Math.abs(A.mLen[m] - B.mLen[o]) < 1) two.push({ gi, m, v: voices(mine) });
  }
  if (!sc.title || /^(untitled|ohne titel|importiert)$/i.test(sc.title)) sc.title = own.title; for (const k of ['composer', 'lyricist', 'arranger', 'verses']) if (!sc[k] && own[k]) sc[k] = own[k];
  sc.scan = { id: S.id, bars: to.map((o) => (o == null ? null : S.bars[o])), from: (S.from || []).map((f) => { const m = to.findIndex((o) => o != null && o >= f); return m < 0 ? A.nMeas - 1 : m; }), ...(S.hand ? { hand: S.hand } : {}), ...(S.nums && A.nMeas === B.nMeas ? { nums: S.nums } : {}), doubt: bad.filter((b) => !b.all && !b.kept).map((b) => [b.gi, b.m, 3, b.have < b.want ? Math.round((b.want - b.have) * 48) : 0, b.have > b.want ? 1 : 0, 0, 0]), heads: [], alt: {}, two, whole: 'ki' };
  return { sc, fits: true, same, diff, text: A.nMeas === B.nMeas ? '' : `Die KI zählt ${A.nMeas} Takte, Cantoro ${B.nMeas}. ${hit} davon sind zugeordnet.`, only: to.flatMap((o, m) => (o == null ? [measNo(A, m)] : [])) };
}
