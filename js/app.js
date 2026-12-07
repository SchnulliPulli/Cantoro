import { AudioEngine, INSTRUMENTS } from './audio.js';
import { Keyboard } from './keyboard.js';
import { noteName, chordName, isBlack, INTERVALS } from './theory.js';
import { ScorePlayer, fileToMusicXML } from './score.js';
import { simpleToMusicXML, scaleExercise, SCALE_KEYS } from './musicxml.js';
import { DEMOS } from './demos.js';
import { NoteTrainer, EarTrainer } from './trainer.js';
import { Recorder, recordingToMidi, Metronome, connectMidi, store, download, b64, unb64 } from './tools.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------------- settings ----------------
const isPhone = Math.min(screen.width, screen.height) < 600;
const DEFAULTS = {
  instrument: 'grand', volume: 0.8, reverb: 0.18, velY: true, transpose: 0,
  keyW: Math.round(Math.max(30, Math.min(56, window.innerWidth / (isPhone ? 15 : 24)))),
  kbH: isPhone ? 48 : 40, labels: 'c', naming: 'de', dual: false, follow: true, theme: 'dark',
};
const settings = { ...DEFAULTS, ...JSON.parse(localStorage.getItem('webpiano-settings') || '{}') };
const saveSettings = () => localStorage.setItem('webpiano-settings', JSON.stringify(settings));

function toast(msg, ms = 2600) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.add('hidden'), ms);
}

// ---------------- audio ----------------
const engine = new AudioEngine();
engine.instrument = settings.instrument;
engine.volume = settings.volume;
engine.reverb = settings.reverb;
engine.onSampleProgress = (done, total, state) => {
  const el = $('sampleStatus');
  if (state === 'loading') el.textContent = `Flügel-Klang lädt … ${Math.round((done / total) * 100)} %`;
  else if (state === 'error') el.textContent = 'Flügel-Samples nicht verfügbar – Synth-Klavier wird genutzt.';
  else el.textContent = '';
};
const unlock = () => { engine.init(); };
window.addEventListener('pointerdown', unlock, { capture: true });
window.addEventListener('keydown', unlock, { capture: true });

// ---------------- keyboards ----------------
let kbs = [];
const held = new Map(); // midi -> {count, sounding}
const recorder = new Recorder();
let activeTab = 'play';

function labelFn(m) {
  const n = settings.naming;
  switch (settings.labels) {
    case 'c': return m % 12 === 0 ? noteName(m, n) : '';
    case 'white': return isBlack(m) ? '' : noteName(m, n, m % 12 === 0);
    case 'all': return noteName(m, n, m % 12 === 0);
    default: return '';
  }
}

function buildKeyboards() {
  const box = $('keyboards');
  kbs.forEach((k) => k.releaseAll());
  box.innerHTML = '';
  kbs = [];
  const n = settings.dual ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const div = document.createElement('div');
    box.appendChild(div);
    const kb = new Keyboard(div, {
      whiteW: settings.keyW,
      velocityByY: settings.velY,
      labelFn,
      startMidi: n === 2 ? (i === 0 ? 60 : 36) : 48,
      onPress: (m, v) => userDown(m, v),
      onRelease: (m) => userUp(m),
    });
    kbs.push(kb);
  }
  // restore held marks
  for (const m of held.keys()) kbs.forEach((k) => k.setMark(m, 'down', true));
  setTimeout(updateKbInfo, 50);
  kbs.forEach((k) => {
    const orig = k.drawNav.bind(k);
    k.drawNav = () => { orig(); updateKbInfoSoon(); };
  });
}

function updateKbInfoSoon() {
  if (updateKbInfo.pending) return;
  updateKbInfo.pending = true;
  requestAnimationFrame(() => { updateKbInfo.pending = false; updateKbInfo(); });
}
function updateKbInfo() {
  const k = kbs[0];
  if (!k) return;
  const first = k.whites[Math.min(k.whites.length - 1, Math.floor(k.scrollX / k.whiteW + 0.01))];
  const last = k.whites[Math.min(k.whites.length - 1, Math.floor((k.scrollX + k.viewport.clientWidth) / k.whiteW - 0.01))];
  const tr = settings.transpose ? ` · Transp. ${settings.transpose > 0 ? '+' : ''}${settings.transpose}` : '';
  $('kbInfo').textContent = `${noteName(first, settings.naming)} – ${noteName(last, settings.naming)}${tr}`;
}

