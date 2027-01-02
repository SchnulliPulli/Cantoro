import { openMic } from './mikro.js';
import { canWake, wakeStart, wakeShow, wakeEnd, wakeAgain, waking } from './wachton.js';
import { metaOf, putMeta, fromXml as metaXml, facts as metaFacts, factLine, lenText, shown, metaText, stale, fresh, ofFileName, pick as pickMeta } from './meta.js';
import { setupTabs } from './edreiter.js';
import { setupExtra, MENU as EXTRA_MENU } from './extraui.js';
import { setupDirect } from './direkt.js';
import { sign } from './notenzeichen.js';
import { form as metaForm, read as readMeta } from './metaui.js';
import { AudioEngine, INSTRUMENTS, TEMPERAMENTS } from './audio.js';
import { NEWS } from './news.js';
import { isPhone, isTablet, isTouchDev } from './device.js';
import { listFonts, addFont, saveFont, removeFont, offlineState, keepAll, soundFor } from './sounds.js';
import { ROOMS, roomOf } from './raum.js';
import { conductPad } from './dirigieren.js';
import { PitchInput } from './pitch.js';
import { pastSpeaker } from './eigenton.js';
import { transposeXML, keyName } from './transpose.js';
import { Keyboard } from './keyboard.js';
import { noteName, chordName, isBlack, INTERVALS } from './theory.js';
import { installGuide, isApple, mySystem, myBrowser } from './installieren.js';
import { ScorePlayer, fileToMusicXML } from './score.js';
import { sheetView } from './omrblatt.js';
import { simpleToMusicXML, scaleExercise, SCALE_KEYS } from './musicxml.js';
import { DEMOS } from './demos.js';
import { NoteTrainer, EarTrainer } from './trainer.js';
import { SteadyTone } from './singcap.js';
import { Editor, spell, DURS, PRESETS, CLEFS, fromMusicXML, newScore, layout as edLayout, measNo, ARTS, BARS, NAVS, INSTRUMENTS as ED_INSTR, DIV as ED_DIV, TUP_NAME, tupCount, TRANSP, transOf, transId, setPartTrans, setWritten, isWritten, hasTrans, TAB_TUNINGS, tupGroups, evLen, REL_VAL, relTempo, relText, toMusicXML } from './editor.js';
import { computeHints } from './hints.js';
import { tempoList, ofScore as tempiOf, intoScore as tempiInto, bpmAt } from './tempo.js';
import { parseChord, chordLabel, harmonize, applyChords, chordsOf, suggestChords, accompany, PATTERNS, secondVoice, modeOf, continuations, check as satzCheck, transposeScore, chordTones, KINDS } from './compose.js';
import { SWINGS, BEATS } from './express.js';
import * as versions from './versions.js';
import { audioExport, voicesOf } from './audiofile.js';
import { ownSounds as ownVoices, needed } from './orchester.js';
import { layWords, cleanLay, LAY0 } from './pagelay.js';
import { setupEinlesen } from './einlesen.js';
import { newMenu, midiWindow, msWindow } from './neu.js';
import { setupSwipe } from './libwisch.js';
import { listName, PARTS as NAME_PARTS, READY as NAME_READY } from './listname.js';
import { setupMini } from './miniklavier.js';
import { start as spendeStart, fresh as spendeFresh, canGive, gives, decide } from './spende.js';
import { privacy, privacyFirst } from './datenschutz.js';
import { setupCoach } from './coach.js';
import { gallery } from './vorfuehrung.js';
import { toro, guide, peek, hide as toroOff } from './toro.js';
import { setupEasy, setEasy, easy, onEasy, thin } from './leicht.js';
import { setupPaar } from './paar.js';
import { sheet as singSheet, tie as singTie, untie as singUntie, tones as singTones, times as singTimes } from './sing.js';
import { _render, FORMATS, exportAs, readProject, PAGE_FORMATS, layoutOf, partLayoutOf, partUnits, partScore, choirScore, zip as zipScores } from './export.js';
import { DRUMS, GROOVES, FILLS, drumOf, DRUM } from './drums.js';
import { barHits, writeBar, grooveHits, fillHits, crashIn, rollable } from './drumgrid.js';
import { analyse, labels as anaLabels, degrees, chordText, keyName as anaKey } from './analysis.js';
import { shareWords } from './gleichtext.js';
import { onScore as jumpsOn, JUMP } from './sprung.js';
import { FOOT, lowBlock, lowRead } from './fusszeile.js';
import { LEVELS, choirCheck, addBreaths, reduction, sungLines, isKeys } from './choir.js';
import * as takt from './takt.js';
import { showBar } from './ausschnitt.js';
import { barHtml } from './auswahlleiste.js';
import { setupAssist } from './assistent.js';
import { stems, pasteOnly } from './extra.js';
import { recogniseSmart, omrReady } from './omr.js';
import { hint as omrHint } from './lesbar.js';
import { initKontext } from './kontext.js';
import { setupReader } from './klavnoten.js';
import { setupTree } from './filetree.js';
import { insOf, setIns, moveIns, takeCols } from './sammlung.js';
import { setupMappe, mappen, bundle, toFront } from './mappe.js';
import { setupDrag, setupOutside } from './ziehen.js';
import { setupRegister } from './register.js';
import { pack, picture, newJob, saveJob, savePage, dropJob, openJobs, loadJob, savePics, loadPics, putScan, getScan, allScans, dropScan, noteScan, inWorker, countLern, dropLern } from './scanstore.js';
import { BeatDetector } from './beat.js';
import { FretPad } from './fretpad.js';
import { SONGS, COURSE, parseSong, chordInBar } from './songs.js';
import { ONBOARD, placement, TYPE_TIPS, STEP_TASKS, chordFeedback, currentStep, buildSession, streak, PRAISE, STR_NAMES } from './teacher.js';
import { TUNINGS, TRANSPOSE, RESPONSE, targetFreq, nearest, Tuner } from './tuner.js';
import { STD, CTYPES, rootName, chordName as gChordName, voicings, diagramSVG, fretboardSVG, SCALES as G_SCALES, ChordListener, chordMatch, bestChords, STRUMS, PICKS, PROGRESSIONS, LESSONS, scaleRun } from './guitar.js';
import { setupMitsing } from './mitsingui.js';
import { setupImslp, waiting as imWaiting, letGo as imLetGo } from './imslp.js';
import { setupUeben } from './ueben.js';
import { PracticeLog, KeyDetector, problemSpots, heat, WARMUPS, warmupKeys } from './smart.js';
import { unzip } from './zip.js';
import { analyze, accompaniment, injectHarmony, showFigures, figuredTones, parseFigures, autoStyle, ACC_STYLES } from './harmony.js';
import { Metronome, canVibrate, connectMidi, midi, midiSupported, store, download, saving, b64, unb64 } from './tools.js';
import { cloud, cloudInit, cloudState, cloudSync, scheduleCloud, configureCloud, finishRedirect, googleConnect, googleLogin, cloudApp, webdavConnect, dsmLogin, cloudDisconnect, setAuto, renameDevice, redirectUri, modeName } from './cloudsync.js';
import { startTour, tourRunning } from './tour.js';
import { pdfPages, openPdf, DocView, docKind, isText } from './docview.js';
import { songPages } from './songtext.js';
import { setupStage, LOOKS } from './stage.js';
import { jingle } from './jingle.js';
import { setupSend } from './senden.js';
import { setupPieces } from './seiten.js';
import { setupVerlauf } from './verlauf.js';
import { setupPlan, bars as planBars } from './ueplan.js';
import { setupSetlists, saveLists } from './setlist.js';
import { onStage, initData, configureData, docGet, docPut, docDel, docsIndexGet, docsIndexSet, flushData, storageInfo, requestPersist, backupBlob, backupName, restoreBackup, isCantoroBackup, folderSupported, folderInApp, folderInit, folderChoose, folderReconnect, folderForget, folderState, scheduleSync, syncNow, songDirs, setSongDirs, keepPdf, markChanged, backupDue, backupDone, backupSnooze } from './data.js';
import { SCHEMA, migrateRecord } from './schema.js';
// data first: editor tabs live in IndexedDB (older data is moved there once, see data.js)
await initData();

const $ = (id) => document.getElementById(id);
const ico = (n, cls = 'i') => `<svg class="${cls}"><use href="#i-${n}"/></svg>`;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------------- settings ----------------
const DEFAULTS = {
  instrument: 'grand', volume: 0.8, reverb: 0.18, velY: false, transpose: 0,
  keysL: isPhone ? 10 : isTablet ? 15 : 24, keysP: isPhone ? 7 : isTablet ? 11 : 16,
  kbHNoten: isPhone ? 52 : 42, kbHNotenP: isPhone ? 38 : 32, kbHPlay: isPhone ? 72 : isTablet ? 64 : 58, kbHPlayP: isPhone ? 50 : 48, kbH: isPhone ? 46 : 40, kbHScoreP: 22, kbHEditP: 28,
  labels: 'c', naming: 'de', dual: false, rowsLinked: true, follow: false, theme: 'dark', pedalMode: 'auto',
  a4: 440, temper: 'equal', temperRoot: 0, wake: true, vibrate: matchMedia('(pointer: coarse)').matches, pinchKeys: true, scale: '', startKeys: false, playKeys: false, edHints: true, autoBackup: 'weekly', scoreFmt: 'Endless', scoreFit: 'width', autoScroll: true, expr: { on: true, human: 0.5, beat: 'auto' }, skipRests: false, acc: { style: 'off', last: 'auto', src: 'auto', inst: 'auto', v: 2, vol: 0.6, bass: true, show: false },
};
const settings = { ...DEFAULTS, ...JSON.parse(localStorage.getItem('webpiano-settings') || '{}') };
settings.expr = { ...DEFAULTS.expr, ...(settings.expr || {}) };
// once: playing with expression is the normal case, also where it had been switched off with an older version
if (!settings.exprV) { settings.exprV = 1; settings.expr.on = true; settings.expr.human = Math.max(0.5, settings.expr.human || 0); }
// long rests: a skip button instead of rushing through them automatically (the automatic skip stays an option)
if (!settings.restBtnV) { settings.restBtnV = 1; settings.skipRests = false; }
// the keyboard stays where it is while music plays unless asked for (once for existing installs)
if (!settings.followV) { settings.followV = 1; settings.follow = false; }
if (settings.v !== 2) { // migrate from v1 (pixel key width) to bigger, count-based keys
  settings.v = 2;
  settings.keysL = DEFAULTS.keysL; settings.keysP = DEFAULTS.keysP;
  settings.kbHPlay = DEFAULTS.kbHPlay; settings.kbHPlayP = DEFAULTS.kbHPlayP; settings.velY = false;
  delete settings.keyW;
}
if (!settings.startKeysV) { settings.startKeysV = 1; settings.startKeys = false; } // the app never opens in the keys-only fullscreen by itself; can be switched on in the settings
// computers: "Klavier" and the start no longer jump into the keys-only fullscreen (once for existing installs)
// "Klavier" opens the normal view; the fullscreen has its button (once for existing installs)
if (!settings.playKeysV) { settings.playKeysV = 1; settings.playKeys = false; }
if (!settings.pcKeysV) { settings.pcKeysV = 1; if (!isTouchDev) { settings.startKeys = false; settings.playKeys = false; } }
if ((settings.hv || 0) < 1) { settings.hv = 1; settings.vibrate = DEFAULTS.vibrate; } // haptic key strike on by default on touch
const isPortrait = () => window.innerHeight > window.innerWidth;
const currentKeys = () => (isPortrait() ? settings.keysP : settings.keysL);
const saveSettings = () => localStorage.setItem('webpiano-settings', JSON.stringify(settings));

function toast(msg, ms = 2600) {
  const t = $('toast');
  t.textContent = msg;
  // in the editor below the tools, never over them
  const sh = activeTab === 'edit' ? $('edSheet').getBoundingClientRect() : null;
  const au = activeTab === 'audio' ? document.querySelector('.tn-roll:not(.hidden) canvas, .tn-list') : null, ar = au && au.getBoundingClientRect();
  t.style.top = sh && sh.height > 60 ? sh.top + 10 + 'px' : ar && ar.height > 60 ? ar.top + 32 + 'px' : '';
  t.classList.remove('hidden');
  toast.at = Date.now();
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.add('hidden'), ms);
}

// ---------------- audio ----------------
const engine = new AudioEngine();
engine.perf = settings.audioPerf === 'auto' || !settings.audioPerf ? (isTouchDev ? 'stable' : 'fast') : settings.audioPerf;
engine.instrument = settings.instrument;
jingle(engine, () => !!engine.ctx && ((engine.autoUntil || 0) > engine.now || pitch.running)); // tap the logo five times
engine.volume = settings.volume;
engine.reverb = settings.reverb; engine.room = settings.room || 'std';
// the room of a piece (window „Klang der Stimmen“), otherwise the one of the settings
const roomIn = (r) => engine.setRoom(r || settings.room || 'std'), roomOfScore = () => ((currentPiece && currentPiece.settings) || {}).room || (typeof score.xml === 'string' && (/<miscellaneous-field name="room">(\w+)</.exec(score.xml.slice(0, 20000)) || [])[1]) || '';
engine.setTuning({ a4: settings.a4, temperament: settings.temper, root: settings.temperRoot });
engine.onSampleProgress = (done, total, state) => {
  const el = $('sampleStatus');
  el.title = 'Bis alle Flügel-Samples geladen sind, spielt das Synth-Klavier (einheitlicher Klang).';
  if (state === 'loading' && done < total) el.textContent = `Flügel lädt ${Math.round((done / total) * 100)} %`;
  else if (state === 'error') el.textContent = 'Flügel-Samples nicht verfügbar – Synth-Klavier wird genutzt.';
  else { el.textContent = ''; if (state !== 'loading') showOffline(); }
};
if (settings.instrument === 'grand') engine.prefetchSamples();
const unlock = () => { engine.init(); };
// the manual (js/handbuch.js) comes on demand; while it is open every key belongs to it, so this listener stands before all others
let hb = null, hbMod = null;
const loadHb = () => (hbMod = hbMod || import('./handbuch.js').then((m) => (hb = m), (e) => { hbMod = null; throw e; }));
window.addEventListener('keydown', (e) => { if (hb && hb.isOpen()) hb.key(e); }, { capture: true });
const openLegal = (tab) => import('./legal.js').then((m) => m.legal(tab)).catch(() => toast('Das Impressum konnte nicht geladen werden.'));
async function openManual(chapter, i) {
  try { await loadHb(); } catch (e) { toast('Das Handbuch konnte nicht geladen werden.'); return; }
  toggleHelp(false); hb.open({ ico, tab: activeTab, go: manualGo }, chapter, i); layerSync();
}
function manualGo(to) {
  if (to === 'keys') toggleHelp(true); else if (to === 'find') openCmd(); else if (to === 'tour') runTour();
  else if (to === 'files') { navTo('score'); $('library').classList.remove('hidden'); renderLibrary(); } else navTo(to);
  layerSync();
}
window.addEventListener('pointerdown', unlock, { capture: true });
window.addEventListener('keydown', unlock, { capture: true });

// ---------------- keyboards ----------------
// haptic key strike: short buzz the moment a key is touched, stronger for louder notes
function haptic(vel = 0.75, gliss = false) {
  if (!settings.vibrate || !navigator.vibrate) return;
  try { navigator.vibrate(gliss ? 6 : Math.round(8 + vel * 22)); } catch (e) { /* ignore */ }
}
let kbs = [];
let pianoMode = false;
let scoreFocus = false; // practice fullscreen: only the score and the piano
let lastMsBar = 0;
let scoreHarm = null; // chords of the open piece (symbols / figured bass / recognised) for the auto accompaniment
const held = new Map(); // midi -> {count, sounding}
let activeTab = 'play';

function labelFn(m) {
  const n = settings.naming;
  switch (settings.labels) {
    case 'pc': return pcLabel(m) + (m % 12 === 0 ? '\n' + noteName(m, n) : '');
    case 'c': return m % 12 === 0 ? noteName(m, n) : '';
    case 'white': return isBlack(m) ? '' : noteName(m, n, m % 12 === 0);
    case 'all': return noteName(m, n, m % 12 === 0);
    default: return '';
  }
}

// two rows: the upper one goes on exactly where the lower one ends, and both move together (default).
// kbs[0] = upper row, kbs[1] = lower row; positions are counted in white keys
const rowsLinked = () => kbs.length === 2 && settings.rowsLinked !== false;
let linking = false;
function linkRows(from) {
  if (!rowsLinked() || linking) return;
  const [hi, lo] = kbs;
  linking = true;
  if (from === hi) lo.setScroll((hi.scrollX / hi.whiteW - lo.visibleWhites()) * lo.whiteW);
  else hi.setScroll((lo.scrollX / lo.whiteW + lo.visibleWhites()) * hi.whiteW);
  linking = false;
}
function wireRows() {
  const [hi, lo] = kbs;
  if (!lo) return;
  const free = !rowsLinked();
  hi.limits = free ? null : () => [Math.min(hi.maxScroll(), hi.viewport.clientWidth), hi.maxScroll()];
  lo.limits = free ? null : () => [0, lo.maxScroll() - lo.viewport.clientWidth];
  kbs.forEach((k) => {
    k.onScroll = () => linkRows(k);
    // let go: whole keys, so no key is cut in two between the rows
    k.onScrollEnd = () => { if (rowsLinked()) k.animateScroll(Math.round(k.scrollX / k.whiteW) * k.whiteW); };
  });
}
// number of visible keys on all rows; linked rows keep the place where they meet
function showKeys(n, from) {
  const lo = rowsLinked() && kbs[1];
  const meet = lo ? lo.scrollX / lo.whiteW + lo.visibleWhites() : 0;
  linking = true;
  kbs.forEach((k) => { if (k !== from || Math.round(k.visibleKeys) !== n) k.setVisibleKeys(n); });
  linking = false;
  if (!lo) return;
  if (from) linkRows(from); else lo.scrollToWhiteIndex(Math.round(meet) - n);
}
// make notes visible: linked rows count as one long keyboard
function keysEnsure(now, win) {
  if (!now.length || !kbs.length) return;
  if (!rowsLinked()) { if (win) kbs[0].showRange(now, win); else kbs[0].ensureVisible(now); return; }
  const [hi, lo] = kbs;
  if (now.every((m) => hi.isVisible(m) || lo.isVisible(m))) return;
  const n = lo.visibleWhites(), ix = (m) => lo.xOf(m) / lo.whiteW;
  let a = Math.min(...now.map(ix)), b = Math.max(...now.map(ix));
  if (win && win.length) { const wa = Math.min(a, ...win.map(ix)), wb = Math.max(b, ...win.map(ix)); if (wb - wa < 2 * n - 1) { a = wa; b = wb; } }
  lo.animateScroll(Math.round((a + b + 1) / 2 - n) * lo.whiteW);
}

function buildKeyboards() {
  const box = $('keyboards');
  kbs.forEach((k) => k.releaseAll());
  box.innerHTML = '';
  kbs = [];
  const n = settings.dual || (pianoMode && isPortrait()) ? 2 : 1;
  // linked rows meet at middle C
  const loStart = settings.rowsLinked === false ? 36 : (() => { let m = 60; for (let i = 0; i < currentKeys() && m > 21; i++) { m--; if (isBlack(m)) m--; } return m; })();
  for (let i = 0; i < n; i++) {
    const div = document.createElement('div');
    box.appendChild(div);
    const kb = new Keyboard(div, {
      visibleKeys: currentKeys(),
      onZoom: (v) => setKeys(v, kb),
      velocityByY: settings.velY,
      labelFn,
      startMidi: n === 2 ? (i === 0 ? 60 : loStart) : 48,
      onPress: (m, v) => userDown(m, v),
      onRelease: (m) => userUp(m),
      onHaptic: haptic,
    });
    kb.scrollMode = scrollLock;
    kb.pinchOnKeys = settings.pinchKeys;
    kbs.push(kb);
  }
  wireRows();
  // restore held marks
  for (const m of held.keys()) kbs.forEach((k) => k.setMark(m, 'down', true));
  if (typeof applyScale === 'function' && settings.scale) setTimeout(applyScale, 0);
  setTimeout(updateKbInfo, 50);
  kbs.forEach((k) => {
    const orig = k.drawNav.bind(k);
    k.drawNav = () => { orig(); updateKbInfoSoon(); };
  });
}

// writes a text only when it is new, and into the text that is there: cheap also beside a large sheet
function put(el, t) { t = String(t); const n = el.firstChild; if (n && n === el.lastChild && n.nodeType === 3) { if (n.data !== t) n.data = t; } else el.textContent = t; }
function updateKbInfoSoon() {
  if (updateKbInfo.pending) return;
  updateKbInfo.pending = true;
  requestAnimationFrame(() => { updateKbInfo.pending = false; updateKbInfo(); });
}
function updateKbInfo() {
  const k = rowsLinked() ? kbs[1] : kbs[0], up = kbs[0];
  if (!k) return;
  const first = k.whites[Math.min(k.whites.length - 1, Math.floor(k.scrollX / k.whiteW + 0.01))];
  const last = up.whites[Math.min(up.whites.length - 1, Math.floor((up.scrollX + up.viewport.clientWidth) / up.whiteW - 0.01))];
  const tr = settings.transpose ? ` · Transp. ${settings.transpose > 0 ? '+' : ''}${settings.transpose}` : '';
  put($('kbInfo'), `${noteName(first, settings.naming)} – ${noteName(last, settings.naming)}${tr}`);
}

function userDown(midi, vel = 0.8, fromMidi = false) {
  if (activeTab === 'pads' && fromMidi && pult) { pult.midi(midi, vel, true); return; }
  if (activeTab === 'drums' && fromMidi && trommel) { trommel.play(midi, Math.max(0.3, vel)); return; }
  if (activeTab === 'score' && fromMidi && score.onlyDrums && drumOf(midi)) { drumPlayed(midi, Math.max(0.3, vel)); return; }
  if (fromMidi && score.playing && cdBeat(Math.max(0, Math.min(1, (vel - 0.15) / 0.8)))) return;
  if (activeTab === 'audio' && ton && ton.note(midi, vel, true)) return; // the note track of the audio editor is open
  const h = held.get(midi);
  if (h) {
    h.count++;
    if (!fromMidi) return;
  }
  engine.init();
  const sounding = midi + settings.transpose;
  const drum = activeTab === 'edit' && editor.isPerc();
  if (drum) engine.playDrum(midi, Math.max(0.35, vel), engine.now); // percussion staff: keys and pads play the drums
  else if (!(fromMidi && settings.midiLocal === false)) engine.noteOn(sounding, vel, 'user');
  held.set(midi, { count: h ? h.count : 1, sounding });
  kbs.forEach((k) => k.setMark(midi, 'down', true));
  onUserNote(midi);
  if (activeTab === 'play') reader.note(midi);
  if (activeTab === 'edit') editor.noteOn(midi);
  updateNow();
  plog.activity();
  keyDet.add(sounding);
  scheduleKeyBadge();
}

function userUp(midi, force = false) {
  if (activeTab === 'pads' && pult) pult.midi(midi, 0, false);
  if (activeTab === 'audio' && ton && ton.note(midi, 0, false)) return;
  const h = held.get(midi);
  if (!h) return;
  h.count--;
  if (h.count > 0 && !force) return;
  held.delete(midi);
  engine.noteOff(h.sounding, 'user');
  if (activeTab === 'edit') editor.noteOff(midi);
  kbs.forEach((k) => k.setMark(midi, 'down', false));
  updateNow();
}

function onUserNote(midi) {
  if (activeTab === 'score') score.userNote(midi);
  if (activeTab === 'trainer') {
    if (trainerMode === 'read') noteTrainer.userNote(midi, settings.naming);
    else ear.userNote(midi, settings.naming);
  }
}

function updateNow() {
  if (activeTab !== 'play') return;
  const ms = [...held.keys()].sort((a, b) => a - b);
  $('chordName').textContent = ms.length ? chordName(ms.map((m) => m + settings.transpose), settings.naming) : ' ';
  $('noteNames').textContent = ms.map((m) => noteName(m + settings.transpose, settings.naming)).join('  ');
}

// ----- notes above the keys: a piece of the files that moves along (js/klavnoten.js) -----
const reader = setupReader({
  box: $('klavNoten'), ico, esc, toast: (m, ms) => toast(m, ms), settings, save: () => saveSettings(), onOpen: (on) => { $('tab-play').classList.toggle('noten', on); $('app').classList.toggle('klavnoten', on); applyKbH(); if (typeof applyWakeLock === 'function') applyWakeLock(); },
  pick: (t, h) => { const d = libDialog(t, h, () => {}); d.querySelector('[data-ok]').remove(); if (isTouchDev) setTimeout(() => document.activeElement.blur(), 60); return d; },
  list: async () => [...(await store.list().catch(() => [])).filter((r) => !r.leer).sort((a, b) => (b.opened || 0) - (a.opened || 0)).map((r) => ({ id: r.id, name: rowName(r), sub: shown(r.meta).composer || colNames(r), ic: docKind(r) === 'score' ? 'music' : 'pdf' })), ...DEMOS.map((d) => ({ id: 'demo:' + d.id, name: d.title, sub: 'Übungsstück · ' + d.composer, ic: 'piano' }))],
  load: async (id) => {
    if (id.startsWith('demo:')) { const d = DEMOS.find((x) => 'demo:' + x.id === id); return d ? { name: d.title, sc: fromMusicXML(simpleToMusicXML(d)) } : null; }
    let r = await store.get('scores', id); if (r) r = (await store.full(r)) || r; if (!r) return null; const kind = docKind(r), name = rowName(r); r.opened = Date.now(); store.put('scores', r).catch(() => {});
    if (kind === 'score') return { name, sc: fromMusicXML(await fileToMusicXML(r.data, r.file)) };
    if (kind === 'pdf') { const p = await pdfPages(r.data); return { name, pages: p.map((f) => (w) => f(w)), close: () => p.close() }; }
    if (kind === 'img') { const u = URL.createObjectURL(new Blob([r.data], { type: r.mime || 'image/jpeg' })); return { name, pages: [() => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; })], close: () => URL.revokeObjectURL(u) }; }
    const { songPages } = await import('./songtext.js'), l = (await songPages(new TextDecoder().decode(r.data))).src; return { name, pages: l.map((x) => () => Promise.resolve(x.img)) };
  },
});
$('qNoten').onclick = () => reader.picker();
/** a piece of the files onto the desk above the keys */
function readAtKeys(r) { if (pianoMode) setPianoMode(false); $('library').classList.add('hidden'); showTab('play'); reader.open(r.id); $('app').classList.remove('folded'); syncFold(); setTimeout(() => kbs.forEach((k) => k.clampScroll()), 50); }

// pedal
function setPedal(on) {
  engine.setSustain(on);
  $('pedalBtn').classList.toggle('on', on);
}
(() => {
  const b = $('pedalBtn');
  let downAt = 0, wasOn = false;
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    downAt = performance.now();
    wasOn = engine.sustain;
    if (settings.pedalMode === 'toggle') setPedal(!engine.sustain);
    else setPedal(true);
    if (e.pointerType === 'touch') haptic(0.4);
  });
  b.addEventListener('touchstart', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  const up = () => {
    if (!downAt) return;
    const held = performance.now() - downAt;
    downAt = 0;
    if (settings.pedalMode === 'hold') setPedal(false);
    else if (settings.pedalMode === 'auto') setPedal(held < 300 ? !wasOn : false);
  };
  b.addEventListener('pointerup', up);
  b.addEventListener('pointercancel', up);
  b.addEventListener('contextmenu', (e) => e.preventDefault());
})();

// computer keyboard
const KEYSTD = {
  KeyZ: 0, KeyS: 1, KeyX: 2, KeyD: 3, KeyC: 4, KeyV: 5, KeyG: 6, KeyB: 7, KeyH: 8, KeyN: 9, KeyJ: 10, KeyM: 11,
  Comma: 12, KeyL: 13, Period: 14, Semicolon: 15, Slash: 16,
  KeyQ: 12, Digit2: 13, KeyW: 14, Digit3: 15, KeyE: 16, KeyR: 17, Digit5: 18, KeyT: 19, Digit6: 20, KeyY: 21, Digit7: 22, KeyU: 23,
  KeyI: 24, Digit9: 25, KeyO: 26, Digit0: 27, KeyP: 28, BracketLeft: 29, Equal: 30, BracketRight: 31,
};
// PC keyboards are wired as a grid: when three held keys form the corners of a rectangle the fourth is
// swallowed by the keyboard itself (ghosting) and never reaches the app. In "Zwei Hände" the right hand sits on
// the right end of the upper letter row (I O P Ü +) and continues where the left hand (Y X C V B) ends: ten
// fingers then lie on (almost) ten different columns, where this cannot happen.
var layoutMap = null;
const isDE = /^de\b/i.test(navigator.language || '');
const KEYMAP = {};
const shiftNotes = () => KEYMAP.ShiftLeft != null || KEYMAP.ShiftRight != null;
function setPcLayout(id) {
  Object.keys(KEYMAP).forEach((k) => delete KEYMAP[k]);
  Object.assign(KEYMAP, KEYSTD);
  if (id === 'hands') {
    for (const c of ['KeyQ', 'Digit2', 'KeyW', 'Digit3', 'KeyE', 'KeyR', 'Digit5', 'KeyT', 'Digit6', 'KeyY', 'Digit7', 'KeyU', 'KeyI', 'Digit9', 'KeyO', 'Digit0', 'KeyP', 'BracketLeft', 'Equal', 'BracketRight']) KEYMAP[c] = KEYSTD[c] - 12;
    KEYMAP.IntlBackslash = -1;
  }
  // white notes along the bottom row. The two Shift keys have wires of their own on nearly every keyboard and
  // come on top of what it can report at once (6 keys and the modifiers over USB boot and Bluetooth)
  const iso = isDE || (layoutMap && layoutMap.has('IntlBackslash'));
  if (id === 'row') { if (iso) KEYMAP.IntlBackslash = -1; KEYMAP.ShiftLeft = iso ? -3 : -1; KEYMAP.ShiftRight = 17; }
  if (id === 'own') {
    const X = (c) => { for (const [r, o] of [['Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0 Minus Equal', 0], ['Tab KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP BracketLeft BracketRight', -0.5], ['CapsLock KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon Quote Backslash Enter', -0.25], ['ShiftLeft IntlBackslash KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma Period Slash ShiftRight', -0.75]]) { const i = r.split(' ').indexOf(c); if (i >= 0) return i + o; } return 20; };
    const own = [...(settings.pcOwn || [])].sort((a, b) => X(a) - X(b)), W = [0, 2, 4, 5, 7, 9, 11];
    Object.keys(KEYMAP).forEach((k) => delete KEYMAP[k]);
    own.forEach((c, i) => { KEYMAP[c] = W[i % 7] + 12 * Math.floor(i / 7); });
  }
}
setPcLayout(settings.pcLayout);
let kbdBase = 48;
let spacePedal = false;
const kbdDown = new Map();
const inField = (e) => {
  const tag = (e.target.tagName || '').toLowerCase();
  return (tag === 'input' && !['range', 'checkbox', 'button'].includes(e.target.type)) || tag === 'select' || tag === 'textarea' || e.target.isContentEditable;
};
function setKbdBase(v) {
  kbdBase = Math.max(24, Math.min(84, v));
  kbs.forEach((k) => k.updateLabels());
  keysEnsure([kbdBase, kbdBase + 16]);
  toast('PC-Tastatur ab ' + noteName(kbdBase, settings.naming), 1200);
}
const TAB_ORDER = ['play', 'score', 'voice', 'trainer', 'tools', 'settings', 'edit', 'guitar', 'tune', 'drums', 'pads'];
function stopEverything() {
  if (score.playing) score.stop();
  if (metro.running) $('mStart').click();
  if (droneOn) $('vDrone').click();
  if (wu.running) stopWarmup();
  setPedal(false);
  for (const m of [...held.keys()]) userUp(m, true);
  engine.stopAll();
  toast('Alles gestoppt', 1000);
}
// shortcuts that are not notes. Returns true if handled.
function shortcut(e) {
  const c = e.code;
  if (e.altKey && !e.ctrlKey && !e.metaKey) {
    const d = /^Digit([0-9])$/.exec(c);
    if (d) { navTo(+d[1] ? TAB_ORDER[+d[1] - 1] : 'scan'); return true; }
    if (c === 'ArrowUp') { setKeys(currentKeys() - keyStep()); return true; }
    if (c === 'ArrowDown') { setKeys(currentKeys() + keyStep()); return true; }
    if (c === 'KeyW') { if (activeTab === 'sing') notesView('score'); else if (activeTab !== 'score') showTab('score'); practiceSpot(); return true; }
    if (c === 'KeyL') { $('loopOn').checked = !$('loopOn').checked; applyLoop(); toast('Schleife ' + ($('loopOn').checked ? 'an' : 'aus'), 1000); return true; }
    if (c === 'KeyA') { $('setA').click(); toast('Schleife ab Takt ' + $('loopA').value, 1000); return true; }
    if (c === 'KeyB') { $('setB').click(); toast('Schleife bis Takt ' + $('loopB').value, 1000); return true; }
    if (c === 'KeyM') { quickMetro(); return true; }
    if (c === 'KeyS') { setMic(!pitch.running); return true; }
    if (c === 'KeyF') { setPianoMode(!pianoMode); return true; }
    if (c === 'KeyP') { $('pedalBtn').dispatchEvent(new PointerEvent('pointerdown')); $('pedalBtn').dispatchEvent(new PointerEvent('pointerup')); return true; }
    return false;
  }
  if (e.ctrlKey || e.metaKey) return false;
  if (c === 'F1' || e.key === '?') { toggleHelp(); return true; }
  if (c === 'Escape' && !$('viewMenu').classList.contains('hidden')) { viewMenu(false); return true; }
  if (c === 'Escape' && scoreFocus) { setScoreFocus(false); return true; }
  if (c === 'Escape') {
    if (!$('help').classList.contains('hidden')) toggleHelp(false);
    else if (!$('menu').classList.contains('hidden')) openMenu(false);
    else if (pianoMode) setPianoMode(false);
    else stopEverything();
    return true;
  }
  if (c === 'ArrowLeft') { setKbdBase(kbdBase - 12); return true; }
  if (c === 'ArrowRight') { setKbdBase(kbdBase + 12); return true; }
  const scoreTab = activeTab === 'score' && score.steps.length;
  if (c === 'ArrowUp' || c === 'ArrowDown') {
    const d = c === 'ArrowUp' ? 1 : -1;
    if (scoreTab) { setTempo(Math.round(+$('tempo').value) + 5 * d); toast(`Tempo ${$('tempoPct').textContent} · ${$('tempoBpm').textContent}`, 900); }
    else { setTranspose(settings.transpose + d); toast('Transponieren ' + (settings.transpose > 0 ? '+' : '') + settings.transpose, 900); }
    return true;
  }
  if (c === 'PageUp' && score.steps.length) { $('prevBar').click(); return true; }
  if (c === 'PageDown' && cdBeat(0.5)) return true; // a foot pedal
  if (c === 'PageDown' && score.steps.length) { $('nextBar').click(); return true; }
  if (c === 'Home' && score.steps.length) { score.gotoMeasure(1); return true; }
  if (c === 'End' && score.steps.length) { score.gotoMeasure(score.measureCount); return true; }
  if (c === 'Enter' && scoreTab) { $('startToneBtn').click(); return true; }
  if (c === 'KeyA' && scoreTab && !e.shiftKey) { toggleAutoScroll(); return true; }
  if (c === 'KeyF' && scoreTab && !e.shiftKey) { setScoreFocus(!scoreFocus); return true; }
  if (c === 'KeyK' && scoreTab && !e.shiftKey) { toggleAcc(); return true; }
  if (c === 'KeyS' && scoreTab && !e.shiftKey && !kbdDown.size && !$('skipRestBtn').classList.contains('hidden')) { $('skipRestBtn').click(); return true; }
  return false;
}
window.addEventListener('keydown', (e) => {
  if (inField(e) || rollTest) return;
  if (activeTab === 'scan' && !(e.altKey && /^Digit/.test(e.code))) { if (!scanCmp && !scanChk && $('omr').classList.contains('omr-pages') && !document.querySelector('.modal:not(.hidden)') && omr.viewKey(e)) { e.preventDefault(); return; } if (e.code === 'Escape') { if (scanCmp) scanShut(); else if (omr.crop) omrCropEnd(); else if (omr.stream) $('omrCamEnd').onclick(); e.preventDefault(); } else if (e.code === 'Space' && omr.stream) { e.preventDefault(); if (document.activeElement) document.activeElement.blur(); if (!e.repeat) omrShoot(); } return; } // Ctrl+V belongs to the dialog
  if (activeTab === 'arrange' && arr && arr.key(e)) { e.preventDefault(); return; }
  if (activeTab === 'audio' && ton) { if (ton.key(e)) { e.preventDefault(); return; } if (!e.altKey) return; }
  if (activeTab === 'edit' && edGlobalKey(e)) { e.preventDefault(); return; }
  if (activeTab === 'edit' && !$('edKeyDlg').classList.contains('hidden')) { if (e.code === 'Escape') { closeKeyDlg(); e.preventDefault(); } return; }
  if (activeTab === 'edit' && $('edProps').classList.contains('hidden') && $('edNewDlg').classList.contains('hidden') && $('help').classList.contains('hidden') && (!editor.rec || e.code === 'Escape' || e.code === 'Space')) {
    const pianoNote = edPianoOn && !e.altKey && !e.ctrlKey && !e.metaKey && (!e.shiftKey || shiftNotes()) && KEYMAP[e.code] != null;
    if (!pianoNote) {
      if (edPianoOn && !e.altKey && !e.ctrlKey && !e.metaKey && edPianoKey(e)) { e.preventDefault(); return; }
      if (editor.key(e)) { e.preventDefault(); return; }
      if (!e.altKey && !e.ctrlKey && !e.metaKey && !/^F\d+$/.test(e.code) && e.key !== '?') { if (KEYMAP[e.code] != null) e.preventDefault(); return; }
    }
  }
  if (activeTab === 'pads' && pult && pult.key(e)) { e.preventDefault(); return; }
  if (activeTab === 'drums' && trommel && trommel.key(e)) { e.preventDefault(); return; }
  if (activeTab === 'score' && kitWin && kitWin.open() && score.hasDrums && e.code !== 'Space' && !e.ctrlKey && !e.metaKey && !e.altKey && !document.querySelector('.lib-dlg') && kitWin.keys()[e.code] != null) { e.preventDefault(); if (!e.repeat) drumPlayed(kitWin.keys()[e.code], e.shiftKey ? 1 : 0.8); return; }
  if (e.repeat && KEYMAP[e.code] != null) { e.preventDefault(); return; }
  if (e.code === 'Space' && !e.ctrlKey && !e.altKey && !e.metaKey) {
    e.preventDefault();
    if (e.repeat || cdBeat(0.5)) return;
    if (activeTab === 'score' && score.steps.length && !held.size) $('playBtn').click();
    else { setPedal(true); spacePedal = true; }
    return;
  }
  if (!(shiftNotes() && e.shiftKey && !e.altKey && KEYMAP[e.code] != null) && shortcut(e)) { e.preventDefault(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const off = KEYMAP[e.code];
  if (off == null || e.repeat) return;
  e.preventDefault();
  // auto-repeat that arrives as keyup+keydown pairs (some Linux setups): keep the note sounding
  const pend = kbdUpTimers.get(e.code);
  if (pend) { clearTimeout(pend); kbdUpTimers.delete(e.code); return; }
  if (kbdDown.has(e.code)) return;
  const m = kbdBase + off;
  kbdDown.set(e.code, m);
  userDown(m, e.shiftKey && !shiftNotes() ? 1 : 0.75);
  if (settings.follow) keysEnsure([m]);
});
// ----- test: how many keys / fingers arrive at the same time? -----
let rollTest = null;
const PC_LAYOUTS = { std: 'Standard (Y–M und Q–P)', hands: 'Zwei Hände (Y X C V B und I O P Ü +)', row: 'Eine Reihe mit Umschalttasten', own: 'Eigene Tasten' };
const PC_HINT = { row: '⇧ Y X C V und M , . - ⇧: zehn Töne in einer Reihe. Die beiden Umschalttasten zählen bei fast allen Tastaturen extra.', own: 'Deine Tasten aus dem Test, von links nach rechts als weiße Tasten.' };
const pcKeyName = (c) => (c === 'ShiftLeft' || c === 'ShiftRight' ? '⇧' : ((layoutMap && layoutMap.get(c)) || (isDE && DE_KEYS[c]) || c.replace(/^Key|^Digit/, '').replace('Comma', ',').replace('Period', '.').replace('Slash', '/').replace('IntlBackslash', '<')).toUpperCase());
function keyTest() {
  if (rollTest) return;
  stopEverything();
  const d = document.createElement('div');
  d.className = 'modal lib-dlg';
  d.innerHTML = `<div class="modal-card kt-card"><h3>Test: 10 Finger</h3>
    <p class="muted small">Halte alle zehn Tasten${isTouchDev ? ' (oder Finger im Feld)' : ''} gleichzeitig gedrückt. Gezählt wird, was wirklich bei Cantoro ankommt.</p>
    <div class="kt-pad"><b id="ktNow">0</b><span id="ktKeys"></span><small id="ktMax">Höchstwert: 0</small></div>
    <p class="small" id="ktMsg"></p>
    <button class="btn primary hidden" id="ktOwn"></button>
    <label class="small">Belegung der Tastatur <select id="ktLay"></select></label>
    <div class="row-inline end"><button class="btn" data-reset>Neu zählen</button><button class="btn" data-x>Fertig</button></div></div>`;
  document.body.appendChild(d);
  const down = new Map(), q = (id) => d.querySelector('#' + id);
  let max = 0, best = [], touch = isTouchDev;
  const show = () => {
    const n = down.size;
    if (n > max) { max = n; best = [...down.keys()].filter((k) => typeof k === 'string'); }
    q('ktNow').textContent = n; q('ktKeys').textContent = [...down.values()].join(' '); q('ktMax').textContent = 'Höchstwert: ' + max;
    q('ktMsg').textContent = max >= 10 ? 'Alle zehn kommen an.' : max < 2 ? '' : touch
      ? `${max} Finger kamen an. Waren es mehr, begrenzt sie das Gerät oder eine Systemgeste: Am iPad „Gesten mit 4 & 5 Fingern“ (Einstellungen → Multitasking & Gesten), auf Android den Screenshot mit drei Fingern bzw. der Handfläche ausschalten.`
      : `${max} Tasten kamen an. Hast du mehr gehalten, hat die Tastatur die übrigen verschluckt; welche, hängt davon ab, was zuerst liegt. ${settings.pcLayout === 'row' ? 'Bleibt es auch mit den Umschalttasten unter zehn, begrenzt die Tastatur selbst (Bluetooth oft auf 6 plus Umschalttasten). Dann hilft nur eine Tastatur mit „N-Key-Rollover“ oder ein MIDI-Keyboard.' : 'Probier „Eine Reihe mit Umschalttasten“. Oder suche zehn Tasten, die zusammen ankommen, und übernimm sie.'}`;
    q('ktOwn').classList.toggle('hidden', best.length < 8 || n > 0);
    q('ktOwn').textContent = `Diese ${best.length} Tasten als Töne belegen`;
  };
  const onKey = (e) => {
    if (e.target.closest && e.target.closest('.kt-card select, .kt-card button') && ['Space', 'Enter', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code)) return;
    e.preventDefault(); e.stopPropagation(); touch = false;
    if (e.type === 'keydown') { if (e.code === 'Escape') { close(); return; } if (!e.repeat) down.set(e.code, pcKeyName(e.code)); } else down.delete(e.code);
    if (!e.shiftKey) { down.delete('ShiftLeft'); down.delete('ShiftRight'); }
    show();
  };
  const onPt = (e) => { e.preventDefault(); touch = true; if (e.type === 'pointerdown') down.set(e.pointerId, '●'); else down.delete(e.pointerId); show(); };
  const clear = () => { down.clear(); show(); };
  const close = () => { rollTest = null; removeEventListener('keydown', onKey, true); removeEventListener('keyup', onKey, true); removeEventListener('blur', clear); d.remove(); };
  addEventListener('keydown', onKey, true); addEventListener('keyup', onKey, true); addEventListener('blur', clear);
  const pad = d.querySelector('.kt-pad');
  ['pointerdown', 'pointerup', 'pointercancel'].forEach((t) => pad.addEventListener(t, onPt));
  ['touchstart', 'touchmove'].forEach((t) => pad.addEventListener(t, (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false }));
  d.querySelector('[data-x]').onclick = close;
  const reset = () => { max = 0; best = []; clear(); };
  d.querySelector('[data-reset]').onclick = (e) => { reset(); e.currentTarget.blur(); };
  const lay = () => { q('ktLay').innerHTML = pcLayOptions(); };
  q('ktLay').onchange = (e) => { pickPcLayout(e.target.value); e.target.blur(); reset(); };
  q('ktOwn').onclick = () => { settings.pcOwn = best.slice(); pickPcLayout('own'); lay(); toast(`${best.map(pcKeyName).join(' ')} sind jetzt Töne, von links nach rechts.`, 3500); q('ktOwn').blur(); };
  lay(); rollTest = { close };
  show();
}
const pcLayOptions = () => Object.entries(PC_LAYOUTS).filter(([k]) => k !== 'own' || (settings.pcOwn || []).length).map(([k, n]) => `<option value="${k}"${(settings.pcLayout || 'std') === k ? ' selected' : ''}>${n}</option>`).join('');
function pickPcLayout(id) {
  settings.pcLayout = id; saveSettings(); setPcLayout(id); $('sPcLay').innerHTML = pcLayOptions();
  kbs.forEach((k) => k.updateLabels());
  if (PC_HINT[id]) toast(PC_HINT[id] + (id === 'row' && /Win/.test(navigator.platform) ? ' Fragt Windows nach der „Einrastfunktion“, schalte sie dort aus.' : ''), 7000);
}
const kbdUpTimers = new Map();
window.addEventListener('keyup', (e) => {
  if (activeTab === 'pads' && pult && e.code !== 'Space' && pult.key(e, false)) return;
  if (e.code === 'Space') {
    if (!inField(e)) e.preventDefault(); // a focused button must not fire on Space release
    if (spacePedal) { spacePedal = false; setPedal(false); }
    return;
  }
  // Windows reports only one release when both Shift keys were held
  if (/^Shift/.test(e.code) && !e.shiftKey) for (const c of ['ShiftLeft', 'ShiftRight']) if (c !== e.code && kbdDown.has(c)) { const n = kbdDown.get(c); kbdDown.delete(c); userUp(n); }
  const m = kbdDown.get(e.code);
  if (m == null) return;
  e.preventDefault();
  clearTimeout(kbdUpTimers.get(e.code));
  kbdUpTimers.set(e.code, setTimeout(() => {
    kbdUpTimers.delete(e.code);
    if (kbdDown.get(e.code) !== m) return;
    kbdDown.delete(e.code);
    userUp(m);
  }, 14));
});
// characters printed on the user's physical keys (layout aware where supported)
if (navigator.keyboard && navigator.keyboard.getLayoutMap) navigator.keyboard.getLayoutMap().then((m) => { layoutMap = m; setPcLayout(settings.pcLayout); kbs.forEach((k) => k.updateLabels()); }).catch(() => {});
const DE_KEYS = { KeyZ: 'Y', KeyY: 'Z', Semicolon: 'Ö', Slash: '-', BracketLeft: 'Ü', BracketRight: '+', Equal: '´' };
function pcLabel(midi) {
  const codes = Object.entries(KEYMAP).filter(([, off]) => kbdBase + off === midi).map(([c]) => c);
  if (!codes.length) return '';
  const ch = (c) => (/^Shift/.test(c) ? '⇧' : layoutMap && layoutMap.get(c)) || (isDE && DE_KEYS[c]) || c.replace(/^Key|^Digit/, '').replace('Comma', ',').replace('Period', '.').replace('Semicolon', ';').replace('Slash', '/').replace('BracketLeft', '[').replace('BracketRight', ']').replace('Equal', '=');
  return codes.map(ch).map((x) => x.toUpperCase()).join(' ');
}
window.addEventListener('blur', () => {
  for (const t of kbdUpTimers.values()) clearTimeout(t);
  kbdUpTimers.clear(); kbdDown.clear();
  for (const m of [...held.keys()]) userUp(m, true);
});

const inNotes = (t = activeTab) => t === 'score' || t === 'edit' || t === 'sing'; // the three views of a piece
// the sheet comes first: in "Noten üben" and "Bearbeiten" the keyboard is folded until it is opened there
let handFold = false;
const folds = (t = activeTab) => t === 'voice' || inNotes(t); // areas that start with the keyboard folded
function foldFor(was) {
  const app = $('app');
  // right after a reload the look comes from the area of the last time (index.html), it was not folded by hand
  if (document.documentElement.dataset.boot && folds()) { try { handFold = !!JSON.parse(localStorage.getItem('webpiano-session')).look.hand; } catch (e) { handFold = false; } }
  else if (!folds(was)) handFold = app.classList.contains('folded') && !autoFold;
  if (!folds() && !folds(was)) return;
  autoFold = false;
  app.classList.toggle('folded', folds() ? !(settings.kbOpen || {})[activeTab] : handFold); syncFold();
  if (!app.classList.contains('folded')) setTimeout(() => kbs.forEach((k) => k.clampScroll()), 50);
}
const syncFold = () => $('kbFold').classList.toggle('flip', $('app').classList.contains('folded'));
$('kbFold').onclick = () => {
  const f = $('app').classList.toggle('folded');
  syncFold();
  autoFold = false;
  // opened or folded by hand stays that way, for reading and for editing on its own
  if (folds()) { settings.kbOpen = { ...settings.kbOpen, [activeTab]: !f }; saveSettings(); }
  else if (isPhone && !isPortrait() && activeTab !== 'play') { settings.kbOpenL = !f; saveSettings(); }
  applyKbH(); if (activeTab === 'edit') pcAuto();
  if (!f) setTimeout(() => kbs.forEach((k) => k.clampScroll()), 50);
};
const octave = (d) => (rowsLinked() ? kbs.slice(1) : kbs).forEach((k) => k.scrollOctave(d));
$('octDown').onclick = () => octave(-1);
$('octUp').onclick = () => octave(1);
// key size = number of visible white keys, stored per orientation
function setKeys(n, from) {
  n = Math.max(isPortrait() ? 5 : 7, Math.min(isPortrait() ? 24 : 36, Math.round(n)));
  if (isPortrait()) settings.keysP = n; else settings.keysL = n;
  showKeys(n, from);
  syncKeysUI();
  saveSettings();
}
function syncKeysUI() {
  $('keysVal').textContent = currentKeys();
  $('sKeysL').value = settings.keysL; $('sKeysLv').textContent = settings.keysL;
  $('sKeysP').value = settings.keysP; $('sKeysPv').textContent = settings.keysP;
}
const keyStep = () => (currentKeys() >= 16 ? 2 : 1);
$('keyNarrow').onclick = () => setKeys(currentKeys() + keyStep());
$('keyWide').onclick = () => setKeys(currentKeys() - keyStep());
$('qKeysMore').onclick = $('keyNarrow').onclick;
$('qKeysLess').onclick = $('keyWide').onclick;
let lastPortrait = isPortrait();
window.addEventListener('resize', () => {
  if (isPortrait() === lastPortrait) return;
  lastPortrait = isPortrait();
  if (pianoMode && !settings.dual) buildKeyboards();
  else showKeys(currentKeys());
  syncKeysUI();
  applyKbH();
});
let fitTimer = 0;
window.addEventListener('resize', () => {
  // not while a text field has the focus: the on-screen keyboard resizes the window, too
  if (document.activeElement && document.activeElement.matches('input, textarea')) return;
  clearTimeout(fitTimer); fitTimer = setTimeout(applyKbH, 150);
});
let scrollLock = false;
$('scrollLock').onclick = () => {
  scrollLock = !scrollLock;
  $('scrollLock').classList.toggle('on', scrollLock);
  kbs.forEach((k) => { k.releaseAll(); k.scrollMode = scrollLock; });
  toast(scrollLock ? 'Schiebe-Modus: Wischen verschiebt die Tastatur.' : 'Spiel-Modus');
};

// ---------------- tabs ----------------
// navigation by the user: "Klavier" opens the keys-only view – on phones in real fullscreen,
// on tablets and computers it fills the app window (the window itself stays as it is)
/** beginner mode: "Üben" begins with the files, one piece is open at a time */
function filesFirst() { if (score.playing) score.pause(); $('library').classList.remove('hidden'); renderLibrary(); }
function navTo(t) {
  if (inNotes(t) && inNotes() && (t !== activeTab || t === 'sing')) { if (t !== 'sing' && activeTab !== 'sing') $('library').classList.add('hidden'); notesView(t); return; } // the same piece in another view
  showTab(t); if (t === 'sing') singHome(); else if (t === 'score' && easy()) filesFirst();
  if (t === 'play' && isPhone && settings.playKeys && !pianoMode && !reader.on()) setPianoMode(true); // keys-only fullscreen: phones only
}
const mini = setupMini({ settings, save: () => saveSettings(), down: (m, v) => userDown(m, v), up: (m) => userUp(m), nameOf: (m) => noteName(m, settings.naming), ico, where: () => activeTab === 'sing' || activeTab === 'score', onChange: (on) => { document.querySelectorAll('[data-mini]').forEach((b) => b.classList.toggle('on', on)); } });
const TOOL_TABS = ['voice', 'trainer', 'tune', 'tools', 'guitar', 'drums', 'pads'];
document.querySelectorAll('.tab[data-tab], #bottomNav [data-tab]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.tab === 'edit') editorMenu(b); else navTo(b.dataset.tab); }));
/** "Editor" has three parts, chosen in a small menu under the entry */
function editorMenu(b) {
  popMenu(b, [['pen', '<b>Notensatz</b>', 'Alt+7', () => navTo('edit'), activeTab === 'edit' || null], ['omr', omr.busy ? '<b>Noten erkennen</b> <em class="pm-run">läuft</em>' : '<b>Noten erkennen</b>', 'Alt+0', () => navTo('scan'), activeTab === 'scan' || null], ['arr', '<b>Arrangieren</b>', '', () => navTo('arrange'), activeTab === 'arrange' || null], ['wave', '<b>Audio</b>', '', () => navTo('audio'), activeTab === 'audio' || null]]);
}
$('toolsBar').onclick = (e) => { const b = e.target.closest('[data-tab]'); if (b) navTo(b.dataset.tab); };
document.addEventListener('visibilitychange', () => { if (document.hidden && mit && !score.playing) mit.close(); });
window.__reader = () => reader; window.__showTab = (t) => showTab(t); // used by the layout checks in tests
let coach = null;
function showTab(t) {
  if (pianoMode && t !== 'play') { pmPrevTab = t; setPianoMode(false); return; } // a file opened from outside while only the keys are shown
  if (t !== activeTab && !((engine.autoUntil || 0) > engine.now)) roomIn(); // a room belongs to its piece
  if (t !== 'score' && activeTab === 'score') { if (score.playing && score.mode === 'sing') score.pause(); mit.close(); }
  if (t !== 'edit' || scanChk) { plausClose(); chkEnd(); }
  // a hint that belongs to the area just left must not cover the next one
  if (t !== activeTab && Date.now() - (toast.at || 0) > 400) $('toast').classList.add('hidden');
  const was = activeTab;
  activeTab = t;
  if (t === 'arrange') setTimeout(() => { if (activeTab === 'arrange') openArrange(); }, 0); else if (was === 'arrange' && arr) arr.halt();
  if (t === 'drums') setTimeout(() => { if (activeTab === 'drums') openDrums(); }, 0); else if (was === 'drums' && trommel) trommel.halt();
  if (t === 'pads') setTimeout(() => { if (activeTab === 'pads') openPads(); }, 0); else if (was === 'pads' && pult) pult.halt();
  if (t === 'audio') setTimeout(() => { if (activeTab === 'audio') openTon(); }, 0); else if (was === 'audio' && ton) ton.halt();
  if (t === 'scan') omrEnter(was); else if (was === 'scan') omrLeave();
  $('app').dataset.tab = t; if (typeof bandReady !== 'undefined' && bandReady) applySide();
  if (t === 'play') setTimeout(() => { if (activeTab === 'play') reader.show(); }, 0); else reader.halt();
  plog.area = t === 'trainer' ? trainerMode : t;
  if (t === 'trainer' && trainerMode === 'dash') renderDash();
  $('pageTitle').textContent = TITLES[t] || '';
  const ed = /^(scan|arrange|audio)$/.test(t) ? 'edit' : t; // writing, scanning and arranging are the parts of the editor
  document.querySelectorAll('#bottomNav [data-tab], .tabs [data-tab]').forEach((b) => b.classList.toggle('active', b.dataset.tab === ed));
  ['bnMore', 'tabMore'].forEach((id) => $(id).classList.toggle('active', (TOOL_TABS.includes(t) && !(t === 'voice' && easy())) || t === 'settings'));
  document.querySelectorAll('#menu [data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === t));
  if (TOOL_TABS.includes(t) && settings.lastTool !== t) { settings.lastTool = t; saveSettings(); }
  if (was === 'sing' && t !== 'sing') singLeave();
  if (inNotes(t)) { if (settings.notenView !== t) { settings.notenView = t; saveSettings(); } }
  else $('library').classList.add('hidden');
  if (t !== 'tune' && typeof tuner !== 'undefined' && tuner.running) tnStop();
  if (t !== 'guitar' && typeof chordL !== 'undefined') gStopAll();
  foldFor(was); applyKbH(); mini.sync(); syncKit(); if (t === 'edit' || was === 'edit') pcAuto();
  document.querySelectorAll('#toolsBar [data-tab]').forEach((b) => { const on = b.dataset.tab === t; b.classList.toggle('on', on); if (on) requestAnimationFrame(() => { const p = b.parentElement; p.scrollLeft = b.offsetLeft - p.offsetLeft - (p.clientWidth - b.offsetWidth) / 2; }); });
  document.querySelectorAll('.panel').forEach((p) => p.classList.toggle('active', p.id === 'tab-' + t));
  if (t !== 'score' && score.playing) score.pause();
  if (t !== 'score' && scoreFocus) setScoreFocus(false);
  if (t !== 'edit') { if (editor.play) editor.stopPlay(); if (editor.rec) editor.stopRecording(); }
  if (t === 'guitar') gOpen(); if (t === 'edit') { if (!$('edPal').innerHTML) setEdTab(); editorShown(); } // built when they are needed for the first time
  if (t === 'score' || t === 'edit' || t === 'voice') fitKb(); // now that the toolbars have their height
  if (inNotes(t)) setTimeout(() => { if (docsReady) viewSync(); }, 0);
  if (t !== 'trainer') { if (noteTrainer.active) stopReading(); ear.stop(); }
  if (t !== 'voice' && wu.running) stopWarmup();
  if (t !== 'tune' && tnRefOn) { $('tnRefHold').checked = false; tnRefOn = false; engine.stopDrone(); }
  if (/^(sing|play)$/.test(t) || /^(sing|play)$/.test(was)) applyWakeLock();
  if (t === 'play') updateNow();
  if (t === 'voice') drawTrace(); if (coach) { if (t !== 'voice') coach.close(); else if (was !== 'voice') coach.home(); toroHint(t); }
}

// ---------------- instruments ----------------
const instSel = $('instrument');
// sounds that come with the app and those from the user's SoundFonts
var fonts = [];
const ownSounds = () => fonts.flatMap((f) => f.use.map((i) => ({ id: `sf:${f.id}:${i}`, name: (f.all.find((p) => p.i === i) || {}).name || '?', font: f })));
const soundName = (id) => (INSTRUMENTS.find((x) => x.id === id) || ownSounds().find((x) => x.id === id) || {}).name || '';
function soundOptions(sel, only) {
  const o = (x) => `<option value="${x.id}"${x.id === sel ? ' selected' : ''}>${esc(x.name)}</option>`, own = ownSounds();
  const L = INSTRUMENTS.filter((x) => !only || only.includes(x.id)); return (only ? L.map(o).join('') : [...new Set(L.map((x) => x.g))].map((g) => `<optgroup label="${g}">${L.filter((x) => x.g === g).map(o).join('')}</optgroup>`).join('')) + (own.length ? `<optgroup label="Eigene SoundFonts">${own.map(o).join('')}</optgroup>` : '');
}
instSel.innerHTML = soundOptions();
instSel.value = settings.instrument;
instSel.onchange = () => {
  settings.instrument = instSel.value;
  engine.setInstrument(instSel.value);
  engine.init();
  saveSettings();
  $('mlInstrument').value = $('sInst').value = instSel.value;
};
$('mlInstrument').innerHTML = $('sInst').innerHTML = instSel.innerHTML; $('sInst').value = settings.instrument;
$('sInst').onchange = () => { instSel.value = $('sInst').value; instSel.onchange(); };
$('mlInstrument').value = settings.instrument;
$('mlInstrument').onchange = () => { instSel.value = $('mlInstrument').value; instSel.onchange(); };
function refreshSounds() {
  if (!INSTRUMENTS.some((x) => x.id === settings.instrument) && !ownSounds().some((x) => x.id === settings.instrument)) { settings.instrument = 'grand'; engine.setInstrument('grand'); saveSettings(); }
  instSel.innerHTML = $('mlInstrument').innerHTML = $('sInst').innerHTML = soundOptions(settings.instrument);
  instSel.value = $('mlInstrument').value = $('sInst').value = settings.instrument;
  const a = $('accInst'); a.innerHTML = accSounds(); a.value = settings.acc.inst; if (a.selectedIndex < 0) { a.value = settings.acc.inst = 'auto'; saveSettings(); if (score.acc) score.acc.inst = 'grand'; }
  if (score.staves && score.staves.length) renderMixer();
}
const accSounds = () => '<option value="auto">Klang: passend</option>' + soundOptions(settings.acc.inst, ['grand', 'piano', 'organ', 'harpsichord', 'strings', 'epiano', 'guitar', 'choir']);
engine.onFont = (id, st, f) => {
  if (st === 'error') toast(`${soundName(id) || 'Klang'}: ${f.error}`, 5000);
  if (st === 'ready') showOffline();
  if (st === 'ready' && f.thinned) toast(`„${soundName(id)}“ ist sehr groß und wurde für dieses Gerät verkleinert geladen.`, 4000);
  const busy = [...engine.fonts.values()].some((x) => x.state === 'loading');
  $('sampleStatus').textContent = busy ? 'Klang wird geladen …' : engine.sampleState === 'loading' ? $('sampleStatus').textContent : '';
};
const fmtMB = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(n < 1e7 ? 1 : 0).replace('.', ',')} MB` : `${Math.round(n / 1e3)} kB`);
function renderFonts() {
  $('sndFonts').innerHTML = fonts.map((f) => `<div class="srow" data-f="${f.id}"><span>${esc(f.name)} <small class="muted">${f.use.length} von ${f.all.length} Klängen in der Auswahl · ${fmtMB(f.size)}</small></span><span class="data-btns"><button class="btn" data-a="pick">Klänge wählen</button><button class="btn" data-a="del" aria-label="${esc(f.name)} löschen"><svg class="i"><use href="#i-trash"/></svg></button></span></div>`).join('');
}
$('sndFonts').onclick = async (e) => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const f = fonts.find((x) => x.id === b.closest('[data-f]').dataset.f);
  if (b.dataset.a === 'pick') { pickSounds(f); return; }
  libDialog('SoundFont löschen?', `<p>„${esc(f.name)}“ (${fmtMB(f.size)}) wird von diesem Gerät entfernt.</p>`, async () => { await removeFont(f.id); fonts = fonts.filter((x) => x !== f); renderFonts(); refreshSounds(); }).querySelector('[data-ok]').textContent = 'Löschen';
};
// choose which presets of a font appear in the sound menu (a GM font has over a hundred)
function pickSounds(f) {
  const use = new Set(f.use);
  const d = libDialog(`Klänge aus „${esc(f.name)}“`, `<input type="search" class="snd-q" placeholder="Suchen …" aria-label="Klänge suchen"><div class="snd-list"></div><p class="muted small">Ausgewählte Klänge stehen in der Klangauswahl, im Mixer und beim Audio-Export.</p>`, async () => {
    f.use = f.all.filter((p) => use.has(p.i)).map((p) => p.i);
    await saveFont(f); renderFonts(); refreshSounds();
    if (f.use.length) toast('Die Klänge stehen jetzt in der Klangauswahl unter „Eigene SoundFonts“.', 3500);
  });
  d.querySelector('[data-ok]').textContent = 'Übernehmen';
  const list = d.querySelector('.snd-list'), draw = () => {
    const q = d.querySelector('.snd-q').value.trim().toLowerCase();
    list.innerHTML = f.all.filter((p) => !q || p.name.toLowerCase().includes(q)).map((p) => `<div><label><input type="checkbox" data-i="${p.i}"${use.has(p.i) ? ' checked' : ''}><span>${esc(p.name)}</span></label><button class="mini" data-play="${p.i}" aria-label="${esc(p.name)} anhören">▶</button></div>`).join('') || '<p class="muted small">Nichts gefunden.</p>';
  };
  d.querySelector('.snd-q').oninput = draw;
  list.onchange = (e) => { const i = +e.target.dataset.i; if (e.target.checked) use.add(i); else use.delete(i); };
  list.onclick = async (e) => {
    const b = e.target.closest('[data-play]'); if (!b) return;
    const id = `sf:${f.id}:${b.dataset.play}`;
    await engine.init(); b.textContent = '…';
    const ok = await engine.loadFont(id); b.textContent = '▶';
    if (ok) { engine.stopAll('auto'); [60, 64, 67, 72].forEach((m, k) => engine.playNoteAs(id, m, 0.7, engine.now + 0.03 + k * 0.18, 1.6 - k * 0.18)); }
  };
  draw();
  return d;
}
async function importFonts(files) {
  for (const file of files) {
    try {
      toast(`„${file.name}“ wird gespeichert …`, 60000);
      const f = await addFont(file);
      try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* optional */ }
      fonts.push(f); renderFonts(); refreshSounds();
      toast(`„${f.name}“ geladen: ${f.all.length} ${f.all.length === 1 ? 'Klang' : 'Klänge'}`, 3000);
      pickSounds(f);
    } catch (e) { console.warn(e); toast(`${file.name}: ${e.message}`, 6000); }
  }
}
$('sndFile').onchange = (e) => { importFonts([...e.target.files]); e.target.value = ''; };
async function showOffline() { const s = await offlineState(); $('sndState').textContent = s.off ? 'In diesem Browserfenster nicht möglich (privater Modus?)' : s.have >= s.all ? 'Alle Klänge sind auf diesem Gerät (18 MB)' : `${s.have} von ${s.all} Klangdateien (zusammen 18 MB)`; $('sndKeep').classList.toggle('hidden', !!s.off || s.have >= s.all); }
async function keepSounds() { $('sndKeep').disabled = true; try { await keepAll((a, n) => { $('sndState').textContent = `Lädt … ${a} von ${n}`; }); } catch (e) { /* shown below */ } $('sndKeep').disabled = false; showOffline(); }
$('sndKeep').onclick = keepSounds;
listFonts().then((l) => { fonts = l; renderFonts(); refreshSounds(); if (settings.instrument.startsWith('sf:')) engine.setInstrument(settings.instrument); }).catch(() => refreshSounds());
showOffline();
// fetch the other sounds quietly once the app is idle – not on mobile data or with data saver on
setTimeout(() => { const c = navigator.connection || {}; if (navigator.onLine !== false && !c.saveData && c.type !== 'cellular' && window.caches) keepSounds(); }, 20000);

// ---------------- play tab quick controls ----------------
$('qLabels').checked = settings.labels !== 'off';
$('qLabels').onchange = () => { applyLabels($('qLabels').checked ? 'white' : 'off'); };
$('qDual').checked = settings.dual;
$('qDual').onchange = () => { settings.dual = $('qDual').checked; $('sDual').checked = settings.dual; saveSettings(); buildKeyboards(); };
document.querySelectorAll('[data-transpose]').forEach((b) => b.addEventListener('click', () => setTranspose(settings.transpose + +b.dataset.transpose)));
function setTranspose(v) {
  settings.transpose = Math.max(-12, Math.min(12, v));
  $('transposeVal').textContent = (settings.transpose > 0 ? '+' : '') + settings.transpose;
  $('sTranspose').value = settings.transpose;
  saveSettings();
  updateKbInfo();
}
function applyLabels(v) {
  settings.labels = v;
  $('sLabels').value = v;
  $('qLabels').checked = v !== 'off';
  kbs.forEach((k) => k.updateLabels());
  saveSettings();
}

// ---------------- score ----------------
const markAll = (m, cls, on) => { if (m >= DRUM) { if (kitWin && kitWin.open()) { if (cls === 'hint') kitWin.kit.mark(m - DRUM, 'hint', on); else if (on) kitWin.kit.flash(m - DRUM, 'mark', 160); } return; } kbs.forEach((k) => k.setMark(m, cls, on)); };
const flashAll = (m, cls, ms) => { if (m >= DRUM) { if (kitWin && kitWin.open()) kitWin.kit.flash(m - DRUM, cls, ms || 350); } else kbs.forEach((k) => k.flash(m, cls, ms)); };
let uePlan = null; // js/ueplan.js
const score = new ScorePlayer({
  container: $('osmd'),
  engine,
  hooks: {
    transpose: () => settings.transpose,
    expr: () => settings.expr, room: () => roomIn(roomOfScore()),
    mark: markAll,
    clearMarks: () => kbs.forEach((k) => ['mark-r', 'mark-l', 'mark-auto', 'hint'].forEach((c) => k.clearMarks(c)), kitWin && kitWin.kit.clear()),
    // the big keyboard stays where it is while a piece plays; the overview strip above it shows every lit key
    ensureVisible: () => {},
    flashWrong: (m) => flashAll(m, 'wrong'),
    flashOk: (m) => flashAll(m, 'good', 250),
    onState: () => { updateScoreUI(); syncMediaSession(); if (mit) { if (!score.playing) mit.ended(); mit.show(); } if (!score.playing && uePlan) uePlan.rest(); },
    singStart: () => mit.begin(), onSing: (n) => mit.plan(n),
    onBusy: (on) => { $('viewPill').classList.toggle('vm-busy', on); $('viewMenu').classList.toggle('vm-busy', on); if (on) return; syncView(); const r = score.layRes; if (!r) return; const w = r.want, g = r.got, t = [w.mpl > g.mpl && `${w.mpl} Takte je Zeile`, w.lps > g.lps && `${w.lps} Zeilen je Seite`].filter(Boolean); if (t.length) toast(`${t.join(' und ')} wären zu klein zum Lesen. Gezeigt: ${[w.mpl > g.mpl && `${g.mpl} ${g.mpl > 1 ? 'Takte' : 'Takt'}`, w.lps > g.lps && `${g.lps} ${g.lps > 1 ? 'Zeilen' : 'Zeile'}`].filter(Boolean).join(', ')}.`, 4000); },
    onStats: () => updateScoreStats(),
    onStep: () => { put($('barNum'), score.currentMeasure()); showTempo(); markCurrentMeasure(); updateSeek(); barNow(); syncSkipRest(); if (score.playing && mediaEl && lastMsBar !== score.currentMeasure()) { lastMsBar = score.currentMeasure(); syncMediaSession(); } },
    onTarget: (t) => onScoreTarget(t),
    currentSung: () => (pitch.running && pitch.stableMidi != null ? pitch.stableMidi - settings.transpose : null),
    onRate: (r, acc) => {
      $('tempo').value = Math.round(r * 100); showTempo();
      toast(acc != null ? `Durchlauf ${Math.round(acc * 100)} % richtig → Tempo ${Math.round(r * 100)} %` : 'Tempo ' + Math.round(r * 100) + ' %', 1800);
      savePieceSettings({ tempo: Math.round(r * 100) });
    },
    onPass: (acc) => { if (!score.adaptive) toast(`Durchlauf: ${Math.round(acc * 100)} % richtig`, 1400); },
    onMeasure: (meas) => { paintMeasure(meas); saveSpotsSoon(); },
    onEnd: () => {
      if (score.mode !== 'listen' && score.mode !== 'sing') {
        const s = score.stats;
        const it = scoreInto.n ? `  · Intonation ${Math.round((100 * scoreInto.ok) / scoreInto.n)} % im Ziel` : '';
        toast(`Geschafft! ✓ ${s.ok}  ✗ ${s.wrong}${score.mode === 'along' ? `  verpasst ${s.missed}` : ''}${it}`, 5000);
      }
      nextOfStack();
    },
  },
});

function followNotes(ms, win = null) {
  if (!settings.follow || !ms.length) return;
  const w = win || ms;
  if (rowsLinked()) keysEnsure(ms, w);
  else if (kbs.length === 2) {
    const hi = ms.filter((m) => m >= 60), lo = ms.filter((m) => m < 60);
    if (hi.length) kbs[0].showRange(hi, w.filter((m) => m >= 60));
    if (lo.length) kbs[1].showRange(lo, w.filter((m) => m < 60));
  } else kbs[0].showRange(ms, w);
}

let currentPiece = null; // {id, kind:'file'|'demo'|'gen', name}
let origXml = null; // untransposed MusicXML of the open piece
let scoreTrans = 0;
const scoreInto = { n: 0, ok: 0, sum: 0, cur: null }; // intonation while singing along

function updateScoreUI() {
  if (scoreFocus) fbWake(); syncFocusBar();
  syncSkipRest();
  $('playBtn').innerHTML = ico(score.playing ? 'pause' : 'play');
  $('playBtn').classList.toggle('on', score.playing);
  $('barTotal').textContent = score.measureCount || '–';
  $('barNum').textContent = score.steps.length ? score.currentMeasure() : '–';
  updateSeek();
}
// time line: position / length of the piece at the current tempo; dragging seeks
const fmtT = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
let seeking = false;
function updateSeek() {
  if (seeking) return;
  const total = score.totalT || 0, rate = score.rate || 1;
  const st = score.steps[score.pos];
  const t = st ? st.t : 0;
  put($('tNow'), fmtT(t / rate));
  put($('tTotal'), fmtT(total / rate));
  $('seek').value = total ? Math.round((t / total) * 1000) : 0;
}
$('seek').oninput = () => {
  seeking = true;
  const total = score.totalT || 0;
  $('tNow').textContent = fmtT(((+$('seek').value / 1000) * total) / (score.rate || 1));
};
$('seek').onchange = () => {
  seeking = false;
  if (!score.steps.length) return;
  const t = (+$('seek').value / 1000) * score.totalT;
  let i = score.steps.findIndex((s) => s.t >= t - 1e-6);
  if (i < 0) i = score.steps.length - 1;
  const was = score.active;
  if (was) score.pause();
  score.seek(i);
  if (was) score.play();
};
function updateScoreStats() {
  const s = score.stats;
  if (score.mode === 'listen' || (!s.ok && !s.wrong && !s.missed)) { $('scoreStats').innerHTML = ''; return; }
  $('scoreStats').innerHTML = `<span class="ok">✓ ${s.ok}</span> <span class="bad">✗ ${s.wrong}</span>${score.mode === 'sing' ? (s.missed ? ` · nicht gehört ${s.missed}` : '') : score.mode === 'along' ? ` · verpasst ${s.missed}` : ''}`;
}

// loading indicator over the score; the browser gets a frame to paint it before the heavy work
// the new view and the note appear first, then the work starts
function edBusy(on, txt = '') {
  $('edLoading').classList.toggle('hidden', !on);
  $('edLoadingTxt').textContent = txt || '';
  return on ? new Promise((r) => requestAnimationFrame(() => setTimeout(r, 20))) : Promise.resolve();
}
function scoreBusy(on, txt = '') {
  $('scoreLoading').classList.toggle('hidden', !on);
  $('scoreLoadingTxt').textContent = txt;
  return on ? new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30))) : Promise.resolve();
}
// A very long piece keeps a phone busy for a minute, in which nothing reacts. It is opened when somebody taps it, but never by itself
// at the start: else the app hangs at every start and there is no way out. Known by the last time, by an opening that never ended, by its size
const heavy = {
  K: 'cantoro-oeffnet', T: 'cantoro-dauer', times() { try { return JSON.parse(localStorage.getItem(this.T)) || {}; } catch (e) { return {}; } },
  begin(p) { if (p.id) localStorage.setItem(this.K, p.id); },
  end(p, ms) { setTimeout(() => localStorage.removeItem(this.K), 1500); if (!p.id) return; const t = this.times(); delete t[p.id]; if (ms > 6000) t[p.id] = Math.round(ms); localStorage.setItem(this.T, JSON.stringify(Object.fromEntries(Object.entries(t).slice(-60)))); },
  held: null, // the tab that was open and waits for a tap
  doc: () => editor.staves.reduce((n, st) => n + ['ev', 'v2', 'v3', 'v4'].reduce((k, v) => k + ((st[v] || []).length), 0), 0) > 4000,
  hold(id, name) { this.held = id; if (activeTab !== 'score') return; $('library').classList.remove('hidden'); renderLibrary(); if (this.said !== id) { this.said = id; toast(`„${name}“ ist sehr groß und geht beim Start nicht von selbst auf. Zum Öffnen antippen.`, 6000); } },
  is(rec, stuck) { const d = rec.data || '', n = d.byteLength || d.size || d.length || 0; return stuck === rec.id || (this.times()[rec.id] || 0) > 6000 || n > (/\.(mxl|mscz|capx)$/i.test(rec.file || '') ? 90000 : 1200000); },
};
const heavyStuck = localStorage.getItem(heavy.K); localStorage.removeItem(heavy.K);
addEventListener('pagehide', () => { if (!opening) localStorage.removeItem(heavy.K); });
// one piece at a time: a second tap while loading waits instead of mixing two scores
let openChain = Promise.resolve(), opening = 0;
function openScore(xml, piece) {
  opening++;
  const run = openChain.then(() => openScoreNow(xml, piece)).finally(() => { opening--; });
  openChain = run.catch(() => {});
  return run;
}
async function openScoreNow(xml, piece) {
  if (sets.stacked() && sets.piece() !== piece.id) sets.end();
  $('library').classList.add('hidden');
  await scoreBusy(true, piece.name || ''); const t0 = performance.now(); heavy.begin(piece);
  try {
    origXml = xml;
    scoreTrans = (piece.settings && piece.settings.transpose) || 0;
    curXml = scoreTrans ? transposeXML(xml, scoreTrans) : xml;
    analyzeHarmony(); score.tempi = (piece.settings && piece.settings.tempi) || null; hideIn(piece);
    await score.load(displayXml(), piece.name); syncKit(true);
    syncScoreKey();
    score.lastWidth = $('osmd').clientWidth; syncVerses();
    currentPiece = piece;
    const ps = piece.settings || {};
    $('tempo').value = pctSpan(ps.tempo || 100);
    applyTempo();
    $('loopA').max = $('loopB').max = score.measureCount;
    $('loopA').value = ps.loopA || 1;
    $('loopB').value = ps.loopB || Math.min(4, score.measureCount);
    score.loop = { on: false, a: +$('loopA').value, b: +$('loopB').value };
    $('loopOn').checked = false;
    loadSpots(piece); uePlan.opened();
    plog.piece = piece.name;
    rememberLast();
    autoVoice();
    score.voiceSound = ps.sound || 'app';
    { // sounds chosen in the Notensatz: taken over once, afterwards the choice made here counts
      const own = score.fileSounds(), sig = own ? JSON.stringify(own) : ''; score.fileSig = sig;
      if (Array.isArray(ps.mix) && ps.mix.length === score.staffMix.length) ps.mix.forEach((m, i) => Object.assign(score.staffMix[i], m));
      if (own && sig !== ps.fs) { score.voiceSound = 'each'; own.forEach((q, i) => { if (q) Object.assign(score.staffMix[i], { snd: q.snd || 'app', pan: q.pan || 0, vol: 0.8 * q.vol }); }); }
    }
    renderPracticeChips();
    renderMixer();
    updateScoreUI();
    updateScoreStats();
    $('osmd').scrollTop = 0;
    linkTab(piece);
  } catch (e) {
    console.error(e);
    $('library').classList.remove('hidden');
    toast('Diese Noten lassen sich leider nicht anzeigen (' + e.message + ')', 6000);
  } finally {
    scoreBusy(false); heavy.end(piece, performance.now() - t0);
  }
}

function renderPracticeChips() {
  if (mit) { mit.clear(); mit.aim(); mit.show(); ueben.draw(); }
  const box = $('practiceStaves');
  box.innerHTML = '';
  (score.staves || []).forEach((s, i) => {
    const b = document.createElement('button');
    b.className = 'staff-chip' + (score.practice.has(s.id) ? ' on' : '') + (i > 0 && score.staves.length === 2 ? ' l' : '');
    b.textContent = s.label;
    b.onclick = () => {
      if (score.practice.has(s.id)) score.practice.delete(s.id); else score.practice.add(s.id);
      renderPracticeChips();
    };
    box.appendChild(b);
  });
}

function saveMix() {
  savePieceSettings({ mix: score.staffMix.map((m) => ({ vol: m.vol, mute: m.mute, solo: m.solo, snd: m.snd, pan: m.pan, vv: m.vv })), sound: score.voiceSound || 'app', fs: score.fileSig || '' });
}
function renderMixer() {
  const row = $('mixerRow'), top = row.scrollTop;
  row.innerHTML = `<div class="mix-h"><b>Lautstärke der Stimmen</b><button class="mini" data-reset>Alle 100 %</button><button class="opts-x" data-close title="Schließen (Esc)">${ico('x')}</button></div>`;
  row.querySelector('[data-close]').onclick = () => mixPop(null, false); row.querySelector('[data-reset]').onclick = () => { score.staffMix.forEach((m) => { m.vol = 0.8; m.mute = m.solo = false; delete m.vv; }); renderMixer(); }; setTimeout(() => { row.scrollTop = top; });
  const staves = score.staves || [];
  if (staves.length) {
    const snd = document.createElement('div');
    snd.className = 'mix-presets';
    const hasVoices = staves.some((s) => s.role !== 'Instrument');
    snd.innerHTML = `Klang <select id="mixSound"><option value="app">Wie eingestellt (${esc(soundName(settings.instrument))})</option><option value="piano">Klavier</option><option value="choir">Chor · Aah${hasVoices ? ' (Begleitung Klavier)' : ' (nur Singstimmen)'}</option><option value="ooh">Stimmen · Ooh${hasVoices ? ' (Begleitung Klavier)' : ' (nur Singstimmen)'}</option><option value="auto">Jede Zeile mit ihrem Instrument</option><option value="each">Eigener Klang je Stimme</option></select><button class="mini" data-orch>Klang je Stimme …</button>`;
    row.appendChild(snd);
    const sel = snd.querySelector('select');
    sel.value = score.voiceSound || 'app';
    sel.onchange = () => { score.voiceSound = sel.value; saveMix(); renderMixer(); if (sel.value === 'each') orchScore(); }; snd.querySelector('[data-orch]').onclick = () => orchScore();
  }
  const roles = [...new Set(staves.filter((s) => s.role !== 'Instrument').map((s) => s.role))];
  if (roles.length) {
    const p = document.createElement('div');
    p.className = 'mix-presets';
    const own = localStorage.getItem('webpiano-ownvoice') || roles[0];
    p.innerHTML = `Meine Stimme <select id="ownVoice">${roles.map((r) => `<option ${r === own ? 'selected' : ''}>${r}</option>`).join('')}</select>
      <button class="mini" data-p="solo">Solo</button><button class="mini" data-p="focus">Betont</button>
      <button class="mini" data-p="without">Ohne meine</button>`;
    row.appendChild(p);
    p.querySelector('#ownVoice').onchange = (e) => localStorage.setItem('webpiano-ownvoice', e.target.value);
    p.querySelectorAll('[data-p]').forEach((b) => b.onclick = () => mixPreset(b.dataset.p, p.querySelector('#ownVoice').value));
  }
  // one slider per staff, two when two voices share it
  const slide = (name, get, set, sub) => {
    const r = document.createElement('div'), p = () => Math.round(get() * 100); r.className = 'mixrow' + (sub ? ' sub' : '');
    r.innerHTML = `<span class="nm" title="${esc(name)}">${esc(name)}</span><input type="range" min="0" max="150" step="5" value="${p()}" aria-label="Lautstärke ${esc(name)}"><output>${p()} %</output>`;
    const show = () => { r.querySelector('output').textContent = p() + ' %'; r.querySelector('input').value = p(); };
    r.querySelector('input').oninput = (e) => { set(e.target.value / 100); show(); saveMix(); renderPlayChips(); }; r.querySelector('output').title = 'Antippen: wieder 100 %'; r.querySelector('output').onclick = () => { set(1); show(); saveMix(); renderPlayChips(); }; row.appendChild(r); return r;
  };
  staves.forEach((s, i) => {
    const m = score.staffMix[i], r = slide(s.label, () => m.vol / 0.8, (v) => { m.vol = v * 0.8; if (v > 0) m.mute = false; r.querySelector('[data-a=m]').classList.toggle('active', !!m.mute); });
    r.insertAdjacentHTML('beforeend', `<button class="mini ${m.mute ? 'active' : ''}" data-a="m" title="Stumm" aria-pressed="${!!m.mute}">Stumm</button>
      <button class="mini ${m.solo ? 'active' : ''}" data-a="s" title="Nur diese Stimme" aria-pressed="${!!m.solo}">Solo</button>
      <button class="mini" data-a="v" title="Notenzeile ein-/ausblenden" aria-pressed="${s.instrument.Visible !== false}">${s.instrument.Visible === false ? '◌' : ico('eye')}</button>`);
    r.querySelector('[data-a=m]').onclick = () => { m.mute = !m.mute; if (!m.mute && m.vol <= 0) m.vol = 0.8; renderMixer(); };
    r.querySelector('[data-a=s]').onclick = () => { const was = m.solo; score.staffMix.forEach((x) => { x.solo = false; }); m.solo = !was; renderMixer(); };
    r.querySelector('[data-a=v]').onclick = () => {
      const vis = s.instrument.Visible !== false;
      const visibleCount = new Set(staves.filter((x) => x.instrument.Visible !== false).map((x) => x.instrument)).size;
      if (vis && visibleCount <= 1) { toast('Mindestens eine Stimme muss sichtbar bleiben.'); return; }
      score.setInstrumentVisible(i, !vis);
      renderMixer();
    };
    const k = (score.staffVoices || {})[s.id] || []; if (k.length > 1) k.forEach((_, v) => slide(k.length === 2 ? (v ? 'untere Stimme' : 'obere Stimme') : `Stimme ${v + 1}`, () => (m.vv && m.vv[v] != null ? m.vv[v] : 1), (x) => { m.vv = k.map((_q, w) => (w === v ? x : m.vv && m.vv[w] != null ? m.vv[w] : 1)); }, true));
  });
  if (staves.length) saveMix();
  renderPlayChips();
}
// a sound for every voice, ensembles, places in the room (js/orchester.js): the same window for Üben and Notensatz
const orchPlay = async (id, mean) => { await engine.init(); const s = id || engine.instrument; if (s === 'grand') await engine.loadSamples(); else await engine.loadFont(s); engine.stopAll('auto'); const m = Math.round((mean || 62) / 12) * 12; [0, 4, 7, 12].forEach((k, i) => engine.playNoteAs(s, m + k, 0.7, engine.now + 0.03 + i * 0.2, 1.1)); };
const roomPick = (get, set) => ({ now: () => get() || '', all: [['', `Wie eingestellt (${roomOf(settings.room).name})`], ...Object.entries(ROOMS).map(([k, r]) => [k, r.name])], set: (v) => { set(v || null); roomIn(v); } });
async function orchScore() {
  if (!score.staves.length || document.querySelector('.or-dlg')) return; const M = await import('./orchester.js'), S = score.staves, by = [];
  const mean = (l) => { let a = 0, n = 0; for (const s of score.steps) for (const x of s.notes) if (l.includes(x.staff) && x.midi < DRUM) { a += x.midi; n++; } return n ? a / n : 60; };
  S.forEach((s, i) => { const nm = s.instrument.Name || '', keys = isKeys({ name: nm }), o = keys && by.find((r) => r.ins === s.instrument); if (o) { o.at.push(i); return; } by.push({ ins: s.instrument, at: [i], keys, name: keys ? nm || 'Klavier' : s.label }); });
  const rows = by.map((r) => ({ ...r, mean: mean(r.at.map((i) => S[i].id)), snd: (score.voiceSound || 'app') === 'app' ? null : score.soundOf(S[r.at[0]].id), pan: score.staffMix[r.at[0]].pan || 0 }));
  M.openOrchestra({ rows, esc, ico, room: roomPick(() => ((currentPiece && currentPiece.settings) || {}).room, (v) => savePieceSettings({ room: v })), options: (s) => soundOptions(s), play: orchPlay, note: 'Die Lautstärke jeder Stimme steht unter „Lautstärke“. „pizz.“, „con sord.“, „sul pont.“ und Tremolo in den Noten klingen von selbst so.', change: (l) => { score.voiceSound = 'each'; l.forEach((r) => r.at.forEach((i) => { score.staffMix[i].snd = r.snd || 'app'; score.staffMix[i].pan = r.pan; })); saveMix(); renderMixer(); engine.init().then(() => engine.ensure(l.map((r) => r.snd).filter((x) => x && x !== 'grand'))); } });
}
$('exOrch').onclick = () => orchScore();
async function orchEdit() {
  if (document.querySelector('.or-dlg')) return; const M = await import('./orchester.js'), sc = editor.sc, rows = M.rowsOf(sc, staffLabels()).map((r) => ({ ...r, snd: editor.soundOf(r.gis[0]), vol: r.staves[0].vol ?? 1, pan: r.staves[0].pan || 0 })); let first = true;
  if (!rows.length) { toast('Hier gibt es nur Schlagzeug.', 2000); return; }
  M.openOrchestra({ rows, esc, ico, room: roomPick(() => sc.room, (v) => { if (editor.sc !== sc) return; if (first) { editor.snapshot(); first = false; } if (v) sc.room = v; else delete sc.room; editor.save(); }), volume: true, options: (s) => soundOptions(s), play: (id, m) => { if (!editor.play) orchPlay(id, m); }, note: 'Klang, Lautstärke und Platz gehören zum Stück und gelten auch in Üben. Stehen zwei Stimmen in einer Zeile, trennt sie „Stück → Stimmen auf Zeilen verteilen“. „pizz.“, „arco“, „con sord.“ und „senza sord.“ als Text in den Noten klingen von selbst so.', change: (l) => {
    if (editor.sc !== sc) return; if (first) { editor.snapshot(); first = false; } delete sc.sound;
    l.forEach((r) => r.staves.forEach((s) => { if (r.snd) s.snd = r.snd; else delete s.snd; if (r.vol !== 1) s.vol = r.vol; else delete s.vol; if (r.pan) s.pan = r.pan; else delete s.pan; })); editor.save(); syncPlayUi(); editor.replay();
    engine.init().then(() => engine.ensure(l.map((r) => r.snd).filter((x) => x && x !== 'grand')));
  } });
}
// the mixer lies over the page beside the button that opened it, also in the practice fullscreen
function mixPop(btn, on = $('mixerRow').classList.contains('hidden')) {
  const P = $('mixerRow'), r = btn && btn.getBoundingClientRect(); P.classList.toggle('hidden', !on); $('fbMix').classList.toggle('on', on); if (!on) return; renderMixer(); if (!btn) return;
  const w = P.offsetWidth, over = innerHeight - r.bottom, up = r.top > over; P.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
  P.style.maxHeight = Math.max(180, (up ? r.top : over) - 16) + 'px'; P.style.top = up ? 'auto' : r.bottom + 8 + 'px'; P.style.bottom = up ? innerHeight - r.top + 8 + 'px' : 'auto';
}
$('fbMix').onclick = (e) => mixPop(e.currentTarget);
document.addEventListener('pointerdown', (e) => { if (!$('mixerRow').classList.contains('hidden') && !e.target.closest('#mixerRow, #fbMix, #fbPlay, #playBtn, [data-pc=mix], .modal')) mixPop(null, false); }, true);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('mixerRow').classList.contains('hidden')) { e.preventDefault(); e.stopPropagation(); mixPop(null, false); } }, true);
addEventListener('resize', () => { if (!$('mixerRow').classList.contains('hidden')) mixPop(null, false); });

function mixPreset(mode, role) {
  const staves = score.staves;
  const mine = staves.map((s) => s.role === role);
  if (!mine.some(Boolean) && mode !== 'all') { toast('Diese Stimmlage gibt es in der Partitur nicht.'); return; }
  score.staffMix.forEach((m, i) => {
    m.mute = false; m.solo = false;
    if (mode === 'all') m.vol = 0.8;
    else if (mode === 'solo') m.vol = mine[i] ? 1 : 0;
    else if (mode === 'focus') m.vol = mine[i] ? 1 : staves[i].role === 'Instrument' ? 0.35 : 0.45;
    else if (mode === 'without') m.vol = mine[i] ? 0 : 0.8;
  });
  renderMixer();
}

$('playBtn').onclick = () => {
  if (!score.steps.length) { toast('Bitte zuerst ein Stück öffnen.'); $('library').classList.remove('hidden'); return; }
  if (score.active) score.pause(); else { score.resetStats(); Object.assign(scoreInto, { n: 0, ok: 0, sum: 0 }); score.play(); }
};
$('stopBtn').onclick = () => score.stop();
$('prevBar').onclick = () => score.steps.length && score.stepBar(-1);
$('nextBar').onclick = () => score.steps.length && score.stepBar(1);
let cdPad = null; // the surface to conduct on (js/dirigieren.js)
const cdBeat = (g) => { if (!score.conduct || !cdPad || activeTab !== 'score' || !score.steps.length) return false; cdPad.tap(g); return true; };
$('modeSel').onchange = () => {
  const was = score.active;
  if (was) score.pause();
  const mv = $('modeSel').value; score.conduct = mv === 'conduct'; score.mode = score.conduct ? 'listen' : mv; if (score.conduct && !cdPad) { cdPad = conductPad({ box: document.querySelector('#tab-score .score-area'), score, settings, save: saveSettings, ico }); cdPad.el.addEventListener('off', () => setMode('listen')); } if (cdPad) cdPad.show(score.conduct); $('app').classList.toggle('conduct', score.conduct);
  if (score.mode !== 'sing') { mit.close(); mit.clear(); } mit.aim(); mit.show(); if (!ueSet) ueben.mode();
  score.resetStats();
  renderMeasureMap();
  if (score.mode !== 'listen' && !isPhone && !ueSet) showOpts(true);
  if (score.mode !== 'listen' && !ueSet) toast(score.mode === 'sing' ? 'Mitsingen: Cantoro spielt und hört dir dabei zu. Deine Stimme wählst du unter „Üben“.' : score.mode === 'wait' ? 'Warte-Modus: Die Noten warten, bis du die richtigen Tasten triffst. In den Übe-Optionen wählst du, welche Hand/Stimme du übst.' : 'Mitspielen: Spiel im Tempo mit – Treffer werden gezählt. Unter ⋯ wählst du Hand/Stimme.', 4500);
  if (was) score.play();
};
function applyTempo() {
  score.setRate(+$('tempo').value / 100); showTempo();
}
// the tempo as percent of the written one and as beats per minute, which can change within a piece
const bpmHere = () => { const s = score.steps[Math.max(0, Math.min(score.steps.length - 1, score.pos || 0))]; return (s && s.bpm) || 0; };
function showTempo() {
  const v = +$('tempo').value, b = bpmHere(), t = b ? '♩ = ' + Math.round((b * v) / 100) : '♩'; if ($('tempoBpm').textContent !== t) { $('tempoBpm').textContent = t; $('fbTempo').textContent = t.replace(/ /g, ''); } put($('tempoPct'), Math.round(v) + ' %');
  document.querySelectorAll('.ue-seg [data-t]').forEach((q) => { const on = +q.dataset.t === Math.round(v); if (q.classList.contains('on') !== on) q.classList.toggle('on', on); });
  const P = $('tempoPop'); if (!P) return; const i = P.querySelector('#tpBpm'), p = P.querySelector('#tpPct'); if (document.activeElement !== i) i.value = b ? Math.round((b * v) / 100) : ''; if (document.activeElement !== p) p.value = Math.round(v); P.querySelector('#tpOrg').textContent = b ? `Notiert: ♩ = ${Math.round(b)}` : ''; P.querySelectorAll('[data-pc]').forEach((q) => q.classList.toggle('on', Math.abs(+q.dataset.pc - v) < 0.5));
}
// the slider goes from 25 to 200 %; a tempo that was typed in may be further away (Largo 40 practised at 100)
function pctSpan(v) { const t = $('tempo'); t.max = v > 200 ? 500 : 200; t.min = v < 25 ? 5 : 25; return Math.max(+t.min, Math.min(+t.max, v)); }
function setTempo(v) { $('tempo').value = pctSpan(v); applyTempo(); savePieceSettings({ tempo: Math.round(+$('tempo').value * 100) / 100 }); }
$('tempo').oninput = () => setTempo(Math.round(+$('tempo').value));
// tempo changes set while practising: kept with the piece, or written into the notes if they are open in the editor
const docPiece = () => !!(currentPiece && currentPiece.id === 'doc:' + docs.active);
function practiceTempi(l) {
  score.setTempi(l); showTempo(); if (!currentPiece) return;
  if (docPiece() && l) { editor.snapshot(); tempiInto(editor.sc, l); editor.changed(); readerXml = editor.xml(); return; }
  currentPiece.settings = { ...(currentPiece.settings || {}) }; if (l) currentPiece.settings.tempi = l; else delete currentPiece.settings.tempi; savePieceSettings({});
}
// the same list for the notes in the editor and for the check after scanning
function tempoDialog(m = measHere().m) {
  const L = edLayout(editor.sc), d = libDialog('Tempo im Stück', '<p class="muted small">Ein neues Tempo gilt ab seinem Takt bis zum nächsten Wechsel, beim Üben und beim Abspielen.</p><div class="tl-box"></div>', () => true), first = measNo(L, 1) - 1;
  tempoList(d.querySelector('.tl-box'), { ico, bars: L.nMeas, list: () => tempiOf(editor.sc), here: () => m, no: (i) => measNo(L, i), bar: (v) => v - first, set: (l) => { editor.snapshot(); tempiInto(editor.sc, l); editor.changed(); } });
  d.querySelector('[data-ok]').textContent = 'Fertig'; const x = d.querySelector('[data-x]'); if (x) x.remove(); return d;
}
function tempoPop(btn) {
  let P = $('tempoPop'); if (P) { P.remove(); return; } P = document.createElement('div'); P.id = 'tempoPop'; P.className = 'tempo-pop'; P.setAttribute('role', 'dialog'); P.setAttribute('aria-label', 'Tempo');
  P.innerHTML = `<div class="tp-r"><button class="btn" data-s="-5">−5</button><button class="btn" data-s="-1">−1</button><label><input id="tpBpm" type="number" inputmode="numeric" min="5" max="500" aria-label="Viertel pro Minute"><small>BPM</small></label><button class="btn" data-s="1">+1</button><button class="btn" data-s="5">+5</button></div><div class="tp-r tp-q">${[50, 60, 70, 80, 90, 100].map((q) => `<button data-pc="${q}">${q} %</button>`).join('')}</div><div class="tp-r"><label><input id="tpPct" type="number" inputmode="numeric" min="5" max="500" aria-label="Prozent"><small>%</small></label><button class="btn ghost" data-tap title="Im gewünschten Tempo mehrmals tippen">Tippen</button><span id="tpOrg" class="muted small"></span></div><div class="tp-l"><b>Tempo im Stück</b><div id="tpList"></div></div>`;
  document.body.append(P); showTempo(); const r = btn.getBoundingClientRect(), w = P.offsetWidth, h = P.offsetHeight; P.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'; P.style.top = (r.bottom + 6 + h > innerHeight - 8 ? Math.max(8, r.top - h - 6) : r.bottom + 6) + 'px';
  if (score.steps.length) { const n = score.measureCount; tempoList(P.querySelector('#tpList'), { ico, bars: n, list: () => score.tempi || score.written || [], here: () => score.currentMeasure() - 1, no: (m) => m + 1, bar: (v) => v - 1, set: practiceTempi, own: () => !!score.tempi && !docPiece(), reset: () => practiceTempi(null) }); const put = () => { P.style.top = Math.max(8, Math.min(parseFloat(P.style.top), innerHeight - P.offsetHeight - 8)) + 'px'; }; put(); new ResizeObserver(put).observe(P); } else P.querySelector('.tp-l').remove();
  const bpm = (x) => { const b = bpmHere(); if (b && x > 0) setTempo((x / b) * 100); }; let taps = [];
  P.onclick = (e) => { const q = e.target.closest('button'); if (!q) return; if (q.dataset.s) { const b = bpmHere(); if (b) bpm(Math.round((b * +$('tempo').value) / 100) + +q.dataset.s); } else if (q.dataset.pc) setTempo(+q.dataset.pc); };
  P.querySelector('[data-tap]').addEventListener('pointerdown', () => { const t = performance.now(); if (taps.length && t - taps[taps.length - 1] > 2500) taps = []; taps.push(t); taps = taps.slice(-6); if (taps.length > 2) bpm(Math.round((60000 * (taps.length - 1)) / (t - taps[0]))); });
  P.querySelector('#tpBpm').onchange = (e) => { bpm(+e.target.value); e.target.blur(); showTempo(); }; P.querySelector('#tpPct').onchange = (e) => { if (+e.target.value) setTempo(+e.target.value); e.target.blur(); showTempo(); };
  P.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') e.target.blur(); if (e.key === 'Escape') { P.remove(); btn.focus(); } });
}
$('tempoVal').onclick = (e) => tempoPop(e.currentTarget); $('fbTempo').onclick = (e) => tempoPop(e.currentTarget);
document.addEventListener('pointerdown', (e) => { const P = $('tempoPop'); if (P && !e.target.closest('#tempoPop, #tempoVal, #fbTempo')) P.remove(); }, true);
addEventListener('resize', () => { const P = $('tempoPop'); if (P && !P.contains(document.activeElement)) P.remove(); });
// practice options: a panel over the score that scrolls on its own (nothing is cut off by the keyboard)
function showOpts(on = $('moreRow').classList.contains('hidden')) {
  const box = $('moreRow');
  box.classList.toggle('hidden', !on);
  $('moreBtn').classList.toggle('on', on);
  $('app').classList.toggle('opts-open', on);
  if (on) { toroOff(); fitOpts(); }
}
function fitOpts() {
  const box = $('moreRow');
  if (box.classList.contains('hidden')) return;
  const top = box.getBoundingClientRect().top;
  const foot = $('piano').getBoundingClientRect();
  const bottom = foot.height && foot.top > top ? foot.top : innerHeight;
  box.style.maxHeight = Math.max(160, Math.round(bottom - top - 10)) + 'px';
}
addEventListener('resize', fitOpts);
// ----- singing along and the two sizes of the practice options -----
let ueSet = false, mit = null, ueben = null;
const setMode = (m) => { ueSet = true; $('modeSel').value = m; $('modeSel').onchange(); ueSet = false; }, setCheck = (id, v) => { if ($(id).checked !== v) { $(id).checked = v; $(id).dispatchEvent(new Event('change')); } }, setPct = (v) => { $('tempo').value = v; applyTempo(); savePieceSettings({ tempo: v }); };
mit = setupMitsing({
  coach: (id) => { showTab('voice'); coach.lesson([id]); },
  box: document.querySelector('#tab-score .score-area'), score, engine, settings, save: saveSettings, toast: (m, ms) => toast(m, ms), esc, ico, noteName: (m) => noteName(m, settings.naming), dialog: libDialog, transpose: () => settings.transpose,
  stopOther: () => setMic(false), again: () => { score.seek(score.loop.on ? score.loopRange()[0] : 0); $('playBtn').click(); }, practise: (a, b) => { ueben.part(a, b); score.gotoMeasure(a); },
  log: (p) => { const k = currentPiece && currentPiece.settings, l = (k && k.sung) || []; savePieceSettings({ sung: [...l, p].slice(-20) }); return l.length ? l[l.length - 1] : null; },
});
/** where the play controls stand. "Einfach": they float over the lower edge of the sheet, the panel keeps only the
    ways to practise. "Profi": the bar above the sheet; on an upright phone most of it is in the options */
const uePhone = matchMedia('(max-width: 700px) and (orientation: portrait)'), ueParts = [['.mode', 'p'], ['.tempo', 'p'], ['#startToneBtn', 'pf'], ['#moreBtn', 'f'], ['#drumBtn', 'f'], ['#focusBtn', 'f'], ['#singLive', 'f'], ['#scoreStats', 'f'], ['#playChipsRow', 'p'], ['#seekRow', 'pf']].map(([q, w]) => { const e = document.querySelector('#tab-score ' + q), m = document.createComment(''); e.before(m); return [e, m, w]; });
let ueFl = null;
function ueFloat(on) { const k = on + '|' + uePhone.matches; if (ueFl === k) return; ueFl = k; $('app').classList.toggle('uefloat', on); $('optPlay').classList.toggle('hidden', !uePhone.matches || on); for (const [e, m, w] of ueParts) if (on && w.includes('f')) $('focusBar').append(e); else if (!on && uePhone.matches && w[0] === 'p') $('optPlay').append(e); else m.after(e); }
uePhone.addEventListener('change', () => ueFloat(ueFl.startsWith('true')));
ueben = setupUeben({ float: ueFloat, done: () => { if (!$('app').classList.contains('side')) showOpts(false); }, easy, root: $('moreRow'), score, settings, save: saveSettings, mit, ico, esc, toast: (m, ms) => toast(m, ms), setMode, setTempo: setPct, tempo: () => +$('tempo').value, check: setCheck, bar: () => score.currentMeasure(), fit: fitOpts, start: (same) => { if (!$('app').classList.contains('side')) showOpts(same ? undefined : true); },
  worst: () => { const p = problemSpots(score.measStats)[0]; return p ? [p.a, p.b] : null; }, setLoop: (r) => { $('loopOn').checked = !!r; if (r) { $('loopA').value = r[0]; $('loopB').value = r[1]; } applyLoop(); if (r) score.gotoMeasure(r[0]); } });
$('moreBtn').onclick = () => showOpts();
$('playBtn').addEventListener('click', () => { toroOff(); if (!$('app').classList.contains('side')) showOpts(false); }); // the sheet is needed now
$('moreX').onclick = () => showOpts(false);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('moreRow').classList.contains('hidden')) showOpts(false); });
document.addEventListener('pointerdown', (e) => { if (!$('moreRow').classList.contains('hidden') && e.target.closest('.score-area') && !e.target.closest('#moreBtn')) showOpts(false); }, true);
$('accomp').onchange = () => { score.accomp = $('accomp').checked; };
$('countIn').onchange = () => { score.countIn = $('countIn').checked; };
score.skipRests = !!settings.skipRests;
$('skipRests').checked = score.skipRests;
$('skipRests').onchange = () => { settings.skipRests = $('skipRests').checked; saveSettings(); score.setSkipRests(settings.skipRests); updateScoreUI(); };
$('metroScore').onchange = () => { score.metronome = $('metroScore').checked; score.refreshFeel(); };
const applyLoop = () => {
  score.loop = { on: $('loopOn').checked, a: +$('loopA').value || 1, b: +$('loopB').value || 1 };
  renderMeasureMap();
  savePieceSettings({ loopA: score.loop.a, loopB: score.loop.b });
};
['loopOn', 'loopA', 'loopB'].forEach((id) => $(id).addEventListener('change', applyLoop));
$('setA').onclick = () => { $('loopA').value = score.currentMeasure(); if (+$('loopB').value < +$('loopA').value) $('loopB').value = $('loopA').value; $('loopOn').checked = true; applyLoop(); };
$('setB').onclick = () => { $('loopB').value = score.currentMeasure(); if (+$('loopA').value > +$('loopB').value) $('loopA').value = $('loopB').value; $('loopOn').checked = true; applyLoop(); };
$('octFree').onchange = () => { score.octaveFree = $('octFree').checked; };
$('adaptive').onchange = () => {
  score.adaptive = $('adaptive').checked;
  if (score.adaptive) { $('speedUp').checked = false; score.speedUp.on = false; if (!$('loopOn').checked) { $('loopOn').checked = true; applyLoop(); } toast('Smart-Tempo: nach sauberem Durchlauf schneller, nach Fehlern langsamer.', 3000); }
};
$('speedUp').onchange = () => { score.speedUp.on = $('speedUp').checked; if (score.speedUp.on) { $('adaptive').checked = false; score.adaptive = false; } if (score.speedUp.on && !$('loopOn').checked) { $('loopOn').checked = true; applyLoop(); } };
$('speedStep').onchange = () => { score.speedUp.step = Math.max(1, +$('speedStep').value || 5); };
$('scoreTranspose').innerHTML = Array.from({ length: 25 }, (_, i) => i - 12).map((v) => `<option value="${v}">${v > 0 ? '+' : ''}${v}</option>`).join('');
$('scoreTranspose').value = 0;
let curXml = null; // MusicXML as displayed (transposed)
function scoreKey() {
  const k = ScorePlayer.keyOf(curXml || '');
  const minor = k.mode === 'minor';
  const f = Math.max(-7, Math.min(10, minor ? k.fifths + 3 : k.fifths));
  const nm = keyName(f, settings.naming === 'en' ? 'en' : 'de');
  return { ...k, tonicPc: (((k.fifths * 7) % 12) + 12 + (minor ? 9 : 0)) % 12, label: minor ? nm.toLowerCase() + '-Moll' : nm + '-Dur' };
}
function syncScoreKey() {
  $('scoreTranspose').value = scoreTrans;
  $('scoreKey').textContent = curXml ? scoreKey().label : '';
}
// load the current piece again (transposed / with chord names), keeping place, loop, voices and mixer
async function reloadScore() {
  const bar = score.currentMeasure();
  const loop = score.loop, practice = new Set(score.practice), mix = score.staffMix.map((m) => ({ ...m }));
  await scoreBusy(true, currentPiece ? currentPiece.name : '');
  try {
    await score.load(displayXml(), currentPiece ? currentPiece.name : ''); syncKit();
  } finally { scoreBusy(false); }
  score.loop = loop; score.practice = practice;
  if (mix.length === score.staffMix.length) score.staffMix = mix;
  applyTempo();
  score.gotoMeasure(bar);
  renderPracticeChips(); renderMixer(); updateScoreUI();
}
/** one window for the key of a piece in Üben and Noten: the notes in the file stay as they are */
function transDialog(fifths, mode, now, put) {
  const at = (n) => { let f = (((fifths + 7 * n) % 12) + 12) % 12; if (f > 6) f -= 12; if (f === 6 && n < 0) f = -6; return keyTxt(f, mode); };
  const d = libDialog('Transponieren', `<p class="muted small">Tippe auf die Tonart, in der du singen oder spielen willst. Die Datei selbst bleibt, wie sie ist.</p><div class="tr-g">${[6, 5, 4, 3, 2, 1, 0, -1, -2, -3, -4, -5, -6].map((n) => `<button type="button" data-n="${n}" class="${n === now ? 'on' : ''}${n ? '' : ' null'}" aria-pressed="${n === now}"><b>${esc(at(n))}</b><small>${n ? `${Math.abs(n)} ${Math.abs(n) === 1 ? 'Halbton' : 'Halbtöne'} ${n > 0 ? 'höher' : 'tiefer'}` : 'wie geschrieben'}</small></button>`).join('')}</div>`, () => {});
  d.querySelector('[data-ok]').remove(); d.querySelector('.tr-g').onclick = (e) => { const b = e.target.closest('[data-n]'); if (!b) return; d.remove(); if (+b.dataset.n !== now) put(+b.dataset.n); };
}
$('scoreTransBtn').onclick = () => { if (!origXml) { toast('Öffne zuerst ein Stück.'); return; } const k = ScorePlayer.keyOf(origXml); transDialog(k.fifths, k.mode, scoreTrans, (n) => { $('scoreTranspose').value = n; $('scoreTranspose').onchange(); }); };
/** the same on the stand: a piece of the files has one key for Üben and Noten, everything else keeps it with its view */
const sheetOpts = (rec, sheet) => { const o = { ...sheet }, n = rec && rec.settings && rec.settings.transpose; if (rec) { if (n) o.tr = n; else delete o.tr; } return o; };
function singTrans() {
  const r = docView.rec, m = slotMeta(), file = m.ref && m.ref.kind === 'file' ? m.ref.id : null; if (!r || !r.score) return;
  transDialog(r.score.fifths, r.score.mode, r.trNow || 0, async (n) => {
    if (!file) { const o = { ...(docView.view.sheet || {}) }; if (n) o.tr = n; else delete o.tr; docView.saveView({ sheet: Object.keys(o).length ? o : null }); }
    else {
      docView.flush(); await dvSaved; const q = await store.get('scores', file); if (!q) return; q.settings = { ...q.settings, transpose: n }; await store.put('scores', q);
      if (currentPiece && currentPiece.id === file) { currentPiece.tab = null; currentPiece.id = null; } // Üben reads it again
    }
    await syncSing(); toast(n ? `${Math.abs(n)} ${Math.abs(n) === 1 ? 'Halbton' : 'Halbtöne'} ${n > 0 ? 'höher' : 'tiefer'}` : 'Wie geschrieben', 1600);
  });
}
$('scoreTranspose').onchange = async () => {
  if (!origXml) return;
  if (score.playing) score.pause();
  scoreTrans = +$('scoreTranspose').value;
  curXml = scoreTrans ? transposeXML(origXml, scoreTrans) : origXml;
  analyzeHarmony();
  await reloadScore();
  syncScoreKey();
  savePieceSettings({ transpose: scoreTrans });
};

// ----- auto accompaniment from chord symbols, figured bass or the notes -----
if (settings.acc && !settings.acc.v) { // former defaults -> automatic choice of pattern and sound
  if (settings.acc.last === 'block' && settings.acc.style === 'off') settings.acc.last = 'auto';
  if (settings.acc.inst === 'grand') settings.acc.inst = 'auto';
  settings.acc.v = 2;
}
settings.acc = { ...DEFAULTS.acc, ...(settings.acc || {}) };
// thorough bass: organ for singers, harpsichord for instruments; everything else piano
const accInst = () => (settings.acc.inst !== 'auto' ? settings.acc.inst : !scoreHarm || scoreHarm.used !== 'figures' ? 'grand' : (score.staves || []).some((s) => s.role !== 'Instrument') ? 'organ' : 'harpsichord');
const ACC_SRC = { symbols: 'Akkordsymbolen', figures: 'Generalbass-Ziffern', notes: 'den Noten erkannt' };
// Recognising the chords of a long piece takes a phone a while: only when they are needed (accompaniment on, or chords in the sheet)
let harmLater = false;
function analyzeHarmony(now = false) {
  scoreHarm = null; harmLater = !now && !!curXml && curXml.length > 400000 && settings.acc.style === 'off' && !settings.acc.show;
  if (curXml && !harmLater) {
    try { scoreHarm = analyze(curXml, settings.acc.src); } catch (e) { console.warn('harmony', e); }
  }
  rebuildAcc();
}
function displayXml() {
  let xml = curXml;
  try { xml = showFigures(xml); } catch (e) { console.warn(e); }
  if (!settings.acc.show || !scoreHarm || scoreHarm.used === 'symbols' || !scoreHarm.chords.some((c) => c.ch)) return xml;
  try { return injectHarmony(xml, scoreHarm, settings.naming); } catch (e) { console.warn(e); return xml; }
}
function rebuildAcc() {
  const a = settings.acc; if (harmLater && (a.style !== 'off' || a.show)) { analyzeHarmony(true); return; }
  const ok = !!(scoreHarm && scoreHarm.chords.some((c) => c.ch));
  score.accByMeas = ok ? accompaniment(scoreHarm, a.style === 'off' ? a.last || 'auto' : a.style, { bass: a.bass }) : null;
  score.acc.on = ok && a.style !== 'off';
  score.acc.inst = accInst();
  score.acc.vol = a.vol;
  syncAccUI();
}
function syncAccUI() {
  const a = settings.acc;
  $('accStyle').value = a.style; $('accSrc').value = a.src; $('accInst').value = a.inst;
  $('accVol').value = Math.round(a.vol * 100); $('accBass').checked = a.bass; $('accShow').checked = a.show;
  const h = scoreHarm;
  let info = '';
  if (!h) info = harmLater ? 'Die Akkorde werden gesucht, sobald du die Begleitung einschaltest.' : 'Öffne ein Stück.';
  else {
    const n = h.chords.filter((c) => c.ch).length;
    const want = a.src !== 'auto' && a.src !== h.used;
    info = n ? `${n} Akkorde aus ${ACC_SRC[h.used]}.` : 'Keine Akkorde gefunden.';
    if (a.src === 'figures' && !h.counts.figures) info = 'Keine Generalbass-Ziffern gefunden – ' + info;
    if (a.src === 'symbols' && !h.counts.symbols) info = 'Keine Akkordsymbole gefunden – ' + info;
    if (n && a.style === 'auto') info += ` Muster: ${ACC_STYLES[autoStyle(h)]}.`;
    if (!want && a.src === 'auto' && h.counts.symbols && h.counts.figures) info += ` Auch da: ${h.used === 'symbols' ? h.counts.figures + ' Generalbass-Ziffern' : h.counts.symbols + ' Akkordsymbole'}.`;
  }
  $('accInfo').textContent = info;
  renderPlayChips();
}
$('accStyle').innerHTML = '<option value="off">Aus</option>' + Object.entries(ACC_STYLES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
$('accInst').innerHTML = accSounds();
function setAcc(patch, { reanalyze = false, reload = false } = {}) {
  Object.assign(settings.acc, patch);
  if (settings.acc.style !== 'off') settings.acc.last = settings.acc.style;
  saveSettings();
  if (reanalyze && !harmLater) analyzeHarmony(); else rebuildAcc();
  if (reload && curXml) { if (score.playing) score.pause(); reloadScore(); }
  if (patch.style && patch.style !== 'off' && score.accByMeas == null && curXml) toast('In diesem Stück wurden keine Akkorde gefunden.', 2500);
}
$('accStyle').onchange = () => setAcc({ style: $('accStyle').value });
$('accSrc').onchange = () => setAcc({ src: $('accSrc').value }, { reanalyze: true, reload: settings.acc.show });
$('accInst').onchange = () => setAcc({ inst: $('accInst').value });
$('accVol').oninput = () => setAcc({ vol: +$('accVol').value / 100 });
$('accBass').onchange = () => setAcc({ bass: $('accBass').checked });
$('accShow').onchange = () => setAcc({ show: $('accShow').checked }, { reload: true });
function toggleAcc() {
  setAcc({ style: settings.acc.style === 'off' ? settings.acc.last || 'auto' : 'off' });
  toast('Auto-Begleitung ' + (settings.acc.style === 'off' ? 'aus' : 'an: ' + ACC_STYLES[settings.acc.style]), 1400);
}
// ----- view like a PDF reader: size, page format, auto-scroll -----
score.baseZoom = isPhone ? 0.75 : 1;
score.view = { format: settings.scoreFmt || 'Endless', fit: settings.scoreFit ?? 'width' };
score.lay = settings.scoreLay || {};
score.autoScroll = settings.autoScroll !== false;
const FMT_NAMES = { Endless: 'Endlos', Original: 'wie Original', A4_P: 'A4 hoch', A4_L: 'A4 quer', Letter_P: 'Letter hoch', Letter_L: 'Letter quer' };
function syncView() {
  const f = score.view.fit;
  const pct = Math.round(score.zoom * 100) + ' %';
  $('vSizeTxt').textContent = f === 'width' ? 'Seitenbreite' : f === 'page' ? 'Ganze Seite' : pct;
  $('vSizeBtn').title = `Größe und Seitenformat – ${FMT_NAMES[score.view.format] || ''}, ${pct}`;
  document.querySelectorAll('#vmFit [data-fit]').forEach((b) => b.classList.toggle('on', b.dataset.fit === String(f)));
  document.querySelectorAll('#vmFmt [data-fmt]').forEach((b) => b.classList.toggle('on', b.dataset.fmt === score.view.format));
  $('autoScrollBtn').classList.toggle('on', score.autoScroll);
  $('vmScroll').checked = score.autoScroll;
  for (const [id, [k, m]] of Object.entries(VM_L)) { const v = score.lay[k] ?? (m > 1 ? 1 : 0), e = $(id); e.value = v * m; e.parentElement.querySelector('output').textContent = m > 1 ? Math.round(v * m) + ' %' : v || 'auto'; }
  $('vmLps').parentElement.classList.toggle('hidden', score.view.format === 'Endless');
  settings.scoreFmt = score.view.format; settings.scoreFit = score.view.fit; settings.autoScroll = score.autoScroll;
  saveSettings();
}
const VM_L = { vmMpl: ['mpl', 1], vmLps: ['lps', 1], vmSys: ['sys', 100], vmStaff: ['staff', 100] };
$('vmLay').addEventListener('input', (e) => { const q = VM_L[e.target.id]; if (!q) return; score.lay = { ...score.lay, [q[0]]: +e.target.value / q[1] }; settings.scoreLay = score.lay; syncView(); score.redrawSoon(350); });
function setScoreView(patch) {
  // "whole page" needs pages: from the endless view it switches to A4
  if (patch.fit === 'page' && score.view.format === 'Endless' && !patch.format) patch.format = 'A4_P';
  if (patch.format === 'Endless' && score.view.fit === 'page') patch.fit = 'width';
  score.setView(patch);
  syncView();
  if (patch.format === 'Original' && score.steps.length && !(score.breaks && score.breaks.any)) toast('Dieses Stück enthält keine festen Zeilen einer Vorlage – gezeigt wird eine A4-Seite.', 3500);
}
function zoomScore(k) { score.zoomBy(k); syncView(); }
// the menu is placed on the screen next to the pill (the score area can be very short, e.g. on phones)
function viewMenu(on = $('viewMenu').classList.contains('hidden')) {
  const m = $('viewMenu');
  m.classList.toggle('hidden', !on);
  $('vSizeBtn').classList.toggle('on', on);
  if (!on) return;
  const r = $('viewPill').getBoundingClientRect();
  const above = r.top - 8 - Math.max(8, r.top > innerHeight * 0.6 ? $('tab-score').querySelector('.score-area').getBoundingClientRect().top : 62), below = innerHeight - r.bottom - 16;
  Object.assign(m.style, { position: 'fixed', right: Math.max(8, innerWidth - r.right) + 'px', left: 'auto' });
  if (above >= 300 || above >= below) Object.assign(m.style, { bottom: innerHeight - r.top + 8 + 'px', top: 'auto', maxHeight: Math.max(160, above) + 'px' });
  else Object.assign(m.style, { top: r.bottom + 8 + 'px', bottom: 'auto', maxHeight: Math.max(160, below) + 'px' });
}
$('vSizeBtn').onclick = (e) => { e.stopPropagation(); viewMenu(); };
$('viewMenu').addEventListener('click', (e) => {
  e.stopPropagation();
  const f = e.target.closest('[data-fit]');
  if (f) { const v = f.dataset.fit; setScoreView({ fit: v === 'width' || v === 'page' ? v : +v }); viewMenu(false); return; }
  const m = e.target.closest('[data-fmt]');
  if (m) { setScoreView({ format: m.dataset.fmt }); }
});
document.addEventListener('click', (e) => { if (!$('viewMenu').classList.contains('hidden') && !e.target.closest('#viewMenu, #vSizeBtn')) viewMenu(false); });
$('viewPill').addEventListener('click', (e) => e.stopPropagation());
$('vZoomIn').onclick = () => zoomScore(1.15);
$('vZoomOut').onclick = () => zoomScore(1 / 1.15);
function toggleAutoScroll() { score.autoScroll = !score.autoScroll; syncView(); if (score.autoScroll && score.playing) score.scrollToCursor(true); toast('Mitscrollen ' + (score.autoScroll ? 'an' : 'aus'), 1000); }
$('autoScrollBtn').onclick = toggleAutoScroll;
$('vmScroll').onchange = () => { if ($('vmScroll').checked !== score.autoScroll) toggleAutoScroll(); };
syncView();

// ----- what plays: one chip per staff (tap = on/off, double tap = only this one) -----
const chipOn = (i) => { const m = score.staffMix[i]; const solo = score.staffMix.some((x) => x.solo); return !!m && !m.mute && m.vol > 0 && (!solo || m.solo); };
function renderPlayChips() {
  const st = score.staves || [];
  if (typeof syncSkipRest === 'function') syncSkipRest();
  const hasAcc = harmLater || !!(scoreHarm && scoreHarm.chords.some((c) => c.ch));
  $('playChipsRow').classList.toggle('hidden', !st.length);
  if (!st.length) return;
  const all = st.every((_, i) => chipOn(i));
  $('playChipsRow').classList.toggle('all-on', all);
  $('playChips').innerHTML = `<button class="pchip mix" data-pc="mix" title="Lautstärke jeder Stimme, Solo, Klang">${ico('sliders')}<span>Lautstärke</span></button>` + (st.length < 2 ? '' : `<button class="pchip all${all ? ' on' : ''}" data-pc="all" title="Alle Stimmen abspielen"><i></i>Alle</button>` + st.map((s, i) => `<button class="pchip${chipOn(i) ? ' on' : ''}" data-pc="${i}" title="Antippen: an/aus · Doppelt tippen: nur diese Stimme"><i></i>${esc(s.label)}${chipOn(i) && Math.abs(score.staffMix[i].vol - 0.8) > 0.01 ? ` <small>${Math.round(score.staffMix[i].vol / 0.008)} %</small>` : ''}</button>`).join(''))
    + (hasAcc ? `<button class="pchip acc${settings.acc.style !== 'off' ? ' on' : ''}" data-pc="acc" title="Auto-Begleitung aus Akkorden / Generalbass (K) – Einstellungen unter Übe-Optionen"><i></i>Begleitung</button>` : '');
}
function setPlayed(fn) {
  const cur = score.staffMix.map((_, i) => chipOn(i));
  score.staffMix.forEach((m, i) => {
    const on = fn(i, cur[i]);
    m.solo = false;
    m.mute = !on;
    if (on && m.vol <= 0) m.vol = 0.8;
  });
  saveMix();
  if (!$('mixerRow').classList.contains('hidden')) renderMixer(); else renderPlayChips();
}
$('playChips').addEventListener('click', (e) => {
  const b = e.target.closest('[data-pc]');
  if (!b) return;
  if (b.dataset.pc === 'mix') { mixPop(b); return; }
  if (b.dataset.pc === 'all') { setPlayed(() => true); return; }
  if (b.dataset.pc === 'acc') { toggleAcc(); return; }
  const k = +b.dataset.pc;
  setPlayed((i, on) => (i === k ? !on : on));
});
$('playChips').addEventListener('dblclick', (e) => {
  const b = e.target.closest('[data-pc]');
  if (!b || b.dataset.pc === 'mix' || b.dataset.pc === 'all' || b.dataset.pc === 'acc') return;
  const k = +b.dataset.pc;
  setPlayed((i) => i === k);
  toast('Nur: ' + score.staves[k].label, 1200);
});

let saveT;
// voices that rest through a whole line are left out (kept with the piece, the same for Notensatz, PDF and here)
function hideIn(p) { // without a choice only lines for clapping are left out where nobody claps; before voices of a choir go, the app asks (askHide)
  const l = (p && p.settings && p.settings.layout) || {}; score.hide = { hide: l.hide, hideTop: !!l.hideTop }; $('vmHide').checked = !!l.hide;
}
function setHideIn(on) { const l = { ...((currentPiece && currentPiece.settings && currentPiece.settings.layout) || {}), hide: on }; savePieceSettings({ layout: l }); $('vmHide').checked = on; score.hide = { hide: on, hideTop: !!l.hideTop }; score.redrawSoon(50); }
$('vmHide').onchange = () => setHideIn($('vmHide').checked);
// voices rest through whole lines: asked once for every piece, the answer is kept with it
let restNo = null;
function askHide() {
  const ed = activeTab === 'edit', id = ed ? editor.sc : currentPiece, old = document.querySelector('.rest-ask');
  const want = id && restNo !== id && !score.active && (ed ? editor.sc.parts.length > 1 && editor.asksHide() : activeTab === 'score' && score.hide && score.hide.hide == null && score.osmd && score.osmd.EngravingRules.RestSeen > 0);
  if (!want || document.querySelector('.modal:not(.hidden)')) { if (old && !want) old.remove(); return; } if (old) return;
  const d = document.createElement('div'); d.className = 'rest-ask'; d.setAttribute('role', 'group'); d.innerHTML = '<span>Stimmen ausblenden, solange sie Pause haben?</span><button class="btn primary" data-r="1">Ausblenden</button><button class="btn" data-r="0">Alle zeigen</button>';
  d.addEventListener('click', (e) => { const b = e.target.closest('[data-r]'); if (!b) return; restNo = id; d.remove(); const on = b.dataset.r === '1'; if (ed) editor.setEmpty(on); else setHideIn(on); }); document.body.append(d);
  if (ed) { const r = $('edSheet').getBoundingClientRect(); d.style.top = 'auto'; d.style.bottom = innerHeight - r.bottom + 66 + 'px'; d.style.left = r.left + r.width / 2 + 'px'; } // over the empty part of the sheet, never over the tabs
}
setInterval(() => { if (!document.hidden) askHide(); }, 1500);
function savePieceSettings(patch) {
  if (!currentPiece || currentPiece.kind !== 'file') return;
  currentPiece.settings = { ...(currentPiece.settings || {}), ...patch };
  clearTimeout(saveT);
  saveT = setTimeout(async () => {
    const rec = await store.get('scores', currentPiece.id);
    if (rec) { rec.settings = currentPiece.settings; await store.put('scores', rec); }
  }, 400);
}

// ----- PDF / image viewer with annotations (docview.js) -----
const docView = new DocView($('docView'), {
  toast: (m, ms) => toast(m, ms),
  onSave: (rec) => { if (rec.home) { const m = docs.meta[rec.home], v = { ann: rec.ann, view: rec.view, dvPage: rec.dvPage }; if (m) m.sing = v; else if (rec.home.startsWith('sing:')) { const all = docs.sheets || (docs.sheets = {}), k = rec.home.slice(5); delete all[k]; all[k] = v; Object.keys(all).slice(0, -30).forEach((x) => delete all[x]); } saveDocs(); return; } dvSaved = store.patch(rec.id, (r) => { r.ann = rec.ann; r.dvPage = rec.dvPage; if (rec.view && Object.keys(rec.view).length) r.view = rec.view; else delete r.view; }).catch((e) => toast('Speichern fehlgeschlagen: ' + e.message, 4000)); },
  onEnd: (d) => { if (!sets.running()) toast(d > 0 ? 'Letzte Seite' : 'Erste Seite', 900); else sets.step(d); },
  onClose: () => { singKey = ''; placeSet(); if (omr.fromDoc) return; renderLibrary(); if (inNotes()) $('library').classList.remove('hidden'); },
  onEsc: () => {},
  // "Noten erkennen" in the PDF / picture viewer: a new piece in the editor, the page goes to the recognition
  onOmr: async (canvas, info) => {
    if (omr.busy) { toast('Es werden gerade schon Noten erkannt. Warte kurz oder halte es unter „Editor → Noten erkennen“ an.', 4000); return; }
    // a PDF with several pages is handed on as a whole; which pages are read is chosen there
    const all = info.count > 1, rec = all ? await store.get('scores', info.id) : null;
    const file = rec && rec.data ? new File([rec.data], 'Seiten.pdf', { type: 'application/pdf' }) : new File([await new Promise((r) => canvas.toBlob(r, 'image/png'))], 'Seite.png', { type: 'image/png' });
    omr.fromDoc = info;
    docView.close();
    omr.fromDoc = null;
    omrOpen(true);
    omr.src = info.id || ''; omr.title = String(info.name).replace(/\.(pdf|png|jpe?g|webp|gif)$/i, '') + (rec ? '' : ` – S. ${info.page}`);
    omr.at = rec ? info.page - 1 : 0; omrFiles([file]);
  },
});
docView.onShow = () => { if (isTouchDev) toggleFullscreen(true, false); };
// ----- "Singen & Aufführen": one piece on the stand, apart from the tabs of the notes (js/sing.js, docview.js, stage.js) -----
let singKey = '', singRun = 0;
// what is on the stand: { ref, name } for a file or an exercise, { tab } for a piece of a tab that has not been saved
const slotOk = (s) => !!s && (s.tab ? docs.order.includes(s.tab) : !!s.ref), slot = () => (docs && slotOk(docs.sing) ? docs.sing : null);
const slotId = (s = slot()) => (!s ? '' : s.tab || 'sing:' + refKey(s.ref)), slotName = (s = slot()) => (!s ? '' : s.tab ? docTitle(s.tab) : s.name || 'Stück');
const slotMeta = (s = slot()) => (!s ? {} : s.tab ? docs.meta[s.tab] || {} : { ref: s.ref, name: s.name, sing: (docs.sheets || {})[refKey(s.ref)] });
function slotSet(s) { const was = slot(); if (was && slotId(was) !== slotId(s)) docs.singPrev = was; docs.sing = s; saveDocs(); }
/** from the notes to the stand: the piece of the tab comes along */
function slotFromTab() {
  const id = docs.active, m = docs.meta[id] || {}; if (sets.running() || !id || (!isRef(id) && docBlank())) return; const r = m.ref;
  const front = r && r.kind === 'file' && !m.dirty ? mpNow.of(r.id)[0] : null; // the piece lies in a folder with a PDF in front: back to that sheet
  if (front && front.id !== r.id && !front.leer && docKind(front) !== 'score') { slotSet({ ref: { kind: 'file', id: front.id, doc: 1 }, name: front.name }); return; }
  slotSet(r && r.kind !== 'gen' ? { ref: r, name: m.name || 'Stück' } : !r && m.piece && !m.dirty ? { ref: { kind: 'file', id: m.piece }, name: docTitle(id) } : { tab: id });
}
/** and back: the piece on the stand gets its tab; false for a PDF or a picture */
function slotToTab(t) {
  const s = slot(); if (activeTab !== 'sing' || !s || !docView.open_ || !$('library').classList.contains('hidden')) return true;
  if (s.ref && s.ref.doc) { askRead(t); return false; }
  if (s.tab) activateDoc(s.tab, { sync: false }); else linkTab({ kind: s.ref.kind, id: s.ref.id, name: s.name }); return true;
}
const singOn = () => activeTab === 'sing' && docView.open_ && $('library').classList.contains('hidden');
const singLs = (k, v) => { if (v == null) return localStorage.getItem('cantoro-sing-' + k); localStorage.setItem('cantoro-sing-' + k, v); return v; };
const singFit = () => (singLs('paper') || (Math.min(innerWidth, innerHeight) < 600 ? 'fit' : 'page')) === 'fit';
const singSize = () => +singLs('size') || 1;
function openDocView(rec) { return singOpen(rec); }
/** "Singen" begins in the files, like a music stand: the piece that was open is one tap away */
function singHome() { liveOff(); if (docView.stage) docView.setStage(false); if (docView.extra && docView.open_) docView.extra.halt(); if (docView.open_) docView.close(); const lib = $('library'); if ($('libSecMine').classList.contains('hidden') && $('libSecSets').classList.contains('hidden')) libSection('mine'); lib.classList.remove('hidden'); renderLibrary(); }
const singName = () => (activeTab === 'sing' ? slotName() : '');
$('libGo').onclick = async () => { const x = verlauf.last(await store.list().catch(() => [])); if (x) verlauf.go(x); else { docView.wasFull = false; $('library').classList.add('hidden'); } }; // nothing in the history yet: the piece on the stand
/** a piece of the files onto the stand, in place of the one that was there */
async function singOpen(rec, mark = null) {
  if (sets.running() && sets.piece() !== rec.id && !$('library').classList.contains('hidden')) sets.end(); // another piece picked in the files: the row is over
  await sets.adopt(rec); // a part of a stack: the others are the pieces before and after it
  docView.wasFull = false; docView.want = mark; singWait++; try { await singOpenNow(rec); } finally { singWait--; } if (docView.want && docView.open_ && docView.toWant) docView.toWant();
}
let singWait = 0;
async function singOpenNow(rec) {
  rec = await store.full(rec); if (!rec) { toast('Dieses Stück gibt es nicht mehr.'); return; }
  $('library').classList.add('hidden'); slotSet({ ref: { kind: 'file', id: rec.id, ...(docKind(rec) !== 'score' ? { doc: 1 } : {}) }, name: rec.name });
  if (activeTab !== 'sing') showTab('sing');
  if (!sets.running()) verlauf.add({ t: 'p', id: rec.id }); rec.opened = rec.sung = Date.now(); store.put('scores', rec); await syncSing();
}
// what is on the stand is noted all the time: when the system ends the app in the middle of it, the next start goes on there
const LIVE = 'cantoro-live', liveOff = () => localStorage.removeItem(LIVE), liveNow = () => { try { const x = JSON.parse(localStorage.getItem(LIVE)); return x && Date.now() - x.t < 15 * 60000 ? x : null; } catch (e) { return null; } };
setInterval(() => { if (singOn() && slot()) localStorage.setItem(LIVE, JSON.stringify({ t: Date.now(), id: docView.rec.id, p: docView.cur || 0 })); }, 3000);
function singLeave() { liveOff(); docView.wasFull = false; docView.setStage(false); if (docView.extra) docView.extra.halt(); docView.flush(); }
async function syncSing(force = false) {
  if (!$('library').classList.contains('hidden')) return; // the piece waits until the files are closed
  const run = ++singRun, at0 = slot(), id = slotId(at0), m = slotMeta(at0), r = m.ref; let rec = null, sc = null; const late = () => run !== singRun || activeTab !== 'sing' || slotId() !== id;
  if (!id) { if (docView.open_) docView.close(true); docView.root.classList.add('hidden'); singKey = ''; $('library').classList.remove('hidden'); renderLibrary(); return; }
  try {
    const pid = r ? (r.kind === 'file' ? r.id : null) : m.piece; if (pid) rec = await store.get('scores', pid).catch(() => null); if (late()) return;
    if (r && r.kind === 'file' && !rec) throw new Error('Die Datei ist nicht mehr da.');
    const doc = rec && docKind(rec) !== 'score';
    if (rec && !doc && rec.view && rec.view.sheet && rec.view.sheet.tr) { const { tr, ...rest } = rec.view.sheet; rec.view.sheet = rest; rec.settings = { ...rec.settings, transpose: (rec.settings || {}).transpose || tr }; store.put('scores', rec); } // until v177 Noten had a key of its own
    if (!doc) {
      if (!r) sc = id === docs.active ? editor.sc : readDoc(id); else sc = fromMusicXML(r.kind === 'demo' ? simpleToMusicXML(DEMOS.find((x) => x.id === r.id)) : r.kind === 'gen' ? r.xml : await fileToMusicXML(rec.data, rec.file)); if (rec && rec.scan) sc.omr = true; if (late()) return; if (r && rec && rec.settings) { if (rec.settings.tempi) tempiInto(sc, rec.settings.tempi); layInto(sc, rec.settings); } // the page as it was set up
      if (!sc.parts.some((p) => p.staves.some((s) => ['ev', 'v2', 'v3', 'v4'].some((k) => s[k] && s[k].length)))) { if (docView.open_) docView.close(true); docView.root.classList.add('hidden'); singKey = ''; $('library').classList.remove('hidden'); renderLibrary(); return; }
      if (r && m.name && (!sc.title || sc.title === 'Importiert')) sc.title = m.name;
    }
    const at = docView.open_ && docView.rec.tab === id ? docView.view : (rec || m.sing || {}).view || {}, o = doc && docKind(rec) !== 'text' ? null : { ...(doc ? at.sheet : sheetOpts(rec, at.sheet)), size: singSize(), screen: singFit() ? [innerWidth, innerHeight] : null };
    const key = id + '|' + (doc ? rec.id + JSON.stringify([o, rec.data.byteLength, rec.edited]) : JSON.stringify([o, sc])); if (!force && key === singKey && docView.open_) { if (docView.enter) docView.enter(); return; }
    if (docView.open_) docView.flush(); const same = docView.open_ && docView.rec.tab === id, keep = same ? { ann: JSON.parse(JSON.stringify(docView.ann)), view: JSON.parse(JSON.stringify(docView.view)), bar: docView.rec.S && docView.rec.S.geo.findIndex((b) => b && b.p === docView.srcNow()) } : null;
    singKey = key; const R = { ...(rec || { id: 'tab:' + id, home: id, name: slotName(at0), ...(m.sing || {}) }), ...(keep || {}), tab: id };
    if (doc && docKind(rec) === 'text') { R.words = true; R.sheet = async () => (await songPages(new TextDecoder().decode(rec.data), o)).src; }
    docView.root.classList.toggle('leer', !!(doc && rec.leer)); R.score = sc; R.trNow = (o && o.tr) || 0; if (!doc && !rec) { let h = 5381; for (const c of key) h = (h * 33 + c.charCodeAt(0)) | 0; R.rv = 'v' + (h >>> 0).toString(36); }
    if (!doc) {
      R.sheet = async () => { R.S = await singSheet(sc, o); return R.S.src; };
      R.placed = (V) => { singUntie(V, R.S); if (keep && keep.bar > 0 && R.S.geo[keep.bar]) R.dvPage = R.S.geo[keep.bar].p; if ((R.dvPage || 0) >= R.S.src.length) R.dvPage = 0; };
      R.anchor = (V) => { if (R.S) singTie(V, R.S); };
    }
    placeSet(); await docView.open(R);
  } catch (e) { if (run === singRun) { singKey = ''; docs.sing = null; saveDocs(); toast('Konnte nicht geöffnet werden: ' + e.message, 4000); $('library').classList.remove('hidden'); renderLibrary(); } }
}
let singT = 0; addEventListener('resize', () => { clearTimeout(singT); singT = setTimeout(() => { if (activeTab === 'sing' && docView.rec && docView.rec.sheet && singFit()) { const [w, h] = docView.rec.shot || []; if (!w || Math.abs(w / h - innerWidth / innerHeight) > 0.12) { docView.rec.shot = [innerWidth, innerHeight]; syncSing(); } } }, 350); });
/** a PDF has notes only after they have been read */
function askRead(t, ask = false) {
  const at = slot(), id = at && at.ref && at.ref.kind === 'file' && at.ref.id; if (id && !ask) { mappe.notes(id).then(async (n) => { if (!n) { askRead(t, true); return; } if (docView.stage) docView.setStage(false); if (activeTab !== 'score') showTab('score'); await openStored(n.id); if (t === 'edit') notesView('edit'); }).catch(() => askRead(t, true)); return; }
  if (docView.rec && docView.rec.words) { if (t === 'edit') textDialog(docView.rec.id); else toast('Das ist ein Text mit Akkorden, ohne Noten zum Üben.', 2600); return; }
  const d = libDialog(t === 'edit' ? 'Editor' : 'Üben', '<p>Das hier ist ein PDF oder ein Bild. Zum Üben mit dem Player und zum Bearbeiten müssen die Noten erst erkannt werden.</p>', () => { docView.action('omr'); }); d.querySelector('[data-ok]').textContent = 'Noten erkennen';
}
/** words with chords: written or changed here, kept as ChordPro in the files */
async function textDialog(id = null) {
  const r = id ? await store.get('scores', id) : null, was = r ? new TextDecoder().decode(r.data) : '{title: }\n\n[C]Hier der [G]Text mit Ak[Am]korden\n';
  const d = libDialog(r ? 'Text bearbeiten' : 'Neuer Liedtext', `${r ? '' : '<label class="srow">Name <input data-n maxlength="120" placeholder="Titel des Lieds"></label>'}<textarea class="st-t" rows="14" spellcheck="false">${esc(was)}</textarea><p class="muted small">Akkorde in eckigen Klammern vor der Silbe: [G]Hallo. Oder die Akkorde in einer eigenen Zeile über dem Text. Refrain: {soc} … {eoc}.</p>`, async (x) => {
    const t = x.querySelector('.st-t').value; if (!t.trim()) return false; const data = new TextEncoder().encode(t).buffer; if (r) { const n = await store.get('scores', id); n.data = data; n.edited = Date.now(); if (docView.open_ && docView.rec.id === id) docView.flush(); await store.put('scores', n); syncSing(true); return true; }
    const name = x.querySelector('[data-n]').value.trim() || ((/\{\s*(?:title|t)\s*:\s*([^}]+?)\s*\}/i.exec(t) || [])[1]) || 'Liedtext', n = { id: 's' + Date.now(), name, file: name.replace(/[\\/:*?"<>|]/g, '') + '.cho', mime: 'text/plain', data, added: Date.now(), opened: Date.now(), fav: false, settings: {}, ann: {}, folder: libFolders.some((f) => f.id === libSel) ? libSel : '' }; await store.put('scores', n); renderLibrary(); await singOpen(n);
  }); d.querySelector('[data-ok]').textContent = 'Speichern';
}
// paper: white, warm or dark, for the viewer and the notes alike
function setPaper(k) { settings.paper = k; saveSettings(); syncPaper(); }
function syncPaper() { const k = settings.paper || ''; $('app').dataset.paper = k; $('docView').dataset.paper = k; $('vmPaper').value = k; }
$('vmPaper').innerHTML = LOOKS.map(([k, t]) => `<option value="${k}">${t}</option>`).join(''); $('vmPaper').onchange = () => setPaper($('vmPaper').value); syncPaper();
/** C♯ or D♭: as the key of the piece writes it */
function inKey(n, m) {
  const S = docView.rec && docView.rec.S, f = S ? S.sc.fifths || 0 : 0, b = f < 0 ? { 1: 'D♭', 6: 'G♭' } : f > 1 ? { 3: 'D♯', 8: 'G♯' } : {}, w = b[((m % 12) + 12) % 12]; return w ? n.replace(/^[A-H][♯♭]?/, w) : n;
}
// pieces out of several files, pages in and out (seiten.js)
let dvSaved = Promise.resolve();
const pieces = { ...setupPieces({ store, dialog: libDialog, toast: (m, ms) => toast(m, ms), esc, ico, open: (r) => sheetRec(r), metaRead: (r) => metaRead(r), redraw: () => renderLibrary(), show: (r, only) => pieceShow(r, only) }), saved: () => dvSaved, show: (r, only) => pieceShow(r, only), camera: (r) => openCam({ id: r.id, name: r.name }),
  choose: (not, ok, o = {}) => { // some pieces from the files
    store.list().then((all) => { const L = all.filter((r) => r.id !== not && !r.leer && !(o.skip && o.skip(r))).sort((a, b) => a.name.localeCompare(b.name, 'de')), on = []; if (!L.length) { toast('Noch keine anderen Stücke in den Dateien.'); return; }
      const d = libDialog(o.title || 'Stücke einfügen', `<input type="search" placeholder="Suchen …" aria-label="Suchen"><div class="sl-pick">${L.map((r) => `<label class="sw" data-t="${esc((r.name + ' ' + metaLine(r).join(' ')).toLowerCase())}"><input type="checkbox" value="${esc(r.id)}"> <span>${esc(r.name)} <small>${esc([(r.file.split('.').pop() || '').toUpperCase(), ...metaLine(r)].join(' · '))}</small></span></label>`).join('')}</div>`, () => { if (!on.length) return false; ok(on.map((id) => L.find((r) => r.id === id))); }); d.querySelector('[data-ok]').textContent = o.ok || 'Einfügen';
      d.querySelector('[type=search]').oninput = (e) => { const w = e.target.value.toLowerCase().split(/\s+/).filter(Boolean); d.querySelectorAll('.sl-pick label').forEach((l) => l.classList.toggle('hidden', !w.every((x) => l.dataset.t.includes(x)))); }; d.querySelector('.sl-pick').onchange = (e) => { const id = e.target.value; if (e.target.checked) on.push(id); else on.splice(on.indexOf(id), 1); };
    }).catch((e) => toast(e.message));
  } };
/** a piece with a new file is stored and shown. only: it is stored already */
async function pieceShow(r, only) {
  if (docView.open_) { if (docView.rec.id === r.id) { docView.dirtyView = docView.dirtyMeta = false; docView.ann = JSON.parse(JSON.stringify(docView.rec.ann || {})); } docView.close(true); singKey = ''; } await dvSaved;
  if (!only) await store.put('scores', r); renderLibrary(); await singOpen(r);
}
const stage = setupStage({ view: docView, engine, store, pieces, settings, save: saveSettings, pop: (b, l) => popMenu(b, l), dialog: libDialog, toast: (m, ms) => toast(m, ms), esc, ico, look: setPaper,
  sing: {
    mappe: () => { docView.flush(); mappe.show(docView.rec.id); },
    mini: () => mini.show(), miniOn: () => mini.on(),
    fit: singFit, paper: (k) => { singLs('paper', k); syncSing(); }, size: (v) => { if (v != null) { singLs('size', Math.max(0.5, Math.min(2, Math.round(v * 100) / 100))); syncSing(); } return singSize(); }, again: () => syncSing(),
    tones: singTones, times: (sc) => singTimes(sc, { on: settings.expr.on, human: settings.expr.human, beat: settings.expr.beat }), note: (m) => inKey(noteName(m, settings.naming === 'en' ? 'en' : 'de'), m),
    stage: (on) => { $('app').classList.toggle('sing-stage', on); if (!on && document.fullscreenElement && !scoreFocus) toggleFullscreen(false); },
    // the accompaniment as sound, with the bars at the same times as in singTimes
    make: async (S, how, count, show, stop) => {
      await engine.init(); if (engine.sampleState === 'ready') await Promise.race([engine.loadTouch(), new Promise((r) => setTimeout(r, 9000))]);
      const { render, wav } = await import('./audiofile.js'), sc = S.sc, own = S.own ? S.own.gis : [], L = edLayout(sc), [n, d] = L.mTime[0], bt = (60 / (sc.tempo || 90)) * (4 / d), comp = d === 8 && n % 3 === 0 && n > 3 ? 3 : 1, k = n / comp, up = L.pickup ? L.pickup / (192 / d) / comp : 0;
      const pcm = await render(engine, sc, { expr: { on: settings.expr.on, human: settings.expr.human, beat: settings.expr.beat }, chordTones, countIn: count, mix: (gi) => ({ gain: !how ? 1 : how === 'loud' ? (own.includes(gi) ? 1 : 0.35) : own.includes(gi) ? 0 : 1, pan: 0 }) }, show); if (stop()) return null;
      return { blob: wav(pcm), lead: 0.15 + (count ? (k + (up ? k - up : 0)) * bt * comp : 0) };
    },
    audio: (id) => recToAudio(docView.rec, id), kind: (r) => (r.words ? 'text' : r.sheet ? 'score' : docKind(r)), next: () => (sets.running() ? sets.next() : null), setPos: () => (sets.running() ? sets.pos() : null), setPiece: () => (sets.running() ? sets.piece() : null), sets: (b) => sets.menu(b), recs: () => store.list().catch(() => []), line: (r) => metaLine(r), files: () => singHome(), midi: (l) => midiSend(l), names: () => store.list(),
    prev: () => { const s = docs.singPrev, now = slotId(); return slotOk(s) && slotId(s) !== now && !sets.running() ? { name: slotName(s), go: () => { docView.flush(); slotSet(s); syncSing(); } } : null; },
    open: async (id, pg = null) => { const r = await store.get('scores', id); if (!r) { toast('Dieses Stück gibt es nicht mehr.'); return; } if (docView.open_) docView.flush(); if (pg != null) r.dvPage = pg; await singOpen(r); },
    text: () => textDialog(docView.rec.id), pair: () => paar.panel(),
    // the layout of the piece on the stand: kept with the file, or in the open tab
    layGet: () => JSON.parse(JSON.stringify((docView.rec.score && docView.rec.score.layout) || {})),
    laySet: async (l) => {
      const at = slot(), m = slotMeta(at), id = slotId(at); if (docView.rec.score) docView.rec.score.layout = l;
      if (!m.ref) { const d = id === docs.active ? editor.sc : readDoc(id); if (d) { d.layout = l; if (id === docs.active) editor.save(); else docPut(id, d); } }
      else if (m.ref.kind === 'file') { const r = await store.get('scores', m.ref.id); if (r) { r.settings = { ...r.settings, layout: l }; await store.put('scores', r); if (currentPiece && currentPiece.kind === 'file' && currentPiece.id === r.id) currentPiece.settings = { ...currentPiece.settings, layout: l }; } }
      syncSing();
    },
    trans: () => singTrans(), pdf: (show = false) => { const r = docView.rec; return pdfDialog({ show,  id: r.home ? null : r.id, tab: r.home || null, sc: r.trNow ? transposeScore(JSON.parse(JSON.stringify(r.score)), r.trNow) : r.score, name: r.name }); }, send: () => sendOpen(), copy: async ({ name, pages, ann, open }) => { const r = await store.get('scores', docView.rec.id); if (!r) return; const n = { ...r, id: 's' + Date.now() + Math.random().toString(36).slice(2, 7), name, added: Date.now(), opened: Date.now(), fav: false, settings: {}, ann, view: { pages }, dvPage: 0, meta: undefined }; if (docKind(r) !== 'score') try { Object.assign(n, await pieces.excerpt(r, pages, ann, true)); n.file = name.replace(/[\\/:*?"<>|]/g, '') + '.pdf'; } catch (e) { console.warn('Auszug:', e); } await store.put('scores', n); renderLibrary(); toast(`„${name}“ liegt in den Dateien.`, 2200); if (open) await singOpen(n); },
    // pages as pictures → paper, device or files
    out: async (P, how, rec) => {
      const base = String(rec.name || 'Noten').replace(/[\\/:*?"<>|]/g, '');
      if (how === 'print') {
        const U = P.map((p) => URL.createObjectURL(p.blob)), f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(f); const d = f.contentDocument, wide = P[0].w > P[0].h; d.open();
        d.write(`<!doctype html><title>${esc(base)}</title><style>@page{size:A4 ${wide ? 'landscape' : 'portrait'};margin:0}body{margin:0}div{height:${wide ? 209.5 : 296.5}mm;page-break-after:always;display:flex;align-items:center;justify-content:center}div:last-child{page-break-after:auto}img{max-width:100%;max-height:100%}</style>${U.map((u) => `<div><img src="${u}"></div>`).join('')}`); d.close();
        await Promise.all([...d.images].map((i) => i.decode().catch(() => 0))); if (isApple) { await (await import('./apfel.js')).printFrame(f); f.remove(); setTimeout(() => U.forEach((u) => URL.revokeObjectURL(u)), 120000); return; } f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => { f.remove(); U.forEach((u) => URL.revokeObjectURL(u)); }, 60000); return;
      }
      const { imagesPdf } = await import('./export.js'), pdf = imagesPdf(await Promise.all(P.map(async (p) => ({ w: p.w, h: p.h, data: new Uint8Array(await p.blob.arrayBuffer()) }))), { title: base }), file = base + '.pdf';
      if (how === 'dev') { download(pdf, file); toast('PDF gespeichert.', 1600); return; }
      const n = { id: 'x' + Date.now(), name: base + ' (PDF)', file, mime: 'application/pdf', data: await pdf.arrayBuffer(), added: Date.now(), opened: Date.now(), fav: false, settings: {}, folder: rec.folder || '' }; await metaRead(n); await store.put('scores', n); if (rec.id && !rec.home) await mappe.join(rec.id, [n.id]); renderLibrary(); toast(rec.home ? `„${n.name}“ liegt jetzt in den Dateien.` : `Das PDF liegt jetzt in der Mappe von „${rec.name}“.`, 2600);
    },
    use: async (t) => { const S = docView.rec.S, bar = S ? S.geo.findIndex((b) => b && b.p === docView.srcNow()) : -1; if (t !== 'score' && t !== 'edit') { if (t === 'arrange' && !slotToTab('edit')) return; docView.setStage(false); showTab(t); return; } docView.setStage(false); notesView(t); if (t === 'score' && bar > 0) for (let i = 0; i < 60; i++) { await new Promise((r) => setTimeout(r, 150)); if (activeTab !== 'score') return; if (score.steps.length && score.measureCount > bar && $('scoreLoading').classList.contains('hidden')) { score.gotoMeasure(bar + 1); return; } } },
  }, song: (d) => sets.running() ? sets.step(d) : toast('Gerade läuft keine Setliste.', 1500) });
$('turnBtn').onclick = () => stage.pedalDialog();
// pedal and assigned keys in the notes; the viewer listens for itself
function pedalAct(a) {
  if (singOn()) return stage.act(a);
  if (activeTab !== 'score' || !score.steps.length || !$('library').classList.contains('hidden')) return false; const sh = $('osmd');
  if (a === 'next' || a === 'prev') { const d = a === 'next' ? 1 : -1, end = d > 0 ? sh.scrollTop + sh.clientHeight >= sh.scrollHeight - 12 : sh.scrollTop < 12; if (end && sets.running()) sets.step(d); else sh.scrollBy({ top: d * sh.clientHeight * 0.85, behavior: 'smooth' }); }
  else if (a === 'play') $('playBtn').click(); else if (a === 'stage') setScoreFocus(!scoreFocus); else if (a === 'song' || a === 'back') { if (!sets.running()) return false; sets.step(a === 'song' ? 1 : -1); } else return false;
  return true;
}
addEventListener('keydown', (e) => { if (singOn() || inField(e) || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.lib-dlg, #popMenu:not(.hidden)')) return; const a = stage.actionOf(e.key); if (a && (e.repeat ? activeTab === 'score' : stage.twice(a) || pedalAct(a))) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
const midiSwitch = (k) => { if (midiLearn) { midiLearn(k); return; } if (stage.midi(k)) return; const to = (settings.midiOpen || {})[k]; if (to) { store.get('scores', to).then((r) => (r ? singOpen(r) : toast('Das Stück zu diesem MIDI-Knopf gibt es nicht mehr.', 2500))); return; } const a = stage.actionOf(k); if (a) pedalAct(a); };
// the set list that is being played: its buttons stand on the sheet, in the notes and in the viewer
const placeSet = () => { const home = activeTab === 'sing' ? $('docView') : document.querySelector('#tab-score .score-area'); if ($('setPill').parentElement !== home) home.appendChild($('setPill')); };
// what was open last: pieces and set lists, the newest first
const verlauf = setupVerlauf({ box: $('histBox'), esc, ico, pop: (b, l) => popMenu(b, l), toast: (m, ms) => toast(m, ms), row: (r) => libRow(r), lists: () => sets.lists(),
  open: async (x, first) => {
    if (x.t === 's') { if (!(await sets.resume(x, first))) toast('Diese Setliste gibt es nicht mehr.'); return; }
    if (activeTab === 'sing' && docView.open_ && docView.rec.id === x.id) { docView.wasFull = false; $('library').classList.add('hidden'); return; } if (activeTab !== 'sing' && activeTab === 'score' && currentPiece && currentPiece.id === x.id && score.steps.length) { $('library').classList.add('hidden'); return; }
    await openStored(x.id);
  }, edit: (id) => { libSection('sets'); sets.edit(id); } });
const sets = setupSetlists({
  box: $('setBox'), pill: $('setPill'), recs: () => store.list().catch(() => []), pop: (b, l) => popMenu(b, l), dialog: libDialog, toast: (m, ms) => toast(m, ms), esc, ico, line: (r) => metaLine(r), log: (x) => verlauf.add({ t: 's', ...x }), ended: () => renderDocTabs(), book: (l, n) => bookDialog(l, n), kind: (r) => docKind(r),
  practise: async (x) => { const r = await store.get('scores', x.id), n = r && (docKind(r) === 'score' ? r : await mappe.notes(x.id)); if (!n) { toast('Von diesem Stück gibt es nur das Blatt. Lass zuerst die Noten erkennen, dann lässt es sich üben.', 3800); return; } if (sets.running()) sets.end(); if (await practiceBars(n.id, x.a, x.b || x.a, false)) { const a = barIndex(x.a), b = x.b ? barIndex(x.b) : score.measureCount; if (a !== x.a || b !== x.b) await practiceBars(n.id, a, b); } },
  send: (s) => sendList(s),
  open: async (id, x = {}) => {
    const r = await store.get('scores', id); if (!r) return; if (score.playing) stopEverything(); if (x.st && activeTab === 'score' && docKind(r) === 'score') { await openStored(id); placeSet(); return; } // a stack is practised part by part
    if (docView.open_) docView.flush(); const q = docView.rec && docView.rec.id === id ? await store.get('scores', id) : r; if (!x.stay) { q.dvPage = 0; if (docView.open_ && docView.rec.id === id) docView.goTo(0, 0, true); } await singOpen(q, x.stay ? null : x.mk ? { n: x.mk } : x.a || x.pg ? { bar: x.a, pg: x.pg } : null); placeSet(); warmSoon(); // a performance begins on the first page
  },
});
// the neighbours in the set list are got ready while nothing is playing: the change is a matter of a moment
let warmT = 0;
function warmSoon(ms = 600) { clearTimeout(warmT); warmT = setTimeout(warmNear, ms); }
async function warmNear() {
  for (const id of sets.near()) {
    if (activeTab !== 'sing' || !docView.open_) return; if (stage.run.on || docView.penDown) { warmSoon(3000); return; }
    const now = sets.piece(); await new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 1500 }) : setTimeout(r, 50))); const rec = await store.get('scores', id).catch(() => null); if (!rec || sets.piece() !== now) return;
    try {
      const kind = docKind(rec); if (kind === 'text') continue; if (kind !== 'score') { await docView.preload(rec); continue; }
      const sc = fromMusicXML(await fileToMusicXML(rec.data, rec.file)); if (rec.name && (!sc.title || sc.title === 'Importiert')) sc.title = rec.name; if (rec.scan) sc.omr = true; layInto(sc, rec.settings);
      const s = await singSheet(sc, { ...sheetOpts(rec, (rec.view || {}).sheet), size: singSize(), screen: singFit() ? [innerWidth, innerHeight] : null }); await docView.prime(rec, s.src);
    } catch (e) { console.warn('Vorladen:', e); }
  }
}
// ----- a button of the MIDI instrument opens a piece -----
let midiLearn = null;
const midiName = (k) => (/^pc/.test(k) ? `Programm ${+k.slice(2) + 1}` : `Regler ${k.slice(2)}`);
async function midiOpenDialog(r) {
  if (!midiSupported()) { toast('Dieser Browser kann kein MIDI.', 3000); return; }
  const M = () => settings.midiOpen || (settings.midiOpen = {}), mine = () => Object.keys(M()).filter((k) => M()[k] === r.id);
  const d = libDialog('Per MIDI öffnen', `<p>Drücke am Keyboard oder Controller den Knopf, der „${esc(r.name)}“ öffnen soll. Es geht jeder Knopf, der ein Programm oder einen Regler sendet.</p><div class="mo-l"></div><p class="muted small" role="status" data-s>Sucht das MIDI-Gerät …</p>`, () => true), L = d.querySelector('.mo-l'), S = d.querySelector('[data-s]');
  d.querySelector('[data-x]').remove(); d.querySelector('[data-ok]').textContent = 'Fertig';
  const draw = () => { L.innerHTML = mine().map((k) => `<div class="row-inline"><b>${midiName(k)}</b><button class="mini" data-k="${k}" title="Entfernen">${ico('trash')}</button></div>`).join(''); }; draw();
  L.onclick = (e) => { const b = e.target.closest('[data-k]'); if (b) { delete M()[b.dataset.k]; saveSettings(); draw(); } };
  midiLearn = async (k) => { const was = M()[k]; M()[k] = r.id; settings.midiAuto = true; $('sMidiAuto').checked = true; saveSettings(); draw(); const o = was && was !== r.id && (await store.get('scores', was)); S.textContent = `${midiName(k)} öffnet jetzt dieses Stück.${o ? ` Vorher gehörte der Knopf zu „${o.name}“.` : ''}`; };
  const gone = new MutationObserver(() => { if (!d.isConnected) { midiLearn = null; gone.disconnect(); } }); gone.observe(document.body, { childList: true });
  const a = await connectMidi().catch(() => null), n = a ? [...a.inputs.values()].length : 0; S.textContent = n ? 'Wartet auf einen Knopf …' : 'Es ist kein MIDI-Gerät angeschlossen.';
}
// ----- whole folders, doubles, kept places -----
const fresher = (id, to) => { for (const x of docs.order) { const m = docs.meta[x]; if (m && m.ref && m.ref.kind === 'file' && m.ref.id === id && to) { m.ref = { kind: 'file', id: to.id, ...(docKind(to) !== 'score' ? { doc: 1 } : {}) }; m.name = to.name; } } const s = slot(); if (s && s.ref && s.ref.kind === 'file' && s.ref.id === id) docs.sing = to ? { ref: { kind: 'file', id: to.id, ...(docKind(to) !== 'score' ? { doc: 1 } : {}) }, name: to.name } : null; saveDocs(); renderDocTabs(); if (docView.open_ && docView.rec.id === id) { docView.dirtyView = docView.dirtyMeta = false; docView.close(true); singKey = ''; if (to) syncSing(); } };
const einlesen = setupEinlesen({
  store, dialog: libDialog, toast: (m, ms) => toast(m, ms), esc, ico, docKind, niceName: (n) => niceName(n), folders: () => libFolders, saveFolders: () => saveFolders(), folderPath: (id) => folderPath(id), folder: () => (libFolders.some((f) => f.id === libSel) ? libSel : ''),
  who: (r) => { const m = shown(r.meta); return m.composer || m.arranger || ''; }, redraw: () => { renderLibrary(); if ($('library').dataset.sec === 'sets') sets.draw(); }, swap: (r) => pieceSwap(r), ms: (l) => msImport(l), gone: (id, to) => fresher(id, to),
});
{ const b = document.createElement('button'); b.className = 'btn primary dv-leer'; b.innerHTML = `${ico('plus')} Noten hinzufügen`; b.onclick = async () => { const r = await store.get('scores', docView.rec.id); if (r) einlesen.fill(r); }; docView.root.appendChild(b); }
// ----- several devices side by side -----
const paar = setupPaar({
  receive: (h) => senden.receive(h),
  V: docView, store, dialog: libDialog, toast: (m, ms) => toast(m, ms), esc, ico, sets: () => (sets.running() ? sets.pos() : null), open: async (r) => { await singOpen(r); if (docView.setOver) docView.setOver(false); },
  // what the other device gets: the file itself, or the notes of a tab that is not saved
  share: async (id) => {
    const R = docView.rec, clean = (r) => { const { data, tab, S, sheet, placed, anchor, score, home, sing, shot, words, ...m } = r; if (m.view) { m.view = { ...m.view }; for (const k of ['audio', 'audioName', 'tracks']) delete m.view[k]; } return JSON.parse(JSON.stringify(m)); };
    if (String(id).startsWith('tab:')) { if (!R || R.id !== id || !R.score) return null; const data = new TextEncoder().encode((await import('./editor.js')).toMusicXML(R.score)).buffer; return { ...clean(R), id, rev: R.rv, name: R.name, file: R.name.replace(/[\\/:*?"<>|]/g, '') + '.musicxml', mime: '', settings: {}, data }; }
    const r = await store.get('scores', id); if (!r) return null; return { ...clean(r), rev: r.data.byteLength + ':' + (r.edited || 0), data: r.data };
  },
});
// ----- sending pieces to other devices, apps and people (senden.js) -----
const senden = setupSend({
  store, dialog: libDialog, toast: (m, ms) => toast(m, ms), esc, ico, folders: () => libFolders, setFolders: (l) => { libFolders = l; saveFolders(); }, download: (b, n) => download(b, n), pieces, kind: docKind, redraw: () => renderLibrary(), paar,
  booklet: async (...a) => (await import('./heft.js')).booklet(...a), openSheet: (r) => sheetRec(r), free: async (id) => { if (docView.open_ && docView.rec.id === id) { docView.flush(); docView.close(true); singKey = ''; } await dvSaved; }, lists: () => sets.lists(), setLists: (l) => { saveLists(l); sets.draw(); }, show: () => { if (activeTab !== 'sing') showTab('sing'); $('library').classList.remove('hidden'); libSection('mine'); },
});
/** the piece on the stand */
async function sendOpen() { docView.flush(); await dvSaved; const r = docView.rec && !docView.rec.home && await store.get('scores', docView.rec.id); if (r) senden.open([r]); else toast('Speichere das Stück zuerst in den Dateien, dann lässt es sich senden.', 3500); }
async function sendList(s) { const all = await store.list(), L = [...new Set(s.items.filter((x) => !x.brk).map((x) => x.id))].map((id) => all.find((r) => r.id === id)).filter(Boolean); senden.open(L, { name: s.name, list: s }); }
/** a folder with everything below it */
async function sendFolder(id) { const f = libFolders.find((x) => x.id === id), under = (q) => { for (let n = 0; q && n < 50; n++) { if (q === id) return true; q = (libFolders.find((x) => x.id === q) || {}).parent; } return false; }; if (f) senden.open((await store.list()).filter((r) => insOf(r).some(under)), { name: f.name, folder: id }); }
// ----- library -----
let importing = 0;
async function importFiles(files) {
  importing++;
  try { await importFilesNow(files); } finally { importing--; }
}
const niceName = (n) => (/IMSLP\d+-/i.test(n) && ofFileName(n).title) || n.replace(/\.[^.]+$/, '').replace(/_/g, ' ');
async function importFilesNow(files) {
  if (files.some(isMs)) { msImport(files); return; }
  // the PDF just loaded from IMSLP opens at once, with the title and composer from the search
  const im = imWaiting(), mine = im && files.length === 1 && /\.pdf$/i.test(files[0].name) && (im.nr ? new RegExp(`IMSLP0*${im.nr}\\D`, 'i').test(files[0].name) : /IMSLP\d/i.test(files[0].name)) ? im : null; if (mine) { imLetGo(); imslp.hide(); }
  for (const f of files.filter((q) => /\.zip$/i.test(q.name))) { const b = await f.arrayBuffer(); if (senden.isPack(b)) { files = files.filter((q) => q !== f); await senden.openPack(b); } } if (!files.length) return;
  const sf = files.filter((f) => /\.sf[23]$/i.test(f.name));
  if (sf.length) { importFonts(sf); files = files.filter((f) => !sf.includes(f)); if (!files.length) return; }
  let last = null;
  if (files.length) { readerGen++; $('library').classList.add('hidden'); await scoreBusy(true, files.length > 1 ? files.length + ' Dateien' : files[0].name); }
  let lastDoc = null, lastProject = false; const fresh = [];
  for (const f of files) {
    try {
      const buf = await f.arrayBuffer();
      // Cantoro project (export „Projekt“): opens losslessly in the editor, in its own tab
      if (/\.(cantoro\.json|cantoro|json)$/i.test(f.name)) {
        const sc = readProject(new TextDecoder().decode(buf));
        scoreBusy(false); showTab('edit'); openInTab(sc); openProps(false);
        toast(`Projekt „${sc.title || f.name}“ im Notensatz geöffnet`, 2200);
        lastProject = true;
        continue;
      }
      if (docKind({ file: f.name, mime: f.type }) !== 'score') {
        // PDF / photo of sheet music: kept as it is, opened in the viewer (with pen annotations)
        const rec = { id: 's' + Date.now() + Math.random().toString(36).slice(2, 7), name: niceName(f.name), file: f.name, mime: f.type || '', data: buf, added: Date.now(), opened: Date.now(), fav: false, settings: {}, ann: {}, folder: libFolders.some((x) => x.id === libSel) ? libSel : '' };
        if (mine && mine.title) { rec.name = mine.title + (mine.ed ? ` – ${mine.ed}` : ''); rec.meta = { own: mine.by ? { composer: mine.by } : {} }; }
        await store.put('scores', rec); fresh.push(rec);
        lastDoc = rec;
        continue;
      }
      const xml = await fileToMusicXML(buf, f.name);
      const rec = { id: 's' + Date.now() + Math.random().toString(36).slice(2, 7), name: niceName(f.name), file: f.name, data: buf, added: Date.now(), opened: Date.now(), fav: false, settings: {}, folder: libFolders.some((x) => x.id === libSel) ? libSel : '' };
      await store.put('scores', rec); fresh.push(rec);
      last = { rec, xml };
    } catch (e) {
      toast(`${f.name}: ${e.message}`, 5000);
    }
  }
  renderLibrary(); let to = null;
  if (fresh.length && settings.newAsk !== false && !mine) {
    scoreBusy(false); to = await (await import('./neustueck.js')).newPieces(pieceHooks(), fresh);
    if (to === 'gone') { renderLibrary(); return; }
    renderLibrary();
    if (to === 'keep') { $('library').classList.remove('hidden'); if (!inNotes(activeTab)) { showTab('sing'); singHome(); } toast(fresh.length === 1 ? `„${fresh[0].name}“ liegt jetzt in den Dateien.` : `${fresh.length} Stücke liegen jetzt in den Dateien.`, 2500); return; }
    if (to === 'scan' && lastDoc) { toScan(lastDoc); return; }
    if (to === 'edit' && last) { editFromXml(last.xml, last.rec.name); return; }
    if (to === 'score' && last) { showTab('score'); await openScore(last.xml, { id: last.rec.id, kind: 'file', name: last.rec.name, settings: {} }); return; }
  }
  if (lastDoc && !last) { scoreBusy(false); openDocView(lastDoc); return; }
  if (last) {
    if (activeTab === 'sing') { scoreBusy(false); await singOpen(last.rec); return; } showTab('score');
    await openScore(last.xml, { id: last.rec.id, kind: 'file', name: last.rec.name, settings: {} });
  } else if (files.length && !lastProject) { scoreBusy(false); if (!score.steps.length) $('library').classList.remove('hidden'); }
}
$('fileInput').onchange = (e) => { importFiles([...e.target.files]); e.target.value = ''; };

async function openStored(id, extra = {}) {
  heavy.held = null;
  const rec = await store.get('scores', id);
  if (!rec) return;
  if (docKind(rec) !== 'score' && activeTab === 'score') { const n = await mappe.notes(id); if (n) { await openStored(n.id, extra); return; } }
  if (docKind(rec) !== 'score' || (activeTab === 'sing' && !extra.tab)) { await singOpen(rec); return; }
  $('library').classList.add('hidden');
  await scoreBusy(true, rec.name);
  try {
    const xml = await fileToMusicXML(rec.data, rec.file);
    rec.opened = Date.now(); verlauf.add({ t: 'p', id }); await sets.adopt(rec, true); placeSet();
    store.put('scores', rec);
    await openScore(xml, { id, kind: 'file', name: rec.name, scan: rec.scan, settings: rec.settings || {}, ...extra });
  } catch (e) { scoreBusy(false); $('library').classList.remove('hidden'); toast('Fehler: ' + e.message, 5000); }
}

// collections: [{id, name, parent}] (nested; still called folders in the code). A piece may lie in several: rec.folder and rec.in, see js/sammlung.js
let libFolders = JSON.parse(localStorage.getItem('cantoro-folders') || '[]');
let libSel = localStorage.getItem('cantoro-libsel') || 'all';
const saveFolders = () => { localStorage.setItem('cantoro-folders', JSON.stringify(libFolders)); window.dispatchEvent(new CustomEvent('cantoro-data', { detail: { store: 'folders' } })); };
const folderPath = (id) => { const f = libFolders.find((x) => x.id === id); return f ? (f.parent ? folderPath(f.parent) + ' / ' : '') + f.name : ''; };
const colNames = (r, sep = ', ') => insOf(r).map((id) => folderPath(id)).filter(Boolean).join(sep);
/** names of collections from other places (MobileSheets, older versions, other devices) become collections like all others */
async function colsIn(recs) {
  const n = libFolders.length, t = takeCols(recs.filter((r) => 'col' in r), libFolders); if (!t.recs.length) return; if (libFolders.length !== n) saveFolders();
  for (const r of t.recs) await store.put('scores', r);
}
function isUnder(id, top) { for (let f = libFolders.find((x) => x.id === id); f; f = libFolders.find((x) => x.id === f.parent)) if (f.id === top) return true; return false; }
$('libSort').value = localStorage.getItem('cantoro-libsort') || 'recent'; if (!$('libSort').value) $('libSort').value = 'recent';
// every kind of order has its usual direction; the arrow turns it round. What is not known of a piece comes last both ways
const SORT_DOWN = /^(recent|new|stars)$/, sortDown = () => (localStorage.getItem('cantoro-libdir') === 'rev') !== SORT_DOWN.test($('libSort').value);
const dirSync = () => { const d = sortDown(), b = $('libDir'); b.firstElementChild.firstElementChild.setAttribute('href', d ? '#i-down' : '#i-up'); b.title = d ? 'Absteigend sortiert. Antippen: aufsteigend' : 'Aufsteigend sortiert. Antippen: absteigend'; b.setAttribute('aria-label', b.title); };
$('libSort').onchange = () => { localStorage.setItem('cantoro-libsort', $('libSort').value); localStorage.removeItem('cantoro-libdir'); dirSync(); renderLibrary(); };
$('libDir').onclick = () => { if (localStorage.getItem('cantoro-libdir') === 'rev') localStorage.removeItem('cantoro-libdir'); else localStorage.setItem('cantoro-libdir', 'rev'); dirSync(); renderLibrary(); };
dirSync();
function libDialog(title, html, onOk) {
  const d = document.createElement('div');
  d.className = 'modal lib-dlg';
  d.innerHTML = `<div class="modal-card"><h3>${title}</h3>${html}<div class="row-inline end"><button class="btn" data-x>Abbrechen</button><button class="btn primary" data-ok>OK</button></div></div>`;
  document.body.appendChild(d);
  const close = () => d.remove();
  d.querySelector('[data-x]').onclick = close;
  d.onclick = (e) => { if (e.target === d) close(); };
  d.querySelector('[data-ok]').onclick = async () => { if ((await onOk(d)) !== false) close(); };
  const inp = d.querySelector('input'); if (inp) setTimeout(() => inp.focus(), 50);
  return d;
}
const folderOptions = (sel, skip) => '<option value="">Ohne Sammlung</option>' + libFolders.filter((f) => !skip || !isUnder(f.id, skip)).map((f) => ({ f, p: folderPath(f.id) })).sort((a, b) => a.p.localeCompare(b.p, 'de')).map(({ f, p }) => `<option value="${f.id}" ${f.id === sel ? 'selected' : ''}>${esc(p)}</option>`).join('');
const WHERE = { composer: 'Komponisten', genre: 'Art', key: 'Tonart', cast: 'Besetzung', tags: 'Stichwörtern', marks: 'Lesezeichen', arranger: 'Bearbeitern', lang: 'Sprache', year: 'Jahr', stars: 'Bewertung', lvl: 'Schwierigkeit' };
function renderFolders(recs) {
  const nFav = recs.filter((r) => r.fav).length;
  $('library').classList.toggle('lib-none', !recs.length);
  if (libSel !== 'all' && libSel !== 'fav' && !libFolders.some((f) => f.id === libSel)) libSel = 'all';
  // one question per control: how the pieces are grouped (here), in what order (libSort), tiles or lines (libHow)
  const tree = libHow === 'tree', reg = library.reg(), fav = !tree && reg === 'all' && libSel === 'fav';
  $('libFolders').innerHTML = `<h3>Sammlungen</h3><button class="${tree && !treeCur() ? 'on' : ''}" data-f="top" data-to="">${ico('layers')}<span>Alle Sammlungen</span></button>${nFav || fav ? `<button class="${fav ? 'on' : ''}" data-f="fav"><i class="st">★</i><span>Favoriten</span> <small>${nFav}</small></button>` : ''}${libTree.side(recs, tree ? treeCur() : '')}<button data-f="new" class="more">${ico('plus')}<span>Neue Sammlung …</span></button>`;
  const [t] = library.cur(), w = $('libWhere'); w.firstElementChild.textContent = tree ? 'Nach Sammlungen' : reg !== 'all' ? `Nach ${WHERE[reg] || t}` : fav ? 'Favoriten' : 'Alle in einer Liste';
  w.onclick = () => popMenu(w, [['folder', 'Nach Sammlungen', '', () => pickFolder('top'), tree], ['list', 'Alle in einer Liste', '', () => library.go('all'), !tree && reg === 'all' && !fav], ...(nFav || fav ? [['spark', 'Favoriten', String(nFav), () => pickFolder('fav'), fav]] : []), '-',
    ...library.regs().slice(1).map(([k, nm, i]) => [i, `Nach ${WHERE[k] || nm}`, '', () => library.go(k), !tree && reg === k]), ['gear', 'Weitere …', '', () => library.go('+')], '-', ['pen', 'Anzeige der Namen …', '', () => nameDialog()], ...(recs.length > 1 ? [['copy', 'Doppelte suchen …', '', () => einlesen.doubles()], ['layers', 'Gleiche Titel zusammenlegen …', '', () => mappe.same()]] : [])]);
}
function newFolder() {
  if (libHow === 'tree') { libTree.add(treeCur() || null); return; }
  const inside = libFolders.some((f) => f.id === libSel) ? libSel : '';
  libDialog('Neue Sammlung', `<label class="srow">Name <input id="fdName" maxlength="80" placeholder="z. B. Weihnachten"></label><label class="srow">Liegt in <select id="fdParent">${folderOptions(inside)}</select></label>`, (d) => {
    const name = d.querySelector('#fdName').value.trim();
    if (!name) return false;
    const f = { id: 'f' + Date.now().toString(36), name, parent: d.querySelector('#fdParent').value || null };
    libFolders.push(f); saveFolders(); libSel = f.id; localStorage.setItem('cantoro-libsel', libSel); renderLibrary();
  });
}
$('libFolders').onclick = (e) => { const c = e.target.closest('[data-flip]'), b = e.target.closest('[data-f]'); if (c) libTree.flip(c.dataset.flip); else if (b) pickFolder(b.dataset.f); };
// the folder that the folder view shows ('' = the top); new pieces go there, too
const treeCur = () => (libFolders.some((f) => f.id === libSel) ? libSel : '');
function treeGo(id) { libSel = id || 'all'; localStorage.setItem('cantoro-libsel', libSel); $('libSearch').value = ''; renderLibrary(); $('library').scrollTop = 0; }
function pickFolder(id) {
  if (id === 'new') { newFolder(); return; }
  if (id !== 'fav') { if (library.reg() !== 'all') library.go('all', 1); libHow = 'tree'; localStorage.setItem('cantoro-libhow', libHow); syncHow(); treeGo(id === 'top' ? '' : id); return; }
  if (libHow === 'tree') { libHow = flatHow(); localStorage.setItem('cantoro-libhow', libHow); syncHow(); }
  libSel = id; localStorage.setItem('cantoro-libsel', libSel); if (library.reg() !== 'all') library.go('all', 1); else renderLibrary();
}
// what the dialog for a piece (js/neustueck.js) needs from the app
const pieceHooks = () => ({ store, dialog: libDialog, esc, ico, toast: (m, ms) => toast(m, ms), pop: (b, l) => popMenu(b, l), colls: () => libFolders.map((f) => [f.id, folderPath(f.id)]).sort((a, b) => a[1].localeCompare(b[1], 'de')), addFolder: (n) => { const q = { id: 'f' + Date.now().toString(36), name: n, parent: null }; libFolders.push(q); saveFolders(); return q.id; },
  metaRead: (r) => metaRead(r), shown, docKind, sing: activeTab === 'sing', pieces, autoTrim: () => settings.autoTrim !== false, drop: async (l) => { for (const r of l) await store.del('scores', r.id); renderLibrary(); },
  doc: { load: (r) => docView.fetch(r), paint: (...a) => docView.paint(...a), keep: (r, q) => docView.keep(r, q), letGo: (q) => docView.letGo(q) }, midi: { send: (l) => midiSend(l), learn: (cb) => { if (cb) connectMidi().catch(() => 0); midiLearn = cb; }, openBy: (r) => midiOpenDialog(r) },
  keepAsking: (on) => { if ((settings.newAsk !== false) !== on) { settings.newAsk = on; saveSettings(); $('sNewAsk').checked = on; if (!on) toast('Neue Stücke werden ohne Nachfrage abgelegt. Ändern unter Einstellungen → Daten.', 3500); } } });
const toScan = (r) => { navTo('scan'); omr.src = r.id; omrFiles([new File([r.data], r.file, { type: r.mime || (docKind(r) === 'pdf' ? 'application/pdf' : 'image/jpeg') })]); };
async function pieceDialog(r, tab) {
  r = (await store.full(r)) || r; if (stale(r)) await metaRead(r); if (docView.open_ && docView.rec.id === r.id) { docView.flush(); await dvSaved; r = (await store.get('scores', r.id)) || r; }
  const to = await (await import('./neustueck.js')).newPieces(pieceHooks(), [r], { edit: true, tab }); if (!to) return;
  if (currentPiece && currentPiece.id === r.id) currentPiece.name = r.name; renderLibrary(); if (docView.open_ && docView.rec.id === r.id) { singKey = ''; docView.dirtyView = docView.dirtyMeta = false; if (to !== 'scan') await singOpen(r); }
  if (to === 'scan') toScan((await store.full(r)) || r);
}
async function pieceDrop(r) { const L = await withAll([r]); if (confirm(L.length > 1 ? `Die Mappe „${r.name}“ mit allen ${L.length} Dateien löschen? Einzelne Dateien löschst du unter „Mappe“.` : `„${r.name}“ aus den Dateien löschen?`)) { for (const x of L) await store.del('scores', x.id); renderLibrary(); } }
// all pieces at once or a tree with folders in folders
// 'tree' = folder by folder (the usual way), else all pieces in one list or by a register; tiles or lines are kept apart (flatHow)
if (!localStorage.getItem('cantoro-lib2')) { localStorage.setItem('cantoro-lib2', '1'); const o = localStorage.getItem('cantoro-libhow'); if (o && o !== 'tree') localStorage.setItem('cantoro-libflat', o); localStorage.setItem('cantoro-libhow', 'tree'); }
// up to v180 the collections were a tab of their own: whoever left it open starts with the folders again
if (!localStorage.getItem('cantoro-lib3')) { localStorage.setItem('cantoro-lib3', '1'); try { const o = JSON.parse(localStorage.getItem('cantoro-reg') || '{}'); if (o.cur === 'col') { o.cur = 'all'; localStorage.setItem('cantoro-reg', JSON.stringify(o)); localStorage.setItem('cantoro-libhow', 'tree'); } } catch (e) { /* nothing kept */ } }
let libHow = localStorage.getItem('cantoro-libhow') || 'tree';
// the files of one piece that lie together (js/mappe.js); mpNow = as the list was drawn last
let mpNow = mappen([]);
const badgeOf = (r) => { const k = docKind(r), ext = (r.file.split('.').pop() || '').toUpperCase(); return r.leer ? `<span class="ic leer">${ico('plus')}</span>` : k === 'pdf' ? '<span class="ic pdf">PDF</span>' : k === 'img' ? `<span class="ic img">${ico('image')}</span>` : k === 'text' ? '<span class="ic">TXT</span>' : `<span class="ic ${ext === 'CAPX' ? 'cap' : 'xml'}">${ext === 'CAPX' ? 'CAP' : 'XML'}</span>`; };
const mappe = setupMappe({
  store, dialog: libDialog, toast: (m, ms) => toast(m, ms), esc, ico, kind: docKind, badge: badgeOf, pop: (b, l) => popMenu(b, l), redraw: () => renderLibrary(), choose: (id, ok, o) => pieces.choose(id, ok, o), open: (r) => singOpen(r), reco: (r) => recoFile(r),
  use: async (r, t) => { if (activeTab !== 'score') showTab('score'); await openStored(r.id); if (t === 'edit') notesView('edit'); }, save: async (r) => { const x = await store.full(r); if (x) download(new Blob([x.data]), x.file, 'application/octet-stream'); },
  rec: async (f, front) => { const data = await f.arrayBuffer(), r = { id: 's' + Date.now() + Math.random().toString(36).slice(2, 7), name: front.name, file: f.name, mime: f.type || '', data, added: Date.now(), opened: Date.now(), fav: false, settings: {}, ann: {}, folder: front.folder || '' }; if (docKind(r) === 'score') await fileToMusicXML(data, f.name); await metaRead(r); return r; },
});
/** with everything that lies in the same folder of a piece */
const withAll = async (L) => { const M = mappen(await store.list()); return [...new Map(L.flatMap((r) => (M.of(r.id)[0] || {}).id === r.id ? M.of(r.id) : [r]).map((r) => [r.id, r])).values()]; };
const sendOut = async (L, o = {}) => { const A = await withAll(L); senden.open(A, L.length === 1 && A.length > 1 && !o.name ? { ...o, name: L[0].name } : o); };
const inAz = (l, id) => l.filter((r) => libTree.inside(r, id)).sort((a, b) => a.name.localeCompare(b.name, 'de', { numeric: true }));
const libTree = setupTree({
  box: $('libList'), ico, esc, toast, folders: () => libFolders, setFolders: (l) => { libFolders = l; }, save: saveFolders, dialog: libDialog, options: folderOptions, pop: popAt,
  row: (r) => libRow(r), put: (r) => store.put('scores', r), all: async () => mappen(await store.list()).list, redraw: () => renderLibrary(), send: (id) => sendFolder(id), cur: () => treeCur(), go: treeGo,
  play: async (f) => sets.startItems(f.name, inAz(mappen(await store.list()).list, f.id)), toSet: async (f) => sets.newFrom(inAz(mappen(await store.list()).list, f.id), f.name),
});
const flatHow = () => localStorage.getItem('cantoro-libflat') || 'list'; // tiles or compact rows; the tree keeps the look of the last one
const syncHow = () => { if (libHow !== 'tree') localStorage.setItem('cantoro-libflat', libHow); $('library').classList.toggle('compact', flatHow() === 'rows'); $('library').classList.toggle('tree', libHow === 'tree'); document.querySelectorAll('#libHow [data-how]').forEach((b) => { b.classList.toggle('on', b.dataset.how === flatHow()); b.setAttribute('aria-checked', b.dataset.how === flatHow()); }); };
$('libHow').onclick = (e) => { const b = e.target.closest('[data-how]'); if (!b) return; localStorage.setItem('cantoro-libflat', b.dataset.how); if (libHow !== 'tree') { libHow = b.dataset.how; localStorage.setItem('cantoro-libhow', libHow); } syncHow(); renderLibrary(); };
syncHow();
// registers, filters, many pieces at once
const library = setupRegister({
  folder: () => libSel !== 'all', plain: (k) => { if (libHow === 'tree') { libHow = flatHow(); localStorage.setItem('cantoro-libhow', libHow); syncHow(); } if (k === 'all') { libSel = 'all'; localStorage.setItem('cantoro-libsel', libSel); } },
  box: $('libList'), bar: $('libSel'), az: $('libAz'), fbtn: $('libFilterBtn'), chips: $('libChips'), esc, ico, pop: (b, l) => popMenu(b, l), dialog: libDialog, toast: (m, ms) => toast(m, ms), store, shown, sets, docKind, stale, metaRead,
  choose: (l) => libTree.choose(l), cols: (r) => { const o = new Set(); for (const id of insOf(r)) for (let f = libFolders.find((x) => x.id === id); f; f = libFolders.find((x) => x.id === f.parent)) o.add(folderPath(f.id)); return [...o]; }, redraw: () => renderLibrary(), send: (l) => sendOut(l), with: withAll, mappe: (l) => mappe.together(l), top: () => { $('library').scrollTop = 0; }, join: (l) => pieces.join(l), download, zip: async (f) => (await import('./export.js')).zip(f), open: (r) => openStored(r.id), openAt: (r, m) => singOpen(r, m), book: (l, n) => bookDialog(l, n),
});
$('libPick').onclick = () => (library.selecting() ? library.stop() : library.start());
/** another file for the same piece: what is drawn, noted and set up stays */
function pieceSwap(r) {
  const i = document.createElement('input'); i.type = 'file'; i.accept = $('fileInput').accept; i.onchange = async () => {
    const f = i.files[0]; if (!f) return; const doc = (x) => docKind(x) !== 'score', n = { file: f.name, mime: f.type }; if (!r.leer && doc(n) !== doc(r)) { toast('Bitte eine Datei der gleichen Art nehmen: Noten für Noten, PDF oder Bild für PDF oder Bild.', 4500); return; }
    try { const data = await f.arrayBuffer(); if (!doc(n)) await fileToMusicXML(data, f.name); const now = await store.get('scores', r.id); Object.assign(now, { data, file: f.name, mime: f.type || (now.leer ? '' : now.mime) || '', edited: Date.now() }); const free = now.leer; delete now.leer; if (docView.open_ && docView.rec.id === r.id) { docView.close(true); singKey = ''; } if (free) { now.ann = {}; delete now.view; now.meta = now.meta && now.meta.own ? { own: now.meta.own } : undefined; } await store.put('scores', now); if (free) fresher(now.id, now); renderLibrary(); toast(free ? 'Die Noten sind da.' : 'Datei ausgetauscht. Eingezeichnetes und Angaben sind geblieben.', 2600); } catch (e) { toast(`${f.name}: ${e.message}`, 4500); }
  }; i.click();
}
async function pieceTwin(r) { r = await store.full(r); if (!r) return; const n = { ...r, id: 's' + Date.now() + Math.random().toString(36).slice(2, 7), name: r.name + ' (Kopie)', added: Date.now(), opened: Date.now() }; for (const k of ['mp', 'teil', 'tn', 'nm']) delete n[k]; await store.put('scores', n); renderLibrary(); }
/** empty staves to write on */
function paperDialog() {
  import('./paper.js').then(({ PAPERS, paperPdf }) => libDialog('Notenpapier', `<label class="srow">Titel <input data-n maxlength="100" placeholder="z. B. Skizzen"></label><label class="srow">Linien <select data-k>${PAPERS.map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></label><label class="srow">Seiten <input data-p type="number" min="1" max="50" value="2"></label><label class="srow">Format <select data-w><option value="">Hochformat</option><option value="1">Querformat</option></select></label><p class="muted small">Zum Beschreiben mit dem Stift. Auch als Platzhalter, bis die richtige Datei da ist (⋯ am Stück, „Datei austauschen“).</p>`, async (d) => {
    const v = (k) => d.querySelector(`[data-${k}]`).value, name = v('n').trim() || 'Notenpapier', data = paperPdf({ kind: v('k'), pages: Math.max(1, Math.min(50, +v('p') || 1)), wide: !!v('w'), title: v('n').trim() }).buffer;
    const r = { id: 's' + Date.now(), name, file: name.replace(/[\\/:*?"<>|]/g, '') + '.pdf', mime: 'application/pdf', data, added: Date.now(), opened: Date.now(), fav: false, settings: {}, ann: {}, folder: libFolders.some((f) => f.id === libSel) ? libSel : '' }; await store.put('scores', r); await singOpen(r);
  }).querySelector('[data-ok]').textContent = 'Anlegen');
}
/** a set list or chosen files as one PDF with contents */
async function bookDialog(items, name) {
  const all = new Map((await store.list()).map((r) => [r.id, r])), L = items.map((x) => ({ ...x, rec: all.get(x.id) })).filter((x) => x.rec && !x.rec.leer).map((x) => { const m = shown(x.rec.meta); return { ...x, name: x.mk || x.rec.name, who: x.mk ? '' : m.composer || m.arranger || '' }; }), skip = items.length - L.length;
  if (!L.length) { toast('Hier sind noch keine Noten.'); return; } let run = false, off = false;
  const d = libDialog('Notenheft (PDF)', `<p class="muted small">${L.length} ${L.length === 1 ? 'Stück' : 'Stücke'} hintereinander in einem PDF.${skip ? ` ${skip} ohne Noten ${skip === 1 ? 'fehlt' : 'fehlen'}.` : ''}</p><label class="srow">Titel <input data-n maxlength="100" value="${esc(name)}"></label><label class="sw"><input type="checkbox" data-c checked> <span>Mit Inhaltsverzeichnis</span></label><label class="sw"><input type="checkbox" data-p checked> <span>Seitenzahlen unten</span></label><label class="sw"><input type="checkbox" data-a checked> <span>Mit Eingezeichnetem</span></label><p class="muted small" data-t aria-live="polite"></p><div class="row-inline wrap"><button class="btn" data-go="dev">${ico('download')} Auf das Gerät</button><button class="btn primary" data-go="lib">${ico('folder')} In die Dateien</button></div>`, () => {});
  d.querySelector('[data-ok]').remove(); d.querySelector('[data-x]').onclick = () => { off = true; d.remove(); }; const is = (k) => d.querySelector(`[data-${k}]`).checked, say = (t) => { d.querySelector('[data-t]').textContent = t; };
  d.onclick = async (e) => {
    if (e.target === d && !run) { d.remove(); return; } const b = e.target.closest('[data-go]'); if (!b || run) return; run = true; d.querySelectorAll('[data-go]').forEach((x) => { x.disabled = true; }); const title = d.querySelector('[data-n]').value.trim() || name;
    try {
      const { booklet } = await import('./heft.js'), r = await booklet(L, { title, list: is('c'), numbers: is('p'), ann: is('a'), tell: say, stop: () => off || !d.isConnected, open: sheetRec }); if (!r) return; say('PDF wird zusammengesetzt …');
      const { imagesPdf } = await import('./export.js'), pdf = imagesPdf(r.imgs, { title }), file = title.replace(/[\\/:*?"<>|]/g, '') + '.pdf';
      if (b.dataset.go === 'dev') { download(pdf, file); toast('PDF gespeichert.', 1600); } else { const n = { id: 'x' + Date.now(), name: title, file, mime: 'application/pdf', data: await pdf.arrayBuffer(), added: Date.now(), opened: Date.now(), fav: false, settings: {}, view: { marks: r.marks }, folder: '' }; await metaRead(n); await store.put('scores', n); renderLibrary(); toast(`„${title}“ liegt jetzt in den Dateien, jedes Stück als Lesezeichen.`, 3000); } d.remove();
    } catch (x) { say(x.message); run = false; d.querySelectorAll('[data-go]').forEach((q) => { q.disabled = false; }); }
  };
}
/** a record of the files as the viewer wants it, always as sheets of paper */
async function sheetRec(rec) {
  rec = await store.full(rec); if (!rec) throw new Error('Ein Stück gibt es nicht mehr.');
  const k = docKind(rec), R = { ...rec, dvPage: 0 }, o = { ...(k === 'score' ? sheetOpts(rec, (rec.view || {}).sheet) : (rec.view || {}).sheet), size: 1, screen: null }; if (k === 'text') { R.words = true; R.sheet = async () => (await songPages(new TextDecoder().decode(rec.data), o)).src; return R; } if (k !== 'score') return R;
  const sc = fromMusicXML(await fileToMusicXML(rec.data, rec.file)); if (!sc.title || sc.title === 'Importiert') sc.title = rec.name; if (rec.scan) sc.omr = true; R.sheet = async () => { R.S = await singSheet(sc, o); return R.S.src; }; R.placed = (V) => singUntie(V, R.S); return R;
}
/** programs and controllers for a MIDI instrument, sent when a piece opens */
async function midiSend(l) {
  if (!midiSupported()) return 0; const a = await connectMidi(); if (!a) return 0; let n = 0;
  for (const o of a.outputs.values()) { n++; for (const q of l) { const c = Math.max(0, Math.min(15, (q.ch || 1) - 1)), k = (v) => Math.max(0, Math.min(127, v | 0)); if (q.t === 'pc') { if (q.msb != null) o.send([0xb0 | c, 0, k(q.msb)]); if (q.lsb != null) o.send([0xb0 | c, 32, k(q.lsb)]); o.send([0xc0 | c, k(q.v - 1)]); } else o.send([0xb0 | c, k(q.no), k(q.v)]); } }
  return n;
}
/** the first line of an entry, as chosen under "Anzeige der Namen" */
function rowName(r, fmt = settings.listName) {
  if (!fmt) return r.name; const m = shown(r.meta), f = (r.meta && r.meta.f) || {}, who = m.composer || '';
  return listName(fmt, { titel: r.name, komponist: who, nachname: who.replace(/\s*\(.*\)$/, '').split(' ').pop(), satz: m.arranger, opus: m.opus, tonart: f.key, takt: f.time, besetzung: f.cast, gattung: m.genre, jahr: m.year, dauer: f.sec ? lenText(f.sec) : '', ordner: r.folder ? folderPath(r.folder) : '', sammlung: colNames(r) });
}
async function nameDialog() {
  const all = await store.list(), ex = all.filter((r) => shown(r.meta).composer).concat(all).slice(0, 3), own = !NAME_READY.some((x) => x[0] === (settings.listName || ''));
  const d = libDialog('Anzeige der Namen', `<label class="srow">So steht ein Stück in der Liste <select>${NAME_READY.map(([v, t]) => `<option value="${esc(v)}"${v === (settings.listName || '') ? ' selected' : ''}>${esc(t)}</option>`).join('')}<option value="+"${own ? ' selected' : ''}>Eigene Reihenfolge …</option></select></label><div class="nm-own${own ? '' : ' hidden'}"><input maxlength="200" aria-label="Eigene Reihenfolge" value="${esc(settings.listName || '{titel}')}"><div class="nm-p">${NAME_PARTS.map(([k, t]) => `<button class="mini" data-p="${k}">${t}</button>`).join('')}</div></div><div class="nm-ex"></div><p class="muted small">Was bei einem Stück fehlt, wird weggelassen.</p>`, () => { settings.listName = val(); saveSettings(); renderLibrary(); });
  const s = d.querySelector('select'), i = d.querySelector('input'), val = () => (s.value === '+' ? i.value.trim() : s.value), show = () => { d.querySelector('.nm-own').classList.toggle('hidden', s.value !== '+'); d.querySelector('.nm-ex').innerHTML = ex.map((r) => `<div>${esc(rowName(r, val()))}</div>`).join(''); };
  s.onchange = () => { if (s.value !== '+' && s.value) i.value = s.value; show(); }; i.oninput = show; d.querySelector('.nm-p').onclick = (e) => { const b = e.target.closest('[data-p]'); if (!b) return; const at = i.selectionStart ?? i.value.length, t = `{${b.dataset.p}}`; i.value = i.value.slice(0, at) + t + i.value.slice(i.selectionEnd ?? at); i.focus(); i.selectionStart = i.selectionEnd = at + t.length; show(); }; show();
}
const whoKey = (r) => { const m = shown(r.meta), w = (m.composer || m.arranger || '').split(' '); return w[0] ? w[w.length - 1] + ' ' + w.join(' ') : '\uffff'; }; // by surname, unknown ones last
// what a piece is sorted by; '' = not known
function sortKey(r, k) {
  const m = shown(r.meta), f = (r.meta && r.meta.f) || {};
  if (k === 'who') { const w = whoKey(r); return w === '\uffff' ? '' : w; }
  if (k === 'key') { const i = 'C G D A E H Fis Cis F B Es As Des Ges Ces'.split(' ').indexOf((f.key || '').replace(/-.*/, '').replace(/^./, (c) => c.toUpperCase())); return f.key ? (i < 0 ? 20 : i) * 2 + (/Moll/.test(f.key) ? 1 : 0) : ''; }
  return { az: r.name, new: r.added || 0, folder: r.folder ? folderPath(r.folder) : '', genre: m.genre || '', sec: f.sec || '', year: +(/\d{4}/.exec(m.year || '') || [''])[0] || '', lvl: r.lvl || '', stars: r.stars || '', kind: r.leer ? '' : docKind(r) + (r.file || '').split('.').pop().toLowerCase() }[k] ?? (r.opened || 0);
}
async function renderLibrary() {
  let recs = [];
  try { recs = await store.list(); } catch (e) { /* private mode */ }
  if (recs.some((r) => 'col' in r) && !cloudState().busy) try { await colsIn(recs); } catch (e) { console.warn('Sammlungen', e); }
  mpNow = mappen(recs); const full = recs, MP = mpNow; recs = MP.list;
  for (const r of recs) for (const x of MP.of(r.id).slice(1)) if (setIns(x, insOf(r))) store.put('scores', x); // the files of one piece lie where the front one lies
  const every = recs, stand = singName(), go = verlauf.last(full) || (stand ? { name: stand } : null); $('libGo').classList.toggle('hidden', !go); if (go) { $('libGo').lastElementChild.innerHTML = `Weiter: <b>${esc(go.name)}</b>${go.t === 's' ? ` <small>${go.n}/${go.of} · ${esc(go.song)}</small>` : ''}`; $('libGo').firstElementChild.firstElementChild.setAttribute('href', go.t === 's' ? '#i-rows' : '#i-play'); } if ($('library').dataset.sec === 'hist') { verlauf.draw(full); uePlan.strip($('histBox')); }
  { const open = easy() && activeTab !== 'sing' ? docs.order.filter((id) => unsaved(docs.meta[id] || {}) && (id !== docs.active || isRef(id) || !docBlank())) : []; $('libOpen').classList.toggle('hidden', !open.length); $('libOpen').innerHTML = open.map((id) => `<button data-id="${id}">${ico('pen')}<span><b>${esc(docTitle(id))}</b><small>Noch nicht in den Dateien gespeichert</small></span></button>`).join(''); }
  libTabsSync(); renderFolders(recs); if (full.some(stale)) setTimeout(metaFill, 300);
  const q = $('libSearch').value.trim().toLowerCase(), words = q.split(/\s+/).filter(Boolean);
  recs = recs.filter((r) => { if (!q) return true; const t = [colNames(r), library.words(r), ...MP.of(r.id).flatMap((x) => [x.name, metaText(x.meta)])].join(' ').toLowerCase(); return words.every((w) => t.includes(w)); });
  $('libSrt').classList.toggle('hidden', recs.length < 2 && !q);
  const tree = libHow === 'tree'; recs = library.filter(recs, every, tree); $('libPick').classList.toggle('hidden', every.length < 2); $('libFilterBtn').classList.toggle('hidden', every.length < 2);
  if (tree || library.reg() !== 'all') { /* every folder is shown */ } else if (libSel === 'fav') recs = recs.filter((r) => r.fav);
  else if (libSel !== 'all') recs = recs.filter((r) => insOf(r).some((id) => isUnder(id, libSel)));
  const sort = $('libSort').value;
  const down = sortDown(), az = (a, b) => a.name.localeCompare(b.name, 'de', { numeric: true }), M = new Map(recs.map((r) => [r, sortKey(r, sort)]));
  const by = (a, b) => { const x = M.get(a), y = M.get(b); if (x === '' || y === '') return x === y ? az(a, b) : x === '' ? 1 : -1; return (sort === 'recent' && b.fav - a.fav) || (typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'de', { numeric: true })) * (down ? -1 : 1) || az(a, b); }; recs.sort(by);
  const box = $('libList'); box.classList.toggle('ft', tree && !$('library').classList.contains('lib-none'));
  if (!recs.length && $('library').classList.contains('lib-none')) {
    const c = (id, ic, t, d) => `<button data-start="${id}"${/^(open|cam|demos|imslp)$/.test(id) ? '' : ' class="pro"'}>${ico(ic)}<b>${t}</b><small>${d}</small></button>`;
    box.innerHTML = `<div class="lib-start">${c('cam', 'camera', 'Kamera', 'Notenblätter fotografieren')}${c('open', 'folder', 'Datei öffnen', 'PDF, Bild, MuseScore, MusicXML, capella, MIDI')}${c('scan', 'omr', 'Noten erkennen', 'Aus Foto oder PDF wird ein spielbares Stück')}${c('new', 'pen', 'Selbst schreiben', 'Neues Stück im Notensatz')}${c('demos', 'piano', 'Übungsstück spielen', 'Lieder und Chorsätze zum Ausprobieren')}${c('dir', 'folder', 'Ganzen Ordner einlesen', 'Viele Noten auf einmal, mit Unterordnern')}${c('get', 'plug', 'Von einem Gerät empfangen', 'Noten aus Cantoro auf einem anderen Gerät')}${c('ms', 'upload', 'Umzug von MobileSheets', 'Sicherung mit Noten und Setlisten')}${c('imslp', 'search', 'Freie Noten suchen', 'In der Sammlung IMSLP')}</div>`;
    return;
  }
  if (tree) { libTree.draw(recs, q); library.after(recs, q, null); library.ticks(); return; }
  if (library.draw(recs, q, by, libRow)) { library.ticks(); return; }
  if (!recs.length) { box.innerHTML = `<p class="muted small">${$('libChips').firstChild ? 'Kein Stück passt zu diesem Filter.' : q ? 'Nichts gefunden.' : libSel === 'all' ? 'Noch keine eigenen Stücke – öffne eine Datei.' : 'In dieser Ansicht sind noch keine Stücke. Über ⋯ an einem Stück kannst du es in Sammlungen legen.'}</p>`; library.after([], q, null); library.ticks(); return; }
  box.innerHTML = '';
  for (const r of recs) box.appendChild(libRow(r));
  library.after(recs, q, sort === 'az' ? (r) => r.name : sort === 'who' ? (r) => whoKey(r).replace('\uffff', '#') : null); library.ticks();
}
const metaLine = (r, all) => { const m = shown(r.meta), f = r.meta && r.meta.f; return all ? [m.composer, m.arranger && 'Satz: ' + m.arranger, m.opus, m.year, m.genre, ...factLine(f)].filter(Boolean) : [m.composer || (m.arranger && 'Satz: ' + m.arranger), m.opus, f && f.key, f && f.cast, r.stars && '★'.repeat(r.stars)].filter(Boolean); };
// what the files say about themselves is read little by little while the list is open, and kept with the entry
let metaRun = false;
async function metaFill() {
  if (metaRun) return; metaRun = true; let n = 0;
  try {
    const ids = (await store.list()).filter(stale).map((r) => r.id);
    for (const id of ids) {
      while (score.playing || importing || $('library').classList.contains('hidden')) { if (!importing && !score.playing) return; await new Promise((ok) => setTimeout(ok, 800)); }
      while (performance.now() - lastTouch < 2500 || document.hidden) await new Promise((ok) => setTimeout(ok, 700)); // never while somebody taps or scrolls
      const r = await store.get('scores', id); if (!r || !stale(r)) continue; const t0 = performance.now(); await metaRead(r); await new Promise((ok) => setTimeout(ok, 60 + Math.min(1500, performance.now() - t0))); const now = await store.get('scores', id); if (!now) continue; now.meta = r.meta; await store.put('scores', now); n++;
      const el = [...document.querySelectorAll('#libList .item')].find((x) => x.dataset.rec === id); if (el) el.replaceWith(Object.assign(libRow(now), { className: el.className }));
    }
  } catch (e) { console.warn('Angaben:', e); } finally { metaRun = false; }
}
async function metaRead(r, xml) {
  if (r.data && r.data.light && docKind(r) === 'score' && !xml) { const x = await store.full(r); if (x) { await metaRead(x); r.meta = x.meta; return r.meta; } }
  let m = {}; try { if (docKind(r) === 'score') m = metaXml(xml || (await fileToMusicXML(r.data, r.file)), r.file); else { m = ofFileName(r.file); delete m.title; } } catch (e) { m = {}; }
  r.meta = fresh(r, m); return r.meta;
}
const mpSay = (L) => { const n = L.filter((x) => x.teil).length; return n ? `Stapel aus ${n} Teilen` : `${L.length} Dateien in der Mappe`; };
function libRow(r) {
    const el = document.createElement('div'), lp = lastPiece();
    el.className = 'item'; el.dataset.rec = r.id; el.dataset.in = insOf(r).filter((id) => libFolders.some((f) => f.id === id)).join(' ');
    const ext = (r.file.split('.').pop() || '').toUpperCase();
    const tr = libHow === 'tree' && !$('libSearch').value.trim(), at0 = tr ? treeCur() : '', fp = insOf(r).filter((id) => id !== at0).map(folderPath).filter(Boolean).join(', ');
    const kind = docKind(r), nAnn = kind !== 'score' && r.ann ? Object.values(r.ann).reduce((a, l) => a + (l ? l.length : 0), 0) : 0;
    const badge = badgeOf(r), MP = mpNow.of(r.id), nMp = MP.length, sc = kind === 'score' ? r : MP.find((x) => docKind(x) === 'score' && !x.leer);
    el.innerHTML = `${badge}<div class="tx"><div class="t1">${esc(rowName(r))}</div><div class="t2" title="${esc([ext, new Date(r.added).toLocaleDateString('de-DE'), ...metaLine(r, true)].join(' · '))}">${r.leer ? 'Noten fehlen noch · ' : ''}${esc((metaLine(r).length ? metaLine(r) : [ext, new Date(r.added).toLocaleDateString('de-DE')]).join(' · '))}${nAnn ? ` · ✎ ${nAnn} Anmerkung${nAnn > 1 ? 'en' : ''}` : ''}${fp ? ` · 📁 ${at0 ? 'auch in ' : ''}${esc(fp)}` : ''}</div></div>
      ${lp && lp.id === r.id && lp.bar > 1 ? `<button class="go-on" data-a="go" title="Dort weitermachen, wo du aufgehört hast" aria-label="Weiter ab Takt ${lp.bar}">${ico('play')} <em>Takt</em> ${lp.bar}</button>` : ''}${nMp > 1 ? `<button class="act mp" data-a="mp" title="${mpSay(MP)}" aria-label="${mpSay(MP)}">${ico(MP.some((x) => x.teil) ? 'rows' : 'layers')}<b>${MP.filter((x) => x.teil).length || nMp}</b></button>` : ''}<button class="act ${r.fav ? 'fav' : ''}" data-a="fav" title="Favorit">${r.fav ? '★' : '☆'}</button><button class="act" data-a="more" title="Umbenennen, Sammlungen, Originaldatei, Löschen">⋯</button>`;
    el.onclick = (e) => {
      const at = e.target.closest('[data-a]'), a = at && at.dataset.a;
      if (a === 'go') { resumeLast(); return; }
      if (a === 'mp') { mappe.show(r.id); return; }
      if (a === 'fav') { r.fav = !r.fav; store.put('scores', r).then(renderLibrary); return; }
      if (a === 'more') {
        popMenu(at, [['sheet', 'Noten anzeigen', '', () => singOpen(r)], ...(kind !== 'score' && !r.leer ? [['piano', 'Am Klavier öffnen', '', () => readAtKeys(r)]] : []), ...((kind === 'pdf' || kind === 'img') && !sc ? [['omr', 'Noten erkennen …', '', () => recoFile(r)]] : []), ...(sc ? [['play', 'Üben', '', async () => { if (activeTab !== 'score') showTab('score'); await openStored(sc.id); }], ...(kind === 'score' ? [['piano', 'Am Klavier öffnen', '', () => readAtKeys(r)]] : []), ['pen', 'Im Editor öffnen', '', async () => { if (activeTab !== 'score') showTab('score'); await openStored(sc.id); notesView('edit'); }]] : []),
          '-', ['rows', 'In Setliste aufnehmen …', '', () => sets.addTo(r, at)], ['folder', 'Sammlungen …', '', () => libTree.choose([r])], ...(at0 && insOf(r).includes(at0) ? [['x', 'Aus dieser Sammlung nehmen', '', async () => { moveIns(r, at0, ''); await store.put('scores', r); renderLibrary(); toast(`„${r.name}“ aus „${folderPath(at0).split(' / ').pop()}“ genommen.`, 2200); }]] : []), ['layers', nMp > 1 ? `${mpSay(MP)} …` : 'Weitere Datei dazulegen …', '', () => mappe.show(r.id)], ...(kind === 'score' && !r.leer ? [['pdf', 'Als PDF speichern …', '', () => pdfDialog({ id: r.id, name: r.name })]] : []), ...((kind === 'score' && !r.leer) || (r.view && r.view.audio) ? [['wave', r.view && r.view.audio ? 'Tonspur im Audio-Editor öffnen' : 'Im Audio-Editor öffnen', '', () => recToAudio(r)]] : []), ['share', 'Senden …', '', () => sendOut([r])], ['pen', 'Bearbeiten: Angaben, Seiten, Audio …', '', () => pieceDialog(r)], ['check', 'Auswählen', '', () => library.start([r])], ...(sc && !r.leer && !r.teil ? [['cut', 'In Teile aufteilen …', '', () => splitRec(sc)]] : []), ['plus', 'Mit anderen zusammenfügen …', '', () => { library.start([r]); toast('Wähle die anderen Stücke und tippe unten auf „Zusammenfügen“.', 3400); }], '-', ['copy', 'Verdoppeln', '', () => pieceTwin(r)], r.leer ? ['plus', 'Noten hinzufügen …', '', () => einlesen.fill(r)] : ['repeat', 'Datei austauschen …', '', () => pieceSwap(r)], ['plug', 'Per MIDI öffnen …', '', () => midiOpenDialog(r)], ['download', 'Originaldatei speichern', '', async () => { const x = await store.full(r); if (x) download(new Blob([x.data]), x.file, 'application/octet-stream'); }], ['trash', 'Löschen', '', () => pieceDrop(r)]]);
        return;
      }
      if (r.leer) { einlesen.fill(r); return; }
      openStored(r.id);
    };
    return el;
}
// ----- dragging pieces and folders into folders and out of them, in every view of the files -----
{
  const all = async (w) => (await store.list()).filter((r) => w.ids.includes(r.id)), where = (to) => (to ? `in „${folderPath(to)}“` : 'aus der Sammlung genommen'), here = () => (libHow === 'tree' ? treeCur() : '');
  const inOf = (id) => { const x = [...document.querySelectorAll('#libList .item')].find((e) => e.dataset.rec === id); return x ? (x.dataset.in || '').split(' ').filter(Boolean) : null; };
  setupDrag({
    root: $('library'), ico, esc, folders: () => [...libFolders].sort((a, b) => folderPath(a.id).localeCompare(folderPath(b.id), 'de')), path: folderPath, browse: () => libHow === 'tree', current: () => (libHow === 'tree' ? treeCur() : ''), go: treeGo,
    folderOf: (id) => (libFolders.find((f) => f.id === id) || {}).parent || '',
    picked: (id) => { const l = library.pickedIds(); return l.includes(id) ? l : [id]; },
    nameOf: (w) => (w.f ? folderPath(w.f).split(' / ').pop() : w.ids.length > 1 ? `${w.ids.length} Stücke` : (document.querySelector(`#libList .item[data-rec="${CSS.escape(w.ids[0])}"] .t1`) || {}).textContent || 'Stück'),
    canPut: (w, to) => (w.f ? to !== ((libFolders.find((f) => f.id === w.f) || {}).parent || '') && !(to && isUnder(to, w.f)) : w.ids.some((id) => { const l = inOf(id) || []; return to ? !l.includes(to) : !!here() && l.includes(here()); })),
    put: async (w, to) => {
      if (w.f) { const f = libFolders.find((x) => x.id === w.f); if (!f || (to && isUnder(to, w.f))) return; f.parent = to || null; saveFolders(); toast(`„${f.name}“ liegt jetzt ${to ? `in „${folderPath(to)}“` : 'ganz oben'}.`, 2200); return; }
      const L = await all(w); for (const r of L) if (moveIns(r, here(), to)) await store.put('scores', r);
      toast(L.length === 1 ? `„${L[0].name}“ ${to ? 'liegt jetzt ' : ''}${where(to)}.` : `${L.length} Stücke ${to ? 'liegen jetzt ' : ''}${where(to)}.`, 2200);
    },
    fresh: (w) => libTree.add(libHow === 'tree' ? treeCur() || null : null, async (f) => { if (w.f) { const x = libFolders.find((q) => q.id === w.f); if (x && !isUnder(f.id, w.f)) x.parent = f.id; saveFolders(); } else for (const r of await all(w)) if (moveIns(r, here(), f.id)) await store.put('scores', r); library.stop(); }),
    menu: (el, x, y) => popAt(x, y, el.dataset.drag ? libTree.menuOf(el.dataset.drag) : el.querySelector('[data-a=more]')),
    done: () => { library.stop(); renderLibrary(); },
  });
}
$('libSearch').oninput = renderLibrary;
$('libList').addEventListener('click', (e) => {
  const b = e.target.closest('[data-start]'); if (!b) return;
  ({ open: () => $('fileInput').click(), scan: () => openScan(), cam: () => openCam(), new: () => libBlank(), demos: () => libSection('demos'), get: () => paar.get(), ms: () => msPick(), dir: () => einlesen.pickFolder(), imslp: () => { libSection('imslp'); $('imQ').focus(); } })[b.dataset.start]();
});
// sections of the file browser and the kind of files shown
// three tabs; the collections are the folders of "Meine Stücke". Exercises and IMSLP open from "Neu" and have no tab
function libTabsSync() { const on = $('library').dataset.sec; document.querySelectorAll('#libTabs [data-sec]').forEach((b) => { b.classList.toggle('on', b.dataset.sec === on); b.setAttribute('aria-selected', b.dataset.sec === on); }); }
function libSection(sec) {
  if (sec === 'gen') sec = 'demos';
  $('libSecMine').classList.toggle('hidden', sec !== 'mine');
  $('libSecHist').classList.toggle('hidden', sec !== 'hist'); $('libSecDemos').classList.toggle('hidden', sec !== 'demos');
  $('libSecSets').classList.toggle('hidden', sec !== 'sets'); if (sec === 'sets') sets.draw();
  $('libSecImslp').classList.toggle('hidden', sec !== 'imslp'); $('library').dataset.sec = sec; libTabsSync(); if (sec === 'hist') store.list().then((l) => { verlauf.draw(l); uePlan.strip($('histBox')); }).catch(() => {});
  localStorage.setItem('cantoro-libsec', sec);
}
// ----- IMSLP: search here, the scores open on imslp.org -----
const imslp = setupImslp({ form: $('imForm'), input: $('imQ'), box: $('imList'), esc, ico, open: (l) => importFiles(l) }), imSearch = imslp.search;
$('imOpen').onclick = () => imslp.pick();
$('imScan').onclick = () => openScan();
$('libTabs').onclick = (e) => { const b = e.target.closest('[data-sec]'); if (b) libSection(b.dataset.sec); };
libSection(/^(sets|hist)$/.test(localStorage.getItem('cantoro-libsec')) ? localStorage.getItem('cantoro-libsec') : 'mine');
setupSwipe($('library'), { list: ['hist', 'mine', 'sets'], now: () => $('library').dataset.sec, go: libSection, sec: (x) => $({ hist: 'libSecHist', mine: 'libSecMine', sets: 'libSecSets' }[x]), busy: () => !$('libSel').classList.contains('hidden') });
// while the file browser is open the keyboard steps aside (more room for the list)
new MutationObserver(() => { const on = !$('library').classList.contains('hidden'); $('app').classList.toggle('lib-open', on); $('dtFiles').setAttribute('aria-pressed', on); $('dtList').querySelectorAll('.dt.on').forEach((t) => t.setAttribute('aria-selected', !on)); if (!on) { library.stop(); if (activeTab === 'sing') setTimeout(() => { if (activeTab === 'sing' && !singWait) syncSing(); }, 40); } }).observe($('library'), { attributes: true, attributeFilter: ['class'] });

$('demoList').innerHTML = '';
for (const d of DEMOS) {
  const el = document.createElement('div');
  el.className = 'item';
  el.innerHTML = `<span class="ic demo">${ico(d.level === 'Chor' ? 'mic' : 'piano')}</span><div class="tx"><div class="t1">${esc(d.title)}</div><div class="t2">${esc(d.composer)} · ${d.level}</div></div>`;
  el.onclick = () => { if (activeTab === 'sing') { if (sets.running()) sets.end(); $('library').classList.add('hidden'); slotSet({ ref: { kind: 'demo', id: d.id }, name: d.title }); syncSing(); } else openScore(simpleToMusicXML(d), { id: d.id, kind: 'demo', name: d.title }); };
  $('demoList').appendChild(el);
}

// ================= data: complete backup, restore, folder, reminder (see data.js / schema.js) =================
configureData({
  onMany: (here, there) => manyGone(here, there),
  getFolders: () => libFolders,
  setFolders: (f) => { libFolders = f; saveFolders(); },
  toast: (m, ms) => toast(m, ms),
  appVersion: 'Cantoro (Daten v' + SCHEMA + ')',
  scans: () => settings.keepScans !== false, autoFolder: () => (settings.keep || 'folder') === 'folder',
  onImported: (r) => { renderLibrary(); toast(`Aus dem Ordner übernommen: ${r.imported} neu, ${r.updated} geändert`, 3000); },
});
async function makeBackup(share = false) {
  toast('Sicherung wird erstellt …', 1500);
  const blob = await backupBlob();
  const name = backupName();
  if (share && navigator.canShare) {
    const file = new File([blob], name, { type: 'application/zip' });
    if (navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Cantoro-Sicherung' }); backupDone(); syncDataUI(); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
  }
  download(blob, name);
  backupDone();
  toast(`Sicherung gespeichert: ${name} (${(blob.size / 1048576).toFixed(1)} MB)`, 3000);
  syncDataUI();
}
$('backupBtn').onclick = () => makeBackup(false).catch((e) => toast('Sicherung fehlgeschlagen: ' + e.message, 5000));
$('dataBackup').onclick = $('backupBtn').onclick;
$('dataShare').onclick = () => makeBackup(true).catch((e) => toast('Sicherung fehlgeschlagen: ' + e.message, 5000));
$('dataRestore').onchange = (e) => $('restoreInput').onchange(e);
$('sAutoBackup').value = settings.autoBackup || 'weekly';
$('sAutoBackup').onchange = (e) => { settings.autoBackup = e.target.value; saveSettings(); };
// how notes and scans are kept safe: by themselves in the folder (asks for access when needed), a reminder now and then, or not at all
const keepMode = () => settings.keep || 'folder';
function syncKeep() {
  const k = keepMode(), f = folderState(); $('sKeep').value = k; $('sAutoBackup').value = settings.autoBackup || 'weekly'; $('sScans').checked = settings.keepScans !== false; $('sLayout').value = songDirs() ? 'song' : 'kind'; $('sAutoRow').classList.toggle('hidden', k === 'off' || (k === 'folder' && f.status === 'ok'));
  $('sKeepTxt').textContent = k === 'off' ? 'Keine Fragen und keine Erinnerung. Der Abgleich zwischen Geräten läuft davon unabhängig.' : k === 'remind' ? 'Cantoro fragt nicht nach dem Ordner, sondern erinnert dich regelmäßig.' : !folderSupported() ? 'Dieser Browser erlaubt keinen Ordner. Cantoro erinnert dich stattdessen.' : f.status === 'none' ? 'Wähle oben einen Ordner. Bis dahin erinnert dich Cantoro.' : folderInApp() ? 'Nach jeder Änderung, ohne Nachfrage.' : 'Nach jeder Änderung. Fehlt der Zugriff, fragt der Browser beim ersten Klick in Noten oder „Noten erkennen“.';
  scanKeep();
}
$('sKeep').onchange = (e) => { settings.keep = e.target.value; saveSettings(); folderAsked = false; if (keepMode() === 'folder' && folderState().status === 'ok') scheduleSync(300); if (keepMode() === 'off') $('backupNag').classList.add('hidden'); syncKeep(); };
$('sLayout').onchange = (e) => {
  setSongDirs(e.target.value === 'song'); markChanged(); scheduleCloud(1000); syncKeep();
  if (folderState().status !== 'ok') { toast(e.target.value === 'song' ? 'Gilt für die nächste ZIP-Sicherung, für den Ordner und den Abgleich.' : 'Wieder nach Art geordnet.', 3000); return; }
  toast('Der Ordner wird umgeräumt …', 2500); syncNow().then((r) => r && toast('Der Ordner ist umgeräumt.', 2500));
};
$('sScans').onchange = (e) => { settings.keepScans = e.target.checked; saveSettings(); if (keepMode() === 'folder' && folderState().status === 'ok') scheduleSync(300); scheduleCloud(1000); syncKeep(); };
// on the scan page: no folder chosen yet
function scanKeep() {
  const box = $('scanKeep'), on = keepMode() === 'folder' && settings.keepScans !== false && folderSupported() && folderState().status === 'none' && !cloudState().connected && !localStorage['cantoro-folder-no']; box.classList.toggle('hidden', !on);
}
$('scanKeepGo').onclick = () => $('dataFolderPick').onclick(); $('scanKeepNo').onclick = () => { localStorage['cantoro-folder-no'] = '1'; scanKeep(); toast('Du kannst den Ordner jederzeit in den Einstellungen wählen.', 2800); };
$('dataPersist').onclick = async () => { if (await requestPersist()) toast('Daten werden jetzt dauerhaft gespeichert.'); else toast('Der Browser hat dauerhaften Speicher abgelehnt – App installieren oder regelmäßig sichern hilft.', 4000); syncDataUI(); };
$('dataFolderPick').onclick = async () => {
  try { const r = await folderChoose(); toast(`Ordner verbunden – ${r ? r.written : 0} Dateien abgelegt.`, 3000); } catch (e) { if (e.name !== 'AbortError') toast('Ordner: ' + e.message, 4000); }
  syncDataUI();
};
$('dataFolderSync').onclick = async () => { const r = await syncNow(); if (r) toast(`Abgeglichen: ${r.written} geschrieben, ${r.imported} neu übernommen, ${r.updated} aktualisiert`, 3000); syncDataUI(); };
$('dataFolderRe').onclick = async () => { try { await folderReconnect(); } catch (e) { toast(e.message); } syncDataUI(); };
$('dataFolderOff').onclick = async () => { if (confirm('Ordner trennen? Die Dateien im Ordner bleiben erhalten.')) { await folderForget(); syncDataUI(); } };
const ago = (t) => { if (!t) return 'noch nie'; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'gerade eben' : m < 60 ? `vor ${m} Min.` : m < 1440 ? `vor ${Math.round(m / 60)} Std.` : `vor ${Math.round(m / 1440)} Tagen`; };
async function syncDataUI() {
  const info = await storageInfo();
  const b = $('dataPersist');
  b.textContent = info.persisted ? 'dauerhaft ✓' : info.persisted === false ? 'nicht dauerhaft – antippen' : 'unbekannt';
  b.className = 'data-badge ' + (info.persisted ? 'ok' : 'warn');
  const size = (n) => n >= 1073741824 ? `${(n / 1073741824).toFixed(1).replace('.', ',')} GB` : `${Math.max(1, Math.round(n / 1048576))} MB`, free = info.quota ? Math.max(0, info.quota - info.usage) : null;
  $('dataUse').textContent = info.usage != null ? `${size(info.usage)} belegt${free != null ? `, noch bis zu ${size(free)} möglich` : ''}` : '';
  const fs = folderState();
  const sup = folderSupported();
  syncKeep(); $('dataFolderRow').classList.toggle('hidden', !sup);
  $('dataNoFolder').classList.toggle('hidden', sup);
  $('dataFolderPick').classList.toggle('hidden', fs.status === 'ok' || fs.status === 'needs-permission');
  $('dataFolderSync').classList.toggle('hidden', fs.status !== 'ok');
  $('dataFolderRe').classList.toggle('hidden', fs.status !== 'needs-permission');
  $('dataFolderOff').classList.toggle('hidden', fs.status === 'none');
  $('dataFolderTxt').textContent = fs.status === 'ok' ? `${fs.name} · zuletzt abgeglichen ${ago(fs.last)}${fs.error ? ' · Fehler: ' + fs.error : ''}` : fs.status === 'needs-permission' ? folderInApp() ? 'Wähle den Ordner einmal aus. Danach sichert die App ohne Nachfrage.' : `${fs.name} – der Browser braucht nach dem Neustart deine Erlaubnis (er fragt beim ersten Klick in Noten oder „Noten erkennen“)` : 'Alles zusätzlich als normale Dateien in einem Ordner deiner Wahl – wird automatisch abgeglichen.';
  $('dataShare').classList.toggle('hidden', !(navigator.canShare && matchMedia('(pointer: coarse)').matches));
  $('dataInfo').textContent = `Letzte Sicherung: ${ago(+(localStorage.getItem('cantoro-lastbackup') || 0))} · Datenformat v${SCHEMA} – ältere Daten und Sicherungen werden automatisch übernommen.`;
}
// the browser is running out of room: say so in time, never during a concert or while music plays
setTimeout(async function room() {
  const i = await storageInfo(); if (!i.quota || i.usage / i.quota < 0.85) return;
  if (liveNow() || score.active || reader.on()) { setTimeout(room, 60000); return; }
  toast('Der Speicher für Cantoro ist fast voll. Sichere deine Noten und lösche alte Scans oder Aufnahmen.', 7000);
}, 15000);
addEventListener('cantoro-folder', () => syncDataUI());
addEventListener('cantoro-data', () => markChanged());
// reminder: due and something changed since the last backup
let nagT = 0;
async function checkBackupNag() {
  clearTimeout(nagT);
  if (!(await store.list().catch(() => [1])).length) { $('backupNag').classList.add('hidden'); nagT = setTimeout(checkBackupNag, 60000); return; } // nothing to lose yet
  // never over a window or a check that is being worked on, nor over the keys while music plays
  if (score.active || editor.play || [...document.querySelectorAll('.ed-props, .omr.omr-pages, .omr.omr-cam, #plausCard, .nq, dialog[open]')].some((e) => e.getClientRects().length)) { $('backupNag').classList.add('hidden'); nagT = setTimeout(checkBackupNag, 20000); return; }
  if (keepMode() === 'off' || !backupDue(settings.autoBackup || 'weekly')) { $('backupNag').classList.add('hidden'); return; }
  const last = +(localStorage.getItem('cantoro-lastbackup') || 0);
  $('backupNagTxt').textContent = last ? `Letzte Sicherung ${ago(last)} – jetzt deine Noten sichern?` : forgets ? 'Deine Noten sind nur in diesem Browser. Safari kann sie löschen, wenn du länger als eine Woche nicht hier warst – jetzt sichern?' : 'Deine Noten sind bisher nur in diesem Browser – jetzt sichern?';
  $('backupNag').classList.remove('hidden');
}
// the reminder makes room for every window; looked up only while it is there
const NAG_OFF = '#dsDlg, #coRun, .to-peek, #app.pianomode, .ed-props:not(.hidden), .tour, #plausCard, dialog[open], .lib-dlg, #menu:not(.hidden), #app:is([data-tab="edit"], [data-tab="scan"]), #app[data-tab="score"]:not(.lib-open), #app.sing-stage, :is(#popMenu, #dtMenu, #cmdPal, #help, #a2n, #verDlg):not(.hidden)';
const nagRoom = () => { const n = $('backupNag'), on = !n.classList.contains('hidden'); if (on) n.classList.toggle('wait', !!document.querySelector(NAG_OFF)); clearTimeout(nagRoom.t); if (on) nagRoom.t = setTimeout(nagRoom, 250); };
new MutationObserver(nagRoom).observe($('backupNag'), { attributes: true, attributeFilter: ['class'] }); ['click', 'keyup'].forEach((ev) => document.addEventListener(ev, () => { if (!$('backupNag').classList.contains('hidden')) setTimeout(nagRoom); }, true));
$('backupNagGo').onclick = async () => {
  $('backupNag').classList.add('hidden');
  // into the folder if there is one, otherwise as a file
  if (folderSupported() && folderState().status !== 'none') try { if (folderState().status === 'ok' ? await syncNow() : await folderReconnect()) { toast(`Im Ordner „${folderState().name}“ gesichert`, 2500); syncDataUI(); return; } } catch (e) { console.warn('Ordner', e); }
  makeBackup(matchMedia('(pointer: coarse)').matches).catch((e) => toast(e.message, 4000)); };
$('backupNagLater').onclick = () => { backupSnooze(1); $('backupNag').classList.add('hidden'); };
setTimeout(checkBackupNag, 8000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(checkBackupNag, 2000); });
folderInit().then((f) => { if (!settings.keep) { settings.keep = settings.autoBackup === 'off' && f.status === 'none' ? 'off' : 'folder'; if (settings.autoBackup === 'off') settings.autoBackup = 'weekly'; saveSettings(); } syncDataUI(); });
// after a restart the browser wants the folder access confirmed, and only a click may ask for it:
// the first click in the notation editor or on the scan page opens the browser's own dialog. Asked once – a "no" is not repeated
let folderAsked = false;
// the Android app: Android's own window, a single time
function askAppFolder() {
  const d = libDialog('Ordner einmal auswählen', '<p>Wähle deinen Noten-Ordner noch einmal aus, am besten denselben wie bisher. Danach sichert die App dort von selbst und <b>fragt nicht mehr</b>.</p>', () => { setTimeout(async () => { try { if (await folderReconnect()) toast(`Ordner „${folderState().name}“ verbunden`, 2200); } catch (e) { if (e.name !== 'AbortError') toast('Ordner: ' + e.message, 4000); } syncDataUI(); }); });
  const ok = d && d.querySelector && d.querySelector('[data-ok]'); if (ok) ok.textContent = 'Ordner wählen';
}
addEventListener('cantoro-folder', (e) => { if (e.detail.status === 'ok') folderAsked = false; });
function askFolder(ev) {
  if (keepMode() !== 'folder' || (ev && ev.target.closest && ev.target.closest('#tab-scan :is(label, input, a, #omrCamBtn, #omrPaste, #scanKeep)'))) return; // not while the system opens a window of its own
  // a moment later, so the click itself is done (it may also be the one that opens the editor)
  setTimeout(async () => {
    if (folderAsked || (activeTab !== 'edit' && activeTab !== 'scan') || editor.rec || editor.play || folderState().status !== 'needs-permission') return;
    folderAsked = true;
    if (folderInApp()) { askAppFolder(); return; }
    try { if (await folderReconnect()) toast(`Ordner „${folderState().name}“ verbunden`, 1800); } catch (e) { console.warn('Ordner-Zugriff', e); }
    syncDataUI();
  }, 30);
}
document.addEventListener('click', askFolder, true);
document.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') askFolder(); }, true); // touch on the sheet makes no click

// ----- sync between devices: Google Drive or NAS (cloudsync.js) -----
let cloudMode = null, dsmNeedsOtp = false, cloudReloadDue = false;
// many pieces gone at once: neither the folder nor the storage follows before somebody has said so
let manyAsk = false;
function manyGone(here, there) {
  if (manyAsk) return; manyAsk = true; const n = Math.max(here, there);
  const go = async (how) => { manyAsk = false; let a = null; try { if (folderState().status === 'ok') a = await syncNow(how); if (cloudState().connected) a = (await cloudSync(how)) || a; } catch (e) { console.warn('Abgleich', e); } if (a) toast(how === 'keep' ? 'Die Stücke sind wieder da.' : 'Gelöscht, auch in den Kopien.', 3000); renderLibrary(); syncDataUI(); };
  const d = libDialog(`${n} Stücke fehlen auf einmal`, `<p>${here >= there ? 'In dieser App' : 'Im gemeinsamen Speicher'} sind viele Stücke verschwunden. Cantoro hat deshalb <b>angehalten und nichts weiter gelöscht</b>. In ${here >= there ? 'der Kopie' : 'dieser App'} sind sie noch da.</p><p>Warst du das nicht, hole sie zurück.</p>`, () => { go('keep'); });
  d.querySelector('[data-ok]').textContent = 'Zurückholen'; const x = d.querySelector('[data-x]'); x.textContent = 'Später'; const b = document.createElement('button'); b.className = 'btn'; b.textContent = 'Wirklich löschen'; b.onclick = () => { d.remove(); go('delete'); }; x.after(b);
}
configureCloud({
  onMany: manyGone,
  onApplied: (r, startup) => {
    renderLibrary();
    const k = r.kinds;
    if (k.has('doc') || k.has('tabs')) {
      // the tab list was changed in place; reopen the shown tab if another device changed it
      if (!docs.order.length) { const id = newDocId(); docPut(id, newScore('piano')); docs.order.push(id); docs.active = id; saveDocs(); }
      if (!docs.order.includes(docs.active)) docs.active = docs.order[0];
      const sc = isRef(docs.active) ? null : readDoc(docs.active);
      if (sc && sc !== editor.sc) editor.openDoc(docKey(docs.active), sc, {});
      renderDocTabs();
    }
    if (k.has('scan')) { Object.keys(omrPages).forEach((id) => { if (omrPages[id] === null) delete omrPages[id]; }); scanList(); }
    const n = r.pulled + r.removedHere;
    if (k.has('ls')) {
      // statistics and app data are read at start: reload right away at start, otherwise offer it
      if (startup) { reloadNow(120); return; }
      cloudReloadDue = true; renderCloud();
    }
    toast(`Von anderem Gerät übernommen: ${n} ${n === 1 ? 'Änderung' : 'Änderungen'}`, 2500);
  },
});
const cloudAgo = (t) => ago(t);
function cloudHelp(mode) {
  const ru = esc(redirectUri()), og = esc(location.origin);
  if (mode === 'gdrive') return `<ol class="cl-steps"><li><a href="https://console.cloud.google.com/" target="_blank" rel="noopener">Google Cloud Console</a> → neues Projekt anlegen (kostenlos).</li>
    <li>APIs &amp; Dienste → Bibliothek → <b>Google Drive API</b> aktivieren.</li>
    <li>OAuth-Zustimmungsbildschirm: Typ <b>Extern</b>, App-Name z. B. „Cantoro“, deine E-Mail. Danach unter „Zielgruppe“ <b>App veröffentlichen</b> – der Zugriff „nur von der App erstellte Dateien“ braucht keine Google-Prüfung. Im Testmodus läuft die Anmeldung sonst nach 7 Tagen ab.</li>
    <li>Anmeldedaten → <b>OAuth-Client-ID</b> → Typ <b>Webanwendung</b>. Autorisierte JavaScript-Quellen: <code>${og}</code>, autorisierte Weiterleitungs-URIs: <code>${ru}</code>.</li>
    <li><b>Client-ID</b> und <b>Clientschlüssel</b> hier eintragen – auf jedem Gerät dieselben. Sie bleiben nur in diesem Browser. Die Daten liegen sichtbar im Ordner <b>Cantoro</b> in „Meine Ablage“.</li></ol>`;
  if (mode === 'webdav') return `<ul class="cl-steps"><li><b>Synology:</b> Paket „WebDAV Server“ installieren, HTTPS aktivieren (Port 5006). Adresse z. B. <code>https://nas.example.de:5006/home/Cantoro</code>.</li>
    <li><b>Nextcloud/ownCloud:</b> <code>https://cloud.example.de/remote.php/dav/files/BENUTZER/Cantoro</code> mit einem App-Passwort (Einstellungen → Sicherheit).</li>
    <li>Der Browser darf den Server nur ansprechen, wenn er <b>CORS</b> für <code>${og}</code> erlaubt (Antwort-Kopfzeilen <code>Access-Control-Allow-Origin: ${og}</code>, <code>-Allow-Methods: GET, PUT, DELETE, MKCOL, PROPFIND, OPTIONS</code>, <code>-Allow-Headers: Authorization, Content-Type, Depth</code>, OPTIONS-Anfragen ohne Anmeldung mit 200 beantworten) – z. B. über den Reverse-Proxy des NAS. Läuft Cantoro auf dem NAS selbst (Web Station), ist das nicht nötig.</li>
    <li>Das Passwort bleibt dafür in diesem Browser gespeichert.</li></ul>`;
  return `<ul class="cl-steps"><li>Anmeldung mit deinem DSM-Konto; ist 2-Faktor-Anmeldung an, fragt Cantoro nach dem Code. „Angemeldet bleiben“ merkt sich das Gerät und das Passwort in diesem Browser.</li>
    <li>Ordner: ein Pfad in einem freigegebenen Ordner, z. B. <code>/home/Cantoro</code> oder <code>/music/Cantoro</code>.</li>
    <li>Die DSM-Schnittstelle erlaubt Browser-Zugriffe nur von derselben Adresse: Cantoro dafür auf dem NAS bereitstellen (Web Station, z. B. <code>https://nas.example.de/cantoro/</code>) oder im Reverse-Proxy CORS für <code>${og}</code> freigeben. Sonst WebDAV verwenden.</li></ul>`;
}
async function renderCloud() {
  const box = $('cloudBody');
  if (!box) return;
  const st = cloudState();
  const mode = cloudMode || st.mode || 'gdrive';
  if (st.connected && (!cloudMode || cloudMode === st.mode)) {
    const where = st.mode === 'gdrive' ? `Google Drive${st.account ? ' · ' + esc(st.account) : ''} · Ordner „Cantoro“` : st.mode === 'dsm' ? `${esc(st.account)} auf ${esc(st.host)} · ${esc(st.folder)}` : esc(st.host);
    const status = st.busy ? 'Abgleich läuft …' : st.needLogin ? '<span class="cl-warn">Anmeldung abgelaufen – bitte neu anmelden</span>' : st.error ? `<span class="cl-warn">${esc(st.error)}</span>` : st.last ? `Zuletzt abgeglichen ${cloudAgo(st.last)}` : 'Noch nicht abgeglichen';
    const devs = Object.entries(st.devices || {}).sort((a, b) => b[1].last - a[1].last);
    box.innerHTML = `<div class="slist">
      <div class="srow"><span><b>${esc(modeName(st.mode))}</b> <small class="muted">${where}</small><br><small class="muted" id="cloudStat">${status}</small></span>
        <span class="data-btns"><button class="btn primary" id="clSync"${st.busy ? ' disabled' : ''}>Jetzt abgleichen</button><button class="btn ghost" id="clOff">Trennen</button></span></div>
      ${st.needLogin ? loginRow(st.mode) : ''}
      ${cloudReloadDue ? '<div class="srow"><span>Statistiken von einem anderen Gerät übernommen</span><button class="btn" id="clReload">Neu laden</button></div>' : ''}
      <label class="srow sw"><span>Automatisch abgleichen <small class="muted">(beim Start und nach Änderungen)</small></span><input type="checkbox" id="clAuto"${st.auto ? ' checked' : ''}></label>
      <label class="srow">Name dieses Geräts <input type="text" id="clDev" class="cl-in" maxlength="40" value="${esc(st.device ? st.device.name : '')}"></label>
      ${devs.length ? `<div class="srow cl-devs"><span>Verbundene Geräte<br>${devs.map(([id, d]) => `<small class="muted">${esc(d.name)}${st.device && id === st.device.id ? ' (dieses)' : ''} · ${cloudAgo(d.last)}</small>`).join('<br>')}</span></div>` : ''}
    </div>
    <p class="muted small">Abgeglichen werden Bibliothek (Originaldateien und Sammlungen), Notensatz-Tabs, Aufnahmen sowie Übe-Statistiken. Die Einstellungen (Tastengröße, Ansicht …) bleiben je Gerät. Wurde etwas auf zwei Geräten zugleich geändert, gilt die neuere Änderung; Tabs und Sammlungen werden zusammengeführt.</p>`;
    $('clSync').onclick = async () => { const r = await cloudSync(); if (r) toast(`Abgeglichen: ${r.pushed} hochgeladen, ${r.pulled} übernommen${r.removedHere + r.removedThere ? `, ${r.removedHere + r.removedThere} gelöscht` : ''}`, 3000); };
    $('clOff').onclick = async () => { if (confirm('Abgleich trennen? Die Daten in diesem Browser und im Speicher bleiben erhalten.')) { await cloudDisconnect(); cloudMode = null; renderCloud(); } };
    $('clAuto').onchange = (e) => setAuto(e.target.checked);
    $('clDev').onchange = (e) => renameDevice(e.target.value);
    if ($('clReload')) $('clReload').onclick = () => reloadApp();
    bindLogin(st.mode);
    return;
  }
  const app = mode === 'gdrive' ? await cloudApp() : {};
  const c = cloud.cfg && cloud.cfg.mode === mode ? cloud.cfg : {};
  box.innerHTML = `<p class="muted small">Alle Geräte, die mit demselben Speicher verbunden sind, haben dieselbe Bibliothek, dieselben Notensatz-Tabs und Aufnahmen. Ein neu verbundenes Gerät übernimmt zuerst den Stand aus dem Speicher und überschreibt dort nichts.</p>
    <div class="seg" id="clModes">${Object.entries({ gdrive: 'Google Drive', webdav: 'WebDAV', dsm: 'Synology' }).map(([m, l]) => `<button class="segb${m === mode ? ' active' : ''}" data-m="${m}">${l}</button>`).join('')}</div>
    ${mode === 'gdrive' ? '<div class="cl-form"><button class="btn primary" id="clOne">Mit Google anmelden</button></div><p class="muted small">Auf jedem Gerät mit demselben Google-Konto anmelden, mehr ist nicht nötig. Cantoro sieht in deinem Drive nur Dateien, die es selbst angelegt hat. Sie liegen im Ordner „Cantoro“.</p>' : ''}
    <details class="cl-help" id="clOwn"><summary>${mode === 'gdrive' ? 'Für Fortgeschrittene: eigene Client-ID' : `So richtest du ${mode === 'dsm' ? 'die Synology' : 'WebDAV'} ein`}</summary>${cloudHelp(mode)}${mode === 'gdrive' ? '' : '</details>'}
    <div class="cl-form">${mode === 'gdrive' ? `
      <label>Client-ID<input class="cl-in" id="clId" autocomplete="off" spellcheck="false" value="${esc(app.clientId || '')}"></label>
      <label>Clientschlüssel (Client-Secret)<input class="cl-in" id="clSec" type="password" autocomplete="off" value="${esc(app.secret || '')}"></label>
      <button class="btn primary" id="clGo">Mit eigener Client-ID verbinden</button>` : mode === 'webdav' ? `
      <label>WebDAV-Adresse des Ordners<input class="cl-in" id="clUrl" type="url" placeholder="https://…" value="${esc(c.url || '')}"></label>
      <label>Benutzer<input class="cl-in" id="clUser" autocomplete="username" value="${esc(c.user || '')}"></label>
      <label>Passwort<input class="cl-in" id="clPass" type="password" autocomplete="current-password"></label>
      <button class="btn primary" id="clGo">Verbinden und testen</button>` : `
      <label>NAS-Adresse<input class="cl-in" id="clHost" placeholder="https://nas.example.de:5001" value="${esc(c.host || '')}"></label>
      <label>Ordner<input class="cl-in" id="clFolder" value="${esc(c.folder || '/home/Cantoro')}"></label>
      <label>Benutzer<input class="cl-in" id="clUser" autocomplete="username" value="${esc(c.user || '')}"></label>
      <label>Passwort<input class="cl-in" id="clPass" type="password" autocomplete="current-password"></label>
      <label class="${dsmNeedsOtp ? '' : 'hidden'}" id="clOtpRow">2FA-Code<input class="cl-in" id="clOtp" inputmode="numeric" autocomplete="one-time-code"></label>
      <label class="cl-check"><input type="checkbox" id="clRemember" checked> Angemeldet bleiben</label>
      <button class="btn primary" id="clGo">Anmelden</button>`}
    </div>${mode === 'gdrive' ? '</details>' : ''}`;
  if ($('clOne')) $('clOne').onclick = async (e) => { const b = e.currentTarget; b.disabled = true; try { await googleLogin(); } catch (err) { toast(err.message, 5000); if (err.setup) $('clOwn').open = true; b.disabled = false; } };
  $('clModes').onclick = (e) => { const b = e.target.closest('[data-m]'); if (b) { cloudMode = b.dataset.m; dsmNeedsOtp = false; renderCloud(); } };
  $('clGo').onclick = () => cloudConnect(mode);
}
function loginRow(mode) {
  if (mode === 'gdrive') return '<div class="srow"><span>Google-Anmeldung erneuern</span><button class="btn" id="clRe">Neu verbinden</button></div>';
  return `<div class="srow cl-form"><label>Passwort<input class="cl-in" id="clPass" type="password" autocomplete="current-password"></label>${mode === 'dsm' ? `<label class="${dsmNeedsOtp ? '' : 'hidden'}" id="clOtpRow">2FA-Code<input class="cl-in" id="clOtp" inputmode="numeric"></label>` : ''}<button class="btn primary" id="clRe">Anmelden</button></div>`;
}
function bindLogin(mode) {
  const b = $('clRe');
  if (!b) return;
  b.onclick = async () => {
    const c = cloud.cfg;
    try {
      if (mode === 'gdrive' && c.via) { await googleLogin(); return; }
      if (mode === 'gdrive') { const a = await cloudApp(); await googleConnect(a.clientId || c.clientId, a.secret || c.secret); return; }
      if (mode === 'webdav') await webdavConnect({ url: c.url, user: c.user, pass: $('clPass').value });
      else await dsmLogin({ host: c.host, folder: c.folder, user: c.user, pass: $('clPass').value, otp: $('clOtp') && $('clOtp').value, remember: true });
      dsmNeedsOtp = false; toast('Angemeldet'); renderCloud(); cloudSync();
    } catch (e) { if (e.code === 403) { dsmNeedsOtp = true; renderCloud(); toast('Bitte den 2FA-Code eingeben', 3000); } else toast(e.message, 5000); }
  };
}
async function cloudConnect(mode) {
  const btn = $('clGo');
  btn.disabled = true;
  try {
    if (mode === 'gdrive') { await googleConnect($('clId').value.trim(), $('clSec').value.trim()); return; }
    if (mode === 'webdav') await webdavConnect({ url: $('clUrl').value, user: $('clUser').value, pass: $('clPass').value });
    else await dsmLogin({ host: $('clHost').value, folder: $('clFolder').value, user: $('clUser').value, pass: $('clPass').value, otp: $('clOtp').value, remember: $('clRemember').checked });
    cloudMode = null; dsmNeedsOtp = false;
    toast('Verbunden – erster Abgleich läuft …', 2500);
    renderCloud();
    const r = await cloudSync();
    if (r) toast(`Erster Abgleich: ${r.pushed} hochgeladen, ${r.pulled} übernommen`, 3500);
  } catch (e) {
    if (e.code === 403) { dsmNeedsOtp = true; $('clOtpRow').classList.remove('hidden'); toast('Bitte den 2FA-Code aus der Authenticator-App eingeben', 3500); }
    else toast(e.message === 'Failed to fetch' ? 'Nicht erreichbar oder Zugriff nicht freigegeben (siehe Einrichtung)' : e.message, 6000);
  } finally { if (btn.isConnected) btn.disabled = false; }
}
addEventListener('cantoro-cloud', () => {
  // only the status line while a sync runs, so typing in a field is not interrupted
  const s = $('cloudStat');
  const st = cloudState();
  if (s && st.connected && !st.needLogin && !(cloudMode && cloudMode !== st.mode)) {
    s.innerHTML = st.busy ? 'Abgleich läuft …' : st.error ? `<span class="cl-warn">${esc(st.error)}</span>` : st.last ? `Zuletzt abgeglichen ${cloudAgo(st.last)}` : 'Noch nicht abgeglichen';
    if ($('clSync')) $('clSync').disabled = st.busy;
    if (!st.busy) setTimeout(() => { if (!document.activeElement || !document.activeElement.closest('#cloudBody')) renderCloud(); }, 0);
  } else if (!document.activeElement || !document.activeElement.closest('#cloudBody')) renderCloud();
});
(async () => {
  try {
    const msg = await finishRedirect();
    if (msg) { toast(msg + ' – erster Abgleich läuft …', 3000); showTab('settings'); }
  } catch (e) { toast(e.message, 6000); showTab('settings'); }
  await cloudInit();
  renderCloud();
  if (cloudState().connected && cloudState().auto) scheduleCloud(1200);
})();
// ask once for persistent storage (installed apps usually get it without a prompt)
if (!localStorage.getItem('cantoro-persist-asked')) { localStorage.setItem('cantoro-persist-asked', '1'); requestPersist().then(syncDataUI); }
const isZipBuf = (b) => { const u = new Uint8Array(b, 0, 4); return u[0] === 0x50 && u[1] === 0x4b; };
// take over a Chorfolio backup (library.json + scores/<id>.capx): folders, favourites, tempo, mixer and sound
async function importChorfolio(buf) {
  const z = unzip(buf);
  if (!z.names.includes('library.json')) throw new Error('Keine Chorfolio-Sicherung (library.json fehlt)');
  const d = JSON.parse(await z.text('library.json'));
  if (!Array.isArray(d.pieces)) throw new Error('Keine gültige Chorfolio-Sicherung');
  for (const f of d.folders || []) if (!libFolders.some((x) => x.id === 'cf' + f.id)) libFolders.push({ id: 'cf' + f.id, name: f.name, parent: f.parent ? 'cf' + f.parent : null });
  saveFolders();
  let n = 0;
  for (const p of d.pieces) {
    const name = z.find((x) => x === 'scores/' + p.id + '.capx') || z.find((x) => x.startsWith('scores/' + p.id + '.'));
    if (!name) continue;
    const bytes = await z.read(name);
    const st = p.settings || {};
    const snd = { aah: 'choir', ooh: 'ooh', piano: 'piano' }[st.sound] || 'app';
    const mix = Array.isArray(st.vol) ? st.vol.map((v, i) => ({ vol: v / 100, mute: !!(st.muted && st.muted[i]), solo: false })) : undefined;
    await store.put('scores', { id: 'cf' + p.id, name: p.title || p.filename || 'Stück', file: p.filename || name.slice(7), data: bytes.slice().buffer, added: p.added || Date.now(), opened: p.recent || p.added || Date.now(), fav: !!p.favorite, folder: p.folder ? 'cf' + p.folder : '', settings: { tempo: st.tempo || 100, sound: snd, ...(mix ? { mix } : {}) } });
    n++;
  }
  if (d.own) localStorage.setItem('webpiano-ownvoice', d.own);
  toast(`${n} ${n === 1 ? 'Stück' : 'Stücke'} und ${(d.folders || []).length} Sammlungen aus Chorfolio übernommen.`, 3500);
  renderLibrary();
}
// backups of MobileSheets (js/msb.js): look inside first, say what is there, take it over then
const isMs = (f) => /\.(msb|msf|mss|db)$/i.test(f.name);
function msPick() { msWindow({ dialog: libDialog, ico }, { backup: msFile, folder: () => einlesen.pickFolder() }); }
function msFile() { const i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.onchange = () => i.files.length && msImport([...i.files]); i.click(); } // without "accept": phones hide endings they do not know
/** size of some pages in points, of a picture in pixels: Map(page → [w, h]) */
async function pageSizes(blob, kind, pages) {
  if (kind === 'pic') { const m = await createImageBitmap(blob), z = [m.width, m.height]; m.close(); return new Map(pages.map((p) => [p, z])); }
  const pdf = await openPdf(await blob.arrayBuffer()), out = new Map();
  try { for (const p of new Set(pages)) if (p < pdf.numPages) { const v = (await pdf.getPage(p + 1)).getViewport({ scale: 1 }); out.set(p, [v.width, v.height]); } } finally { pdf.destroy(); } return out;
}
async function msImport(files) {
  const stop = new AbortController(), wait = document.createElement('div'); wait.className = 'ms-run'; wait.innerHTML = '<b></b><small></small><progress max="1" value="0"></progress>'; const say = (a, b, x) => { wait.children[0].textContent = a; wait.children[1].textContent = b; wait.children[2].value = x || 0; };
  const D = libDialog('MobileSheets-Sicherung', '<div class="ms-box"></div>', () => { stop.abort(); return true; }), box = D.querySelector('.ms-box'), okB = D.querySelector('[data-ok]'); okB.classList.add('hidden'); box.append(wait); const gone = new MutationObserver(() => { if (!D.isConnected) { stop.abort(); gone.disconnect(); } }); gone.observe(document.body, { childList: true });
  try {
    say('Sicherung wird gelesen …', files[0].name, 0); const M = await import('./msb.js'), P = await M.openBackup(files, { signal: stop.signal, tell: (x) => { wait.children[2].value = x; } });
    const n = P.songs.length - P.missing.length; if (!n) throw new Error('Darin sind keine Noten zu finden.' + (P.db ? ' Die Liste der Stücke ist da, aber nicht ihre Dateien. Wähle die Datenbank und die Notendateien zusammen aus.' : ''));
    box.innerHTML = `<p><b>${n} ${n === 1 ? 'Stück' : 'Stücke'}</b>${P.sets.length ? `, ${P.sets.length} Setliste${P.sets.length > 1 ? 'n' : ''}` : ''}${P.sounds ? `, ${P.sounds} Tonspur${P.sounds > 1 ? 'en' : ''}` : ''} gefunden.</p>${P.missing.length ? `<details class="muted small"><summary>${P.missing.length} ohne lesbare Datei</summary>${P.missing.slice(0, 200).map(esc).join('<br>')}</details>` : ''}
      <label class="srow">Sammlung für Stücke ohne eigene <input data-o maxlength="60" value="MobileSheets"></label>${P.sets.length ? '<label class="srow sw"><span>Setlisten übernehmen</span><input type="checkbox" data-s checked></label>' : ''}${P.sounds ? '<label class="srow sw"><span>Tonspuren übernehmen</span><input type="checkbox" data-t checked></label>' : ''}
      ${P.ink ? `<label class="srow sw"><span>Eingezeichnetes übernehmen <small class="muted">(${P.ink.info.all - P.ink.info.lost} von ${P.ink.info.all} lesbar)</small></span><input type="checkbox" data-i checked></label><label class="srow sw"><span>Schon übernommenes Eingezeichnetes ersetzen</span><input type="checkbox" data-a></label>` : ''}
      <p class="muted small">Mit dabei: Titel, Komponist, Sammlungen, Stichwörter, Sterne, Notizen, Tempo, Lesezeichen und Seitenauswahl. Was schon da ist, wird übersprungen; fehlt dort Eingezeichnetes, kommt es dazu.</p>`;
    const go = document.createElement('button'); go.className = 'btn primary'; go.textContent = 'Übernehmen'; okB.after(go);
    go.onclick = async () => {
      const q = (s) => box.querySelector(s), name = q('[data-o]').value.trim(), sets = !!(q('[data-s]') || {}).checked, snd = !!(q('[data-t]') || {}).checked, ink = !!(q('[data-i]') || {}).checked, again = ink && q('[data-a]').checked; go.remove(); box.replaceChildren(wait); say('Stücke werden übernommen …', '', 0);
      try {
        let fo = ''; if (name) { let f = libFolders.find((x) => !x.parent && x.name === name); if (!f) { f = { id: 'fo' + Date.now().toString(36), name, parent: null }; libFolders.push(f); saveFolders(); } fo = f.id; }
        const { imagesPdf } = await import('./export.js'), L = await import('./setlist.js');
        const picture = async (b) => { const m = await createImageBitmap(b), k = Math.min(1, 3000 / Math.max(m.width, m.height)), c = document.createElement('canvas'); c.width = Math.round(m.width * k); c.height = Math.round(m.height * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(m, 0, 0, c.width, c.height); m.close(); return { w: c.width, h: c.height, data: new Uint8Array(await (await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9))).arrayBuffer()) }; };
        const r = await M.takeOver(P, { store, folder: fo, metaRead, imagesPdf, picture, lists: L.lists, saveLists: L.saveLists, sounds: snd, setlists: sets, ink, again, sizes: pageSizes, signal: stop.signal, tell: (x, t) => say('Stücke werden übernommen …', t, x) });
        box.innerHTML = `<p><b>${r.pieces} ${r.pieces === 1 ? 'Stück' : 'Stücke'} übernommen</b>${r.sets ? `, ${r.sets} Setliste${r.sets > 1 ? 'n' : ''}` : ''}${r.sounds ? `, ${r.sounds} Tonspur${r.sounds > 1 ? 'en' : ''}` : ''}.</p>${r.had ? `<p>${r.had} waren schon da${r.late ? `, ${r.late === 1 ? 'eins hat' : r.late + ' haben'} jetzt das Eingezeichnete` : ''}.</p>` : ''}${ink ? `<p>${r.ink ? `Eingezeichnetes: ${r.ink} Striche, Texte und Zeichen übernommen.` : r.inkHad ? 'Das Eingezeichnete war schon da.' : 'Eingezeichnetes ließ sich nicht übernehmen.'}${r.inkBad + P.ink.info.lost ? ` ${r.inkBad + P.ink.info.lost} nicht.` : ''}</p><details class="small"><summary>Fehlt etwas oder sitzt es falsch?</summary><p>MobileSheets beschreibt nicht, wie es Eingezeichnetes speichert. Mit dem Aufbau der Tabellen lässt sich das Lesen verbessern. Titel und deine Texte sind nicht darin.</p><button class="mini" data-ms>Aufbau kopieren</button></details>` : ''}${r.books ? `<p class="muted small">${r.books === 1 ? 'Ein PDF enthält' : r.books + ' PDFs enthalten'} mehrere Lieder. Sie liegen einmal in den Dateien, jedes Lied ist dort ein Lesezeichen.</p>` : ''}${r.failed.length ? `<details class="muted small"><summary>${r.failed.length} nicht übernommen</summary>${r.failed.slice(0, 200).map(esc).join('<br>')}</details>` : ''}`; okB.classList.remove('hidden'); okB.textContent = 'Fertig'; D.querySelector('[data-x]').classList.add('hidden'); markChanged(); renderLibrary();
        const mb = box.querySelector('[data-ms]'); if (mb) mb.onclick = async () => { const t = `Einheit ${JSON.stringify(r.scale)}, Lesart ${JSON.stringify(P.ink.info.way)}, größter Wert ${P.ink.info.max}\n` + (await import('./msann.js')).outline(P.sql); try { await navigator.clipboard.writeText(t); mb.textContent = 'Kopiert'; } catch (x) { const a = document.createElement('textarea'); a.className = 'nt-t'; a.rows = 7; a.value = t; mb.replaceWith(a); a.select(); } };
      } catch (e) { renderLibrary(); if (e.name === 'AbortError') toast('Angehalten. Was schon übernommen ist, bleibt.', 3000); else box.innerHTML = `<p>${esc(/quota/i.test(e.name + e.message) ? 'Der Speicher ist voll. Was schon übernommen ist, bleibt.' : 'Fehler: ' + e.message)}</p>`; }
    };
  } catch (e) {
    if (e.name === 'AbortError') return; console.warn('MobileSheets', e);
    box.innerHTML = `<p>${esc(e.message)}</p><details class="small"><summary>So geht es trotzdem</summary><p>Lege deine Noten in einen eigenen Ordner auf dem Gerät und wähle in den Dateien „Ordner einlesen“. Unterordner werden dabei übernommen.</p></details><p class="muted small">Damit Cantoro diese Sicherung verstehen lernt, hilft eine Beschreibung ihres Aufbaus. Noten sind nicht darin, höchstens Bruchstücke von Dateinamen.</p><button class="mini">Beschreibung kopieren</button>`;
    box.querySelector('button').onclick = async (q) => { const b = q.currentTarget; b.disabled = true; b.textContent = 'Wird gelesen …'; try { const t = await (await import('./msb.js')).describe(files[0], stop.signal); try { await navigator.clipboard.writeText(t); b.textContent = 'Kopiert'; } catch (x) { const a = document.createElement('textarea'); a.className = 'nt-t'; a.rows = 7; a.value = t; b.replaceWith(a); a.select(); } } catch (x) { b.textContent = 'Nicht lesbar'; } };
  }
}
$('msBtn').onclick = msPick; $('dirBtn').onclick = () => einlesen.pickFolder(); $('twiceBtn').onclick = () => einlesen.doubles();
$('restoreInput').onchange = async (e) => {
  const f = e.target.files[0], ms = [...e.target.files].filter(isMs);
  if (ms.length) { const l = [...e.target.files]; e.target.value = ''; msImport(l); return; }
  e.target.value = '';
  if (!f) return;
  try {
    const buf = await f.arrayBuffer();
    if (isZipBuf(buf)) {
      if (senden.isPack(buf)) { await senden.openPack(buf); return; }
      if (isCantoroBackup(unzip(buf).names)) {
        if (!confirm('Sicherung wiederherstellen? Stücke, Notensatz-Tabs und Aufnahmen werden ergänzt (gleiche Stücke ersetzt), Einstellungen übernommen. Danach lädt die App neu.')) return;
        flushData();
        const r = await restoreBackup(buf);
        toast(`Wiederhergestellt: ${r.pieces} Stücke, ${r.tabs} Tabs, ${r.recordings} Aufnahmen${r.scans ? `, ${r.scans} Scans` : ''}${r.newer ? ' (Sicherung aus neuerer Cantoro-Version)' : ''} – lädt neu …`, 3000);
        reloadNow(1600);
        return;
      }
      await importChorfolio(buf); return;
    }
    const d = JSON.parse(new TextDecoder().decode(buf));
    if (d.format === 'cantoro-project' || d.cantoro) { openInTab(readProject(JSON.stringify(d))); showTab('edit'); toast('Projekt geöffnet', 1800); return; }
    if (d.app !== 'webpiano' || !Array.isArray(d.scores)) throw new Error('Keine Cantoro-Sicherung');
    if (Array.isArray(d.folders)) { for (const x of d.folders) if (!libFolders.some((y) => y.id === x.id)) libFolders.push(x); saveFolders(); }
    for (const r of d.scores) await store.put('scores', migrateRecord({ ...r, data: unb64(r.data) }));
    toast(`${d.scores.length} Stücke wiederhergestellt.`);
    renderLibrary();
  } catch (err) { toast('Laden fehlgeschlagen: ' + err.message, 5000); }
};

// drag & drop
setupOutside({
  hint: $('dropHint'), skip: () => activeTab === 'scan',
  drop: (e) => {
    const dirs = activeTab !== 'scan' && [...(e.dataTransfer.items || [])].some((i) => i.webkitGetAsEntry && (i.webkitGetAsEntry() || {}).isDirectory);
    if (dirs) { einlesen.drop(e.dataTransfer.items); return; }
    if (e.dataTransfer.files.length) { if (activeTab === 'scan') omrFiles(e.dataTransfer.files); else importFiles([...e.dataTransfer.files]); }
  },
});

// scale generator
const DE = { Cb: 'Ces', Gb: 'Ges', Db: 'Des', Ab: 'As', Eb: 'Es', Bb: 'B', F: 'F', C: 'C', G: 'G', D: 'D', A: 'A', E: 'E', B: 'H', 'F#': 'Fis', 'C#': 'Cis', 'G#': 'Gis', 'D#': 'Dis', 'A#': 'Ais' };
$('sgKey').innerHTML = SCALE_KEYS.map((k) => `<option value="${k.fifths}" ${k.fifths === 0 ? 'selected' : ''}>${DE[k.major]}-Dur / ${DE[k.minor].toLowerCase()}-Moll (${k.fifths === 0 ? 'keine' : Math.abs(k.fifths) + (k.fifths > 0 ? '♯' : '♭')})</option>`).join('');
$('sgGo').onclick = () => {
  const def = scaleExercise({ fifths: +$('sgKey').value, mode: $('sgMode').value, kind: $('sgKind').value, octaves: +$('sgOct').value });
  openScore(simpleToMusicXML(def), { id: 'gen', kind: 'gen', name: def.title });
};

// ---------------- trainer ----------------
let trainerMode = 'dash';
document.querySelectorAll('#trainerSeg .segb').forEach((b) => b.onclick = () => {
  trainerMode = b.dataset.t;
  document.querySelectorAll('#trainerSeg .segb').forEach((x) => x.classList.toggle('active', x === b));
  $('tr-read').classList.toggle('hidden', trainerMode !== 'read');
  $('tr-dash').classList.toggle('hidden', trainerMode !== 'dash');
  $('app').dataset.sub = trainerMode;
  if (trainerMode === 'dash') renderDash();
  applyKbH();
  $('tr-ear').classList.toggle('hidden', trainerMode !== 'ear');
  if (trainerMode !== 'read') stopReading();
  if (trainerMode !== 'ear') ear.stop();
});
const trHooks = {
  mark: markAll,
  ensureVisible: (ms) => followNotes(ms),
  flashWrong: (m) => kbs.forEach((k) => k.flash(m, 'wrong')),
};
const noteTrainer = new NoteTrainer({
  container: $('trSheet'), engine,
  hooks: {
    ...trHooks,
    onUpdate: ({ msg, cls }) => {
      if (msg != null) { $('trMsg').textContent = msg; $('trMsg').className = 'tr-msg ' + (cls || ''); }
      const s = noteTrainer.stats;
      const avg = s.times.length ? (s.times.reduce((a, b) => a + b, 0) / s.times.length).toFixed(1) : '–';
      $('trStats').textContent = `Richtig ${s.ok} · Falsch ${s.wrong} · Serie ${s.streak} (Rekord ${s.best}) · Ø ${avg} s`;
    },
  },
});
const stopReading = () => {
  if (!noteTrainer.active) return;
  noteTrainer.stop();
  $('trStart').textContent = 'Start';
  $('trMsg').textContent = 'Drücke „Start“ und spiele – oder singe mit Mikrofon – die angezeigte Note.';
};
noteTrainer.stats.best = +(localStorage.getItem('webpiano-best') || 0);
const syncTr = () => {
  noteTrainer.clef = $('trClef').value;
  noteTrainer.level = $('trLevel').value;
  noteTrainer.accidentals = $('trAcc').checked;
  noteTrainer.octaveStrict = $('trOct').checked;
};
['trClef', 'trLevel', 'trAcc', 'trOct'].forEach((id) => $(id).addEventListener('change', () => { syncTr(); if (noteTrainer.active) noteTrainer.next(); }));
$('trStart').onclick = async () => {
  syncTr();
  try {
    $('trStart').textContent = 'Neu starten';
    await noteTrainer.start();
    const clefMid = noteTrainer.clef === 'F' ? 48 : 64;
    followNotes([clefMid - 7, clefMid + 7]);
  } catch (e) { toast(e.message, 5000); }
};
$('trHint').onclick = () => noteTrainer.hint();
setInterval(() => { if (noteTrainer.stats.best > +(localStorage.getItem('webpiano-best') || 0)) localStorage.setItem('webpiano-best', noteTrainer.stats.best); }, 5000);

const ear = new EarTrainer({
  engine,
  hooks: {
    ...trHooks,
    onUpdate: ({ msg, cls, choices, keepChoices }) => {
      $('earMsg').textContent = msg;
      $('earMsg').className = 'tr-msg ' + (cls || '');
      if (!keepChoices) {
        $('earChoices').innerHTML = '';
        (choices || []).forEach((c) => {
          const b = document.createElement('button');
          b.className = 'btn';
          b.textContent = c.label;
          b.onclick = () => ear.choose(c.id);
          $('earChoices').appendChild(b);
        });
      }
      $('earStats').textContent = `Richtig ${ear.stats.ok} · Falsch ${ear.stats.wrong}`;
    },
  },
});
$('earIvs').innerHTML = INTERVALS.slice(1).map((n, i) => `<label><input type="checkbox" value="${i + 1}" ${ear.intervals.includes(i + 1) ? 'checked' : ''}>${n}</label>`).join('');
$('earIvs').onchange = () => {
  const v = [...$('earIvs').querySelectorAll('input:checked')].map((x) => +x.value);
  ear.intervals = v.length ? v : [7];
};
const syncEar = () => {
  ear.mode = $('earMode').value;
  ear.direction = $('earDir').value;
  ear.voiceRange = $('earRange').value.split(',').map(Number);
  const iv = ear.mode === 'interval' || ear.mode === 'singiv';
  $('earIvs').classList.toggle('hidden', !iv);
  $('earDir').classList.toggle('hidden', !iv);
  $('earRange').classList.toggle('hidden', !ear.mode.startsWith('sing'));
};
// another exercise while one is running: go on with a matching question
const earSwitch = () => { syncEar(); if (ear.q) $('earStart').onclick(); };
$('earMode').onchange = earSwitch;
$('earDir').onchange = earSwitch;
$('earRange').onchange = () => { syncEar(); localStorage.setItem('webpiano-range', $('earRange').value); };
if (localStorage.getItem('webpiano-range')) $('earRange').value = localStorage.getItem('webpiano-range');
syncEar();
$('earStart').onclick = async () => {
  syncEar();
  if (ear.mode.startsWith('sing') && !pitch.running) await setMic(true);
  ear.newQuestion();
};
$('earReplay').onclick = () => ear.play();
$('earReveal').onclick = () => ear.reveal();

// ---------------- metronome ----------------
const metro = new Metronome(engine, (b, bar, bpm, muted) => {
  [...$('mDots').children].forEach((d, i) => d.classList.toggle('on', i === b));
  $('mDots').classList.toggle('muted-bar', !!muted);
  if ($('mBpm').textContent !== String(bpm)) showBpm();
  $('mBar').textContent = `Takt ${bar + 1}${muted ? ' · stumm – weiter im Tempo!' : ''}`;
});
const ACC_CLS = ['mute', 'norm', 'acc'];
const renderDots = () => {
  $('mDots').innerHTML = metro.accents.map((a, i) => `<span data-i="${i}" class="${ACC_CLS[a]}"></span>`).join('');
};
$('mDots').onclick = (e) => {
  const i = e.target.dataset.i;
  if (i == null) return;
  metro.accents[i] = (metro.accents[i] + 2) % 3; // acc -> norm -> mute -> acc
  renderDots();
  saveMetro();
};
const TEMPO_NAMES = [[40, 'Grave'], [60, 'Largo'], [66, 'Larghetto'], [76, 'Adagio'], [108, 'Andante'], [120, 'Moderato'], [156, 'Allegro'], [176, 'Vivace'], [200, 'Presto'], [999, 'Prestissimo']];
const showBpm = () => { $('mBpm').textContent = metro.bpm; $('mBpmRange').value = metro.bpm; $('mTempoName').textContent = TEMPO_NAMES.find((t) => metro.bpm < t[0])[1]; };
const saveMetro = () => localStorage.setItem('cantoro-metro', JSON.stringify({ bpm: metro.startBpm || metro.bpm, beats: metro.beats, subdiv: metro.subdiv, accents: metro.accents, trainer: metro.trainer, gap: metro.gap, out: $('mOut').value }));
const setBpm = (v) => { metro.setBpm(v); showBpm(); saveMetro(); };
document.querySelectorAll('[data-bpm]').forEach((b) => b.onclick = () => setBpm(metro.bpm + +b.dataset.bpm));
$('mBpmRange').oninput = (e) => setBpm(+e.target.value);
$('mBeats').onchange = (e) => { metro.setBeats(+e.target.value); renderDots(); saveMetro(); };
$('mSub').onchange = (e) => { metro.subdiv = +e.target.value; saveMetro(); };
$('mTap').onclick = () => setBpm(metro.tap());
$('mOut').closest('label').classList.toggle('hidden', !canVibrate());
$('mOut').onchange = () => { metro.mode($('mOut').value); if (metro.vib && !metro.running) try { navigator.vibrate(70); } catch (e) { /* ignore */ } saveMetro(); };
const syncMetroOpts = () => {
  metro.trainer = { on: $('mTrainer').checked, step: +$('mTrStep').value || 2, every: +$('mTrEvery').value || 4, target: +$('mTrTarget').value || 140 };
  metro.gap = { on: $('mGap').checked, play: +$('mGapPlay').value || 2, mute: +$('mGapMute').value || 2 };
  saveMetro();
};
['mTrainer', 'mTrStep', 'mTrEvery', 'mTrTarget', 'mGap', 'mGapPlay', 'mGapMute'].forEach((id) => $(id).addEventListener('change', syncMetroOpts));
$('mStart').onclick = () => {
  syncMetroOpts();
  if (metro.running) { metro.stop(); showBpm(); $('mStart').textContent = 'Start'; $('mBar').textContent = ''; [...$('mDots').children].forEach((d) => d.classList.remove('on')); }
  else { metro.start(); $('mStart').textContent = 'Stopp'; }
};
try { // as it was the last time
  const m = JSON.parse(localStorage.getItem('cantoro-metro') || 'null');
  if (m) {
    metro.setBpm(m.bpm); metro.setBeats(m.beats || 4); metro.subdiv = m.subdiv || 1;
    if (m.accents && m.accents.length === metro.beats) metro.accents = m.accents;
    $('mBeats').value = metro.beats; $('mSub').value = metro.subdiv; if (/^(both|vib)$/.test(m.out || '')) { $('mOut').value = m.out; metro.mode(m.out); }
    const t = m.trainer || {}, g = m.gap || {};
    $('mTrainer').checked = !!t.on; $('mTrStep').value = t.step || 2; $('mTrEvery').value = t.every || 4; $('mTrTarget').value = t.target || 140;
    $('mGap').checked = !!g.on; $('mGapPlay').value = g.play || 2; $('mGapMute').value = g.mute || 2;
  }
} catch (e) { /* ignore */ }
showBpm();
renderDots();

// ---------------- MIDI ----------------
// ----- MIDI keyboard -----
let midiSoft = false;
midi.opt = () => ({ device: settings.midiDev || '', channel: +settings.midiCh || 0, curve: settings.midiCurve || 'normal', octave: +settings.midiOct || 0 });
midi.cb = {
  note: (m, v, on) => (on ? userDown(m, midiSoft ? v * 0.6 : v, true) : userUp(m, true)),
  pedal: (on) => { setPedal(on); $('midiPedalLed').classList.toggle('on', on); },
  soft: (on) => { midiSoft = on; },
  sw: (k) => midiSwitch(k),
  allOff: () => { for (const m of [...held.keys()]) userUp(m, true); },
  status: (txt, inputs) => {
    $('midiStatus').textContent = txt;
    const sel = $('sMidiDev'), cur = settings.midiDev || '';
    sel.innerHTML = '<option value="">Alle angeschlossenen Geräte</option>' + inputs.map((i) => `<option value="${esc(i.id)}">${esc(i.name)}</option>`).join('') + (cur && !inputs.some((i) => i.id === cur) ? `<option value="${esc(cur)}">(nicht angeschlossen)</option>` : '');
    sel.value = cur;
    $('midiBtn').innerHTML = `${ico('plug')} ${midi.access ? 'Neu suchen' : 'Verbinden'}`;
    if (inputs.length && settings.midiAuto == null) { settings.midiAuto = true; saveSettings(); $('sMidiAuto').checked = true; }
  },
  monitor: (i) => { $('midiMon').textContent = `${noteName(i.midi, settings.naming)} · Anschlag ${i.vel} · Kanal ${i.ch} · ${i.dev}`; },
};
$('midiBtn').onclick = () => connectMidi(false);
$('midiGoSettings').onclick = () => { navTo('settings'); setTimeout(() => $('midiCard').scrollIntoView({ block: 'start', behavior: 'smooth' }), 120); };
$('sMidiCh').innerHTML = '<option value="0">Alle Kanäle</option>' + Array.from({ length: 16 }, (_, i) => `<option value="${i + 1}">Kanal ${i + 1}</option>`).join('');
$('sMidiCh').value = String(settings.midiCh || 0);
$('sMidiCurve').value = settings.midiCurve || 'normal';
$('sMidiOct').value = String(settings.midiOct || 0);
$('sMidiLocal').checked = settings.midiLocal !== false;
$('sMidiAuto').checked = !!settings.midiAuto;
const midiSet = (k, v) => { midi.cb.allOff(); settings[k] = v; saveSettings(); };
$('sMidiDev').onchange = (e) => midiSet('midiDev', e.target.value);
$('sMidiCh').onchange = (e) => midiSet('midiCh', +e.target.value);
$('sMidiCurve').onchange = (e) => midiSet('midiCurve', e.target.value);
$('sMidiOct').onchange = (e) => midiSet('midiOct', +e.target.value);
$('sMidiLocal').onchange = (e) => midiSet('midiLocal', e.target.checked);
$('sMidiAuto').onchange = (e) => midiSet('midiAuto', e.target.checked);
if (!midiSupported()) { $('midiStatus').textContent = 'Dieser Browser kann kein Web-MIDI (iPhone/iPad). Chrome oder Edge am PC, Mac oder Android nutzen.'; $('midiBtn').disabled = true; }
else if (settings.midiAuto) connectMidi(true);

// ---------------- settings panel ----------------
$('sVol').value = settings.volume * 100;
$('sVol').oninput = (e) => { settings.volume = e.target.value / 100; engine.setVolume(settings.volume); saveSettings(); };
$('sAudioPerf').value = settings.audioPerf || 'auto';
$('sAudioPerf').onchange = (e) => { settings.audioPerf = e.target.value; saveSettings(); toast('Wird beim nächsten Start von Cantoro wirksam (oben ↻ Neu laden).', 3200); };
$('sRoom').innerHTML = Object.entries(ROOMS).map(([k, r]) => `<option value="${k}">${r.name}</option>`).join(''); $('sRoom').value = settings.room || 'std'; $('sRoom').onchange = (e) => { settings.room = e.target.value; saveSettings(); roomIn(); orchPlay(null, 60); };
$('sRev').value = settings.reverb * 100;
$('sRev').oninput = (e) => { settings.reverb = e.target.value / 100; engine.setReverb(settings.reverb); saveSettings(); };
$('sVelY').checked = settings.velY;
$('sVelY').onchange = (e) => { settings.velY = e.target.checked; kbs.forEach((k) => { k.velocityByY = settings.velY; }); saveSettings(); };
$('sTranspose').innerHTML = Array.from({ length: 25 }, (_, i) => i - 12).map((v) => `<option value="${v}">${v > 0 ? '+' : ''}${v} Halbtöne</option>`).join('');
$('sTranspose').onchange = (e) => setTranspose(+e.target.value);
$('sKeysL').oninput = (e) => { settings.keysL = +e.target.value; if (!isPortrait()) kbs.forEach((k) => k.setVisibleKeys(settings.keysL)); syncKeysUI(); saveSettings(); };
$('sKeysP').oninput = (e) => { settings.keysP = +e.target.value; if (isPortrait()) kbs.forEach((k) => k.setVisibleKeys(settings.keysP)); syncKeysUI(); saveSettings(); };
$('sKbH').oninput = (e) => { settings.kbH = +e.target.value; applyKbH(); saveSettings(); };
$('sKbHPlay').oninput = (e) => { settings[playKey()] = +e.target.value; applyKbH(); saveSettings(); };
$('sPedal').value = settings.pedalMode;
$('sPedal').onchange = (e) => { settings.pedalMode = e.target.value; saveSettings(); };
// tuning
const PCN = ['C', 'Cis/Des', 'D', 'Dis/Es', 'E', 'F', 'Fis/Ges', 'G', 'Gis/As', 'A', 'Ais/B', 'H'];
$('sTemper').innerHTML = TEMPERAMENTS.map((t) => `<option value="${t.id}">${t.name}</option>`).join('');
$('sTemperRoot').innerHTML = PCN.map((n, i) => `<option value="${i}">${n}</option>`).join('');
$('a4Presets').innerHTML = [415, 430, 435, 440, 442, 443, 466].map((f) => `<button class="mini" data-a4="${f}">${f}</button>`).join('');
function applyTuning() {
  engine.setTuning({ a4: settings.a4, temperament: settings.temper, root: settings.temperRoot });
  pitch.a4 = settings.a4;
  $('sA4').value = settings.a4;
  $('sTemper').value = settings.temper;
  $('sTemperRoot').value = settings.temperRoot;
  document.querySelectorAll('[data-a4]').forEach((b) => b.classList.toggle('active', +b.dataset.a4 === settings.a4));
  saveSettings();
}
$('sA4').onchange = (e) => { settings.a4 = Math.max(380, Math.min(480, +e.target.value || 440)); applyTuning(); };
$('a4Presets').onclick = (e) => { if (e.target.dataset.a4) { settings.a4 = +e.target.dataset.a4; applyTuning(); } };
$('sTemper').onchange = (e) => { settings.temper = e.target.value; applyTuning(); };
$('sTemperRoot').onchange = (e) => { settings.temperRoot = +e.target.value; applyTuning(); };
$('sLabels').value = settings.labels;
$('sLabels').onchange = (e) => applyLabels(e.target.value);
$('sNaming').value = settings.naming;
$('sNaming').onchange = (e) => { settings.naming = e.target.value; kbs.forEach((k) => k.updateLabels()); saveSettings(); updateKbInfo(); };
$('sDual').checked = settings.dual;
$('sRows').checked = settings.rowsLinked !== false;
$('sRows').onchange = (e) => { settings.rowsLinked = e.target.checked; saveSettings(); buildKeyboards(); };
$('sDual').onchange = (e) => { settings.dual = e.target.checked; $('qDual').checked = settings.dual; saveSettings(); buildKeyboards(); };
$('sFollow').checked = settings.follow;
$('sFollow').onchange = (e) => { settings.follow = e.target.checked; saveSettings(); };
const dayLight = matchMedia('(prefers-color-scheme: light)');
$('sTheme').value = settings.theme;
$('sTheme').onchange = (e) => { settings.theme = e.target.value; applyTheme(); saveSettings(); };
function applyTheme() {
  const t = settings.theme === 'auto' ? (dayLight.matches ? 'light' : 'dark') : settings.theme;
  document.documentElement.dataset.theme = t;
  document.querySelector('meta[name=theme-color]').content = t === 'light' ? '#ffffff' : '#14151c';
}
dayLight.addEventListener?.('change', () => { if (settings.theme === 'auto') applyTheme(); });

const playKey = () => (reader.on() ? (isPortrait() ? 'kbHNotenP' : 'kbHNoten') : isPortrait() ? 'kbHPlayP' : 'kbHPlay');
// phones upright in the score tab: a lower keyboard of its own, so the notes keep room
// (the editor gets one too: its toolbars already take a lot of the height)
const scoreKbKey = () => (isPhone && isPortrait() && activeTab === 'score' ? 'kbHScoreP' : isPhone && isPortrait() && activeTab === 'edit' ? 'kbHEditP' : 'kbH');
function applyKbH() {
  const v = activeTab === 'play' ? settings[playKey()] : settings[scoreKbKey()];
  document.documentElement.style.setProperty('--kb-h', v + '%');
  fitKb();
  $('sKbH').value = settings.kbH; $('sKbHv').textContent = settings.kbH + '%';
  $('sKbHPlay').value = settings[playKey()]; $('sKbHPlayv').textContent = settings[playKey()] + '%';
}
// Noten: while the keyboard still has its default height, the sheet gets its share first – the keys
// shrink (phones held sideways: fold away) as far as toolbars and window leave no room. A height set by hand wins.
let autoFold = false;
function fitKb() {
  const app = $('app'), notes = activeTab === 'score' || activeTab === 'edit' || activeTab === 'voice';
  if (autoFold) { app.classList.remove('folded'); autoFold = false; syncFold(); }
  if (!notes || pianoMode || app.classList.contains('folded') || settings[scoreKbKey()] !== DEFAULTS[scoreKbKey()]) return;
  const bar = document.querySelector(activeTab === 'score' ? '#tab-score .score-toolbar' : activeTab === 'edit' ? '#tab-edit .ed-bar' : '#tab-voice .tuner-card');
  const total = $('panels').offsetHeight + $('piano').offsetHeight, kb = $('piano').offsetHeight;
  if (!bar || !bar.offsetHeight || !kb) return;
  const room = total - bar.offsetHeight - 12, want = Math.max(150, window.innerHeight * 0.36);
  if (room - kb >= want) return;
  const min = isPhone ? 130 : 170;
  if (!inNotes() && isPhone && !isPortrait() && room - min < 100 && !settings.kbOpenL) { app.classList.add('folded'); autoFold = true; syncFold(); return; }
  document.documentElement.style.setProperty('--kb-h', Math.round(Math.min(kb, Math.max(min, room - want))) + 'px');
}
function setKbH(v) {
  if (activeTab === 'play') settings[playKey()] = Math.max(30, Math.min(92, v));
  else settings[scoreKbKey()] = Math.max(15, Math.min(75, v));
  applyKbH();
  saveSettings();
}

// resizer
(() => {
  const r = $('resizer');
  let drag = null;
  // a long press must not open the browser's context menu / text selection
  r.addEventListener('contextmenu', (e) => e.preventDefault());
  $('piano').addEventListener('contextmenu', (e) => { if (!e.target.closest('input, textarea')) e.preventDefault(); });
  // the grip and the empty space of the key toolbar both resize. Every touch there is claimed
  // (no browser gesture): pulling down must never start the browser's pull-to-refresh
  const bar = document.querySelector('#piano .kb-bar');
  const free = (e) => e.currentTarget === r || !e.target.closest('button, input, select, .kb-btn');
  for (const el of [r, bar]) {
    el.addEventListener('touchstart', (e) => { if (free(e)) e.preventDefault(); }, { passive: false });
    el.addEventListener('touchmove', (e) => { if (drag || el === r) e.preventDefault(); }, { passive: false });
    el.addEventListener('pointerdown', (e) => {
      if (!free(e) || pianoMode) return;
      e.preventDefault();
      drag = { y: e.clientY, h: activeTab === 'play' ? settings[playKey()] : ($('piano').offsetHeight / window.innerHeight) * 100, el, moved: false };
      el.setPointerCapture(e.pointerId); r.classList.add('drag');
    });
    el.addEventListener('pointermove', (e) => {
      if (!drag || drag.el !== el) return;
      const dy = drag.y - e.clientY;
      if (Math.abs(dy) > 4) drag.moved = true;
      if (drag.moved) setKbH(drag.h + (dy / window.innerHeight) * 100);
    });
    // a tap on the grip (no drag) switches between a big and a half-height keyboard –
    // works even where the browser takes vertical swipes for itself
    el.addEventListener('pointerup', () => {
      if (drag && !drag.moved && drag.el === r) {
        const big = activeTab === 'play' ? 75 : 50, small = activeTab === 'play' ? 45 : 30;
        setKbH(drag.h >= (big + small) / 2 ? small : big);
      }
      end();
    });
    el.addEventListener('pointercancel', () => end());
  }
  // while dragging, no touch movement anywhere may reach the browser (pull-to-refresh)
  document.addEventListener('touchmove', (e) => { if (drag) e.preventDefault(); }, { passive: false, capture: true });
  function end() { if (!drag) return; drag = null; r.classList.remove('drag'); if (score.steps.length && activeTab === 'score') { score.lastWidth = -1; } }
})();

// fullscreen
async function toggleFullscreen(force, lock = true) {
  const on = force != null ? force : !document.fullscreenElement;
  try {
    if (on && !document.fullscreenElement) {
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      if (lock) try { await screen.orientation.lock('landscape'); } catch (e) { /* not supported */ }
    } else if (!on && document.fullscreenElement) {
      try { screen.orientation.unlock(); } catch (e) { /* ignore */ }
      await document.exitFullscreen();
    }
  } catch (e) { if (force == null) toast('Vollbild wird hier nicht unterstützt. Tipp: Cantoro als App installieren.'); }
}

// ---------------- piano-only mode ----------------
// (pianoMode is declared near the top: used by buildKeyboards)
let pmPrevTab = 'play';
// Going back ourselves takes a moment. Whatever was opened meanwhile must not be taken for a press of the back key
let ownBacks = 0;
function ownBack() { ownBacks++; history.back(); }
// The back key closes one thing at a time: menu, window, file browser. Only with nothing open it leaves the app.
// Topmost first: [element, how to close it]
const hideEl = (id) => () => $(id).classList.add('hidden');
const LAYERS = [
  ['#demoDlg', () => document.querySelector('#demoDlg [data-x]').click()], ['#coRun', () => coach.close()], ['#handbuch', () => hb.back()], ['#popMenu', () => closePop()], ['#dtMenu', hideEl('dtMenu')], ['#edCtx', () => closeEdCtx()], ['#cmdPal', () => closeCmd()],
  ['.lib-dlg', () => { const d = [...document.querySelectorAll('.lib-dlg')].pop(), x = d.querySelector('[data-x]'); if (x) x.click(); else d.remove(); }],
  ['#menu', () => openMenu(false)], ['#help', () => toggleHelp(false)], ['#verDlg', () => closeVersions()], ['#a2n', () => $('a2nX').click()], ['#edNewDlg', hideEl('edNewDlg')],
  ['#edKeyDlg', () => closeKeyDlg()], ['.ln-dlg', () => document.querySelector('.ln-dlg [data-x]').click()], ['.pgx-dlg', () => document.querySelector('.pgx-dlg [data-x]').click()], ['#edProps', () => openProps(false)], ['#docView.edit', () => docView.setEdit(false)], ['#docView.stage', () => (docView.over ? docView.setOver(false) : docView.perf ? docView.setPerf(false) : singHome())], ['#viewMenu', () => viewMenu(false)], ['#moreRow', () => showOpts(false)],
  ['#library', hideEl('library'), () => activeTab !== 'sing' && score.steps.length > 0],
];
const openLayers = () => LAYERS.filter(([q, , on]) => { const e = document.querySelector(q); return e && !e.classList.contains('hidden') && e.getClientRects().length && (!on || on()); });
const backWant = () => (!$('omr').classList.contains('hidden') ? 'om' : pianoMode ? 'pm' : scoreFocus ? 'sf' : '');
/** One entry in the history for every open layer, none for closed ones. */
function layerSync() {
  if (ownBacks) return;
  const st = history.state || {}, n = openLayers().length, have = st.ly || 0;
  if (n > have) { for (let k = have + 1; k <= n; k++) history.pushState({ ly: k }, ''); } else if (have > n) { ownBacks++; history.go(n - have); }
}
for (const t of ['click', 'keyup']) document.addEventListener(t, () => { setTimeout(layerSync, 30); setTimeout(layerSync, 500); }, true);
function setPianoMode(on) {
  if (on === pianoMode) return;
  pianoMode = on;
  $('app').classList.toggle('pianomode', on);
  if (on) {
    pmPrevTab = activeTab;
    if (activeTab !== 'play') showTab('play');
    $('app').classList.remove('folded');
    history.pushState({ pm: 1 }, '');
    // tablets / computers: only fill the window. No orientation lock: upright shows two keyboards
    // stacked, sideways one wide keyboard – it switches as the phone is turned
    if (isPhone) toggleFullscreen(true, false);
  } else {
    if (history.state && history.state.pm) ownBack();
    if (isPhone) toggleFullscreen(false);
    if (pmPrevTab !== 'play') showTab(pmPrevTab);
  }
  $('pmDual').classList.toggle('on', settings.dual);
  setTimeout(() => { if (isPortrait() && !settings.dual) buildKeyboards(); else showKeys(currentKeys()); }, 80);
}
// the way back into the fullscreen, right on the piano: keys-only view, or (when the system ended the
// real fullscreen while the keys-only view stayed) the real fullscreen again
$('kbFull').onclick = () => { if (!pianoMode) setPianoMode(true); else toggleFullscreen(true, false); };
const syncFull = () => $('app').classList.toggle('realfull', !!document.fullscreenElement || !document.fullscreenEnabled || !isPhone);
document.addEventListener('fullscreenchange', syncFull); syncFull();
// closing with ✕ stays on the piano (back gesture still returns to where you came from)
$('pmExit').onclick = () => { pmPrevTab = 'play'; setPianoMode(false); };
$('pmDual').onclick = () => { settings.dual = !settings.dual; $('sDual').checked = $('qDual').checked = settings.dual; $('pmDual').classList.toggle('on', settings.dual); saveSettings(); buildKeyboards(); };
window.addEventListener('popstate', () => {
  if (ownBacks > 0) {
    ownBacks--; const st = history.state || {}, want = backWant();
    if (!ownBacks && want && !st[want] && !st.ly) history.pushState({ [want]: 1 }, '');
    layerSync();
    return;
  }
  const top = openLayers()[0];
  if (top) { top[1](); setTimeout(layerSync, 30); return; }
  if (!$('omr').classList.contains('hidden')) { // one step back: corners, camera, then the window itself
    if (scanCmp) { scanShut(); history.pushState({ om: 1 }, ''); return; }
    if (omr.crop || omr.stream || $('omr').classList.contains('omr-opening')) { if (omr.crop) omrCropEnd(); else $('omrCamEnd').onclick(); history.pushState({ om: 1 }, ''); } else { omr.byBack = true; omrOpen(false); omr.byBack = false; }
    return;
  }
  if (pianoMode) setPianoMode(false); if (scoreFocus) setScoreFocus(false);
});

// ---------------- practice fullscreen: only the score and the piano ----------------
// long rest in the voices that are heard: offer a button to jump to one bar before the next entry
function syncSkipRest() {
  const r = score.steps.length ? score.restSkipTarget() : null;
  $('skipRestBtn').classList.toggle('hidden', !r);
  if (r) put($('skipRestTxt'), `${r.bars} Takte · weiter bei Takt ${score.steps[r.end] ? score.steps[r.end].meas + 1 : score.measureCount}`);
}
$('skipRestBtn').onclick = (e) => { e.stopPropagation(); if (score.skipRest()) syncSkipRest(); };
// ----- lock screen / notification controls while a piece plays (Media Session) -----
// Android shows them only for a playing <audio> element, so a silent loop runs alongside the Web Audio output.
let mediaEl = null, scanKeys = false; // scanKeys: the entry shows the reading of pages, its buttons stop it and go on
function silentWav(sec = 10, rate = 8000) {
  const n = sec * rate, b = new ArrayBuffer(44 + n), v = new DataView(b);
  const w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true);
  new Uint8Array(b, 44).fill(128);
  return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
}
function syncMediaSession() {
  if (!('mediaSession' in navigator) || !/Android/i.test(navigator.userAgent)) return;
  const ms = navigator.mediaSession;
  if (score.playing) {
    if (!mediaEl) { mediaEl = new Audio(silentWav()); mediaEl.loop = true; mediaEl.volume = 0.01; }
    scanKeys = false; if (mediaEl.paused) mediaEl.play().catch(() => {});
    try {
      ms.metadata = new MediaMetadata({
        title: (currentPiece && currentPiece.name) || score.title || 'Cantoro',
        artist: `Takt ${score.currentMeasure()} / ${score.measureCount} · ${$('tempoPct').textContent}`,
        album: 'Cantoro – Üben',
        artwork: [{ src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }],
      });
    } catch (e) { /* ignore */ }
    ms.playbackState = 'playing';
  } else {
    if (mediaEl && !mediaEl.paused) mediaEl.pause();
    if (waking()) { wakeAgain(); return; } if (score.steps.length) ms.playbackState = 'paused';
  }
}
if ('mediaSession' in navigator) {
  const ms = navigator.mediaSession;
  const act = (a, f) => { try { ms.setActionHandler(a, f); } catch (e) { /* not supported */ } };
  act('play', () => { if (scanKeys) { if (!omr.busy) omrRead(); return; } if (!score.playing && score.steps.length) $('playBtn').click(); });
  act('pause', () => { if (!score.playing && waking()) { omrHalt(); return; } if (score.playing) $('playBtn').click(); });
  act('stop', () => { if (!score.playing && waking()) { omrHalt(); return; } score.stop(); });
  act('previoustrack', () => score.steps.length && score.stepBar(-1));
  act('nexttrack', () => score.steps.length && score.stepBar(1));
}
let fbIdleT = null;
function fbWake() {
  $('app').classList.remove('fb-idle');
  clearTimeout(fbIdleT);
  if (scoreFocus && score.playing) fbIdleT = setTimeout(() => $('app').classList.add('fb-idle'), 2500);
}
function setScoreFocus(on) {
  if (on === scoreFocus) return;
  if (on && !score.steps.length) { toast('Bitte zuerst ein Stück öffnen.'); return; }
  scoreFocus = on;
  $('app').classList.toggle('scorefocus', on);
  if (on) {
    if (activeTab !== 'score') showTab('score');
    viewMenu(false);
    history.pushState({ sf: 1 }, '');
    toggleFullscreen(true, false);
    toast('Übe-Vollbild – Esc oder ✕ beendet', 1800);
  } else {
    if (history.state && history.state.sf) ownBack();
    toggleFullscreen(false);
    $('app').classList.remove('fb-idle');
  }
  syncFocusBar();
  placeFocusBar();
  fbWake();
}
function syncFocusBar() {
  $('fbPlay').innerHTML = ico(score.playing ? 'pause' : 'play');
  $('fbPlay').classList.toggle('on', score.playing);
  $('fbBar').innerHTML = score.steps.length ? `<span>Takt </span>${score.currentMeasure()} / ${score.measureCount}` : '';
}
function barNow() { const n = $('fbBar').lastChild, v = `${score.currentMeasure()} / ${score.measureCount}`; if (n && n.nodeType === 3) { if (n.data !== v) n.data = v; } else syncFocusBar(); } // which bar the player is at, in the floating row of buttons
const fbKey = () => (scoreFocus ? 'fbPos' : 'uePos'); // the fullscreen and the simple view each keep a place of their own
// the bar can be dragged anywhere over the score; the place is kept as a share of the free room, so it
// also fits after turning the phone
function placeFocusBar() {
  const b = $('focusBar'), a = b.parentElement, p = settings[fbKey()];
  if (!b.offsetWidth) return;
  const w = a.clientWidth - b.offsetWidth, h = a.clientHeight - b.offsetHeight, pill = $('viewPill').offsetWidth;
  a.style.setProperty('--fbh', b.offsetHeight + 'px'); 
  // without a place of its own: bottom centre, where the sheet is empty most of the time
  const x = Math.round(p ? Math.max(0, w) * p.x : scoreFocus || w < pill + 34 ? Math.max(0, w) / 2 : Math.min(w / 2, w - pill - 26)), lane = a.querySelector('.mit-lane:not(.hidden)'), top = lane ? lane.offsetHeight + 6 : 0, y = Math.round(Math.max(Math.min(top, Math.max(0, h)), p ? h * p.y : h - 10)); // never behind the lane of the singer
  a.style.setProperty('--fbo', a.clientHeight - y + 8 + 'px'); a.classList.toggle('fb-over', !scoreFocus && y + b.offsetHeight > a.clientHeight - 64 && x + b.offsetWidth > a.clientWidth - pill - 18);
  Object.assign(b.style, { left: x + 'px', top: y + 'px', bottom: 'auto' });
  document.documentElement.style.setProperty('--uep', Math.round(innerHeight - a.getBoundingClientRect().bottom + b.offsetHeight + (a.classList.contains('fb-over') ? 74 : 22)) + 'px'); // Toro speaks above it
}
{
  const b = $('focusBar'); let d = null;
  b.addEventListener('pointerdown', (e) => { if (e.button || e.target.closest('input')) return; d = { id: e.pointerId, x: e.clientX, y: e.clientY, l: b.offsetLeft, t: b.offsetTop, on: false }; });
  window.addEventListener('pointermove', (e) => {
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.on) { if (Math.hypot(dx, dy) < 7) return; d.on = true; b.classList.add('drag'); try { b.setPointerCapture(d.id); } catch (err) { /* gone */ } }
    const a = b.parentElement, w = Math.max(1, a.clientWidth - b.offsetWidth), h = Math.max(1, a.clientHeight - b.offsetHeight);
    settings[fbKey()] = { x: Math.max(0, Math.min(1, (d.l + dx) / w)), y: Math.max(0, Math.min(1, (d.t + dy) / h)) };
    placeFocusBar(); fbWake();
  });
  const end = (e) => { if (!d || e.pointerId !== d.id) return; if (d.on) { b.classList.remove('drag'); saveSettings(); d.moved = true; b.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => b.removeEventListener('click', stop, true), 60); } d = null; };
  const stop = (e) => { e.stopPropagation(); e.preventDefault(); }; // letting go over a button presses nothing
  window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
  $('fbGrip').ondblclick = () => { delete settings[fbKey()]; saveSettings(); placeFocusBar(); };
  new ResizeObserver(placeFocusBar).observe(b.parentElement); new ResizeObserver(placeFocusBar).observe(document.querySelector('.mit-lane'));
  new ResizeObserver(placeFocusBar).observe(b);
}
$('miniBtn').onclick = () => mini.show(); $('miniBtn').classList.toggle('on', mini.on()); $('focusBtn').onclick = () => setScoreFocus(true);
$('fbExit').onclick = () => setScoreFocus(false);
$('fbPlay').onclick = () => { $('playBtn').click(); fbWake(); };
$('fbPrev').onclick = () => { $('prevBar').click(); fbWake(); };
$('fbNext').onclick = () => { $('nextBar').click(); fbWake(); };
$('fbKeys').onclick = () => { $('kbFold').click(); placeFocusBar(); fbWake(); };
['pointermove', 'pointerdown'].forEach((ev) => $('osmd').addEventListener(ev, () => { if (scoreFocus) fbWake(); }, { passive: true }));
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && scoreFocus && !pianoMode) setScoreFocus(false); });

// ---------------- menu ----------------
const TITLES = { sing: 'Noten', edit: 'Editor · Notensatz', play: 'Klavier', score: 'Üben', scan: 'Editor · Noten erkennen', voice: 'Gesangscoach', trainer: 'Training', tools: 'Metronom', settings: 'Einstellungen', guitar: 'Gitarre', drums: 'Schlagzeug', pads: 'Pad-Pult', arrange: 'Editor · Arrangieren', audio: 'Editor · Audio', tune: 'Stimmgerät' };
function openMenu(on) {
  $('menu').classList.toggle('hidden', !on);
  if (on) {
    const at = $('tabMore').getBoundingClientRect(); $('menu').style.setProperty('--mx', (at.width ? Math.max(8, Math.min(at.left, innerWidth - 340)) : 8) + 'px'); // under its entry
    $('mlMic').textContent = pitch.running ? 'Mikrofon ausschalten' : 'Mikrofon einschalten';
    // only what has no button on the screen right now
    const seen = (q) => { const e = document.querySelector(q), r = e && e.getClientRects()[0]; return !!r && r.width > 0 && getComputedStyle(e).visibility !== 'hidden'; };
    document.querySelectorAll('#menu [data-dup]').forEach((e) => e.classList.toggle('hidden', seen(e.dataset.dup)));
    document.querySelectorAll('#menu .menu-sec').forEach((h) => { const n = h.nextElementSibling; h.classList.toggle('hidden', n.classList.contains('hidden') || (n.classList.contains('menu-list') && !n.querySelector('.ml:not(.hidden)'))); });
  }
}
// Loading the page anew: only after a question while notes are open. The browser's own reload (F5, its button) asks with a dialog of the browser
let leaving = false;
function reloadNow(ms = 0) {
  leaving = true; saveSession(); let done = false; const go = () => { if (!done) { done = true; setTimeout(() => location.reload(), ms); } };
  if (updWait && updWait.postMessage) { navigator.serviceWorker.addEventListener('controllerchange', go); updWait.postMessage('jetzt'); setTimeout(go, 3000); } else go(); // the version that waits takes over first
}
/** what would be interrupted: a text for the question, '' = nothing is open */
function openNow() {
  if (omr.busy) return 'Die Erkennung läuft noch und wird unterbrochen.'; if (!$('library').classList.contains('hidden')) return '';
  const m = docs ? docs.meta[docs.active] || {} : {};
  if (activeTab === 'sing') return docView.open_ && slot() ? `„${slotName()}“ ist gerade geöffnet.` : '';
  if (activeTab === 'edit') return docBlank() ? '' : `„${editor.sc.title || 'Ohne Titel'}“ ist gerade in Bearbeitung.${m.dirty ? ' Deine Änderungen bleiben im Tab, sind aber noch nicht in den Dateien gespeichert.' : ''}`;
  if (activeTab === 'score') return score.steps.length ? `„${(currentPiece && currentPiece.name) || 'Das Stück'}“ ist gerade geöffnet.` : '';
  if (activeTab === 'scan') return omr.pages && omr.pages.length ? 'Auf der Seite „Noten erkennen“ liegen noch Blätter.' : '';
  if (activeTab === 'play') return reader.name() ? `„${reader.name()}“ liegt gerade am Klavier.` : '';
  if (activeTab === 'audio') return ton ? ton.state() : ''; if (activeTab === 'arrange') return docBlank() ? '' : 'Du arrangierst gerade ein Stück.'; return '';
}
function reloadApp() {
  const go = () => { $('ptr').className = 'ptr show ready spin'; reloadNow(120); }, why = openNow(); if (!why) { go(); return; } if (document.querySelector('.rl-dlg')) return;
  const d = libDialog('Seite neu laden?', `<p>${esc(why)}</p><p class="muted small">Danach geht es an derselben Stelle weiter.</p>`, go); d.classList.add('rl-dlg'); d.querySelector('[data-ok]').textContent = 'Neu laden'; d.querySelector('[data-x]').focus();
}
addEventListener('beforeunload', (e) => { if (leaving) return; let why = ''; try { why = openNow(); } catch (err) { /* still starting */ } if (why) { saveSession(); e.preventDefault(); e.returnValue = ''; } });
import('./umstellen.js').then((U) => U.setupOrder({ boxes: [$('toolsBar'), document.querySelector('#menu .menu-tools')], get: () => settings.toolOrder, set: (l) => { settings.toolOrder = l; saveSettings(); } })).catch(() => {});
$('tabMore').onclick = () => openMenu($('menu').classList.contains('hidden'));
$('bnMore').onclick = () => openMenu(true);
$('reloadBtn').onclick = () => reloadApp();
$('menu').onclick = async (e) => {
  if (e.target.id === 'menu' || e.target.closest('[data-close]')) { openMenu(false); return; }
  const t = e.target.closest('[data-tab]');
  if (t) { openMenu(false); navTo(t.dataset.tab); return; }
  const a = e.target.closest('[data-act]');
  if (!a) return;
  openMenu(false);
  switch (a.dataset.act) {
    case 'find': openCmd(); break;
    case 'piano': setPianoMode(true); break;
    case 'mic': setMic(!pitch.running); break;
    case 'fs': toggleFullscreen(); break;
    case 'stop': stopEverything(); break;
    case 'install': doInstall(); break;
    case 'help': toggleHelp(true); break;
    case 'manual': openManual(); break;
    case 'legal': openLegal(); break;
    case 'easy': easySwitch(!easy()); break;
    case 'tour': runTour(); break;
    case 'demos': gallery(ico); break;
    case 'reload': reloadApp(); break;
    default:
  }
};

// ---------------- microphone input (pitch) ----------------
const pitch = new PitchInput();
pitch.past = pastSpeaker(engine, () => activeTab === 'score'); // in Üben the app plays along
pitch.a4 = settings.a4;
async function setMic(on) {
  if (on && !pitch.running) {
    try {
      await engine.init();
      await pitch.start(() => engine.ctx);
    } catch (e) { toast('Mikrofon nicht verfügbar: ' + e.message, 5000); }
  } else if (!on && pitch.running) pitch.stop();
}
pitch.on((ev) => {
  if (ev.type === 'state') {
    $('micBtn').classList.toggle('on', ev.running);
    $('vMic').innerHTML = ev.running ? ico('stop') + ' Mikrofon stoppen' : ico('mic') + ' Mikrofon starten';
    $('vMic').classList.toggle('primary', !ev.running);
    score.singInput = ev.running;
    $('singLive').classList.toggle('hidden', !ev.running);
    if (!ev.running) kbs.forEach((k) => k.clearMarks('sing'));
    return;
  }
  if (ev.type === 'pitch') { onPitchFrame(ev); return; }
  if (ev.type === 'noteon') {
    markAll(ev.midi, 'sing', true);
    if (settings.follow && activeTab !== 'play') followNotes([ev.midi]);
    // not the app's own notes from the speaker – in the warm-up only the notes to be sung
    if (!(engine.autoUntil > engine.now) || (wu.running && wu.target && engine.now >= wu.target.from && wuNote(ev.midi) != null)) trackRange(ev.midi);
    routeSung(ev.midi);
    plog.activity();
    if (wu.running) wuSung(ev.midi);
    if (activeTab === 'edit' && !(engine.autoUntil > engine.now)) editor.noteOn(ev.midi - settings.transpose, 'mic');
  } else if (ev.type === 'noteoff') { markAll(ev.midi, 'sing', false); if (activeTab === 'edit') editor.noteOff(ev.midi - settings.transpose, 'mic'); }
});
$('micBtn').onclick = () => setMic(!pitch.running);
// ================= tempo detection (metronome) =================
const beat = new BeatDetector();
let beatBpm = null, beatMul = 1, beatFlash = 0;
async function startListen() {
  await setMic(true);
  if (!pitch.running) return;
  beatMul = 1; beatBpm = null;
  beat.start(engine.ctx, pitch.src);
  $('mListenBox').classList.remove('hidden');
  $('mListen').classList.add('on');
  $('mListenBpm').textContent = '…';
}
function stopListen() {
  beat.stop();
  $('mListenBox').classList.add('hidden');
  $('mListen').classList.remove('on');
  $('mFollow').checked = false;
}
const shownBpm = () => (beatBpm ? Math.round(beatBpm * beatMul) : null);
beat.on((ev) => {
  if (ev.type !== 'tempo') return;
  if (!ev.bpm) { $('mListenInfo').textContent = `Höre zu … ${Math.round(ev.progress * 100)} %`; return; }
  beatBpm = ev.bpm;
  const b = shownBpm();
  $('mListenBpm').textContent = b;
  $('mListenConf').style.width = Math.round(ev.conf * 100) + '%';
  $('mListenInfo').textContent = ev.conf > 0.45 ? 'Sicher erkannt – „Übernehmen“ oder „Metronom folgt laufend“.' : 'Noch unsicher – gleichmäßiger klatschen oder näher an die Musik.';
  // flash on the predicted beats
  clearTimeout(beatFlash);
  const period = ev.period / beatMul;
  const flash = () => {
    if (!beat.running) return;
    const now = engine.now;
    let next = ev.lastBeat;
    while (next < now) next += period;
    beatFlash = setTimeout(() => { $('mListenDot').classList.add('on'); setTimeout(() => $('mListenDot').classList.remove('on'), 90); flash(); }, (next - now) * 1000);
  };
  flash();
  if ($('mFollow').checked && ev.conf > 0.4 && Math.abs(b - metro.bpm) >= 2) setBpm(b);
});
$('mListen').onclick = () => (beat.running ? stopListen() : startListen());
$('mListenStop').onclick = stopListen;
$('mListenUse').onclick = () => { const b = shownBpm(); if (b) { setBpm(b); toast(`Tempo ${b} BPM übernommen`, 1500); } };
$('mListenHalf').onclick = () => { beatMul /= 2; if (beatBpm) $('mListenBpm').textContent = shownBpm(); };
$('mListenDouble').onclick = () => { beatMul *= 2; if (beatBpm) $('mListenBpm').textContent = shownBpm(); };

// ================= tuner =================
const tuner = new Tuner();
const tn = Object.assign({ preset: 'chrom', a4: settings.a4 || 440, temper: 'equal', root: 0, trans: 0, resp: 'normal', tol: 3, offset: 0, gate: 6, strobe: true, auto: true, next: false, fine: false }, JSON.parse(localStorage.getItem('cantoro-tuner') || '{}'));
const saveTn = () => localStorage.setItem('cantoro-tuner', JSON.stringify(tn));
let tnString = null, tnOkSince = 0, tnRefOn = false, tnLast = null;
const tnHist = [];
const tnOpts = () => ({ a4: tn.a4, temper: tn.temper, root: tn.root, offset: tn.offset });
const preset = () => TUNINGS.find((t) => t.id === tn.preset) || TUNINGS[0];
{
  const groups = [...new Set(TUNINGS.map((t) => t.group))];
  $('tnPreset').innerHTML = groups.map((g) => `<optgroup label="${g}">${TUNINGS.filter((t) => t.group === g).map((t) => `<option value="${t.id}">${g === 'Allgemein' ? t.name : g + ': ' + t.name}</option>`).join('')}</optgroup>`).join('');
  $('tnTemper').innerHTML = TEMPERAMENTS.map((t) => `<option value="${t.id}">${t.name}</option>`).join('');
  $('tnRoot').innerHTML = Array.from({ length: 12 }, (_, i) => `<option value="${i}">${noteName(60 + i, settings.naming).replace(/\d+$/, '')}</option>`).join('');
  $('tnTrans').innerHTML = TRANSPOSE.map((t) => `<option value="${t.id}">${t.name}</option>`).join('');
  $('tnResp').innerHTML = Object.entries(RESPONSE).map(([k, r]) => `<option value="${k}">${r.name}</option>`).join('');
  // gauge
  const g = [];
  const P = (c, r) => { const a = (-90 + c * 1.5) * Math.PI / 180; return [150 + r * Math.cos(a), 140 + r * Math.sin(a)]; };
  g.push(`<path id="tnZone" class="zone" d=""/>`);
  for (let c = -50; c <= 50; c += 5) { const big = c % 25 === 0; const [x1, y1] = P(c, big ? 104 : 110), [x2, y2] = P(c, 122); g.push(`<line class="tk${big ? ' big' : ''}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`); if (big) { const [x, y] = P(c, 92); g.push(`<text class="lbl" x="${x}" y="${y + 4}">${c > 0 ? '+' + c : c}</text>`); } }
  g.push('<line id="tnNdl" class="ndl" x1="150" y1="140" x2="150" y2="26"/><circle class="hub" cx="150" cy="140" r="7"/>');
  $('tnGauge').innerHTML = g.join('');
}
function tnZone() {
  const P = (c, r) => { const a = (-90 + c * 1.5) * Math.PI / 180; return [150 + r * Math.cos(a), 140 + r * Math.sin(a)]; };
  const [a1, b1] = P(-tn.tol, 124), [a2, b2] = P(tn.tol, 124), [a3, b3] = P(tn.tol, 60), [a4, b4] = P(-tn.tol, 60);
  $('tnZone').setAttribute('d', `M${a1},${b1} A124,124 0 0 1 ${a2},${b2} L${a3},${b3} A60,60 0 0 0 ${a4},${b4} Z`);
}
function tnSyncUI() {
  $('tnPreset').value = tn.preset; $('tnA4').value = tn.a4; $('tnTemper').value = tn.temper; $('tnRoot').value = tn.root; $('tnTrans').value = tn.trans; $('tnResp').value = tn.resp;
  $('tnTol').value = tn.tol; $('tnTolV').textContent = `±${tn.tol} ct`; $('tnOffset').value = tn.offset; $('tnOffsetV').textContent = `${tn.offset > 0 ? '+' : ''}${tn.offset} ct`;
  $('tnGate').value = tn.gate; $('tnGateV').textContent = tn.gate; $('tnStrobeOn').checked = tn.strobe; $('tnAuto').checked = tn.auto; $('tnNext').checked = tn.next; $('tnHz2').checked = tn.fine;
  $('tnStrobe').classList.toggle('hidden', !tn.strobe);
  tuner.win = RESPONSE[tn.resp].win; tuner.gate = tn.gate / 1000;
  const p = preset();
  tuner.minF = p.strings ? Math.max(25, targetFreq(Math.min(...p.strings), tnOpts()) * 0.6) : 25;
  tuner.maxF = p.strings ? targetFreq(Math.max(...p.strings), tnOpts()) * 2.2 : 2200;
  tnZone();
  renderStrings();
}
const tnName = (m) => noteName(m - tn.trans, settings.naming);
function renderStrings() {
  const p = preset();
  if (!p.strings) { $('tnStrings').innerHTML = ''; tnString = null; return; }
  if (tnString != null && tnString >= p.strings.length) tnString = null;
  $('tnStrings').innerHTML = p.strings.map((m, i) => { const n = tnName(m); return `<button class="tn-str${tnString === i ? ' on' : ''}${tnStrDone.has(i) ? ' ok' : ''}" data-s="${i}">${n.replace(/-?\d+$/, '')}<small>${p.strings.length - i}</small></button>`; }).join('');
}
const tnStrDone = new Set();
$('tnStrings').onclick = (e) => {
  const b = e.target.closest('[data-s]');
  if (!b) return;
  const i = +b.dataset.s;
  // a tapped string stays chosen, however far it is out of tune; tapping it again: find it automatically
  const again = tnString === i && !tn.auto;
  tnString = again ? null : i;
  tn.auto = again; $('tnAuto').checked = again; saveTn();
  if (again) { renderStrings(); return; }
  renderStrings();
  tnPlayRef();
};
function tnRefMidi() {
  const p = preset();
  if (p.strings && tnString != null) return p.strings[tnString];
  return tnLast != null ? tnLast : 69;
}
async function tnPlayRef() {
  await engine.init();
  const m = tnRefMidi();
  const p = preset();
  const f = targetFreq(m, tnOpts());
  // play the exact target frequency (temperament / A4 of the tuner, not of the app)
  const keep = { a4: engine.a4, temperament: engine.temperament, root: engine.temperRoot };
  engine.setTuning({ a4: tn.a4 * Math.pow(2, tn.offset / 1200), temperament: tn.temper, root: tn.root });
  if (tnRefOn) engine.startDrone([m], 0.6);
  else engine.playNoteAs(p.inst || 'piano', m, 0.7, engine.now + 0.02, 2.2);
  engine.setTuning(keep);
  void f;
}
$('tnRef').onclick = () => tnPlayRef();
$('tnRefHold').onchange = () => { tnRefOn = $('tnRefHold').checked; if (tnRefOn) tnPlayRef(); else engine.stopDrone(); };
$('tnPreset').onchange = () => { tn.preset = $('tnPreset').value; tnString = null; tnStrDone.clear(); saveTn(); tnSyncUI(); };
$('tnA4').onchange = () => { tn.a4 = Math.max(380, Math.min(480, +$('tnA4').value || 440)); saveTn(); tnSyncUI(); };
$('tnA4m').onclick = () => { tn.a4 = Math.round((tn.a4 - 1) * 10) / 10; saveTn(); tnSyncUI(); };
$('tnA4p').onclick = () => { tn.a4 = Math.round((tn.a4 + 1) * 10) / 10; saveTn(); tnSyncUI(); };
$('tnTemper').onchange = () => { tn.temper = $('tnTemper').value; saveTn(); tnSyncUI(); };
$('tnRoot').onchange = () => { tn.root = +$('tnRoot').value; saveTn(); tnSyncUI(); };
$('tnTrans').onchange = () => { tn.trans = +$('tnTrans').value; saveTn(); tnSyncUI(); };
$('tnResp').onchange = () => { tn.resp = $('tnResp').value; saveTn(); tnSyncUI(); };
$('tnTol').oninput = () => { tn.tol = +$('tnTol').value; saveTn(); tnSyncUI(); };
$('tnOffset').oninput = () => { tn.offset = +$('tnOffset').value; saveTn(); tnSyncUI(); };
$('tnGate').oninput = () => { tn.gate = +$('tnGate').value; saveTn(); tnSyncUI(); };
$('tnStrobeOn').onchange = () => { tn.strobe = $('tnStrobeOn').checked; saveTn(); tnSyncUI(); };
$('tnAuto').onchange = () => { tn.auto = $('tnAuto').checked; saveTn(); };
$('tnNext').onchange = () => { tn.next = $('tnNext').checked; saveTn(); };
$('tnHz2').onchange = () => { tn.fine = $('tnHz2').checked; saveTn(); };
$('tnSync').onclick = () => { settings.a4 = tn.a4; settings.temper = tn.temper; settings.temperRoot = tn.root; applyTuning(); saveSettings(); toast(`App gestimmt auf a¹ = ${tn.a4} Hz, ${TEMPERAMENTS.find((t) => t.id === tn.temper).name}`, 2500); };
async function tnStart() {
  await setMic(true);
  if (!pitch.running) return;
  tuner.start(engine.ctx, pitch.src); $('tab-tune').classList.add('live');
  $('tnMic').innerHTML = ico('stop') + ' Stopp';
  $('tnMic').classList.remove('primary');
  $('tnState').textContent = preset().strings ? 'Saite anschlagen …' : 'Ton spielen oder singen …';
  tnLoopDraw();
}
function tnStop() {
  tuner.stop(); $('tab-tune').classList.remove('live');
  $('tnMic').innerHTML = ico('mic') + ' Starten';
  $('tnMic').classList.add('primary');
}
$('tnMic').onclick = () => (tuner.running ? tnStop() : tnStart());
let tnCur = { cents: 0, ok: false, has: false }, tnPhase = 0;
tuner.on((ev) => {
  const p = preset();
  if (!ev.freq) {
    if (tnCur.has && performance.now() - (tnCur.at || 0) > 600) { tnCur.has = false; $('tnState').textContent = p.strings ? 'Saite anschlagen …' : 'Ton spielen oder singen …'; $('tnState').className = 'tn-state'; }
    return;
  }
  let near;
  if (p.strings) {
    if (tn.auto || tnString == null) {
      // nearest string by cents
      let best = null;
      p.strings.forEach((m, i) => { const c = 1200 * Math.log2(ev.freq / targetFreq(m, tnOpts())); if (!best || Math.abs(c) < Math.abs(best.c)) best = { i, c }; });
      if (best && Math.abs(best.c) < 400 && best.i !== tnString) { tnString = best.i; renderStrings(); }
    }
    near = nearest(ev.freq, tnOpts(), [p.strings[tnString]]);
  } else near = nearest(ev.freq, tnOpts());
  tnLast = near.midi;
  const c = Math.max(-99, Math.min(99, near.cents));
  const ok = Math.abs(c) <= tn.tol;
  const own = tnRefOn || engine.autoUntil > engine.now; // our own reference tone from the speaker proves nothing
  tnCur = { cents: c, ok, has: true, at: performance.now() };
  const nm = tnName(near.midi);
  const mm = /^(.*?)(-?\d+)$/.exec(nm);
  $('tnNote').textContent = mm ? mm[1] : nm;
  $('tnOct').textContent = mm ? mm[2] : '';
  $('tnHz').textContent = ev.freq.toFixed(ev.freq < 100 ? 2 : 1) + ' Hz';
  $('tnTarget').textContent = near.target.toFixed(near.target < 100 ? 2 : 1) + ' Hz';
  $('tnCents').textContent = (c > 0 ? '+' : '') + (tn.fine ? c.toFixed(1) : Math.round(c)) + ' ct';
  $('tnNdl').style.transform = `rotate(${Math.max(-50, Math.min(50, c)) * 1.5}deg)`;
  $('tnNdl').classList.toggle('ok', ok);
  const st = $('tnState');
  if (ok) {
    if (!tnOkSince) tnOkSince = performance.now();
    st.textContent = '✓ Gestimmt'; st.className = 'tn-state ok';
    if (p.strings && tnString != null && performance.now() - tnOkSince > 700 && !own && !tnStrDone.has(tnString)) {
      tnStrDone.add(tnString);
      if (tnStrDone.size === p.strings.length) window.dispatchEvent(new CustomEvent('cantoro-tuned'));
      haptic(0.6);
      if (tn.next) { const nx = p.strings.findIndex((_, i) => !tnStrDone.has(i)); if (nx >= 0) { tnString = nx; tn.auto = false; $('tnAuto').checked = false; } else { toast('Alle Saiten gestimmt 🎸', 2000); tn.auto = true; $('tnAuto').checked = true; } }
      renderStrings();
    }
  } else {
    tnOkSince = 0;
    st.textContent = c < 0 ? `▲ etwas höher (${Math.round(-c)} ct zu tief)` : `▼ etwas tiefer (${Math.round(c)} ct zu hoch)`;
    st.className = 'tn-state ' + (c < 0 ? 'lo' : 'hi');
  }
  tnHist.push({ t: performance.now(), c });
});
function tnLoopDraw() {
  if (!tuner.running) return;
  requestAnimationFrame(tnLoopDraw);
  const now = performance.now();
  while (tnHist.length && now - tnHist[0].t > 10000) tnHist.shift();
  // strobe: stripes drift with the deviation, stand still when in tune
  if (tn.strobe) {
    const cv = $('tnStrobe');
    const w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== w * 2) { cv.width = w * 2; cv.height = h * 2; }
    const g = cv.getContext('2d');
    g.setTransform(2, 0, 0, 2, 0, 0);
    g.clearRect(0, 0, w, h);
    if (tnCur.has) tnPhase += tnCur.cents * 0.06;
    for (let row = 0; row < 2; row++) {
      const sp = row ? 24 : 12;
      const off = ((tnPhase * (row ? 0.5 : 1)) % sp + sp) % sp;
      g.fillStyle = tnCur.has ? (tnCur.ok ? '#22c55e' : '#7468ff') : '#2a2c3a';
      for (let x = -sp + off; x < w; x += sp) g.fillRect(x, row * h / 2 + 2, sp / 2, h / 2 - 4);
    }
  }
  const cv = $('tnHist');
  const w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== w * 2) { cv.width = w * 2; cv.height = h * 2; }
  const g = cv.getContext('2d');
  g.setTransform(2, 0, 0, 2, 0, 0);
  g.clearRect(0, 0, w, h);
  const y = (c) => h / 2 - (Math.max(-50, Math.min(50, c)) / 50) * (h / 2 - 4);
  g.fillStyle = '#22c55e22'; g.fillRect(0, y(tn.tol), w, y(-tn.tol) - y(tn.tol));
  g.strokeStyle = '#ffffff22'; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
  g.strokeStyle = '#7468ff'; g.lineWidth = 2; g.beginPath();
  let prev = null;
  for (const p of tnHist) { const x = w - ((now - p.t) / 10000) * w; if (prev && p.t - prev.t > 300) g.moveTo(x, y(p.c)); else g.lineTo(x, y(p.c)); prev = p; }
  g.stroke();
}
tnSyncUI();

// ================= guitar =================
const gs = Object.assign({ root: 0, type: '', left: false, prog: {}, done: {}, changes: {}, root2: 9, scale: 'pentaMin', label: 'name', frets: 15 }, JSON.parse(localStorage.getItem('cantoro-guitar') || '{}'));
const saveG = () => localStorage.setItem('cantoro-guitar', JSON.stringify(gs));
const gNaming = () => (settings.naming === 'en' ? 'en' : 'de');
const gName = (r, t) => gChordName(r, t, gNaming());
let gMode = 'chords';
const chordL = new ChordListener();
// strum a voicing: down = low->high, up = high->low (only the upper four strings)
async function strum(v, dir = 'D', when = 0, vel = 0.75, dur = 1.6) {
  await engine.init();
  const t0 = Math.max(when, engine.now + 0.01);
  let ns = v.frets.map((f, i) => (f < 0 ? null : STD[i] + f)).filter((m) => m != null);
  if (dir === 'U') ns = ns.slice(-4).reverse();
  ns.forEach((m, k) => engine.playNoteAs('guitar', m, vel * (dir === 'U' ? 0.75 : 1), t0 + k * (dir === 'U' ? 0.012 : 0.018), dur));
}
const voiceOf = (r, t) => voicings(r, t)[0];
function setGMode(mode) {
  gMode = mode;
  gs.mode = mode; saveG();
  document.querySelectorAll('#gSeg .segb').forEach((x) => x.classList.toggle('active', x.dataset.g === mode));
  ['course', 'chords', 'songs', 'teach', 'pad', 'board'].forEach((k) => $('g-' + k).classList.toggle('hidden', k !== gMode));
  gStopAll();
  if (gMode === 'teach') renderLessons();
  if (gMode === 'board') renderBoard();
  if (gMode === 'pad') renderPad();
  if (gMode === 'course') renderCourse();
  if (gMode === 'songs') renderSongList();
  const b = document.querySelector(`#gSeg [data-g="${mode}"]`);
  if (b && b.scrollIntoView) b.scrollIntoView({ block: 'nearest', inline: 'center' });
}
$('gSeg').onclick = (e) => { const b = e.target.closest('[data-g]'); if (b) setGMode(b.dataset.g); };
$('gTune').onclick = () => { if (!preset().id.startsWith('gtr')) { tn.preset = 'gtr'; saveTn(); tnSyncUI(); } showTab('tune'); if (!tuner.running) tnStart(); };
$('gLeft').checked = gs.left;
$('gLeft').onchange = () => { gs.left = $('gLeft').checked; saveG(); renderChords(); renderBoard(); if (gLesson) renderLesson(); };
function renderChords() {
  $('gRoots').innerHTML = Array.from({ length: 12 }, (_, r) => `<button data-r="${r}" class="${r === gs.root ? 'on' : ''}">${rootName(r, gNaming())}</button>`).join('');
  $('gTypes').innerHTML = CTYPES.map((t) => `<button data-t="${t.id}" class="${t.id === gs.type ? 'on' : ''}" title="${t.name}">${t.id || 'Dur'}</button>`).join('');
  const vs = voicings(gs.root, gs.type);
  $('gVoicings').innerHTML = vs.map((v, i) => `<div class="g-voi" data-v="${i}">${diagramSVG(v, { name: gName(gs.root, gs.type), left: gs.left })}<small>${v.label}</small><div class="row-inline"><button class="tbtn" data-strum="${i}" title="Anschlagen"><svg class="i"><use href="#i-play"/></svg></button><button class="tbtn" data-arp="${i}" title="Einzeln zupfen">♪</button></div></div>`).join('') || '<p class="muted">Kein Griff gefunden.</p>';
  $('gVoicings').onclick = async (e) => {
    const s = e.target.closest('[data-strum]'), a = e.target.closest('[data-arp]'), card = e.target.closest('[data-v]');
    if (!card) return;
    const v = vs[+card.dataset.v];
    if (a) { await engine.init(); v.frets.forEach((f, i) => { if (f >= 0) engine.playNoteAs('guitar', STD[i] + f, 0.7, engine.now + 0.05 + i * 0.22, 1.2); }); return; }
    void s; strum(v);
  };
}
$('gRoots').onclick = (e) => { const b = e.target.closest('[data-r]'); if (!b) return; gs.root = +b.dataset.r; saveG(); renderChords(); const v = voiceOf(gs.root, gs.type); if (v) strum(v); };
$('gTypes').onclick = (e) => { const b = e.target.closest('[data-t]'); if (!b) return; gs.type = b.dataset.t; saveG(); renderChords(); const v = voiceOf(gs.root, gs.type); if (v) strum(v); };
const PC_NAMES = () => Array.from({ length: 12 }, (_, i) => rootName(i, gNaming()));
$('gChroma').innerHTML = PC_NAMES().map((n) => `<div style="height:2px"><span>${n}</span></div>`).join('');
let gListenOff = null;
async function gListenStart(fn) {
  await setMic(true);
  if (!pitch.running) return false;
  chordL.start(engine.ctx, pitch.src);
  if (gListenOff) gListenOff();
  gListenOff = chordL.on(fn);
  return true;
}
function gListenStop() { if (gListenOff) { gListenOff(); gListenOff = null; } chordL.stop(); }
$('gListen').onclick = async () => {
  if (chordL.running) { gListenStop(); $('gListen').innerHTML = ico('mic') + ' Zuhören'; return; }
  const ok = await gListenStart((ev) => {
    const bars = $('gChroma').children;
    for (let i = 0; i < 12; i++) bars[i].style.height = Math.max(2, ev.chroma[i] * 86) + 'px';
    if (ev.energy < 0.002) return;
    const top = bestChords(ev.chroma);
    if (top[0].s > 0.72) { $('gHeard').textContent = gName(top[0].r, top[0].t); $('gHeard2').textContent = 'oder ' + top.slice(1).map((x) => gName(x.r, x.t)).join(', '); }
  });
  if (ok) $('gListen').innerHTML = ico('stop') + ' Stopp';
};
// ----- fretboard -----
$('gbRoot').innerHTML = PC_NAMES().map((n, i) => `<option value="${i}">${n}</option>`).join('');
$('gbScale').innerHTML = Object.entries(G_SCALES).map(([k, s]) => `<option value="${k}">${s.name}</option>`).join('');
const DEG = ['1', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'];
let gLive = null;
function renderBoard(extra = []) {
  $('gbRoot').value = gs.root2; $('gbScale').value = gs.scale; $('gbLabel').value = gs.label; $('gbFrets').value = gs.frets;
  const iv = G_SCALES[gs.scale].iv;
  const marks = [];
  STD.forEach((open, s) => { for (let f = 0; f <= gs.frets; f++) { const pc = (open + f) % 12; const d = (pc - gs.root2 + 12) % 12; if (iv.includes(d)) marks.push({ s, f, cls: d === 0 ? 'root' : '', t: gs.label === 'name' ? rootName(pc, gNaming()) : gs.label === 'deg' ? DEG[d] : '' }); } });
  if (gLive) for (const p of gLive) marks.push({ ...p, cls: 'live', t: '' });
  $('gBoard').innerHTML = fretboardSVG({ frets: +gs.frets, marks: marks.concat(extra), left: gs.left });
}
['gbRoot', 'gbScale', 'gbLabel', 'gbFrets'].forEach((id) => { $(id).onchange = () => { gs.root2 = +$('gbRoot').value; gs.scale = $('gbScale').value; gs.label = $('gbLabel').value; gs.frets = +$('gbFrets').value; saveG(); renderBoard(); }; });
$('gBoard').addEventListener('click', async (e) => {
  const h = e.target.closest('[data-s]');
  if (!h) return;
  await engine.init();
  engine.playNoteAs('guitar', STD[+h.dataset.s] + +h.dataset.f, 0.75, engine.now + 0.01, 1.4);
});
let gbOff = null;
$('gbMic').onchange = async () => {
  if ($('gbMic').checked) {
    await setMic(true);
    gbOff = pitch.on((ev) => {
      if (ev.type === 'noteon') { gLive = STD.map((open, s) => ({ s, f: ev.midi - open })).filter((p) => p.f >= 0 && p.f <= gs.frets); renderBoard(); }
      if (ev.type === 'noteoff') { gLive = null; renderBoard(); }
    });
  } else { if (gbOff) gbOff(); gbOff = null; gLive = null; renderBoard(); }
};

// ----- teacher -----
let gLesson = null, gRun = null;
let padHook = null, songHook = null, gtSess = null;
function gStopAll() {
  if (gRun) { gRun.stop(); gRun = null; }
  gListenStop();
  $('gListen').innerHTML = ico('mic') + ' Zuhören';
  if ($('gsPlay')) { $('gsPlay').innerHTML = ico('play') + ' Mitspielen'; document.querySelectorAll('#gsSheet .gs-bar.cur').forEach((x) => x.classList.remove('cur')); }
}
function lessonProgress(l) {
  const d = gs.done[l.id] || {};
  const total = (l.chords || []).length + (l.pairs || []).length + (l.strums || []).length + (l.progs || []).length + (l.picks || []).length + (l.scales || []).length;
  return total ? Object.keys(d).length / total : 0;
}
function markDone(key) { gs.done[gLesson.id] = gs.done[gLesson.id] || {}; gs.done[gLesson.id][key] = Date.now(); saveG(); plog.activity && plog.activity(); }
function renderLessons() {
  $('gLessons').innerHTML = LESSONS.map((l) => `<button class="g-les${gLesson && gLesson.id === l.id ? ' on' : ''}" data-l="${l.id}"><span class="lv">Stufe ${l.level} · ${['', 'Einsteiger', 'Fortgeschritten', 'Mittelstufe'][l.level]}</span><b>${l.title}</b><span class="muted small">${l.text.split('.')[0]}.</span><div class="pg"><div style="width:${Math.round(lessonProgress(l) * 100)}%"></div></div></button>`).join('');
}
$('gLessons').onclick = (e) => { const b = e.target.closest('[data-l]'); if (!b) return; gStopAll(); gLesson = LESSONS.find((l) => l.id === b.dataset.l); renderLessons(); renderLesson(); $('gLesson').scrollIntoView({ behavior: 'smooth', block: 'start' }); };
// small scheduler: calls fn(stepIndex, time) on a step grid with metronome clicks
function stepper({ bpm, steps, perBeat = 2, beats = 4, onStep, clicks = true, countIn = true }) {
  const stepDur = 60 / bpm / perBeat;
  let k = countIn ? -beats * perBeat : 0;
  const t0 = engine.now + 0.15;
  let timer = null, running = true;
  const timers = new Set();
  const tick = () => {
    if (!running) return;
    while (t0 + (k + (countIn ? beats * perBeat : 0)) * stepDur < engine.now + 0.25) {
      const t = t0 + (k + (countIn ? beats * perBeat : 0)) * stepDur;
      if (clicks && k % perBeat === 0) engine.click(t, ((k % (beats * perBeat)) + beats * perBeat) % (beats * perBeat) === 0, k < 0 ? 1 : 0.6);
      const kk = k;
      if (kk >= 0) { onStep.schedule && onStep.schedule(kk, t); const id = setTimeout(() => { timers.delete(id); if (running) onStep(kk, t); }, Math.max(0, (t - engine.now) * 1000)); timers.add(id); }
      k++;
      if (steps && kk >= steps - 1) { running = false; setTimeout(() => gRun && gRun.done && gRun.done(), (t - engine.now) * 1000 + stepDur * 1000); return; }
    }
    timer = setTimeout(tick, 40);
  };
  tick();
  return { stop() { running = false; clearTimeout(timer); timers.forEach(clearTimeout); }, get running() { return running; } };
}
function renderLesson() {
  const l = gLesson;
  const el = $('gLesson');
  el.classList.remove('hidden');
  const done = gs.done[l.id] || {};
  const h = [`<h3>${l.title}</h3><p class="muted">${l.text}</p>`];
  if (l.chords) {
    h.push('<h4>Akkorde greifen</h4><div class="gl-items" id="glChords">' + l.chords.map(([r, t], i) => { const v = voiceOf(r, t); return `<div class="gl-item${done['c' + i] ? ' ok' : ''}" data-ci="${i}">${diagramSVG(v, { name: gName(r, t), left: gs.left })}</div>`; }).join('') + '</div>');
    h.push('<div class="row-inline"><button class="btn primary" id="glChkStart"><svg class="i"><use href="#i-mic"/></svg> Prüfen</button><button class="btn" id="glChkPlay"><svg class="i"><use href="#i-play"/></svg> Vorspielen</button><span id="glChkInfo" class="muted small">Akkord antippen, greifen, anschlagen.</span></div><div class="gl-meter"><div id="glMeter"></div></div>');
  }
  if (l.pairs) {
    h.push('<h4>1-Minute-Wechsel</h4><div class="g-chips" id="glPairs">' + l.pairs.map(([[r1, t1], [r2, t2]], i) => `<button data-pi="${i}" class="${i === 0 ? 'on' : ''}">${gName(r1, t1)} ↔ ${gName(r2, t2)}${gs.changes[l.id + i] ? ` · ${gs.changes[l.id + i]}` : ''}</button>`).join('') + '</div>');
    h.push('<div class="gl-items" id="glPairDia"></div><div class="row-inline"><button class="btn primary" id="glPairStart"><svg class="i"><use href="#i-clock"/></svg> 60 s starten</button><span class="gl-big" id="glPairCount">0</span><span class="muted small" id="glPairInfo">Wechsel</span></div><div class="gl-meter"><div id="glMeter2"></div></div>');
  }
  if (l.strums) {
    h.push('<h4>Schlagmuster</h4><div class="g-chips" id="glStrums">' + l.strums.map((id, i) => `<button data-si="${id}" class="${i === 0 ? 'on' : ''}">${STRUMS.find((s) => s.id === id).name}</button>`).join('') + '</div><div class="gl-strum" id="glStrumView"></div>');
    h.push('<div class="row-inline"><label>Tempo <input type="number" id="glBpm" value="70" min="40" max="180" class="n3"></label><label>Akkord <select id="glStrumChord">' + [[7, ''], [0, ''], [2, ''], [4, 'm'], [9, 'm']].map(([r, t]) => `<option value="${r},${t}">${gName(r, t)}</option>`).join('') + '</select></label><button class="btn primary" id="glStrumGo"><svg class="i"><use href="#i-play"/></svg> Mitspielen</button><label class="chip tgl"><input type="checkbox" id="glStrumDemo" checked><span>Cantoro spielt mit</span></label></div>');
  }
  if (l.progs) {
    h.push('<h4>Akkordfolgen</h4><div class="g-chips" id="glProgs">' + l.progs.map((pi, i) => `<button data-pr="${pi}" class="${i === 0 ? 'on' : ''}">${PROGRESSIONS[pi].name}${gs.prog[pi] ? ` · ${gs.prog[pi]}%` : ''}</button>`).join('') + '</div><div class="gl-prog" id="glProgView"></div><div class="gl-items" id="glProgDia"></div>');
    h.push('<div class="row-inline"><label>Tempo <input type="number" id="glPBpm" value="80" min="40" max="180" class="n3"></label><label>Muster <select id="glPStrum">' + STRUMS.filter((s) => !s.beats).map((s) => `<option value="${s.id}">${s.name}</option>`).join('') + '</select></label><button class="btn primary" id="glProgGo"><svg class="i"><use href="#i-play"/></svg> Mitspielen &amp; prüfen</button><label class="chip tgl"><input type="checkbox" id="glProgDemo"><span>Cantoro spielt mit</span></label><span class="muted small" id="glProgInfo"></span></div>');
  }
  if (l.picks) {
    h.push('<h4>Zupfmuster</h4><div class="g-chips" id="glPicks">' + l.picks.map((id, i) => `<button data-pk="${id}" class="${i === 0 ? 'on' : ''}">${PICKS.find((p) => p.id === id).name}</button>`).join('') + '</div><div class="gl-tab" id="glTab"></div><div class="row-inline"><label>Akkord <select id="glPickChord">' + [[0, ''], [9, 'm'], [7, ''], [2, ''], [4, 'm']].map(([r, t]) => `<option value="${r},${t}">${gName(r, t)}</option>`).join('') + '</select></label><label>Tempo <input type="number" id="glPkBpm" value="70" min="40" max="160" class="n3"></label><button class="btn primary" id="glPickGo"><svg class="i"><use href="#i-play"/></svg> Vorspielen</button></div>');
  }
  if (l.scales) {
    h.push('<h4>Tonleitern</h4><div class="g-chips" id="glScales">' + l.scales.map(([sc, r, pos], i) => `<button data-sc="${i}" class="${i === 0 ? 'on' : ''}">${rootName(r, gNaming())} ${G_SCALES[sc].name} (${pos ? pos + '. Lage' : 'offen'})</button>`).join('') + '</div><div class="g-board" id="glScaleBoard"></div><div class="row-inline"><button class="btn primary" id="glScaleGo"><svg class="i"><use href="#i-mic"/></svg> Spielen &amp; prüfen</button><button class="btn" id="glScaleDemo"><svg class="i"><use href="#i-play"/></svg> Vorspielen</button><span class="muted small" id="glScaleInfo"></span></div>');
  }
  el.innerHTML = h.join('');
  bindLesson();
}
function bindLesson() {
  const l = gLesson;
  // ---- chords: listen until the selected chord rings cleanly ----
  if (l.chords) {
    let ci = 0;
    const sel = (i) => { ci = i; document.querySelectorAll('#glChords .gl-item').forEach((x) => x.classList.toggle('on', +x.dataset.ci === i)); };
    sel(0);
    $('glChords').onclick = (e) => { const it = e.target.closest('[data-ci]'); if (it) { sel(+it.dataset.ci); const [r, t] = l.chords[ci]; strum(voiceOf(r, t)); } };
    $('glChkPlay').onclick = () => { const [r, t] = l.chords[ci]; strum(voiceOf(r, t)); };
    let good = 0;
    $('glChkStart').onclick = async () => {
      if (chordL.running) { gListenStop(); $('glChkStart').innerHTML = ico('mic') + ' Prüfen'; return; }
      const ok = await gListenStart((ev) => {
        const [r, t] = l.chords[ci];
        const s = ev.energy > 0.002 ? chordMatch(ev.chroma, r, t) : 0;
        $('glMeter').style.width = Math.round(Math.max(0, (s - 0.5) / 0.45) * 100) + '%';
        const top = bestChords(ev.chroma)[0];
        if (s > 0.8 && top.r === r) good++; else good = Math.max(0, good - 1);
        $('glChkInfo').textContent = ev.energy > 0.002 ? `Höre: ${gName(top.r, top.t)} · Treffer ${Math.round(s * 100)} %` : 'Anschlagen …';
        if (good >= 6) {
          good = 0; markDone('c' + ci); haptic(0.8);
          document.querySelector(`#glChords [data-ci="${ci}"]`).classList.add('ok');
          toast(`✓ ${gName(r, t)} klingt sauber!`, 1500);
          if (ci + 1 < l.chords.length) sel(ci + 1);
          renderLessons();
        }
      });
      if (ok) $('glChkStart').innerHTML = ico('stop') + ' Stopp';
    };
  }
  // ---- one-minute changes ----
  if (l.pairs) {
    let pi = 0;
    const show = () => { const [a, b] = l.pairs[pi]; $('glPairDia').innerHTML = [a, b].map(([r, t]) => `<div class="gl-item">${diagramSVG(voiceOf(r, t), { name: gName(r, t), left: gs.left })}</div>`).join(''); };
    show();
    $('glPairs').onclick = (e) => { const b = e.target.closest('[data-pi]'); if (!b) return; pi = +b.dataset.pi; document.querySelectorAll('#glPairs button').forEach((x) => x.classList.toggle('on', x === b)); show(); };
    $('glPairStart').onclick = async () => {
      if (gRun) { gStopAll(); $('glPairStart').innerHTML = ico('clock') + ' 60 s starten'; return; }
      const [A, B] = l.pairs[pi];
      let count = 0, cur = null, stable = 0, end = performance.now() + 60000;
      const ok = await gListenStart((ev) => {
        const left = Math.max(0, end - performance.now());
        $('glPairInfo').textContent = `Wechsel · noch ${Math.ceil(left / 1000)} s`;
        $('glMeter2').style.width = (100 - left / 600) + '%';
        if (!left) { finish(); return; }
        if (ev.energy < 0.002) return;
        const sa = chordMatch(ev.chroma, A[0], A[1]), sb = chordMatch(ev.chroma, B[0], B[1]);
        const which = sa > 0.78 && sa > sb + 0.04 ? 'A' : sb > 0.78 && sb > sa + 0.04 ? 'B' : null;
        if (which && which !== cur) { stable++; if (stable >= 3) { if (cur) { count++; $('glPairCount').textContent = count; haptic(0.4); } cur = which; stable = 0; } } else stable = 0;
      });
      if (!ok) return;
      const finish = () => {
        gStopAll();
        const key = l.id + pi;
        if (count > (gs.changes[key] || 0)) gs.changes[key] = count;
        if (count >= 20) markDone('p' + pi);
        saveG();
        toast(`${count} Wechsel in 60 s${count >= 30 ? ' – stark!' : count >= 20 ? ' – gut!' : ''}`, 3000);
        $('glPairStart').innerHTML = ico('clock') + ' 60 s starten';
        renderLessons();
      };
      gRun = { stop() {} };
      $('glPairCount').textContent = '0';
      $('glPairStart').innerHTML = ico('stop') + ' Stopp';
    };
  }
  // ---- strumming patterns ----
  if (l.strums) {
    let sid = l.strums[0];
    const view = (cur = -1) => {
      const s = STRUMS.find((x) => x.id === sid);
      const cnt = s.beats === 3 ? ['1', '+', '2', '+', '3', '+'] : ['1', '+', '2', '+', '3', '+', '4', '+'];
      $('glStrumView').innerHTML = s.steps.map((d, i) => `<div class="st${i === cur ? ' cur' : ''}">${d === 'D' ? '↓' : d === 'U' ? '↑' : '·'}<small>${cnt[i]}</small></div>`).join('');
    };
    view();
    $('glStrums').onclick = (e) => { const b = e.target.closest('[data-si]'); if (!b) return; sid = b.dataset.si; document.querySelectorAll('#glStrums button').forEach((x) => x.classList.toggle('on', x === b)); view(); };
    $('glStrumGo').onclick = () => {
      if (gRun) { gStopAll(); $('glStrumGo').innerHTML = ico('play') + ' Mitspielen'; view(); return; }
      const s = STRUMS.find((x) => x.id === sid);
      const [r, t] = $('glStrumChord').value.split(',');
      const v = voiceOf(+r, t);
      const onStep = (k) => view(k % s.steps.length);
      onStep.schedule = (k, time) => { const d = s.steps[k % s.steps.length]; if (d && $('glStrumDemo').checked) strum(v, d, time, d === 'D' && k % s.steps.length === 0 ? 0.85 : 0.6, 0.5); };
      gRun = stepper({ bpm: +$('glBpm').value || 70, perBeat: 2, beats: s.beats || 4, onStep });
      markDone('s' + sid);
      $('glStrumGo').innerHTML = ico('stop') + ' Stopp';
    };
  }
  // ---- progressions with per-bar check ----
  if (l.progs) {
    let pr = l.progs[0];
    const view = (cur = -1, res = {}) => {
      const P = PROGRESSIONS[pr];
      $('glProgView').innerHTML = P.ch.map(([r, t], i) => `<div class="pc${i === cur ? ' cur' : ''}${res[i] === true ? ' ok' : res[i] === false ? ' bad' : ''}">${gName(r, t)}</div>`).join('');
      const uniq = [...new Map(P.ch.map(([r, t]) => [r + t, [r, t]])).values()];
      $('glProgDia').innerHTML = uniq.map(([r, t]) => `<div class="gl-item">${diagramSVG(voiceOf(r, t), { name: gName(r, t), left: gs.left })}</div>`).join('');
    };
    view();
    $('glProgs').onclick = (e) => { const b = e.target.closest('[data-pr]'); if (!b) return; pr = +b.dataset.pr; document.querySelectorAll('#glProgs button').forEach((x) => x.classList.toggle('on', x === b)); view(); };
    $('glProgGo').onclick = async () => {
      if (gRun) { gStopAll(); $('glProgGo').innerHTML = ico('play') + ' Mitspielen &amp; prüfen'; view(); return; }
      const P = PROGRESSIONS[pr];
      const s = STRUMS.find((x) => x.id === $('glPStrum').value);
      const res = {};
      let bar = -1, best = 0;
      const listening = await gListenStart((ev) => {
        if (bar < 0 || ev.energy < 0.002) return;
        const [r, t] = P.ch[bar % P.ch.length];
        best = Math.max(best, chordMatch(ev.chroma, r, t));
      });
      const steps = P.ch.length * 8 * 2; // two passes
      const onStep = (k) => {
        if (k % 8 === 0) {
          if (bar >= 0 && listening) res[bar % P.ch.length] = (res[bar % P.ch.length] || false) || best > 0.78;
          bar = Math.floor(k / 8); best = 0;
          view(bar % P.ch.length, res);
        }
      };
      onStep.schedule = (k, time) => { const d = s.steps[k % 8]; const [r, t] = P.ch[Math.floor(k / 8) % P.ch.length]; if (d && $('glProgDemo').checked) strum(voiceOf(r, t), d, time, 0.55, 0.5); };
      gRun = stepper({ bpm: +$('glPBpm').value || 80, perBeat: 2, beats: 4, steps, onStep });
      gRun.done = () => {
        if (listening) res[bar % P.ch.length] = (res[bar % P.ch.length] || false) || best > 0.78;
        const pct = Math.round((Object.values(res).filter(Boolean).length / P.ch.length) * 100);
        if (listening) { gs.prog[pr] = Math.max(gs.prog[pr] || 0, pct); if (pct >= 75) markDone('g' + pr); saveG(); $('glProgInfo').textContent = `Ergebnis: ${pct} % der Takte sauber`; toast(`Akkordfolge: ${pct} %`, 2500); }
        gStopAll(); view(-1, res); $('glProgGo').innerHTML = ico('play') + ' Mitspielen &amp; prüfen'; renderLessons();
      };
      $('glProgGo').innerHTML = ico('stop') + ' Stopp';
      $('glProgInfo').textContent = listening ? 'Einzählen … dann jeden Takt den Akkord spielen' : 'Ohne Mikrofon: nur Mitspielen';
    };
  }
  // ---- picking patterns (tab view + playback) ----
  if (l.picks) {
    let pk = l.picks[0];
    const pickNotes = () => {
      const [r, t] = $('glPickChord').value.split(',');
      const v = voiceOf(+r, t);
      const strs = v.frets.map((f, i) => (f >= 0 ? i : null)).filter((x) => x != null);
      const bass = strs[0], bass2 = strs[1] ?? strs[0];
      const P = PICKS.find((x) => x.id === pk);
      return { v, seq: P.seq.map((x) => (Array.isArray(x) ? x : [x]).map((y) => (y === 'B' ? bass : y === 'B2' ? bass2 : y))) };
    };
    const view = (cur = -1) => {
      const { v, seq } = pickNotes();
      const names = ['E', 'A', 'D', 'G', 'H', 'e'];
      const rows = [5, 4, 3, 2, 1, 0].map((s) => names[s] + '|' + seq.map((step, i) => { const f = step.includes(s) ? String(v.frets[s]) : '-'; const cell = f.padEnd(2, '-'); return i === cur ? `<span class="hl">${cell}</span>` : cell; }).join('-') + '|');
      const fing = ' ' + ' ' + seq.map((step) => (step[0] <= 2 ? 'p' : step[0] === 3 ? 'i' : step[0] === 4 ? 'm' : 'a').padEnd(2, ' ')).join(' ');
      $('glTab').innerHTML = rows.join('\n') + '\n' + fing;
    };
    view();
    $('glPicks').onclick = (e) => { const b = e.target.closest('[data-pk]'); if (!b) return; pk = b.dataset.pk; document.querySelectorAll('#glPicks button').forEach((x) => x.classList.toggle('on', x === b)); view(); };
    $('glPickChord').onchange = () => view();
    $('glPickGo').onclick = () => {
      if (gRun) { gStopAll(); $('glPickGo').innerHTML = ico('play') + ' Vorspielen'; view(); return; }
      const { v, seq } = pickNotes();
      const onStep = (k) => view(k % seq.length);
      onStep.schedule = (k, time) => { for (const s of seq[k % seq.length]) engine.playNoteAs('guitar', STD[s] + v.frets[s], 0.7, time, 1.2); };
      gRun = stepper({ bpm: +$('glPkBpm').value || 70, perBeat: 2, beats: 4, onStep, countIn: false, clicks: false });
      markDone('k' + pk);
      $('glPickGo').innerHTML = ico('stop') + ' Stopp';
    };
  }
  // ---- scales: play each marked note, checked by the pitch tracker ----
  if (l.scales) {
    let si = 0;
    const run = () => { const [sc, r, pos] = l.scales[si]; return scaleRun(sc, r, pos); };
    const view = (idx = -1) => {
      const notes = run();
      const [, r] = l.scales[si];
      $('glScaleBoard').innerHTML = fretboardSVG({ frets: 12, left: gs.left, labels: false, marks: notes.map((n, i) => ({ s: n.s, f: n.f, t: rootName(n.m % 12, gNaming()), cls: i < idx ? 'done' : i === idx ? 'next' : n.m % 12 === r ? 'root' : '' })) });
    };
    view();
    $('glScales').onclick = (e) => { const b = e.target.closest('[data-sc]'); if (!b) return; si = +b.dataset.sc; document.querySelectorAll('#glScales button').forEach((x) => x.classList.toggle('on', x === b)); view(); };
    $('glScaleDemo').onclick = async () => { await engine.init(); run().forEach((n, i) => engine.playNoteAs('guitar', n.m, 0.7, engine.now + 0.05 + i * 0.32, 0.6)); };
    let off = null;
    $('glScaleGo').onclick = async () => {
      if (off) { off(); off = null; $('glScaleGo').innerHTML = ico('mic') + ' Spielen &amp; prüfen'; view(); return; }
      await setMic(true);
      if (!pitch.running) return;
      const notes = run();
      let idx = 0, t0 = performance.now();
      view(0);
      $('glScaleInfo').textContent = `Spiel: ${noteName(notes[0].m, settings.naming)}`;
      off = pitch.on((ev) => {
        if (ev.type !== 'noteon') return;
        if (ev.midi === notes[idx].m || ev.midi === notes[idx].m + 12) {
          idx++;
          if (idx >= notes.length) {
            const sec = Math.round((performance.now() - t0) / 1000);
            off(); off = null; markDone('t' + si); haptic(0.8);
            toast(`Tonleiter geschafft in ${sec} s 🎉`, 2500);
            $('glScaleGo').innerHTML = ico('mic') + ' Spielen &amp; prüfen';
            $('glScaleInfo').textContent = `Fertig in ${sec} s`;
            view(notes.length); renderLessons();
            return;
          }
          view(idx);
          $('glScaleInfo').textContent = `Weiter: ${noteName(notes[idx].m, settings.naming)} (${idx}/${notes.length})`;
        } else $('glScaleInfo').textContent = `${noteName(ev.midi, settings.naming)} gehört – gesucht ${noteName(notes[idx].m, settings.naming)}`;
      });
      gRun = { stop() { if (off) { off(); off = null; } } };
      $('glScaleGo').innerHTML = ico('stop') + ' Stopp';
    };
  }
}


// ----- songs: lyrics with chords, play-along with accompaniment and microphone check -----
const SIMPLE = { '7': '', maj7: '', m7: 'm', '9': '', sus4: '', sus2: '', '6': '', m6: 'm', add9: '', '5': '' };
let songSt = null;
const songChord = (c) => { if (!c) return null; let [r, t] = c; r = (r + songSt.trans + 12) % 12; if (songSt.simple && t in SIMPLE) t = SIMPLE[t]; return [r, t]; };
const songStrums = (beats) => [...STRUMS.filter((x) => (x.beats || 4) === beats).map((x) => ({ id: x.id, name: x.name })), ...PICKS.map((x) => ({ id: 'pick:' + x.id, name: 'Zupfen: ' + x.name }))];
function renderSongList() {
  gs.songs = gs.songs || {};
  const lv = ['', 'Einsteiger', 'Fortgeschritten', 'Mittelstufe'];
  $('gSongList').innerHTML = SONGS.map((sg) => {
    const ch = [...new Map(parseSong(sg).bars.flatMap((b) => b.chords).map((c) => [c.join(','), c])).values()];
    const best = gs.songs[sg.id];
    return `<button class="g-les${songSt && songSt.song.id === sg.id ? ' on' : ''}" data-song="${sg.id}"><span class="lv">Stufe ${sg.level} · ${lv[sg.level]} · ${sg.beats === 3 ? '¾' : '4/4'}</span><b>${esc(sg.title)}</b><span class="muted small">${esc(sg.by)}</span><span class="g-songch">${ch.map(([r, t]) => gName(r, t)).join(' · ')}</span>${best ? `<div class="pg"><div style="width:${best}%"></div></div>` : ''}</button>`;
  }).join('');
}
$('gSongList').onclick = (e) => { const b = e.target.closest('[data-song]'); if (b) openSong(b.dataset.song); };
function openSong(id) {
  gStopAll();
  const song = SONGS.find((x) => x.id === id);
  gs.songTrans = gs.songTrans || {};
  songSt = { song, parsed: parseSong(song), trans: gs.songTrans[id] || 0, simple: !!gs.songSimple, strum: (gs.songStrum && gs.songStrum[id]) || song.strum, tempo: 100, res: {} };
  renderSongList();
  renderSong();
  $('gSong').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function songUsed() { return [...new Map(songSt.parsed.bars.flatMap((b) => b.chords).map(songChord).filter(Boolean).map((c) => [c.join(','), c])).values()]; }
function renderSong() {
  const { song } = songSt;
  const el = $('gSong');
  el.classList.remove('hidden');
  const keyM = /^([A-H])([#b]?)(m?)$/.exec(song.key);
  const keyPc = keyM ? ((({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11, H: 11 })[keyM[1]] + (keyM[2] === '#' ? 1 : keyM[2] === 'b' ? -1 : 0) + songSt.trans + 24) % 12) : 0;
  const keyName = rootName(keyPc, gNaming()) + (keyM && keyM[3] ? '-Moll' : '-Dur');
  const used = songUsed();
  el.innerHTML = `<div class="gs-head"><div><h3>${esc(song.title)}</h3><p class="muted small">${esc(song.by)} · ${song.beats === 3 ? '¾-Takt' : '4/4-Takt'} · Tonart ${keyName}</p></div>
    <span class="row-inline">${gtSess ? '<button class="btn primary" id="gsBackT">← Zurück zum Lehrer</button>' : ''}<button class="btn" id="gsClose" title="Liederliste"><svg class="i"><use href="#i-x"/></svg></button></span></div>
    <p class="g-tip">💡 ${esc(song.tip)}</p>
    <div class="gl-items gs-dia">${used.map(([r, t]) => `<div class="gl-item" data-ch="${r},${t}">${diagramSVG(voiceOf(r, t), { name: gName(r, t), left: gs.left })}</div>`).join('')}</div>
    <div class="gs-ctl">
      <label>Tempo <input type="range" id="gsTempo" min="40" max="130" value="${songSt.tempo}"><b id="gsTempoV">${Math.round(song.bpm * songSt.tempo / 100)} BPM</b></label>
      <label>Begleitung <select id="gsStrum">${songStrums(song.beats).map((x) => `<option value="${x.id}" ${x.id === songSt.strum ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
      <label>Transponieren <span class="row-inline"><button class="btn" id="gsTrM">−</button><b id="gsTrV">${songSt.trans > 0 ? '+' : ''}${songSt.trans}</b><button class="btn" id="gsTrP">+</button></span></label>
    </div>
    <div class="row-inline">
      <label class="chip tgl"><input type="checkbox" id="gsSimple" ${songSt.simple ? 'checked' : ''}><span>Einfache Griffe</span></label>
      <label class="chip tgl"><input type="checkbox" id="gsAcc" ${gs.songAcc !== false ? 'checked' : ''}><span>Cantoro spielt mit</span></label>
      <label class="chip tgl"><input type="checkbox" id="gsClick" ${gs.songClick !== false ? 'checked' : ''}><span>Metronom</span></label>
      <label class="chip tgl"><input type="checkbox" id="gsMic" ${gs.songMic ? 'checked' : ''}><span>Mikrofon prüft meine Akkorde</span></label>
    </div>
    <div class="row-inline gs-go">
      <button class="btn primary" id="gsPlay"><svg class="i"><use href="#i-play"/></svg> Mitspielen</button>
      <button class="btn" id="gsPad"><svg class="i"><use href="#i-hand"/></svg> Im Griff-Trainer üben</button>
      <span class="muted small" id="gsInfo">Cantoro zählt einen Takt ein. Der aktuelle Takt ist hervorgehoben.</span>
    </div>
    <div class="gs-now hidden" id="gsNow"><div class="gs-big"><small>jetzt</small><b id="gsCur">–</b></div><div class="gs-big nx"><small>danach</small><b id="gsNext">–</b></div><div id="gsCurDia" class="gs-curdia"></div></div>
    <div class="gs-sheet" id="gsSheet">${songSt.parsed.lines.map((ln) => `<div class="gs-line">${ln.bars.map((b) => `<span class="gs-bar" data-b="${b.idx}">${b.segs.map((sg) => `<span class="gs-seg"><b class="gs-ch">${sg.chord ? gName(...songChord(sg.chord)) : '&nbsp;'}</b><span class="gs-tx">${esc(sg.text) || '&nbsp;'}</span></span>`).join('')}</span>`).join('')}</div>`).join('')}</div>`;
  $('gsClose').onclick = () => { gStopAll(); songSt = null; el.classList.add('hidden'); renderSongList(); };
  if ($('gsBackT')) $('gsBackT').onclick = () => { gStopAll(); setGMode('course'); };
  el.querySelector('.gs-dia').onclick = (e) => { const it = e.target.closest('[data-ch]'); if (it) { const [r, t] = it.dataset.ch.split(','); strum(voiceOf(+r, t)); } };
  $('gsTempo').oninput = () => { songSt.tempo = +$('gsTempo').value; $('gsTempoV').textContent = Math.round(song.bpm * songSt.tempo / 100) + ' BPM'; };
  $('gsStrum').onchange = () => { songSt.strum = $('gsStrum').value; gs.songStrum = { ...(gs.songStrum || {}), [song.id]: songSt.strum }; saveG(); };
  const tr = (d) => { gStopAll(); songSt.trans = Math.max(-6, Math.min(6, songSt.trans + d)); gs.songTrans[song.id] = songSt.trans; saveG(); renderSong(); };
  $('gsTrM').onclick = () => tr(-1); $('gsTrP').onclick = () => tr(1);
  $('gsSimple').onchange = () => { songSt.simple = gs.songSimple = $('gsSimple').checked; saveG(); gStopAll(); renderSong(); };
  $('gsAcc').onchange = () => { gs.songAcc = $('gsAcc').checked; saveG(); };
  $('gsClick').onchange = () => { gs.songClick = $('gsClick').checked; saveG(); };
  $('gsMic').onchange = () => { gs.songMic = $('gsMic').checked; saveG(); };
  $('gsPlay').onclick = () => (gRun ? gStopAll() : playSong());
  $('gsPad').onclick = () => songToPad();
}
// notes of a picking pattern for a voicing (B = bass string, B2 = next string)
function pickStrings(v, id) {
  const strs = v.frets.map((f, i) => (f >= 0 ? i : null)).filter((x) => x != null);
  const P = PICKS.find((x) => x.id === id) || PICKS[0];
  return P.seq.map((x) => (Array.isArray(x) ? x : [x]).map((y) => (y === 'B' ? strs[0] : y === 'B2' ? (strs[1] ?? strs[0]) : y)));
}
async function playSong() {
  const { song, parsed } = songSt;
  await engine.init();
  const beats = song.beats, per = beats * 2;
  const bpm = Math.round(song.bpm * songSt.tempo / 100);
  const bars = parsed.bars;
  const sid = songSt.strum;
  const pat = sid.startsWith('pick:') ? null : STRUMS.find((x) => x.id === sid) || STRUMS[1];
  const res = (songSt.res = {});
  let bar = -1, best = 0;
  document.querySelectorAll('#gsSheet .gs-bar').forEach((x) => x.classList.remove('cur', 'ok', 'bad'));
  const chordAt = (k) => { const b = bars[Math.floor(k / per)]; return b ? songChord(chordInBar(b, (k % per) / per)) : null; };
  let listening = false;
  if ($('gsMic').checked) {
    listening = await gListenStart((ev) => {
      if (bar < 0 || ev.energy < 0.002) return;
      const b = bars[bar];
      if (!b || !b.chords.length) return;
      for (const c of b.chords.map(songChord)) best = Math.max(best, chordMatch(ev.chroma, c[0], c[1]));
    });
  }
  const close = (bi) => {
    if (bi < 0 || !listening || !bars[bi].chords.length) return;
    res[bi] = best > 0.76;
    const e = document.querySelector(`#gsSheet [data-b="${bi}"]`);
    if (e) e.classList.add(res[bi] ? 'ok' : 'bad');
  };
  $('gsNow').classList.remove('hidden');
  const onStep = (k) => {
    if (k % per === 0) {
      close(bar);
      bar = Math.floor(k / per); best = 0;
      document.querySelectorAll('#gsSheet .gs-bar').forEach((x) => x.classList.toggle('cur', +x.dataset.b === bar));
      const e = document.querySelector(`#gsSheet [data-b="${bar}"]`);
      if (e) e.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    const c = chordAt(k);
    let nk = k + 1; while (nk < bars.length * per && (chordAt(nk) || []).join() === (c || []).join()) nk++;
    const n = chordAt(nk);
    const cn = c ? gName(c[0], c[1]) : '–';
    if ($('gsCur').textContent !== cn) { $('gsCur').textContent = cn; $('gsCurDia').innerHTML = c ? diagramSVG(voiceOf(c[0], c[1]), { name: '', left: gs.left }) : ''; }
    $('gsNext').textContent = n ? gName(n[0], n[1]) : 'Ende';
  };
  onStep.schedule = (k, time) => {
    if (!$('gsAcc').checked) return;
    const c = chordAt(k);
    if (!c) return;
    const v = voiceOf(c[0], c[1]);
    if (pat) {
      const d = pat.steps[k % pat.steps.length];
      if (d) strum(v, d, time, d === 'D' && k % per === 0 ? 0.8 : 0.55, 0.55);
    } else {
      const seq = pickStrings(v, sid.slice(5));
      for (const s of seq[k % seq.length]) engine.playNoteAs('guitar', STD[s] + v.frets[s], 0.6, time, 1.3);
    }
  };
  gRun = stepper({ bpm, perBeat: 2, beats, steps: bars.length * per, onStep, clicks: $('gsClick').checked });
  gRun.done = () => {
    close(bar);
    const n = Object.keys(res).length;
    const pct = n ? Math.round((Object.values(res).filter(Boolean).length / n) * 100) : null;
    if (songHook) { const h = songHook; songHook = null; h(pct); }
    if (pct != null) { gs.songs[song.id] = Math.max(gs.songs[song.id] || 0, pct); saveG(); $('gsInfo').textContent = `Ergebnis: ${pct} % der Takte sauber gegriffen${pct >= 90 ? ' – super!' : pct >= 70 ? ' – gut, noch ein Durchgang?' : ' – probier es langsamer.'}`; toast(`${song.title}: ${pct} %`, 2500); }
    else $('gsInfo').textContent = 'Fertig! Schalte „Mikrofon prüft“ ein, um eine Bewertung zu bekommen.';
    gStopAll(); renderSongList();
  };
  $('gsPlay').innerHTML = ico('stop') + ' Stopp';
  $('gsInfo').textContent = listening ? 'Einzählen … dann jeden Takt mitspielen – Cantoro prüft per Mikrofon.' : 'Einzählen …';
}
function songToPad() {
  const { song, parsed } = songSt;
  const seq = [];
  for (const b of parsed.bars) {
    const cs = b.chords.length ? b.chords : [null];
    const text = b.segs.map((x) => x.text).join(' ').trim();
    cs.forEach((c, i) => {
      const len = Math.floor(song.beats / cs.length) + (i < song.beats % cs.length ? 1 : 0);
      const ch = songChord(c) || (seq.length ? seq[seq.length - 1].slice(0, 2) : songChord(parsed.bars.find((x) => x.chords.length).chords[0]));
      seq.push([ch[0], ch[1], len, text]);
    });
  }
  engine.init();
  fp.open({ chords: seq, mode: 'beat', order: 'seq', bpm: Math.round(song.bpm * songSt.tempo / 100), beatsPerChord: song.beats, meter: song.beats, lowTop: $('fpLowTop').checked, left: gs.left, sound: false, autoStrum: true });
}

// ----- guitar teacher: onboarding, daily session, measurable tasks with feedback -----
const T = () => (gs.teach = gs.teach || { chordOk: {}, chordTry: {}, stepTasks: {}, days: [], songTempo: 80 });
let gtObStep = 0, gtAns = {}, gtTaskOff = null;
const today = () => new Date().toISOString().slice(0, 10);
function say(html, cls = '') { return `<div class="gt-say ${cls}"><span class="gt-av">🎸</span><div>${html}</div></div>`; }
function renderTeacher() {
  const t = T();
  const el = $('gtHome');
  if (!t.level) { renderOnboard(); return; }
  if (gtSess) { el.classList.add('hidden'); return; }
  el.classList.remove('hidden');
  const step = currentStep(gs);
  const plan = buildSession(gs);
  const min = Math.max(3, plan.tasks.reduce((a, x) => a + (x.min || 0), 0));
  const st = streak(t.days);
  const idx = step ? COURSE.indexOf(step) + 1 : COURSE.length;
  const done = step ? Object.keys((t.stepTasks || {})[step.id] || {}).length : 0;
  const tot = step ? (STEP_TASKS[step.id] || []).length : 0;
  const greet = !(t.days || []).length ? 'Los geht’s mit deiner ersten Übung!' : t.days.includes(today()) ? 'Schön, dass du nochmal übst!' : st ? `Tag ${st + 1} in Folge – weiter so!` : 'Willkommen zurück!';
  el.innerHTML = say(`<b>${greet}</b><br>${step ? `Heute geht es weiter mit <b>Schritt ${idx}: ${step.title}</b>${done ? ` (${done} von ${tot} Aufgaben erledigt)` : ''}.` : 'Du hast den ganzen Kurs geschafft! Jetzt lernst du am besten mit Liedern weiter.'}`) +
    `<div class="gt-stats"><div><b>${st}</b><small>Tage in Folge 🔥</small></div><div><b>${Object.values(gs.course || {}).filter(Boolean).length}/${COURSE.length}</b><small>Schritte</small></div><div><b>${(t.days || []).length}</b><small>Übungstage</small></div></div>
    <button class="btn primary big" id="gtStart"><svg class="i"><use href="#i-play"/></svg> Heutige Übung starten · ca. ${min} Min.</button>
    <div class="gt-plan">${plan.tasks.filter((x) => x.type !== 'rate').map((x) => `<span>${gtIcon(x.type)} ${esc(x.title)}</span>`).join('')}</div>
    <p class="muted small">${esc(TYPE_TIPS[t.type] || '')}</p>
    <div class="row-inline"><button class="btn" id="gtRe">Einstufung ändern</button><span class="muted small">${t.minutes} Min./Tag · ${{ songs: 'Lieder begleiten', pick: 'Zupfen', solo: 'Melodien & Solos' }[t.goal] || ''}</span></div>`;
  $('gtStart').onclick = () => startSession(plan);
  $('gtRe').onclick = () => { t.level = null; gtObStep = 0; gtAns = {}; saveG(); renderTeacher(); };
}
const gtIcon = (ty) => ({ info: '📖', quiz: '❓', tune: '🎚️', notes: '🎯', pad: '✋', chord: '🎤', changes: '⏱️', strum: '🥁', song: '🎵', scale: '🎼', rate: '⭐' }[ty] || '•');
function renderOnboard() {
  const el = $('gtHome');
  el.classList.remove('hidden');
  const q = ONBOARD[gtObStep];
  el.innerHTML = say(gtObStep === 0 ? '<b>Hallo, ich bin dein Gitarrenlehrer!</b><br>Fünf kurze Fragen, dann stelle ich dir einen Übungsplan zusammen, der genau zu dir passt.' : `Frage ${gtObStep + 1} von ${ONBOARD.length}`) +
    `<h3 class="gt-q">${q.q}</h3><div class="gt-opts">${q.opts.map(([v, l, d]) => `<button class="gt-opt" data-v="${v}"><b>${l}</b>${d ? `<small>${d}</small>` : ''}</button>`).join('')}</div>
    <div class="gt-dots">${ONBOARD.map((_, i) => `<span class="${i <= gtObStep ? 'on' : ''}"></span>`).join('')}</div>`;
  el.querySelector('.gt-opts').onclick = (e) => {
    const b = e.target.closest('[data-v]');
    if (!b) return;
    gtAns[q.id] = b.dataset.v;
    if (gtObStep + 1 < ONBOARD.length) { gtObStep++; renderOnboard(); return; }
    const t = T();
    Object.assign(t, gtAns);
    gs.left = t.hand === 'left'; $('gLeft').checked = gs.left;
    gs.course = { ...placement(t.level), ...Object.fromEntries(Object.entries(gs.course || {}).filter(([, v]) => v)) };
    if (t.level === 'new') t.songTempo = 70;
    saveG();
    renderCourse();
    toast('Dein Übungsplan ist fertig!', 2000);
  };
}
function startSession(plan) {
  gtSess = { ...plan, i: 0, results: [], started: Date.now() };
  $('gtHome').classList.add('hidden');
  $('gtSession').classList.remove('hidden');
  renderTask();
  $('gtSession').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function endTaskListeners() { if (gtTaskOff) { gtTaskOff(); gtTaskOff = null; } gStopAll(); }
function taskDone(ok = true, note = '') {
  const task = gtSess.tasks[gtSess.i];
  endTaskListeners();
  gtSess.results[gtSess.i] = ok;
  const t = T();
  if (ok && task.step != null && task.idx != null) { t.stepTasks[task.step] = t.stepTasks[task.step] || {}; t.stepTasks[task.step][task.idx] = true; }
  saveG();
  if (ok) haptic(0.7);
  const box = $('gtTaskBody');
  if (box && note !== null) box.insertAdjacentHTML('beforeend', say(`<b>${ok ? PRAISE[Math.floor(Math.random() * PRAISE.length)] : 'Kein Problem.'}</b> ${note}`, ok ? 'ok' : ''));
  const nx = $('gtNext');
  if (nx) { nx.textContent = gtSess.i + 1 < gtSess.tasks.length ? 'Weiter →' : 'Abschließen'; nx.classList.add('primary'); }
}
function nextTask() {
  endTaskListeners();
  gtSess.i++;
  if (gtSess.i >= gtSess.tasks.length) { finishSession(); return; }
  renderTask();
}
function finishSession() {
  const t = T();
  if (!t.days.includes(today())) t.days.push(today());
  // the course step counts as done when all its tasks are done
  const step = gtSess.step && COURSE.find((c) => c.id === gtSess.step);
  let msg = '';
  if (step) {
    const all = (STEP_TASKS[step.id] || []).every((_, i) => (t.stepTasks[step.id] || {})[i]);
    if (all) { gs.course[step.id] = true; const nx = currentStep(gs); msg = `<b>Schritt „${step.title}“ geschafft! 🎉</b><br>${nx ? `Nächstes Mal: <b>${nx.title}</b>.` : 'Damit hast du den ganzen Kurs abgeschlossen!'}`; }
    else msg = `Gut gemacht! Beim nächsten Mal machen wir bei „${step.title}“ weiter.`;
  }
  saveG();
  plog.activity && plog.activity();
  const mins = Math.max(1, Math.round((Date.now() - gtSess.started) / 60000));
  $('gtSession').innerHTML = say(`${msg}<br>Du hast heute ${mins} Minute${mins === 1 ? '' : 'n'} geübt. Bis morgen – regelmäßig kurz üben bringt am meisten!`, 'ok') + '<button class="btn primary" id="gtBack">Fertig</button>';
  $('gtBack').onclick = () => { gtSess = null; $('gtSession').classList.add('hidden'); renderCourse(); };
  gtSess = { done: true };
}
function renderTask() {
  const task = gtSess.tasks[gtSess.i];
  const n = gtSess.tasks.length;
  const el = $('gtSession');
  el.innerHTML = `<div class="gt-top"><button class="btn" id="gtQuit" title="Übung beenden"><svg class="i"><use href="#i-x"/></svg></button><div class="gt-prog">${gtSess.tasks.map((_, i) => `<span class="${i < gtSess.i ? (gtSess.results[i] ? 'ok' : 'skip') : i === gtSess.i ? 'cur' : ''}"></span>`).join('')}</div><span class="muted small">${gtSess.i + 1}/${n}</span></div>
    <h3>${gtIcon(task.type)} ${esc(task.title)}</h3><div id="gtTaskBody" class="gt-body"></div>
    <div class="row-inline gt-foot"><button class="btn" id="gtSkip">Überspringen</button><button class="btn" id="gtNext">Weiter →</button></div>`;
  $('gtQuit').onclick = () => { endTaskListeners(); gtSess = null; el.classList.add('hidden'); renderCourse(); };
  $('gtSkip').onclick = () => { gtSess.results[gtSess.i] = false; nextTask(); };
  $('gtNext').onclick = () => { if (gtSess.results[gtSess.i] == null && !['info', 'rate'].includes(task.type) && !task.optional) { if (!confirm('Diese Aufgabe ist noch nicht geschafft. Trotzdem weiter?')) return; } nextTask(); };
  const body = $('gtTaskBody');
  body.innerHTML = task.html ? `<p>${task.html}</p>` : '';
  (TASKS[task.type] || TASKS.info)(task, body);
}
const selfBtn = (label = 'Selbst abhaken ✓') => `<button class="btn" data-self>${label}</button>`;
function bindSelf(body, note) { const b = body.querySelector('[data-self]'); if (b) b.onclick = () => taskDone(true, note || ''); }
async function micOn() { await setMic(true); return pitch.running; }
const TASKS = {
  info(task, body) {
    if (task.typeTip && TYPE_TIPS[T().type]) body.insertAdjacentHTML('beforeend', `<p class="g-tip">💡 ${TYPE_TIPS[T().type]}</p>`);
    if (task.board === 'strings') body.insertAdjacentHTML('beforeend', `<div class="g-board">${fretboardSVG({ frets: 5, left: gs.left, marks: STD.map((m, s) => ({ s, f: 0, t: STR_NAMES[s], cls: 'root' })) })}</div>`);
    if (task.board === 'frets') body.insertAdjacentHTML('beforeend', `<div class="g-board">${fretboardSVG({ frets: 5, left: gs.left, marks: [1, 2, 3, 4].map((f) => ({ s: 2, f, t: String(f) })) })}</div><p class="muted small">Finger 1–4 auf der D-Saite im 1.–4. Bund</p>`);
    if (task.board === 'penta') body.insertAdjacentHTML('beforeend', `<div class="g-board">${fretboardSVG({ frets: 9, left: gs.left, marks: scaleRun('pentaMin', 9, 5).map((x) => ({ s: x.s, f: x.f, t: rootName(x.m % 12, gNaming()), cls: x.m % 12 === 9 ? 'root' : '' })) })}</div>`);
    if (task.listen === 'open') { body.insertAdjacentHTML('beforeend', '<button class="btn" id="gtL">▶ Leere Saiten anhören (tief → hoch)</button>'); $('gtL').onclick = async () => { await engine.init(); STD.forEach((m, i) => engine.playNoteAs('guitar', m, 0.75, engine.now + 0.05 + i * 0.5, 1.2)); }; }
    if (task.listen === 'arp') { body.insertAdjacentHTML('beforeend', '<button class="btn" id="gtL">▶ Arpeggio anhören</button>'); $('gtL').onclick = async () => { await engine.init(); const v = voiceOf(9, 'm'); const seq = pickStrings(v, 'arp'); for (let k = 0; k < 12; k++) for (const s of seq[k % seq.length]) engine.playNoteAs('guitar', STD[s] + v.frets[s], 0.65, engine.now + 0.05 + k * 0.28, 1.2); }; }
    body.insertAdjacentHTML('beforeend', '<button class="btn primary" data-self>Verstanden – weiter ✓</button>');
    body.querySelector('[data-self]').onclick = () => { taskDone(true, null); nextTask(); };
  },
  quiz(task, body) {
    let q = 0, right = 0, ans = null;
    const ask = () => {
      if (q >= task.n) {
        const ok = right >= task.pass;
        body.querySelector('.gt-quiz').innerHTML = `<p><b>${right} von ${task.n} richtig.</b></p>${ok ? '' : '<button class="btn primary" id="gtAgain">Nochmal</button>'}`;
        if (ok) taskDone(true, task.kind === 'strings' ? 'Du kennst die Saiten!' : 'Bünde zählen klappt!');
        else $('gtAgain').onclick = () => { q = 0; right = 0; ask(); };
        return;
      }
      let marks, opts;
      if (task.kind === 'strings') { const s = Math.floor(Math.random() * 6); ans = STR_NAMES[s]; marks = [0, 1, 2, 3, 4, 5].map((f) => ({ s, f, t: '', cls: 'next' })); opts = STR_NAMES; engine.init().then(() => engine.playNoteAs('guitar', STD[s], 0.7, engine.now + 0.02, 1)); }
      else { const s = Math.floor(Math.random() * 6), f = 1 + Math.floor(Math.random() * 5); ans = String(f); marks = [{ s, f, t: '?', cls: 'next' }]; opts = ['1', '2', '3', '4', '5']; }
      body.querySelector('.gt-quiz').innerHTML = `<div class="g-board">${fretboardSVG({ frets: 5, left: gs.left, marks, labels: false })}</div><div class="g-chips gt-ans">${opts.map((o) => `<button data-a="${o}">${o}</button>`).join('')}</div><p class="muted small">Frage ${q + 1} von ${task.n} · ${right} richtig</p>`;
      body.querySelector('.gt-ans').onclick = (e) => {
        const b = e.target.closest('[data-a]');
        if (!b) return;
        const ok = b.dataset.a === ans;
        if (ok) right++;
        b.classList.add(ok ? 'on' : 'bad');
        if (!ok) body.querySelector(`.gt-ans [data-a="${ans}"]`).classList.add('on');
        q++; setTimeout(ask, ok ? 450 : 1100);
      };
    };
    body.insertAdjacentHTML('beforeend', '<div class="gt-quiz"></div>');
    ask();
  },
  tune(task, body) {
    body.insertAdjacentHTML('beforeend', `<div class="row-inline"><button class="btn primary" id="gtTn"><svg class="i"><use href="#i-fork"/></svg> Stimmgerät öffnen</button>${selfBtn('Ist gestimmt ✓')}</div><p class="muted small">Wenn alle sechs Saiten grün waren, hake ich das automatisch ab. Danach unten „Gitarre“ → „Lehrer“ antippen.</p>`);
    bindSelf(body);
    const on = () => { const tdone = gtSess && gtSess.tasks[gtSess.i] === task; if (tdone) taskDone(true, 'Alle Saiten gestimmt.'); };
    window.addEventListener('cantoro-tuned', on, { once: true });
    gtTaskOff = () => window.removeEventListener('cantoro-tuned', on);
    $('gtTn').onclick = () => { tnStrDone.clear(); tn.preset = 'gtr'; tn.next = true; saveTn(); tnSyncUI(); showTab('tune'); if (!tuner.running) tnStart(); };
  },
  notes(task, body) {
    const ns = task.notes.map(([s, f]) => ({ s, f, m: STD[s] + f }));
    let i = 0;
    const draw = () => { body.querySelector('.g-board').innerHTML = fretboardSVG({ frets: 5, left: gs.left, labels: false, marks: ns.map((n, k) => ({ s: n.s, f: n.f, t: String(n.f), cls: k < i ? 'done' : k === i ? 'next' : '' })) }); };
    body.insertAdjacentHTML('beforeend', `<div class="g-board"></div><p id="gtNInfo" class="gt-big-info">Spiel: ${STR_NAMES[ns[0].s]}-Saite, ${ns[0].f}. Bund</p><div class="row-inline"><button class="btn primary" id="gtNMic"><svg class="i"><use href="#i-mic"/></svg> Mikrofon an</button>${selfBtn()}</div>`);
    draw(); bindSelf(body);
    $('gtNMic').onclick = async () => {
      if (!(await micOn())) { $('gtNInfo').textContent = 'Kein Mikrofon – spiel trotzdem und hake dann selbst ab.'; return; }
      $('gtNMic').disabled = true;
      const off = pitch.on((ev) => {
        if (ev.type !== 'noteon' || i >= ns.length) return;
        if (ev.midi === ns[i].m) { i++; draw(); haptic(0.4); if (i >= ns.length) taskDone(true, 'Jeder Ton war klar zu hören.'); else $('gtNInfo').textContent = `Gut! Jetzt: ${STR_NAMES[ns[i].s]}-Saite, ${ns[i].f}. Bund`; }
        else if (Math.abs(ev.midi - ns[i].m) <= 2) $('gtNInfo').textContent = `Ich höre ${noteName(ev.midi, settings.naming)} – ${ev.midi < ns[i].m ? 'einen Bund weiter Richtung Korpus' : 'einen Bund weiter Richtung Kopf'}.`;
      });
      gtTaskOff = off;
    };
  },
  pad(task, body) {
    body.insertAdjacentHTML('beforeend', `<div class="gl-items">${task.chords.map(([r, t]) => `<div class="gl-item">${diagramSVG(voiceOf(r, t), { name: gName(r, t), left: gs.left })}</div>`).join('')}</div><div class="row-inline"><button class="btn primary" id="gtPad"><svg class="i"><use href="#i-hand"/></svg> Griff-Trainer öffnen</button>${selfBtn()}</div><p class="muted small">${task.mode === 'beat' ? 'Schaffe mindestens 60 % rechtzeitige Wechsel.' : 'Greif jeden Akkord einmal richtig – dann hake ich ab.'}</p>`);
    bindSelf(body);
    $('gtPad').onclick = () => {
      padHook = (r) => {
        if (!gtSess || gtSess.tasks[gtSess.i] !== task) return;
        const ok = task.mode === 'beat' ? r.total >= 4 && r.ok / r.total >= 0.6 : r.ok >= task.chords.length;
        if (ok) taskDone(true, task.mode === 'beat' ? `${r.ok} von ${r.total} Wechseln rechtzeitig.` : `Ø ${(r.avg / 1000).toFixed(1)} s pro Griff.`);
        else body.insertAdjacentHTML('beforeend', say(task.mode === 'beat' ? `${r.ok} von ${r.total} rechtzeitig – nimm das Tempo etwas zurück und probier es nochmal.` : 'Noch nicht alle Griffe geschafft – probier es nochmal, der Lernmodus zeigt dir, wo die Finger hingehören.'));
      };
      engine.init();
      fp.open({ chords: task.chords, mode: task.mode, order: 'seq', bpm: task.bpm || 60, beatsPerChord: 4, lowTop: $('fpLowTop').checked, left: gs.left, sound: false, autoStrum: true });
    };
  },
  chord(task, body) {
    const [r, t] = task.chord;
    const tt = T(), k = r + ',' + t;
    body.insertAdjacentHTML('beforeend', `<div class="gt-chord"><div class="gl-item">${diagramSVG(voiceOf(r, t), { name: gName(r, t), left: gs.left })}</div><div class="gt-chk"><div class="gl-meter"><div id="gtMeter"></div></div><div id="gtFb" class="gt-fb">Tippe auf „Prüfen“, greif den Akkord und schlag an.</div><div class="row-inline"><button class="btn primary" id="gtChk"><svg class="i"><use href="#i-mic"/></svg> Prüfen</button><button class="btn" id="gtPlayC">▶ Vorspielen</button>${selfBtn()}</div></div></div>`);
    bindSelf(body);
    $('gtPlayC').onclick = () => strum(voiceOf(r, t));
    $('gtChk').onclick = async () => {
      tt.chordTry[k] = (tt.chordTry[k] || 0) + 1; saveG();
      let good = 0, lastFb = 0;
      const ok = await gListenStart((ev) => {
        const s = ev.energy > 0.002 ? chordMatch(ev.chroma, r, t) : 0;
        $('gtMeter').style.width = Math.round(Math.max(0, (s - 0.5) / 0.45) * 100) + '%';
        const now = performance.now();
        if (now - lastFb > 600) { lastFb = now; const fb = chordFeedback(ev.chroma, ev.energy, r, t, gNaming()); $('gtFb').textContent = fb.text; $('gtFb').className = 'gt-fb ' + fb.level; }
        const top = bestChords(ev.chroma)[0];
        if (s > 0.8 && top.r === r) good++; else good = Math.max(0, good - 1);
        if (good >= 6) { tt.chordOk[k] = (tt.chordOk[k] || 0) + 1; saveG(); taskDone(true, `${gName(r, t)} klingt sauber.`); }
      });
      if (!ok) { $('gtFb').textContent = 'Kein Mikrofon verfügbar – spiel den Akkord, vergleiche mit „Vorspielen“ und hake selbst ab.'; return; }
      $('gtChk').disabled = true;
      gtTaskOff = () => gListenStop();
    };
  },
  changes(task, body) {
    const [A, B] = task.pair;
    body.insertAdjacentHTML('beforeend', `<div class="gl-items">${[A, B].map(([r, t]) => `<div class="gl-item">${diagramSVG(voiceOf(r, t), { name: gName(r, t), left: gs.left })}</div>`).join('')}</div><div class="row-inline"><button class="btn primary" id="gtCh"><svg class="i"><use href="#i-clock"/></svg> 60 Sekunden starten</button><span class="gl-big" id="gtChN">0</span><span class="muted small" id="gtChI">Ziel: ${task.goal} Wechsel</span></div><div class="gl-meter"><div id="gtChM"></div></div><div class="row-inline"><span class="muted small">Ohne Mikrofon? Zähl selbst:</span><input type="number" id="gtChSelf" class="n3" min="0" max="120" placeholder="0"><button class="btn" id="gtChSelfOk">Eintragen</button></div>`);
    $('gtChSelfOk').onclick = () => { const n = +$('gtChSelf').value || 0; if (n >= task.goal) taskDone(true, `${n} Wechsel – Ziel erreicht!`); else body.insertAdjacentHTML('beforeend', say(`${n} Wechsel – fast! Das Ziel sind ${task.goal}. Noch eine Runde?`)); };
    $('gtCh').onclick = async () => {
      let count = 0, cur = null, stable = 0;
      const end = performance.now() + 60000;
      const ok = await gListenStart((ev) => {
        const left = Math.max(0, end - performance.now());
        $('gtChI').textContent = `noch ${Math.ceil(left / 1000)} s · Ziel ${task.goal}`;
        $('gtChM').style.width = (100 - left / 600) + '%';
        if (!left) {
          gListenStop();
          if (count >= task.goal) taskDone(true, `${count} Wechsel in einer Minute!`);
          else body.insertAdjacentHTML('beforeend', say(`${count} Wechsel. Ziel sind ${task.goal} – achte auf den Ankerfinger und bewege alle Finger gleichzeitig. Noch eine Runde?`));
          $('gtCh').disabled = false;
          return;
        }
        if (ev.energy < 0.002) return;
        const sa = chordMatch(ev.chroma, A[0], A[1]), sb = chordMatch(ev.chroma, B[0], B[1]);
        const which = sa > 0.78 && sa > sb + 0.04 ? 'A' : sb > 0.78 && sb > sa + 0.04 ? 'B' : null;
        if (which && which !== cur) { stable++; if (stable >= 3) { if (cur) { count++; $('gtChN').textContent = count; } cur = which; stable = 0; } } else stable = 0;
      });
      if (!ok) { $('gtChI').textContent = 'Kein Mikrofon – zähle selbst und trag die Zahl unten ein.'; return; }
      $('gtCh').disabled = true;
      gtTaskOff = () => gListenStop();
    };
  },
  strum(task, body) {
    const [r, t] = task.chord;
    const v = voiceOf(r, t);
    const pick = task.pattern.startsWith('pick:');
    const pat = pick ? null : STRUMS.find((x) => x.id === task.pattern);
    const beats = task.beats || (pat && pat.beats) || 4, per = beats * 2;
    const steps = pick ? pickStrings(v, task.pattern.slice(5)).map((x) => x.map((s) => STR_NAMES[s]).join('+')) : pat.steps.map((d) => (d === 'D' ? '↓' : d === 'U' ? '↑' : '·'));
    const cnt = beats === 3 ? ['1', '+', '2', '+', '3', '+'] : ['1', '+', '2', '+', '3', '+', '4', '+'];
    body.insertAdjacentHTML('beforeend', `<div class="gt-chord"><div class="gl-item">${diagramSVG(v, { name: gName(r, t), left: gs.left })}</div><div class="gl-strum" id="gtSv">${steps.slice(0, per).map((d, i) => `<div class="st">${d}<small>${cnt[i] || ''}</small></div>`).join('')}</div></div>
      <div class="row-inline"><button class="btn primary" id="gtSt"><svg class="i"><use href="#i-play"/></svg> ${task.bars} Takte mitspielen</button><label class="chip tgl"><input type="checkbox" id="gtSDemo" checked><span>Cantoro spielt mit</span></label><span class="muted small" id="gtSI">${Math.round(task.bpm * (T().songTempo || 80) / 80)} BPM</span></div>`);
    $('gtSt').onclick = () => {
      if (gRun) { gStopAll(); $('gtSt').innerHTML = ico('play') + ` ${task.bars} Takte mitspielen`; return; }
      const onStep = (k) => { const c = k % per; [...$('gtSv').children].forEach((x, i) => x.classList.toggle('cur', i === c)); $('gtSI').textContent = `Takt ${Math.floor(k / per) + 1} von ${task.bars}`; };
      onStep.schedule = (k, time) => {
        if (!$('gtSDemo').checked) return;
        if (pick) { const seq = pickStrings(v, task.pattern.slice(5)); for (const s of seq[k % seq.length]) engine.playNoteAs('guitar', STD[s] + v.frets[s], 0.6, time, 1.2); }
        else { const d = pat.steps[k % pat.steps.length]; if (d) strum(v, d, time, d === 'D' && k % per === 0 ? 0.8 : 0.55, 0.5); }
      };
      gRun = stepper({ bpm: Math.round(task.bpm * (T().songTempo || 80) / 80), perBeat: 2, beats, steps: task.bars * per, onStep });
      gRun.done = () => { gStopAll(); taskDone(true, 'Gleichmäßig bleiben ist das Wichtigste – nächstes Mal ohne Cantoros Begleitung probieren.'); };
      $('gtSt').innerHTML = ico('stop') + ' Stopp';
    };
  },
  song(task, body) {
    const sg = SONGS.find((x) => x.id === task.song);
    body.insertAdjacentHTML('beforeend', `<p class="g-tip">💡 ${esc(sg.tip)}</p><div class="row-inline"><button class="btn primary" id="gtSong"><svg class="i"><use href="#i-music"/></svg> „${esc(sg.title)}“ öffnen</button>${selfBtn('Gespielt ✓')}</div><p class="muted small">Ich stelle das Tempo auf ${T().songTempo || 80} %. Spiel das Lied einmal ganz durch – mit Mikrofon bekommst du eine Bewertung.</p>`);
    bindSelf(body, 'Lied gespielt.');
    $('gtSong').onclick = () => {
      songHook = (pct) => {
        if (!gtSess || gtSess.tasks[gtSess.i] !== task) return;
        setGMode('course');
        if (pct == null || pct >= 60) taskDone(true, pct == null ? 'Lied durchgespielt!' : `${pct} % der Takte sauber.`);
        else $('gtTaskBody').insertAdjacentHTML('beforeend', say(`${pct} % der Takte waren sauber. Übe die Wechsel noch einmal einzeln, dann klappt es beim nächsten Durchgang besser.`));
      };
      setGMode('songs'); openSong(sg.id);
      songSt.tempo = T().songTempo || 80; renderSong();
    };
  },
  scale(task, body) {
    const ns = scaleRun(task.scale, task.root, task.pos);
    let i = 0;
    const draw = () => { body.querySelector('.g-board').innerHTML = fretboardSVG({ frets: 9, left: gs.left, labels: false, marks: ns.map((n, k) => ({ s: n.s, f: n.f, t: rootName(n.m % 12, gNaming()), cls: k < i ? 'done' : k === i ? 'next' : '' })) }); };
    body.insertAdjacentHTML('beforeend', `<div class="g-board"></div><p id="gtScI" class="gt-big-info">Erster Ton: ${noteName(ns[0].m, settings.naming)}</p><div class="row-inline"><button class="btn primary" id="gtSc"><svg class="i"><use href="#i-mic"/></svg> Mikrofon an</button><button class="btn" id="gtScD">▶ Vorspielen</button>${selfBtn()}</div>`);
    draw(); bindSelf(body);
    $('gtScD').onclick = async () => { await engine.init(); ns.forEach((n, k) => engine.playNoteAs('guitar', n.m, 0.7, engine.now + 0.05 + k * 0.32, 0.6)); };
    $('gtSc').onclick = async () => {
      if (!(await micOn())) return;
      $('gtSc').disabled = true;
      gtTaskOff = pitch.on((ev) => {
        if (ev.type !== 'noteon' || i >= ns.length) return;
        if (ev.midi === ns[i].m || ev.midi === ns[i].m + 12) { i++; draw(); if (i >= ns.length) taskDone(true, 'Die ganze Tonleiter!'); else $('gtScI').textContent = `Weiter: ${noteName(ns[i].m, settings.naming)} (${i}/${ns.length})`; }
      });
    };
  },
  rate(task, body) {
    body.insertAdjacentHTML('beforeend', `<div class="gt-opts">${[['easy', '😌 Zu leicht', 'Ich erhöhe das Tempo.'], ['ok', '🙂 Genau richtig', 'So machen wir weiter.'], ['hard', '😓 Zu schwer', 'Ich nehme das Tempo zurück.']].map(([v, l, d]) => `<button class="gt-opt" data-r="${v}"><b>${l}</b><small>${d}</small></button>`).join('')}</div>`);
    body.querySelector('.gt-opts').onclick = (e) => {
      const b = e.target.closest('[data-r]');
      if (!b) return;
      const t = T();
      t.songTempo = Math.max(60, Math.min(110, (t.songTempo || 80) + (b.dataset.r === 'easy' ? 10 : b.dataset.r === 'hard' ? -10 : 0)));
      saveG();
      gtSess.results[gtSess.i] = true;
      nextTask();
    };
  },
};

// ----- course -----
function renderCourse() {
  renderTeacher();
  gs.course = gs.course || {};
  const done = COURSE.filter((c) => gs.course[c.id]).length;
  $('gCourseBar').style.width = Math.round((done / COURSE.length) * 100) + '%';
  $('gCourseInfo').textContent = `${done} von ${COURSE.length} Schritten geschafft`;
  const cur = COURSE.find((c) => !gs.course[c.id]);
  const open = gs.courseOpen || (cur && cur.id);
  $('gCourse').innerHTML = COURSE.map((c, i) => `<div class="gc-step${gs.course[c.id] ? ' done' : ''}${c.id === open ? ' open' : ''}" data-c="${c.id}">
    <button class="gc-head" data-open="${c.id}"><span class="gc-n">${gs.course[c.id] ? '✓' : i + 1}</span><b>${c.title}</b><span class="muted small">ca. ${c.min} Min.</span></button>
    <div class="gc-body"><p>${c.text}</p><ul>${c.tips.map((t) => `<li>${t}</li>`).join('')}</ul>
    <div class="row-inline">${c.actions.map((a, k) => `<button class="btn${k === 0 ? ' primary' : ''}" data-act="${c.id}:${k}">${esc(a.label)}</button>`).join('')}
    <label class="chip tgl"><input type="checkbox" data-done="${c.id}" ${gs.course[c.id] ? 'checked' : ''}><span>Kann ich</span></label></div></div></div>`).join('');
}
$('gCourse').addEventListener('click', (e) => {
  const o = e.target.closest('[data-open]');
  if (o) { gs.courseOpen = gs.courseOpen === o.dataset.open ? '' : o.dataset.open; saveG(); renderCourse(); return; }
  const a = e.target.closest('[data-act]');
  if (!a) return;
  const [cid, k] = a.dataset.act.split(':');
  const act = COURSE.find((c) => c.id === cid).actions[+k];
  if (act.t === 'tab') setGMode(act.g);
  else if (act.t === 'tune') $('gTune').click();
  else if (act.t === 'lesson') { setGMode('teach'); gLesson = LESSONS.find((l) => l.id === act.id); renderLessons(); renderLesson(); setTimeout(() => $('gLesson').scrollIntoView({ behavior: 'smooth', block: 'start' }), 50); }
  else if (act.t === 'song') { setGMode('songs'); openSong(act.id); }
  else if (act.t === 'pad') { engine.init(); fp.open({ chords: act.chords || [[0, '']], mode: act.mode || 'learn', order: 'seq', bpm: 60, beatsPerChord: 4, lowTop: $('fpLowTop').checked, left: gs.left, sound: false, autoStrum: true }); }
});
$('gCourse').addEventListener('change', (e) => {
  const d = e.target.closest('[data-done]');
  if (!d) return;
  gs.course[d.dataset.done] = d.checked;
  if (d.checked) { const nx = COURSE.find((c) => !gs.course[c.id]); gs.courseOpen = nx ? nx.id : ''; haptic(0.6); }
  saveG(); renderCourse();
});

// ----- Griff-Trainer: the screen as a piece of fretboard -----
const fpSets = () => [
  ...LESSONS.filter((l) => l.chords && l.chords.length).map((l) => ({ id: 'l:' + l.id, name: `${l.title}: ${l.chords.map(([r, t]) => gName(r, t)).join(' ')}`, ch: l.chords })),
  ...PROGRESSIONS.map((p, i) => ({ id: 'p:' + i, name: p.name, ch: [...new Map(p.ch.map(([r, t]) => [r + t, [r, t]])).values()], seq: p.ch })),
  { id: 'sel', name: 'Gewählter Akkord (Griffe)', ch: null },
];
const fp = new FretPad({ engine, naming: gNaming, haptic: (v) => haptic(v), onResult: (r) => {
  if (padHook) { const h = padHook; padHook = null; h(r); }
  if (!r.total) return;
  gs.pad = gs.pad || {};
  for (const s of r.stats) {
    if (!s.ok || !s.ms) continue;
    const k = s.r + ',' + s.t;
    const e = (gs.pad[k] = gs.pad[k] || { best: 0, n: 0, last: 0 });
    e.n++; e.last = s.ms; if (!e.best || s.ms < e.best) e.best = s.ms;
  }
  saveG();
  toast(r.mode === 'beat' ? `Wechsel im Takt: ${r.ok}/${r.total} rechtzeitig` : `${r.ok}/${r.total} Griffe · Ø ${(r.avg / 1000).toFixed(1)} s`, 3000);
  plog.activity && plog.activity();
  renderPad();
} });
function renderPad() {
  const sets = fpSets();
  const cur = $('fpSet').value || gs.padSet || sets[0].id;
  $('fpSet').innerHTML = sets.map((x) => `<option value="${x.id}">${x.name}</option>`).join('');
  $('fpSet').value = sets.some((x) => x.id === cur) ? cur : sets[0].id;
  const rows = Object.entries(gs.pad || {}).map(([k, e]) => { const [r, t] = k.split(','); return { ...e, name: gName(+r, t) }; }).sort((a, b) => b.best - a.best);
  $('fpRes').innerHTML = rows.length ? '<table><tr><th>Akkord</th><th>Bestzeit</th><th>Zuletzt</th><th>Geübt</th></tr>' + rows.map((x) => `<tr><td><b>${x.name}</b></td><td>${(x.best / 1000).toFixed(1)} s</td><td>${(x.last / 1000).toFixed(1)} s</td><td>${x.n}×</td></tr>`).join('') + '</table><p>Langsamste Griffe stehen oben – die lohnen sich zum Üben.</p>' : 'Noch keine Übung.';
}
$('fpStart').onclick = () => {
  engine.init();
  const set = fpSets().find((x) => x.id === $('fpSet').value) || fpSets()[0];
  gs.padSet = set.id; saveG();
  const mode = $('fpMode').value;
  const chords = set.ch || [[gs.root, gs.type]];
  fp.open({ chords: mode === 'beat' && set.seq ? set.seq : chords, mode, order: mode === 'beat' ? 'seq' : $('fpOrder').value, bpm: +$('fpBpm').value || 60, beatsPerChord: +$('fpPer').value || 4, lowTop: $('fpLowTop').checked, left: gs.left, sound: $('fpSound').checked, autoStrum: $('fpAuto').checked });
};
// only when the guitar is opened for the first time
var gReady = false; function gOpen() { if (gReady) return; gReady = true; renderChords(); setGMode(gs.mode || 'course'); }
$('vMic').onclick = () => setMic(!pitch.running);

// sung notes act like played notes in score & trainers (without sound)
function routeSung(midi) {
  if (activeTab === 'score') { score.userNote(midi - settings.transpose); return; }
  if (activeTab !== 'trainer') return;
  const wait = engine.autoUntil ? engine.autoUntil - engine.now : 0;
  if (wait > 0) { // ignore our own reference tones coming through the speaker
    setTimeout(() => { if (pitch.stableMidi === midi) routeSung(midi); }, wait * 1000 + 60);
    return;
  }
  if (trainerMode === 'read') noteTrainer.userNote(midi, settings.naming);
  else ear.userNote(midi, settings.naming);
}

// expected pitch (as fractional midi) for a target note in the current temperament
const tunedMidi = (m) => m + engine.centsOffset(m) / 100;
const JUST = [0, 111.7, 203.9, 315.6, 386.3, 498.0, 590.2, 702.0, 813.7, 884.4, 1017.6, 1088.3];

// ----- singing along with the score: live intonation -----
let scoreTarget = null;
function onScoreTarget(t) {
  if (scoreTarget && scoreTarget.n) { // close previous note
    const avg = scoreTarget.sum / scoreTarget.n;
    scoreInto.n++; scoreInto.sum += avg;
    if (Math.abs(avg) <= tol()) scoreInto.ok++;
  }
  scoreTarget = t ? { ...t, n: 0, sum: 0 } : null;
  if (!t) $('singLive').textContent = pitch.running ? '🎙' : '';
}
function scoreDeviation(mf) {
  if (!scoreTarget) return null;
  let d = (mf - tunedMidi(scoreTarget.midi)) * 100;
  if (score.octaveFree) d = ((d % 1200) + 1800) % 1200 - 600;
  return d;
}

// ----- voice tab -----
const trace = []; // {t, mf, dev}
const into = { frames: 0, ok: 0, sum: 0, abs: 0 };
const range = { lo: null, hi: null };
const tol = () => +$('iTol').value;
let refMidi = 57;
let droneOn = false;

function devFromReference(mf) {
  if (droneOn) { // just intonation over the drone root
    const c = (mf - tunedMidi(refMidi)) * 100;
    const rel = ((c % 1200) + 1200) % 1200;
    let bd = 1e9;
    for (const j of [...JUST, 1200]) { const dd = rel - j; if (Math.abs(dd) < Math.abs(bd)) bd = dd; }
    return bd;
  }
  const m = Math.round(mf - engine.centsOffset(Math.round(mf)) / 100);
  return (mf - tunedMidi(m)) * 100;
}

function onPitchFrame(ev) {
  if (activeTab === 'edit') singFrame(ev);
  const has = ev.midiFloat != null;
  if (has && wu.running) wuFrame(ev);
  if (activeTab === 'score' && score.playing && scoreTarget && has) {
    const d = scoreDeviation(ev.midiFloat);
    if (Math.abs(d) < 150) { scoreTarget.n++; scoreTarget.sum += d; }
    const ok = Math.abs(d) <= tol();
    $('singLive').innerHTML = `♪ ${noteName(scoreTarget.midi, settings.naming)} <b class="${ok ? 'ok' : Math.abs(d) <= 2 * tol() ? 'warn' : 'bad'}">${d > 0 ? '+' : ''}${Math.round(d)} ct</b>`;
  }
  if (activeTab !== 'voice') return;
  const now = performance.now();
  if (has) {
    const dev = devFromReference(ev.midiFloat);
    trace.push({ t: now, mf: ev.midiFloat, dev });
    into.frames++; into.sum += dev; into.abs += Math.abs(dev);
    if (Math.abs(dev) <= tol()) into.ok++;
    const near = Math.round(ev.midiFloat);
    $('vNote').textContent = noteName(near, settings.naming);
    $('vNeedle').style.left = `${50 + Math.max(-50, Math.min(50, dev))}%`;
    $('vNeedle').className = 'needle ' + (Math.abs(dev) <= tol() ? 'ok' : Math.abs(dev) <= 2 * tol() ? 'warn' : 'bad');
    $('vInfo').textContent = `${ev.freq.toFixed(1)} Hz · ${dev > 0 ? '+' : ''}${dev.toFixed(0)} ct`;
    if (into.frames % 6 === 0) renderIntonation();
  } else {
    trace.push({ t: now, mf: null });
  }
  while (trace.length && now - trace[0].t > 10000) trace.shift();
  drawTraceSoon();
}

function renderIntonation() {
  if (!into.frames) { $('iInTune').textContent = $('iAvg').textContent = $('iTend').textContent = '–'; return; }
  $('iInTune').textContent = Math.round((100 * into.ok) / into.frames) + ' %';
  $('iAvg').textContent = '±' + Math.round(into.abs / into.frames) + ' ct';
  const m = into.sum / into.frames;
  $('iTend').textContent = Math.abs(m) < 4 ? 'genau' : m > 0 ? `zu hoch (+${Math.round(m)})` : `zu tief (${Math.round(m)})`;
}
$('iReset').onclick = () => { Object.assign(into, { frames: 0, ok: 0, sum: 0, abs: 0 }); renderIntonation(); };

const VOICE_TYPES = [['Bass', 40, 64], ['Bariton', 43, 67], ['Tenor', 48, 72], ['Alt', 53, 77], ['Mezzosopran', 57, 81], ['Sopran', 60, 84]];
function trackRange(m) {
  if (m < 28 || m > 96) return;
  range.lo = range.lo == null ? m : Math.min(range.lo, m);
  range.hi = range.hi == null ? m : Math.max(range.hi, m);
  $('rLow').textContent = noteName(range.lo, settings.naming);
  $('rHigh').textContent = noteName(range.hi, settings.naming);
  if (range.hi - range.lo >= 12) {
    const best = VOICE_TYPES.map(([n, lo, hi]) => [n, Math.abs(lo - range.lo) + Math.abs(hi - range.hi)]).sort((a, b) => a[1] - b[1])[0];
    $('rType').textContent = best[0];
  }
  clearTimeout(trackRange.t);
  trackRange.t = setTimeout(() => localStorage.setItem('cantoro-range', JSON.stringify(range)), 800);
}
$('rReset').onclick = () => { range.lo = range.hi = null; localStorage.removeItem('cantoro-range'); $('rLow').textContent = $('rHigh').textContent = $('rType').textContent = '–'; };

// reference tone / drone
$('vRef').innerHTML = Array.from({ length: 49 }, (_, i) => 36 + i).map((m) => `<option value="${m}">${noteName(m, settings.naming)}</option>`).join('');
$('vRef').value = refMidi;
$('vRef').onchange = () => { refMidi = +$('vRef').value; if (droneOn) startDrone(); };
$('vRefPlay').onclick = async () => { await engine.init(); engine.playNote(refMidi, 0.7, engine.now + 0.02, 1.5); markFor(refMidi, 1500); };
$('vRefChord').onclick = async () => {
  await engine.init();
  [0, 4, 7, 12].forEach((iv, i) => engine.playNote(refMidi + iv, 0.55, engine.now + 0.02 + i * 0.05, 2));
};
function startDrone() { engine.startDrone($('vFifth').checked ? [refMidi - 12, refMidi - 5] : [refMidi - 12, refMidi]); }
$('vDrone').onclick = async () => {
  await engine.init();
  droneOn = !droneOn;
  $('vDrone').classList.toggle('active', droneOn);
  if (droneOn) startDrone(); else engine.stopDrone();
};
$('vFifth').onchange = () => { if (droneOn) startDrone(); };
function markFor(m, ms) { markAll(m, 'mark-auto', true); followNotes([m]); setTimeout(() => markAll(m, 'mark-auto', false), ms); }

// pitch trace canvas
let traceRaf = 0;
function drawTraceSoon() { if (!traceRaf) traceRaf = requestAnimationFrame(() => { traceRaf = 0; drawTrace(); }); }
function drawTrace() {
  const c = $('vTrace');
  const w = c.clientWidth, h = c.clientHeight;
  if (!w || !h) return;
  const dpr = window.devicePixelRatio || 1;
  if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
  const g = c.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const light = document.documentElement.dataset.theme === 'light';
  g.fillStyle = light ? '#ffffff' : '#101119';
  g.fillRect(0, 0, w, h);
  const pts = trace.filter((p) => p.mf != null);
  const recent = pts.slice(-40).map((p) => p.mf).sort((a, b) => a - b);
  const center = recent.length ? recent[recent.length >> 1] : droneOn ? refMidi : 60;
  drawTrace.center = drawTrace.center == null ? center : drawTrace.center + (center - drawTrace.center) * 0.08;
  const span = 14;
  const lo = drawTrace.center - span / 2;
  const y = (mf) => h - ((mf - lo) / span) * h;
  g.font = '11px system-ui';
  for (let m = Math.ceil(lo); m <= lo + span; m++) {
    const yy = y(tunedMidi(m));
    const isC = m % 12 === 0;
    g.strokeStyle = isC ? (light ? '#9aa0b6' : '#4a4f6a') : (light ? '#e3e5ee' : '#24273a');
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(34, yy); g.lineTo(w, yy); g.stroke();
    g.fillStyle = light ? '#5e6378' : '#8c92ab';
    g.fillText(noteName(m, settings.naming), 2, yy + 4);
  }
  if (droneOn) {
    g.strokeStyle = '#ff9f1a';
    g.setLineDash([6, 4]);
    for (let o = -2; o <= 2; o++) { const yy = y(tunedMidi(refMidi) + 12 * o); g.beginPath(); g.moveTo(34, yy); g.lineTo(w, yy); g.stroke(); }
    g.setLineDash([]);
  }
  const now = performance.now();
  const x = (t) => w - ((now - t) / 10000) * (w - 34);
  g.lineWidth = 3;
  g.lineCap = 'round';
  let prev = null;
  for (const p of trace) {
    if (p.mf == null) { prev = null; continue; }
    if (prev) {
      const a = Math.abs(p.dev);
      g.strokeStyle = a <= tol() ? '#2ecc71' : a <= 2 * tol() ? '#ffc04d' : '#ff4d5e';
      g.beginPath(); g.moveTo(x(prev.t), y(prev.mf)); g.lineTo(x(p.t), y(p.mf)); g.stroke();
    }
    prev = p;
  }
}
new ResizeObserver(() => drawTrace()).observe($('vTrace'));

// ----- starting tone (key chord + first note of my part) -----
$('startToneBtn').onclick = async () => {
  if (!score.steps.length) { toast('Bitte zuerst ein Stück öffnen.'); return; }
  await engine.init();
  const k = scoreKey();
  let root = 48 + k.tonicPc;
  if (root < 53) root += 12;
  const third = k.mode === 'minor' ? 3 : 4;
  const t = engine.now + 0.05;
  [root - 12, root, root + third, root + 7].forEach((m) => engine.playNote(m, 0.55, t, 1.3));
  const first = score.startingNotes();
  first.forEach((m) => engine.playNote(m, 0.75, t + 1.5, 1.6));
  setTimeout(() => first.forEach((m) => markFor(m, 1800)), 1500);
  toast(`${k.label} · Anfangston ${first.map((m) => noteName(m, settings.naming)).join(', ') || '–'}`, 3000);
};

// ----- PWA: install, file handling, share target -----
let installEvt = null;
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
if (isApple) import('./apfel.js').then((A) => A.setupApfel({ esc, installed: standalone, save: (f) => { saving.by = f; } })).catch((e) => console.warn('iPhone/iPad:', e));
const forgets = !standalone && (mySystem === 'ios' || (mySystem === 'mac' && myBrowser === 'safari')); // Safari may empty a site that was not opened for a while; not the installed app
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installEvt = e;
  $('mlInstall').classList.remove('hidden');
  $('installBtn2').classList.remove('hidden');
  $('installRow').classList.remove('hidden');
});
/** the steps for every system; with a button that does it at once where the browser can */
async function howInstall() { const n = (await store.list().catch(() => [])).length; installGuide({ pieces: n, backup: () => $('backupBtn').click(), now: installEvt ? doInstall : null }); }
async function doInstall() {
  if (!installEvt) { howInstall(); return; }
  installEvt.prompt();
  await installEvt.userChoice.catch(() => {});
  installEvt = null;
  $('mlInstall').classList.add('hidden');
  $('installBtn2').classList.add('hidden');
}

$('installBtn2').onclick = doInstall;
if (standalone) $('installRow').classList.add('hidden');
window.addEventListener('appinstalled', () => { toast('Cantoro wurde installiert.'); $('mlInstall').classList.add('hidden'); $('installBtn2').classList.add('hidden'); });
if (standalone) $('installHint').textContent = 'Cantoro läuft als installierte App.';
else ['mlInstall', 'installBtn2', 'installRow'].forEach((id) => $(id).classList.remove('hidden'));

if ('launchQueue' in window) {
  window.launchQueue.setConsumer(async (params) => {
    if (!params.files || !params.files.length) return;
    const files = await Promise.all(params.files.map((h) => h.getFile()));
    importFiles(files);
  });
}
async function importShared() {
  try {
    const cache = await caches.open('webpiano-share');
    const keys = await cache.keys();
    const files = [];
    for (const req of keys) {
      const res = await cache.match(req);
      const name = decodeURIComponent(res.headers.get('x-filename') || 'Geteilt.musicxml');
      files.push(new File([await res.blob()], name));
      await cache.delete(req);
    }
    if (files.length) importFiles(files);
  } catch (e) { toast('Geteilte Datei konnte nicht geöffnet werden.'); }
}

// ---------------- practical extras ----------------
// keyboard shortcut help
function toggleHelp(force) {
  const h = $('help');
  const show = force != null ? force : h.classList.contains('hidden');
  h.classList.toggle('hidden', !show);
}
$('helpBtn').onclick = () => toggleHelp(true);
$('helpBtn2').onclick = () => toggleHelp(true);
$('keyTestBtn').onclick = $('keyTestBtn2').onclick = () => { toggleHelp(false); keyTest(); };
$('sPcLay').innerHTML = pcLayOptions();
$('sPcLay').onchange = (e) => pickPcLayout(e.target.value);
$('helpBook').onclick = () => openManual();
$('help').onclick = (e) => { if (e.target.id === 'help' || e.target.dataset.close != null) toggleHelp(false); };

// quick metronome from the keyboard bar (uses the tools metronome settings)
function quickMetro() {
  $('mStart').click();
  $('kbMetro').classList.toggle('on', metro.running);
  toast(metro.running ? `Metronom ${metro.bpm} BPM` : 'Metronom aus', 1000);
}
$('kbMetro').onclick = quickMetro;
$('mStart').addEventListener('click', () => $('kbMetro').classList.toggle('on', metro.running));

// keep the screen on while practising
let wakeLock = null, scanOn = false; // also while pages are being read
async function applyWakeLock() {
  try {
    if ((settings.wake || scanOn || activeTab === 'sing' || (activeTab === 'play' && reader.on())) && document.visibilityState === 'visible' && 'wakeLock' in navigator) {
      if (!wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); }
    } else if (wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch (e) { /* not allowed yet */ }
}
document.addEventListener('visibilitychange', applyWakeLock);
window.addEventListener('pointerdown', () => { if (settings.wake && !wakeLock) applyWakeLock(); }, { capture: true });
$('sNewAsk').checked = settings.newAsk !== false; $('sNewAsk').onchange = (e) => { settings.newAsk = e.target.checked; saveSettings(); };
$('sWake').checked = settings.wake;
$('sWake').onchange = (e) => { settings.wake = e.target.checked; saveSettings(); applyWakeLock(); };
$('sVibrate').checked = settings.vibrate;
$('sVibrate').onchange = (e) => { settings.vibrate = e.target.checked; saveSettings(); };
$('sPlayKeys').checked = settings.playKeys;
$('sEdHints').checked = settings.edHints !== false;
$('sEdPiano').checked = !!settings.edPiano;
$('sEdPiano').onchange = (e) => { settings.edPiano = e.target.checked; saveSettings(); if (activeTab === 'edit') setEdPiano(e.target.checked, true); };
$('sEdHints').onchange = (e) => { settings.edHints = e.target.checked; saveSettings(); renderHints(); };
$('sPlayKeys').onchange = (e) => { settings.playKeys = e.target.checked; saveSettings(); };
$('sStartKeys').checked = settings.startKeys;
// the keys-only fullscreen exists on phones only: tablets and computers do not offer the options
if (!isPhone) [$('sStartKeys'), $('sPlayKeys')].forEach((x) => { const row = x.closest('.srow'); if (row) row.classList.add('hidden'); });
$('sStartKeys').onchange = (e) => { settings.startKeys = e.target.checked; saveSettings(); toast(e.target.checked ? 'Cantoro startet ab jetzt im Tasten-Vollbild' : 'Cantoro startet ab jetzt im letzten Bereich', 2200); };
$('sPinch').checked = settings.pinchKeys;
$('sPinch').onchange = (e) => { settings.pinchKeys = e.target.checked; kbs.forEach((k) => { k.pinchOnKeys = settings.pinchKeys; }); saveSettings(); };

// show a scale / key on the keyboard
const SCALES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], harm: [0, 2, 3, 5, 7, 8, 11], penta: [0, 2, 4, 7, 9], blues: [0, 3, 5, 6, 7, 10] };
const SCALE_NAMES = { major: 'Dur', minor: 'Moll', harm: 'harm. Moll', penta: 'Pentatonik', blues: 'Blues' };
$('qScale').innerHTML = '<option value="">Tonleiter: aus</option>' + Object.keys(SCALES).flatMap((sc) => PCN.map((n, i) => `<option value="${i}:${sc}">${n.split('/')[0]} ${SCALE_NAMES[sc]}</option>`)).join('');
function applyScale() {
  kbs.forEach((k) => { k.clearMarks('scale'); k.clearMarks('scale-root'); });
  const v = settings.scale;
  $('qScale').value = v || '';
  if (!v) return;
  const [root, sc] = v.split(':');
  const pcs = SCALES[sc].map((x) => (x + +root) % 12);
  for (let m = 21; m <= 108; m++) {
    if (!pcs.includes(m % 12)) continue;
    kbs.forEach((k) => k.setMark(m, m % 12 === +root ? 'scale-root' : 'scale', true));
  }
}
$('qScale').onchange = (e) => { settings.scale = e.target.value; saveSettings(); applyScale(); };

// remember where we were (tab, piece, bar) so a reload continues there
function saveSession() {
  const A = $('app'), st = { tab: activeTab, look: { w: innerWidth, hand: inNotes() ? handFold : A.classList.contains('folded'), sub: A.dataset.sub || '', c: [...A.classList].filter((c) => /^(folded|side|side-(right|left|both))$/.test(c)) } };
  if (currentPiece && (currentPiece.kind === 'file' || currentPiece.kind === 'demo') && score.steps.length) {
    st.piece = { id: currentPiece.id, kind: currentPiece.kind };
    st.bar = score.currentMeasure();
    st.lib = $('library').classList.contains('hidden') ? 0 : 1;
  }
  if (inNotes(activeTab) && !$('library').classList.contains('hidden')) st.files = 1; // the files were open: a reload shows them again, not a piece
  localStorage.setItem('webpiano-session', JSON.stringify(st));
  rememberLast();
}
window.addEventListener('pagehide', saveSession);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { saveSession(); if (docView.open_) docView.flush(); } }); // drawings wait for a pause of the pen: not when the app goes away
async function restoreSession() {
  let st;
  try { st = JSON.parse(localStorage.getItem('webpiano-session') || 'null'); } catch (e) { st = null; }
  if (!st) return;
  const live = liveNow(); if (live && !params.has('tab')) { st.tab = 'sing'; st.files = 0; docView.goOn = live; }
  if (st.tab) showTab(st.tab); if (st.tab === 'sing' && (st.files || !(live || sessionStorage['cantoro-here']))) singHome();
  if (st.piece && st.tab !== 'sing') {
    if (st.piece.kind === 'file') {
      const rec = await store.get('scores', st.piece.id);
      if (rec && heavy.is(rec, heavyStuck)) { if (st.tab === 'score') heavy.hold(docs.active, rec.name); return; }
      await openStored(st.piece.id);
    }
    else { const d = DEMOS.find((x) => x.id === st.piece.id); if (d) await openScore(simpleToMusicXML(d), { id: d.id, kind: 'demo', name: d.title }); }
    if (st.bar > 1 && score.steps.length) score.gotoMeasure(st.bar);
    if (st.lib) $('library').classList.remove('hidden');
  } else if (st.files && inNotes(st.tab) && $('library').classList.contains('hidden')) { $('library').classList.remove('hidden'); renderLibrary(); }
}

// ---------------- touch: pinch-zoom the score, pull-to-refresh ----------------
(() => {
  const sheet = $('osmd');
  let pz = null;
  const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  // two fingers always belong to the zoom, also while the sheet scrolls along during playback
  sheet.addEventListener('touchstart', (e) => {
    if (e.touches.length === 2 && score.steps.length) {
      if (e.cancelable) e.preventDefault();
      score.userScrollAt = performance.now();
      sheet.scrollTo({ top: sheet.scrollTop, behavior: 'instant' }); // stops a running smooth scroll
      const svg = sheet.querySelector('.sheet-page') || sheet.querySelector('svg');
      pz = { d0: dist(e.touches), svg, scale: 1, z0: score.zoom / (score.drawnZoom || score.zoom) };
      if (svg) svg.style.transformOrigin = '0 0';
    }
  }, { passive: false });
  sheet.addEventListener('touchmove', (e) => {
    if (!pz || e.touches.length !== 2) return;
    if (e.cancelable) e.preventDefault();
    pz.scale = Math.max(0.4 / score.zoom, Math.min(2.5 / score.zoom, dist(e.touches) / pz.d0));
    if (pz.svg) pz.svg.style.transform = `scale(${pz.scale * pz.z0})`;
  }, { passive: false });
  const end = (e) => {
    if (!pz || e.touches.length) return;
    const k = pz.scale;
    pz = null;
    if (Math.abs(k - 1) > 0.04) zoomScore(k); else score.previewZoom(score.zoom / (score.drawnZoom || score.zoom));
  };
  sheet.addEventListener('touchend', end);
  sheet.addEventListener('touchcancel', end);
  // Ctrl + wheel, and two fingers on a touchpad (the browser reports them as Ctrl + wheel): zoom the notes, not the app
  const byWheel = (el, zoom) => el.addEventListener('wheel', (e) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    const d = e.deltaMode === 1 ? e.deltaY * 20 : e.deltaY;
    zoom(Math.exp(-Math.max(-60, Math.min(60, d)) * 0.0035));
  }, { passive: false });
  byWheel(sheet, (k) => { if (score.steps.length) zoomScore(k); });
  byWheel($('edSheet'), (k) => { editor.setZoom(k); });
})();

(() => {
  const ind = $('ptr');
  let st = null, penSeen = -1e4; for (const n of ['pointerdown', 'pointermove']) addEventListener(n, (e) => { if (e.pointerType === 'pen') penSeen = performance.now(); }, { capture: true, passive: true });
  const THRESH = 80;
  const scroller = (el) => {
    for (; el && el !== document.body; el = el.parentElement) {
      const cs = getComputedStyle(el);
      if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 1) return el;
    }
    return null;
  };
  document.addEventListener('touchstart', (e) => {
    st = null;
    if (e.touches.length !== 1) return;
    const t = e.target;
    // only from the title bar: on a sheet, a list or the keys a pull is writing, scrolling or playing, never "reload"
    if (!t.closest('.topbar, .lib-head') || t.closest('input, select, button') || e.touches[0].touchType === 'stylus' || performance.now() - penSeen < 1500) return;
    const sc = scroller(t);
    if (sc && sc.scrollTop > 0) return;
    st = { y0: e.touches[0].clientY, x0: e.touches[0].clientX, sc, pull: 0, active: false };
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    if (!st) return;
    if (e.touches.length !== 1) { st = null; ind.className = 'ptr'; return; }
    const dy = e.touches[0].clientY - st.y0, dx = e.touches[0].clientX - st.x0;
    if (!st.active) {
      if (dy < 10 || Math.abs(dx) > dy || (st.sc && st.sc.scrollTop > 0)) { if (dy < -5 || Math.abs(dx) > 12) st = null; return; }
      st.active = true;
    }
    e.preventDefault();
    st.pull = Math.min(130, (dy - 10) * 0.55);
    ind.style.transform = `translate(-50%, ${st.pull}px) rotate(${st.pull * 3}deg)`;
    ind.className = 'ptr show' + (st.pull >= THRESH * 0.55 + 20 ? ' ready' : '');
  }, { passive: false });
  const end = () => {
    if (!st) return;
    const go = st.active && st.pull >= THRESH * 0.55 + 20;
    st = null;
    if (go) {
      ind.style.transform = ''; ind.className = 'ptr'; reloadApp();
    } else { ind.style.transform = ''; ind.className = 'ptr'; }
  };
  document.addEventListener('touchend', end);
  document.addEventListener('touchcancel', end);
})();



// ================= smart features =================
const plog = new PracticeLog();
plog.busy = () => score.playing || metro.running || wu.running || droneOn;
engine.busy = () => !!(plog.busy() || editor.play); // then the sound output is not made anew
const keyDet = new KeyDetector();
try { const r = JSON.parse(localStorage.getItem('cantoro-range') || 'null'); if (r && r.lo != null) { trackRange(r.lo); trackRange(r.hi); } } catch (e) { /* ignore */ }

// ----- key detection on the piano tab -----
const KEY_DE = { major: ['C', 'Des', 'D', 'Es', 'E', 'F', 'Fis', 'G', 'As', 'A', 'B', 'H'], minor: ['c', 'cis', 'd', 'es', 'e', 'f', 'fis', 'g', 'gis', 'a', 'b', 'h'] };
const KEY_EN = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const keyLabel = (k) => (settings.naming === 'en' ? `${KEY_EN[k.tonic]} ${k.mode === 'major' ? 'major' : 'minor'}` : `${KEY_DE[k.mode][k.tonic]}-${k.mode === 'major' ? 'Dur' : 'Moll'}`);
let keyT = 0, lastKey = null;
function scheduleKeyBadge() {
  clearTimeout(keyT);
  keyT = setTimeout(() => {
    const k = keyDet.detect();
    const b = $('keyBadge');
    if (!k || k.conf < 0.3) { b.classList.add('hidden'); lastKey = null; return; }
    lastKey = k;
    b.innerHTML = `${ico('key', 'i sm')} <span>Tonart</span> <b>${keyLabel(k)}</b><i style="--c:${Math.round(k.conf * 100)}%"></i>`;
    b.classList.remove('hidden');
  }, 350);
}
$('keyBadge').onclick = () => {
  if (!lastKey) return;
  const v = `${lastKey.tonic}:${lastKey.mode === 'major' ? 'major' : 'minor'}`;
  settings.scale = settings.scale === v ? '' : v;
  saveSettings(); applyScale();
  toast(settings.scale ? `${keyLabel(lastKey)}: Tonleiter auf den Tasten markiert` : 'Tonleiter-Anzeige aus', 1800);
};

// ----- problem spots / measure heat map -----
const pieceKey = (p) => p && `cantoro-spots:${p.kind}:${p.id}`;
function loadSpots(piece) {
  score.measStats = {};
  try { score.measStats = JSON.parse(localStorage.getItem(pieceKey(piece)) || '{}'); } catch (e) { /* ignore */ }
  renderMeasureMap();
}
let spotT = 0;
function saveSpotsSoon() {
  clearTimeout(spotT);
  spotT = setTimeout(() => { if (currentPiece) localStorage.setItem(pieceKey(currentPiece), JSON.stringify(score.measStats)); updateSpotBtn(); }, 600);
}
function heatColor(h) {
  if (h <= 0) return 'var(--ok)';
  if (h < 0.15) return '#8fd16a';
  if (h < 0.3) return '#ffc04d';
  if (h < 0.5) return '#ff8a3d';
  return 'var(--bad)';
}
function renderMeasureMap() {
  const n = score.measureCount || 0;
  const box = $('measureMap');
  // the error map only helps while practising (or when there are results / a loop): in "listen" it is just a second seek bar
  const useful = score.mode !== 'listen' || score.loop.on || Object.keys(score.measStats || {}).length > 0;
  $('measureMapRow').classList.toggle('hidden', !n || !useful);
  if (!n || !useful) return;
  if (box.children.length !== n) {
    box.innerHTML = '';
    for (let i = 0; i < n; i++) {
      const c = document.createElement('i');
      c.dataset.m = i;
      c.title = 'Takt ' + (i + 1);
      box.appendChild(c);
    }
  }
  for (let i = 0; i < n; i++) paintMeasure(i);
  markCurrentMeasure();
  updateSpotBtn();
}
function paintMeasure(i) {
  const c = $('measureMap').children[i];
  if (!c) return;
  const st = score.measStats[i];
  c.style.background = st ? heatColor(heat(st)) : '';
  c.classList.toggle('loop', score.loop.on && i + 1 >= score.loop.a && i + 1 <= score.loop.b);
}
let curCell = null;
function markCurrentMeasure() {
  const c = $('measureMap').children[score.currentMeasure() - 1];
  if (c === curCell) return;
  if (curCell) curCell.classList.remove('cur');
  curCell = c;
  if (c) c.classList.add('cur');
}
$('measureMap').addEventListener('click', (e) => {
  const c = e.target.closest('i');
  if (c && score.steps.length) score.gotoMeasure(+c.dataset.m + 1);
});
function updateSpotBtn() {
  const sp = problemSpots(score.measStats)[0];
  $('spotBtn').classList.toggle('hidden', !sp);
  if (sp) $('spotTxt').textContent = `Schwierig: T. ${sp.a}${sp.b > sp.a ? '–' + sp.b : ''} üben`;
}
function practiceSpot(sp) {
  sp = sp || problemSpots(score.measStats)[0];
  if (!score.steps.length) { toast('Bitte zuerst ein Stück öffnen.'); return; }
  if (!sp) { toast('Noch keine Problemstellen erkannt – spiel das Stück im Mitspiel- oder Warte-Modus.', 3500); return; }
  if (score.playing) score.pause();
  const a = Math.max(1, sp.a - (sp.b - sp.a < 1 ? 1 : 0)), b = Math.min(score.measureCount, sp.b + (sp.b - sp.a < 1 ? 1 : 0));
  $('loopA').value = a; $('loopB').value = b; $('loopOn').checked = true;
  $('adaptive').checked = true; score.adaptive = true; $('speedUp').checked = false; score.speedUp.on = false;
  applyLoop();
  const t = Math.min(+$('tempo').value, 70);
  $('tempo').value = t; applyTempo();
  if (score.mode === 'listen') { $('modeSel').value = 'wait'; score.mode = 'wait'; }
  score.gotoMeasure(a);
  toast(`Smart-Schleife: Takt ${a}–${b} bei ${t} % – das Tempo steigt automatisch, wenn es sauber läuft.`, 4000);
}
$('spotBtn').onclick = () => practiceSpot();
$('spotReset').onclick = () => { score.measStats = {}; saveSpotsSoon(); renderMeasureMap(); toast('Fehlerkarte gelöscht', 1200); };

// ----- choose the singer's own voice in choir scores from the measured range -----
function autoVoice() {
  if (range.lo == null || range.hi - range.lo < 10 || !score.staves) return;
  const vocal = score.staves.filter((s) => s.role !== 'Instrument');
  if (vocal.length < 2) return;
  const span = {};
  for (const st of score.steps) for (const n of st.notes) {
    const r = span[n.staff] || (span[n.staff] = { lo: 127, hi: 0 });
    r.lo = Math.min(r.lo, n.midi); r.hi = Math.max(r.hi, n.midi);
  }
  let best = null;
  for (const s of vocal) {
    const r = span[s.id];
    if (!r) continue;
    const out = Math.max(0, range.lo - r.lo) + Math.max(0, r.hi - range.hi);
    const center = Math.abs((r.lo + r.hi) / 2 - (range.lo + range.hi) / 2);
    const cost = out * 3 + center;
    if (!best || cost < best.cost) best = { s, cost };
  }
  if (!best) return;
  score.practice = new Set([best.s.id]);
  if (best.s.role) localStorage.setItem('webpiano-ownvoice', best.s.role);
  toast(`Passend zu deinem Stimmumfang: ${best.s.label}`, 2500);
}

// ----- practice plan: hard places come back (ueplan.js) -----
uePlan = setupPlan({
  score, settings, save: saveSettings, dialog: libDialog, toast: (m, ms) => toast(m, ms), esc, ico, piece: () => (currentPiece && currentPiece.kind === 'file' && currentPiece.id ? currentPiece : null),
  names: async () => new Map((await store.list().catch(() => [])).map((r) => [r.id, r.name])), changed: () => { if ($('library').dataset.sec === 'hist') uePlan.strip($('histBox')); if (activeTab === 'trainer' && trainerMode === 'dash') renderCoach(); },
  go: async (x) => { if (score.playing) stopEverything(); if (sets.running()) sets.end(); if (docView.open_) docView.flush(); await practiceBars(x.id, x.a, x.b, true); },
});
$('spotKeep').onclick = () => { if (!score.steps.length) { toast('Bitte zuerst ein Stück öffnen.'); return; } const a = +$('loopA').value || 1, b = +$('loopB').value || a; uePlan.add(Math.min(a, b), Math.max(a, b)); };
$('planBtn').onclick = () => uePlan.show();
/** the bar with this printed number, counted from 1 (an upbeat and the parts of a stack shift the numbers) */
function barIndex(no) { const M = score.osmd && score.osmd.Sheet ? score.osmd.Sheet.SourceMeasures : [], i = M.findIndex((m) => m.MeasureNumberXML === no); return i >= 0 ? i + 1 : no; }
/** opens a piece in Üben with these bars (counted from 1) as the loop; slow: the way for a hard place */
async function practiceBars(id, a, b, slow = false) {
  showTab('score'); if (!currentPiece || currentPiece.id !== id || !score.steps.length) await openStored(id); $('library').classList.add('hidden'); if (!currentPiece || !score.steps.length) return false;
  a = Math.max(1, Math.min(score.measureCount, a)); b = Math.max(a, Math.min(score.measureCount, b));
  if (slow) ueben.part(a, b); else { $('loopA').value = a; $('loopB').value = b; $('loopOn').checked = true; applyLoop(); score.gotoMeasure(a); } return true;
}
/** a stack plays on by itself: the next part begins as the one before was heard (speed, own voice, loudness) */
async function nextOfStack() {
  if (score.mode !== 'listen' || score.conduct || score.loop.on || activeTab !== 'score' || !sets.stacked() || !sets.next()) return; const was = currentPiece, ids = (score.staves || []).map((s) => s.label).join('|');
  const keep = { tempo: +$('tempo').value, prac: [...score.practice].map((id) => score.staves.findIndex((s) => s.id === id)), mix: score.staffMix.map((m) => ({ ...m })), lead: score.lead, sound: score.voiceSound };
  await sets.step(1); if (activeTab !== 'score' || !currentPiece || currentPiece === was || currentPiece.id !== sets.piece() || score.playing || !$('library').classList.contains('hidden')) return;
  setPct(keep.tempo); if ((score.staves || []).map((s) => s.label).join('|') === ids) { score.practice = new Set(keep.prac.map((i) => (score.staves[i] || {}).id).filter((x) => x != null)); keep.mix.forEach((m, i) => Object.assign(score.staffMix[i], m)); score.lead = keep.lead; score.voiceSound = keep.sound; renderPracticeChips(); renderMixer(); }
  const c = score.countIn; score.countIn = false; try { await score.play(); } finally { score.countIn = c; }
}

// ----- last piece: resume card -----
function rememberLast() {
  if (!currentPiece || !(currentPiece.kind === 'file' || currentPiece.kind === 'demo') || !score.steps.length) return;
  localStorage.setItem('cantoro-last', JSON.stringify({ id: currentPiece.id, kind: currentPiece.kind, name: currentPiece.name, bar: score.currentMeasure(), of: score.measureCount, t: Date.now() }));
}
function lastPiece() { try { return JSON.parse(localStorage.getItem('cantoro-last') || 'null'); } catch (e) { return null; } }
async function resumeLast(spot) {
  const l = lastPiece();
  if (!l) return;
  showTab('score');
  if (!currentPiece || currentPiece.id !== l.id) {
    if (l.kind === 'file') await openStored(l.id);
    else { const d = DEMOS.find((x) => x.id === l.id); if (d) await openScore(simpleToMusicXML(d), { id: d.id, kind: 'demo', name: d.title }); }
  }
  $('library').classList.add('hidden');
  if (spot) practiceSpot(spot);
  else if (l.bar > 1) score.gotoMeasure(l.bar);
}

// ----- practice dashboard & coach -----
const fmtMin = (s) => Math.round(s / 60);
function renderStreak() {
  const n = plog.streak();
  const b = $('streakBadge');
  b.classList.toggle('hidden', n < 2);
  b.innerHTML = `${ico('flame', 'i sm')}${n}`;
  b.title = `${n} Tage in Folge geübt`;
}
function renderDash() {
  const today = plog.today(), goal = plog.goal * 60;
  $('dToday').textContent = fmtMin(today);
  $('dGoalV').textContent = plog.goal;
  $('dGoal').value = plog.goal;
  const C = 2 * Math.PI * 50;
  const arc = $('goalArc');
  arc.style.strokeDasharray = C;
  arc.style.strokeDashoffset = C * (1 - Math.min(1, today / goal));
  $('goalRing').classList.toggle('done', today >= goal);
  $('dStreak').textContent = plog.streak();
  const wk = plog.week();
  $('dWeek').textContent = fmtMin(wk.reduce((s, d) => s + d.secs, 0));
  const max = Math.max(goal, ...wk.map((d) => d.secs));
  $('dChart').innerHTML = wk.map((d) => `<div class="wc ${d.today ? 'today' : ''} ${d.secs >= goal ? 'hit' : ''}" title="${fmtMin(d.secs)} Min."><em>${fmtMin(d.secs) || ''}</em><span style="height:${Math.max(2, (104 * d.secs) / max)}px"></span><small>${d.label}</small></div>`).join('')
    + `<div class="wgoal" style="bottom:${22 + (104 * goal) / max}px" title="Tagesziel"></div>`;
  const AREAS = [['play', 'Klavier'], ['score', 'Üben'], ['voice', 'Coach'], ['read', 'Notenlesen'], ['ear', 'Gehör'], ['tools', 'Metronom']];
  const tot = AREAS.reduce((s, [a]) => s + plog.areaWeek(a), 0);
  $('dAreas').innerHTML = tot
    ? `<div class="abar">${AREAS.map(([a, n]) => { const v = plog.areaWeek(a); return v ? `<span class="ar ar-${a}" style="flex:${v / tot}" title="${n}: ${fmtMin(v)} Min."></span>` : ''; }).join('')}</div><div class="alegend">${AREAS.filter(([a]) => plog.areaWeek(a)).map(([a, n]) => `<span><i class="ar-${a}"></i>${n} ${fmtMin(plog.areaWeek(a))}′</span>`).join('')}</div>`
    : '<p class="muted small">Noch keine Übezeit diese Woche – leg los!</p>';
  renderCoach();
  const ps = plog.topPieces(4);
  $('dPieces').innerHTML = ps.length ? '' : '<p class="muted small">Öffne ein Stück im Noten-Bereich – die Übezeit wird hier gesammelt.</p>';
  ps.forEach((p) => {
    const el = document.createElement('div');
    el.className = 'item';
    el.innerHTML = `<span class="ic">${ico('music')}</span><div class="tx"><div class="t1">${esc(p.name)}</div><div class="t2">${fmtMin(p.secs)} Min. geübt · ${new Date(p.last).toLocaleDateString('de-DE')}</div></div>`;
    const l = lastPiece();
    if (l && l.name === p.name) { el.onclick = () => resumeLast(); el.classList.add('link'); }
    $('dPieces').appendChild(el);
  });
}
async function renderCoach() {
  const tips = [], x = await uePlan.next(); if (x) tips.push({ ic: 'repeat', t: `Heute wieder: ${planBars(x)}`, d: `„${x.name}“ aus deinem Übe-Plan. Langsam anfangen, es wird von selbst schneller.`, a: 'Üben', f: () => uePlan.go(x) });
  const l = lastPiece();
  if (l) {
    let ms = {};
    try { ms = JSON.parse(localStorage.getItem(pieceKey(l)) || '{}'); } catch (e) { /* ignore */ }
    const sp = problemSpots(ms)[0];
    if (sp) tips.push({ ic: 'repeat', t: `Problemstelle in „${l.name}“`, d: `Takt ${sp.a}–${sp.b} hatte die meisten Fehler. Smart-Schleife mit langsamem Start.`, a: 'Stelle üben', f: () => resumeLast(sp) });
    else tips.push({ ic: 'music', t: `Weiter mit „${l.name}“`, d: `Zuletzt bei Takt ${l.bar}. Tipp: Warte-Modus zeigt dir Problemstellen automatisch.`, a: 'Fortsetzen', f: () => resumeLast() });
  }
  if (plog.areaWeek('voice') < 180) tips.push({ ic: 'mic', t: 'Einsingen', d: range.lo != null ? 'Fünfton-Skala durch deinen gemessenen Stimmumfang – mit Intonationskontrolle.' : 'Fünfton-Skala halbtonweise aufwärts – sing mit Mikrofon, dann misst Cantoro auch deinen Umfang.', a: 'Starten', f: () => { showTab('voice'); $('wuPattern').value = 'five'; startWarmup(); } });
  if (plog.areaWeek('ear') < 180) tips.push({ ic: 'ear', t: 'Gehörbildung', d: 'Fünf Minuten Intervalle hören – trainiert das innere Hören beim Blattsingen.', a: 'Los', f: () => { showTab('trainer'); document.querySelector('#trainerSeg [data-t=ear]').click(); $('earMode').value = 'interval'; $('earMode').dispatchEvent(new Event('change')); $('earStart').click(); } });
  if (plog.areaWeek('read') < 180) tips.push({ ic: 'eye', t: 'Noten lesen', d: 'Schnelles Notenlesen im Bassschlüssel – auch für Sänger ein Gewinn.', a: 'Los', f: () => { showTab('trainer'); document.querySelector('#trainerSeg [data-t=read]').click(); $('trClef').value = 'F'; $('trClef').dispatchEvent(new Event('change')); $('trStart').click(); } });
  if (plog.today() >= plog.goal * 60) tips.unshift({ ic: 'flame', t: 'Tagesziel erreicht!', d: `${fmtMin(plog.today())} Min. heute – stark. Jede weitere Minute zählt für die Woche.`, a: '', f: null });
  $('dCoach').innerHTML = '';
  tips.slice(0, 4).forEach((t) => {
    const el = document.createElement('div');
    el.className = 'tip-card';
    el.innerHTML = `<span class="tc-ic">${ico(t.ic)}</span><div class="tx"><b>${esc(t.t)}</b><span>${esc(t.d)}</span></div>${t.a ? `<button class="btn">${t.a}</button>` : ''}`;
    if (t.f) el.querySelector('button').onclick = t.f;
    $('dCoach').appendChild(el);
  });
}
$('dGoal').onchange = () => { plog.goal = +$('dGoal').value; plog.save(); renderDash(); };
plog.listeners.add(() => { renderStreak(); if (activeTab === 'trainer' && trainerMode === 'dash') renderDash(); });
renderStreak();

// ----- vocal warm-up generator -----
const wu = { running: false, timers: [], keys: [], i: 0, target: null, res: [] };
$('wuPattern').innerHTML = WARMUPS.map((w) => `<option value="${w.id}">${w.name}</option>`).join('');
$('wuTempo').oninput = () => { $('wuTempoV').textContent = $('wuTempo').value + '%'; };
function wuRange() {
  const v = $('wuRange').value;
  if (v === 'auto') {
    if (range.lo != null && range.hi - range.lo >= 12) return [range.lo, range.hi];
    const e = $('earRange').value.split(',').map(Number);
    return e;
  }
  return v.split(',').map(Number);
}
function stopWarmup() {
  wu.running = false;
  wu.timers.forEach(clearTimeout); wu.timers = [];
  wu.target = null;
  engine.stopAll();
  $('wuStart').innerHTML = `${ico('play')} Start`;
  $('wuStart').classList.add('primary');
  const ok = wu.res.filter((r) => r === 'ok').length;
  $('wuInfo').textContent = wu.res.length ? `Fertig · ${ok}/${wu.res.length} Stufen sauber getroffen` : '';
}
async function startWarmup() {
  if (wu.running) { stopWarmup(); return; }
  await engine.init();
  const w = WARMUPS.find((x) => x.id === $('wuPattern').value) || WARMUPS[0];
  const [lo, hi] = wuRange();
  wu.keys = warmupKeys(w, lo, hi, $('wuDir').value);
  wu.running = true; wu.i = 0; wu.res = wu.keys.map(() => null);
  $('wuStart').innerHTML = `${ico('stop')} Stopp`;
  $('wuStart').classList.remove('primary');
  $('wuSteps').innerHTML = wu.keys.map((k, i) => `<span data-i="${i}">${noteName(k, settings.naming)}</span>`).join('');
  const sp = 100 / +$('wuTempo').value;
  const beat = w.beat * sp;
  const step = (i) => {
    if (!wu.running) return;
    if (i >= wu.keys.length) { stopWarmup(); toast('Einsingen beendet 🎶', 2000); return; }
    wu.i = i;
    const k = wu.keys[i];
    [...$('wuSteps').children].forEach((c, j) => c.classList.toggle('cur', j === i));
    $('wuSteps').children[i]?.scrollIntoView({ block: 'nearest', inline: 'center' });
    $('wuInfo').textContent = `Stufe ${i + 1}/${wu.keys.length} · Grundton ${noteName(k, settings.naming)} · Silbe: ${w.syll}`;
    const t = engine.now + 0.05;
    // cadence chord, then the pattern played once as a model, then the singer repeats with a soft chord pad
    const chordDur = 0.9 * sp;
    [k - 12, k, k + 4, k + 7].forEach((m) => engine.playNote(m, 0.45, t, chordDur));
    let tt = t + chordDur + 0.1;
    if (w.steps.length > 1) {
      w.steps.forEach((d) => { engine.playNote(k + d, 0.6, tt, beat * (w.stacc ? 0.4 : 0.95)); tt += beat; });
    } else { engine.playNote(k, 0.6, tt, 1.2 * sp); tt += 1.4 * sp; }
    const singStart = tt + 0.15;
    const singDur = w.steps.length > 1 ? w.steps.length * beat : w.beat * sp;
    [k - 12, k + 7].forEach((m) => engine.playNote(m, 0.22, singStart, singDur));
    wu.target = { notes: w.steps.map((d) => k + d), from: singStart, to: singStart + singDur, hit: new Set(), dev: [] };
    const wait = (singStart + singDur - engine.now + 0.35) * 1000;
    wu.timers.push(setTimeout(() => {
      const tg = wu.target;
      if (pitch.running && tg) {
        const need = new Set(tg.notes);
        const frac = [...need].filter((m) => tg.hit.has(m)).length / need.size;
        const avg = tg.dev.length ? tg.dev.reduce((a, b) => a + Math.abs(b), 0) / tg.dev.length : 99;
        wu.res[i] = frac >= 0.8 && avg <= 25 ? 'ok' : frac >= 0.5 ? 'warn' : 'bad';
        $('wuSteps').children[i]?.classList.add(wu.res[i]);
      }
      step(i + 1);
    }, wait));
  };
  if (!pitch.running) toast('Tipp: Mikrofon einschalten – dann wird jede Stufe auf Intonation geprüft.', 3000);
  step(0);
}
// the note of the pattern that is sung – an octave lower or higher counts, too
function wuNote(m) { return wu.target ? wu.target.notes.find((n) => (m - n) % 12 === 0) : null; }
function wuSung(midi) {
  const tg = wu.target;
  if (!tg || engine.now < tg.from - 0.1 || engine.now > tg.to + 0.4) return;
  const n = wuNote(midi);
  if (n != null) tg.hit.add(n);
}
// called from pitch frames for cent deviation tracking
function wuFrame(ev) {
  const tg = wu.target;
  if (!tg || engine.now < tg.from || engine.now > tg.to) return;
  const m = Math.round(ev.midiFloat);
  if (wuNote(m) != null) tg.dev.push((ev.midiFloat - m) * 100);
}
$('wuStart').onclick = startWarmup;

// ================= notation editor =================
const noteIcon = (id) => {
  const filled = !['w', 'h'].includes(id);
  const flags = { e: 1, s: 2, t: 3, x: 4 }[id] || 0, gap = flags > 3 ? 3.1 : 4.2;
  let f = '';
  for (let i = 0; i < flags; i++) f += `<path d="M15.2 ${3 + i * gap}c0 2.6 4.3 3.4 3.4 7.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`;
  const head = `<ellipse cx="10.5" cy="18" rx="4.4" ry="3.1" transform="rotate(-22 10.5 18)" ${filled ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="1.8"'}/>`;
  const stem = id === 'w' ? '' : '<path d="M14.6 17.2V3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>';
  return `<svg viewBox="0 0 24 24" class="nt">${head}${stem}${f}</svg>`;
};
$('edSelBar').innerHTML = barHtml();
const editor = new Editor({
  container: $('edSheet'),
  engine,
  hooks: {
    toast: (m) => toast(m, 3500),
    single: () => !!(plaus || nq), // while checking a tap takes just one note of a chord
    transpose: () => settings.transpose,
    naming: () => settings.naming,
    onChange: () => { syncEditorUI(); if (nq) nqSync(); },
    onPreTap: (i) => nqOpen(i),
    onTap: () => { if (plaus || (nq && nq.pre == null)) nqOpen(); else if (nq) nqClose(false); },
    noteName: (m) => noteName(m, settings.naming),
    onPre: () => renderPre(),
    chordTones: (ch) => chordTones(ch),
    figured: (text, bass, fifths, prev) => figuredTones(text, bass, fifths, prev),
    room: () => roomIn(editor.sc.room),
    expr: () => ({ on: settings.expr.on, human: settings.expr.human, beat: settings.expr.beat }),
    focusChord: () => { direct.chords(); },
    focusLyric: () => { direct.lyrics(); },
    onDouble: (x, y, o) => direct.open(x, y, o), isText: (x, y) => direct.isText(x, y),
    focusText: () => { setEdTab('text'); setTimeout(() => { const t = $('palText'); if (t) { t.focus(); t.select(); } }, 30); },
    onEdit: () => { docEdited(); anaFollow(); },
    onPen: () => syncPenBar(), onDrawn: (o) => drawHeads(o),
    older: (sc) => liveOlder(sc),
    persist: (key, sc) => { if (key) docPut(key.slice('cantoro-doc-'.length), sc); },
    onRecNote: (ms) => { $('edRecNotes').textContent = ms.slice(-14).map((m) => noteName(m, settings.naming)).join(' · '); },
    mark: (m, on) => markAll(m, 'mark-auto', on),
    onRoam: (on) => $('edRoam').classList.toggle('hidden', !on),
    onPlay: (on) => { if (on) nqClose(false); $('edPlay').innerHTML = ico(on ? 'stop' : 'play'); $('edPlay').classList.toggle('on', on); if (!on) kbs.forEach((k) => k.clearMarks('mark-auto')); },
    onFree: (bpm) => { $('edRetake').classList.remove('hidden'); $('edRetakeTxt').textContent = `Tempo ♩ = ${bpm}`; clearTimeout($('edRetake').timer); $('edRetake').timer = setTimeout(() => $('edRetake').classList.add('hidden'), 25000); },
    onRec: (ph) => {
      if (ph) $('edRetake').classList.add('hidden');
      $('edRecOverlay').classList.toggle('hidden', !ph);
      $('edRec').classList.toggle('rec', !!ph);
      $('edRecTxt').textContent = ph === 'count' ? 'Einzählen …' : ph === 'freekeys' ? 'Spiel einfach los – Tempo und Notenwerte werden erkannt (Esc / Fertig = Ende)' : ph === 'free' ? 'Sing frei – ohne Metronom (Esc / Fertig = Ende)' : 'Aufnahme läuft – spiel oder sing! (Esc = fertig)';
      $('edRecNotes').textContent = '';
      renderPre();
    },
  },
});
$('edDurs').innerHTML = DURS.map((d) => `<button class="pbtn dur" data-d="${d.id}" title="${d.name} (${d.key})">${noteIcon(d.id)}</button>`).join('');
$('edDurs').onclick = (e) => { const b = e.target.closest('[data-d]'); if (b) editor.setDur(b.dataset.d); };
// ----- stylus bar (S Pen): appears as soon as a pen touches or hovers over the sheet -----
$('pbDurs').innerHTML = DURS.filter((d) => ['w', 'h', 'q', 'e', 's'].includes(d.id)).map((d) => `<button class="pb-b dur" data-d="${d.id}" title="${d.name}">${noteIcon(d.id)}</button>`).join('');
function syncPenBar() {
  const p = editor.pen;
  $('penBar').classList.toggle('hidden', !p.active);
  // tall sheet: a column at the left edge; short sheet (keyboard open, landscape): a row at the bottom
  const row = $('edSheet').clientHeight < 480;
  $('penBar').classList.toggle('row', row);
  $('edSheet').classList.toggle('pen-row', p.active && row);
  document.querySelectorAll('#pbDurs [data-d]').forEach((b) => b.classList.toggle('on', b.dataset.d === editor.cur.d));
  $('pbDot').classList.toggle('on', !!editor.cur.dots);
  $('pbRest').classList.toggle('on', p.tool === 'rest');
  $('pbErase').classList.toggle('on', p.tool === 'erase');
  $('pbSel').classList.toggle('on', p.tool === 'select');
  $('pbMove').classList.toggle('hidden', !(editor.msel.length || (editor.selByUser && editor.selEv() && !editor.selEv().rest) || editor.isRange));
  $('pbFinger').classList.toggle('on', p.fingerScroll);
  $('pbFinger').title = p.fingerScroll ? 'Finger scrollen und zoomen nur (Handballen werden ignoriert) – antippen: Finger dürfen auch bearbeiten' : 'Finger bearbeiten auch – antippen: Finger nur zum Scrollen';
}
$('penBar').addEventListener('pointerdown', (e) => e.stopPropagation());
// with notes selected the pen bar changes them, otherwise it sets the value for the next notes
$('pbDurs').onclick = (e) => { const b = e.target.closest('[data-d]'); if (b) { if (!editor.msel.length) editor.selByUser = false; editor.setDur(b.dataset.d); syncPenBar(); } };
$('pbDot').onclick = () => { if (!editor.msel.length) editor.selByUser = false; editor.toggleDot(); syncPenBar(); };
$('pbMove').onclick = (e) => {
  const b = e.target.closest('[data-mv]');
  if (!b) return;
  ({ up: () => editor.stepSel(1), down: () => editor.stepSel(-1), left: () => editor.moveSelH(-1), right: () => editor.moveSelH(1) })[b.dataset.mv]();
};
$('pbSel').onclick = () => { editor.setPenTool('select'); if (editor.pen.tool === 'select') toast('Auswählen: Noten antippen, über freie Fläche ziehen = Lasso', 2200); };
$('pbRest').onclick = () => editor.setPenTool('rest');
$('pbErase').onclick = () => editor.setPenTool('erase');
$('pbUndo').onclick = () => editor.undo();
$('pbRedo').onclick = () => editor.redo();
$('pbFinger').onclick = () => { editor.pen.fingerScroll = !editor.pen.fingerScroll; syncPenBar(); toast(editor.pen.fingerScroll ? 'Finger: nur scrollen & zoomen' : 'Finger bearbeiten auch', 1400); };
$('pbClose').onclick = () => editor.setPenActive(false);
new ResizeObserver(() => { if (editor.pen.active) syncPenBar(); }).observe($('edSheet'));
$('edKey').innerHTML = Array.from({ length: 15 }, (_, i) => i - 7).map((f) => `<option value="${f}">${keyName(f, settings.naming === 'en' ? 'en' : 'de')}-Dur / ${keyName(f + 3, settings.naming === 'en' ? 'en' : 'de').toLowerCase()}-Moll (${f === 0 ? 'keine' : Math.abs(f) + (f > 0 ? '♯' : '♭')})</option>`).join('');
const DUR_NAME = Object.fromEntries(DURS.map((d) => [d.id, d.name]));
function syncEditorUI() {
  const sc = editor.sc;
  syncDrums();
  if (anaOn && anaOn !== editor.storeKey) { anaOn = null; $('eaAna').innerHTML = ''; }
  $('eaAnaOff').classList.toggle('hidden', !sc.ana);
  if (editor.pen && editor.pen.active) syncPenBar();
  document.querySelectorAll('#edDurs [data-d]').forEach((b) => b.classList.toggle('on', b.dataset.d === editor.cur.d));
  $('edDot').classList.toggle('on', !!editor.cur.dots);
  const selTup = editor.cur.tup || (editor.selByUser && editor.selEv() && editor.selEv().tup);
  $('edTup').classList.toggle('on', !!selTup);
  $('edTup').innerHTML = `<b>${selTup ? tupCount(selTup) : 3}</b>`;
  $('edChord').classList.toggle('on', editor.chordMode);
  $('edMicStep').classList.toggle('on', !!editor.micStep);
  const e = editor.selEv();
  document.querySelectorAll('[data-art]').forEach((b) => b.classList.toggle('on', !!(e && e.art && e.art.includes(b.dataset.art))));
  $('edTie').classList.toggle('on', !!(e && e.tie));
  $('edDyn').value = (e && e.dyn) || '';
  $('edVerse').querySelectorAll('[data-v]').forEach((b) => b.classList.toggle('on', +b.dataset.v === (editor.verse || 1)));
  ['edV1', 'edV2', 'edV3', 'edV4'].forEach((id, v) => {
    const b = $(id);
    b.classList.toggle('on', editor.voice === v);
    b.classList.toggle('muted', editor.isMuted(editor.staff, v));
    const used = v === 0 || (editor.st && (editor.st[['ev', 'v2', 'v3', 'v4'][v]] || []).some((x) => !x.rest));
    b.title = `Stimme ${v + 1}${used ? '' : ' (leer)'}${editor.isMuted(editor.staff, v) ? ' – stumm' : ''}`;
  });
  { const mu = editor.isMuted(editor.staff, editor.voice); $('edVMute').classList.toggle('on', mu); $('edVMute').textContent = mu ? '🔇' : '🔊'; }
  { const ht = hasTrans(sc), w = isWritten(sc); $('edConcert').classList.toggle('hidden', !ht); $('edConcert').textContent = w ? 'Notiert' : 'Klingend'; $('edConcert').classList.toggle('on', !w); }
  $('edSlur').classList.toggle('on', !!(e && (e.slS || e.slE)));
  $('edGrace').classList.toggle('on', !!(e && e.gr));
  { const L = edLayout(sc); const m = editor.measHere().m; $('edKeyTxt').textContent = keyTxt(L.mKey[m], sc.mode); $('edTimeTxt').textContent = L.mTime[m].join('/'); }
  renderChordBar();
  syncPal();
  $('edRange').classList.toggle('on', !!editor.rangeMode || editor.isRange);
  $('edMulti').classList.toggle('on', !!editor.multiMode);
  renderHints();
  {
    const show = editor.msel.length > 0 || editor.isRange || editor.multiMode || editor.rangeMode;
    $('edSelBar').classList.toggle('idle', !show); $('edSelBar').classList.toggle('none', !(editor.selByUser && editor.selEv())); $('edMulti2').classList.toggle('on', !!editor.multiMode);
    const T = !show ? 'Auswahl' : editor.selCount ? selSummary() : 'Noten antippen …', S = $('edSelTxt'); S.textContent = $('edSelBar').classList.contains('col') && editor.selCount && show ? T.split(' · ')[0] : T; S.title = T;
    $('edSelBar').querySelector('[data-sb=range]').classList.toggle('on', !!editor.rangeMode); $('edSelBar').querySelector('[data-sb=repitch]').classList.toggle('on', !!editor.repitch);
  }
  $('edAssistBtn').classList.toggle('on', !$('edAssist').classList.contains('hidden'));
  if (!$('edAssist').classList.contains('hidden')) { renderChordSugg(); if (assist) assist.sync(); }
  $('edVoiceTxt').textContent = `${editor.staves.length > 1 ? editor.staff + 1 + '·' : ''}${editor.voice + 1}`;
  { // ribbon: the systems in one field to choose from
    const S = $('edStaffSel'), h = editor.staves.map((st, gi) => `<option value="${gi}">${esc(editor.staffLabel(gi))}${editor.isMuted(gi, '*') ? ' 🔇' : ''}</option>`).join(''); if (S.dataset.h !== h) { S.innerHTML = h; S.dataset.h = h; } S.value = editor.staff; const m = editor.isMuted(editor.staff, '*'); $('edStaffMute').textContent = m ? '🔇' : '🔊'; $('edStaffMute').title = m ? 'System wieder hörbar' : 'System beim Abspielen stummschalten';
  }
  $('edStaves').innerHTML = '';
  editor.staves.forEach((st, gi) => {
    const b = document.createElement('button');
    const sm = editor.isMuted(gi, '*');
    b.className = 'staff-chip' + (gi === editor.staff ? ' on' : '') + (sm ? ' muted' : '');
    b.textContent = editor.staffLabel(gi);
    const mu = document.createElement('span');
    mu.className = 'smute'; mu.textContent = sm ? '🔇' : '🔊'; mu.title = sm ? 'System wieder hörbar' : 'System beim Abspielen stummschalten';
    mu.onclick = (ev) => { ev.stopPropagation(); const on = editor.toggleMute(gi, 0, true); toast(`${editor.staffLabel(gi)} ${on ? 'stumm' : 'wieder hörbar'}`, 1200); };
    b.appendChild(mu);
    b.onclick = () => editor.setStaff(gi);
    $('edStaves').appendChild(b);
  });
  // status: measure / beat of the selection
  const L = editor.lay;
  let st = '';
  if (L && e) {
    const pc = (L.pv[editor.voice][editor.staff] || []).find((q) => q.ei === editor.sel);
    const r = editor.range();
    if (editor.msel.length) st = `Auswahl: ${selSummary()} · ↑↓ / Alt+↑↓ / Strg+↑↓ · Ziehen verschiebt`;
    else if (editor.isRange) st = `Bereich: ${r[1] - r[0] + 1} Elemente · Strg+C/X/V/D · ↑↓ transponieren`;
    else if (pc) st = `Takt ${measNo(L, L.measAt(pc.t))}${editor.voice ? ' · Stimme ' + (editor.voice + 1) : ''} · ${e.rest ? 'Pause' : e.n.map((n) => (editor.isPerc() ? drumOf(n.m)?.short || n.m : noteName(n.m, settings.naming))).join(' ')} · ${e.gr ? 'Vorschlag' : DUR_NAME[e.d] + (e.dots === 2 ? ' doppelt punktiert' : e.dots ? ' punktiert' : '') + (e.tup ? ` (${TUP_NAME[tupCount(e.tup)] || tupCount(e.tup) + '-tole'})` : '')}`;
  } else st = `${DUR_NAME[editor.cur.d]}${editor.cur.dots ? ' punktiert' : ''} · Klavier, MIDI oder A–H tippen`;
  $('edStatus').textContent = editor.repitch ? 'Töne neu: spielen oder tippen, der Rhythmus bleibt' : st;
  // properties
  $('edTitle').value = sc.title || '';
  $('edSubtitle').value = sc.subtitle || '';
  $('edLyricist').value = sc.lyricist || '';
  $('edCopyright').value = sc.copyright || ''; if (!$('edProps').classList.contains('hidden')) edMeta();
  if (document.activeElement !== $('edVerses')) $('edVerses').value = sc.verses || ''; syncVerses();
  $('edTempoText').value = sc.tempoText || '';
  fillPickup($('edPickup'), sc.beats, sc.beatType); $('edPickup').value = sc.pickup || 0;
  if (!$('edProps').classList.contains('hidden')) renderParts();
  $('edComposer').value = sc.composer || '';
  $('edKey').value = sc.fifths;
  $('edTime').value = `${sc.beats}/${sc.beatType}`;
  $('edTempo').value = sc.tempo;
  $('edClefs').innerHTML = editor.staves.map((stf, gi) => `<label>${esc(editor.staffLabel(gi))} <select data-clef="${gi}">${Object.entries(CLEFS).map(([k, n]) => `<option value="${k}" ${stf.clef === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`).join('');
}
$('edClefs').onchange = (e) => { const gi = e.target.dataset.clef; if (gi != null) clefOf(+gi, e.target.value); };
function clefOf(gi, c) { editor.snapshot(); const low = editor.staffClef(gi, c); editor.changed(); toast(low ? 'Die Stimme klingt jetzt eine Oktave tiefer, die Noten stehen wie vorher.' : `Schlüssel: ${CLEFS[c]}`, 3000); }
let edShownOnce = false;
function editorShown() {
  // a tab that still points to a file is turned into an editable copy right away – nothing to draw before
  if (!edShownOnce && !(docsReady && isRef(docs.active))) { edShownOnce = true; editor.render(); }
  syncEditorUI();
  if (settings.edPiano && !edPianoOn && !isTouchDev) setEdPiano(true, true);
  if (!localStorage.getItem('cantoro-ed-hint') && !tourRunning() && !omr.done) { /* after a scan the check comes first */ localStorage.setItem('cantoro-ed-hint', '1'); toast(isTouchDev ? 'Notensatz: Notenwert wählen, dann ins Blatt tippen oder unten das Klavier aufklappen. Antippen einer Note wählt sie aus. „Erkennen“ setzt Gespieltes oder Gesungenes automatisch.' : 'Notensatz: Notenwert wählen, dann ins Blatt klicken oder A–H auf der PC-Tastatur tippen. „Klavier“ unten klappt die Tasten auf. F2 macht die PC-Tastatur zur Klaviatur (Y–M / Q–P wie im Klavier-Bereich).', 7000); }
}
$('edUndo').onclick = () => editor.undo();
$('edRedo').onclick = () => editor.redo();
$('edPlay').onclick = () => editor.playStop();
$('edZoomIn').onclick = () => editor.setZoom(1.15);
$('edZoomOut').onclick = () => editor.setZoom(1 / 1.15);
$('edDot').onclick = () => editor.toggleDot();
$('edTup').onclick = () => editor.toggleTup();
$('edRest').onclick = () => (editor.selByUser && editor.selEv() ? editor.toRest() : editor.rest());
$('edFlat').onclick = () => editor.transposeSel(-1, -1);
$('edSharp').onclick = () => editor.transposeSel(1, 1);
$('edEnh').onclick = () => editor.enharmonic();
$('edOctD').onclick = () => editor.transposeSel(-12);
$('edOctU').onclick = () => editor.transposeSel(12);
$('edTie').onclick = () => editor.toggleTie();
$('edChord').onclick = () => { editor.chordMode = !editor.chordMode; syncEditorUI(); };
document.querySelectorAll('[data-art]').forEach((b) => b.onclick = () => editor.toggleArt(b.dataset.art));
$('edDyn').onchange = () => editor.setDyn($('edDyn').value);
$('edMeas').onclick = () => editor.addMeasureRests(1);
$('edDel').onclick = () => editor.del();
$('edMulti').onclick = () => {
  editor.multiMode = !editor.multiMode;
  syncEditorUI();
  toast(editor.multiMode ? 'Mehrfachauswahl: Noten antippen = dazu / weg · über freie Fläche ziehen = Lasso' : 'Mehrfachauswahl aus', 2200);
};
// ----- smart hints while entering notes (on by default, switchable) -----
var hintActs = []; // var: syncEditorUI may run before this line
function renderHints() {
  const box = $('edHints');
  const on = settings.edHints !== false && !editor.isPerc() && !editor.play && !editor.rec && !editor.msel.length && !editor.isRange && !$('tab-edit').hidden;
  let h = null;
  if (on) try { h = computeHints(editor, settings.naming === 'en' ? 'en' : 'de'); } catch (err) { console.warn('hints', err); }
  hintActs = [];
  const parts = [];
  const chip = (cls, html, title, act) => { hintActs.push(act); return `<button class="hchip ${cls}" data-h="${hintActs.length - 1}" title="${title}">${html}</button>`; };
  if (h) {
    if (h.missing.length) parts.push(`<span class="hl">${h.chord ? `${h.chord.label} – es fehlt` : 'Es fehlt'}</span>` + h.missing.map((x) => chip('miss', `${x.label} <small>${x.role}</small>`, `${x.role} zum Akkord hinzufügen`, { type: 'add', m: x.m })).join(''));
    if (h.next.length) parts.push('<span class="hl">Weiter</span>' + h.next.map((x) => chip('next', `${x.label}${x.dur ? ` <small>${DUR_NAME[x.dur.d] || ''}${x.dur.dots ? '.' : ''}</small>` : ''}${x.why ? ` <small>${x.why}</small>` : ''}`, 'Als nächste Note setzen (Maus darüber = anhören)', { type: 'note', ms: x.ms, dur: x.dur })).join(''));
    if (h.chords.length) parts.push('<span class="hl">Nächster Akkord</span>' + h.chords.map((x) => chip('chd', `<b>${x.label}</b> <small>${x.deg}</small>`, 'Akkord mit guter Stimmführung setzen', { type: 'chord', ms: x.ms })).join(''));
    if (h.fill) parts.push(`<span class="hl">Takt ${h.fill.no} frei</span>` + chip('fill', h.fill.parts.map((p) => p.name).join(' + '), 'Diesen Notenwert für die nächste Note wählen', { type: 'dur', d: h.fill.parts[0].d, dots: h.fill.parts[0].dots }));
    else if (h.full) parts.push(`<span class="hl full">Takt ${h.full.no} ist voll</span>`);
  }
  box.classList.toggle('hidden', !parts.length);
  if (!parts.length) { box.innerHTML = ''; return; }
  box.innerHTML = '<svg class="i hi"><use href="#i-spark"/></svg>' + parts.map((p) => `<span class="hg">${p}</span>`).join('') + '<button class="hx" data-hx="1" title="Vorschläge ausschalten (Einstellungen)"><svg class="i"><use href="#i-x"/></svg></button>';
}
function applyHint(a) {
  if (!a) return;
  if (a.type === 'add') editor.addToChord(a.m);
  else if (a.type === 'note' || a.type === 'chord') {
    const keep = { d: editor.cur.d, dots: editor.cur.dots };
    if (a.dur) { editor.cur.d = a.dur.d; editor.cur.dots = a.dur.dots; }
    const ok = editor.insert(a.ms);
    editor.cur.d = keep.d; editor.cur.dots = keep.dots;
    if (ok) editor.audition(a.ms);
  } else if (a.type === 'dur') { editor.cur.d = a.d; editor.cur.dots = a.dots; editor.cur.tup = false; syncEditorUI(); }
}
$('edHints').addEventListener('click', (e) => {
  if (e.target.closest('[data-hx]')) { settings.edHints = false; saveSettings(); $('sEdHints').checked = false; renderHints(); toast('Vorschläge aus – unter Einstellungen wieder einschalten', 2200); return; }
  const b = e.target.closest('[data-h]');
  if (b) applyHint(hintActs[+b.dataset.h]);
});
$('edHints').addEventListener('pointerover', (e) => {
  if (e.pointerType !== 'mouse') return;
  const b = e.target.closest('[data-h]');
  if (!b || b === $('edHints').lastHover) return;
  $('edHints').lastHover = b;
  const a = hintActs[+b.dataset.h];
  if (a && (a.ms || a.m != null)) editor.audition(a.ms || [a.m], 0.35);
});
$('edHints').addEventListener('pointerleave', () => { $('edHints').lastHover = null; });
// all notes of the current voice from one place to the end
function selRow(from) { if (!editor.ev.length) return; editor.msel = []; editor.anchor = from; editor.sel = editor.ev.length - 1; editor.selByUser = true; editor.render(); editor.notify(); }
function turnStems(dir = null) { const it = editor.selItems(); if (!it.length) { toast('Erst Noten auswählen.', 1600); return; } editor.snapshot(); if (stems(editor.sc, it, dir)) editor.changed(); else editor.undoStack.pop(); }
function pasteAsOnly(what) {
  const c = editor.clip; if (!c || !c.length) { toast('Erst Noten kopieren (Strg+C).', 1800); return; } const clip = c[0].ev; if (what === 'rhythm') { openAssist(true); assistTab('rhythm'); $('rhClip').click(); return; }
  const r = editor.msel.length ? [Math.min(...editor.msel.map((q) => q.ei)), null] : editor.range() || [0, null], one = r[0] === r[1]; editor.snapshot(); const n = pasteOnly(editor.ev, r[0], one ? null : r[1], clip, what);
  if (!n) { editor.undoStack.pop(); toast({ lyr: 'In der Kopie steht kein Liedtext.', sign: 'In der Kopie stehen keine Zeichen.' }[what] || 'Ab hier stehen keine Noten.', 2200); return; } editor.changed(); toast(`Auf ${n} ${n === 1 ? 'Note' : 'Noten'} übertragen.`, 1800);
}
$('edRoam').onclick = () => editor.setRoam(false);
const SEL_OPS = {
  left: () => editor.moveSelH(-1), right: () => editor.moveSelH(1),
  stepU: () => editor.stepSel(1), stepD: () => editor.stepSel(-1),
  semiU: () => editor.transposeSel(1), semiD: () => editor.transposeSel(-1),
  octU: () => editor.transposeSel(12), octD: () => editor.transposeSel(-12),
  durU: () => editor.scaleDur(1), durD: () => editor.scaleDur(-1),
  retro: () => editor.retrograde(), inv: () => editor.invertSel(),
  top: () => editor.filterSel('top'), bottom: () => editor.filterSel('bottom'),
  bar: () => editor.selectMeasure(), line: () => selRow(0), toEnd: () => selRow(Math.max(0, editor.range() ? editor.range()[0] : editor.sel)), similar: () => edAction('similar'),
  rhythm: () => { openAssist(true); assistTab('rhythm'); }, repitch: () => edAction('repitch'), enh: () => editor.enharmonic(), stem: () => turnStems(),
  pasteAs: (b) => popMenu(b, ['Einfügen als', ['metro', 'Nur den Rhythmus', '', () => pasteAsOnly('rhythm')], ['music', 'Nur die Töne', '', () => pasteAsOnly('pitch')], ['text', 'Nur den Liedtext', '', () => pasteAsOnly('lyr')], ['marker', 'Nur die Zeichen (Dynamik, Bögen …)', '', () => pasteAsOnly('sign')], '-', ['up', 'Doppelt so lang', '', () => edAction('pasteDbl')], ['down', 'Halb so lang', '', () => edAction('pasteHalf')]]),
  side: () => { settings.selSide = settings.selSide === 'right' ? 'left' : 'right'; saveSettings(); placeSelBar(); },
  same: () => editor.selectSamePitch(), meas: () => editor.selectMeasureAll(),
  copy: () => editor.copy(), cut: () => editor.cut(), paste: () => editor.paste(), dup: () => editor.duplicate(),
  range: () => $('edRange').click(), all: () => editor.selectAll(),
  tools: (b) => popMenu(b, EXTRA_MENU.map((q) => { const c = CMDS.find((x) => x.id === q); return c ? ['music', c.label, c.k || '', () => edAction(c.id), !!(c.on && c.on(editor.selEv()))] : q; })),
  del: () => editor.del(),
  clear: () => { editor.multiMode = false; editor.rangeMode = false; if (editor.msel.length) editor.clearMulti(true); else editor.clearRange(); syncEditorUI(); },
};
$('edSelBar').addEventListener('click', (e) => { const b = e.target.closest('[data-sb]'); if (b && SEL_OPS[b.dataset.sb]) SEL_OPS[b.dataset.sb](b); });
$('edMulti2').onclick = () => $('edMulti').click();
// what the selection bar says: "5 Noten · 2 Systeme" / "Einzelton e'' im Akkord"
function selSummary() {
  const items = editor.selItems();
  const tn = editor.targetNotes();
  if (items.length === 1 && items[0].ni != null && tn[0]) return `Einzelton ${noteName(tn[0].n.m, settings.naming)} im Akkord`;
  const evs = editor.targets();
  const staves = new Set(items.map((s) => s.gi)).size;
  const chords = evs.filter((e) => !e.rest && e.n.length > 1).length;
  return `${tn.length} ${tn.length === 1 ? 'Note' : 'Noten'}${chords ? ` · ${chords} Akk.` : ''}${staves > 1 ? ` · ${staves} Systeme` : ''}`;
}
$('edMicStep').onclick = async () => {
  editor.micStep = !editor.micStep;
  if (editor.micStep) { if (!pitch.running) await setMic(true); editor.preOpen('sing'); }
  else if (editor.pre && editor.pre.src === 'sing' && !editor.pre.ev.length) editor.preClose();
  syncEditorUI(); renderPre();
  toast(editor.micStep ? (settings.singMode === 'auto' ? 'Singen (Auto): „Melodie singen“ tippen, singen, „Fertig“ – Töne und Notenwerte werden erkannt.' : 'Singen (Manuell): Ton singen und halten, dann antippen oder Leertaste – erst dann kommt er in die Vor-Eingabe.') : 'Gesangseingabe aus', 3800);
};
$('edRec').onclick = async () => {
  if (editor.rec) { editor.stopRecording(); return; }
  if (editor.play) editor.stopPlay();
  await editor.startRecording({ grid: +$('edGrid').value, mic: pitch.running, split: $('edSplit').checked, countIn: +$('edCount').value });
  if (!pitch.running) toast('Tipp: Mit eingeschaltetem Mikrofon wird auch Gesang erkannt.', 2500);
};
// play freely: tempo, beats and note values follow the player
async function freePlay() {
  if (editor.rec) { editor.stopRecording(); return; }
  if (editor.play) editor.stopPlay();
  await editor.startFreePlay({ grid: +$('edGrid').value, split: $('edSplit').checked });
}
$('edRecStop').onclick = () => editor.stopRecording();
$('edRetake').onclick = (e) => {
  const b = e.target.closest('[data-f]'); if (!b) return;
  if (+b.dataset.f) { if (!editor.retakeFree(+b.dataset.f)) { toast('Die Noten wurden inzwischen geändert – Notenwerte über „×2 / ÷2“ in der Auswahl anpassen.', 3000); $('edRetake').classList.add('hidden'); } }
  else $('edRetake').classList.add('hidden');
};
// properties / file dialog
const openProps = (on, tab = 'piece') => { $('edProps').classList.toggle('hidden', !on); if (on) { propTab(tab); syncEditorUI(); renderPartsUi(); syncPlayUi(); } };
// drop-down menu below a button: [icon, text, shortcut, action, on?] · '-' = line · string = heading
let popFor = null, popActs = [], popXY = null;
function popMenu(btn, items) {
  items = thin(items.filter(Boolean));
  const M = $('popMenu');
  if (popFor === btn && !popXY) { closePop(); return; }
  closePop();
  popActs = [];
  M.innerHTML = items.map((it) => {
    if (it === '-') return '<hr>';
    if (typeof it === 'string') return `<h4>${it}</h4>`;
    popActs.push(it[3]);
    const radio = it[4] != null;
    return `<button data-i="${popActs.length - 1}" role="${radio ? 'menuitemcheckbox' : 'menuitem'}"${radio ? ` aria-checked="${!!it[4]}"` : ''} class="${it[4] ? 'on' : ''}"><svg class="i"><use href="#i-${it[4] ? 'check' : it[0]}"/></svg><span>${it[1]}</span><small>${isTouchDev ? '' : it[2] || ''}</small></button>`;
  }).join('');
  M.classList.remove('hidden'); M.style.left = M.style.top = '0'; $('toast').classList.add('hidden'); // measured at the edge: beside its last place it would be squeezed. A hint never lies over a menu
  popFor = btn; btn.classList.add('open'); btn.setAttribute('aria-expanded', 'true');
  const b = btn.getBoundingClientRect(), w = M.offsetWidth, h = M.offsetHeight;
  const [x, y] = popXY || [b.left, b.bottom + 5 + h > innerHeight - 6 && b.top - h - 5 > 0 ? b.top - h - 5 : b.bottom + 5];
  M.style.left = Math.max(6, Math.min(innerWidth - w - 6, x)) + 'px';
  M.style.top = Math.max(6, Math.min(innerHeight - h - 6, y)) + 'px';
}
// the same menu at the pointer: a list of entries, or the button that has them
function popAt(x, y, items) { popXY = [x, y]; try { if (items instanceof Element) items.click(); else popMenu(document.createElement('i'), items); } finally { popXY = null; } }
function closePop() {
  if (!popFor) return false;
  $('popMenu').classList.add('hidden'); popFor.classList.remove('open'); popFor.setAttribute('aria-expanded', 'false'); popFor = null;
  return true;
}
$('popMenu').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (!b) return; const f = popActs[+b.dataset.i]; closePop(); f(); });
document.addEventListener('pointerdown', (e) => { if (popFor && !e.target.closest('#popMenu') && !popFor.contains(e.target)) closePop(); }, true);
document.addEventListener('keydown', (e) => {
  if (!popFor) return;
  if (e.key === 'Escape') { const b = popFor; e.preventDefault(); e.stopImmediatePropagation(); closePop(); b.focus(); return; }
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  e.preventDefault(); e.stopPropagation();
  const L = [...$('popMenu').querySelectorAll('button')], i = L.indexOf(document.activeElement);
  L[(i + (e.key === 'ArrowDown' ? 1 : i < 0 ? 0 : -1) + L.length) % L.length].focus();
}, true);
addEventListener('resize', closePop);

$('edInBtn').onclick = (e) => popMenu(e.currentTarget, [
  'Spielen und singen',
  ['rec', 'Zum Metronom spielen oder singen', '', () => $('edRec').click(), $('edRec').classList.contains('rec')],
  ['hand', 'Frei am Klavier spielen (ohne Metronom)', '', () => freePlay()],
  ['mic', 'Singen: Ton für Ton übernehmen', '', () => $('edMicStep').click(), !!editor.micStep],
  ['keyboard', 'PC-Tastatur als Klavier (Y X C V …)', 'F2', () => $('edPianoBtn').click(), edPianoOn],
  ['music', 'Akkorde per Name oder Stufe', 'F3', () => $('edChordBarBtn').click(), $('edChordBarBtn').classList.contains('on')],
  'Vorlage übernehmen',
  ['headphones', 'Aufnahme oder Audiodatei in Noten', '', () => $('edA2N').click()],
  '-', ['gear', 'Raster und Einzählen …', '', () => openProps(true, 'rec')],
]);
const PROP_TITLES = { piece: 'Stück', parts: 'Instrumente &amp; Systeme', file: 'Exportieren &amp; Drucken', play: 'Wiedergabe', rec: 'Noten-Erkennung' };
// one place for everything that leaves the app: PDF and printing, other formats, sound, parts
const EX = ['pdf', 'fmt', 'snd', 'part']; let exNow = 'pdf';
function exTab(k) { exNow = k; $('edExTabs').querySelectorAll('button').forEach((b) => { b.classList.toggle('active', b.dataset.ex === k); b.setAttribute('aria-pressed', b.dataset.ex === k); }); $('edProps').querySelectorAll('[data-exp-p]').forEach((x) => x.classList.toggle('hidden', x.dataset.expP !== k)); if (k === 'pdf') pgView(); }
$('edExTabs').onclick = (e) => { const b = e.target.closest('[data-ex]'); if (b) exTab(b.dataset.ex); };
function propTab(t) {
  const ex = EX.includes(t) ? t : t === 'file' ? exNow : null; if (ex) t = 'file';
  $('edPropTabs').querySelectorAll('[data-pt]').forEach((b) => { b.classList.toggle('on', b.dataset.pt === t); b.setAttribute('aria-selected', b.dataset.pt === t); if (b.dataset.pt === t) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
  $('edProps').querySelectorAll('[data-pp]').forEach((p) => p.classList.toggle('hidden', p.dataset.pp !== t));
  $('edProps').querySelector('h2').innerHTML = PROP_TITLES[t];
  $('edProps').querySelector('.ed-props-box').scrollTop = 0; if (ex) exTab(ex);
}
$('edPropTabs').onclick = (e) => { const b = e.target.closest('[data-pt]'); if (b) propTab(b.dataset.pt); };
$('edProps').addEventListener('click', (e) => { if (e.target === $('edProps') || e.target.closest('[data-close-props]')) openProps(false); });
// Escape closes the panel – also while typing in one of its fields
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('edProps').classList.contains('hidden') && !document.querySelector('dialog[open]')) { e.preventDefault(); if (document.activeElement && $('edProps').contains(document.activeElement)) document.activeElement.blur(); openProps(false); } });
// everything else about the piece
function edMeta() { const box = $('edMeta'); if (box.contains(document.activeElement)) return; box.innerHTML = metaForm(pickMeta(metaOf(editor.sc)), { all: true, skip: ['composer', 'lyricist'], facts: metaFacts(editor.sc) }); }
$('edMeta').onchange = () => { const p = putMeta(editor.sc, readMeta($('edMeta'))); editor.setProps(p); };
$('edTitle').onchange = () => editor.setProps({ title: $('edTitle').value });
$('edComposer').onchange = () => editor.setProps({ composer: $('edComposer').value });
$('edSubtitle').onchange = () => editor.setProps({ subtitle: $('edSubtitle').value || undefined });
$('edLyricist').onchange = () => editor.setProps({ lyricist: $('edLyricist').value || undefined });
$('edCopyright').onchange = () => editor.setProps({ copyright: $('edCopyright').value || undefined });
$('edVerses').onchange = () => editor.setProps({ verses: $('edVerses').value.trim() || undefined });
// the verses under the notes, in both views
let versesMod = null;
async function syncVerses() {
  const sc = editor.sc; if (!versesMod) { if (!(sc && sc.verses) && !/name="verses"/.test(curXml || '')) return; versesMod = await import('./verses.js'); }
  const V = versesMod; V.show($('osmd'), V.ofXml(curXml)); V.show($('edSheet'), (editor.sc && editor.sc.verses) || '', () => { openProps(true, 'piece'); $('edVerses').scrollIntoView({ block: 'center' }); $('edVerses').focus(); });
  const l = V.split(editor.sc && editor.sc.verses); $('edVersesAll').classList.toggle('hidden', !l.length); $('edVersesDo').innerHTML = l.map((s, i) => `<button class="btn" data-v="${i}">${esc((/^\d+/.exec(s) || [''])[0] ? 'Strophe ' + /^\d+/.exec(s)[0] : '„' + s.split(/\s+/).slice(0, 2).join(' ') + ' …“')} unter die Noten</button>`).join('');
}
$('edVersesAll').onclick = async (e) => {
  const b = e.target.closest('[data-v]'); if (!b) return; const sc = JSON.parse(JSON.stringify(editor.sc)), was = JSON.stringify(sc), t = await versesDo(sc, b.dataset.v); if (JSON.stringify(sc) !== was) { editor.snapshot(); editor.sc = sc; editor.changed(); syncEditorUI(); } toast(t || 'Dafür braucht das Stück mehr als eine Strophe.', 5500);
};
$('edVersesDo').onclick = (e) => {
  const b = e.target.closest('[data-v]'); if (!b || !versesMod) return; const sc = JSON.parse(JSON.stringify(editor.sc)), r = versesMod.under(sc, +b.dataset.v);
  if (!r.ok) { toast(r.full ? 'Unter den Noten stehen schon sechs Strophen.' : !r.need ? 'Dafür braucht das Stück zuerst eine Strophe unter den Noten.' : `Die Strophe hat ${r.have} Silben, die Melodie nur ${r.need}. Bitte erst Silben mit Bindestrich trennen oder den Text kürzen.`, 6000); return; }
  editor.snapshot(); editor.sc = sc; editor.changed(); syncEditorUI(); toast(r.have === r.need ? 'Die Strophe steht unter den Noten.' : `Die Strophe steht unter den Noten. Sie hat ${r.need - r.have} ${r.need - r.have === 1 ? 'Silbe' : 'Silben'} weniger als die erste, bitte kurz prüfen.`, 4500);
};
$('edTempoText').onchange = () => editor.setProps({ tempoText: $('edTempoText').value || undefined });
$('edPickup').onchange = () => editor.setProps({ pickup: +$('edPickup').value || undefined });
$('edKey').onchange = () => editor.setProps({ fifths: +$('edKey').value });
$('edTime').onchange = () => { const [b, t] = $('edTime').value.split('/').map(Number); editor.setProps({ beats: b, beatType: t }); };
$('edTempo').onchange = () => editor.setProps({ tempo: Math.max(20, Math.min(300, +$('edTempo').value || 90)) });
async function editFromXml(xml, name, tempi) {
  try {
    const sc = fromMusicXML(xml); if (tempi) tempiInto(sc, tempi);
    if (name && (!sc.title || sc.title === 'Importiert')) sc.title = name;
    openInTab(sc);
    showTab('edit');
    openProps(false);
    toast('Zum Bearbeiten in neuem Tab geöffnet.', 2500);
  } catch (e) { toast('Konnte nicht geladen werden: ' + e.message, 4000); }
}
const edFromUeben = () => { if (!curXml) { toast('In „Ansehen & Üben“ ist kein Stück geöffnet.'); return; } editFromXml(curXml, currentPiece && currentPiece.name, score.tempi); };
$('edOpen').onchange = async (e) => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  try {
    if (/\.(json|cantoro)$/i.test(f.name)) { openInTab(readProject(await f.text())); openProps(false); toast('Projekt geöffnet', 1800); return; }
    editFromXml(await fileToMusicXML(await f.arrayBuffer(), f.name), f.name.replace(/\.\w+$/, ''));
  } catch (err) { toast(err.message, 4000); }
};
let editorPieceId = null; // library id of the piece in the active tab (set by the tab manager)
// the first time: name and folder are asked, after that saving is one press
async function askSave(name, meta = {}, facts = null, src = null) {
  const all = await store.list().catch(() => []), last = src ? src.folder || '' : localStorage.getItem('cantoro-savein') || '';
  return new Promise((ok) => {
    let done = false; const d = libDialog('In Dateien speichern', `<label class="srow">Titel <input id="svName" maxlength="200" value="${esc(name)}"></label><label class="srow">Sammlung <select id="svFolder">${folderOptions(last)}<option value="+">Neue Sammlung …</option></select></label><label class="srow hidden" id="svNew">Name der Sammlung <input id="svFolderNew" maxlength="80" placeholder="z. B. Weihnachten"></label><p class="muted small" id="svHint"></p>${metaForm(meta, { facts })}`, (x) => {
      const t = x.querySelector('#svName').value.trim(); let f = x.querySelector('#svFolder').value; if (!t) return false;
      if (f === '+') { const n = x.querySelector('#svFolderNew').value.trim(); if (!n) { x.querySelector('#svFolderNew').focus(); return false; } const q = { id: 'f' + Date.now().toString(36), name: n, parent: null }; libFolders.push(q); saveFolders(); f = q.id; }
      localStorage.setItem('cantoro-savein', f); done = true; ok({ name: t, folder: f, meta: readMeta(x) });
    });
    d.querySelector('[data-ok]').textContent = 'Speichern'; const hint = () => { const t = d.querySelector('#svName').value.trim(); d.querySelector('#svHint').textContent = all.some((r) => r.name === t) ? 'Ein Stück mit diesem Titel gibt es schon. Es bleibt erhalten.' : ''; if (src) d.querySelector('#svHint').textContent = d.querySelector('#svFolder').value === (src.folder || '') ? `Kommt in dieselbe Mappe wie „${src.file || src.name}“.` : 'Wird ein eigenes Stück.'; }; setTimeout(hint); d.querySelector('#svName').oninput = hint;
    d.querySelector('#svFolder').onchange = (e) => { const n = e.target.value === '+'; d.querySelector('#svNew').classList.toggle('hidden', !n); if (n) d.querySelector('#svFolderNew').focus(); hint(); };
    d.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter' && e.target.matches('input')) d.querySelector('[data-ok]').click(); if (e.key === 'Escape') d.remove(); });
    new MutationObserver((_, o) => { if (!d.isConnected) { o.disconnect(); if (!done) ok(null); } }).observe(document.body, { childList: true });
  });
}
const pieceRec = (xml, { name, folder }) => ({ id: 'e' + Date.now(), name, folder, file: (name.replace(/[^\w\-äöüÄÖÜß ]/g, '') || 'Stück') + '.musicxml', data: new TextEncoder().encode(xml).buffer, added: Date.now(), opened: Date.now(), fav: false, settings: {} });
const savedToast = (r) => toast(`„${r.name}“ liegt jetzt in den Dateien${r.folder ? ` in „${folderPath(r.folder)}“` : ''}.`, 2800);
// a tab that only shows an exercise or a file from elsewhere
async function saveRef(id) {
  const m = docs.meta[id], r = m.ref; if (r.kind === 'file' && (await store.get('scores', r.id).catch(() => null))) { toast('Dieses Stück liegt schon in den Dateien.'); return; }
  const d = r.kind === 'demo' && DEMOS.find((x) => x.id === r.id), xml = d ? simpleToMusicXML(d) : r.xml || (currentPiece && currentPiece.tab === id ? origXml : null); if (!xml) { toast('Öffne das Stück zuerst.'); return; }
  let auto = {}; try { auto = metaXml(xml, r.kind === 'file' ? m.name : ''); } catch (e) { /* asked in the dialog */ }
  const w = await askSave(m.name || 'Stück', auto, auto.f); if (!w) return; const rec = pieceRec(xml, w); await metaRead(rec, xml); const own = {}; for (const k in w.meta) if (w.meta[k] !== (rec.meta[k] || '')) own[k] = w.meta[k]; if (Object.keys(own).length) rec.meta.own = own; await store.put('scores', rec);
  setDocMeta({ ref: { kind: 'file', id: rec.id }, name: rec.name }, id); if (currentPiece && currentPiece.tab === id) Object.assign(currentPiece, { id: rec.id, kind: 'file', name: rec.name }); renderLibrary(); savedToast(rec);
}
$('dtSave').onclick = () => { if (isRef(docs.active)) saveRef(docs.active); else $('edSave').click(); };
$('edSave').onclick = async () => {
  if (isRef(docs.active)) { saveRef(docs.active); return; }
  const had = editorPieceId && (await store.get('scores', editorPieceId).catch(() => null)); let where = null;
  const src = !had && (docs.meta[docs.active] || {}).src ? await store.get('scores', docs.meta[docs.active].src).catch(() => null) : null;
  if (!had) { const at = docs.active; where = await askSave(editor.sc.title || 'Neues Stück', pickMeta(metaOf(editor.sc)), metaFacts(editor.sc), src); if (!where || docs.active !== at) return; const p = putMeta(editor.sc, where.meta); if (where.name !== editor.sc.title) p.title = where.name; if (Object.keys(p).some((k) => JSON.stringify(p[k]) !== JSON.stringify(editor.sc[k]))) editor.setProps(p); }
  const xml = editor.xml();
  const name = editor.sc.title || 'Neues Stück';
  const data = new TextEncoder().encode(xml).buffer;
  let rec = editorPieceId ? await store.get('scores', editorPieceId).catch(() => null) : null;
  if (rec) { rec.data = data; if (rec.teil) rec.nm = name; if (!rec.teil || rec.mp) rec.name = name; rec.opened = Date.now(); } // the first part of a stack carries the name of the whole
  else { rec = pieceRec(xml, where); editorPieceId = rec.id; }
  setDocMeta({ piece: editorPieceId, dirty: false }); if (editor.sc.scan && editor.sc.scan.id) rec.scan = editor.sc.scan.id; for (const k of ['layout', 'layoutP']) if (editor.sc[k]) { rec.settings = { ...rec.settings, [k]: editor.sc[k] }; if (currentPiece && currentPiece.id === rec.id) currentPiece.settings = { ...currentPiece.settings, [k]: editor.sc[k] }; } await metaRead(rec, xml);
  if (src && where) rec.src = src.id; await store.put('scores', rec); if (src && where && where.folder === (src.folder || '')) await mappe.join(src.id, [rec.id]);
  versions.save(verRef(), editor.sc, 'saved').catch(() => {}); if (editor.sc.scan) { const sc = editor.sc; noteScan(sc).catch(() => {}).then(() => lernLater(sc)).catch((e) => console.warn('Trainingspaare:', e)); }
  renderLibrary();
  if (where) savedToast(rec); else toast(`„${name}“ gespeichert.`, 2000);
};
// where an export goes: to the device, into the files of the app (audio: to the recordings), or both
const expTo = () => localStorage.getItem('cantoro-exp-to') || 'dev', EXP_TO = [['dev', 'Auf dem Gerät speichern'], ['lib', 'In den Dateien von Cantoro ablegen'], ['both', 'Beides']];
document.querySelectorAll('.exp-to').forEach((x) => { x.innerHTML = EXP_TO.map(([k, t]) => `<option value="${k}">${t}</option>`).join(''); x.value = expTo(); x.onchange = () => { localStorage.setItem('cantoro-exp-to', x.value); document.querySelectorAll('.exp-to').forEach((y) => { y.value = x.value; }); }; });
/** hands over one export; many = the same thing as single files, for the files of the app. Returns what to tell */
async function deliver(blob, name, many = null, to = expTo(), from = null) {
  const audio = /\.(mp3|wav)$/i.test(name), ok = audio || many || /\.(pdf|png|musicxml|mxl|capx|mscz|mid)$/i.test(name);
  if (to !== 'lib' || !ok) download(blob, name); if (to === 'dev') { if (!from && !many && /\.pdf$/i.test(name)) await keepPdf(docs.active, editor.sc.title, blob).catch(() => {}); return ''; } if (!ok) return 'Dieses Format geht nur auf das Gerät.';
  if (audio) { await store.put('recordings', { id: 'a' + Date.now(), kind: 'audio', name: name.replace(/\.[^.]+$/, ''), blob, mime: blob.type || 'audio/mpeg', created: Date.now() }); return 'Liegt bei den Tonspuren (Noten → Mitlaufen → Tonspur).'; }
  const home = from || editorPieceId && (await store.get('scores', editorPieceId).catch(() => null)), folder = home ? home.folder || '' : localStorage.getItem('cantoro-savein') || ''; let k = 0;
  for (const f of many || [{ blob, name }]) { const rec = { id: 'x' + Date.now() + k++, name: f.name.replace(/\.[^.]+$/, ''), file: f.name, mime: f.blob.type || '', data: await f.blob.arrayBuffer(), added: Date.now(), opened: Date.now(), fav: false, settings: {}, folder }; await metaRead(rec); await store.put('scores', rec); if (home && home.id && !many) { await mappe.join(home.id, [rec.id]); renderLibrary(); return `Liegt in der Mappe von „${home.name}“.`; } }
  renderLibrary(); return `${many ? many.length + ' Stimmen liegen' : 'Liegt'} jetzt in den Dateien${folder && folderPath(folder) ? ` in „${folderPath(folder)}“` : ''}.`;
}
// export in all formats
$('edExports').innerHTML = FORMATS.map((f) => `<button class="exp${f.id === 'pdf' || f.id === 'print' ? ' hidden' : ''}" data-exp="${f.id}"><b>${f.name}</b><small>${f.desc}</small></button>`).join('');
$('edExports').onclick = async (e) => {
  const b = e.target.closest('[data-exp]');
  if (!b) return;
  const f = FORMATS.find((x) => x.id === b.dataset.exp);
  if (!editor.staves.some((s) => s.ev.length) && f.id !== 'cantoro') { toast('Noch keine Noten gesetzt.'); return; }
  b.classList.add('busy');
  try {
    const blob = await exportAs(f.id, editor.sc, { chords: $('edExpChords').checked, chordTones, naming: settings.naming, ask: tailAsk });
    if (blob) { const say = await deliver(blob, (editor.sc.title || 'Cantoro').replace(/[\\/:*?"<>|]/g, '') + '.' + f.ext); toast(`${f.name} exportiert. ${say}`, say ? 3200 : 1800); }
  } catch (err) { console.error(err); toast('Export fehlgeschlagen: ' + err.message, 4000); }
  b.classList.remove('busy');
};
// ----- expression and swing (js/express.js), audio files (js/audiofile.js) -----
const HUMAN = [[0, 'Exakt'], [0.5, 'Natürlich'], [1, 'Ausdrucksvoll']];
const swOpts = (first) => first + SWINGS.map(([v, n]) => `<option value="${v}">${n}</option>`).join('');
$('exHuman').innerHTML = $('edHuman').innerHTML = HUMAN.map(([v, n]) => `<option value="${v}">${n}</option>`).join('');
$('exBeat').innerHTML = $('edBeat').innerHTML = BEATS.map(([v, n]) => `<option value="${v}">${n}</option>`).join('');
$('exSwing').innerHTML = swOpts('<option value="">wie notiert</option>');
$('edSwing').innerHTML = swOpts('');
const nearOpt = (sel, v) => { const o = [...sel.options].filter((x) => x.value !== '').sort((a, b) => Math.abs(a.value - v) - Math.abs(b.value - v))[0]; sel.value = o.value; };
function syncExpr() {
  const x = settings.expr;
  $('exOn').checked = $('edExprOn').checked = x.on;
  nearOpt($('exHuman'), x.human); nearOpt($('edHuman'), x.human); $('exBeat').value = $('edBeat').value = x.beat || 'auto';
  if (x.swing == null) $('exSwing').value = ''; else nearOpt($('exSwing'), x.swing);
}
function syncPlayUi() {
  syncExpr();
  nearOpt($('edSwing'), editor.sc.swing || 0);
  $('edPlMetro').checked = !!editor.metro; $('edPlChords').checked = !!editor.playChords; $('edPlSolo').checked = editor.solo != null;
}
function setExpr(patch) {
  Object.assign(settings.expr, patch);
  if (settings.expr.swing == null) delete settings.expr.swing;
  saveSettings(); syncExpr();
  if (score.steps.length) score.setExpression();
  editor.replay();
}
$('exOn').onchange = $('edExprOn').onchange = (e) => setExpr({ on: e.target.checked });
$('exHuman').onchange = $('edHuman').onchange = (e) => setExpr({ human: +e.target.value });
$('exBeat').onchange = $('edBeat').onchange = (e) => setExpr({ beat: e.target.value });
$('exSwing').onchange = (e) => setExpr({ swing: e.target.value === '' ? null : +e.target.value });
$('edSwing').onchange = () => editor.setProps({ swing: +$('edSwing').value || undefined });
$('edPlMetro').onchange = () => { editor.metro = $('edPlMetro').checked; editor.replay(); };
$('edPlChords').onchange = () => { editor.playChords = $('edPlChords').checked; editor.replay(); };
$('edPlInst').onclick = () => { openProps(false); orchEdit(); };
$('edPlSolo').onchange = () => { editor.solo = $('edPlSolo').checked ? editor.staff : null; editor.replay(); };
syncExpr();
function audioDialog(sc, labels, opt = {}) {
  if (!sc || !sc.parts.some((p) => p.staves.some((s) => s.ev.some((e) => !e.rest)))) { toast('Noch keine Noten vorhanden.'); return; }
  const units = voicesOf(sc, labels), many = units.length > 1;
  const singing = units.some((u) => /sopran|alt|tenor|bass|bariton|chor|stimme|gesang|solo|mezzo|frauen|männer/i.test(u.name));
  let stop = false, busy = false;
  const own = ownSounds();
  const d = libDialog('Als Audio speichern', `
    ${many ? `<label class="srow">Was <select id="auWhat"><option value="all">Ganzes Stück</option><option value="practice">Übe-Dateien: eine je Stimme (ZIP)</option>${units.map((u, i) => `<option value="${i}">Übe-Datei: ${esc(u.name)}</option>`).join('')}</select></label>
    <label class="srow hidden" id="auHowRow">Die eigene Stimme <select id="auHow"><option value="loud">laut, die anderen leise</option><option value="side">links, die anderen rechts</option><option value="solo">allein</option><option value="minus">weglassen (zum Mitsingen)</option></select></label>` : ''}
    <label class="srow">Klang <select id="auSound">${ownVoices(sc) ? '<option value="own" selected>Wie im Stück gewählt</option>' : ''}<option value="">Wie eingestellt</option><option value="auto"${sc.sound === 'auto' ? ' selected' : ''}>Jede Stimme mit ihrem Instrument</option><option value="grand">Klavier</option>${own.map((x) => `<option value="${x.id}">${esc(x.name)}</option>`).join('')}${singing ? '<option value="choir">Singstimmen: Chor · Aah</option><option value="ooh">Singstimmen: Ooh</option>' : ''}<option value="strings">Streicher</option><option value="organ">Orgel</option></select></label>
    <label class="srow">Tempo <select id="auRate"><option value="1">Original (♩ = ${sc.tempo || 90})</option><option value="0.9">90 %</option><option value="0.8">80 %</option><option value="0.7">70 %</option><option value="0.5">50 %</option></select></label>
    <label class="srow">Format <select id="auFmt"><option value="mp3">MP3 (klein)</option><option value="wav">WAV (beste Qualität)</option></select></label>
    <label class="sw small"><input type="checkbox" id="auCount"><span>Einzählen</span></label>
    <label class="sw small"><input type="checkbox" id="auMetro"><span>Metronom durchgehend</span></label>
    <button class="btn" type="button" data-ton>${ico('wave')} Im Audio-Editor mischen, jede Stimme auf einer Spur</button>
    <div class="au-prog hidden" id="auProg"><div><i></i></div><span></span></div>`, async () => {
    if (busy) return false;
    busy = true;
    const q = (id) => d.querySelector('#' + id), snd = q('auSound').value;
    const sing = new Set(units.filter((u) => /sopran|alt|tenor|bass|bariton|chor|stimme|gesang|solo|mezzo|frauen|männer/i.test(u.name) && !/kontra|klar|sax|gitarre/i.test(u.name)).flatMap((u) => u.gis));
    q('auProg').classList.remove('hidden'); d.querySelector('[data-ok]').disabled = true;
    const show = (f, name) => { q('auProg').querySelector('i').style.width = Math.round(f * 100) + '%'; q('auProg').querySelector('span').textContent = `${Math.round(f * 100)} %${name ? ' – ' + name : ''}`; };
    try {
      await engine.init();
      if (engine.sampleState === 'loading') { q('auProg').querySelector('span').textContent = 'Klavierklang wird geladen …'; for (let i = 0; i < 60 && engine.sampleState === 'loading' && !stop; i++) await new Promise((r) => setTimeout(r, 250)); }
      if (engine.sampleState === 'ready') await Promise.race([engine.loadTouch(), new Promise((r) => setTimeout(r, 15000))]);
      const st = sc.parts.flatMap((p) => p.staves), instOf = snd === 'own' ? (gi) => (st[gi] || {}).snd || engine.instrument : snd === 'auto' ? (gi) => soundFor(labels[gi]) || 'grand' : snd === 'choir' || snd === 'ooh' ? (gi) => (sing.has(gi) ? snd : 'grand') : snd ? () => snd : null;
      await engine.ensure(instOf ? needed(st.map((_, gi) => instOf(gi)), sc).filter((x) => x !== 'grand') : [engine.instrument].filter((x) => x !== 'grand'), 30000);
      roomIn(sc.room || (sc !== editor.sc ? roomOfScore() : '')); const f = await audioExport(engine, sc, {
        labels, what: many ? q('auWhat').value : 'all', how: many ? q('auHow').value : 'loud', format: q('auFmt').value, rate: +q('auRate').value, countIn: q('auCount').checked, metro: q('auMetro').checked,
        expr: opt.expr || { on: settings.expr.on, human: settings.expr.human, beat: settings.expr.beat }, chordTones, playChords: !!editor.playChords && sc === editor.sc,
        inst: instOf,
      }, show, () => stop);
      if (!f) return true;
      const say = await deliver(f.blob, f.name); toast(`„${f.name}“ gespeichert. ${say}`, 3000);
      return true;
    } catch (e) { console.error(e); toast('Audio-Export: ' + e.message, 5000); busy = false; d.querySelector('[data-ok]').disabled = false; q('auProg').classList.add('hidden'); return false; }
  });
  d.querySelector('[data-ok]').textContent = 'Speichern';
  d.querySelector('[data-x]').addEventListener('click', () => { stop = true; });
  d.querySelector('[data-ton]').onclick = () => { stop = true; d.remove(); toAudio({ sc, name: sc.title || 'Stück' }); };
  d.addEventListener('click', (e) => { if (e.target === d) stop = true; });
  if (many) d.querySelector('#auWhat').onchange = (e) => d.querySelector('#auHowRow').classList.toggle('hidden', e.target.value === 'all');
  return d;
}
$('edAudioBtn').onclick = () => audioDialog(editor.sc, staffLabels());
$('scoreAudioBtn').onclick = () => {
  if (!curXml) { toast('Öffne zuerst ein Stück.'); return; }
  const sc = fromMusicXML(curXml); if (score.tempi) tempiInto(sc, score.tempi);
  if (currentPiece && (!sc.title || sc.title === 'Importiert')) sc.title = currentPiece.name;
  { // the choice made in Üben
    const st = sc.parts.flatMap((p) => p.staves); if (st.length === score.staffMix.length) st.forEach((s, i) => { const m = score.staffMix[i]; delete s.snd; delete s.vol; delete s.pan; if (score.voiceSound === 'each') { const q = score.soundOf(score.staves[i].id); if (q) s.snd = q; if (m.pan) s.pan = m.pan; } });
  }
  audioDialog(sc, null, { expr: settings.expr });
};
// single parts and page layout (export panel)
const choirStaves = (sc) => { const g = [...new Set(sungLines(sc).map((l) => l.gi))]; return g.length > 1 && g.length < sc.parts.reduce((a, p) => a + p.staves.length, 0) && sc.parts.some((p) => isKeys(p)) ? g : null; };
function renderPartsUi() {
  const sc = editor.sc;
  $('edPartSel').innerHTML = `<option value="">Alle Stimmen (ZIP)</option>` + partUnits(sc, staffLabels()).map((u, i) => `<option value="${i}">${esc(u.name)}</option>`).join('') + (choirStaves(sc) ? '<option value="choir">Chorpartitur (nur Singstimmen)</option>' : '');
  pgSync(); pgView();
}
const staffLabels = () => editor.staves.map((_, gi) => editor.staffLabel(gi));
// only a few bars would stand alone on the last page: shows how the page before looks with them. → true: take them there
const tailAsk = ({ bars, page, before, after, f }) => new Promise((ok) => {
  const one = bars === 1, d = document.createElement('div'), was = document.activeElement; d.className = 'modal tail-dlg'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Wenige Takte auf der letzten Seite');
  d.innerHTML = `<div class="modal-card"><h3>${one ? 'Nur 1 Takt' : `Nur ${bars} Takte`} auf Seite ${page}</h3><p>${one ? 'Er passt' : 'Sie passen'} noch auf Seite ${page - 1}, wenn die Zeilen dort enger stehen${f < 0.985 ? ` und alle Noten ${Math.max(1, Math.round((1 - f) * 100))} % kleiner werden` : ''}.</p><div class="tail-pv"><figure>${before}<figcaption>Seite ${page - 1} jetzt</figcaption></figure><figure>${after}<figcaption>Zusammengerückt</figcaption></figure></div><div class="row-inline end"><button class="btn" data-no>So lassen</button><button class="btn primary" data-ok>Zusammenrücken</button></div></div>`;
  const end = (v) => { d.remove(); if (was && was.focus) was.focus({ preventScroll: true }); ok(v); }; d.onclick = (e) => { if (e.target.closest('[data-ok]')) end(true); else if (e.target.closest('[data-no]')) end(false); };
  d.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); end(false); } }); document.body.append(d); d.querySelector('[data-ok]').focus({ preventScroll: true });
});
const partExport = async (kind, btn) => {
  if (!editor.staves.some((s) => s.ev.length)) { toast('Noch keine Noten gesetzt.'); return; }
  const v = $('edPartSel').value, part = v === '' || v === 'choir' ? null : +v;
  btn.classList.add('busy');
  try {
    const labels = staffLabels(), units = partUnits(editor.sc, labels);
    if (v === 'choir') {
      const blob = await exportAs(kind === 'pdf' ? 'choir-pdf' : 'choir-xml', editor.sc, { gis: choirStaves(editor.sc) || labels.map((_, i) => i), ask: tailAsk });
      const say = await deliver(blob, `${(editor.sc.title || 'Cantoro').replace(/[\\/:*?"<>|]/g, '')} – Chorpartitur.${kind === 'pdf' ? 'pdf' : 'musicxml'}`);
      toast('Chorpartitur exportiert. ' + say, say ? 3200 : 1800); btn.classList.remove('busy'); return;
    }
    const blob = await exportAs(kind === 'pdf' ? 'parts-pdf' : 'parts-xml', editor.sc, { part, labels, ask: tailAsk });
    const base = (editor.sc.title || 'Cantoro').replace(/[\\/:*?"<>|]/g, '');
    const nm = (u) => `${base} – ${(u.name || 'Stimme').replace(/[\\/:*?"<>|]/g, '')}.${kind === 'pdf' ? 'pdf' : 'musicxml'}`, many = part == null && expTo() !== 'dev' ? [] : null; if (many) for (let i = 0; i < units.length; i++) many.push({ name: nm(units[i]), blob: await exportAs(kind === 'pdf' ? 'parts-pdf' : 'parts-xml', editor.sc, { part: i, labels }) });
    const say = await deliver(blob, part == null ? `${base} – Stimmen.zip` : `${base} – ${(units[part].name || 'Stimme').replace(/[\\/:*?"<>|]/g, '')}.${kind === 'pdf' ? 'pdf' : 'musicxml'}`, many);
    toast((part == null ? `${units.length} Stimmen exportiert. ` : 'Stimme exportiert. ') + say, say ? 3200 : 1800);
  } catch (err) { console.error(err); toast('Export fehlgeschlagen: ' + err.message, 4000); }
  btn.classList.remove('busy');
};
$('edPartPdf').onclick = (e) => partExport('pdf', e.currentTarget);
$('edPartXml').onclick = (e) => partExport('xml', e.currentTarget);
// ----- page layout: every setting is kept with the piece; the preview shows the real page -----
const PG_R = { edPgZoom: ['zoom', 100, ' %'], edPgSys: ['sys', 100, ' %'], edPgStaff: ['staff', 100, ' %'], edPgMx: ['mx', 1, ' mm'], edPgMy: ['my', 1, ' mm'], edPgTs: ['tsize', 100, ' %'], edPgLyr: ['lyr', 100, ' %'] };
const PG_C = { edPgSpread: 'spread', edPgFit: 'fit', edPgLast: 'last', edPgTitle: 'title', edPgNo: 'pageNo', edPgMulti: 'multiRest', edPgHide: 'hide', edPgBrk: 'brk' }, PG_N = { edPgMpl: ['mpl', 16], edPgLps: ['lps', 20], edPgBpp: ['bpp', 200] }, PG_S = { edPgCopyAt: 'copyAt', edPgNoteAt: 'noteAt', edPgFmt: 'format', edPgNums: 'nums', edPgNames: 'names' };
const PG_PRE = { normal: {}, big: { zoom: 1.4, sys: 1.2, lyr: 1.15, mx: 10, my: 10 }, dense: { zoom: 0.8, sys: 0.6, staff: 0.8, mx: 8, my: 8 }, a5: { format: 'A5_P', zoom: 0.75, sys: 0.8, mx: 9, my: 9 } };
let pgX = null; // the same panel for a piece of Üben, Noten or the files: { sc, what, from, keep(k, L) }
const pgSc = () => (pgX ? pgX.sc : editor.sc), layInto = (sc, s) => { for (const k of ['layout', 'layoutP']) if (s && s[k]) sc[k] = { ...s[k] }; return sc; };
const pgParts = () => (pgX ? pgX.what !== 'all' : $('edPgFor').value === 'parts'), pgLay = () => (pgParts() ? partLayoutOf : layoutOf)(pgSc());
function pgSync() {
  const L = pgLay();
  $('edPgBrkL').classList.toggle('hidden', !pgParts());
  if (!$('edPgFmt').options.length) $('edPgFmt').innerHTML = Object.entries(PAGE_FORMATS).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
  for (const [id, [k, m, u]] of Object.entries(PG_R)) { const e = $(id), v = Math.round(L[k] * m); e.value = v; e.parentElement.querySelector('output').textContent = v + u; }
  for (const [id, k] of Object.entries(PG_C)) $(id).checked = !!L[k];
  for (const [id, k] of Object.entries(PG_S)) $(id).value = L[k];
  // both lines and pages given: the bars of a page follow from them
  const both = L.mpl && L.lps; for (const [id, [k]] of Object.entries(PG_N)) { const e = $(id); e.value = L[k] || ''; e.placeholder = k === 'bpp' && both ? String(L.mpl * L.lps) : 'auto'; } $('edPgBpp').closest('.pg-n').classList.toggle('off', !!(L.lps && !L.bpp));
  if (document.activeElement !== $('edPgFoot')) $('edPgFoot').value = L.foot;
  if (document.activeElement !== $('edPgNote')) $('edPgNote').value = L.note;
  if (document.activeElement !== $('edPgCopy')) $('edPgCopy').value = L.copy ?? pgSc().copyright ?? '';
}
// a drag or quick taps count as one step for "Rückgängig"
let pgUndo = 0, pgT = 0, pgGen = 0, pgPage = 0, pgShown = [], pgBusy = false;
function pgSet(p) {
  if (!pgX) { if (performance.now() - pgUndo > 1500) editor.snapshot(); pgUndo = performance.now(); }
  const k = pgParts() ? 'layoutP' : 'layout', L = { ...pgLay(), ...p }; delete L.margin; if (!pgParts()) delete L.brk; pgSc()[k] = L;
  if (pgX) pgX.keep(k, L); else editor.changed(true); pgSync(); pgView(350);
}
// in Notensatz the notice belongs to the piece itself, elsewhere the file stays as it is
function pgCopy(t) { if (pgX) { pgSet({ copy: t }); return; } const L = { ...pgLay() }; pgSc().copyright = t || undefined; if (!t) delete pgSc().copyright; $('edCopyright').value = t; if (L.copy != null) pgSet({ copy: undefined }); else pgSet({}); }
$('edPgCr').onclick = () => { const f = $('edPgCopy'), t = f.value.trim(), y = new Date().getFullYear(); if (!/©/.test(t)) { f.value = `© ${y} ${t}`; pgCopy(f.value); } f.focus(); f.setSelectionRange(f.value.length, f.value.length); };
$('edPg').addEventListener('input', (e) => {
  const id = e.target.id;
  if (PG_R[id]) pgSet({ [PG_R[id][0]]: +e.target.value / PG_R[id][1] });
  else if (PG_C[id]) pgSet({ [PG_C[id]]: e.target.checked });
  else if (PG_S[id]) pgSet({ [PG_S[id]]: e.target.value });
  else if (id === 'edPgFoot') pgSet({ foot: e.target.value });
  else if (id === 'edPgNote') pgSet({ note: e.target.value });
  else if (id === 'edPgCopy') pgCopy(e.target.value);
});
const pgNum = (id, v) => { const [k, max] = PG_N[id], n = Math.max(0, Math.min(max, Math.round(+v) || 0)); pgSet({ [k]: n, ...(k === 'bpp' && n ? { lps: 0 } : k === 'lps' && n ? { bpp: 0 } : {}) }); };
$('edPg').addEventListener('change', (e) => { if (PG_N[e.target.id]) pgNum(e.target.id, e.target.value); });
$('edPg').addEventListener('click', (e) => {
  const n = e.target.closest('[data-n]'), l = e.target.closest('[data-l]');
  const own = settings.pgPre || [], del = e.target.closest('[data-pd]');
  if (del) { settings.pgPre = own.filter((_, i) => i !== +del.dataset.pd); saveSettings(); pgPres(); return; }
  if (l && l.dataset.l === '+') { const d = libDialog('Einstellungen als Vorlage', '<label class="srow">Name <input data-n maxlength="30" placeholder="z. B. Chor groß"></label><p class="muted small">Papier, Größe, Abstände und Aufteilung. Die Vorlage gibt es danach bei jedem Stück.</p>', () => { const n = d.querySelector('[data-n]').value.trim(); if (!n) { toast('Bitte einen Namen eingeben.'); return false; } const { brk, ...L } = pgLay(); settings.pgPre = [...own.filter((x) => x.n !== n), { n, l: L }]; saveSettings(); pgPres(); toast(`Vorlage „${n}“ gespeichert.`, 1800); return true; }); d.querySelector('[data-ok]').textContent = 'Speichern'; return; }
  if (l && l.dataset.l.startsWith('own')) { const x = own[+l.dataset.l.slice(3)]; if (x) pgSet(cleanLay({ ...x.l, brk: pgLay().brk })); return; }
  if (l) { const { mpl, lps, bpp, foot, note, noteAt, copyAt, copy, brk, hide } = pgLay(); const L = cleanLay({ ...LAY0, ...PG_PRE[l.dataset.l], ...(l.dataset.l === 'normal' ? {} : { mpl, lps, bpp }), foot, note, noteAt, copyAt, ...(copy != null ? { copy } : {}), brk, hide, multiRest: pgParts() }); pgSet(L); }
  // from "auto" the first step takes the number the page has now
  if (n) { const id = n.dataset.n, now = +$(id).value || 0, d = +n.dataset.d, k = PG_N[id][0], q = pgInfo && pgInfo.pages, has = !q ? 4 : k === 'mpl' ? Math.max(...q.flat()) : k === 'lps' ? Math.max(...q.map((p) => p.length)) : Math.max(...q.map((p) => p.reduce((a, b) => a + b, 0))); pgNum(id, now ? now + d : Math.max(1, has + (d > 0 ? 0 : -1))); }
});
// ready-made settings, and the ones the user has kept
function pgPres() { const B = $('edPgPre'); B.querySelectorAll('.pg-own').forEach((x) => x.remove()); B.insertAdjacentHTML('beforeend', (settings.pgPre || []).map((x, i) => `<span class="pg-own"><button type="button" data-l="own${i}">${esc(x.n)}</button><button type="button" data-pd="${i}" title="Vorlage löschen" aria-label="Vorlage ${esc(x.n)} löschen">×</button></span>`).join('') + '<button type="button" class="pg-own" data-l="+">+ Vorlage</button>'); }
pgPres();
$('edPgFor').onchange = () => { pgPage = 0; pgSync(); pgView(); };
$('edPgPrev').onclick = () => { pgPage--; pgPaint(); }; $('edPgNext').onclick = () => { pgPage++; pgPaint(); };
let pgInfo = null;
const pgPart = () => { if (pgX) { const w = pgX.what; return w === 'choir' ? choirScore(pgX.sc, choirStaves(pgX.sc)) : partScore(pgX.sc, partUnits(pgX.sc)[w === 'each' ? 0 : +w]); } const u = partUnits(editor.sc, staffLabels()); return partScore(editor.sc, u[Math.min(u.length - 1, +$('edPartSel').value || 0)]); };
function pgPaint() { pgPage = Math.max(0, Math.min(pgShown.length - 1, pgPage)); $('edPgView').innerHTML = pgShown[pgPage] || '<span>Noch keine Noten</span>'; $('edPgPage').textContent = pgShown.length ? `Seite ${pgPage + 1} von ${pgShown.length}` : ''; $('edPgPrev').disabled = pgPage <= 0; $('edPgNext').disabled = pgPage >= pgShown.length - 1; }
function pgView(wait = 30) {
  const g = ++pgGen; clearTimeout(pgT); if (!pgX && ($('edProps').classList.contains('hidden') || $('edPgView').closest('.pp').classList.contains('hidden'))) return;
  $('edPgView').classList.add('busy');
  pgT = setTimeout(async () => {
    if (pgBusy) { pgView(150); return; } pgBusy = true; // one drawing at a time
    try {
      if (!(pgX ? pgHas(pgX.sc) : editor.staves.some((s) => s.ev.length))) { pgShown = []; pgInfo = null; $('edPgInfo').textContent = ''; }
      else { const ps = await _render.pages(pgParts() ? pgPart() : pgSc()); if (g === pgGen) { pgShown = ps.map((p) => p.svg); pgInfo = ps.info; $('edPgInfo').textContent = layWords(ps.info, pgLay().zoom); } }
      if (g === pgGen) { pgPaint(); $('edPgView').classList.remove('busy'); }
    } catch (e) { console.warn('Vorschau:', e); if (g === pgGen) { $('edPgView').classList.remove('busy'); $('edPgInfo').textContent = 'Die Vorschau ging nicht: ' + e.message; } }
    pgBusy = false;
  }, wait);
}
$('edPgPdf').onclick = (e) => (pgX ? pgOut('pdf', e.currentTarget) : pgParts() ? partExport('pdf', e.currentTarget) : document.querySelector('[data-exp="pdf"]').click());
$('edPgPrint').onclick = async (e) => { const b = e.currentTarget; if (pgX) { pgOut('print', b); return; } if (!pgParts()) { document.querySelector('[data-exp="print"]').click(); return; } b.classList.add('busy'); try { await exportAs('print', pgPart(), { ask: tailAsk }); } catch (err) { toast('Drucken ging nicht: ' + err.message, 4000); } b.classList.remove('busy'); };
// ----- PDF of any piece with notes, from Üben, Noten and the files. The panel above moves into a window of its own and back -----
const pgHas = (sc) => sc.parts.some((p) => p.staves.some((s) => ['ev', 'v2', 'v3', 'v4'].some((k) => s[k] && s[k].length)));
/** src: { id: piece in the files, tab: tab, sc: the notes when they are at hand, name } */
// show: only set up the page the way it stands in Noten, nothing is exported
async function pdfDialog({ id = null, tab = null, sc = null, name = '', show = false }) {
  if (pgX) return; const m = (tab && docs.meta[tab]) || null, doc = m && !m.ref ? tab : null, clone = (x) => JSON.parse(JSON.stringify(x));
  try {
    let rec = id ? await store.get('scores', id).catch(() => null) : null; const own = doc ? (doc === docs.active ? editor.sc : readDoc(doc)) : null;
    if (!sc && !own && rec) { sc = fromMusicXML(await fileToMusicXML(rec.data, rec.file)); if (rec.settings && rec.settings.transpose) transposeScore(sc, rec.settings.transpose); } if (!sc) sc = own; if (!sc) throw new Error('Das Stück wurde nicht gefunden.'); sc = clone(sc); if (rec && rec.scan) sc.omr = true; layInto(sc, own || (rec && rec.settings));
    if (rec && rec.settings && rec.settings.tempi && !own) tempiInto(sc, rec.settings.tempi); if (name && (!sc.title || sc.title === 'Importiert')) sc.title = name; if (!pgHas(sc)) { toast('In diesem Stück stehen noch keine Noten.'); return; }
    if (pgX) return; let t = 0, neu = {}; // the settings stay with the piece
    const keepNow = async () => { clearTimeout(t); const P = neu; neu = {}; if (!Object.keys(P).length) return; if (doc) { const d = doc === docs.active ? editor.sc : readDoc(doc); if (d) { Object.assign(d, clone(P)); if (doc === docs.active) editor.save(); else docPut(doc, d); } return; } if (!rec) return; if (currentPiece && currentPiece.kind === 'file' && currentPiece.id === id) currentPiece.settings = { ...currentPiece.settings, ...P }; const r = await store.get('scores', id); if (r) { r.settings = { ...r.settings, ...P }; await store.put('scores', r); } };
    const units = partUnits(sc), choir = choirStaves(sc), P = document.querySelector('[data-exp-p="pdf"] > .pg') || $('edPg').parentElement, spot = document.createComment('pg'), d = document.createElement('div'); d.className = 'modal pgx-dlg'; d.tabIndex = -1; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Als PDF speichern');
    d.innerHTML = `<div class="modal-card"><header><h3>${esc(sc.title || 'Stück')} als PDF</h3><button class="tbtn" data-x title="Schließen (Esc)" aria-label="Schließen">${ico('x')}</button></header><div class="pgx-in">${units.length > 1 ? `<label class="srow">Inhalt <select data-w><option value="all">Ganze Partitur</option>${choir ? '<option value="choir">Nur die Singstimmen</option>' : ''}${units.map((u, i) => `<option value="${i}">Nur ${esc(u.name)}</option>`).join('')}<option value="each">Alle Stimmen einzeln</option></select></label>` : ''}</div></div>`;
    pgX = { sc, what: 'all', from: { folder: (rec && rec.folder) || '' }, keep: (k, L) => { neu[k] = clone(L); clearTimeout(t); t = setTimeout(keepNow, 500); } }; pgPage = 0; pgShown = []; pgInfo = null; P.before(spot); d.querySelector('.pgx-in').append(P); document.body.append(d);
    let set = false; if (show) { d.classList.add('pgx-show'); d.setAttribute('aria-label', 'Seite einrichten'); d.querySelector('h3').textContent = 'Seite einrichten'; d.querySelector('.modal-card').insertAdjacentHTML('beforeend', '<div class="row-inline end pgx-f"><small class="muted">Gilt nur für dieses Stück. Eingezeichnetes wandert mit.</small><button class="btn primary" data-x>Übernehmen</button></div>'); const k0 = pgX.keep; pgX.keep = (k, L) => { set = true; k0(k, L); }; }
    const shut = () => { if (!d.isConnected) return; spot.replaceWith(P); d.remove(); pgX = null; pgGen++; pgPage = 0; pgShown = []; pgInfo = null; keepNow().catch((e) => console.warn('Seiteneinstellungen:', e)).then(() => { if (!show || !set || activeTab !== 'sing') return; if (singFit()) { singLs('paper', 'page'); toast('Das Blatt steht jetzt als Papierseite da. Zurück: Ansicht → „An den Bildschirm angepasst“.', 3600); } syncSing(); }); pgSync(); };
    d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-x]')) shut(); }); d.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); shut(); } e.stopPropagation(); });
    const w = d.querySelector('[data-w]'); if (w && show) w.closest('label').remove(); else if (w) w.onchange = () => { pgX.what = w.value; pgPage = 0; pgSync(); pgView(); }; d.focus({ preventScroll: true }); pgSync(); pgView();
  } catch (e) { console.error(e); toast('Das PDF geht gerade nicht: ' + e.message, 4000); }
}
async function pgOut(kind, btn) {
  const X = pgX; if (!X || btn.classList.contains('busy')) return; btn.classList.add('busy');
  try {
    const safe = (t) => String(t || 'Noten').replace(/[\\/:*?"<>|]/g, '').trim() || 'Noten', base = safe(X.sc.title), units = partUnits(X.sc), w = X.what, one = w === 'all' ? X.sc : pgPart();
    if (kind === 'print') { if (w === 'each') for (let i = 0; i < units.length; i++) await exportAs('print', partScore(X.sc, units[i])); else await exportAs('print', one, { ask: tailAsk }); }
    else if (w === 'each') { const many = []; for (const u of units) many.push({ name: `${base} – ${safe(u.name)}.pdf`, blob: await exportAs('pdf', partScore(X.sc, u)) }); zipped = zipScores(await Promise.all(many.map(async (f) => ({ name: f.name, data: new Uint8Array(await f.blob.arrayBuffer()) })))), say = await deliver(zipped, `${base} – Stimmen.zip`, many, expTo(), X.from); toast(`${units.length} Stimmen gespeichert. ${say}`, 3200); }
    else { const say = await deliver(await exportAs('pdf', one, { ask: tailAsk }), `${base}${w === 'all' ? '' : ` – ${w === 'choir' ? 'Singstimmen' : safe(units[+w].name)}`}.pdf`, null, expTo(), X.from); toast(`PDF gespeichert. ${say}`, say ? 3200 : 1800); }
  } catch (e) { console.error(e); toast((kind === 'print' ? 'Drucken ging nicht: ' : 'Das PDF ging nicht: ') + e.message, 4000); }
  btn.classList.remove('busy');
}
/** the piece that is open in Üben, in the key it is shown in */
function scorePdf() {
  if (!curXml || !currentPiece) { toast('Öffne zuerst ein Stück.'); return; } const p = currentPiece, own = p.tab && docs.meta[p.tab] && !docs.meta[p.tab].ref; let sc = null;
  if (scoreTrans || !own) { sc = fromMusicXML(curXml); if (score.tempi) tempiInto(sc, score.tempi); }
  viewMenu(false); return pdfDialog({ id: p.kind === 'file' ? p.id : null, tab: p.tab, sc, name: p.name });
}
document.querySelectorAll('[data-pdf]').forEach((b) => { b.onclick = scorePdf; });
async function edPractise() {
  if (!editor.staves.some((s) => s.ev.length)) { toast('Noch keine Noten gesetzt.'); return; }
  if (editor.play) editor.stopPlay();
  showTab('score');
};

// ----- chord symbol input -----
const chordNaming = () => (settings.naming === 'en' ? 'en' : 'de');
const chordSaid = (e) => (e && e.fb ? e.fb : e && e.ch ? chordLabel(e.ch, editor.sc.fifths, chordNaming()) : '');
// chord symbol or thorough bass ("6", "6/5", "4-3", "#") for the chosen note; '' takes it away. false: not understood
function writeChord(v) {
  const fig = /^[\d#♯♭♮(]|^b\d/.test(v) && parseFigures(v.split('|'));
  if (fig && !fig.hold) {
    editor.setFig(fig.seq.map((c) => c.map((f) => (f.acc === 1 ? '#' : f.acc === -1 ? 'b' : f.acc === 0 ? 'n' : '') + (f.acc != null && f.n === 3 ? '' : f.n)).join('/')).join('-'));
    const e = editor.selEv(), t = e && !e.rest ? editor.figTones(e) : []; if (t.length && editor.playChords !== false) editor.audition([e.n[0].m, ...t[0]], 0.8); return true;
  }
  const ch = v ? parseChord(v, chordNaming()) : null; if (v && !ch) { toast('Nicht erkannt – Akkord z. B. C, Am, G7, Fmaj7, D/F#, H7 oder Generalbass 6, 6/5, 4-3, #', 3000); return false; }
  editor.setChord(ch); if (ch && editor.playChords !== false) editor.audition(chordTones(ch), 0.8); return true;
}
// ================= key / time / transpose dialog =================
const keyTxt = (f, mode = 'major') => {
  const en = settings.naming === 'en';
  if (mode === 'minor') { const n = keyName(f + 3, en ? 'en' : 'de'); return en ? n + ' minor' : n.toLowerCase() + '-Moll'; }
  const n = keyName(f, en ? 'en' : 'de');
  return en ? n + ' major' : n + '-Dur';
};
const accTxt = (f) => (f > 0 ? f + '♯' : f < 0 ? -f + '♭' : 'ohne Vorzeichen');
const IV_NAMES = ['Prime (0)', 'kleine Sekunde', 'große Sekunde', 'kleine Terz', 'große Terz', 'Quarte', 'Tritonus', 'Quinte', 'kleine Sexte', 'große Sexte', 'kleine Septime', 'große Septime', 'Oktave'];
const kd = { mode: 'major', sel: 0, time: null };
const scopeOf = (name) => (document.querySelector(`input[name="${name}"]:checked`) || {}).value;
// measure index from a displayed measure number (respects the pickup numbering)
function measIdx(L, no) { for (let k = 0; k < L.nMeas; k++) if (measNo(L, k) >= no) return k; return L.nMeas - 1; }
function kdFrom(name, input) { if (scopeOf(name) !== 'here') return 0; const L = edLayout(editor.sc); return measIdx(L, +$(input).value || 1); }
function renderKd() {
  const sc = editor.sc;
  const L = edLayout(sc);
  const from = kdFrom('kdScope', 'kdFrom');
  const cur = L.mKey[from];
  document.querySelectorAll('#kdMode [data-mode]').forEach((b) => b.classList.toggle('on', b.dataset.mode === kd.mode));
  $('kdGrid').innerHTML = Array.from({ length: 15 }, (_, i) => i - 7).map((f) => `<button class="kd-k${f === kd.sel ? ' on' : ''}${f === cur ? ' cur' : ''}" data-f="${f}">${keyTxt(f, kd.mode)}<small>${f ? accTxt(f) : 'keine'}</small></button>`).join('');
  $('kdNow').textContent = (from ? `In Takt ${measNo(L, from)}: ` : 'Stück: ') + keyTxt(cur, sc.mode) + ' · ' + accTxt(cur);
  const has = from > 0 && (sc.meas || {})[from] && sc.meas[from].key != null;
  $('kdRemove').classList.toggle('hidden', !has);
  const times = ['2/4', '3/4', '4/4', '5/4', '6/4', '2/2', '3/2', '3/8', '5/8', '6/8', '7/8', '9/8', '12/8'];
  const tf = kdFrom('tdScope', 'tdFrom');
  const ct = L.mTime[tf].join('/');
  $('tdGrid').innerHTML = times.map((t) => `<button class="kd-k${t === (kd.time || ct) ? ' on' : ''}${t === ct ? ' cur' : ''}" data-t="${t}"><b>${t}</b></button>`).join('');
  fillPickup($('tdPickup'), sc.beats, sc.beatType);
  $('tdPickup').value = sc.pickup || 0;
  if ($('tdPickup').selectedIndex < 0) $('tdPickup').value = '0';
}
function openKeyDlg(tab = 'key') {
  const sc = editor.sc;
  const { L, m } = editor.measHere();
  const no = measNo(L, m);
  $('kdFrom').value = no; $('tdFrom').value = no;
  const M = sc.meas || {};
  document.querySelector(`input[name="kdScope"][value="${m > 0 && M[m] && M[m].key != null ? 'here' : 'all'}"]`).checked = true;
  document.querySelector(`input[name="tdScope"][value="${m > 0 && M[m] && M[m].time ? 'here' : 'all'}"]`).checked = true;
  kd.mode = sc.mode === 'minor' ? 'minor' : 'major';
  kd.sel = L.mKey[kdFrom('kdScope', 'kdFrom')];
  kd.time = null;
  const [b, bt] = L.mTime[kdFrom('tdScope', 'tdFrom')];
  $('tdB').value = b; $('tdBt').value = bt;
  $('trIv').innerHTML = IV_NAMES.map((n, i) => `<option value="${i}">${n}</option>`).join('');
  $('trKey').innerHTML = '<option value="">–</option>' + Array.from({ length: 15 }, (_, i) => i - 7).map((f) => `<option value="${f}">${keyTxt(f, sc.mode)} (${accTxt(f)})</option>`).join('');
  $('trScope').value = editor.isRange ? 'sel' : 'all';
  kdTab(tab);
  renderKd();
  $('edKeyDlg').classList.remove('hidden');
}
const closeKeyDlg = () => $('edKeyDlg').classList.add('hidden');
function kdTab(t) {
  document.querySelectorAll('#edKeyDlg [data-kt]').forEach((b) => b.classList.toggle('on', b.dataset.kt === t));
  document.querySelectorAll('#edKeyDlg [data-kp]').forEach((p) => p.classList.toggle('hidden', p.dataset.kp !== t));
}
$('edKeyBtn').onclick = () => openKeyDlg('key');
$('edTimeBtn').onclick = () => openKeyDlg('time');
$('edKeyDlg').addEventListener('click', (e) => {
  if (e.target === $('edKeyDlg') || e.target.closest('[data-close-key]')) { closeKeyDlg(); return; }
  const t = e.target.closest('[data-kt]'); if (t) { kdTab(t.dataset.kt); return; }
  const md = e.target.closest('[data-mode]'); if (md) { kd.mode = md.dataset.mode; renderKd(); return; }
  const k = e.target.closest('[data-f]'); if (k) { kd.sel = +k.dataset.f; renderKd(); if (e.detail > 1) $('kdApply').click(); return; }
  const tm = e.target.closest('[data-t]'); if (tm) { kd.time = tm.dataset.t; const [b, bt] = kd.time.split('/'); $('tdB').value = b; $('tdBt').value = bt; renderKd(); if (e.detail > 1) $('tdApply').click(); }
});
// (input, not change: a change on blur would redraw the grid under the click that caused the blur)
$('edKeyDlg').addEventListener('input', (e) => {
  if (e.target.name === 'kdScope' || e.target.id === 'kdFrom' || e.target.name === 'tdScope' || e.target.id === 'tdFrom') renderKd();
  if (e.target.id === 'tdB' || e.target.id === 'tdBt') { kd.time = `${$('tdB').value}/${$('tdBt').value}`; renderKd(); }
});
$('kdFrom').addEventListener('focus', () => { document.querySelector('input[name="kdScope"][value="here"]').checked = true; });
$('tdFrom').addEventListener('focus', () => { document.querySelector('input[name="tdScope"][value="here"]').checked = true; });
$('kdApply').onclick = () => {
  const from = kdFrom('kdScope', 'kdFrom');
  const semi = editor.setKey(kd.sel, { mode: kd.mode, from, transpose: $('kdTr').checked });
  closeKeyDlg();
  const L = edLayout(editor.sc);
  toast((from ? `Tonartwechsel ab Takt ${measNo(L, from)}: ` : 'Tonart: ') + keyTxt(kd.sel, from ? editor.sc.mode : kd.mode) + (semi ? ` · Noten ${semi > 0 ? '+' : ''}${semi} Halbtöne` : ''), 2200);
};
$('kdRemove').onclick = () => {
  const from = kdFrom('kdScope', 'kdFrom');
  if (from > 0) { editor.setMeas({ key: null }, from); toast('Tonartwechsel entfernt', 1200); }
  closeKeyDlg();
};
$('tdApply').onclick = () => {
  const b = Math.max(1, Math.min(32, +$('tdB').value || 4)), bt = +$('tdBt').value || 4;
  const from = kdFrom('tdScope', 'tdFrom');
  editor.setTime(b, bt, from);
  if (!from) { const p = +$('tdPickup').value || 0; if ((editor.sc.pickup || 0) !== p) editor.setProps({ pickup: p || undefined }); }
  closeKeyDlg();
  toast((from ? `Taktwechsel ab Takt ${measNo(edLayout(editor.sc), from)}: ` : 'Taktart: ') + b + '/' + bt, 1800);
};
$('trKey').onchange = () => {
  const v = $('trKey').value;
  if (v === '') return;
  let semi = (((+v - editor.sc.fifths) * 7) % 12 + 12) % 12;
  if (semi > 6) semi -= 12;
  $('trIv').value = Math.abs(semi);
  $('trDir').value = semi < 0 ? -1 : 1;
};
$('trIv').onchange = $('trDir').onchange = () => { $('trKey').value = ''; };
$('trApply').onclick = () => {
  const semi = +$('trIv').value * +$('trDir').value;
  const target = $('trKey').value;
  if (!semi && target === '') { closeKeyDlg(); return; }
  if ($('trScope').value === 'sel') editor.transposeSel(semi);
  else {
    editor.snapshot();
    transposeScore(editor.sc, semi);
    if (target !== '') editor.sc.fifths = +target;
    editor.changed();
  }
  closeKeyDlg();
  toast(`Transponiert um ${semi > 0 ? '+' : ''}${semi} Halbtöne` + (target !== '' ? ' nach ' + keyTxt(+target, editor.sc.mode) : ''), 2000);
};

// ================= piano input (PC keyboard + on-screen piano) =================
let edPianoOn = false;
let edPianoLabels = null;
// on phones and tablets the key names appear only when there is a real keyboard
let hwKeys = false; document.addEventListener('keydown', (e) => { if (!hwKeys && isTouchDev && e.isTrusted && KEYMAP[e.code] != null) { hwKeys = true; if (edPianoOn) setEdPiano(true, true); syncPc(); } }, true);
const syncPc = () => { $('kbPc').classList.toggle('hidden', activeTab !== 'edit' || (isTouchDev && !hwKeys)); $('kbPc').classList.toggle('on', edPianoOn); $('kbPc').textContent = edPianoOn ? 'Y X C V' : 'C D E F'; $('kbPc').title = edPianoOn ? 'PC-Tastatur liegt wie ein Klavier (Y X C V B N M). Antippen: wieder Buchstaben C D E F G A H (F2)' : 'PC-Tastatur schreibt Buchstaben C D E F G A H. Antippen: wie ein Klavier (Y X C V B N M) (F2)'; };
/** the piano is opened under the sheet: the PC keyboard lies like a piano, too; folded, the letters are note names again */
function pcAuto() { const open = activeTab === 'edit' && !$('app').classList.contains('folded'), on = open || (activeTab === 'edit' && !!settings.edPiano); if (on !== edPianoOn) setEdPiano(on, true); syncPc(); }
$('kbPc').onclick = () => setEdPiano();
function setEdPiano(on = !edPianoOn, quiet = false) {
  edPianoOn = on;
  if (!quiet && !!settings.edPiano !== on) { settings.edPiano = on; saveSettings(); if ($('sEdPiano')) $('sEdPiano').checked = on; }
  $('edPianoBtn').classList.toggle('on', on);
  $('edPianoHint').classList.toggle('hidden', !on || (isTouchDev && !hwKeys)); syncPc();
  if (on && (!isTouchDev || hwKeys) && settings.labels !== 'pc') { edPianoLabels = settings.labels; settings.labels = 'pc'; kbs.forEach((k) => k.updateLabels()); }
  if (!on && edPianoLabels != null) { settings.labels = edPianoLabels; edPianoLabels = null; kbs.forEach((k) => k.updateLabels()); }
  if (on && (!isTouchDev || hwKeys)) { keysEnsure([kbdBase, kbdBase + 28]); if (!quiet) toast('Klavier-Eingabe an – die PC-Tastatur spielt und schreibt Noten (bleibt an, F2 = aus)', 2400); }
}
// extra keys while piano input is on (letters and most digits are piano keys)
function edPianoKey(e) {
  const c = e.code;
  if (editor.play && !/^Page(Up|Down)$/.test(c)) return /^(Digit|Numpad)/.test(c); // playing along: write nothing
  if (c === 'Digit1' || c === 'Numpad0' || c === 'Numpad1') { editor.rest(); return true; }
  if (c === 'Digit4' || c === 'NumpadDecimal') { editor.toggleDot(); return true; }
  if (c === 'Digit8') { editor.toggleTie(); return true; }
  if (c === 'PageUp') { setKbdBase(kbdBase + 12); return true; }
  if (c === 'PageDown') { setKbdBase(kbdBase - 12); return true; }
  return false;
}
$('edPianoBtn').onclick = () => setEdPiano();
$('edPianoX').onclick = () => setEdPiano(false);

// ================= chord input bar =================
let chordBarOn = false;
let lastVoicing = null;
const DEG_MAJ = [[0, 'maj', 'I'], [2, 'min', 'ii'], [4, 'min', 'iii'], [5, 'maj', 'IV'], [7, 'maj', 'V'], [7, 'dom7', 'V7'], [9, 'min', 'vi'], [11, 'dim', 'vii°'], [0, 'maj7', 'Imaj7'], [2, 'min7', 'ii7']];
const DEG_MIN = [[0, 'min', 'i'], [2, 'dim', 'ii°'], [3, 'maj', 'III'], [5, 'min', 'iv'], [7, 'maj', 'V'], [7, 'dom7', 'V7'], [8, 'maj', 'VI'], [10, 'maj', 'VII'], [0, 'min7', 'i7'], [5, 'min7', 'iv7']];
function chordBarDegs() {
  const f = editor.fifthsHere();
  const minor = editor.sc.mode === 'minor';
  const tonic = (((f * 7) % 12) + 12 + (minor ? 9 : 0)) % 12;
  return { f, minor, list: (minor ? DEG_MIN : DEG_MAJ).map(([iv, k, rn]) => ({ ch: { r: (tonic + iv) % 12, k }, rn })) };
}
function renderChordBar() {
  if (!chordBarOn) return;
  const { f, minor, list } = chordBarDegs();
  $('ecbKey').textContent = keyTxt(f, minor ? 'minor' : 'major') + ' – Stufen antippen oder Akkord tippen (auch Folgen: „C Am F G“)';
  $('ecbDeg').innerHTML = list.map((d, i) => `<button class="pbtn wide ecb-d" data-i="${i}" title="${d.rn}"><small>${d.rn}</small><b>${chordLabel(d.ch, f, chordNaming())}</b></button>`).join('');
}
// voice a chord close to the previous one (or around the middle of the staff)
function voiceChord(ch) {
  const pcs = [...new Set(KINDS[ch.k].iv.map((i) => (ch.r + i) % 12))];
  const clef = editor.clefAt(editor.staff, Math.max(0, editor.sel));
  const center = /^F/.test(clef || '') ? 50 : 66;
  let best = null, bestS = Infinity;
  for (let inv = 0; inv < pcs.length; inv++) {
    const order = pcs.slice(inv).concat(pcs.slice(0, inv));
    for (let low = center - 12; low <= center + 6; low++) {
      if ((low % 12 + 12) % 12 !== order[0]) continue;
      const ms = [low];
      for (const pc of order.slice(1)) { let m = ms[ms.length - 1] + 1; while ((m % 12 + 12) % 12 !== pc) m++; ms.push(m); }
      let s;
      if (lastVoicing && lastVoicing.length) s = ms.reduce((a, m) => a + Math.min(...lastVoicing.map((x) => Math.abs(x - m))), 0) + lastVoicing.reduce((a, x) => a + Math.min(...ms.map((m) => Math.abs(x - m))), 0) * 0.5;
      else s = Math.abs(ms.reduce((a, b) => a + b, 0) / ms.length - center) + (inv ? 0.5 : 0);
      if (ms[ms.length - 1] - ms[0] > 14) s += 6;
      if (s < bestS) { bestS = s; best = ms; }
    }
  }
  lastVoicing = best.slice();
  const out = best.slice();
  const bassPc = ch.b != null ? ch.b : $('ecbBass').checked ? ch.r : null;
  if (bassPc != null) { let m = out[0] - 1; while ((m % 12 + 12) % 12 !== bassPc) m--; if (out[0] - m < 5) m -= 12; out.unshift(m); }
  return out;
}
function putChord(ch) {
  editor.insertChord(voiceChord(ch), $('ecbSym').checked ? ch : null);
  syncEditorUI();
}
function setChordBar(on = !chordBarOn) {
  chordBarOn = on;
  lastVoicing = null;
  $('edChordBar').classList.toggle('hidden', !on);
  $('edChordBarBtn').classList.toggle('on', on);
  if (on) { renderChordBar(); setTimeout(() => $('ecbIn').focus(), 30); }
}
$('edChordBarBtn').onclick = () => setChordBar();
$('ecbX').onclick = () => setChordBar(false);
$('ecbDeg').onclick = (e) => { const b = e.target.closest('[data-i]'); if (b) putChord(chordBarDegs().list[+b.dataset.i].ch); };
$('ecbIn').addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { e.preventDefault(); $('ecbIn').blur(); return; }
  if (e.key !== 'Enter') return;
  e.preventDefault();
  const parts = $('ecbIn').value.trim().split(/[\s,;|]+/).filter(Boolean);
  if (!parts.length) return;
  const chs = parts.map((p) => parseChord(p, chordNaming()));
  const bad = parts.filter((p, i) => !chs[i]);
  if (bad.length) { toast('Nicht erkannt: ' + bad.join(', ') + ' – z. B. C, Am, G7, Fmaj7, D/F#, H7', 3000); return; }
  chs.forEach((ch) => putChord(ch));
  $('ecbIn').value = '';
});
// ----- range / clipboard -----
$('edRange').onclick = () => { editor.rangeMode = !editor.rangeMode; if (!editor.rangeMode) editor.clearRange(); syncEditorUI(); toast(editor.rangeMode ? 'Bereich: Tippe die letzte Note des Bereichs an' : 'Bereichsauswahl aus', 2000); };
$('edCopy').onclick = () => editor.copy();
$('edCut').onclick = () => editor.cut();
$('edPaste').onclick = () => editor.paste();
$('edDup').onclick = () => editor.duplicate();

// ================= notation editor: document tabs =================
const DOCS_KEY = 'cantoro-docs';
const docKey = (id) => 'cantoro-doc-' + id;
const newDocId = () => 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
let docs = null;
docs = docsIndexGet();
const docMem = {}; // id -> editor state (undo history, selection, scroll) for this session
function saveDocs() { docsIndexSet(docs); }
function readDoc(id) { return docGet(id); }
let pagesOn = null; // PDFs and pictures had tabs once; they belong on the stand
if (docs && Array.isArray(docs.order)) for (const id of [...docs.order]) { const m = (docs.meta || {})[id]; if (m && m.ref && m.ref.doc) { if (id === docs.active || !pagesOn) pagesOn = { ref: m.ref, name: m.name }; docs.order.splice(docs.order.indexOf(id), 1); delete docs.meta[id]; } }
if (!docs || !Array.isArray(docs.order) || !docs.order.length) {
  const id = newDocId();
  docPut(id, editor.sc);
  docs = { order: [id], active: id, meta: { [id]: { piece: localStorage.getItem('cantoro-ed-piece') || null } }, closed: [] };
  saveDocs();
}
if (pagesOn && !docs.sing) { docs.sing = pagesOn; saveDocs(); }
docs.meta = docs.meta || {};
docs.closed = docs.closed || [];
if (!docs.order.includes(docs.active)) docs.active = docs.order[0];
{ // start on the active tab without rendering yet
  const sc = readDoc(docs.active);
  editor.storeKey = (docs.meta[docs.active] || {}).ref ? null : docKey(docs.active);
  if (sc && sc.parts) { editor.sc = sc; editor.staff = 0; editor.voice = 0; editor.sel = editor.ev.length - 1; }
  editorPieceId = (docs.meta[docs.active] || {}).piece || null;
}
var docsReady = true;
function setDocMeta(patch, id = docs.active) { docs.meta[id] = { ...(docs.meta[id] || {}), ...patch }; saveDocs(); renderDocTabs(); }
const isRef = (id) => !!(docs.meta[id] && docs.meta[id].ref);
const docTitle = (id) => { if (isRef(id)) return docs.meta[id].name || 'Stück'; const sc = id === docs.active ? editor.sc : readDoc(id); return (sc && sc.title) || 'Ohne Titel'; };
const docBlank = () => editor.sc.title === 'Neues Stück' && !editor.staves.some((s) => ['ev', 'v2', 'v3', 'v4'].some((k) => s[k] && s[k].length)) && !editor.undoStack.length;
let lastTitle = null;
function docEdited() {
  verSoon();
  const m = docs.meta[docs.active] || {};
  if (!m.dirty || lastTitle !== editor.sc.title) { lastTitle = editor.sc.title; setDocMeta({ dirty: true }); }
}
function activateDoc(id, { sync = true } = {}) {
  plausClose();
  if (!docs.order.includes(id)) return;
  const was = docs.active;
  if (id !== was && was && !isRef(was) && docs.order.includes(was)) { verFlush(); docMem[was] = editor.docState(); }
  docs.active = id;
  saveDocs();
  const m = docs.meta[id] || {};
  editorPieceId = m.piece || null;
  // a tab that only points to a file (library / exercise) has no editable copy yet
  if (id !== was || editor.storeKey !== (m.ref ? null : docKey(id))) {
    if (m.ref) editor.openDoc(null, newScore('piano'));
    else editor.openDoc(docKey(id), readDoc(id), docMem[id] || {});
  }
  lastTitle = editor.sc.title;
  renderDocTabs();
  const t = $('dtList').querySelector('.dt.on');
  if (t) t.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  if (sync) viewSync();
}
// ----- one tab = one piece, shown in "Ansehen & Üben" (reader) or "Bearbeiten" (editor) -----
function viewSync() {
  if (activeTab === 'sing') { syncSing(); return; }
  if (activeTab === 'edit' && isRef(docs.active)) refToDoc(docs.active);
  else if (activeTab === 'score') syncReader();
}
const refKey = (r) => r.kind + ':' + r.id;
// a piece opened in the reader gets its tab (an existing one is reused)
function linkTab(piece) {
  if (!piece || piece.tab || !docs) return;
  let ref = null;
  if (piece.kind === 'file' || piece.kind === 'demo') ref = { kind: piece.kind, id: piece.id };
  else if (piece.kind === 'gen' && origXml && origXml.length < 400000) ref = { kind: 'gen', id: 'g' + Date.now().toString(36), xml: origXml };
  if (!ref) return;
  let id = docs.order.find((x) => { const m = docs.meta[x] || {}; return (m.ref && refKey(m.ref) === refKey(ref)) || (ref.kind === 'file' && m.piece === ref.id && !m.dirty); });
  if (!id) {
    id = newDocId();
    if (isRef(docs.active) || !docBlank()) docs.order.splice(docs.order.indexOf(docs.active) + 1, 0, id);
    else { const old = docs.active; docs.order.splice(docs.order.indexOf(old), 1, id); delete docs.meta[old]; docDel(old); docs.active = null; }
    docs.meta[id] = { ref, name: piece.name || 'Stück', ...(easy() ? { one: 1 } : {}) };
    // beginner mode: there are no tabs, so the piece opened before goes. Tabs of the full mode and own notes stay
    if (easy()) for (const x of [...docs.order]) if (x !== id && isRef(x) && docs.meta[x].one) { docs.order.splice(docs.order.indexOf(x), 1); delete docs.meta[x]; }
  }
  piece.tab = id;
  activateDoc(id, { sync: false });
  if (activeTab === 'edit') refToDoc(id);
}
var restoring = null; // var: the start may ask before this line
let readerXml = null, readerGen = 0, readerChain = Promise.resolve();
// every switch to "Ansehen" asks again; requests run one after another and an outdated one
// (the tab or view changed meanwhile) does nothing – no dropped request, no stray library
function syncReader() {
  const g = ++readerGen;
  readerChain = readerChain.then(() => (g === readerGen && activeTab === 'score' ? syncReaderNow(g) : null)).catch((e) => console.error(e));
  return readerChain;
}
async function syncReaderNow(g) {
  if (restoring) await restoring; if (g !== readerGen || activeTab !== 'score') return; // the start opens the piece itself: not a second time
  const id = docs.active, m = docs.meta[id] || {};
  {
    if (heavy.held === id) { heavy.hold(id, docTitle(id)); return; }
    if (!lastTouch && !(currentPiece && currentPiece.tab === id)) { const f = m.ref ? (m.ref.kind === 'file' ? m.ref.id : '') : m.piece && !m.dirty ? m.piece : '', rec = f && await store.get('scores', f).catch(() => null); if (rec ? heavy.is(rec, heavyStuck) : !m.ref && heavy.doc()) { heavy.hold(id, docTitle(id)); return; } }
    if (m.ref) {
      const r = m.ref;
      if (currentPiece && currentPiece.kind === r.kind && currentPiece.id === (r.kind === 'gen' ? 'gen' : r.id) && currentPiece.tab === id) return;
      if (r.kind === 'file') await openStored(r.id, { tab: id });
      else if (r.kind === 'demo') { const d = DEMOS.find((x) => x.id === r.id); if (d) await openScore(simpleToMusicXML(d), { id: d.id, kind: 'demo', name: d.title, tab: id }); }
      else await openScore(r.xml, { id: 'gen', kind: 'gen', name: m.name, tab: id });
      return;
    }
    // unchanged copy of a library piece: show the original file (capella details stay)
    if (m.piece && !m.dirty && await store.get('scores', m.piece).catch(() => null)) {
      if (!(currentPiece && currentPiece.id === m.piece && currentPiece.tab === id)) await openStored(m.piece, { tab: id });
      return;
    }
    if (!editor.staves.some((st) => ['ev', 'v2', 'v3', 'v4'].some((k) => st[k] && st[k].length))) {
      if (g === readerGen && activeTab === 'score' && !opening && !importing && !(currentPiece && currentPiece.tab === id)) { $('library').classList.remove('hidden'); renderLibrary(); }
      return;
    }
    const xml = editor.xml();
    if (currentPiece && currentPiece.id === 'doc:' + id && readerXml === xml) return;
    readerXml = xml;
    await openScore(xml, { id: 'doc:' + id, kind: 'gen', name: editor.sc.title || 'Notensatz', tab: id });
  }
}
// "Bearbeiten" on a file tab: the same tab becomes an editable copy
let editFrom = 0;
// cursor to a bar (0-based) without selecting the note, so that the next key does not change it
function editorAtBar(i) {
  editor.gotoMeasure(i + (editor.sc.pickup ? 0 : 1));
  editor.selByUser = false; editor.notify();
}
async function refToDoc(id) {
  const m = docs.meta[id];
  if (!m || !m.ref || m.ref.doc || m.converting) return;
  m.converting = true;
  const show = docs.active === id && activeTab === 'edit';
  if (show) await edBusy(true, m.name);
  try {
    const r = m.ref;
    let xml = null, scan = null; const inLib = r.kind === 'file' && (await store.get('scores', r.id).catch(() => null)); if (inLib && inLib.scan) scan = await getScan(inLib.scan).then((q) => q && JSON.parse(q.now).scan).catch(() => null); // so it can still be compared with its sheet
    if (currentPiece && currentPiece.tab === id && origXml) xml = origXml;
    else if (r.kind === 'file') { const rec = inLib; if (!rec) throw new Error('Datei nicht mehr in der Bibliothek'); xml = await fileToMusicXML(rec.data, rec.file); }
    else if (r.kind === 'demo') { const d = DEMOS.find((x) => x.id === r.id); xml = d && simpleToMusicXML(d); }
    else xml = r.xml;
    if (!xml) throw new Error('Stück nicht gefunden');
    const sc = fromMusicXML(xml); { const s = (inLib && inLib.settings) || (currentPiece && currentPiece.tab === id && currentPiece.settings); if (s && s.tempi) tempiInto(sc, s.tempi); layInto(sc, s); }
    if (m.name && (!sc.title || sc.title === 'Importiert')) sc.title = m.name; if (scan) sc.scan = scan;
    docPut(id, sc);
    docs.meta[id] = { piece: r.kind === 'file' ? r.id : null, dirty: r.kind !== 'file' };
    saveDocs();
    if (docs.active === id) { editorPieceId = docs.meta[id].piece; edShownOnce = true; const at = editFrom; editFrom = 0; lastTitle = sc.title; await editor.openDoc(docKey(id), sc, { bar: at }); }
    renderDocTabs();
  } catch (e) { delete m.converting; toast('Konnte nicht zum Bearbeiten geöffnet werden: ' + e.message, 4000); } finally { if (show) edBusy(false); }
}
function newDoc(sc, meta = {}) {
  editor.flush();
  const id = newDocId();
  docPut(id, sc);
  const at = docs.order.indexOf(docs.active) + 1;
  docs.order.splice(at, 0, id);
  docs.meta[id] = { piece: null, ...meta };
  activateDoc(id);
  return id;
}
// open a score: reuse an empty tab, otherwise a new one
function openInTab(sc, meta = {}) {
  if (meta.piece) { const have = docs.order.find((id) => docs.meta[id] && docs.meta[id].piece === meta.piece); if (have) { activateDoc(have); return have; } }
  if (docBlank()) { editor.setScore(sc); editor.undoStack = []; setDocMeta({ piece: null, dirty: false, ...meta }); editorPieceId = meta.piece || null; return docs.active; }
  return newDoc(sc, meta);
}
function closeDoc(id = docs.active, force = false) {
  const m = docs.meta[id] || {};
  if (m.ref) {
    docs.closed.unshift({ sc: null, meta: { ref: m.ref, name: m.name } }); docs.closed = docs.closed.slice(0, 8);
    const i = docs.order.indexOf(id);
    docs.order.splice(i, 1); delete docs.meta[id];
    if (!docs.order.length) { docs.active = null; newDoc(newScore('piano')); return; }
    if (id === docs.active) { docs.active = null; activateDoc(docs.order[Math.min(i, docs.order.length - 1)]); } else { saveDocs(); renderDocTabs(); }
    return;
  }
  const sc = id === docs.active ? editor.sc : readDoc(id);
  const hasNotes = sc && sc.parts && sc.parts.some((p) => p.staves.some((s) => s.ev.length));
  if (!force && m.dirty && hasNotes && !confirm(`„${(sc && sc.title) || 'Ohne Titel'}“ wurde seit dem letzten Speichern in den Dateien geändert.\n\nTab trotzdem schließen? (Über „Geschlossenen Tab wiederherstellen“ bekommst du ihn zurück.)`)) return;
  if (id === docs.active) { editor.flush(); verFlush(); }
  if (hasNotes && sc.scan) noteScan(sc).catch(() => {}).then(() => lernLater(sc)).catch(() => {});
  if (hasNotes) { docs.closed.unshift({ sc: id === docs.active ? editor.sc : sc, meta: m }); docs.closed = docs.closed.slice(0, 8); }
  const i = docs.order.indexOf(id);
  docs.order.splice(i, 1);
  delete docs.meta[id]; delete docMem[id];
  docDel(id);
  if (!docs.order.length) { docs.active = null; newDoc(newScore('piano')); return; }
  if (id === docs.active) { docs.active = null; activateDoc(docs.order[Math.min(i, docs.order.length - 1)]); } else { saveDocs(); renderDocTabs(); }
}
function reopenDoc() {
  const c = docs.closed.shift();
  if (!c) { toast('Kein geschlossener Tab vorhanden.'); return; }
  if (c.meta && c.meta.ref) {
    const id = newDocId();
    docs.order.splice(docs.order.indexOf(docs.active) + 1, 0, id);
    docs.meta[id] = { ...c.meta };
    activateDoc(id);
    return;
  }
  newDoc(c.sc, { ...c.meta });
}
function dupDoc(id = docs.active) {
  if (isRef(id)) { toast('Zum Duplizieren das Stück erst im Editor öffnen.'); return; }
  const sc = JSON.parse(JSON.stringify(id === docs.active ? editor.sc : readDoc(id)));
  sc.title = (sc.title || 'Ohne Titel') + ' (Kopie)';
  newDoc(sc, { dirty: true });
}
function renameDoc(id = docs.active) {
  if (isRef(id)) { toast('Umbenennen: in den Dateien über ⋯ am Stück – oder im Editor.'); return; }
  if (id !== docs.active) activateDoc(id);
  const el = $('dtList').querySelector(`.dt[data-id="${id}"] .dt-t`);
  if (!el) return;
  const inp = document.createElement('input');
  inp.value = editor.sc.title || '';
  el.textContent = ''; el.appendChild(inp);
  inp.focus(); inp.select();
  const done = (ok) => { if (inp.dataset.done) return; inp.dataset.done = 1; if (ok && inp.value.trim() && inp.value.trim() !== editor.sc.title) editor.setProps({ title: inp.value.trim() }); renderDocTabs(); };
  inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') done(true); if (e.key === 'Escape') done(false); });
  inp.addEventListener('blur', () => done(true));
  inp.addEventListener('pointerdown', (e) => e.stopPropagation());
}
// the button beside the tabs: only while there is something to save
function syncSave() {
  const m = docs.meta[docs.active] || {}, on = m.ref ? m.ref.kind !== 'file' : (!m.piece || !!m.dirty) && !docBlank(); $('dtSave').classList.toggle('hidden', !on);
}
const unsaved = (m) => (m.ref ? m.ref.kind === 'gen' : !!m.dirty); // the dot on the tab
function renderDocTabs() {
  syncSave();
  const list = $('dtList');
  if (list.querySelector('input')) return;
  list.innerHTML = docs.order.map((id) => {
    const m = docs.meta[id] || {};
    const t = esc(docTitle(id));
    return `<div class="dt${id === docs.active ? ' on' : ''}${m.ref ? ' ref' : ''}" data-id="${id}" draggable="true" role="tab" aria-selected="${id === docs.active && !$('app').classList.contains('lib-open')}" title="${t}${m.ref ? ' – Datei (zum Ändern „Bearbeiten“)' : m.dirty ? ' – Änderungen nicht in den Dateien gespeichert' : ''}\nDoppelklick: umbenennen · Mittelklick: schließen · Rechtsklick: Menü"><span class="dt-t">${t}</span>${unsaved(m) ? '<i class="dt-dot" title="Noch nicht gespeichert"></i>' : ''}<button class="dt-x" data-close="${id}" title="Tab schließen (Alt+W)"><svg class="i"><use href="#i-x"/></svg></button></div>`;
  }).join('');
  showDocTab();
}
// the open piece is always to be seen whole in the row, only moved when needed
function showDocTab() {
  requestAnimationFrame(() => { const L = $('dtList'), t = L.querySelector('.dt.on'); if (!t || !L.clientWidth) return; const r = t.getBoundingClientRect(), b = L.getBoundingClientRect(); if (r.left < b.left || r.width > b.width) L.scrollLeft += r.left - b.left; else if (r.right > b.right) L.scrollLeft += r.right - b.right + 2; });
}
new ResizeObserver(showDocTab).observe($('dtList'));
$('dtList').addEventListener('click', (e) => {
  if (e.target.closest('.dt') && !e.target.closest('.dt-x, [data-x]') && heavy.held) { const h = heavy.held; heavy.held = null; if (e.target.closest('.dt').dataset.id === h) { $('library').classList.add('hidden'); viewSync(); return; } }
  const x = e.target.closest('[data-close]');
  if (x) { e.stopPropagation(); closeDoc(x.dataset.close); return; }
  const t = e.target.closest('.dt');
  if (!t) return; $('library').classList.add('hidden'); // from the files back to the piece
  if (t.dataset.id !== docs.active) activateDoc(t.dataset.id);
});
$('dtList').addEventListener('auxclick', (e) => { const t = e.target.closest('.dt'); if (t && e.button === 1) { e.preventDefault(); closeDoc(t.dataset.id); } });
$('dtList').addEventListener('dblclick', (e) => { const t = e.target.closest('.dt'); if (t && !e.target.closest('[data-close]')) renameDoc(t.dataset.id); });
$('dtList').addEventListener('contextmenu', (e) => { const t = e.target.closest('.dt'); if (!t) return; e.preventDefault(); if (t.dataset.id !== docs.active) activateDoc(t.dataset.id); openDtMenu(e.clientX, e.clientY); });
// long press on a tab = menu (touch)
let dtHold = null;
$('dtList').addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch') return; const t = e.target.closest('.dt'); if (!t) return; dtHold = setTimeout(() => { dtHold = null; if (t.dataset.id !== docs.active) activateDoc(t.dataset.id); openDtMenu(e.clientX, e.clientY + 20); }, 550); });
['pointerup', 'pointercancel', 'pointermove'].forEach((ev) => $('dtList').addEventListener(ev, (e) => { if (dtHold && (ev !== 'pointermove' || Math.abs(e.movementX) + Math.abs(e.movementY) > 6)) { clearTimeout(dtHold); dtHold = null; } }));
// drag & drop reordering
let dtDrag = null;
$('dtList').addEventListener('dragstart', (e) => { const t = e.target.closest('.dt'); if (!t) return; dtDrag = t.dataset.id; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', dtDrag); } catch (err) { /* ignore */ } });
$('dtList').addEventListener('dragover', (e) => {
  const t = e.target.closest('.dt'); if (!t || !dtDrag) return;
  e.preventDefault();
  $('dtList').querySelectorAll('.dt').forEach((x) => x.classList.remove('drop-l', 'drop-r'));
  const r = t.getBoundingClientRect();
  t.classList.add(e.clientX < r.left + r.width / 2 ? 'drop-l' : 'drop-r');
});
$('dtList').addEventListener('drop', (e) => {
  const t = e.target.closest('.dt'); if (!t || !dtDrag) return;
  e.preventDefault();
  const r = t.getBoundingClientRect();
  const after = e.clientX >= r.left + r.width / 2;
  const from = docs.order.indexOf(dtDrag);
  docs.order.splice(from, 1);
  let to = docs.order.indexOf(t.dataset.id); if (to < 0) to = docs.order.length;
  docs.order.splice(after ? to + 1 : to, 0, dtDrag);
  dtDrag = null; saveDocs(); renderDocTabs();
});
$('dtList').addEventListener('dragend', () => { dtDrag = null; $('dtList').querySelectorAll('.dt').forEach((x) => x.classList.remove('drop-l', 'drop-r')); });
$('dtAdd').onclick = () => openNewDlg();
function openDtMenu(x, y) {
  const M = $('dtMenu');
  const items = [
    ['new', 'Neues Stück …', 'Alt+N'], ['dup', 'Tab duplizieren', ''], ['rename', 'Umbenennen', 'Doppelklick'], ['save', 'In Dateien speichern …', 'Strg+S'], ['pdf', 'Als PDF speichern …', ''],
    '-', ['close', 'Tab schließen', 'Alt+W'], ['others', 'Andere Tabs schließen', ''], ['reopen', `Geschlossenen Tab wiederherstellen${docs.closed.length ? ` (${docs.closed.length})` : ''}`, 'Alt+Shift+T'],
    '-', ...docs.order.map((id, i) => ['go:' + id, `${id === docs.active ? '● ' : ''}${docTitle(id)}`, i < 9 ? '' : '']),
  ];
  M.innerHTML = items.map((it) => (it === '-' ? '<hr>' : `<button data-m="${it[0]}"><span>${esc(it[1])}</span><small>${it[2]}</small></button>`)).join('');
  M.classList.remove('hidden'); M.style.left = M.style.top = '0'; $('toast').classList.add('hidden');
  const w = M.offsetWidth, h = M.offsetHeight;
  M.style.left = Math.max(6, Math.min(innerWidth - w - 6, x)) + 'px';
  M.style.top = Math.max(6, Math.min(innerHeight - h - 6, y)) + 'px';
}
// ----- where the controls are: above the sheet or beside it (tablet and PC); without a choice beside it when the screen is wide -----
const SIDES = [['auto', 'Automatisch (im Querformat daneben)'], ['top', 'Oben'], ['right', 'Rechts'], ['left', 'Links'], ['both', 'Links und rechts']];
const sideOk = () => innerWidth >= 760 && innerHeight >= 500;
const sideNow = () => { const w = settings.side || 'auto'; return !sideOk() ? 'top' : w === 'auto' ? (innerWidth >= 1000 && innerWidth > innerHeight * 1.15 ? 'right' : 'top') : w === 'both' && innerWidth < 1000 ? 'right' : w; };
const edTabsHome = document.createComment('edTabs'); $('edTabs').before(edTabsHome);
const edAllMq = matchMedia('(max-width: 1240px) and (min-height: 501px)'); edAllMq.addEventListener('change', () => edRaster()); // the same as for .et-all in style.css
// PC: a ribbon as in Word above the sheet, all tools of a tab at a glance (settings.edBand: true / false, else by itself)
const bandMq = matchMedia('(pointer: fine) and (min-width: 1241px) and (min-height: 600px)'), bandWant = () => settings.edBand ?? (settings.side || 'auto') === 'auto', bandNow = () => activeTab === 'edit' && bandMq.matches && bandWant();
function applySide() {
  const band = bandNow(), was = $('app').classList.contains('band'); $('app').classList.toggle('band', band); if (band !== was && $('edPal').innerHTML) setEdTab();
  const w = band ? 'top' : sideNow(), A = $('app').classList, on = w !== 'top'; A.toggle('side', on); for (const k of ['right', 'left', 'both']) A.toggle('side-' + k, w === k);
  if (on !== ($('edTabs').parentElement !== edTabsHome.parentElement)) { if (on) $('edTools').prepend($('edTabs')); else edTabsHome.after($('edTabs')); }
  $('dtSide').classList.toggle('hidden', !sideOk()); edRaster(); placeSelBar();
}
// the tools for choosing: a column beside the sheet, on a phone the row above it
function placeSelBar() {
  const B = $('edSelBar'), col = innerWidth > 700 && innerHeight > 500, M = document.querySelector('.ed-main'), r = settings.selSide === 'right'; B.classList.toggle('col', col); B.classList.toggle('at-r', col && r);
  if (!col) { const L = document.querySelector('.ed-low'); if (B.parentElement !== L) L.append(B); } else { const at = M.querySelector('.ed-sheet-wrap'); if (r ? at.nextElementSibling !== B : at.previousElementSibling !== B) (r ? at.after(B) : at.before(B)); }
}
function setSide(w) { if (w === 'band') settings.edBand = true; else { settings.side = w; if (activeTab === 'edit') { if (w === 'auto') delete settings.edBand; else settings.edBand = false; } } saveSettings(); applySide(); closePop(); }
$('dtSide').onclick = (e) => popMenu(e.currentTarget, ['Bedienung', ...(activeTab === 'edit' && bandMq.matches ? [['cols', 'Menüband oben (wie in Word)', '', () => setSide('band'), settings.edBand === true]] : []), ...SIDES.map(([k, t]) => [{ auto: 'reload', top: 'up', right: 'right', left: 'left', both: 'cols' }[k], t, '', () => setSide(k), !(activeTab === 'edit' && settings.edBand === true && bandMq.matches) && (settings.side || 'auto') === k])]);
addEventListener('resize', applySide); var bandReady = true; applySide();
// what opens further down in the column beside the sheet is brought into view
for (const [b, t] of [['edPalBtn', 'edPal']]) $(b).addEventListener('click', () => { if ($('app').classList.contains('side')) setTimeout(() => { if ($(t).offsetHeight) $(t).scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 60); });
$('dtMore').onclick = (e) => { const r = $('dtMore').getBoundingClientRect(); openDtMenu(r.right - 250, r.bottom + 4); e.stopPropagation(); };
$('dtMenu').addEventListener('click', (e) => {
  const b = e.target.closest('[data-m]'); if (!b) return;
  $('dtMenu').classList.add('hidden');
  const m = b.dataset.m;
  if (m === 'new') openNewDlg();
  else if (m === 'dup') dupDoc();
  else if (m === 'rename') renameDoc();
  else if (m === 'save') $('dtSave').onclick();
  else if (m === 'pdf') { if (activeTab === 'edit') openProps(true, 'pdf'); else scorePdf(); }
  else if (m === 'close') closeDoc();
  else if (m === 'others') { if (confirm('Alle anderen Tabs schließen?')) docs.order.filter((id) => id !== docs.active).forEach((id) => closeDoc(id, true)); }
  else if (m === 'reopen') reopenDoc();
  else if (m.startsWith('go:')) activateDoc(m.slice(3));
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('dtMenu').classList.contains('hidden')) { $('dtMenu').classList.add('hidden'); e.preventDefault(); e.stopPropagation(); } }, true);
document.addEventListener('pointerdown', (e) => { if (!$('dtMenu').classList.contains('hidden') && !e.target.closest('#dtMenu') && !e.target.closest('#dtMore')) $('dtMenu').classList.add('hidden'); });
renderDocTabs();
lastTitle = editor.sc.title;

// ----- version history (js/versions.js): automatic snapshots while editing, compare, restore -----
let verTimer = 0, verLast = 0;
function verRef() { const m = docs.meta[docs.active] || {}; return { doc: docs.active, piece: m.piece || '' }; }
// the state before the first change, then every three minutes of work
function verSoon() {
  if (!docsReady || isRef(docs.active)) return;
  if (verTimer) return;
  if (Date.now() - verLast > 18e4 && editor.undoStack.length) {
    const u = editor.undoStack[editor.undoStack.length - 1];
    try { const before = JSON.parse(u).sc; if (before && before.parts) versions.save(verRef(), before, 'auto').catch(() => {}); } catch (e) { /* not a full state */ }
  }
  verTimer = setTimeout(verFlush, 18e4);
}
function verFlush() {
  if (!verTimer) return;
  clearTimeout(verTimer); verTimer = 0; verLast = Date.now();
  versions.save(verRef(), editor.sc, 'auto').catch(() => {});
}
document.addEventListener('visibilitychange', () => { if (document.hidden) verFlush(); });
const verWhen = (t) => { const d = new Date(t), h = new Date(); const day = d.toDateString() === h.toDateString() ? 'Heute' : d.toDateString() === new Date(h - 864e5).toDateString() ? 'Gestern' : d.toLocaleDateString('de-DE', { day: 'numeric', month: 'short', year: d.getFullYear() === h.getFullYear() ? undefined : 'numeric' }); return [day, d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })]; };
const VER_KIND = { auto: 'automatisch', saved: 'in Bibliothek gespeichert', named: '', before: 'vor dem Zurückholen' };
let verAll = [], verSel = null, verSpot = 0, verCmp = null, verGen = 0;
function nameVersion() {
  if (isRef(docs.active)) return;
  libDialog('Stand sichern', '<label class="srow">Name <input id="vnName" maxlength="80" placeholder="z. B. Fassung für die Probe"></label>', async (d) => {
    const n = d.querySelector('#vnName').value.trim() || 'Fassung vom ' + new Date().toLocaleDateString('de-DE');
    try { await versions.save(verRef(), editor.sc, 'named', n); toast(`„${n}“ gesichert`, 1800); } catch (e) { toast('Konnte nicht gesichert werden: ' + e.message, 4000); }
    if (!$('verDlg').classList.contains('hidden')) loadVersions();
  });
}
async function openVersions() {
  if (isRef(docs.active)) { toast('Wechsle zuerst in den Editor.'); return; }
  openProps(false); if (editor.play) editor.stopPlay();
  verFlush();
  $('verDlg').classList.remove('hidden');
  verSel = null; await loadVersions();
}
const closeVersions = () => $('verDlg').classList.add('hidden');
async function loadVersions() {
  try { await versions.save(verRef(), editor.sc, 'auto'); verAll = await versions.list(verRef()); } catch (e) { $('verList').innerHTML = `<p class="muted small">Dieser Browser kann keine Versionen speichern (${esc(e.message)}).</p>`; return; }
  let day = '';
  $('verList').innerHTML = verAll.map((v, i) => {
    const [d, t] = verWhen(v.at), h = d !== day ? `<h4>${d}</h4>` : ''; day = d;
    return `${h}<button data-v="${v.id}"><b>${v.name ? esc(v.name) : t}</b><small>${v.name ? t + ' · ' : ''}${i === 0 ? 'jetziger Stand · ' : ''}${v.bars} Takte, ${v.notes} Noten${VER_KIND[v.kind] ? ' · ' + VER_KIND[v.kind] : ''}</small></button>`;
  }).join('') || '<p class="muted small">Noch keine Versionen. Sie entstehen von selbst, während du arbeitest.</p>';
  const pick = (verSel && verAll.find((v) => v.id === verSel)) || verAll[1] || verAll[0];
  if (pick) showVersion(pick.id); else $('verMain').innerHTML = '';
}
const barList = (a, up) => { const n = a.map((m) => m + (up ? 0 : 1)), o = []; n.forEach((x) => { const l = o[o.length - 1]; if (l && l[1] === x - 1) l[1] = x; else o.push([x, x]); }); return o.map(([x, y]) => (x === y ? x : x + '–' + y)).join(', '); };
async function showVersion(id) {
  verSel = id; const v = verAll.find((x) => x.id === id), g = ++verGen;
  $('verList').querySelectorAll('[data-v]').forEach((b) => b.classList.toggle('on', b.dataset.v === id));
  const old = await versions.read(v);
  if (g !== verGen) return;
  const c = versions.compare(old, editor.sc);
  verCmp = { old, c }; verSpot = 0;
  const same = !c.changed.length && !c.added.length && !c.removed.length && !c.meta.length;
  const what = [c.changed.length && `Takt ${barList(c.changed.map((x) => x[1]), c.pickup[1])} geändert`, c.added.length && `Takt ${barList(c.added, c.pickup[1])} neu`, c.removed.length && `Takt ${barList(c.removed, c.pickup[0])} (alte Zählung) entfernt`, c.meta.length && `außerdem anders: ${c.meta.join(', ')}`].filter(Boolean);
  $('verMain').innerHTML = `<div class="ver-head"><div class="grow"><b>${v.name ? esc(v.name) : verWhen(v.at).join(', ')}</b><p class="muted small">${same ? 'Gleich wie der jetzige Stand.' : 'Seitdem: ' + what.join(' · ')}</p></div>
    <div class="ver-act">${same ? '' : '<button class="btn primary" data-va="restore"><svg class="i"><use href="#i-undo"/></svg> Zurückholen</button>'}<button class="btn" data-va="tab">In neuem Tab öffnen</button><button class="tbtn" data-va="name" title="Benennen (bleibt dauerhaft erhalten)"><svg class="i"><use href="#i-pen"/></svg></button><button class="tbtn" data-va="del" title="Version löschen"><svg class="i"><use href="#i-trash"/></svg></button></div></div>
    ${c.spots.length > 1 ? '<div class="ver-nav"><button class="mini" data-va="prev">‹</button><span id="verPos"></span><button class="mini" data-va="next">›</button></div>' : ''}
    <div class="ver-cmp"><h4>${same ? 'Noten' : '<i class="vr"></i> Damals'}</h4><div class="ver-sheet" id="verA"></div>${same ? '' : '<h4><i class="vg"></i> Jetzt</h4><div class="ver-sheet" id="verB"></div>'}</div>`;
  drawSpot();
}
async function drawSpot() {
  const { old, c } = verCmp, g = verGen, n = c.spots.length, [a, b] = c.spots[verSpot] || [0, 0];
  if ($('verPos')) $('verPos').textContent = `Stelle ${verSpot + 1} von ${n}`;
  const w = innerWidth < 700 ? 3 : 7;
  for (const [el, sc, m, marks] of [[$('verA'), old, a, c.marksA], [$('verB'), editor.sc, b, c.marksB]]) {
    if (!el) continue;
    const x = versions.crop(sc, Math.max(0, m - 1), Math.max(0, m - 1) + w, marks);
    try { const [p] = await _render.pages(x.sc, { format: 'Endless', zoom: innerWidth < 700 ? 0.6 : 0.75, marks: x.marks, credits: false, multiRest: false }); if (g !== verGen) return; el.innerHTML = p.svg; } catch (e) { console.warn(e); el.textContent = 'Vorschau nicht möglich.'; }
  }
}
$('verList').onclick = (e) => { const b = e.target.closest('[data-v]'); if (b) showVersion(b.dataset.v); };
$('verNow').onclick = () => nameVersion();
$('verX').onclick = closeVersions;
$('verDlg').addEventListener('click', (e) => { if (e.target === $('verDlg')) closeVersions(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('verDlg').classList.contains('hidden') && !document.querySelector('.lib-dlg')) { e.preventDefault(); e.stopPropagation(); closeVersions(); } }, true);
$('verMain').onclick = async (e) => {
  const b = e.target.closest('[data-va]'); if (!b) return;
  const a = b.dataset.va, v = verAll.find((x) => x.id === verSel);
  if (a === 'prev' || a === 'next') { const n = verCmp.c.spots.length; verSpot = (verSpot + (a === 'next' ? 1 : n - 1)) % n; drawSpot(); return; }
  if (a === 'restore') {
    const sc = JSON.parse(JSON.stringify(verCmp.old));
    await versions.save(verRef(), editor.sc, 'before').catch(() => {});
    editor.setScore(sc); closeVersions();
    toast('Frühere Version zurückgeholt – Rückgängig stellt den letzten Stand wieder her.', 3500);
  } else if (a === 'tab') {
    const sc = JSON.parse(JSON.stringify(verCmp.old)), [d, t] = verWhen(v.at);
    sc.title = `${sc.title || 'Stück'} (${v.name || d + ' ' + t})`; closeVersions(); newDoc(sc, { dirty: true });
  } else if (a === 'name') {
    libDialog('Version benennen', `<label class="srow">Name <input id="vnName" maxlength="80" value="${esc(v.name || '')}"></label>`, async (d) => { await versions.rename(v.id, d.querySelector('#vnName').value.trim()); loadVersions(); });
  } else if (a === 'del') {
    if (!confirm('Diese Version löschen?')) return;
    await versions.remove(v.id); verSel = null; loadVersions();
  }
};

// ----- new piece wizard -----
let nwPreset = 'piano';
const pickupOpts = (b, bt) => {
  const unit = (4 * ED_DIV) / bt;
  const o = ['<option value="0">kein Auftakt</option>'];
  for (let k = 1; k < b; k++) o.push(`<option value="${Math.round(unit * k)}">${k} Zählzeit${k > 1 ? 'en' : ''} (${k}/${bt})</option>`);
  if (bt === 4) o.push(`<option value="${ED_DIV / 2}">eine Achtel</option>`);
  return o.join('');
};
function fillPickup(sel, b, bt) { const v = sel.value; sel.innerHTML = pickupOpts(b, bt); sel.value = v; if (sel.selectedIndex < 0) sel.value = '0'; }
function openNewDlg(preset) {
  if (preset && PRESETS[preset]) nwPreset = preset;
  $('nwPresets').innerHTML = Object.entries(PRESETS).map(([k, p]) => `<button data-p="${k}" class="${k === nwPreset ? 'on' : ''}">${esc(p.name)}<small>${esc(p.parts.map((x) => x.name).join(' · '))}</small></button>`).join('');
  $('nwKey').innerHTML = $('edKey').innerHTML;
  $('nwKey').value = 0;
  $('nwTitle').value = ''; $('nwComposer').value = '';
  const [b, bt] = $('nwTime').value.split('/').map(Number);
  fillPickup($('nwPickup'), b, bt);
  $('edNewDlg').classList.remove('hidden');
  $('edNewDlg').querySelector('.ed-props-box').scrollTop = 0;
  if (!isTouchDev) setTimeout(() => $('nwTitle').focus(), 50); // on a phone the screen keyboard would cover the templates
}
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  const id = ['a2n', 'edNewDlg'].find((q) => !$(q).classList.contains('hidden')); if (!id) return;
  if (id === 'a2n') $('a2nX').click(); else $(id).classList.add('hidden');
  e.preventDefault(); e.stopImmediatePropagation();
}, true);
$('nwPresets').onclick = (e) => { const b = e.target.closest('[data-p]'); if (!b) return; nwPreset = b.dataset.p; $('nwPresets').querySelectorAll('[data-p]').forEach((x) => x.classList.toggle('on', x === b)); };
$('nwPresets').ondblclick = (e) => { if (e.target.closest('[data-p]')) $('nwCreate').click(); };
$('nwTime').onchange = () => { const [b, bt] = $('nwTime').value.split('/').map(Number); fillPickup($('nwPickup'), b, bt); };
$('edNewDlg').addEventListener('click', (e) => { if (e.target === $('edNewDlg') || e.target.closest('[data-close-new]')) $('edNewDlg').classList.add('hidden'); });
$('edNewDlg').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') $('nwCreate').click(); if (e.key === 'Escape') $('edNewDlg').classList.add('hidden'); });
$('nwCreate').onclick = () => {
  const sc = newScore(nwPreset);
  const [b, bt] = $('nwTime').value.split('/').map(Number);
  sc.title = $('nwTitle').value.trim() || 'Neues Stück';
  sc.composer = $('nwComposer').value.trim();
  sc.fifths = +$('nwKey').value; sc.beats = b; sc.beatType = bt;
  sc.tempo = Math.max(20, Math.min(300, +$('nwTempo').value || 90));
  if (+$('nwPickup').value) sc.pickup = +$('nwPickup').value;
  const bars = Math.max(0, Math.min(200, +$('nwBars').value || 0));
  if (bars) {
    const ml = Math.round((b * 4 * ED_DIV) / bt);
    const total = (sc.pickup || 0) + bars * ml;
    const fill = (len) => { const out = []; for (const [L, d, dots] of [[192, 'w', 0], [144, 'h', 1], [96, 'h', 0], [72, 'q', 1], [48, 'q', 0], [36, 'e', 1], [24, 'e', 0], [12, 's', 0], [6, 't', 0], [3, 'x', 0]]) while (len >= L) { out.push({ d, dots, rest: true, n: [] }); len -= L; } return out; };
    sc.parts.forEach((p) => p.staves.forEach((s) => {
      if (sc.pickup) s.ev.push(...fill(sc.pickup));
      for (let i = 0; i < bars; i++) s.ev.push(...fill(ml));
    }));
    void total;
  }
  $('edNewDlg').classList.add('hidden');
  if (docBlank()) { editor.setScore(sc); editor.undoStack = []; setDocMeta({ piece: null, dirty: false }); editorPieceId = null; }
  else newDoc(sc);
  if (bars) { editor.sel = -1; editor.anchor = null; editor.render(); }
  showTab('edit');
  toast(`„${sc.title}“ angelegt – Takt anklicken und losschreiben.`, 2500);
};

// ----- instruments (parts) in the properties dialog -----
$('edAddInst').innerHTML = ED_INSTR.map(([n, st], i) => `<option value="${i}">${esc(n)}${st.length > 1 ? ' (2 Systeme)' : ''}</option>`).join('');
const transOpts = (tr) => { const id = transId(tr); return `<option value="">klingend notiert (C)</option>${TRANSP.map((t) => `<option value="${t.id}"${t.id === id ? ' selected' : ''}>${esc(t.name)}</option>`).join('')}${id === 'x' ? `<option value="x" selected>eigene (${tr.chr > 0 ? '+' : ''}${tr.chr} Halbtöne)</option>` : ''}`; };
function toggleConcert() {
  editor.snapshot();
  setWritten(editor.sc, !isWritten(editor.sc));
  editor.changed();
  toast(isWritten(editor.sc) ? 'Notiert: transponierende Instrumente wie in ihrer Stimme' : 'Klingend: alle Instrumente in tatsächlicher Tonhöhe', 1800);
}
$('edConcert').onclick = toggleConcert;
// two voices of one line on lines of their own, or back into one (js/aufteilen.js)
async function linesDialog(at = null) {
  if (document.querySelector('.ln-dlg')) return; const id = editor.sc.scan && editor.sc.scan.id;
  if (id && omr.live && omr.live.id === id) { toast('Dieses Stück wird noch gelesen. Danach kannst du die Stimmen verteilen.', 3000); return; }
  const M = await import('./aufteilen.js'), sc = editor.sc;
  M.openLines({ sc, esc, ico, at, done: (plan, both) => {
    if (editor.sc !== sc) { toast('Inzwischen ist ein anderes Stück offen.', 2500); return; }
    editor.stopPlay(); editor.snapshot(); const n = M.arrangeLines(sc, plan, both); if (!n) { editor.undoStack.pop(); return; }
    editor.staff = editor.voice = 0; editor.sel = -1; editor.anchor = null; editor.msel = []; editor.solo = null; editor.changed(); toast('Die Zeilen sind neu verteilt. Rückgängig geht jederzeit.', 2600);
  } });
}
function renderParts() {
  const ps = editor.sc.parts;
  $('edParts').innerHTML = ps.map((p, i) => `<div class="ed-part" data-pi="${i}"><input type="text" value="${esc(p.name)}" data-pname="${i}" aria-label="Name" placeholder="Name"><span class="muted">${p.staves.map((s) => CLEFS[s.clef] || s.clef).join(' + ')}</span><select data-ptrans="${i}" title="Transposition: in welcher Stimmung das Instrument notiert wird" aria-label="Transposition">${transOpts(p.trans)}</select>${p.staves.length === 1 ? `<select data-ptab="${i}" title="Tabulatur unter den Noten (Bünde und Saiten werden automatisch gewählt)" aria-label="Tabulatur"><option value="">ohne Tabulatur</option>${Object.entries(TAB_TUNINGS).map(([k, t]) => `<option value="${k}"${p.tab === k ? ' selected' : ''}>TAB ${esc(t.name)}</option>`).join('')}</select>` : ''}
    <span class="ed-part-act"><button class="tbtn" data-pmv="-1" ${i ? '' : 'disabled'} title="nach oben">↑</button><button class="tbtn" data-pmv="1" ${i < ps.length - 1 ? '' : 'disabled'} title="nach unten">↓</button>
    <button class="tbtn" data-pdel title="Instrument entfernen" ${ps.length > 1 ? '' : 'disabled'}><svg class="i"><use href="#i-trash"/></svg></button></span></div>`).join('');
}
$('edParts').addEventListener('change', (e) => {
  if (e.target.dataset.ptab != null) { editor.snapshot(); const pt = editor.sc.parts[+e.target.dataset.ptab]; if (e.target.value) pt.tab = e.target.value; else delete pt.tab; editor.changed(); return; }
  if (e.target.dataset.ptrans != null) { if (e.target.value === 'x') return; editor.snapshot(); setPartTrans(editor.sc, +e.target.dataset.ptrans, transOf(e.target.value)); editor.changed(); toast(e.target.value ? `Transponierend ${e.target.selectedOptions[0].textContent} – die Noten klingen gleich, nur die Schreibweise ändert sich` : 'Klingend notiert', 2200); return; }
  const i = e.target.dataset.pname; if (i == null) return; editor.snapshot(); { const p = editor.sc.parts[+i], n = e.target.value.trim() || 'Stimme'; if (n !== p.name) delete p.abbr; p.name = n; } editor.changed(); });
$('edParts').addEventListener('click', (e) => {
  const row = e.target.closest('[data-pi]'); if (!row) return;
  const i = +row.dataset.pi;
  const ps = editor.sc.parts;
  const mv = e.target.closest('[data-pmv]');
  if (mv) { const j = i + +mv.dataset.pmv; if (j < 0 || j >= ps.length) return; editor.snapshot(); [ps[i], ps[j]] = [ps[j], ps[i]]; editor.staff = 0; editor.voice = 0; editor.sel = editor.ev.length - 1; editor.changed(); renderParts(); return; }
  if (e.target.closest('[data-pdel]')) {
    const has = ps[i].staves.some((s) => s.ev.some((x) => !x.rest));
    if (has && !confirm(`„${ps[i].name}“ mit allen Noten entfernen?`)) return;
    editor.snapshot(); ps.splice(i, 1); editor.staff = 0; editor.voice = 0; editor.sel = editor.ev.length - 1; editor.changed(); renderParts();
  }
});
$('edLines').onclick = () => { openProps(false); linesDialog(); };
$('edAddPart').onclick = () => {
  const [name, clefs, tid, extra] = ED_INSTR[+$('edAddInst').value];
  editor.snapshot();
  const tr = transOf(tid);
  editor.sc.parts.push({ name: name.replace(/ mit Tabulatur$| \(eine Linie\)$/, ''), staves: clefs.map((c) => ({ clef: c, ev: [], ...(extra && extra.one ? { one: true } : {}) })), ...(tr ? { trans: tr } : {}), ...(extra && !extra.one ? extra : {}) });
  editor.changed(); renderParts();
  toast(`${name} hinzugefügt`, 1500);
};

// ================= palettes (all symbols) =================
const DYNS = ['ppp', 'pp', 'p', 'mp', 'mf', 'f', 'ff', 'fff', 'sf', 'sfz', 'fp'];
const TEXTS = ['dolce', 'espressivo', 'legato', 'cantabile', 'rit.', 'accel.', 'a tempo', 'cresc.', 'dim.', 'pizz.', 'arco', 'solo', 'tutti', 'simile'];
const TEMPI = [['Largo', 50], ['Adagio', 66], ['Andante', 84], ['Moderato', 104], ['Allegretto', 116], ['Allegro', 132], ['Vivace', 150], ['Presto', 176]];
const BAR_GLYPH = { single: '|', double: '‖', final: '|▌', dashed: '┆', repS: '▌:', repE: ':▌', repSE: ':▌:', repB: '▌: :▌' };
const ART_GLYPH = { staccato: '•', staccatissimo: '▾', tenuto: '–', accent: '>', 'strong-accent': '^', 'breath-mark': '’', caesura: '//', fermata: '𝄐', 'trill-mark': 'tr', mordent: '𝆙', 'inverted-mordent': '𝆘', turn: '𝆗', 'up-bow': 'V', 'down-bow': '⊓', arpeggiate: '⌇' };
const ART_KEY = { staccato: 'S', accent: 'V' };
const measHere = () => editor.measHere();
const measAttr = () => editor.measAttr();
// a bar without a fixed length: one or more selected bars become one, or the bar gets more room
function cadenzaDlg() {
  const L = edLayout(editor.sc), r = editor.range(), at = (i) => L.measAt(editor.timeOf(editor.staff, i - 1, editor.voice));
  const m0 = r ? at(r[0]) : editor.measHere().m, m1 = r ? at(r[1]) : m0;
  if ((editor.sc.meas || {})[m0] && editor.sc.meas[m0].cad && m0 === m1) {
    if (confirm('Dieser Takt ist eine Kadenz ohne feste Länge. Wieder in normale Takte teilen?')) editor.cadenza(m0, m0, null);
    return;
  }
  const q = (L.mStart[m1] + L.mLen[m1] - L.mStart[m0]) / 48;
  libDialog('Kadenz – Takt ohne feste Länge', `<p class="muted small">${m1 > m0 ? `Die Takte ${measNo(L, m0)}–${measNo(L, m1)} werden ein einziger Takt` : `Takt ${measNo(L, m0)}`} ohne Taktangabe. Danach geht die alte Taktart weiter.</p><label>Länge in Vierteln <input id="cadQ" type="number" min="${q}" max="400" step="0.5" value="${m1 > m0 ? q : q * 2}"></label>`, (d) => {
    const v = +d.querySelector('#cadQ').value; if (!(v >= q)) { toast(`Mindestens ${String(q).replace('.', ',')} Viertel – so viel steht schon darin.`, 2500); return false; }
    editor.cadenza(m0, m1, Math.round(v * 8) * 6); toast('Kadenztakt angelegt', 1500); return true;
  });
}
// "the eighth before is the quarter now": the new tempo is worked out from the old one
function relDlg() {
  const { m } = measHere(), M = editor.sc.meas || {};
  if (m === 0) { toast('Eine Tempobeziehung braucht ein Tempo davor – wähle einen späteren Takt.', 2600); return; }
  let bpm = editor.sc.tempo; Object.keys(M).map(Number).sort((a, b) => a - b).forEach((k) => { if (k < m && M[k].tempo) bpm = M[k].tempo; });
  const cur = (M[m] || {}).rel || ['e', 'q'], opt = (v) => Object.entries(REL_VAL).map(([k, [g]]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${g}</option>`).join('');
  const d = libDialog('Tempobeziehung ab diesem Takt', `<p class="row-inline"><label>bisher <select id="relA">${opt(cur[0])}</select></label> <b>=</b> <label>jetzt <select id="relB">${opt(cur[1])}</select></label></p><p class="muted small" id="relT"></p>${(M[m] || {}).rel ? '<label class="omr-add"><input type="checkbox" id="relOff"> Tempobeziehung entfernen</label>' : ''}`, (x) => {
    const r = [x.querySelector('#relA').value, x.querySelector('#relB').value], off = x.querySelector('#relOff');
    if (off && off.checked) editor.setMeas({ rel: null, tempo: null }, m); else editor.setMeas({ rel: r, tempo: relTempo(bpm, r), tempoText: null }, m);
  });
  const show = () => { const r = [d.querySelector('#relA').value, d.querySelector('#relB').value]; d.querySelector('#relT').textContent = `${relText(r)}: von ♩ = ${bpm} auf ♩ = ${relTempo(bpm, r)}`; };
  d.querySelectorAll('select').forEach((s) => { s.onchange = show; }); show();
}
function nextReh() { const used = Object.values(editor.sc.meas || {}).map((a) => a.reh).filter(Boolean); let i = 0; while (used.includes(String.fromCharCode(65 + i))) i++; return String.fromCharCode(65 + Math.min(25, i)); }
function setTempoHere(bpm, text) {
  const { m } = measHere();
  if (m === 0) editor.setProps({ tempo: bpm, tempoText: text || undefined });
  else editor.setMeas({ tempo: bpm, tempoText: text || null, rel: null });
  toast(`Tempo ${text ? text + ' ' : ''}♩ = ${bpm} ab Takt ${measNo(edLayout(editor.sc), m)}`, 1800);
}
function setKeyHere(f) { const { m } = measHere(); if (m === 0) editor.setProps({ fifths: f }); else editor.setMeas({ key: f }); }
function setTimeHere(t) { const [b, bt] = t.split('/').map(Number); const { m } = measHere(); if (m === 0) editor.setProps({ beats: b, beatType: bt }); else editor.setMeas({ time: [b, bt] }); }
function edAction(id) { const c = CMDS.find((x) => x.id === id); if (c) c.run(); }
// command registry: drives the palettes, the command search and the shortcut list
const CMDS = [];
const cmd = (id, g, label, run, o = {}) => CMDS.push({ id, g, label, run, ...o });
// notes
cmd('dur:' + 'w', 'Noten', 'Ganze Note', () => editor.setDur('w'), { k: '7' });
DURS.filter((d) => d.id !== 'w').forEach((d) => cmd('dur:' + d.id, 'Noten', d.name, () => editor.setDur(d.id), { k: d.key }));
cmd('dot', 'Noten', 'Punktierung', () => editor.toggleDot(), { k: '.', pal: 'notes', glyph: '<b>.</b>', on: (e) => e && e.dots === 1 });
cmd('dot2', 'Noten', 'Doppelpunktierung', () => editor.toggleDot(true), { k: 'Shift+.', pro: 1, pal: 'notes', glyph: '<b>..</b>', on: (e) => e && e.dots === 2 });
cmd('tup', 'Noten', 'Triole', () => editor.toggleTup(), { k: 'Strg+3', pal: 'notes', glyph: '<b>3</b>', on: (e) => e && e.tup === true });
[[2, 'Duole (2 in der Zeit von 3, z. B. im 6/8)'], [5, 'Quintole (5 in der Zeit von 4)'], [6, 'Sextole (6 in der Zeit von 4)'], [7, 'Septole (7 in der Zeit von 4)'], [4, 'Quartole (4 in der Zeit von 3)'], [9, 'Nonole (9 in der Zeit von 8)']].forEach(([n, label]) => cmd('tup' + n, 'Noten', label, () => editor.toggleTup(n), { k: n === 4 || n === 9 ? '' : 'Strg+' + n, pal: 'notes', glyph: `<b>${n}</b>`, on: (e) => e && e.tup === n }));
cmd('rest', 'Noten', 'Pause', () => (editor.selByUser && editor.selEv() ? editor.toRest() : editor.rest()), { k: '0 / R' });
cmd('gliss', 'Noten', 'Glissando zur nächsten Note (gerade → Wellenlinie → aus)', () => { const r = editor.toggleGliss(); if (r === null) toast('Erst die Startnote auswählen', 1400); else toast(r === 'w' ? 'Glissando als Wellenlinie' : r ? 'Glissando zur nächsten Note' : 'Glissando aus', 1300); }, { pro: 1, pal: 'lines', glyph: '<b style="font-size:11px">gliss.</b>', on: (e) => e && !!e.gl });
cmd('slashes', 'Noten', 'Rhythmus-Schrägstriche (Slash-Notation): Pausen → ein Schrägstrich je Schlag, Noten → Rhythmus-Slashes; spielt den gültigen Akkord', () => { const r = editor.slashes(); if (r === null) toast('Erst Takte oder Noten auswählen', 1400); else toast(r ? 'Slash-Notation – Akkordsymbole darüber setzen (K)' : 'Wieder normale Noten', 1800); }, { pro: 1, pal: 'notes', glyph: '<b>/ /</b>', on: (e) => e && !!e.sl });
cmd('beamBreak', 'Noten', 'Balken hier trennen (neuer Balken ab dieser Note)', () => { if (!editor.setBeam('break')) toast('Erst Achtel oder kürzere Noten auswählen', 1500); }, { pro: 1, pal: 'notes', glyph: '<b style="font-size:12px">♪|♪</b>', on: (e) => e && e.bm === 'break' });
cmd('beamJoin', 'Noten', 'Balken verbinden (ausgewählte Noten / mit der vorigen Note)', () => { if (!editor.setBeam('join')) toast('Erst Achtel oder kürzere Noten auswählen', 1500); }, { pro: 1, pal: 'notes', glyph: '<b style="font-size:12px">♫</b>', on: (e) => e && e.bm === 'join' });
cmd('beamAuto', 'Noten', 'Balken wieder automatisch', () => editor.setBeam('auto'), { pro: 1, pal: 'notes', glyph: '<b style="font-size:11px">♫ A</b>' });
const trg = (n) => `<svg viewBox="0 0 20 26" width="15" height="19"><ellipse cx="6" cy="21" rx="4.6" ry="3.2" fill="currentColor" transform="rotate(-20 6 21)"/><path d="M10 20V3" stroke="currentColor" stroke-width="1.4"/>${[...Array(n)].map((_, i) => `<path d="M5.5 ${10 + i * 3.6}l9-2.6" stroke="currentColor" stroke-width="2"/>`).join('')}</svg>`;
cmd('ghost', 'Artikulation', 'Ghost Note (leise, Kopf in Klammern)', () => { if (editor.toggleGhost() === null) toast('Erst eine Note auswählen', 1400); }, { pal: 'art', pro: 1, glyph: '<b style="font-family:inherit">(●)</b>', on: (e) => e && !e.rest && e.n.some((n) => n.gh) });
for (const [n, nm, g] of [[1, 'Flam: ein kurzer Vorschlag auf derselben Trommel', '♪●'], [2, 'Drag: zwei kurze Vorschläge auf derselben Trommel', '♫●']]) cmd('flam' + n, 'Artikulation', nm, () => { if (!editor.isPerc()) { toast('Das gibt es nur im Schlagzeug.', 1600); return; } if (editor.toggleFlam(n) === null) toast('Erst eine Note auswählen', 1400); }, { pal: 'art', pro: 1, glyph: `<b style="font-size:13px">${g}</b>` });
for (const [h, nm] of [['auto', 'R und L verteilen'], ['R', 'rechte Hand (R)'], ['L', 'linke Hand (L)']]) cmd('hand' + h, 'Text & Ausdruck', 'Handsatz: ' + nm, () => { if (editor.setSticking(h) === null) toast('Erst Noten auswählen', 1400); }, { pal: 'art', pro: 1, glyph: `<b style="font-family:inherit;font-size:12px">${h === 'auto' ? 'R L' : h}</b>`, on: (e) => e && h !== 'auto' && e.fing === h });
cmd('trempair', 'Artikulation', 'Tremolo mit der nächsten Note', () => { if (editor.tremoloPair() === null) toast('Geht mit zwei gleich langen Noten hintereinander', 2200); }, { pal: 'art', pro: 1, glyph: '<b>≋≋</b>', on: (e) => e && (e.trS || e.trE) });
for (const [n, nm] of [[1, 'Achtel'], [2, 'Sechzehntel'], [3, 'schnell']]) cmd('trem' + n, 'Artikulation', `Tremolo ${n} Strich${n > 1 ? 'e' : ''} (${nm})`, () => { if (editor.setTremolo(n) === null) toast('Erst eine Note auswählen', 1400); }, { pal: 'art', pro: 1, glyph: trg(n), on: (e) => e && e.trem === n });
cmd('cue', 'Noten', 'Stichnoten (klein, stumm) an/aus', () => { const r = editor.toggleCue(); toast(r === null ? 'Erst Noten auswählen' : r ? 'Stichnoten: klein und beim Abspielen stumm' : 'Wieder normale Noten', 1600); }, { pal: 'notes', pro: 1, glyph: '<b style="font-size:10px">♪<small>klein</small></b>', on: (e) => e && !!e.cue });
cmd('xstaff', 'Noten', 'Ins andere Klaviersystem schreiben (Hände überkreuz)', () => { const r = editor.crossStaff(); toast(r === 'one' ? 'Das geht nur bei Instrumenten mit zwei Systemen (z. B. Klavier)' : r === null ? 'Erst Noten auswählen' : r ? `Noten stehen jetzt im ${r === 'down' ? 'unteren' : 'oberen'} System, gehören aber weiter zu ihrer Stimme` : 'Noten wieder im eigenen System', 2200); }, { pal: 'notes', pro: 1, k: 'Strg+Shift+X', glyph: '<b style="font-family:inherit;font-size:13px">⇅</b>', on: (e) => e && !!e.xs });
cmd('ossia', 'Noten', 'Ossia: markierte Takte als Variante darüber', () => { const r = editor.addOssia(); toast(r === null ? 'Erst Takte auswählen' : r === 'is' ? 'Das ist schon die Ossia-Zeile' : 'Ossia angelegt – dort kannst du die Variante schreiben. Leere Takte bleiben unsichtbar.', 3000); renderParts(); }, { pal: 'notes', pro: 1, glyph: '<b style="font-family:inherit;font-size:11px">ossia</b>' });
cmd('caution', 'Noten', 'Warnvorzeichen an/aus (Vorzeichen auch dort zeigen, wo es nicht nötig wäre)', () => { const r = editor.toggleCaution(); if (r !== undefined) toast(r ? 'Warnvorzeichen an' : 'Warnvorzeichen aus', 1200); }, { pro: 1, pal: 'notes', glyph: '<b>(♮)</b>', on: (e) => e && !e.rest && e.n.some((n) => n.ca) });
cmd('grace', 'Noten', 'Vorschlag (kurz, Acciaccatura)', () => editor.addGrace(true), { k: 'Q', pal: 'notes', glyph: '<b style="font-size:12px">♪̸</b>' });
cmd('grace2', 'Noten', 'Vorschlag (lang, Appoggiatura)', () => editor.addGrace(false), { k: 'Shift+Q', pro: 1, pal: 'notes', glyph: '<b style="font-size:12px">♪</b>' });
cmd('tie', 'Noten', 'Haltebogen', () => editor.toggleTie(), { k: 'T' });
cmd('chordmode', 'Noten', 'Akkord-Modus (Töne stapeln)', () => { editor.chordMode = !editor.chordMode; syncEditorUI(); }, { k: 'N', pal: 'edit', glyph: '<b style="font-family:inherit;font-size:12px">Akk</b>', on: () => editor.chordMode });
for (let n = 2; n <= 8; n++) cmd('iv' + n, 'Noten', `${['', '', 'Sekunde', 'Terz', 'Quarte', 'Quinte', 'Sexte', 'Septime', 'Oktave'][n]} darüber hinzufügen`, () => editor.addInterval(n), { k: 'Shift+' + n, pro: 1, pal: 'notes', glyph: `<b style="font-size:12px">+${n}</b>` });
cmd('enh', 'Noten', 'Enharmonisch verwechseln', () => editor.enharmonic(), { k: 'J', pal: 'notes', glyph: '<b>♯♭</b>' });
cmd('octU', 'Noten', 'Oktave höher', () => editor.transposeSel(12), { k: 'Strg+↑' });
cmd('octD', 'Noten', 'Oktave tiefer', () => editor.transposeSel(-12), { k: 'Strg+↓' });
cmd('stepU', 'Noten', 'Diatonisch höher', () => editor.stepSel(1), { k: 'Alt+↑' });
cmd('stepD', 'Noten', 'Diatonisch tiefer', () => editor.stepSel(-1), { k: 'Alt+↓' });
cmd('v1', 'Noten', 'Stimme 1 (Hälse oben)', () => editor.setVoice(0), { k: 'Strg+Alt+1', pal: 'edit', glyph: '<b style="font-family:inherit;font-size:12px">St.1</b>', on: () => editor.voice === 0 });
cmd('v2', 'Noten', 'Stimme 2 (Hälse unten)', () => editor.setVoice(1), { k: 'Strg+Alt+2', pal: 'edit', glyph: '<b style="font-family:inherit;font-size:12px">St.2</b>', on: () => editor.voice === 1 });
cmd('v3', 'Noten', 'Stimme 3 (Hälse oben)', () => editor.setVoice(2), { k: 'Strg+Alt+3', pal: 'edit', glyph: '<b style="font-family:inherit;font-size:12px">St.3</b>', on: () => editor.voice === 2 });
cmd('v4', 'Noten', 'Stimme 4 (Hälse unten)', () => editor.setVoice(3), { k: 'Strg+Alt+4', pal: 'edit', glyph: '<b style="font-family:inherit;font-size:12px">St.4</b>', on: () => editor.voice === 3 });
cmd('concert', 'Ansicht', 'Transponierende Instrumente: klingend / notiert umschalten', toggleConcert, { pal: 'edit', glyph: '♮', on: () => !isWritten(editor.sc) });
cmd('vMute', 'Wiedergabe', 'Aktuelle Stimme stumm an/aus', () => $('edVMute').click(), { k: 'Strg+Alt+M', pal: 'edit', glyph: '🔇', on: () => editor.isMuted(editor.staff, editor.voice) });
cmd('sMute', 'Wiedergabe', 'Aktuelles System stumm an/aus', () => { const on = editor.toggleMute(editor.staff, 0, true); toast(`${editor.staffLabel(editor.staff)} ${on ? 'stumm' : 'wieder hörbar'}`, 1200); }, { on: () => editor.isMuted(editor.staff, '*') });
// articulations
Object.entries(ARTS).forEach(([id, [, name]]) => cmd('art:' + id, 'Artikulation', name, () => editor.toggleArt(id), { k: ART_KEY[id], pal: 'art', glyph: `<b>${ART_GLYPH[id]}</b>`, on: (e) => e && e.art && e.art.includes(id) }));
// lines & dynamics
cmd('slur', 'Bögen & Dynamik', 'Bindebogen / Phrasierungsbogen', () => editor.toggleSlur(), { k: 'O', pal: 'lines', glyph: '<svg viewBox="0 0 24 24" class="nt"><path d="M3 15c3-8 15-8 18 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>', on: (e) => e && (e.slS || e.slE) });
cmd('cresc', 'Bögen & Dynamik', 'Crescendo-Gabel', () => editor.setHairpin('cresc'), { k: '<', pal: 'lines', glyph: '<b>&lt;</b>', on: (e) => e && e.hp === 'cresc' });
cmd('dim', 'Bögen & Dynamik', 'Decrescendo-Gabel', () => editor.setHairpin('dim'), { k: '>', pal: 'lines', glyph: '<b>&gt;</b>', on: (e) => e && e.hp === 'dim' });
DYNS.forEach((d) => cmd('dyn:' + d, 'Bögen & Dynamik', 'Dynamik ' + d, () => editor.setDyn(editor.selEv() && editor.selEv().dyn === d ? '' : d), { pal: 'lines', glyph: `<i>${d}</i>`, txt: true, on: (e) => e && e.dyn === d }));
// text
TEXTS.forEach((t) => cmd('txt:' + t, 'Text', 'Text: ' + t, () => editor.setText(editor.selEv() && editor.selEv().txt === t ? '' : t, /^(cresc|dim)/.test(t)), { pal: 'text', glyph: `<i>${t}</i>`, txt: true, on: (e) => e && e.txt === t }));
cmd('footnote', 'Text', 'Fußnote …', () => {
  const e = editor.selEv(); if (!e) { toast('Wähle zuerst eine Note.'); return; }
  const d = libDialog('Fußnote', '<label class="pg-f">Text zu dieser Stelle<textarea data-n rows="3" maxlength="600" placeholder="z. B. Im Erstdruck steht hier ein b."></textarea></label><p class="muted small">An der Note steht eine kleine Zahl, der Text unten auf derselben Seite. Feld leeren = Fußnote entfernen.</p>', () => { const t = d.querySelector('[data-n]').value.trim(); if (t !== (e.fn || '')) editor.setFootnote(t); });
  const t = d.querySelector('[data-n]'); t.value = e.fn || ''; setTimeout(() => t.focus(), 50);
}, { pal: 'text', glyph: '<b>¹</b>', on: (e) => e && !!e.fn });
cmd('txtFocus', 'Text', 'Eigenen Text / Ausdruck eingeben', () => editor.hooks.focusText(), { k: 'X' });
cmd('lyric', 'Text', 'Liedtext eingeben', () => editor.hooks.focusLyric(), { k: 'L' });
cmd('lyrShare', 'Text', 'Liedtext in Stimmen ohne Text übernehmen', () => {
  const s = editor.sc; editor.snapshot(); const P = s.parts.flatMap((p) => p.staves.map(() => (isKeys(p) ? 'Klavier' : p.name || ''))), n = shareWords(editor.staves, P);
  if (n) { editor.changed(); toast(n === 1 ? 'Eine Stimme hat den Text der Stimme darüber bekommen' : `${n} Stimmen haben den Text der Stimme darüber bekommen`, 2600); } else { editor.undoStack.pop(); toast('Keine Stimme ohne Text gefunden, die mit der Stimme darüber zusammen singt', 3000); }
});
cmd('chordsym', 'Text', 'Akkordsymbol eingeben', () => editor.hooks.focusChord(), { k: 'K' });
for (let v = 1; v <= 5; v++) cmd('verse' + v, 'Text', `Liedtext: ${v}. Strophe bearbeiten`, () => { editor.verse = v; syncEditorUI(); direct.lyrics(); });
// measures & structure
Object.entries(BARS).forEach(([id, name]) => cmd('bar:' + id, 'Takt & Struktur', 'Taktstrich: ' + name, () => editor.setMeas({ bar: id === 'single' ? null : id }), { pal: 'bars', glyph: `<b style="font-family:inherit;font-size:13px">${BAR_GLYPH[id]}</b>`, on: () => (measAttr().bar || 'single') === id }));
['1', '2', '3', '1,2'].forEach((v) => cmd('volta:' + v, 'Takt & Struktur', `Volta / ${v}. Klammer`, () => editor.setMeas({ volta: measAttr().volta === v ? null : v }), { pal: 'bars', glyph: `<b style="font-family:inherit;font-size:12px">⌐${v}.</b>`, on: () => measAttr().volta === v }));
Object.entries(NAVS).forEach(([id, name]) => cmd('nav:' + id, 'Takt & Struktur', 'Sprungzeichen: ' + name, () => editor.setMeas({ nav: measAttr().nav === id ? null : id }), { pal: 'jumps', glyph: id === 'segno' || id === 'coda' ? sign(id, 20) : `<i>${name.replace(' 𝄌𝄌', '')}</i>`, txt: true, on: () => measAttr().nav === id }));
cmd('barNo', 'Takt & Struktur', 'Taktzählung beginnt bei …', () => { const L = edLayout(editor.sc), v = prompt('Nummer des ersten vollen Taktes', String((editor.sc.no0 || 0) + 1)), n = parseInt(v, 10); if (!(n > 0)) return; editor.snapshot(); if (n > 1) editor.sc.no0 = n - 1; else delete editor.sc.no0; editor.changed(); void L; });
cmd('reh', 'Takt & Struktur', 'Studierzeichen (A, B, C …)', () => editor.setMeas({ reh: measAttr().reh ? null : nextReh() }), { pal: 'jumps', glyph: '<b style="font-family:inherit;font-size:12px;border:1.5px solid;padding:1px 4px">A</b>', on: () => !!measAttr().reh });
cmd('head', 'Takt & Struktur', 'Neuer Teil mit eigenem Titel …', () => { const { m } = measHere(); if (!m) { toast('Am Anfang steht der Titel des Stücks. Wähle einen späteren Takt.', 2800); return; } const v = prompt('Titel des Teils ab diesem Takt (leer = entfernen)', measAttr().head || ''); if (v == null) return; const t = v.trim().slice(0, 90); editor.setMeas({ head: t || null, ...(t && !measAttr().brk ? { brk: 'line' } : {}) }); editor.drawnKey = editor.drawnBase = ''; editor.render(); /* the lines are laid out anew */ }, { pal: 'layout', glyph: '<b style="font-size:12px">Nr.</b>', on: () => !!measAttr().head });
cmd('cadenza', 'Takt & Struktur', 'Kadenz: Takt ohne feste Länge …', () => cadenzaDlg(), { pal: 'layout', pro: 1, glyph: '<b style="font-family:inherit;font-size:12px">Kad.</b>', on: () => !!measAttr().cad });
cmd('tempi', 'Takt & Struktur', 'Tempowechsel im Stück …', () => tempoDialog(), { pal: 'jumps', glyph: '<b style="font-size:12px">♩=</b>' });
cmd('relTempo', 'Takt & Struktur', 'Tempobeziehung (♪ = ♩) …', () => relDlg(), { pal: 'jumps', pro: 1, glyph: '<b style="font-size:11px">♪=♩</b>', on: () => !!measAttr().rel });
cmd('brk', 'Takt & Struktur', 'Zeilenumbruch vor diesem Takt', () => { delete editor.sc.flow; editor.setMeas({ brk: measAttr().brk === 'line' ? null : 'line' }); }, { pal: 'layout', glyph: '<b style="font-family:inherit;font-size:13px">↵</b>', on: () => measAttr().brk === 'line' });
cmd('pbrk', 'Takt & Struktur', 'Seitenumbruch vor diesem Takt', () => { delete editor.sc.flow; editor.setMeas({ brk: measAttr().brk === 'page' ? null : 'page' }); }, { pal: 'layout', glyph: '<b style="font-family:inherit;font-size:13px">⤓</b>', on: () => measAttr().brk === 'page' });
cmd('mIns', 'Takt & Struktur', 'Leeren Takt davor einfügen', () => editor.insertMeasure(), { k: 'Einfg', pal: 'layout', glyph: '<b style="font-family:inherit;font-size:12px">+|</b>' });
cmd('mAdd', 'Takt & Struktur', 'Takt am Ende anhängen', () => editor.addMeasureRests(1), { k: 'M', pal: 'layout', glyph: '<b style="font-family:inherit;font-size:12px">|+</b>' });
cmd('mDel', 'Takt & Struktur', 'Takt(e) löschen (alle Systeme)', () => editor.deleteMeasures(), { k: 'Strg+Entf', pal: 'layout', glyph: '<b style="font-family:inherit;font-size:12px">−|</b>' });
cmd('mSel', 'Takt & Struktur', 'Ganzen Takt auswählen', () => editor.selectMeasure(), { pal: 'layout', glyph: '<b style="font-family:inherit;font-size:12px">[|]</b>' });
cmd('mPrev', 'Navigation', 'Vorheriger Takt', () => editor.jumpMeasure(-1), { k: 'Strg+←' });
cmd('mNext', 'Navigation', 'Nächster Takt', () => editor.jumpMeasure(1), { k: 'Strg+→' });
cmd('goto', 'Navigation', 'Gehe zu Takt …', () => { const n = prompt('Gehe zu Takt:', ''); if (n && +n >= 0) toast('Takt ' + editor.gotoMeasure(+n), 1000); }, { k: 'Strg+G' });
cmd('home', 'Navigation', 'Zum Anfang', () => editor.gotoMeasure(0), { k: 'Pos1' });
cmd('end', 'Navigation', 'Zum Ende', () => { editor.sel = editor.ev.length - 1; editor.anchor = null; editor.render(); syncEditorUI(); }, { k: 'Ende' });
cmd('nextStaff', 'Navigation', 'Nächstes System', () => editor.setStaff((editor.staff + 1) % editor.staves.length), { k: 'Tab' });
cmd('range', 'Bearbeiten', 'Bereich auswählen (Tippen erweitert)', () => $('edRange').click(), { pal: 'edit', glyph: '<b style="font-family:inherit;font-size:13px">[ ]</b>', on: () => !!editor.rangeMode });
cmd('multi', 'Bearbeiten', 'Mehrfachauswahl (Tippen wählt dazu, Ziehen = Lasso)', () => $('edMulti').click(), { k: 'Strg+Klick', pal: 'edit', glyph: '<b style="font-family:inherit;font-size:12px">⬚+</b>', on: () => !!editor.multiMode });
cmd('selTop', 'Bearbeiten', 'Oberste Note jedes Akkords auswählen', () => editor.filterSel('top'), { pal: 'edit', glyph: '<b style="font-family:inherit;font-size:13px">⤒</b>' });
cmd('selBottom', 'Bearbeiten', 'Unterste Note jedes Akkords auswählen', () => editor.filterSel('bottom'), { pal: 'edit', glyph: '<b style="font-family:inherit;font-size:13px">⤓</b>' });
cmd('selInner', 'Bearbeiten', 'Mittelstimmen der Akkorde auswählen', () => editor.filterSel('inner'), { pro: 1 });
cmd('selChordUp', 'Bearbeiten', 'Im Akkord: nächsthöhere Note auswählen', () => editor.chordNoteNav(1), { k: 'Alt+Shift+↑' });
cmd('selChordDown', 'Bearbeiten', 'Im Akkord: nächsttiefere Note auswählen', () => editor.chordNoteNav(-1), { k: 'Alt+Shift+↓' });
cmd('selSame', 'Bearbeiten', 'Alle Noten gleicher Tonhöhe auswählen', () => editor.selectSamePitch(), { pal: 'edit', glyph: '<b style="font-family:inherit;font-size:12px">=♪</b>' });
cmd('selSamePc', 'Bearbeiten', 'Alle Noten gleichen Namens (alle Oktaven) auswählen', () => editor.selectSamePitch(true), { pro: 1 });
cmd('selMeas', 'Bearbeiten', 'Takt in allen Systemen auswählen', () => editor.selectMeasureAll(), { pal: 'edit', glyph: '<b style="font-family:inherit;font-size:12px">|▦|</b>' });
cmd('durDouble', 'Bearbeiten', 'Notenwerte verdoppeln (Augmentation)', () => editor.scaleDur(1), { pal: 'edit', glyph: '<b style="font-family:inherit;font-size:12px">×2♩</b>' });
cmd('durHalf', 'Bearbeiten', 'Notenwerte halbieren (Diminution)', () => editor.scaleDur(-1), { pal: 'edit', glyph: '<b style="font-family:inherit;font-size:12px">÷2♩</b>' });
cmd('retro', 'Bearbeiten', 'Krebs (Reihenfolge umkehren)', () => editor.retrograde(), { pal: 'edit', glyph: '<b style="font-family:inherit;font-size:12px">Krebs</b>' });
cmd('invert', 'Bearbeiten', 'Umkehrung (an der ersten Note spiegeln)', () => editor.invertSel(), { pal: 'edit', glyph: '<b style="font-family:inherit;font-size:12px">Umk.</b>' });
cmd('moveLeft', 'Bearbeiten', 'Auswahl einen Platz nach links', () => editor.moveSelH(-1), { k: 'Alt+←' });
cmd('moveRight', 'Bearbeiten', 'Auswahl einen Platz nach rechts', () => editor.moveSelH(1), { k: 'Alt+→' });
cmd('hints', 'Bearbeiten', 'Intelligente Vorschläge ein/aus', () => { settings.edHints = settings.edHints === false; saveSettings(); $('sEdHints').checked = settings.edHints; renderHints(); toast(settings.edHints ? 'Vorschläge an' : 'Vorschläge aus', 1400); }, { on: () => settings.edHints !== false });
cmd('quick', 'Bearbeiten', 'Note schnell ändern (Popup)', () => { if (editor.selEv()) nqOpen(); else toast('Erst eine Note antippen', 1500); });
cmd('stepUp', 'Bearbeiten', 'Tonleiterschritt höher', () => editor.stepSel(1), { k: 'Alt+↑' });
cmd('stepDown', 'Bearbeiten', 'Tonleiterschritt tiefer', () => editor.stepSel(-1), { k: 'Alt+↓' });
cmd('selAll', 'Bearbeiten', 'Alles auswählen', () => editor.selectAll(), { k: 'Strg+A', pal: 'edit', glyph: '<b style="font-family:inherit;font-size:12px">Alle</b>' });
cmd('copy', 'Bearbeiten', 'Kopieren', () => editor.copy(), { k: 'Strg+C', pal: 'edit', glyph: '<svg class="i"><use href="#i-copy"/></svg>' });
cmd('cut', 'Bearbeiten', 'Ausschneiden', () => editor.cut(), { k: 'Strg+X', pal: 'edit', glyph: '<svg class="i"><use href="#i-cut"/></svg>' });
cmd('paste', 'Bearbeiten', 'Einfügen', () => editor.paste(), { k: 'Strg+V', pal: 'edit', glyph: '<svg class="i"><use href="#i-paste"/></svg>' });
cmd('dupl', 'Bearbeiten', 'Duplizieren', () => editor.duplicate(), { k: 'Strg+D', pal: 'edit', glyph: '<b style="font-family:inherit;font-size:13px">×2</b>' });
cmd('undo', 'Bearbeiten', 'Rückgängig', () => editor.undo(), { k: 'Strg+Z' });
cmd('redo', 'Bearbeiten', 'Wiederholen', () => editor.redo(), { k: 'Strg+Y' });
cmd('del', 'Bearbeiten', 'Löschen', () => editor.del(), { k: 'Entf' });
cmd('play', 'Wiedergabe', 'Abspielen / Stopp (mit Wiederholungen)', () => editor.playStop(), { k: 'Leertaste' });
cmd('playStart', 'Wiedergabe', 'Von Anfang abspielen', () => { if (editor.play) editor.stopPlay(); editor.startPlay(false); });
cmd('playChords', 'Wiedergabe', 'Akkordsymbole mitspielen an/aus', () => { editor.playChords = !editor.playChords; toast('Akkorde mitspielen: ' + (editor.playChords ? 'an' : 'aus'), 1200); });
cmd('rec', 'Eingabe', 'Erkennen: zum Metronom spielen oder singen', () => $('edRec').click());
cmd('recFree', 'Eingabe', 'Erkennen: frei am Klavier spielen, ohne Metronom', () => freePlay());
cmd('sing', 'Eingabe', 'Singen (Vor-Eingabe)', () => $('edMicStep').click());
cmd('scan', 'Eingabe', 'Noten erkennen (Foto, PDF)', openScan); cmd('camscan', 'Eingabe', 'Mit der Kamera scannen (nur PDF)', () => openCam());
cmd('a2n', 'Eingabe', 'Aufnahme / Audiodatei in Noten umwandeln', () => $('edA2N').click());
// piece
cmd('keyDlg', 'Stück', 'Tonart / Vorzeichen / Tonartwechsel …', () => openKeyDlg('key'), { pal: 'layout', glyph: '<b>♯♭</b>' });
cmd('timeDlg', 'Stück', 'Taktart / Taktwechsel / Auftakt …', () => openKeyDlg('time'), { pal: 'layout', glyph: '<b style="font-size:12px">¾</b>' });
cmd('trDlg', 'Stück', 'Transponieren (Intervall oder Zieltonart) …', () => openKeyDlg('tr'));
cmd('pianoIn', 'Eingabe', 'Klavier-Eingabe (PC-Tastatur als Klaviatur)', () => setEdPiano(), { k: 'F2' });
cmd('chordBar', 'Eingabe', 'Akkord-Eingabe (Stufen / Akkordnamen als Noten)', () => setChordBar(), { k: 'F3' });
for (let f = 1; f <= 5; f++) cmd('fing' + f, 'Text & Ausdruck', 'Fingersatz ' + f, () => editor.setFinger(f), { pal: 'art', glyph: `<b style="font-family:inherit;font-size:13px">${f}</b>`, on: (e) => e && e.fing === f });
for (const [k, what] of [['8va', 'eine Oktave höher klingend'], ['8vb', 'eine Oktave tiefer klingend'], ['15ma', 'zwei Oktaven höher klingend'], ['15mb', 'zwei Oktaven tiefer klingend']]) cmd('ott:' + k, 'Bögen & Dynamik', `Oktavklammer ${k} (${what})`, () => editor.setOttava(k), { pal: 'lines', glyph: `<b style="font-size:12px">${k}</b>`, on: (e) => e && e.ott === k });
cmd('barRep', 'Takt & Struktur', 'Faulenzer: Takt davor wiederholen', () => editor.toggleRep(), { k: '%', pal: 'layout', glyph: '<svg viewBox="0 0 24 24" class="nt"><path d="M5 19 16 5h3L8 19z" fill="currentColor"/><circle cx="7" cy="8" r="2" fill="currentColor"/><circle cx="17" cy="16" r="2" fill="currentColor"/></svg>', on: (e) => e && e.rp });
cmd('pedal', 'Bögen & Dynamik', 'Pedal (Ped. … *) über den Bereich', () => editor.setPedal(), { pal: 'lines', glyph: '<b style="font-size:12px">Ped.</b>', on: (e) => e && (e.ped || e.pedE) });
cmd('orch', 'Wiedergabe', 'Klang der Stimmen: Instrumente, Orchester, Lautstärke, Platz im Raum', () => orchEdit());
cmd('playOpts', 'Wiedergabe', 'Swing, Ausdruck und Lebendigkeit …', () => openProps(true, 'play'));
cmd('scoreTr', 'Stück', 'Transponieren in Üben: andere Tonart wählen …', () => $('scoreTransBtn').click());
cmd('scorePdf', 'Datei', 'Stück aus Üben als PDF speichern, Seiten einstellen …', scorePdf);
cmd('audio', 'Datei', 'Als Audio speichern: MP3, WAV, Übe-Dateien je Stimme', () => audioDialog(editor.sc, staffLabels()));
cmd('metroPlay', 'Wiedergabe', 'Metronom bei Wiedergabe an/aus', () => { editor.metro = !editor.metro; toast('Metronom bei Wiedergabe: ' + (editor.metro ? 'an' : 'aus'), 1200); });
cmd('solo', 'Wiedergabe', 'Nur aktuelles System abspielen (Solo) an/aus', () => { editor.solo = editor.solo == null ? editor.staff : null; toast(editor.solo == null ? 'Solo aus – alle Systeme' : 'Solo: nur System ' + (editor.solo + 1), 1400); });
cmd('props', 'Stück', 'Titel, Tonart, Taktart, Instrumente …', () => openProps(true));
cmd('lines', 'Stück', 'Stimmen auf Zeilen verteilen: zwei Stimmen einer Zeile trennen oder zusammenlegen', () => linesDialog(editor.staff));
cmd('stack', 'Stück', 'In Teile aufteilen: ein langes Stück wird ein Stapel aus mehreren Dateien …', () => splitEdit());
cmd('satb', 'Stück', 'Chorsatz (SATB) aus der Melodie erstellen', () => openArrange('satb'));
cmd('tonstudio', 'Stück', 'Audio bearbeiten: aufnehmen, schneiden, Spuren mischen …', () => showTab('audio'));
cmd('arrange', 'Stück', 'Arrangieren: für Chor, Klavier oder Ensemble setzen …', () => showTab('arrange'));
cmd('drums', 'Eingabe', 'Schlagzeug-Raster', () => { const gi = editor.staves.findIndex((s) => s.clef === 'perc'); if (gi < 0) { editor.snapshot(); editor.sc.parts.push({ name: 'Schlagzeug', staves: [{ clef: 'perc', ev: [] }] }); drumOff = false; editor.setStaff(editor.staves.length - 1, 0); editor.changed(); } else { drumOff = editor.isPerc() ? !drumOff : false; if (!editor.isPerc()) editor.setStaff(gi, 0); } syncEditorUI(); }, { on: () => editor.isPerc() && !drumOff });
cmd('analysis', 'Stück', 'Harmonische Analyse: Stufen, Funktionen, Kadenzen', () => { openAssist(true); assistTab('ana'); anaGo(); });
cmd('reduction', 'Stück', 'Klavierauszug aus den Stimmen erstellen', () => { openAssist(true); assistTab('reduce'); });
cmd('choircheck', 'Stück', 'Stimmumfang und Atemstellen prüfen', () => { openAssist(true); assistTab('choir'); choirGo(); });
cmd('handNote', 'Stück', 'Handschrift im Blatt …', () => handOpen());
cmd('lateKeep', 'Stück', 'Lesefehler fürs Training ablegen …', () => lernLater(editor.sc, true));
cmd('scanCmp', 'Stück', 'Mit dem gescannten Original vergleichen', () => scanFromEdit());
cmd('plaus', 'Stück', 'Plausibilität prüfen (Takte, Töne, Harmonien)', () => plausOpen());
cmd('rhythm', 'Noten', 'Rhythmus ändern: gleiche Töne, andere Notenwerte', () => SEL_OPS.rhythm());
cmd('stem', 'Noten', 'Hälse umdrehen', () => turnStems()); cmd('stemAuto', 'Noten', 'Hälse wieder automatisch', () => turnStems(''));
cmd('pasteR', 'Bearbeiten', 'Einfügen: nur den Rhythmus', () => pasteAsOnly('rhythm')); cmd('pasteP', 'Bearbeiten', 'Einfügen: nur die Töne', () => pasteAsOnly('pitch')); cmd('pasteL', 'Bearbeiten', 'Einfügen: nur den Liedtext', () => pasteAsOnly('lyr')); cmd('pasteS', 'Bearbeiten', 'Einfügen: nur die Zeichen', () => pasteAsOnly('sign'));
cmd('selLine', 'Bearbeiten', 'Ganze Zeile auswählen', () => selRow(0)); cmd('selEnd', 'Bearbeiten', 'Bis zum Ende auswählen', () => selRow(Math.max(0, editor.sel)));
cmd('assist', 'Stück', 'Assistent (Akkorde, Rhythmus, Begleitung, Prüfen …)', () => $('edAssistBtn').click());
for (let s = -6; s <= 6; s++) if (s) cmd('tr' + s, 'Stück', `Ganzes Stück transponieren ${s > 0 ? '+' : ''}${s} Halbtöne`, () => { editor.snapshot(); transposeScore(editor.sc, s); editor.changed(); toast(`Transponiert um ${s > 0 ? '+' : ''}${s}`, 1500); });
cmd('side', 'Ansicht', 'Bedienung oben oder neben den Noten', () => $('dtSide').click());
cmd('save', 'Datei', 'In Dateien speichern', () => $('edSave').click(), { k: 'Strg+S' });
cmd('versions', 'Datei', 'Versionen: frühere Stände ansehen, vergleichen, zurückholen', () => openVersions());
cmd('versionSave', 'Datei', 'Jetzigen Stand als Version sichern', () => nameVersion());
cmd('practice', 'Datei', 'Im Noten-Bereich üben', () => edPractise());
FORMATS.forEach((f) => cmd('exp:' + f.id, 'Datei', `Exportieren: ${f.name} – ${f.desc}`, () => { openProps(true, f.id === 'pdf' || f.id === 'print' ? 'pdf' : 'fmt'); const b = document.querySelector(`[data-exp="${f.id}"]`); if (b) b.click(); }));
cmd('fromScore', 'Datei', 'Stück aus „Üben“ im Notensatz bearbeiten', () => edFromUeben());
cmd('open', 'Datei', 'Datei öffnen (MuseScore, MusicXML, capella, Projekt)', () => $('edOpen').click(), { k: 'Strg+O' });
// tabs
cmd('tabNew', 'Tabs', 'Neues Stück in neuem Tab', () => openNewDlg(), { k: 'Alt+N' });
cmd('tabClose', 'Tabs', 'Tab schließen', () => closeDoc(), { k: 'Alt+W' });
cmd('tabReopen', 'Tabs', 'Geschlossenen Tab wiederherstellen', () => reopenDoc(), { k: 'Alt+Shift+T' });
cmd('tabDup', 'Tabs', 'Tab duplizieren', () => dupDoc());
cmd('tabRename', 'Tabs', 'Tab / Stück umbenennen', () => renameDoc());
cmd('tabNext', 'Tabs', 'Nächster Tab', () => cycleDoc(1), { k: 'Alt+Bild↓' });
cmd('tabPrev', 'Tabs', 'Vorheriger Tab', () => cycleDoc(-1), { k: 'Alt+Bild↑' });
// view
cmd('viewPage', 'Ansicht', 'Seitenansicht', () => setView({ mode: 'page' }));
cmd('viewLine', 'Ansicht', 'Endlos-Ansicht (eine Zeile)', () => setView({ mode: 'line' }));
[0, 2, 3, 4, 5, 6, 8].forEach((n) => cmd('mpl' + n, 'Ansicht', n ? `${n} Takte pro Zeile` : 'Takte pro Zeile automatisch', () => setView({ mpl: n })));
cmd('zoomIn', 'Ansicht', 'Größer', () => editor.setZoom(1.15), { k: '=' });
cmd('zoomOut', 'Ansicht', 'Kleiner', () => editor.setZoom(1 / 1.15));
// names and colours in the note heads, in both views
let headsMod = null;
function drawHeads(osmd) {
  const o = { names: !!settings.headNames, colors: !!settings.headColors }; if (!o.names && !o.colors) return;
  if (headsMod) headsMod.heads(osmd, o, (m) => noteName(m, settings.naming, false)); else import('./extra.js').then((M) => { headsMod = M; drawHeads(osmd); });
}
score.onDrawn = (o) => { drawHeads(o); mit.repaint(); scoreLow(o); if (o && o.Sheet) jumpsOn(score, score.page); };
// below the last line in Üben: footnotes, notice, sign (js/fusszeile.js)
let lowOf = null;
function scoreLow(o) {
  if (!o || !o.Sheet || !curXml) return; if (!lowOf || lowOf.xml !== curXml) lowOf = { xml: curXml, ...lowRead(curXml) };
  const l = ((currentPiece && currentPiece.settings) || {}).layout; lowBlock($('osmd'), { ...lowOf.sc, omr: lowOf.sc.omr || !!(currentPiece && currentPiece.scan), ...(l ? { layout: l } : {}) }, lowOf.notes);
}
const syncHeads = () => { $('vmNames').checked = !!settings.headNames; $('vmColors').checked = !!settings.headColors; };
const extra = setupExtra({ fresh: (sc) => { newDoc(sc); toast('Neues Stück mit gleicher Besetzung.', 1800); }, editor, dialog: libDialog, toast, esc, cmd, settings, download, save: saveSettings, redraw: () => { syncHeads(); editor.drawnKey = ''; if (editor.sc) editor.render(); if (score.steps.length) score.rerender(true); } });
$('vmNames').onchange = () => extra.headSet({ headNames: $('vmNames').checked }); $('vmColors').onchange = () => extra.headSet({ headColors: $('vmColors').checked }); syncHeads();
cmd('palettes', 'Ansicht', 'Werkzeuge: Noten / zuletzt benutzter Reiter', () => setPal(), { k: 'P' });
function cycleDoc(d) { const i = docs.order.indexOf(docs.active); activateDoc(docs.order[(i + d + docs.order.length) % docs.order.length]); }
try { Object.assign(editor.view, JSON.parse(localStorage.getItem('cantoro-ed-view') || '{}')); } catch (e) { /* ignore */ }
function setView(p) { Object.assign(editor.view, p); localStorage.setItem('cantoro-ed-view', JSON.stringify(editor.view)); editor.render(); syncPal(); if (edTabs) edTabs.sync(); }

// tools of the editor in six tabs: only what belongs together is on the screen at a time.
// [caption, which commands, how many are always there (the others where the window is wide, else behind „…“)]
const by = (g, rx = /./) => (c) => c.pal === g && rx.test(c.id);
const ED_TOOLS = { piece: [], // „Stück“ and „Ansicht“: js/edreiter.js
  notes: [['Punkt & Gruppe', by('notes', /^(dot2|tup)/)], ['Balken', by('notes', /^beam/)], ['Vorschlag', by('notes', /^grace/)], ['Besonderes', by('notes', /^(slashes|trem|cue|xstaff|ossia|caution|gliss|gl)/)], ['Ton dazu (Intervall)', by('notes', /^(int|iv)/)]],
  lines: [['Dynamik', by('lines', /^dyn:/)], ['Gabeln & Bögen', by('lines', /^(?!dyn:)/)], ['Artikulation & Verzierung', by('art')]],
  text: [['Ausdruck', by('text'), 10]],
  bars: [['Taktstrich', by('bars', /^bar:/)], ['Klammern', by('bars', /^volta:/)], ['Sprünge', by('jumps'), 8], ['Takte', (c) => c.pal === 'layout' && !/Dlg$/.test(c.id), 6]],
  view: [],
};
// short words beside signs that do not explain themselves
const ED_WORD = { range: 'Bereich', multi: 'Mehrere', selTop: 'Oberste', selBottom: 'Unterste', selSame: 'Gleicher Ton', selMeas: 'Takt', selAll: 'Alles', copy: 'Kopieren', cut: 'Ausschneiden', paste: 'Einfügen', dupl: 'Doppeln', durDouble: 'Doppelt so lang', durHalf: 'Halb so lang', retro: 'Rückwärts', invert: 'Spiegeln', brk: 'Zeile', pbrk: 'Seite', mIns: 'Takt davor', mAdd: 'Takt ans Ende', mDel: 'Takt löschen', mSel: 'Takt wählen' };
let edMoreNotes = false, edTabs = null;
// touch screens have no tooltips: holding a button shows its name, without using it
{
  let t = 0, held = null;
  const stop = () => clearTimeout(t);
  const bar = document.querySelector('#tab-edit .ed-bar');
  bar.addEventListener('pointerdown', (e) => {
    held = null; stop();
    const b = e.pointerType !== 'mouse' && e.target.closest('button[title]'); if (!b) return;
    t = setTimeout(() => { held = b; toast(b.title, 2600); }, 480);
  });
  ['pointerup', 'pointercancel', 'pointermove'].forEach((n) => bar.addEventListener(n, (e) => { if (n !== 'pointermove' || Math.hypot(e.movementX, e.movementY) > 6) stop(); }));
  bar.addEventListener('click', (e) => { if (held && held.contains(e.target)) { e.preventDefault(); e.stopPropagation(); } held = null; }, true);
  bar.addEventListener('contextmenu', (e) => { if (!e.target.closest('input')) e.preventDefault(); });
}
const edTab = () => (ED_TOOLS[settings.edTab] ? settings.edTab : 'notes');
function renderPal() {
  const known = new Set();
  const btn = (c) => { known.add(c.id); const w = ED_WORD[c.id]; return `<button class="pbtn${c.txt || w ? ' txt' : ''}" data-cmd="${c.id}" title="${esc(c.label)}${c.k ? ' (' + c.k + ')' : ''}">${w ? `<span class="w">${w}</span>` : c.glyph}</button>`; };
  $('edPal').innerHTML = Object.entries(ED_TOOLS).map(([t, secs]) => {
    let h = secs.map(([name, f, menu], k) => { const its = CMDS.filter(f); if (menu) return `<div class="pal-sec" data-l="${esc(name)}">${its.map((c, i) => (i < menu ? btn(c) : btn(c).replace('class="pbtn', 'class="pbtn xl'))).join('')}${its.length > menu ? `<button class="pbtn less" data-palmenu="${t}:${k}" aria-haspopup="menu" title="${esc(name)}: alle"><b>…</b></button>` : ''}</div>`; return its.length ? `<div class="pal-sec" data-l="${esc(name)}">${its.map(btn).join('')}</div>` : ''; }).join('');
    const rest = t === 'notes' ? CMDS.filter((c) => c.pal === 'notes' && !known.has(c.id) && !['dot', 'tup', 'enh'].includes(c.id)) : [];
    if (rest.length) h += `<div class="pal-sec" data-l="Weitere">${rest.map(btn).join('')}</div>`;
    if (t === 'text') h += '<div class="pal-sec pad" data-l="Eigener Text"><input id="palText" type="text" placeholder="z. B. dolce (X)"><button class="btn small" id="palTextOk">Setzen</button></div>';
    return `<div class="pal-card" data-pg="${t}">${h}</div>`;
  }).join('');
  $('palClef').innerHTML = Object.entries(CLEFS).map(([k, n]) => `<button class="pbtn" data-clef="${k}" title="${n}" aria-label="${n}">${sign(k, 27)}</button>`).join('');
  $('palTempoTxt').innerHTML = `<option value="">Bezeichnung</option>${TEMPI.map(([n, b]) => `<option value="${n}|${b}">${n} (${b})</option>`).join('')}<option value="a tempo|0">a tempo</option>`;
}
function setEdTab(t = edTab(), more = false) {
  if (t === 'edit') t = 'notes';
  if (!$('edPal').innerHTML) renderPal();
  const was = edTab();
  settings.edTab = t; if (t !== 'notes') settings.edTabLast = t;
  if (t !== was) saveSettings();
  edMoreNotes = t === 'notes' && (more || $('app').classList.contains('band')); // the ribbon has room for all of them
  const T = $('edTools'); T.dataset.et = t; T.scrollLeft = 0;
  $('edTabs').querySelectorAll('[data-et]').forEach((b) => { const on = b.dataset.et === t; b.classList.toggle('cur', on); b.setAttribute('aria-selected', on); });
  T.querySelector('.ed-row.pal').classList.toggle('hidden', t !== 'notes');
  T.querySelectorAll('.ed-row.et').forEach((x) => x.classList.toggle('hidden', x.dataset.for !== t));
  $('edPal').classList.toggle('hidden', t === 'notes' ? !edMoreNotes : !ED_TOOLS[t].length); if (edTabs) edTabs.sync();
  $('edPal').querySelectorAll('.pal-card').forEach((x) => { x.classList.toggle('cur', x.dataset.pg === t); x.scrollLeft = 0; });
  $('edPalBtn').classList.toggle('on', edMoreNotes);
  syncPal();
}
$('edStaffSel').onchange = (e) => { editor.setStaff(+e.target.value); e.target.blur(); }; $('edStaffMute').onclick = () => { const on = editor.toggleMute(editor.staff, 0, true); toast(`${editor.staffLabel(editor.staff)} ${on ? 'stumm' : 'wieder hörbar'}`, 1200); };
$('edTabs').addEventListener('click', (e) => { const b = e.target.closest('[data-et]'); if (b) setEdTab(b.dataset.et); });
// where the tools are a strip to push along, one tap shows all of them in rows with their names
function edAll(on) { settings.edAll = !!on; saveSettings(); edRaster(); }
function edRaster() { const T = $('edTools'), side = $('app').classList.contains('side'), on = !!settings.edAll; T.classList.toggle('alle', on && !side && edAllMq.matches); $('edAll').setAttribute('aria-expanded', on); $('edAll').title = on ? 'Werkzeuge in einer Zeile' : 'Alle Werkzeuge dieses Reiters zeigen'; }
$('edAll').onclick = () => edAll(!settings.edAll); edRaster();
// narrow windows: the mouse wheel moves the row of tools sideways
$('edTools').addEventListener('wheel', (e) => { const T = $('edTools'); if (T.scrollWidth > T.clientWidth + 2 && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { T.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
$('edTabs').addEventListener('keydown', (e) => {
  if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
  e.preventDefault(); e.stopPropagation();
  const k = Object.keys(ED_TOOLS), t = k[(k.indexOf(edTab()) + (e.key === 'ArrowRight' ? 1 : -1) + k.length) % k.length]; setEdTab(t); $('edTabs').querySelector(`[data-et="${t}"]`).focus();
});
// phones: system and voice are behind one button, the sheet keeps the room
const showVoices = (on) => { $('tab-edit').classList.toggle('show-voices', on); $('edVoiceBtn').classList.toggle('on', on); };
$('edVoiceBtn').onclick = () => { settings.edVoices = !settings.edVoices; saveSettings(); showVoices(settings.edVoices); };
showVoices(!!settings.edVoices);
function syncPal() {
  if (edTabs) edTabs.sync();
  if ($('edPal').classList.contains('hidden')) return;
  const e = editor.selEv();
  $('edPal').querySelectorAll('[data-cmd]').forEach((b) => { const c = CMDS.find((x) => x.id === b.dataset.cmd); b.classList.toggle('on', !!(c && c.on && c.on(e))); });
  $('edPal').querySelectorAll('[data-view]').forEach((b) => b.classList.toggle('primary', editor.view.mode === b.dataset.view));
  if ($('palMpl')) $('palMpl').value = editor.view.mpl || 0;
  const { L, m } = measHere();
  const fe = document.activeElement;
  { const c = editor.clefAt(editor.staff, Math.max(0, editor.sel)); $('palClef').querySelectorAll('[data-clef]').forEach((b) => b.classList.toggle('on', b.dataset.clef === c)); }
  if (fe !== $('palTempo')) { let t = editor.sc.tempo; for (let k = 0; k <= m; k++) { const a = (editor.sc.meas || {})[k]; if (a && a.tempo) t = a.tempo; } $('palTempo').value = t; }
}
// P: between the notes and the tab used last
function setPal(on) {
  const t = edTab();
  if (on == null) on = t === 'notes';
  setEdTab(on ? (t !== 'notes' ? t : settings.edTabLast || 'lines') : 'notes');
}
$('edPalBtn').onclick = () => setEdTab('notes', !edMoreNotes);
$('edPal').addEventListener('click', (e) => {
  const b = e.target.closest('[data-cmd]');
  if (b) { edAction(b.dataset.cmd); return; }
  const pm = e.target.closest('[data-palmenu]');
  if (pm) {
    const [t, k] = pm.dataset.palmenu.split(':'), ev = editor.selEv();
    popMenu(pm, CMDS.filter(ED_TOOLS[t][k][1]).map((c) => [t === 'text' ? 'text' : 'music', c.label.replace(/^(Text|Sprungzeichen): /, ''), c.k || '', () => edAction(c.id), !!(c.on && c.on(ev))]));
    return;
  }
  if (e.target.id === 'palTextOk') applyPalText();
});
function applyPalText() { const t = $('palText').value.trim(); if (!editor.setText(t)) toast('Zuerst eine Note auswählen.'); $('palText').value = ''; $('palText').blur(); }
$('edPal').addEventListener('keydown', (e) => { if (e.target.id === 'palText') { if (e.key === 'Enter') { e.preventDefault(); applyPalText(); } if (e.key === 'Escape') e.target.blur(); } });
$('palTempi').onclick = () => tempoDialog(); $('palClef').onclick = (e) => { const b = e.target.closest('[data-clef]'); if (b) editor.setClef(b.dataset.clef); };
$('palTempo').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
$('edTools').addEventListener('change', (e) => {
  const id = e.target.id;
  if (id === 'palMpl') setView({ mpl: +e.target.value });
  if (id === 'palTempo') setTempoHere(Math.max(20, Math.min(300, +e.target.value || 90)));
  if (id === 'palTempoTxt' && e.target.value) {
    const [n, b] = e.target.value.split('|');
    setTempoHere(+b || editor.sc.tempo, n);
    e.target.value = '';
  }
});
// voices & verses
$('edV1').onclick = () => editor.setVoice(0);
$('edV2').onclick = () => editor.setVoice(1);
$('edV3').onclick = () => editor.setVoice(2);
$('edV4').onclick = () => editor.setVoice(3);
$('edVMute').onclick = () => { const on = editor.toggleMute(); toast(`Stimme ${editor.voice + 1} von ${editor.staffLabel(editor.staff)} ${on ? 'stumm' : 'wieder hörbar'}`, 1300); };
$('edVerse').onclick = (e) => { const b = e.target.closest('[data-v]'); if (!b) return; editor.verse = +b.dataset.v; syncEditorUI(); direct.lyrics(); };
$('edSlur').onclick = () => editor.toggleSlur();
$('edGrace').onclick = () => editor.addGrace(true);

// ================= command search =================
// one search for everything: areas, pieces, settings and – in the editor – all its functions
document.body.append($('cmdPal'), $('popMenu')); // the menu lies above every dialog
let cmdSel = 0, cmdHits = [], cmdAll = [];
const SEARCH_AREAS = [['play', 'Klavier', 'Tasten spielen'], ['sing', 'Noten', 'Singen anzeigen aufführen Blatt Notenständer Probe Auftritt'], ['score', 'Üben', 'Partitur ansehen anhören mitsingen'], ['edit', 'Editor: Notensatz', 'Noten bearbeiten schreiben ändern'], ['audio', 'Editor: Audio', 'Aufnahme schneiden Tonspur mischen Effekte Hall Rauschen MP3 WAV Mehrspur'], ['scan', 'Editor: Noten erkennen', 'Noten scannen Kamera Foto PDF Notenerkennung OMR'], ['voice', 'Gesangscoach Toro', 'Gesang Einsingen Atem Stimme singen Stimme Tonhöhe einsingen'], ['trainer', 'Training', 'Üben Gehörbildung Noten lesen Übungsplan'], ['tune', 'Stimmgerät', 'stimmen Kammerton'], ['tools', 'Metronom & Aufnahmen', 'Takt Tempo Aufnahme'], ['arrange', 'Editor: Arrangieren', 'Chorsatz SATB Klaviersatz Streichquartett Bläser Leadsheet Begleitung Arrangement'], ['guitar', 'Gitarre', 'Griffe Akkorde Griffbrett'], ['drums', 'Schlagzeug', 'Trommel Drums Rhythmus Beat Drumset Percussion Beatbox'], ['pads', 'Pad-Pult', 'Pads Drumpad Launchpad Sampler DJ Konsole Loop Beat Klänge abfeuern MPC'], ['settings', 'Einstellungen', '']];
function searchItems(recs) {
  const go = (id, g, label, run, more = '') => ({ id, g, label, run, more });
  const files = () => { navTo('score'); $('library').classList.remove('hidden'); renderLibrary(); };
  const it = SEARCH_AREAS.map(([t, l, m]) => go('go-' + t, 'Bereich', l, () => navTo(t), m));
  it.push(go('x-files', 'Noten', 'Dateien und Bibliothek', files, 'Ordner PDF'), go('x-open', 'Noten', 'Datei öffnen …', () => { files(); $('fileInput').click(); }, 'MuseScore capella MusicXML MIDI PDF Foto'), go('x-cam', 'Noten', 'Mit der Kamera scannen (PDF)', () => openCam(), 'Scanner abfotografieren einscannen Papier'), go('x-scan', 'Noten', 'Noten erkennen (Foto, PDF)', () => { omr.title = ''; omrOpen(true); }, 'Kamera Erkennung Bild'), go('x-new', 'Noten', 'Neues Stück schreiben', () => openNewDlg(), 'Notensatz'));
  for (const b of document.querySelectorAll('#menu [data-act]:not(.hidden)')) if (b.dataset.act !== 'find') it.push(go('m-' + b.dataset.act, 'Aktion', b.textContent.trim(), () => b.click()));
  it.push(go('x-folder', 'Daten', 'Ganzen Ordner einlesen …', () => einlesen.pickFolder(), 'importieren Unterordner viele Dateien'), go('x-twice', 'Daten', 'Doppelte Stücke suchen …', () => einlesen.doubles(), 'Dubletten Duplikate'), go('x-later', 'Daten', 'Platzhalter anlegen …', () => einlesen.placeholders(), 'fehlende Noten'), go('x-names', 'Daten', 'Anzeige der Namen in den Dateien …', () => nameDialog(), 'Titelformat Liste'), go('x-pair', 'Noten', 'Geräte verbinden (führen, folgen, wie ein Buch) …', () => paar.panel(), 'Tablets koppeln zusammen blättern'));
  it.push(go('x-backup', 'Daten', 'Sicherung speichern (ZIP)', () => $('backupBtn').click(), 'Backup'), go('x-restore', 'Daten', 'Sicherung laden …', () => $('restoreInput').click(), 'Backup wiederherstellen'), go('x-ms', 'Daten', 'MobileSheets-Sicherung übernehmen …', msPick, 'msb msf Import Umzug'));
  recs.sort((a, b) => b.opened - a.opened).forEach((r) => it.push(go('p-' + r.id, 'Stück', r.name, () => { navTo('score'); openStored(r.id); }, colNames(r))));
  DEMOS.forEach((d) => it.push(go('d-' + d.id, 'Übungsstück', d.title, () => { navTo('score'); openScore(simpleToMusicXML(d), { id: d.id, kind: 'demo', name: d.title }); }, d.composer)));
  it.push(...hbItems());
  setRows().forEach((r, i) => it.push(go('s-' + i, 'Einstellung', r.label, () => { navTo('settings'); showSetting(r.el); }, r.group + ' ' + r.text)));
  return it;
}
const hbItems = () => (hb ? hb.entries().map((x) => ({ id: `hb-${x.c}-${x.i}`, g: 'Handbuch', label: x.name, more: x.sub, run: () => openManual(x.c, x.i) })) : []);
const setRows = () => [...document.querySelectorAll('#tab-settings .srow')].map((el) => {
  const c = el.cloneNode(true); c.querySelectorAll('select, input, button, .rng, small').forEach((x) => x.remove());
  const g = el.closest('.sgroup');
  return { el, label: c.textContent.replace(/\s+/g, ' ').trim(), text: el.textContent.replace(/\s+/g, ' '), group: g && g.querySelector('h3') ? g.querySelector('h3').textContent.trim() : '' };
}).filter((r) => r.label && getComputedStyle(r.el).display !== 'none' && !r.el.classList.contains('hidden'));
function showSetting(el) {
  $('setFind').value = ''; filterSettings();
  setTimeout(() => { el.scrollIntoView({ block: 'center' }); el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }, 60);
}
function filterSettings() {
  const w = norm($('setFind').value.trim()).split(/\s+/).filter(Boolean);
  document.querySelectorAll('#tab-settings .sgroup').forEach((g) => {
    const head = norm((g.querySelector('h3') || {}).textContent || ''), rows = [...g.querySelectorAll('.srow')], all = w.length > 0 && w.every((x) => head.includes(x));
    let n = 0;
    rows.forEach((r) => { const on = !w.length || all || w.every((x) => norm(r.textContent).includes(x)); r.classList.toggle('set-off', !on); if (on) n++; });
    g.classList.toggle('set-off', w.length > 0 && !n && !all);
  });
  $('tab-settings').classList.toggle('set-filter', w.length > 0);
}
$('setFind').addEventListener('input', filterSettings);
const norm = (s) => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
function openCmd() {
  $('cmdPal').classList.remove('hidden');
  $('cmdIn').value = ''; cmdSel = 0;
  const own = activeTab === 'edit' ? CMDS : [];
  cmdAll = [...own, ...searchItems([])];
  renderCmd();
  if (!hb) loadHb().then(() => { if (!$('cmdPal').classList.contains('hidden')) { cmdAll.push(...hbItems()); renderCmd(); } }, () => {});
  store.list().then((recs) => { cmdAll = [...own, ...searchItems(recs)]; renderCmd(); }).catch(() => {});
  setTimeout(() => $('cmdIn').focus(), 20);
}
const closeCmd = () => $('cmdPal').classList.add('hidden');
function renderCmd() {
  const q = norm($('cmdIn').value.trim());
  const words = q.split(/\s+/).filter(Boolean);
  const recent = JSON.parse(localStorage.getItem('cantoro-cmd-recent') || '[]');
  cmdHits = cmdAll.filter((c) => { const h = norm(c.g + ' ' + c.label + ' ' + (c.k || '') + ' ' + (c.more || '')); return words.every((w) => h.includes(w)); });
  // hits in the name first, at the beginning of a word before that
  if (words.length) { const rank = (c) => { const l = ' ' + norm(c.label); return words.every((w) => l.includes(' ' + w)) ? 0 : words.every((w) => l.includes(w)) ? 1 : 2; }; cmdHits = cmdHits.map((c, i) => [rank(c), i, c]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((q) => q[2]); }
  if (!words.length) cmdHits.sort((a, b) => (recent.includes(b.id) ? 1 : 0) - (recent.includes(a.id) ? 1 : 0) || recent.indexOf(a.id) - recent.indexOf(b.id));
  cmdHits = cmdHits.slice(0, 60);
  const raw = $('cmdIn').value.trim(); if (raw.length > 2) cmdHits.push({ id: 'x-imslp', g: 'IMSLP', label: `„${raw}“ bei IMSLP suchen`, run: () => { navTo('score'); $('library').classList.remove('hidden'); renderLibrary(); libSection('imslp'); imSearch(raw); } });
  cmdSel = Math.min(cmdSel, Math.max(0, cmdHits.length - 1));
  $('cmdList').innerHTML = cmdHits.length ? cmdHits.map((c, i) => `<div class="cmd${i === cmdSel ? ' on' : ''}" data-i="${i}"><span class="cg">${esc(c.g)}</span><span class="cl">${esc(c.label)}</span>${c.k ? `<kbd>${esc(c.k)}</kbd>` : ''}</div>`).join('') : '<div class="muted" style="padding:14px">Nichts gefunden.</div>';
  const on = $('cmdList').querySelector('.cmd.on'); if (on) on.scrollIntoView({ block: 'nearest' });
}
function runCmd(i) {
  const c = cmdHits[i]; if (!c) return;
  closeCmd();
  const recent = JSON.parse(localStorage.getItem('cantoro-cmd-recent') || '[]').filter((x) => x !== c.id);
  recent.unshift(c.id); localStorage.setItem('cantoro-cmd-recent', JSON.stringify(recent.slice(0, 8)));
  c.run();
}
$('cmdIn').addEventListener('input', () => { cmdSel = 0; renderCmd(); });
$('cmdIn').addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown') { e.preventDefault(); cmdSel = Math.min(cmdHits.length - 1, cmdSel + 1); renderCmd(); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); cmdSel = Math.max(0, cmdSel - 1); renderCmd(); }
  else if (e.key === 'Enter') { e.preventDefault(); runCmd(cmdSel); }
  else if (e.key === 'Escape') { e.preventDefault(); closeCmd(); }
});
$('cmdList').addEventListener('click', (e) => { const r = e.target.closest('[data-i]'); if (r) runCmd(+r.dataset.i); });
$('cmdPal').addEventListener('click', (e) => { if (e.target === $('cmdPal')) closeCmd(); });
$('findBtn').onclick = () => openCmd();
document.addEventListener('keydown', (e) => {
  if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.code !== 'KeyK' || activeTab === 'edit') return;
  e.preventDefault(); e.stopPropagation();
  if ($('cmdPal').classList.contains('hidden')) openCmd(); else closeCmd();
}, true);

// editor-wide shortcuts (also while dialogs are closed); returns true if handled
function edGlobalKey(e) {
  const c = e.code, mod = e.ctrlKey || e.metaKey;
  if (mod && !e.altKey && (c === 'KeyK' || (e.shiftKey && c === 'KeyP'))) { openCmd(); return true; }
  if (!$('edProps').classList.contains('hidden') || !$('edNewDlg').classList.contains('hidden')) return false;
  if (mod && !e.altKey && c === 'KeyG') { edAction('goto'); return true; }
  if (mod && e.shiftKey && !e.altKey && c === 'KeyX') { edAction('xstaff'); return true; }
  if (mod && !e.altKey && c === 'KeyS') { $('edSave').click(); return true; }
  if (mod && !e.altKey && c === 'KeyO') { $('edOpen').click(); return true; }
  if (e.altKey && !mod) {
    if (c === 'KeyN') { openNewDlg(); return true; }
    if (c === 'KeyW') { closeDoc(); return true; }
    if (c === 'KeyT' && e.shiftKey) { reopenDoc(); return true; }
    if (c === 'PageDown') { cycleDoc(1); return true; }
    if (c === 'PageUp') { cycleDoc(-1); return true; }
  }
  if (!mod && !e.altKey && c === 'KeyP' && !editor.rec && !edPianoOn) { setPal(); return true; }
  if (!mod && !e.altKey && c === 'F2') { setEdPiano(); return true; }
  if (!mod && !e.altKey && c === 'F3') { setChordBar(); return true; }
  return false;
}

// ================= operating view: one for all, every function is always there =================
// the tabs „Stück“ and „Ansicht“
const hasBreaks = () => Object.values(editor.sc.meas || {}).some((a) => a && a.brk);
edTabs = setupTabs({ $, esc, editor, menu: popMenu,
  sheet: () => [['file', 'Seiten', '', () => setView({ mode: 'page' }), editor.view.mode === 'page'], ['music', 'Endlos in einer Zeile', '', () => setView({ mode: 'line' }), editor.view.mode === 'line']],
  tabs: {
    piece: [
      ['Datei', [['plus', 'Neu', 'Neues Stück … (Alt+N)', () => openNewDlg()], ['folder', 'Öffnen', 'Datei öffnen …', () => $('edOpen').click()], ['book', 'Speichern', 'In Dateien speichern (Strg+S)', () => $('edSave').click()], ['clock', 'Versionen', 'Frühere Stände ansehen und zurückholen', () => openVersions()], ['download', 'Exportieren', 'Exportieren und drucken: PDF, Papier, andere Formate, Audio, Einzelstimmen', () => openProps(true, 'pdf')]]],
      ['Aufbau', [['text', 'Titel & Takt', 'Titel, Komponist, Tonart, Taktart …', () => openProps(true, 'piece')], ['layers', 'Instrumente', 'Instrumente und Systeme …', () => openProps(true, 'parts')], ['split', 'Stimmen teilen', 'Stimmen auf Zeilen verteilen …', () => linesDialog()], ['cut', 'In Teile', 'In Teile aufteilen: ein langes Stück wird ein Stapel aus mehreren Dateien …', () => splitEdit()]]],
      ['Klang', [['sliders', 'Klang', 'Klang der Stimmen (Orchester) …', () => orchEdit()], ['volume', 'Wiedergabe', 'Swing, Ausdruck, Lebendigkeit …', () => openProps(true, 'play')]]],
      ['Weiter', [['target', 'Üben', 'Dieses Stück üben (Alt+2)', () => edPractise()]]],
    ],
    view: [
      ['Notenblatt', [['file', 'Seiten', 'Seitenansicht', () => setView({ mode: 'page' }), () => editor.view.mode === 'page'], ['rows', 'Endlos', 'Alles in einer Zeile', () => setView({ mode: 'line' }), () => editor.view.mode === 'line'], ['pin', 'Feste Zeilen', 'Zeilen und Seiten wie im Original', () => editor.setFlow(!editor.sc.flow), () => !editor.sc.flow, hasBreaks],
        `<div class="sel-wrap mini"><select id="palMpl" title="Takte je Zeile">${[0, 2, 3, 4, 5, 6, 8].map((n) => `<option value="${n}">${n ? n + ' Takte je Zeile' : 'Takte je Zeile: auto'}</option>`).join('')}</select></div>`]],
      ['Anzeigen', [['layers', 'Pausen ausblenden', 'Stimmen ausblenden, die eine ganze Zeile lang Pause haben (die Zeile mit dem Cursor bleibt)', () => editor.setEmpty(!editor.hides()), () => editor.hides(), () => editor.sc.parts.length > 1], ['music', 'Notennamen', 'Notennamen in den Köpfen', () => extra.headSet({ headNames: !settings.headNames }), () => !!settings.headNames], ['marker', 'Köpfe färben', 'Jeder Ton hat seine Farbe', () => extra.headSet({ headColors: !settings.headColors }), () => !!settings.headColors],
        ['spark', 'Vorschläge', 'Vorschläge beim Eingeben', () => { settings.edHints = settings.edHints === false; saveSettings(); $('sEdHints').checked = settings.edHints; renderHints(); }, () => settings.edHints !== false], ['cols', 'Ausschnitt', 'Nur einige Takte zeichnen, mit einer kleinen Leiste zum Weiterblättern. Hilft bei sehr langen Stücken.', () => setView({ part: !editor.view.part }), () => !!editor.view.part]]],
      ['Hilfe', [['grid', 'Übersicht', 'Alle Takte und Stimmen auf einen Blick', () => edAction('overview')], ['help', 'Tour', 'Notensatz erklären', () => runTour('edit')]]],
    ],
  } });
$('edPal').innerHTML && setEdTab();
// double click on the sheet: change title, words, signs … in place (js/direkt.js)
const direct = setupDirect({ editor, toast, esc, menu: popMenu, cmds: CMDS, run: edAction, done: syncEditorUI, chordText: chordSaid, putChord: writeChord, noteStart: () => editor.selByUser && editor.selEv(), quick: (h) => { const cur = editor.selEv() && editor.staff === h.gi && (editor.voice || 0) === (h.v || 0) && editor.sel === h.ei; if (!cur) { editor.msel = []; editor.anchor = null; editor.staff = h.gi; editor.voice = h.v || 0; editor.sel = h.ei; editor.selByUser = true; editor.render(); editor.notify(); } nqOpen(); } });
$('edWrite').onclick = () => direct.lyrics(); $('edChords').onclick = () => direct.chords(); $('edWords').onclick = () => edAction('lyrText'); $('edShare').onclick = () => edAction('lyrShare');

// ----- pre-entry ("Vor-Eingabe") -----
const PRE_TITLES = { sing: 'Vor-Eingabe · Singen', free: 'Vor-Eingabe · frei gesungen', rec: 'Vor-Eingabe · Aufnahme', idea: 'Vor-Eingabe · Vorschlag', scan: 'Vor-Eingabe · Scan' };
function renderPre() {
  const P = editor.pre;
  $('edPre').classList.toggle('hidden', !P);
  if (!P) { if (nq && nq.pre != null) nqClose(false); return; }
  $('edPreTitle').textContent = PRE_TITLES[P.src] || 'Vor-Eingabe';
  $('edPreChord').classList.toggle('on', !!P.chord);
  $('edPreNext').classList.toggle('hidden', !P.chord);
  const singing = P.src === 'sing' || P.src === 'free';
  const auto = settings.singMode === 'auto';
  $('edSingLive').classList.toggle('hidden', !singing);
  $('edSingMan').classList.toggle('on', !auto); $('edSingAuto').classList.toggle('on', auto);
  $('edSingTone').classList.toggle('hidden', auto);
  $('edPreChord').classList.toggle('hidden', singing && auto);
  $('edPreFree').classList.toggle('hidden', !singing || !auto);
  const freeRec = !!(editor.rec && editor.rec.free);
  $('edPreFree').classList.toggle('rec', freeRec);
  $('edPreFreeTxt').textContent = freeRec ? 'Fertig – auswerten' : 'Melodie singen';
  $('edSingHint').textContent = !pitch.running ? 'Mikrofon ist aus' : auto ? (freeRec ? 'Sing die Melodie … dann „Fertig“' : 'Ganze Melodie singen: Töne und Notenwerte werden erkannt') : 'Ton singen und halten – dann antippen oder Leertaste';
  $('edPreInfo').textContent = P.ev.length ? `${P.ev.length} ${P.ev.length === 1 ? 'Element' : 'Elemente'} · Enter = übernehmen` : (P.src === 'sing' ? (pitch.running ? 'Sing einen Ton …' : 'Mikrofon ist aus') : '');
  const last = P.ev.length - 1;
  $('edPreChips').innerHTML = P.ev.length ? P.ev.map((e, i) => `<button class="pre-chip${P.chord && i === last && !P.newChord ? ' open' : ''}" data-i="${i}" title="Antippen: anhören und ändern · lange drücken: entfernen">${e.rest ? '𝄽' : e.n.map((n) => noteName(n.m, settings.naming)).join('+')}<small>${DUR_NAME[e.d]}${e.dots ? '.' : ''}</small></button>`).join('')
    : `<span class="pre-empty">${P.chord ? 'Töne nacheinander singen – sie werden zu einem Akkord gestapelt.' : 'Gesungene Töne erscheinen hier – erst prüfen, dann übernehmen.'}</span>`;
  if (!nq || nq.pre == null) $('edPreChips').scrollLeft = 1e6; else nqSync();
}
let preHold = null;
$('edPreChips').addEventListener('pointerdown', (e) => {
  const b = e.target.closest('[data-i]');
  if (!b) return;
  preHold = setTimeout(() => { preHold = 'done'; editor.preRemove(+b.dataset.i); }, 550);
});
$('edPreChips').addEventListener('pointerup', (e) => {
  const b = e.target.closest('[data-i]');
  if (preHold === 'done') { preHold = null; return; }
  clearTimeout(preHold); preHold = null;
  if (!b) return;
  const ev = editor.pre && editor.pre.ev[+b.dataset.i];
  if (ev) nqOpen(+b.dataset.i);
});
$('edPreChord').onclick = () => { editor.preToggleChord(); toast(editor.pre.chord ? 'Akkord sammeln: Töne nacheinander singen, dann „Nächster Akkord“' : 'Einzeltöne', 2200); };
$('edPreNext').onclick = () => editor.preNextChord();
$('edPrePlay').onclick = () => editor.prePlay();
$('edPreUndo').onclick = () => editor.preUndo();
$('edPreClear').onclick = () => editor.preClear();
$('edPreX').onclick = () => { editor.micStep = false; editor.preClose(); syncEditorUI(); };
$('edPreOk').onclick = () => { const n = editor.preCommit(); if (n) toast(`${n} übernommen`, 1500); };
$('edPreFree').onclick = async () => {
  if (editor.rec) { editor.stopRecording(); return; }
  if (!pitch.running) await setMic(true);
  await editor.startFreeSing({ grid: Math.max(24, +$('edGrid').value) }); // sung rhythm: nothing finer than eighths
};

// ----- assistant -----
$('eaPat').innerHTML = Object.entries(PATTERNS).map(([k, n]) => `<option value="${k}" ${k === 'oompah' ? 'selected' : ''}>${n}</option>`).join('');
$('eaTr').innerHTML = Array.from({ length: 23 }, (_, i) => i - 11).filter((v) => v).map((v) => `<option value="${v}" ${v === 2 ? 'selected' : ''}>${v > 0 ? '+' : ''}${v} Halbtöne</option>`).join('');
const openAssist = (on) => { $('edAssist').classList.toggle('hidden', !on); syncEditorUI(); setTimeout(() => editor.osmd && editor.render(), 50); };
$('edAssistBtn').onclick = () => { const on = $('edAssist').classList.contains('hidden'); if (on) assist.show('home'); openAssist(on); };
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('edAssist').classList.contains('hidden') && document.activeElement?.closest('#edAssist, #edAssistBtn') && $('popMenu')?.classList.contains('hidden') !== false) { openAssist(false); $('edAssistBtn').focus(); e.preventDefault(); e.stopImmediatePropagation(); } }, true);
$('edAssistX').onclick = () => openAssist(false);
var assist = setupAssist({ editor, engine, ico, esc, toast, cmd: (id) => edAction(id), onOpen: (p) => { if (p === 'chords') renderChordSugg(); if (p === 'plaus') handShow(); } });
function assistTab(t) { assist.show(t); }
// a generated staff may be replaced by the next try, anything written or changed by hand may not
const staffSig = (st) => JSON.stringify(st.ev.map((e) => [e.d, e.dots || 0, e.rest ? 0 : e.n.map((n) => n.m)]));
const isEmptyStaff = (st) => ['ev', 'v2', 'v3', 'v4'].every((k) => !(st[k] || []).some((e) => !e.rest));
const isAutoStaff = (st) => !!st.auto && st.auto === staffSig(st).length + ':' + st.ev.length;
function renderChordSugg() {
  const e = editor.selEv();
  const part = editor.isRange && !editor.voice;
  $('eaHarm').lastChild.textContent = part ? ' Auswahl harmonisieren' : ' Harmonisieren';
  $('eaHarmInfo').textContent = part ? 'Nur der markierte Bereich bekommt neue Akkorde.' : 'Ganzes Stück. Für einen Ausschnitt vorher Noten markieren.';
  if (!e || editor.voice) { $('eaSugg').innerHTML = `<span class="muted small">${e ? 'Akkordsymbole gehören zu Stimme 1.' : 'Erst eine Note wählen.'}</span>`; return; }
  const list = suggestChords(editor.sc, editor.staff, editor.sel, chordNaming());
  $('eaSugg').innerHTML = list.map((c, i) => `<button class="chip${e.ch && e.ch.r === c.ch.r && e.ch.k === c.ch.k ? ' on' : ''}" data-sg="${i}" title="Stufe ${c.deg}"><b>${c.label}</b> <small>${c.deg}</small></button>`).join('');
  $('eaSugg').onclick = (ev) => {
    const b = ev.target.closest('[data-sg]');
    if (!b) return;
    const c = list[+b.dataset.sg];
    editor.setChord(c.ch);
    editor.audition(chordTones(c.ch), 0.9);
  };
}
const MELODY1 = () => editor.st && editor.st.ev.some((e) => !e.rest);
$('eaHarm').onclick = () => {
  if (!MELODY1()) { toast('Erst eine Melodie setzen (Stimme 1).'); return; }
  let segs = harmonize(editor.sc, editor.staff, $('eaPer').value);
  if (editor.isRange && !editor.voice) {
    const [a, b] = editor.range(), P = editor.lay.pieces[editor.staff];
    const t0 = P.find((p) => p.ei === a).t, last = P.filter((p) => p.ei === b).pop(), t1 = last.t + last.len;
    segs = segs.filter((x) => x.t < t1 && x.t + x.len > t0);
  }
  editor.snapshot();
  const n = applyChords(editor.st, segs);
  editor.changed();
  const minor = modeOf(editor.sc, editor.staff) === 'minor';
  toast(`${n} Akkorde gesetzt${minor ? ' (Moll)' : ''}: ${segs.map((s) => s.deg).filter((d, i, a) => i === 0 || d !== a[i - 1]).slice(0, 12).join(' – ')}`, 4000);
};
// ----- Arrangieren: a page of its own, the third part of the editor -----
let arr = null;
async function openArrange(target = null) {
  if (target) { arrWant = target; showTab('arrange'); return; }
  if (!arr) {
    const U = await import('./arrangeui.js');
    arr = U.setupArrange({
      box: $('tab-arrange'), engine, ico, esc, toast, settings, save: saveSettings, naming: chordNaming,
      keyName: (f, mode) => { const min = mode === 'minor'; return keyName(f + (min ? 3 : 0), chordNaming()).split(/[ -]/)[0] + (settings.naming === 'en' ? (min ? ' minor' : ' major') : min ? '-Moll' : '-Dur'); },
      docs: () => docs.order.map((id) => [id, docTitle(id)]), active: () => docs.active,
      read: async (id) => { if (isRef(id)) await refToDoc(id); return id === docs.active ? editor.sc : readDoc(id); },
      open: () => { navTo('score'); $('library').classList.remove('hidden'); renderLibrary(); },
      create: (sc) => { newDoc(sc, { dirty: true }); showTab('edit'); toast(`„${sc.title}“ ist angelegt. Das Original bleibt, wie es ist.`, 3000); },
    });
    window.__arr = arr;
  }
  const t = arrWant; arrWant = null; if (activeTab === 'arrange') await arr.show(null, t);
}
let arrWant = null;
// ----- Audio: recording, cutting and mixing, the fourth part of the editor -----
let ton = null, tonLoad = null;
function openTon() {
  return (tonLoad = tonLoad || import('./tonstudio.js').then((U) => {
    ton = window.__ton = U.setupTon({
      box: $('tab-audio'), engine, ico, esc, toast, settings, save: saveSettings, openMic: () => openMic(), menu: popMenu, menuAt: popAt, labels: undefined,
      docs: () => docs.order.map((id) => [id, docTitle(id)]), read: async (id) => { if (isRef(id)) await refToDoc(id); return id === docs.active ? editor.sc : readDoc(id); },
      playOpt: () => ({ expr: { on: settings.expr.on, human: settings.expr.human, beat: settings.expr.beat }, chordTones }), places: () => EXP_TO, place: expTo, deliver: (blob, name, to, many) => deliver(blob, name, many, to),
      toNotes: (buf, name) => { showTab('edit'); $('edA2N').click(); a2nFromAudio(buf, name); },
      nameOf: (m) => noteName(m, settings.naming), notes: async (l, o) => { const { notesToScore } = await import('./transcribe.js'), K = l.map((n) => n.m), many = l.some((n, i) => l[i + 1] && l[i + 1].on < n.off - 0.12), sc = notesToScore(l, { kind: many || Math.max(...K) - Math.min(...K) > 26 ? 'piano' : 'voice', beats: o.beats, beatType: 4, bpm: o.bpm, title: o.title, grid0: o.grid0 }).sc; newDoc(sc, { dirty: true }); showTab('edit'); toast('Die Notenspur ist als neues Stück angelegt.', 2600); },
      askPiece: async () => { const l = (await store.list()).sort((a, b) => (b.opened || 0) - (a.opened || 0)); if (!l.length) { toast('Es liegen noch keine Stücke in den Dateien.', 2600); return null; } return new Promise((ok) => { const d = libDialog('An welches Stück?', `<input type="search" placeholder="Suchen" aria-label="Stück suchen"><div class="pc-l">${l.map((r) => `<button class="btn" data-id="${esc(r.id)}">${esc(r.name)}</button>`).join('')}</div>`, () => false); d.querySelector('[data-ok]').remove(); const done = (v) => { d.remove(); ok(v); }; d.addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (b) done(b.dataset.id); else if (e.target === d || e.target.closest('[data-x]')) done(null); }); d.querySelector('input').oninput = (e) => { const q = e.target.value.trim().toLowerCase(); d.querySelectorAll('[data-id]').forEach((b) => b.classList.toggle('hidden', !!q && !b.textContent.toLowerCase().includes(q))); }; }); },
      attach: async (blob, name, pid) => { const id = 'a' + Date.now(); await store.put('recordings', { id, kind: 'audio', name, blob, mime: blob.type || 'audio/mpeg', created: Date.now() }); if (docView.rec && docView.rec.id === pid) docView.flush(); const r = await store.get('scores', pid); if (!r) return 'Das Stück gibt es nicht mehr, der Ton liegt bei den Tonspuren.'; const v = (r.view = r.view || {}); v.tracks = [...(v.tracks || (v.audio ? [{ id: v.audio, name: v.audioName || 'Aufnahme' }] : [])), { id, name }]; v.audio = id; v.audioName = name; await store.put('scores', r); return `Hängt jetzt an „${r.name}“ (Noten → Mitlaufen).`; },
    });
  }).catch((e) => { tonLoad = null; toast('Der Audio-Editor lädt gerade nicht: ' + e.message, 4000); })).then(() => ton && activeTab === 'audio' && ton.show());
}
// ----- Schlagzeug: a tool of its own, and the same kit over the notes in Üben (js/trommel.js) -----
let trommel = null, kitWin = null, kitLoad = null;
engine.drumKit = (settings.drums && settings.drums.kit) || 'drums';
function openDrums() {
  return import('./trommel.js').then((T) => {
    if (!trommel) trommel = window.__trommel = T.setupTrommel({
      box: $('tab-drums'), engine, settings, save: saveSettings, ico, esc, toast, keyName: pcKeyName,
      toScore: async (B, bpm) => { const G = await import('./drumgrid.js'), sc = newScore('drums'); sc.title = 'Rhythmus'; sc.tempo = bpm; if (B.bar !== 192) sc.beats = B.bar === 144 ? 3 : 2; for (let b = 0; b < B.bars; b++) G.writeBar(sc, 0, b, T.barOf(B, b)); newDoc(sc, { dirty: true }); showTab('edit'); toast('Der Rhythmus ist als neues Stück angelegt.', 2600); },
    });
    if (activeTab === 'drums') trommel.show();
  }).catch((e) => toast('Das Schlagzeug lädt gerade nicht: ' + e.message, 4000));
}
// ----- Pad-Pult: pads with drums, notes, chords and own sounds (js/padpult.js) -----
let pult = null;
function openPads() {
  return import('./padpult.js').then((P) => {
    if (!pult) pult = window.__pult = P.setupPult({
      box: $('tab-pads'), engine, settings, full: (on) => { $('app').classList.toggle('pp-full', on); if (on || document.fullscreenElement) toggleFullscreen(on, false); }, save: saveSettings, ico, esc, toast, keyName: pcKeyName, instruments: INSTRUMENTS,
      kv: { get: (k) => store.get('kv', k).then((r) => r && r.val), put: (k, val) => store.put('kv', { k, val }), del: (k) => store.del('kv', k), keys: async (p) => (await store.keys('kv')).filter((k) => String(k).startsWith(p)) },
      sounds: async () => { const l = (await store.all('recordings')).filter((r) => r.blob).sort((a, b) => (b.created || 0) - (a.created || 0)); if (!l.length) { toast('Es gibt noch keine Tonspuren an deinen Stücken und keine Aufnahmen.', 2800); return null; } return new Promise((ok) => { const d = libDialog('Welcher Klang?', `<div class="pc-l">${l.slice(0, 200).map((r, i) => `<button class="btn" data-i="${i}">${esc(r.name || 'Aufnahme')}</button>`).join('')}</div>`, () => false); d.querySelector('[data-ok]').remove(); d.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) { const r = l[+b.dataset.i]; d.remove(); ok(new File([r.blob], r.name || 'Aufnahme')); } else if (e.target === d || e.target.closest('[data-x]')) { d.remove(); ok(null); } }); }); },
    });
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) pult.small(); });
    if (activeTab === 'pads') return pult.show();
  }).catch((e) => toast('Das Pad-Pult lädt gerade nicht: ' + e.message, 4000));
}
/** Üben: a piece with drums has a button for the kit; a piece of drums alone opens it by itself, until it is closed once */
async function syncKit(fresh = false) {
  const has = activeTab === 'score' && score.hasDrums; $('drumBtn').classList.toggle('hidden', !has);
  if (!has) { if (kitWin) kitWin.hide(); return; }
  if (!kitWin && !(score.onlyDrums && !(settings.drumWin && settings.drumWin.off)) && !fresh.force) return;
  kitLoad = kitLoad || import('./trommel.js').then((T) => (kitWin = T.setupKitWindow({ settings, save: saveSettings, ico, keyName: pcKeyName, hit: drumPlayed, area: () => { const b = $('focusBar'), a = b.parentElement.getBoundingClientRect(), f = b.offsetWidth ? b.getBoundingClientRect() : a; return { l: a.left, r: a.right, t: a.top, b: f.top > a.top + 200 && f.top < a.bottom ? f.top - 6 : a.bottom - 6 }; }, onChange: (on) => $('drumBtn').classList.toggle('on', on) }))); await kitLoad;
  if (activeTab !== 'score' || !score.hasDrums) return;
  if (fresh.force) kitWin.show(!kitWin.open()); else if (fresh && score.onlyDrums && !(settings.drumWin && settings.drumWin.off)) kitWin.show(true, false); else kitWin.back();
}
/** a drum struck by hand while a piece is open in Üben */
function drumPlayed(m, v = 0.8) { engine.init(); engine.playDrum(m, v, engine.now); if (kitWin) kitWin.kit.flash(m); score.userDrum(m); }
$('drumBtn').onclick = () => syncKit({ force: true });
/** other parts of the app hand over sound or a piece: it becomes a project of its own */
async function toAudio({ list, sc, name }) { $('library').classList.add('hidden'); if (activeTab !== 'audio') showTab('audio'); await openTon(); if (!ton) return; if (sc) await ton.bringPiece(sc, name); else await ton.bring(list, name); }
async function recToAudio(r, only = null) { // the sound files of a piece, or its voices
  const v = r.view || {}, l = (v.tracks || (v.audio ? [{ id: v.audio, name: v.audioName || 'Aufnahme' }] : [])).filter((x) => !only || x.id === only), list = []; for (const x of l) { const a = await store.get('recordings', x.id).catch(() => null); if (a && a.blob) list.push({ name: x.name || a.name || 'Aufnahme', blob: a.blob }); }
  if (list.length) return toAudio({ list, name: r.name }); const x = await store.get('scores', r.id); if (!x || docKind(x) !== 'score') { toast('Zu diesem Stück gibt es keine Tonspur.', 2600); return; } const sc = fromMusicXML(await fileToMusicXML(x.data, x.file)); if (x.settings && x.settings.transpose) transposeScore(sc, x.settings.transpose); return toAudio({ sc, name: r.name });
}
$('eaPlayCh').onchange = () => { editor.playChords = $('eaPlayCh').checked; };
$('eaClearCh').onclick = () => { if (!editor.staves.some((s) => s.ev.some((e) => e.ch))) { toast('Keine Akkorde vorhanden.', 1500); return; } editor.snapshot(); editor.staves.forEach((s) => s.ev.forEach((e) => delete e.ch)); editor.changed(); };
let ideaSeed = 1, ideas = [], ideaOn = -1;
function showIdeas() {
  if (editor.sel < 0 || !editor.ev.some((e) => !e.rest)) { $('eaIdeas').innerHTML = '<span class="muted small">Erst ein paar Noten setzen und die letzte auswählen.</span>'; return; }
  // never inside a triplet: go on behind it
  { const g = tupGroups(editor.ev); while (g[editor.sel] && !g[editor.sel].stop && editor.ev[editor.sel + 1]) editor.sel++; }
  ideas = continuations(editor.sc, editor.staff, editor.sel, ideaSeed);
  ideaOn = -1;
  $('eaIdeas').innerHTML = ideas.map((x, i) => `<div class="ea-idea" data-id="${i}"><div class="grow"><b>${x.name}</b><small>${x.desc} · ${x.ev.filter((e) => !e.rest).map((e) => noteName(e.n[0].m, settings.naming)).join(' ')}</small></div><button class="tbtn" data-play="${i}" title="Anhören"><svg class="i"><use href="#i-play"/></svg></button><button class="tbtn" data-ins="${i}" title="Einfügen"><svg class="i"><use href="#i-check"/></svg></button></div>`).join('');
}
$('eaIdeasBtn').onclick = () => showIdeas();
$('eaIdeasMore').onclick = () => { ideaSeed++; showIdeas(); };
$('eaIdeas').onclick = (e) => {
  const row = e.target.closest('[data-id]');
  if (!row) return;
  const i = +row.dataset.id;
  const ins = e.target.closest('[data-ins]');
  if (ideaOn !== i) { editor.preSet(JSON.parse(JSON.stringify(ideas[i].ev)), 'idea'); ideaOn = i; }
  document.querySelectorAll('.ea-idea').forEach((r) => r.classList.toggle('on', +r.dataset.id === i));
  if (ins) { editor.preCommit(); ideaOn = -1; showIdeas(); return; }
  editor.prePlay();
};
$('eaAcc').onclick = () => {
  if (!MELODY1()) { toast('Erst eine Melodie setzen (Stimme 1).'); return; }
  editor.snapshot();
  let chords = chordsOf(editor.sc, editor.staff);
  if (!chords.length) { applyChords(editor.st, harmonize(editor.sc, editor.staff, $('eaPer').value)); chords = chordsOf(editor.sc, editor.staff); }
  const pt = editor.partOf(editor.staff);
  const free = (gi) => isEmptyStaff(editor.staves[gi]) || isAutoStaff(editor.staves[gi]);
  let target = pt.part.staves.length === 2 && pt.idx === 0 && free(pt.first + 1) ? pt.first + 1 : -1;
  if (target < 0) {
    let pi = editor.sc.parts.findIndex((p, i) => p.name === 'Begleitung' && free(editor.sc.parts.slice(0, i).reduce((a, q) => a + q.staves.length, 0)));
    if (pi < 0) { editor.sc.parts.push({ name: 'Begleitung', staves: [{ clef: 'F', ev: [] }] }); pi = editor.sc.parts.length - 1; }
    target = editor.sc.parts.slice(0, pi).reduce((a, p) => a + p.staves.length, 0);
  }
  const st = editor.staves[target];
  st.ev = accompany(editor.sc, chords, $('eaPat').value, st.clef === 'F' ? 'F' : 'G');
  editor.changed();
  st.auto = staffSig(st).length + ':' + st.ev.length;
  editor.save();
  toast(`Begleitung (${PATTERNS[$('eaPat').value]}) in „${editor.staffLabel(target)}“ erzeugt`, 3000);
};
$('ea2Go').onclick = () => {
  if (!MELODY1()) { toast('Erst eine Melodie setzen (Stimme 1).'); return; }
  const [interval, dir] = $('ea2Int').value.split(',').map(Number);
  editor.snapshot();
  const voice = secondVoice(editor.sc, editor.staff, { interval, dir });
  if ($('ea2Mode').value === 'chord') {
    editor.st.ev.forEach((e, i) => { const v = voice[i]; if (!e.rest && v && !v.rest) { for (const n of v.n) if (!e.n.some((x) => x.m === n.m)) e.n.push(n); e.n.sort((a, b) => a.m - b.m); } });
  } else {
    const pt = editor.partOf(editor.staff);
    const pi = editor.sc.parts.indexOf(pt.part);
    editor.sc.parts.splice(pi + 1, 0, { name: '2. Stimme', staves: [{ clef: editor.st.clef, ev: voice }] });
  }
  editor.changed();
  toast('Zweite Stimme erzeugt', 2000);
};
// list of findings: marked in the score, a tap goes there
function showIssues(el, is, warn) {
  editor.marks = is.flatMap((x) => [{ gi: x.gi, v: x.v || 0, ei: x.ei, color: '#e5484d' }].concat(x.gi2 != null ? [{ gi: x.gi2, v: x.v2 || 0, ei: x.ei2, color: '#e5484d' }] : []));
  editor.render();
  el.innerHTML = is.slice(0, 80).map((x, i) => `<button class="ea-issue${warn.test(x.type) ? ' warn' : ''}" data-is="${i}">${esc(x.msg)} · ${esc(editor.staffLabel(x.gi))}, Takt ${measOf(x.gi, x.ei, x.v)}</button>`).join('');
  el.onclick = (e) => {
    const b = e.target.closest('[data-is]');
    if (!b) return;
    const x = is[+b.dataset.is];
    const keep = editor.marks;
    editor.staff = x.gi; editor.voice = x.v || 0; editor.sel = x.ei; editor.anchor = null; editor.selByUser = true;
    editor.render(); editor.marks = keep; syncEditorUI();
  };
}
// ----- plausibility: one finding after the other, with the place on the original sheet and a correction -----
const omrPages = {}; // scan id -> pictures of the pages (as long as the app is open)
var plaus = null, nq = null, scanChk = null; // showTab may run before this line
// the check stands beside the notes in the editor or has its fixed place on the scan page
const inCheck = () => activeTab === 'edit' || (activeTab === 'scan' && !!scanChk), checkBox = () => (scanChk ? $('scanChk') : document.body);
function chkSync(m) { if (!scanChk || !scanCmp) return; if (m != null) scanCmp.at(m); clearTimeout(scanChk.t); scanChk.t = setTimeout(() => { if (!scanChk || !scanCmp) return; const s = JSON.stringify(editor.sc.parts) + JSON.stringify(editor.sc.meas || 0); if (s === scanChk.was) return; scanChk.was = s; scanCmp.refresh(JSON.parse(JSON.stringify(editor.sc))); }, 200); }
// what is put right by hand stays on the device as a pair for training (js/lern.js)
function lernKeep(list, how, old = null, by = null) {
  const S = editor.sc.scan, imgs = S && omrPages[S.id]; if (!imgs || settings.lern === false) return; const sc = editor.sc;
  import('./lern.js').then((M) => M.keepBars(sc, imgs, old ? M.changedBars(old, sc) : list, how, scanBitmap, by)).then(() => spendeFresh()).catch((e) => console.warn('Trainingspaare:', e));
}
// changed later on, wherever that was: settings.lernLate 'ask' (default) | 'auto' | 'off'
async function lernLater(sc, asked = false) {
  const S = sc && sc.scan; if (!S || !S.id) { if (asked) toast('Dieses Stück wurde nicht gescannt.', 2500); return; } if (!asked && (settings.lern === false || settings.lernLate === 'off')) return;
  sc = JSON.parse(JSON.stringify(sc)); const M = await import('./nachtrag.js'), F = await M.laterBars(sc), n = F ? F.list.length : 0; if (!n) { if (asked) toast(F ? 'Alle geänderten Takte sind schon abgelegt.' : 'Von diesem Stück ist der erste Stand nicht mehr da.', 2800); return; }
  const imgs = omrPages[S.id] || (await loadPics(S.id).catch(() => null)); if (!imgs) { if (asked) toast('Von diesem Stück sind keine Blätter gespeichert.', 3000); return; }
  const told = (k) => { if (k) { toast(k === 1 ? 'Ein Takt fürs Training abgelegt.' : `${k} Takte fürs Training abgelegt.`, 2500); spendeFresh(); if (activeTab === 'scan') scanList(); } }, L = edLayout(sc), show = async () => told(await M.pick({ imgs, bitmap: scanBitmap, dialog: libDialog, esc, name: (gi) => { const st = L.staves[gi], p = st && sc.parts[st.pi]; return p ? (p.name || '') + (p.staves.length > 1 ? (p.staves[0] === st.s ? ' oben' : ' unten') : '') : ''; } }, sc, F));
  if (asked) return void show(); if (n > 6 && n > F.of * 0.4) return; // transposed or written anew: no reading errors
  if (settings.lernLate === 'auto') { await M.keepBars(sc, imgs, F.list, 'fix', scanBitmap); told(n); return; }
  const old = $('lateBar'); if (old) old.remove(); const b = document.createElement('div'); b.id = 'lateBar'; b.className = 'late-bar'; b.setAttribute('role', 'status'); b.innerHTML = `<span>${n === 1 ? 'Ein Takt ist' : n + ' Takte sind'} anders als beim Lesen. Waren das Lesefehler?</span><button class="btn primary" data-l="go">Ansehen</button><button class="btn ghost" data-l="no">Nein</button>`; document.body.append(b);
  const t = setTimeout(() => b.remove(), 15000); b.onclick = (e) => { const q = e.target.closest('button'); if (!q) return; clearTimeout(t); b.remove(); if (q.dataset.l === 'go') show(); else M.notRead(S.id, F.list); };
}
function plausPic(box, x, sx = null) { // the bar on the scanned sheet
  const S = editor.sc.scan, im = S && omrPages[S.id], b = S && S.bars && S.bars[x.m];
  if (S && S.id && !(S.id in omrPages)) { omrPages[S.id] = null; loadPics(S.id).then((l) => { if (!l) return; omrPages[S.id] = l; if (plaus && !nq && editor.sc.scan === S) plausShow(); }).catch(() => {}); } // from an earlier visit
  if (!im || !b || !im[b[0]]) return false;
  return showBar(box, { im: im[b[0]], b, gi: x.gi, key: `${S.id}:${x.m}:${x.gi}`, sx, bitmap: scanBitmap, keep: (f) => { const bar = editor.sc.scan && editor.sc.scan.bars[x.m], st = bar && bar.slice(3).find((q) => q[0] === x.gi); if (!st) return; if (f) st[3] = f; else if (st[4]) st[3] = null; else st.length = 3; editor.save(); if (box.isConnected) plausPic(box, x, sx); if (f) toast('Der Ausschnitt gehört jetzt zu diesem Takt.', 1800); } });
}
// a piece of a page (or all of it) as a picture; the pages themselves stay compressed
async function scanBitmap(im, x = 0, y = 0, w = im.w, h = im.h) {
  if (im.blob) return createImageBitmap(im.blob, x, y, w, h);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), d = g.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = im.gray[(y + j) * im.w + x + i], q = (j * w + i) * 4; d.data[q] = d.data[q + 1] = d.data[q + 2] = v; d.data[q + 3] = 255; }
  g.putImageData(d, 0, 0); return c;
}
function plausClose() { tmClose(); nqClose(false);  const c = document.getElementById('plausCard'); if (!c) return; c.remove(); plaus = null; editor.marks = []; }
function plausBox() {
  let c = document.getElementById('plausCard');
  if (!c) {
    c = document.createElement('div'); c.id = 'plausCard'; c.className = 'plaus'; c.setAttribute('role', 'dialog'); c.setAttribute('aria-label', 'Plausibilität');
    checkBox().append(c);
    c.onclick = (e) => {
      const b = e.target.closest('button'); if (!b || !plaus) return; const x = plaus.list[plaus.i];
      if (b.dataset.p === 'x') { plausClose(); if (scanChk) chkEnd(); else editor.render(); return; }
      if (b.dataset.p === 'sheet') { chkSheet(plaus.list[plaus.i] && plaus.list[plaus.i].m); return; }
      if (b.dataset.p === 'time') { tmOpen(x ? x.m : scanCmp ? scanCmp.bar() : 0, x ? x.gi : 0); return; }
      if (b.dataset.p === 'rows') { rowsKeep(b.dataset.k); return; }
      if (b.dataset.p === 'side') { chkEnd(); plausClose(); if (scanCmp) { scanCmp.side(true); scanCmp.flags(null); } return; }
      if (b.dataset.p === 'pin') { if (scanChk) scanChkOut('edit', plaus.i); else { settings.checkIn = 'scan'; saveSettings(); scanCheck(editor.sc.scan.id, null, plaus.i); } return; }
      if (b.dataset.p === 'next') { const q = scanChk && scanChk.next; if (q) { if (editorPieceId && (docs.meta[docs.active] || {}).dirty) $('edSave').click(); setTimeout(() => { scanShut(); scanCheck(q.id); }, 60); } return; } if (b.dataset.p === 'split') { splitScan(sc0Id()); return; }
      if (b.dataset.p === 'out') { scanChkOut(b.dataset.to); return; }
      if (b.dataset.p === 'undo') { const old = JSON.parse(JSON.stringify(editor.sc)); editor.undo(); lernKeep(null, 'back', old); plausOpen({ from: plaus.i }); return; }
      if (b.dataset.p === 'auto') { const q = editor.sc.scan.auto[+b.dataset.i]; editor.staff = q.gi; editor.voice = q.v; editor.sel = q.ei; editor.anchor = null; editor.msel = []; editor.selByUser = true; editor.render(); editor.scrollToSel(); syncEditorUI(); const pic = c.querySelector('canvas'); if (pic) pic.classList.toggle('hidden', !plausPic(pic, q)); barDraw(c.querySelector('.nq-bar'), q, [{ gi: q.gi, v: q.v, ei: q.ei, color: '#7468ff' }], q.t[0] === '„');
        // the card shows this place now; the arrows lead back to the questions
        c.querySelector('details').open = false; const t = c.querySelector('.pl-t'); if (t) { t.querySelector('b').textContent = `Takt ${q.bar} · ${editor.staffLabel(q.gi)}`; t.querySelector('span').textContent = `Selbst berichtigt: ${q.t}. Stimmt das nicht, tippe die Note an und ändere sie.`; }
        c.querySelectorAll('.pl-b button:not([data-p=x]), .pl-tip').forEach((e) => e.classList.add('hidden')); return; }
      if (b.dataset.p === 'note') { plausShow(); nqOpen(null, x, true); return; }
      if (b.dataset.p === 'go') { plaus.note = null; plaus.i = (plaus.i + +b.dataset.d + plaus.list.length) % plaus.list.length; plausShow(); return; }
      if (b.dataset.p === 'st') { const q = [x, ...x.peers][+b.dataset.i], all = [x, ...x.peers]; q.peers = all.filter((z) => z !== q); q.order = x.order || all; plaus.list[plaus.i] = q; plausShow(); return; } // another staff of this bar
      if (b.dataset.p === 'help') { plaus.open = !plaus.open; c.querySelector('.pl-help').classList.toggle('hidden', !plaus.open); b.setAttribute('aria-expanded', plaus.open); return; }
      if (b.dataset.p === 'hear') { barHear(x.gi, x.m); return; }
      if (b.dataset.p === 'ki') { kiOpen(); return; } if (b.dataset.p === 'hand') { handOpen(); return; }
      if (b.dataset.p === 'small') { plausOpen({ small: true }); return; }
      if (b.dataset.p === 'big') { plausOpen({ small: false }); return; }
      if (b.dataset.p === 'same') { const n = plaus.note; const o0 = JSON.parse(JSON.stringify(editor.sc)); editor.snapshot(); const d = plaus.G.carry(editor.sc, n.ask); editor.changed(); lernKeep(null, 'fix', o0); toast(`${d.length === 1 ? 'Ein Takt' : d.length + ' Takte'} ebenso geändert. Rückgängig geht mit dem Pfeil.`, 3000); plausOpen({ from: plaus.i }); return; }
      if (b.dataset.p === 'fix') { plaus.note = null; const old = JSON.parse(JSON.stringify(editor.sc)); editor.snapshot(); x.fixes[+b.dataset.i].go(editor.sc); if (x.type !== 'text') { plausCarry(old); lernKeep(null, 'fix', old); } else if (!/^Ein Wort/.test(x.fixes[+b.dataset.i].label)) plausWords(x.edit); }
      if (b.dataset.p === 'all') { const l = plausSure(plaus.list), S = editor.sc.scan || (editor.sc.scan = {}); editor.snapshot(); l.forEach((q) => { q.fixes[0].go(editor.sc); (S.ok || (S.ok = [])).push(q.id); }); editor.changed(); toast(`${l.length} Wörter berichtigt. Rückgängig geht mit dem Pfeil.`, 3000); plausOpen(); return; }
      if (b.dataset.p === 'own') { const f = c.querySelector('.pl-e'); if (f) { f.requestSubmit(); return; } b.insertAdjacentHTML('beforebegin', `<form class="pl-e"><input value="${esc(x.edit.parts.map((p) => p.s).join('-'))}" aria-label="Text, Silben mit Bindestrich" autocomplete="off" autocapitalize="off" spellcheck="false"></form>`); b.textContent = 'Übernehmen'; const i = c.querySelector('.pl-e input'); i.focus(); i.select(); c.querySelector('.pl-e').onsubmit = (ev) => { ev.preventDefault(); plausOwn(x, i.value); }; return; }
      if (b.dataset.p === 'ok') { plausNext(x); return; }
      if (b.dataset.p === 'fix' || b.dataset.p === 'ok') {
        if (b.dataset.p === 'ok') plaus.note = null; plausDone(x, b.dataset.p === 'ok');
        const at = plaus.i, note = plaus.note; editor.changed(); plausWait({ gi: x.gi, m: x.m }); setTimeout(() => plausOpen({ from: at, note }), 0);
      }
    };
  }
  return c;
}
// the change shows in the card at once, the next question follows when the piece was looked through
function plausWait(at) { const c = document.getElementById('plausCard'), x = plaus && plaus.list[plaus.i]; if (!c) return; c.classList.add('pl-wait'); if (at && x && x.gi === at.gi && x.m === at.m) barDraw(c.querySelector('.nq-bar'), at, []); }
// a question is answered: with it everything else asked about this bar; "Passt so" also counts for bars that were read exactly alike
function plausDone(x, fits = false) {
  const S = editor.sc.scan || (editor.sc.scan = {}), l = [x, ...(fits && x.peers || [])]; (S.ok || (S.ok = [])).push(...l.map((q) => q.id));
  if (!fits || !plaus.G || x.type === 'text' || x.type === 'number') return;
  lernKeep(l.map((q) => ({ gi: q.gi, m: q.m })), 'ok');
  const { B } = plaus.G.allBars(editor.sc), D = plaus.G.doubtful(editor.sc); for (const q of l) { const b = B.get(q.gi + ':' + q.m); if (b && b.n > 1) for (const [k, w] of B) if (D.has(k) && w.full === b.full) plaus.G.okBar(editor.sc, w.gi, w.m); }
}
// "Passt so": the notes stay as they are, so the next question comes at once. Pictures for training, saving and the bars that were
// read alike are seen to when nothing was tapped for a moment
const okWait = []; let okT = null;
function plausNext(x) {
  const S = editor.sc.scan || (editor.sc.scan = {}), l = [x, ...(x.peers || [])]; (S.ok || (S.ok = [])).push(...l.map((q) => q.id)); plaus.note = null;
  if (x.type !== 'text' && x.type !== 'number') okWait.push({ sc: editor.sc, l }); plaus.list = plaus.list.filter((q) => q !== x); clearTimeout(okT); okT = setTimeout(okLate, 700);
  if (!plaus.list.length) { okLate(); return; } plaus.i = Math.min(plaus.i, plaus.list.length - 1); plausShow();
}
function okLate() {
  clearTimeout(okT); if (plaus && plaus.list.length && performance.now() - lastTouch < 600) { okT = setTimeout(okLate, 700); return; }
  const W = okWait.splice(0).filter((w) => w.sc === editor.sc).flatMap((w) => w.l), G = plaus && plaus.G; editor.save(); editor.hooks.onEdit && editor.hooks.onEdit();
  if (W.length && G) {
    lernKeep(W.map((q) => ({ gi: q.gi, m: q.m })), 'ok'); const { B } = G.allBars(editor.sc), D = G.doubtful(editor.sc), more = new Set();
    for (const q of W) { const b = B.get(q.gi + ':' + q.m); if (b && b.n > 1) for (const [k, w] of B) if (D.has(k) && !more.has(k) && w.full === b.full) { more.add(k); G.okBar(editor.sc, w.gi, w.m); } }
    if (more.size && plaus.list.length) { const now = plaus.list[plaus.i], left = plaus.list.filter((q) => q === now || ![q, ...(q.peers || [])].every((z) => more.has(z.gi + ':' + z.m) && /^(short|left|align|unsure)$/.test(z.type))); if (left.length < plaus.list.length) { plaus.list = left; plaus.i = left.indexOf(now); const n = document.querySelector('#plausCard .pl-h .muted'); if (n && !plaus.small) n.textContent = `${plaus.i + 1}/${left.length}`; } }
  }
  if (plaus && !plaus.list.length) plausOpen({ small: plaus.small || null }); else chkFlags();
}
// a correction is carried over to doubtful bars that are the same or nearly the same; the same bars without doubt are offered
function plausCarry(old) {
  if (!plaus || !plaus.G || !editor.sc.scan) return false;
  try {
    const r = plaus.G.similar(old, editor.sc), done = plaus.G.carry(editor.sc, r.auto); if (!done.length && !r.ask.length) return false;
    const L = edLayout(editor.sc), ask = r.ask.map((q) => `${measNo(L, q.m)}${q.gi === r.changed[0][0].gi ? '' : ' (' + editor.staffLabel(q.gi) + ')'}`); plaus.note = { done, ask: r.ask, txt: ask, gi: r.changed[0][0].gi };
    return true;
  } catch (e) { console.warn('Gleiche Takte:', e); return false; }
}
const plausNote = () => { const n = plaus && plaus.note; if (!n || (!n.done.length && !n.ask.length)) return ''; const l = (a) => a.length > 6 ? a.slice(0, 6).join(', ') + ' …' : a.join(', ');
  return `<div class="pl-eq">${n.done.length ? `<span>${ico('check')} Gleiche Stelle, gleich mitgeändert: Takt ${esc(l(n.done.map((d) => d.bar + (d.gi === n.gi ? '' : ` (${editor.staffLabel(d.gi)})`))))}</span>` : ''}${n.ask.length ? `<span>Dieselbe Stelle steht auch in Takt ${esc(l(n.txt))}.</span><button class="btn" data-p="same">Dort auch ändern</button>` : ''}</div>`; };
let plausNo = 0; // the check that was begun last counts
async function plausOpen({ quiet = false, from = 0, keep = false, small = null, note = null, at = null } = {}) {
  const [{ plausible, cards, helpOf }, { checkText, wordsOf }, G] = await Promise.all([import('./plausible.js'), import('./spell.js'), import('./gleich.js')]), sc0 = editor.sc, no = ++plausNo;
  let words = []; try { words = await checkText(sc0); } catch (e) { console.warn('Textprüfung:', e); }
  if (editor.sc !== sc0 || no !== plausNo) return 0; // another piece meanwhile, or asked again
  if (nq && nq.pre == null && plaus) { plaus.dirty = true; return 0; } // a note is being changed already: the check goes on when that is done
  // after a scan the bars come first; trifles (single words, heads between two places) wait until they are asked for
  const scan = !!(sc0.scan && sc0.scan.id), all = scan ? cards([...plausible(sc0, { max: 400 }), ...words]) : { big: [...plausible(sc0), ...words], small: [] };
  if (small == null) small = !!(plaus && plaus.sc === sc0 && plaus.small); if (small && !all.small.length) small = false;
  const list = small ? all.small : all.big; if (at) { const k = list.findIndex((q) => q.id === at); if (k >= 0) from = k; }
  let c = document.getElementById('plausCard');
  if (!list.length && sc0.scan && sc0.scan.id) { // a scan: single notes can still be corrected
    plausBox(); plaus = { list, i: 0, sc: sc0, rest: all.small, other: all.small, G, note, words: wordsOf }; c = document.getElementById('plausCard'); if (inCheck()) { editor.marks = []; editor.render(); } chkSync(); c.classList.remove('pl-wait'); c.classList.add('pl-done'); if (scanChk) scanChk.sheet = false; chkLook(); chkFlags();
    c.innerHTML = `<div class="pl-h"><b>Prüfung</b><span class="muted small">${liveMore() ? 'wird noch eingescannt …' : liveHalf() ? 'angehalten, es fehlen Seiten' : 'fertig eingescannt ✓'}</span>${plausPin()}<button class="btn ghost" data-p="x" title="Schließen">${ico('x')}</button></div><div class="pl-t"><span data-run="${liveMore() ? 1 : 0}">${liveMore() ? '<b class="pl-run"><i class="spinner"></i> Die nächsten Seiten werden noch gelesen.</b> Neue Fragen erscheinen hier von selbst. ' : ''}${all.small.length ? 'Keine Fragen zu Takten mehr. ' + plausSmall(all.small) : 'Takte, Töne und Harmonien passen zusammen.'} Ist doch eine Note falsch? Tippe sie an.</span></div>${rowsAsk()}${plausNote()}<canvas class="pl-pic hidden"></canvas><div class="nq-bar hidden"></div>${plausAuto()}<div class="pl-b">${scanChk ? `${tmPill('p', 0)}<button class="btn" data-p="side">${ico('cols')} Mit Original vergleichen</button><button class="btn primary" data-p="out" data-to="score"${liveMore() ? ' disabled title="Geht, sobald alle Seiten eingescannt sind"' : ''}>${ico('play')} Noten üben</button><button class="btn" data-p="out" data-to="edit">${ico('pen')} Bearbeiten</button>${scanChk.next ? `<button class="btn" data-p="next">${ico('next')} Teil ${scanChk.next.n} prüfen</button>` : ''}${!liveMore() && !scanChk.part && longPiece(sc0) ? `<button class="btn" data-p="split">${ico('cut')} In Teile aufteilen</button>` : ''}` : '<button class="btn primary" data-p="x">Fertig</button>'}${all.small.length ? '<button class="btn" data-p="small">Kleinigkeiten ansehen</button>' : ''}${!liveMore() && handCount(sc0) ? `<button class="btn" data-p="hand">${ico('pen')} Handschrift im Blatt (${handCount(sc0)})</button>` : ''}${kiBtn(all.small)}</div>`;
    return 0;
  }
  if (!list.length) { if (c) c.remove(); plaus = null; if (!quiet) toast('Alles stimmig: Takte, Töne, Harmonien und Text passen ✓', 2600); return 0; }
  c = plausBox(); c.classList.remove('pl-done', 'pl-wait'); chkLook();
  plaus = { help: helpOf, list, i: Math.min(from, list.length - 1), sc: editor.sc, small, rest: all.small, other: small ? all.big : all.small, G, note, words: wordsOf };
  plausShow(keep); chkLook(); chkFlags();
  return list.length;
}
// ----- doubtful bars for a language model: the user carries the question there and the answer back (js/kiui.js) -----
const KI_NO = /^(text|tiesyl|sylend|number|metre|octave|key|free|dyn|symbol|nav|volta|rep)$/, kiWord = (q) => q.type === 'text' && (!!q.edit || /^text:/.test(q.id)), kiCan = (q) => kiWord(q) || (!KI_NO.test(q.type) && !editor.isPerc(q.gi));
const kiFit = (x) => !!(editor.sc.scan && editor.sc.scan.bars) && [x, ...(x.peers || [])].some(kiCan), kiBtn = (l) => (l.some(kiFit) ? `<button class="btn pro" data-p="ki" title="Unklare Takte, einzelne Noten und Wörter einer KI wie Claude oder ChatGPT zeigen und die Antwort einfügen">${ico('spark')} KI fragen</button>` : '');
// handwriting on the sheet (js/handnotiz.js): found while reading, built in only from this window
const handCount = (sc) => (sc && sc.scan ? sc.parts.reduce((n, p) => n + p.staves.reduce((a, s) => a + s.ev.reduce((b, e) => b + (e.hw ? e.hw.length : 0), 0), 0), 0) : 0);
function handShow() { const n = handCount(editor.sc), b = $('eaHand'); b.classList.toggle('hidden', !n); b.querySelector('span').textContent = `Handschrift (${n})`; }
async function handOpen() {
  const sc = editor.sc, S = sc && sc.scan; if (!handCount(sc)) { toast(S ? 'Im Blatt wurde keine Handschrift gefunden. Farbige Stifte und Eingezeichnetes aus der App erkennt Cantoro am besten.' : 'Das geht nur bei Stücken, die gerade aus einem Blatt gelesen wurden.', 4000); return; }
  const [M, T] = await Promise.all([import('./handnotizui.js'), import('./omrtext.js')]), pics = omrPages[S.id] || (await loadPics(S.id).catch(() => null)), L = edLayout(sc);
  M.openHand({ sc, pics, bitmap: scanBitmap, words: T.words, esc, ico, bar: (f) => { let t = 0; for (let i = 0; i < f.i; i++) t += evLen(f.ev[i]); let m = 0; while (m + 1 < L.nMeas && L.mStart[m + 1] <= t + 0.5) m++; return String(measNo(L, m)); }, before: () => editor.snapshot(), done: (n, lost) => { editor.changed(); handShow(); toast(n ? `${n} ${n === 1 ? 'Eintrag ist' : 'Einträge sind'} jetzt in den Noten.${lost ? ` ${lost} fanden keinen Platz.` : ''}` : 'Nichts übernommen.', 3000); } });
}
async function kiOpen() {
  const [M, K] = await Promise.all([import('./kiui.js'), import('./ki.js')]), S = editor.sc.scan; if (!plaus || !S) return;
  if (!omrPages[S.id]) { const l = await loadPics(S.id).catch(() => null); if (l) omrPages[S.id] = l; } if (!omrPages[S.id]) { toast('Von diesem Stück sind keine Blätter gespeichert.', 3000); return; }
  if (!plaus || editor.sc.scan !== S) return; const sc0 = editor.sc, shown = plaus.list[plaus.i], about = (gi, m, L) => ({ gi, m, bar: measNo(L, m), name: editor.staffLabel(gi), msg: '' });
  // the question shown, then the other bars, then the trifles: single notes and words
  const gather = () => { const L = edLayout(editor.sc), W = plaus && plaus.words && plaus.words(editor.sc), out = [], seen = new Set(), l = plaus ? plaus.list : [], o = (plaus && plaus.other) || [], i = Math.max(0, l.indexOf(shown)), trifle = new Set(plaus && plaus.small ? l : o); let here = 0;
    for (const x of [...(plaus && plaus.small ? [...l.slice(i, i + 1), ...o, ...l.slice(i + 1), ...l.slice(0, i)] : [...l.slice(i), ...l.slice(0, i), ...o])]) for (const q of [x, ...(x.peers || [])]) {
      const w = kiWord(q), b = S.bars[q.m]; if (!kiCan(q) || !b || !b.slice(3).some((z) => z[0] === q.gi)) continue; let it = { ...about(q.gi, q.m, L), msg: q.msg, small: trifle.has(x) };
      if (w) { const E = q.edit || { key: 'lyr', parts: [{ ei: q.ei }], text: '' }, z = (L.pv[q.v || 0][q.gi] || []).find((z) => z.first && z.ei === E.parts[0].ei); if (!z) continue; it = { ...it, word: true, v: q.v || 0, m2: E.parts[E.parts.length - 1].m ?? q.m, key: E.key, t: z.t, text: E.text, ok: q.id, alt: q.fixes.map((f) => f.label) }; if (!K.wordAt(editor.sc, it, W || undefined)) continue; }
      const k = M.kOf(it); if (seen.has(k) || (!w && !K.linesOf(editor.sc, q.gi, q.m, L))) continue; seen.add(k); out.push(it); if (x === shown) here++; }
    return { out, here }; };
  const G = gather(); if (!G.out.length) { toast('Diese Stelle kann die App nicht einzeln ersetzen. Ändere sie über „Note ändern“.', 3500); return; }
  M.openKi({ whole: () => wholeKi(true), sc: () => editor.sc, items: () => gather().out, here: G.here, about, pics: () => omrPages[S.id], bitmap: scanBitmap, esc, ico, toast, save: () => editor.save(), take: (l) => { if (editor.sc.scan && editor.sc.scan.id === S.id && plaus) kiTake(l, K); else if (sc0) toast('Inzwischen ist ein anderes Stück offen.', 2500); } });
}
// ----- the whole sheet read by a language model (js/ganzkiui.js): from the page "Noten erkennen", or in the check of a piece -----
const bigPage = async (src, turn, name, max = 2400) => { // a page as a JPEG that a model can read well
  const w = src.naturalWidth || src.width, h = src.naturalHeight || src.height, k = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round((turn % 2 ? h : w) * k); c.height = Math.round((turn % 2 ? w : h) * k);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.translate(c.width / 2, c.height / 2); g.rotate((turn * Math.PI) / 2); g.drawImage(src, (-w * k) / 2, (-h * k) / 2, w * k, h * k); const b = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.9)); letGo(c); return new File([b], name, { type: 'image/jpeg' });
};
async function wholeKi(check = false) {
  if (omr.busy) { toast('Es werden gerade noch Noten gelesen.', 2500); return; }
  const [{ openWhole }, { fromMusicXML }] = await Promise.all([import('./ganzkiui.js'), import('./editor.js')]), S = check ? editor.sc.scan : null, P = check ? [] : omr.pages.filter((p) => !p.skip || p.res); if (check ? !S : !P.length) return;
  const title = (check ? editor.sc.title : (omr.sc && omr.sc.title) || omr.title) || '', base = (title || 'Noten').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 60), rec = check ? await getScan(S.id).catch(() => null) : null, imgs = check ? omrPages[S.id] || (await loadPics(S.id).catch(() => null)) || [] : [];
  const files = async () => {
    if (check) { const l = (rec && rec.files) || []; if (l.length && l.every((f) => /pdf|jpe?g|png|webp/.test(f.type))) return l.map((f, i) => new File([f], f.name || `${base}-${i + 1}${/pdf/.test(f.type) ? '.pdf' : '.jpg'}`, { type: f.type })); const out = []; for (const [i, im] of imgs.entries()) { const b = await scanBitmap(im); out.push(await bigPage(b, 0, `${base}-${i + 1}.jpg`)); if (b.close) b.close(); } if (!out.length) throw new Error('Es ist kein Blatt gespeichert.'); return out; }
    const f = P[0].from; if (f && /pdf/.test(f.blob.type) && P.every((p, i) => p.from && p.from.blob === f.blob && p.from.page === i && !p.turn) && (await omrPdf(f.blob)).length === P.length) return [new File([f.blob], f.blob.name || base + '.pdf', { type: 'application/pdf' })];
    const out = []; for (const [i, p] of P.entries()) { const src = await p.get(); out.push(await bigPage(src, omrTurn(p), P.length > 1 ? `${base}-${String(i + 1).padStart(2, '0')}.jpg` : base + '.jpg')); letGo(src); } return out;
  };
  const sc0 = check ? editor.sc : omr.sc;
  openWhole({ title, pages: check ? imgs.length || 1 : P.length, files, own: () => (check ? sc0 : omr.sc && omr.sc.scan ? omr.sc : null), textOf: async (f) => (/\.mxl$/i.test(f.name) ? fileToMusicXML(await f.arrayBuffer(), f.name) : f.text()), parse: (xml) => fromMusicXML(xml), esc, ico, toast,
    take: async (sc, r) => {
      if (check && r.fits) { if (editor.sc !== sc0) throw new Error('Inzwischen ist ein anderes Stück offen.'); await versions.save(verRef(), editor.sc, 'before').catch(() => {}); editor.setScore(sc); editor.changed(); await plausOpen({ from: 0 }); toast('Die Lesung der KI ist übernommen. Rückgängig geht mit dem Pfeil.', 3500); return; }
      if (!check && r.fits && omr.sc) { omr.sc = sc; omr.scOf.fix = Promise.resolve({ sc, auto: [] }); await omrTake(); return; }
      if (scanChk) scanShut(); if (!sc.title || sc.title === 'Importiert') sc.title = title || 'Von KI gelesen'; if (r.bad.length) sc.scan = { doubt: r.bad.filter((b) => !b.all && !b.kept).map((b) => [b.gi, b.m, 3, b.have < b.want ? Math.round((b.want - b.have) * 48) : 0, b.have > b.want ? 1 : 0, 0, 0]) };
      openInTab(sc, { dirty: true, src: check ? '' : omr.src || '' }); $('library').classList.add('hidden'); showTab('edit'); setTimeout(async () => { editorAtBar(0); if (!(await plausOpen({ quiet: true }))) toast(`„${editor.sc.title}“ ist geöffnet. Die Prüfung hat nichts Auffälliges gefunden.`, 3500); }, 80);
    } });
}
$('omrAi').onclick = () => wholeKi(); document.querySelector('.omr-more [data-ai]').onclick = () => wholeKi();
// taken over like a correction by hand. For training these bars are kept with a mark: read by a model, compared by the user
function kiTake(l, K) {
  const before = JSON.parse(JSON.stringify(editor.sc)), good = [], mine = []; editor.snapshot(); const S = editor.sc.scan, at = plaus.i, done = [], ask = []; let n = 0, first = null;
  // words first: a bar that is taken over may have more or fewer notes than before
  for (const z of l.filter((q) => q.word)) {
    const at = K.wordAt(editor.sc, z); if (!at) continue; if (z.state === 'new') { if (!K.putWord(editor.sc, z, z.voices)) continue; if (z.text) plausWords({ gi: z.gi, v: z.v, key: z.key, parts: at.parts, text: z.text }); } n++; first ??= z.m; if (z.ok) (S.ok || (S.ok = [])).push(z.ok);
  }
  for (const z of l.filter((q) => !q.word)) {
    const old = z.state === 'new' ? JSON.parse(JSON.stringify(editor.sc)) : null; if (old && !K.putVoices(editor.sc, z.gi, z.m, z.voices)) continue; n++; first ??= z.m; if (!old) (z.state === 'keep' ? mine : good).push({ gi: z.gi, m: z.m });
    (S.ok || (S.ok = [])).push(...[...plaus.list, ...(plaus.other || [])].flatMap((x) => [x, ...(x.peers || [])]).filter((q) => q.gi === z.gi && q.m === z.m && !KI_NO.test(q.type)).map((q) => q.id)); plaus.G.okBar(editor.sc, z.gi, z.m);
    if (old) { plaus.note = null; if (plausCarry(old) && plaus.note) { done.push(...plaus.note.done); ask.push(plaus.note); } }
  }
  lernKeep(null, 'fix', before, 'ki'); if (good.length) lernKeep(good, 'ok', null, 'ki'); if (mine.length) lernKeep(mine, 'ok'); // confirmed by the user, not by the answer
  const note = ask.length ? { ...ask[ask.length - 1], done } : null; editor.sel = Math.min(editor.sel, editor.ev.length - 1); editor.anchor = null; editor.msel = []; editor.changed(); plausOpen({ from: at, note }).then(() => { if (scanChk && first != null && !plaus) chkSync(first); });
  toast(`${n === 1 ? 'Eine Stelle' : n + ' Stellen'} übernommen. Rückgängig geht mit dem Pfeil.`, 3000);
}
// phone: the questions fill the screen, this button changes to the piece with every open bar marked and back
const chkSheetBtn = (at) => (scanChk ? `<button class="btn ghost chk-sheet" data-${at}="sheet" title="Zum Stück: offene Takte ansehen und auswählen" aria-label="Zum Stück">${ico('image')}<span>Stück</span></button>` : '');
function chkSheet(m, on = !scanChk.sheet) { if (!scanChk) return; scanChk.sheet = on; chkLook(m); }
// without open questions the sheet is there by itself: a note is picked on it
function chkLook(m = null) {
  if (!scanChk) return; const T = $('tab-scan').classList, was = T.contains('chk-bl') || T.contains('chk-piece'), done = !nq && !!document.querySelector('#scanChk > .pl-done'); T.toggle('chk-piece', !!scanChk.sheet && !done); T.toggle('chk-bl', done);
  if ((scanChk.sheet || done) && !was && scanCmp && m != null) scanCmp.at(m, true);
  let b = document.querySelector('#scanChk > .chk-bar'); if (!b) { b = document.createElement('div'); b.className = 'chk-bar'; $('scanChk').append(b); b.onclick = (e) => { if (e.target.closest('button')) chkSheet(null, false); }; }
  const n = plaus ? new Set(plaus.list.map((q) => q.m)).size : 0; b.innerHTML = `<span>${n ? `<b>${n === 1 ? 'Ein Takt' : n + ' Takte'} offen.</b> Tippe einen an.` : 'Tippe einen Takt an, um ihn zu ändern.'}</span><button class="btn primary">${ico('left')} Zur Prüfung</button>`;
}
// the open questions are marked on the sheet and in the notes
const chkFlags = () => { if (scanChk && scanCmp && plaus) scanCmp.flags(plaus.list.flatMap((q) => [q, ...(q.peers || [])]).map((q) => [q.gi, q.m])); };
// ----- time signature and upbeat right from the check: the bars keep their notes, values are fitted (js/umtakt.js) -----
const tmPill = (at, m) => { if (!editor.sc.scan) return ''; const L = edLayout(editor.sc), t = L.mTime[Math.max(0, Math.min(m, L.nMeas - 1))]; return `<button class="tm-pill" data-${at}="time" title="Taktart, Auftakt, Schlüssel oder Tempo ändern" aria-label="Taktart ${t.join('/')} ändern">${t.join('/')}</button>`; };
let tm = null;
function tmClose() { if (!tm) return; tm.el.remove(); tm = null; document.body.classList.remove('tm-on'); }
async function tmOpen(m, gi) {
  tmClose(); if (nq) nqClose(); const U = await import('./umtakt.js'); if (!inCheck()) return;
  const L = edLayout(editor.sc), el = document.createElement('div'); m = Math.max(0, Math.min(m, L.nMeas - 1)); el.className = 'plaus tm'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Taktart ändern'); checkBox().append(el); document.body.classList.add('tm-on');
  tm = { el, m, gi, U, time: L.mTime[m].join('/'), scope: 'all', up: editor.sc.pickup || 0 }; el.onclick = tmClick; el.onchange = (e) => { if (e.target.dataset.t === 'clef') { const at = plaus ? plaus.i : 0, m = tm.m; clefOf(tm.gi || 0, e.target.value); tmClose(); plausOpen({ from: at }).then(() => chkSync(m)); return; } if (e.target.dataset.t === 'up') { tm.up = +e.target.value; tmShow(); } if (e.target.dataset.t === 'own') { const v = [...el.querySelectorAll('[data-t=own]')].map((q) => Math.max(1, Math.min(32, +q.value || 4))); tm.time = v.join('/'); tmShow(); } }; tmShow();
}
const tmTry = (sc) => tm.U.retime(sc, { time: tm.time.split('/').map(Number), from: tm.scope === 'all' ? 0 : tm.m, to: tm.scope === 'bar' ? tm.m : null, pickup: tm.scope === 'all' ? tm.up : null });
function tmShow() {
  const L = edLayout(editor.sc), list = ['2/4', '3/4', '4/4', '2/2', '3/2', '3/8', '6/8', '9/8', '12/8', '5/4', '6/4', '7/8'], [b, bt] = tm.time.split('/').map(Number), one = (k, t) => `<button data-t="scope" data-v="${k}" class="${tm.scope === k ? 'on' : ''}">${t}</button>`;
  tm.el.innerHTML = `<div class="pl-h"><b>Taktart und Schlüssel</b><span class="muted small">Takt ${measNo(L, tm.m)}</span><button class="btn ghost" data-t="x" title="Schließen" aria-label="Schließen">${ico('x')}</button></div><canvas class="pl-pic hidden" title="So steht es auf dem Blatt. Verschieben und mit zwei Fingern oder dem Mausrad vergrößern"></canvas><div class="nq-bar"></div>
    <div class="tm-g">${list.map((t) => `<button data-t="time" data-v="${t}" class="${t === tm.time ? 'on' : ''}">${t}</button>`).join('')}</div>
    <div class="tm-r"><label>Eigene <input type="number" min="1" max="32" value="${b}" data-t="own" inputmode="numeric" aria-label="Zähler"> / <select data-t="own" aria-label="Nenner">${[2, 4, 8, 16].map((q) => `<option${q === bt ? ' selected' : ''}>${q}</option>`).join('')}</select></label>${tm.scope === 'all' ? `<label>Auftakt <select data-t="up">${pickupOpts(b, bt)}</select></label>` : ''}</div>
    <div class="tm-s" role="group" aria-label="Wo gilt sie">${one('all', 'Ganzes Stück')}${tm.m ? one('here', 'Ab diesem Takt') : ''}${one('bar', 'Nur dieser Takt')}</div>
    <div class="tm-r"><label>Schlüssel ${esc(editor.staffLabel(tm.gi || 0))} <select data-t="clef">${Object.entries(CLEFS).filter(([k]) => k !== 'perc').map(([k, n]) => `<option value="${k}"${editor.staves[tm.gi || 0].clef === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label><button class="btn" data-t="bpm" title="Tempo hier oder an anderen Stellen ändern">Tempo …</button></div>
    <p class="muted small tm-i"></p><div class="pl-b"><button class="btn primary" data-t="ok">Übernehmen</button><button class="btn" data-t="x">Abbrechen</button></div>`;
  const up = tm.el.querySelector('[data-t=up]'); if (up) { up.value = String(tm.up); if (up.selectedIndex < 0) { up.insertAdjacentHTML('beforeend', `<option value="${tm.up}" selected>wie jetzt</option>`); up.value = String(tm.up); } }
  const pic = tm.el.querySelector('canvas'), cp = JSON.parse(JSON.stringify(editor.sc)); if (plausPic(pic, { m: tm.m, gi: tm.gi })) pic.classList.remove('hidden'); let r = null; try { r = tmTry(cp); } catch (e) { console.warn('Taktart:', e); }
  const box = tm.el.querySelector('.nq-bar'); import('./barview.js').then((B) => B.drawBar(box, r ? cp : editor.sc, { gi: tm.gi, m: tm.m, marks: [] })).catch(() => {});
  tm.el.querySelector('.tm-i').textContent = !r || !r.changed ? 'Alle Noten bleiben, wie sie sind.' : `In ${r.changed === 1 ? 'einem Takt' : r.changed + ' Takten'} werden die Notenwerte passend gemacht.${r.free ? ` ${r.free === 1 ? 'Ein Takt behält' : r.free + ' Takte behalten'} die alte Länge, weil zu viele Noten darin stehen.` : ''}`;
}
function tmClick(e) {
  const b = e.target.closest('button[data-t]'); if (!b || !tm) return; const { t, v } = b.dataset;
  if (t === 'x') { tmClose(); return; } if (t === 'bpm') { tempoDialog(tm.m); return; } if (t === 'time') { tm.time = v; const [n, d] = v.split('/'); if (tm.up >= (n * 192) / d) tm.up = 0; } if (t === 'scope') tm.scope = v;
  if (t !== 'ok') { tmShow(); return; }
  const at = plaus ? plaus.i : 0, m = tm.m; editor.snapshot(); const r = tmTry(editor.sc), txt = tm.time; tmClose(); editor.sel = Math.min(editor.sel, editor.ev.length - 1); editor.anchor = null; editor.msel = []; editor.changed(); plausOpen({ from: at }).then(() => chkSync(m)); toast(`${txt}${r.changed ? ` · ${r.changed} ${r.changed === 1 ? 'Takt' : 'Takte'} angepasst` : ''}. Rückgängig geht mit dem Pfeil.`, 3000);
}
const plausPin = () => { const S = editor.sc.scan; return chkSheetBtn('p') + (scanChk && editor.undoStack.length ? `<button class="btn ghost" data-p="undo" title="Rückgängig" aria-label="Rückgängig">${ico('undo')}</button>` : '') + (S && S.id && S.bars ? `<button class="btn ghost" data-p="pin" title="${scanChk ? 'Im Notensatz weiter prüfen' : 'Fest auf der Seite „Noten erkennen“ prüfen, neben dem ganzen Blatt'}" aria-label="${scanChk ? 'Im Notensatz weiter prüfen' : 'Auf der Seite „Noten erkennen“ prüfen'}">${ico(scanChk ? 'pen' : 'pin')}</button>` : ''); };
const plausSmall = (l) => { const w = l.filter((q) => q.type === 'text').length, n = l.length - w, a = [w && (w === 1 ? 'ein Wort' : w + ' Wörter'), n && (n === 1 ? 'eine einzelne Note' : n + ' einzelne Noten')].filter(Boolean); return `Schlecht zu lesen war${l.length > 1 ? 'en' : ''} noch ${a.join(' und ')}, vermutlich stimmt das meiste.`; };
// what was put right without asking; a tap shows the place
// a full score: one tap keeps only what is sung, also for the pages still to come
const rowsSeen = new Set(), rowsAsk = () => { const S = editor.sc.scan, R = S && S.sung, n = R ? R.filter(Boolean).length : 0; if (!n || n === R.length || rowsSeen.has(S.id)) return ''; return `<div class="pl-eq pl-rows"><span>Eine Partitur mit ${R.length} Stimmen. Was soll bleiben?</span><button class="btn" data-p="rows" data-k="sung">Nur ${n === 1 ? 'die Singstimme' : `die ${n} Singstimmen`}</button><button class="btn" data-p="rows" data-k="all">Alle</button></div>`; };
async function rowsKeep(k) {
  const S = editor.sc.scan, id = S.id, keep = S.sung; rowsSeen.add(id); settings.scan.rows = $('omrRows').value = k; saveSettings(); if (k === 'all') { plausOpen({ from: plaus.i }); return; }
  const { onlyRows } = await import('./omrpartitur.js'), cut = (sc) => onlyRows(sc, keep); editor.snapshot(); editor.sc = cut(JSON.parse(JSON.stringify(editor.sc))); editor.staff = editor.voice = 0; editor.sel = -1; editor.anchor = null; editor.msel = [];
  const g = liveOld[id]; if (g) { g.full = cut(JSON.parse(JSON.stringify(g.full))); for (const q of Object.keys(g.base)) g.base[q] = JSON.stringify(cut(JSON.parse(g.base[q]))); if (omr.live && omr.live.id === id) omr.live.full = g.full; }
  editor.changed(); const r = await getScan(id).catch(() => null), now = JSON.stringify(editor.sc); if (r) await putScan({ ...r, first: r.first ? JSON.stringify(cut(JSON.parse(r.first))) : now, now }).catch((e) => console.warn(e)); plausOpen(); toast('Nur die Singstimmen sind geblieben. Rückgängig geht jederzeit.', 2600);
}
const plausAuto = () => { const l = (editor.sc.scan && editor.sc.scan.auto) || []; return l.length ? `<details class="pl-au"><summary>${l.length === 1 ? 'Eine Stelle' : l.length + ' Stellen'} selbst berichtigt</summary><div>${l.map((q, i) => `<button data-p="auto" data-i="${i}">Takt ${q.bar} · ${esc(editor.staffLabel(q.gi))}: ${esc(q.t)}</button>`).join('')}</div></details>` : ''; };
const plausSure = (list) => list.filter((x) => x.type === 'text' && x.fixes[0] && x.fixes[0].sure);
// a word written by hand: syllables with hyphens go to the notes in order
// a corrected word: the same misread word in other places gets the same syllables
function plausWords(E) {
  if (!E || !plaus.words || !editor.sc.scan) return 0; const L = editor.sc.parts.flatMap((q) => q.staves), at = (gi, v) => L[gi][['ev', 'v2', 'v3', 'v4'][v]], neu = E.parts.map((q) => at(E.gi, E.v)[q.ei][E.key]); let n = 0;
  for (const o of plaus.words(editor.sc).words) if (o.raw === E.text && o.parts.length === neu.length) { const l = at(o.gi, o.v); o.parts.forEach((q, i) => { if (neu[i]) l[q.ei][o.key] = neu[i]; else delete l[q.ei][o.key]; }); n++; }
  if (n) toast(`${n === 1 ? 'Eine gleiche Stelle' : n + ' gleiche Stellen'} im Text ebenso geändert.`, 2500);
  return n;
}
function plausOwn(x, txt) {
  const E = x.edit, p = txt.trim().split(/-+|\s+/).filter(Boolean); if (!p.length) return;
  editor.snapshot(); const ev = editor.sc.parts.flatMap((q) => q.staves)[E.gi][['ev', 'v2', 'v3', 'v4'][E.v]], n = E.parts.length, t = p.length > n ? [...p.slice(0, n - 1), p.slice(n - 1).join('')] : p;
  E.parts.forEach((q, i) => { if (t[i]) ev[q.ei][E.key] = t[i] + (i < t.length - 1 ? '-' : ''); else delete ev[q.ei][E.key]; });
  plausWords(E);
  const S = editor.sc.scan || (editor.sc.scan = {}); (S.ok || (S.ok = [])).push(x.id); editor.changed(); plausOpen({ from: plaus.i });
}
function plausShow(keep = false) { // keep: the selection stays where it is
  const c = document.getElementById('plausCard'), { list, i } = plaus, x = list[i]; c.classList.remove('pl-wait');
  // several staves of the same bar: one question, the staves to choose from
  const P = [x, ...(x.peers || [])], S = [...new Set(P.map((q) => q.gi))].sort((a, b) => a - b), staves = S.length > 1 ? `<div class="pl-st">${S.map((g) => `<button data-p="st" data-i="${P.findIndex((q) => q.gi === g)}" class="${g === x.gi ? 'on' : ''}">${esc(editor.staffLabel(g))}</button>`).join('')}</div>` : '';
  const H = plaus.help(x), pics = x.fixes.map((f, k) => [f, k]).filter(([f]) => f.pic), txt = x.fixes.map((f, k) => [f, k]).filter(([f]) => !f.pic), text = x.type === 'text', sure = plausSure(list).length;
  c.innerHTML = `<div class="pl-h"><b>Prüfung</b><span class="muted small">${plaus.small ? 'Kleinigkeiten · ' : ''}${i + 1}/${list.length}</span>${plausPin()}<button class="btn ghost" data-p="help" title="So geht die Prüfung" aria-expanded="${!!plaus.open}">${ico('help')}</button><button class="btn ghost" data-p="go" data-d="-1" title="Zurück">${ico('left')}</button><button class="btn ghost" data-p="go" data-d="1" title="Weiter, ohne zu antworten">${ico('right')}</button><button class="btn ghost" data-p="x" title="Schließen">${ico('x')}</button></div><div class="pl-pr"><i style="width:${Math.round(((i + 1) / list.length) * 100)}%"></i></div>`
    + rowsAsk() + plausNote() + `<div class="pl-help${plaus.open ? '' : ' hidden'}"><p><b>1.</b> Zuerst kommt das Blatt, danach das, was Cantoro gelesen hat. Die fragliche Note ist rot.</p><p><b>2.</b> Ist beides gleich? Dann „Passt so“.</p><p><b>3.</b> Sieht eine der anderen Lesarten aus wie das Blatt? Tippe sie an.</p><p><b>4.</b> Sonst tippe im gelesenen Takt die falsche Note an und ändere sie. Gleiche Stellen werden mitgeändert, alles lässt sich rückgängig machen.</p></div>`
    + staves + `<div class="pl-t"><b>Takt ${x.bar} · ${esc(editor.staffLabel(x.gi))}${tmPill('p', x.m)}${H.head ? `<em>${esc(H.head)}</em>` : ''}</b><span>${esc(x.msg)}</span>${H.tip ? `<span class="pl-tip">${ico('eye')}${esc(H.tip)}</span>` : ''}</div><canvas class="pl-pic hidden" title="So steht es auf dem Blatt. Verschieben und mit zwei Fingern oder dem Mausrad vergrößern"></canvas><div class="nq-bar" title="So hat Cantoro den Takt gelesen. Tippe eine Note an, um sie zu ändern."></div>`
    + (pics.length ? `<div class="pl-alt"><span>Oder sieht es so aus?</span><div>${pics.map(([f, k]) => `<button data-p="fix" data-i="${k}" title="${esc(f.label)} übernehmen"><i class="pl-mini"></i><small>${esc(f.label)}</small></button>`).join('')}</div></div>` : '') + (i ? '' : plausAuto())
    + `<div class="pl-b">${txt.map(([f, k], j) => `<button class="btn${j ? '' : ' primary'}" data-p="fix" data-i="${k}">${esc(f.label)}</button>`).join('')}<button class="btn${txt.length ? '' : ' primary'}" data-p="ok">Passt so</button>${!text ? '<button class="btn" data-p="note">Note ändern</button>' : ''}${sure > 1 && text ? `<button class="btn" data-p="all" title="Wörter, die in anderen Stimmen oder an anderer Stelle schon richtig stehen">Alle ${sure} sicheren Wörter übernehmen</button>` : ''}${x.edit ? '<button class="btn" data-p="own">Selbst schreiben</button>' : ''}${!text ? `<button class="btn pl-hear" data-p="hear" title="Diesen Takt anhören" aria-label="Diesen Takt anhören">${ico('volume')}</button>` : ''}${kiBtn([x, ...list, ...(plaus.other || [])])}</div>`;
  const pic = c.querySelector('canvas'); if (plausPic(pic, x)) pic.classList.remove('hidden'); if (!keep) c.scrollTop = 0;
  if (!inCheck()) return; chkSync(x.m);
  if (!keep) { editor.staff = x.gi; editor.voice = x.v || 0; editor.sel = x.ei; editor.anchor = null; editor.msel = []; editor.selByUser = true; }
  // every doubtful note is orange, the one the card talks about red
  editor.marks = [...list.flatMap((q) => [q, ...(q.peers || [])]).filter((q) => q !== x && q.type !== 'text'), x].map((q) => ({ gi: q.gi, v: q.v || 0, ei: q.ei, ...(q.ni != null ? { ni: q.ni } : {}), color: q === x ? '#e5484d' : '#e58a00' }));
  barDraw(c.querySelector('.nq-bar'), x, editor.marks, x.type === 'text');
  // the other readings as small pictures
  c.querySelectorAll('.pl-mini').forEach((box, n) => { const [f] = pics[n], cp = JSON.parse(JSON.stringify(editor.sc)); try { f.go(cp); import('./barview.js').then((B) => B.drawBar(box, cp, { gi: x.gi, m: x.m, marks: [], alt: true })).catch(() => {}); } catch (e) { box.closest('button').remove(); } });
  editor.render(); syncEditorUI();
}
// one bar of one staff, as it was read
let hearT = [];
function barHear(gi, m) {
  hearT.forEach(clearTimeout); hearT = []; engine.init(); const L = edLayout(editor.sc), q = 30000 / Math.max(50, Math.min(140, editor.sc.tempo || 90)) / 24;
  L.pv.forEach((pv) => (pv[gi] || []).filter((z) => z.first && !z.e.rest && !z.e.gr && z.t > L.mStart[m] - 0.5 && z.t < L.mStart[m] + L.mLen[m] - 0.5).forEach((z) => hearT.push(setTimeout(() => editor.audition(z.e.n.map((n) => n.m), Math.max(0.15, (evLen(z.e) * q) / 1000)), (z.t - L.mStart[m]) * q))));
}
$('eaPlaus').onclick = () => plausOpen();

// ----- quick change of a single note: opens beside a note that is tapped while checking -----
const NQ_DUR = ['w', 'h', 'q', 'e', 's', 't', 'x'];
const nqName = (n) => { const F = editor.fifthsHere(), s = spell(n.m, F, n.p || 0), de = settings.naming !== 'en'; const b = de && s.step === 'B' ? (s.alter === -1 ? 'B' : 'H') : s.step, al = de ? (s.alter === 1 ? 'is' : s.alter === -1 ? (s.step === 'B' ? '' : /[EA]/.test(s.step) ? 's' : 'es') : '') : s.alter === 1 ? '♯' : s.alter === -1 ? '♭' : ''; return b + al + s.oct; };
function nqBar() { const L = edLayout(editor.sc); return { L, m: L.measAt(Math.max(0, editor.timeOf(editor.staff, editor.sel - 1, editor.voice))) }; }
// the bar as it was read, under the piece of the scanned sheet; a tap on a note in it opens the tools in the same window
function barDraw(box, x, marks, words) {
  if (!box) return; const c = box.closest('.plaus');
  import('./barview.js').then((B) => B.drawBar(box, editor.sc, { gi: x.gi, m: x.m, marks, words, tap: (q) => {
    if (nq) nq.still = true; editor.staff = x.gi; editor.voice = q.v; editor.anchor = null; editor.msel = []; editor.sel = q.ei; editor.selByUser = true; engine.init();
    const e = editor.selEv(); if (!e) return; if (!e.rest) editor.audition((q.ni != null && e.n[q.ni] ? [e.n[q.ni]] : e.n).map((n) => n.m), 0.4);
    if (q.ni != null) editor.setMulti([{ gi: x.gi, v: q.v, ei: q.ei, ni: q.ni }]); else { editor.render(); editor.notify(); }
    if (c) nqOpen(null, plaus && plaus.list[plaus.i], true); else { if (nq) nq.still = true; nqSync(); }
  } })).catch((e) => { console.warn('Takt:', e); box.classList.add('hidden'); });
}
function nqClose(back = true) {
  if (!nq) return; if (nq.draft) { const off = nqOver(); if (off && back) { nqDraft('x'); return; } nqLoose(null); if (off) toast('Der angefangene Takt wurde nicht übernommen.', 2500); } const was = nq; nq.el.remove(); nq = null; document.body.classList.remove('nq-on', 'nq-dock'); chkLook(scanCmp && scanCmp.bar());
  const own = was.pre == null && editor.sc.scan && was.base !== JSON.stringify(editor.sc) ? JSON.parse(was.base) : null; if (own && own.scan && own.scan.id === editor.sc.scan.id) setTimeout(() => lernKeep(null, 'fix', own), 0); // with what is carried over
  if (back && was.pre == null && plaus && plaus.dirty) {
    const now = JSON.stringify(editor.sc); if (was.base !== now) { plaus.note = null; if (plausCarry(JSON.parse(was.base)) && plaus.note.done.length) { editor.undoStack.push(JSON.stringify({ sc: JSON.parse(now), staff: editor.staff, sel: editor.sel, voice: editor.voice })); editor.redoStack = []; editor.changed(); } }
    if (was.issue) { plausDone(was.issue); editor.save(); } // looked at and changed by hand: done
    plausWait({ gi: editor.staff, m: nqBar().m }); plausOpen({ from: plaus.i, keep: !was.issue, note: plaus.note });
  }
}
const nqEv = () => (nq && nq.draft ? nq.draft.ev[nq.draft.i] : nq && nq.pre != null ? editor.pre && editor.pre.ev[nq.pre] : editor.selEv()), nqAt = () => (nq.pre != null ? editor.sel + 1 + nq.pre : editor.sel);
// pre: number of a note in the pre-entry (sung, played or scanned, not taken over yet)
// docked: stands where the check card was, with the question on top
function nqOpen(pre = null, issue = null, dock = false) {
  if (nq && nq.draft && !nqOver()) nqLoose(null);
  if (nq && nq.draft) { toast('Erst muss der Takt aufgehen. Oder mit „Zurücksetzen“ verwerfen.', 2800); return; }
  if (!inCheck() || editor.play || editor.rec || (pre != null && editor.isPerc()) || (pre == null ? editor.sel < 0 || !editor.selEv() : !editor.pre || !editor.pre.ev[pre])) return;
  if (!nq) {
    const el = document.createElement('div'); el.id = 'nq'; el.className = 'nq'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Note ändern'); checkBox().append(el); document.body.classList.add('nq-on');
    nq = { el, at: '', base: JSON.stringify(editor.sc) }; el.onclick = nqClick;
    // free to move by its head line
    el.addEventListener('pointerdown', (e) => {
      if (scanChk || !e.target.closest('.nq-h') || e.target.closest('button')) return; const r = el.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top; e.preventDefault();
      const mv = (m) => { nq && (nq.moved = true); el.style.cssText = `left:${Math.max(4, Math.min(innerWidth - r.width - 4, m.clientX - dx))}px;top:${Math.max(4, Math.min(innerHeight - 60, m.clientY - dy))}px;right:auto;bottom:auto`; }, up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
      addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    });
  }
  if (pre != null && nq.pre == null) nq.undo = [];
  nq.pre = pre; nq.issue = issue; nq.ni = null; nq.tri = false; if (dock || pre != null || !plaus) nq.dock = dock; document.body.classList.toggle('nq-dock', !!nq.dock); chkLook();
  if (pre == null) editor.selByUser = true; else { const e = nqEv(); if (!e.rest) editor.audition(e.n.map((n) => n.m), 0.4); }
  nqSync(true);
}
// shows the selected note; also called when the selection or the note changes in another way
function nqSync(place = false) {
  if (!nq) return; const e = nqEv(), P = nq.pre != null, D = nq.draft;
  if (!inCheck() || !e || editor.play || (P && editor.isPerc())) { nqClose(false); return; }
  const beat = editor.isPerc(), clap = beat && !!(editor.staves[editor.staff] || {}).one, tone = (q) => (beat ? (clap ? 'Klatschen' : (drumOf(q.m) || {}).short || String(q.m)) : nqName(q)); // a line to clap on or drums: only the rhythm counts, no pitch
  const { L, m } = P ? { L: null, m: -1 } : D ? { L: edLayout(editor.sc), m: D.m } : nqBar(), one = D ? (e.n[D.ni] ? D.ni : null) : P ? (e.n[nq.ni] ? nq.ni : null) : editor.msel.length === 1 && editor.msel[0].ei === editor.sel ? editor.msel[0].ni : null, at = D ? `${D.gi}:${D.v}:${D.a + D.i}` : `${editor.staff}:${editor.voice}:${nqAt()}`, off = D ? takt.over(D) : 0, wait = D && !off ? nqWait() : null;
  const R = D && D.r ? takt.span(D) : null, many = R ? R[1] - R[0] + 1 : 0; if (!P) chkSync(m);
  const n = e.rest ? null : e.n[one ?? 0], F = editor.fifthsHere(), alt = n ? spell(n.m, F, n.p || 0).alter : null, same = one != null || e.rest || e.n.length === 1;
  const b = (a, t, tip, on = false, cls = '') => `<button data-q="${a}" title="${tip}" aria-label="${tip}" class="${on ? 'on ' : ''}${cls}">${t}</button>`;
  // the value the triplet of this note is made of (a third of the group)
  let triBase = null; if (D) triBase = e.tup ? e.d : null; else if (!P && e.tup === true) { const g = tupGroups(editor.ev), l = editor.ev; let i = editor.sel, j = i; while (i > 0 && !(g[i] && g[i].start)) i--; while (l[j + 1] && !(g[j] && g[j].stop)) j++; const s = l.slice(i, j + 1).reduce((n, q) => n + (q.gr ? 0 : evLen(q)), 0) / 2; triBase = { 96: 'h', 48: 'q', 24: 'e', 12: 's' }[Math.round(s)] || null; }
  const bow = P || D || e.rest ? null : editor.bowAt(), vx = P ? 0 : D ? (D.oth || []).length : editor.besides();
  const html = `<div class="nq-h"><button data-q="prev" title="Vorige Note" aria-label="Vorige Note">${ico('left')}</button><b>${R ? (many === 1 ? '1 gewählt' : many + ' gewählt') : e.rest ? (e.hid ? 'Leerstelle' : 'Pause') : esc((one != null ? [n] : e.n).map(tone).join(' '))}</b><span class="muted small">${P ? `${nq.pre + 1} von ${editor.pre.ev.length} · Vor-Eingabe` : `Takt ${measNo(L || edLayout(editor.sc), m)} · ${esc(editor.staffLabel(editor.staff))}`}</span>${P ? '' : tmPill('q', m) + chkSheetBtn('q')}<button data-q="next" title="Nächste Note" aria-label="Nächste Note">${ico('right')}</button><button data-q="x" title="Schließen" aria-label="Schließen">${ico('x')}</button></div>`
    + (nq.issue ? `<div class="nq-q">${esc((plaus && plaus.help && plaus.help(nq.issue).tip) || nq.issue.msg)}</div>` : '') + `<canvas class="pl-pic hidden" title="So steht es auf dem Blatt. Verschieben und mit zwei Fingern oder dem Mausrad vergrößern"></canvas>${P ? '' : '<div class="nq-bar" title="Tippe eine Note an"></div>'}`
    + (wait ? `<div class="nq-fit"><b>Die andere Stimme: ${esc(takt.says(takt.over(wait)))}</b>${b('drop', 'Zurücksetzen', 'Den Takt so lassen, wie er war')}</div>` : '') + (off ? `<div class="nq-fit"><b>${esc(takt.says(off))}</b>${takt.canFit(D) ? b('fit', off < 0 ? 'Mit Pause auffüllen' : 'Pause am Ende kürzen', off < 0 ? 'Eine Pause ans Ende des Taktes' : 'Die Pause am Ende des Taktes gibt den Platz her') : ''}${b('drop', 'Zurücksetzen', 'Den Takt so lassen, wie er war')}</div>` : '')
    + (R ? `<div class="nq-q">${many === 1 ? 'Tippe auf die letzte Note, die dazugehören soll. Auch die Pfeile oben erweitern.' : 'Alles hier gilt für die gewählten Noten zusammen.'}</div>` : '')
    + (!R && !e.rest && e.n.length > 1 ? `<div class="nq-r nq-ch">${b('all', 'Akkord', 'Alle Töne des Akkords', one == null)}${e.n.map((q, i) => b('n:' + i, esc(tone(q)), 'Nur diesen Ton', one === i)).join('')}</div>` : '')
    + (beat ? '' : R ? `<div class="nq-r">${b('down', ico('down'), 'Tiefer')}${b('up', ico('up'), 'Höher')}</div>` : e.rest ? '' : `<div class="nq-r">${b('down', ico('down'), 'Tiefer')}${b('up', ico('up'), 'Höher')}${b('acc:-1', '♭', 'Mit b', same && alt === -1, 'ac')}${b('acc:0', '♮', 'Ohne Vorzeichen', same && alt === 0, 'ac')}${b('acc:1', '♯', 'Mit Kreuz', same && alt === 1, 'ac')}</div>`)
    + `<div class="nq-r nq-dur">${NQ_DUR.map((d) => b('d:' + d, noteIcon(d), (DURS.find((x) => x.id === d) || {}).name || d, !R && e.d === d)).join('')}${b('dot', '<i class="nq-dot"></i>', 'Punktiert', !R && !!e.dots)}${P || R ? '' : b('tri', '3', 'Triole: Notenwert wählen', e.tup === true || !!nq.tri)}</div>`
    + (!P && !R && (e.tup === true || nq.tri) ? `<div class="nq-r nq-tri"><span>Triole</span>${['h', 'q', 'e', 's'].map((d) => b('t3:' + d, `${noteIcon(d)}<sup>3</sup>`, `${{ h: 'Halbe', q: 'Viertel', e: 'Achtel', s: 'Sechzehntel' }[d]}triole`, triBase === d)).join('')}${b('t3:', 'keine', 'Keine Triole')}</div>` : '')
    + (bow ? `<div class="nq-r nq-tri"><span>Bogen</span>${b('bow:-1', '‹ kürzer', 'Bindebogen eine Note kürzer')}${b('bow:1', 'länger ›', 'Bindebogen eine Note länger')}</div>` : '')
    + '<div class="nq-two">' + (P ? '' : `<div class="nq-r nq-t nq-dup">${b('multi', `${ico('layers')} Mehrere`, 'Mehrere Noten oder Akkorde nebeneinander wählen', !!R)}${b('dup:-1', 'Kopie davor', many > 1 ? 'Die gewählten Noten davor noch einmal' : 'Dieselbe Note davor noch einmal')}${b('dup:1', 'Kopie danach', many > 1 ? 'Die gewählten Noten danach noch einmal' : 'Dieselbe Note danach noch einmal')}</div>`)
    + `<div class="nq-r nq-mv">${b('mv:-1', `${ico('left')} Nach vorn`, 'Im Takt nach vorn, tauscht mit der Note oder Pause davor')}${b('mv:1', `Nach hinten ${ico('right')}`, 'Im Takt nach hinten, tauscht mit der Note oder Pause danach')}</div></div>`
    + `<div class="nq-r nq-t">${b('rest', e.rest ? 'Als Note' : 'Als Pause', e.rest ? 'Pause in eine Note umwandeln' : 'Note in eine Pause umwandeln')}${e.rest || P || R || beat ? '' : b('tie', 'Haltebogen', 'Haltebogen zur nächsten Note', !!e.tie) + (D ? '' : b('bow', 'Bindebogen', bow ? 'Bindebogen entfernen' : 'Bindebogen zur nächsten Note', !!bow))}${e.rest || R || beat ? '' : b('tone', '+ Ton', 'Einen Ton dazu (Akkord), danach mit den Pfeilen verschieben')}${P || (e.rest && !R) ? b('ins', '+ Note', 'Noch eine Note danach') : ''}${R ? '' : b('insr', '+ Pause', 'Eine Pause davor')}${vx && !R ? b('join', 'Eine Stimme', 'Der Takt hat nur eine Stimme: alle Noten in der Reihenfolge vom Blatt hintereinander') + b('vdel', 'Stimme weg', 'Diese ganze Stimme aus dem Takt nehmen, die andere bleibt', false, 'warn') : ''}</div>`
    // always in view at the lower edge
    + `<div class="nq-r nq-f">${b('undo', ico('undo'), 'Rückgängig')}${b('del', one != null && e.n.length > 1 ? 'Ton weg' : 'Entfernen', one != null && e.n.length > 1 ? 'Nur diesen Ton löschen' : vx ? 'Entfernen, die andere Stimme bleibt, wo sie ist' : 'Entfernen, der Rest des Taktes rückt nach', false, 'warn')}${P ? '' : off || wait ? '<button class="nq-wait" disabled title="Erst muss der Takt aufgehen">Fertig</button>' : b('x', 'Fertig', 'Fertig, weiter mit der Prüfung', true)}</div>`;
  if (html !== nq.html || nq.pic !== at + ':' + e.sx) {
    nq.el.classList.toggle('loose', !!off || !!wait); nq.html = html; nq.pic = at + ':' + e.sx; nq.el.innerHTML = html; const pic = nq.el.querySelector('canvas'); if (!P && plausPic(pic, { m, gi: editor.staff }, e.sx)) pic.classList.remove('hidden');
  }
  if (D) nqDraw(D, one); else if (!P) { const box = nq.el.querySelector('.nq-bar'), c = '#7468ff'; barDraw(box, { gi: editor.staff, m }, [...editor.marks.filter((q) => q.ei !== editor.sel || q.gi !== editor.staff), { gi: editor.staff, v: editor.voice, ei: editor.sel, ...(one != null && e.n.length > 1 ? { ni: one } : {}), color: c }]); }
  // tapped in the window itself: it stays where it is, only never below the edge
  if (place || nq.at !== at) { nq.at = at; if (!nq.moved && !nq.still) nqPlace(); } nq.still = false;
  if (!scanChk && !nq.dock && innerWidth > 700) requestAnimationFrame(() => { if (!nq) return; const r = nq.el.getBoundingClientRect(); if (r.bottom > innerHeight - 8 && r.height) { nq.el.style.top = `${Math.max(8, innerHeight - 8 - r.height)}px`; nq.el.style.bottom = 'auto'; } });
}
// a bar that does not add up yet: drawn from the draft, a tap picks another note of it
function nqDraw(D, one) {
  const box = nq.el.querySelector('.nq-bar'); if (!box) return;
  import('./barview.js').then((B) => { if (!nq || nq.draft !== D) return; const pic = takt.picture(editor.sc, D, nq.side), dv = pic.draftVoice; B.drawBar(box, pic, { gi: 0, m: 0, marks: D.r ? D.ev.flatMap((_, i) => (i >= takt.span(D)[0] && i <= takt.span(D)[1] ? [{ gi: 0, v: dv, ei: i, color: '#7468ff' }] : [])) : [{ gi: 0, v: dv, ei: D.i, ...(one != null && D.ev[D.i].n.length > 1 ? { ni: one } : {}), color: '#7468ff' }], tap: (q) => { if (!nq || nq.draft !== D) return; if (q.v !== dv) { nqOther(D, pic.voiceOf[q.v], q.ei, q.ni, pic.idx); return; } if (!D.ev[q.ei]) return; if (D.r) takt.reach(D, q.ei); else { D.i = q.ei; D.ni = q.ni; } nq.still = true; nqHear(); nqSync(); } }); }).catch((e) => console.warn('Takt:', e));
}
// a tap on a note of the other voice while the bar does not add up yet: that voice is worked on, the first one waits as it is
function nqOther(D, w, ei, ni, idx) {
  if (w == null) return; const S = nq.side || (nq.side = {}); let N = S[w]; if (!N) { const l = editor.list(D.gi, w), L = edLayout(editor.sc), q = (L.pv[w][D.gi] || []).find((z) => z.first && L.measAt(z.t + 0.01) === D.m); if (!q) return; N = takt.draft(editor.sc, D.gi, w, l, q.ei); if (idx[w]) ei = idx[w][ei] - N.a; }
  if (!N.ev[ei]) return; delete S[w]; S[D.v] = D; takt.single(D); N.i = ei; N.ni = ni; nqLoose(N); nqHear(); nqSync();
}
const nqWait = () => Object.values((nq && nq.side) || {}).find((d) => takt.over(d)), nqOver = () => (nq.draft && takt.over(nq.draft)) || (nqWait() && takt.over(nqWait())) || 0;
const nqHear = () => { const q = nqEv(), i = nq.draft ? nq.draft.ni : nq.ni; if (q && !q.rest) editor.audition((i != null && q.n[i] ? [q.n[i]] : q.n).map((n) => n.m), 0.4); };
// until it adds up the bar is orange in the piece, too
function nqLoose(D) {
  nq.draft = D; if (!D) nq.side = null; const keep = nq.marks || (nq.marks = editor.marks);
  editor.marks = D && takt.over(D) ? [...keep.filter((q) => q.gi !== D.gi || (q.v || 0) !== D.v || q.ei < D.a || q.ei >= D.z), ...Array.from({ length: D.z - D.a }, (_, i) => ({ gi: D.gi, v: D.v, ei: D.a + i, color: '#e58a00' }))] : keep; if (!D) nq.marks = null;
}
const NQ_LOOSE = ['d', 'dot', 't3', 'ins', 'insr', 'del', 'multi', 'dup'];
// changes that can alter the length of the bar. true: done here
function nqDraft(a, v, e) {
  let D = nq.draft; const F = editor.fifthsHere(), H = { move: (m, n) => editor.shiftM(m, n, F), acc: (n, k) => editor.accOn(n, k), ref: () => editor.refPitch() };
  if (!D) {
    if (!NQ_LOOSE.includes(a) || e.gr || (a === 't3' && !v && !e.tup) || (e.tup && e.tup !== true && a !== 'multi' && a !== 'dup')) return false; const s = editor.msel.length === 1 && editor.msel[0].ei === editor.sel ? editor.msel[0].ni : null;
    if (a === 'del' && s != null && e.n.length > 1) return false;
    editor.oneVoice(); D = takt.draft(editor.sc, editor.staff, editor.voice, editor.ev, editor.sel); D.ni = s ?? null;
  }
  if (a === 'drop') { nqLoose(null); editor.render(); return true; }
  if (a === 'multi') {
    if (!D.r) takt.reach(D, D.i); else takt.single(D);
    nqLoose(D.r || D.undo.length ? D : null); editor.render(); return true;
  }
  if (a === 'x') { if (!nqOver()) { nqLoose(null); return false; } toast(`${takt.says(nqOver())}. Erst dann ist er fertig, oder mit „Zurücksetzen“ verwerfen.`, 3200); return true; }
  if (a === 'prev' || a === 'next') { let i = D.i + (a === 'next' ? 1 : -1); while (D.ev[i] && D.ev[i].hid) i += a === 'next' ? 1 : -1; if (D.ev[i]) { if (D.r) takt.reach(D, i); else { D.i = i; D.ni = null; } nqHear(); } return true; }
  if (a === 'all' || a === 'n') { D.ni = a === 'n' ? +v : null; nqHear(); return true; }
  if (a === 'tri') { nq.tri = !(nq.tri || e.tup); if (!e.tup) return true; a = 't3'; v = ''; nq.tri = false; }
  if (a === 'undo' && !D.undo.length) { const back = D.r; nqLoose(null); if (back) editor.undo(); else editor.render(); return true; }
  const w = takt.apply(D, a, v, H); if (w) toast(w, 2500); if (a === 't3') nq.tri = false;
  if (!takt.over(D) && !nqWait()) { // it adds up: into the piece
    const same = JSON.stringify(D.ev) === D.old && !D.wipe, side = Object.values(nq.side || {}).filter((d) => JSON.stringify(d.ev) !== d.old); nqLoose(null); side.forEach((d) => editor.replaceBar(d)); if (same && side.length) { editor.staff = D.gi; editor.voice = D.v; editor.sel = D.a + D.i; } if (same) editor.render(); else if (!editor.replaceBar(D)) { toast('Der Takt wurde inzwischen anders geändert.', 2500); editor.render(); return true; }
    if (D.r) { const N = takt.draft(editor.sc, D.gi, D.v, editor.list(D.gi, D.v), D.a + D.i); Object.assign(N, { r: D.r, anc: D.anc }); nqLoose(N); } // the choice stays for the next step
  } else { const neu = nq.draft !== D; nqLoose(D); if (neu) editor.render(); }
  if (a !== 'del' && a !== 'undo' && a !== 'fit') nqHear(); return true;
}
// beside the note on large screens, at the lower edge on phones; the note itself stays visible
function nqPlace() {
  requestAnimationFrame(() => {
    if (scanChk) return; const r = nq && editor.selRect(nqAt()); if (!nq) return; const el = nq.el, w = el.offsetWidth, h = el.offsetHeight, s = $('edSheet');
    if (nq.dock && innerWidth > 700) { el.style.cssText = ''; return; }
    if (innerWidth <= 700) { el.style.cssText = ''; if (r) { const c = s.getBoundingClientRect(), low = Math.min(c.bottom, innerHeight - h - 12) - 46; if (r.bottom > low || r.top < c.top + 40) s.scrollTop += r.top - Math.max(c.top + 50, Math.min(low - 60, (c.top + low) / 2)); } return; }
    if (!r) { el.style.cssText = 'right:16px;bottom:16px;left:auto;top:auto'; return; }
    const gap = 60, x = Math.max(8, Math.min(innerWidth - w - 8, r.x - w / 2)); let y = r.bottom + gap, X = x;
    if (y + h > innerHeight - 8) y = r.top - gap - h; if (y < 8) { y = Math.max(8, Math.min(innerHeight - h - 8, r.top - h / 2)); X = r.x + 70 + w < innerWidth ? r.x + 70 : Math.max(8, r.x - 70 - w); }
    el.style.cssText = `left:${Math.round(X)}px;top:${Math.round(y)}px;right:auto;bottom:auto`;
  });
}
function nqClick(ev) {
  const b = ev.target.closest('[data-q]'); if (!b || !nq) return; let [a, v] = b.dataset.q.split(':'), e = nqEv(); if (!e) return;
  if (nq.pre != null) { nqPre(a, v, e); return; }
  if (a === 'time') { if (nq.draft && nqOver()) { toast('Erst muss der angefangene Takt aufgehen. Oder mit „Zurücksetzen“ verwerfen.', 2800); return; } const q = nqBar(); tmOpen(q.m, editor.staff); return; }
  if (a === 'sheet') { const L = edLayout(editor.sc); chkSheet(L.measAt(Math.max(0, editor.timeOf(editor.staff, editor.sel - 1, editor.voice)))); return; }
  editor.selByUser = true; engine.init();
  if (a === 'join') {
    if (plaus) plaus.dirty = true; if (nq.draft && !nq.draft.undo.length && !nq.side) nqLoose(null); if (nq.draft) { toast('Erst muss der angefangene Takt aufgehen. Oder mit „Zurücksetzen“ verwerfen.', 2800); return; }
    const J = takt.joined(editor.sc, editor.staff, editor.voice, editor.sel); if (!J) { toast('In diesem Takt gibt es nur eine Stimme.', 2200); return; } if (takt.over(J)) nqLoose(J); else editor.replaceBar(J); editor.render(); nqSync(); return;
  }
  if (a === 'vdel') { if (nq.draft) nqLoose(null); if (plaus) plaus.dirty = true; if (!editor.dropBarVoice()) toast('In diesem Takt gibt es nur eine Stimme.', 2200); nqSync(); return; }
  if (nq.draft || NQ_LOOSE.includes(a) || (a === 'tri' && e.tup === true)) { if (plaus) plaus.dirty = true; if (a === 'tri' && !nq.draft) { a = 't3'; v = ''; nq.tri = false; } if (nqDraft(a, v, e)) { nqSync(); return; } }
  if (a === 'multi' || a === 'dup') { toast('Bei Vorschlagsnoten geht das nicht.', 2200); return; }
  if (a === 'x') { nqClose(); return; }
  if (a === 'prev' || a === 'next') { let i = editor.sel + (a === 'next' ? 1 : -1); while (editor.ev[i] && editor.ev[i].hid) i += a === 'next' ? 1 : -1; if (i < 0 || i >= editor.ev.length) return; editor.msel = []; editor.anchor = null; editor.sel = i; editor.marks = []; editor.render(); editor.notify(); const q = editor.selEv(); if (!q.rest) editor.audition(q.n.map((n) => n.m), 0.4); return; }
  if (a === 'all') { editor.msel = []; editor.render(); editor.notify(); editor.audition(e.n.map((n) => n.m), 0.4); return; }
  if (a === 'n') { editor.setMulti([{ gi: editor.staff, v: editor.voice, ei: editor.sel, ni: +v }]); editor.audition([e.n[+v].m], 0.4); return; }
  if (plaus) plaus.dirty = true;
  if (a === 'up' || a === 'down') editor.stepSel(a === 'up' ? 1 : -1);
  else if (a === 'acc') editor.setAcc(+v);
  else if (a === 'd') { if (e.d !== v) editor.setDur(v); }
  else if (a === 'dot') { editor.cur.dots = e.dots || 0; editor.toggleDot(); }
  else if (a === 'tri') { nq.tri = !(nq.tri || e.tup === true); if (e.tup === true) editor.tripletOf(''); }
  else if (a === 't3') { if (v || e.tup) { const w = editor.tripletOf(v); if (w) toast(w, 2800); } nq.tri = false; }
  else if (a === 'bow') { const w = editor.bow(+v || 0); if (w) toast(w, 2500); }
  else if (a === 'tie') { const nx = editor.ev[editor.sel + 1]; if (!e.tie && !(nx && !nx.rest && e.n.every((n) => nx.n.some((q) => q.m === n.m)))) toast('Ein Haltebogen braucht danach dieselbe Note.', 2500); else editor.toggleTie(); }
  else if (a === 'rest') editor.toRest();
  else if (a === 'tone') { const top = e.n[e.n.length - 1], F = editor.fifthsHere(); const t = editor.shiftM(top.m, 2, F); if (editor.addToChord(t)) editor.setMulti([{ gi: editor.staff, v: editor.voice, ei: editor.sel, ni: editor.selEv().n.findIndex((n) => n.m === t) }]); }
  else if (a === 'ins') { if (!editor.insertNext()) toast('Der Takt ist voll. Kürze zuerst eine Note oder entferne eine.', 3000); }
  else if (a === 'insr') { if (!editor.insertRestBefore()) toast('Der Takt ist voll. Kürze zuerst eine Note oder entferne eine.', 3000); }
  else if (a === 'mv') { const w = editor.moveInBar(+v); if (w) toast(w, 2500); }
  else if (a === 'del') { if (editor.msel.length === 1 && editor.msel[0].ni != null && e.n.length > 1) { editor.del(); editor.msel = []; editor.render(); editor.notify(); } else editor.removeShift(); }
  else if (a === 'undo') editor.undo();
  nqSync();
}
// the same buttons for a note of the pre-entry
function nqPre(a, v, e) {
  engine.init(); const P = editor.pre, F = editor.fifthsHere(), hear = () => { const q = nqEv(); if (q && !q.rest) editor.audition((nq.ni != null && q.n[nq.ni] ? [q.n[nq.ni]] : q.n).map((n) => n.m), 0.4); };
  if (a === 'x') { nqClose(); return; }
  if (a === 'prev' || a === 'next') { const i = nq.pre + (a === 'next' ? 1 : -1); if (P.ev[i]) { nq.pre = i; nq.ni = null; nqSync(true); hear(); } return; }
  if (a === 'all' || a === 'n') { nq.ni = a === 'n' ? +v : null; nqSync(); hear(); return; }
  if (a === 'undo') { const u = nq.undo.pop(); if (u) { P.ev.splice(0, P.ev.length, ...u.ev); nq.pre = u.i; nq.ni = null; } }
  else {
    nq.undo.push({ i: nq.pre, ev: JSON.parse(JSON.stringify(P.ev)) }); const ns = nq.ni != null && e.n[nq.ni] ? [e.n[nq.ni]] : e.n, sort = () => { const t = nq.ni != null ? ns[0] : null; e.n.sort((x, y) => x.m - y.m); if (t) nq.ni = e.n.indexOf(t); };
    if (a === 'up' || a === 'down') { const dir = a === 'up' ? 1 : -1; if (ns.length === 1 && e.n.length > 1) { takt.stepTone(ns[0], e.n, dir, (m, d) => editor.shiftM(m, d, F)); ns[0].p = 0; } else ns.forEach((n) => { n.m = editor.shiftM(n.m, dir, F); n.p = 0; }); sort(); }
    else if (a === 'acc') { ns.forEach((n) => editor.accOn(n, +v)); sort(); }
    else if (a === 'd') { e.d = v; e.dots = 0; }
    else if (a === 'dot') e.dots = e.dots || e.d === 'x' ? 0 : 1;
    else if (a === 'rest') { e.rest = !e.rest; e.n = e.rest ? [] : [{ m: editor.refPitch(), p: 0 }]; delete e.tie; nq.ni = null; }
    else if (a === 'tone') { const n = { m: editor.shiftM(e.n[e.n.length - 1].m, 2, F), p: 0 }; e.n.push(n); nq.ni = e.n.length - 1; }
    else if (a === 'ins') { P.ev.splice(nq.pre + 1, 0, JSON.parse(JSON.stringify(e))); nq.pre++; nq.ni = null; }
    else if (a === 'insr') { P.ev.splice(nq.pre, 0, { d: e.d, dots: e.dots || 0, rest: true, n: [] }); nq.ni = null; }
    else if (a === 'mv') { const j = nq.pre + +v; if (!P.ev[j]) { nq.undo.pop(); return; } P.ev.splice(nq.pre, 1); P.ev.splice(j, 0, e); nq.pre = j; }
    else if (a === 'del') {
      if (nq.ni != null && e.n.length > 1) { e.n.splice(nq.ni, 1); nq.ni = null; }
      else { P.ev.splice(nq.pre, 1); nq.pre = Math.min(nq.pre, P.ev.length - 1); nq.ni = null; if (!P.ev.length) { nqClose(false); editor.preClear(); return; } }
    }
  }
  const o = P.ev[nq.pre - 1]; if (o && o.tie) { const q = P.ev[nq.pre]; if (q.rest || !q.n.some((n) => o.n.some((z) => z.m === n.m))) delete o.tie; }
  const c = P.ev[nq.pre], z = P.ev[nq.pre + 1]; if (c.tie && (!z || z.rest || !z.n.some((n) => c.n.some((y) => y.m === n.m)))) delete c.tie;
  if (a !== 'del' && a !== 'undo') hear();
  editor.render(); renderPre(); nqSync();
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nq) { nqClose(); e.stopPropagation(); e.preventDefault(); } }, true);
$('eaCheck').onclick = () => {
  const is = satzCheck(editor.sc);
  $('eaCheckSum').textContent = is.length ? `${is.length} Hinweise` : 'Keine Probleme gefunden ✓';
  showIssues($('eaIssues'), is, /range|space/);
};
// ----- percussion: one bar as a grid, the row names are pads -----
const drumPats = () => (Array.isArray(settings.drumPat) ? settings.drumPat : []);
const drumLists = () => {
  $('drGroove').innerHTML = '<option value="">Rhythmus …</option>' + Object.entries(GROOVES).map(([k, g]) => `<option value="${k}">${g.name}</option>`).join('') + (drumPats().length ? `<optgroup label="Eigene">${drumPats().map((p, i) => `<option value="own:${i}">${esc(p.name)}</option>`).join('')}</optgroup>` : '');
};
drumLists();
$('drFill').innerHTML = '<option value="">Fill …</option>' + Object.entries(FILLS).map(([k, f]) => `<option value="${k}">${f.name}</option>`).join('');
var drumReady = true; // syncEditorUI may run before this line
let drumKit = null, drumOff = false, drumMeas = 0, drumSig = '', drumPaint = null;
const KIT = [49, 51, 42, 46, 50, 47, 43, 38, 37, 36, 44];
function drumMeasNow() {
  const L = editor.lay || edLayout(editor.sc), e = editor.selEv();
  const t = editor.sel >= 0 ? editor.timeOf(editor.staff, editor.sel, editor.voice) - (e ? 1 : 0) : 0;
  return Math.max(0, L.measAt(Math.max(0, t)));
}
function syncDrums() {
  if (!drumReady) return;
  const on = activeTab === 'edit' && editor.sc && editor.isPerc() && !drumOff;
  $('edDrums').classList.toggle('hidden', !on);
  if ($('app').classList.toggle('drums', !!on) !== syncDrums.was) { syncDrums.was = !!on; requestAnimationFrame(() => window.dispatchEvent(new Event('resize'))); }
  if (!on) { drumSig = ''; return; }
  if (!editor.play && !drumPaint) {
    // follows the selection, but stays where the grid was moved to
    const sel = `${editor.staff}:${editor.voice}:${editor.sel}`;
    if (syncDrums.sel !== sel) { syncDrums.sel = sel; if (!syncDrums.own) drumMeas = drumMeasNow(); syncDrums.own = false; }
  }
  const pic = $('drSet').value === 'pic'; $('drKit').classList.toggle('hidden', !pic); $('drGrid').classList.toggle('hidden', pic);
  if (pic && !drumKit) { drumKit = { flash() {} }; import('./trommel.js').then(({ makeKit }) => { drumKit = makeKit($('drKit'), { hit: (m, v) => { engine.init(); engine.playDrum(m, v, engine.now); drumKit.flash(m); if (editor.play) return; editor.lastDrum = m; editor.noteOn(m); setTimeout(() => editor.noteOff(m), 90); } }); }); }
  const { hits, len, L } = barHits(editor.sc, editor.staff, drumMeas);
  // another bar: the raster its hits need
  if (syncDrums.m !== drumMeas) { syncDrums.m = drumMeas; const fits = (d) => hits.every((h) => h.t % d === 0); if (hits.length && !fits(+$('drDiv').value)) $('drDiv').value = String([12, 16].find(fits) || $('drDiv').value); }
  const div = +$('drDiv').value;
  $('drMeas').textContent = `Takt ${measNo(L, drumMeas)}`;
  const used = new Set(hits.map((h) => (drumOf(h.m) || h).m));
  const all = $('drSet').value === 'all', one = (edLayout(editor.sc).staves[editor.staff].s || {}).one, rows = DRUMS.filter((d) => all || (one ? d.m === 39 || d.m === 36 : KIT.includes(d.m)) || used.has(d.m)); // a line for clapping: only that
  const n = Math.round(len / div), beat = L.mTime[Math.min(drumMeas, L.nMeas - 1)][1] === 8 ? 72 : 48;
  const has = new Map(hits.map((h) => [`${(drumOf(h.m) || h).m}:${Math.round(h.t / div)}`, h])), off = new Set(hits.filter((h) => h.t % div).map((h) => `${(drumOf(h.m) || h).m}:${Math.round(h.t / div)}`));
  const html = rows.map((d) => `<button class="dr-pad${d.foot ? ' foot' : ''}" data-m="${d.m}" title="${d.name}">${d.short}</button>` + Array.from({ length: n }, (_, k) => `<i data-m="${d.m}" data-k="${k}" class="${has.has(d.m + ':' + k) ? 'on' : ''}${off.has(d.m + ':' + k) ? ' off' : ''}${(k * div) % beat === 0 ? ' b' : ''}${drumSign(has.get(d.m + ':' + k))}"></i>`).join('')).join('');
  if (html === drumSig) return;
  drumSig = html;
  $('drGrid').style.gridTemplateColumns = `minmax(84px, max-content) repeat(${n}, minmax(24px, 1fr))`;
  $('drGrid').innerHTML = html;
}
const drumSign = (h) => (!h ? '' : `${h.gh ? ' gh' : ''}${h.acc ? ' acc' : ''}${h.roll ? ' roll' : ''}${h.fl ? ' fl' + h.fl : ''}`);
const drumWay = () => { const w = $('drHow').value; return w === 'acc' ? { acc: 1 } : w === 'gh' ? { gh: 1 } : w === 'roll' ? { roll: 3 } : w ? { fl: +w[2] } : {}; };
function setHits(hits, m = drumMeas) {
  writeBar(editor.sc, editor.staff, m, hits);
  // the cursor stays in this bar
  editor.voice = 0; editor.anchor = null; editor.msel = [];
  const L = edLayout(editor.sc), pc = L.pv[0][editor.staff].filter((q) => q.t < L.mStart[m] + L.mLen[m]);
  editor.sel = pc.length ? pc[pc.length - 1].ei : -1; editor.selByUser = false;
  syncDrums.sel = `${editor.staff}:${editor.voice}:${editor.sel}`;
}
const cellHit = (el, on) => {
  const div = +$('drDiv').value, m = +el.dataset.m, k = +el.dataset.k;
  const same = (h) => (drumOf(h.m) || h).m === m && Math.round(h.t / div) === k;
  const hits = barHits(editor.sc, editor.staff, drumMeas).hits;
  const w = drumWay(), foot = (x) => !!(drumOf(x) || {}).foot;
  if (w.roll && !rollable(m)) delete w.roll;
  if (hits.some(same) === on && !(on && hits.some((h) => same(h) && drumSign(h) !== drumSign(w)))) return false;
  // an accent counts for all that is struck at the same time by the hands
  const rest = hits.filter((h) => !same(h)).map((h) => { if (h.t === k * div && foot(h.m) === foot(m) && h.acc) { h = { ...h }; delete h.acc; } return h; });
  setHits(on ? [...rest, { t: k * div, m, ...w }] : rest);
  el.className = el.className.replace(/ (on|gh|acc|roll|fl\d)\b/g, '') + (on ? ' on' + drumSign(w) : '');
  if (on) engine.playDrum(m, w.gh ? 0.3 : w.acc ? 0.95 : 0.7, engine.now);
  return true;
};
// another way of striking on a cell that is set changes it, the same way again takes it away
const cellOn = (c) => { if (!c.classList.contains('on')) return true; const w = drumWay(); if (w.roll && !rollable(+c.dataset.m)) delete w.roll; return (c.className.match(/ (gh|acc|roll|fl\d)\b/g) || []).join('') !== drumSign(w); };
$('drGrid').addEventListener('pointerdown', (e) => {
  const pad = e.target.closest('.dr-pad');
  engine.init();
  if (pad) {
    // pad: sounds and writes the drum with the chosen note value, together with a held one as a chord
    e.preventDefault();
    const m = +pad.dataset.m;
    editor.lastDrum = m;
    engine.playDrum(m, 0.8, engine.now);
    pad.classList.add('hit'); setTimeout(() => pad.classList.remove('hit'), 120);
    if (editor.play) return;
    editor.noteOn(m); const up = (ev) => { if (ev.pointerId !== e.pointerId) return; editor.noteOff(m); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    return;
  }
  const c = e.target.closest('i[data-k]');
  if (!c || editor.play) return;
  if (e.pointerType === 'touch') { c.dataset.tap = '1'; return; } // a touch may become scrolling
  e.preventDefault();
  editor.snapshot();
  drumPaint = { on: cellOn(c) };
  cellHit(c, drumPaint.on);
});
$('drGrid').addEventListener('pointerover', (e) => { if (drumPaint && e.pointerType === 'mouse' && !e.buttons) { drumPaint = null; editor.changed(); } const c = drumPaint && e.target.closest('i[data-k]'); if (c) cellHit(c, drumPaint.on); });
$('drGrid').addEventListener('click', (e) => { const c = e.target.closest('i[data-tap]'); if (!c) return; delete c.dataset.tap; if (editor.play) return; editor.snapshot(); cellHit(c, cellOn(c)); editor.changed(); });
addEventListener('pointerup', () => { if (drumPaint) { drumPaint = null; editor.changed(); } });
const drumGo = (d) => { drumMeas = Math.max(0, Math.min(drumMeas + d, edLayout(editor.sc).nMeas)); syncDrums.own = true; syncDrums(); syncDrums.own = false; };
$('drPrev').onclick = () => drumGo(-1);
$('drNext').onclick = () => drumGo(1);
$('drDiv').value = '12';
$('drDiv').onchange = $('drSet').onchange = () => syncDrums();
// raster that shows the hits of a pattern
const drumRaster = (hits) => { const d = [12, 16].find((x) => hits.every((h) => h.t % x === 0)); if (d && !hits.every((h) => h.t % +$('drDiv').value === 0)) $('drDiv').value = String(d); };
const patHits = (g, len) => { if (!g.startsWith('own:')) return grooveHits(g, len); const p = drumPats()[+g.slice(4)]; if (!p) return []; const out = []; for (let k = 0; k * p.len < len; k++) p.hits.forEach((h) => { const t = h.t + k * p.len; if (t < len) out.push({ ...h, t }); }); return out; };
$('drGroove').onchange = () => {
  const g = $('drGroove').value; $('drGroove').value = '';
  if (!g || editor.play) return;
  syncDrums.m = drumMeas;
  const hits = patHits(g, barHits(editor.sc, editor.staff, drumMeas).len);
  editor.snapshot(); drumRaster(hits); setHits(hits); editor.changed();
};
$('drFill').onchange = () => {
  const f = $('drFill').value; $('drFill').value = '';
  if (!f || editor.play) return;
  syncDrums.m = drumMeas;
  const { hits, len, L } = barHits(editor.sc, editor.staff, drumMeas), H = fillHits(hits, f, len);
  editor.snapshot(); drumRaster(H);
  if (drumMeas + 1 < L.nMeas) { const nx = barHits(editor.sc, editor.staff, drumMeas + 1).hits; if (nx.length) writeBar(editor.sc, editor.staff, drumMeas + 1, crashIn(nx)); }
  setHits(H); editor.changed();
};
const drumMore = {
  copy() {
    const { hits, len, L } = barHits(editor.sc, editor.staff, drumMeas);
    if (!hits.length) { toast('Dieser Takt ist leer.', 1500); return; }
    const rest = L.nMeas - drumMeas - 1;
    libDialog('Takt weiter kopieren', `<label>In wie viele folgende Takte? <input id="drN" type="number" min="1" max="200" value="${rest > 0 ? rest : 7}"></label>
      <label>Dazwischen ein Fill <select id="drEv"><option value="0">keins</option><option value="2">jeden 2. Takt</option><option value="4">jeden 4. Takt</option><option value="8">jeden 8. Takt</option></select></label>
      <label>Welches Fill <select id="drFi">${Object.entries(FILLS).map(([k, f]) => `<option value="${k}"${k === 'halb' ? ' selected' : ''}>${f.name}</option>`).join('')}</select></label>
      <p class="muted small">Was dort im Schlagzeug steht, wird ersetzt. Nach einem Fill beginnt der nächste Takt mit einem Becken.</p>`, (d) => {
      const v = Math.min(200, Math.round(+d.querySelector('#drN').value || 0)), ev = +d.querySelector('#drEv').value, fi = d.querySelector('#drFi').value;
      if (v < 1) return false;
      const m0 = drumMeas, isFill = (k) => ev && k % ev === ev - 1; // counted from the bar that is copied
      editor.snapshot();
      for (let k = 1; k <= v; k++) { const H = isFill(k - 1) ? crashIn(hits.map((h) => ({ ...h }))) : hits.map((h) => ({ ...h })); writeBar(editor.sc, editor.staff, m0 + k, isFill(k) ? fillHits(H, fi, len) : H); }
      editor.changed(); toast(`In ${v} ${v === 1 ? 'Takt' : 'Takte'} kopiert`, 1500); return true;
    });
  },
  clear() { editor.snapshot(); setHits([]); editor.changed(); },
  hands(h) {
    const ev = editor.selEv(), n = editor.setSticking && editor.selEv() ? editor.setSticking(h) : null;
    if (!ev || n === null) toast('Erst Noten oder Takte im Blatt auswählen', 1800);
  },
  keep() {
    const { hits, len } = barHits(editor.sc, editor.staff, drumMeas);
    if (!hits.length) { toast('Dieser Takt ist leer.', 1500); return; }
    libDialog('Takt als eigenen Rhythmus merken', `<label>Name <input id="drNm" maxlength="40" value="Rhythmus ${drumPats().length + 1}"></label>`, (d) => {
      const name = d.querySelector('#drNm').value.trim(); if (!name) return false;
      settings.drumPat = [...drumPats(), { name, len, hits: hits.map(({ v, ...h }) => h) }].slice(-60); saveSettings(); drumLists(); toast(`„${name}“ steht jetzt unter „Rhythmus“ ganz unten.`, 2200); return true;
    });
  },
  drop() {
    libDialog('Eigene Rhythmen löschen', drumPats().map((p, i) => `<label class="sw"><input type="checkbox" value="${i}"> ${esc(p.name)}</label>`).join(''), (d) => {
      const out = new Set([...d.querySelectorAll('input:checked')].map((x) => +x.value)); settings.drumPat = drumPats().filter((_, i) => !out.has(i)); saveSettings(); drumLists(); return true;
    });
  },
};
$('drMore').onclick = (e) => { if (editor.play) return; popMenu(e.currentTarget, ['Takt', ['copy', 'Takt weiter kopieren …', '', () => drumMore.copy()], ['trash', 'Takt leeren', '', () => drumMore.clear()], ['pin', 'Als eigenen Rhythmus merken …', '', () => drumMore.keep()], ...(drumPats().length ? [['trash', 'Eigene Rhythmen löschen …', '', () => drumMore.drop()]] : []),
  'Hände (ausgewählte Noten)', ['pen', 'R und L verteilen', '', () => drumMore.hands('auto')], ['pen', 'R (rechts)', '', () => drumMore.hands('R')], ['pen', 'L (links)', '', () => drumMore.hands('L')], ['x', 'R und L entfernen', '', () => drumMore.hands('')]]); };
$('drX').onclick = () => { drumOff = true; syncDrums(); toast('Klaviatur statt Raster. Zurück über Suchen → „Schlagzeug-Raster“', 2600); };
syncDrums();
// ----- harmonic analysis -----
var anaT = 0, anaOn = null; // the piece the list belongs to
if (settings.anaMode) $('eaAnaMode').value = settings.anaMode;
function anaItems(A, mode) {
  const nm = settings.naming === 'en' ? 'en' : 'de';
  return mode === 'none' ? null : mode === 'deg' ? degrees(A, editor.sc, editor.sc.ana && editor.sc.ana.gi != null ? editor.sc.ana.gi : editor.staff) : anaLabels(A, mode, nm);
}
function anaGo(fresh = true) {
  const mode = fresh ? $('eaAnaMode').value : (editor.sc.ana || {}).mode || 'none';
  if (fresh) { settings.anaMode = mode; saveSettings(); }
  const A = analyse(editor.sc), box = $('eaAna');
  if (!A) { box.innerHTML = '<span class="muted small">Noch keine Noten zum Analysieren.</span>'; if (editor.sc.ana) { delete editor.sc.ana; editor.changed(); } return; }
  anaOn = editor.storeKey;
  const nm = settings.naming === 'en' ? 'en' : 'de', before = JSON.stringify(editor.sc.ana || null);
  if (fresh && mode === 'deg') editor.sc.ana = { mode, gi: editor.staff };
  const items = anaItems(A, mode);
  if (items) editor.sc.ana = { mode, ...(mode === 'deg' ? { gi: editor.sc.ana.gi } : {}), items }; else delete editor.sc.ana;
  if (JSON.stringify(editor.sc.ana || null) !== before) { editor.save(); editor.render(); }
  $('eaAnaOff').classList.toggle('hidden', !editor.sc.ana);
  const kn = (k, f) => anaKey(k, nm, f), T = (m) => `Takt ${measNo(A.L, m)}`;
  const go = (t, h, c = '') => `<button class="ea-issue ${c}" data-t="${t}">${h}</button>`;
  box.innerHTML = `<h5>${A.keys.length > 1 ? 'Tonarten und Modulationen' : 'Tonart'}</h5>` + A.keys.map((k, i) => go(k.t, `<b>${kn(k.k, k.f)}</b> ab ${T(k.m)}${i ? ` · ${relation(A.keys[0].k, k.k)}` : ''}`, 'ton')).join('')
    + `<h5>Kadenzen</h5>` + (A.cadences.map((c) => go(c.t, `<b>${c.type}</b>${c.add ? ` (${c.add})` : ''} · ${T(c.m)} · ${esc(c.from)} – ${esc(c.to)} in ${kn(c.k, c.f)}`, 'cad')).join('') || '<span class="muted small">Keine gefunden.</span>')
    + `<h5>Akkorde</h5><div class="ea-chl">${A.chords.slice(0, 400).map((c, i) => `${!i || A.chords[i - 1].m !== c.m ? `<i>${measNo(A.L, c.m)}</i>` : ''}<button data-t="${c.t}" title="${esc(c.roman)} · ${esc(c.func)}">${esc(chordText(c, nm))}<small>${esc(c.roman)}</small></button>`).join('')}</div>`;
  box.onclick = (e) => {
    const b = e.target.closest('[data-t]'); if (!b) return;
    const t = +b.dataset.t, q = editor.lay && editor.lay.pv[0][editor.staff].find((x) => x.t <= t && x.t + x.len > t);
    if (!q) return;
    editor.voice = 0; editor.sel = q.ei; editor.anchor = null; editor.msel = []; editor.selByUser = true; editor.render(); editor.scrollToSel(); syncEditorUI();
    const c = A.chords.find((x) => x.t === t); if (c && !editor.play) editor.audition(chordTones(c.ch), 0.9);
  };
}
const relation = (a, b) => { const d = (((b % 12) - (a % 12)) % 12 + 12) % 12, ma = a > 11, mb = b > 11; if (ma === mb) return { 7: 'Dominanttonart', 5: 'Subdominanttonart', 0: 'Grundtonart' }[d] || 'entfernte Tonart'; return !ma ? { 9: 'Mollparallele', 0: 'gleichnamiges Moll', 2: 'Parallele der Subdominante', 4: 'Parallele der Dominante' }[d] || 'entfernte Tonart' : { 3: 'Durparallele', 0: 'gleichnamiges Dur', 7: 'Dominante in Dur', 10: 'Parallele der Molldominante', 8: 'Parallele der Mollsubdominante' }[d] || 'entfernte Tonart'; };
$('eaAnaGo').onclick = () => anaGo();
$('eaAnaMode').onchange = () => { if (anaOn) anaGo(); };
$('eaAnaOff').onclick = () => { delete editor.sc.ana; editor.save(); editor.render(); $('eaAnaOff').classList.add('hidden'); };
// labels in the score follow every change
function anaFollow() { clearTimeout(anaT); if (editor.sc && editor.sc.ana) anaT = setTimeout(() => { if (editor.sc.ana && !editor.play) { try { anaGo(false); } catch (e) { console.warn('analysis', e); } } }, 700); }
// ranges and breathing places
$('eaChLevel').innerHTML = Object.entries(LEVELS).map(([k, l]) => `<option value="${k}">${l.name}</option>`).join('');
$('eaChLevel').value = LEVELS[settings.choirLevel] ? settings.choirLevel : 'laien';
if (settings.choirBreath) $('eaChBreath').value = String(settings.choirBreath);
function choirGo() {
  settings.choirLevel = $('eaChLevel').value; settings.choirBreath = +$('eaChBreath').value; saveSettings();
  const r = choirCheck(editor.sc, { level: settings.choirLevel, breath: settings.choirBreath });
  if (!r.voices.length) { $('eaChVoices').innerHTML = '<span class="muted small">Keine Singstimmen gefunden.</span>'; $('eaChIssues').innerHTML = ''; $('eaChAdd').classList.add('hidden'); return; }
  const nn = (m) => noteName(m, settings.naming);
  // the scale runs over all voices, so they can be compared
  const lo = Math.min(...r.voices.map((v) => Math.min(v.lo, v.range ? v.range[0] : v.lo))) - 1, hi = Math.max(...r.voices.map((v) => Math.max(v.hi, v.range ? v.range[1] : v.hi))) + 1;
  const pc = (m) => ((m - lo) / (hi - lo)) * 100, bar = (a, b, c) => `<i class="${c}" style="left:${pc(a).toFixed(1)}%;width:${Math.max(1.5, pc(b) - pc(a)).toFixed(1)}%"></i>`;
  $('eaChVoices').innerHTML = r.voices.map((v) => `<div class="ea-voice"><b>${esc(v.role && !v.name.includes(v.role) ? `${v.name} (${v.role})` : v.name)}</b><span class="${v.out ? 'bad' : ''}">${nn(v.lo)} – ${nn(v.hi)}</span><div class="rg">${v.range ? bar(v.range[0], v.range[1], 'ok') + bar(v.range[2], v.range[3], 'mid') : ''}${bar(v.lo, v.hi, 'is')}</div><small>${v.out ? `${v.out} ${v.out === 1 ? 'Ton' : 'Töne'} außerhalb · ` : ''}${v.edge > 0.25 ? `${Math.round(v.edge * 100)} % in unbequemer Lage · ` : ''}längste Phrase ${v.longest.toFixed(0)} s</small></div>`).join('');
  const n = r.issues.filter((x) => x.at != null).length;
  $('eaChAdd').classList.toggle('hidden', !n);
  $('eaChBreaths').textContent = n === 1 ? '1 Atemzeichen einsetzen' : `${n} Atemzeichen einsetzen`;
  $('eaChBreaths').onclick = () => { editor.snapshot(); const k = addBreaths(editor.sc, r.issues); editor.changed(); toast(`${k} Atemzeichen eingesetzt`, 2500); choirGo(); };
  showIssues($('eaChIssues'), r.issues, /tess|breath/);
  if (!r.issues.length) $('eaChIssues').innerHTML = '<span class="muted small">Alles gut singbar ✓</span>';
}
$('eaChGo').onclick = choirGo;
$('eaChLevel').onchange = $('eaChBreath').onchange = () => { if ($('eaChVoices').innerHTML) choirGo(); };
// piano reduction
function makeReduction(asNew) {
  const r = reduction(editor.sc, { from: $('eaRedFrom').value });
  if (!r) { toast('Keine Stimmen zum Zusammenfassen gefunden.', 2500); return; }
  const info = r.octave ? ` · ${r.octave} ${r.octave === 1 ? 'Basston' : 'Basstöne'} eine Oktave höher, damit die Hand reicht` : '';
  if (asNew) {
    const sc = JSON.parse(JSON.stringify(editor.sc));
    delete r.part.auto; sc.parts = [r.part]; delete sc.muted; sc.title = `${sc.title || 'Neues Stück'} (Klavierauszug)`;
    newDoc(sc, { dirty: true }); toast('Klavierauszug als neues Stück' + info, 3500); return;
  }
  editor.snapshot();
  const ps = editor.sc.parts, old = ps.findIndex((p) => p.auto === 'reduction');
  if (old >= 0) ps.splice(old, 1, r.part);
  else {
    ps.push(r.part);
    // silent at first: the voices already sound
    const gi = editor.staves.length - 2;
    editor.sc.muted = [...(editor.sc.muted || []), gi + ':*', gi + 1 + ':*'];
  }
  editor.changed(); renderPartsUi(); syncEditorUI();
  toast((old >= 0 ? 'Klavierauszug erneuert' : 'Klavierauszug steht unter den Stimmen (stumm – im Mischpult einschalten)') + info, 4500);
}
$('eaRedGo').onclick = () => makeReduction(false);
$('eaRedNew').onclick = () => makeReduction(true);
function measOf(gi, ei, v = 0) { const L = editor.lay; const P = L && L.pv[v][gi]; const q = P && P.find((p) => p.ei === ei); return q ? measNo(L, L.measAt(q.t)) : '?'; }
$('eaTrGo').onclick = () => {
  editor.snapshot();
  transposeScore(editor.sc, +$('eaTr').value);
  editor.changed();
  toast(`Transponiert um ${$('eaTr').value} Halbtöne`, 2000);
};

// ----- camera scan (OMR) -----
// pages: { get: () => picture or canvas, thumb, turn: quarter turns by hand (null = automatic), res, lazy }
const omr = { stream: null, results: [], title: '', pages: [], cur: -1, job: null };
$('omrKey').innerHTML = '<option value="auto">Automatisch</option>' + $('edKey').innerHTML;
// Scanning is an area of its own. on: a new scan (keep: go on with the pages that are there), off: back to where one came from
function omrOpen(on, keep = false) {
  if (!on) { if (activeTab === 'scan') { const lib = omr.lib; showTab(omr.from || 'edit'); if (lib) $('library').classList.remove('hidden'); } return; }
  if (!keep || (omr.plain && !omr.toPlain)) omrReset(); omrPlain(!!omr.toPlain); omr.toPlain = false;
  if (activeTab !== 'scan') omr.lib = !$('library').classList.contains('hidden'); $('library').classList.add('hidden');
  if (activeTab === 'scan') omrEnter(omr.from); else showTab('scan');
}
function omrReset() {
  if (omr.busy) { omrHalt(); omr.run++; omr.busy = false; $('omrBusy').classList.add('hidden'); scanOn = false; applyWakeLock(); wakeEnd(); scanKeys = false; if (omr.job) { omr.job.busy = null; omrKeep(); } } // stays on the list of unfinished scans
  if (omr.crop) omrCropEnd();
  omrWarn(null); $('omrNew').disabled = true; omr.title = ''; omr.src = ''; omr.pages = []; omr.rest = []; omr.results = []; omr.cur = -1; omr.done = false; omr.sc = null; omr.scOf = null; omr.job = null; omr.live = null; omr.look = false; omr.into = null; omrPlain(false); clearTimeout(liveT); liveBar(); omrPdfs.forEach((q) => q.then((l) => l.close()).catch(() => {})); omrPdfs.clear();
  $('omrKey').value = 'auto'; $('omrClef').value = 'auto'; $('omrArt').value = omr.art = ''; $('omrInfo').textContent = ''; omr.songs = null; $('omrSongL').classList.add('hidden'); $('omrVerL').classList.add('hidden'); $('omrRowsL').classList.add('hidden');
  $('omrCanvas').classList.add('hidden'); $('omrEmpty').classList.remove('hidden'); omrMark('');
}
function omrEnter(was) {
  document.querySelectorAll('.omr-end').forEach((x) => x.remove()); omrBg.classList.add('hidden');
  if (was && was !== 'scan') omr.from = was;
  $('omr').classList.remove('hidden');
  // the back key of the phone leaves the scan, not the app
  $('backupNag').classList.add('hidden'); clearTimeout(nagT); nagT = setTimeout(checkBackupNag, 20000); if (!(history.state && history.state.om)) history.pushState({ om: 1 }, '');
  if (omr.done) omrNext(); if (!omr.busy) omrMark('');
  omrTray(); if (!omr.pages.length) omrOld(); scanList(); if (scanCmp) scanView(scanCmp.id, scanCmp.bar()); liveTry();
  if (!isTouchDev) setTimeout(async () => { await omrReady(); import('./omrtext.js').then((m) => m.textReady()).catch(() => {}); }, 400); // the network gets ready while the page is chosen
}
// another area is opened: the camera goes off, reading goes on
function omrLeave() {
  $('omr').classList.add('hidden'); if (omr.crop) omrCropEnd(); omrStopCam();
  if (!omr.byBack && history.state && history.state.om) ownBack();
}
// the menu entry shows that pages are being read or that something is ready
function omrMark(how) { document.querySelectorAll('.tab[data-tab="edit"], .bn[data-tab="edit"]').forEach((b) => { b.dataset.scan = how; }); }
new ResizeObserver(([e]) => { if (e.contentRect.height) $('tab-scan').style.setProperty('--omr-h', $('tab-scan').clientHeight + 'px'); }).observe($('tab-scan'));
function omrStopCam() {
  omr.camRun = (omr.camRun || 0) + 1; // a camera that is still being opened is not wanted any more
  $('omrCamBtn').disabled = false; $('omr').classList.remove('omr-opening');
  if (omr.stream) { omr.stream.getTracks().forEach((t) => t.stop()); omr.stream = null; }
  clearTimeout(omr.watch); clearTimeout(omr.ringT); omr.cons = null;
  $('omr').classList.remove('omr-cam'); ['omrVideo', 'omrGuide', 'omrRing', 'omrHint', 'omrSwitch', 'omrZoom'].forEach((k) => $(k).classList.add('hidden'));
}
const scanLib = () => import('./pagescan.js');
settings.scan = { auto: false, cam: '', ...(settings.scan || {}) };
// photos that were not turned into a piece yet are still there when the dialog opens again
function openScan() { if (omr.plain) { omr.plain = false; } omrOpen(true, true); }
// ----- scan with the camera only: the pages become a clean PDF, nothing is recognised (js/scanbild.js). into: a piece that gets the pages -----
const scanFine = () => import('./scanbild.js'), autoOn = () => (omr.plain ? omr.plainAuto : settings.scan.auto);
settings.scan = { look: 'sw', pow: 50, cut: true, ...settings.scan };
function openCam(into = null) {
  if (omr.busy) { toast('Es werden gerade noch Noten erkannt. Danach geht es mit der Kamera weiter.', 3500); return; }
  const go = omr.plain && omr.pages.length && (omr.into || {}).id === (into || {}).id; if (!go && (omr.pages.length || omr.live)) omrReset(); // what was there stays on the list of unfinished scans
  omr.toPlain = true; omr.plainAuto = true; omrOpen(true, true); omr.into = into; omrPlain(true); omrTray(); if (!omr.stream) omrStartCam();
}
function omrPlain(on) {
  omr.plain = !!on; $('omr').classList.toggle('omr-plain', !!on); const h = $('omrHead'); document.querySelector('.oe-t').textContent = on ? 'Noten als PDF scannen' : 'Aus Papier wird Musik'; document.querySelector('.oe-s').textContent = on ? 'Blätter fotografieren. Sie werden gerade gerichtet, beschnitten und als sauberes PDF abgelegt.' : 'Gedruckte Noten fotografieren oder als PDF öffnen. Danach kannst du sie anhören, üben und ändern.'; h.querySelector('span').textContent = on ? (omr.into ? `Seiten für „${omr.into.name}“` : 'Mit der Kamera scannen') : 'Noten erkennen'; h.querySelector('use').setAttribute('href', on ? '#i-camera' : '#i-omr');
  $('ofSave').querySelector('span').textContent = omr.into ? 'An das Stück anfügen' : 'Als PDF speichern'; $('omrFine').querySelector('.of-name').classList.toggle('hidden', !!omr.into); if (!on) return;
  const n = $('ofName'); if (document.activeElement !== n) { n.value = omr.title && omr.title !== 'Fotografierte Noten' ? omr.title : ''; n.placeholder = plainName(); }
  $('ofPow').value = settings.scan.pow; $('ofCut').checked = settings.scan.cut; $('omrFine').querySelectorAll('.of-look button').forEach((b) => b.classList.toggle('active', b.dataset.k === settings.scan.look)); $('omrFine').querySelector('.of-pow').classList.toggle('off', settings.scan.look === 'foto');
}
const plainName = () => 'Scan ' + new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
$('omrFine').querySelector('.of-look').innerHTML = [['sw', 'Schwarz-Weiß'], ['grau', 'Grau'], ['farbe', 'Farbe'], ['foto', 'Original']].map(([k, t]) => `<button class="segb" data-k="${k}">${t}</button>`).join('');
{
  const again = () => { saveSettings(); omrPlain(true); clearTimeout(omr.fineT); omr.fineT = setTimeout(() => omrPeek(), 60); };
  $('omrFine').querySelector('.of-look').onclick = (e) => { const b = e.target.closest('button'); if (b) { settings.scan.look = b.dataset.k; again(); } };
  $('ofPow').oninput = () => { settings.scan.pow = +$('ofPow').value; again(); }; $('ofCut').onchange = () => { settings.scan.cut = $('ofCut').checked; again(); };
  $('ofName').oninput = () => { omr.title = $('ofName').value.trim(); }; $('ofName').onchange = () => { if (omr.pages.length) omrKeep(); };
}
// one page finished: straight, evened out, turned. { c, box }
async function finePage(p, max) {
  const B = await scanFine(), src = await p.get(), had = p.lean, turn = omrTurn(p); if (had == null || p.leanAt !== turn + '|' + JSON.stringify(p.quad) + p.half) p.lean = null;
  let c; if (p.photo || omr.plain) { c = B.refine(src, { look: settings.scan.look, power: settings.scan.pow / 100, turn, max, lean: p.lean }); } else c = B.refine(src, { look: 'foto', turn, max });
  if (src !== c) letGo(src); return { c, box: settings.scan.cut ? B.boxOf(c) : null };
}
$('omrReco').onclick = () => { if (omr.busy) return; omr.into = null; omrPlain(false); omr.pages.forEach((p) => { p.skip = false; }); omrChanged(); omrKeep(); omrRead(); };
$('omrPdf').onclick = () => { if (omr.busy || !omr.pages.length) return; omr.plainAuto = true; omrPlain(true); if (omr.cur < 0) omr.cur = 0; omrTray(); omrPeek(); };
/** a file from the list goes to the recognition */
async function recoFile(r) {
  if (omr.busy) { toast('Es werden gerade schon Noten erkannt.', 2500); return; }
  const x = await store.full(r); if (!x) return; omrOpen(true); omr.title = r.name; omr.src = r.id; omrFiles([new File([x.data], x.file || 'Noten.pdf', { type: x.mime || (docKind(x) === 'pdf' ? 'application/pdf' : 'image/png') })]);
}
$('omrCamBtn').onclick = () => { if (!$('omr').classList.contains('omr-opening')) omrStartCam(); };
async function omrStartCam(id = settings.scan.cam) {
  omrStopCam();
  const run = omr.camRun, old = () => omr.camRun !== run; let mine = null;
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('Dieser Browser gibt keine Kamera frei.');
    $('omr').classList.add('omr-opening'); $('omrCamBtn').disabled = true; $('omrEmpty').classList.add('hidden'); $('omrHint').textContent = 'Kamera wird geöffnet …'; $('omrHint').classList.remove('hidden');
    const size = { width: { ideal: 3840 }, height: { ideal: 2160 } }, ask = (v) => navigator.mediaDevices.getUserMedia({ video: { ...v, ...size }, audio: false });
    const back = { facingMode: { ideal: 'environment' } };
    const open = () => (id ? ask({ deviceId: { exact: id } }).catch((e) => { if (e.name === 'NotAllowedError') throw e; return ask(back); }) : ask(back));
    // right after closing, the camera may be busy for a moment
    mine = await open().catch(async (e) => { if (old() || !/NotReadable|Abort|TrackStart/.test(e.name)) throw e; await new Promise((q) => setTimeout(q, 600)); return open(); });
    if (old()) { mine.getTracks().forEach((t) => t.stop()); return; } // closed or started again meanwhile
    omr.stream = mine;
    const v = $('omrVideo');
    v.srcObject = mine; await v.play(); if (old()) return;
    $('omr').classList.remove('omr-opening'); $('omrCamBtn').disabled = false; $('omrHint').classList.add('hidden');
    v.classList.remove('hidden'); $('omrCanvas').classList.add('hidden'); $('omrEmpty').classList.add('hidden'); $('omr').classList.add('omr-cam');
    omr.cur = -1;
    omr.cons = {}; omr.caps = {}; omr.torch = false; omr.flash = false; omr.still = null; omr.zoom = 0;
    await omrAbilities(); if (old()) return;
    // many Android phones only say a moment later what the camera can do
    if (!omr.torch) (async () => { for (const ms of [350, 900]) { await new Promise((q) => setTimeout(q, ms)); if (old() || !omr.stream) return; await omrAbilities(); if (omr.torch) return; } })();
    navigator.mediaDevices.enumerateDevices().then((l) => { const cams = l.filter((d) => d.kind === 'videoinput' && d.deviceId), rear = cams.filter((d) => !/front|vorder|user|facetime/i.test(d.label)); omr.cams = rear.length > 1 ? rear : cams; $('omrSwitch').classList.toggle('hidden', !omr.stream || omr.cams.length < 2); }).catch(() => {});
    omrAuto(autoOn());
    omrTray(); omrWatch();
  } catch (err) {
    if (old()) { if (mine) mine.getTracks().forEach((t) => t.stop()); return; }
    omrStopCam(); if (omr.pages.length) { if (omr.cur < 0) omr.cur = omr.pages.length - 1; omrChanged(); } else $('omrEmpty').classList.remove('hidden');
    toast(/NotReadable|Abort|TrackStart/.test(err.name) ? 'Die Kamera wird gerade von einer anderen App benutzt. Schließe diese und versuche es noch einmal.' : err.name === 'NotFoundError' ? 'Es wurde keine Kamera gefunden. Wähle „Foto / PDF“.' : err.name === 'NotAllowedError' ? 'Die Kamera ist für diese Seite gesperrt. Erlaube sie im Browser oder wähle „Foto / PDF“.' : 'Kamera nicht verfügbar: ' + err.message, 4500);
  }
}
// what this camera can do: light, focus, zoom, photos in full resolution
async function omrAbilities() {
  const st = omr.stream, track = st && st.getVideoTracks()[0]; if (!track) return;
  const caps = track.getCapabilities ? track.getCapabilities() : {}, first = !Object.keys(omr.caps).length, torch = omr.torch;
  omr.caps = caps; if (!omr.zoom && caps.zoom && caps.zoom.max / caps.zoom.min >= 1.2) { omr.zoom = track.getSettings().zoom || caps.zoom.min; }
  if ((caps.focusMode || []).includes('continuous') && !omr.cons.focusMode) omrCons({ focusMode: 'continuous' });
  omr.torch = !!caps.torch || !!(track.getSettings && track.getSettings().torch);
  if ('ImageCapture' in window && !omr.flash) { try { const c = omr.still || new ImageCapture(track), pc = await c.getPhotoCapabilities(); if (omr.stream !== st) return; omr.still = c; omr.flash = !!(pc.fillLightMode || []).includes('flash'); } catch (e) { /* the video picture is used */ } }
  if (omr.stream !== st) return;
  if (first || omr.torch !== torch) omrLight(omr.light);
  $('omrFocus').style.visibility = omrCanFocus() ? '' : 'hidden'; omrZoomTo(omr.zoom);
}
$('omrSwitch').onclick = () => {
  if (omr.shooting || !omr.stream) return;
  const cur = omr.stream.getVideoTracks()[0].getSettings().deviceId, i = omr.cams.findIndex((d) => d.deviceId === cur), n = (i + 1) % omr.cams.length;
  settings.scan.cam = omr.cams[n].deviceId; saveSettings(); omrStartCam().then(() => toast(`Kamera ${n + 1} von ${omr.cams.length}`, 1500));
};
$('omrCamEnd').onclick = () => { omrStopCam(); if (omr.pages.length) { omr.cur = omr.pages.length - 1; omrChanged(); if (omr.pages[omr.cur].res) omrPeek(); } else { $('omrEmpty').classList.remove('hidden'); omrTray(); } };
// a new setting replaces all earlier ones in the browser, so light, focus and zoom always go together
async function omrCons(c) {
  if (!omr.stream || !omr.cons) return false;
  const all = { ...omr.cons, ...c }; for (const k in all) if (all[k] == null) delete all[k];
  try { await omr.stream.getVideoTracks()[0].applyConstraints({ advanced: [all] }); omr.cons = all; return true; } catch (e) { return false; }
}

// ----- focus: tap on a place in the picture, or the button for the middle -----
const omrCanFocus = () => { const m = (omr.caps || {}).focusMode || []; return m.includes('single-shot') || m.includes('continuous') || m.includes('manual'); };
// the picture inside the box (there may be black bars beside it)
function omrBox(el = omr.crop ? $('omrCanvas') : $('omrVideo')) {
  const r = el.getBoundingClientRect(), s = el.closest('.omr-stage').getBoundingClientRect(), W = el.videoWidth || el.width, H = el.videoHeight || el.height, k = Math.min(r.width / W, r.height / H);
  return { x: r.left - s.left + (r.width - W * k) / 2, y: r.top - s.top + (r.height - H * k) / 2, w: W * k, h: H * k, sx: s.left, sy: s.top };
}
async function omrFocusAt(x, y) {
  if (!omr.stream) return;
  const b = omrBox(), ring = $('omrRing'); clearTimeout(omr.ringT);
  ring.style.left = b.x + x * b.w + 'px'; ring.style.top = b.y + y * b.h + 'px';
  ring.classList.add('hidden'); ring.classList.remove('ok'); void ring.offsetWidth; ring.classList.remove('hidden');
  const m = omr.caps.focusMode || [], e = omr.caps.exposureMode || [], base = { focusMode: m.includes('single-shot') ? 'single-shot' : m.includes('continuous') ? 'continuous' : null, exposureMode: e.includes('continuous') ? 'continuous' : null };
  let ok = false;
  if (omrCanFocus()) {
    const poi = (navigator.mediaDevices.getSupportedConstraints() || {}).pointsOfInterest;
    ok = (poi && await omrCons({ ...base, pointsOfInterest: [{ x, y }] })) || await omrCons({ ...base, pointsOfInterest: null });
  }
  if (!ok && !omr.noFocus) { omr.noFocus = true; toast('Diese Kamera stellt im Browser nur von selbst scharf. Halte sie kurz ruhig, etwa 30 cm über dem Blatt.', 4500); }
  omr.focused = ok;
  omr.ringT = setTimeout(() => { if (ok) ring.classList.add('ok'); omr.ringT = setTimeout(() => ring.classList.add('hidden'), 700); }, ok ? 900 : 300);
}
$('omrFocus').onclick = () => omrFocusAt(0.5, 0.5);
// back to following focus after the photo
function omrFocusFree() { if (!omr.focused) return; omr.focused = false; if ((omr.caps.focusMode || []).includes('continuous')) omrCons({ focusMode: 'continuous', pointsOfInterest: null }); }
function omrZoomTo(z) {
  const c = (omr.caps || {}).zoom; $('omrZoom').classList.toggle('hidden', !omr.zoom); if (!omr.zoom || !c) return;
  omr.zoom = Math.max(c.min, Math.min(c.max, z)); $('omrZoom').textContent = (omr.zoom / c.min).toFixed(1).replace('.', ',').replace(',0', '') + '×';
  if (!omr.zooming) { omr.zooming = true; const at = omr.zoom; omrCons({ zoom: at }).then(() => { omr.zooming = false; if (omr.zoom !== at) omrZoomTo(omr.zoom); }); }
}
$('omrZoom').onclick = () => { const c = omr.caps.zoom; omrZoomTo(omr.zoom < c.min * 1.45 ? c.min * 1.5 : omr.zoom < c.min * 1.95 ? c.min * 2 : c.min); };
{
  const st = $('omr').querySelector('.omr-stage'), on = new Map(); let tap = null, z0 = 0, d0 = 0;
  const gap = () => { const [a, b] = [...on.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; };
  st.addEventListener('pointerdown', (e) => {
    if (!omr.stream || e.target.closest('button') || e.button) return;
    on.set(e.pointerId, [e.clientX, e.clientY]); tap = on.size === 1 ? [e.clientX, e.clientY, performance.now()] : null;
    if (on.size === 2) { z0 = omr.zoom; d0 = gap(); }
  });
  st.addEventListener('pointermove', (e) => { if (!on.has(e.pointerId)) return; on.set(e.pointerId, [e.clientX, e.clientY]); if (on.size === 2 && z0) omrZoomTo((z0 * gap()) / d0); });
  addEventListener('pointerup', (e) => {
    if (!on.delete(e.pointerId) || !tap || !omr.stream) return;
    if (Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) < 14 && performance.now() - tap[2] < 600) { const b = omrBox(), x = (e.clientX - b.sx - b.x) / b.w, y = (e.clientY - b.sy - b.y) / b.h; if (x >= 0 && y >= 0 && x <= 1 && y <= 1) omrFocusAt(x, y); }
    tap = null;
  });
  addEventListener('pointercancel', (e) => { on.delete(e.pointerId); tap = null; });
}

// ----- the outline of the sheet in the live picture, and the automatic shutter -----
const OMR_HINT = { search: 'Blatt suchen …', near: 'Näher heran', dark: 'Zu dunkel: mehr Licht oder Blitz', focus: 'Stelle scharf …', hold: 'Ruhig halten …', done: 'Aufgenommen – nächste Seite auflegen' };
function omrAuto(on) {
  if (omr.plain) omr.plainAuto = !!on; else settings.scan.auto = !!on; $('omrAuto').classList.toggle('active', !!on); $('omrAuto').setAttribute('aria-pressed', !!on);
  if (omr.shot) omr.shot.reset(); $('omrShot').style.setProperty('--p', 0);
}
$('omrAuto').onclick = () => { omrAuto(!autoOn()); saveSettings(); toast(autoOn() ? 'Automatik an: Leg das Blatt flach hin, das Foto kommt von selbst.' : 'Automatik aus', 2500); };
function omrGuide(quad, cls = '') {
  const g = $('omrGuide'); g.classList.toggle('hidden', !quad); if (!quad) return;
  const b = omrBox(); g.setAttribute('viewBox', '0 0 1000 1000'); Object.assign(g.style, { left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px' });
  g.setAttribute('class', 'omr-guide ' + cls); g.firstElementChild.setAttribute('points', quad.map(([x, y]) => `${x * 1000},${y * 1000}`).join(' '));
}
async function omrWatch() {
  const S = await scanLib(), v = $('omrVideo'), stream = omr.stream; omr.shot = new S.AutoShot(); let gone = 0, seen = null, crop = null;
  const tick = () => {
    if (!omr.stream || omr.stream !== stream) return;
    const t0 = performance.now(); let hint = '';
    if (!omr.shooting && !document.hidden && v.videoWidth) {
      try {
        const im = S.smallGray(v, 320), f = S.findPage(im), au = autoOn(); let u = null;
        if (f && au) {
          // focus is judged on real camera pixels in the middle of the sheet
          const cx = f.quad.reduce((a, q) => a + q[0], 0) / 4, cy = f.quad.reduce((a, q) => a + q[1], 0) / 4, n = Math.min(480, v.videoWidth, v.videoHeight);
          crop = crop || document.createElement('canvas'); if (crop.width !== n) crop.width = crop.height = n;
          crop.getContext('2d', { willReadFrequently: true }).drawImage(v, Math.max(0, Math.min(v.videoWidth - n, cx * v.videoWidth - n / 2)), Math.max(0, Math.min(v.videoHeight - n, cy * v.videoHeight - n / 2)), n, n, 0, 0, n, n);
          const q = S.sharpness(S.smallGray(crop, 480)); f.sharp = q.contrast < 25 ? omr.shot.top : q.sharp; f.paper = S.sharpness(im, f.quad).paper; f.sig = S.signature(im, f.quad); omr.sig = f.sig;
        }
        if (au) { u = omr.shot.update(f, t0); hint = u.hint; }
        gone = f ? 0 : gone + 1; if (f) seen = f.quad;
        if (au && gone > 25) hint = 'none';
        $('omrShot').style.setProperty('--p', u ? u.p : 0);
        omrGuide(gone < 3 ? seen : null, u && u.p > 0 ? 'hold' : '');
        if (u && u.fire) omrShoot(true);
      } catch (e) { console.warn('Blattrand', e); }
    }
    const h = $('omrHint'), tx = hint === 'none' ? 'Kein Blattrand zu sehen. Ein dunklerer Untergrund hilft, oder löse selbst aus.' : OMR_HINT[hint] || '';
    if (h.textContent !== tx) h.textContent = tx; h.classList.toggle('hidden', !tx);
    omr.watch = setTimeout(tick, Math.max(110, (performance.now() - t0) * 2));
  };
  tick();
}

// light: on all the time where the browser can switch it, else as a flash for the photo
async function omrLight(on) {
  omr.light = !!on;
  $('omrLight').classList.toggle('active', omr.light); $('omrLight').setAttribute('aria-pressed', omr.light);
  $('omrLight').querySelector('span').textContent = omr.light ? 'Blitz an' : 'Blitz';
  if (omr.stream && (omr.torch || (omr.cons || {}).torch)) return omrTorch(omr.light);
  return false;
}
// Together with focus and zoom, and if the camera refuses that, the light alone. What counts is whether it is really on
async function omrTorch(on, sure = false) {
  const st = omr.stream, t = st && st.getVideoTracks()[0]; if (!t) return false; let ok = await omrCons({ torch: on });
  if (!ok) try { await t.applyConstraints({ advanced: [{ torch: on }] }); omr.cons = { torch: on }; ok = true; } catch (e) { console.warn('Licht:', e); }
  if (ok && on) { const s = t.getSettings ? t.getSettings() : {}; if ('torch' in s && !s.torch) { await new Promise((q) => setTimeout(q, 250)); ok = omr.stream === st && t.getSettings().torch !== false; } if (sure && !(t.getSettings && t.getSettings().torch)) ok = false; }
  if (ok) omr.torch = true; return ok;
}
// phones often have several cameras at the back, and only one of them has the light: look for it once
async function omrLampCam() {
  const now = omr.stream && omr.stream.getVideoTracks()[0].getSettings().deviceId, L = (omr.cams || []).filter((d) => d.deviceId !== now).slice(0, 4), before = settings.scan.cam;
  for (const d of L) {
    await omrStartCam(d.deviceId); if (!omr.stream) break;
    for (let i = 0; i < 4 && !omr.torch; i++) { await new Promise((q) => setTimeout(q, 250)); if (!omr.stream) return false; await omrAbilities(); }
    if (omr.stream && (omr.torch || omr.flash)) { settings.scan.cam = d.deviceId; saveSettings(); return true; }
  }
  if (L.length) await omrStartCam(before); return false;
}
$('omrLight').onclick = async () => {
  if (omr.shooting || omr.lamp || !omr.stream) return;
  if (omr.light) { await omrLight(false); return; }
  if (omr.noLamp && !omr.torch && !omr.flash && matchMedia('(pointer: coarse)').matches) { $('omrNative').click(); return; } // the camera app of the phone
  omr.lamp = true; $('omrLight').classList.add('busy');
  try {
    if (!omr.torch) await omrAbilities();
    if (omr.torch) { if (await omrLight(true)) return; }
    else if (await omrTorch(true, true)) { await omrLight(true); return; } // some browsers do not name the light but can switch it
    if (omr.flash) { await omrLight(true); toast('Der Blitz leuchtet beim Auslösen.', 2200); return; }
    if (!omr.noLamp && (omr.cams || []).length > 1) { toast('Suche die Kamera mit Blitz …', 2500); if (await omrLampCam() && (omr.flash || await omrLight(true))) { omrLight(true); toast('Blitz an', 1200); return; } }
    omr.noLamp = true;
    await omrLight(false); if (!$('omr').classList.contains('hidden')) toast(matchMedia('(pointer: coarse)').matches ? 'Dieser Browser gibt den Blitz nicht frei. Tippe noch einmal auf „Blitz“, dann öffnet sich die Kamera-App.' : 'Diese Kamera hat keinen Blitz.', 4500);
  } finally { omr.lamp = false; $('omrLight').classList.remove('busy'); }
};
$('omrNative').onchange = (e) => { const f = [...e.target.files]; e.target.value = ''; if (f.length) omrFiles(f, omr.title || 'Fotografierte Noten'); };
// the memory of a big picture back at once, not some time later
const letGo = (src) => { if (!src) return; if (src.close) src.close(); else if (src.getContext) src.width = src.height = 0; };
const thumbOf = (src) => { const w = src.naturalWidth || src.videoWidth || src.width, h = src.naturalHeight || src.videoHeight || src.height, k = 260 / Math.max(w, h), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); return c; };
// a stored photo costs far less memory than a canvas
const blobPage = (blob) => async () => createImageBitmap(blob);
// a page: raw = the picture as taken; quad = corners of the sheet (undefined: look for them, null: whole
// picture); half = left / right page of a double page. get() delivers it cut out and straightened.
function omrPage(raw, { photo = false, thumb = null, from = null } = {}) {
  const p = { raw, photo, from, quad: photo ? undefined : null, half: null, thumb, turn: null, res: null };
  p.get = async () => {
    const src = await p.raw(); if (p.quad === null && p.half == null) return src;
    const S = await scanLib(); if (p.quad === undefined) { let f = null; try { f = S.findPageIn(src); } catch (e) { console.warn('Blattrand', e); } p.quad = f && f.score > 0.85 ? f.quad : null; }
    if (!p.quad && p.half == null) return src;
    const c = S.warpPage(src, p.quad, { half: p.half }); letGo(src); return c;
  };
  return p;
}
async function omrShoot(auto = false) {
  if (omr.shooting || !omr.stream) return;
  omr.shooting = true; $('omrShot').disabled = true;
  try {
    const v = $('omrVideo'); let blob = null;
    if (omr.still) { // the full resolution of the camera instead of the video picture
      try { blob = await Promise.race([omr.still.takePhoto(omr.flash && omr.light && !omr.torch ? { fillLightMode: 'flash' } : undefined), new Promise((r) => setTimeout(() => r(null), 4000))]); } catch (e) { blob = null; }
      if (omr.torch && omr.light) omrLight(true);
    }
    let pic = null; if (blob) { try { pic = await createImageBitmap(blob); } catch (e) { blob = null; } }
    if (!blob) { const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); pic = c; blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.93)); }
    const st = $('omr').querySelector('.omr-stage'); st.classList.remove('shot'); void st.offsetWidth; st.classList.add('shot');
    if (navigator.vibrate) navigator.vibrate(20);
    const S = await scanLib(), p = omrPage(blobPage(blob), { photo: true, from: { blob } });
    const f = S.findPageIn(pic); p.quad = f && f.score > 0.8 ? f.quad : null;
    p.thumb = p.quad ? thumbOf(S.warpPage(pic, p.quad, { max: 520 })) : thumbOf(pic);
    const q = S.sharpness(S.smallGray(pic, 1600), p.quad); p.blur = q.contrast > 25 && q.sharp < OMR_BLUR;
    omr.pages.push(p); omrKeep();
    if (pic.close) pic.close();
    if (!omr.title && !omr.plain) omr.title = 'Fotografierte Noten';
    if (omr.shot) omr.shot.taken(auto || autoOn() ? omr.sig : null);
    omrFocusFree(); omrTray(); $('omrTray').scrollLeft = 1e6;
    if (p.blur) toast(`Seite ${omr.pages.length} wirkt unscharf. Am besten löschen und noch einmal aufnehmen.`, 4000);
  } catch (err) { if (omr.shot) omr.shot.reset(); toast('Das Foto hat nicht geklappt: ' + err.message, 3500); } finally { omr.shooting = false; $('omrShot').disabled = false; $('omrShot').style.setProperty('--p', 0); }
}
const OMR_BLUR = 0.2;
$('omrShot').onclick = () => omrShoot();
$('omrRead').onclick = () => { omrStopCam(); omrRead(); };

// ----- overview of the pages: order, turn, delete -----
const omrTurn = (p) => (p.turn != null ? p.turn : p.res ? p.res.turn || 0 : 0);
function omrThDraw(el, p) { const t = omrTurn(p), c = document.createElement('canvas'), q = t % 2, w = p.thumb.width, h = p.thumb.height; c.width = q ? h : w; c.height = q ? w : h; const g = c.getContext('2d'); g.translate(c.width / 2, c.height / 2); g.rotate((t * Math.PI) / 2); g.drawImage(p.thumb, -w / 2, -h / 2); el.replaceChildren(c); }
function omrTray() {
  const P = omr.pages, box = $('omrTray'), todo = omrTodo().length, open = P.filter((p) => !p.res && !p.pend).length, tick = P.length > 1 && !omr.busy && !omr.stream && !omr.plain;
  if (omr.cur >= P.length) omr.cur = P.length - 1;
  const left = box.scrollLeft; box.classList.toggle('hidden', !P.length);
  box.innerHTML = '';
  P.forEach((p, i) => {
    const d = document.createElement('div'), now = !!omr.busy && !omr.plain && !p.res && omr.job && omr.job.busy === p.key && !!p.key, wait = !now && !p.res && !omr.plain && (p.pend || p.seen); d.className = 'omr-pg' + (p.res ? ' ok' : now ? ' now' : wait ? ' half' : '') + (p.blur ? ' blur' : '') + (i === omr.cur ? ' cur' : '') + (p.res ? '' : ' new') + (p.skip && !p.res ? ' skip' : ''); d.dataset.i = i;
    d.innerHTML = `<button class="omr-th" title="Seite ${i + 1} ansehen" aria-label="Seite ${i + 1}"></button><b>${i + 1}</b>${tick && !p.res && !p.pend ? `<button class="omr-tick" role="checkbox" aria-checked="${!p.skip}" title="Seite ${i + 1} ${p.skip ? 'mitlesen' : 'auslassen'}" aria-label="Seite ${i + 1} lesen"><svg class="i"><use href="#i-check"/></svg></button>` : ''}${p.res && !omr.plain ? `<i class="omr-ok" title="Schon erkannt">${ico('check')}</i>` : now ? '<i class="omr-now" title="Wird gerade gelesen"></i>' : ''}<button class="omr-del" title="Seite ${i + 1} löschen" aria-label="Seite ${i + 1} löschen"><svg class="i"><use href="#i-x"/></svg></button>`;
    if (p.thumb) omrThDraw(d.firstChild, p);
    box.appendChild(d);
  });
  // phone: one tile at the end instead of three buttons
  if (P.length && !omr.stream) { const b = document.createElement('button'); b.className = 'omr-plus'; b.innerHTML = `${ico('plus')}<span>Seite</span>`; b.setAttribute('aria-label', 'Weitere Seite'); b.onclick = () => popMenu(b, [['camera', 'Weitere Seite fotografieren', '', () => $('omrCamBtn').click()], ['folder', 'Foto oder PDF öffnen', '', () => $('omrFile').click()], ['paste', 'Aus der Zwischenablage', '', () => $('omrPaste').click()]]); box.appendChild(b); }
  if (omr.rest && omr.rest.length && !omr.busy && P.length) { const b = document.createElement('button'); b.className = 'omr-rest'; b.textContent = `+ ${omr.rest.length} ausgelassene`; b.title = 'Ausgelassene Seiten wieder dazunehmen'; b.onclick = () => { omr.rest.forEach((p) => omr.pages.splice(Math.min(p.was ?? 1e9, omr.pages.length), 0, p)); omr.rest = []; omrChanged(); omrThumbs(); }; box.appendChild(b); }
  box.scrollLeft = left; omrPickBar();
  { const c = $('omrCount'), ok = P.filter((p) => p.res).length, n = P.length, half = ok && ok < n && !omr.busy; c.classList.toggle('hidden', !n || !!omr.plain || !!omr.stream || !!omr.crop); c.classList.toggle('none', !ok); $('omr').classList.toggle('half', !!half); box.classList.toggle('some', ok > 0 || !!omr.busy); c.firstElementChild.textContent = !ok && !omr.busy ? (n > 1 ? `${n} Seiten, noch nicht gelesen` : 'Noch nicht gelesen') : ok === n ? (n > 1 ? `Alle ${n} Seiten erkannt` : 'Seite erkannt') : `${ok} von ${n} Seiten erkannt`; c.lastElementChild.textContent = half ? 'Angehalten. Alles bleibt aufgehoben, bis du es verwirfst.' : ''; $('omrToss').classList.toggle('hidden', !!omr.busy); }
  $('omrSing2').classList.toggle('hidden', !P.length || !!omr.busy || !!omr.stream || !!omr.plain);
  $('omrPgAct').classList.toggle('hidden', !P.length || omr.cur < 0); $('omrMany').classList.toggle('hidden', !tick || todo < 60);
  { const g = $('omrPager'), n = P.length; g.classList.toggle('hidden', n < 2 || !!omr.stream || omr.cur < 0); g.querySelector('span').textContent = `${omr.cur + 1} / ${n}`; g.children[0].disabled = omr.cur <= 0; g.children[2].disabled = omr.cur >= n - 1; }
  $('omrPgNo').textContent = omr.cur >= 0 ? `Seite ${omr.cur + 1}` : '';
  $('omrSplit').classList.toggle('active', !!(P[omr.cur] && P[omr.cur].half != null));
  $('omrPrev').disabled = omr.cur <= 0; $('omrNext').disabled = omr.cur < 0 || omr.cur >= P.length - 1;
  $('omrRead').classList.toggle('hidden', !open || !!omr.busy || !!omr.plain); $('omrRead').disabled = !todo;
  $('omrRead').querySelector('span').textContent = !todo ? 'Keine Seite gewählt' : P.some((p) => p.res) ? `Weiterlesen (${todo} ${todo > 1 ? 'Seiten' : 'Seite'})` : todo < P.length ? `${todo} von ${P.length} Seiten lesen` : todo > 1 ? `${todo} Seiten lesen` : 'Noten lesen';
  $('omr').classList.toggle('omr-has', P.length > 0 && !omr.busy && !omr.stream && !omr.plain && omr.results.length > 0);
  $('omr').classList.toggle('omr-pages', P.length > 0); $('omrBin').classList.toggle('hidden', !P.length || !!omr.stream);
  if (!omr.stream) { const tip = $('omr').classList.contains('omr-has') && !omr.busy; $('omrHint').textContent = tip ? 'Falsche Note? Im Bild antippen' : ''; $('omrHint').classList.toggle('hidden', !tip); }
}
// after every change of the pages: the result follows, nothing is read twice
function omrChanged() {
  omr.results = omr.pages.map((p) => p.res).filter(Boolean);
  omrTray(); if (omr.live) liveSoon();
  if (!omr.busy) omrKeep();
  if (!omr.pages.length) { omr.sc = null; $('omrInfo').textContent = ''; $('omrCanvas').classList.add('hidden'); if (!omr.stream) $('omrEmpty').classList.remove('hidden'); return; }
  if (omr.results.length && !omr.busy && !omr.stream && !omr.plain) return omrShow(); if (omr.cur >= 0) omrPeek();
}
// look at another page; while pages are being read the picture then stays on it
function omrGo(i) { if (!omr.pages[i] || omr.stream || omr.crop) return; omr.look = true; omr.cur = i; omrTray(); omrPeek(); }
$('omrPager').onclick = (e) => { const b = e.target.closest('button'); if (b) { omr.keepZoom(); omrGo(omr.cur + +b.dataset.d); } };
function omrMove(a, b) { if (omr.busy) { toast('Einen Moment, die Seiten werden noch gelesen …', 2000); return; } if (b < 0 || b >= omr.pages.length || a === b) return; const [p] = omr.pages.splice(a, 1); omr.pages.splice(b, 0, p); omr.cur = b; omrChanged(); }
function omrDelete(i) { if (omr.busy) { toast('Einen Moment, die Seiten werden noch gelesen …', 2000); return; } omr.pages.splice(i, 1); if (omr.cur > i || omr.cur >= omr.pages.length) omr.cur--; omrChanged(); }
function omrPut(src, t, max) {
  const w = src.naturalWidth || src.width, h = src.naturalHeight || src.height, k = Math.min(1, max / Math.max(w, h)), c = $('omrCanvas'); c.width = Math.round((t % 2 ? h : w) * k); c.height = Math.round((t % 2 ? w : h) * k);
  const g = c.getContext('2d'); g.translate(c.width / 2, c.height / 2); g.rotate((t * Math.PI) / 2); g.drawImage(src, (-w * k) / 2, (-h * k) / 2, w * k, h * k);
}
// enlarged: the page once more with as many dots as the screen shows
async function omrFiner(px) {
  const p = omr.pages[omr.cur], c = $('omrCanvas'), have = Math.max(c.width, c.height); px = Math.min(px, matchMedia('(pointer: coarse)').matches ? 2600 : 3600); if (!p || p.res || omr.plain || omr.crop || omr.stream || omr.busy || px < have * 1.05) return;
  const no = (omr.drawn = (omr.drawn || 0) + 1), src = await p.get(px).catch(() => null); if (!src) return; if (omr.pages[omr.cur] === p && omr.drawn === no && !omr.crop && !omr.stream && !p.res && Math.max(src.naturalWidth || src.width, src.naturalHeight || src.height) > have) omrPut(src, omrTurn(p), px); letGo(src);
}
// one page large, as photographed
async function omrPeek(have = null) {
  if (omr.zoom0) omr.zoom0();
  const p = omr.pages[omr.cur]; if (!p || omr.stream) return;
  if (omr.plain && !omr.crop) { const no = (omr.drawn = (omr.drawn || 0) + 1), cv = $('omrCanvas'), r = await finePage(p, 1700); if (omr.pages[omr.cur] !== p || omr.stream || omr.crop || omr.drawn !== no) { letGo(r.c); return; } const [q] = (await scanFine()).cuts([{ w: r.c.width, h: r.c.height, box: r.box }]); cv.width = q.w; cv.height = q.h; cv.getContext('2d').drawImage(r.c, -q.x, -q.y); letGo(r.c); cv.classList.remove('hidden'); $('omrEmpty').classList.add('hidden'); return; }
  if (p.res) { omrDraw(p.res); return; }
  const no = (omr.drawn = (omr.drawn || 0) + 1), src = have || await p.get(); if (omr.pages[omr.cur] !== p || omr.stream || omr.drawn !== no) { if (!have) letGo(src); return; }
  omrPut(src, omrTurn(p), 1600); if (!have) letGo(src);
  $('omrCanvas').classList.remove('hidden'); $('omrEmpty').classList.add('hidden');
}
$('omrTray').addEventListener('click', (e) => {
  const d = e.target.closest('.omr-pg'); if (!d || omr.dragged) return;
  const i = +d.dataset.i;
  if (e.target.closest('.omr-del')) { omrDelete(i); return; }
  if (e.target.closest('.omr-tick')) { const p = omr.pages[i]; p.skip = !p.skip; omrTray(); omrKeep(); return; }
  if (omr.stream) omrStopCam();
  omr.cur = i; omrChanged(); if (omr.pages[i].res) omrPeek();
});
// drag a page to another place: with the mouse at once, with the finger after holding it for a moment
$('omrTray').addEventListener('pointerdown', (e) => {
  const d = e.target.closest('.omr-pg'); if (!d || e.target.closest('.omr-del, .omr-tick') || omr.pages.length < 2 || e.button) return;
  const from = +d.dataset.i, x0 = e.clientX, y0 = e.clientY, touch = e.pointerType !== 'mouse'; let on = false, to = from;
  const start = () => { on = true; omr.dragged = true; d.classList.add('drag'); if (touch && navigator.vibrate) navigator.vibrate(15); };
  const hold = touch ? setTimeout(start, 320) : 0;
  const mv = (ev) => {
    if (ev.pointerId !== e.pointerId) return;
    if (!on) { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 7) return; if (touch) { end(); return; } start(); }
    d.style.transform = `translate(${ev.clientX - x0}px, ${ev.clientY - y0}px)`;
    const o = [...$('omrTray').children]; o.forEach((q) => q.classList.remove('to'));
    const hit = o.findIndex((q, i) => { const r = q.getBoundingClientRect(); return i !== from && ev.clientX > r.left && ev.clientX < r.right && ev.clientY > r.top && ev.clientY < r.bottom; });
    to = hit < 0 ? from : hit; if (hit >= 0) o[hit].classList.add('to');
  };
  const stop = (ev) => { if (on && ev.cancelable) ev.preventDefault(); };
  const end = (ev) => {
    clearTimeout(hold); removeEventListener('pointermove', mv); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); removeEventListener('touchmove', stop);
    d.style.transform = ''; d.classList.remove('drag');
    if (on) { if (ev && ev.type === 'pointerup' && to !== from) omrMove(from, to); else omrTray(); setTimeout(() => { omr.dragged = false; }, 0); }
  };
  addEventListener('pointermove', mv); addEventListener('pointerup', end); addEventListener('pointercancel', end); addEventListener('touchmove', stop, { passive: false });
});
$('omrTray').addEventListener('contextmenu', (e) => e.preventDefault());
$('omrPrev').onclick = () => omrMove(omr.cur, omr.cur - 1);
$('omrNext').onclick = () => omrMove(omr.cur, omr.cur + 1);
$('omrDel').onclick = () => omrDelete(omr.cur);
$('omrTurn').onclick = () => { const p = omr.pages[omr.cur]; if (!p || omr.busy) return; p.turn = (omrTurn(p) + 1) % 4; p.res = null; omrChanged(); };
// an open book: one photo becomes two pages (and back)
$('omrSplit').onclick = async () => {
  const p = omr.pages[omr.cur]; if (!p || omr.busy) return;
  if (p.half != null) { const o = omr.pages.findIndex((q) => q !== p && q.raw === p.raw && q.half != null); if (o >= 0) omr.pages.splice(o, 1); p.half = null; omr.cur = omr.pages.indexOf(p); await omrRenew(p); return; }
  if (omrTurn(p) % 2) { toast('Teilen geht nur, wenn das Foto aufrecht aufgenommen ist.', 3000); return; }
  const n = omrPage(p.raw, { photo: p.photo, from: p.from }), up = omrTurn(p) === 2; letGo(await p.get()); n.quad = p.quad; n.turn = p.turn; p.half = up ? 1 : 0; n.half = up ? 0 : 1; n.blur = p.blur;
  omr.pages.splice(omr.cur + 1, 0, n); await omrRenew(n); await omrRenew(p); toast('In linke und rechte Seite geteilt', 1800);
};
async function omrRenew(p) { p.res = null; const c = await p.get(); p.thumb = thumbOf(c); letGo(c); omrChanged(); }

// ----- corners by hand -----
$('omrCrop').onclick = async () => {
  const p = omr.pages[omr.cur]; if (!p || omr.busy || omr.crop) return;
  const S = await scanLib(), src = await p.raw(), w = src.naturalWidth || src.width, h = src.naturalHeight || src.height, k = Math.min(1, 2000 / Math.max(w, h)), c = $('omrCanvas');
  c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); if (src.close) src.close();
  c.classList.remove('hidden'); $('omrEmpty').classList.add('hidden');
  omr.crop = { p, S, quad: (p.quad || [[0.04, 0.04], [0.96, 0.04], [0.96, 0.96], [0.04, 0.96]]).map((q) => [...q]) };
  $('omr').classList.add('omr-crop');
  const st = c.parentElement; ['links oben', 'rechts oben', 'rechts unten', 'links unten'].forEach((n, i) => {
    const b = document.createElement('button'); b.className = 'omr-cn'; b.setAttribute('aria-label', 'Ecke ' + n); st.appendChild(b);
    const put = (x, y) => { omr.crop.quad[i] = [Math.max(0, Math.min(1, x)), Math.max(0, Math.min(1, y))]; omrCropDraw(); };
    b.onpointerdown = (e) => {
      e.preventDefault(); b.setPointerCapture(e.pointerId); const bx = omrBox(), q = omr.crop.quad[i], dx = q[0] * bx.w - e.clientX, dy = q[1] * bx.h - e.clientY;
      omrLoupe(i); b.onpointermove = (m) => { put((m.clientX + dx) / bx.w, (m.clientY + dy) / bx.h); omrLoupe(i); };
      b.onpointerup = b.onpointercancel = () => { b.onpointermove = b.onpointerup = b.onpointercancel = null; $('omrLoupe').classList.add('hidden'); };
    };
    b.onkeydown = (e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { e.preventDefault(); const q = omr.crop.quad[i], f = e.shiftKey ? 0.02 : 0.003; put(q[0] + d[0] * f, q[1] + d[1] * f); } };
  });
  omrCropDraw();
};
function omrCropDraw() {
  const C = omr.crop; if (!C) return; const b = omrBox(), good = C.S.shapeOk(C.quad.map(([x, y]) => [x * $('omrCanvas').width, y * $('omrCanvas').height]));
  omrGuide(C.quad, good ? '' : 'bad'); $('omrCropOk').disabled = !good;
  $('omr').querySelectorAll('.omr-cn').forEach((n, i) => { n.style.left = b.x + C.quad[i][0] * b.w + 'px'; n.style.top = b.y + C.quad[i][1] * b.h + 'px'; });
}
addEventListener('resize', () => omrCropDraw());
// the finger hides the corner: a magnifier in the opposite corner shows it
function omrLoupe(i) {
  const l = $('omrLoupe'), c = $('omrCanvas'), g = l.getContext('2d'), [x, y] = omr.crop.quad[i], b = omrBox(), r = (30 * c.width) / b.w;
  l.classList.remove('hidden'); l.classList.toggle('r', x < 0.5);
  g.fillStyle = '#0b0c12'; g.fillRect(0, 0, 120, 120); g.drawImage(c, x * c.width - r, y * c.height - r, 2 * r, 2 * r, 0, 0, 120, 120);
  g.strokeStyle = '#6d7cff'; g.lineWidth = 2; g.beginPath(); for (const o of [3, 1]) { const q = omr.crop.quad[(i + o) % 4], dx = (q[0] - x) * b.w, dy = (q[1] - y) * b.h; g.moveTo(60, 60); g.lineTo(60 + dx * 2, 60 + dy * 2); } g.stroke();
}
function omrCropEnd() { omr.crop = null; $('omr').classList.remove('omr-crop'); $('omr').querySelectorAll('.omr-cn').forEach((n) => n.remove()); $('omrLoupe').classList.add('hidden'); omrGuide(null); if (omr.cur >= 0) omrPeek(); }
$('omrCropX').onclick = omrCropEnd;
$('omrCropAll').onclick = () => { omr.crop.quad = [[0, 0], [1, 0], [1, 1], [0, 1]]; omrCropDraw(); };
$('omrCropAuto').onclick = () => { const f = omr.crop.S.findPageIn($('omrCanvas')); if (f) { omr.crop.quad = f.quad; omrCropDraw(); } else toast('Kein Blattrand gefunden. Zieh die Ecken an ihren Platz.', 3000); };
$('omrCropOk').onclick = async () => {
  const { p, quad } = omr.crop, whole = quad.every(([x, y]) => Math.min(x, 1 - x) < 0.004 && Math.min(y, 1 - y) < 0.004), nq = whole ? null : quad;
  for (const q of omr.pages) if (q.raw === p.raw) { q.quad = nq; q.res = null; } // both halves of a double page
  omrCropEnd(); for (const q of omr.pages) if (q.raw === p.raw) await omrRenew(q);
};

// ----- the pages as one PDF among the files, like from a copier; or at the end of a piece -----
$('ofSave').onclick = async () => {
  if (omr.busy || !omr.pages.length) return;
  omr.busy = true; const run = (omr.run = (omr.run || 0) + 1), bar = $('omrBusy'), n = omr.pages.length, imgs = [], into = omr.into; bar.classList.remove('hidden'); omrTray(); $('omrFine').classList.add('off');
  try {
    const B = await scanFine(), X = await import('./export.js'), S = [];
    for (let i = 0; i < n; i++) {
      const p = omr.pages[i]; omrAt(Math.round((i / n) * 100), i / n, n > 1 ? `PDF: Seite ${i + 1} von ${n} …` : 'PDF wird erstellt …');
      await new Promise((r) => setTimeout(r, 30));
      const { c, box } = await finePage(p, 2800); if (omr.run !== run) return;
      S.push({ w: c.width, h: c.height, box, blob: await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.92)) }); letGo(c); // kept small: only one big picture at a time
    }
    // all margins are known now: every page is cut to the same measure
    const C = B.cuts(S);
    for (let i = 0; i < n; i++) { const m = await createImageBitmap(S[i].blob), c = document.createElement('canvas'), q = C[i]; c.width = q.w; c.height = q.h; c.getContext('2d').drawImage(m, -q.x, -q.y); m.close(); imgs.push({ w: q.w, h: q.h, data: new Uint8Array(await (await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.86))).arrayBuffer()) }); letGo(c); S[i].blob = null; if (omr.run !== run) return; }
    const name = into ? into.name : omr.title && omr.title !== 'Fotografierte Noten' ? omr.title : plainName(), data = await X.imagesPdf(imgs, { title: name }).arrayBuffer(), view = settings.scan.cut ? { trim: 0 } : {};
    let rec = { id: 's' + Date.now() + Math.random().toString(36).slice(2, 7), name, file: name.replace(/[\\/:*?"<>|]/g, '') + '.pdf', mime: 'application/pdf', data, added: Date.now(), opened: Date.now(), fav: false, settings: {}, ann: {}, view, folder: libFolders.some((f) => f.id === libSel) ? libSel : '' };
    const old = into && await store.get('scores', into.id);
    if (old) rec = { ...old, ...await pieces.compose([await pieces.part(old), { name, bytes: new Uint8Array(data), ann: {}, view: {} }]), file: old.file.replace(/\.[^.]+$/, '') + '.pdf', mime: 'application/pdf', edited: Date.now() };
    // the photos are not needed any more, except when they belong to a scan whose notes are recognised
    const job = omr.job, read = omr.pages.some((p) => p.res); omr.busy = false; bar.classList.add('hidden');
    if (!read) { if (job) { job.gone = true; omr.job = null; } omrReset(); omrTray(); if (job) keepQ = keepQ.then(() => dropJob(job.id)).catch(() => {}); } else omrPlain(false);
    if (!old && settings.newAsk !== false) {
      await store.put('scores', rec); renderLibrary(); const to = await (await import('./neustueck.js')).newPieces(pieceHooks(), [rec]); renderLibrary();
      if (to === 'scan') { toScan(rec); return; } if (to === 'gone' || to === 'keep') { showTab('sing'); singHome(); return; } rec = (await store.get('scores', rec.id)) || rec;
    }
    await pieceShow(rec); toast(old ? `${n > 1 ? n + ' Seiten' : 'Eine Seite'} an „${name}“ angefügt` : `„${name}“ liegt als PDF in den Dateien`, 3500);
  } catch (e) { console.error(e); toast('Das PDF ließ sich nicht erstellen: ' + e.message, 4000); } finally { if (omr.run === run) { omr.busy = false; bar.classList.add('hidden'); $('omrFine').classList.remove('off'); if (activeTab === 'scan') omrTray(); } }
};
// an opened PDF: its pages are drawn one at a time when they are needed
const omrPdfs = new Map();
function omrPdf(blob) {
  if (!omrPdfs.has(blob)) { const q = blob.arrayBuffer().then((b) => pdfPages(b, { max: 400, onCount: (n, all) => { if (all > n) toast(`Das PDF hat ${all} Seiten – gelesen werden die ersten ${n}.`, 4000); } })); q.catch(() => omrPdfs.delete(blob)); omrPdfs.set(blob, q); }
  return omrPdfs.get(blob);
}
// pictures and PDFs from the file dialog, by drag & drop or from the clipboard
async function omrFiles(files, name) {
  files = [...files].filter((f) => /^image\//.test(f.type) || /pdf/.test(f.type) || /\.(pdf|png|jpe?g|webp|gif|bmp|heic|heif|avif)$/i.test(f.name || ''));
  if (!files.length) { toast('Das ist weder ein Bild noch ein PDF.', 2500); return; }
  if (omr.busy) { toast('Es läuft noch eine Erkennung …', 2000); return; }
  const srcs = [];
  try {
    for (const f of files.sort((a, b) => (a.name || '').localeCompare(b.name || '', undefined, { numeric: true }))) {
      if (/pdf/.test(f.type) || /\.pdf$/i.test(f.name || '')) {
        srcs.push(...(await omrPdf(f)).map((_, page) => Object.assign(async (w) => (await omrPdf(f))[page](w), { from: { blob: f, page } })));
      } else {
        srcs.push(Object.assign(async () => { const img = new Image(), u = URL.createObjectURL(f); img.src = u; try { await img.decode(); } catch (e) { throw new Error(`„${f.name || 'Bild'}“ lässt sich nicht öffnen (Format)`); } finally { setTimeout(() => URL.revokeObjectURL(u), 20000); } return img; }, { photo: /jpe?g|hei[cf]|webp|avif/i.test(f.type || f.name), from: { blob: f } }));
      }
    }
  } catch (err) { toast('Das PDF lässt sich nicht öffnen: ' + err.message, 3500); return; }
  if (!omr.title) omr.title = name || (files[0].name || 'Eingefügte Noten').replace(/\.[^.]+$/, '');
  omrStopCam();
  omrRun(srcs);
}
$('omrFile').onchange = (e) => { const files = [...e.target.files]; e.target.value = ''; if (files.length) omrFiles(files); };
$('omrPaste').onclick = async () => {
  const hint = matchMedia('(pointer: coarse)').matches ? 'Kopiere zuerst ein Bild. PDFs bitte über „Foto / PDF“ wählen.' : 'Kopiere zuerst ein Bild oder PDF und drücke dann Strg+V.';
  if (!navigator.clipboard || !navigator.clipboard.read) { toast('Dieser Browser erlaubt den Knopf nicht – bitte Strg+V drücken.', 3500); return; }
  try {
    const out = [];
    for (const it of await navigator.clipboard.read()) {
      const t = it.types.find((q) => /^image\/|pdf/.test(q));
      if (t) out.push(new File([await it.getType(t)], /pdf/.test(t) ? 'Eingefügt.pdf' : 'Eingefügt.png', { type: /pdf/.test(t) ? 'application/pdf' : t }));
    }
    if (out.length) omrFiles(out, 'Eingefügte Noten'); else toast('In der Zwischenablage ist kein Bild. ' + hint, 4000);
  } catch (err) { toast(err.name === 'NotAllowedError' ? 'Zugriff auf die Zwischenablage nicht erlaubt – Strg+V geht trotzdem.' : 'Einfügen ging nicht. ' + hint, 4000); }
};
// Ctrl+V: in the dialog always; elsewhere a copied picture or PDF opens the dialog
window.addEventListener('paste', (e) => {
  const open = !$('omr').classList.contains('hidden');
  if (!open && e.target && e.target.closest && e.target.closest('input, textarea, [contenteditable=true]')) return;
  const dt = e.clipboardData; if (!dt) return;
  let fs = [...dt.files];
  if (!fs.length) fs = [...dt.items].filter((i) => i.kind === 'file').map((i) => i.getAsFile()).filter(Boolean);
  fs = fs.filter((f) => /^image\/|pdf/.test(f.type));
  if (!fs.length) { if (open) toast('In der Zwischenablage ist kein Bild oder PDF.', 2500); return; }
  e.preventDefault();
  if (!open) { omr.title = ''; omrOpen(true); }
  omrFiles(fs, /^image\.\w+$/.test(fs[0].name || '') ? 'Eingefügte Noten' : null);
});
{
  const box = $('omr'), stage = box.querySelector('.omr-stage');
  box.addEventListener('dragover', (e) => { e.preventDefault(); e.stopPropagation(); stage.classList.add('drop'); });
  box.addEventListener('dragleave', () => stage.classList.remove('drop'));
  box.addEventListener('drop', (e) => { e.preventDefault(); e.stopPropagation(); stage.classList.remove('drop'); if (e.dataTransfer.files.length) omrFiles(e.dataTransfer.files); });
}
// hymnals: which of the songs on the pages, and what happens with their verses (js/omrblock.js, js/strophen.js)
const scanBlock = () => import('./omrblock.js');
async function omrSongs() {
  const { songsIn, mainSong } = await scanBlock(), S = songsIn(omr.results), n = S.filter((s) => s.title).length, k = JSON.stringify(S); if (k === omr.songs) return; omr.songs = k;
  const sel = $('omrSong'), m = mainSong(omr.results), o = [...(n > 1 ? [['each', `Alle ${n}, jedes als eigenes Stück`]] : []), ...S.map((s, i) => [i, s.title || 'Anfang der Seite (Ende eines Liedes)']), ['-1', 'Alles in einem Stück']];
  sel.innerHTML = o.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join(''); sel.value = n > 1 ? 'each' : String(m); $('omrSongL').classList.toggle('hidden', S.length < 2);
}
$('omrVer').value = settings.scan.verse || 'text'; $('omrVer').onchange = () => { settings.scan.verse = $('omrVer').value; saveSettings(); };
// all verses of a piece under the notes or written out; the answer says what happened
async function versesDo(sc, how) {
  if (how !== 'under' && how !== 'out') return ''; const V = await import('./strophen.js'), I = V.info(sc); if (how === 'under' ? !I.more : I.rows + I.more < 2) return '';
  const r = how === 'under' ? V.allUnder(sc) : V.writeOut(sc); if (!r.ok) return r.need ? 'Dafür braucht das Stück zuerst eine Strophe unter den Noten.' : 'Die Silben der Strophen passen nicht zur Melodie. Sie bleiben als Text unter dem Stück.';
  return (how === 'under' ? (r.done === 1 ? 'Eine weitere Strophe steht' : `${r.done} weitere Strophen stehen`) + ' unter den Noten.' : `Das Stück ist für ${r.done} Strophen ausgeschrieben.`) + (r.rest ? ` ${r.rest === 1 ? 'Eine Strophe passt' : r.rest + ' Strophen passen'} nicht und ${r.rest === 1 ? 'bleibt' : 'bleiben'} als Text darunter.` : '') + (r.off ? ` Bei ${r.off} ${r.off === 1 ? 'Silbe' : 'Silben'} bitte nachsehen.` : '');
}
$('omrSong').onchange = () => omr.results.length && omrShow();
// a full score: everything or only what is sung
async function omrRowsAsk() {
  const R = omr.results.some((r) => r.systems.some((s) => s.staves.length > 6)) ? (await import('./omrpartitur.js')).rowsIn(omr.results) : null, on = !!R && R.sung > 0 && R.sung < R.n; $('omrRowsL').classList.toggle('hidden', !on); if (!on) return;
  const o = $('omrRows').options; o[0].textContent = `Alle ${R.n} Stimmen`; o[1].textContent = R.sung === 1 ? 'Nur die Singstimme' : `Nur die ${R.sung} Singstimmen`;
}
$('omrRows').value = settings.scan.rows || 'all'; $('omrRows').onchange = () => { settings.scan.rows = $('omrRows').value; saveSettings(); if (omr.results.length) omrShow(); };
$('omrClef').onchange = $('omrKey').onchange = $('omrLyr').onchange = () => omr.results.length && omrShow();
// print or handwriting: the pages are read anew, but only when asked to
$('omrArt').onchange = () => { omr.art = $('omrArt').value; if (omr.busy || !omr.results.length) return; omr.pages.forEach((p) => { p.res = null; }); omrChanged(); $('omrInfo').textContent = ''; omrWarn(null); toast('Tippe auf „Noten lesen“, dann werden die Seiten neu gelesen.', 3500); };
// srcs: pictures / canvases or functions that deliver one; they become the next pages and are read
function omrRun(srcs) {
  const n = omr.pages.length; for (const q of srcs) omr.pages.push(omrPage(q, { photo: !!q.photo, from: q.from }));
  if (n && omr.pages.some((p) => p.skip)) omr.pages.slice(n).forEach((p) => { p.skip = false; });
  omr.cur = Math.min(omr.pages.length - 1, n + (omr.at || 0)); omr.at = 0; omrChanged(); omrThumbs();
}
// ----- which pages belong to the piece: every page that is not read yet has a tick -----
const omrTodo = () => omr.pages.filter((p) => !p.res && !p.pend && !p.skip);
// small pictures of all pages, one after the other while nothing else runs
async function omrThumbs() {
  const no = (omr.th = (omr.th || 0) + 1);
  for (const p of [...omr.pages]) {
    if (omr.th !== no || omr.busy) return; if (p.thumb || !omr.pages.includes(p)) continue;
    try { const c = await p.raw(260); if (omr.th !== no) { letGo(c); return; } p.thumb = thumbOf(c); letGo(c); } catch (e) { console.warn('Vorschau der Seite:', e); p.bad = true; continue; }
    const d = $('omrTray').querySelector(`[data-i="${omr.pages.indexOf(p)}"] .omr-th`); if (d) omrThDraw(d, p); await new Promise((r) => setTimeout(r));
  }
  if (omr.pages.length && !omr.busy) omrKeep();
}
// "1-3, 7" -> set of page numbers; null when it makes no sense
function pageSet(s, n) {
  const out = new Set(); for (const q of String(s).split(/[,;\s]+(?![-–])/).map((x) => x.trim()).filter(Boolean)) { const m = /^(\d+)?\s*([-–])?\s*(\d+)?$/.exec(q); if (!m || (!m[1] && !m[3])) return null; const a = m[1] ? +m[1] : 1, b = m[2] ? (m[3] ? +m[3] : n) : a; for (let i = Math.min(a, b); i <= Math.max(a, b) && i <= n; i++) if (i > 0) out.add(i); }
  return out;
}
const pageText = (L) => { const out = []; for (let i = 0; i < L.length;) { let j = i; while (L[j + 1] === L[j] + 1) j++; out.push(j > i ? `${L[i]}–${L[j]}` : `${L[i]}`); i = j + 1; } return out.join(', '); };
$('omrAdj').onclick = () => { const on = $('omr').classList.toggle('omr-adj'); $('omrAdj').setAttribute('aria-expanded', on); };
function omrPickBar() {
  const P = omr.pages, open = P.filter((p) => !p.res && !p.pend), on = !omr.busy && !omr.stream && !omr.crop && P.length > 1 && open.length > 0 && !omr.plain, b = $('omrPick'); b.classList.toggle('hidden', !on); b.classList.toggle('few', P.length < 9); if (!on) return;
  b.querySelector('[data-p=one]').textContent = `Nur Seite ${omr.cur + 1}`; b.querySelector('[data-p=one]').classList.toggle('hidden', omr.cur < 0);
  const i = b.querySelector('input'); if (document.activeElement !== i) { i.value = pageText(P.map((p, k) => (p.res || p.skip ? 0 : k + 1)).filter(Boolean)); i.classList.remove('bad'); }
}
const omrPickSet = (f) => { omr.pages.forEach((p, i) => { if (!p.res) p.skip = !f(p, i); }); omrTray(); omrKeep(); };
$('omrPick').onclick = (e) => { const k = e.target.closest('button'); if (!k) return; const w = k.dataset.p; omrPickSet((p, i) => (w === 'all' ? true : w === 'none' ? false : i === omr.cur)); };
$('omrPick').querySelector('input').oninput = (e) => { const s = pageSet(e.target.value, omr.pages.length); e.target.classList.toggle('bad', !s); if (s) omrPickSet((p, i) => s.has(i + 1)); };
$('omrPick').querySelector('input').onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.target.blur(); omrPickBar(); } };
// pages without a tick wait aside: for another piece, or until they are taken in after all
function omrAside() { const r = omr.pages.filter((p) => p.skip && !p.res); if (!r.length) return; const c = omr.pages[omr.cur]; r.forEach((p) => { p.was = omr.pages.indexOf(p); }); omr.rest = [...(omr.rest || []), ...r]; omr.pages = omr.pages.filter((p) => !r.includes(p)); omr.cur = Math.max(0, omr.pages.indexOf(c)); }
// the piece is done: what is left over is offered for the next one
function omrNext() {
  if (omr.pages.some((p) => p.skip && !p.res)) omrAside(); const r = omr.rest || [], t = omr.title; omrReset(); if (!r.length) return;
  r.forEach((p) => { p.skip = false; p.key = null; }); omr.pages = r; omr.title = t; omr.cur = 0; omrChanged(); omrThumbs();
}
// ----- the scan is kept on the device while it grows (js/scanstore.js) -----
let keepQ = Promise.resolve();
function omrKeep(pg = null) {
  const job = omr.job || (omr.pages.length ? (omr.job = newJob()) : null); if (!job) return keepQ;
  (omr.rest || []).forEach((p) => { p.skip = true; }); const pages = [...omr.pages, ...(omr.rest || [])], title = omr.title, plain = !!omr.plain;
  return (keepQ = keepQ.then(async () => {
    if (job.gone) return; if (!pages.length) { job.gone = true; if (omr.job === job) omr.job = null; await dropJob(job.id); return; }
    job.plain = plain; job.src = omr.src || job.src || ''; await saveJob(job, pages, title); if (pg && pg.res) await savePage(pg);
  }).catch((e) => { console.warn('Scan sichern:', e); if (!omr.full && /Quota/i.test(e.name + e.message)) { omr.full = true; toast('Der Speicher ist voll: Die Seiten können nicht zwischengespeichert werden.', 4000); } }));
}
// closed on purpose, or closed by the system while another app was in front: no crash
const scanBye = (on) => { try { if (on && omr.busy && omr.job) localStorage['cantoro-scan-bye'] = omr.job.id; else if (!on) delete localStorage['cantoro-scan-bye']; } catch (e) { /* ignore */ } };
window.addEventListener('pagehide', () => scanBye(true)); document.addEventListener('visibilitychange', () => scanBye(document.visibilityState === 'hidden'));
const byPurpose = (id) => { try { return localStorage['cantoro-scan-bye'] === id; } catch (e) { return false; } };
// scans that were not finished: offered as long as the dialog is empty
async function omrOld() {
  const box = $('omrOld'), L = await openJobs(omr.job && omr.job.id).catch(() => []); if (omr.pages.length) return;
  box.innerHTML = L.map((j, i) => { const d = j.pages.filter((p) => p.done).length, n = j.pages.filter((p) => !p.skip || p.done).length || j.pages.length; return `<div><span><b>${esc(j.title || 'Scan')}</b><small>${!d ? `${j.pages.length} ${j.pages.length > 1 ? 'Seiten' : 'Seite'}, noch nicht gelesen` : d < n ? `${d} von ${n} Seiten gelesen` : n > 1 ? `${n} Seiten gelesen` : 'gelesen, noch nicht geöffnet'}</small></span><button class="btn primary" data-go="${i}">${!d ? 'Ansehen' : d < n ? 'Weiterlesen' : 'Öffnen'}</button><button class="btn ghost" data-del="${i}" title="Verwerfen" aria-label="Verwerfen"><svg class="i"><use href="#i-trash"/></svg></button></div>`; }).join('');
  box.classList.toggle('hidden', !L.length);
  box.onclick = async (e) => {
    const b = e.target.closest('button'); if (!b) return; const j = L[+(b.dataset.go || b.dataset.del)], d0 = j.pages.some((p) => p.done) || j.busy;
    if (b.dataset.del) { await dropJob(j.id).catch(() => {}); omrOld(); return; }
    b.disabled = true; const P = await loadJob(j).catch((er) => { console.warn(er); return []; }); if (omr.pages.length) return;
    if (!P.length) { toast('Dieser Scan lässt sich nicht mehr laden.', 3000); await dropJob(j.id).catch(() => {}); omrOld(); return; }
    omr.job = { ...newJob(), id: j.id, soft: +(j.soft || 0) };
    if (j.busy && !byPurpose(j.id)) { omr.job.soft++; omr.job.hurt = j.busy; } // the page of the crash is read carefully, after a second crash all of them
    scanBye(false); omr.title = j.title; omr.src = j.src || ''; if (j.plain) { omr.plainAuto = true; omrPlain(true); }
    for (const q of P) {
      const p = omrPage(q.page != null ? async (w) => (await omrPdf(q.blob))[q.page](w) : blobPage(q.blob), { photo: q.photo, from: { blob: q.blob, page: q.page } });
      Object.assign(p, { key: q.key, quad: q.quad, half: q.half, turn: q.turn, blur: q.blur, skip: !!q.skip && !q.res, res: q.res });
      if (q.thumb) try { const m = await createImageBitmap(q.thumb); p.thumb = thumbOf(m); m.close(); } catch (er) { /* drawn again while reading */ }
      omr.pages.push(p);
    }
    if (j.live) await liveAgain(j.live);
    omr.cur = 0; omrChanged(); omrThumbs(); if (d0 && omr.pages.some((p) => !p.res)) omrRead(); // a scan that has not begun yet: the pages can be chosen
  };
}
// ----- finished scans stay on the device with their files and can be compared with the piece (js/scancmp.js) -----
var scanCmp = null;
async function scanStay(sc, imgs, pages) {
  const files = [...new Set(pages.map((p) => p.from && p.from.blob).filter(Boolean))], id = sc.scan.id;
  const s = JSON.stringify(sc), th = pages.find((p) => p.thumb), thumb = th ? await new Promise((ok) => th.thumb.toBlob(ok, 'image/jpeg', 0.8)).catch(() => null) : null;
  const size = files.reduce((a, f) => a + f.size, 0) + imgs.reduce((a, q) => a + (q.blob ? q.blob.size : 0), 0);
  try { await putScan({ id, at: Date.now(), title: sc.title || 'Scan', pages: imgs.length, size, thumb, files, first: s, now: s }); await savePics(id, imgs); }
  catch (e) { // no room for the originals: at least the pages for the check
    console.warn('Scan aufheben:', e); await dropScan(id).catch(() => {}); await savePics(id, imgs).catch(() => {});
    toast('Der Speicher ist voll: Die Originale dieses Scans konnten nicht aufgehoben werden. Unter „Editor → Noten erkennen“ kannst du ältere Scans löschen.', 5000);
  }
}
const mbOf = (n) => (n > 1e5 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.round(n / 1024) + ' KB');
var scanRun = 0;
async function scanList() {
  // called twice in a row: only the last call draws, else what is added at the end stands there twice
  const run = ++scanRun, [L, n] = await Promise.all([allScans().catch(() => []), countLern().catch(() => 0)]); if (run !== scanRun) return;
  const box = $('omrDocs'), ln = box.querySelector('.od-ln[open]'), open = box.querySelector('.od details[open]'), was = open && open.dataset.id;
  if (box.url) box.url.forEach((u) => URL.revokeObjectURL(u)); box.url = []; const url = (b) => { const u = URL.createObjectURL(b); box.url.push(u); return u; };
  $('omr').classList.toggle('omr-kept', !!L.length); const sum = L.reduce((a, r) => a + r.size, 0);
  box.innerHTML = L.length ? `<h3>Gescannte Noten <small>${mbOf(sum)} auf diesem Gerät</small></h3>` + L.map((r) => `<div class="od"><button class="od-go" data-go="${r.id}" title="Blatt und gelesene Noten vergleichen">${r.thumb ? `<img src="${url(r.thumb)}" alt="">` : '<span class="od-no"></span>'}<span><b>${esc(r.title)}</b><small>${new Date(r.at).toLocaleDateString('de-DE')} · ${r.pages === 1 ? '1 Seite' : r.pages + ' Seiten'} · ${mbOf(r.size)}</small></span><em>Vergleichen</em></button>
    <details data-id="${r.id}"${was === r.id ? ' open' : ''}><summary title="Mehr" aria-label="Mehr zu ${esc(r.title)}">⋯</summary><div><button data-ck="${r.id}">Prüfen</button><button data-ed="${r.id}">Noten öffnen</button><button data-sv="${r.id}">In Dateien speichern</button>${r.piece ? '' : `<button data-pt="${r.id}">In Teile aufteilen</button>`}<button data-of="${r.id}">Original speichern</button><button data-re="${r.id}">Neu lesen</button><button class="od-x" data-del="${r.id}">Löschen</button></div></details></div>`).join('') : '';
  if (L.length || n) box.insertAdjacentHTML('beforeend', `<details class="od-ln"${ln ? ' open' : ''}><summary>Berichtigte Takte zum Trainieren <small>${n}</small></summary><p>Jeder Takt, den du beim Prüfen berichtigst oder bestätigst, wird mit seinem Ausschnitt vom Blatt gesammelt. Fehler, die dir erst später auffallen, zählen auch, egal ob du sie hier oder im Notensatz berichtigst. Takte, die eine KI gelesen und du übernommen hast, sind gekennzeichnet. Damit lässt sich die Erkennung am PC weiter trainieren. ${gives() ? 'Neue Takte werden im Hintergrund hochgeladen (Einstellungen → Datenschutz).' : 'Alles bleibt auf diesem Gerät, bis du es speicherst.'}</p><label class="sw"><input type="checkbox" data-lern${settings.lern === false ? '' : ' checked'}><span>Sammeln</span></label><label class="srow">Später geänderte Takte <select data-late>${[['ask', 'Nachfragen'], ['auto', 'Automatisch ablegen'], ['off', 'Nicht sammeln']].map(([k, t]) => `<option value="${k}"${k === (settings.lernLate || 'ask') ? ' selected' : ''}>${t}</option>`).join('')}</select></label><div class="row-inline"><button class="btn" data-ln="zip"${n ? '' : ' disabled'}>${ico('download')} Als Datei speichern</button><button class="btn ghost" data-ln="del"${n ? '' : ' disabled'}>Löschen</button></div></details>`);
  box.classList.toggle('hidden', !L.length && !n);
}
$('omrDocs').onclick = async (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.ln === 'zip') { b.disabled = true; try { const [M, X] = await Promise.all([import('./lern.js'), import('./export.js')]), z = await M.lernZip(X.zip); download(z.blob, `cantoro-paare-${new Date().toISOString().slice(0, 10)}.zip`); toast(`${z.n} Takte gespeichert. Am PC in den Ordner training/paare legen.`, 4500); } finally { b.disabled = false; } return; }
  if (b.dataset.ln === 'del') { if (confirm('Alle gesammelten Takte löschen? Deine Stücke und Scans bleiben.')) { await dropLern().catch(() => {}); scanList(); } return; }
  const d = b.dataset, id = d.go || d.ck || d.ed || d.of || d.sv || d.re || d.del || d.pt; b.closest('.od').querySelector('details').open = false;
  if (d.go) return void scanView(id); if (d.ck) return void scanCheck(id); const r = await getScan(id); if (!r) return void scanList();
  if (d.ed) scanOpen(r, null); if (d.pt) return void splitScan(id);
  if (d.sv) { scanOpen(r, null); $('edSave').click(); }
  const files = r.files.length || !r.of ? r.files : ((await getScan(r.of)) || r).files; // the parts of a stack share one original
  if (d.of) files.forEach((f, i) => setTimeout(() => download(f, f.name || `${r.title.replace(/[\\/:*?"<>|]/g, '')}${files.length > 1 ? ' ' + (i + 1) : ''}.${/pdf/.test(f.type) ? 'pdf' : /png/.test(f.type) ? 'png' : 'jpg'}`), i * 400));
  if (d.re) { if (omr.busy) { toast('Es wird gerade schon gelesen.', 2000); return; } const own = r.piece ? ((await loadPics(id)) || []).map((q) => q.blob).filter(Boolean) : []; omrReset(); omr.title = r.title; omrFiles((own.length ? own : r.files).map((f, i) => (f.name ? f : new File([f], `Seite ${i + 1}.${/pdf/.test(f.type) ? 'pdf' : 'jpg'}`, { type: f.type })))); }
  if (d.del && confirm(`Die gescannten Blätter von „${r.title}“ löschen?\n\nDas Stück selbst bleibt. Es lässt sich dann aber nicht mehr mit dem Original vergleichen.`)) { await scanGone(id); scanList(); }
};
/** a scan is deleted; the original goes on to another part of its stack */
async function scanGone(id) { const r = await getScan(id).catch(() => null), L = r && r.files.length ? (await allScans().catch(() => [])).filter((x) => x.of === id) : []; if (L.length) for (const [i, x] of L.entries()) { const q = { ...x, of: L[0].id }; if (!i) { delete q.of; q.files = r.files; q.size += r.files.reduce((a, f) => a + f.size, 0); } await putScan(q); } await dropScan(id).catch(() => {}); omrPages[id] = null; }
$('omrDocs').onchange = (e) => { if (e.target.dataset.lern != null) { settings.lern = e.target.checked; saveSettings(); } if (e.target.dataset.late != null) { settings.lernLate = e.target.value; saveSettings(); } };
document.addEventListener('pointerdown', (e) => { document.querySelectorAll('#omrDocs .od details[open]').forEach((q) => { if (!q.contains(e.target)) q.open = false; }); }, true);
// the open tab with this scan, otherwise null
const scanTab = (id) => docs.order.find((k) => { if (isRef(k)) return false; const s = k === docs.active ? editor.sc : readDoc(k); return s && s.scan && s.scan.id === id; }) || null;
async function scanView(id, bar = null) {
  const no = (scanView.no = (scanView.no || 0) + 1), [r, imgs] = await Promise.all([getScan(id).catch(() => null), omrPages[id] || loadPics(id).catch(() => null)]), tab = scanTab(id); if (scanView.no !== no) return;
  let sc = tab ? (tab === docs.active ? editor.sc : readDoc(tab)) : r ? JSON.parse(r.now) : null, old = false;
  if (!imgs || !sc) { toast('Von diesem Stück sind keine Blätter gespeichert.', 3000); scanShut(); return; }
  const n = ((sc.scan || {}).bars || []).length; if (r && edLayout(sc).nMeas !== n) { sc = JSON.parse(r.first); old = true; }
  const { openCompare } = await import('./scancmp.js'); if (scanView.no !== no || activeTab !== 'scan') return;
  if (scanCmp) scanCmp.close(); scanCmp = openCompare($('scanCmp'), { id, sc: JSON.parse(JSON.stringify(sc)), scan: sc.scan, imgs, bar, old, title: sc.title, side: settings.cmpSide ?? innerWidth > 1100, onSide: (on) => { settings.cmpSide = on; saveSettings(); }, bitmap: scanBitmap, onClose: scanShut, onCheck: old || !(sc.scan || {}).bars ? null : () => scanCheck(id), onPick: (m, gi) => { if (!scanChk) return false; chkPick(m, gi); return true; }, onEdit: (m) => scanOpen(r, old ? null : m, id) }); $('omr').classList.add('omr-under'); liveBar();
}
function scanShut() { plausClose(); chkEnd(); scanView.no = (scanView.no || 0) + 1; if (scanCmp) scanCmp.close(); scanCmp = null; $('omr').classList.remove('omr-under'); liveBar(); }
// ----- the check with its fixed place on the scan page: the whole sheet and the notes read from it, beside them the questions -----
function chkEnd() { if (!scanChk) return; clearTimeout(scanChk.t); scanChk = null; editor.away = false; $('tab-scan').classList.remove('chk', 'chk-bl', 'chk-piece'); { const b = document.querySelector('#scanChk > .chk-bar'); if (b) b.remove(); } if (scanCmp) scanCmp.flags(null); $('app').classList.remove('chkfull'); $('scanChk').classList.add('hidden'); }
// a part of a stack is a piece of the files already, so saving it does not make a second one
const scanDoc = (r) => openInTab(JSON.parse(r.now), { dirty: !r.piece || r.now !== r.first, ...(r.piece ? { piece: r.piece } : {}) });
const nextPart = async (id) => { const r = await getScan(id).catch(() => null), n = r && r.next && (await getScan(r.next).catch(() => null)); return { part: !!(r && r.no), next: n && n.now ? { id: n.id, n: r.no + 1 } : null }; };
async function scanCheck(id, at = null, from = 0) {
  const tab = scanTab(id), r = tab ? null : await getScan(id).catch(() => null); if (!tab && !r) { toast('Dieses Stück ist nicht mehr da.', 2500); return; }
  if (activeTab !== 'scan') omrOpen(true, true); plausClose(); editor.away = true;
  if (tab) { if (tab !== docs.active) activateDoc(tab); } else scanDoc(r);
  scanChk = { id, ...(await nextPart(id)) }; $('tab-scan').classList.add('chk'); $('app').classList.add('chkfull'); // on the phone the check has the whole screen (style.css)
  $('scanChk').classList.remove('hidden');
  await scanView(id, at ? edLayout(editor.sc).measAt(Math.max(0, editor.timeOf(at.gi, at.ei - 1, at.v))) : null);
  if (!scanChk || scanChk.id !== id) return; if (!scanCmp) { chkEnd(); scanOpen(null, null, id); plausOpen(); return; } // no sheet kept: the notes are checked in the editor
  await plausOpen({ quiet: true, from }); if (at && scanChk) { chkSel(at.gi, at.v, at.ei); nqOpen(null, null, true); }
}
function chkSel(gi, v, ei) { editor.staff = gi; editor.voice = v; editor.sel = ei; editor.anchor = null; editor.msel = []; editor.marks = []; editor.selByUser = true; editor.notify(); }
// a bar tapped on the sheet or in the notes: it can be changed right away
function chkPick(m, gi) {
  if (nq && nq.draft && takt.over(nq.draft)) { toast('Erst muss der angefangene Takt aufgehen. Oder mit „Zurücksetzen“ verwerfen.', 2800); return; }
  tmClose(); const back = scanChk.sheet; if (back) chkSheet(null, false);
  if (plaus && plaus.list.length) { // a marked bar: its question; once more: its notes
    const has = (q, n) => q.m === m && (!n || q.gi === gi || (q.peers || []).some((o) => o.gi === gi)); let k = plaus.list.findIndex((q) => has(q, true)); if (k < 0) k = plaus.list.findIndex((q) => has(q)); if (k >= 0 && (back || nq || k !== plaus.i)) { if (nq) nqClose(false); plaus.i = k; plausShow(); return; }
  }
  if (nq) nqClose(); const L = edLayout(editor.sc), g = gi ?? editor.staff; let q = null; for (let v = 0; v < 4 && !q; v++) q = ((L.pv[v] || [])[g] || []).find((z) => z.first && L.measAt(z.t + 0.01) === m && (q = { v, ei: z.ei })) && q;
  if (!q) { toast('In diesem Takt beginnt hier keine Note.', 2200); return; }
  engine.init(); chkSel(g, q.v, q.ei); nqOpen(null, null, true);
}
// on with the piece: practise it or go on in the editor
function scanChkOut(to, from = null) {
  const m = scanCmp ? scanCmp.bar() : 0, id = scanChk && scanChk.id; if (to === 'edit' && from != null) { settings.checkIn = 'edit'; saveSettings(); }
  scanShut(); if (to === 'score') { showTab('score'); return; } scanOpen(null, m, id); if (from != null) setTimeout(() => plausOpen({ from }), 200);
}
// the piece in the editor, at a bar
function scanOpen(r, m, id = r && r.id) {
  const tab = scanTab(id); if (!tab && !r) return; if (tab) { if (tab !== docs.active) activateDoc(tab); } else scanDoc(r);
  $('library').classList.add('hidden'); showTab('edit'); if (m != null) setTimeout(() => editorAtBar(m), 120);
}
// from the editor: the sheet of the bar at the cursor
function scanFromEdit() {
  const S = editor.sc.scan; if (!S || !S.id || !S.bars) { toast('Dieses Stück wurde nicht gescannt.', 2500); return; }
  const L = edLayout(editor.sc), q = editor.sel >= 0 && L.pv[editor.voice][editor.staff].find((p) => p.ei === editor.sel), m = q ? L.measAt(q.t) : 0; scanShut(); omrOpen(true, true); scanView(S.id, m);
}
$('eaCmp').onclick = scanFromEdit; $('eaHand').onclick = () => handOpen(); $('eaLate').onclick = () => lernLater(editor.sc, true);
// Android, on wish: reading goes on behind another app (js/wachton.js). Needs more battery and stops music of other apps
$('omrWakeL').classList.toggle('hidden', !canWake()); $('omrWake').checked = !!settings.scanWake;
const omrWakeOn = async () => { if (!settings.scanWake || !canWake() || !omr.busy) return; scanKeys = true; if (!(await wakeStart(omr.title))) { wakeEnd(); scanKeys = false; toast('Der Browser erlaubt das Weiterlesen bei anderer App gerade nicht.', 3000); } };
$('omrWake').onchange = (e) => { settings.scanWake = e.target.checked; saveSettings(); if (e.target.checked) omrWakeOn(); else { wakeEnd(); scanKeys = false; } };
// stops at once: the page under way is given up, pages that were read stay. Words that are still missing follow in the background
let omrHeld = null;
function omrHalt() { omr.hold = true; $('omrBusy').classList.add('hidden'); if (omrHeld) omrHeld(); liveBar(); }
$('omrHold').onclick = omrHalt;
// ✕: reading stops, the pages stay. Once more: the scan is put aside, it waits in the list of unfinished ones
$('omrBin').onclick = async () => {
  if (omr.busy) { omrHalt(); toast('Angehalten. Die erkannten Seiten bleiben, bis du sie verwirfst.', 2800); return; }
  const some = !omr.done && !!omr.job; omrStopCam(); if (some) { omrKeep(); await keepQ; } omrReset(); omrTray(); omrOld(); if (some) toast('Aufgehoben: Du findest den Scan hier unter den angefangenen.', 2800);
};
/** the sheet that is being read, onto the stand in Noten. Photos become a PDF among the files; what is read later lies in the same folder */
async function omrSing() {
  const P = omr.pages; if (!P.length) return; const B = [$('omrSing'), $('omrSing2')]; if (B[0].disabled) return; B.forEach((b) => { b.disabled = true; });
  try {
    let rec = omr.src ? await store.get('scores', omr.src).catch(() => null) : null; if (rec && docKind(rec) === 'score') rec = null; const run = omr.job, at = Math.max(0, omr.cur);
    if (!rec) {
      const from = P[0].from && P[0].from.blob, one = from && /pdf/.test(from.type) && P.every((p) => p.from && p.from.blob === from), title = omr.title && !/^(Fotografierte|Eingefügte) Noten$/.test(omr.title) ? omr.title : plainName(); let data;
      if (one) data = await from.arrayBuffer(); else {
        toast('Das Blatt wird vorbereitet …', 2500); const X = await import('./export.js'), L = [];
        for (const p of [...P]) { const src = await p.get(1800), t = omrTurn(p), w = src.naturalWidth || src.width, h = src.naturalHeight || src.height, k = Math.min(1, 2000 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round((t % 2 ? h : w) * k); c.height = Math.round((t % 2 ? w : h) * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.translate(c.width / 2, c.height / 2); g.rotate((t * Math.PI) / 2); g.drawImage(src, (-w * k) / 2, (-h * k) / 2, w * k, h * k); letGo(src); L.push({ w: c.width, h: c.height, data: new Uint8Array(await (await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.86))).arrayBuffer()) }); letGo(c); await new Promise((r) => setTimeout(r, 20)); }
        data = await X.imagesPdf(L, { title }).arrayBuffer();
      }
      rec = { id: 's' + Date.now() + Math.random().toString(36).slice(2, 7), name: title, file: title.replace(/[\\/:*?"<>|]/g, '') + '.pdf', mime: 'application/pdf', data, added: Date.now(), opened: Date.now(), fav: false, settings: {}, ann: {}, view: {}, folder: '' };
      await store.put('scores', rec); if (omr.job === run) { omr.src = rec.id; omrKeep(); }
    }
    omr.along = !!omr.busy; await singOpen(rec); if (omr.along) toast('Gelesen wird nebenher weiter. Du bekommst Bescheid, sobald du die Noten schließt.', 3500);
  } catch (e) { console.error(e); toast('Das Blatt ließ sich nicht öffnen: ' + e.message, 3500); } finally { B.forEach((b) => { b.disabled = false; }); }
}
$('omrSing').onclick = $('omrSing2').onclick = omrSing;
// throw the scan away: pages and what was read are gone
$('omrToss').onclick = async () => {
  const live = omr.live && omr.live.id;
  if (omr.pages.length > 1 && omr.pages.some((p) => p.res) && !confirm(live ? 'Diesen Scan verwerfen? Alle Seiten, die gelesenen Noten und deine Korrekturen werden gelöscht.' : 'Diesen Scan verwerfen? Alle Seiten und was schon gelesen ist werden gelöscht.')) return;
  const job = omr.job; if (job) { job.gone = true; omr.job = null; } omrReset(); omrStopCam(); omrTray();
  if (job) { keepQ = keepQ.then(() => dropJob(job.id)).catch(() => {}); await keepQ; }
  if (live) { const t = scanTab(live); if (t) closeDoc(t, true); delete omrPages[live]; await dropScan(live).catch(() => {}); scanList(); }
  omrOld(); toast('Scan verworfen', 1500);
};
// read all pages that are not read yet, one after the other
const omrAt = (pc, x, word) => { const bar = $('omrBusy'); bar.querySelector('b').textContent = word; bar.querySelector('i').style.width = (x * 100).toFixed(1) + '%'; bar.querySelector('em').textContent = pc + ' %'; };
// reading goes on while another area is used: how far it is, and a card with "Prüfen" when it is done. Never over notes that are open in Noten
const omrBg = document.createElement('button'); omrBg.id = 'omrBg'; omrBg.className = 'omr-bg hidden'; omrBg.innerHTML = '<svg class="i"><use href="#i-omr"/></svg><b></b><span class="a2n-bar"><i></i></span><em></em>'; $('app').append(omrBg);
// held for a moment it can be dragged along all four edges of the screen; the place is kept (settings.omrBg: [edge, 0–1 along it])
{
  const B = omrBg; let g = null, eat = false;
  B.place = (p = settings.omrBg) => {
    B.classList.toggle('put', !!p); if (!p) { B.removeAttribute('data-e'); B.style.left = B.style.top = ''; return; }
    const [e, k] = p; B.dataset.e = e; const W = innerWidth, H = innerHeight, w = B.offsetWidth, h = B.offsetHeight, x = k * (W - w), y = k * (H - h);
    B.style.left = Math.round(e === 'l' ? 0 : e === 'r' ? W - w : x) + 'px'; B.style.top = Math.round(e === 't' ? 0 : e === 'b' ? H - h : y) + 'px';
  };
  const at = (x, y) => { const W = innerWidth, H = innerHeight, d = { l: x, r: W - x, t: y, b: H - y }, e = Object.keys(d).reduce((a, b) => (d[b] < d[a] ? b : a)), w = B.offsetWidth, h = B.offsetHeight, k = e === 'l' || e === 'r' ? (y - h / 2) / Math.max(1, H - h) : (x - w / 2) / Math.max(1, W - w); return [e, Math.max(0, Math.min(1, k))]; };
  const lift = () => { if (!g) return; g.on = true; B.classList.add('drag'); if (navigator.vibrate && g.touch) navigator.vibrate(12); };
  const end = (e) => { if (!g || e.pointerId !== g.id) return; clearTimeout(g.t); if (g.on) { eat = true; setTimeout(() => { eat = false; }, 350); if (g.p) { settings.omrBg = g.p; saveSettings(); } } B.classList.remove('drag'); g = null; };
  B.addEventListener('pointerdown', (e) => { if (e.button) return; g = { id: e.pointerId, x: e.clientX, y: e.clientY, touch: e.pointerType !== 'mouse', t: setTimeout(lift, 320) }; try { B.setPointerCapture(e.pointerId); } catch (x) { /* gone already */ } });
  B.addEventListener('pointermove', (e) => { if (!g || e.pointerId !== g.id) return; if (!g.on) { if (Math.hypot(e.clientX - g.x, e.clientY - g.y) > 10) { if (g.touch) { clearTimeout(g.t); g.x = g.y = 1e9; } else lift(); } if (!g || !g.on) return; } g.p = at(e.clientX, e.clientY); B.place(g.p); B.place(g.p = at(e.clientX, e.clientY)); });
  B.addEventListener('pointerup', end); B.addEventListener('pointercancel', end); B.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); });
  B.onclick = () => { if (!eat) omrOpen(true, true); }; addEventListener('resize', () => { if (!B.classList.contains('hidden')) B.place(); });
}
function omrBgSync() {
  const on = omr.busy && !omr.hold && activeTab !== 'scan' && !onStage(); { const was = omrBg.classList.contains('hidden'); omrBg.classList.toggle('hidden', !on); if (on && was) omrBg.place(); } if (!on) return;
  const B = $('omrBusy'), t = B.querySelector('b').textContent, p = B.querySelector('em').textContent; omrBg.querySelector('b').textContent = 'Noten werden gelesen'; omrBg.querySelector('i').style.width = B.querySelector('i').style.width; omrBg.querySelector('em').textContent = p; omrBg.title = `${t} – antippen: zur Erkennung, halten und ziehen: verschieben`; omrBg.setAttribute('aria-label', `Noten werden gelesen, ${p}`);
}
let endT = null;
function omrEnd(head, text, check) {
  clearTimeout(endT); document.querySelectorAll('.omr-end').forEach((x) => x.remove()); const run = omr.run; if (activeTab === 'scan') return;
  if (onStage() || document.querySelector('.modal:not(.hidden), dialog[open]')) { endT = setTimeout(() => { if (omr.run === run) omrEnd(head, text, check); }, 3000); return; }
  const d = document.createElement('div'); d.className = 'omr-end'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', head); d.innerHTML = `<b>${esc(head)}</b>${text ? `<span>${esc(text)}</span>` : ''}<div><button class="btn" data-no>Später</button><button class="btn primary" data-ok>${check ? 'Prüfen' : 'Ansehen'}</button></div>`; $('app').append(d);
  d.querySelector('[data-no]').onclick = () => { d.remove(); toast('Du findest sie unter „Editor → Noten erkennen“.', 2600); };
  d.querySelector('[data-ok]').onclick = async () => { d.remove(); omrOpen(true, true); if (check) await omrTake(); };
}
$('omrBack').onclick = () => { const to = omr.from && omr.from !== 'scan' ? omr.from : 'edit', lib = omr.lib; showTab(to); if (lib) $('library').classList.remove('hidden'); toast('Das Lesen läuft weiter. Du bekommst Bescheid, wenn es fertig ist.', 3200); };
async function omrRead() {
  if (omr.busy) return;
  const todo = omrTodo(); if (!todo.length) { if (omr.pages.some((p) => p.skip)) toast('Wähle mindestens eine Seite aus.', 2500); omrChanged(); return; }
  omrAside(); omr.th = (omr.th || 0) + 1;
  omr.busy = true; omr.along = false; omr.hold = false; omr.look = false; scanOn = true; applyWakeLock(); omrWakeOn(); omrMark('busy');
  const run = (omr.run = (omr.run || 0) + 1), bar = $('omrBusy'), t0 = performance.now(), n = todo.length, N = omr.pages.length, job = omr.job || (omr.job = newJob()), [net, { fortschritt }] = await Promise.all([import('./omrnet.js'), import('./fortschritt.js')]);
  const care = (p) => job.soft > 1 || (!!job.hurt && p.key === job.hurt); net.gentle.lost = false; const held = new Promise((_, no) => { omrHeld = () => { net.halt(); no(new Error('Angehalten')); }; }); held.catch(() => {});
  // notes and words of all pages together, as a share of the time it takes (js/fortschritt.js); the bar only ever goes forward
  let word = 'Noten werden gelesen …'; const calm = isTouchDev || job.soft, F = fortschritt({ n, calm, before: omr.pages.filter((p) => p.res).length });
  const show = (i, k, p) => { if (i != null) F.at(i, k, p); };
  const paint = () => {
    if (omr.run !== run || omr.hold || !omr.busy) { clearInterval(beat); return; } const { x, left } = F.tick(), m = left / 60000, pc = Math.floor(x * 100);
    bar.classList.remove('hidden'); omrAt(pc, x, word + (m > 0.9 && x > 0.04 ? ` · noch etwa ${Math.round(m)} min` : '')); liveBar(); if (!score.playing) wakeShow(omr.title, word.replace(' …', ''), pc);
  }, beat = setInterval(paint, 250);
  bar.querySelector('i').style.transition = 'none'; bar.querySelector('i').style.width = '0%'; void bar.offsetWidth; bar.querySelector('i').style.transition = ''; paint();
  $('omrInfo').textContent = n > 5 ? 'Jede gelesene Seite wird sofort gesichert. Du kannst jederzeit anhalten oder später weiterlesen.' : ''; ['omrNew', 'omrUse', 'omrSave'].forEach((k) => { $(k).disabled = true; });
  omrTray();
  let err = null, bad = 0, tNotes = 0; const texts = [], late = [], all = [];
  // phones and tablets: one thing after the other. First the notes of two pages, then that memory is given back, then the words
  const rest = async () => {
    net.omrStop(); if (omr.run !== run) return; const w0 = word; if (late.length) word = 'Text und Angaben …';
    for (const w of late.splice(0)) await w.start(); (await import('./omrtext.js')).textStop(); word = w0;
  };
  if (calm) await Promise.all(omr.pages.map((p) => p.pend));
  for (let i = 0; i < n; i++) {
    while (isTouchDev && onStage() && !(document.hidden && waking()) && !omr.along && !omr.hold && omr.run === run) { word = 'Wartet, solange Noten offen sind'; F.hold(true); await new Promise((r) => setTimeout(r, 1500)); } F.hold(false);
    if (omr.hold || omr.run !== run) break;
    const pg = todo[i], no = omr.pages.indexOf(pg);
    try {
      word = N > 1 ? `Seite ${no + 1} von ${N}` : 'Noten werden gelesen …'; show(i, 0, 0);
      if (!pg.key) await omrKeep(); job.busy = pg.key || true; await omrKeep(); if (omr.run !== run) return;
      await new Promise((r) => setTimeout(r, 30));
      const src = await Promise.race([pg.get(), held]);
      if (omr.run !== run) return;
      net.gentle.on = care(pg) || net.gentle.lost;
      if (!pg.thumb) pg.thumb = thumbOf(src);
      if (!omr.look) omr.cur = no; omrTray(); if (!omr.look) omrPeek(src); // somebody looks at another page: it stays
      const r = await Promise.race([recogniseSmart(src, (p) => show(i, 0, p), pg.turn, omr.art), held]);
      if (omr.run !== run) return; // closed meanwhile
      // what was drawn in Noten on this page: known line by line. Not when the page was cut out or halved
      if (r.way && pg.from && omr.src && !pg.quad && pg.half == null) try { const D = await store.get('scores', omr.src), L = D && D.ann && D.ann[pg.from.page || 0]; if (L && L.length) { const E = (await import('./handnotiz.js')).fromApp(r, L); if (E.length) r.ink = [...(r.ink || []), ...E]; } } catch (e) { console.warn('Einzeichnungen:', e); }
      pg.seen = true; letGo(src); show(i, 0, 1); tNotes = performance.now() - t0; bad = 0;
      const any = (q) => (q.staves || []).some((s) => s.H && s.H.length); pg.cover = !any(r); const first = N <= 6 || !omr.pages.slice(0, no).some((p) => !p.skip && !(p.res ? !any(p.res) : p.cover)); // the first page with notes: a cover has none
      // the words are read while the network already looks at the next page
      // (the title is looked for on every page of a short piece, so that the order can still be changed)
      const alive = () => omr.pages.includes(pg) && (omr.run === run || !!pg.pend);
      const words = async () => {
        if (!alive()) return;
        if (r.net && r.staves.length) try { r.text = await (await import('./omrtext.js')).readTexts(r, { first, onProgress: (p) => { if (!alive()) throw new Error('verworfen'); show(i, 1, p); } }); } catch (e) { console.warn('Text auf dem Blatt:', e); }
        if (r.full) r.full = { w: r.full.w, h: r.full.h };
        const img = await picture(r.img); r.img = { w: img.w, h: img.h }; const res = Object.assign(pack(r), { img });
        show(i, 1, 1); if (alive()) { pg.res = res; omrKeep(pg); omrTray(); liveTry(); }
      };
      let going = null; const w = { pg, start: () => going || (going = words()) }; all.push(w); if (calm) { late.push(w); if (late.length > (net.gentle.on ? 0 : 1) || i === n - 1 || omr.hold) await Promise.race([rest(), held]); continue; }
      texts.push(w.start());
      if (texts.length > 1) await Promise.race([texts[texts.length - 2], held]); // not more than two big pictures at a time
    } catch (e) { if (omr.hold || omr.run !== run) break; console.error(e); err = e; if (++bad > 1) break; }
  }
  if (omr.run === run && texts.length) word = 'Text und Angaben …';
  const end = Promise.all(texts).then(() => (calm && !omr.hold ? rest() : null)); await Promise.race([end, held]).catch(() => {});
  if (omr.run !== run) return;
  if (omr.hold) { // the words of the last pages are finished without the user waiting for them
    late.length = 0; let q = Promise.resolve();
    for (const { pg, start } of all.filter((w) => !w.pg.res)) { pg.pend = q = q.then(start).catch(() => {}).then(() => { pg.pend = null; if (omr.pages.includes(pg) && !omr.busy) omrChanged(); }); }
  }
  clearInterval(beat); if (!err && !omr.hold) F.learn();
  omr.busy = false; job.busy = null; scanOn = false; applyWakeLock(); wakeEnd(omr.hold ? 'Angehalten' : err ? 'Nicht alle Seiten gelesen' : 'Die Noten sind gelesen', omr.title); if (!omr.hold) scanKeys = false; bar.classList.add('hidden'); omr.ms = Math.round(performance.now() - t0); omr.msN = Math.round(tNotes); omr.how = net.how();
  if (omr.hold) { const k = omr.pages.findIndex((p) => !p.res && !p.pend); if (k > 0) omr.cur = k - 1; }
  omrMark(''); liveBar(); await omrChanged();
  if (activeTab !== 'scan' && omr.run === run) { omrMark('ready'); const w = omrHint(omr.results); if (!omr.hold) omrEnd(err ? 'Beim Erkennen gab es ein Problem' : 'Die Noten sind gelesen', err ? 'Was schon gelesen ist, bleibt erhalten.' : w ? w.t : omr.title || (omr.sc && omr.sc.title) || (N > 1 ? `${N} Seiten` : ''), !err && !(w && w.all) && !!(omr.sc || omr.live)); }
  if (err) $('omrInfo').textContent = (omr.results.length ? 'Nicht jede Seite ließ sich lesen: ' : 'Erkennung fehlgeschlagen: ') + err.message;
}
// ----- a document that is still being read: its finished pages are a piece already, beside the reading it can be checked and
// changed. Every further page is put behind it, what was corrected stays (js/scanlive.js) -----
let liveT = null, liveGrow = null; const liveOld = {}; // scan id -> { full, base: { pages: piece as it was read } }, for undo
const liveWide = () => matchMedia('(pointer: coarse) and (min-aspect-ratio: 1/1) and (min-width: 900px), (min-width: 1000px) and (min-aspect-ratio: 1/1)').matches;
const liveHead = () => { const out = []; for (const p of omr.pages) { if (!p.res) break; out.push(p.res); } return out; };
let liveWait = false, lastTouch = 0; for (const t of ['pointerdown', 'touchmove', 'keydown', 'wheel']) addEventListener(t, () => { lastTouch = performance.now(); }, { capture: true, passive: true });
// a moment without tapping, so that no button goes away under the finger
const quiet = async (ms = 1200, most = 8000) => { const t = performance.now(); while (performance.now() - lastTouch < ms && performance.now() - t < most) await new Promise((ok) => setTimeout(ok, 150)); };
const liveSoon = (ms = 80) => { clearTimeout(liveT); liveT = setTimeout(() => liveStep().catch((e) => { console.warn('Seite anfügen:', e); if (omr.live) omr.live.at = false; }), ms); };
// a page is ready. With room beside the sheet the check opens by itself, otherwise there is a button for it
function liveTry() {
  liveBar(); if (omr.live) { liveSoon(); if (!omr.live.seen && omr.live.full && liveWide() && activeTab === 'scan' && !scanCmp && !omr.crop && !omr.stream) { omr.live.seen = true; scanCheck(omr.live.id); } return; }
  if (omr.busy && omr.pages.length > 1 && liveWide() && activeTab === 'scan' && !scanCmp && !omr.crop && !omr.stream && settings.liveCheck !== false) liveStart();
}
async function liveStart() {
  const R = liveHead(); if (omr.live || !R.some((r) => r.staves.length)) return; { const w = omrHint(R); if (w && w.all) return; } /* nothing worth checking yet */ if ((await scanBlock()).songsIn(R).length > 1) return; if (omr.live) return; // several songs: which one is asked at the end
  const l = (omr.live = { id: null, res: R, at: true, seen: true }), job = omr.job;
  try {
    const q = omrScore(R), o = omr.scOf, raw = await q, sc = raw && (await omrFix(raw, o)).sc; if (omr.live !== l) return; if (!sc || !sc.scan || !sc.scan.from) { omr.live = null; return; }
    liveGrow = (await import('./scanlive.js')).grow; if (omr.live !== l) return;
    l.id = sc.scan.id; l.full = sc; liveOld[l.id] = { full: sc, base: { [R.length]: JSON.stringify(sc) } };
    const imgs = R.map((r) => r.img); omrPages[l.id] = imgs; if (activeTab === 'scan') editor.away = true; openInTab(JSON.parse(JSON.stringify(sc)), { dirty: true, src: omr.src || '' });
    if (job) { job.live = l.id; omrKeep(); } l.kept = scanStay(sc, imgs, [...omr.pages]).then(scanList); await l.kept;
    if (activeTab === 'scan') await scanCheck(l.id); else editor.away = false;
  } finally { l.at = false; }
  if (omr.live === l) liveSoon();
}
// a scan that was interrupted goes on with the piece that was begun
async function liveAgain(id) {
  const t = scanTab(id), r = t ? null : await getScan(id).catch(() => null), sc = t ? (t === docs.active ? editor.sc : readDoc(t)) : r && JSON.parse(r.now), k = ((sc && sc.scan && sc.scan.from) || []).length, R = liveHead();
  if (!k || R.length < k) return; liveGrow = (await import('./scanlive.js')).grow; omr.live = { id, res: R.slice(0, k), seen: false, full: sc }; if (omr.job) omr.job.live = id;
}
const liveOlder = (sc) => { const g = sc.scan && liveOld[sc.scan.id], k = g && (sc.scan.from || []).length; return g && liveGrow && k < g.full.scan.from.length ? liveGrow(sc, g.full, g.base[k] ? JSON.parse(g.base[k]) : null) || sc : sc; };
async function liveStep() {
  const l = omr.live; if (!l || l.at || !l.id) return; const R = omr.busy ? liveHead() : omr.results.slice();
  if (!l.res.every((r, i) => r === R[i])) { omr.live = null; if (omr.job) { omr.job.live = null; omrKeep(); } liveBar(); return; } // pages were turned, moved or deleted: read as a piece of its own
  if (R.length > l.res.length) {
    // long pieces: putting it together again for every page would take longer and longer. While questions are open, several at once
    if (omr.busy && plaus && plaus.list.length > 1 && scanTab(l.id) === docs.active && R.length - l.res.length < Math.ceil(l.res.length / 6)) { liveSoon(4000); return; }
    l.at = true; try {
      const q = omrScore(R), o = omr.scOf, raw = await q, full = raw && (await omrFix(raw, o)).sc; if (omr.live !== l || !full) return;
      // not while something is being changed; tools that are only left open give way
      while (nq || tm || (editor.play && scanTab(l.id) === docs.active)) { liveWait = true; liveBar(); if (!editor.play && !(nq && nq.draft) && performance.now() - lastTouch > 6000) { tmClose(); nqClose(); await new Promise((ok) => setTimeout(ok, 700)); if (!nq && !tm) break; } await new Promise((ok) => setTimeout(ok, 500)); if (omr.live !== l) { liveWait = false; return; } } liveWait = false;
      await quiet(); if (omr.live !== l) return; if (nq || tm) { liveSoon(1500); return; } if (okWait.length) okLate();
      await l.kept; const tab = scanTab(l.id), g = liveOld[l.id] || (liveOld[l.id] = { full, base: {} }), rec = await getScan(l.id).catch(() => null), here = tab && tab === docs.active, cur = here ? editor.sc : tab ? readDoc(tab) : rec && JSON.parse(rec.now);
      if (!cur || !cur.scan) { omr.live = null; liveBar(); return; }
      const k = (cur.scan.from || []).length, sc = liveGrow(cur, full, g.base[k] ? JSON.parse(g.base[k]) : null); if (!sc) { omr.live = null; liveBar(); toast('Die neuen Seiten haben andere Notenzeilen. Du findest sie danach unter „Editor → Noten erkennen“ als eigenes Stück.', 5000); return; }
      g.full = full; g.base[R.length] = JSON.stringify({ ...full, scan: { ...full.scan, id: l.id } }); { const K = Object.keys(g.base).map(Number).sort((a, b) => a - b); while (K.length > 3) delete g.base[K.shift()]; } l.full = full; l.res = R; const imgs = R.map((r) => r.img); omrPages[l.id] = imgs;
      if (here) { editor.sc = sc; editor.changed(); } else if (tab) docPut(tab, sc);
      await liveSave(l.id, sc, imgs);
      if (scanCmp && scanCmp.id === l.id) {
        scanCmp.more(JSON.parse(JSON.stringify(sc)), sc.scan, imgs);
      }
      // the open check goes on with the new pages, beside the sheet as well as in the editor
      if (here && scanTab(l.id) === docs.active && (scanChk ? scanChk.id === l.id : plaus && activeTab === 'edit') && !nq && !tm) {
        await quiet(500, 3000);
        const x = plaus && plaus.list[plaus.i], idle = !x, n = await plausOpen({ quiet: true, at: x && x.id, from: x ? plaus.i : 0 }); if (n && idle) toast(`Seite ${R.length} ist gelesen: ${n === 1 ? 'eine neue Frage' : n + ' neue Fragen'}.`, 2600);
      }
      liveBar();
    } finally { l.at = false; }
    if (omr.live === l) liveSoon(); return;
  }
  if (!omr.busy && omr.results.length && omr.pages.every((p) => p.res || p.skip)) { // the last page
    const how = $('omrVer').value, tb = scanTab(l.id); if (how !== 'text' && tb && !nq && !tm) { const on = tb === docs.active, sc = JSON.parse(JSON.stringify(on ? editor.sc : readDoc(tb))), said = await versesDo(sc, how).catch(() => ''); if (said) { if (on) { editor.snapshot(); editor.sc = sc; editor.changed(); } else docPut(tb, sc); } }
    const job = omr.job, n = R.length, open = !!scanCmp && scanCmp.id === l.id; if (job) { job.gone = true; omr.job = null; keepQ = keepQ.then(() => dropJob(job.id)).catch(() => {}); }
    omrNext(); omrTray(); scanList(); const cur = scanTab(l.id), t = cur && (cur === docs.active ? editor.sc : readDoc(cur)); const w = omrHint(R); toast(w ? `${w.t}. ${w.s}` : `Alle ${n} Seiten sind gelesen.${open ? '' : ` „${(t && t.title) || 'Scan'}“ steht unten in der Liste.`}${t && longPiece(t) && scanChk ? ' Es ist ein sehr langes Stück: Am Ende der Prüfung kannst du es in Teile aufteilen.' : ''}`, w ? 8000 : 3500);
    if (t && longPiece(t) && activeTab === 'scan' && !scanChk && !onStage() && !document.querySelector('.modal:not(.hidden), dialog[open]')) splitScan(l.id, 'Dieses Stück ist sehr lang. Am Handy öffnet es sich langsam, in Teilen geht alles schnell.');
  }
}
// ----- a long piece becomes several files, one entry in the files: a stack (js/teilen.js) -----
const longPiece = (sc) => sc.parts.reduce((n, p) => n + p.staves.reduce((k, st) => k + ['ev', 'v2', 'v3', 'v4'].reduce((a, v) => a + (st[v] || []).length, 0), 0), 0) > (isTouchDev ? 5000 : 8000);
const sc0Id = () => editor.sc.scan && editor.sc.scan.id;
async function pageThumb(q) { try { const b = await createImageBitmap(q.blob), s = 160 / Math.max(b.width, b.height), c = document.createElement('canvas'); c.width = Math.round(b.width * s); c.height = Math.round(b.height * s); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); b.close(); return await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.8)); } catch (e) { return null; } }
/** the window; o: { sc, src, rec: the piece in the files, imgs, files: pages and originals of the scan, whole, why }. Gives the new records, null = the piece stays whole */
async function splitAsk(o) {
  if (document.querySelector('.teil-dlg')) return null; const T = await import('./teilen.js'), { sc } = o; sc.title = sc.title || 'Stück'; const all = await store.list().catch(() => []), front = mappen(all).of(o.rec ? o.rec.id : o.src || '')[0];
  return new Promise((ok) => T.openParts({ sc, dialog: libDialog, esc, why: o.why, whole: o.whole, folders: front ? null : folderOptions(libFolders.some((f) => f.id === libSel) ? libSel : ''), no: () => ok(null), done: async ({ list, folder }) => {
    try { ok(await splitDo(T, o, list, front ? front.folder || '' : folder || '')); } catch (e) { console.warn('Aufteilen:', e); toast(/quota/i.test(e.name + e.message) ? 'Der Speicher ist voll. Das Stück bleibt, wie es ist.' : 'Das Aufteilen hat nicht geklappt. Das Stück bleibt, wie es ist.', 4500); ok(null); }
  } }));
}
async function splitDo(T, o, list, folder) {
  const { sc, rec } = o, all = (rec && rec.name) || sc.title, P = T.pieces(sc, list, all), at = Date.now(), set = (rec && rec.settings) || {}, N = list.map((x) => x.m), out = [], S = [], done = [];
  for (const [i, p] of P.entries()) {
    const xml = toMusicXML(p.sc), r = { ...pieceRec(xml, { name: i ? p.nm : all, folder }), id: 'e' + at + 'p' + i, added: at + i, opened: at - i, teil: i + 1, tn: p.tn, nm: p.nm }; r.file = `${all.replace(/[\\/:*?"<>|]/g, '').slice(0, 80) || 'Stück'} ${String(i + 1).padStart(2, '0')}.musicxml`;
    const own = {}; for (const k of ['layout', 'layoutP', 'mix', 'fs', 'room', 'transpose']) if (set[k] != null) own[k] = set[k]; for (const k of ['layout', 'layoutP']) if (sc[k]) own[k] = sc[k];
    if (set.tempi && set.tempi.length) { const b = N[i + 1] ?? 1e9, l = set.tempi.filter((t) => t.m >= N[i] && t.m < b).map((t) => ({ ...t, m: t.m - N[i] })); if (!l.length || l[0].m || l[0].o > 0.01) l.unshift({ m: 0, o: 0, bpm: bpmAt(set.tempi, N[i]) }); own.tempi = l; }
    r.settings = JSON.parse(JSON.stringify(own)); await metaRead(r, xml);
    if (rec && rec.meta && rec.meta.own) { const { title, ...q } = rec.meta.own; if (Object.keys(q).length) r.meta.own = { ...q }; } if (o.src) r.src = o.src;
    if (p.pages && o.imgs && p.sc.scan) { r.scan = p.sc.scan.id; S.push({ r, p, imgs: o.imgs.slice(p.pages[0], p.pages[1] + 1) }); } out.push(r); await new Promise((ok) => setTimeout(ok)); // the window stays alive
  }
  try {
    for (const [i, { r, p, imgs }] of S.entries()) {
      const s = JSON.stringify(p.sc), files = i ? [] : o.files || [], q = { id: r.scan, at: at - i, title: p.nm, pages: imgs.length, size: files.reduce((a, f) => a + f.size, 0) + imgs.reduce((a, x) => a + (x.blob ? x.blob.size : 0), 0), thumb: imgs[0] && imgs[0].blob ? await pageThumb(imgs[0]) : null, files, first: s, now: s, piece: r.id, no: r.teil, ...(i ? { of: S[0].r.scan } : {}), ...(S[i + 1] ? { next: S[i + 1].r.scan } : {}) };
      done.push(q.id); await putScan(q); await savePics(q.id, imgs); omrPages[q.id] = imgs;
    }
    for (const r of out) { await store.put('scores', r); done.push(r); }
  } catch (e) { for (const x of done) if (typeof x === 'string') await dropScan(x).catch(() => {}); else await store.del('scores', x.id).catch(() => {}); throw e; } // all or nothing
  // one entry: beside the sheet or the whole piece they come from, else the first part stands in front
  const recs = await store.list(), M = mappen(recs), by = (id) => M.of(id).find((x) => x.id === id), old = rec ? M.of(rec.id)[0] : o.src ? M.of(o.src)[0] : null, L = out.map((r) => by(r.id)); let ch;
  if (!old) ch = bundle(L[0], L.slice(1), M); else { ch = bundle(old, L, M); if (docKind(old) === 'score') ch.push(...toFront(L[0], mappen(recs))); }
  for (const r of new Set([...ch, L[0]])) await store.put('scores', r); renderLibrary(); return out;
}
/** on with the first part */
async function splitShow(L, check) {
  const t = `In ${L.length} Teile aufgeteilt. In den Dateien ist es ein Eintrag.`;
  if (check && L[0].scan) { await scanCheck(L[0].scan); toast(t + ' Hier ist der erste Teil.', 4500); return; }
  const r = L[0].scan && (await getScan(L[0].scan).catch(() => null)); if (r) scanDoc(r); else openInTab(fromMusicXML(new TextDecoder().decode(L[0].data)), { piece: L[0].id }); $('library').classList.add('hidden'); showTab('edit'); toast(t + ' Hier ist der erste Teil.', 4500);
}
/** a finished scan; what belongs to the whole goes over to the parts, unless the piece is in the files too */
async function splitScan(id, why = '') {
  if (omr.live && omr.live.id === id) { toast('Dieses Stück wird noch gelesen. Danach kannst du es aufteilen.', 3000); return; }
  const tab = scanTab(id), r = await getScan(id).catch(() => null), sc = tab ? (tab === docs.active ? editor.sc : readDoc(tab)) : r && JSON.parse(r.now); if (!sc) return; const all = await store.list().catch(() => []), rec = all.find((x) => x.scan === id) || null; if (rec && rec.teil) { toast('Das ist schon ein Teil eines Stapels.', 2500); return; } const imgs = omrPages[id] || (await loadPics(id).catch(() => null)), here = activeTab === 'scan';
  const L = await splitAsk({ sc: JSON.parse(JSON.stringify(sc)), rec, src: (tab && (docs.meta[tab] || {}).src) || '', imgs, files: r ? r.files : [], why, whole: why ? 'Als ein Stück' : '' }); if (!L) return;
  scanShut(); if (!rec) { if (tab) closeDoc(tab, true); await dropScan(id).catch(() => {}); omrPages[id] = null; } await scanList(); await splitShow(L, here && settings.checkIn !== 'edit');
}
/** a piece of the files; it stays beside its parts */
async function splitRec(r) {
  r = (await store.full(r)) || r; let sc, scan = null; try { const xml = await fileToMusicXML(r.data, r.file); sc = fromMusicXML(xml); const s = r.scan && (await getScan(r.scan).catch(() => null)); if (s && toMusicXML(JSON.parse(s.now)) === xml) { scan = s; sc = JSON.parse(s.now); } } catch (e) { toast('Konnte nicht geöffnet werden: ' + e.message, 4000); return; }
  if (!sc.title || sc.title === 'Importiert') sc.title = r.name; if (r.scan) sc.omr = true;
  const L = await splitAsk({ sc, rec: r, imgs: scan && (omrPages[scan.id] || (await loadPics(scan.id).catch(() => null))), files: scan ? scan.files : [] }); if (L) toast(`In ${L.length} Teile aufgeteilt. Antippen öffnet den ersten, das ganze Stück bleibt daneben liegen.`, 4500);
}
/** the piece in the editor; its tab stays */
async function splitEdit() {
  const sc = editor.sc, id = sc0Id(); if (edLayout(sc).nMeas < 2) { toast('Dafür ist das Stück zu kurz.', 2000); return; } if (id && omr.live && omr.live.id === id) { toast('Dieses Stück wird noch gelesen. Danach kannst du es aufteilen.', 3000); return; }
  const r = id ? await getScan(id).catch(() => null) : null, rec = editorPieceId ? await store.get('scores', editorPieceId).catch(() => null) : null; if (rec && rec.teil) { toast('Das ist schon ein Teil eines Stapels.', 2500); return; }
  const L = await splitAsk({ sc: JSON.parse(JSON.stringify(sc)), rec, src: (docs.meta[docs.active] || {}).src || '', imgs: id && (omrPages[id] || (await loadPics(id).catch(() => null))), files: r ? r.files : [] }); if (L) await splitShow(L, false);
}
async function liveSave(id, sc, imgs) {
  const r = await getScan(id).catch(() => null); if (!r) { await savePics(id, imgs).catch(() => {}); return; }
  const s = JSON.stringify(sc), size = r.files.reduce((a, f) => a + f.size, 0) + imgs.reduce((a, q) => a + (q.blob ? q.blob.size : 0), 0);
  await putScan({ ...r, title: sc.title || r.title, pages: imgs.length, size, first: s, now: s }).catch((e) => console.warn('Scan aufheben:', e)); await savePics(id, imgs).catch(() => {});
}
// how far the reading is, above the check; and on the scan page the way there
const liveMore = () => !!(omr.live && omr.live.id && editor.sc.scan && omr.live.id === editor.sc.scan.id && !omr.hold && (!omr.busy ? omr.results.length > omr.live.res.length : omr.live.at || omr.pages.some((p) => !p.res && !p.skip) || omr.live.res.length < liveHead().length));
const liveHalf = () => !!(omr.live && omr.live.id && editor.sc.scan && omr.live.id === editor.sc.scan.id && omr.pages.some((p) => !p.res && !p.skip));
function liveBar() {
  omrBgSync();
  const b = $('scanRun'), todo = omr.pages.filter((p) => !p.res && !p.skip).length, on = !!(scanCmp && omr.live && omr.live.id === scanCmp.id && omr.pages.length && (omr.busy || todo)), go = omr.busy && !omr.hold;
  b.classList.toggle('hidden', !on); $('tab-scan').classList.toggle('run', on);
  if (on) { b.querySelector('b').textContent = liveWait && liveHead().length > omr.live.res.length ? 'Neue Seite wartet, bis du hier fertig bist' : go ? $('omrBusy').querySelector('b').textContent : `${omr.pages.length - todo} von ${omr.pages.length} Seiten gelesen`; b.querySelector('i').style.width = go ? $('omrBusy').querySelector('i').style.width : Math.round((1 - todo / omr.pages.length) * 100) + '%'; b.querySelector('em').textContent = go ? $('omrBusy').querySelector('em').textContent : Math.round((1 - todo / omr.pages.length) * 100) + ' %'; const w = go ? 'Anhalten' : 'Weiterlesen', q = b.querySelector('[data-go]'); if (q.textContent !== w) q.textContent = w; $('runChk').classList.toggle('hidden', !!scanChk); }
  const c = $('plausCard'), T = c && c.querySelector('.pl-t > span'); if (T && c.classList.contains('pl-done') && (T.dataset.run === '1') !== liveMore() && !nq && !tm && !liveBar.on) { liveBar.on = true; plausOpen({ quiet: true }).finally(() => { liveBar.on = false; }); } // the card says whether more is coming
  $('omrLive').classList.toggle('hidden', !(omr.busy && omr.pages.length > 1 && !scanCmp && liveHead().some((r) => r.staves.length)));
}
$('runChk').onclick = () => { if (scanCmp) scanCheck(scanCmp.id); };
$('scanRun').querySelector('[data-go]').onclick = () => { if (omr.busy) omrHalt(); else omrRead(); };
$('omrLive').onclick = () => { if (omr.live && omr.live.id) { omr.live.seen = true; scanCheck(omr.live.id); } else if (!omr.live) { $('omrLive').disabled = true; liveStart().catch((e) => { console.warn(e); omr.live = null; }).finally(() => { $('omrLive').disabled = false; }); } };
const CLEF_NAME = { G: 'Violin', G8: 'Tenor (8 darunter)', G8a: 'Violin (8 darüber)', F: 'Bass', C3: 'Alt', C4: 'Tenor (C)' };
// the score from all recognised pages with the choices of the dialog; put together in a worker and kept until something changes
function omrScore(list = omr.results, only = null) {
  const v = $('omrSong').value, song = only ?? (omr.live ? -1 : $('omrSongL').classList.contains('hidden') || v === 'each' || v === '' ? null : +v), lyr = $('omrLyr').checked, opt = { clef: $('omrClef').value, fifths: $('omrKey').value, rows: $('omrRows').value }, title = omr.title || (!omr.live && editor.sc.title) || 'Erkannte Noten', of = [...list, lyr, opt.clef, opt.fifths, opt.rows, title, song], o = omr.scOf;
  if (o && o.of.length === of.length && of.every((q, i) => q === o.of[i])) return o.sc;
  const data = { rs: list.map((r) => ({ ...r, img: { w: r.img.w, h: r.img.h } })), opt, lyr, title, song };
  const sc = inWorker('score', data).catch(async (e) => { console.warn('Zusammensetzen:', e); return (await import('./scanwork.js')).build(structuredClone(data)); });
  omr.scOf = { of, sc, fix: null }; return sc;
}
// what is certain is corrected right away, so that opening the piece does not have to wait
const omrFix = (sc, o = omr.scOf) => { if (!o.fix) o.fix = inWorker('auto', { sc }).catch(async (e) => { console.warn('Berichtigen:', e); try { return { sc, auto: await (await import('./plausauto.js')).autoFix(sc, (await import('./spell.js')).checkText) }; } catch (er) { return { sc, auto: [] }; } }); return o.fix; };
async function omrDraw(res) {
  const { staves, img } = res, no = (omr.drawn = (omr.drawn || 0) + 1), m = await scanBitmap(img); if (omr.drawn !== no) { letGo(m); return; }
  const c = $('omrCanvas');
  c.width = img.w; c.height = img.h;
  const g = c.getContext('2d');
  g.drawImage(m, 0, 0); letGo(m);
  omr.clean = img;
  g.lineWidth = Math.max(1, img.w / 800);
  staves.forEach((st, si) => {
    g.strokeStyle = '#4f8cffaa';
    if (st.pts) for (let k = 0; k < 5; k++) { g.beginPath(); st.pts.forEach((p, i) => { const y = p.t + ((p.b - p.t) * k) / 4; if (i) g.lineTo(p.x, y); else g.moveTo(p.x, y); }); g.stroke(); }
    st.lines.forEach((l) => { g.beginPath(); g.moveTo(st.left, l.y); g.lineTo(st.right, l.y); g.stroke(); });
    g.fillStyle = '#4f8cff'; g.font = `${Math.round(st.s * 1.1)}px sans-serif`;
    g.fillText(`${si + 1}${st.clef ? ' ' + (CLEF_NAME[st.clef] || st.clef) : ''}`, Math.max(2, st.left), st.top - st.s * 0.6);
    g.strokeStyle = '#0ea5e9';
    for (const x of st.bars || []) { g.beginPath(); g.moveTo(x, st.top - st.s * 0.4); g.lineTo(x, st.bottom + st.s * 0.4); g.stroke(); }
    for (const h of st.heads) {
      g.strokeStyle = h.filled ? '#22c55e' : '#f59e0b';
      g.strokeRect(h.x - st.s * 0.62, h.y - st.s * 0.44, st.s * 1.24, st.s * 0.88);
      if (h.stem) { g.strokeStyle = '#a855f7'; g.beginPath(); g.moveTo(h.stem.x, h.y); g.lineTo(h.stem.x, h.y + h.stem.dir * h.stem.len); g.stroke(); }
      if (h.acc) { g.fillStyle = '#ef4444'; g.fillText({ sharp: '♯', flat: '♭', natural: '♮' }[h.acc], h.x - st.s * 1.9, h.y + st.s * 0.4); }
    }
    g.fillStyle = '#ef4444';
    for (const r of st.rests || []) g.fillRect(r.x - st.s * 0.2, st.bottom + st.s * 0.5, st.s * 0.4, st.s * 0.4);
  });
  c.classList.remove('hidden'); $('omrEmpty').classList.add('hidden');
}
async function omrShow() {
  if (omr.cur < 0) omr.cur = 0;
  const last = (omr.pages[omr.cur] || {}).res || omr.results[omr.results.length - 1], { angle } = last;
  if (omr.pages[omr.cur] && !omr.pages[omr.cur].res) omrPeek(); else omrDraw(last);
  omrTray(); let sc = null;
  if (omr.results.some((r) => r.staves.length)) {
    await omrSongs().catch((e) => console.warn(e)); await omrRowsAsk().catch((e) => console.warn(e)); const q = omrScore(), o = omr.scOf; let slow = setTimeout(() => { if (omr.scOf === o && !omr.busy) { $('omrInfo').textContent = 'Noten werden zusammengesetzt …'; ['omrNew', 'omrUse', 'omrSave'].forEach((k) => { $(k).disabled = true; }); } }, 150);
    try { sc = await q; } finally { clearTimeout(slow); }
    if (omr.scOf !== o || omr.busy || !omr.results.length) return; if (sc) omrFix(sc);
  }
  omr.sc = sc; const open = omrTodo().length; $('omrVerL').classList.toggle('hidden', !(sc && (sc.verses || sc.parts.some((p) => p.staves.some((s) => s.ev.some((e) => e.ly2))))));
  const warn = omrHint(omr.results); omrWarn(warn); $('omrNew').classList.toggle('primary', !open && !(warn && warn.all)); $('omrNew').lastChild.textContent = open ? ' Bisherige Seiten öffnen' : ' Als neues Stück öffnen'; // reading on comes first
  const sts = sc ? sc.parts.flatMap((p) => p.staves) : [];
  const n = sts.reduce((a, st) => a + st.ev.filter((e) => !e.rest).length + (st.v2 || []).filter((e) => !e.rest).length, 0);
  const meas = sts.length ? Math.round(sts[0].ev.reduce((a, e) => a + (DUR_LEN[e.d] || 0) * (e.dots ? 1.5 : 1), 0) / ((sc.beats * 192) / sc.beatType)) : 0;
  const nSt = omr.results.reduce((a, r) => a + r.staves.length, 0);
  $('omrInfo').innerHTML = nSt
    ? `${open ? `${omr.results.length} von ${omr.pages.length} Seiten gelesen · ` : omr.results.length > 1 ? omr.results.length + ' Seiten · ' : ''}${nSt} Notenzeilen · ${sc ? esc(sc.parts.map((p) => p.name).join(', ')) + ' · ' + sc.beats + '/' + sc.beatType + ' · ' + keyName(sc.fifths, settings.naming === 'en' ? 'en' : 'de') + '-Dur · ' : ''}≈${meas} Takte · ${n} Noten/Akkorde${angle && !last.net ? ` · Schräglage ${angle}° korrigiert` : ''}<span class="oi-more">${omr.ms ? ` · ${(omr.ms / 1000).toFixed(1).replace('.', ',')} s` : ''}${omr.ms - omr.msN > 1500 ? ` (Noten ${Math.round(omr.msN / 1000)} s, Text ${Math.round((omr.ms - omr.msN) / 1000)} s${omr.how ? ', ' + omr.how : ''})` : ''}. Grün/Orange = erkannte Noten, Rot = Pausen, Blau = Notenlinien und Taktstriche.</span>${last.classic ? ' (Einfache Erkennung – das genauere Modell konnte nicht geladen werden: ' + esc(last.classic) + ')' : ''}`
    : 'Keine Notenlinien gefunden – näher heran, gerader und heller fotografieren.';
  $('omrUse').disabled = !n; $('omrNew').disabled = !n; $('omrSave').disabled = false;
  omrTray();
}
function omrWarn(w) { const el = $('omrWarn'); el.classList.toggle('hidden', !w); $('omr').classList.toggle('omr-hand', !!w && w.k === 'hand'); el.innerHTML = w ? `<b>${esc(w.t)}</b><span>${esc(w.s)}</span>` : ''; }
const DUR_LEN = { w: 192, h: 96, q: 48, e: 24, s: 12, t: 6, x: 3 };
// whole piece: a new tab with all parts, clefs, key and metre
$('omrNew').onclick = () => omrTake();
async function omrTake(at = null) {
  if (omr.live) { scanCheck(omr.live.id); return; } // it is a piece already
  if (!omr.sc || omr.taking) return;
  const sc0 = omr.sc, btn = $('omrNew'); omr.taking = true; btn.disabled = true; const { sc, auto } = await omrFix(sc0); omr.taking = false; btn.disabled = false;
  if (omr.sc !== sc0 || $('omr').classList.contains('hidden')) return;
  const here = settings.checkIn !== 'edit' && !!(sc.scan && sc.scan.id && sc.scan.bars); if (here) editor.away = true;
  const how = $('omrVer').value, said = await versesDo(sc, how).catch((e) => { console.warn('Strophen:', e); return ''; });
  // the other songs of the pages, every one as a piece of its own
  if ($('omrSong').value === 'each' && !$('omrSongL').classList.contains('hidden')) {
    const { songsIn, mainSong } = await scanBlock(), S = songsIn(omr.results), m = mainSong(omr.results), imgs = omr.results.map((r) => r.img), pages = [...omr.pages];
    for (let i = S.length - 1; i >= 0; i--) if (S[i].title && i !== m) { const raw = await omrScore(omr.results, i); if (!raw) continue; const { sc: o } = await omrFix(raw); await versesDo(o, how).catch(() => ''); openInTab(o, { dirty: true }); if (o.scan) { omrPages[o.scan.id] = imgs; await scanStay(o, imgs, pages); } }
  }
  const cut = sc.scan && longPiece(sc) ? await splitAsk({ sc, src: omr.src || '', imgs: omr.results.map((r) => r.img), files: [...new Set(omr.pages.map((p) => p.from && p.from.blob).filter(Boolean))], why: 'Dieses Stück ist sehr lang. Am Handy öffnet es sich langsam, in Teilen geht alles schnell.', whole: 'Als ein Stück' }) : null;
  if (!cut) openInTab(sc, { dirty: true, src: omr.src || '' }); omr.done = true;
  omrAside(); const imgs = omr.results.map((r) => r.img), job = omr.job;
  if (job && omr.pages.every((p) => p.res)) { job.gone = true; omr.job = null; keepQ = keepQ.then(() => dropJob(job.id)).catch(() => {}); } // pages that are still open can be read later on
  $('library').classList.add('hidden');
  if (cut) { omrNext(); omrTray(); await scanList(); await splitShow(cut, here); return; }
  if (sc.scan) { omrPages[sc.scan.id] = imgs; const kept = scanStay(sc, imgs, [...omr.pages]); if (here) { omrNext(); omrTray(); kept.then(scanList); } }
  if (here) { await scanCheck(sc.scan.id, at); if (!at) toast(`„${sc.title || 'Scan'}“ ist gespeichert.${auto.length ? ` ${auto.length} Kleinigkeit${auto.length > 1 ? 'en' : ''} selbst berichtigt.` : ''} ${said}`, said ? 5500 : 3000); return; }
  showTab('edit');
  // start reading at the first bar, then what may not be right; or at the note tapped in the picture
  setTimeout(async () => {
    editorAtBar(0); const n = await plausOpen({ quiet: true });
    if (at) { editor.staff = at.gi; editor.voice = at.v; editor.sel = at.ei; editor.anchor = null; editor.msel = []; editor.marks = []; editor.selByUser = true; await editor.render(); editor.scrollToSel(); editor.notify(); nqOpen(); return; }
    if (!n) toast(`„${editor.sc.title}“ geöffnet.${auto.length ? ` ${auto.length} Kleinigkeit${auto.length > 1 ? 'en' : ''} selbst berichtigt.` : ''} ${plaus && plaus.rest && plaus.rest.length ? 'Alle Takte passen, nur Kleinigkeiten sind noch unsicher.' : 'Die Prüfung hat nichts Auffälliges gefunden.'}`, 4000);
  }, 80);
}
// looking at the page: size, sliding, leafing, whole screen (js/omrblatt.js)
{
  const c = $('omrCanvas'), V = sheetView({ stage: c.closest('.omr-stage'), canvas: c, can: () => !omr.stream && !omr.crop && !c.classList.contains('hidden'), pages: () => omr.pages.length, cur: () => omr.cur, go: (i) => omrGo(i), fine: (px) => omrFiner(px) });
  omr.zoom0 = V.zoom0; omr.keepZoom = V.keep; omr.viewKey = V.key; omr.full = V.full; omr.isFull = V.isFull;
}
// a tap on a note in the scanned picture: the piece opens with exactly this note ready to change
$('omrCanvas').addEventListener('click', (e) => {
  if (omr.stream || omr.crop || omr.busy || !omr.sc || !omr.sc.scan || !$('omr').classList.contains('omr-has')) return;
  const b = omrBox($('omrCanvas')), c = $('omrCanvas'), x = ((e.clientX - b.sx - b.x) / b.w) * c.width, y = ((e.clientY - b.sy - b.y) / b.h) * c.height;
  const pg = omr.results.indexOf((omr.pages[omr.cur] || {}).res), S = omr.sc.scan, L = edLayout(omr.sc); let best = null;
  L.pv.forEach((pv, v) => pv.forEach((ps, gi) => ps.forEach((q) => {
    if (!q.first || q.e.sx == null || q.e.gr) return; const bar = S.bars[L.measAt(q.t)]; if (!bar || bar[0] !== pg) return; const st = bar.slice(3).find((z) => z[0] === gi); if (!st) return;
    const h = st[2] - st[1], dy = Math.max(0, st[1] - h * 0.3 - y, y - st[2] - h * 0.3) / h, dx = Math.abs(q.e.sx - x) / h; if (dx > 1.6 || dy > 0.9) return;
    const d = dx + dy * 1.5; if (!best || d < best.d) best = { d, gi, v, ei: q.ei };
  })));
  if (best) omrTake(best); else toast('Tippe auf eine Note, dann öffnet sie sich zum Ändern.', 2500);
});
// pre-entry: the first staff (and the lower piano staff) into the current piece
$('omrUse').onclick = () => {
  if (!omr.sc) return;
  const sts = omr.sc.parts.flatMap((p) => p.staves);
  const pt = editor.partOf(editor.staff);
  if (sts.length >= 2 && omr.sc.parts[0].staves.length === 2 && pt.part.staves.length === 2) {
    // grand staff: lower line goes directly into the lower staff, upper into the pre-entry
    editor.snapshot();
    editor.staves[pt.first + 1].ev.push(...sts[1].ev);
    editor.staff = pt.first; editor.sel = editor.ev.length - 1;
    editor.changed();
  }
  editor.preSet(sts[0].ev, 'scan'); omr.done = true;
  $('library').classList.add('hidden');
  showTab('edit');
  toast('Scan in der Vor-Eingabe – prüfen, korrigieren und „Übernehmen“.', 3500);
};
// ----- recording / audio file -> notes (Basic Pitch on the device) -----
const a2n = { notes: null, name: '', rec: null, busy: false };
$('a2nKey').innerHTML = '<option value="auto">automatisch</option>' + $('edKey').innerHTML;
function a2nOpen(on) {
  $('a2n').classList.toggle('hidden', !on);
  if (!on) { a2nStopRec(true); return; } a2nKindSet();
  store.all('recordings').then((recs) => {
    recs = recs.filter((r) => r.kind === 'audio' || (r.events && r.events.length)).sort((a, b) => b.created - a.created);
    $('a2nRecs').innerHTML = '<option value="">Aus Cantoro-Aufnahmen …</option>' + recs.map((r) => `<option value="${esc(String(r.id))}">${esc(r.name)} · ${Math.round(r.duration)} s${r.kind === 'audio' ? '' : ' (Klavier)'}</option>`).join('');
  }).catch(() => {});
}
const a2nStatus = (txt, p = null) => {
  $('a2n').querySelector('.a2n-prog').classList.toggle('hidden', txt == null);
  $('a2nStat').textContent = txt || '';
  if (p != null) $('a2n').querySelector('.a2n-bar i').style.width = Math.round(p * 100) + '%';
};
async function a2nFromAudio(buf, name) {
  if (a2n.busy) return;
  a2n.busy = true; a2n.notes = null; $('a2nOpen').disabled = $('a2nAgain').disabled = true; $('a2nInfo').textContent = '';
  try {
    const drum = a2nDrum(), T = await import(drum ? './schlagohr.js' : './transcribe.js');
    const t0 = performance.now();
    a2nStatus('Lade …', 0);
    const notes = drum ? await T.hearDrums(T.toMono(buf), { kind: drum, own: (drum === 'mouth' && settings.mouth) || null, onProgress: (p) => a2nStatus(`Höre Schläge … ${Math.round(p * 100)} %`, p) }) : await T.transcribe(buf, { kind: $('a2nKind').value, onStatus: (t) => a2nStatus(t), onProgress: (p) => a2nStatus(`Erkenne Töne … ${Math.round(p * 100)} %`, p) });
    a2n.notes = notes; a2n.name = name;
    a2nStatus(null);
    a2nPreview(Math.round((performance.now() - t0) / 1000));
  } catch (e) { console.error(e); a2nStatus(null); $('a2nInfo').textContent = 'Erkennung fehlgeschlagen: ' + e.message; }
  a2n.busy = false;
}
// beatboxing and drums have an ear of their own (js/schlagohr.js)
const a2nDrum = () => ({ mouth: 'mouth', kit: 'kit' })[$('a2nKind').value] || '';
const a2nKindSet = () => { const d = a2nDrum(); $('a2nKeyL').classList.toggle('hidden', !!d); $('a2nTeach').classList.toggle('hidden', d !== 'mouth'); $('a2nLearnT').textContent = settings.mouth ? 'Cantoro kennt deine Klänge.' : 'Klappt es nicht gut? Zeig Cantoro deine drei Klänge.'; };
$('a2nKind').onchange = () => { a2nKindSet(); if (a2nDrum()) $('a2nGrid').value = '12'; if (!a2n.notes) return; if (!!a2n.drum !== !!a2nDrum()) { a2n.notes = null; $('a2nOpen').disabled = $('a2nAgain').disabled = true; } $('a2nInfo').textContent = 'Art geändert – bitte neu aufnehmen bzw. Datei erneut wählen, damit die Erkennung dazu passt.'; };
$('a2nLearn').onclick = async () => {
  if (a2n.rec || a2n.busy) return; const t = $('a2nLearn').querySelector('span'); let st = null; a2n.busy = true;
  try {
    st = await openMic(); await engine.init(); const mr = new MediaRecorder(st), C = [], end = new Promise((r) => { mr.onstop = r; }); mr.ondataavailable = (e) => { if (e.data && e.data.size) C.push(e.data); }; mr.start(500);
    for (const [k, w] of [[1, 'Viermal die große Trommel („bumm“)'], [2, 'Viermal das Hi-Hat („ts“)'], [3, 'Viermal die Snare („ka“)']]) for (let s = 4; s > 0; s--) { t.textContent = `${k}/3`; $('a2nLearnT').textContent = `${w} · ${s}`; await new Promise((r) => setTimeout(r, 1000)); }
    mr.stop(); await end; const T = await import('./schlagohr.js'), buf = await engine.ctx.decodeAudioData(await new Blob(C, { type: mr.mimeType }).arrayBuffer()), r = await T.learn(T.toMono(buf));
    if (r.own) { settings.mouth = r.own; saveSettings(); a2nKindSet(); toast('Gemerkt. Jetzt kannst du loslegen.', 2500); } else $('a2nLearnT').textContent = `${r.count} statt 12 Schläge gehört. Bitte noch einmal, jeden Klang genau viermal.`;
  } catch (e) { $('a2nLearnT').textContent = 'Kein Mikrofon: ' + e.message; } finally { if (st) st.getTracks().forEach((x) => x.stop()); a2n.busy = false; t.textContent = 'Meine Klänge zeigen'; }
};
async function a2nPreview(sec) {
  const T = await import('./transcribe.js');
  if (!a2n.notes || !a2n.notes.length) { $('a2nInfo').textContent = a2nDrum() ? 'Keine Schläge erkannt. Bitte lauter oder näher am Mikrofon.' : 'Keine Töne erkannt – lauter oder näher am Instrument aufnehmen.'; return; }
  const tv = $('a2nTime').value, kv = $('a2nKey').value;
  const [b, bt] = tv === 'auto' ? [0, 4] : tv.split('/').map(Number);
  a2n.drum = a2n.notes[0].hi != null ? a2nDrum() || 'kit' : '';
  if (a2n.drum) {
    const D = await import('./schlagohr.js'), r = D.drumsToScore(a2n.notes, { beats: b, beatType: bt, bpm: +$('a2nBpm').value || null, grid: +$('a2nGrid').value === 24 ? 24 : 12, title: a2n.name }), n = (m) => a2n.notes.filter((x) => x.m === m).length; a2n.res = r;
    $('a2nInfo').textContent = `${r.count} Schläge erkannt · ${n(36)} × große Trommel, ${n(38)} × Snare, ${a2n.notes.length - n(36) - n(38)} × Becken und anderes · ${r.beats}/${r.beatType} · Tempo ≈ ${r.bpm}. Takt, Tempo oder Raster ändern und „Neu setzen“ – oder öffnen.`;
    if (!$('a2nBpm').value) $('a2nBpm').placeholder = `automatisch (≈ ${r.bpm})`; $('a2nOpen').disabled = $('a2nAgain').disabled = false; return;
  }
  const r = T.notesToScore(a2n.notes, { kind: $('a2nKind').value, beats: b, beatType: bt, bpm: +$('a2nBpm').value || null, grid: +$('a2nGrid').value, title: a2n.name, fifths: kv === 'auto' ? null : +kv });
  a2n.res = r;
  const dur = Math.max(...a2n.notes.map((n) => n.off));
  const nm = settings.naming === 'en' ? 'en' : 'de';
  const keyTxt = r.key.mode === 'minor' ? keyName(r.sc.fifths + 3, nm).toLowerCase() + '-Moll' : keyName(r.sc.fifths, nm) + '-Dur';
  $('a2nInfo').textContent = `${r.count} Töne in ${Math.round(dur)} s erkannt${sec != null ? ` (${sec} s Rechenzeit)` : ''} · ${r.beats}/${r.beatType}${r.autoTime ? ' (erkannt)' : ''} · ${keyTxt}${kv === 'auto' ? ' (erkannt)' : ''} · Tempo ≈ ${r.bpm}${r.pickup ? ` · Auftakt ${r.pickup} ${r.pickup > 1 ? 'Schläge' : 'Schlag'}` : ''}. Takt, Tonart, Tempo oder Raster ändern und „Neu setzen“ – oder öffnen.`;
  if (!$('a2nBpm').value) $('a2nBpm').placeholder = `automatisch (≈ ${r.bpm})`;
  $('a2nOpen').disabled = $('a2nAgain').disabled = false;
}
function a2nStopRec(discard = false) {
  const R = a2n.rec;
  if (!R) return;
  a2n.rec = null;
  clearInterval(R.timer);
  $('a2nRec').classList.remove('rec'); $('a2nRec').querySelector('span').textContent = 'Aufnehmen';
  if (discard) R.discard = true;
  try { R.mr.stop(); } catch (e) { /* ignore */ }
}
$('edA2N').onclick = () => a2nOpen(true);
$('a2nX').onclick = () => a2nOpen(false);
$('a2n').addEventListener('click', (e) => { if (e.target === $('a2n')) a2nOpen(false); });
$('a2nRec').onclick = async () => {
  if (a2n.rec) { a2nStopRec(); return; }
  try {
    const stream = await openMic();
    const mr = new MediaRecorder(stream);
    const chunks = [];
    const R = { mr, t0: Date.now(), discard: false };
    mr.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    mr.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      if (R.discard || !chunks.length) return;
      try {
        await engine.init();
        const buf = await engine.ctx.decodeAudioData(await new Blob(chunks, { type: mr.mimeType }).arrayBuffer());
        a2nFromAudio(buf, `Aufnahme ${new Date().toLocaleDateString('de-DE')} ${new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}`);
      } catch (e) { $('a2nInfo').textContent = 'Aufnahme konnte nicht gelesen werden: ' + e.message; }
    };
    mr.start(1000);
    a2n.rec = R;
    $('a2nRec').classList.add('rec');
    R.timer = setInterval(() => { $('a2nRec').querySelector('span').textContent = `Stopp · ${Math.round((Date.now() - R.t0) / 1000)} s`; }, 500);
    $('a2nRec').querySelector('span').textContent = 'Stopp · 0 s';
    $('a2nInfo').textContent = 'Aufnahme läuft – spielen oder singen, dann „Stopp“.';
  } catch (e) { $('a2nInfo').textContent = 'Kein Mikrofon: ' + e.message; }
};
$('a2nFile').onchange = async (e) => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  try { await engine.init(); const buf = await engine.ctx.decodeAudioData(await f.arrayBuffer()); a2nFromAudio(buf, f.name.replace(/\.[^.]+$/, '')); }
  catch (err) { $('a2nInfo').textContent = 'Diese Audiodatei kann der Browser nicht lesen: ' + err.message; }
};
$('a2nRecs').onchange = async (e) => {
  const id = e.target.value; e.target.value = '';
  if (!id) return;
  const all = await store.all('recordings');
  const r = all.find((x) => String(x.id) === id);
  if (!r) return;
  if (r.kind === 'audio') {
    try { await engine.init(); const buf = await engine.ctx.decodeAudioData(await r.blob.arrayBuffer()); a2nFromAudio(buf, r.name); }
    catch (err) { $('a2nInfo').textContent = 'Aufnahme konnte nicht gelesen werden: ' + err.message; }
    return;
  }
  // played on the keys: the notes are known exactly, only rhythm and bars are needed
  const open = new Map(), notes = [];
  for (const ev of r.events) {
    if (ev.pedal != null) continue;
    if (ev.on) open.set(ev.midi, { m: ev.midi, on: ev.t, vel: ev.vel || 0.7 });
    else { const n = open.get(ev.midi); if (n) { n.off = ev.t; notes.push(n); open.delete(ev.midi); } }
  }
  open.forEach((n) => { n.off = r.duration; notes.push(n); });
  a2n.notes = notes.sort((a, b) => a.on - b.on); a2n.name = r.name;
  if ($('a2nKind').value === 'voice') $('a2nKind').value = 'piano';
  a2nPreview();
};
$('a2nAgain').onclick = () => a2nPreview();
['a2nTime', 'a2nGrid', 'a2nKey'].forEach((id) => { $(id).onchange = () => { if (a2n.notes) a2nPreview(); }; });
$('a2nOpen').onclick = () => {
  if (!a2n.res) return;
  a2nOpen(false);
  $('library').classList.add('hidden');
  showTab('edit');
  newDoc(a2n.res.sc, { dirty: true });
  toast(`„${a2n.res.sc.title}“ als Noten geöffnet – anhören (Leertaste) und korrigieren.`, 3500);
};
$('omrSave').onclick = async () => {
  // straightened grey image without the overlay – ready for Audiveris / other OMR programs
  if (!omr.clean) return; const m = await scanBitmap(omr.clean), c = document.createElement('canvas');
  c.width = m.width; c.height = m.height; c.getContext('2d').drawImage(m, 0, 0);
  c.toBlob((b) => download(b, (editor.sc.title || 'scan').replace(/[^\wäöüÄÖÜß -]/g, '') + '-scan.png'), 'image/png');
};

// ---------------- init ----------------
applyTheme();
applyTuning();
applyKbH();
syncKeysUI();
setTranspose(settings.transpose);
buildKeyboards();
renderLibrary();
updateNow();
$('chordName').textContent = '';

$('app').dataset.sub = trainerMode;
// Toro: the coach, and a hint at the first visit to an area
coach = setupCoach({ root: $('coach'), engine, pitch, setMic, settings, save: saveSettings, ico, toast: (m, ms) => toast(m, ms), go: (t) => showTab(t), range: () => range, quiet: () => { if (score.playing) score.pause(); if (wu.running) stopWarmup(); if (docView.hush) docView.hush(); } });
function toroHint(t) {
  if (!easy() || settings.toro === false) { toroOff(); return; }
  guide(t === 'score' && !$('library').classList.contains('hidden') ? 'files' : t, settings.toroSeen || (settings.toroSeen = {}), { save: saveSettings, onOff: () => { settings.toro = false; $('sToro').checked = false; saveSettings(); },
    can: (a) => activeTab === (a === 'files' ? 'score' : a) && easy() && !score.playing && !pianoMode && !tourRunning() && !openLayers().some((l) => l[0] !== '#library') && !document.querySelector('.modal:not(.hidden), .news-card, .to-peek') && !docView.pages.length });
}
JUMP.on = settings.jumps !== false; $('sJumps').checked = JUMP.on; $('sJumps').onchange = () => { JUMP.on = settings.jumps = $('sJumps').checked; saveSettings(); if (score.osmd) jumpsOn(score, score.page); if (docView.open_) docView.placePins(); };
FOOT.mark = settings.sign !== false; $('sSign').checked = FOOT.mark; $('sSign').onchange = () => { FOOT.mark = settings.sign = $('sSign').checked; saveSettings(); if (score.osmd) scoreLow(score.osmd); if (editor.osmd) editor.render(); };
$('sToro').checked = settings.toro !== false; $('sToro').onchange = () => { settings.toro = $('sToro').checked; settings.toroSeen = {}; saveSettings(); };
onEasy((on) => { if (ueben) ueben.draw();
  $('sEasy').checked = on; document.querySelector('.easy-sw span').textContent = on ? 'Alle Funktionen zeigen' : 'Einsteiger-Modus: nur das Wichtigste';
  if (on) { settings.ueHow = 'easy'; if (ueben) ueben.draw(); if (['edit', 'scan', 'arrange', 'audio', 'guitar', 'drums', 'pads'].includes(activeTab)) showTab('score'); }
});
setupEasy(settings, saveSettings);
function easySwitch(on) { setEasy(on); openMenu(false); toast(on ? 'Einsteiger-Modus: Du siehst nur das Wichtigste. Zurück geht es unter „Mehr“.' : 'Jetzt siehst du alle Funktionen.', 3200); }
$('sEasy').onchange = () => easySwitch($('sEasy').checked);
showTab(document.documentElement.dataset.boot || activeTab); // the area of the last time, see index.html
delete document.documentElement.dataset.boot;
const params = new URLSearchParams(location.search);
if (params.has('tab')) showTab(params.get('tab'));
if (params.has('shared')) { showTab('score'); importShared(); }
if (params.has('resume')) { if (lastPiece()) resumeLast(); else showTab('score'); } // home screen shortcut "Weiterüben"
if (params.has('tab') || params.has('shared') || params.has('resume')) history.replaceState(null, '', location.pathname);
else restoring = restoreSession().catch((e) => console.error(e));
if (/^#paar=/.test(location.hash)) { const t = location.hash; history.replaceState(null, '', location.pathname); setTimeout(() => paar.follow(t), 600); } // the code of a leading device, scanned with the camera app
setTimeout(() => { sessionStorage['cantoro-here'] = 1; }, 0); // a reload goes on with the piece, a new start of "Singen" with the files
applyScale();
// start in the keys-only fullscreen: only if switched on in the settings; not after a reload
{
  const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  const reloaded = nav && nav.type === 'reload';
  if (isPhone && settings.startKeys && !reader.on() && !liveNow() && !params.has('tab') && !params.has('shared') && !params.has('resume') && !reloaded) {
    setPianoMode(true);
    // real fullscreen needs a user gesture: enter it with the first touch
    const once = () => { if (isPhone && pianoMode && !document.fullscreenElement) toggleFullscreen(true, false); };
    document.addEventListener('pointerdown', once, { once: true, capture: true });
  }
}

// ----- guided tour: once at the first start, again from the menu or Einstellungen → App -----
const shownEl = (...sels) => () => { for (const q of sels) { const e = document.querySelector(q); if (e) { const r = e.getBoundingClientRect(); if (r.width > 2 && r.height > 2) return e; } } return null; };
const navEl = (t) => shownEl(`#bottomNav [data-tab="${t}"]`, `.tabs .tab[data-tab="${t}"]`);
// tours: a round trip through the app, and three that explain one thing in detail
const TOURS = {
  app: ['spark', 'Rundgang', 'Die ganze App in Kürze'],
  edit: ['pen', 'Notensatz', 'Schreiben, gestalten, abspielen'],
  score: ['play', 'Player', 'Anhören, mitspielen, üben'],
  scan: ['omr', 'Noten erkennen', 'Aus Papier werden Noten'],
  demo: ['play', 'Kurz gezeigt', 'Vorführungen ohne Worte'],
};
function tourSteps(which) {
  const phone = matchMedia('(max-width: 700px)').matches || isPhone, touch = matchMedia('(pointer: coarse)').matches;
  const tab = (t) => () => { if (activeTab !== t) showTab(t); };
  const files = (on) => () => { tab('score')(); if (score.steps.length || on) $('library').classList.toggle('hidden', !on); };
  const reg = (t) => () => { tab('edit')(); $('library').classList.add('hidden'); setEdTab(t); };
  // the player is explained with a piece in it: without one, a practice piece is opened
  const player = () => { tab('score')(); $('library').classList.add('hidden'); if (!score.steps.length) openScore(simpleToMusicXML(DEMOS[0]), { id: DEMOS[0].id, kind: 'demo', name: DEMOS[0].title }); };
  if (which === 'easy') return [
    { el: navEl('sing'), demo: 'blaettern', toro: 'show', title: 'Noten', text: 'Hier liegen deine <b>Stücke</b>. Antippen öffnet das Blatt: am Rand tippen <b>blättert</b>, in der Mitte tippen zeigt die Knöpfe.', before: tab('sing') },
    { el: shownEl('#library .lib-start', '#library .btn.primary', '#library'), demo: 'datei', toro: 'happy', title: 'Noten hereinholen', text: 'Öffne eine <b>Datei</b> oder fotografiere ein <b>Notenblatt</b>. Zum Ausprobieren gibt es Übungsstücke.', before: tab('sing') },
    { el: navEl('score'), demo: 'hoeren', toro: 'listen', title: 'Üben', text: 'Cantoro <b>spielt dir das Stück vor</b> und hört dir beim Singen zu. Langsamer geht auch.', before: files(true) },
    { el: navEl('play'), demo: 'klavier', toro: 'idle', title: 'Klavier', text: 'Einen Ton suchen oder einfach spielen.', before: tab('play') },
    { el: navEl('voice'), demo: 'mitsingen', toro: 'sing', title: 'Coach', text: 'Ich bin <b>Toro</b>. Mit mir übst du Atem und Töne. Ich höre zu und sage dir, was schon klingt.', before: tab('voice') },
    { el: shownEl('#tabMore', '#bnMore'), toro: 'happy', title: 'Mehr', text: 'Stimmgerät, Metronom, Handbuch. Hier schaltest du auch <b>alle Funktionen</b> ein.', before: tab('play') },
  ];
  if (which === 'edit') return [
    { el: shownEl('#edTabs'), title: 'Sechs Reiter, mehr nicht', text: 'Alles liegt in <b>Stück · Noten · Vortrag · Text · Takt · Ansicht</b>. Darunter siehst du nur, was gerade dazugehört.', before: reg('notes') },
    { el: shownEl('#edTools'), demo: 'schreiben', title: 'Noten', text: `Erst den <b>Notenwert</b> wählen, dann ins Blatt tippen oder unten das <b>Klavier</b> aufklappen und spielen. <b>Mehr</b> am Ende der Reihe zeigt seltene Zeichen. ${touch ? 'Die Reihe lässt sich wischen; <b>lange drücken</b> zeigt den Namen eines Knopfs.' : 'Buchstaben <b>C–H</b> schreiben Töne, <b>1–7</b> wählt den Wert.'}`, before: reg('notes') },
    { el: shownEl('#edSheet'), title: 'Im Blatt', text: `Antippen wählt eine Note, Ziehen verschiebt sie. ${touch ? 'Zweimal tippen' : 'Doppelklick'} ändert, was dort steht: Titel, Text, Tempo, Schlüssel. Mehrere wählst du mit dem gestrichelten Rahmen${touch ? '' : ' oder Strg+Klick; Rechtsklick öffnet ein Menü'}. Dann zeigt die Leiste <b>Auswahl</b>, was du damit tun kannst.`, before: reg('notes') },
    { el: shownEl('#edTools'), title: 'Vortrag', text: 'Lautstärke von <b>ppp</b> bis <b>fff</b>, Gabeln, Bögen, Artikulation. Alles ist beim Abspielen <b>zu hören</b>.', before: reg('lines') },
    { el: shownEl('#edTools'), title: 'Text', text: 'Liedtext und Akkorde schreibst du direkt im Blatt: <b>Tab</b> geht zur nächsten Note, <b>-</b> trennt Silben. Dazu Angaben wie <i>rit.</i> oder <i>dolce</i>.', before: reg('text') },
    { el: shownEl('#edTools'), title: 'Takt', text: 'Tonart, Taktart, Schlüssel und Tempo gelten <b>ab der gewählten Note</b>. Dazu Wiederholungen, Klammern, Sprünge und neue Takte.', before: reg('bars') },
    { el: shownEl('#edInBtn'), title: 'Eingabe', text: 'Hier spielst, singst oder nimmst du auf – Cantoro schreibt mit.', before: reg('notes') },
    { el: shownEl('#edPlay'), title: 'Anhören', text: 'Spielt ab der gewählten Note. Tasten, die du dabei drückst, schreiben <b>keine</b> Noten.' },
    { el: shownEl('#edVoiceBtn', '#tab-edit .ed-row.sub'), title: 'Systeme und Stimmen', text: 'Wähle, in welches System und welche <b>Stimme</b> du schreibst. Das Lautsprecher-Zeichen schaltet stumm.' },
    { el: shownEl('#edAssistBtn'), title: 'Assistent', text: 'Begleitung, Akkorde, Chorsatz, Prüfung: Vorschläge hörst du erst an und übernimmst sie dann.' },
    { title: 'Leg los', text: `Jeder Schritt lässt sich mit ↶ zurücknehmen, gespeichert wird von selbst.${touch ? '' : ' <b>Strg+K</b> findet jede Funktion.'}` },
  ];
  if (which === 'score') return [
    { el: shownEl('.score-toolbar .transport', '#focusBar'), demo: 'hoeren', title: 'Abspielen', text: 'Start und Takt vor oder zurück. Die kleine Leiste lässt sich <b>verschieben</b>. <b>Antippen im Blatt</b> springt an eine Stelle.', before: player },
    { el: shownEl('#modeSel', '.ue-pre', '#moreBtn'), demo: 'mitsingen', title: 'Übungsart', text: '<b>Anhören</b>, <b>Mitsingen</b> (Cantoro spielt und hört dir zu), <b>Mitspielen</b> oder <b>Warte-Modus</b>: Die Noten gehen erst weiter, wenn du den richtigen Ton spielst.', before: player },
    { el: shownEl('.ue-how', '#moreBtn', '.score-toolbar'), demo: 'tempo', title: 'Übe-Optionen', text: '<b>Einfach</b> hat fertige Übungsarten zum Antippen. <b>Profi</b> zeigt alle Einstellungen: Stimmen, Tempo, Schleife, Mitsingen.', before: player },
    { el: shownEl('#osmd', '#sheetWrap', '#tab-score'), title: 'Lebendig statt mechanisch', text: 'Dynamik, Bögen und Betonungen klingen mit. Wie stark, stellst du in den Übe-Optionen (Regler-Symbol) bei <b>Lebendigkeit</b> ein.', before: player },
    { el: navEl('edit'), title: 'Etwas ändern?', text: 'Hier öffnest du dasselbe Stück im <b>Notensatz</b>.' },
  ];
  if (which === 'scan') return [
    { el: navEl('edit'), demo: 'erkennen', title: 'Noten erkennen', text: '<b>Noten erkennen</b> liegt im Menü <b>Editor</b>. Kamera, Bild, PDF oder Zwischenablage. Während gelesen wird, kannst du die App weiter benutzen.', before: tab('scan') },
    { demo: 'kamera', title: 'Gute Fotos', text: 'Blatt <b>flach</b>, gerade von oben, gleichmäßiges Licht, Notenlinien scharf. Mehrere Seiten kommen nacheinander in die Ablage. Ein PDF oder Scanner-Bild wird am genauesten.' },
    { title: 'Kurz prüfen', text: 'Unsichere Takte zeigt Cantoro mit dem <b>Ausschnitt des Blatts</b>. Du korrigierst direkt daneben; gleiche Stellen werden mit angepasst.' },
    { title: 'Fertig', text: 'Das Ergebnis liegt als normales Stück im Notensatz: anhören, ändern, transponieren, drucken.' },
  ];
  return [
    { el: navEl('play'), demo: 'klavier', title: 'Klavier', text: `${isPhone ? 'Spielen mit den Fingern. Der Vollbild-Knopf über den Tasten zeigt <b>nur die Klaviatur</b>, hochkant mit zwei Reihen; ✕ führt zurück.' : 'Spielen mit Maus, Fingern, Computer-Tastatur oder USB-Klavier.'} <b>Noten</b> legt ein Stück aus deinen Dateien über die Tasten.`, before: tab('play') },
    { el: shownEl('.kb-bar'), title: 'Klaviatur-Leiste', text: 'Oktave verschieben, Tasten größer oder kleiner, Metronom und <b>Pedal</b>. Der Streifen darüber ändert die Höhe.', before: tab('play') },
    { el: navEl('sing'), demo: 'blaettern', title: 'Noten', text: 'Nur das Blatt, für Probe und Auftritt. Am Rand tippen <b>blättert</b>, in der Mitte tippen zeigt die Knöpfe. Mit dem Stift <b>zeichnest</b> du ein.', before: tab('sing') },
    { el: navEl('score'), demo: 'hoeren', title: 'Üben', text: 'Ein Stück <b>anhören, mitsingen und üben</b>, langsamer, in Schleifen oder nur mit deiner Stimme.', before: files(true) },
    { el: shownEl('#library', '#libList'), demo: 'datei', title: 'Deine Dateien', text: 'MuseScore, capella, MusicXML, MIDI, PDF und Fotos – in Sammlungen sortiert, für Auftritte in Setlisten. Unter <b>Neu</b> findest du auch freie Noten (IMSLP).', before: files(true) },
    { el: navEl('edit'), demo: 'erkennen', title: 'Editor', text: 'Ein Menü mit drei Teilen: im <b>Notensatz</b> schreibst du Noten, <b>Noten erkennen</b> macht aus Foto oder PDF spielbare Noten, <b>Arrangieren</b> setzt ein Stück für andere Stimmen. Das offene Stück kommt beim Wechsel mit.', before: files(false) },
    { el: shownEl('#edTabs'), demo: 'schreiben', title: 'Notensatz', text: 'Sechs Reiter führen zu allen Zeichen. Eine eigene Tour dazu findest du dort im Reiter <b>Ansicht</b>.', before: reg('notes') },
    { el: shownEl('#tabMore', '#bnMore'), demo: 'mitsingen', toro: 'happy', title: 'Mehr', text: 'Einstellungen und Tools: der <b>Gesangscoach</b> Toro, <b>Training</b> (Gehör, Noten lesen), <b>Stimmgerät</b>, <b>Metronom</b>, <b>Gitarre</b>.', before: tab('play') },
    { el: shownEl('#findBtn', '.top [data-act="find"]'), title: 'Suchen', text: `Findet Stücke, Funktionen und Einstellungen${touch ? '' : ' – auch mit <b>Strg+K</b>'}. Schneller als jedes Menü.`, before: tab('play') },
    { el: shownEl('#dataCard'), title: 'Deine Daten', text: 'Alles bleibt auf deinem Gerät. Hier sicherst du als ZIP und gleichst mehrere Geräte ab.', before: () => { showTab('settings'); const c = $('dataCard'); if (c) c.scrollIntoView({ block: 'start' }); } },
    { toro: 'cheer', title: 'Viel Spaß!', text: `Alle Touren findest du unter <b>Mehr → Tour starten</b>, dazu <b>Kurz gezeigt</b>: jede Funktion als kleine Vorführung.`, before: tab('play') },
  ];
}
const instFoot = () => (standalone ? null : { html: `${ico('download')}Als App installieren: so geht’s`, run: howInstall }); // in the welcome
function runTour(which) {
  if (tourRunning()) return;
  if (pianoMode) setPianoMode(false);
  openMenu(false); closePop();
  const from = activeTab, et = edTab(), lib = $('library').classList.contains('hidden');
  const back = (t) => { $('library').classList.toggle('hidden', lib); setEdTab(et); showTab(t); };
  const end = (w) => () => { localStorage.setItem('cantoro-tour', '1'); if (w === 'edit' || w === 'scan') setEdTab('notes'); else back(w === 'app' ? 'play' : from === 'edit' ? 'edit' : 'score'); };
  if (which === 'demo') { gallery(ico); return; }
  if (TOURS[which]) { startTour(tourSteps(which), { onEnd: end(which) }); return; }
  const later = (f) => privacyFirst().then(() => { dsSync(); setTimeout(f, 50); });
  if (which === 'easy') { startTour(tourSteps('easy'), { onEnd: end('app') }); return; }
  if (!localStorage.getItem('cantoro-tour')) { // the very first start: how much of the app shall be there?
    startTour([{ toro: 'cheer', title: 'Willkommen bei Cantoro', text: 'Noten zeigen, singen, üben, Klavier spielen. <b>Wie möchtest du anfangen?</b> Du kannst es später unter „Mehr“ ändern.', foot: instFoot(),
      choices: [{ html: `${ico('spark')}<b>Einfach</b><small>Nur das Wichtigste, ein kurzer Rundgang</small>`, run: () => { localStorage.setItem('cantoro-tour', '1'); setEasy(true); later(() => runTour('easy')); } },
        { html: `${ico('sliders')}<b>Alle Funktionen</b><small>Auch Notensatz, Noten erkennen, Arrangieren …</small>`, run: () => { localStorage.setItem('cantoro-tour', '1'); setEasy(false); later(() => runTour()); } }] }],
    { onEnd: (picked) => { if (!picked) { localStorage.setItem('cantoro-tour', '1'); privacyFirst().then(dsSync); } } });
    return;
  }
  if (easy() && !which) { runTour('easy'); return; }
  startTour([{
    toro: 'cheer', title: 'Willkommen bei Cantoro', text: 'Klavier spielen, Noten lesen und schreiben, singen, üben. <b>Was möchtest du kennenlernen?</b>', foot: instFoot(),
    choices: Object.entries(TOURS).map(([id, [ic, n, d]]) => ({ html: `${ico(ic)}<b>${n}</b><small>${d}</small>`, run: () => privacyFirst().then(() => setTimeout(() => runTour(id), 50)) })),
  }], { onEnd: (picked) => { localStorage.setItem('cantoro-tour', '1'); if (!picked) privacyFirst().then(dsSync); } });
}
$('tourBtn').onclick = () => runTour();
// a new user: the welcome, right after it the privacy notice, then the chosen tour. Everybody else: the notice (if not answered yet), then what is new
const greet = !localStorage.getItem('cantoro-tour') && !/^#(impressum|datenschutz|nutzung|lizenzen)$/.test(location.hash) && !params.has('tab') && !params.has('shared') && !params.has('resume');
const dsDone = new Promise((r) => setTimeout(r, 500)).then(() => (greet ? false : privacyFirst())); spendeStart();
const dsSync = () => { $('dsRow').classList.toggle('hidden', !canGive()); $('dsUp').checked = gives(); };
$('dsUp').onchange = () => { decide($('dsUp').checked); toast($('dsUp').checked ? 'Danke! Berichtigte Takte helfen jetzt beim Training.' : 'Es wird nichts mehr hochgeladen.', 2200); };
for (const h of ['impressum', 'datenschutz', 'nutzung', 'lizenzen']) if (location.hash === '#' + h) openLegal(h); // a link right to it
$('lgBtn').onclick = () => openLegal();
$('dsBtn').onclick = () => privacy({ onDone: dsSync }); dsDone.then(dsSync);
if (greet) setTimeout(() => { if (!localStorage.getItem('cantoro-tour')) runTour(); }, 900);

// ----- a new version -----
// It is loaded in the background and waits there, complete. The page takes it over by itself as soon as nothing is interrupted
// (then the note says what is new); while notes are open, something sounds or a window is open, a card offers it.
let updWait = null, updAsked = false;
const updBusy = () => {
  try { if (openNow() || plog.busy() || pitch.running || document.querySelector('#coRun')) return true; } catch (e) { return true; }
  const f = document.activeElement; if (f && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName) && !/^(checkbox|range|button)$/.test(f.type)) return true;
  return openLayers().some(([q]) => q !== '#library') || [...document.querySelectorAll('video')].some((v) => v.srcObject);
};
function updTry() {
  if (!updWait || leaving) return; const start = !lastTouch && performance.now() < 15000;
  if (updBusy()) { if (!updAsked) { updAsked = true; import('./news.js?u=' + Date.now()).then((m) => m.NEWS[0], () => null).then((n) => { if (!leaving) newsCard(n && [n], true); }); } } // it may be needed right now
  else if ((start || document.hidden || performance.now() - lastTouch > 4000) && Date.now() - (+sessionStorage.getItem('cantoro-neu') || 0) > 20000) { sessionStorage.setItem('cantoro-neu', Date.now()); reloadNow(); return; } // never round in circles
  clearTimeout(updTry.t); updTry.t = setTimeout(updTry, start ? 400 : 2000);
}
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  const SW = navigator.serviceWorker, had = !!SW.controller, found = (w) => { if (w && SW.controller) { updWait = w; updTry(); } };
  SW.register('sw.js').then((r) => {
    found(r.waiting); const see = () => { const w = r.installing; if (w) w.addEventListener('statechange', () => { if (w.state === 'installed') found(w); }); }; see(); r.addEventListener('updatefound', see);
    // an app that stays open for days looks for itself, too
    let last = Date.now(); const look = () => { if (document.hidden || onStage() || Date.now() - last < 600000) return; last = Date.now(); r.update().catch(() => {}); }; document.addEventListener('visibilitychange', look); setInterval(look, 1800000);
  }).catch(() => {});
  SW.addEventListener('controllerchange', () => { if (!had || leaving) return; updWait = updWait || true; updTry(); }); // another window has taken it over
}
// ----- card: a new version was loaded -----
function newsCard(list, ready = false) {
  if (onStage()) { setTimeout(() => newsCard(list, ready), 15000); return; } // never over the notes of somebody who is singing
  document.querySelector('.news-card')?.remove();
  const c = document.createElement('div'); c.className = 'news-card'; c.setAttribute('role', 'dialog'); c.setAttribute('aria-label', 'Neue Version');
  const items = (list || []).flatMap((n) => n.items);
  c.innerHTML = `<div class="nc-h">${ico('spark')}<b>${ready ? 'Neue Version geladen' : 'Cantoro wurde aktualisiert'}</b><button class="btn ghost nc-x" title="Schließen">${ico('x')}</button></div>`
    + `${ready ? '<p>Ein Neustart der App schaltet sie ein. Deine Stücke bleiben erhalten.</p>' : ''}${items.length ? `<ul>${items.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}`
    + `<div class="row-inline">${ready ? '<button class="btn primary" data-n="go">Jetzt neu starten</button><button class="btn" data-n="x">Später</button>' : '<button class="btn primary" data-n="x">Alles klar</button>'}</div>`;
  c.onclick = (e) => { if (e.target.closest('[data-n="go"]')) reloadApp(); else if (e.target.closest('[data-n="x"], .nc-x')) c.remove(); };
  document.body.append(c);
}
{
  const v = NEWS[0].v, seen = +localStorage.getItem('cantoro-ver') || 0;
  $('verTxt').textContent = 'Version ' + v;
  $('newsBtn').onclick = () => newsCard(NEWS.slice(0, 3));
  // the version at the bottom of the settings and of the menu; a tap shows what is new
  document.querySelectorAll('.ver-line:not(.lg-line)').forEach((b) => { b.textContent = `Cantoro · Version ${v}`; b.title = 'Neuerungen anzeigen'; b.onclick = () => { openMenu(false); newsCard(NEWS.slice(0, 3)); }; });
  // new users get the tour instead
  if (seen < v && localStorage.getItem('cantoro-tour')) dsDone.then(() => setTimeout(() => newsCard(NEWS.filter((n) => n.v > seen).slice(0, 3)), 400));
  localStorage.setItem('cantoro-ver', v);
}

window.webpiano = { editor, cmds: CMDS, plog: typeof plog !== 'undefined' ? plog : null,  engine, score, kbs: () => kbs, settings, pitch, fp };

// ---------- notation editor: own context menu (mouse / PC) ----------
const edCtx = document.createElement('div');
edCtx.id = 'edCtx'; edCtx.className = 'dt-menu ed-ctx hidden';
document.body.appendChild(edCtx);
function edCtxItems(kind) {
  const it = (id, label) => { const c = CMDS.find((x) => x.id === id); return c ? [id, label || c.label, c.k || ''] : null; };
  const durRow = { row: DURS.map((d) => ['dur:' + d.id, NOTE_GLYPHS[d.id] || d.name, d.name]) };
  const sub = (label, arr) => ({ sub: label, items: arr.filter(Boolean) });
  const tups = sub('Andere X-tolen', [it('tup2', 'Duole'), it('tup4', 'Quartole'), it('tup5', 'Quintole'), it('tup6', 'Sextole'), it('tup7', 'Septole'), it('tup9', 'Nonole')]);
  const clip = [it('copy', 'Kopieren'), it('cut', 'Ausschneiden'), it('paste', 'Einfügen'), it('dupl', 'Duplizieren')];
  const meas = sub('Takt', [it('mSel', 'Takt auswählen'), ...(editor.sc.scan && editor.sc.scan.id ? [it('scanCmp', 'Mit dem Blatt vergleichen'), it('lateKeep', 'Als Lesefehler ablegen …')] : []), it('mIns', 'Takt davor einfügen'), it('mAdd', 'Takt anhängen'), it('mDel', 'Takt löschen'), it('barRep', editor.selEv() && editor.selEv().rp ? 'Faulenzer ausschreiben' : 'Faulenzer (Takt davor wiederholen)'), '-', it('keyDlg', 'Tonart ändern …'), it('timeDlg', 'Taktart ändern …'), it('cadenza', 'Kadenz (freie Länge) …'), it('relTempo', 'Tempobeziehung ♪ = ♩ …'), '-', it('brk', 'Zeilenumbruch'), it('pbrk', 'Seitenumbruch')]);
  const bars = sub('Wiederholung & Taktstrich', Object.keys(BARS).map((id) => it('bar:' + id, BARS[id])));
  const jumps = sub('Sprungzeichen (D.C., D.S., Coda …)', Object.keys(NAVS).map((id) => it('nav:' + id, NAVS[id])));
  if (kind === 'none') return [it('paste', 'Einfügen'), it('selAll', 'Alles auswählen'), '-', meas, bars, jumps, '-', it('undo', 'Rückgängig'), it('redo', 'Wiederholen'), it('play', 'Abspielen')];
  if (kind === 'rest') return [it('quick', 'Schnell ändern …'), durRow, it('dot', 'Punktiert'), it('tup', 'Triole'), tups, '-', it('rest', 'In Note umwandeln'), it('slashes', 'Mit Schrägstrichen füllen (Slash)'), it('del', 'Löschen'), '-', ...clip, '-', meas, bars, jumps, it('props', 'Eigenschaften …')];
  return [
    it('quick', 'Schnell ändern …'), durRow,
    it('dot', 'Punktiert'), it('tup', 'Triole'), tups, it('tie', 'Haltebogen'), it('slur', 'Bindebogen'),
    '-',
    sub('Tonhöhe', [it('stepU', 'Halbton höher'), it('stepD', 'Halbton tiefer'), it('octU', 'Oktave höher'), it('octD', 'Oktave tiefer'), it('enh', 'Enharmonisch verwechseln'), it('caution', 'Warnvorzeichen')]),
    sub('Leadsheet', [it('slashes', 'Slash-Notation an/aus'), it('gliss', 'Glissando zur nächsten Note'), it('chordsym', 'Akkordsymbol …')]),
    sub('Balken', [it('beamBreak', 'Hier trennen'), it('beamJoin', 'Verbinden'), it('beamAuto', 'Automatisch')]),
    sub('Akkord', [it('iv3', 'Terz darüber'), it('iv5', 'Quinte darüber'), it('iv6', 'Sexte darüber'), it('iv8', 'Oktave darüber'), '-', it('selTop', 'Nur oberste Note'), it('selBottom', 'Nur unterste Note'), it('chordsym', 'Akkordsymbol …')]),
    sub('Artikulation', [...Object.keys(ARTS).map((id) => it('art:' + id, ARTS[id][1])), '-', it('trem1', 'Tremolo 1 Strich'), it('trem2', 'Tremolo 2 Striche'), it('trempair', 'Tremolo mit der nächsten Note'), it('trem3', 'Tremolo 3 Striche')]),
    sub('Besondere Noten', [it('cue', 'Stichnoten (klein, stumm)'), it('xstaff', 'Ins andere Klaviersystem'), it('ossia', 'Ossia darüber anlegen')]),
    sub('Dynamik', [...DYNS.map((d) => it('dyn:' + d, d)), '-', it('cresc', 'Crescendo'), it('dim', 'Diminuendo'), it('pedal', 'Pedal')]),
    sub('Auswahl', [it('similar', 'Ähnliche Noten …'), it('selSame', 'Gleiche Tonhöhe'), it('selSamePc', 'Gleicher Tonname'), it('selMeas', 'Ganzer Takt'), it('selAll', 'Alles'), '-', it('durDouble', 'Notenwerte verdoppeln'), it('durHalf', 'Notenwerte halbieren'), it('invert', 'Umkehren'), it('retro', 'Krebs')]),
    sub('Werkzeuge', EXTRA_MENU.filter((q) => CMDS.some((c) => c.id === q)).map((q) => it(q))),
    sub('Text & Verzierung', [it('lyric', 'Liedtext …'), it('lyrShare', 'Text in Stimmen ohne Text übernehmen'), it('lines', 'Stimmen auf Zeilen verteilen …'), it('chordsym', 'Akkordsymbol …'), it('grace', 'Vorschlagsnote'), it('grace2', 'Langer Vorschlag')]),
    '-', ...clip,
    '-', meas, bars, jumps,
    '-', it('rest', 'In Pause umwandeln'), it('del', 'Löschen'), it('props', 'Eigenschaften …'),
  ];
}
const NOTE_GLYPHS = { w: '𝅝', h: '𝅗𝅥', q: '♩', e: '♪', s: '𝅘𝅥𝅯', t: '𝅘𝅥𝅰', x: '𝅘𝅥𝅱' };
function edCtxHtml(items) {
  const ev = editor.selEv();
  const onOf = (id) => { const c = CMDS.find((x) => x.id === id); try { return c && c.on && c.on(ev); } catch (e) { return false; } };
  return items.filter(Boolean).map((x) => {
    if (x === '-') return '<hr>';
    if (x.row) return `<div class="ctx-row">${x.row.map(([id, g, t]) => `<button data-m="${id}" title="${esc(t)}" class="${onOf(id) ? 'on' : ''}">${g}</button>`).join('')}</div>`;
    if (x.sub && !x.items.length) return '';
    if (x.sub) return `<div class="ctx-sub"><button class="ctx-subbtn"><span>${esc(x.sub)}</span><small>›</small></button><div class="dt-menu ctx-panel">${edCtxHtml(x.items)}</div></div>`;
    return `<button data-m="${x[0]}" class="${onOf(x[0]) ? 'on' : ''}"><span>${esc(x[1])}</span><small>${esc(x[2])}</small></button>`;
  }).join('').replace(/^(<hr>)+|(<hr>)+$/g, '').replace(/(<hr>){2,}/g, '<hr>');
}
function openEdCtx(x, y, kind) {
  edCtx.innerHTML = edCtxHtml(edCtxItems(kind));
  edCtx.classList.remove('hidden');
  const w = edCtx.offsetWidth, h = edCtx.offsetHeight;
  const L = Math.max(6, Math.min(innerWidth - w - 6, x)), T = Math.max(6, Math.min(innerHeight - h - 6, y));
  edCtx.style.left = L + 'px'; edCtx.style.top = T + 'px';
  edCtx.classList.toggle('flip', L + w + 260 > innerWidth);
}
const closeEdCtx = () => edCtx.classList.add('hidden');
$('edSheet').addEventListener('contextmenu', (e) => {
  if (editor.pen && editor.pen.active) return;
  if (!matchMedia('(pointer: fine)').matches && e.pointerType !== 'mouse') return;
  e.preventDefault();
  const h = editor.pick(e.clientX, e.clientY);
  let kind = 'none';
  if (h && !h.pre) {
    const inSel = editor.selItems().some((s) => s.gi === h.gi && s.v === h.v && s.ei === h.ei);
    if (!inSel) editor.onClick({ clientX: e.clientX, clientY: e.clientY, shiftKey: false, ctrlKey: false, metaKey: false });
    const ev = editor.selEv();
    kind = ev && ev.rest ? 'rest' : 'note';
  }
  openEdCtx(e.clientX, e.clientY, kind);
});
edCtx.addEventListener('click', (e) => {
  const b = e.target.closest('[data-m]'); if (!b) return;
  closeEdCtx(); edAction(b.dataset.m);
});
document.addEventListener('pointerdown', (e) => { if (!edCtx.classList.contains('hidden') && !e.target.closest('#edCtx')) closeEdCtx(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !edCtx.classList.contains('hidden')) { closeEdCtx(); e.stopPropagation(); } }, true);
window.addEventListener('blur', closeEdCtx);
edCtx.addEventListener('pointerover', (e) => {
  const s = e.target.closest('.ctx-sub');
  if (!s) { if (e.target.closest('#edCtx > button, #edCtx > .ctx-row')) edCtx.querySelectorAll('.ctx-sub.open').forEach((x) => x.classList.remove('open')); return; }
  const pn = s.querySelector('.ctx-panel'); if (!pn) return;
  if (s.classList.contains('open')) return;
  edCtx.querySelectorAll('.ctx-sub.open').forEach((x) => x.classList.remove('open'));
  s.classList.add('open'); pn.style.top = '-6px';
  const r = pn.getBoundingClientRect(); const over = r.bottom - (innerHeight - 6);
  if (over > 0) pn.style.top = (-6 - Math.min(over, r.top - 6)) + 'px';
});

// ---------- sung input in the notation editor: manual (confirm each tone) / auto (whole melody) ----------
var singSteady = new SteadyTone(), singCand = null;
if (settings.singMode !== 'auto' && settings.singMode !== 'manual') settings.singMode = 'manual';
function singFrame(ev) {
  const f = { t: engine.now - 0.03, mf: ev.freq > 0 ? pitch.midiOf(ev.freq) - settings.transpose : null, rms: ev.rms || 0, clarity: ev.clarity || 0 };
  if (editor.rec) { editor.micFrame(f); }
  const P = editor.pre;
  if (!P || (P.src !== 'sing' && P.src !== 'free')) return;
  // what the speakers / keys play is not the voice
  const busy = engine.autoUntil > engine.now || performance.now() - (editor.lastKbAt || -1e9) < 1500;
  const r = singSteady && !busy ? singSteady.feed(f) : { level: 0, tone: null };
  $('edSingLvl').style.width = Math.min(100, Math.round(r.level * 25)) + '%';
  if (settings.singMode === 'auto' || editor.rec) return;
  const tone = r.tone;
  if ((tone && tone.m) === (singCand && singCand.m)) return;
  singCand = tone;
  const b = $('edSingTone');
  b.disabled = !tone;
  b.classList.toggle('ready', !!tone);
  b.innerHTML = tone ? `<b>${noteName(tone.m, settings.naming)}</b><small>${tone.cents > 0 ? '+' : ''}${tone.cents} ct · antippen</small>` : `<b>–</b><small>${r.moving ? 'unruhig …' : 'Ton halten …'}</small>`;
}
function singConfirm() {
  if (!singCand) return false;
  editor.preAddNote(singCand.m);
  const b = $('edSingTone');
  b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
  return true;
}
$('edSingTone').onclick = () => singConfirm();
$('edSingMan').onclick = () => { settings.singMode = 'manual'; saveSettings(); if (editor.rec && editor.rec.free) editor.stopRecording(); renderPre(); };
$('edSingAuto').onclick = () => { settings.singMode = 'auto'; saveSettings(); renderPre(); };
document.addEventListener('keydown', (e) => {
  if (e.code !== 'Space' || activeTab !== 'edit' || !editor.micStep || settings.singMode === 'auto') return;
  if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return;
  if (!editor.pre || editor.pre.src !== 'sing') return;
  e.preventDefault(); e.stopPropagation();
  singConfirm();
}, true);

// shared bar of the "Noten" area: view switch and the common file browser
function notesView(t) {
  if (t === 'sing') { if (activeTab !== 'sing') slotFromTab(); } else { const files = activeTab === 'sing' && !$('library').classList.contains('hidden'); if (!slotToTab(t)) return; if (files && t === 'score' && easy()) { showTab(t); filesFirst(); return; } if (files && (isRef(docs.active) || !docBlank())) $('library').classList.add('hidden'); }
  const from = activeTab === 'score' && t === 'edit' && score.steps.length ? score.currentMeasure() - 1 : 0;
  showTab(t); if (t === 'sing') { singHome(); return; }
  // "Bearbeiten" opens at the bar shown in the reader
  if (isRef(docs.active)) editFrom = from; else if (from > 0) editorAtBar(from);
}

$('dtFiles').onclick = () => {
  if (score.playing) score.pause();
  if (editor.play) editor.stopPlay();
  const lib = $('library');
  lib.classList.toggle('hidden');
  if (!lib.classList.contains('hidden')) renderLibrary();
};
$('libOpen').onclick = (e) => { const b = e.target.closest('[data-id]'); if (!b) return; heavy.held = null; $('library').classList.add('hidden'); if (b.dataset.id !== docs.active) activateDoc(b.dataset.id); else viewSync(); };
const libBlank = () => { $('library').classList.add('hidden'); openNewDlg(); };
const viaClip = async () => { try { for (const it of await navigator.clipboard.read()) { const t = it.types.find((x) => /^image\/|pdf$/.test(x)); if (t) { importFiles([new File([await it.getType(t)], 'Eingefügt.' + (t.split('/')[1] || 'png').replace('jpeg', 'jpg'), { type: t })]); return; } } toast('In der Zwischenablage ist kein Bild.', 2500); } catch (e) { toast('Die Zwischenablage lässt sich hier nicht lesen. Am PC geht auch Strg+V.', 3500); } };
$('libNew').onclick = () => newMenu({ dialog: libDialog, ico, easy }, [
  ['camera', 'Kamera', 'Notenblätter fotografieren', () => openCam(), { big: 1, easy: 1 }], ['folder', 'Datei öffnen', 'PDF, Bild, MuseScore, MusicXML, capella, MIDI', () => $('fileInput').click(), { big: 1, easy: 1 }], ['omr', 'Noten erkennen', 'Foto oder PDF wird ein spielbares Stück', () => openScan(), { big: 1 }],
  ['mic', 'Aufnahme oder Audiodatei', 'Töne werden Noten', () => $('edA2N').click()], ['pen', 'Leeres Notenblatt', 'selbst schreiben', libBlank], ['text', 'Liedtext mit Akkorden', 'für Gitarre und Begleitung', () => textDialog()], ['paste', 'Aus der Zwischenablage', 'kopiertes Bild', viaClip],
  ['search', 'Freie Noten suchen', 'in der Sammlung IMSLP', () => { libSection('imslp'); $('imQ').focus(); }, { easy: 1 }], ['piano', 'Übungsstück', 'Lieder und Chorsätze zum Ausprobieren', () => libSection('demos'), { easy: 1 }],
]);
$('libEtc').onclick = (e) => popMenu(e.currentTarget, [
  'Viele Noten auf einmal', ['folder', 'Ganzen Ordner einlesen …', '', () => einlesen.pickFolder()], ['upload', 'Aus MobileSheets übernehmen …', '', msPick], ['download', 'Von einem Gerät empfangen …', '', () => paar.get()],
  '-', ['folder', 'Neue Sammlung …', '', () => { libSection('mine'); newFolder(); }], ['layers', 'Ein Stück aus mehreren Dateien …', '', async () => { const l = await pieces.files('.pdf,image/*,.musicxml,.mxl,.xml,.capx'); if (l.length === 1) toast('Wähle im Fenster mehrere Dateien auf einmal.', 3000); else if (l.length) pieces.join(l, { fresh: true }); }], ['clock', 'Platzhalter (Noten kommen später) …', '', () => einlesen.placeholders()], ['rows', 'Notenpapier …', '', () => paperDialog()],
  'Geräte', ['plug', 'Tablets verbinden …', '', () => paar.panel()], ['hand', 'Fußpedal und Tasten …', '', () => stage.pedalDialog()], ['piano', 'MIDI-Keyboard …', '', midiSetup],
]);
const midiSetup = () => midiWindow({ dialog: libDialog, toast }, document.querySelector('#midiCard .slist'), { supported: midiSupported(), connect: () => connectMidi(false), connected: () => !!midi.access });
$('libClose').onclick = () => $('library').classList.add('hidden');
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !$('library').classList.contains('hidden') && inNotes() && activeTab !== 'sing' && score.steps.length) { $('library').classList.add('hidden'); e.stopPropagation(); }
}, true);
window.__coach = coach; window.__editor = editor; window.__score = score; window.__doc = docView; // used by the checks in tests

// ----- settings: links to the sections -----
{
  const G = [...document.querySelectorAll('#tab-settings .sgroup')];
  $('setNav').innerHTML = G.map((g, i) => { const h = g.querySelector('h3'); return `<button data-g="${i}"${g.classList.contains('pro') ? ' class="pro"' : ''}>${h.querySelector('svg').outerHTML}<span>${h.textContent.trim().replace(/ \(.*\)/, '')}</span></button>`; }).join('');
  $('setNav').onclick = (e) => {
    const b = e.target.closest('[data-g]'); if (!b) return;
    if ($('setFind').value) { $('setFind').value = ''; filterSettings(); }
    const g = G[+b.dataset.g];
    g.scrollIntoView({ block: 'start', behavior: 'smooth' });
    g.classList.remove('flash'); void g.offsetWidth; g.classList.add('flash');
  };
}

// ----- right-click menus everywhere (js/kontext.js) -----
initKontext({
  folder: (id) => libTree.menuOf(id), send: () => sendOpen(), pop: popAt, toast, score, touch: isTouchDev, noteBar: (m) => m + 1, edit: () => notesView('edit'), find: () => openCmd(),
  playing: () => !!(score.playing || editor.play || editor.rec), full: () => toggleFullscreen(), reload: reloadApp, tab: (t) => showTab(t),
});
window.__gestartet = true; sessionStorage.removeItem('cantoro-rettung'); // see index.html
