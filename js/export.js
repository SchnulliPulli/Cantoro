// Cantoro editor export: MusicXML, MXL, capella (.capx), MIDI, PDF / print, SVG, PNG, ABC, project file.
import { VKEY, DIV, DUR, evLen, layout, spell, toMusicXML as xmlOf, rootSpell, KINDS, chordLabel, playOrder, scoreInView, hasTrans, programOf } from './editor.js';
import { drumPitch } from './drums.js';
// files carry written pitch plus <transpose>; MIDI, capella and ABC sound at concert pitch
const toMusicXML = (sc, o) => xmlOf(hasTrans(sc) ? scoreInView(sc, true) : sc, o);
const concert = (sc) => (hasTrans(sc) ? scoreInView(sc, false) : sc);
import { isApple } from './installieren.js';
import { loadOSMD } from './score.js';
import { PAGE_FORMATS, layoutOf, partLayoutOf, layOut, preLay, tailOf } from './pagelay.js';
import { readIn } from './osmdfast.js';
import { patchDrawer, linesOf } from './nachzeichnen.js';
import { FOOT, footNotes, isRead, lowLines, lowRoom, lowSvg } from './fusszeile.js';
export { PAGE_FORMATS, layoutOf, partLayoutOf };
import { projectObj, readProjectObj } from './schema.js';
import { markPng, markSvg, pdfText, FULL } from './herkunft.js';

// ---------- store-only ZIP writer ----------
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
export function crc32(u8) { let c = 0xffffffff; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
export function zip(files) {
  const enc = new TextEncoder();
  const parts = [], central = [];
  let off = 0;
  const now = new Date();
  const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
  const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  for (const f of files) {
    const name = enc.encode(f.name);
    const data = typeof f.data === 'string' ? enc.encode(f.data) : f.data, size = data.size ?? data.length;
    const crc = f.crc ?? crc32(data); // a Blob comes with its checksum
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
    h.setUint16(10, dosTime, true); h.setUint16(12, dosDate, true); h.setUint32(14, crc, true);
    h.setUint32(18, size, true); h.setUint32(22, size, true); h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
    parts.push(new Uint8Array(h.buffer), name, data);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
    c.setUint16(12, dosTime, true); c.setUint16(14, dosDate, true); c.setUint32(16, crc, true);
    c.setUint32(20, size, true); c.setUint32(24, size, true); c.setUint16(28, name.length, true);
    c.setUint32(42, off, true);
    central.push(new Uint8Array(c.buffer), name);
    off += 30 + name.length + size;
  }
  const cSize = central.reduce((a, b) => a + b.length, 0);
  const e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true);
  e.setUint32(12, cSize, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...central, new Uint8Array(e.buffer)], { type: 'application/zip' });
}

export function mxl(sc) {
  return zip([
    { name: 'mimetype', data: 'application/vnd.recordare.musicxml' },
    { name: 'META-INF/container.xml', data: '<?xml version="1.0" encoding="UTF-8"?>\n<container><rootfiles><rootfile full-path="score.musicxml" media-type="application/vnd.recordare.musicxml+xml"/></rootfiles></container>' },
    { name: 'score.musicxml', data: toMusicXML(sc) },
  ]);
}

