// Cantoro guitar: chord voicings (curated open chords + movable barre shapes + search fallback),
// chord diagrams (SVG), fretboard, chord recognition from the microphone (chroma), lessons.
export const STD = [40, 45, 50, 55, 59, 64]; // E2 A2 D3 G3 B3 E4

// chord types: intervals and German/English suffix
export const CTYPES = [
  { id: '', name: 'Dur', iv: [0, 4, 7] },
  { id: 'm', name: 'Moll', iv: [0, 3, 7] },
  { id: '7', name: 'Dominant-7', iv: [0, 4, 7, 10] },
  { id: 'maj7', name: 'Major-7', iv: [0, 4, 7, 11] },
  { id: 'm7', name: 'Moll-7', iv: [0, 3, 7, 10] },
  { id: 'sus2', name: 'sus2', iv: [0, 2, 7] },
  { id: 'sus4', name: 'sus4', iv: [0, 5, 7] },
  { id: 'add9', name: 'add9', iv: [0, 4, 7, 2] },
  { id: '6', name: '6', iv: [0, 4, 7, 9] },
  { id: 'm6', name: 'm6', iv: [0, 3, 7, 9] },
  { id: '9', name: '9', iv: [0, 4, 7, 10, 2] },
  { id: 'dim', name: 'vermindert', iv: [0, 3, 6] },
  { id: 'dim7', name: 'vermindert 7', iv: [0, 3, 6, 9] },
  { id: 'm7b5', name: 'halbvermindert', iv: [0, 3, 6, 10] },
  { id: 'aug', name: 'übermäßig', iv: [0, 4, 8] },
  { id: '5', name: 'Powerchord', iv: [0, 7] },
];
const NAMES_DE = ['C', 'Cis', 'D', 'Es', 'E', 'F', 'Fis', 'G', 'As', 'A', 'B', 'H'];
const NAMES_EN = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
export const rootName = (pc, naming = 'de') => (naming === 'en' ? NAMES_EN : NAMES_DE)[((pc % 12) + 12) % 12];
export const chordName = (pc, type, naming = 'de') => rootName(pc, naming) + type;

