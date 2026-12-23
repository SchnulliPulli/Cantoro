// Cantoro: Standard MIDI files (.mid, .midi) -> score.
// Tracks (or channels of a type-0 file) become parts; piano-like tracks a grand staff with the
// hands shared out by position; tempo, time signatures and key from the meta events. Notes are
// placed on a 1/16 grid (1/32 when the file really uses it), overlapping lines become voice 2.
import { assignHands } from './rhythm.js';
import { newScore, DIV, measLenOf, measures } from './editor.js';
import { appendNotes } from './transcribe.js';
import { writeBar } from './drumgrid.js';
import { drumOf } from './drums.js';

export const isMidi = (buf) => { const b = new Uint8Array(buf, 0, 4); return b[0] === 0x4d && b[1] === 0x54 && b[2] === 0x68 && b[3] === 0x64; };

export function parseMidi(buf) {
  const d = new DataView(buf);
  let p = 0;
  const str = (n) => { let s = ''; for (let i = 0; i < n; i++) s += String.fromCharCode(d.getUint8(p + i)); return s; };
  if (str(4) !== 'MThd') throw new Error('Keine MIDI-Datei');
  const hlen = d.getUint32(4);
  const fmt = d.getUint16(8), ntr = d.getUint16(10), div = d.getUint16(12);
  if (div & 0x8000) throw new Error('MIDI mit SMPTE-Zeitbasis wird nicht unterstützt');
  p = 8 + hlen;
  const tracks = [], tempos = [], sigs = [], keys = [];
  for (let ti = 0; ti < ntr && p < d.byteLength - 8; ti++) {
    const id = str(4); const len = d.getUint32(p + 4); p += 8;
    const end = Math.min(d.byteLength, p + len);
    if (id !== 'MTrk') { p = end; continue; }
    const tr = { name: '', notes: [], prog: {}, chs: new Set() };
    const open = new Map();
    let tick = 0, run = 0;
    const vlq = () => { let v = 0, b; do { b = d.getUint8(p++); v = (v << 7) | (b & 0x7f); } while (b & 0x80 && p < end); return v; };
    while (p < end) {
      tick += vlq();
      let st = d.getUint8(p);
      if (st & 0x80) p++; else st = run;
      if (st === 0xff) {
        const type = d.getUint8(p++); const l = vlq(); const q = p;
        if (type === 0x03 && !tr.name) { tr.name = new TextDecoder('latin1').decode(new Uint8Array(buf, q, l)).trim(); }
        else if (type === 0x51 && l === 3) tempos.push({ tick, bpm: 60e6 / ((d.getUint8(q) << 16) | (d.getUint8(q + 1) << 8) | d.getUint8(q + 2)) });
        else if (type === 0x58 && l >= 2) sigs.push({ tick, n: d.getUint8(q), d: 2 ** d.getUint8(q + 1) });
        else if (type === 0x59 && l >= 2) keys.push({ tick, sf: d.getInt8(q), mi: d.getUint8(q + 1) });
        p = q + l;
        continue;
      }
      if (st === 0xf0 || st === 0xf7) { const l = vlq(); p += l; continue; }
      run = st;
      const ch = st & 15, hi = st & 0xf0;
      const a = d.getUint8(p++), b = hi === 0xc0 || hi === 0xd0 ? 0 : d.getUint8(p++);
      if (hi === 0x90 && b > 0) {
        const k = ch * 128 + a;
        if (!open.has(k)) open.set(k, []);
        open.get(k).push({ m: a, tick, vel: b / 127, ch });
        tr.chs.add(ch);
      } else if (hi === 0x80 || (hi === 0x90 && b === 0)) {
        const k = ch * 128 + a; const o = open.get(k);
        if (o && o.length) { const n = o.shift(); n.end = tick; if (n.end > n.tick) tr.notes.push(n); }
      } else if (hi === 0xc0) tr.prog[ch] = a;
    }
    open.forEach((l) => l.forEach((n) => { n.end = tick; if (n.end > n.tick) tr.notes.push(n); }));
    tracks.push(tr);
    p = end;
  }
  return { fmt, ppq: div, tracks, tempos: tempos.sort((a, b) => a.tick - b.tick), sigs: sigs.sort((a, b) => a.tick - b.tick), keys };
}

