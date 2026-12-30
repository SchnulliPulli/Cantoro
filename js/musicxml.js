// Internal score model -> MusicXML writer, plus a compact text notation for demos/exercises.
//
// model = { title, composer, tempo, staves:[{clef:{sign,line,octave}}],
//   measures:[{ length, implicit, attrs:{fifths,time:{beats,beatType,hidden},clefs:[{staff,sign,line,octave}]},
//               repeatStart, repeatEnd, barEnd, voices:[{staff, events:[ev]}] }] }
// measure.tempo: quarter notes per minute from this measure on (optional)
// ev = { rest, hidden, measureRest, ticks, type, dots, tuplet:{actual,normal}, cue (small instrumental cue note),
//        pitches:[{step,alter,octave,tieStart,tieStop}] }

export const DIV = 48; // divisions per quarter note
export const TYPE_BY_DEN = { 0.5: 'breve', 1: 'whole', 2: 'half', 4: 'quarter', 8: 'eighth', 16: '16th', 32: '32nd', 64: '64th', 128: '128th' };
export const CLEFS = {
  G: { sign: 'G', line: 2 }, F: { sign: 'F', line: 4 }, C: { sign: 'C', line: 3 },
  G8: { sign: 'G', line: 2, octave: -1 }, T: { sign: 'C', line: 4 },
};

export function ticksOf(den, dots = 0, tup = null) {
  const base = (DIV * 4) / den;
  let t = base, add = base;
  for (let i = 0; i < dots; i++) { add /= 2; t += add; }
  if (tup) t = (t * tup.normal) / tup.actual;
  return Math.round(t);
}

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function clefXml(c, staff) {
  return `<clef number="${staff + 1}"><sign>${c.sign}</sign>${c.sign !== 'percussion' ? `<line>${c.line}</line>` : ''}${c.octave ? `<clef-octave-change>${c.octave}</clef-octave-change>` : ''}</clef>`;
}

function lyricXml(e) {
  if (!e.lyrics || !e.lyrics.length) return '';
  return e.lyrics.map((l) => `<lyric number="${l.n}"><syllabic>${l.syllabic || 'single'}</syllabic><text>${esc(l.text)}</text></lyric>`).join('');
}

