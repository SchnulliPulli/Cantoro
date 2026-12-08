// Cantoro guitar teacher: placement, daily practice sessions built from the course,
// measurable tasks per course step, review of weak chords, and concrete feedback on a strummed chord.
import { STD, voicings, rootName, chordName, chordMatch, bestChords } from './guitar.js';
import { COURSE } from './songs.js';

const STR = ['E', 'A', 'D', 'G', 'H', 'e'];
const FINGER = ['', 'Zeigefinger', 'Mittelfinger', 'Ringfinger', 'kleiner Finger'];

// ---------- onboarding ----------
export const ONBOARD = [
  { id: 'level', q: 'Wie viel Gitarre spielst du schon?', opts: [['new', 'Noch nie', 'Wir fangen ganz vorne an – mit Saiten, Haltung und Stimmen.'], ['some', 'Ein paar Akkorde', 'Du kennst Em, Am oder G? Dann starten wir beim Akkordwechsel und ersten Liedern.'], ['songs', 'Ich begleite schon Lieder', 'Wir steigen bei Rhythmus, Septakkorden und Zupfen ein.']] },
  { id: 'type', q: 'Welche Gitarre hast du?', opts: [['nylon', 'Konzertgitarre (Nylonsaiten)', 'Weiche Saiten, breiter Hals – ideal zum Zupfen.'], ['steel', 'Westerngitarre (Stahlsaiten)', 'Kräftiger Klang, die Fingerkuppen brauchen anfangs etwas Gewöhnung.'], ['electric', 'E-Gitarre', 'Dünne Saiten, leicht zu greifen – für die Mikrofon-Prüfung den Verstärker clean und nicht zu leise einstellen.']] },
  { id: 'hand', q: 'Mit welcher Hand schlägst du die Saiten an?', opts: [['right', 'Rechts (Rechtshänder-Gitarre)', ''], ['left', 'Links (Linkshänder-Gitarre)', 'Alle Griffbilder und das Griffbrett werden gespiegelt.']] },
  { id: 'goal', q: 'Was möchtest du am liebsten können?', opts: [['songs', 'Lieder begleiten und singen', 'Schwerpunkt: Akkorde, Wechsel, Schlagmuster.'], ['pick', 'Schön zupfen', 'Schwerpunkt: Zupfmuster und ruhige Begleitungen.'], ['solo', 'Melodien und Solos', 'Schwerpunkt: Töne auf dem Griffbrett und Pentatonik.']] },
  { id: 'minutes', q: 'Wie viel Zeit hast du pro Tag?', opts: [['5', '5 Minuten', 'Kurz, aber täglich – das wirkt am besten.'], ['10', '10 Minuten', 'Ideal für den Anfang.'], ['20', '20 Minuten', 'Damit kommst du schnell voran.']] },
];
export function placement(level) {
  const done = {};
  const upto = level === 'songs' ? 9 : level === 'some' ? 6 : 0;
  COURSE.slice(0, upto).forEach((c) => { done[c.id] = true; });
  return done;
}
export const TYPE_TIPS = {
  nylon: 'Konzertgitarre: Fingerkuppen und Nägel der Schlaghand kurz halten; beim Schlagen mit dem Daumen oder Zeigefinger statt Plektrum ist der Klang weicher.',
  steel: 'Westerngitarre: Ein dünnes Plektrum (0,5–0,7 mm) erleichtert den Anschlag. Schmerzende Fingerkuppen sind normal – nach 1–2 Wochen bildet sich Hornhaut.',
  electric: 'E-Gitarre: Verstärker clean (ohne Verzerrung) einstellen, damit die Akkord-Erkennung zuverlässig arbeitet. Die Saiten brauchen nur wenig Druck.',
};

