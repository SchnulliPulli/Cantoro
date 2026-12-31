// Ways of playing: pizzicato, tremolo, mute, stopped horn, near the bridge or over the fingerboard, as written in the notes.
// Pizzicato, tremolo and the muted trumpet are recordings of their own; the others are the ordinary recording with the tone such a mute
// or bow position gives it ("violin~m"), calculated once when the sound is loaded (shade).
export const BOWED = /^(strings|violin|viola|cello|contrabass)$/, HORNS = /^(horn|trombone|tuba)$/;
const has = (tech, k) => (' ' + (tech || '') + ' ').includes(` ${k} `);
/** the sound for a note played "pizz.", "con sord." …; tech: words of techWords, apart by spaces */
export function colour(id, tech) {
  if (!id || !tech) return id;
  if (BOWED.test(id)) { if (has(tech, 'pizz')) return 'pizz'; return (has(tech, 'trem') ? 'tremstrings' : id) + (has(tech, 'mute') ? '~m' : has(tech, 'pont') ? '~p' : has(tech, 'tasto') ? '~t' : ''); }
  if (id === 'trumpet') return has(tech, 'mute') || has(tech, 'stop') ? 'mutetrumpet' : id;
  return HORNS.test(id) && (has(tech, 'mute') || has(tech, 'stop')) ? id + '~g' : id;
}
/** a fast tremolo is written out as single strokes (js/express.js); bowed strings play it as one recording: null = this stroke is part of it */
export function bow(q, id) { if (q.tri == null || !BOWED.test(id || '') || has(q.tech, 'pizz')) return q; if (q.tri) return null; const { tri, trd, tre, ...o } = q; return { ...o, dur: trd, tech: `trem ${q.tech || ''}`.trim(), ...(tre ? { env: tre } : {}) }; }

// what a direction in the notes switches: [group, value], '' = back to normal
const WORDS = [
  [/\bpizz/i, 'P', 'pizz'], [/\barco\b|\bbogen\b/i, 'P', ''],
  [/\b(senza|non|ohne) trem/i, 'T', ''], [/(^|\s)trem(\.|olo|olando)?($|[\s,)])/i, 'T', 'trem'],
  [/\b(senza sord|ohne dämpfer|via sord|dämpfer (ab|weg)|sord\w*\.? (ab|weg))/i, 'S', ''], [/\b(con sord|mit dämpfer|gedämpft|muted|with mutes?|sourdine)/i, 'S', 'mute'], [/\bopen\b|\boffen\b|\baperto|\bouvert/i, 'S', ''],
  [/\b(gestopft|stopped|bouch|chiuso)/i, 'K', 'stop'], [/\b(sul pont|am steg)/i, 'K', 'pont'], [/\b(sul tasto|flautando|am griffbrett|sulla tastiera)/i, 'K', 'tasto'],
  [/\bord(\.|in\w*)?($|[\s,)])|\bnat(\.|urale)|\bpos\.? ?(ord|nat)|\bnormal\b|\bopen\b|\boffen\b|\baperto|\bouvert/i, 'K', ''], [/\bord(\.|in\w*)?($|[\s,)])|\bnat(\.|urale)|\barco\b/i, 'T', ''],
];
export const GROUPS = ['P', 'T', 'S', 'K'];
/** → { group: value } of a direction, null: it says nothing about the way of playing */
export function techWords(s) { let r = null; for (const [re, g, v] of WORDS) if (!(r && g in r) && re.test(s)) (r = r || {})[g] = v; return r; }

/** sounds a piece needs besides those of its staves; words: its text, tremolo: there are tremolo signs */
export function extraSounds(ids, words, tremolo) {
  const out = new Set(), w = techWords(words) || {}, t = WORDS.filter(([re, , v]) => v && re.test(words)).map((x) => x[2]), all = [...new Set([...t, ...(tremolo ? ['trem'] : [])])];
  if (!all.length && !Object.keys(w).length) return [];
  for (const id of ids) for (const a of all) for (const b of [''].concat(a === 'trem' ? all : [])) { const c = colour(id, `${a} ${b}`.trim()); if (c && c !== id) out.add(c); }
  return [...out];
}

// ---------- the tone ----------
// [shape, frequency, dB, width]: what the mute takes away and what it adds
export const SHADES = {
  m: { gain: 0.72, eq: [['high', 1900, -13, 0.7], ['peak', 3200, -5, 0.9], ['peak', 900, 2.5, 0.8], ['low', 260, 1.5, 0.7]] },
  g: { gain: 0.8, eq: [['low', 480, -11, 0.7], ['peak', 700, -5, 1], ['peak', 2700, 11, 1.1], ['peak', 1500, 4, 0.9], ['high', 5200, -4, 0.7]] },
  p: { gain: 0.8, eq: [['low', 450, -7, 0.7], ['peak', 2600, 7, 0.9], ['high', 4200, 8, 0.7]] },
  t: { gain: 0.9, eq: [['high', 2300, -8, 0.7], ['peak', 1300, -3, 0.9], ['low', 350, 1.5, 0.7]] },
};
export const baseOf = (id) => { const k = String(id).lastIndexOf('~'); return k > 0 && SHADES[id.slice(k + 1)] ? [id.slice(0, k), id.slice(k + 1)] : null; };
function eq([type, f, dB, q], sr) { // Audio EQ Cookbook
  const A = Math.pow(10, dB / 40), w = 2 * Math.PI * Math.min(0.49, f / sr), c = Math.cos(w), s = Math.sin(w), al = s / (2 * q); let b0, b1, b2, a0, a1, a2;
  if (type === 'peak') { b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * c; a2 = 1 - al / A; } else {
    const h = type === 'high' ? 1 : -1, r = 2 * Math.sqrt(A) * al; b0 = A * (A + 1 + h * (A - 1) * c + r); b1 = -2 * h * A * (A - 1 + h * (A + 1) * c); b2 = A * (A + 1 + h * (A - 1) * c - r); a0 = A + 1 - h * (A - 1) * c + r; a1 = 2 * h * (A - 1 - h * (A + 1) * c); a2 = A + 1 - h * (A - 1) * c - r; }
  return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
}
/** samples → the same with another tone */
export function shade(d, sr, kind) {
  const S = SHADES[kind], o = Float32Array.from(d);
  for (const e of S.eq) { const [b0, b1, b2, a1, a2] = eq(e, sr); let z1 = 0, z2 = 0; for (let i = 0; i < o.length; i++) { const x = o[i], y = b0 * x + z1; z1 = b1 * x - a1 * y + z2; z2 = b2 * x - a2 * y; o[i] = y; } }
  return o;
}