// open chords: frets low E -> high e (-1 = muted), fingers (0 = open / none)
const OPEN = {
  'C': [[-1, 3, 2, 0, 1, 0], [0, 3, 2, 0, 1, 0]], 'Cmaj7': [[-1, 3, 2, 0, 0, 0], [0, 3, 2, 0, 0, 0]], 'C7': [[-1, 3, 2, 3, 1, 0], [0, 3, 2, 4, 1, 0]],
  'Cadd9': [[-1, 3, 2, 0, 3, 0], [0, 2, 1, 0, 3, 0]], 'Csus2': [[-1, 3, 0, 0, 1, 3], [0, 3, 0, 0, 1, 4]], 'Csus4': [[-1, 3, 3, 0, 1, 1], [0, 3, 4, 0, 1, 1]],
  'D': [[-1, -1, 0, 2, 3, 2], [0, 0, 0, 1, 3, 2]], 'Dm': [[-1, -1, 0, 2, 3, 1], [0, 0, 0, 2, 3, 1]], 'D7': [[-1, -1, 0, 2, 1, 2], [0, 0, 0, 2, 1, 3]],
  'Dmaj7': [[-1, -1, 0, 2, 2, 2], [0, 0, 0, 1, 2, 3]], 'Dm7': [[-1, -1, 0, 2, 1, 1], [0, 0, 0, 2, 1, 1]], 'Dsus2': [[-1, -1, 0, 2, 3, 0], [0, 0, 0, 1, 3, 0]],
  'Dsus4': [[-1, -1, 0, 2, 3, 3], [0, 0, 0, 1, 3, 4]], 'D5': [[-1, -1, 0, 2, 3, -1], [0, 0, 0, 1, 3, 0]],
  'E': [[0, 2, 2, 1, 0, 0], [0, 2, 3, 1, 0, 0]], 'Em': [[0, 2, 2, 0, 0, 0], [0, 2, 3, 0, 0, 0]], 'E7': [[0, 2, 0, 1, 0, 0], [0, 2, 0, 1, 0, 0]],
  'Em7': [[0, 2, 0, 0, 0, 0], [0, 2, 0, 0, 0, 0]], 'Emaj7': [[0, 2, 1, 1, 0, 0], [0, 3, 1, 2, 0, 0]], 'Esus4': [[0, 2, 2, 2, 0, 0], [0, 2, 3, 4, 0, 0]],
  'E5': [[0, 2, 2, -1, -1, -1], [0, 1, 2, 0, 0, 0]],
  'Fmaj7': [[-1, -1, 3, 2, 1, 0], [0, 0, 3, 2, 1, 0]],
  'G': [[3, 2, 0, 0, 0, 3], [2, 1, 0, 0, 0, 3]], 'G7': [[3, 2, 0, 0, 0, 1], [3, 2, 0, 0, 0, 1]], 'Gmaj7': [[3, 2, 0, 0, 0, 2], [3, 2, 0, 0, 0, 1]],
  'G6': [[3, 2, 0, 0, 0, 0], [2, 1, 0, 0, 0, 0]], 'Gsus4': [[3, 3, 0, 0, 1, 3], [2, 3, 0, 0, 1, 4]], 'Gadd9': [[3, 0, 0, 2, 0, 3], [2, 0, 0, 1, 0, 3]],
  'A': [[-1, 0, 2, 2, 2, 0], [0, 0, 1, 2, 3, 0]], 'Am': [[-1, 0, 2, 2, 1, 0], [0, 0, 2, 3, 1, 0]], 'A7': [[-1, 0, 2, 0, 2, 0], [0, 0, 2, 0, 3, 0]],
  'Am7': [[-1, 0, 2, 0, 1, 0], [0, 0, 2, 0, 1, 0]], 'Amaj7': [[-1, 0, 2, 1, 2, 0], [0, 0, 2, 1, 3, 0]], 'Asus2': [[-1, 0, 2, 2, 0, 0], [0, 0, 1, 2, 0, 0]],
  'Asus4': [[-1, 0, 2, 2, 3, 0], [0, 0, 1, 2, 3, 0]], 'A5': [[-1, 0, 2, 2, -1, -1], [0, 0, 1, 2, 0, 0]], 'Am6': [[-1, 0, 2, 2, 1, 2], [0, 0, 2, 3, 1, 4]],
  'B7': [[-1, 2, 1, 2, 0, 2], [0, 2, 1, 3, 0, 4]], 'Bm7': [[-1, 2, 0, 2, 0, 2], [0, 1, 0, 2, 0, 3]],
};
const OPEN_ROOT = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
// movable shapes: offsets from the root fret r (on low E for "E", on A for "A"), fingers, barre
const SHAPES = {
  '': [['E', [0, 2, 2, 1, 0, 0], [1, 3, 4, 2, 1, 1], true], ['A', [null, 0, 2, 2, 2, 0], [0, 1, 3, 3, 3, 1], true]],
  'm': [['E', [0, 2, 2, 0, 0, 0], [1, 3, 4, 1, 1, 1], true], ['A', [null, 0, 2, 2, 1, 0], [0, 1, 3, 4, 2, 1], true]],
  '7': [['E', [0, 2, 0, 1, 0, 0], [1, 3, 1, 2, 1, 1], true], ['A', [null, 0, 2, 0, 2, 0], [0, 1, 3, 1, 4, 1], true]],
  'm7': [['E', [0, 2, 0, 0, 0, 0], [1, 3, 1, 1, 1, 1], true], ['A', [null, 0, 2, 0, 1, 0], [0, 1, 3, 1, 2, 1], true]],
  'maj7': [['E', [0, null, 1, 1, 0, null], [1, 0, 3, 4, 2, 0], false], ['A', [null, 0, 2, 1, 2, 0], [0, 1, 3, 2, 4, 1], true]],
  'sus4': [['E', [0, 2, 2, 2, 0, 0], [1, 2, 3, 4, 1, 1], true], ['A', [null, 0, 2, 2, 3, 0], [0, 1, 2, 3, 4, 1], true]],
  'sus2': [['A', [null, 0, 2, 2, 0, 0], [0, 1, 3, 4, 1, 1], true]],
  '5': [['E', [0, 2, 2, null, null, null], [1, 3, 4, 0, 0, 0], false], ['A', [null, 0, 2, 2, null, null], [0, 1, 3, 4, 0, 0], false]],
  '6': [['A', [null, 0, 2, 2, 2, 2], [0, 1, 3, 3, 3, 3], true]],
  'm6': [['A', [null, 0, 2, 2, 1, 2], [0, 1, 3, 4, 2, 4], false]],
  'dim': [['A', [null, 0, 1, 2, 1, null], [0, 1, 2, 4, 3, 0], false]],
  'dim7': [['A', [null, 0, 1, 2, 1, 2], [0, 1, 2, 3, 2, 4], false]],
  'm7b5': [['A', [null, 0, 1, 0, 1, null], [0, 1, 2, 1, 3, 0], false], ['E', [0, null, 0, 0, -1, null], [2, 0, 3, 4, 1, 0], false]],
  'aug': [['A', [null, 0, 3, 2, 2, 1], [0, 1, 4, 2, 3, 1], false]],
  '9': [['A', [null, 0, -1, 0, 0, 0], [0, 2, 1, 3, 3, 3], false]],
  'add9': [['A', [null, 0, 2, 4, 0, 0], [0, 1, 2, 4, 1, 1], false]],
};