function userDown(midi, vel = 0.8, fromMidi = false) {
  const h = held.get(midi);
  if (h) {
    h.count++;
    if (!fromMidi) return;
  }
  engine.init();
  const sounding = midi + settings.transpose;
  engine.noteOn(sounding, vel, 'user');
  held.set(midi, { count: h ? h.count : 1, sounding });
  kbs.forEach((k) => k.setMark(midi, 'down', true));
  recorder.note(sounding, vel, true);
  onUserNote(midi);
  updateNow();
}

function userUp(midi, force = false) {
  const h = held.get(midi);
  if (!h) return;
  h.count--;
  if (h.count > 0 && !force) return;
  held.delete(midi);
  engine.noteOff(h.sounding, 'user');
  kbs.forEach((k) => k.setMark(midi, 'down', false));
  recorder.note(h.sounding, 0, false);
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

// pedal
function setPedal(on) {
  engine.setSustain(on);
  $('pedalBtn').classList.toggle('on', on);
  recorder.pedal(on);
}
$('pedalBtn').addEventListener('click', () => setPedal(!engine.sustain));

// computer keyboard
const KEYMAP = {
  KeyZ: 0, KeyS: 1, KeyX: 2, KeyD: 3, KeyC: 4, KeyV: 5, KeyG: 6, KeyB: 7, KeyH: 8, KeyN: 9, KeyJ: 10, KeyM: 11,
  Comma: 12, KeyL: 13, Period: 14, Semicolon: 15, Slash: 16,
  KeyQ: 12, Digit2: 13, KeyW: 14, Digit3: 15, KeyE: 16, KeyR: 17, Digit5: 18, KeyT: 19, Digit6: 20, KeyY: 21, Digit7: 22, KeyU: 23,
  KeyI: 24, Digit9: 25, KeyO: 26, Digit0: 27, KeyP: 28, BracketLeft: 29, Equal: 30, BracketRight: 31,
};
let kbdBase = 48;
const kbdDown = new Map();
window.addEventListener('keydown', (e) => {
  const tag = (e.target.tagName || '').toLowerCase();
  if (tag === 'input' && e.target.type !== 'range' && e.target.type !== 'checkbox') return;
  if (tag === 'select' || tag === 'textarea') return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) setPedal(true); return; }
  if (e.code === 'ArrowLeft' && !e.repeat) { kbdBase = Math.max(24, kbdBase - 12); toast('Computer-Tastatur ab ' + noteName(kbdBase, settings.naming)); return; }
  if (e.code === 'ArrowRight' && !e.repeat) { kbdBase = Math.min(84, kbdBase + 12); toast('Computer-Tastatur ab ' + noteName(kbdBase, settings.naming)); return; }
  const off = KEYMAP[e.code];
  if (off == null || e.repeat) return;
  e.preventDefault();
  const m = kbdBase + off;
  kbdDown.set(e.code, m);
  userDown(m, 0.8);
  if (settings.follow) kbs[0].ensureVisible([m]);
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') { setPedal(false); return; }
  const m = kbdDown.get(e.code);
  if (m == null) return;
  kbdDown.delete(e.code);
  userUp(m);
});
window.addEventListener('blur', () => { for (const m of [...held.keys()]) userUp(m, true); });

$('kbFold').onclick = () => {
  const f = $('app').classList.toggle('folded');
  $('kbFold').textContent = f ? '▴' : '▾';
  if (!f) setTimeout(() => kbs.forEach((k) => k.clampScroll()), 50);
};
$('octDown').onclick = () => kbs.forEach((k) => k.scrollOctave(-1));
$('octUp').onclick = () => kbs.forEach((k) => k.scrollOctave(1));
const setKeyW = (w) => {
  settings.keyW = Math.max(22, Math.min(100, Math.round(w)));
  kbs.forEach((k) => k.setWhiteWidth(settings.keyW));
  $('sKeyW').value = settings.keyW;
  saveSettings();
};
$('keyNarrow').onclick = () => setKeyW(settings.keyW * 0.85);
$('keyWide').onclick = () => setKeyW(settings.keyW / 0.85);

// ---------------- tabs ----------------
document.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));
function showTab(t) {
  activeTab = t;
  document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === t));
  document.querySelectorAll('.panel').forEach((p) => p.classList.toggle('active', p.id === 'tab-' + t));
  if (t !== 'score' && score.playing) score.pause();
  if (t !== 'trainer' && noteTrainer.active) noteTrainer.stop();
  if (t === 'score' && score.steps.length && $('osmd').clientWidth !== score.lastWidth) {
    score.lastWidth = $('osmd').clientWidth;
    score.rerender();
  }
  if (t === 'play') updateNow();
}

