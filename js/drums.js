// Cantoro percussion: General MIDI drum number <-> place on the staff, notehead and hand/foot voice.
// In a staff with the percussion clef a note's m is the drum number (36 = bass drum …), not a pitch.
export const DRUMS = [
  { m: 49, id: 'crash', name: 'Crash-Becken', short: 'Crash', step: 'A', oct: 5, head: 'x', foot: 0 },
  { m: 57, name: 'Crash-Becken 2', short: 'Crash 2', step: 'B', oct: 5, head: 'x', foot: 0 },
  { m: 55, name: 'Splash-Becken', short: 'Splash', step: 'C', oct: 6, head: 'x', foot: 0 },
  { m: 52, name: 'China-Becken', short: 'China', step: 'C', oct: 6, head: 'circle-x', foot: 0 },
  { m: 42, name: 'Hi-Hat geschlossen', short: 'Hi-Hat', step: 'G', oct: 5, head: 'x', foot: 0 },
  { m: 46, name: 'Hi-Hat offen', short: 'HH offen', step: 'G', oct: 5, head: 'circle-x', foot: 0 },
  { m: 51, name: 'Ride-Becken', short: 'Ride', step: 'F', oct: 5, head: 'x', foot: 0 },
  { m: 53, name: 'Ride-Glocke', short: 'Glocke', step: 'F', oct: 5, head: 'diamond', foot: 0 },
  { m: 56, name: 'Cowbell', short: 'Cowbell', step: 'E', oct: 5, head: 'triangle', foot: 0 },
  { m: 50, name: 'Hohes Tom', short: 'Tom hoch', step: 'E', oct: 5, head: 'normal', foot: 0 },
  { m: 47, name: 'Mittleres Tom', short: 'Tom mitte', step: 'D', oct: 5, head: 'normal', foot: 0 },
  { m: 38, name: 'Snare (kleine Trommel)', short: 'Snare', step: 'C', oct: 5, head: 'normal', foot: 0 },
  { m: 37, name: 'Snare Rimshot / Sidestick', short: 'Rim', step: 'C', oct: 5, head: 'x', foot: 0 },
  { m: 39, name: 'Klatschen', short: 'Klatschen', step: 'C', oct: 5, head: 'diamond', foot: 0 },
  { m: 54, name: 'Tamburin', short: 'Tamburin', step: 'B', oct: 4, head: 'triangle', foot: 0 },
  { m: 70, name: 'Shaker', short: 'Shaker', step: 'B', oct: 4, head: 'x', foot: 0 },
  { m: 43, name: 'Standtom', short: 'Standtom', step: 'A', oct: 4, head: 'normal', foot: 0 },
  { m: 63, name: 'Conga', short: 'Conga', step: 'G', oct: 4, head: 'normal', foot: 0 },
  { m: 36, name: 'Bassdrum (große Trommel)', short: 'Bassdrum', step: 'F', oct: 4, head: 'normal', foot: 1 },
  { m: 44, name: 'Hi-Hat mit dem Fuß', short: 'HH Fuß', step: 'D', oct: 4, head: 'x', foot: 1 },
];
const SAME = { 35: 36, 40: 38, 41: 43, 45: 47, 48: 50, 59: 51, 62: 63, 64: 63, 69: 70, 82: 70 };
const BY = new Map(DRUMS.map((d) => [d.m, d]));
export const drumOf = (m) => BY.get(m) || BY.get(SAME[m]) || null;
export const drumName = (m) => { const d = drumOf(m); return d ? d.name : `Schlagzeug ${m}`; };
/** in the steps of the player a drum is its number + DRUM, so that it is never taken for a piano key */
export const DRUM = 1000;
/** a pad may send numbers the kit does not draw: the nearest relative */
export const kitDrum = (m) => { const d = drumOf(m); return d ? d.m : null; };
/** played instead of written: the same drum in another way of striking it counts */
const KIN = [[42, 46, 44], [38, 37], [49, 57, 55, 52], [51, 53], [50, 47, 43]];
export const drumLike = (want, got) => { const a = kitDrum(want) || want, b = kitDrum(got) || got; return a === b || KIN.some((k) => k.includes(a) && k.includes(b)); };
const ORD = 'CDEFGAB';
export const drumIdx = (d) => d.oct * 7 + ORD.indexOf(d.step);
// height on the staff in steps (unknown numbers: the pitch itself, as in older pieces)
const PCI = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
export const drumHeight = (m) => { const d = drumOf(m); return d ? drumIdx(d) : (Math.floor(m / 12) - 1) * 7 + PCI[((m % 12) + 12) % 12]; };
// the drum at a height; several share a line: the one used last wins, then the usual one
const USUAL = [38, 42, 36, 51, 50, 47, 43, 49, 44, 57, 55, 54, 63];
export function drumAt(idx, prefer = null) {
  const near = DRUMS.slice().sort((a, b) => Math.abs(drumIdx(a) - idx) - Math.abs(drumIdx(b) - idx)), best = Math.abs(drumIdx(near[0]) - idx);
  const c = near.filter((d) => Math.abs(drumIdx(d) - idx) === best);
  return (c.find((d) => d.m === prefer) || c.sort((a, b) => (USUAL.indexOf(a.m) + 99) % 99 - (USUAL.indexOf(b.m) + 99) % 99)[0]).m;
}
// from a file without drum numbers: place and notehead
export function drumFrom(step, oct, head) {
  const h = head === 'cross' ? 'x' : head === 'circle-x' || head === 'x' || head === 'diamond' || head === 'triangle' ? head : 'normal';
  const idx = oct * 7 + ORD.indexOf(step);
  const at = DRUMS.filter((d) => drumIdx(d) === idx);
  const hit = at.find((d) => d.head === h) || at[0];
  if (hit) return hit.m;
  const same = DRUMS.filter((d) => d.head === h);
  return (same.length ? same : DRUMS).slice().sort((a, b) => Math.abs(drumIdx(a) - idx) - Math.abs(drumIdx(b) - idx))[0].m;
}
// arrow keys and dragging: the next drum up or down
const LADDER = DRUMS.slice().sort((a, b) => drumIdx(a) - drumIdx(b) || DRUMS.indexOf(b) - DRUMS.indexOf(a)).map((d) => d.m);
export function drumShift(m, steps) {
  const d = drumOf(m), i = d ? LADDER.indexOf(d.m) : LADDER.indexOf(drumAt(drumHeight(m)));
  return LADDER[Math.max(0, Math.min(LADDER.length - 1, i + steps))];
}
export const DRUM_LETTER = { C: 38, D: 47, E: 50, F: 36, G: 42, A: 43, B: 49 };
// for formats without percussion: the drawn place as an ordinary pitch
export const drumPitch = (m) => { const d = drumOf(m); return d ? (d.oct + 1) * 12 + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[d.step] : m; };