// ---------- tasks per course step ----------
// task types: info, quiz, tune, notes (play notes, pitch-checked), pad (fretpad), chord (mic check with feedback),
// changes (1-minute changes), strum (pattern with metronome), song, scale, rate
const C = (r, t = '') => [r, t];
const Em = C(4, 'm'), Am = C(9, 'm'), G = C(7), Cc = C(0), D = C(2), G7 = C(7, '7'), D7 = C(2, '7'), E7 = C(4, '7'), F = C(5), E = C(4);
export const STEP_TASKS = {
  c1: [
    { type: 'info', title: 'Die sechs Saiten', html: 'Halte die Gitarre so, dass du von oben auf den Hals schaust. Die <b>dickste Saite</b> ist dir am nächsten – das ist die tiefe <b>E-Saite</b>. Danach folgen <b>A, D, G, H</b> und die dünne, hohe <b>e-Saite</b>.<br>Merksatz: <i>„Eine Alte Dame Geht Heute einkaufen“</i>.', board: 'strings', listen: 'open' },
    { type: 'quiz', kind: 'strings', title: 'Welche Saite ist das?', n: 6, pass: 5 },
    { type: 'info', title: 'Bünde und Finger', html: 'Die Metallstäbchen heißen <b>Bundstäbchen</b>, die Felder dazwischen <b>Bünde</b>. Der 1. Bund liegt direkt am Sattel.<br>Die Finger der Greifhand haben Nummern: <b>1</b> Zeigefinger, <b>2</b> Mittelfinger, <b>3</b> Ringfinger, <b>4</b> kleiner Finger. In Griffbildern stehen genau diese Zahlen.', board: 'frets' },
    { type: 'quiz', kind: 'frets', title: 'Welcher Bund ist markiert?', n: 5, pass: 4 },
  ],
  c2: [
    { type: 'info', title: 'Sitzen und halten', html: 'Aufrecht auf die vordere Stuhlhälfte setzen. Die Gitarre liegt auf dem Oberschenkel der Schlaghand, der Korpus berührt den Bauch, der Hals zeigt leicht nach oben. <b>Schultern locker!</b><br>Der Daumen der Greifhand liegt hinter dem Hals, ungefähr gegenüber vom Mittelfinger – nicht über den Hals geklammert.', typeTip: true },
    { type: 'tune', title: 'Gitarre stimmen', html: 'Schlag eine Saite an und dreh am Wirbel, bis der Zeiger in der Mitte steht und es grün leuchtet. Cantoro erkennt automatisch, welche Saite du spielst. Zu tief → Saite fester spannen, zu hoch → lockern.' },
  ],
  c3: [
    { type: 'info', title: 'So drückst du eine Saite', html: 'Die <b>Fingerkuppe</b> drückt die Saite kurz <b>hinter</b> dem Bundstäbchen auf das Griffbrett – nicht auf das Stäbchen, nicht mitten im Bund. Der Finger steht steil wie ein Hammer, der Nagel ist kurz.<br>Schnarrt es? Etwas näher ans Stäbchen rücken. Klingt es dumpf? Der Finger berührt eine Nachbarsaite.' },
    { type: 'notes', title: 'Spinnen-Übung auf der tiefen E-Saite', html: 'Spiel nacheinander Bund 1, 2, 3, 4 auf der tiefen E-Saite – mit Finger 1, 2, 3, 4. Cantoro hört jeden Ton.', notes: [[0, 1], [0, 2], [0, 3], [0, 4]] },
    { type: 'notes', title: 'Und auf der hohen e-Saite', html: 'Dasselbe auf der dünnen e-Saite: Bund 1-2-3-4.', notes: [[5, 1], [5, 2], [5, 3], [5, 4]] },
  ],
  c4: [
    { type: 'pad', title: 'Em und Am auf dem Handy-Griffbrett', html: 'Erst die Form lernen, ohne Gitarre: Leg die Finger auf dem Handy dorthin, wo die Kreise sind. Grün = richtig.', chords: [Em, Am], mode: 'learn' },
    { type: 'chord', title: 'Em an der Gitarre', chord: Em, html: 'Greif Em und schlag alle sechs Saiten an. Lass den Akkord klingen – ich sage dir, ob jede Saite sauber ist.' },
    { type: 'chord', title: 'Am an der Gitarre', chord: Am, html: 'Am: Die tiefe E-Saite wird nicht angeschlagen. Der Zeigefinger liegt im 1. Bund auf der H-Saite.' },
  ],
  c5: [
    { type: 'info', title: 'Die Schlaghand', html: 'Die Bewegung kommt aus dem <b>Handgelenk</b>, nicht aus dem Arm – wie beim Abschütteln von Wassertropfen. Abschlag ↓ zum Boden, Aufschlag ↑ zur Decke. Halte das Plektrum locker; nur die Spitze schaut heraus.' },
    { type: 'strum', title: 'Viertel-Abschläge auf Em', pattern: 'quarters', chord: Em, bars: 8, bpm: 70, html: 'Ein Abschlag pro Klick. Gleichmäßig, nicht hetzen.' },
    { type: 'strum', title: 'Achtel ↓↑ auf Am', pattern: 'eighths', chord: Am, bars: 8, bpm: 65, html: 'Ab und auf im Wechsel – die Hand bewegt sich wie ein Pendel.' },
  ],
  c6: [
    { type: 'pad', title: 'Wechsel im Takt (Handy)', html: 'Das Metronom zählt, auf jeder Eins muss der neue Griff liegen. Tipp: Der Mittel- und Ringfinger bleiben in Form, die Hand rutscht nur eine Saite.', chords: [Em, Am], mode: 'beat', bpm: 60 },
    { type: 'changes', title: '1-Minute-Wechsel Em ↔ Am', pair: [Em, Am], goal: 20, html: 'Wechsle eine Minute so oft wie möglich zwischen Em und Am und schlag jeden Akkord einmal an. Ziel: 20 Wechsel.' },
  ],
  c7: [
    { type: 'pad', title: 'Neuer Akkord: G', html: 'G braucht drei Finger: Finger 2 auf der tiefen E-Saite (3. Bund), Finger 1 auf der A-Saite (2. Bund), Finger 3 auf der hohen e-Saite (3. Bund).', chords: [G], mode: 'learn' },
    { type: 'chord', title: 'G an der Gitarre', chord: G, html: 'Alle sechs Saiten klingen. Achte darauf, dass Finger 2 die A-Saite nicht abdämpft.' },
    { type: 'changes', title: 'Wechsel Am ↔ G', pair: [Am, G], goal: 15, html: 'Am und G – genau diese beiden brauchst du für dein erstes Lied.' },
    { type: 'song', title: 'Dein erstes Lied', song: 'hejo', html: '„Hejo, spann den Wagen an“ – zwei Akkorde pro Takt. Cantoro spielt mit, du kannst gleich einsteigen.' },
  ],
  c8: [
    { type: 'pad', title: 'C und D kennenlernen', html: 'C: Finger 3-2-1 wie eine Treppe (A-Saite 3. Bund, D-Saite 2. Bund, H-Saite 1. Bund). D: kleines Dreieck auf den hohen Saiten.', chords: [Cc, D], mode: 'learn' },
    { type: 'chord', title: 'C an der Gitarre', chord: Cc, html: 'Nur fünf Saiten anschlagen (ohne tiefe E-Saite).' },
    { type: 'chord', title: 'D an der Gitarre', chord: D, html: 'Nur die vier hohen Saiten anschlagen (ab der D-Saite).' },
    { type: 'changes', title: 'Wechsel G ↔ C', pair: [G, Cc], goal: 15, html: 'Der wichtigste Wechsel überhaupt.' },
    { type: 'song', title: 'Lied: Kumbaya', song: 'kumbaya', html: 'G, C und D im ruhigen Tempo.' },
  ],
  c9: [
    { type: 'strum', title: 'Pop-Schlag auf G', pattern: 'pop', chord: G, bars: 8, bpm: 72, html: '↓ ↓↑ ↑↓↑ – die Hand schwingt durchgehend, auf der 3 ist ein Luftschlag.' },
    { type: 'song', title: 'Lied: Swing Low, Sweet Chariot', song: 'swinglow', html: 'Mit dem Pop-Schlag.' },
  ],
  c10: [
    { type: 'pad', title: 'Septakkorde G7, D7, E7', html: 'G7 ist wie G, nur dass der Ton auf der e-Saite in den 1. Bund wandert (Finger 1).', chords: [G7, D7, E7], mode: 'learn' },
    { type: 'chord', title: 'G7 an der Gitarre', chord: G7, html: 'Alle sechs Saiten.' },
    { type: 'song', title: 'Lied: When the Saints', song: 'saints', html: 'G7 führt zum C.' },
  ],
  c11: [
    { type: 'strum', title: 'Walzer-Schlag ¾ auf C', pattern: 'waltz', chord: Cc, bars: 8, bpm: 80, html: '1 – 2 und 3 und: ↓ ↓↑ ↓↑.' },
    { type: 'song', title: 'Lied: Happy Birthday', song: 'birthday', html: 'Im ¾-Takt.' },
  ],
  c12: [
    { type: 'info', title: 'Zupfen: p i m a', html: '<b>p</b> = Daumen spielt den Basston (tiefste Saite des Akkords), <b>i</b> = Zeigefinger G-Saite, <b>m</b> = Mittelfinger H-Saite, <b>a</b> = Ringfinger e-Saite. Die Finger zupfen zur Handfläche hin, der Daumen nach vorne.', listen: 'arp' },
    { type: 'strum', title: 'Arpeggio auf Am', pattern: 'pick:arp', chord: Am, bars: 6, bpm: 60, beats: 3, html: 'p – i – m – a – m – i, gleichmäßig und leise.' },
    { type: 'song', title: 'Lied: House of the Rising Sun', song: 'risingsun', html: 'Ein Klassiker zum Zupfen.' },
  ],
  c13: [
    { type: 'info', title: 'Barré ohne Krampf', html: 'Der Zeigefinger liegt flach über allen Saiten, leicht auf die Daumenseite gedreht, direkt hinter dem Bundstäbchen. Der Daumen liegt mittig hinter dem Hals. Die Kraft kommt auch aus dem Gewicht des Arms – zieh den Ellbogen leicht nach unten.' },
    { type: 'pad', title: 'F auf dem Handy', chords: [F], mode: 'learn', html: 'Finger 1 als Barré im 1. Bund, darüber die E-Dur-Form mit 2, 3, 4.' },
    { type: 'chord', title: 'F an der Gitarre', chord: F, html: 'Jede Saite muss klingen – ich sage dir, welche noch schnarrt.' },
    { type: 'changes', title: 'Wechsel C ↔ F', pair: [Cc, F], goal: 12, html: 'Langsam und sauber.' },
  ],
  c14: [
    { type: 'info', title: 'Die Moll-Pentatonik', html: 'Fünf Töne, die fast immer passen. Zeigefinger im 5. Bund, ein Finger pro Bund. Spiel von der tiefen zur hohen Saite.', board: 'penta' },
    { type: 'scale', title: 'A-Moll-Pentatonik spielen', scale: 'pentaMin', root: 9, pos: 5, html: 'Spiel jeden markierten Ton – Cantoro hakt ihn ab.' },
  ],
};