function noteXml(e, voice, staff) {
  const words = e.chordText ? `<direction placement="above"><direction-type><words>${esc(e.chordText)}</words></direction-type><staff>${staff + 1}</staff></direction>` : '';
  return words + graceXml(e, voice, staff) + noteXmlOnly(e, voice, staff);
}
const ART_XML = { staccato: 'articulations', staccatissimo: 'articulations', tenuto: 'articulations', accent: 'articulations', 'strong-accent': 'articulations', 'trill-mark': 'ornaments', mordent: 'ornaments', 'inverted-mordent': 'ornaments', turn: 'ornaments', 'up-bow': 'technical', 'down-bow': 'technical' };
function markXml(e) { // slurs, ornaments, articulations, fermata (in the order of the format)
  const by = (g) => { const a = (e.arts || []).filter((x) => ART_XML[x] === g); return a.length ? `<${g}>${a.map((x) => `<${x}/>`).join('')}</${g}>` : ''; };
  return (e.slE || []).map((n) => `<slur number="${n}" type="stop"/>`).join('') + (e.slS || []).map((n) => `<slur number="${n}" type="start"/>`).join('') + by('ornaments') + by('technical') + by('articulations') + ((e.arts || []).includes('fermata') ? '<fermata type="upright"/>' : '');
}
const graceXml = (e, voice, staff) => (e.graces || []).map((g) => g.pitches.map((p, i) => `<note><grace${g.slash ? ' slash="yes"' : ''}/>${i ? '<chord/>' : ''}<pitch><step>${p.step}</step>${p.alter ? `<alter>${p.alter}</alter>` : ''}<octave>${p.octave}</octave></pitch><voice>${voice}</voice><type>${g.type || 'eighth'}</type><staff>${staff + 1}</staff></note>`).join('')).join('');
function noteXmlOnly(e, voice, staff) {
  const tm = e.tuplet ? `<time-modification><actual-notes>${e.tuplet.actual}</actual-notes><normal-notes>${e.tuplet.normal}</normal-notes></time-modification>` : '';
  const type = e.type && !e.measureRest ? `<type${e.cue ? ' size="cue"' : ''}>${e.type}</type>` : '';
  const dots = '<dot/>'.repeat(e.measureRest ? 0 : e.dots || 0);
  if (e.rest || !e.pitches || !e.pitches.length) {
    return `<note${e.hidden ? ' print-object="no"' : ''}><rest${e.measureRest ? ' measure="yes"' : ''}/><duration>${e.ticks}</duration><voice>${voice}</voice>${type}${dots}${tm}<staff>${staff + 1}</staff>${(e.arts || []).includes('fermata') ? '<notations><fermata type="upright"/></notations>' : ''}</note>`;
  }
  return e.pitches.map((p, i) => {
    const ties = (p.tieStop ? '<tie type="stop"/>' : '') + (p.tieStart ? '<tie type="start"/>' : '');
    const mk = i ? '' : markXml(e), nots = p.tieStart || p.tieStop || mk ? `<notations>${p.tieStop ? '<tied type="stop"/>' : ''}${p.tieStart ? '<tied type="start"/>' : ''}${mk}</notations>` : '';
    return `<note>${i ? '<chord/>' : ''}<pitch><step>${p.step}</step>${p.alter ? `<alter>${p.alter}</alter>` : ''}<octave>${p.octave}</octave></pitch><duration>${e.ticks}</duration>${ties}<voice>${voice}</voice>${type}${dots}${tm}<staff>${staff + 1}</staff>${nots}${i === 0 ? lyricXml(e) : ''}</note>`;
  }).join('');
}

