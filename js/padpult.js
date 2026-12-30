// The pad console (Mehr → Pad-Pult): two fields of sixteen pads, each with drums, notes, chords or an own sound file; roll,
// slices and scale on the pads, filter, echo and reverb, and a loop recorder that keeps what was struck (not the sound).
import { DRUMS, drumOf } from './drums.js';

export const BANKS = 'ABCDEFGH', COLORS = ['#7c6cff', '#3aa0ff', '#19c6b7', '#35c759', '#ffcc33', '#ff9130', '#ff5a5f', '#ff5fb4'];
export const ROLLS = [[48, '1/4'], [24, '1/8'], [16, '1/8 T'], [12, '1/16'], [8, '1/16 T'], [6, '1/32']];
const KEYS = [['Digit1 Digit2 Digit3 Digit4', 'KeyQ KeyW KeyE KeyR', 'KeyA KeyS KeyD KeyF', 'KeyZ KeyX KeyC KeyV'], ['Digit7 Digit8 Digit9 Digit0', 'KeyU KeyI KeyO KeyP', 'KeyJ KeyK KeyL Semicolon', 'KeyM Comma Period Slash']];
/** key code → [deck, pad] */
export const PAD_KEYS = Object.fromEntries(KEYS.flatMap((d, k) => d.join(' ').split(' ').map((c, i) => [c, [k, i]])));
/** a MIDI note as pad controllers send it: 36 is the pad bottom left, the second field follows */
export const midiPad = (m, map = {}) => { if (map[m]) return map[m]; const n = m - 36; if (n < 0 || n > 31) return null; const d = n >> 4, k = n & 15; return [d, (3 - (k >> 2)) * 4 + (k & 3)]; };
const drum = (kit) => (m, i) => ({ t: 'drum', kit, m, c: COLORS[m === 36 ? 6 : m === 38 || m === 37 || m === 39 ? 5 : m === 42 || m === 44 || m === 46 ? 4 : m === 43 || m === 47 || m === 50 ? 0 : 1], mode: 'shot', vol: 1, cut: 0 });
const tones = (inst, c) => (n) => ({ t: 'note', inst, n: [].concat(n), c: COLORS[c], mode: 'gate', vol: 0.9, cut: 0 });
const SET = [49, 57, 51, 53, 50, 47, 43, 46, 37, 38, 39, 42, 36, 44, 54, 56];
const ch = (r, ...i) => i.map((x) => r + x);
/** what a new console holds: two drum sets, chords, a bass; the other fields are free */
export function firstBanks() {
  const empty = () => Array.from({ length: 16 }, () => null);
  return [SET.map(drum('drums')), SET.map(drum('drums-808')),
    [ch(60, 0, 4, 7), ch(62, 0, 3, 7), ch(64, 0, 3, 7), ch(65, 0, 4, 7), ch(67, 0, 4, 7), ch(57, 0, 3, 7), ch(59, 0, 3, 6), ch(60, 0, 4, 7, 11), ch(62, 0, 3, 7, 10), ch(64, 0, 3, 7, 10), ch(65, 0, 4, 7, 11), ch(67, 0, 4, 7, 10), ch(57, 0, 3, 7, 10), ch(58, 0, 4, 7), ch(63, 0, 4, 7), ch(56, 0, 4, 7)].map(tones('epiano', 2)),
    [48, 50, 51, 53, 43, 45, 46, 47, 38, 39, 40, 41, 33, 34, 35, 36].map(tones('bass', 3)), empty(), empty(), empty(), empty()];
}
/** hits of the loop recorder: moved to the nearest step of the grid */
export const snap = (t, grid, len) => { if (!grid) return ((t % len) + len) % len; const x = Math.round(t / grid) * grid; return ((x % len) + len) % len; };
/** sixteen equal pieces of a sound between its start and end (0–1 of the whole) */
export const slice = (p, i) => { const a = p.a || 0, b = p.b == null ? 1 : p.b, w = (b - a) / 16; return [a + i * w, a + (i + 1) * w]; };
/** the pads as a scale: semitones, lowest bottom left, the middle pad row starts at the sound itself */
export const semis = (i) => (3 - (i >> 2)) * 4 + (i & 3) - 4;
const NAMES = { de: ['C', 'Cis', 'D', 'Es', 'E', 'F', 'Fis', 'G', 'As', 'A', 'B', 'H'], en: ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'] };
const QUAL = { '0,4,7': '', '0,3,7': 'm', '0,3,6': '°', '0,4,7,11': 'maj7', '0,3,7,10': 'm7', '0,4,7,10': '7', '0,4,8': '+', '0,5,7': 'sus4', '0,2,7': 'sus2', '0,3,6,9': '°7' };
export function padName(p, naming = 'de') {
  if (!p) return ''; if (p.name) return p.name; if (p.t === 'drum') return (drumOf(p.m) || {}).short || String(p.m); if (p.t === 'file') return 'Klang';
  const N = NAMES[naming === 'en' ? 'en' : 'de'], r = p.n[0], q = QUAL[p.n.map((x) => x - r).join(',')]; return p.n.length > 1 ? (q == null ? `${N[r % 12]} …` : N[r % 12] + q) : `${N[r % 12]}${Math.floor(r / 12) - 1}`;
}
/** what comes from the store is checked: a broken entry is an empty pad */
export function clean(p) {
  if (!p || typeof p !== 'object') return null; const num = (x, a, b, d) => (Number.isFinite(+x) && x !== null && x !== '' ? Math.max(a, Math.min(b, +x)) : d);
  const o = { t: p.t, c: COLORS.includes(p.c) ? p.c : COLORS[0], mode: ['shot', 'gate', 'loop'].includes(p.mode) ? p.mode : 'shot', vol: num(p.vol, 0, 1.5, 1), cut: Math.round(num(p.cut, 0, 4, 0)), semi: Math.round(num(p.semi, -24, 24, 0)) }; if (p.name) o.name = String(p.name).slice(0, 24);
  if (p.t === 'drum') { if (!drumOf(+p.m)) return null; o.m = +p.m; o.kit = String(p.kit || 'drums'); } else if (p.t === 'note') { o.n = (Array.isArray(p.n) ? p.n : []).map(Number).filter((x) => x >= 21 && x <= 108).slice(0, 8); if (!o.n.length) return null; o.inst = String(p.inst || 'epiano'); } else if (p.t === 'file') { if (!p.s) return null; o.s = String(p.s); o.a = num(p.a, 0, 0.99, 0); o.b = num(p.b, o.a + 0.005, 1, 1); } else return null;
  return o;
}

const FILE_MAX = 40e6;
export function setupPult({ box, engine, settings, save, ico, esc, toast, kv, instruments, menu, sounds, keyName, full }) {
  const S = settings.pult || (settings.pult = {}); S.bank = S.bank || [0, 2]; S.mode = S.mode || ['pads', 'pads'];
  let B = firstBanks(), ready = null, edit = false, sel = null, learn = false, clip = null, run = null, ctxOf = null, fx = null, saveT = 0, gone = null; const bufs = new Map(), held = new Map(), last = [null, null], loops = new Map(), cutV = new Map();
  const bpm = () => S.bpm || 100, bars = () => S.bars || 2, len = () => 192 * bars(), tick = () => 60 / bpm() / 48, seq = () => (S.seq = S.seq || []);
  // ---------- keeping ----------
  const keep = () => { clearTimeout(saveT); saveT = setTimeout(() => kv.put('pad:cfg', { v: 1, B }).catch(() => toast('Die Belegung ließ sich nicht speichern.', 3000)), 300); };
  const load = () => (ready = ready || (async () => {
    const c = await kv.get('pad:cfg').catch(() => null); if (c && Array.isArray(c.B)) B = BANKS.split('').map((_, b) => Array.from({ length: 16 }, (_, i) => clean((c.B[b] || [])[i])));
    const used = new Set(B.flat().filter((p) => p && p.t === 'file').map((p) => p.s)); for (const k of await kv.keys('pad:s:').catch(() => [])) if (!used.has(k.slice(6))) kv.del(k).catch(() => {}); // sounds that no pad uses any more
  })());
  async function buffer(id) { if (bufs.has(id)) return bufs.get(id); const p = (async () => { const d = await kv.get('pad:s:' + id); if (!d) throw new Error('Der Klang fehlt'); await engine.init(); return engine.ctx.decodeAudioData(d.data.slice(0)); })(); bufs.set(id, p); try { const b = await p; bufs.set(id, b); return b; } catch (e) { bufs.delete(id); throw e; } }
  const warm = () => { for (const d of [0, 1]) for (const p of B[S.bank[d]]) if (p) { if (p.t === 'file') buffer(p.s).then(() => paint()).catch(() => {}); else if (p.t === 'drum') engine.loadDrums(p.kit); else engine.loadFont && engine.ensure([p.inst]).catch(() => {}); } };
  // ---------- sound ----------
  function chain() { // rebuilt when the app has got a new sound output (microphone on an iPhone)
    const x = engine.ctx; if (ctxOf === x && fx) return fx; ctxOf = x; const G = (v) => { const g = x.createGain(); g.gain.value = v; return g; };
    const inp = G(1), lp = x.createBiquadFilter(), hp = x.createBiquadFilter(), dry = G(1), send = G(0), del = x.createDelay(2.5), fb = G(0.45), tone = x.createBiquadFilter(), rs = G(0), rev = x.createConvolver(); lp.type = 'lowpass'; lp.frequency.value = 20000; hp.type = 'highpass'; hp.frequency.value = 10; tone.type = 'lowpass'; tone.frequency.value = 5200; rev.buffer = engine.makeImpulse(2.6); lp.Q.value = hp.Q.value = 1.1;
    inp.connect(lp).connect(hp).connect(dry).connect(engine.bus); hp.connect(send).connect(del).connect(tone).connect(engine.bus); tone.connect(fb).connect(del); hp.connect(rs).connect(rev).connect(engine.bus); fx = { inp, lp, hp, send, del, fb, rs }; fxSet(); return fx;
  }
  function fxSet() { if (!fx) return; const t = engine.ctx.currentTime, f = S.filter || 0, g = (p, v) => p.setTargetAtTime(v, t, 0.02); g(fx.lp.frequency, f < -0.02 ? 20000 * Math.pow(0.008, -f) : 20000); g(fx.hp.frequency, f > 0.02 ? 20 * Math.pow(300, f) : 10); g(fx.send.gain, (S.echo || 0) * 0.8); g(fx.del.delayTime, Math.min(2.4, tick() * (S.echoT || 36))); g(fx.rs.gain, (S.hall || 0) * 1.4); }
  /** one sound; returns how to end it. o: { semi, sl: slice } */
  function voice(p, vel, t, o = {}) {
    const F = chain(), semi = (p.semi || 0) + (o.semi || 0), was = [engine.out, engine.drumKit, engine.instrument, engine.bus]; let off = () => {};
    if (p.cut) { const c = cutV.get(p.cut); if (c) c(t); }
    if (p.t === 'file') {
      const b = bufs.get(p.s); if (!b || b.then) { buffer(p.s).then(() => paint()).catch((e) => toast(e.message, 2500)); return off; }
      const x = engine.ctx, s = x.createBufferSource(), g = x.createGain(), [a, e] = o.sl != null ? slice(p, o.sl) : [p.a || 0, p.b == null ? 1 : p.b], A = a * b.duration, D = Math.max(0.01, (e - a) * b.duration); s.buffer = b; s.playbackRate.value = Math.pow(2, semi / 12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(p.vol * vel, t + 0.003); s.connect(g).connect(F.inp);
      if (p.mode === 'loop' && o.sl == null) { s.loop = true; s.loopStart = A; s.loopEnd = A + D; s.start(t, A); } else { const end = t + D / s.playbackRate.value; s.start(t, A, D); g.gain.setValueAtTime(p.vol * vel, Math.max(t + 0.004, end - 0.006)); g.gain.linearRampToValueAtTime(0, end); }
      let done = false; s.onended = () => { done = true; }; off = (q) => { if (done) return; done = true; const w = Math.max(q, x.currentTime); try { g.gain.cancelScheduledValues(w); g.gain.setTargetAtTime(0, w, 0.012); s.stop(w + 0.09); } catch (z) { /* over */ } };
    } else try {
      engine.out = F.inp; if (p.t === 'drum') { engine.drumKit = p.kit; engine.playDrum(p.m, Math.min(1, vel * p.vol), t); } else { engine.instrument = p.inst; engine.bus = F.inp; const V = p.n.map((m) => engine.createVoice(Math.max(21, Math.min(108, m + semi)), Math.min(1, vel * p.vol * (p.n.length > 2 ? 0.75 : 0.95)), t)).filter(Boolean); V.forEach((v) => { v.channel = 'auto'; engine.allVoices.add(v); }); engine.limitPolyphony(); let done = false; off = (q) => { if (done) return; done = true; V.forEach((v) => engine.releaseVoice(v, q)); }; if (p.mode === 'shot') { off(t + 0.9); } }
    } finally { [engine.out, engine.drumKit, engine.instrument, engine.bus] = was; }
    if (p.cut) cutV.set(p.cut, off); return off;
  }
  // ---------- pads ----------
  const padAt = (d, i) => B[S.bank[d]][i];
  /** Scheiben, Tonleiter: the sound played last, or the first of the bank that suits */
  function source(d) { const ok = (p) => p && (S.mode[d] === 'slice' ? p.t === 'file' : p.t !== 'drum'); return ok(last[d]) ? last[d] : B[S.bank[d]].find(ok) || null; }
  /** what this pad plays in the chosen way of playing */
  function what(d, i) { const m = S.mode[d]; if (m === 'slice') { const l = source(d); return l ? [l, { sl: i }] : [null]; } if (m === 'scale') { const l = source(d); return l ? [l, { semi: semis(i) }] : [null]; } return [padAt(d, i), {}]; }
  async function down(d, i, vel, id) {
    if (edit) { sel = [d, i]; panel(); paint(); if (padAt(d, i)) { await wake(); voice(padAt(d, i), 0.8, engine.now); } return; }
    const [p, o] = what(d, i); if (!p) { if (S.mode[d] !== 'pads') toast(S.mode[d] === 'slice' ? '„Scheiben“ braucht eine Klangdatei: Lege mit „Belegen“ eine auf ein Pad dieser Bank.' : '„Tonleiter“ braucht ein Pad mit Tönen oder einer Klangdatei. Trommeln haben keine Tonhöhe: Nimm eine andere Bank, zum Beispiel C.', 3000); else toast('Dieses Pad ist leer. „Belegen“ gibt ihm einen Klang.', 2200); return; }
    const h = { d, i, p, o, off: null, roll: 0 }; held.set(id, h); await wake(); if (S.mode[d] === 'pads' || S.mode[d] === 'roll') last[d] = p;
    if (p.mode === 'loop' && p.t === 'file' && o.sl == null && S.mode[d] !== 'roll') { const k = `${S.bank[d]}:${i}`, L = loops.get(k); if (L) { L(engine.now); loops.delete(k); } else { const t = run ? nextBar() : engine.now; loops.set(k, voice(p, vel, t, o)); } light(d, i); paint(); return; }
    if (S.mode[d] === 'roll') { const step = (S.roll || 12) * tick(); let t = run ? run.t0 + Math.ceil((engine.now - run.t0) / step - 0.001) * step : engine.now; const go = () => { if (held.get(id) !== h) return; while (t < engine.now + 0.09) { const at = t; voice({ ...p, mode: 'shot' }, vel, Math.max(at, engine.now), o); later(at, () => light(d, i)); note(d, i, p, o, vel, at, step * 0.8, true); t += (S.roll || 12) * tick(); } h.roll = setTimeout(go, 25); }; go(); return; }
    if (held.get(id) !== h && p.mode !== 'shot') return; // let go while the sound was starting
    const t = engine.now; h.t = t; h.off = voice(p, vel, t, o); light(d, i, p.mode === 'gate'); h.rec = note(d, i, p, o, vel, t, 0.2);
  }
  function up(id) { const h = held.get(id); if (!h) return; held.delete(id); clearTimeout(h.roll); if (h.off && h.p.mode === 'gate') { h.off(engine.now); el(h.d, h.i).classList.remove('on'); } if (h.rec && h.t) h.rec.d = Math.max(3, Math.round((engine.now - h.t) / tick())); }
  const wake = async () => { if (engine.ctx && engine.ctx.state === 'running') return; await engine.init(); if (engine.wake) await engine.wake(); };
  function allOff() { const t = engine.ctx ? engine.now : 0; for (const id of [...held.keys()]) up(id); box.querySelectorAll('.pp-pad.on').forEach((x) => x.classList.remove('on')); loops.forEach((f) => f(t)); loops.clear(); cutV.forEach((f) => f(t)); if (engine.ctx) engine.stopAll('auto'); if (fx) { fx.fb.gain.setValueAtTime(0, t); fx.send.gain.setValueAtTime(0, t); setTimeout(() => { fx.fb.gain.value = 0.45; fxSet(); }, 700); } paint(); }
  // ---------- the loop recorder ----------
  const heard = () => engine.heardNow ?? engine.now, nextBar = () => { const L = 192 * tick(); return run.t0 + Math.ceil((engine.now - run.t0) / L - 0.02) * L; };
  const later = (at, f) => setTimeout(f, Math.max(0, (at - heard()) * 1000));
  function note(d, i, p, o, vel, t, dur, exact) { if (!run || !S.rec) return null; const x = snap(((exact ? t : t - (engine.now - heard())) - run.t0) / tick(), S.q ?? 12, len()), e = { t: Math.round(x), d: Math.max(3, Math.round(dur / tick())), v: Math.round(vel * 100) / 100, b: S.bank[d], i, k: o.semi, s: o.sl }; if (p !== padAt(d, i)) { const j = B[S.bank[d]].indexOf(p); if (j < 0) return null; e.i = j; } const q = seq(); if (q.length > 2000 || q.some((y) => y.t === e.t && y.b === e.b && y.i === e.i && y.k === e.k && y.s === e.s)) return null; e.n = run.k + 1; e.take = run.take; q.push(e); save(); sync(); return e; }
  async function start() { await wake(); if (run) return; const t0 = engine.now + 0.12; run = { t0, k: 0, at: t0, take: Date.now() }; run.id = setInterval(pump, 25); pump(); sync(); }
  function halt() { if (!run) return; clearInterval(run.id); run = null; allOff(); sync(); bar(0); }
  function pump() { // every 1/32 triplet (4 ticks) is looked at a little ahead
    if (!run) return; const L = len(); while (run.at < engine.now + 0.13) {
      const k = ((run.k % L) + L) % L, at = run.at; for (const e of seq()) if (e.t >= k && e.t < k + 4 && !(e.n && run.k < e.n + 24 && e.take === run.take)) { const p = B[e.b][e.i]; if (!p) continue; const t = at + (e.t - k) * tick(), off = voice(p.mode === 'loop' ? { ...p, mode: 'shot' } : p, e.v, t, { semi: e.k, sl: e.s }); if (p.mode === 'gate') off(t + e.d * tick()); later(t, () => [0, 1].forEach((d) => { if (S.bank[d] === e.b && S.mode[d] !== 'slice' && S.mode[d] !== 'scale') light(d, e.i); })); }
      if (k % 48 === 0) { if (S.click !== false) engine.click(at, k % 192 === 0, 0.7); later(at, () => run && bar(k)); } run.k += 4; run.at += 4 * tick();
    }
    if (run.k > L * 400) { const n = Math.floor(run.k / L) * L; run.k -= n; run.t0 += n * tick(); for (const e of seq()) delete e.n; }
  }
  const bar = (k) => { box.querySelectorAll('.pp-led i').forEach((x, j) => x.classList.toggle('on', !!run && j === Math.floor(k / 48))); };
  // ---------- the console ----------
  const seg = (a, l) => `<div class="pp-seg" data-g="${a}">${l.map(([v, n, t]) => `<button type="button" data-v="${v}"${t ? ` title="${t}"` : ''}>${n}</button>`).join('')}</div>`;
  const deck = (d) => `<div class="pp-deck" data-d="${d}"><div class="pp-banks" role="group" aria-label="Bank">${BANKS.split('').map((c, i) => `<button type="button" data-bank="${i}" aria-label="Bank ${c}">${c}</button>`).join('')}</div>
    <div class="pp-pads">${Array.from({ length: 16 }, (_, i) => `<button type="button" class="pp-pad" data-i="${i}" tabindex="-1"><b></b><small></small></button>`).join('')}</div>
    ${seg('mode', [['pads', 'Pads', 'Jedes Pad spielt seinen Klang'], ['roll', 'Wirbel', 'Halten: der Klang wiederholt sich im Takt'], ['slice', 'Scheiben', 'Die zuletzt gespielte Klangdatei in 16 Stücken'], ['scale', 'Tonleiter', 'Der zuletzt gespielte Klang in 16 Tonhöhen']])}</div>`;
  const fad = (a, n, min, max, st) => `<label class="pp-f"><span>${n}</span><input type="range" data-a="${a}" min="${min}" max="${max}" step="${st}" aria-label="${n}"></label>`;
  const B1 = (a, icon, name, title, c = '') => `<button type="button" class="pp-b ${c}" data-do="${a}" title="${title}" aria-label="${title}">${icon}${name ? ` <span>${name}</span>` : ''}</button>`;
  box.innerHTML = `<div class="pp"><div class="pp-top"><button type="button" class="pp-b go" data-do="play"></button>${B1('rec', '<i></i>', 'Aufnehmen', 'Aufnehmen: Was du spielst, kommt in die Schleife', 'rec')}${B1('undo', ico('undo'), '', 'Die letzte Aufnahme wieder wegnehmen')}
      ${B1('more', ico('sliders'), '', 'Tempo, Länge und Raster der Schleife', 'pp-mb')}<div class="pp-more"><label class="pp-n">Tempo <input type="number" data-a="bpm" min="40" max="240" inputmode="numeric"></label>${B1('tap', '', 'Tippen', 'Das Tempo im Takt antippen')}
      <label class="pp-n">Länge <select data-a="bars"><option value="1">1 Takt</option><option value="2">2 Takte</option><option value="4">4 Takte</option><option value="8">8 Takte</option></select></label><label class="pp-n">Raster <select data-a="q"><option value="0">frei</option><option value="24">Achtel</option><option value="12">Sechzehntel</option><option value="16">Triolen</option><option value="6">1/32</option></select></label>${B1('click', ico('metro'), 'Klick', 'Klick im Takt', 'pp-kl')}${B1('empty', ico('trash'), 'Leeren', 'Schleife leeren', 'pp-kl')}</div>
      <span class="pp-sp"></span>${B1('stop', ico('power'), 'Alles aus', 'Alle Klänge beenden')}${B1('edit', ico('pen'), 'Belegen', 'Pads belegen und umstellen')}${full ? B1('full', ico('expand'), '', 'Vollbild an oder aus') : ''}<span class="pp-led" aria-hidden="true"></span></div>
    <div class="pp-main">${deck(0)}<div class="pp-fx">${fad('filter', 'Filter', -1, 1, 0.01)}${fad('echo', 'Echo', 0, 1, 0.01)}${fad('hall', 'Hall', 0, 1, 0.01)}<div class="pp-rl"><span>Wirbel</span>${seg('roll', ROLLS)}</div></div>${deck(1)}</div><div class="pp-ed hidden"></div></div><input type="file" accept="audio/*,.mp3,.wav,.m4a,.ogg,.flac" multiple hidden>`;
  const pic = box.querySelector('input[type="file"]'), ed = box.querySelector('.pp-ed'), D = [...box.querySelectorAll('.pp-deck')], el = (d, i) => D[d].querySelectorAll('.pp-pad')[i];
  const light = (d, i, stay) => { const e = el(d, i); e.classList.add('on'); clearTimeout(e._t); if (!stay) e._t = setTimeout(() => e.classList.remove('on'), 120); };
  const keysOn = () => matchMedia('(any-pointer: fine)').matches, keyOf = (d, i) => { const c = Object.entries({ ...PAD_KEYS, ...(S.keys || {}) }).find(([, v]) => v && v[0] === d && v[1] === i); return c && keysOn() ? keyName(c[0]).replace(/^Semicolon$/i, ';') : ''; };
  function paint() {
    for (const d of [0, 1]) { const m = S.mode[d], l = source(d); D[d].querySelectorAll('[data-bank]').forEach((b, i) => b.classList.toggle('on', i === S.bank[d])); D[d].querySelectorAll('[data-g="mode"] button').forEach((b) => b.classList.toggle('on', b.dataset.v === m));
      for (let i = 0; i < 16; i++) { const e = el(d, i), p = padAt(d, i), src = m === 'slice' ? (l && l.t === 'file' ? l : null) : m === 'scale' ? (l && l.t !== 'drum' ? l : null) : p, k = semis(i), n = m === 'slice' ? (src ? String(i + 1) : '') : m === 'scale' ? (src ? (src.t === 'note' && src.n.length === 1 ? padName({ t: 'note', n: [src.n[0] + k] }, settings.naming) : (k > 0 ? '+' : '') + k) : '') : padName(p, settings.naming); e.style.setProperty('--c', src ? src.c : '#3a3d4c'); e.classList.toggle('free', !src); e.classList.toggle('sel', !!(edit && sel && sel[0] === d && sel[1] === i)); e.classList.toggle('run', m === 'pads' && loops.has(`${S.bank[d]}:${i}`)); e.firstChild.textContent = n; e.lastChild.textContent = keyOf(d, i); e.setAttribute('aria-label', `Pad ${i + 1}${n ? ': ' + n : ', leer'}`); } }
  }
  function sync() {
    const q = (a) => box.querySelector(`[data-a="${a}"]`), b = (a) => box.querySelector(`[data-do="${a}"]`); q('bpm').value = bpm(); q('bars').value = bars(); q('q').value = S.q ?? 12; q('filter').value = S.filter || 0; q('echo').value = S.echo || 0; q('hall').value = S.hall || 0; b('play').innerHTML = `${ico(run ? 'stop' : 'play')} <span>${run ? 'Stopp' : 'Schleife'}</span>`; b('play').title = run ? 'Schleife anhalten' : 'Schleife abspielen'; box.firstChild.classList.toggle('rolls', S.mode.includes('roll')); b('play').classList.toggle('on', !!run); b('rec').classList.toggle('on', !!S.rec); b('click').classList.toggle('on', S.click !== false); b('edit').classList.toggle('on', edit); b('undo').disabled = !seq().length && !gone; b('empty').disabled = !seq().length; const n = bars() * 4, led = box.querySelector('.pp-led'); if (led.children.length !== n) led.innerHTML = Array.from({ length: n }, (_, i) => `<i${i % 4 === 0 ? ' class="b"' : ''}></i>`).join(''); box.querySelectorAll('[data-g="roll"] button').forEach((x) => x.classList.toggle('on', +x.dataset.v === (S.roll || 12))); box.firstChild.classList.toggle('editing', edit); D.forEach((x, d) => x.classList.toggle('at', d === (sel ? sel[0] : 0)));
  }
  // ---------- giving a pad its sound ----------
  const opt = (l, v) => l.map(([a, n]) => `<option value="${esc(a)}"${String(a) === String(v) ? ' selected' : ''}>${esc(n)}</option>`).join('');
  const CH = [['0', 'Einzelner Ton'], ['0,4,7', 'Dur'], ['0,3,7', 'Moll'], ['0,4,7,10', 'Septakkord'], ['0,4,7,11', 'Major 7'], ['0,3,7,10', 'Moll 7'], ['0,3,6', 'vermindert'], ['0,4,8', 'übermäßig'], ['0,5,7', 'sus4'], ['0,2,7', 'sus2'], ['0,7', 'Quinte'], ['0,12', 'Oktave']];
  function panel() {
    ed.classList.toggle('hidden', !edit); if (!edit) return; if (!sel) { ed.innerHTML = '<p class="pp-tip">Tippe ein Pad an, um es zu belegen. Halte es und ziehe es auf ein anderes, um beide zu tauschen, auch über die Buchstaben oben in eine andere Bank.</p>'; return; }
    const [d, i] = sel, p = padAt(d, i), t = p ? p.t : '', n = p && p.t === 'note' ? p.n : [60], f = (a, l, x) => `<label class="pp-e"><span>${l}</span>${x}</label>`;
    ed.innerHTML = `<div class="pp-h"><b>Bank ${BANKS[S.bank[d]]}, Pad ${i + 1}</b><button type="button" class="btn sm ghost" data-e="copy"${p ? '' : ' disabled'}>${ico('copy')} Kopieren</button><button type="button" class="btn sm ghost" data-e="paste"${clip ? '' : ' disabled'}>${ico('paste')} Einfügen</button><button type="button" class="btn sm ghost" data-e="clear"${p ? '' : ' disabled'}>${ico('trash')} Leeren</button><button type="button" class="btn sm ghost${learn ? ' on' : ''}" data-e="learn">${ico('keyboard')} ${learn ? 'Jetzt Taste drücken …' : 'Taste zuweisen'}</button><button type="button" class="btn sm" data-e="done">Fertig</button></div>
      <div class="pp-src" role="group" aria-label="Was spielt dieses Pad?"><button type="button" data-src="drum" class="${t === 'drum' ? 'on' : ''}">${ico('drum')} Trommel</button><button type="button" data-src="note" class="${t === 'note' ? 'on' : ''}">${ico('music')} Ton oder Akkord</button><button type="button" data-src="file" class="${t === 'file' ? 'on' : ''}">${ico('wave')} Klangdatei …</button>${sounds ? `<button type="button" data-src="lib">${ico('folder')} Meine Tonspuren …</button>` : ''}</div>
      ${p ? `<div class="pp-g">${t === 'drum' ? f('m', 'Trommel', `<select data-p="m">${opt(DRUMS.map((x) => [x.m, x.name]), p.m)}</select>`) + f('kit', 'Klang', `<select data-p="kit">${opt([['drums', 'Schlagzeug'], ['drums-brush', 'Besen'], ['drums-808', 'Drumcomputer (808)'], ['synth', 'Einfach']], p.kit)}</select>`) : ''}
      ${t === 'note' ? f('root', 'Ton', `<select data-p="root">${opt(Array.from({ length: 61 }, (_, k) => [k + 28, padName({ t: 'note', n: [k + 28] }, settings.naming)]), n[0])}</select>`) + f('ch', 'Akkord', `<select data-p="ch">${opt(CH, n.map((x) => x - n[0]).join(','))}</select>`) + f('inst', 'Instrument', `<select data-p="inst">${opt(instruments.map((x) => [x.id, x.name]), p.inst)}</select>`) : ''}
      ${f('name', 'Name', `<input type="text" data-p="name" maxlength="24" value="${esc(p.name || '')}" placeholder="${esc(padName({ ...p, name: '' }, settings.naming))}">`)}
      ${t !== 'drum' ? f('mode', 'Abspielen', `<select data-p="mode">${opt([['shot', 'Einmal ganz'], ['gate', 'Solange gehalten'], ...(t === 'file' ? [['loop', 'Schleife: an und aus']] : [])], p.mode)}</select>`) + f('semi', 'Tonhöhe', `<input type="number" data-p="semi" min="-24" max="24" value="${p.semi || 0}">`) : ''}
      ${f('vol', 'Lautstärke', `<input type="range" data-p="vol" min="0" max="1.5" step="0.05" value="${p.vol}">`)}${f('cut', 'Gruppe', `<select data-p="cut" title="Pads derselben Gruppe beenden sich gegenseitig">${opt([[0, 'keine'], [1, '1'], [2, '2'], [3, '3'], [4, '4']], p.cut)}</select>`)}
      <div class="pp-e"><span>Farbe</span><div class="pp-c">${COLORS.map((c) => `<button type="button" data-c="${c}" style="--c:${c}" class="${c === p.c ? 'on' : ''}" aria-label="Farbe"></button>`).join('')}</div></div></div>${t === 'file' ? `<div class="pp-w"><canvas width="900" height="90"></canvas><i data-w="a" title="Anfang"></i><i data-w="b" title="Ende"></i></div>` : ''}` : ''}`;
    if (t === 'file') wave(p);
  }
  async function wave(p) {
    const w = ed.querySelector('.pp-w'), c = w.querySelector('canvas'), place = () => { w.querySelector('[data-w="a"]').style.left = (p.a || 0) * 100 + '%'; w.querySelector('[data-w="b"]').style.left = (p.b ?? 1) * 100 + '%'; }; place();
    for (const h of w.querySelectorAll('i')) h.onpointerdown = (e) => { e.preventDefault(); h.setPointerCapture(e.pointerId); const r = w.getBoundingClientRect(); h.onpointermove = (q) => { const x = Math.max(0, Math.min(1, (q.clientX - r.left) / r.width)); if (h.dataset.w === 'a') p.a = Math.min(x, (p.b ?? 1) - 0.005); else p.b = Math.max(x, (p.a || 0) + 0.005); place(); }; h.onpointerup = h.onpointercancel = () => { h.onpointermove = null; keep(); voice({ ...p, mode: 'shot' }, 0.8, engine.now); }; };
    try { const b = await buffer(p.s), x = c.getContext('2d'), a = b.getChannelData(0), n = c.width, k = Math.max(1, Math.floor(a.length / n)); let top = 0.01; const v = Array.from({ length: n }, (_, i) => { let m = 0; for (let j = i * k, e = Math.min(a.length, j + k); j < e; j += Math.max(1, k >> 6)) m = Math.max(m, Math.abs(a[j])); top = Math.max(top, m); return m; }); x.clearRect(0, 0, n, 90); x.fillStyle = p.c; v.forEach((m, i) => { const h = Math.max(1, (m / top) * 84); x.fillRect(i, 45 - h / 2, 1, h); }); } catch (e) { toast('Der Klang lässt sich nicht lesen.', 2500); }
  }
  const set = (d, i, p) => { B[S.bank[d]][i] = p; keep(); warm(); paint(); if (edit) panel(); };
  /** files onto pads: the first on this one, the others on the free ones after it */
  async function bring(files, d, i) {
    let n = 0; for (const f of files) { if (f.size > FILE_MAX) { toast(`„${f.name}“ ist zu groß für ein Pad (höchstens 40 MB).`, 3500); continue; } while (n && i < 16 && padAt(d, i)) i++; if (i > 15) { toast('In dieser Bank ist kein Pad mehr frei.', 2500); break; }
      try { const data = await f.arrayBuffer(); await wake(); const b = await engine.ctx.decodeAudioData(data.slice(0)), id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); await kv.put('pad:s:' + id, { name: f.name, data }); bufs.set(id, b); set(d, i, clean({ t: 'file', s: id, name: String(f.name || 'Klang').replace(/\.[a-z0-9]{2,5}$/i, ''), c: COLORS[(i + 1) % COLORS.length], mode: b.duration > 6 ? 'loop' : 'shot', a: 0, b: 1 })); n++; } catch (e) { toast(`„${f.name}“ lässt sich nicht als Klang öffnen.`, 3000); } }
    if (n) toast(n > 1 ? `${n} Klänge liegen auf den Pads.` : 'Der Klang liegt auf dem Pad.', 1800);
  }
  pic.onchange = async () => { const l = [...pic.files]; pic.value = ''; if (sel && l.length) await bring(l, ...sel); };
  // ---------- hands ----------
  const force = (e, g) => { if (e.pointerType === 'pen' && e.pressure > 0) return 0.35 + 0.65 * Math.min(1, e.pressure * 1.4); return 0.86; };
  box.addEventListener('pointerdown', (e) => { const g = e.target.closest('.pp-pad'); if (!g || e.button) return; e.preventDefault(); const d = +g.closest('.pp-deck').dataset.d, i = +g.dataset.i; if (!edit) down(d, i, force(e, g), 'p' + e.pointerId); grab(e, g, d, i); });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { up('p' + e.pointerId); if (mv && e.pointerId === mv.id) letGo(n === 'pointerup'); });
  // a pad is held and dragged onto another: both change places. While playing only a pad that sounds once, held alone and still
  let mv = null; const shake = (n) => { try { navigator.vibrate && navigator.vibrate(n); } catch (e) { /* not allowed */ } };
  function grab(e, g, d, i) {
    if (mv) { if (!mv.on) { clearTimeout(mv.t); if (edit) letGo(true); mv = null; } if (mv) return; } const p = padAt(d, i); if (!edit && (run || held.size > 1 || S.mode[d] !== 'pads' || !p || p.mode !== 'shot')) return;
    mv = { id: e.pointerId, g, d, i, bank: S.bank[d], x: e.clientX, y: e.clientY, on: false, was: edit }; mv.t = p ? setTimeout(lift, edit ? 260 : 750) : 0;
  }
  function lift() {
    if (!mv || mv.on || !padAt(mv.d, mv.i)) return; if (!mv.was && held.size > 1) { mv = null; return; } mv.on = true; clearTimeout(mv.t); up('p' + mv.id); shake(15); mv.g.classList.add('up'); box.firstChild.classList.add('moving');
    const r = mv.g.getBoundingClientRect(), z = (mv.ghost = mv.g.cloneNode(true)); z.className = 'pp-pad pp-ghost'; z.removeAttribute('data-i'); z.style.width = r.width + 'px'; z.style.height = r.height + 'px'; box.firstChild.append(z); follow(mv.x, mv.y);
  }
  function follow(x, y) {
    mv.x = x; mv.y = y; mv.ghost.style.transform = `translate(${x - mv.ghost.offsetWidth / 2}px, ${y - mv.ghost.offsetHeight / 2 - 14}px) scale(1.06)`; const t = document.elementFromPoint(x, y), g = t && t.closest('.pp-pad'), k = t && t.closest('[data-bank]');
    if (g !== mv.to) { if (mv.to) mv.to.classList.remove('to'); mv.to = g && box.contains(g) ? g : null; if (mv.to) mv.to.classList.add('to'); }
    if (k !== mv.k) { clearTimeout(mv.kt); mv.k = k; if (k) mv.kt = setTimeout(() => { S.bank[+k.closest('.pp-deck').dataset.d] = +k.dataset.bank; sel = null; save(); warm(); paint(); if (mv) mv.gone = true; shake(8); }, 450); }
  }
  addEventListener('pointermove', (e) => { if (!mv || e.pointerId !== mv.id) return; if (mv.on) follow(e.clientX, e.clientY); else if (Math.hypot(e.clientX - mv.x, e.clientY - mv.y) > 12) { if (edit) { mv.x = e.clientX; mv.y = e.clientY; lift(); } else { clearTimeout(mv.t); mv = null; } } });
  function letGo(ok) {
    const m = mv; if (!m) return; mv = null; clearTimeout(m.t); clearTimeout(m.kt); if (!m.on) { if (m.was && ok && edit) down(m.d, m.i, 0.8, 'e'); return; }
    m.ghost.remove(); m.g.classList.remove('up'); box.firstChild.classList.remove('moving'); if (m.to) m.to.classList.remove('to'); if (!ok) return;
    if (!m.to || (m.to === m.g && !m.gone)) { if (!m.was && m.to) { edit = true; sel = [m.d, m.i]; sync(); panel(); paint(); } return; }
    const a = [m.bank, m.i], b = [S.bank[+m.to.closest('.pp-deck').dataset.d], +m.to.dataset.i]; if (a[0] === b[0] && a[1] === b[1]) return; swap(a, b); if (m.was) sel = [+m.to.closest('.pp-deck').dataset.d, b[1]]; keep(); save(); paint(); if (edit) panel(); shake(8);
  }
  /** two pads change places, and with them what the loop has recorded */
  function swap([ab, ai], [bb, bi]) {
    [B[ab][ai], B[bb][bi]] = [B[bb][bi], B[ab][ai]]; for (const k of [`${ab}:${ai}`, `${bb}:${bi}`]) { const f = loops.get(k); if (f) { f(engine.now); loops.delete(k); } }
    for (const e of [...seq(), ...(gone || [])]) if (e.b === ab && e.i === ai) { e.b = bb; e.i = bi; } else if (e.b === bb && e.i === bi) { e.b = ab; e.i = ai; }
  }
  for (const n of ['touchstart', 'touchmove']) box.addEventListener(n, (e) => { if (e.cancelable && e.target.closest('.pp-pad')) e.preventDefault(); }, { passive: false });
  box.addEventListener('contextmenu', (e) => { const g = e.target.closest('.pp-pad'); if (!g) return; e.preventDefault(); e.stopPropagation(); if (e.pointerType === 'touch' || mv && mv.on) return; for (const id of [...held.keys()]) up(id); clearTimeout(mv && mv.t); mv = null; edit = true; sel = [+g.closest('.pp-deck').dataset.d, +g.dataset.i]; sync(); panel(); paint(); });
  box.addEventListener('dragover', (e) => { if (e.target.closest('.pp-pad') && [...(e.dataTransfer.types || [])].includes('Files')) { e.preventDefault(); e.stopPropagation(); } });
  box.addEventListener('drop', (e) => { const g = e.target.closest('.pp-pad'); if (!g || !e.dataTransfer.files.length) return; e.preventDefault(); e.stopPropagation(); bring([...e.dataTransfer.files], +g.closest('.pp-deck').dataset.d, +g.dataset.i); });
  let taps = [], big = false; const size = () => { const b = box.querySelector('[data-do="full"]'); if (b) b.classList.toggle('on', big); };
  box.addEventListener('pointerdown', (e) => { if (!e.target.closest('.pp-more, .pp-mb')) box.firstChild.classList.remove('open'); });
  box.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b || b.classList.contains('pp-pad')) return; const dk = b.closest('.pp-deck'), d = dk ? +dk.dataset.d : 0;
    if (b.dataset.bank != null) { S.bank[d] = +b.dataset.bank; if (edit) sel = null; save(); warm(); paint(); if (edit) panel(); }
    else if (b.closest('[data-g="mode"]')) { S.mode[d] = b.dataset.v; save(); paint(); sync(); } else if (b.closest('[data-g="roll"]')) { S.roll = +b.dataset.v; save(); sync(); }
    else if (b.dataset.src) { const [dd, i] = sel, p = padAt(dd, i); if (b.dataset.src === 'file') { pic.click(); return; } if (b.dataset.src === 'lib') { const f = await sounds(); if (f) bring([f], dd, i); return; } if (p && p.t === b.dataset.src) return; const q = b.dataset.src === 'drum' ? drum('drums')(36) : tones('epiano', 2)(60); set(dd, i, q); voice(q, 0.8, engine.now); }
    else if (b.dataset.c) { const p = padAt(...sel); p.c = b.dataset.c; keep(); paint(); panel(); }
    else if (b.dataset.e) { const [dd, i] = sel || [0, 0], a = b.dataset.e; if (a === 'done') { edit = learn = false; sel = null; sync(); panel(); paint(); } if (a === 'copy') { clip = JSON.parse(JSON.stringify(padAt(dd, i))); panel(); toast('Kopiert. Jetzt ein anderes Pad antippen und „Einfügen“ wählen.', 2500); } if (a === 'paste' && clip) set(dd, i, JSON.parse(JSON.stringify(clip))); if (a === 'clear') set(dd, i, null); if (a === 'learn') { learn = !learn; panel(); } }
    else if (b.dataset.do) {
      const a = b.dataset.do; if (a === 'play') { if (run) halt(); else start(); } if (a === 'rec') { S.rec = !S.rec; if (S.rec && !run) await start(); if (run) run.take = Date.now(); save(); sync(); } if (a === 'undo' && !seq().length && gone) { S.seq = gone; gone = null; save(); sync(); } else if (a === 'undo') { const q = seq(), t = Math.max(...q.map((x) => x.take || 0)); S.seq = q.filter((x) => (x.take || 0) !== t); save(); sync(); } if (a === 'empty') { const was = seq(); S.seq = []; save(); sync(); gone = was; sync(); toast('Die Schleife ist leer. Der Pfeil holt sie zurück.', 3000); }
      if (a === 'tap') { const n = performance.now(); taps = taps.filter((x) => n - x < 2500); taps.push(n); if (taps.length > 2) { S.bpm = Math.max(40, Math.min(240, Math.round(60000 * (taps.length - 1) / (n - taps[0])))); save(); sync(); fxSet(); } } if (a === 'click') { S.click = S.click === false; save(); sync(); } if (a === 'stop') { allOff(); } if (a === 'more') { box.firstChild.classList.toggle('open'); } if (a === 'full') { big = !big; full(big); size(); } if (a === 'edit') { edit = !edit; learn = false; sel = null; sync(); panel(); paint(); }
    }
  });
  box.addEventListener('input', (e) => { const a = e.target.dataset.a, p = e.target.dataset.p; if (a === 'filter' || a === 'echo' || a === 'hall') { S[a] = Math.abs(+e.target.value) < 0.04 ? 0 : +e.target.value; fxSet(); save(); } if (p === 'vol' && sel) { padAt(...sel).vol = +e.target.value; keep(); } });
  box.addEventListener('dblclick', (e) => { const a = e.target.dataset && e.target.dataset.a; if (a === 'filter' || a === 'echo' || a === 'hall') { S[a] = 0; fxSet(); save(); sync(); } });
  box.addEventListener('change', (e) => {
    const a = e.target.dataset.a, k = e.target.dataset.p, v = e.target.value;
    if (a === 'bpm' || a === 'bars' || a === 'q') { if (a === 'bpm') { if (run) { const pos = (engine.now - run.t0) / tick(); S.bpm = Math.max(40, Math.min(240, Math.round(+v) || 100)); run.t0 = engine.now - pos * tick(); run.at = run.t0 + run.k * tick(); } else S.bpm = Math.max(40, Math.min(240, Math.round(+v) || 100)); fxSet(); } else S[a] = +v; if (a === 'bars') { const L = len(); S.seq = seq().filter((x) => x.t < L); } save(); sync(); return; }
    if (k && sel) { const p = padAt(...sel); if (!p) return; if (k === 'root' || k === 'ch') { const r = k === 'root' ? +v : p.n[0], c = k === 'ch' ? v.split(',').map(Number) : p.n.map((x) => x - p.n[0]); p.n = c.map((x) => r + x); } else if (k === 'm' || k === 'cut' || k === 'semi') p[k] = +v; else if (k === 'name') { if (v.trim()) p.name = v.trim(); else delete p.name; } else if (k !== 'vol') p[k] = v; B[S.bank[sel[0]]][sel[1]] = clean(p); keep(); warm(); paint(); panel(); if (k !== 'name') wake().then(() => voice(padAt(...sel), 0.8, engine.now)); }
  });
  paint(); sync();
  const api = {
    show: async () => { await load(); paint(); sync(); if (engine.ctx) warm(); else addEventListener('pointerdown', () => engine.init().then(warm), { once: true }); }, /** the browser has left fullscreen by itself */
    small: () => { if (big) { big = false; full(false); size(); } }, halt: () => { api.small(); if (mv && mv.on) letGo(false); halt(); allOff(); edit = learn = false; sel = null; sync(); panel(); paint(); },
    /** a MIDI note: true when a pad has used it */
    midi(m, vel, on) { if (on && learn && sel) { S.midi = { ...(S.midi || {}), [m]: [...sel] }; learn = false; save(); panel(); toast('Diese MIDI-Taste spielt jetzt das Pad.', 2000); return true; } const q = midiPad(m, S.midi); if (!q) return true; if (on) down(q[0], q[1], Math.max(0.2, vel), 'm' + m); else up('m' + m); return true; },
    key(e, on = true) {
      if (e.ctrlKey || e.metaKey || e.altKey) return false; if (/^(INPUT|SELECT|TEXTAREA)$/.test((e.target || {}).tagName || '') && e.target.type !== 'range') return false;
      if (on && learn && sel && !e.repeat && !/^(Tab|Escape|Shift|Enter)/.test(e.code)) { S.keys = Object.fromEntries(Object.entries({ ...PAD_KEYS, ...(S.keys || {}) }).filter(([, v]) => v && !(v[0] === sel[0] && v[1] === sel[1]))); S.keys = { ...Object.fromEntries(Object.keys(PAD_KEYS).map((k) => [k, null])), ...S.keys, [e.code]: [...sel] }; learn = false; save(); panel(); paint(); toast(`„${keyName(e.code)}“ spielt jetzt dieses Pad.`, 2000); return true; }
      if (e.code === 'Space') { if (on && !e.repeat) { if (run) halt(); else start(); } return true; } if (e.code === 'Escape' && on && big && !edit) { big = false; full(false); size(); return true; } if (e.code === 'Escape' && on && edit) { edit = learn = false; sel = null; sync(); panel(); paint(); return true; }
      const q = { ...PAD_KEYS, ...(S.keys || {}) }[e.code]; if (!q) return false; if (on) { if (!e.repeat) down(q[0], q[1], e.shiftKey ? 1 : 0.85, 'k' + e.code); } else up('k' + e.code); return true;
    },
  };
  return api;
}