// ---------- capella (CapXML 2.0 in a .capx zip) ----------
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CAP_CLEF = { G: 'treble', G8: 'G2-', F: 'bass', C3: 'alto' };
const BASE = { w: '1/1', h: '1/2', q: '1/4', e: '1/8', s: '1/16', t: '1/32', x: '1/64' };
// formats without percussion get the drums as they stand on the staff
const noDrums = (sc) => { if (!sc.parts.some((p) => p.staves.some((s) => s.clef === 'perc'))) return sc; const c = JSON.parse(JSON.stringify(sc)); c.parts.forEach((p) => p.staves.forEach((s) => { if (s.clef === 'perc') VKEY.forEach((k) => (s[k] || []).forEach((e) => (e.n || []).forEach((n) => { n.m = drumPitch(n.m); }))); })); return c; };
export function capx(sc) {
  sc = noDrums(concert(sc));
  const LY = layout(sc);
  const { staves, nMeas } = LY;
  const pieces = LY.pieces.map((ps) => ps.filter((q) => q.len > 0));
  const descs = staves.map(({ pi, si }) => {
    const p = sc.parts[pi];
    return p.staves.length > 1 ? `${p.name} ${si + 1}` : p.name;
  });
  const o = [];
  o.push('<?xml version="1.0" encoding="UTF-8"?>');
  o.push('<score xmlns="http://www.capella.de/CapXML/2.0" version="2.0">');
  o.push(`<info><title>${esc(sc.title)}</title><author>${esc(sc.composer)}</author><comment>${FULL}</comment></info>`);
  o.push('<layout><pages width="21.0" height="29.7" leftMargin="2.0" rightMargin="1.5" topMargin="1.5" bottomMargin="1.5" staffDistance="0.75"/>');
  o.push('<staves>');
  staves.forEach(({ s, pi }, gi) => {
    const p = sc.parts[pi];
    o.push(`<staffLayout description="${esc(descs[gi])}"><notation defaultClef="${CAP_CLEF[s.clef] || 'treble'}"/><distances top="${gi ? 3 : 4}" bottom="3"/><instrument name="${esc(p.name)}" abbrev="${esc(p.name.slice(0, 3))}."/><sound instr="${/gesang|sopran|alt|tenor|bass|stimme|chor/i.test(p.name) ? 52 : 0}" volume="100"/></staffLayout>`);
  });
  o.push('</staves><brackets>');
  let k = 0;
  sc.parts.forEach((p) => { if (p.staves.length > 1) o.push(`<bracket from="${k}" to="${k + p.staves.length - 1}" curly="true"/>`); k += p.staves.length; });
  o.push('</brackets></layout>');
  o.push('<gallery/><systems>');
  const PER = 4;
  for (let m0 = 0; m0 < nMeas; m0 += PER) {
    o.push(`<system${m0 === 0 ? ` tempo="${sc.tempo}"` : ''}><staves>`);
    staves.forEach(({ s }, gi) => {
      o.push(`<staff layout="${esc(descs[gi])}" defaultTime="${sc.beats}/${sc.beatType}"><voices><voice><noteObjects>`);
      o.push(`<clefSign clef="${CAP_CLEF[s.clef] || 'treble'}"/><keySign fifths="${sc.fifths}"/>`);
      if (m0 === 0) o.push(`<timeSign time="${sc.beats}/${sc.beatType}"/>`);
      for (let m = m0; m < Math.min(nMeas, m0 + PER); m++) {
        const measLen = LY.mLen[m];
        const t0 = LY.mStart[m], t1 = t0 + measLen;
        const ps = pieces[gi].filter((q) => q.t >= t0 && q.t < t1);
        let filled = 0;
        let tup = 0;
        ps.forEach((q) => {
          const e = q.e;
          const dur = `<duration base="${BASE[q.d] || '1/4'}"${q.dots ? ` dots="${q.dots}"` : ''}>${e.tup ? `<tuplet count="${e.tup === true ? 3 : e.tup}"/>` : ''}</duration>`;
          if (e.tup) tup++;
          if (e.rest) o.push(`<rest>${dur}</rest>`);
          else {
            const next = s.ev[q.ei + 1];
            const heads = e.n.map((n) => {
              const sp = spell(n.m, LY.mKey[m], n.p || 0);
              const tieStart = !q.last || (e.tie && next && !next.rest && next.n.some((x) => x.m === n.m));
              return `<head pitch="${sp.step}${sp.oct + 1}">${sp.alter ? `<alter step="${sp.alter}"/>` : ''}${tieStart ? '<tie begin="true"/>' : ''}</head>`;
            }).join('');
            const arts = (q.first && e.art) ? e.art.filter((a) => a !== 'fermata').map((a) => `<articulation type="${a === 'accent' ? 'normalAccent' : a}"/>`).join('') : '';
            let lyr = '';
            if (q.first && e.lyr) { const hy = /-$/.test(e.lyr); lyr = `<lyric><verse i="0"${hy ? ' hyphen="true"' : ''}>${esc(e.lyr.replace(/-$/, ''))}</verse></lyric>`; }
            o.push(`<chord>${dur}${arts ? `<articulation>${arts}</articulation>` : ''}${lyr}<heads>${heads}</heads></chord>`);
          }
          filled = q.t + q.len - t0;
        });
        if (filled < measLen) {
          // pad with rests (whole-measure rest when empty)
          if (!ps.length) o.push('<rest><duration base="1"/></rest>');
          else {
            let left = measLen - filled;
            for (const [len, b, dots] of [[192, '1/1', 0], [144, '1/2', 1], [96, '1/2', 0], [72, '1/4', 1], [48, '1/4', 0], [36, '1/8', 1], [24, '1/8', 0], [12, '1/16', 0], [6, '1/32', 0], [3, '1/64', 0]]) {
              while (left >= len) { o.push(`<rest><duration base="${b}"${dots ? ` dots="${dots}"` : ''}/></rest>`); left -= len; }
            }
          }
        }
        void tup;
        o.push(`<barline type="${m === nMeas - 1 ? 'end' : 'single'}"/>`);
      }
      o.push('</noteObjects></voice></voices></staff>');
    });
    o.push('</staves></system>');
  }
  o.push('</systems></score>');
  return zip([{ name: 'score.xml', data: o.join('\n') }]);
}