// patterns for the grid: [drum, steps …] in 1/16 (or triplet eighths) of one bar
export const GROOVES = {
  rock: { name: 'Rock', div: 12, len: 192, h: { 42: [0, 2, 4, 6, 8, 10, 12, 14], 38: [4, 12], 36: [0, 8, 10] } },
  rock2: { name: 'Rock mit Ride', div: 12, len: 192, h: { 51: [0, 2, 4, 6, 8, 10, 12, 14], 38: [4, 12], 36: [0, 2, 8, 10] } },
  half: { name: 'Rock, halbes Tempo', div: 12, len: 192, h: { 42: [0, 2, 4, 6, 8, 10, 12, 14], 38: [8], 36: [0, 6, 14] } },
  pop: { name: 'Pop-Ballade', div: 12, len: 192, h: { 42: [0, 2, 4, 6, 8, 10, 12, 14], 37: [4, 12], 36: [0, 7, 8] } },
  dance: { name: 'Disco', div: 12, len: 192, h: { 46: [2, 6, 10, 14], 38: [4, 12], 36: [0, 4, 8, 12] } },
  funk: { name: 'Funk', div: 12, len: 192, h: { 42: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], 38: [4, 12, 15], 36: [0, 3, 6, 10] } },
  funk2: { name: 'Funk mit Ghost Notes', div: 12, len: 192, h: { 42: [0, 2, 4, 6, 8, 10, 12, 14], 38: [4, 12], 36: [0, 3, 10] }, gh: { 38: [7, 9, 15] }, acc: { 38: [4, 12] } },
  hip: { name: 'Hip-Hop', div: 12, len: 192, h: { 42: [0, 2, 4, 6, 8, 10, 12, 14], 38: [4, 12], 36: [0, 7, 9, 10] } },
  shuffle: { name: 'Shuffle', div: 16, len: 192, h: { 42: [0, 2, 3, 5, 6, 8, 9, 11], 38: [3, 9], 36: [0, 6] } },
  swing: { name: 'Swing', div: 16, len: 192, h: { 51: [0, 3, 5, 6, 9, 11], 44: [3, 9] } },
  blues: { name: 'Blues (Zwölfachtel-Gefühl)', div: 16, len: 192, h: { 42: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], 38: [3, 9], 36: [0, 5, 6] } },
  country: { name: 'Country (Train Beat)', div: 12, len: 192, h: { 38: [2, 6, 10, 14], 36: [0, 4, 8, 12] }, gh: { 38: [0, 1, 3, 4, 5, 7, 8, 9, 11, 12, 13, 15] }, acc: { 38: [2, 6, 10, 14] } },
  reggae: { name: 'Reggae (One Drop)', div: 12, len: 192, h: { 42: [0, 2, 4, 6, 8, 10, 12, 14], 37: [8], 36: [8] } },
  bossa: { name: 'Bossa nova', div: 12, len: 192, h: { 42: [0, 2, 4, 6, 8, 10, 12, 14], 37: [0, 3, 6, 10, 13], 36: [0, 6, 8, 14] } },
  samba: { name: 'Samba', div: 12, len: 192, h: { 51: [0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15], 37: [0, 3, 5, 8, 10, 13], 44: [4, 12], 36: [0, 3, 4, 7, 8, 11, 12, 15] } },
  chacha: { name: 'Cha-Cha-Cha', div: 12, len: 192, h: { 56: [0, 4, 8, 12], 37: [4], 47: [12, 14], 36: [0, 6, 8] } },
  walzer: { name: 'Walzer', div: 12, len: 144, h: { 42: [0, 4, 8], 38: [4, 8], 36: [0] } },
  jazzw: { name: 'Jazzwalzer', div: 16, len: 144, h: { 51: [0, 3, 5, 6], 44: [3], 36: [0] } },
  sechs: { name: '6/8-Takt', div: 12, len: 144, h: { 42: [0, 2, 4, 6, 8, 10], 38: [6], 36: [0, 10] } },
  marsch: { name: 'Marsch', div: 12, len: 96, h: { 38: [0, 2, 3, 4, 6], 36: [0, 4] } },
  polka: { name: 'Polka', div: 12, len: 96, h: { 42: [2, 6], 38: [2, 6], 36: [0, 4] } },
  fuenf: { name: '5/4-Takt', div: 12, len: 240, h: { 51: [0, 2, 4, 6, 8, 10, 12, 14, 16, 18], 38: [4, 16], 36: [0, 10, 12] } },
  sieben: { name: '7/8-Takt', div: 12, len: 168, h: { 42: [0, 2, 4, 6, 8, 10, 12], 38: [4, 10], 36: [0, 8] } },
};
// fills for the end of a bar: [step, drum, way of striking] in steps of div
const A = { acc: 1 }, G = { gh: 1 };
export const FILLS = {
  kurz: { name: 'Kurz: Snare und Tom (1 Schlag)', div: 12, len: 48, h: [[0, 38], [1, 38], [2, 47], [3, 43]] },
  halb: { name: 'Toms abwärts (2 Schläge)', div: 12, len: 96, h: [[0, 38], [1, 38], [2, 50], [3, 50], [4, 47], [5, 47], [6, 43], [7, 43]] },
  ganz: { name: 'Toms abwärts (4 Schläge)', div: 12, len: 192, h: [[0, 38, A], [1, 38], [2, 38], [3, 38], [4, 50, A], [5, 50], [6, 50], [7, 50], [8, 47, A], [9, 47], [10, 47], [11, 47], [12, 43, A], [13, 43], [14, 43], [15, 43]] },
  triolen: { name: 'Triolen (2 Schläge)', div: 16, len: 96, h: [[0, 38], [1, 50], [2, 47], [3, 38], [4, 47], [5, 43]] },
  wirbel: { name: 'Snare-Wirbel (2 Schläge)', div: 48, len: 96, h: [[0, 38, { roll: 3 }], [1, 38, { roll: 3 }]] },
  flams: { name: 'Flams (2 Schläge)', div: 24, len: 96, h: [[0, 38, { fl: 1 }], [1, 38, { fl: 1 }], [2, 47, { fl: 1 }], [3, 43, { fl: 1 }]] },
  fuss: { name: 'Hände und Fuß (2 Schläge)', div: 12, len: 96, h: [[0, 38, A], [1, 43], [2, 36], [3, 36], [4, 50, A], [5, 43], [6, 36], [7, 36]] },
  ghost: { name: 'Snare mit Ghost Notes (2 Schläge)', div: 12, len: 96, h: [[0, 38, A], [1, 38, G], [2, 38, G], [3, 38, A], [4, 38, G], [5, 38, G], [6, 38, A], [7, 38]] },
};