// ---------------- instruments ----------------
const instSel = $('instrument');
instSel.innerHTML = INSTRUMENTS.map((i) => `<option value="${i.id}">${i.name}</option>`).join('');
instSel.value = settings.instrument;
instSel.onchange = () => {
  settings.instrument = instSel.value;
  engine.setInstrument(instSel.value);
  engine.init();
  saveSettings();
};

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
const markAll = (m, cls, on) => kbs.forEach((k) => k.setMark(m, cls, on));
const score = new ScorePlayer({
  container: $('osmd'),
  engine,
  hooks: {
    mark: markAll,
    clearMarks: () => kbs.forEach((k) => ['mark-r', 'mark-l', 'mark-auto', 'hint'].forEach((c) => k.clearMarks(c))),
    ensureVisible: (ms) => followNotes(ms),
    flashWrong: (m) => kbs.forEach((k) => k.flash(m, 'wrong')),
    flashOk: (m) => kbs.forEach((k) => k.flash(m, 'good', 250)),
    onState: () => updateScoreUI(),
    onStats: () => updateScoreStats(),
    onStep: () => { $('barNum').textContent = score.currentMeasure(); },
    onEnd: () => {
      if (score.mode !== 'listen') {
        const s = score.stats;
        toast(`Geschafft! ✓ ${s.ok}  ✗ ${s.wrong}${score.mode === 'along' ? `  verpasst ${s.missed}` : ''}`, 4000);
      }
    },
  },
});

function followNotes(ms) {
  if (!settings.follow || !ms.length) return;
  if (kbs.length === 2) {
    const hi = ms.filter((m) => m >= 60), lo = ms.filter((m) => m < 60);
    if (hi.length) kbs[0].ensureVisible(hi);
    if (lo.length) kbs[1].ensureVisible(lo);
  } else kbs[0].ensureVisible(ms);
}

let currentPiece = null; // {id, kind:'file'|'demo'|'gen', name}

function updateScoreUI() {
  $('playBtn').textContent = score.playing ? '⏸' : '▶';
  $('barTotal').textContent = score.measureCount || '–';
  $('barNum').textContent = score.steps.length ? score.currentMeasure() : '–';
}
function updateScoreStats() {
  const s = score.stats;
  if (score.mode === 'listen' || (!s.ok && !s.wrong && !s.missed)) { $('scoreStats').innerHTML = ''; return; }
  $('scoreStats').innerHTML = `<span class="ok">✓ ${s.ok}</span> <span class="bad">✗ ${s.wrong}</span>${score.mode === 'along' ? ` · verpasst ${s.missed}` : ''}`;
}

async function openScore(xml, piece) {
  $('library').classList.add('hidden');
  try {
    toast('Noten werden geladen …', 1500);
    await score.load(xml, piece.name);
    score.lastWidth = $('osmd').clientWidth;
    currentPiece = piece;
    const ps = piece.settings || {};
    if (ps.tempo) { $('tempo').value = ps.tempo; }
    applyTempo();
    $('loopA').max = $('loopB').max = score.measureCount;
    $('loopA').value = ps.loopA || 1;
    $('loopB').value = ps.loopB || Math.min(4, score.measureCount);
    score.loop = { on: false, a: +$('loopA').value, b: +$('loopB').value };
    $('loopOn').checked = false;
    renderPracticeChips();
    renderMixer();
    updateScoreUI();
    updateScoreStats();
    $('osmd').scrollTop = 0;
  } catch (e) {
    console.error(e);
    $('library').classList.remove('hidden');
    toast('Noten konnten nicht geöffnet werden: ' + e.message, 5000);
  }
}

