// Cantoro data format: versions and migrations.
//
// Every piece of stored data carries a format version (`v`). When the format changes,
// SCHEMA goes up by one and a step is added to MIGRATE_* that turns version n into n+1.
// Old data is never thrown away: it is lifted step by step to the current version when it
// is read. Fields this version does not know are kept untouched (a newer app may need them).
// Pure module – no browser APIs – so tests can run it under Node.
//
// Formats
//   score     – the editor model (notation editor tabs, project files)
//   record    – a library entry (original file bytes + name, folder, favourite, settings)
//   recording – a keyboard (MIDI-like) or audio recording
//   project   – { format: 'cantoro-project', v, app, score }        (.cantoro.json)
//   backup    – ZIP with manifest.json { format: 'cantoro-backup', v, … } (see data.js)

export const SCHEMA = 1;
export const FORMATS = { project: 'cantoro-project', backup: 'cantoro-backup', library: 'cantoro-library' };

const isObj = (o) => o && typeof o === 'object' && !Array.isArray(o);
const num = (x, d) => (typeof x === 'number' && isFinite(x) ? x : d);
const DURS = new Set(['w', 'h', 'q', 'e', 's', 't', 'x']);

// ----- score (editor model) -----
const SCORE_STEPS = [
  // 0 -> 1: first versioned format. Fill defaults of fields older versions could leave out.
  (sc) => {
    sc.title = typeof sc.title === 'string' ? sc.title : 'Ohne Titel';
    sc.composer = typeof sc.composer === 'string' ? sc.composer : '';
    sc.tempo = num(sc.tempo, 90);
    sc.beats = num(sc.beats, 4);
    sc.beatType = num(sc.beatType, 4);
    sc.fifths = num(sc.fifths, 0);
    sc.mode = sc.mode === 'minor' ? 'minor' : 'major';
    sc.parts = Array.isArray(sc.parts) ? sc.parts : [];
    sc.parts.forEach((p, i) => {
      if (!isObj(p)) { sc.parts[i] = p = { name: 'Stimme', staves: [] }; }
      p.name = typeof p.name === 'string' ? p.name : 'Stimme';
      p.staves = Array.isArray(p.staves) && p.staves.length ? p.staves : [{ clef: 'G', ev: [] }];
      p.staves.forEach((s) => {
        s.clef = s.clef || 'G';
        s.ev = Array.isArray(s.ev) ? s.ev : [];
        for (const k of ['v2', 'v3', 'v4']) if (s[k] != null && !Array.isArray(s[k])) delete s[k];
        for (const list of [s.ev, s.v2 || [], s.v3 || [], s.v4 || []]) for (const e of list) {
          if (!DURS.has(e.d)) e.d = 'q';
          e.dots = num(e.dots, 0);
          e.n = Array.isArray(e.n) ? e.n.filter((n) => isObj(n) && typeof n.m === 'number').map((n) => ({ ...n, p: num(n.p, 0) })) : [];
          e.rest = !!e.rest || !e.n.length;
        }
      });
    });
    return sc;
  },
];
export function migrateScore(sc) {
  if (!isObj(sc)) throw new Error('Keine Noten-Daten');
  let v = num(sc.v, 0);
  if (v > SCHEMA) return sc; // written by a newer app: leave as it is
  sc = JSON.parse(JSON.stringify(sc));
  for (; v < SCHEMA; v++) sc = SCORE_STEPS[v](sc);
  sc.v = SCHEMA;
  return sc;
}

// ----- library record -----
const RECORD_STEPS = [
  (r) => {
    r.name = r.name || r.file || 'Stück';
    r.file = r.file || r.name;
    r.added = num(r.added, Date.now());
    r.opened = num(r.opened, r.added);
    r.fav = !!r.fav;
    r.folder = r.folder || '';
    r.settings = isObj(r.settings) ? r.settings : {};
    return r;
  },
];
export function migrateRecord(r) {
  if (!isObj(r) || !r.id) throw new Error('Ungültiger Bibliothekseintrag');
  let v = num(r.v, 0);
  if (v > SCHEMA) return r;
  r = { ...r };
  for (; v < SCHEMA; v++) r = RECORD_STEPS[v](r);
  r.v = SCHEMA;
  return r;
}

// ----- recording -----
const RECORDING_STEPS = [
  (r) => {
    r.kind = r.kind || (r.blob ? 'audio' : 'keys');
    r.name = r.name || 'Aufnahme';
    r.created = num(r.created, parseInt(String(r.id).slice(1), 10) || Date.now());
    if (r.kind === 'keys' && !Array.isArray(r.events)) r.events = [];
    return r;
  },
];
export function migrateRecording(r) {
  if (!isObj(r) || !r.id) throw new Error('Ungültige Aufnahme');
  let v = num(r.v, 0);
  if (v > SCHEMA) return r;
  r = { ...r };
  for (; v < SCHEMA; v++) r = RECORDING_STEPS[v](r);
  r.v = SCHEMA;
  return r;
}

// ----- project file (.cantoro.json) -----
export function projectObj(sc, app = '') { return { format: FORMATS.project, v: SCHEMA, app, saved: new Date().toISOString(), cantoro: 1, made: 'Cantoro (https://cantoro.de)', score: migrateScore(sc) }; }
// reads every project format there ever was: { format, v, score }, { cantoro: 1, score } and a bare score
export function readProjectObj(o) {
  if (!isObj(o)) throw new Error('Keine Cantoro-Projektdatei');
  const sc = o.format === FORMATS.project || o.cantoro ? o.score : o;
  if (!isObj(sc) || !Array.isArray(sc.parts)) throw new Error('Keine Cantoro-Projektdatei');
  return migrateScore(sc);
}

// ----- backup manifest -----
export function manifest(extra = {}) { return { format: FORMATS.backup, v: SCHEMA, created: new Date().toISOString(), ...extra }; }
export function checkManifest(m) {
  if (!isObj(m) || m.format !== FORMATS.backup) throw new Error('Keine Cantoro-Sicherung (manifest.json fehlt oder ist fremd)');
  return { v: num(m.v, 0), newer: num(m.v, 0) > SCHEMA };
}

// file / folder names that work on Windows, macOS, Android and in ZIPs
export function safeName(s, max = 80) {
  return String(s || 'Ohne Titel').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/\s+/g, ' ').trim().replace(/^\.+/, '').slice(0, max) || 'Ohne Titel';
}