// General MIDI program -> instrument name (groups)
const GM = ['Klavier', 'Klavier', 'Klavier', 'Klavier', 'E-Piano', 'E-Piano', 'Cembalo', 'Clavinet', 'Celesta', 'Glockenspiel', 'Spieluhr', 'Vibraphon', 'Marimba', 'Xylophon', 'Glocken', 'Hackbrett',
  'Orgel', 'Orgel', 'Orgel', 'Kirchenorgel', 'Orgel', 'Akkordeon', 'Mundharmonika', 'Bandoneon', 'Gitarre', 'Gitarre', 'E-Gitarre', 'E-Gitarre', 'E-Gitarre', 'E-Gitarre', 'E-Gitarre', 'E-Gitarre',
  'Bass', 'E-Bass', 'E-Bass', 'E-Bass', 'E-Bass', 'E-Bass', 'Synth-Bass', 'Synth-Bass', 'Violine', 'Viola', 'Violoncello', 'Kontrabass', 'Streicher', 'Streicher', 'Harfe', 'Pauken',
  'Streicher', 'Streicher', 'Streicher', 'Streicher', 'Chor', 'Stimme', 'Stimme', 'Orchester', 'Trompete', 'Posaune', 'Tuba', 'Trompete', 'Horn', 'Blechbläser', 'Blechbläser', 'Blechbläser',
  'Sopransaxophon', 'Altsaxophon', 'Tenorsaxophon', 'Baritonsaxophon', 'Oboe', 'Englischhorn', 'Fagott', 'Klarinette', 'Piccolo', 'Flöte', 'Blockflöte', 'Panflöte', 'Flöte', 'Flöte', 'Pfeife', 'Okarina'];
const KEYBOARD = (prog) => prog == null || prog < 8 || (prog >= 16 && prog < 24) || prog === 46;