// ---------- MIDI (SMF type 1, one track per staff) ----------
const GM = (name) => /gesang|sopran|alt\b|tenor|bass\b|stimme|chor|voice/i.test(name) ? 52 : 0;
export function midi(sc, { chords = false, chordTones = null } = {}) {
  sc = concert(sc);
  const PPQ = DIV;
  const vlq = (n) => { const b = [n & 0x7f]; while ((n >>= 7)) b.unshift((n & 0x7f) | 0x80); return b; };
  const str = (s) => [...new TextEncoder().encode(s)];
  const track = (events) => {
    events.sort((a, b) => a.t - b.t || a.o - b.o);
    const out = [];
    let last = 0;
    for (const e of events) { out.push(...vlq(e.t - last), ...e.b); last = e.t; }
    out.push(0, 0xff, 0x2f, 0);
    return [0x4d, 0x54, 0x72, 0x6b, (out.length >>> 24) & 255, (out.length >>> 16) & 255, (out.length >>> 8) & 255, out.length & 255, ...out];
  };
  const tracks = [];
  const usPerQ = Math.round(60000000 / sc.tempo);
  const conductor = [
    { t: 0, o: 0, b: [0xff, 0x03, ...vlq(str(sc.title || 'Cantoro').length), ...str(sc.title || 'Cantoro')] },
    { t: 0, o: 0, b: [0xff, 0x01, ...vlq(FULL.length), ...str(FULL)] }, // made with
    { t: 0, o: 0, b: [0xff, 0x51, 3, (usPerQ >> 16) & 255, (usPerQ >> 8) & 255, usPerQ & 255] },
    { t: 0, o: 0, b: [0xff, 0x58, 4, sc.beats, Math.log2(sc.beatType), 24, 8] },
    { t: 0, o: 0, b: [0xff, 0x59, 2, (sc.fifths + 256) & 255, sc.mode === 'minor' ? 1 : 0] },
  ];
  tracks.push(track(conductor));
  // unfolded timeline: repeats / D.C. / D.S. are written out, tempo changes as meta events
  const LY = layout(sc);
  const M = sc.meas || {};
  const order = playOrder(sc, LY.nMeas);
  const segs = [];
  let tick = 0;
  order.forEach((m) => { segs.push({ m, from: LY.mStart[m], to: LY.mStart[m] + LY.mLen[m], at: tick }); tick += LY.mLen[m]; });
  segs.forEach((g, i) => {
    const a = M[g.m] || {};
    if (a.tempo && (i === 0 || segs[i - 1].m !== g.m)) { const us = Math.round(60000000 / a.tempo); conductor.push({ t: g.at, o: 0, b: [0xff, 0x51, 3, (us >> 16) & 255, (us >> 8) & 255, us & 255] }); }
    if (a.time && g.m > 0) conductor.push({ t: g.at, o: 0, b: [0xff, 0x58, 4, a.time[0], Math.log2(a.time[1]), 24, 8] });
  });
  tracks[0] = track(conductor);
  const unfold = (t) => segs.filter((g) => t >= g.from && t < g.to).map((g) => g.at + t - g.from);
  let ch = 0;
  const VEL = { ppp: 25, pp: 35, p: 50, mp: 64, mf: 78, f: 96, ff: 112, fff: 124 };
  sc.parts.forEach((p) => p.staves.forEach((s, si) => {
    const perc = s.clef === 'perc'; // drums: always channel 10
    const c = perc ? 9 : ch++ % 16 === 9 ? ch++ % 16 : (ch - 1) % 16;
    const nm = p.staves.length > 1 ? `${p.name} ${si + 1}` : p.name;
    const evs = [{ t: 0, o: 0, b: [0xff, 0x03, ...vlq(str(nm).length), ...str(nm)] }, { t: 0, o: 0, b: [0xc0 | c, perc ? 0 : programOf(s.snd) ?? GM(p.name)] }];
    [s.ev, s.v2 || [], s.v3 || [], s.v4 || []].forEach((list) => {
      let t = 0, vel = 78, lastCh = null;
      list.forEach((e, i) => {
        const L = evLen(e);
        if (e.dyn) vel = VEL[e.dyn] || vel;
        if (e.ch) lastCh = e.ch;
        if (!e.rest && !e.gr && e.sl) {
          // rhythm slashes sound as the chord symbol in force
          if (chordTones && lastCh) unfold(t).forEach((tt) => chordTones(lastCh).forEach((m) => { evs.push({ t: tt, o: 1, b: [0x90 | c, m, Math.round(vel * 0.8)] }); evs.push({ t: tt + Math.max(6, Math.round(L * 0.9)), o: 0, b: [0x80 | c, m, 0] }); }));
        } else if (!e.rest && !e.gr) {
          const prev = list[i - 1];
          e.n.forEach((n) => {
            if (prev && prev.tie && !prev.rest && prev.n.some((x) => x.m === n.m)) return;
            let len = L, j = i;
            while (list[j] && list[j].tie && list[j + 1] && !list[j + 1].rest && list[j + 1].n.some((x) => x.m === n.m)) { len += evLen(list[j + 1]); j++; }
            const art = e.art || [];
            const f = art.includes('staccatissimo') ? 0.3 : art.includes('staccato') ? (art.includes('tenuto') ? 0.78 : 0.5) : art.includes('tenuto') ? 1 : art.includes('strong-accent') ? 0.75 : 0.96;
            const v = Math.min(127, vel + (art.includes('accent') ? 18 : 0) + (art.includes('strong-accent') ? 26 : 0) + (art.includes('tenuto') && !art.includes('accent') && !art.includes('strong-accent') ? 6 : 0));
            unfold(t).forEach((tt) => {
              evs.push({ t: tt, o: 1, b: [0x90 | c, n.m, v] });
              evs.push({ t: tt + Math.max(6, Math.round(len * f)), o: 0, b: [0x80 | c, n.m, 0] });
            });
          });
        }
        if (chords && e.ch && chordTones && list === s.ev) {
          const cc = 15;
          let len = L, j = i + 1;
          while (list[j] && !list[j].ch) { len += evLen(list[j]); j++; }
          unfold(t).forEach((tt) => chordTones(e.ch).forEach((m) => { evs.push({ t: tt, o: 1, b: [0x90 | cc, m, 52] }); evs.push({ t: tt + Math.round(len * 0.96), o: 0, b: [0x80 | cc, m, 0] }); }));
        }
        t += L;
      });
    });
    tracks.push(track(evs));
  }));
  const head = [0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 1, 0, tracks.length, (PPQ >> 8) & 255, PPQ & 255];
  return new Blob([new Uint8Array([...head, ...tracks.flat()])], { type: 'audio/midi' });
}

