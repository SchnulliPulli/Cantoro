// Cantoro guitar songbook (public-domain songs) and the step-by-step guitar course.
// Song lines: bars separated by "|", chords in [..] in front of the syllable where they start.
// A bar with two chords is split evenly; a bar without a chord keeps the previous one.

const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11, H: 11 };
// "G7" -> [7, '7'], "Bb" -> [10, ''], "F#m" -> [6, 'm']
export function parseSongChord(s) {
  const m = /^([A-H])([#b]?)(.*)$/.exec(s.trim());
  if (!m) return null;
  let r = PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  return [(r + 12) % 12, m[3] || ''];
}

// -> [{bars: [{segs: [{chord: [r,t]|null, text}]}]}] plus a flat bar list
export function parseSong(song) {
  const lines = [];
  const bars = [];
  let last = null;
  for (const raw of song.lines) {
    let parts = raw.split('|');
    if (raw.trim().startsWith('|')) parts = parts.slice(1);
    if (raw.trim().endsWith('|')) parts = parts.slice(0, -1);
    const lineBars = [];
    for (const p of parts) {
      const segs = [];
      const re = /\[([^\]]+)\]/g;
      let m, pos = 0, cur = null;
      const pre = [];
      while ((m = re.exec(p))) {
        const before = p.slice(pos, m.index);
        if (cur) cur.text += before; else pre.push(before);
        cur = { chord: parseSongChord(m[1]), text: '' };
        segs.push(cur);
        pos = m.index + m[0].length;
      }
      const rest = p.slice(pos);
      if (cur) cur.text += rest; else pre.push(rest);
      const preText = pre.join('');
      if (preText.trim() || !segs.length) segs.unshift({ chord: null, text: preText, carry: last });
      for (const s of segs) { s.text = s.text.replace(/\s+/g, ' ').trim(); if (s.chord) last = s.chord; }
      const bar = { segs, idx: bars.length };
      // chords that sound in this bar, with their share of the bar
      const sounding = segs.filter((s) => s.chord);
      bar.chords = sounding.length ? sounding.map((s) => s.chord) : [];
      if (segs[0] && !segs[0].chord && segs[0].carry) bar.chords.unshift(segs[0].carry);
      if (!bar.chords.length && last) bar.chords = [last];
      lineBars.push(bar);
      bars.push(bar);
    }
    lines.push({ bars: lineBars });
  }
  return { lines, bars };
}

// chord at a given position in a bar (0..1)
export function chordInBar(bar, frac) {
  if (!bar.chords.length) return null;
  return bar.chords[Math.min(bar.chords.length - 1, Math.floor(frac * bar.chords.length))];
}

export const SONGS = [
  {
    id: 'jakob', title: 'Bruder Jakob', by: 'Volkslied (Kanon)', level: 1, bpm: 84, beats: 4, strum: 'quarters', key: 'C',
    tip: 'Fast nur C-Dur – konzentrier dich auf gleichmäßige Abschläge. Am Ende kommt kurz G dazu.',
    lines: [
      '| [C]Bru-der Ja-kob, | Bru-der Ja-kob, | schläfst du noch, | schläfst du noch? |',
      '| Hörst du nicht die Glo-cken? | Hörst du nicht die Glo-cken? | [C]Ding, dang, [G]dong, | [C]ding, dang, [G]dong. | [C] |',
    ],
  },
  {
    id: 'entchen', title: 'Alle meine Entchen', by: 'Volkslied', level: 1, bpm: 80, beats: 4, strum: 'quarters', key: 'C',
    tip: 'Zwei Akkorde: C und G. Wechsle schon auf der letzten Zählzeit vorher.',
    lines: [
      '| [C]Al-le mei-ne Ent-chen | schwim-men auf dem See, | schwim-men auf dem See. |',
      '| [G]Köpf-chen in das [C]Was-ser, | [G]Schwänz-chen in die [C]Höh. |',
    ],
  },
  {
    id: 'hejo', title: 'Hejo, spann den Wagen an', by: 'Volkslied (Kanon)', level: 1, bpm: 76, beats: 4, strum: 'quarters', key: 'Am',
    tip: 'Am und G wechseln sich jeden halben Takt ab – ideal für schnelle Wechsel. Der Ringfinger kann beim Wechsel liegen bleiben.',
    lines: [
      '| [Am]He-jo, [G]spann den | [Am]Wa-gen [G]an! |',
      '| [Am]Sieh, der Wind treibt [G]Re-gen | [Am]ü-bers [G]Land. |',
      '| [Am]Hol die gold-nen [G]Gar-ben, | [Am]hol die gold-nen [G]Gar-ben. | [Am] |',
    ],
  },
  {
    id: 'topf', title: 'Wenn der Topf aber nun ein Loch hat', by: 'Volkslied', level: 1, bpm: 92, beats: 4, strum: 'quarters', key: 'C',
    tip: 'Ein Duett: eine Person singt Heinrich, die andere Liese. Akkorde: C und G.',
    lines: [
      '| [C]Wenn der Topf a-ber nun ein | Loch hat, lie-ber | [G]Hein-rich, lie-ber | [C]Hein-rich? |',
      '| [C]Stopf es zu, lie-be, | lie-be Lie-se, lie-be | [G]Lie-se, stopf\'s | [C]zu! |',
    ],
  },
  {
    id: 'kumbaya', title: 'Kumbaya', by: 'Spiritual (trad.)', level: 2, bpm: 72, beats: 4, strum: 'folk', key: 'G',
    tip: 'Das klassische Lagerfeuer-Trio G – C – D. Weitere Strophen: „Someone’s singing, Lord …“, „Someone’s praying, Lord …“.',
    lines: [
      '| [G]Kum-ba- | [C]ya, my Lord, | [G]kum-ba- | ya. |',
      '| [G]Kum-ba- | [C]ya, my Lord, | [D]kum-ba- | ya. |',
      '| [G]Kum-ba- | [C]ya, my Lord, | [G]kum-ba- | ya, |',
      '| [C]O | [G]Lord, | [D]kum-ba- | [G]ya. |',
    ],
  },
  {
    id: 'swinglow', title: 'Swing Low, Sweet Chariot', by: 'Spiritual (trad.)', level: 2, bpm: 70, beats: 4, strum: 'pop', key: 'G',
    tip: 'Der Pop-Schlag ↓ ↓↑ ↑↓↑ passt gut. Lass die Hand auch bei Luftschlägen weiterschwingen.',
    lines: [
      '| [G]Swing low, | sweet [C]char-i- | [G]ot, | |',
      '| com-in\' for to car-ry me | [D]home. | | |',
      '| [G]Swing low, | sweet [C]char-i- | [G]ot, | |',
      '| com-in\' for to | [D]car-ry me | [G]home. | |',
    ],
  },
  {
    id: 'michael', title: 'Michael, Row the Boat Ashore', by: 'Spiritual (trad.)', level: 2, bpm: 84, beats: 4, strum: 'folk', key: 'C',
    tip: 'C, F und G – das F wird hier vereinfacht (kleines F ohne Barré) gegriffen.',
    lines: [
      '| [C]Mi-chael, row the | boat a- | [F]shore, hal- | [C]le-lu- | [G]jah. |',
      '| [C]Mi-chael, row the | boat a- | [F]shore, hal- | [C]le-[G]lu- | [C]jah. |',
    ],
  },
  {
    id: 'susanna', title: 'Oh! Susanna', by: 'Stephen Foster, 1848', level: 2, bpm: 96, beats: 4, strum: 'folk', key: 'C',
    tip: 'Fröhlich und zügig. Der Refrain beginnt mit F – greif es früh genug.',
    lines: [
      '| I [C]come from A-la- | ba-ma with a | ban-jo on my | [G]knee, I\'m |',
      '| [C]go-in\' to Lou- | si-a-na, my | [C]true love [G]for to | [C]see. |',
      '| [F]Oh, Su- | [C]san-na, oh | don\'t you cry for | [G]me, for I |',
      '| [C]come from A-la- | ba-ma with a | [C]ban-jo [G]on my | [C]knee. |',
    ],
  },
  {
    id: 'saints', title: 'When the Saints Go Marching In', by: 'Spiritual (trad.)', level: 2, bpm: 104, beats: 4, strum: 'eighths', key: 'G',
    tip: 'G7 führt zu C – achte darauf, dass der kleine Finger beim G7 auf der hohen e-Saite im 1. Bund liegt.',
    lines: [
      '| [G]Oh when the | saints | go march-ing | in, |',
      '| oh when the | saints go | march-ing | [D]in, |',
      '| oh Lord, I | [G]want to | [G7]be in that | [C]num-ber, |',
      '| when the | [G]saints go | [D]march-ing | [G]in. |',
    ],
  },
  {
    id: 'birthday', title: 'Happy Birthday', by: 'Mildred J. & Patty S. Hill (gemeinfrei)', level: 2, bpm: 96, beats: 3, strum: 'waltz', key: 'G',
    tip: 'Ein ¾-Takt: zähle 1-2-3 und betone die Eins. Statt „Name“ den Namen einsetzen.',
    lines: [
      '| [G]Hap-py birth-day | [D]to you, hap-py | birth-day to | [G]you, hap-py |',
      '| [G7]birth-day, dear | [C]Na-me, hap-py | [G]birth-day | [D]to | [G]you. |',
    ],
  },
  {
    id: 'auldlang', title: 'Auld Lang Syne', by: 'Robert Burns (Text), Volksweise', level: 2, bpm: 76, beats: 4, strum: 'folk', key: 'G',
    tip: 'Ruhig und getragen. Im letzten Takt der Zeile wechseln C und D innerhalb eines Taktes.',
    lines: [
      '| [G]Should auld ac- | quain-tance be for- | [D]got, and | [G]nev-er brought to | [C]mind? |',
      '| [G]Should auld ac- | quain-tance be for- | [D]got, and | [C]days of [D]auld lang | [G]syne? |',
    ],
  },
  {
    id: 'amazing', title: 'Amazing Grace', by: 'John Newton (Text, 1779), Volksweise', level: 3, bpm: 76, beats: 3, strum: 'waltz', key: 'G',
    tip: 'Mit G7 und Em. Der Auftakt „A-“ wird ohne Akkord gesungen – der erste Schlag kommt auf „ma“.',
    lines: [
      '| A- | [G]ma-zing | [G7]grace, how | [C]sweet the | [G]sound, that |',
      '| saved a | wretch like | [D]me. I | |',
      '| [G]once was | [G7]lost, but | [C]now am | [G]found, was |',
      '| [Em]blind, but | [D]now I | [G]see. | |',
    ],
  },
  {
    id: 'stille', title: 'Stille Nacht', by: 'Franz X. Gruber / Joseph Mohr, 1818', level: 3, bpm: 84, beats: 3, strum: 'waltz', key: 'C',
    tip: 'Ruhiger Walzer – auch schön gezupft (Zupfmuster „Arpeggio“). F kann vereinfacht gegriffen werden.',
    lines: [
      '| [C]Stil-le | Nacht, | hei-li-ge | Nacht, |',
      '| [G]Al-les | schläft, | [C]ein-sam | wacht |',
      '| [F]nur das | trau-te | [C]hoch-hei-li-ge | Paar. |',
      '| [F]Hol-der | Kna-be im | [C]lo-cki-gen | Haar, |',
      '| [G]schlaf in | himm-li-scher | [C]Ruh, | |',
      '| [G]schlaf in | himm-li-scher | [C]Ruh. | |',
    ],
  },
  {
    id: 'risingsun', title: 'House of the Rising Sun', by: 'Volkslied (USA)', level: 3, bpm: 66, beats: 3, strum: 'pick:arp', key: 'Am',
    tip: 'Klassisch gezupft (Arpeggio, Daumen auf dem Basston). Jeder Akkord dauert einen Takt; E ist hier Dur.',
    lines: [
      '| [Am]There is a | [C]house in | [D]New Or- | [F]leans, they |',
      '| [Am]call the | [C]Ri-sing | [E]Sun, | [E] |',
      '| [Am]And it\'s | [C]been the | [D]ruin of | [F]ma-ny a poor |',
      '| [Am]boy, and | [E]God, I | [Am]know I\'m | [E]one. |',
    ],
  },
];

// ---------- the course: what to learn, in which order, with instructions ----------
// actions: {t:'tab', g:'board'|'chords'|'pad'|'songs'}, {t:'tune'}, {t:'lesson', id}, {t:'song', id}, {t:'pad', chords:[[r,t]], mode}
export const COURSE = [
  {
    id: 'c1', title: 'Die Gitarre kennenlernen', min: 5,
    text: 'Eine Gitarre hat sechs Saiten. Von der dicksten (tiefsten) zur dünnsten heißen sie <b>E – A – D – G – H – e</b>. Eselsbrücke: <i>„Eine Alte Dame Geht Heute einkaufen“</i>. Die Metallstäbchen auf dem Hals heißen <b>Bünde</b>; gezählt wird vom Sattel (oben am Kopf) aus: 1. Bund, 2. Bund …',
    tips: [
      'Finger der Greifhand: 1 = Zeigefinger, 2 = Mittelfinger, 3 = Ringfinger, 4 = kleiner Finger (Daumen = T).',
      'Griffbilder zeigen den Hals von vorne: links die tiefe E-Saite, oben der Sattel. ○ = Saite leer anschlagen, × = nicht anschlagen.',
      'Linkshänder: unter „Linkshänder“ werden alle Bilder gespiegelt.',
    ],
    actions: [{ t: 'tab', g: 'board', label: 'Griffbrett ansehen' }, { t: 'tab', g: 'chords', label: 'Griffbilder ansehen' }],
  },
  {
    id: 'c2', title: 'Haltung & Stimmen', min: 5,
    text: 'Setz dich aufrecht hin, die Gitarre liegt auf dem rechten Oberschenkel (Linkshänder: links), der Hals zeigt leicht nach oben. Die Greifhand ist locker, der Daumen liegt hinter dem Hals – ungefähr hinter dem Mittelfinger.',
    tips: [
      'Vor jedem Üben stimmen – eine verstimmte Gitarre klingt auch mit richtigen Griffen falsch.',
      'Im Stimmgerät die Saite anschlagen und am Wirbel drehen, bis der Zeiger in der Mitte steht und es grün wird.',
      'Plektrum: zwischen Daumen und Zeigefinger-Seite halten, nur die Spitze schaut 2–3 mm heraus.',
    ],
    actions: [{ t: 'tune', label: 'Gitarre stimmen' }],
  },
  {
    id: 'c3', title: 'Saiten sauber greifen', min: 10,
    text: 'Drück die Saite mit der <b>Fingerkuppe</b> kurz <b>hinter</b> dem Bundstäbchen herunter – nicht darauf und nicht mittig zwischen zwei Bünden. Der Finger steht senkrecht, damit er die Nachbarsaite nicht berührt.',
    tips: [
      'Spinnen-Übung: auf jeder Saite Bund 1-2-3-4 mit Finger 1-2-3-4, langsam und sauber.',
      'Schnarrt es? Näher an den Bundstab rücken oder etwas fester drücken.',
      'Am Anfang tun die Fingerkuppen weh – lieber täglich 10 Minuten als einmal pro Woche eine Stunde.',
    ],
    actions: [{ t: 'pad', mode: 'free', label: 'Im Griff-Trainer frei greifen' }, { t: 'tab', g: 'board', label: 'Töne auf dem Griffbrett' }],
  },
  {
    id: 'c4', title: 'Erste Akkorde: Em und Am', min: 15,
    text: 'Em braucht nur zwei Finger (2 und 3 im 2. Bund auf A- und D-Saite) – alle sechs Saiten klingen. Am greifst du mit drei Fingern; die tiefe E-Saite bleibt stumm. Beide Akkorde haben dieselbe Form, nur eine Saite versetzt.',
    tips: [
      'Erst im Griff-Trainer die Fingerposition lernen, dann an der echten Gitarre mit dem Mikrofon prüfen.',
      'Jede Saite einzeln anzupfen: klingt jede? Wenn nicht, Finger steiler stellen.',
    ],
    actions: [{ t: 'pad', chords: [[4, 'm'], [9, 'm']], mode: 'learn', label: 'Em & Am im Griff-Trainer' }, { t: 'lesson', id: 'l1', label: 'Mit Mikrofon prüfen' }],
  },
  {
    id: 'c5', title: 'Der Anschlag', min: 10,
    text: 'Die Schlaghand schwingt locker aus dem Handgelenk – wie beim Wassertropfen-Abschütteln. Abschlag ↓ = zum Boden, Aufschlag ↑ = zur Decke. Die Hand bewegt sich <b>immer</b> im Achtel-Rhythmus weiter, auch wenn sie die Saiten nicht trifft (Luftschlag).',
    tips: [
      'Beginne mit Vierteln ↓ ↓ ↓ ↓ zum Metronom, dann Achtel ↓↑↓↑.',
      'Lieber leise und gleichmäßig als laut und hektisch.',
    ],
    actions: [{ t: 'lesson', id: 'l3', label: 'Schlagmuster üben' }],
  },
  {
    id: 'c6', title: 'Akkordwechsel trainieren', min: 10,
    text: 'Wechsle langsam zwischen zwei Akkorden. Schau, welcher Finger liegen bleiben kann („Ankerfinger“) und bewege alle Finger gleichzeitig als Form. Erst sauber, dann schneller.',
    tips: [
      'Ziel am Anfang: 30 Wechsel pro Minute, später 60.',
      'Wechsle schon auf der letzten Zählzeit – ein kurzer Leerklang ist in Ordnung.',
    ],
    actions: [{ t: 'pad', chords: [[4, 'm'], [9, 'm']], mode: 'beat', label: 'Wechsel im Takt (Griff-Trainer)' }, { t: 'lesson', id: 'l2', label: '1-Minute-Wechsel' }],
  },
  {
    id: 'c7', title: 'Dein erstes Lied', min: 15,
    text: 'Mit zwei Akkorden kannst du schon begleiten. Starte mit „Hejo, spann den Wagen an“ (Am/G) oder „Bruder Jakob“ (fast nur C). Cantoro zählt ein, zeigt dir jeden Takt und spielt auf Wunsch mit.',
    tips: ['Zuerst langsam (60–70 %), Cantoro spielt mit. Dann ohne Begleitung, mit Mikrofon-Prüfung.', 'Singen und Spielen gleichzeitig ist eine eigene Übung – erst nur spielen, dann summen, dann singen.'],
    actions: [{ t: 'song', id: 'hejo', label: 'Hejo, spann den Wagen an' }, { t: 'song', id: 'jakob', label: 'Bruder Jakob' }],
  },
  {
    id: 'c8', title: 'G, C und D – das Lagerfeuer-Trio', min: 20,
    text: 'Mit G, C und D kannst du hunderte Lieder spielen. G mit Fingern 2-1-3 (oder 3-2-4 für schnellere Wechsel zu C), C mit 3-2-1, D mit 1-3-2 als kleines Dreieck auf den hohen Saiten.',
    tips: ['Bei D nur die vier hohen Saiten anschlagen, bei C nur fünf.', 'Übe die Wechsel G↔C und G↔D einzeln.'],
    actions: [{ t: 'pad', chords: [[7, ''], [0, ''], [2, '']], mode: 'learn', label: 'G, C, D im Griff-Trainer' }, { t: 'song', id: 'kumbaya', label: 'Kumbaya' }],
  },
  {
    id: 'c9', title: 'Rhythmus mit Pop- und Folk-Schlag', min: 15,
    text: 'Der Pop-Schlag ↓ ↓↑ ↑↓↑ (gezählt „1, 2 und, und 4 und“) klingt nach echter Begleitung. Die Hand schwingt durchgehend; auf „3“ ist ein Luftschlag.',
    tips: ['Erst mit einem Akkord, dann mit Wechseln.', 'Betone die 1 und die 3 leicht.'],
    actions: [{ t: 'lesson', id: 'l3', label: 'Schlagmuster' }, { t: 'song', id: 'swinglow', label: 'Swing Low, Sweet Chariot' }],
  },
  {
    id: 'c10', title: 'Septakkorde: G7, D7, A7, E7', min: 15,
    text: 'Septakkorde klingen „unfertig“ und wollen weiter – zum Beispiel G7 nach C. Sie sind oft leichter als gedacht.',
    tips: ['G7: wie G, aber der Ton auf der hohen e-Saite im 1. statt 3. Bund.', 'E7: wie E, nur den Ringfinger weglassen.'],
    actions: [{ t: 'lesson', id: 'l6', label: 'Septakkorde & Blues' }, { t: 'song', id: 'saints', label: 'When the Saints' }, { t: 'song', id: 'susanna', label: 'Oh! Susanna' }],
  },
  {
    id: 'c11', title: 'Der ¾-Takt', min: 10,
    text: 'Walzer und viele Volkslieder stehen im ¾-Takt: 1-2-3, 1-2-3. Schlagmuster: ↓ auf 1, dann ↓↑ ↓↑.',
    tips: ['Die Eins etwas betonen – dann „schwingt“ der Walzer.'],
    actions: [{ t: 'song', id: 'birthday', label: 'Happy Birthday' }, { t: 'song', id: 'amazing', label: 'Amazing Grace' }],
  },
  {
    id: 'c12', title: 'Zupfen mit den Fingern', min: 20,
    text: 'Beim Zupfen spielt der Daumen (p) den Basston – die tiefste Saite des Akkords –, Zeige-, Mittel- und Ringfinger (i, m, a) spielen G-, H- und e-Saite. Die Hand bleibt ruhig über dem Schallloch.',
    tips: ['Zuerst nur den Daumen im Wechsel mit allen drei Fingern zusammen.', 'Dann das Arpeggio p-i-m-a-m-i.'],
    actions: [{ t: 'lesson', id: 'l7', label: 'Zupfmuster' }, { t: 'song', id: 'risingsun', label: 'House of the Rising Sun' }, { t: 'song', id: 'stille', label: 'Stille Nacht' }],
  },
  {
    id: 'c13', title: 'Barré: der F-Akkord', min: 20,
    text: 'Beim Barré drückt der Zeigefinger flach über alle Saiten. Tipp: leicht auf die Daumenseite drehen, der Daumen liegt mittig hinter dem Hals, der Ellbogen hängt locker. Kraft kommt auch aus dem Zug des Arms, nicht nur aus dem Daumen.',
    tips: ['Erst das „kleine F“ (nur vier Saiten), dann das große.', 'Jede Saite einzeln prüfen – schnarrende Saiten liegen meist in einer Hautfalte des Zeigefingers.'],
    actions: [{ t: 'pad', chords: [[5, ''], [11, 'm'], [10, '']], mode: 'learn', label: 'Barré im Griff-Trainer' }, { t: 'lesson', id: 'l5', label: 'Barré mit Mikrofon prüfen' }],
  },
  {
    id: 'c14', title: 'Melodie & Improvisation', min: 15,
    text: 'Die Moll-Pentatonik (5 Töne) ist die Tonleiter für Blues, Rock und erste Soli: Fast jeder Ton passt. Lerne die Form in der 5. Lage (A-Moll) und spiele sie zum 12-Takt-Blues.',
    tips: ['Ein Finger pro Bund – Zeigefinger im 5. Bund.', 'Kurze Motive wiederholen statt schnell zu rennen.'],
    actions: [{ t: 'lesson', id: 'l8', label: 'Tonleitern' }, { t: 'tab', g: 'board', label: 'Pentatonik auf dem Griffbrett' }],
  },
];
