// Note naming, chord recognition, intervals.

const NAMES = {
  en: ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'],
  de: ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B', 'H'],
  solfege: ['Do', 'Do♯', 'Re', 'Mi♭', 'Mi', 'Fa', 'Fa♯', 'Sol', 'La♭', 'La', 'Si♭', 'Si'],
};

export const isBlack = (m) => [1, 3, 6, 8, 10].includes(((m % 12) + 12) % 12);

export function pcName(pc, naming = 'de') {
  return (NAMES[naming] || NAMES.de)[((pc % 12) + 12) % 12];
}

export function noteName(midi, naming = 'de', withOctave = true) {
  const n = pcName(midi % 12, naming);
  return withOctave ? n + (Math.floor(midi / 12) - 1) : n;
}

export const INTERVALS = [
  'Prime', 'kleine Sekunde', 'große Sekunde', 'kleine Terz', 'große Terz', 'Quarte',
  'Tritonus', 'Quinte', 'kleine Sexte', 'große Sexte', 'kleine Septime', 'große Septime', 'Oktave',
];

const CHORDS = [
  [[0, 4, 7], ''], [[0, 3, 7], 'm'], [[0, 3, 6], 'dim'], [[0, 4, 8], '+'],
  [[0, 2, 7], 'sus2'], [[0, 5, 7], 'sus4'],
  [[0, 4, 7, 10], '7'], [[0, 4, 7, 11], 'maj7'], [[0, 3, 7, 10], 'm7'], [[0, 3, 6, 10], 'm7♭5'],
  [[0, 3, 6, 9], 'dim7'], [[0, 4, 7, 9], '6'], [[0, 3, 7, 9], 'm6'], [[0, 2, 4, 7], 'add9'],
  [[0, 3, 7, 11], 'm(maj7)'], [[0, 4, 10], '7'], [[0, 4, 11], 'maj7'], [[0, 3, 10], 'm7'],
  [[0, 5, 7, 10], '7sus4'], [[0, 2, 4, 7, 10], '9'], [[0, 2, 4, 7, 11], 'maj9'], [[0, 2, 3, 7, 10], 'm9'],
  [[0, 7], '5'],
];

export function chordName(midis, naming = 'de') {
  if (!midis.length) return '';
  const sorted = [...midis].sort((a, b) => a - b);
  if (sorted.length === 1) return noteName(sorted[0], naming);
  const pcs = [...new Set(sorted.map((m) => m % 12))];
  const bass = sorted[0] % 12;
  if (sorted.length === 2) {
    const iv = sorted[1] - sorted[0];
    const r = iv % 12;
    return (r === 0 ? 'Oktave' : INTERVALS[r]) + (iv > 12 ? ' (+Okt.)' : '');
  }
  if (pcs.length === 1) return pcName(bass, naming) + ' (Oktaven)';
  const candidates = [bass, ...pcs.filter((p) => p !== bass)];
  for (const root of candidates) {
    const set = pcs.map((p) => (p - root + 12) % 12).sort((a, b) => a - b);
    for (const [tpl, suf] of CHORDS) {
      if (tpl.length === set.length && tpl.every((x, i) => x === set[i])) {
        let n = pcName(root, naming);
        if (naming === 'de' && suf === 'm') n = n.toLowerCase().replace('♭', '♭') + '-Moll';
        else if (naming === 'de' && suf === '') n = n + '-Dur';
        else n += suf;
        if (root !== bass) n += ' / ' + pcName(bass, naming);
        return n;
      }
    }
  }
  return sorted.map((m) => noteName(m, naming, false)).join(' · ');
}