export function midiToScore(mid, title = 'MIDI') {
  const ppq = mid.ppq;
  const toDiv = (t) => (t * DIV) / ppq;
  // type 0 / mixed tracks: one part per (track, channel); channel 10 = drums, all in one part
  const drums = [];
  const groups = [];
  mid.tracks.forEach((tr, ti) => {
    const byCh = new Map();
    for (const n of tr.notes) { if (n.ch === 9) { drums.push(n); continue; } if (!byCh.has(n.ch)) byCh.set(n.ch, []); byCh.get(n.ch).push(n); }
    for (const [ch, notes] of byCh) groups.push({ name: tr.name, ch, prog: tr.prog[ch], notes, ti });
  });
  if (!groups.length && !drums.length) throw new Error('Die MIDI-Datei enthält keine Noten.');
  // grid: 1/16, or 1/32 when many attacks need it
  const all = [...groups.flatMap((g) => g.notes), ...drums];
  const off16 = all.filter((n) => { const x = toDiv(n.tick) / 12; return Math.abs(x - Math.round(x)) > 0.2; }).length;
  const grid = off16 > all.length * 0.15 ? 6 : 12;
  const q = (t) => Math.round(toDiv(t) / grid) * grid;
  const sig = mid.sigs[0] || { n: 4, d: 4 };
  const sc = newScore('voice');
  sc.title = title; sc.parts = [];
  sc.tempo = Math.round((mid.tempos[0] && mid.tempos[0].bpm) || 120);
  sc.beats = sig.n; sc.beatType = sig.d;
  if (mid.keys[0]) { sc.fifths = Math.max(-7, Math.min(7, mid.keys[0].sf)); sc.mode = mid.keys[0].mi ? 'minor' : 'major'; }
  // time signature and tempo changes -> per-measure settings
  const meas = {};
  let mStart = 0, mi = 0, cur = [sig.n, sig.d];
  const sigAt = mid.sigs.map((s) => ({ t: q(s.tick), s: [s.n, s.d] }));
  const tempoAt = mid.tempos.map((t) => ({ t: q(t.tick), bpm: Math.round(t.bpm) }));
  const endT = Math.max(...all.map((n) => q(n.end)));
  let si = 0, tj = 1, lastBpm = sc.tempo;
  while (mStart < endT && mi < 5000) {
    while (si < sigAt.length && sigAt[si].t <= mStart) { if (mi > 0 && (sigAt[si].s[0] !== cur[0] || sigAt[si].s[1] !== cur[1])) (meas[mi] || (meas[mi] = {})).time = sigAt[si].s; cur = sigAt[si].s; si++; }
    while (tj < tempoAt.length && tempoAt[tj].t < mStart + measLenOf(cur[0], cur[1])) { if (Math.abs(tempoAt[tj].bpm - lastBpm) >= 2) { (meas[mi] || (meas[mi] = {})).tempo = tempoAt[tj].bpm; lastBpm = tempoAt[tj].bpm; } tj++; }
    mStart += measLenOf(cur[0], cur[1]); mi++;
  }
  if (Object.keys(meas).length) sc.meas = meas;
  for (const g of groups) {
    const ns = g.notes.map((n) => ({ m: n.m, a: q(n.tick), b: Math.max(q(n.tick) + grid, q(n.end)) })).sort((x, y) => x.a - y.a || x.m - y.m);
    const ms = ns.map((n) => n.m).sort((x, y) => x - y);
    const span = ms[Math.floor(ms.length * 0.95)] - ms[Math.floor(ms.length * 0.05)];
    const poly = ns.filter((n, i) => i && ns[i - 1].a === n.a).length > ns.length * 0.1;
    const grand = KEYBOARD(g.prog) && (span > 19 || poly) && ms[0] < 57 && ms[ms.length - 1] > 62;
    const name = g.name && !/^(track|spur)\s*\d*$/i.test(g.name) ? g.name : (g.prog != null ? GM[g.prog] || 'Stimme' : grand ? 'Klavier' : 'Stimme') ;
    const lines = [];
    if (grand) {
      // the hands by position (attacks grouped as in the recording code)
      const clusters = [];
      for (const n of ns) { const c = clusters[clusters.length - 1]; if (c && c.a === n.a) c.notes.push(n); else clusters.push({ a: n.a, notes: [n] }); }
      assignHands(clusters);
      lines.push({ clef: 'G', ns: ns.filter((n) => n.h === 0) }, { clef: 'F', ns: ns.filter((n) => n.h === 1) });
    } else {
      const med = ms[ms.length >> 1];
      lines.push({ clef: med < 53 ? 'F' : med < 60 && /ten|tenor/i.test(name) ? 'G8' : med < 57 ? 'G8' : 'G', ns });
    }
    const staves = lines.map((L) => {
      // overlapping lines: a note that starts while a longer one still sounds goes to voice 2
      const v = [[], []], vend = [0, 0];
      const byA = new Map();
      for (const n of L.ns) { if (!byA.has(n.a)) byA.set(n.a, []); byA.get(n.a).push(n); }
      for (const [a, grp] of [...byA].sort((x, y) => x[0] - y[0])) {
        const b = Math.max(...grp.map((n) => n.b));
        let k = 0;
        if (a < vend[0] && a >= vend[1] && vend[0] - a >= grid) k = 1;
        v[k].push(...grp.map((n) => ({ ...n, b })));
        vend[k] = Math.max(vend[k], b);
        if (k === 0) vend[0] = b;
      }
      const st = { clef: L.clef, ev: [] };
      appendNotes(sc, st.ev, v[0], 0);
      if (v[1].length) { st.v2 = []; appendNotes(sc, st.v2, v[1], 0); }
      return st;
    });
    sc.parts.push({ name, staves });
  }
  if (drums.length) {
    // each beat on its better grid: sixteenths or triplets
    const beats = new Map(), bars = new Map(), gi = sc.parts.reduce((a, p) => a + p.staves.length, 0);
    drums.forEach((n) => { const t = toDiv(n.tick), b = Math.floor((t + 3) / DIV); if (!beats.has(b)) beats.set(b, []); beats.get(b).push({ t: Math.max(0, t), m: drumOf(n.m) ? drumOf(n.m).m : n.m }); });
    const MS = measures(sc, endT + 1);
    for (const hs of beats.values()) {
      const err = (g) => hs.reduce((a, h) => a + Math.abs(h.t / g - Math.round(h.t / g)) * g, 0), g = err(16) < err(12) * 0.6 ? 16 : 12;
      for (const h of hs) { const t = Math.round(h.t / g) * g; let lo = 0, hi = MS.n - 1; while (lo < hi) { const k = (lo + hi + 1) >> 1; if (MS.starts[k] <= t) lo = k; else hi = k - 1; } if (!bars.has(lo)) bars.set(lo, []); bars.get(lo).push({ t: t - MS.starts[lo], m: h.m }); }
    }
    sc.parts.push({ name: 'Schlagzeug', staves: [{ clef: 'perc', ev: [] }] });
    [...bars].sort((a, b) => a[0] - b[0]).forEach(([m, hs]) => writeBar(sc, gi, m, hs));
  }
  return sc;
}

export async function midiToMusicXML(buf, title) {
  const { toMusicXML } = await import('./editor.js');
  return toMusicXML(midiToScore(parseMidi(buf), title));
}
