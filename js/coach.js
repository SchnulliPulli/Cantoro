// The singing coach: Toro leads through short exercises, listens with the microphone and says what is good and what comes next.
import { toro } from './toro.js';
import { rest, seen, praise } from './haltung.js';
import { tone, breath, marks, stars, quick, advice } from './stimmanalyse.js';

const VOICES = { S: ['Sopran', 62, 74], M: ['Mezzosopran', 59, 71], A: ['Alt', 56, 68], T: ['Tenor', 50, 62], R: ['Bariton', 47, 59], B: ['Bass', 43, 55] };
const SKILL = { hit: ['Töne treffen', 'target'], calm: ['Ruhiger Ton', 'wave'], even: ['Gleich laut', 'volume'], air: ['Langer Atem', 'spark'] };
const COL = { ok: '#34c98a', high: '#ff9f43', low: '#4aa8ff' }, FIVE = [0, 2, 4, 5, 7, 5, 4, 2, 0];
const EX = {
  body: ['Haltung', 'Gut stehen, Kiefer und Schultern lösen', 'fork', 1], air: ['Atem', 'Tief ein, lange auf „s“ aus', 'spark', 2], scale: ['Einsingen', 'Fünf Töne hinauf und hinunter', 'chart', 2],
  hold: ['Ton halten', 'Ein Ton, ruhig wie eine Linie', 'wave', 2], hit: ['Töne treffen', 'Hören und nachsingen', 'target', 1], vowel: ['Vokale', 'a e i o u auf einem Ton', 'mic', 1],
};
const BODY = [['show', 'Stell dich hin, die Füße etwa hüftbreit. Die Knie bleiben locker.'], ['happy', 'Zieh die Schultern hoch zu den Ohren und lass sie fallen. Noch einmal.'], ['idle', 'Leg eine Hand auf den Bauch. Beim Einatmen geht sie nach vorn, die Schultern bleiben unten.'], ['sing', 'Gähne einmal groß. Spürst du den weiten Raum im Hals? So singt es sich leicht.']];
const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, now = () => performance.now() / 1000;
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;

