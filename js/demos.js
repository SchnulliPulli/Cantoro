// Built-in practice pieces (public domain melodies, simple arrangements) in compact notation.
export const DEMOS = [
  {
    id: 'entchen', title: 'Alle meine Entchen', composer: 'Volkslied', tempo: 96, time: '4/4', key: 0, level: 'Anfänger',
    staves: [
      { clef: 'G', music: 'C4q D4q E4q F4q | G4h G4h | A4q A4q A4q A4q | G4w | A4q A4q A4q A4q | G4w | F4q F4q F4q F4q | E4h E4h | D4q D4q D4q D4q | C4w' },
      { clef: 'F', music: 'C3w | E3h C3h | F3w | C3w | F3w | C3w | F3w | C3w | G2w | C3w' },
    ],
  },
  {
    id: 'ode', title: 'Ode an die Freude', composer: 'L. v. Beethoven (Thema)', tempo: 100, time: '4/4', key: 0, level: 'Anfänger',
    staves: [
      { clef: 'G', music: 'E4q E4q F4q G4q | G4q F4q E4q D4q | C4q C4q D4q E4q | E4q. D4e D4h | E4q E4q F4q G4q | G4q F4q E4q D4q | C4q C4q D4q E4q | D4q. C4e C4h' },
      { clef: 'F', music: 'C3+G3w | G2+G3w | C3+G3w | G2+G3h C3+G3h | C3+G3w | G2+G3w | C3+G3w | G2+G3h C3+E3h' },
    ],
  },
  {
    id: 'elise', title: 'Für Elise (Anfang)', composer: 'L. v. Beethoven', tempo: 66, time: '3/8', key: 0, pickup: true, level: 'Mittel',
    staves: [
      { clef: 'G', music: 'E5s D#5s | E5s D#5s E5s B4s D5s C5s | A4e rs C4s E4s A4s | B4e rs E4s G#4s B4s | C5e rs E4s E5s D#5s | E5s D#5s E5s B4s D5s C5s | A4e rs C4s E4s A4s | B4e rs E4s C5s B4s | A4q.' },
      { clef: 'F', music: 're | rq. | A2s E3s A3s rs re | E2s E3s G#3s rs re | A2s E3s A3s rs re | rq. | A2s E3s A3s rs re | E2s E3s G#3s rs re | A2s E3s A3s rs re' },
    ],
  },
  {
    id: 'menuett', title: 'Menuett in G (vereinfacht)', composer: 'Chr. Petzold', tempo: 110, time: '3/4', key: 1, level: 'Mittel',
    staves: [
      { clef: 'G', music: 'D5q G4e A4e B4e C5e | D5q G4q G4q | E5q C5e D5e E5e F#5e | G5q G4q G4q | C5q D5e C5e B4e A4e | B4q C5e B4e A4e G4e | F#4q G4e A4e B4e G4e | A4h.' },
      { clef: 'F', music: 'G3+B3h A3q | B3h. | C4h. | B3h. | A3h. | G3h. | D3+A3h B3q | D3+F#3h.' },
    ],
  },
  {
    id: 'choral', title: 'Übungschoral (SATB)', composer: 'WebPiano', tempo: 72, time: '4/4', key: 0, level: 'Chor',
    parts: [
      { name: 'Sopran', abbr: 'S.', staves: [0] }, { name: 'Alt', abbr: 'A.', staves: [1] },
      { name: 'Tenor', abbr: 'T.', staves: [2] }, { name: 'Bass', abbr: 'B.', staves: [3] },
    ],
    staves: [
      { clef: 'G', music: 'E5h F5h | D5h E5h | C5h D5h | B4h C5h | A4h B4h | B4h C5h | A4h B4h | C5w' },
      { clef: 'G', music: 'G4h A4h | G4h G4h | A4h A4h | G4h G4h | F4h G4h | G4h A4h | F4h G4h | G4w' },
      { clef: 'G8', music: 'C4h C4h | D4h C4h | E4h F4h | D4h E4h | C4h D4h | E4h E4h | D4h D4h | E4w' },
      { clef: 'F', music: 'C3h F2h | G2h C3h | A2h D3h | G2h C3h | F2h G2h | E2h A2h | D3h G2h | C3w' },
    ],
  },
];