function renderPracticeChips() {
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

function renderMixer() {
  const row = $('mixerRow');
  row.innerHTML = '';
  const staves = score.staves || [];
  const roles = [...new Set(staves.filter((s) => s.role !== 'Instrument').map((s) => s.role))];
  if (roles.length) {
    const p = document.createElement('div');
    p.className = 'mix-presets';
    const own = localStorage.getItem('webpiano-ownvoice') || roles[0];
    p.innerHTML = `Meine Stimme <select id="ownVoice">${roles.map((r) => `<option ${r === own ? 'selected' : ''}>${r}</option>`).join('')}</select>
      <button class="mini" data-p="solo">Solo</button><button class="mini" data-p="focus">Betont</button>
      <button class="mini" data-p="without">Ohne meine</button><button class="mini" data-p="all">Alle</button>`;
    row.appendChild(p);
    p.querySelector('#ownVoice').onchange = (e) => localStorage.setItem('webpiano-ownvoice', e.target.value);
    p.querySelectorAll('[data-p]').forEach((b) => b.onclick = () => mixPreset(b.dataset.p, p.querySelector('#ownVoice').value));
  }
  staves.forEach((s, i) => {
    const m = score.staffMix[i];
    const r = document.createElement('div');
    r.className = 'mixrow';
    r.innerHTML = `<span class="nm" title="${esc(s.label)}">${esc(s.label)}</span>
      <input type="range" min="0" max="100" value="${Math.round(m.vol * 100)}">
      <button class="mini ${m.mute ? 'active' : ''}" data-a="m" title="Stumm">M</button>
      <button class="mini ${m.solo ? 'active' : ''}" data-a="s" title="Solo">S</button>
      <button class="mini" data-a="v" title="Notenzeile ein-/ausblenden">${s.instrument.Visible === false ? '◌' : '👁'}</button>`;
    r.querySelector('input').oninput = (e) => { m.vol = e.target.value / 100; };
    r.querySelector('[data-a=m]').onclick = () => { m.mute = !m.mute; renderMixer(); };
    r.querySelector('[data-a=s]').onclick = () => { const was = m.solo; score.staffMix.forEach((x) => { x.solo = false; }); m.solo = !was; renderMixer(); };
    r.querySelector('[data-a=v]').onclick = () => {
      const vis = s.instrument.Visible !== false;
      const visibleCount = new Set(staves.filter((x) => x.instrument.Visible !== false).map((x) => x.instrument)).size;
      if (vis && visibleCount <= 1) { toast('Mindestens eine Stimme muss sichtbar bleiben.'); return; }
      score.setInstrumentVisible(i, !vis);
      renderMixer();
    };
    row.appendChild(r);
  });
}

function mixPreset(mode, role) {
  const staves = score.staves;
  const mine = staves.map((s) => s.role === role);
  if (!mine.some(Boolean) && mode !== 'all') { toast('Diese Stimmlage gibt es in der Partitur nicht.'); return; }
  score.staffMix.forEach((m, i) => {
    m.mute = false; m.solo = false;
    if (mode === 'all') m.vol = 0.8;
    else if (mode === 'solo') m.vol = mine[i] ? 1 : 0;
    else if (mode === 'focus') m.vol = mine[i] ? 1 : staves[i].role === 'Instrument' ? 0.15 : 0.3;
    else if (mode === 'without') m.vol = mine[i] ? 0 : 0.8;
  });
  renderMixer();
}

$('libBtn').onclick = () => {
  if (score.playing) score.pause();
  $('library').classList.toggle('hidden');
  if (!$('library').classList.contains('hidden')) renderLibrary();
};
$('playBtn').onclick = () => {
  if (!score.steps.length) { toast('Bitte zuerst ein Stück öffnen.'); $('library').classList.remove('hidden'); return; }
  if (score.playing) score.pause(); else { score.resetStats(); score.play(); }
};
$('stopBtn').onclick = () => score.stop();
$('prevBar').onclick = () => score.steps.length && score.gotoMeasure(score.currentMeasure() - 1);
$('nextBar').onclick = () => score.steps.length && score.gotoMeasure(score.currentMeasure() + 1);
$('modeSel').onchange = () => {
  const was = score.playing;
  if (was) score.pause();
  score.mode = $('modeSel').value;
  score.resetStats();
  if (score.mode !== 'listen' && !isPhone) $('moreRow').classList.remove('hidden');
  if (score.mode !== 'listen') toast(score.mode === 'wait' ? 'Warte-Modus: Die Noten warten, bis du die richtigen Tasten triffst. Unter ⋯ wählst du, welche Hand/Stimme du übst.' : 'Mitspielen: Spiel im Tempo mit – Treffer werden gezählt. Unter ⋯ wählst du Hand/Stimme.', 4500);
  if (was) score.play();
};
function applyTempo() {
  const v = +$('tempo').value;
  $('tempoVal').textContent = v + '%';
  score.setRate(v / 100);
}
$('tempo').oninput = () => { applyTempo(); savePieceSettings({ tempo: +$('tempo').value }); };
$('moreBtn').onclick = () => $('moreRow').classList.toggle('hidden');
$('mixerBtn').onclick = () => { $('mixerRow').classList.toggle('hidden'); renderMixer(); };
$('accomp').onchange = () => { score.accomp = $('accomp').checked; };
$('countIn').onchange = () => { score.countIn = $('countIn').checked; };
$('metroScore').onchange = () => { score.metronome = $('metroScore').checked; };
const applyLoop = () => {
  score.loop = { on: $('loopOn').checked, a: +$('loopA').value || 1, b: +$('loopB').value || 1 };
  savePieceSettings({ loopA: score.loop.a, loopB: score.loop.b });
};
['loopOn', 'loopA', 'loopB'].forEach((id) => $(id).addEventListener('change', applyLoop));
$('setA').onclick = () => { $('loopA').value = score.currentMeasure(); if (+$('loopB').value < +$('loopA').value) $('loopB').value = $('loopA').value; $('loopOn').checked = true; applyLoop(); };
$('setB').onclick = () => { $('loopB').value = score.currentMeasure(); if (+$('loopA').value > +$('loopB').value) $('loopA').value = $('loopB').value; $('loopOn').checked = true; applyLoop(); };
$('zoomIn').onclick = () => { score.zoom = Math.min(2.5, score.zoom * 1.15); score.rerender(); };
$('zoomOut').onclick = () => { score.zoom = Math.max(0.4, score.zoom / 1.15); score.rerender(); };
if (isPhone) score.zoom = 0.75;

let saveT;
function savePieceSettings(patch) {
  if (!currentPiece || currentPiece.kind !== 'file') return;
  currentPiece.settings = { ...(currentPiece.settings || {}), ...patch };
  clearTimeout(saveT);
  saveT = setTimeout(async () => {
    const rec = await store.get('scores', currentPiece.id);
    if (rec) { rec.settings = currentPiece.settings; await store.put('scores', rec); }
  }, 400);
}

// ----- library -----
async function importFiles(files) {
  let last = null;
  for (const f of files) {
    try {
      const buf = await f.arrayBuffer();
      const xml = await fileToMusicXML(buf, f.name);
      const rec = { id: 's' + Date.now() + Math.random().toString(36).slice(2, 7), name: f.name.replace(/\.(musicxml|xml|mxl|capx|cap)$/i, '').replace(/_/g, ' '), file: f.name, data: buf, added: Date.now(), opened: Date.now(), fav: false, settings: {} };
      await store.put('scores', rec);
      last = { rec, xml };
    } catch (e) {
      toast(`${f.name}: ${e.message}`, 5000);
    }
  }
  renderLibrary();
  if (last) {
    showTab('score');
    openScore(last.xml, { id: last.rec.id, kind: 'file', name: last.rec.name, settings: {} });
  }
}
$('fileInput').onchange = (e) => { importFiles([...e.target.files]); e.target.value = ''; };

async function openStored(id) {
  const rec = await store.get('scores', id);
  if (!rec) return;
  try {
    const xml = await fileToMusicXML(rec.data, rec.file);
    rec.opened = Date.now();
    store.put('scores', rec);
    openScore(xml, { id, kind: 'file', name: rec.name, settings: rec.settings || {} });
  } catch (e) { toast('Fehler: ' + e.message, 5000); }
}

async function renderLibrary() {
  let recs = [];
  try { recs = await store.all('scores'); } catch (e) { /* private mode */ }
  const q = $('libSearch').value.trim().toLowerCase();
  recs = recs.filter((r) => !q || r.name.toLowerCase().includes(q));
  recs.sort((a, b) => (b.fav - a.fav) || (b.opened - a.opened));
  const box = $('libList');
  if (!recs.length) { box.innerHTML = `<p class="muted small">${q ? 'Nichts gefunden.' : 'Noch keine eigenen Stücke – öffne eine Datei.'}</p>`; return; }
  box.innerHTML = '';
  for (const r of recs) {
    const el = document.createElement('div');
    el.className = 'item';
    const ext = (r.file.split('.').pop() || '').toUpperCase();
    el.innerHTML = `<span class="ic">${ext === 'CAPX' ? '🎶' : '🎼'}</span><div class="tx"><div class="t1">${esc(r.name)}</div><div class="t2">${ext} · ${new Date(r.added).toLocaleDateString('de-DE')}</div></div>
      <button class="act" data-a="fav" title="Favorit">${r.fav ? '★' : '☆'}</button><button class="act" data-a="del" title="Löschen">🗑</button>`;
    el.onclick = (e) => {
      const a = e.target.dataset.a;
      if (a === 'fav') { r.fav = !r.fav; store.put('scores', r).then(renderLibrary); return; }
      if (a === 'del') { if (confirm(`„${r.name}“ aus der Bibliothek löschen?`)) store.del('scores', r.id).then(renderLibrary); return; }
      openStored(r.id);
    };
    box.appendChild(el);
  }
}
$('libSearch').oninput = renderLibrary;

$('demoList').innerHTML = '';
for (const d of DEMOS) {
  const el = document.createElement('div');
  el.className = 'item';
  el.innerHTML = `<span class="ic">${d.level === 'Chor' ? '🎤' : '🎹'}</span><div class="tx"><div class="t1">${esc(d.title)}</div><div class="t2">${esc(d.composer)} · ${d.level}</div></div>`;
  el.onclick = () => openScore(simpleToMusicXML(d), { id: d.id, kind: 'demo', name: d.title });
  $('demoList').appendChild(el);
}

$('backupBtn').onclick = async () => {
  const recs = await store.all('scores');
  if (!recs.length) { toast('Die Bibliothek ist leer.'); return; }
  const data = { app: 'webpiano', version: 1, scores: recs.map((r) => ({ ...r, data: b64(r.data) })) };
  download(JSON.stringify(data), `WebPiano-Sicherung-${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
  toast('Sicherung erstellt.');
};
$('restoreInput').onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    if (d.app !== 'webpiano' || !Array.isArray(d.scores)) throw new Error('Keine WebPiano-Sicherung');
    for (const r of d.scores) await store.put('scores', { ...r, data: unb64(r.data) });
    toast(`${d.scores.length} Stücke wiederhergestellt.`);
    renderLibrary();
  } catch (err) { toast('Laden fehlgeschlagen: ' + err.message, 5000); }
};

// drag & drop
let dragDepth = 0;
window.addEventListener('dragenter', (e) => { e.preventDefault(); dragDepth++; $('dropHint').classList.remove('hidden'); });
window.addEventListener('dragleave', () => { if (--dragDepth <= 0) { dragDepth = 0; $('dropHint').classList.add('hidden'); } });
window.addEventListener('dragover', (e) => e.preventDefault());
window.addEventListener('drop', (e) => {
  e.preventDefault();
  dragDepth = 0;
  $('dropHint').classList.add('hidden');
  if (e.dataTransfer.files.length) importFiles([...e.dataTransfer.files]);
});

// scale generator
const DE = { Cb: 'Ces', Gb: 'Ges', Db: 'Des', Ab: 'As', Eb: 'Es', Bb: 'B', F: 'F', C: 'C', G: 'G', D: 'D', A: 'A', E: 'E', B: 'H', 'F#': 'Fis', 'C#': 'Cis', 'G#': 'Gis', 'D#': 'Dis', 'A#': 'Ais' };
$('sgKey').innerHTML = SCALE_KEYS.map((k) => `<option value="${k.fifths}" ${k.fifths === 0 ? 'selected' : ''}>${DE[k.major]}-Dur / ${DE[k.minor].toLowerCase()}-Moll (${k.fifths === 0 ? 'keine' : Math.abs(k.fifths) + (k.fifths > 0 ? '♯' : '♭')})</option>`).join('');
$('sgGo').onclick = () => {
  const def = scaleExercise({ fifths: +$('sgKey').value, mode: $('sgMode').value, kind: $('sgKind').value, octaves: +$('sgOct').value });
  openScore(simpleToMusicXML(def), { id: 'gen', kind: 'gen', name: def.title });
};

// ---------------- trainer ----------------
let trainerMode = 'read';
document.querySelectorAll('#trainerSeg .segb').forEach((b) => b.onclick = () => {
  trainerMode = b.dataset.t;
  document.querySelectorAll('#trainerSeg .segb').forEach((x) => x.classList.toggle('active', x === b));
  $('tr-read').classList.toggle('hidden', trainerMode !== 'read');
  $('tr-ear').classList.toggle('hidden', trainerMode !== 'ear');
  if (trainerMode !== 'read') noteTrainer.stop();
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
  $('earIvs').classList.toggle('hidden', ear.mode !== 'interval');
  $('earDir').classList.toggle('hidden', ear.mode !== 'interval');
};
$('earMode').onchange = syncEar;
$('earDir').onchange = syncEar;
syncEar();
$('earStart').onclick = () => { syncEar(); ear.newQuestion(); };
$('earReplay').onclick = () => ear.play();
$('earReveal').onclick = () => ear.reveal();

// ---------------- recorder ----------------
let recPlayback = null;
$('recBtn').onclick = async () => {
  if (!recorder.recording) {
    await engine.init();
    recorder.start();
    $('recBtn').classList.add('rec');
    toast('Aufnahme läuft … Zum Beenden erneut ⏺ drücken.');
  } else {
    const rec = recorder.stop();
    $('recBtn').classList.remove('rec');
    if (!rec.events.some((e) => e.on)) { toast('Keine Töne aufgenommen.'); return; }
    const d = new Date();
    rec.id = 'r' + Date.now();
    rec.name = 'Aufnahme ' + d.toLocaleDateString('de-DE') + ' ' + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
    try { await store.put('recordings', rec); } catch (e) { /* ignore */ }
    toast('Aufnahme gespeichert (Werkzeuge → Aufnahmen).');
    renderRecordings();
  }
};

function playRecording(rec) {
  stopRecording();
  engine.init();
  const t0 = engine.now + 0.1;
  const timers = [];
  const open = new Map();
  for (const e of rec.events) {
    if (e.pedal != null || e.on == null) continue;
    if (e.on) open.set(e.midi, e);
    else {
      const s = open.get(e.midi);
      if (!s) continue;
      open.delete(e.midi);
      engine.playNote(s.midi, s.vel, t0 + s.t, Math.max(0.05, e.t - s.t));
      timers.push(setTimeout(() => markAll(s.midi - settings.transpose, 'mark-auto', true), s.t * 1000 + 100));
      timers.push(setTimeout(() => markAll(s.midi - settings.transpose, 'mark-auto', false), e.t * 1000 + 100));
    }
  }
  timers.push(setTimeout(() => { recPlayback = null; renderRecordings(); }, rec.duration * 1000 + 600));
  recPlayback = { id: rec.id, timers };
  renderRecordings();
}
function stopRecording() {
  if (!recPlayback) return;
  recPlayback.timers.forEach(clearTimeout);
  recPlayback = null;
  engine.stopAll('auto');
  kbs.forEach((k) => k.clearMarks('mark-auto'));
  renderRecordings();
}
async function renderRecordings() {
  let recs = [];
  try { recs = await store.all('recordings'); } catch (e) { /* ignore */ }
  recs.sort((a, b) => b.created - a.created);
  const box = $('recList');
  if (!recs.length) { box.innerHTML = '<p class="muted small">Noch keine Aufnahmen.</p>'; return; }
  box.innerHTML = '';
  for (const r of recs) {
    const el = document.createElement('div');
    el.className = 'item';
    const playing = recPlayback && recPlayback.id === r.id;
    el.innerHTML = `<button class="act" data-a="play">${playing ? '⏹' : '▶️'}</button><div class="tx"><div class="t1">${esc(r.name)}</div><div class="t2">${Math.round(r.duration)} s · ${r.events.filter((e) => e.on).length} Töne</div></div>
      <button class="act" data-a="midi" title="Als MIDI speichern">⬇️</button><button class="act" data-a="del" title="Löschen">🗑</button>`;
    el.onclick = (e) => {
      const a = e.target.dataset.a;
      if (a === 'play') { if (playing) stopRecording(); else playRecording(r); }
      else if (a === 'midi') download(recordingToMidi(r), r.name.replace(/[^\w\- ]+/g, '_') + '.mid', 'audio/midi');
      else if (a === 'del') { if (confirm('Aufnahme löschen?')) store.del('recordings', r.id).then(renderRecordings); }
    };
    box.appendChild(el);
  }
}

// ---------------- metronome ----------------
const metro = new Metronome(engine, (b) => {
  [...$('mDots').children].forEach((d, i) => d.classList.toggle('on', i === b));
});
const renderDots = () => { $('mDots').innerHTML = Array.from({ length: metro.beats }, (_, i) => `<span class="${i === 0 ? 'first' : ''}"></span>`).join(''); };
const setBpm = (v) => { metro.bpm = Math.max(30, Math.min(240, v)); $('mBpm').textContent = metro.bpm; $('mBpmRange').value = metro.bpm; };
document.querySelectorAll('[data-bpm]').forEach((b) => b.onclick = () => setBpm(metro.bpm + +b.dataset.bpm));
$('mBpmRange').oninput = (e) => setBpm(+e.target.value);
$('mBeats').onchange = (e) => { metro.beats = +e.target.value; renderDots(); };
$('mTap').onclick = () => setBpm(metro.tap());
$('mStart').onclick = () => {
  if (metro.running) { metro.stop(); $('mStart').textContent = 'Start'; }
  else { metro.start(); $('mStart').textContent = 'Stopp'; }
};
renderDots();

// ---------------- MIDI ----------------
$('midiBtn').onclick = () => connectMidi(
  (m, v, on) => (on ? userDown(m, v, true) : userUp(m, true)),
  (on) => setPedal(on),
  (s) => { $('midiStatus').textContent = s; },
);

// ---------------- settings panel ----------------
$('sVol').value = settings.volume * 100;
$('sVol').oninput = (e) => { settings.volume = e.target.value / 100; engine.setVolume(settings.volume); saveSettings(); };
$('sRev').value = settings.reverb * 100;
$('sRev').oninput = (e) => { settings.reverb = e.target.value / 100; engine.setReverb(settings.reverb); saveSettings(); };
$('sVelY').checked = settings.velY;
$('sVelY').onchange = (e) => { settings.velY = e.target.checked; kbs.forEach((k) => { k.velocityByY = settings.velY; }); saveSettings(); };
$('sTranspose').innerHTML = Array.from({ length: 25 }, (_, i) => i - 12).map((v) => `<option value="${v}">${v > 0 ? '+' : ''}${v} Halbtöne</option>`).join('');
$('sTranspose').onchange = (e) => setTranspose(+e.target.value);
$('sKeyW').value = settings.keyW;
$('sKeyW').oninput = (e) => setKeyW(+e.target.value);
$('sKbH').value = settings.kbH;
$('sKbH').oninput = (e) => setKbH(+e.target.value);
$('sLabels').value = settings.labels;
$('sLabels').onchange = (e) => applyLabels(e.target.value);
$('sNaming').value = settings.naming;
$('sNaming').onchange = (e) => { settings.naming = e.target.value; kbs.forEach((k) => k.updateLabels()); saveSettings(); updateKbInfo(); };
$('sDual').checked = settings.dual;
$('sDual').onchange = (e) => { settings.dual = e.target.checked; $('qDual').checked = settings.dual; saveSettings(); buildKeyboards(); };
$('sFollow').checked = settings.follow;
$('sFollow').onchange = (e) => { settings.follow = e.target.checked; saveSettings(); };
$('sTheme').value = settings.theme;
$('sTheme').onchange = (e) => { settings.theme = e.target.value; applyTheme(); saveSettings(); };
function applyTheme() {
  document.documentElement.dataset.theme = settings.theme;
  document.querySelector('meta[name=theme-color]').content = settings.theme === 'light' ? '#ffffff' : '#14151c';
}

function setKbH(v) {
  settings.kbH = Math.max(20, Math.min(80, v));
  document.documentElement.style.setProperty('--kb-h', settings.kbH + '%');
  $('sKbH').value = settings.kbH;
  saveSettings();
}

// resizer
(() => {
  const r = $('resizer');
  let drag = null;
  r.addEventListener('pointerdown', (e) => { drag = { y: e.clientY, h: settings.kbH }; r.setPointerCapture(e.pointerId); });
  r.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dy = drag.y - e.clientY;
    setKbH(drag.h + (dy / window.innerHeight) * 100);
  });
  const end = () => { drag = null; if (score.steps.length && activeTab === 'score') { score.lastWidth = -1; } };
  r.addEventListener('pointerup', end);
  r.addEventListener('pointercancel', end);
})();

// fullscreen
$('fsBtn').onclick = async () => {
  try {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
      try { await screen.orientation.lock('landscape'); } catch (e) { /* not supported */ }
    } else await document.exitFullscreen();
  } catch (e) { toast('Vollbild wird hier nicht unterstützt. Tipp: Als App zum Startbildschirm hinzufügen.'); }
};
if (!document.documentElement.requestFullscreen) $('fsBtn').classList.add('hidden');

// ---------------- init ----------------
applyTheme();
setKbH(settings.kbH);
setTranspose(settings.transpose);
buildKeyboards();
renderRecordings();
renderLibrary();
updateNow();
$('chordName').textContent = 'Spiel ein paar Töne …';

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

window.webpiano = { engine, score, kbs: () => kbs, settings };