export function setupCoach({ root, engine, pitch, setMic, settings, save, ico, toast, go, range, quiet }) {
  const C = () => settings.coach || (settings.coach = { voice: '', talk: false, days: {} }); let L = null; // L: the running lesson
  // ---------- what is known about the singer ----------
  const days = () => Object.keys(C().days).sort(), last = (k, n = 5) => days().map((d) => C().days[d][k]).filter((x) => x != null).slice(-n);
  const skill = (k) => { const l = last(k); return l.length ? Math.round(mean(l)) : null; }, weak = () => { const K = Object.keys(SKILL).filter((k) => skill(k) != null).sort((a, b) => skill(a) - skill(b)); return K[0] || null; };
  function streak() { let n = 0; const d = new Date(); if (!C().days[day(d)]) d.setDate(d.getDate() - 1); while (C().days[day(d)]) { n++; d.setDate(d.getDate() - 1); } return n; }
  /** the comfortable octave: chosen, otherwise measured in the voice tools */
  function octave() { const v = VOICES[C().voice]; if (v) return [v[1], v[2]]; const r = range(); return r.lo != null && r.hi - r.lo >= 10 ? [r.lo + 3, r.lo + 15] : [55, 67]; }
  const plan = () => { const w = weak(), two = w === 'hit' ? ['hit', 'hold'] : w === 'even' ? ['vowel', 'hold'] : ['hold', 'hit']; return ['body', 'air', 'scale', ...two, ...(w === 'even' ? [] : ['vowel'])]; };
  function hello() {
    const n = streak(), d = days(), w = weak(), t = C().days[day()]; if (!d.length) return ['show', 'Ich bin Toro, dein Gesangscoach. Wir üben ein paar Minuten zusammen: Ich spiele vor, du singst nach, und ich sage dir, was schon klingt.'];
    if (t && t.n > 1) return ['cheer', 'Heute hast du schon geübt. Gut so! Such dir noch eine Übung aus oder sing ein Stück.'];
    const W = { hit: 'Heute hören wir genau hin und treffen die Töne.', calm: 'Heute lassen wir den Ton ganz ruhig liegen.', even: 'Heute achten wir auf gleiche Lautstärke.', air: 'Heute bekommt dein Atem etwas mehr Zeit.' };
    return ['happy', `${n > 1 ? `${n} Tage in Folge, stark! ` : 'Schön, dass du da bist. '}${W[w] || 'Wir fangen locker an.'}`];
  }

  // ---------- the start page ----------
  function home() {
    const [m, t] = hello(), P = plan(), min = Math.round(P.reduce((a, k) => a + EX[k][3], 0) * 0.8), sk = Object.entries(SKILL).map(([k, [n]]) => [k, n, skill(k)]);
    root.innerHTML = `<div class="co-hi"><div class="co-fig">${toro(m, { label: 'Toro' })}</div><div class="co-say"><b>Toro</b><p>${t}</p><div class="row-inline"><button class="btn primary" data-co="day">${ico('play')} Heute üben · etwa ${min} Min.</button></div></div></div>
      <div class="co-ex">${Object.entries(EX).map(([k, [n, d, i]]) => `<button data-co="${k}">${ico(i)}<b>${n}</b><small>${d}</small></button>`).join('')}</div>
      ${sk.some((x) => x[2] != null) ? `<div class="co-sk">${sk.map(([, n, v]) => `<div><span>${n}</span><i><b style="width:${v || 0}%"></b></i><em>${v == null ? '–' : v}</em></div>`).join('')}</div>` : ''}
      <label class="co-camsw"><input type="checkbox" data-co-c${C().cam ? ' checked' : ''}${navigator.mediaDevices ? '' : ' disabled'}><span><b>Mit Kamera</b><small>Toro achtet auch auf Mund, Kopf und Schultern. Das Bild bleibt auf deinem Gerät und wird nicht gespeichert. Lädt einmal etwa 12 MB.</small></span></label>
      <div class="co-set"><label>Meine Stimme <select data-co-v><option value="">${range().lo != null ? 'gemessener Umfang' : 'weiß ich nicht'}</option>${Object.entries(VOICES).map(([k, [n]]) => `<option value="${k}"${C().voice === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label>${speech() ? `<label class="sw"><input type="checkbox" data-co-t${C().talk ? ' checked' : ''}><span>Toro spricht</span></label>` : ''}</div>`;
  }
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-co]'); if (b) lesson(b.dataset.co === 'day' ? plan() : [b.dataset.co]); });
  root.addEventListener('change', (e) => { if (e.target.matches('[data-co-v]')) C().voice = e.target.value; else if (e.target.matches('[data-co-c]')) C().cam = e.target.checked; else if (e.target.matches('[data-co-t]')) { C().talk = e.target.checked; if (C().talk) speak('Gut, dann sage ich dir alles laut.'); else hushSpeech(); } save(); });

  // ---------- speaking: only with a voice that works on the device itself ----------
  const speech = () => { try { return speechSynthesis.getVoices().find((v) => /^de/i.test(v.lang) && v.localService) || null; } catch (e) { return null; } }, hushSpeech = () => { try { speechSynthesis.cancel(); } catch (e) { /* none */ } };
  const speak = (t) => new Promise((ok) => { const v = C().talk && speech(); if (!v) { ok(); return; } hushSpeech(); const u = new SpeechSynthesisUtterance(t); u.voice = v; u.lang = v.lang; u.onend = u.onerror = () => ok(); setTimeout(ok, 1500 + t.length * 90); speechSynthesis.speak(u); });
  try { speechSynthesis.addEventListener('voiceschanged', () => { if (!L && root.offsetWidth) home(); }, { once: true }); } catch (e) { /* no speech here */ }

  // ---------- a lesson ----------
  const STOP = new Error('stop');
  function open(ids) {
    const d = document.createElement('div'); d.id = 'coRun'; d.className = 'co-run'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Üben mit Toro');
    d.innerHTML = `<div class="co-top"><b></b><span class="co-dots">${ids.length > 1 ? ids.map(() => '<i></i>').join('') : ''}</span><button class="icon-btn" data-x title="Beenden (Esc)" aria-label="Beenden">${ico('x')}</button></div><div class="co-stage"><canvas></canvas><div class="co-big"></div><div class="co-cam hidden"></div></div><div class="co-foot"><div class="co-fig"></div><div class="co-say"><p aria-live="polite"></p><div class="row-inline co-btn"></div></div></div>`;
    document.body.appendChild(d); L = { d, cv: d.querySelector('canvas'), big: d.querySelector('.co-big'), txt: d.querySelector('.co-say p'), btn: d.querySelector('.co-btn'), F: [], N: [], see: [], mode: '', off: [], on: true, sum: {} };
    d.querySelector('[data-x]').onclick = close; d.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') close(); }); d.querySelector('[data-x]').focus({ preventScroll: true });
    L.un = pitch.on((ev) => { if (ev.type === 'pitch' && L) L.F.push({ t: ev.t / 1000 - 0.04, m: ev.freq ? ev.midiFloat : null, v: ev.rms, c: ev.clarity }); }); requestAnimationFrame(paint);
  }
  function close() {
    if (!L) return; const l = L; L = null; l.on = false; l.un(); for (const f of l.off) f(); l.d.remove(); hushSpeech(); if (l.gate != null) pitch.gate = l.gate; if (l.cam) l.cam.stop(); if (l.mine) setMic(false); keep(l.sum); home(); const b = root.querySelector('[data-co=day]'); if (b && root.offsetWidth) b.focus({ preventScroll: true });
  }
  function keep(S) { const K = Object.keys(S).filter((k) => S[k].length); if (!K.length) return; const D = C().days, t = D[day()] || (D[day()] = { n: 0 }); for (const k of K) { const v = Math.round(mean(S[k])); t[k] = t[k] == null ? v : Math.round((t[k] + v) / 2); } t.n += K.length; for (const d of days().slice(0, -120)) delete D[d]; save(); }
  const wait = (s) => { const l = L; return new Promise((ok, no) => { const t = setTimeout(() => (l && l.on ? ok() : no(STOP)), s * 1000); l.off.push(() => { clearTimeout(t); no(STOP); }); }); };
  const ask = (B) => { const l = L; l.btn.innerHTML = B.map(([k, t, main]) => `<button class="btn${main ? ' primary' : ''}" data-k="${k}">${t}</button>`).join(''); const f = l.btn.querySelector('.primary'); if (f) f.focus({ preventScroll: true }); return new Promise((ok, no) => { l.btn.onclick = (e) => { const b = e.target.closest('[data-k]'); if (b) { l.btn.innerHTML = ''; ok(b.dataset.k); } }; l.off.push(() => no(STOP)); }); };
  async function say(mood, text, loud = true) { const l = L; l.d.querySelector('.co-foot .co-fig').innerHTML = toro(mood); l.txt.textContent = text; if (loud) await Promise.race([speak(text), new Promise((_, no) => l.off.push(() => no(STOP)))]); if (!l.on) throw STOP; }
  function play(m, s, v = 0.75) { engine.noteOn(m, v, 'auto'); const end = () => engine.noteOff(m, 'auto'); const t = setTimeout(end, s * 1000); L.off.push(() => { clearTimeout(t); end(); }); }

  async function mic() {
    if (pitch.running) return true; await setMic(true); if (!L) throw STOP; if (pitch.running) { L.mine = true; return true; }
    await say('sorry', 'Ich brauche das Mikrofon, um dich zu hören. Erlaube es oben in der Adressleiste und versuche es noch einmal.'); await ask([['ok', 'Verstanden', 1]]); return false;
  }
  /** switches the camera on and remembers the relaxed look; without a camera the lesson goes on */
  async function camera() {
    const l = L; await say('think', 'Ich mache die Kamera bereit. Beim ersten Mal dauert das etwas.', false);
    try { const { openCam } = await import('./coachcam.js'), c = await openCam(l.d.querySelector('.co-cam')); if (!l.on) { c.stop(); throw STOP; } l.cam = c; } catch (e) { if (e === STOP || !l.on) throw STOP; console.warn(e); await say('sorry', /NotAllowed|Permission/.test(e.name + e.message) ? 'Die Kamera ist nicht erlaubt. Wir üben ohne sie weiter.' : navigator.onLine ? 'Die Kamera geht gerade nicht. Wir üben ohne sie weiter.' : 'Für die Kamera brauche ich beim ersten Mal Internet. Wir üben ohne sie weiter.'); await wait(2.2); return; }
    l.d.classList.add('cam'); await say('idle', 'Schau geradeaus, Mund locker zu, Schultern hängen lassen.'); for (let i = 0; i < 8 && !l.cam.neutral; i++) { l.cam.F = []; await wait(1.5); l.cam.neutral = rest(l.cam.F); if (!l.cam.neutral && i === 1) await say('think', 'Ich sehe dich noch nicht gut. Stell das Gerät auf Augenhöhe, etwa eine Armlänge entfernt.'); } if (l.cam.neutral) { await say('happy', 'Gut, ich sehe dich.'); await wait(0.8); }
  }
  const eyes = (a, b = 1e9) => (L.cam ? L.cam.F.filter((f) => f.t >= a && f.t <= b) : []);
  /** plays a phrase, then listens to it being sung. N: [[steps above root, seconds, syllable]] */
  async function phrase(rootM, N, { hear = true, say: word = 'Jetzt du.', gap = 0 } = {}) {
    let t = 0; L.N = N.map(([st, d, s]) => { const q = { m: rootM + st, a: t, b: t + d, s }; t += d + gap; return q; }); L.T = t; L.big.textContent = ''; L.F = [];
    if (hear) { L.mode = 'hear'; await say('sing', 'Hör zu.', false); L.t0 = now(); for (const n of L.N) { play(n.m, n.b - n.a - 0.04); await wait(n.b - n.a + gap); } }
    L.mode = 'ready'; await say('show', word, false); await wait(1.1); L.mode = 'sing'; await say('listen', L.N.length > 1 ? 'Ich höre zu.' : 'Halte den Ton.', false); L.t0 = now(); L.F = []; await wait(L.T + 0.15);
    const F = L.F.map((f) => ({ ...f, t: f.t - L.t0 })); L.mode = 'done'; L.done = F; if (L.cam) L.see.push([eyes(L.t0, L.t0 + L.T).map((f) => ({ ...f, t: f.t - L.t0 })), L.N]); return L.N.map((n) => (n.r = tone(F.filter((f) => f.t >= n.a - 0.05 && f.t < n.b + (L.N.length > 1 ? 0 : 0.1)), n.m, { tol: L.N.length > 5 ? 45 : 35 })));
  }
  const word = async (R) => { const bad = R.filter((r) => !r.heard).length, w = R.length === 1 ? quick(R[0]) : bad > R.length / 2 ? ['none', 'Ich habe dich kaum gehört. Sing ruhig lauter.'] : marks.hit(R) > 75 ? ['ok', 'Sauber.'] : quick({ heard: true, off: mean(R.filter((r) => r.heard).map((r) => Math.max(-129, Math.min(129, r.off)))), wobble: 0 }); await say(w[0] === 'ok' ? 'happy' : w[0] === 'none' ? 'sorry' : 'think', w[1]); await wait(C().talk ? 0.3 : 1.3); };

  const RUN = {
    async body() { L.mode = 'text'; L.d.classList.add(L.cam ? 'big' : 'solo'); for (const [m, t] of BODY) { L.big.innerHTML = L.cam ? '' : toro(m); await say(m, t); const k = await Promise.race([ask([['ok', 'Weiter', 1]]), wait(C().talk ? 4 : 11)]); if (k) hushSpeech(); } L.d.classList.remove('solo', 'big'); return null; },
    async air() {
      const R = []; for (let i = 0; i < 3; i++) {
        L.mode = 'air'; L.air = 'in'; L.t0 = now(); L.F = []; await say('show', i ? 'Noch einmal: tief einatmen.' : 'Atme vier Schläge tief in den Bauch ein.', false); await wait(4); if (L.cam) L.see.push([eyes(L.t0 + 1), []]); const q = L.F.map((f) => f.v).sort((a, b) => a - b), floor = q[Math.floor(q.length * 0.3)] || 0;
        L.air = 'out'; L.t0 = now(); L.F = []; await say('listen', 'Und jetzt lange auf „s“ ausatmen.', false); let len = 0; const gate = Math.max(0.0025, floor * 2.2);
        while (now() - L.t0 < 24) { await wait(0.15); const V = L.F.filter((f) => f.v > gate), z = V.length ? V[V.length - 1].t : L.t0 + 1.8; if (now() - z > 0.9) break; len = z - L.t0; L.len = Math.max(0, len); }
        const b = breath(L.F.map((f) => ({ ...f, t: f.t - L.t0 })), floor); R.push(b); L.air = ''; await say(b.heard ? 'happy' : 'sorry', b.heard ? `${b.len.toFixed(1).replace('.', ',')} Sekunden.` : 'Das „s“ habe ich nicht gehört. Geh etwas näher ans Gerät.'); await wait(1.4);
      } return ['air', R];
    },
    async scale() { const [lo, hi] = octave(), R = []; let k = Math.round((lo + hi) / 2) - 5; for (const [i, sy] of [[0, 'mm'], [1, 'na'], [2, 'na']].entries()) { await say('show', i ? 'Einen Ton höher.' : 'Zum Lockern erst summen, dann auf „na“.'); const r = await phrase(k + i * 2, FIVE.map((s, j) => [s, j === 8 ? 1.1 : 0.58, sy[1]])); R.push(...r); await word(r); } return ['scale', R]; },
    async hold() { const [lo, hi] = octave(), c = Math.round((lo + hi) / 2), R = []; await say('idle', 'Ich spiele einen Ton. Halte ihn vier Sekunden, so ruhig du kannst.'); for (const s of [0, -3, 2, 4]) { const r = await phrase(c + s, [[0, 4, 'a']], { say: "Einatmen …" }); R.push(...r); await word(r); } return ['hold', R]; },
    async hit() { const [lo, hi] = octave(), c = Math.round((lo + hi) / 2) - 3, S = [0, ...[2, 4, 5, 7, -1, -5, 9].sort(() => Math.random() - 0.5).slice(0, 5)], R = []; await say('idle', 'Ich spiele einen Ton, du singst ihn nach. Sechs Stück.'); for (const s of S) { const r = await phrase(c + s, [[0, 1.7, 'na']]); R.push(...r); await word(r); } return ['hit', R]; },
    async vowel() { const [lo, hi] = octave(), c = Math.round((lo + hi) / 2) - 1, R = []; await say('idle', 'Fünf Vokale auf einem Ton, ohne Pause dazwischen. Der Ton bleibt gleich.'); for (const s of [0, 2]) { const r = await phrase(c + s, ['a', 'e', 'i', 'o', 'u'].map((v) => [0, 1.4, v])); R.push(...r); await word(r); } return ['vowel', R]; },
  };
  const MARK = { scale: ['hit'], hold: ['calm', 'hit', 'even'], hit: ['hit'], vowel: ['even', 'hit'], air: ['air'] };
  async function result(kind, R, more) {
    const M = MARK[kind].map((k) => [k, Math.round(marks[k](R))]), H = R.filter((r) => r.heard), n = Math.max(H.length ? 1 : 0, stars(mean(M.map((x) => x[1])))), a = advice(kind, R); if (H.length) for (const [k, v] of M) (L.sum[k] || (L.sum[k] = [])).push(v);
    const vib = H.map((r) => r.vib).filter(Boolean), off = H.length && kind !== 'air' ? Math.round(mean(H.map((r) => Math.min(130, Math.abs(r.off))))) : null; L.mode = 'text';
    L.big.innerHTML = `<div class="co-res"><div class="co-stars" aria-label="${n} von 3 Sternen">${[0, 1, 2].map((i) => `<i class="${i < n ? 'on' : ''}">★</i>`).join('')}</div><div class="co-num">${M.map(([k, v]) => `<div><b>${v}</b><span>${SKILL[k][0]}</span></div>`).join('')}${off != null ? `<div><b>±${off}</b><span>Cent daneben</span></div>` : ''}${vib.length ? `<div><b>${mean(vib.map((x) => x.rate)).toFixed(1).replace('.', ',')}</b><span>Vibrato je Sekunde</span></div>` : ''}${kind === 'air' && H.length ? `<div><b>${Math.max(...H.map((r) => r.len)).toFixed(0)} s</b><span>längster Atem</span></div>` : ''}</div></div>`;
    const S = (L.see || []).flatMap(([f, n]) => seen(kind, f, L.cam && L.cam.neutral, n)).sort((x, y) => y[0] - x[0]), see = S.length ? ` ${S[0][1]}` : L.cam ? ` ${praise(L.see.flatMap((x) => x[0]), L.cam.neutral)}` : ''; L.d.classList.add('end');
    await say(n > 2 ? 'cheer' : n ? 'happy' : 'sorry', `${a.good} ${S.length && S[0][0] > 1.3 && n > 1 ? '' : a.tip}${see}`.replace(/  +/g, ' ').trim()); return ask([['again', `${ico('repeat')} Noch einmal`], ['ok', more ? 'Weiter' : 'Fertig', 1]]);
  }
  async function lesson(ids) {
    if (L) return; quiet(); open(ids); const l = L;
    try {
      await engine.init(); if (L !== l) return; if (ids.some((k) => k !== 'body') && !(await mic())) { close(); return; } l.gate = pitch.gate; pitch.gate = 0.004; if (C().cam) await camera();
      for (let i = 0; i < ids.length; i++) {
        const k = ids[i]; l.d.querySelector('.co-top b').textContent = EX[k][0]; l.d.querySelectorAll('.co-dots i').forEach((x, j) => { x.className = j < i ? 'done' : j === i ? 'on' : ''; }); l.btn.innerHTML = ''; l.big.innerHTML = ''; l.see = []; l.d.classList.remove('end');
        const r = await RUN[k](); if (r && (await result(r[0], r[1], i < ids.length - 1)) === 'again') i--;
      }
      l.d.classList.add('end'); if (ids.length > 1) { const S = Object.entries(l.sum).map(([k, a]) => [k, Math.round(mean(a)), skill(k)]), up = S.find((x) => x[2] != null && x[1] > x[2] + 3); l.big.innerHTML = `<div class="co-end">${toro('cheer')}</div>`; l.d.querySelector('.co-top b').textContent = 'Geschafft'; await say('cheer', `Das war deine Übung für heute.${up ? ` „${SKILL[up[0]][0]}“ war besser als zuletzt.` : ''} Deine Stimme ist jetzt warm.`); const k = await ask([['song', 'Jetzt ein Stück singen'], ['ok', 'Fertig', 1]]); close(); if (k === 'song') go('score'); return; }
      close();
    } catch (e) { if (e !== STOP) { console.error(e); toast('Die Übung ist abgebrochen: ' + e.message, 4000); if (L === l) close(); } }
  }

  // ---------- the picture: the notes as bars, the voice as a line; or the breath as a circle ----------
  function paint() {
    if (!L) return; requestAnimationFrame(paint); const cv = L.cv, w = cv.clientWidth, h = cv.clientHeight, D = Math.min(2, devicePixelRatio || 1); if (!w) return; if (cv.width !== Math.round(w * D) || cv.height !== Math.round(h * D)) { cv.width = Math.round(w * D); cv.height = Math.round(h * D); }
    const g = cv.getContext('2d'), css = getComputedStyle(L.d), acc = css.getPropertyValue('--accent').trim() || '#7468ff', ink = css.getPropertyValue('--ink').trim() || '#fff', mut = css.getPropertyValue('--muted').trim() || '#999'; g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, w, h); if (L.mode === 'text' || !L.mode) return; const t = now() - (L.t0 || 0);
    if (L.mode === 'air') {
      const r0 = Math.min(w, h) * 0.17, r1 = Math.min(w, h) * 0.4, p = L.air === 'in' ? Math.min(1, t / 4) : L.air === 'out' ? Math.max(0, 1 - (L.len || 0) / 16) : 0.1, e = p * p * (3 - 2 * p), r = r0 + (r1 - r0) * e; g.fillStyle = acc; g.globalAlpha = 0.18; g.beginPath(); g.arc(w / 2, h / 2, r1, 0, 7); g.fill(); g.globalAlpha = 0.9; g.beginPath(); g.arc(w / 2, h / 2, r, 0, 7); g.fill(); g.globalAlpha = 1; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `700 ${Math.round(r0 * 0.62)}px Inter, system-ui, sans-serif`; g.fillText(L.air === 'in' ? String(Math.min(4, Math.floor(t) + 1)) : `${Math.floor(L.len || 0)} s`, w / 2, h / 2 - r0 * 0.12); g.font = `600 ${Math.round(r0 * 0.27)}px Inter, system-ui, sans-serif`; g.fillText(L.air === 'in' ? 'ein' : 'sss', w / 2, h / 2 + r0 * 0.42); if (L.air === 'in') L.len = 0; return;
    }
    const N = L.N; if (!N.length) return; const ms = N.map((n) => n.m), lo = Math.min(...ms), hi = Math.max(...ms), span = Math.max(9, hi - lo + 5), mid = (lo + hi) / 2, pad = 18, x = (s) => pad + (s / L.T) * (w - 2 * pad), y = (m) => h / 2 - ((m - mid) / span) * (h - 40), bh = Math.max(12, Math.min(30, ((h - 40) / span) * 0.9));
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '650 14px Inter, system-ui, sans-serif';
    for (const n of N) { const on = (L.mode === 'hear' || L.mode === 'sing') && t >= n.a && t < n.b, v = L.mode === 'done' && n.r ? quick(n.r)[0] : ''; g.fillStyle = v ? COL[v] || mut : acc; g.globalAlpha = v ? 0.55 : on ? 0.75 : 0.3; g.beginPath(); g.roundRect(x(n.a) + 1.5, y(n.m) - bh / 2, x(n.b) - x(n.a) - 3, bh, 9); g.fill(); g.globalAlpha = 1; g.fillStyle = ink; if (n.s && x(n.b) - x(n.a) > 14) g.fillText(n.s, (x(n.a) + x(n.b)) / 2, y(n.m) - bh / 2 - 11); }
    if (L.mode === 'hear' || L.mode === 'sing') { g.fillStyle = ink; g.globalAlpha = 0.6; g.fillRect(x(Math.min(L.T, t)), 8, 2, h - 16); g.globalAlpha = 1; }
    const F = L.mode === 'sing' ? L.F.map((f) => ({ ...f, t: f.t - L.t0 })) : L.mode === 'done' ? L.done : []; let px = null; g.lineWidth = 4;
    // a reading that its neighbours do not share is a slip of the measuring, not of the voice
    const lone = (i) => { const f = F[i]; if (f.m == null) return false; let near = 0, all = 0; for (let j = i - 1; j >= 0 && F[j].t > f.t - 0.12; j--) { all++; if (F[j].m != null && Math.abs(F[j].m - f.m) < 1.2) near++; } let nx = 0, na = 0; for (let j = i + 1; j < F.length && F[j].t < f.t + 0.12; j++) { na++; if (F[j].m != null && Math.abs(F[j].m - f.m) < 1.2) nx++; } return (all ? near / all : 0) < 0.6 && (na ? nx / na : 0) < 0.6; };
    g.lineCap = 'round';
    for (let i = 0; i < F.length; i++) { const f = F[i]; if (lone(i)) continue; const n = N.find((q) => f.t >= q.a - 0.05 && f.t < q.b) || (f.t < L.T + 0.1 ? N[N.length - 1] : null); if (f.m == null || !n || f.t < 0) { px = null; continue; } const d = ((((f.m - n.m) * 100) % 1200) + 1800) % 1200 - 600, p = [x(f.t), Math.max(5, Math.min(h - 5, y(n.m + d / 100)))]; if (px && Math.abs(px[1] - p[1]) > h * 0.35) px = null; g.strokeStyle = Math.abs(d) <= 35 ? COL.ok : d > 0 ? COL.high : COL.low; g.beginPath(); g.moveTo(...(px || [p[0] - 1, p[1]])); g.lineTo(...p); g.stroke(); px = p; }
  }
  home(); return { home, lesson, close, get open() { return !!L; }, get L() { return L; } };
}
