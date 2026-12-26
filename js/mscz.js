// MuseScore (.mscz: a zip with an .mscx inside, or the bare .mscx), versions 1 to 4 -> MusicXML.
// In an .mscx the staves stand one after the other. A bar holds its voices as a row of elements; from version 3 on each voice has
// its own <voice>, before that every element names its <track>. Pitches are sounding pitches, their names are given on the line
// of fifths (tpc: F = 13, C = 14, G = 15 …).
import { unzip, isZip, decodeText } from './zip.js';
import { KINDS } from './editor.js';

const Q = 10080; // parts of a quarter note: triplets up to nonuplets and 128ths come out even
const kids = (el, n) => (el ? [...el.children].filter((c) => c.tagName === n) : []), kid = (el, n) => (el ? [...el.children].find((c) => c.tagName === n) || null : null);
const val = (el, n) => { const x = kid(el, n); return x ? x.textContent.trim() : ''; };
const esc = (t) => String(t ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const frac = (s) => { const m = /^(-?\d+)\/(\d+)$/.exec(String(s || '').trim()); return m ? Math.round((4 * Q * m[1]) / m[2]) : 0; };
// words of a text element: without the names of drawn signs (<sym>)
function words(el, n = 'text') { const x = kid(el, n); if (!x) return ''; const c = x.cloneNode(true); c.querySelectorAll('sym').forEach((s) => s.replaceWith(' ')); return c.textContent.replace(/[\uE000-\uF8FF]|[\uD800-\uDFFF]/g, ' ').replace(/\s+/g, ' ').trim(); }

const LEN = { longa: 16, breve: 8, whole: 4, half: 2, quarter: 1, eighth: 1 / 2, '8th': 1 / 2, '16th': 1 / 4, '32nd': 1 / 8, '64th': 1 / 16, '128th': 1 / 32, '256th': 1 / 64 };
const TYPE = { longa: 'long', '8th': 'eighth' }, ORDER = ['long', 'breve', 'whole', 'half', 'quarter', 'eighth', '16th', '32nd', '64th', '128th', '256th'];
const CLEFS = { G: 'G2', G8va: 'G2+1', G8vb: 'G2-1', G8vbo: 'G2-1', G8vbp: 'G2-1', G8vbc: 'G2-1', G15ma: 'G2+2', G15mb: 'G2-2', G1: 'G1', F: 'F4', F8va: 'F4+1', F8vb: 'F4-1', F15ma: 'F4+2', F15mb: 'F4-2', F3: 'F3', F5: 'F5', F_B: 'F3', F_C: 'F4', C1: 'C1', C2: 'C2', C3: 'C3', C4: 'C4', C5: 'C5', PERC: 'percussion2', PERC2: 'percussion2', TAB: 'TAB5' };
const OLDCLEF = ['G', 'G8va', 'G15ma', 'G8vb', 'F', 'F8vb', 'F15mb', 'F3', 'F5', 'C1', 'C2', 'C3', 'C4', 'TAB', 'PERC', 'C5'];
const clefXml = (t, no) => { const m = /^([A-Za-z]+)(\d)([+-]\d)?$/.exec(CLEFS[/^\d+$/.test(t) ? OLDCLEF[+t] : t] || (/^TAB/.test(t) ? 'TAB5' : /^PERC/.test(t) ? 'percussion2' : 'G2')); return `<clef number="${no}"><sign>${m[1]}</sign><line>${m[2]}</line>${m[3] ? `<clef-octave-change>${+m[3]}</clef-octave-change>` : ''}</clef>`; };
const spelt = (midi, tpc) => { const t = tpc + 1, step = 'FCGDAEB'[((t % 7) + 7) % 7], alter = Math.floor(t / 7) - 2; return { step, alter, oct: Math.floor((midi - alter) / 12) - 1 }; };
const plainTpc = (midi) => [14, 21, 16, 11, 18, 13, 20, 15, 22, 17, 12, 19][((midi % 12) + 12) % 12];
const pitchXml = (p) => `<step>${p.step}</step>${p.alter ? `<alter>${p.alter}</alter>` : ''}<octave>${p.oct}</octave>`;
const fifth = (f) => { while (f > 7) f -= 12; while (f < -7) f += 12; return f; };

// signs at a note: MuseScore writes several in one word (articAccentStaccatoAbove)
const SIGNS = [[/staccatissimo/i, 'a:staccatissimo'], [/staccato|louré/i, 'a:staccato'], [/tenuto|portato/i, 'a:tenuto'], [/marcato(?!Tenuto$)|strongAccent/i, 'a:strong-accent'], [/accent|sforzato|sforzando/i, 'a:accent'],
  [/shortTrill|prall\b|^prall$|tremblement$/i, 'o:inverted-mordent'], [/^ornamentTrill|^trill/i, 'o:trill-mark'], [/mordent/i, 'o:mordent'], [/turnInverted|reverseturn/i, 'o:inverted-turn'], [/turn/i, 'o:turn'], [/up-?bow/i, 't:up-bow'], [/down-?bow/i, 't:down-bow'], [/harmonic|ouvert/i, 't:harmonic'], [/pluckedLeft|plusstop/i, 't:stopped']];
const signsOf = (s) => { const o = []; for (const [rx, k] of SIGNS) if (rx.test(s) && !(k === 'a:staccato' && o.includes('a:staccatissimo')) && !(k[0] === 'o' && o.some((q) => q[0] === 'o')) && !(k === 'a:accent' && o.includes('a:strong-accent'))) o.push(k); return o; };

const KIND_TXT = [[/^$|^(maj|major|M)$/, 'maj'], [/^(m|min|mi|-|minor)$/, 'min'], [/^(maj7|ma7|M7|j7|\^7|t7|\^|t|Maj7)$/, 'maj7'], [/^(m7|min7|mi7|-7)$/, 'min7'], [/^(o7|dim7|°7)$/, 'dim7'], [/^(o|dim|°)$/, 'dim'], [/^(0|0?7?|ø|ø7|h|m7\(?b5\)?|mi7b5|-7b5|min7b5)$/, 'hdim'], [/^(\+|aug)$/, 'aug'], [/^sus$/, 'sus4']];
function kindOf(name) {
  const n = name.replace(/[()\s]/g, '').replace(/♭/g, 'b').replace(/♯/g, '#'), own = Object.keys(KINDS).find((k) => KINDS[k].txt === n); if (own) return KINDS[own].xml;
  const q = n && KIND_TXT.find(([rx]) => rx.test(n)); if (q) return KINDS[q[1]].xml; if (!n) return 'major';
  return /^(m|min|mi|-)(maj|ma|M|\^)/.test(n) ? 'major-minor' : /^(m|min|mi|-)(?!a)/.test(n) ? (/13/.test(n) ? 'minor-13th' : /11/.test(n) ? 'minor-11th' : /9/.test(n) ? 'minor-ninth' : /7/.test(n) ? 'minor-seventh' : /6/.test(n) ? 'minor-sixth' : 'minor') : /^(maj|ma|M|\^)/i.test(n) ? (/13/.test(n) ? 'major-13th' : /9/.test(n) ? 'major-ninth' : 'major-seventh') : /sus2/.test(n) ? 'suspended-second' : /sus/.test(n) ? 'suspended-fourth' : /^(aug|\+)/.test(n) ? (/7/.test(n) ? 'augmented-seventh' : 'augmented') : /^13/.test(n) ? 'dominant-13th' : /^11/.test(n) ? 'dominant-11th' : /^9/.test(n) ? 'dominant-ninth' : /^7/.test(n) ? 'dominant' : /^6/.test(n) ? 'major-sixth' : 'major';
}
const rootXml = (tag, tpc) => { const { step, alter } = spelt(60, tpc); return `<${tag}><${tag}-step>${step}</${tag}-step>${alter ? `<${tag}-alter>${alter}</${tag}-alter>` : ''}</${tag}>`; };

/** the content of an .mscz or .mscx as MusicXML text */
export async function readMscz(buf) {
  if (!isZip(buf)) return msToXml(decodeText(new Uint8Array(buf)));
  const z = unzip(buf), l = z.names.filter((n) => /\.mscx$/i.test(n)); let root = l.find((n) => !n.includes('/')); // separate parts lie in Excerpts/
  if (!root) { const c = z.find((n) => /container\.xml$/i.test(n)), m = c && /full-path="([^"]+\.mscx)"/i.exec(await z.text(c)); root = (m && z.names.includes(m[1]) && m[1]) || l[0]; }
  if (!root) throw new Error('In dieser MuseScore-Datei sind keine Noten.');
  return msToXml(await z.text(root));
}