// ---------- chord feedback ----------
// chroma (normalised, max = 1) of a strummed chord vs. the voicing that should be played
export function chordFeedback(chroma, energy, r, t, naming = 'de') {
  if (energy < 0.002) return { level: 'quiet', text: 'Ich höre noch nichts – schlag kräftiger an oder halte das Handy näher an die Gitarre.' };
  const top = bestChords(chroma)[0];
  if ((top.r !== r || top.t !== t) && top.s > 0.86 && chordMatch(chroma, r, t) < 0.72) return { level: 'warn', text: `Das klingt nach ${chordName(top.r, top.t, naming)} – nicht nach ${chordName(r, t, naming)}. Vergleiche deine Finger mit dem Griffbild.` };
  const v = voicings(r, t)[0];
  const want = new Map();
  v.frets.forEach((f, s) => { if (f >= 0) { const pc = (STD[s] + f) % 12; if (!want.has(pc)) want.set(pc, []); want.get(pc).push(s); } });
  const missing = [...want.keys()].filter((pc) => chroma[pc] < 0.22).sort((a, b) => chroma[a] - chroma[b]);
  const foreign = [];
  for (let pc = 0; pc < 12; pc++) if (!want.has(pc) && chroma[pc] > 0.55) foreign.push(pc);
  const nm = (pc) => rootName(pc, naming);
  if (missing.length) {
    const pc = missing[0];
    const strs = want.get(pc);
    if (strs.length === 1) {
      const s = strs[0], f = v.frets[s];
      if (f === 0) return { level: 'warn', text: `Die leere ${STR[s]}-Saite (Ton ${nm(pc)}) klingt kaum. Vermutlich berührt ein Finger sie – stell die Finger steiler auf, mit der Kuppe statt mit dem Fingerballen.` };
      return { level: 'warn', text: `Die ${STR[s]}-Saite im ${f}. Bund (Ton ${nm(pc)}) ist kaum zu hören. ${v.fingers[s] ? FINGER[v.fingers[s]] + ': ' : ''}fester drücken und dicht hinter das Bundstäbchen rücken.` };
    }
    return { level: 'warn', text: `Der Ton ${nm(pc)} fehlt fast – er liegt auf der ${strs.map((s) => STR[s]).join('- und ')}-Saite. Prüf diese Saiten einzeln.` };
  }
  if (foreign.length) {
    const pc = foreign[0];
    const near = [...want.keys()].some((w) => Math.min((w - pc + 12) % 12, (pc - w + 12) % 12) === 1);
    return { level: 'warn', text: near ? `Ich höre ein ${nm(pc)}, das nicht zu ${chordName(r, t, naming)} gehört – liegt ein Finger einen Bund daneben? Oder ist die Gitarre verstimmt?` : `Ein fremder Ton (${nm(pc)}) klingt mit. Schlägst du eine Saite an, die stumm bleiben soll (×)?` };
  }
  return { level: 'ok', text: `${chordName(r, t, naming)} klingt sauber – alle Töne sind da.` };
}