export function toMusicXML(score) {
  const parts = score.parts && score.parts.length
    ? score.parts
    : [{ name: score.partName || 'Klavier', staves: score.staves.map((_, i) => i), hideName: true }];
  const o = [];
  o.push('<?xml version="1.0" encoding="UTF-8"?>');
  o.push('<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 3.1 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">');
  o.push('<score-partwise version="3.1">');
  if (score.title) o.push(`<work><work-title>${esc(score.title)}</work-title></work>`);
  o.push(`<identification>${score.composer ? `<creator type="composer">${esc(score.composer)}</creator>` : ''}<encoding><software>Cantoro</software><encoding-description>https://cantoro.de</encoding-description></encoding></identification>`);
  o.push('<part-list>');
  parts.forEach((p, pi) => o.push(`<score-part id="P${pi + 1}"><part-name${p.hideName ? ' print-object="no"' : ''}>${esc(p.name || '')}</part-name>${p.abbr ? `<part-abbreviation>${esc(p.abbr)}</part-abbreviation>` : ''}</score-part>`));
  o.push('</part-list>');
  parts.forEach((part, pi) => {
    const local = new Map(part.staves.map((g, i) => [g, i]));
    const n = part.staves.length;
    o.push(`<part id="P${pi + 1}">`);
    score.measures.forEach((m, mi) => {
      o.push(`<measure number="${mi + 1}"${m.implicit ? ' implicit="yes"' : ''}>`);
      const vo = m.volta;
      if (m.repeatStart || (vo && vo.start)) o.push(`<barline location="left">${m.repeatStart ? '<bar-style>heavy-light</bar-style>' : ''}${vo && vo.start ? `<ending number="${vo.number}" type="start">${vo.number.replace(/,/g, ', ')}.</ending>` : ''}${m.repeatStart ? '<repeat direction="forward"/>' : ''}</barline>`);
      const a = m.attrs || {};
      const first = mi === 0;
      const myClefs = (a.clefs || []).filter((c) => local.has(c.staff)).map((c) => ({ ...c, staff: local.get(c.staff) }));
      if (first || a.fifths != null || a.time || myClefs.length) {
        o.push('<attributes>');
        if (first) o.push(`<divisions>${DIV}</divisions>`);
        const f = a.fifths ?? (first ? 0 : null);
        if (f != null) o.push(`<key><fifths>${f}</fifths></key>`);
        const tm = a.time || (first ? { beats: 4, beatType: 4 } : null);
        if (tm) o.push(`<time${tm.symbol ? ` symbol="${tm.symbol}"` : ''}${tm.hidden ? ' print-object="no"' : ''}><beats>${tm.beats}</beats><beat-type>${tm.beatType}</beat-type></time>`);
        if (first && n > 1) o.push(`<staves>${n}</staves>`);
        const clefs = first ? part.staves.map((g, i) => ({ staff: i, ...score.staves[g].clef })) : [];
        for (const c of myClefs) {
          const k = clefs.findIndex((x) => x.staff === c.staff);
          if (k >= 0) clefs[k] = c; else clefs.push(c);
        }
        clefs.sort((x, y) => x.staff - y.staff).forEach((c) => o.push(clefXml(c, c.staff)));
        o.push('</attributes>');
      }
      const bpm = m.tempo || (first ? score.tempo : 0);
      if (bpm && pi === 0) {
        o.push(`<direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>${Math.round(bpm)}</per-minute></metronome></direction-type><staff>1</staff><sound tempo="${Math.round(bpm)}"/></direction>`);
      }
      const firstStaff = part.staves[0];
      const dirAt = (staffG, t, body, extra = '', place = 'above') => {
        if (!local.has(staffG)) return;
        o.push(`<direction placement="${place}"><direction-type>${body}</direction-type>${t > 0 ? `<offset>${Math.round(t)}</offset>` : ''}${n > 1 ? `<staff>${local.get(staffG) + 1}</staff>` : ''}${extra}</direction>`);
      };
      if (pi === 0) for (const nv of m.navs || []) {
        if (nv.nav === 'segno') dirAt(firstStaff, 0, '<segno/>', '<sound segno="s1"/>');
        else if (nv.nav === 'coda') dirAt(firstStaff, 0, '<coda/>', '<sound coda="c1"/>');
      }
      // words, dynamics and hairpins stand right before the note they belong to
      const dirs = [...(m.words || []).map((w) => ({ ...w, body: `<words font-style="italic">${esc(w.text)}</words>`, place: 'above' })), ...(m.dyns || []).map((d) => ({ ...d, body: `<dynamics><${d.dyn}/></dynamics>`, place: 'below' })), ...(m.wedges || []).map((w) => ({ ...w, body: `<wedge type="${w.type}"/>`, place: 'below' }))].filter((d) => local.has(d.staff)).sort((a, b) => a.t - b.t || (b.type === 'stop') - (a.type === 'stop'));
      const flush = (st, from, to) => { for (const d of dirs) if (!d.done && local.get(d.staff) === st && d.t < to) { d.done = true; dirAt(d.staff, Math.max(0, d.t - from), d.body, '', d.place); } };
      const voices = m.voices.filter((v) => local.has(v.staff)).map((v) => ({ ...v, staff: local.get(v.staff) }));
      for (let s = 0; s < n; s++) {
        if (!voices.some((v) => v.staff === s && v.events.length)) {
          voices.push({ staff: s, events: [{ rest: true, measureRest: true, ticks: m.length }] });
        }
      }
      const vs = voices.filter((v) => v.events.length).sort((x, y) => x.staff - y.staff);
      const vcount = {};
      let pos = 0;
      vs.forEach((v, vi) => {
        if (vi > 0 && pos > 0) o.push(`<backup><duration>${pos}</duration></backup>`);
        pos = 0;
        vcount[v.staff] = (vcount[v.staff] || 0) + 1;
        const num = v.staff * 4 + vcount[v.staff];
        for (const e of v.events) { if (vcount[v.staff] === 1) flush(v.staff, pos, pos + Math.max(1, e.ticks) - 0.5); o.push(noteXml(e, num, v.staff)); pos += e.ticks; }
        if (vcount[v.staff] === 1) flush(v.staff, pos, Infinity);
      });
      if (pi === 0) for (const nv of m.navs || []) {
        if (nv.nav === 'segno' || nv.nav === 'coda') continue;
        const snd = { fine: ' fine="yes"', dc: ' dacapo="yes"', dcfine: ' dacapo="yes"', dccoda: ' dacapo="yes"', ds: ' dalsegno="s1"', dsfine: ' dalsegno="s1"', dscoda: ' dalsegno="s1"', tocoda: ' tocoda="c1"' }[nv.nav] || '';
        o.push(`<direction placement="above"><direction-type><words font-weight="bold" font-style="italic">${esc(nv.words)}</words></direction-type>${n > 1 ? '<staff>1</staff>' : ''}<sound${snd}/></direction>`);
      }
      if (vo && vo.stop) o.push(`<barline location="right">${m.repeatEnd ? '<bar-style>light-heavy</bar-style>' : ''}<ending number="${vo.number}" type="${m.repeatEnd ? 'stop' : 'discontinue'}"/>${m.repeatEnd ? '<repeat direction="backward"/>' : ''}</barline>`);
      else if (m.repeatEnd) o.push('<barline location="right"><bar-style>light-heavy</bar-style><repeat direction="backward"/></barline>');
      else if (m.barEnd) o.push(`<barline location="right"><bar-style>${m.barEnd}</bar-style></barline>`);
      o.push('</measure>');
    });
    o.push('</part>');
  });
  o.push('</score-partwise>');
  return o.join('\n');
}

