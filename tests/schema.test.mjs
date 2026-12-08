// node tests/schema.test.mjs – every stored format Cantoro ever wrote must stay readable
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { SCHEMA, migrateScore, migrateRecord, migrateRecording, readProjectObj, projectObj, checkManifest, manifest, safeName } from '../js/schema.js';
const fx = (n) => JSON.parse(readFileSync(new URL('./fixtures/' + n, import.meta.url), 'utf8'));
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };

t('v0 project file', () => {
  const sc = readProjectObj(fx('v0-project.json'));
  assert.equal(sc.v, SCHEMA); assert.equal(sc.title, 'Altes Projekt'); assert.equal(sc.mode, 'major');
  const ev = sc.parts[0].staves[0].ev;
  assert.equal(ev[1].dots, 0); assert.equal(ev[1].n[0].p, 0); assert.equal(ev[2].rest, true);
});
t('v0 bare score', () => {
  const sc = readProjectObj(fx('v0-bare-score.json'));
  assert.equal(sc.beats, 4); assert.equal(sc.parts[0].staves.length, 2); assert.equal(sc.parts[0].staves[0].ev[0].rest, false);
});
t('project round trip', () => {
  const sc = readProjectObj(fx('v0-project.json'));
  assert.deepEqual(readProjectObj(JSON.parse(JSON.stringify(projectObj(sc)))), sc);
});
t('migration keeps unknown fields and is idempotent', () => {
  const sc = migrateScore({ ...fx('v0-bare-score.json'), future: { x: 1 } });
  assert.deepEqual(sc.future, { x: 1 }); assert.deepEqual(migrateScore(sc), sc);
});
t('newer data is left alone', () => { const o = { v: SCHEMA + 5, parts: [], whatever: 1 }; assert.equal(migrateScore(o), o); });
t('v0 library record (old backup)', () => {
  const r = migrateRecord(fx('v0-backup.json').scores[0]);
  assert.equal(r.v, SCHEMA); assert.equal(r.folder, 'f1'); assert.equal(r.fav, false); assert.deepEqual(r.settings, {});
});
t('v0 recordings', () => {
  assert.equal(migrateRecording({ id: 'r123', events: [] }).kind, 'keys');
  assert.equal(migrateRecording({ id: 'a1', blob: {} }).kind, 'audio');
});
t('manifest', () => { assert.equal(checkManifest(manifest()).newer, false); assert.throws(() => checkManifest({ format: 'x' })); });
t('safe names', () => { assert.equal(safeName('a/b:c?'), 'a_b_c_'); assert.equal(safeName(''), 'Ohne Titel'); });
console.log(`${n} Tests bestanden (Datenformat v${SCHEMA})`);