const pcOf = (m) => ((m % 12) + 12) % 12;
function notesOf(frets, tuning = STD) { return frets.map((f, i) => (f < 0 ? null : tuning[i] + f)); }
function covers(frets, pcs, rootPc, tuning) {
  const ns = notesOf(frets, tuning).filter((n) => n != null);
  if (!ns.length) return false;
  const have = new Set(ns.map(pcOf));
  const need = pcs.filter((p, i) => !(pcs.length >= 4 && i === 2)); // fifth may be omitted in 4-note chords
  return need.every((p) => have.has(p)) && [...have].every((p) => pcs.includes(p)) && pcOf(Math.min(...ns)) === rootPc;
}

// all voicings for a chord (root pc, type id), best first
export function voicings(rootPc, type, tuning = STD) {
  const ct = CTYPES.find((c) => c.id === type) || CTYPES[0];
  const pcs = ct.iv.map((i) => (rootPc + i) % 12);
  const out = [];
  const seen = new Set();
  const add = (frets, fingers, barre, label) => {
    const k = frets.join(',');
    if (seen.has(k) || !covers(frets, pcs, rootPc, tuning)) return;
    seen.add(k);
    out.push({ frets, fingers, barre, label });
  };
  if (tuning === STD) {
    for (const [nm, v] of Object.entries(OPEN)) {
      const m = /^([A-G])(.*)$/.exec(nm);
      if (OPEN_ROOT[m[1]] === rootPc && m[2] === type) add(v[0], v[1], null, 'offen');
    }
    for (const [base, offs, fingers, barre] of SHAPES[type] || []) {
      const rootString = base === 'E' ? 0 : 1;
      let r = (rootPc - pcOf(tuning[rootString]) + 12) % 12;
      for (const rr of [r, r + 12]) {
        if (rr < 1 || rr > 13) continue;
        const frets = offs.map((o) => (o == null ? -1 : rr + o));
        if (frets.some((f) => f > 15 || (f < 0 && f !== -1))) continue;
        add(frets, fingers.map((f, i) => (frets[i] < 0 ? 0 : f)), barre ? { fret: rr, from: rootString, to: 5 } : null, `${base}-Form, ${rr}. Bund`);
      }
    }
  }
  if (out.length < 2) for (const v of searchVoicings(pcs, rootPc, tuning)) add(v.frets, v.fingers, v.barre, v.label);
  return out.sort((a, b) => score(a) - score(b)).slice(0, 4);
}
function score(v) {
  const fr = v.frets.filter((f) => f > 0);
  const pos = fr.length ? Math.min(...fr) : 0;
  return pos * 1.2 + (v.label === 'offen' ? -3 : 0) + v.frets.filter((f) => f < 0).length * 0.6 + (v.barre ? 1 : 0);
}
// brute force: 4-fret window, root in the bass, <= 4 fingers (a barre counts once)
function searchVoicings(pcs, rootPc, tuning) {
  const res = [];
  for (let base = 0; base <= 10; base++) {
    const opts = tuning.map((open) => {
      const o = [-1];
      if (pcs.includes(pcOf(open))) o.push(0);
      for (let f = Math.max(1, base); f <= base + 3; f++) if (pcs.includes(pcOf(open + f))) o.push(f);
      return o;
    });
    const rec = (i, cur) => {
      if (i === tuning.length) {
        if (cur.filter((f) => f >= 0).length < 3) return;
        // no muted string between sounding ones
        const s0 = cur.findIndex((f) => f >= 0), s1 = cur.length - 1 - [...cur].reverse().findIndex((f) => f >= 0);
        if (cur.slice(s0, s1 + 1).some((f) => f < 0)) return;
        if (!covers(cur, pcs, rootPc, tuning)) return;
        const fing = assignFingers(cur);
        if (fing) res.push({ frets: [...cur], ...fing, label: base ? `${base}. Bund` : 'offen' });
        return;
      }
      for (const f of opts[i]) { cur.push(f); rec(i + 1, cur); cur.pop(); }
    };
    rec(0, []);
    if (res.length > 30) break;
  }
  return res.sort((a, b) => score(a) - score(b)).slice(0, 6);
}
function assignFingers(frets) {
  const fretted = frets.map((f, i) => ({ f, i })).filter((x) => x.f > 0);
  if (!fretted.length) return { fingers: frets.map(() => 0), barre: null };
  const min = Math.min(...fretted.map((x) => x.f));
  const atMin = fretted.filter((x) => x.f === min);
  let barre = null;
  let need = fretted.length;
  if (atMin.length >= 2) {
    const from = atMin[0].i, to = atMin[atMin.length - 1].i;
    if (frets.slice(from, to + 1).every((f) => f < 0 || f >= min)) { barre = { fret: min, from, to }; need = fretted.length - atMin.length + 1; }
  }
  if (need > 4) return null;
  const fingers = frets.map(() => 0);
  let next = barre ? 2 : 1;
  const order = fretted.filter((x) => !(barre && x.f === min)).sort((a, b) => a.f - b.f || a.i - b.i);
  if (barre) atMin.forEach((x) => { fingers[x.i] = 1; });
  for (const x of order) { fingers[x.i] = Math.min(4, next + (x.f - min - (barre ? 1 : 0) > 1 ? 1 : 0)); next = fingers[x.i] + 1; }
  if (Math.max(...fretted.map((x) => x.f)) - min > 3) return null;
  return { fingers, barre };
}