// ---------- ABC notation ----------
export function abc(sc, naming = 'en') {
  sc = noDrums(concert(sc));
  const L = 12; // unit = 1/16
  const keyN = ['Cb', 'Gb', 'Db', 'Ab', 'Eb', 'Bb', 'F', 'C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#'][sc.fifths + 7];
  const minN = ['Ab', 'Eb', 'Bb', 'F', 'C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#', 'G#', 'D#', 'A#'][sc.fifths + 7];
  const o = [`%abc-2.1`, `I:abc-creator ${FULL}`, 'X:1', `T:${sc.title || 'Cantoro'}`];
  if (sc.composer) o.push(`C:${sc.composer}`);
  o.push(`M:${sc.beats}/${sc.beatType}`, 'L:1/16', `Q:1/4=${sc.tempo}`, `K:${sc.mode === 'minor' ? minN + 'm' : keyN}`);
  const LY = layout(sc);
  const { staves, nMeas } = LY;
  const pieces = LY.pieces.map((ps) => ps.filter((q) => q.len > 0));
  const ka = {};
  const pitch = (m, p) => {
    const sp = spell(m, sc.fifths, p || 0);
    let acc = '';
    const kAlt = { C: 0, D: 0, E: 0, F: 0, G: 0, A: 0, B: 0 };
    ['F', 'C', 'G', 'D', 'A', 'E', 'B'].forEach((s, i) => { if (sc.fifths > i) kAlt[s] = 1; });
    ['B', 'E', 'A', 'D', 'G', 'C', 'F'].forEach((s, i) => { if (-sc.fifths > i) kAlt[s] = -1; });
    if (sp.alter !== kAlt[sp.step]) acc = sp.alter === 1 ? '^' : sp.alter === -1 ? '_' : sp.alter === 2 ? '^^' : sp.alter === -2 ? '__' : '=';
    let s = sp.step;
    let oc = sp.oct;
    if (oc >= 5) { s = s.toLowerCase(); s += "'".repeat(oc - 5); } else s += ','.repeat(Math.max(0, 4 - oc));
    void ka;
    return acc + s;
  };
  staves.forEach(({ s, pi, si }, gi) => {
    const p = sc.parts[pi];
    const clef = { G: 'treble', G8: 'treble-8', F: 'bass', C3: 'alto' }[s.clef];
    o.push(`V:${gi + 1} clef=${clef} name="${p.staves.length > 1 ? p.name + ' ' + (si + 1) : p.name}"`);
    const bars = [];
    for (let m = 0; m < nMeas; m++) {
      const measLen = LY.mLen[m], m0 = LY.mStart[m];
      const ps = pieces[gi].filter((q) => q.t >= m0 && q.t < m0 + measLen);
      let filled = 0;
      const tok = [];
      ps.forEach((q) => {
        const e = q.e;
        const len = Math.round(q.len / L * 100) / 100;
        const lenStr = len === 1 ? '' : Number.isInteger(len) ? String(len) : `${Math.round(q.len / 3)}/4`;
        let t = '';
        if (q.first && e.ch && KINDS[e.ch.k]) t += `"${chordLabel(e.ch, sc.fifths, naming === 'de' ? 'de' : 'en')}"`;
        if (q.first && e.art) { if (e.art.includes('staccato')) t += '.'; if (e.art.includes('accent')) t += '!>!'; if (e.art.includes('fermata')) t += 'H'; }
        if (e.rest) t += 'z' + lenStr;
        else {
          const ps2 = e.n.map((n) => pitch(n.m, n.p));
          t += (ps2.length > 1 ? `[${ps2.join('')}]` : ps2[0]) + lenStr;
          const next = s.ev[q.ei + 1];
          if (!q.last || (e.tie && next && !next.rest)) t += '-';
        }
        tok.push(t);
        filled = q.t + q.len - m0;
      });
      if (filled < measLen) tok.push('z' + ((measLen - filled) / L === 1 ? '' : Math.round((measLen - filled) / L)));
      bars.push(tok.join(' '));
    }
    for (let i = 0; i < bars.length; i += 4) o.push(bars.slice(i, i + 4).join(' | ') + (i + 4 >= bars.length ? ' |]' : ' |'));
    // lyrics of this voice
    const ly = s.ev.filter((e) => !e.rest).map((e) => (e.lyr ? e.lyr.replace(/\s/g, '~') : '*'));
    if (s.ev.some((e) => e.lyr)) o.push('w:' + ly.join(' ').replace(/- /g, '-'));
  });
  return o.join('\n') + '\n';
}

