// The page "Arrangieren" (Tools): choose for whom, everything else is suggested and can be changed step by step.
import { layout } from './editor.js';
import { TARGETS, SOLOS, STYLES, hasStyle, plan, arrange, canKeep } from './arrange.js';
import { suggestChords, parseChord, chordLabel, chordTones, transposeScore } from './compose.js';
import { perform, voiced } from './express.js';
import { playOrder } from './navorder.js';
import { soundFor } from './sounds.js';

const GROUPS = ['Chor', 'Klavier', 'Ensemble'], FROM = { symbole: 'aus den Akkordsymbolen des Stücks', noten: 'aus den Stimmen des Stücks gelesen', neu: 'passend zur Melodie gefunden' };
/** H: { box, engine, ico, esc, toast, docs(), read(id), active(), open(), create(sc), naming(), keyName(fifths, mode), settings, save } */
export function setupArrange(H) {
  const { box, engine, ico, esc, toast } = H; let doc = null, src = null, P = null, R = null, run = 0, pick = -1, play = null, o = {}, stamp = '';
  box.innerHTML = `<div class="ar"><section class="card ar-src"><label>Stück <select data-a="doc"></select></label><button class="btn" data-a="open">${ico('folder')} Anderes Stück</button></section>
    <section class="card ar-to"></section><section class="card ar-pre"></section><section class="card ar-set"></section></div>`;
  const q = (s) => box.querySelector(s), S = () => (H.settings.arr = H.settings.arr || { target: 'satb' });
  async function load(id, force) {
    halt(); doc = id; let sc = null; try { sc = await H.read(id); } catch (e) { console.warn('Arrangieren:', e); } if (doc !== id) return;
    const sig = id + ':' + (sc ? JSON.stringify(sc.parts).length + ':' + sc.fifths + sc.beats + sc.beatType + (sc.pickup || 0) + (sc.title || '') : ''); if (sig === stamp && !force) { docs(); return; } stamp = sig;
    src = sc ? JSON.parse(JSON.stringify(sc)) : null; o = { mel: null, per: 'half', fresh: false, semi: 'auto', keep: true, chords: null }; pick = -1; docs(); think();
  }
  const docs = () => { const s = q('[data-a=doc]'); s.innerHTML = H.docs().map(([id, t]) => `<option value="${id}">${esc(t)}</option>`).join(''); s.value = doc; };
  function think() { try { P = src ? plan(src, o) : null; } catch (e) { console.warn('Arrangieren:', e); P = null; } o.chords = P ? P.chords.map((c) => ({ ...c, ch: { ...c.ch } })) : null; make(); }
  function make() {
    halt(); const s = S(); if (!TARGETS[s.target]) s.target = 'satb'; R = null; if (P) try { R = arrange(src, { ...o, plan: P, target: s.target, solo: s.solo || 0, style: s.style, rhythm: s.rhythm }); } catch (e) { console.warn('Arrangieren:', e); }
    show();
  }
  function show() {
    const s = S(), Z = TARGETS[s.target], btn = (k) => `<button data-t="${k}" class="${k === s.target ? 'on' : ''}" aria-pressed="${k === s.target}">${esc(TARGETS[k].name)}<small>${esc(TARGETS[k].sub)}</small></button>`;
    q('.ar-to').innerHTML = `<h3>Für wen?</h3>${GROUPS.map((g) => `<b class="ar-g">${g}</b><div class="ar-cards">${Object.keys(TARGETS).filter((k) => TARGETS[k].g === g).map(btn).join('')}</div>`).join('')}`;
    if (!P) { q('.ar-pre').innerHTML = '<h3>Vorschau</h3><p class="muted">In diesem Stück stehen noch keine Noten. Wähle oben ein anderes Stück.</p>'; q('.ar-set').innerHTML = ''; q('.ar-set').classList.add('hidden'); return; }
    q('.ar-set').classList.remove('hidden');
    const key = R ? H.keyName(R.sc.fifths, R.sc.mode) : '', old = H.keyName(src.fifths || 0, src.mode), note = [];
    if (R) { note.push(R.semi ? `Von ${old} nach ${key} transponiert, damit es gut liegt.` : `Tonart bleibt ${key}.`.replace('..', '.')); if (R.keep) note.push('Die vorhandenen Stimmen sind übernommen.'); if (R.out) note.push(`${R.out} ${R.out === 1 ? 'Ton liegt' : 'Töne liegen'} außerhalb des Umfangs.`); if (R.issues && !R.keep) note.push(`${R.issues} ${R.issues === 1 ? 'Parallele' : 'Parallelen'} bitte im Satz-Check ansehen.`); }
    q('.ar-pre').innerHTML = `<div class="ar-h"><h3>Vorschau</h3><button class="btn" data-a="play">${ico('play')} <span>Anhören</span></button><button class="btn primary" data-a="ok"${R ? '' : ' disabled'}>${ico('check')} Als neues Stück</button></div><p class="muted small ar-n">${R ? note.join(' ') : 'Das ließ sich nicht umsetzen. Bitte eine andere Melodie oder Besetzung wählen.'}</p><div class="ar-pic" aria-label="Vorschau der Noten"></div>`;
    const opt = (list, v) => list.map(([k, t]) => `<option value="${k}"${String(k) === String(v) ? ' selected' : ''}>${esc(t)}</option>`).join(''), row = (t, h) => `<label class="ar-row"><span>${t}</span>${h}</label>`, sel = (a, l, v) => `<select data-a="${a}">${opt(l, v)}</select>`;
    const can = canKeep(src, s.target), voices = !!Z.v && !(can && o.keep !== false), chordy = !(can && o.keep !== false) || !!Z.symbols;
    const keys = [['auto', 'automatisch passend']]; for (let k = -6; k <= 6; k++) { const t = { fifths: src.fifths || 0, parts: [] }; if (k) transposeScore(t, k); keys.push([k, `${H.keyName(t.fifths, src.mode)}${k ? ` (${k > 0 ? '+' : '−'}${Math.abs(k)})` : ' (wie das Original)'}`]); }
    q('.ar-set').innerHTML = `<h3>Anpassen</h3><div class="ar-rows">${can ? `<label class="sw"><input type="checkbox" data-a="keep"${o.keep !== false ? ' checked' : ''}><span>Vorhandene Stimmen übernehmen</span></label>` : ''}${row('Melodie', sel('mel', P.list.map((m) => [m.gi + ':' + m.v, m.name]), P.mel))}${row('Tonart', sel('semi', keys, o.semi))}${Z.solo ? row('Instrument', sel('solo', SOLOS.map((x, i) => [i, x[0]]), s.solo || 0)) : ''}${hasStyle(s.target) && !Z.simple && !(can && o.keep !== false) ? row('Begleitung', sel('style', Object.entries(STYLES), s.style || (Z.left ? 'arpeggio' : 'calm'))) : ''}${voices ? row('Unterstimmen', sel('rhythm', [['melody', 'im Rhythmus der Melodie'], ['beat', 'ruhig, auf die Schläge']], s.rhythm || 'melody')) : ''}</div>${chordy ? `<div class="ar-ch"><h4>Akkorde</h4><p class="muted small">${FROM[P.from][0].toUpperCase() + FROM[P.from].slice(1)}. Tippe einen an, um ihn zu ändern.</p>${row('Neu finden', sel('per', [['', 'so lassen'], ['measure', '1 Akkord je Takt'], ['half', '2 je Takt'], ['beat', 'je Schlag'], ...(P.from === 'neu' && o.fresh ? [['src', 'wie im Stück']] : [])], ''))}<div class="ar-bars"></div><div class="ar-pick hidden"></div></div>` : ''}`;
    chords(); draw();
  }
  const cl = (c) => chordLabel(c.ch, P.L.mKey[c.m], H.naming());
  function chords() {
    const b = q('.ar-bars'); if (!b) return; let h = '', m = -1; const L = P.L, no = (k) => (src.pickup ? k : k + 1);
    o.chords.forEach((c, i) => { if (c.m !== m) { if (m >= 0) h += '</span>'; m = c.m; h += `<span class="ar-bar"><small>${no(m) || 'Auftakt'}</small>`; } h += `<button class="${i === pick ? 'on' : ''}" data-c="${i}">${esc(cl(c))}</button>`; }); b.innerHTML = h + (m >= 0 ? '</span>' : ''); void L;
    const p = q('.ar-pick'), c = o.chords[pick]; p.classList.toggle('hidden', !c); if (!c) return;
    const w = JSON.parse(JSON.stringify(P.work)), ev = w.parts[0].staves[0].ev; let t = 0, ei = 0; const len = (k) => (P.at || (P.at = times(ev)))[k]; for (let k = 0; k < ev.length; k++) { t = len(k); if (t <= c.t + 0.5) ei = k; }
    const put = (x) => { if (!x) return; let k = -1; ev.forEach((e, n) => { if (len(n) <= x.t + 0.5) k = n; }); if (k >= 0 && k !== ei) ev[k].ch = x.ch; }; put(o.chords[pick - 1]); put(o.chords[pick + 1]);
    const list = suggestChords(w, 0, ei, H.naming()); p.innerHTML = `<b>${no(c.m) ? 'Takt ' + no(c.m) : 'Auftakt'}</b>${list.map((x, i) => `<button class="chip${x.ch.r === c.ch.r && x.ch.k === c.ch.k ? ' on' : ''}" data-s="${i}">${esc(x.label)}</button>`).join('')}<input type="text" data-a="own" placeholder="eigener, z. B. Am7" aria-label="Eigener Akkord" autocapitalize="off" autocomplete="off" spellcheck="false">`; p.list = list;
  }
  const times = (ev) => { const l = layout({ ...P.work, parts: [{ name: '', staves: [{ clef: 'G', ev }] }] }), out = []; l.pv[0][0].forEach((x) => { if (out[x.ei] == null) out[x.ei] = x.t; }); for (let k = 0; k < ev.length; k++) if (out[k] == null) out[k] = k ? out[k - 1] : 0; return out; };
  async function setChord(ch) { o.chords[pick].ch = ch; const y = q('.ar-bars').scrollTop, n = pick; await engine.init(); engine.stopAll('auto'); chordTones(ch).forEach((m) => engine.playNote(m, 0.6, engine.now + 0.02, 1.1)); make(); pick = n; chords(); q('.ar-bars').scrollTop = y; }
  // the first lines of the new score, four bars each (two on a phone)
  async function draw() {
    const el = q('.ar-pic'), id = ++run; if (!el || !R) return; const { draw: D } = await import('./scancmp.js'), n = layout(R.sc).nMeas, step = el.clientWidth < 520 ? 2 : el.clientWidth < 900 ? 3 : 4; let m = 0;
    const more = async (k) => { for (; k && m < n; k--, m += step) { const r = await D(R.sc, m, Math.min(n, m + step) - 1).catch((e) => (console.warn('Vorschau:', e), null)); if (id !== run || !el.isConnected) return; if (!r) continue; const d = document.createElement('div'); d.style.aspectRatio = `${r.w} / ${r.h}`; d.style.width = Math.min(100, (r.w * 0.95 / el.clientWidth) * 100) + '%'; d.append(r.svg); el.insertBefore(d, el.querySelector('button')); }
      const b = el.querySelector('button'); if (b) b.remove(); if (m < n) { const z = document.createElement('button'); z.className = 'btn'; z.textContent = 'Mehr anzeigen'; z.onclick = () => { z.disabled = true; more(4); }; el.append(z); } };
    more(3);
  }
  function halt() { if (!play) return; clearTimeout(play); play = null; engine.stopAll('auto'); face(); }
  const face = () => { const b = q('[data-a=play]'); if (b) b.innerHTML = `${ico(play ? 'stop' : 'play')} <span>${play ? 'Stopp' : 'Anhören'}</span>`; };
  async function listen() {
    if (play) { halt(); return; } if (!R) return; const sc = R.sc; play = setTimeout(() => {}, 1e6); face(); await engine.init();
    const names = sc.parts.flatMap((p) => p.staves.map(() => p.name)), snd = names.map((n) => (sc.sound === 'auto' || /klavier/i.test(n) ? soundFor(n) : null)); await engine.ensure([...snd, engine.instrument].filter((x) => x && x !== 'grand')); if (!play) return;
    const L = layout(sc), perf = perform(sc, { L, order: playOrder(sc, L.nMeas), from: 0, to: Infinity, use: () => true, chordTones }), t0 = engine.now + 0.12;
    perf.notes.forEach((n) => { const [v, x] = voiced(n); if (snd[n.gi]) engine.playNoteAs(snd[n.gi], n.m, v, t0 + n.t, n.dur, x); else engine.playNote(n.m, v, t0 + n.t, n.dur, x); });
    clearTimeout(play); play = setTimeout(halt, (perf.total + 0.4) * 1000);
  }
  box.onclick = (e) => {
    const t = e.target.closest('[data-t]'), c = e.target.closest('[data-c]'), s = e.target.closest('[data-s]'), a = e.target.closest('button[data-a]');
    if (t) { S().target = t.dataset.t; H.save(); make(); if (innerWidth <= 860) q('.ar-pre').scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (c) { pick = +c.dataset.c === pick ? -1 : +c.dataset.c; chords(); return; }
    if (s) { setChord({ ...q('.ar-pick').list[+s.dataset.s].ch }); return; }
    if (!a) return; const k = a.dataset.a; if (k === 'open') { halt(); H.open(); } if (k === 'play') listen(); if (k === 'ok' && R) { halt(); H.create(R.sc); }
  };
  box.onchange = (e) => {
    const a = e.target.dataset.a, v = e.target.value, s = S(); if (!a) return;
    if (a === 'doc') { load(v); return; }
    if (a === 'own') { const ch = parseChord(v, H.naming()); if (!ch) toast('Diesen Akkord kenne ich nicht. Zum Beispiel: C, Am, G7, F/A', 2600); else setChord(ch); return; }
    if (a === 'keep') o.keep = e.target.checked; else if (a === 'semi') o.semi = v === 'auto' ? v : +v; else if (a === 'mel') { o.mel = v; think(); return; } else if (a === 'per') { if (!v) return; o.fresh = v !== 'src'; if (o.fresh) o.per = v; pick = -1; think(); return; } else if (a === 'solo') s.solo = +v; else s[a] = v;
    H.save(); make();
  };
  return { show: (id, target) => { if (target && TARGETS[target]) { S().target = target; stamp = ''; } return load(id || H.active()); }, halt, state: () => ({ R, P, o, src }) };
}