// ---------- chord diagram (SVG) ----------
export function diagramSVG(v, { name = '', strings = 6, left = false, highlight = null } = {}) {
  const frets = left ? [...v.frets].reverse() : v.frets;
  const fingers = left ? [...v.fingers].reverse() : v.fingers;
  const played = frets.filter((f) => f > 0);
  const lo = played.length ? Math.min(...played) : 1;
  const hi = played.length ? Math.max(...played) : 1;
  const start = hi <= 4 ? 1 : lo;
  const W = 120, H = 160, x0 = 18, y0 = 42, dx = (W - 2 * x0) / (strings - 1), dy = 24, nF = 4;
  const o = [`<svg viewBox="0 0 ${W} ${H}" class="gdia" role="img" aria-label="${name}">`];
  if (name) o.push(`<text x="${W / 2}" y="15" text-anchor="middle" class="gd-name">${name}</text>`);
  // nut or position
  if (start === 1) o.push(`<rect x="${x0 - 1}" y="${y0 - 4}" width="${dx * (strings - 1) + 2}" height="4" class="gd-nut"/>`);
  else o.push(`<text x="${x0 - 6}" y="${y0 + dy * 0.62}" text-anchor="end" class="gd-pos">${start}</text>`);
  for (let i = 0; i <= nF; i++) o.push(`<line x1="${x0}" y1="${y0 + i * dy}" x2="${x0 + dx * (strings - 1)}" y2="${y0 + i * dy}" class="gd-fret"/>`);
  for (let s = 0; s < strings; s++) o.push(`<line x1="${x0 + s * dx}" y1="${y0}" x2="${x0 + s * dx}" y2="${y0 + nF * dy}" class="gd-str"/>`);
  if (v.barre) {
    const b = left ? { from: strings - 1 - v.barre.to, to: strings - 1 - v.barre.from } : v.barre;
    const y = y0 + (v.barre.fret - start + 0.5) * dy;
    o.push(`<rect x="${x0 + b.from * dx - 7}" y="${y - 7}" width="${(b.to - b.from) * dx + 14}" height="14" rx="7" class="gd-barre"/>`);
  }
  frets.forEach((f, s) => {
    const x = x0 + s * dx;
    if (f < 0) o.push(`<text x="${x}" y="${y0 - 9}" text-anchor="middle" class="gd-x">×</text>`);
    else if (f === 0) o.push(`<circle cx="${x}" cy="${y0 - 13}" r="4.5" class="gd-open"/>`);
    else {
      const y = y0 + (f - start + 0.5) * dy;
      const hl = highlight != null && highlight === (left ? strings - 1 - s : s);
      if (!(v.barre && f === v.barre.fret && fingers[s] === 1)) o.push(`<circle cx="${x}" cy="${y}" r="8" class="gd-dot${hl ? ' hl' : ''}"/>`);
      if (fingers[s]) o.push(`<text x="${x}" y="${y + 4}" text-anchor="middle" class="gd-fin">${fingers[s]}</text>`);
    }
  });
  o.push('</svg>');
  return o.join('');
}

