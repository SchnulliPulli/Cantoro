// The page "Arrangieren" (Tools): choose for whom, everything else is suggested and can be changed step by step.
import { layout } from './editor.js';
import { TARGETS, targetOf, SOLOS, STYLE, TEXTURE, HARMONY, FORMS, ENDS, RECIPES, hasStyle, plan, arrange, canKeep } from './arrange.js';
import { suggestChords, parseChord, chordLabel, chordTones, transposeScore } from './compose.js';
import { perform, voiced } from './express.js';
import { playOrder } from './navorder.js';
import { soundFor } from './sounds.js';
import { arrMap, tile, badge, COLS } from './arrmap.js';

const GROUPS = ['Chor', 'Klavier', 'Ensemble', 'Orchester'], FROM = { symbole: 'aus den Akkordsymbolen des Stücks', noten: 'aus den Stimmen des Stücks gelesen', choral: 'wie in einem Bach-Choral, je Schlag ein eigener', neu: 'passend zur Melodie gefunden' };
/** H: { box, engine, ico, esc, toast, docs(), read(id), active(), open(), create(sc), naming(), keyName(fifths, mode), settings, save } */
export function setupArrange(H) {
  const { box, engine, ico, esc, toast } = H; let doc = null, src = null, P = null, R = null, run = 0, pick = -1, play = null, o = {}, stamp = '', at = 0, tab = '', V = null, follow = true, rate = 1, sys = [], secOn = null; const mute = new Set();
  box.innerHTML = `<div class="ar"><div class="ar-side"><section class="card ar-src"><label>Stück <select data-a="doc"></select></label><button class="btn" data-a="open" title="Anderes Stück öffnen" aria-label="Anderes Stück öffnen">${ico('folder')} <span>Anderes Stück</span></button></section><section class="card ar-to"></section><section class="card ar-set"></section></div>
    <section class="card ar-pre"><div class="ar-top"><div class="ar-h"><button class="btn ar-ib ar-sb" data-a="side" title="Auswahl links ein- und ausblenden" aria-label="Auswahl links ein- und ausblenden">${ico('sliders')}</button><button class="btn ar-ib" data-a="start" title="Zum Anfang (Pos1)" aria-label="Zum Anfang">${ico('prev')}</button><button class="btn primary ar-play" data-a="play" title="Abspielen ab dem Cursor (Leertaste)"></button><span class="ar-tp"><button data-a="slow" title="Langsamer" aria-label="Langsamer">−</button><b></b><button data-a="fast" title="Schneller" aria-label="Schneller">+</button></span><span class="ar-pos"></span><i></i><button class="btn primary" data-a="ok" title="Als neues Stück anlegen">${ico('check')} <span>Als neues Stück</span><em>Anlegen</em></button></div>
      <div class="ar-map"></div></div><div class="ar-tex hidden"></div><div class="ar-ln"><div class="ar-mix" role="group" aria-label="Stimmen"></div><div class="ar-var"><button class="btn" data-a="dice" title="Gleiche Einstellungen, andere Lösung">${ico('spark')} Andere Fassung</button><button class="btn" data-a="undice" title="Vorige Fassung">${ico('undo')} Vorige</button></div></div><p class="muted small ar-n"></p><div class="ar-pic" aria-label="Noten. Antippen setzt den Cursor"></div></section></div>`;
  const map = arrMap(box.querySelector('.ar-map'), { esc, seek: (t) => seek(t, !!play || wide()), section: (x) => { if (x.i == null) { seek(x.a); return; } secOn = secOn === x.i ? null : x.i; paintMap(); if (secOn != null && !play) { at = x.a; place(wide()); } } });
  const wide = () => getComputedStyle(q('.ar-pic')).overflowY === 'auto'; // the notes have a window of their own, else the whole page scrolls
  if (H.settings.arrBar === 0) box.firstElementChild.classList.add('noside');
  const q = (s) => box.querySelector(s), S = () => { const s = (H.settings.arr = H.settings.arr || { target: 'satb' }); if (!s.harm) Object.assign(s, RECIPES.classic[1], { form: 'auto', rec: '' }); return s; };
  async function load(id, force) {
     doc = id; let sc = null; try { sc = await H.read(id); } catch (e) { console.warn('Arrangieren:', e); } if (doc !== id) return;
    const sig = id + ':' + (sc ? JSON.stringify(sc.parts).length + ':' + sc.fifths + sc.beats + sc.beatType + (sc.pickup || 0) + (sc.title || '') : ''); if (sig === stamp && !force) { docs(); return; } stamp = sig; halt(); at = 0; q('.ar-pic').scrollTop = 0; secOn = null; mute.clear(); rate = 1;
    src = sc ? JSON.parse(JSON.stringify(sc)) : null; o = { mel: null, per: 'auto', fresh: false, semi: 'auto', keep: true, chords: null, tex: {}, passes: 1, lift: 0, seed: 1 }; pick = -1; docs(); think();
  }
  // a hymn tune for a choir in a classical sound gets its chords the way the old masters set them
  const hymn = () => { const s = S(), Z = targetOf(s.target) || {}; return !!Z.v && Z.v.length > 2 && !Z.lead && Z.g !== 'Klavier' && !/pop|jazz/.test(s.harm); }, stale = () => P && o.per === 'auto' && /neu|choral/.test(P.from) && !(o.chords || []).some((c) => c.own) && (P.from === 'choral') !== hymn();
  const docs = () => { const s = q('[data-a=doc]'); s.innerHTML = H.docs().map(([id, t]) => `<option value="${id}">${esc(t)}</option>`).join(''); s.value = doc; };
  function think() { try { P = src ? plan(src, { ...o, choral: hymn() }) : null; } catch (e) { console.warn('Arrangieren:', e); P = null; } o.chords = P ? P.chords.map((c) => ({ ...c, ch: { ...c.ch } })) : null; make(); }
  const again2 = () => (stale() ? think() : make());
  function make() {
    const on = !!play, t = now(); halt(); const s = S(); if (!targetOf(s.target)) s.target = 'satb'; R = null; if (P) try { R = arrange(src, { ...s, ...o, plan: P }); } catch (e) { console.warn('Arrangieren:', e); }
    ready(); at = V ? Math.min(t, V.end - 1) : 0; show(); if (on && R) listen(); // goes on at the same place with the new version
  }
  const cards = () => { const s = S(), g = tab || targetOf(s.target).g; q('.ar-to').innerHTML = `<div class="ar-gs" role="tablist" aria-label="Für wen?">${GROUPS.map((x) => `<button role="tab" data-g="${x}" aria-selected="${x === g}" class="${x === g ? 'on' : ''}">${x}</button>`).join('')}</div><div class="ar-cards">${Object.keys(TARGETS).filter((k) => targetOf(k).g === g).map((k) => `<button data-t="${k}" class="${k === s.target ? 'on' : ''}" aria-pressed="${k === s.target}">${badge(targetOf(k))}<span>${esc(targetOf(k).name)}<small>${esc(targetOf(k).sub)}</small></span></button>`).join('')}</div>`; };
  // everything about the new score that the picture, the cursor and the player need
  function ready() {
    V = null; if (!R) return; const sc = R.sc, L = layout(sc), end = L.mStart[L.nMeas - 1] + L.mLen[L.nMeas - 1], notes = [], names = sc.parts.flatMap((p) => p.staves.map((_, i) => p.name + (p.staves.length > 1 ? (i ? ' links' : ' rechts') : ''))); let perf = null;
    L.pv.forEach((byStaff) => byStaff.forEach((l, gi) => l.forEach((x) => { if (x.e.rest || x.e.gr) return; for (const n of x.e.n) notes.push({ t: x.t, len: x.len, m: n.m, gi }); })));
    try { perf = perform(sc, { L, order: playOrder(sc, L.nMeas), from: 0, to: Infinity, use: () => true, chordTones }); } catch (e) { console.warn('Arrangieren:', e); }
    const pos = perf ? perf.pos.slice().sort((x, y) => x[0] - y[0]) : [], all = perf ? perf.notes.slice().sort((x, y) => x.t - y.t) : []; V = { sc, L, end, notes, names, pos, all, total: perf ? perf.total : 0 }; [...mute].forEach((g) => { if (g >= names.length) mute.delete(g); });
  }
  const barNo = (m) => (R.sc.pickup ? m : m + 1), secName = (x) => (x.kind === 'intro' ? 'Vorspiel' : x.kind === 'end' ? (x.amen ? 'Amen' : 'Schluss') : x.tex ? (x.tex === 'orig' ? 'Original' : TEXTURE[x.tex][0]) : x.style || targetOf(S().target).left || targetOf(S().target).piano || targetOf(S().target).band ? STYLE[x.style || S().style || 'calm'].split(',')[0] : 'Teil ' + (x.i + 1));
  function paintMap() {
    if (!V) return; const Z = targetOf(S().target), sc = R.sc, L = V.L, secs = R.sections.map((x) => ({ a: x.a, b: x.b, i: x.i, name: secName(x), title: x.kind === 'part' ? `${secName(x)} (antippen zum Ändern)` : secName(x), tone: x.kind !== 'part' ? 0 : 1 + (x.dyn || 0) }));
    map.set({ end: V.end, bars: L.mStart.slice(0, L.nMeas), nos: L.mStart.slice(0, L.nMeas).map((_, m) => barNo(m)), notes: V.notes, chords: (R.chords || []).map((c) => ({ t: c.t, name: chordLabel(c.ch, L.mKey[L.measAt(Math.min(V.end - 1, c.t + 0.01))] || 0, H.naming()) })).filter((c, i, a) => !i || c.name !== a[i - 1].name), secs, mute, sel: secOn }); map.cursor(at);
    q('.ar-mix').innerHTML = V.names.length > 1 ? V.names.map((n, i) => `<button data-v="${i}" class="${mute.has(i) ? 'off' : ''}" aria-pressed="${!mute.has(i)}" title="${mute.has(i) ? 'Wieder mitspielen' : 'Stumm schalten'}. Doppelt tippen: nur diese Stimme"><i style="background:${COLS[i % COLS.length]}"></i>${esc(n)}</button>`).join('') : '';
    // the chosen section: how it is set
    const x = R.sections.find((y) => y.kind === 'part' && y.i === secOn), t = q('.ar-tex'), acc = hasStyle(S().target); t.classList.toggle('hidden', !x || Z.simple || !(Z.v || acc)); if (!x) return; const can = canKeep(src, S().target), own = o.tex[x.i] || '';
    const list = Z.v ? [...(can ? [['orig', 'Wie im Original', '']] : []), ...Object.entries(TEXTURE).filter(([k]) => !(Z.lead && k === 'tenor') && !(Z.v.length < 3 && k === 'two')).map(([k, [n, u]]) => [k, n, u])] : Object.entries(STYLE).map(([k, n]) => [k, n.split(',')[0], n.split(', ')[1] || '']), used = Z.v ? x.tex : x.style;
    t.innerHTML = `<div class="ar-th"><b>${R.passes > 1 ? `Strophe ${x.pass + 1}, ` : ''}Takt ${barNo(L.measAt(x.a + 0.01)) || 'Auftakt'} bis ${barNo(L.measAt(x.b - 0.01))}</b>${own ? '<button class="btn ghost" data-x="">Nach dem Aufbau</button>' : ''}<button class="btn ghost ar-ib" data-a="notex" aria-label="Schließen">${ico('x')}</button></div><div class="ar-tiles">${list.map(([k, n, u]) => `<button data-x="${k}" class="${k === used ? 'on' : ''}" aria-pressed="${k === used}" title="${esc(u)}">${tile(k, !Z.v)}<span>${esc(n)}</span></button>`).join('')}</div>`;
  }
  function show() {
    const s = S(), Z = targetOf(s.target); cards(); q('.ar-pre').classList.toggle('leer', !P); q('.ar-pre').classList.toggle('none', !R);
    if (!P) { q('.ar-n').textContent = 'In diesem Stück stehen noch keine Noten. Wähle oben ein anderes Stück.'; q('.ar-pic').innerHTML = ''; q('.ar-set').innerHTML = ''; q('.ar-set').classList.add('hidden'); return; }
    q('.ar-set').classList.remove('hidden');
    const key = R ? H.keyName(R.sc.fifths, R.sc.mode) : '', old = H.keyName(src.fifths || 0, src.mode), note = [];
    if (R) { note.push(R.semi ? `Von ${old} nach ${key} transponiert, damit es gut liegt.` : `Tonart bleibt ${key}.`.replace('..', '.')); if (R.keep || R.form === 'orig') note.push('Die vorhandenen Stimmen sind übernommen.'); if (R.notes && R.notes.length) note.push(R.notes.join(', ').replace(/^./, (c) => c.toUpperCase()) + '.'); if (R.out) note.push(`${R.out} ${R.out === 1 ? 'Ton liegt' : 'Töne liegen'} außerhalb des Umfangs.`); if (R.issues && R.form !== 'orig') note.push(`${R.issues} ${R.issues === 1 ? 'Parallele' : 'Parallelen'} bitte im Satz-Check ansehen.`); }
    const opt = (list, v) => list.map(([k, t]) => `<option value="${k}"${String(k) === String(v) ? ' selected' : ''}>${esc(t)}</option>`).join(''), row = (t, h) => `<label class="ar-row"><span>${t}</span>${h}</label>`, sel = (a, l, v) => `<select data-a="${a}">${opt(l, v)}</select>`, ent = (x) => Object.entries(x), chip = (a, k, t, on) => `<button class="chip${on ? ' on' : ''}" data-${a}="${k}" aria-pressed="${!!on}">${esc(t)}</button>`;
    const can = canKeep(src, s.target), kept = can && !Z.v && o.keep !== false, free = !kept, orig = R && R.form === 'orig', only = orig && R.sections.every((x) => x.kind !== 'part' || x.tex === 'orig'), dice = free && !Z.simple && !only, bars = P.L.nMeas, long = R && R.jumps;
    q('.ar-n').textContent = R ? note.join(' ') : 'Das ließ sich nicht umsetzen. Bitte eine andere Melodie oder Besetzung wählen.'; if (!R) q('.ar-pic').innerHTML = ''; q('[data-a=dice]').classList.toggle('hidden', !dice); q('[data-a=undice]').classList.toggle('hidden', !dice || o.seed < 2); paintMap(); face();
    const keys = [['auto', 'automatisch passend']]; for (let k = -6; k <= 6; k++) { const t = { fifths: src.fifths || 0, parts: [] }; if (k) transposeScore(t, k); keys.push([k, `${H.keyName(t.fifths, src.mode)}${k ? ` (${k > 0 ? '+' : '−'}${Math.abs(k)})` : ' (wie das Original)'}`]); }
    const styles = ent(STYLE), acc = hasStyle(s.target), dflt = Z.left ? 'arpeggio' : 'calm';
    const form = [['auto', can && Z.v ? 'Wie im Original' : 'Durchgehend gleich'], ...ent(FORMS).filter(([k]) => k !== 'orig' && (k !== 'same' || (can && Z.v)))];
    q('.ar-set').innerHTML = `<h3>Anpassen</h3>
      ${free && !Z.simple && s.target !== 'lead' ? `<div class="ar-rec" role="group" aria-label="Stil">${ent(RECIPES).map(([k, [t]]) => chip('rec', k, t, s.rec === k)).join('')}</div>` : ''}
      <div class="ar-rows">${can && !Z.v ? `<label class="sw"><input type="checkbox" data-a="keep"${o.keep !== false ? ' checked' : ''}><span>Vorhandene Stimmen übernehmen</span></label>` : ''}${row('Melodie', sel('mel', P.list.map((m) => [m.gi + ':' + m.v, m.name]), P.mel))}${row('Tonart', sel('semi', keys, o.semi))}${Z.solo ? row('Instrument', sel('solo', SOLOS.map((x, i) => [i, x[0]]), s.solo || 0)) : ''}</div>
      ${free ? `<h4>Aufbau</h4><div class="ar-rows">${Z.v || acc ? row('Verlauf', sel('form', form, form.some(([k]) => k === s.form) ? s.form : 'auto')) : ''}${long ? '' : row('Strophen', sel('passes', [[1, 'einmal'], [2, 'zwei'], [3, 'drei'], [4, 'vier']], o.passes))}${o.passes > 1 && !long ? row('Letzte Strophe', sel('lift', [[0, 'gleiche Tonart'], [1, 'einen Halbton höher'], [2, 'einen Ganzton höher']], o.lift)) : ''}${(Z.piano || Z.band) && !long && bars >= 6 ? row('Vorspiel', sel('intro', [['', 'ohne'], ...(bars >= 12 ? [[2, '2 Takte'], [4, '4 Takte']] : [[2, '2 Takte']])], s.intro ? (s.intro === true ? (bars >= 12 ? 4 : 2) : s.intro) : '')) : ''}${row('Schluss', sel('end', ent(ENDS).filter(([k]) => !long || k === 'plain' || k === 'rit'), s.end))}</div>
      ${R && R.sections.some((x) => x.kind === 'part') && (Z.v || acc) && !Z.simple ? '<p class="muted small">Einzelne Abschnitte: oben im Bild den farbigen Block antippen.</p>' : ''}` : ''}
      ${free && !only && !Z.simple ? `<h4>Klang</h4><div class="ar-rows">${row('Harmonik', sel('harm', ent(HARMONY), s.harm))}${Z.v ? row('Bewegung', sel('move', [[0, 'keine, alle zusammen'], [0.35, 'wenig'], [0.6, 'mittel'], [0.8, 'viel']], [0, 0.35, 0.6, 0.8].reduce((a, x) => (Math.abs(x - s.move) < Math.abs(a - s.move) ? x : a)))) : ''}${acc ? row('Begleitung', sel('style', Z.piano === 'double' ? [['', 'Klavier spielt die Stimmen mit'], ...styles] : styles, Z.piano === 'double' ? s.style || '' : s.style || dflt)) : ''}${Z.left && !Z.simple ? row('Rechte Hand', sel('thick', [['single', 'nur Melodie'], ['third', 'Terzen und Sexten'], ['chord', 'Melodie mit Akkordtönen'], ['full', 'voll, mit Oktaven']], s.thick || 'chord')) : ''}${Z.symbols ? '' : `<label class="sw"><input type="checkbox" data-a="symbols"${s.symbols ? ' checked' : ''}><span>Akkordsymbole dazuschreiben</span></label>`}</div>` : ''}${free && !only ? `<div class="ar-ch"><h4>Akkorde</h4><p class="muted small">${FROM[P.from][0].toUpperCase() + FROM[P.from].slice(1)}. Tippe einen an, um ihn zu ändern.${s.harm && s.harm !== 'plain' && !Z.simple ? ' Zwischenakkorde kommen beim Setzen dazu, deine eigenen bleiben.' : ''}</p>${row('Neu finden', sel('per', [['', 'so lassen'], ['measure', '1 Akkord je Takt'], ['half', '2 je Takt'], ['beat', 'je Schlag'], ['choral', 'wie ein Choral'], ...(/neu|choral/.test(P.from) && o.fresh ? [['src', 'wie im Stück']] : [])], ''))}<div class="ar-bars"></div><div class="ar-pick hidden"></div></div>` : ''}`;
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
  async function setChord(ch) { o.chords[pick].ch = ch; o.chords[pick].own = true; const y = q('.ar-bars').scrollTop, n = pick; await engine.init(); engine.stopAll('auto'); chordTones(ch).forEach((m) => engine.playNote(m, 0.6, engine.now + 0.02, 1.1)); make(); pick = n; chords(); q('.ar-bars').scrollTop = y; }
  // the new score line by line; the next lines are drawn as soon as they are needed. The old ones stay until the new ones are there
  let more = null, want = 0, eye = null;
  async function draw() {
    const el = q('.ar-pic'), id = ++run; if (eye) eye.disconnect(); if (!R || !V) return; const { draw: D } = await import('./scancmp.js'), sc = R.sc, n = V.L.nMeas, step = el.clientWidth < 520 ? 2 : el.clientWidth < 640 ? 3 : 4, tall = !wide() ? 1e4 : box.clientHeight < 480 ? box.clientHeight - 150 : el.clientHeight - 14, tail = document.createElement('p'); let m = 0, busy = false, first = true, seen = true; const list = []; want = V.L.measAt(at); tail.className = 'ar-tail';
    more = async () => {
      if (busy) return; busy = true;
      while (m < n && (seen || m <= want) && id === run) {
        const m0 = m, m1 = Math.min(n, m + step) - 1, r = await D(sc, m0, m1).catch((e) => (console.warn('Vorschau:', e), null)); if (id !== run || !el.isConnected) return; m = m1 + 1; if (!r) continue;
        const d = document.createElement('div'); d.className = 'ar-sy'; d.style.aspectRatio = `${r.w} / ${r.h}`; d.style.width = Math.min(100, (r.w * 0.95 / el.clientWidth) * 100, tall > 110 ? (tall * r.w / r.h / el.clientWidth) * 100 : 100) + '%'; /* a whole system fits into the window */ d.append(r.svg); if (first) { el.replaceChildren(tail); sys = list; first = false; } el.insertBefore(d, tail); list.push({ d, r, m0, m1 }); eye.observe(tail); place(false);
        await new Promise((ok) => setTimeout(ok, 0)); const b = tail.getBoundingClientRect(); seen = b.height + b.width > 0 && b.top < innerHeight + 500;
      }
      busy = false; if (m >= n) { eye.disconnect(); tail.remove(); }
    };
    eye = new IntersectionObserver((E) => { seen = E[E.length - 1].isIntersecting; if (seen) more(); }, { rootMargin: '500px' }); more();
  }
  // ----- the cursor: where it stands in the notes and in the picture above -----
  const place = (go) => {
    if (!V) return; const L = V.L, m = L.measAt(Math.min(at, V.end - 1)), y = sys.find((x) => m >= x.m0 && m <= x.m1), p = q('.ar-pos'); map.cursor(at, go); { const b = Math.floor((at - L.mStart[m]) / (192 / (L.mTime[m] || [4, 4])[1])) + 1, t = `${barNo(m) ? 'T. ' + barNo(m) : 'Auftakt'} · ${b}`; if (p.textContent !== t) p.textContent = t; }
    let c = q('.ar-cur'); if (!y) { if (c) c.remove(); if (more && m > want) { want = m; more(); } return; } if (!c || c.parentNode !== y.d) { if (c) c.remove(); c = document.createElement('i'); c.className = 'ar-cur'; y.d.append(c); if (go && follow) look(y.d); }
    const k = m - y.m0, B = y.r.bars[k], l = [...(y.r.pts[k] || [])], off = at - L.mStart[m]; if (!B) return; if (!l.length) l.push([0, B[0]]); l.push([L.mLen[m], B[1]]); let i = 0; while (i < l.length - 2 && l[i + 1][0] <= off + 0.01) i++; const [a, x] = l[i], [b, z] = l[i + 1]; c.style.left = (off <= a ? x : x + (z - x) * Math.min(1, (off - a) / Math.max(1, b - a))) * 100 + '%';
    if (m + 6 > want) { want = m + 6; if (more) more(); }
  };
  function look(d) {
    const own = wide(), w = own ? q('.ar-pic') : box, W = w.getBoundingClientRect(), r = d.getBoundingClientRect(), t = own ? W.top + 6 : q('.ar-top').getBoundingClientRect().height + W.top + 6; if (r.top >= t - 2 && r.bottom <= Math.min(W.bottom, innerHeight) + 2) return;
    w.scrollTo({ top: w.scrollTop + r.top - t, behavior: r.top < t || r.top > t + W.height * 1.5 ? 'auto' : 'smooth' });
  }
  for (const e of ['wheel', 'touchmove']) box.addEventListener(e, (x) => { if (play && !x.target.closest('.ar-map')) follow = false; }, { passive: true }); // looked at by hand: the page stays where it is
  q('.ar-pic').onclick = (e) => {
    const y = sys.find((x) => x.d.contains(e.target)); if (!y || !V) return; const r = y.d.getBoundingClientRect(), x = (e.clientX - r.left) / r.width; let best = null;
    y.r.bars.forEach((b, k) => { if (!b) return; for (const [t, a] of y.r.pts[k] || []) { const d = Math.abs(a + 0.008 - x) + (x < b[0] || x > b[1] ? 0.05 : 0); if (!best || d < best[0]) best = [d, V.L.mStart[y.m0 + k] + t]; } }); if (best) seek(best[1]);
  };
  function seek(t, go = true) { if (!V) return; const L = V.L, m = L.measAt(Math.min(t, V.end - 1)); let b = L.mStart[m]; for (const n of V.notes) if (n.t <= t + 1 && n.t > b) b = n.t; const on = !!play; if (on) halt(); at = b; follow = true; place(go); if (on) listen(); }
  // ----- playing -----
  const secAt = (t) => { const p = V.pos.find((x) => x[1] >= t - 0.5); return p ? p[0] : 0; };
  function now() { return at; }
  function halt() { if (!play) return; clearTimeout(play.timer); cancelAnimationFrame(play.raf); play = null; engine.stopAll('auto'); face(); }
  const face = () => { const b = q('[data-a=play]'); b.innerHTML = `${ico(play ? 'pause' : 'play')} <span>${play ? 'Pause' : 'Abspielen'}</span>`; b.setAttribute('aria-pressed', !!play); box.firstElementChild.classList.toggle('run', !!play); q('.ar-tp b').textContent = R ? Math.round((R.sc.tempo || 90) * rate) : ''; };
  async function listen() {
    if (play) { halt(); return; } if (!V || !V.all.length) return; if (at >= V.end - 2) at = 0; const X = (play = { timer: 0, raf: 0 }), W = V, sc = W.sc; face(); await engine.init();
    const st = sc.parts.flatMap((p) => p.staves), names = sc.parts.flatMap((p) => p.staves.map(() => p.name)), snd = names.map((n, i) => st[i].snd || (sc.sound === 'auto' || /klavier/i.test(n) ? soundFor(n) : null)); await engine.ensure([...snd, engine.instrument].filter((x) => x && x !== 'grand')); if (play !== X) return;
    // only the next seconds are handed over: thousands of notes at once would block a phone
    const s0 = secAt(at), k = 1 / rate, t0 = engine.now + 0.12, all = W.all, pos = W.pos; let i = all.findIndex((n) => n.t >= s0 - 0.03), j = Math.max(0, pos.findIndex((p) => p[0] >= s0 - 0.001)); if (i < 0) i = all.length;
    const one = (n) => { if (mute.has(n.gi)) return; const [v, x] = voiced(n), t = t0 + (n.t - s0) * k, d = n.dur * k; if (snd[n.gi]) engine.playNoteAs(snd[n.gi], n.m, v, Math.max(engine.now, t), d, x); else engine.playNote(n.m, v, Math.max(engine.now, t), d, x); };
    const stop = t0 + (W.total - s0) * k + 0.4, feed = () => { if (play !== X) return; const c = engine.now; while (i < all.length && t0 + (all[i].t - s0) * k < c + 1.6) one(all[i++]); if (i >= all.length && c > stop) { halt(); at = 0; follow = true; place(false); return; } X.timer = setTimeout(feed, 300); };
    const run2 = () => { if (play !== X) return; const s = s0 + (engine.now - t0) / k; while (j < pos.length - 1 && pos[j + 1][0] <= s) j++; const p = pos[j], z = pos[j + 1], L = W.L; if (p && s >= p[0]) { const zt = z && z[1] > p[1] ? z[1] : L.mStart[L.measAt(p[1] + 0.01)] + L.mLen[L.measAt(p[1] + 0.01)], zs = z ? z[0] : W.total; at = Math.min(zt - 0.5, p[1] + (zt - p[1]) * Math.min(1, (s - p[0]) / Math.max(0.01, zs - p[0]))); place(true); } X.raf = requestAnimationFrame(run2); };
    follow = true; { const y = sys.find((x) => x.d.contains(q('.ar-cur'))); if (y) look(y.d); } feed(); run2();
  }
  const again = (f) => { const on = !!play; halt(); f(); face(); if (on) listen(); };
  let v2 = {};
  box.onclick = (e) => {
    const t = e.target.closest('[data-t]'), c = e.target.closest('[data-c]'), s = e.target.closest('[data-s]'), rc = e.target.closest('[data-rec]'), a = e.target.closest('button[data-a]'), g = e.target.closest('[data-g]'), v = e.target.closest('[data-v]'), x = e.target.closest('[data-x]');
    if (g) { tab = g.dataset.g; cards(); return; }
    if (v) { const i = +v.dataset.v, n = V.names.length, fast = Date.now() - (v2.at || 0) < 350 && v2.i === i; v2 = { at: Date.now(), i, was: fast ? v2.was : mute.size === n - 1 && !mute.has(i) }; again(() => { if (fast) { mute.clear(); if (!v2.was) for (let k = 0; k < n; k++) if (k !== i) mute.add(k); } else if (mute.has(i)) mute.delete(i); else mute.add(i); }); paintMap(); return; }
    if (x) { if (x.dataset.x) o.tex[secOn] = x.dataset.x; else delete o.tex[secOn]; make(); return; }
    if (t) { S().target = t.dataset.t; tab = ''; secOn = null; o.tex = {}; mute.clear(); H.save(); again2(); if (!wide()) q('.ar-pre').scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (c) { pick = +c.dataset.c === pick ? -1 : +c.dataset.c; chords(); return; }
    if (s) { setChord({ ...q('.ar-pick').list[+s.dataset.s].ch }); return; }
    if (rc) { const x = S(); Object.assign(x, RECIPES[rc.dataset.rec][1], { rec: rc.dataset.rec }); o.tex = {}; H.save(); again2(); return; }
    if (!a) return; const k = a.dataset.a; if (k === 'dice') { o.seed++; make(); } if (k === 'undice') { o.seed = Math.max(1, o.seed - 1); make(); } if (k === 'start') seek(0); if (k === 'side') { H.settings.arrBar = box.firstElementChild.classList.toggle('noside') ? 0 : 1; H.save(); if (!play) draw(); } if (k === 'notex') { secOn = null; paintMap(); } if (k === 'slow' || k === 'fast') again(() => { const b = R ? R.sc.tempo || 90 : 90, n = Math.round(b * rate) + (k === 'fast' ? 4 : -4); rate = Math.max(30, Math.min(260, n)) / b; }); if (k === 'open') { halt(); H.open(); } if (k === 'play') listen(); if (k === 'ok' && R) { halt(); H.create(R.sc); }
  };
  box.onchange = (e) => {
    const a = e.target.dataset.a, v = e.target.value, s = S(); if (!a) return;
    if (a === 'doc') { load(v); return; }
    if (a === 'own') { const ch = parseChord(v, H.naming()); if (!ch) toast('Diesen Akkord kenne ich nicht. Zum Beispiel: C, Am, G7, F/A', 2600); else setChord(ch); return; }
    if (a === 'keep') o.keep = e.target.checked; else if (a === 'semi') o.semi = v === 'auto' ? v : +v; else if (a === 'mel') { o.mel = v; think(); return; } else if (a === 'per') { if (!v) return; o.fresh = v !== 'src'; o.per = o.fresh ? v : 'auto'; pick = -1; think(); return; } else if (a === 'solo') s.solo = +v; else if (a === 'passes' || a === 'lift') { o[a] = +v; o.tex = {}; } else if (a === 'symbols') s.symbols = e.target.checked; else { s[a] = a === 'move' || (a === 'intro' && v) ? +v : v; s.rec = ''; if (a === 'form') o.tex = {}; }
    H.save(); again2();
  };
  return { show: (id, target) => { if (target && TARGETS[target]) { S().target = target; stamp = ''; } return load(id || H.active()); }, halt, key(e) { if (e.ctrlKey || e.altKey || e.metaKey || !V) return false; const c = e.code; if (c === 'Space') { if (!e.repeat) listen(); return true; } if (c === 'Home') { seek(0); return true; } if (c === 'ArrowLeft' || c === 'ArrowRight') { const L = V.L, m = L.measAt(Math.min(at, V.end - 1)), k = c === 'ArrowRight' ? m + 1 : at > L.mStart[m] + 24 ? m : m - 1; seek(L.mStart[Math.max(0, Math.min(L.nMeas - 1, k))]); return true; } return false; }, state: () => ({ R, P, o, src, at, playing: !!play, V, drawn: sys.length }) };
}