export function msToXml(text) {
  const doc = new DOMParser().parseFromString(text, 'application/xml'), top = doc.documentElement; if (doc.querySelector('parsererror') || top.tagName !== 'museScore') throw new Error('Die MuseScore-Datei konnte nicht gelesen werden.');
  const score = kid(top, 'Score') || top, division = +val(score, 'Division') || 480, tag = (n) => { const x = kids(score, 'metaTag').find((q) => q.getAttribute('name') === n); return x ? x.textContent.trim() : ''; };
  const staffEls = kids(score, 'Staff').filter((s) => kid(s, 'Measure')), partEls = kids(score, 'Part'); if (!staffEls.length || !partEls.length) throw new Error('In dieser MuseScore-Datei sind keine Noten.');
  const head = {}; for (const b of [...score.querySelectorAll('VBox, TBox')]) for (const t of kids(b, 'Text')) { const st = (val(t, 'style') || val(t, 'subtype')).toLowerCase().replace(/\s/g, ''), w = words(t); if (w && st) head[st] = head[st] ? head[st] + ' ' + w : w; }
  const bars = staffEls.map((s) => kids(s, 'Measure').filter((m) => !kid(m, 'multiMeasureRest'))), n = Math.max(...bars.map((b) => b.length));
  // how long the bars are
  const time = [], start = [0], len = []; let sig = [4, 4];
  for (let m = 0; m < n; m++) {
    const el = bars.map((b) => b[m]).find(Boolean), ts = bars.map((b) => b[m] && b[m].querySelector('TimeSig')).find(Boolean); if (ts) sig = [parseInt(val(ts, 'sigN') || val(ts, 'nom1'), 10) || 4, +(val(ts, 'sigD') || val(ts, 'den')) || 4];
    time.push(sig); len.push(frac(el.getAttribute('len')) || Math.round((4 * Q * sig[0]) / sig[1])); start.push(start[m] + len[m]);
  }
  const target = (at, m, loc) => { const d = Number(val(loc, 'measures')) || 0, to = Math.max(0, Math.min(n, m + d)); return start[to] + (at - start[m]) + frac(val(loc, 'fractions')); };

  // ----- one staff: what stands at which place -----
  function readStaff(si, info) {
    const out = [], ott = [], ties = new Set(), kind = {}; let slurs = [];
    for (let m = 0; m < n; m++) {
      const me = bars[si][m], B = { v: [[], [], [], []], clefs: [], key: null }; out.push(B); if (!me) continue;
      const old = !kid(me, 'voice'), lines = old ? [me] : kids(me, 'voice'), tups = {};
      lines.forEach((line, vi) => {
        let at = start[m], v = vi & 3, stack = [], ferm = false, after = [], prev = null; const place = old ? [at, at, at, at] : null, put = (o) => { if (place) at = place[v]; B.v[v].push({ at, ...o }); };
        for (const el of line.children) {
          const T = el.tagName;
          if (old) { if (T === 'tick') { const t = Math.round((+el.textContent * Q) / division); place.fill(t); at = t; continue; } const tr = val(el, 'track'); v = tr ? +tr % 4 : 0; at = place[v]; }
          const move = (d) => { at += d; if (place) place[v] = at; };
          if (T === 'location') { const d = frac(val(el, 'fractions')), q = +val(el, 'measures') || 0; move(d + (q ? start[Math.min(n, m + q)] - start[m] : 0)); continue; }
          if (T === 'move') { move(frac(val(el, 'fractions'))); continue; }
          if (T === 'Tuplet') { const f = [+val(el, 'actualNotes') || 3, +val(el, 'normalNotes') || 2], id = el.getAttribute('id'); if (id && old) { const up = val(el, 'Tuplet'); tups[id] = { f, up: up && tups[up] }; } else stack.push({ f, first: true }); continue; }
          if (T === 'endTuplet') { stack.pop(); if (prev) prev.tupE = (prev.tupE || 0) + 1; continue; }
          if (T === 'Clef') { const t = val(el, 'concertClefType') || val(el, 'subtype'); if (t) { if (at === start[m]) B.clefs.push(t); else put({ clef: t }); } continue; }
          if (T === 'KeySig') { const k = kid(el, 'concertKey') || kid(el, 'accidental') || kid(el, 'subtype'); if (k) { const x = +k.textContent; B.key = { f: Math.abs(x) < 8 ? x : 0, mode: val(el, 'mode') }; } continue; }
          if (T === 'Fermata') { ferm = true; continue; }
          if (T === 'Breath') { const s = val(el, 'symbol') || val(el, 'subtype'); if (prev) prev.signs.push(/caesura|^[2-9]$/i.test(s) ? 'a:caesura' : 'a:breath-mark'); continue; }
          if (T === 'BarLine') { const s = val(el, 'subtype'); if (s && at >= start[m + 1] - 1) B.line = s; continue; }
          if (T === 'Dynamic') { const s = val(el, 'subtype') || words(el); if (s) put({ dyn: s }); continue; }
          if (T === 'Harmony') { const h = kid(el, 'harmonyInfo') || el, r = val(h, 'root') || val(el, 'root'); if (r) put({ chord: { root: +r, name: val(h, 'name') || val(el, 'name'), base: val(h, 'base') || val(el, 'base') } }); continue; }
          if (T === 'Tempo') { const w = words(el).replace(/^\s*[=♩♪.\s]*\d+([.,]\d+)?\s*$/, '').replace(/\(?\s*[♩♪.]*\s*=\s*(ca\.?\s*)?\d+([.,]\d+)?\s*\)?/, '').trim(); put({ tempo: +val(el, 'tempo') * 60 || 0, w }); continue; }
          if (/^(StaffText|SystemText|Expression|PlayTechAnnotation|InstrumentChange|Text)$/.test(T)) { const w = words(el); if (w) put({ w, below: val(el, 'placement') === 'below' || T === 'Expression' }); continue; }
          if (T === 'RehearsalMark') { const w = words(el); if (w) put({ reh: w }); continue; }
          if (T === 'FiguredBass') { const l = kids(el, 'FiguredBassItem').map((q) => `<figure>${val(q, 'digit') ? `<figure-number>${esc(val(q, 'digit'))}</figure-number>` : ''}</figure>`).join('') || words(el).split(/\s+/).filter((x) => /^\d+$/.test(x)).map((x) => `<figure><figure-number>${x}</figure-number></figure>`).join(''); if (l) put({ xml: `<figured-bass>${l}</figured-bass>` }); continue; }
          if (T === 'endSpanner') { const k = kind[el.getAttribute('id')]; if (k) end(k, el.getAttribute('id')); continue; }
          const span = T === 'Spanner' ? el.getAttribute('type') : /^(HairPin|Volta|Pedal|Ottava|TextLine|Trill)$/.test(T) ? T : null;
          if (span) { const body = T === 'Spanner' ? kid(el, span) : el; if (body) { if (T !== 'Spanner') kind[el.getAttribute('id')] = span; begin(span, body, kid(kid(el, 'next'), 'location')); } if (T === 'Spanner' && kid(el, 'prev')) end(span); continue; }
          // "as the bar before": written out
          if (/^(RepeatMeasure|MeasureRepeat)$/.test(T) && m && len[m] === len[m - 1]) { out[m - 1].v.forEach((l, k) => l.forEach((q) => { if (q.e) B.v[k].push({ at: q.at + len[m - 1], e: { ...q.e, lyr: [], slS: [], slE: [] } }); })); move(len[m]); continue; }
          if (!/^(Chord|Rest|RepeatMeasure|MeasureRepeat)$/.test(T)) continue;
          // ----- a note, a chord or a rest -----
          const dt = val(el, 'durationType') || (T === 'Rest' || T === 'Chord' ? 'quarter' : 'measure'), whole = dt === 'measure', dots = +val(el, 'dots') || 0, grace = [...el.children].find((c) => /^(acciaccatura|appoggiatura|grace\d+(after)?)$/.test(c.tagName)), dur = kid(el, 'duration');
          let f = 1, tup = null; if (old) { const id = val(el, 'Tuplet'); if (id && tups[id]) { tup = [1, 1]; for (let q = tups[id]; q; q = q.up) { tup[0] *= q.f[0]; tup[1] *= q.f[1]; } } } else if (stack.length) tup = stack.reduce((a, q) => [a[0] * q.f[0], a[1] * q.f[1]], [1, 1]); if (tup) f = tup[1] / tup[0];
          const nominal = (LEN[dt] || 1) * Q * (2 - 2 ** -dots), ticks = grace ? 0 : whole ? (dur && frac(dur.getAttribute('z') ? `${dur.getAttribute('z')}/${dur.getAttribute('n')}` : dur.textContent)) || len[m] : Math.round(nominal * f);
          const e = { ticks, type: whole ? 'whole' : TYPE[dt] || dt, dots, tup, whole: whole && T !== 'Chord', rest: T !== 'Chord', hide: val(el, 'visible') === '0', signs: [], notes: [], lyr: [], slS: [], slE: [], small: val(el, 'small') === '1', move: +(val(el, 'staffMove') || val(el, 'move')) || 0 };
          if (tup && !old && stack[stack.length - 1].first && !grace) { e.tupS = true; stack[stack.length - 1].first = false; }
          if (grace) e.grace = grace.tagName === 'acciaccatura' ? 'yes' : 'no'; else if (ferm) { e.ferm = true; ferm = false; }
          for (const c of el.children) {
            const C = c.tagName;
            if (C === 'Articulation' || C === 'Ornament') { const s = val(c, 'subtype'); if (/fermata/i.test(s)) e.ferm = true; else e.signs.push(...signsOf(s).filter((q) => !e.signs.includes(q))); }
            else if (C === 'Fermata') e.ferm = true;
            else if (C === 'Lyrics') { const w = words(c); if (w) e.lyr.push({ no: (+(val(c, 'no') || val(c, 'verse')) || 0) + 1, syl: val(c, 'syllabic') || 'single', w, ext: (+val(c, 'ticks') || frac(val(c, 'ticks_f'))) > 0 }); }
            else if (C === 'Arpeggio') e.arp = val(c, 'subtype') === '2' ? 'down' : 'up';
            else if (/^Tremolo/.test(C)) { const s = val(c, 'subtype'), k = Math.max(1, Math.round(Math.log2((+s.replace(/\D/g, '') || 32) / 4))); if (/^c/.test(s) || C === 'TremoloTwoChord') e.two = k; else e.trem = k; }
            else if (C === 'Spanner' && c.getAttribute('type') === 'Slur') { const nx = kid(kid(c, 'next'), 'location'); if (kid(c, 'next')) slurOn(e, nx ? target(at, m, nx) : null); if (kid(c, 'prev')) slurOff(e, at); }
            else if (C === 'Slur') { if (c.getAttribute('type') === 'stop') slurOff(e, at, c.getAttribute('id') || c.getAttribute('number')); else slurOn(e, null, c.getAttribute('id') || c.getAttribute('number')); }
            else if (C === 'Note') {
              const o = { m: +val(c, 'pitch') || 60, tpc: kid(c, 'tpc') ? +val(c, 'tpc') : null, hd: val(c, 'head') || val(c, 'headGroup') }, ac = kid(c, 'Accidental');
              if (val(c, 'small') === '1') e.small = true;
              if (ac && +val(ac, 'bracket')) o.paren = true; if (kid(c, 'color')) { const q = kid(c, 'color'), h = ['r', 'g', 'b'].map((k) => (+q.getAttribute(k) || 0).toString(16).padStart(2, '0')).join(''); if (h !== '000000') o.col = '#' + h; }
              for (const s of c.children) { const ty = s.tagName === 'Spanner' ? s.getAttribute('type') : ''; if (ty === 'Tie' || s.tagName === 'Tie') { if (s.tagName === 'Tie' || kid(s, 'next')) o.tie = true; if (s.tagName === 'Tie') ties.add(s.getAttribute('id')); if (kid(s, 'prev')) o.tied = true; } else if (s.tagName === 'endSpanner' && ties.has(s.getAttribute('id'))) o.tied = true; else if (ty === 'Glissando' && kid(s, 'next')) o.gl = val(kid(s, 'Glissando'), 'subtype') === '1' ? 'wavy' : 'solid'; else if (ty === 'Glissando') o.glE = true; else if (s.tagName === 'Fingering') { const w = words(s); if (/^\d(-\d)?$/.test(w)) o.fing = w; } }
              e.notes.push(o);
            }
          }
          if (!e.rest && !e.notes.length) e.rest = true;
          if (grace && /after$/.test(grace.tagName)) { after.push(e); continue; }
          put({ e }); if (grace) continue; const t0 = at; move(ticks); after.forEach((g) => { B.v[v].push({ at: t0 + ticks, e: g }); }); after = []; prev = e;
        }
        // lines that begin or end here
        function begin(k, b, loc) {
          const here = place ? place[v] : at;
          if (k === 'HairPin') { const s = val(b, 'subtype') || '0'; put({ xml: `<direction placement="below"><direction-type><wedge type="${/^[13]$|dim|decr/i.test(s) ? 'diminuendo' : 'crescendo'}"/></direction-type>§</direction>` }); }
          else if (k === 'Pedal') put({ xml: '<direction placement="below"><direction-type><pedal type="start" line="yes"/></direction-type>§</direction>' });
          else if (k === 'Volta') { const no = (val(b, 'endings') || words(b, 'beginText') || words(b, 'text') || '1').replace(/[^\d,]/g, '') || '1', to = loc ? target(here, m, loc) : null; info.voltas.push({ no, a: m, b: to == null ? null : Math.max(m, start.findIndex((s) => s >= to - 1) - 1) }); }
          else if (k === 'Ottava') { const s = val(b, 'subtype'), d = { '8va': 12, '8vb': -12, '15ma': 24, '15mb': -24, '22ma': 36, '22mb': -36, 0: 12, 1: 24, 2: -12, 3: -24 }[s] || 12; ott.push({ a: here, b: loc ? target(here, m, loc) : null, d }); put({ xml: `<direction placement="${d > 0 ? 'above' : 'below'}"><direction-type><octave-shift type="${d > 0 ? 'down' : 'up'}" size="${Math.abs(d) === 12 ? 8 : 15}"/></direction-type>§</direction>` }); }
          else if (k === 'GradualTempoChange' || k === 'TextLine') { const w = words(b, 'beginText'); if (w) put({ w, below: k === 'TextLine' && val(b, 'placement') === 'below' }); }
        }
        function end(k) {
          const here = place ? place[v] : at;
          if (k === 'HairPin') put({ xml: '<direction><direction-type><wedge type="stop"/></direction-type>§</direction>', stop: true });
          else if (k === 'Pedal') put({ xml: '<direction><direction-type><pedal type="stop" line="yes"/></direction-type>§</direction>', stop: true });
          else if (k === 'Volta') { const o = info.voltas.find((q) => q.b == null); if (o) o.b = Math.max(o.a, here <= start[m] ? m - 1 : m); }
          else if (k === 'Ottava') { const o = ott.find((q) => q.b == null); if (o) o.b = here; put({ xml: '<direction><direction-type><octave-shift type="stop"/></direction-type>§</direction>', stop: true }); }
        }
      });
      if (si === 0 || info.first === si) {
        const A = (info.m[m] = info.m[m] || {}); if (kid(me, 'startRepeat')) A.rs = true; if (kid(me, 'endRepeat')) A.re = +val(me, 'endRepeat') || 2;
        for (const b of kids(me, 'LayoutBreak')) { const s = val(b, 'subtype'); if (/line|^1$/.test(s)) A.brk = 'line'; else if (/page|^0$/.test(s)) A.brk = 'page'; }
        for (const x of [...me.querySelectorAll('Marker')]) { const l = val(x, 'label'), w = words(x); A.nav = /fine/i.test(l + w) ? 'fine' : /to\s*coda/i.test(w) || /^(coda|toCoda)/.test(l) && !/codab/.test(l) ? 'tocoda' : /segno/i.test(l) ? 'segno' : /cod/i.test(l) ? 'coda' : A.nav; }
        for (const x of [...me.querySelectorAll('Jump')]) { const to = val(x, 'jumpTo'), un = val(x, 'playUntil'); A.jump = (/segno/i.test(to) ? 'D.S.' : 'D.C.') + (/fine/i.test(un) ? ' al Fine' : /coda/i.test(un) ? ' al Coda' : ''); }
        const eb = val(me, 'endBarLineType'); if (eb && !B.line) B.line = eb; if (B.line) A.line = B.line;
      }
    }
    return { bars: out, ott };
    function slurOn(e, to, id) { const used = new Set(slurs.map((s) => s.no)); let no = 1; while (used.has(no) && no < 6) no++; slurs.push({ no, to, id }); e.slS.push(no); }
    function slurOff(e, at, id) { let i = slurs.findIndex((s) => (id ? s.id === id : s.to != null && Math.abs(s.to - at) < 3)); if (i < 0) i = 0; if (slurs[i]) { e.slE.push(slurs[i].no); slurs.splice(i, 1); } }
  }

  const info = { m: [], voltas: [], first: 0 }; let si = 0;
  const parts = partEls.map((p) => {
    const st = kids(p, 'Staff'), inst = kid(p, 'Instrument'), n0 = Math.max(1, st.length), S = []; const tr = { dia: +val(inst, 'transposeDiatonic') || 0, chr: +val(inst, 'transposeChromatic') || 0 };
    const drums = {}; kids(inst, 'Drum').forEach((d) => { drums[+d.getAttribute('pitch')] = { line: +val(d, 'line') || 0, hd: val(d, 'head'), name: val(d, 'name') }; }); const perc = val(inst, 'useDrumset') === '1' || (kid(st[0], 'StaffType') || top).getAttribute('group') === 'percussion' || Object.keys(drums).length > 0;
    for (let k = 0; k < n0 && si < staffEls.length; k++, si++) { const ty = kid(st[k], 'StaffType'), tab = !!ty && /^tab/i.test(ty.getAttribute('group') || ''), c = kids(inst, 'clef').find((q) => +(q.getAttribute('staff') || 1) === k + 1); S.push({ tab, clef: val(st[k], 'defaultClef') || val(st[k], 'defaultConcertClef') || (c && c.textContent.trim()) || (perc ? 'PERC' : tab ? 'G8vb' : 'G'), ...readStaff(si, info) }); }
    const notes = S.filter((s) => !s.tab), use = notes.length ? notes : S; // a tablature that belongs to a staff with notes says the same again
    return { name: words(inst, 'longName') || val(p, 'trackName') || val(inst, 'trackName'), short: words(inst, 'shortName'), tr, perc, drums, staves: use, tab: !notes.length, prog: +((inst && inst.querySelector('Channel > program')) || { getAttribute: () => 0 }).getAttribute('value') || 0 };
  }).filter((p) => p.staves.length);

  // ----- MusicXML -----
  const X = [], title = tag('workTitle') || head.title || tag('movementTitle'), sub = head.subtitle || (tag('movementTitle') !== title && tag('movementTitle')) || '', who = [['composer', tag('composer') || head.composer], ['lyricist', tag('lyricist') || tag('poet') || head.lyricist || head.poet], ['arranger', tag('arranger')], ['translator', tag('translator')]].filter((q) => q[1]);
  X.push('<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 3.1 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd"><score-partwise version="3.1">');
  if (title || tag('workNumber')) X.push(`<work>${tag('workNumber') ? `<work-number>${esc(tag('workNumber'))}</work-number>` : ''}<work-title>${esc(title)}</work-title></work>`); if (sub) X.push(`<movement-title>${esc(sub)}</movement-title>`);
  X.push(`<identification>${who.map(([k, w]) => `<creator type="${k}">${esc(w)}</creator>`).join('')}${tag('copyright') ? `<rights>${esc(tag('copyright'))}</rights>` : ''}<encoding><software>MuseScore ${esc(kid(top, 'programVersion') ? val(top, 'programVersion') : top.getAttribute('version') || '')}</software></encoding></identification><part-list>`);
  parts.forEach((p, i) => {
    const used = p.perc ? [...new Set(p.staves.flatMap((s) => s.bars.flatMap((b) => b.v.flatMap((v) => v.flatMap((q) => (q.e ? q.e.notes.map((o) => o.m) : []))))))].sort((a, b) => a - b) : []; const nm = p.name || `Stimme ${i + 1}`;
    X.push(`<score-part id="P${i + 1}"><part-name>${esc(nm)}</part-name>${p.short ? `<part-abbreviation>${esc(p.short)}</part-abbreviation>` : ''}`);
    if (used.length) X.push(used.map((m) => `<score-instrument id="P${i + 1}-I${m}"><instrument-name>${esc((p.drums[m] || {}).name || 'Drum')}</instrument-name></score-instrument>`).join('') + used.map((m) => `<midi-instrument id="P${i + 1}-I${m}"><midi-channel>10</midi-channel><midi-unpitched>${m + 1}</midi-unpitched></midi-instrument>`).join(''));
    else X.push(`<score-instrument id="P${i + 1}-I1"><instrument-name>${esc(nm)}</instrument-name></score-instrument><midi-instrument id="P${i + 1}-I1"><midi-program>${p.prog + 1}</midi-program></midi-instrument>`);
    X.push('</score-part>');
  });
  X.push('</part-list>');
  parts.forEach((p, pi) => {
    const { dia, chr } = p.tr, shift = 7 * chr - 12 * dia, ns = p.staves.length; X.push(`<part id="P${pi + 1}">`); let key = null, hidden = null;
    for (let m = 0; m < n; m++) {
      const A = info.m[m] || {}, full = Math.round((4 * Q * time[m][0]) / time[m][1]), first = m === 0, short = len[m] !== full; X.push(`<measure number="${start[1] < Math.round((4 * Q * time[0][0]) / time[0][1]) ? m : m + 1}"${short ? ' implicit="yes"' : ''}>`);
      const was = info.m[m - 1]; if (was && was.brk && pi === 0) X.push(was.brk === 'page' ? '<print new-page="yes"/>' : '<print new-system="yes"/>');
      const vo = pi === 0 ? info.voltas.filter((v) => v.a === m) : [];
      if (A.rs || vo.length) X.push(`<barline location="left">${A.rs ? '<bar-style>heavy-light</bar-style>' : ''}${vo.slice(0, 1).map((v) => `<ending number="${v.no}" type="start"/>`).join('')}${A.rs ? '<repeat direction="forward"/>' : ''}</barline>`);
      const at = []; if (first) at.push(`<divisions>${Q}</divisions>`);
      const k = p.staves[0].bars[m].key; if (k || first) { const f = fifth((k ? k.f : 0) - (p.perc ? 0 : shift)); if (first || f !== key) { key = f; at.push(`<key><fifths>${f}</fifths>${k && /^(major|minor)$/.test(k.mode) ? `<mode>${k.mode}</mode>` : ''}</key>`); } }
      const now = time[m].join('/'), ch = first || time[m - 1].join('/') !== now; if (ch) { at.push(`<time><beats>${time[m][0]}</beats><beat-type>${time[m][1]}</beat-type></time>`); hidden = null; }
      if (m && short) { let b = len[m] / Q, d = 4; while (b % 1 > 1e-6 && d < 128) { b *= 2; d *= 2; } if (at.length && ch) { X.push(`<attributes>${at.splice(0).join('')}</attributes>`); } at.push(`<time print-object="no"><beats>${Math.round(b)}</beats><beat-type>${d}</beat-type></time>`); hidden = true; } else if (hidden) { at.push(`<time print-object="no"><beats>${time[m][0]}</beats><beat-type>${time[m][1]}</beat-type></time>`); hidden = null; }
      if (first && ns > 1) at.push(`<staves>${ns}</staves>`);
      p.staves.forEach((s, i) => { const c = s.bars[m].clefs, t = c.length ? c[c.length - 1] : first ? s.clef : null; if (t && !(s.tab && /^TAB/.test(t) && !first)) at.push(clefXml(p.tab ? 'G8vb' : t, i + 1)); });
      if (first && chr && !p.perc) { const o = Math.trunc(chr / 12); at.push(`<transpose><diatonic>${dia - 7 * o}</diatonic><chromatic>${chr - 12 * o}</chromatic>${o ? `<octave-change>${o}</octave-change>` : ''}</transpose>`); }
      if (at.length) X.push(`<attributes>${at.join('')}</attributes>`);
      if (pi === 0) { if (A.nav === 'segno' || A.nav === 'coda') X.push(`<direction placement="above"><direction-type><${A.nav}/></direction-type><sound ${A.nav}="1"/></direction>`); }
      let pos = start[m]; const go = (t) => { const d = t - pos; if (d > 0) X.push(`<forward><duration>${d}</duration></forward>`); else if (d < 0) X.push(`<backup><duration>${-d}</duration></backup>`); pos = t; };
      p.staves.forEach((s, i) => s.bars[m].v.forEach((list, vi) => {
        if (!list.length) return; if (vi && !list.some((q) => q.e && !q.e.rest) && !list.some((q) => !q.e)) return; const voice = i * 4 + vi + 1, st = (d = 0) => (ns > 1 ? `<staff>${Math.max(1, Math.min(ns, i + 1 + d))}</staff>` : ''); let two = null; go(start[m]);
        for (const q of list) {
          if (Math.abs(q.at - pos) > 1) go(q.at);
          if (q.xml) { X.push(q.xml.replace('§', st())); continue; }
          if (q.clef) { X.push(`<attributes>${clefXml(p.tab ? 'G8vb' : q.clef, i + 1)}</attributes>`); continue; }
          if (q.dyn) { const ok = /^(p{1,6}|f{1,6}|mp|mf|sfz?|sfpp?|fp|rfz?|sffz|fz|pf|n)$/.test(q.dyn); X.push(`<direction placement="below"><direction-type>${ok ? `<dynamics><${q.dyn}/></dynamics>` : `<words font-style="italic">${esc(q.dyn)}</words>`}</direction-type>${st()}</direction>`); continue; }
          if (q.chord) { const c = q.chord, t = c.name.replace(/[<>]/g, ''); X.push(`<harmony>${rootXml('root', c.root)}<kind text="${esc(t)}">${kindOf(t)}</kind>${c.base && +c.base > -2 ? rootXml('bass', +c.base) : ''}${st()}</harmony>`); continue; }
          if (q.tempo != null) { const t = q.tempo ? Math.round(q.tempo * 100) / 100 : 0; X.push(`<direction placement="above"><direction-type>${q.w ? `<words font-weight="bold">${esc(q.w)}</words>` : t ? `<metronome><beat-unit>quarter</beat-unit><per-minute>${Math.round(t)}</per-minute></metronome>` : '<words/>'}</direction-type>${st()}${t ? `<sound tempo="${t}"/>` : ''}</direction>`); continue; }
          if (q.reh) { X.push(`<direction placement="above"><direction-type><rehearsal>${esc(q.reh)}</rehearsal></direction-type>${st()}</direction>`); continue; }
          if (q.w) { X.push(`<direction placement="${q.below ? 'below' : 'above'}"><direction-type><words${q.below ? ' font-style="italic"' : ''}>${esc(q.w)}</words></direction-type>${st()}</direction>`); continue; }
          const e = q.e; if (!e) continue; if (e.rest && e.hide) { go(pos + e.ticks); continue; }
          // two chords shaken in turn: written with twice their length
          let type = e.type, mod = e.tup, tw = ''; const partner = two; two = null; if (e.two && !e.rest) { tw = `<tremolo type="start">${e.two}</tremolo>`; two = e.two; } else if (partner && !e.rest) tw = `<tremolo type="stop">${partner}</tremolo>`; if (tw) { type = ORDER[Math.max(0, ORDER.indexOf(type) - 1)]; const t = mod || [1, 1]; mod = [t[0] * 2, t[1]]; }
          const tm = mod ? `<time-modification><actual-notes>${mod[0]}</actual-notes><normal-notes>${mod[1]}</normal-notes></time-modification>` : '', dur = e.grace ? '' : `<duration>${e.ticks}</duration>`, tail = `<voice>${voice}</voice>${e.whole ? '' : `<type>${type}</type>`}${'<dot/>'.repeat(e.dots)}`;
          const by = { a: '', o: '', t: '' }; for (const g of e.signs) by[g[0]] += `<${g.slice(2)}/>`; if (e.trem) by.o += `<tremolo type="single">${e.trem}</tremolo>`; by.o += tw;
          const once = `${e.slE.map((x) => `<slur type="stop" number="${x}"/>`).join('')}${e.slS.map((x) => `<slur type="start" number="${x}"/>`).join('')}${e.tupS && mod && !tw ? '<tuplet type="start"/>' : ''}${e.tupE ? '<tuplet type="stop"/>' : ''}${by.o ? `<ornaments>${by.o}</ornaments>` : ''}`, late = `${by.a ? `<articulations>${by.a}</articulations>` : ''}${e.ferm ? '<fermata/>' : ''}`;
          const ly = e.lyr.map((l) => `<lyric number="${l.no}"><syllabic>${/^(begin|middle|end)$/.test(l.syl) ? l.syl : 'single'}</syllabic><text>${esc(l.w)}</text>${l.ext && !/begin|middle/.test(l.syl) ? '<extend/>' : ''}</lyric>`).join('');
          if (e.rest) { X.push(`<note><rest${e.whole ? ' measure="yes"' : ''}/>${dur}${tail}${tm}${st(e.move)}${once || late ? `<notations>${once}${late}</notations>` : ''}${ly}</note>`); pos += e.ticks; continue; }
          const oct = (s.ott.find((o) => q.at >= o.a - 1 && o.b != null && q.at < o.b - 1) || { d: 0 }).d;
          e.notes.sort((a, b) => a.m - b.m).forEach((o, j) => {
            const dr = p.perc && p.drums[o.m], w = o.m + oct - chr, sp = spelt(w, (o.tpc == null ? plainTpc(o.m) : o.tpc) - shift), hd = { cross: 'x', x: 'x', xcircle: 'circle-x', diamond: 'diamond', 'diamond-old': 'diamond', triangle: 'triangle', 'triangle-up': 'triangle', slash: 'slash', 1: 'x', 2: 'diamond' }[o.hd && o.hd !== 'normal' ? o.hd : dr ? dr.hd : ''];
            let pt = `<pitch>${pitchXml(sp)}</pitch>`; if (p.perc) { const line = dr ? dr.line : 4, idx = 5 * 7 + 3 - line; pt = `<unpitched><display-step>${'CDEFGAB'[idx % 7]}</display-step><display-octave>${Math.floor(idx / 7)}</display-octave></unpitched>`; }
            const tie = `${o.tied ? '<tie type="stop"/>' : ''}${o.tie ? '<tie type="start"/>' : ''}`, no = `${o.tied ? '<tied type="stop"/>' : ''}${o.tie ? '<tied type="start"/>' : ''}${j ? '' : once}${o.gl ? `<glissando type="start" number="1" line-type="${o.gl}"/>` : ''}${o.glE ? '<glissando type="stop" number="1"/>' : ''}${(j ? '' : by.t) || o.fing ? `<technical>${j ? '' : by.t}${o.fing ? `<fingering>${o.fing}</fingering>` : ''}</technical>` : ''}${j ? '' : late}${e.arp ? `<arpeggiate${e.arp === 'down' ? ' direction="down"' : ''}/>` : ''}`;
            X.push(`<note${o.col ? ` color="${o.col}"` : ''}>${e.grace ? `<grace${e.grace === 'yes' ? ' slash="yes"' : ''}/>` : e.small || o.small ? '<cue/>' : ''}${j ? '<chord/>' : ''}${pt}${dur}${tie}${p.perc ? `<instrument id="P${pi + 1}-I${o.m}"/>` : ''}<voice>${voice}</voice><type>${type}</type>${'<dot/>'.repeat(e.dots)}${o.paren ? `<accidental parentheses="yes">${{ '-2': 'flat-flat', '-1': 'flat', 0: 'natural', 1: 'sharp', 2: 'double-sharp' }[sp.alter]}</accidental>` : ''}${tm}${hd ? `<notehead>${hd}</notehead>` : ''}${st(e.move)}${no ? `<notations>${no}</notations>` : ''}${j ? '' : ly}</note>`);
          });
          pos += e.ticks;
        }
      }));
      if (pos < start[m + 1]) go(start[m + 1]);
      if (pi === 0) { const w = A.jump || { fine: 'Fine', tocoda: 'To Coda' }[A.nav]; if (w) X.push(`<direction placement="above"><direction-type><words font-style="italic" font-weight="bold">${w}</words></direction-type><sound ${/^D\.S/.test(w) ? 'dalsegno="1"' : /^D\.C/.test(w) ? 'dacapo="yes"' : /Fine/.test(w) ? 'fine="yes"' : 'tocoda="1"'}/></direction>`); }
      const ve = pi === 0 ? info.voltas.filter((v) => v.b === m) : [], ls = A.re ? 'light-heavy' : { double: 'light-light', end: 'light-heavy', dashed: 'dashed', dotted: 'dotted', broken: 'dashed' }[A.line] || '';
      if (ls || ve.length) X.push(`<barline location="right">${ls ? `<bar-style>${ls}</bar-style>` : ''}${ve.slice(0, 1).map((v) => `<ending number="${v.no}" type="${A.re ? 'stop' : 'discontinue'}"/>`).join('')}${A.re ? `<repeat direction="backward"${A.re > 2 ? ` times="${A.re}"` : ''}/>` : ''}</barline>`);
      X.push('</measure>');
    }
    X.push('</part>');
  });
  X.push('</score-partwise>'); return X.join('');
}