// ---------- fretboard ----------
export function fretboardSVG({ tuning = STD, frets = 12, marks = [], left = false, labels = null } = {}) {
  const n = tuning.length;
  const W = 60 + frets * 52, H = 26 + n * 22;
  const xOf = (f) => (left ? W - (30 + (f - 0.5) * 52) : 30 + (f - 0.5) * 52);
  const yOf = (s) => 14 + (n - 1 - s) * 22;
  const o = [`<svg viewBox="0 0 ${W} ${H}" class="gfb">`];
  for (const f of [3, 5, 7, 9, 15, 17]) if (f <= frets) o.push(`<circle cx="${xOf(f)}" cy="${H / 2 - 4}" r="5" class="fb-inlay"/>`);
  if (frets >= 12) { o.push(`<circle cx="${xOf(12)}" cy="${yOf(1)}" r="5" class="fb-inlay"/><circle cx="${xOf(12)}" cy="${yOf(n - 2)}" r="5" class="fb-inlay"/>`); }
  for (let f = 0; f <= frets; f++) { const x = left ? W - (30 + f * 52) : 30 + f * 52; o.push(`<line x1="${x}" y1="${yOf(n - 1)}" x2="${x}" y2="${yOf(0)}" class="${f ? 'fb-fret' : 'fb-nut'}"/>`); if (f) o.push(`<text x="${xOf(f)}" y="${H - 2}" text-anchor="middle" class="fb-num">${f}</text>`); }
  for (let s = 0; s < n; s++) o.push(`<line x1="${left ? W - 30 - frets * 52 : 30}" y1="${yOf(s)}" x2="${left ? W - 30 : 30 + frets * 52}" y2="${yOf(s)}" class="fb-str" style="stroke-width:${1 + (n - 1 - s) * 0.35}"/>`);
  for (const m of marks) {
    const x = m.f === 0 ? (left ? W - 15 : 15) : xOf(m.f), y = yOf(m.s);
    o.push(`<g class="fb-mark ${m.cls || ''}" data-s="${m.s}" data-f="${m.f}"><circle cx="${x}" cy="${y}" r="9"/>${m.t ? `<text x="${x}" y="${y + 3.5}" text-anchor="middle">${m.t}</text>` : ''}</g>`);
  }
  // invisible hit areas for tapping any position
  if (labels !== false) for (let s = 0; s < n; s++) for (let f = 0; f <= frets; f++) o.push(`<rect x="${(f === 0 ? (left ? W - 30 : 0) : xOf(f) - 26)}" y="${yOf(s) - 11}" width="${f === 0 ? 30 : 52}" height="22" class="fb-hit" data-s="${s}" data-f="${f}"/>`);
  o.push('</svg>');
  return o.join('');
}
export const SCALES = {
  major: { name: 'Dur', iv: [0, 2, 4, 5, 7, 9, 11] }, minor: { name: 'Moll (natürlich)', iv: [0, 2, 3, 5, 7, 8, 10] },
  pentaMin: { name: 'Moll-Pentatonik', iv: [0, 3, 5, 7, 10] }, pentaMaj: { name: 'Dur-Pentatonik', iv: [0, 2, 4, 7, 9] },
  blues: { name: 'Blues', iv: [0, 3, 5, 6, 7, 10] }, dorian: { name: 'Dorisch', iv: [0, 2, 3, 5, 7, 9, 10] },
  mixo: { name: 'Mixolydisch', iv: [0, 2, 4, 5, 7, 9, 10] }, chromatic: { name: 'Alle Töne', iv: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
};

// ---------- chord recognition from the microphone (chroma) ----------
export class ChordListener {
  constructor() { this.running = false; this.listeners = new Set(); this.chroma = new Float32Array(12); }
  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  start(ctx, source) {
    if (this.running) return;
    this.ctx = ctx;
    this.an = ctx.createAnalyser();
    this.an.fftSize = 16384;
    this.an.smoothingTimeConstant = 0.5;
    source.connect(this.an); this.src = source;
    this.spec = new Float32Array(this.an.frequencyBinCount);
    this.running = true;
    this.timer = setInterval(() => this.frame(), 70);
  }
  stop() { this.running = false; clearInterval(this.timer); try { this.src.disconnect(this.an); } catch (e) { /* ignore */ } }
  frame() {
    this.an.getFloatFrequencyData(this.spec);
    const sr = this.ctx.sampleRate, N = this.an.fftSize;
    const ch = new Float32Array(12);
    let energy = 0;
    const lo = Math.floor((70 / sr) * N), hi = Math.ceil((1800 / sr) * N);
    for (let i = lo + 1; i < hi - 1; i++) {
      const db = this.spec[i];
      if (db < -85) continue;
      // spectral peaks only
      if (!(db > this.spec[i - 1] && db >= this.spec[i + 1])) continue;
      const mag = Math.pow(10, db / 20);
      const f = (i * sr) / N;
      const midi = 69 + 12 * Math.log2(f / 440);
      const pc = ((Math.round(midi) % 12) + 12) % 12;
      const w = mag * (f < 400 ? 1 : 400 / f); // damp upper partials
      ch[pc] += w; energy += mag;
    }
    const mx = Math.max(...ch) || 1;
    for (let i = 0; i < 12; i++) { ch[i] /= mx; this.chroma[i] = this.chroma[i] * 0.55 + ch[i] * 0.45; }
    const ev = { chroma: this.chroma, energy };
    for (const fn of this.listeners) fn(ev);
  }
}
// cosine similarity of a chroma vector with a chord template
export function chordMatch(chroma, rootPc, type) {
  const ct = CTYPES.find((c) => c.id === type) || CTYPES[0];
  const t = new Float32Array(12);
  ct.iv.forEach((iv, k) => { t[(rootPc + iv) % 12] = k === 0 ? 1.2 : k === 2 ? 0.8 : 1; });
  // harmonics of the chord tones (fifth above each) appear in real guitar spectra
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < 12; i++) { dot += chroma[i] * t[i]; na += chroma[i] * chroma[i]; nb += t[i] * t[i]; }
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}
export function bestChords(chroma, types = ['', 'm', '7', 'm7', 'maj7', 'sus4', 'sus2', '5']) {
  const res = [];
  for (let r = 0; r < 12; r++) for (const t of types) res.push({ r, t, s: chordMatch(chroma, r, t) - (t === '' || t === 'm' ? 0 : 0.03) });
  return res.sort((a, b) => b.s - a.s).slice(0, 3);
}

