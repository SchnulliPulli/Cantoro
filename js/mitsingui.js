// "Mitsingen" in the player: the app plays, hears the singer in spite of its own speaker (echo.js) and says how it was (mitsing.js).
import { openMic } from './mikro.js';
import { toro } from './toro.js';
import { words, fit, drawWords } from './mittext.js';
import { judge, summary, deviation, LEVELS, VERDICT } from './mitsing.js';
import { askMany, find } from './mehrstimmig.js';

const COL = { ok: '#17a34a', high: '#e08600', low: '#2f7de1', other: '#dc2626', none: '#9aa0ac', mix: '#9aa0ac' };
export const MANY = 4; // so many voices at once can still be heard apart
export const DEF = { level: 'leicht', own: 1.3, oct: true, lane: true, paint: true, echo: true, lag: null, voice: '' };

export function setupMitsing({ box, score, engine, settings, save, toast, esc, ico, noteName, dialog, transpose, practise, again, log, stopOther, coach }) {
  const S = settings.mit = { ...DEF, ...(settings.mit || {}) }; if (S.own === 0.4 && !S.v) S.own = DEF.own; S.v = 1; // the own voice was soft once, now it leads
  let mic = null, run = null, raf = 0, idle = 0;
  const lane = document.createElement('div'); lane.className = 'mit-lane hidden'; lane.innerHTML = '<canvas aria-hidden="true"></canvas><div class="mit-now" role="status"></div><button class="mit-v hidden" title="Andere Strophe"></button>'; box.appendChild(lane); lane.view = { score, get run() { return run; }, get mic() { return mic; }, get text() { return T; } }; const cv = lane.querySelector('canvas'), now = lane.querySelector('.mit-now'), vb = lane.querySelector('.mit-v');
  // the words of the voice; found anew when the piece, the voice, the verse or the order of the bars changes
  let T = null, verse = 0, piece = null; const FONT = () => `600 ${lane.clientWidth < 500 ? 15 : 17}px Inter, system-ui, sans-serif`;
  function text() {
    if (piece !== score.osmd?.Sheet) { piece = score.osmd?.Sheet; verse = 0; } const g = score.sing || {}, k = [g.staff, g.v, verse].join();
    if (!T || T.st !== score.steps || T.k !== k) { let W = { list: [], max: 0 }; try { W = words(score, verse); } catch (e) { /* no words, the lane works without */ } T = { ...W, st: score.steps, k }; lane.classList.toggle('mit-text', T.list.length > 0); box.classList.toggle('mit-text', T.list.length > 0); vb.classList.toggle('hidden', T.max < 2); vb.textContent = verse + 1 + '. Strophe'; }
    return T;
  }
  vb.onclick = () => { verse = (verse + 1) % T.max; text(); if (!raf) raf = requestAnimationFrame(draw); };

  // ---------- which voice ----------
  // a line with words under it is sung, whatever it is called (scans often have no names)
  let wordy = null, wordyOf = null;
  function hasWords(id) { const st = score.steps; if (wordyOf !== st) { wordyOf = st; wordy = new Set(); for (const s of st || []) for (const n of s.notes) { if (wordy.has(n.staff)) continue; try { const L = n.src && n.src.ParentVoiceEntry && n.src.ParentVoiceEntry.LyricsEntries; if (L && (L.size ? L.size() : L.length)) wordy.add(n.staff); } catch (e) { /* no words */ } } } return wordy.has(id); }
  function voices() {
    const out = []; for (const s of score.staves || []) { const V = (score.staffVoices && score.staffVoices[s.id]) || []; if (V.length > 1 && s.role !== 'Instrument') V.slice(0, 2).forEach((v, i) => out.push({ k: s.id + ':' + v, staff: s.id, v, label: `${s.label} · ${i ? 'untere' : 'obere'} Stimme` })); else out.push({ k: s.id + ':', staff: s.id, v: null, label: s.label, inst: s.role === 'Instrument' && !hasWords(s.id) }); } return out;
  }
  const voice = () => { const l = voices(); return l.find((x) => x.k === S.voice) || l.find((x) => !x.inst && !/^(klatsch|clap)/i.test(x.label)) || l.find((x) => !x.inst) || l[0]; };
  // several people sing together: the voices beside the own one, remembered for pieces with the same voices
  const cast = () => voices().map((x) => x.k + x.label).join('|');
  function group() { const l = voices(), v = voice(), m = v && Array.isArray(S.more) && S.moreOf === cast() ? S.more : []; return v ? [v, ...l.filter((x) => x.k !== v.k && m.includes(x.k))].slice(0, MANY) : []; }
  const many = () => group().length > 1;
  function short() { const l = group().map((x) => x.label), a = l.map((t) => t[0].toUpperCase()); return new Set(a).size === a.length ? a : l.map((_, i) => String(i + 1)); }
  function setGroup(ks) { S.voice = ks[0]; S.more = ks.slice(1); S.moreOf = ks.length > 1 ? cast() : null; save(); if (run) { wipe(run); run = run.live ? newRun() : null; } if (mic) mic.W.postMessage({ many: many() }); aim(); show(); }
  const setVoice = (k) => setGroup([k]);
  /** who sings along? done() after the choice */
  function choose(done) {
    const l = voices(), on = new Set(group().map((x) => x.k)), d = dialog('Wer singt mit?', `<p class="muted small">Bis zu ${MANY} Stimmen zugleich, alle in dieses Mikrofon. Cantoro hört, ob jeder Ton da ist und stimmt, aber nicht, wer ihn singt. Liegt eine Stimme genau in den Obertönen einer anderen (zum Beispiel eine Oktave darüber), zählt der Ton nicht. Am besten geht es mit Kopfhörern oder leisem Lautsprecher.</p><div class="mit-who">${l.map((x) => `<label class="sw"><input type="checkbox" value="${esc(x.k)}"${on.has(x.k) ? ' checked' : ''}><span>${esc(x.label)}</span></label>`).join('')}</div>`, () => { const ks = pick(); if (!ks.length || ks.length > MANY) return false; const v = voice(); setGroup(v && ks.includes(v.k) ? [v.k, ...ks.filter((k) => k !== v.k)] : ks); done(); });
    const box = d.querySelector('.mit-who'), pick = () => [...box.querySelectorAll('input:checked')].map((i) => i.value), sync = () => { const n = pick().length; box.querySelectorAll('input').forEach((i) => { i.disabled = !i.checked && n >= MANY; }); d.querySelector('[data-ok]').disabled = !n; }; box.onchange = sync; sync();
  }
  function aim() { const [v, ...m] = group(); score.sing = v ? { staff: v.staff, v: v.v, ...(m.length ? { more: m.map((x) => ({ staff: x.staff, v: x.v })) } : {}) } : null; score.singOwn = S.own; }

  // ---------- microphone ----------
  async function open() {
    if (mic) return true; let ctx = engine.ctx; if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('Dieser Browser gibt das Mikrofon nicht frei.'); if (!ctx.audioWorklet) throw new Error('Dieser Browser ist dafür zu alt.');
    stopOther(); const stream = await openMic(); ctx = engine.ctx; // iOS: a new output (js/mikro.js)
    try {
      await ctx.audioWorklet.addModule(new URL('./micworklet.js', import.meta.url)); const node = new AudioWorkletNode(ctx, 'mic-tap', { numberOfInputs: 2, numberOfOutputs: 0 }), src = ctx.createMediaStreamSource(stream), W = new Worker(new URL('./echoworker.js', import.meta.url), { type: 'module' }), ch = new MessageChannel();
      src.connect(node, 0, 0); const own = [engine.clip, engine.clickBus]; own.forEach((n) => n.connect(node, 0, 1)); node.port.postMessage({ port: ch.port1 }, [ch.port1]); W.postMessage({ port: ch.port2, rate: ctx.sampleRate / Math.max(1, Math.round(ctx.sampleRate / 16000)), cancel: S.echo, many: many() }, [ch.port2]);
      mic = { stream, node, src, W, own, F: [], last: null }; W.onmessage = ({ data: f }) => { if (!mic) return; mic.last = f; mic.F.push(f); if (mic.F.length > 4000) mic.F.splice(0, 1000); onFrame(f); }; W.onerror = () => { toast('Das Mithören ist abgebrochen. Bitte noch einmal starten.'); close(); };
      stream.getAudioTracks()[0].onended = () => { if (mic) { close(); toast('Das Mikrofon wurde getrennt.'); } };
    } catch (e) { stream.getTracks().forEach((t) => t.stop()); throw e; } return true;
  }
  function close() { clearTimeout(idle); if (!mic) return; const m = mic; mic = null; m.own.forEach((n) => { try { n.disconnect(m.node); } catch (e) { /* already apart */ } }); try { m.src.disconnect(); } catch (e) { /* already apart */ } m.node.port.postMessage({ stop: 1 }); m.stream.getTracks().forEach((t) => t.stop()); m.W.terminate(); }
  /** from the moment a note is played to the moment the answer of the singer is in the microphone */
  const lag = () => (S.lag != null ? S.lag / 1000 : mic && mic.last && mic.last.delay != null ? mic.last.delay : ((engine.ctx && (engine.ctx.outputLatency || engine.ctx.baseLatency)) || 0.02) + 0.04);

  // ---------- one run ----------
  const newRun = () => ({ N: [], R: [], A: [], many: many() ? group().map((x) => x.label) : null, live: true });
  async function begin() {
    aim(); if (!score.steps.some((s) => s.notes.some((n) => score.isMine(n, s)))) { toast('In dieser Stimme stehen keine Noten. Wähle unter „Üben“ eine andere.'); return false; }
    try { await open(); } catch (e) { toast(e.name === 'NotAllowedError' ? 'Ohne Mikrofon geht Mitsingen nicht. Bitte in der Adressleiste oder in den App-Einstellungen erlauben.' : 'Mikrofon: ' + e.message, 5000); return false; }
    if (!(await engine.wake())) { toast('Das Gerät hält den Ton noch an. Bitte noch einmal auf Abspielen tippen.', 4500); return false; }
    clearTimeout(idle); if (run) wipe(run); run = newRun(); mic.F.length = 0; return true;
  }
  /** the player has planned a note of the singer's voice (times of the audio clock) */
  function plan(n) { if (!run || !run.live) return; run.N.push(n); if (run.many) { run.A.push(n); if (run.A.length > 300) run.A.splice(0, 150); } }
  function onFrame(f) {
    if (!run) return; const L = lag(), t = f.t - L; while (run.N.length && run.N[0].b + 0.08 < t) check(run.N.shift(), L); if (run.live) return; if (!run.N.length || t > run.end + 0.4) finish();
  }
  function check(n, L) {
    if (n.b - n.a < 0.09) return; if (run.end != null && n.a > run.end - 0.15) return; if (run.many) return checkMany(n, L); const F = mic.F.filter((f) => f.t >= n.a + L - 0.12 && f.t <= Math.min(n.b, run.end ?? 1e9) + L).map((f) => ({ ...f, t: f.t - L })), r = { ...judge(F, n, opts()), meas: n.meas, n: n.src, m: n.m, F: F.map(({ t, f, c, alt, lev, floor, y }) => ({ t, f, c, alt, lev, floor, y })), at: n }; run.R.push(r);
    if (S.paint) paint(r); score.sungNote(r.v, n.meas);
  }
  // several voices: the cents are looked up once and kept, a new level judges the same cents again
  function checkMany(n, L) {
    const ask = askMany(run.A, opts()), F = mic.F.filter((f) => f.pk && f.tk >= n.a + L - 0.12 && f.tk <= Math.min(n.b, run.end ?? 1e9) + L).map((f) => { const t = f.tk - L; return { t, d: ask({ ...f, t }, n) }; }), r = { ...judge(F, n, opts(true)), meas: n.meas, n: n.src, m: n.m, k: n.k, F, at: n };
    run.R.push(r); if (S.paint) paint(r); if (r.v !== 'mix') score.sungNote(r.v, n.meas);
  }
  const opts = (kept) => ({ level: S.level, octave: S.oct, hz: (m) => engine.freq(m), ...(kept ? { ask: (f) => f.d } : {}) });
  function ended() { if (!run || !run.live) return; run.live = false; run.end = engine.now; run.N = run.N.filter((n) => n.a < run.end - 0.15); setTimeout(() => { if (run && !run.live && !run.done) finish(); }, 1200); clearTimeout(idle); idle = setTimeout(close, 60000); }
  function finish() { if (!run || run.done) return; run.done = true; if (run.R.length >= 4) result(run); }
  function resultMany(q) {
    const s = summary(q.R), L = q.many.map((name, k) => ({ name, ...summary(q.R.filter((r) => r.k === k)) })), mix = q.R.filter((r) => r.v === 'mix').length, hear = L.filter((x) => x.n), best = [...hear].sort((a, b) => b.pct - a.pct)[0], last = [...hear].sort((a, b) => a.pct - b.pct)[0], w = s.none > s.n * 0.6 ? null : s.worst, tips = []; log(s.pct);
    if (s.none > s.n * 0.6) tips.push('Ich habe euch kaum gehört. Stellt euch näher ans Gerät, macht den Lautsprecher leiser oder nehmt Kopfhörer.'); else { if (Math.abs(s.drift) > 14) tips.push(`Ihr singt im Schnitt etwas zu ${s.drift > 0 ? 'hoch' : 'tief'} (${Math.abs(s.drift)} Cent).`); if (best && last && best !== last && best.pct - last.pct >= 12) tips.push(`Am sichersten ist ${best.name}. Am meisten zu üben hat ${last.name}.`); if (s.late > 0.22) tips.push('Eure Einsätze kommen meist etwas spät. Atmet einen Schlag früher.'); }
    const d = dialog('Euer Ergebnis', `<div class="mit-many">${L.map((x) => `<div><b>${esc(x.name)}</b><i style="--p:${x.n ? x.pct : 0}"></i><span>${x.n ? x.pct + ' %' : '–'}</span><small>${[[x.ok, 'getroffen'], [x.high, 'zu hoch'], [x.low, 'zu tief'], [x.none + x.other, 'fehlt oder anderer Ton']].filter(([n]) => n).map(([n, t]) => `${n} ${t}`).join(' · ')}</small></div>`).join('')}</div>${mix ? `<p class="muted small">${mix === 1 ? 'Ein Ton zählt nicht. Er liegt in den Obertönen einer anderen Stimme und ist' : mix + ' Töne zählen nicht. Sie liegen in den Obertönen einer anderen Stimme und sind'} nicht einzeln zu hören.</p>` : ''}<div class="to-say">${toro(s.pct >= 80 ? 'cheer' : s.none > s.n * 0.6 ? 'sorry' : s.pct >= 45 ? 'happy' : 'think')}<div>${(tips.length ? tips : ['Das klingt gut zusammen. Weiter so!']).map((t) => `<p>${esc(t)}</p>`).join('')}</div></div>${w ? `<button class="btn" data-w>${ico('repeat')} Takt ${w.a + 1}${w.b > w.a ? '–' + (w.b + 1) : ''} üben</button>` : ''}`, () => again());
    d.classList.add('mit-dlg'); d.querySelector('[data-ok]').textContent = 'Noch einmal'; d.querySelector('[data-x]').textContent = 'Fertig'; const p = d.querySelector('[data-w]'); if (p) p.onclick = () => { d.remove(); practise(w.a + 1, w.b + 1); };
  }
  function result(q) {
    if (q.many) return resultMany(q);
    const s = summary(q.R), ex = coach && s.pct < 85 && s.none <= s.n * 0.6 ? (Math.abs(s.drift) > 14 || s.high + s.low > s.other ? ['hold', 'Töne halten mit Toro'] : ['hit', 'Töne treffen mit Toro']) : null, old = log(s.pct), w = s.none > s.n * 0.6 ? null : s.worst, row = (k, n) => (n ? `<span style="--c:${COL[k]}"><b>${n}</b> ${VERDICT[k]}</span>` : '');
    const d = dialog('Dein Ergebnis', `<div class="mit-res"><div class="mit-pct" style="--p:${s.pct}"><b>${s.pct} %</b><small>getroffen</small></div><div class="mit-n">${row('ok', s.ok)}${row('high', s.high)}${row('low', s.low)}${row('other', s.other)}${row('none', s.none)}</div></div>${old != null ? `<p class="muted small">Letztes Mal ${old} %${s.pct > old ? ', diesmal besser.' : '.'}</p>` : ''}<div class="to-say">${toro(s.pct >= 80 ? 'cheer' : s.none > s.n * 0.6 ? 'sorry' : s.pct >= 45 ? 'happy' : 'think')}<div>${(s.tips.length ? s.tips : ['Das klingt gut. Weiter so!']).map((t) => `<p>${esc(t)}</p>`).join('')}</div></div>${ex ? `<button class="btn" data-co>${ico('toro')} ${ex[1]}</button>` : ''}${w ? `<button class="btn" data-w>${ico('repeat')} Takt ${w.a + 1}${w.b > w.a ? '–' + (w.b + 1) : ''} üben</button>` : ''}`, () => again()); d.classList.add('mit-dlg'); d.querySelector('[data-x]').textContent = 'Schließen'; d.querySelector('[data-ok]').textContent = 'Noch einmal'; const co = d.querySelector('[data-co]'); if (co) co.onclick = () => { d.remove(); close(); coach(ex[0]); }; const b = d.querySelector('[data-w]'); if (b) b.onclick = () => { d.remove(); practise(w.a + 1, w.b + 1); };
  }

  // ---------- colours in the sheet ----------
  let map = null;
  function elOf(src) { const get = () => { const g = map && map.get(src); if (!g) return null; try { const e = g.vfnote && g.vfnote[0].getAttribute('el'); return e && e.isConnected !== false && e.querySelectorAll ? [e, g.vfnoteIndex || 0] : g.getSVGGElement ? [g.getSVGGElement(), 0] : null; } catch (e) { return null; } }; let e = get(); if (e && e[0] && e[0].isConnected) return e; if (map && map.fresh) return null; map = new Map(); map.fresh = true; setTimeout(() => { if (map) map.fresh = false; }, 0); for (const row of (score.osmd && score.osmd.GraphicSheet && score.osmd.GraphicSheet.MeasureList) || []) for (const m of row || []) for (const se of (m && m.staffEntries) || []) for (const ve of se.graphicalVoiceEntries || []) for (const g of ve.notes || []) if (g.sourceNote) map.set(g.sourceNote, g); e = get(); return e && e[0] ? e : null; }
  function tint(src, c) { const e = elOf(src); if (!e) return; const H = e[0].querySelectorAll('.vf-notehead'), h = H.length > 1 ? H[e[1]] || H[0] : H[0] || e[0]; for (const p of h.querySelectorAll('path')) { p.style.fill = c; if (c) p.style.stroke = c; else p.style.removeProperty('stroke'); } }
  const paint = (r) => { if (r.n && r.v !== 'mix') tint(r.n, COL[r.v]); }, wipe = (q) => q.R.forEach((r) => r.n && tint(r.n, ''));
  /** the sheet was drawn anew (zoom, turned device): the colours belong on the new notes */
  function repaint() { map = null; if (run && S.paint) run.R.forEach(paint); }

  // ---------- the lane: what comes, what was sung ----------
  function show() { const on = S.lane && score.mode === 'sing' && score.steps.length > 0; lane.classList.toggle('hidden', !on); box.classList.toggle('mit-on', on); if (on) text(); if (on && !raf) raf = requestAnimationFrame(draw); }
  new ResizeObserver(() => { if (!raf && !lane.classList.contains('hidden')) raf = requestAnimationFrame(draw); }).observe(lane); // turned device: drawn anew, not stretched
  function draw() {
    raf = 0; if (lane.classList.contains('hidden') || !lane.offsetWidth) return; if (score.playing || (run && !run.done)) raf = requestAnimationFrame(draw);
    const W = text(), w = lane.clientWidth, h0 = lane.clientHeight, h = W.list.length ? h0 - 28 : h0, D = Math.min(2, devicePixelRatio || 1); if (cv.width !== Math.round(w * D) || cv.height !== Math.round(h0 * D)) { cv.width = Math.round(w * D); cv.height = Math.round(h0 * D); } const g = cv.getContext('2d'); g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, w, h0); if (W.list.length && (W.w !== w || W.rate !== score.rate)) { g.font = FONT(); W.w = w; W.rate = score.rate; W.sec = fit(W.list, score.rate, w, (t) => g.measureText(t).width, w < 500 ? 5 : 8, w < 500 ? 2.6 : 4.5); }
    const st = score.steps, T = score.playing ? engine.now : null, cur = T == null ? (st[score.pos] || { t: 0 }).t / score.rate : T - score.t0, sec = W.list.length ? W.sec : w < 500 ? 5 : 8, x = (s) => (0.3 + (s - cur) / sec) * w, N = [], tr = transpose();
    for (let i = Math.max(0, score.pos - 40); i < st.length; i++) { const s = st[i], a = s.t / score.rate; if (a > cur + sec) break; for (const n of s.notes) { const k = score.mineOf(n, s); if (k < 0) continue; const b = a + (n.len * s.spw) / score.rate; if (b > cur - sec) N.push({ m: n.midi + tr, a, b, n: n.src, k }); } }
    const L = lag(), F = mic && score.playing ? mic.F.filter((f) => f.t - L > T - sec * 0.32) : []; if (N.length) { draw.c = draw.c ?? N[0].m; const ms = N.map((n) => n.m), mid = (Math.min(...ms) + Math.max(...ms)) / 2; draw.c += (mid - draw.c) * (T == null ? 1 : 0.12); const r = Math.max(10, Math.max(...ms) - Math.min(...ms) + 5); draw.r = T == null || !draw.r ? r : draw.r + (r - draw.r) * 0.12; }
    const G = many() ? short() : null, c = draw.c ?? 60, R = draw.r || 12, y = (m) => 26 + (h - 34) * (0.5 - (m - c) / R), bh = Math.max(many() ? 8 : 6, Math.min(12, ((h - 34) / R) * 1.3)), css = getComputedStyle(lane);
    g.fillStyle = css.getPropertyValue('--line') || '#444'; for (let m = Math.ceil(c - R / 2); m <= c + R / 2; m++) if ([0, 5].includes(((m % 12) + 12) % 12)) g.fillRect(0, y(m), w, 1);
    const seen = new Map((run ? run.R : []).slice(-40).map((r) => [r.n, r.v])); g.font = '600 11px Inter, system-ui, sans-serif'; g.textBaseline = 'middle';
    const tags = []; for (const n of N) { const on = cur >= n.a && cur < n.b, v = n.b < cur ? seen.get(n.n) : null; g.fillStyle = v ? COL[v] : on ? css.getPropertyValue('--accent') : css.getPropertyValue('--muted'); g.globalAlpha = v || on ? 1 : 0.55; g.beginPath(); g.roundRect(x(n.a) + 1, y(n.m) - bh / 2, Math.max(4, x(n.b) - x(n.a) - 3), bh, bh / 2); g.fill(); g.globalAlpha = 1; if (n.a > cur && x(n.b) - x(n.a) > (G ? 14 : 24)) { g.fillStyle = css.getPropertyValue('--text') || '#fff'; if (!G) g.fillText(noteName(n.m), x(n.a) + 3, y(n.m) - bh / 2 - 8); else if (!tags.some((q) => Math.abs(q[0] - x(n.a)) < 12 && Math.abs(q[1] - y(n.m)) < 7)) { tags.push([x(n.a), y(n.m)]); g.font = '700 10px Inter, system-ui, sans-serif'; g.fillText(G[n.k], x(n.a) + 6, y(n.m) + 0.5); } } }
    if (W.list.length) { g.font = FONT(); W.now = drawWords(g, W.list, { x, cur, rate: score.rate, w, y: h + 13, line: 0.3 * w, colors: { text: css.getPropertyValue('--text') || '#fff', on: css.getPropertyValue('--accent') } }); }
    g.fillStyle = css.getPropertyValue('--text') || '#fff'; g.globalAlpha = 0.5; g.fillRect(0.3 * w, 0, 1.5, h); g.globalAlpha = 1; let near = null, px = null; g.lineWidth = 3; g.lineCap = 'round';
    const M = G ? drawMany(g, F, N, { L, x, y, h, cur }) : null; if (!G) for (const f of F) { const t = f.t - L - score.t0, n = N.find((q) => t >= q.a - 0.1 && t < q.b) || null, d = n ? deviation(f, n.m, { ...opts(), others: [] }) : null; if (d == null) { px = null; continue; } const p = [x(t), Math.max(3, Math.min(h - 3, y(n.m + d / 100)))]; g.strokeStyle = Math.abs(d) <= LEVELS[S.level].tol ? COL.ok : Math.abs(d) < 130 ? (d > 0 ? COL.high : COL.low) : COL.other; g.beginPath(); g.moveTo(...(px || [p[0] - 1, p[1]])); g.lineTo(...p); g.stroke(); px = p; near = { d, n, t }; }
    const txt = !score.playing ? 'Drück ▶ und sing mit' : mic && mic.last && mic.last.mic > 0.35 ? ['zu laut fürs Mikrofon', COL.high] : G ? M : near && cur - near.t < 0.6 ? (Math.abs(near.d) <= LEVELS[S.level].tol ? ['passt', COL.ok] : near.d > 0 ? ['zu hoch', Math.abs(near.d) < 130 ? COL.high : COL.other] : ['zu tief', Math.abs(near.d) < 130 ? COL.low : COL.other]) : N.some((n) => cur > n.a + 0.5 && cur < n.b) ? 'Ich höre dich nicht' : ''; const t = Array.isArray(txt) ? txt[0] : txt; if (now.textContent !== t) now.textContent = t; now.style.color = Array.isArray(txt) ? txt[1] : '';
  }
  /** a line for every voice, and in words what does not fit yet. The cents of a frame are looked up only once */
  function drawMany(g, F, N, { L, x, y, h, cur }) {
    const hz = (m) => engine.freq(m), P = new Map(), last = new Map(), tol = LEVELS[S.level].tol;
    for (const f of F) {
      if (!f.pk) continue; const t = f.tk - L - score.t0, now = N.filter((q) => t >= q.a && t < q.b); if (!now.length) continue; const C = f.dv || (f.dv = new Map()), loud = f.lev > Math.max(0.0015, 1.6 * (f.floor || 0), 0.15 * (f.y || 0));
      for (const n of now) { let d = C.get(n.n); if (d === undefined) C.set(n.n, d = loud ? find(f.pk, n.m, N.filter((q) => q !== n && q.a < t + 0.05 && q.b > t - 0.08).map((q) => q.m), hz) : null); if (t > n.a + 0.12) last.set(n.k, { d, t }); if (d == null || d === 'mix') { P.delete(n.k); continue; } const p = [x(t), Math.max(3, Math.min(h - 3, y(n.m + d / 100)))], q = P.get(n.k); g.strokeStyle = Math.abs(d) <= tol ? COL.ok : d > 0 ? COL.high : COL.low; g.beginPath(); g.moveTo(...(q && q[2] === n.n ? q : [p[0] - 2, p[1]])); g.lineTo(...p); g.stroke(); P.set(n.k, [...p, n.n]); }
    }
    const l = [...last].filter(([, q]) => cur - q.t < 0.5 && q.d !== 'mix'), names = group(), off = l.find(([, q]) => q.d != null && Math.abs(q.d) > tol) || l.find(([, q]) => q.d == null); if (!l.length) return ''; if (!off) return ['passt zusammen', COL.ok];
    const [k, { d }] = off, w = names[k] ? names[k].label : ''; return d == null ? [`${w}: nicht gehört`, COL.none] : [`${w} zu ${d > 0 ? 'hoch' : 'tief'}`, d > 0 ? COL.high : COL.low];
  }
  function set(p) { Object.assign(S, p); save(); aim(); if ('level' in p && run && run.R.length) { for (const r of run.R) if (r.F) Object.assign(r, judge(r.F, r.at, opts(!!run.many))); repaint(); } if ('echo' in p && mic) mic.W.postMessage({ cancel: S.echo }); if ('paint' in p && run) { if (S.paint) repaint(); else wipe(run); } show(); }
  function state() { if (!mic) return 'Das Mikrofon geht an, wenn du startest.'; const f = mic.last || {}; return `Mikrofon ${f.mic > 0.05 ? 'laut' : f.mic > 0.008 ? 'gut' : 'leise'} · ${S.echo ? (f.delay != null ? `Lautsprecher erkannt, Verzögerung ${Math.round(f.delay * 1000)} ms` : 'kein Lautsprecher zu hören (Kopfhörer)') : 'Lautsprecher wird nicht herausgerechnet'}`; }
  return { S, voices, voice, setVoice, group, choose, set, aim, begin, plan, ended, close, show, repaint, state, clear: () => { if (run) wipe(run); run = null; draw.c = null; }, get last() { return run && run.R; }, get mic() { return mic; } };
}