// ---------- engraved pages (PDF / print / SVG / PNG) ----------
// page layout for print / PDF (sc.layout): see pagelay.js
const paperOf = (sc, lay) => { let [, W, H] = PAGE_FORMATS[lay.format]; if (lay.format === 'Original' && sc.page) { if (sc.page[0] > sc.page[1]) W = 841.89; H = (W * sc.page[1]) / sc.page[0]; } return [W, H]; };
async function pages(sc, { format = null, zoom = null, multiRest = null, marks = null, credits = true, only = null, paper = null, lay: more = null, geo = false } = {}) {
  const lay = { ...layoutOf(sc), ...more }; if (format && format !== 'Endless') lay.format = format;
  const endless = format === 'Endless', orig = !endless && lay.format === 'Original', [W, H] = paper || paperOf(sc, lay);
  const lib = await loadOSMD();
  const host = document.createElement('div');
  host.style.cssText = `position:fixed;left:-10000px;top:0;width:${endless ? 794 : Math.round((794 * W) / 595.28)}px;background:#fff`;
  document.body.appendChild(host);
  try {
    const title = credits && lay.title;
    let t0 = performance.now(); const rest = async () => { if (performance.now() - t0 > 40) { await new Promise((r) => setTimeout(r)); t0 = performance.now(); } }; // taps in between are answered
    const osmd = new lib.OpenSheetMusicDisplay(host, { percussionOneLineCutoff: 0, autoResize: false, backend: 'svg', drawTitle: title, drawSubtitle: title, drawComposer: title, drawLyricist: title, drawPartNames: true, autoBeam: false, pageFormat: endless ? 'Endless' : 'A4_P', drawCredits: title, pageBackgroundColor: '#ffffff', autoGenerateMultipleRestMeasuresFromRestMeasures: multiRest != null ? multiRest : lay.multiRest });
    await readIn(osmd, marks ? toMusicXML(sc, { view: true, marks }) : xmlOf(sc, { view: true })); // as shown: written or concert view
    const copy = title && !endless ? String(lay.copy ?? sc.copyright ?? '').replace(/\s+/g, ' ').trim() : '', sign = isRead(sc) && FOOT.mark, notes = endless ? [] : footNotes(sc, layout(sc)); if (!endless) osmd.EngravingRules.RenderCopyright = false; // stands in the foot line
    if (!endless) osmd.setCustomPageFormat(Math.round((1000 * W) / H), 1000);
    osmd.zoom = zoom != null ? zoom : lay.zoom;
    // a scan keeps the lines of the sheet, but they are only used when wanted ("wie Original")
    osmd.partStarts = Object.keys(sc.meas || {}).filter((m) => sc.meas[m].head).map(Number);
    const how = { page: endless ? null : {}, own: orig || !sc.flow, keep: orig && !lay.mpl && !lay.lps && !lay.bpp && osmd.Sheet.SourceMeasures.some((m) => m.printNewSystemXml || m.printNewPageXml) }; let res; if (patchDrawer(lib), osmd.Sheet.SourceMeasures.length * osmd.Sheet.Staves.length > 60) await preLay(osmd, lay, how);
    // copyright, footnotes: they need room below the notes. Which page a footnote belongs to is known only once the bars have their places
    const pageOf = () => { const at = new Map(); osmd.GraphicSheet.MusicPages.forEach((q, p) => q.MusicSystems.forEach((y) => y.StaffLines.forEach((l) => l.Measures.forEach((g) => g.parentSourceMeasure && at.set(g.parentSourceMeasure.measureListIndex, p))))); return at; }, wide = (794 * W) / 595.28 - 2 * Math.max(lay.mx * 3.78, 20);
    const need = () => { const n = osmd.GraphicSheet.MusicPages.length, at = notes.length ? pageOf() : null; let r = 0; for (let i = 0; i < n; i++) r = Math.max(r, lowRoom(lowLines(lay, { copy, notes: notes.filter((f) => at.get(f.m) === i), i, n, width: wide }))); return r; };
    lay.low = endless ? 0 : Math.max(sign ? 9 : 0, lowRoom(lowLines(lay, { copy: lay.copyAt === 'last' ? '' : copy, notes: [], n: 1, width: wide })));
    const lines = linesOf(() => { res = layOut(osmd, lay, how); if (endless) return; for (let k = 0; k < 3; k++) { const r = need(); if (r <= lay.low + 0.1) break; lay.low = r; res = layOut(osmd, lay, how); } }), at = notes.length ? pageOf() : null; for (const x of lines) { x.show(); await rest(); }
    const all = [...host.querySelectorAll('svg')], svgs = []; for (const [i, s] of all.entries()) { await rest();
      const c = s.cloneNode(true), w = s.width.baseVal.value, h = s.height.baseVal.value;
      c.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      c.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
      if (!c.getAttribute('viewBox')) c.setAttribute('viewBox', `0 0 ${w} ${h}`);
      let H1 = h; const vb = c.getAttribute('viewBox').split(/[\s,]+/).map(Number), k = vb[2] / w; let low = '';
      if (!endless) low = lowSvg(lay, { vb, k, mx: lay.mx * 3.78, i, n: all.length, copy, notes: notes.filter((f) => at.get(f.m) === i), sign }); // page number, foot line, notice, footnotes
      else if (sign && i === all.length - 1) { H1 = h + 22; vb[3] += 22 * k; c.setAttribute('viewBox', vb.join(' ')); c.setAttribute('height', H1); low = lowSvg({ my: 6 }, { vb, k, mx: 24, i: 0, n: 1, copy: '', notes: [], sign }); }
      svgs.push({ svg: only != null && only !== i ? '' : new XMLSerializer().serializeToString(c).replace(/<\/svg>\s*$/, low + '</svg>'), w, h: H1 });
    }
    if (sc.verses && title && only == null) { const V = await import('./verses.js'); versePage(V, sc.verses, svgs, host, all, lay, endless); }
    svgs.info = res; if (geo) svgs.geo = places(osmd, svgs); return svgs;
  } finally { host.remove(); }
}
// where the bars and their staves stand: bars[m] = { p: page, x, w, st: { staff: [top line, height] } }, all as a part of the page (0..1)
function places(osmd, svgs) {
  const G = osmd.GraphicSheet, z = osmd.zoom * 10, out = [], P = G.MusicPages, at = new Map(); P.forEach((q, p) => q.MusicSystems.forEach((s) => at.set(s, p)));
  G.MeasureList.forEach((row, m) => {
    for (const gm of row || []) {
      if (!gm || !gm.PositionAndShape || !gm.ParentStaff || !gm.ParentMusicSystem || (gm.ParentStaffLine && gm.ParentStaffLine.hiddenLine)) continue; const p = at.get(gm.ParentMusicSystem); if (p == null) continue;
      const a = gm.PositionAndShape.AbsolutePosition, { w, h } = svgs[p], b = out[m] || (out[m] = { p, x: (a.x * z) / w, w: (gm.PositionAndShape.Size.width * z) / w, st: {} }); b.st[gm.ParentStaff.idInMusicSheet] = [(a.y * z) / h, (4 * z) / h];
    }
  });
  return out;
}
// further verses as text: below the last notes if there is room, otherwise on a page of their own
function versePage(V, text, svgs, host, all, lay, endless) {
  const n = all.length - 1, s = all[n], p = svgs[n], vb = (s.getAttribute('viewBox') || `0 0 ${p.w} ${p.h}`).split(/[\s,]+/).map(Number), k = vb[2] / p.w, fs = 14.5 * k, lh = fs * 1.36, mx = Math.max(lay.mx * 3.78, 46) * k, W = vb[2] - 2 * mx, C = V.columns(text, W / fs); if (!C) return;
  let b = vb[1]; try { const q = s.getBBox(); b = q.y + q.height; } catch (e) { b = vb[1] + vb[3]; }
  const h = C.rows * lh, foot = vb[1] + vb[3] - 52 * k, draw = (y0, L) => L.map((l) => `<text x="${(vb[0] + mx + l.x * fs).toFixed(1)}" y="${(y0 + fs + l.y * lh).toFixed(1)}" font-size="${fs.toFixed(1)}" font-family="'Times New Roman', Times, 'Liberation Serif', serif" fill="#000" xml:space="preserve">${l.t.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`).join('');
  const add = (svg, x) => svg.replace(/<\/svg>\s*$/, x + '</svg>');
  if (endless) { const H = b + 30 * k + h + 30 * k; p.svg = add(p.svg, draw(b + 24 * k, C.lines)).replace(/viewBox="[^"]*"/, `viewBox="${vb[0]} ${vb[1]} ${vb[2]} ${H - vb[1]}"`).replace(/(<svg[^>]*?)\sheight="[^"]*"/, `$1 height="${(H - vb[1]) / k}"`); p.h = (H - vb[1]) / k; return; }
  if (b + 24 * k + h < foot) { p.svg = add(p.svg, draw(b + 24 * k, C.lines)); return; }
  const per = Math.floor((vb[3] - 110 * k) / lh); for (let a = 0; a < C.rows; a += per) svgs.push({ svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${p.w}" height="${p.h}" viewBox="${vb.join(' ')}">${draw(vb[1] + 50 * k, C.lines.filter((l) => l.y >= a && l.y < a + per).map((l) => ({ ...l, y: l.y - a })))}</svg>`, w: p.w, h: p.h });
}
async function svgToCanvas(p, scale = 2) {
  const img = new Image();
  const url = URL.createObjectURL(new Blob([p.svg], { type: 'image/svg+xml' }));
  try {
    await new Promise((ok, err) => { img.onload = ok; img.onerror = () => err(new Error('Seite konnte nicht gerendert werden')); img.src = url; });
    const c = document.createElement('canvas');
    c.width = Math.round(p.w * scale); c.height = Math.round(p.h * scale);
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    return c;
  } finally { URL.revokeObjectURL(url); }
}
const toBytes = async (canvas, type, q) => new Uint8Array(await (await new Promise((ok) => canvas.toBlob(ok, type, q))).arrayBuffer());

export async function svg(sc) {
  const ps = await pages(sc, { format: 'Endless' });
  return new Blob([markSvg(ps[0].svg)], { type: 'image/svg+xml' });
}
export async function png(sc) {
  const ps = await pages(sc, { format: 'Endless' });
  const c = await svgToCanvas(ps[0], 2);
  return new Blob([markPng(await toBytes(c, 'image/png'))], { type: 'image/png' });
}
// Only a few bars on the last page: is there room for them on the page before when its lines stand closer? Then ask says which it is to be
async function fitted(sc, opt, ask) {
  const ps = await pages(sc, opt), lay = layoutOf(sc), t = ask && !lay.fit && ps.info && tailOf(ps.info.pages); if (!t) return ps;
  const neu = await pages(sc, { ...opt, lay: { fit: true } }); if (!neu.info || !neu.info.tight || neu.length >= ps.length) return ps;
  return (await ask({ ...t, before: ps[t.page - 2].svg, after: neu[t.page - 2].svg, f: neu.info.f / (ps.info.f || 1) })) ? neu : ps;
}
// PDF with one JPEG image per A4 page (no external library)
export async function pdf(sc, opt = {}) {
  const lay = layoutOf(sc);
  const { ask, ...o } = opt, ps = await fitted(sc, o, ask);
  const [W, H] = paperOf(sc, lay);
  const imgs = [];
  for (const p of ps) { const c = await svgToCanvas(p, 2.2); imgs.push({ w: c.width, h: c.height, data: await toBytes(c, 'image/jpeg', 0.92) }); }
  return imagesPdf(imgs, { title: sc.title, composer: sc.composer, W, H });
}
// one picture (JPEG: { w, h, data }) per page; without a size every page is as wide as A4 and as tall as its picture
export function imagesPdf(imgs, { title = '', composer = '', W: W0 = 0, H: H0 = 0 } = {}) {
  const enc = new TextEncoder();
  const chunks = [];
  let len = 0;
  const offsets = [];
  const put = (x) => { const b = typeof x === 'string' ? enc.encode(x) : x; chunks.push(b); len += b.length; };
  const obj = (n, body) => { offsets[n] = len; put(`${n} 0 obj\n`); body(); put('\nendobj\n'); };
  put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  const N = imgs.length;
  // 1 catalog, 2 pages, 3 info, then per page: page, content, image
  const pageIds = imgs.map((_, i) => 4 + i * 3);
  obj(1, () => put('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2, () => put(`<< /Type /Pages /Kids [${pageIds.map((i) => `${i} 0 R`).join(' ')}] /Count ${N} >>`));
  obj(3, () => put(`<< /Title ${pdfText(title)} /Author ${pdfText(composer)} /Creator ${pdfText(FULL)} /Producer ${pdfText(FULL)} >>`));
  imgs.forEach((im, i) => {
    const pid = pageIds[i], cid = pid + 1, iid = pid + 2, W = W0 || (im.w > im.h ? 841.89 : 595.28), H = H0 || +((W * im.h) / im.w).toFixed(2);
    obj(pid, () => put(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im${i} ${iid} 0 R >> >> /Contents ${cid} 0 R >>`));
    const cs = `q ${W} 0 0 ${H} 0 0 cm /Im${i} Do Q`;
    obj(cid, () => put(`<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`));
    obj(iid, () => { put(`<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.data.length} >>\nstream\n`); put(im.data); put('\nendstream'); });
  });
  const xref = len;
  const total = 4 + N * 3;
  let x = `xref\n0 ${total}\n0000000000 65535 f \n`;
  for (let i = 1; i < total; i++) x += String(offsets[i] || 0).padStart(10, '0') + ' 00000 n \n';
  put(x + `trailer\n<< /Size ${total} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(chunks, { type: 'application/pdf' });
}
// single parts (Einzelstimmen): one per singer / player. A part with several staves (a choir written
// as one part) is split into its staves; keyboard instruments keep their staves together.
const KEYS = /klavier|piano|orgel|organ|cembalo|harpsi|harfe|harp|akkordeon|accord|keyboard|celesta|marimba/i;
export function partUnits(sc, labels = null) {
  const out = [];
  let gi = 0;
  sc.parts.forEach((p, pi) => {
    const n = p.staves.length;
    if (n === 1 || KEYS.test(p.name || '')) out.push({ pi, staves: p.staves.map((_, i) => i), name: p.name || `Stimme ${out.length + 1}` });
    else {
      // a choir in one part: name the staves by their voices
      const base = String(p.name || 'Stimme').replace(/[.:]+$/, '');
      const clefs = p.staves.map((st) => st.clef);
      const satb = n === 4 ? ['Sopran', 'Alt', 'Tenor', 'Bass'] : n === 2 && clefs[0] === 'G' && clefs[1] === 'F' ? ['Frauenstimmen', 'Männerstimmen'] : null;
      p.staves.forEach((_, si) => {
        const lb = labels && labels[gi + si];
        const uniq = lb && labels.filter((x) => x === lb).length === 1 && !/\((oben|unten)\)/.test(lb);
        out.push({ pi, staves: [si], name: uniq ? lb : satb ? satb[si] : `${base} ${si + 1}` });
      });
    }
    gi += n;
  });
  return out;
}
// always made from the score, so it is never out of date
export function partScore(sc, unit) {
  const c = scoreInView(sc, true); // players read their written part
  const u = typeof unit === 'number' ? partUnits(sc)[unit] : unit;
  const part = c.parts[u.pi];
  part.staves = u.staves.map((si) => part.staves[si]);
  if (u.staves.length < sc.parts[u.pi].staves.length) part.name = u.name;
  c.parts = [part];
  c.subtitle = u.name;
  delete c.muted;
  return partPage(c);
}
// page breaks of the full score make no sense in a part (unless wanted)
function partPage(c) {
  const lay = partLayoutOf(c);
  c.layout = lay;
  if (!lay.brk && c.meas) for (const k of Object.keys(c.meas)) if (c.meas[k]) delete c.meas[k].brk;
  return c;
}
// choir score: the voices only, without piano and instruments. gis: staff numbers of the sung lines
export function choirScore(sc, gis) {
  const c = JSON.parse(JSON.stringify(sc)), keep = new Set(gis);
  let gi = 0;
  c.parts = c.parts.filter((p) => { const a = gi; gi += p.staves.length; return p.staves.some((_, i) => keep.has(a + i)); });
  c.subtitle = 'Chorpartitur'; delete c.muted;
  return partPage(c);
}
const fileSafe = (s) => String(s || 'Stimme').replace(/[\\/:*?"<>|]/g, '').trim() || 'Stimme';
export async function partsZip(sc, kind = 'pdf', labels = null) {
  const files = [];
  const units = partUnits(sc, labels);
  for (let k = 0; k < units.length; k++) {
    const ps = partScore(sc, units[k]);
    const blob = kind === 'pdf' ? await pdf(ps) : new Blob([toMusicXML(ps)]);
    files.push({ name: `${String(k + 1).padStart(2, '0')} ${fileSafe(units[k].name)}.${kind === 'pdf' ? 'pdf' : 'musicxml'}`, data: new Uint8Array(await blob.arrayBuffer()) });
  }
  return zip(files);
}
export async function print(sc, ask) {
  const ps = await fitted(sc, {}, ask), [W, H] = paperOf(sc, layoutOf(sc)), w = (W * 25.4) / 72, h = (H * 25.4) / 72;
  const f = document.createElement('iframe');
  f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  document.body.appendChild(f);
  const d = f.contentDocument;
  d.open();
  d.write(`<!doctype html><html><head><title>${esc(sc.title || 'Cantoro')}</title><style>@page{size:${w.toFixed(1)}mm ${h.toFixed(1)}mm;margin:0}body{margin:0}div{page-break-after:always;width:${w.toFixed(1)}mm;height:${(h - 0.2).toFixed(1)}mm;overflow:hidden}div:last-child{page-break-after:auto}svg{width:100%;height:100%}</style></head><body>${ps.map((p) => `<div>${p.svg}</div>`).join('')}</body></html>`);
  d.close();
  await new Promise((r) => setTimeout(r, 300));
  if (isApple) { await (await import('./apfel.js')).printFrame(f); f.remove(); return; }
  f.contentWindow.focus();
  f.contentWindow.print();
  setTimeout(() => f.remove(), 60000);
}

// Cantoro project (lossless, re-openable)
// project file: versioned (schema.js) – every older project file stays readable
export function project(sc) { return new Blob([JSON.stringify(projectObj(sc), null, 1)], { type: 'application/json' }); }
export function readProject(text) { return readProjectObj(JSON.parse(text)); }

export const FORMATS = [
  { id: 'pdf', name: 'PDF', ext: 'pdf', desc: 'Druckfertige Seiten' },
  { id: 'print', name: 'Drucken', ext: '', desc: 'Direkt drucken' },
  { id: 'musicxml', name: 'MusicXML', ext: 'musicxml', desc: 'MuseScore, Finale, Sibelius, Dorico …' },
  { id: 'mxl', name: 'MXL', ext: 'mxl', desc: 'MusicXML komprimiert' },
  { id: 'capx', name: 'capella', ext: 'capx', desc: 'capella 2008 und neuer' },
  { id: 'mid', name: 'MIDI', ext: 'mid', desc: 'DAW, Keyboard, Übe-Apps' },
  { id: 'png', name: 'PNG', ext: 'png', desc: 'Bild (z. B. für Chats)' },
  { id: 'svg', name: 'SVG', ext: 'svg', desc: 'Vektorgrafik' },
  { id: 'abc', name: 'ABC', ext: 'abc', desc: 'Textnotation' },
  { id: 'cantoro', name: 'Projekt', ext: 'cantoro.json', desc: 'Verlustfrei wieder öffnen' },
];
export async function exportAs(id, sc, opts = {}) {
  switch (id) {
    case 'musicxml': return new Blob([toMusicXML(sc)], { type: 'application/vnd.recordare.musicxml+xml' });
    case 'mxl': return mxl(sc);
    case 'capx': return capx(sc);
    case 'mid': return midi(sc, opts);
    case 'pdf': return pdf(sc, { ask: opts.ask });
    case 'choir-pdf': return pdf(choirScore(sc, opts.gis), { ask: opts.ask });
    case 'choir-xml': return new Blob([toMusicXML(choirScore(sc, opts.gis))], { type: 'application/vnd.recordare.musicxml+xml' });
    case 'parts-pdf': return opts.part != null ? pdf(partScore(sc, partUnits(sc, opts.labels)[opts.part]), { ask: opts.ask }) : partsZip(sc, 'pdf', opts.labels);
    case 'parts-xml': return opts.part != null ? new Blob([toMusicXML(partScore(sc, partUnits(sc, opts.labels)[opts.part]))], { type: 'application/vnd.recordare.musicxml+xml' }) : partsZip(sc, 'xml', opts.labels);
    case 'png': return png(sc);
    case 'svg': return svg(sc);
    case 'abc': return new Blob([abc(sc, opts.naming)], { type: 'text/plain' });
    case 'cantoro': return project(sc);
    case 'print': await print(sc, opts.ask); return null;
    default: throw new Error('Unbekanntes Format');
  }
}
export { DUR, rootSpell };
export const _render = { pages: (...a) => pages(...a), toCanvas: (...a) => svgToCanvas(...a) }; // used by the recognition checks