// ---------------- compact text notation ----------------
// Tokens: C4q  F#4e.  Bb3h  r:q -> "rq"  chords C4+E4+G4h  tie: C4h~  triplet: C4e3
// Measures separated by |, voices in one measure by &
const DEN = { w: 1, h: 2, q: 4, e: 8, s: 16, t: 32, x: 64 };
const ACC = { '#': 1, '##': 2, b: -1, bb: -2 };
const TOKEN = /^(r|[A-G](?:##|#|bb|b)?\d(?:\+[A-G](?:##|#|bb|b)?\d)*)([whqestx])(\.{0,2})(3?)(~?)$/;

function parseToken(tok) {
  const m = TOKEN.exec(tok);
  if (!m) throw new Error('Unbekanntes Notensymbol: ' + tok);
  const den = DEN[m[2]];
  const dots = m[3].length;
  const tuplet = m[4] ? { actual: 3, normal: 2 } : null;
  const ev = { ticks: ticksOf(den, dots, tuplet), type: TYPE_BY_DEN[den], dots, tuplet };
  if (m[1] === 'r') return { ...ev, rest: true };
  ev.pitches = m[1].split('+').map((p) => {
    const x = /^([A-G])(##|#|bb|b)?(\d)$/.exec(p);
    return { step: x[1], alter: ACC[x[2]] || 0, octave: +x[3], tieStart: !!m[5] };
  });
  return ev;
}

export function fromSimple(def) {
  const [beats, beatType] = (def.time || '4/4').split('/').map(Number);
  const mlen = (beats * DIV * 4) / beatType;
  const staves = def.staves.map((s) => ({ clef: CLEFS[s.clef || 'G'] }));
  const per = def.staves.map((s) => s.music.trim().split('|').map((x) => x.trim()));
  const nm = Math.max(...per.map((x) => x.length));
  const measures = [];
  const pendingTies = new Map();
  for (let i = 0; i < nm; i++) {
    const voices = [];
    per.forEach((ms, si) => {
      const txt = ms[i];
      if (!txt) return;
      txt.split('&').forEach((vt, vi) => {
        const events = vt.trim().split(/\s+/).filter(Boolean).map(parseToken);
        const key = si + ':' + vi;
        for (const ev of events) {
          const pend = pendingTies.get(key) || new Set();
          if (ev.pitches) {
            for (const p of ev.pitches) if (pend.has(p.step + p.alter + p.octave)) p.tieStop = true;
            pendingTies.set(key, new Set(ev.pitches.filter((p) => p.tieStart).map((p) => p.step + p.alter + p.octave)));
          } else pendingTies.set(key, new Set());
        }
        voices.push({ staff: si, events });
      });
    });
    let length = mlen;
    let implicit = false;
    if (i === 0 && def.pickup) {
      length = Math.max(...voices.map((v) => v.events.reduce((a, e) => a + e.ticks, 0)));
      implicit = true;
    }
    measures.push({
      voices, length, implicit,
      attrs: i === 0 ? { fifths: def.key || 0, time: { beats, beatType, hidden: def.hideTime } } : {},
    });
  }
  if (measures.length) measures[measures.length - 1].barEnd = 'light-heavy';
  return { title: def.title, composer: def.composer, tempo: def.tempo ?? 100, staves, measures, parts: def.parts || null };
}

export function simpleToMusicXML(def) { return toMusicXML(fromSimple(def)); }

// ---------------- scale / arpeggio generator ----------------
const MAJOR_TONICS = ['Cb', 'Gb', 'Db', 'Ab', 'Eb', 'Bb', 'F', 'C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#'];
const MINOR_TONICS = ['Ab', 'Eb', 'Bb', 'F', 'C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#', 'G#', 'D#', 'A#'];
const LETTERS = 'CDEFGAB';
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

function keyAlter(letter, fifths) {
  if (fifths > 0 && 'FCGDAEB'.indexOf(letter) < fifths) return 1;
  if (fifths < 0 && 'BEADGCF'.indexOf(letter) < -fifths) return -1;
  return 0;
}

export const SCALE_KEYS = [];
for (let f = -6; f <= 7; f++) {
  SCALE_KEYS.push({ fifths: f, major: MAJOR_TONICS[f + 7], minor: MINOR_TONICS[f + 7] });
}

const accStr = (a) => ({ 1: '#', 2: '##', '-1': 'b', '-2': 'bb' }[a] || '');
const tok = (p, d) => p.step + accStr(p.alter) + p.octave + d;
const midiOf = (p) => (p.octave + 1) * 12 + PC[p.step] + p.alter;

export function scaleExercise({ fifths = 0, mode = 'major', octaves = 2, kind = 'scale', tempo = 80 }) {
  const tonic = mode === 'major' ? MAJOR_TONICS[fifths + 7] : MINOR_TONICS[fifths + 7];
  const tl = tonic[0];
  const talter = tonic.length > 1 ? (tonic[1] === '#' ? 1 : -1) : 0;
  const tpc = (PC[tl] + talter + 12) % 12;
  let oct = tpc >= 7 ? 3 : 4;
  const li = LETTERS.indexOf(tl);
  const up = [];
  if (kind === 'chromatic') {
    let m = (oct + 1) * 12 + tpc;
    const sharpN = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    for (let i = 0; i <= 12 * octaves; i++, m++) {
      const nm = sharpN[m % 12];
      up.push({ step: nm[0], alter: nm.length > 1 ? 1 : 0, octave: Math.floor(m / 12) - 1 });
    }
  } else {
    for (let i = 0; i <= 7 * octaves; i++) {
      const L = LETTERS[(li + i) % 7];
      const o = oct + Math.floor((li + i) / 7);
      let alter = keyAlter(L, mode === 'major' ? fifths : fifths);
      const deg = i % 7;
      if (mode === 'harmonic' && deg === 6) alter += 1;
      up.push({ step: L, alter, octave: o });
    }
  }
  let seq = up;
  if (kind === 'arpeggio') seq = up.filter((_, i) => [0, 2, 4].includes(i % 7));
  const down = [...seq].reverse().slice(1);
  if (kind === 'chromatic') {
    const flatN = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
    for (let i = 0; i < down.length; i++) {
      const m = midiOf(down[i]);
      const nm = flatN[m % 12];
      down[i] = { step: nm[0], alter: nm.length > 1 ? -1 : 0, octave: Math.floor(m / 12) - 1 };
    }
  }
  const all = [...seq, ...down];
  const last = all.pop();
  const build = (shift) => {
    const tks = all.map((p) => tok({ ...p, octave: p.octave + shift }, 'q'));
    const pos = tks.length % 4;
    const lastP = { ...last, octave: last.octave + shift };
    if (pos === 3) tks.push(tok(lastP, 'q'));
    else { tks.push(tok(lastP, 'h')); for (let i = pos + 2; i < 4; i++) tks.push('rq'); }
    const ms = [];
    let cur = [], beats = 0;
    for (const t of tks) {
      cur.push(t);
      beats += t.endsWith('h') ? 2 : 1;
      if (beats >= 4) { ms.push(cur.join(' ')); cur = []; beats = 0; }
    }
    if (cur.length) ms.push(cur.join(' '));
    return ms.join(' | ');
  };
  const kindName = { scale: 'Tonleiter', arpeggio: 'Arpeggio', chromatic: 'Chromatische Tonleiter' }[kind];
  const modeName = { major: 'Dur', minor: 'Moll (natürlich)', harmonic: 'Moll (harmonisch)' }[mode];
  const deTonic = (t) => t.replace('#', '♯').replace('b', '♭');
  return {
    title: kind === 'chromatic' ? `${kindName} ab ${deTonic(tonic)}` : `${deTonic(tonic)} ${modeName} – ${kindName}`,
    composer: `${octaves} Oktave${octaves > 1 ? 'n' : ''}, beide Hände`,
    tempo,
    key: kind === 'chromatic' ? 0 : fifths,
    time: '4/4',
    staves: [{ clef: 'G', music: build(0) }, { clef: 'F', music: build(-1) }],
  };
}

// A tenor part in a plain treble clef (files of other programs): it is sung an octave lower, so it gets the clef with
// the small 8 below. Notes that are stored as high as they look go down an octave. Returns the same text if nothing is to do.
export function tenorClef(xml, own = false) {
  if (typeof xml !== 'string' || !/<part-name[^>]*>[^<]*tenor/i.test(xml) || (!own && /<software>[^<]*Cantoro/i.test(xml))) return xml;
  const doc = new DOMParser().parseFromString(xml, 'application/xml'); let done = false;
  for (const sp of doc.querySelectorAll('score-part')) {
    const name = (sp.querySelector('part-name') || {}).textContent || '';
    if (!/tenor/i.test(name) || /sax|horn|posaun|tromb|gitarre|banjo|blockfl|recorder|bass/i.test(name)) continue;
    const part = [...doc.querySelectorAll('part')].find((p) => p.getAttribute('id') === sp.getAttribute('id')); if (!part || part.querySelector('transpose')) continue;
    const clefs = [...part.querySelectorAll('clef')], t = (c, k) => ((c.querySelector(k) || {}).textContent || '').trim();
    if (!clefs.length || part.querySelector('staves') && +part.querySelector('staves').textContent > 1 || clefs.some((c) => t(c, 'sign') !== 'G' || +t(c, 'clef-octave-change'))) continue;
    const oct = [...part.querySelectorAll('pitch')].map((p) => p.querySelector('octave')), st = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
    const M = oct.map((o) => (+o.textContent + 1) * 12 + st[t(o.parentNode, 'step')]).sort((a, b) => a - b); if (!M.length) continue;
    if (M[M.length >> 1] >= 65) oct.forEach((o) => { o.textContent = +o.textContent - 1; });
    clefs.forEach((c) => { const q = c.querySelector('clef-octave-change') || doc.createElement('clef-octave-change'); q.textContent = '-1'; if (!q.parentNode) c.append(q); }); done = true;
  }
  return done ? new XMLSerializer().serializeToString(doc) : xml;
}