// ---------- teacher content ----------
export const STRUMS = [
  { id: 'whole', name: 'Ganze (1 Schlag je Takt)', steps: ['D', '', '', '', '', '', '', ''], level: 1 },
  { id: 'quarters', name: 'Viertel ↓ ↓ ↓ ↓', steps: ['D', '', 'D', '', 'D', '', 'D', ''], level: 1 },
  { id: 'eighths', name: 'Achtel ↓↑↓↑↓↑↓↑', steps: ['D', 'U', 'D', 'U', 'D', 'U', 'D', 'U'], level: 2 },
  { id: 'pop', name: 'Pop ↓ ↓↑ ↑↓↑', steps: ['D', '', 'D', 'U', '', 'U', 'D', 'U'], level: 2 },
  { id: 'folk', name: 'Folk ↓ ↓↑ ↓ ↓↑', steps: ['D', '', 'D', 'U', 'D', '', 'D', 'U'], level: 2 },
  { id: 'rock', name: 'Rock ↓↓↓↑ ↓↓↓↑', steps: ['D', 'D', 'D', 'U', 'D', 'D', 'D', 'U'], level: 3 },
  { id: 'reggae', name: 'Offbeat (Reggae) ↑ ↑ ↑ ↑', steps: ['', 'U', '', 'U', '', 'U', '', 'U'], level: 3 },
  { id: 'waltz', name: 'Walzer ¾ ↓ ↓↑ ↓↑', steps: ['D', '', 'D', 'U', 'D', 'U'], beats: 3, level: 2 },
];
export const PICKS = [
  { id: 'arp', name: 'Arpeggio aufwärts (p i m a)', seq: ['B', 3, 4, 5, 4, 3], level: 2 },
  { id: 'travis', name: 'Travis-Picking', seq: ['B', 4, 'B2', 3, 'B', 4, 'B2', 3], level: 3 },
  { id: 'ballad', name: 'Ballade (p i m i a i m i)', seq: ['B', 3, 4, 3, 5, 3, 4, 3], level: 2 },
  { id: 'pinch', name: 'Bass + Zupfen zusammen', seq: [['B', 5], 3, 4, 3], level: 3 },
];
export const PROGRESSIONS = [
  { name: 'Erste Schritte: Em – Am', ch: [[4, 'm'], [9, 'm']], level: 1 },
  { name: 'Lagerfeuer: G – C – D', ch: [[7, ''], [0, ''], [2, ''], [7, '']], level: 1 },
  { name: 'Pop-Klassiker: G – D – Em – C', ch: [[7, ''], [2, ''], [4, 'm'], [0, '']], level: 1 },
  { name: '50er: C – Am – F – G', ch: [[0, ''], [9, 'm'], [5, ''], [7, '']], level: 2 },
  { name: 'Moll-Ballade: Am – F – C – G', ch: [[9, 'm'], [5, ''], [0, ''], [7, '']], level: 2 },
  { name: 'D – A – Bm – G', ch: [[2, ''], [9, ''], [11, 'm'], [7, '']], level: 2 },
  { name: '12-Takt-Blues in A', ch: [[9, '7'], [9, '7'], [9, '7'], [9, '7'], [2, '7'], [2, '7'], [9, '7'], [9, '7'], [4, '7'], [2, '7'], [9, '7'], [4, '7']], level: 2 },
  { name: 'Jazz ii–V–I in C', ch: [[2, 'm7'], [7, '7'], [0, 'maj7'], [0, 'maj7']], level: 3 },
  { name: 'Andalusisch: Am – G – F – E', ch: [[9, 'm'], [7, ''], [5, ''], [4, '']], level: 3 },
  { name: 'Barré-Training: F – Bb – C – Dm', ch: [[5, ''], [10, ''], [0, ''], [2, 'm']], level: 3 },
];
export const LESSONS = [
  { id: 'l1', level: 1, title: 'Die ersten Akkorde', text: 'Greife jeden Akkord, schlage alle Saiten (außer ×) an und lass sie klingen. Cantoro hört zu und hakt ab, wenn der Akkord sauber klingt.', chords: [[4, 'm'], [9, 'm'], [0, ''], [7, ''], [2, ''], [4, ''], [9, '']] },
  { id: 'l2', level: 1, title: 'Akkordwechsel', text: 'Wechsle zwischen den beiden Akkorden so oft du kannst – sauber vor schnell. Ziel für den Anfang: 30 Wechsel pro Minute.', pairs: [[[4, 'm'], [9, 'm']], [[7, ''], [0, '']], [[2, ''], [9, '']], [[0, ''], [9, 'm']], [[7, ''], [2, '']], [[4, ''], [9, '']]] },
  { id: 'l3', level: 1, title: 'Schlagmuster & Rhythmus', text: 'Die rechte Hand schwingt gleichmäßig auf und ab – leere Felder sind Luftschläge. Starte langsam mit dem Metronom.', strums: ['whole', 'quarters', 'eighths', 'pop'] },
  { id: 'l4', level: 2, title: 'Lieder-Begleitung', text: 'Spiele die Akkordfolge mit Schlagmuster im Tempo mit. Jeder Takt wird geprüft.', progs: [1, 2, 3, 4, 5] },
  { id: 'l5', level: 2, title: 'Barré-Akkorde', text: 'Zeigefinger flach über alle Saiten, Daumen hinter dem Hals mittig. Erst F, dann Hm und B – dicht hinter den Bundstab drücken.', chords: [[5, ''], [11, 'm'], [10, ''], [0, 'm'], [7, 'm']] },
  { id: 'l6', level: 2, title: 'Septakkorde & Blues', text: 'Septakkorde klingen bluesig. Danach: 12-Takt-Blues in A mitspielen.', chords: [[9, '7'], [2, '7'], [4, '7'], [11, '7'], [7, '7'], [0, '7']], progs: [6] },
  { id: 'l7', level: 3, title: 'Zupfmuster', text: 'p = Daumen (Bass), i = Zeige-, m = Mittel-, a = Ringfinger. Der Daumen spielt die tiefste Saite des Akkords.', picks: ['arp', 'ballad', 'travis', 'pinch'] },
  { id: 'l8', level: 3, title: 'Tonleitern & Melodie', text: 'Spiele die markierten Töne von tief nach hoch – Cantoro prüft jeden Ton über das Mikrofon.', scales: [['pentaMin', 9, 5], ['major', 0, 0], ['pentaMin', 4, 0], ['blues', 9, 5]] },
  { id: 'l9', level: 3, title: 'Jazz & Moll-Kadenzen', text: 'Erweiterte Akkorde mit Barré- und A-Form-Griffen.', chords: [[2, 'm7'], [7, '7'], [0, 'maj7'], [9, 'm7'], [4, 'm7b5']], progs: [7, 8, 9] },
];
// scale notes on the fretboard within a position (frets pos..pos+4), low -> high
export function scaleRun(scale, rootPc, pos, tuning = STD) {
  const iv = SCALES[scale].iv.map((i) => (rootPc + i) % 12);
  const out = [];
  tuning.forEach((open, s) => {
    for (let f = pos; f <= pos + 4; f++) { if (f < 0) continue; const m = open + f; if (iv.includes(m % 12)) out.push({ s, f, m }); }
  });
  // remove duplicates of the same pitch on the next string (keep lower position)
  const seen = new Set();
  return out.sort((a, b) => a.m - b.m || a.f - b.f).filter((x) => { if (seen.has(x.m)) return false; seen.add(x.m); return true; });
}