// ---------- session builder ----------
// gs.teach: {level, type, hand, goal, minutes, days:[], chordOk:{}, chordTry:{}, stepTasks:{c4:{0:true}}}
export function currentStep(gs) { return COURSE.find((c) => !(gs.course || {})[c.id]) || null; }
const key = (c) => c[0] + ',' + c[1];
export function learnedChords(gs) {
  const out = [];
  for (const c of COURSE) {
    if (!(gs.course || {})[c.id]) break;
    for (const t of STEP_TASKS[c.id] || []) if (t.type === 'chord') out.push(t.chord);
  }
  return out;
}
export function buildSession(gs) {
  const T = gs.teach || {};
  const minutes = +T.minutes || 10;
  const step = currentStep(gs);
  const tasks = [];
  // warm-up and tuning are part of every session (except the very first lesson)
  if (step && step.id !== 'c1') {
    tasks.push({ type: 'info', title: 'Aufwärmen', html: 'Schüttle beide Hände locker aus, öffne und schließe die Fäuste fünfmal. Dann die Gitarre nehmen – Schultern runter, ausatmen.', warm: true, min: 1 });
    if (step.id !== 'c2') tasks.push({ type: 'tune', title: 'Kurz stimmen', html: 'Jede Saite einmal prüfen. Ist schon alles grün? Dann einfach weiter.', min: 2, optional: true });
  }
  // review: the weakest of the learned chords
  const learned = learnedChords(gs);
  if (learned.length && minutes >= 10) {
    const score = (c) => ((T.chordOk || {})[key(c)] || 0) - ((T.chordTry || {})[key(c)] || 0) * 0.3;
    const weak = learned.slice().sort((a, b) => score(a) - score(b))[0];
    tasks.push({ type: 'chord', title: 'Wiederholung: ' + chordName(weak[0], weak[1]), chord: weak, html: 'Kurz zur Wiederholung – greifen, anschlagen, klingen lassen.', review: true, min: 2 });
  }
  if (step) {
    const own = (STEP_TASKS[step.id] || []).map((t, i) => ({ ...t, step: step.id, idx: i, min: t.min || (t.type === 'info' ? 1 : t.type === 'song' ? 4 : t.type === 'changes' ? 2 : 3) }));
    const done = ((T.stepTasks || {})[step.id]) || {};
    const open = own.filter((t) => !done[t.idx]);
    // short sessions: only as many new tasks as fit
    let budget = minutes - tasks.reduce((a, t) => a + t.min, 0);
    for (const t of open) { if (budget <= 0 && tasks.some((x) => x.step)) break; tasks.push(t); budget -= t.min; }
  } else {
    // course finished: free practice with songs by goal
    tasks.push({ type: 'song', title: 'Lied deiner Wahl', song: T.goal === 'pick' ? 'stille' : T.goal === 'solo' ? 'risingsun' : 'susanna', html: 'Du hast den Kurs abgeschlossen – jetzt heißt es: spielen, spielen, spielen.', min: 5 });
  }
  tasks.push({ type: 'rate', title: 'Wie lief es?', html: 'Deine Einschätzung hilft mir, das Tempo für dich anzupassen.', min: 0 });
  return { step: step && step.id, tasks, at: Date.now() };
}

export function streak(days) {
  const set = new Set(days || []);
  let n = 0;
  const d = new Date();
  const fmt = (x) => x.toISOString().slice(0, 10);
  if (!set.has(fmt(d))) d.setDate(d.getDate() - 1);
  while (set.has(fmt(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

export const PRAISE = ['Stark!', 'Sehr gut!', 'Genau so!', 'Super gemacht!', 'Klasse!', 'Das sitzt!'];
export const STR_NAMES = STR;
