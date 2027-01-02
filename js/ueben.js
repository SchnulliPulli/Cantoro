// The practice options in two sizes: "Einfach" = ready-made ways to practise, "Profi" = every single setting.

import { LEVELS } from './mitsing.js';

const SPEED = [[60, 'langsam'], [80, 'gemütlich'], [100, 'Original']];
export function setupUeben({ root, score, settings, save, mit, ico, esc, toast, setMode, setTempo, tempo, setLoop, worst, bar, check, start, fit, float, done, easy: lite = () => false }) {
  const $ = (q) => root.querySelector(q), head = $('.opts-head'); let on = '', tick = 0; const bar0 = $('.opts-head').closest('.score-toolbar'), row = bar0.querySelector('.row.main');
  const how = document.createElement('div'); how.className = 'ue-how'; how.setAttribute('role', 'tablist'); how.innerHTML = '<button role="tab" data-h="easy">Einfach</button><button role="tab" data-h="pro">Profi</button>'; 
  const simple = () => lite() || settings.ueHow !== 'pro';
  /** the switch stands beside the play controls where there is room, otherwise in the head of the options */
  function place() { const side = document.getElementById('app').classList.contains('side'), wide = side || (!simple() && row.clientWidth >= 620); bar0.classList.toggle('ue-wide', wide); if (side) { if (how.nextElementSibling !== root) root.before(how); } else if (wide) { if (how.parentElement !== row) row.insertBefore(how, row.querySelector('#moreBtn')); } else if (how.parentElement !== head) head.querySelector('b').after(how); }
  addEventListener('resize', () => setTimeout(place, 0)); new ResizeObserver(place).observe(row);
  const ez = document.createElement('div'); ez.className = 'opt-card wide ez'; head.after(ez); const pro = $('[data-sec=sing] .ue-b'); pro.classList.add('ue-mit');
  // Profi: one line per topic with what is set now; one topic is open at a time
  const el = (id) => document.getElementById(id), chosen = (id) => { const s = el(id), o = s && s.selectedOptions[0]; return o ? o.textContent.trim() : ''; };
  const NOW = {
    sing: () => (score.mode === 'sing' ? SUNG.find(([k]) => k === sung())[2] : 'aus'),
    voice: () => [...root.querySelectorAll('#practiceStaves .on')].map((x) => x.textContent.trim()).join(', ') || 'keine',
    time: () => [['countIn', 'an'], ['metroScore', 'Metronom']].filter(([i]) => el(i).checked).map((x) => x[1]).join(', ') || 'aus',
    loop: () => (el('loopOn').checked ? `Takt ${el('loopA').value}–${el('loopB').value}` : 'aus'),
    sound: () => (el('exOn').checked ? chosen('exHuman') : 'aus'), acc: () => chosen('accStyle'), key: () => { const n = +el('scoreTranspose').value; return el('scoreKey').textContent + (n ? ` (${n > 0 ? '+' : ''}${n})` : ''); }, out: () => 'PDF, Audio',
  };
  const secs = [...root.querySelectorAll('.ue-sec')];
  function heads() { for (const s of secs) { const k = s.dataset.sec, now = s.querySelector('.ue-now'), t = NOW[k]() || ''; if (now.textContent !== t) now.textContent = t; now.classList.toggle('off', t === 'aus' || t === 'Aus' || k === 'out'); } }
  function openSec(k) { for (const s of secs) { const o = s.dataset.sec === k; s.classList.toggle('open', o); s.querySelector('.ue-h').setAttribute('aria-expanded', o); } }
  for (const s of secs) s.querySelector('.ue-h').onclick = () => { const o = !s.classList.contains('open'); openSec(o ? s.dataset.sec : ''); settings.ueSec = o ? s.dataset.sec : ''; save(); if (o) s.scrollIntoView({ block: s.offsetHeight > innerHeight * .5 ? 'start' : 'nearest' }); };
  root.addEventListener('click', () => setTimeout(heads, 60)); root.addEventListener('change', () => setTimeout(heads, 60));

  const base = (o) => { score.lead = !!o.lead; setLoop(null); check('adaptive', false); check('speedUp', false); setTempo(o.tempo); if (o.sing) mit.set(o.sing); setMode(o.mode); };
  const PRE = {
    hear: ['headphones', 'Anhören', 'Alles spielt, du hörst zu', () => base({ mode: 'listen', tempo: 100 })],
    learn: ['ear', 'Meine Stimme lernen', 'Deine Stimme laut, der Rest leise', () => { mit.aim(); base({ mode: 'listen', tempo: 80, lead: true }); }],
    help: ['mic', 'Mitsingen', 'Deine Stimme führt laut, Cantoro hört dir zu', () => base({ mode: 'sing', tempo: 80, sing: { own: 1.3, oct: true, lane: true, paint: true } })],
    solo: ['sing', 'Ohne Hilfe singen', 'Nur die anderen spielen, Cantoro hört dir zu', () => base({ mode: 'sing', tempo: 100, sing: { own: 0, oct: true, lane: true, paint: true } })],
    spot: ['repeat', 'Schwere Stelle', 'Kurze Schleife, wird von selbst schneller', () => { const w = worst(), a = w ? w[0] : bar(), b = w ? w[1] : Math.min(score.measureCount, a + 3); part(a, b); }],
    wait: ['piano', 'Ton für Ton', 'Die Noten warten auf deine Taste', () => base({ mode: 'wait', tempo: 100 })],
    conduct: ['baton', 'Dirigieren', 'Du schlägst den Takt, alle folgen dir', () => base({ mode: 'conduct', tempo: 100 })],
    along: ['metro', 'Im Takt', 'Du spielst mit, Treffer werden gezählt', () => base({ mode: 'along', tempo: 80 })],
  };
  function part(a, b) { const m = score.mode === 'listen' ? (mit.voices().some((v) => !v.inst) ? 'sing' : 'along') : score.mode; score.lead = false; setMode(m); setTempo(Math.min(tempo(), 70)); setLoop([a, b]); check('adaptive', true); on = 'spot'; toast(`Schleife Takt ${a}–${b}. Klappt es, wird es schneller.`, 2600); draw(); }
  // from easy to hard; what fits the piece comes first, a beginner sees only that
  const SING = ['learn', 'help', 'solo'], KEYS = ['wait', 'along'];
  function groups() { const V = mit.voices(), sung = V.some((v) => !v.inst); if (lite()) return [['', sung ? ['hear', 'learn', 'help'] : ['hear', ...KEYS]]]; return sung ? [['', ['hear', ...SING, 'spot', 'conduct']], ['Am Klavier', KEYS]] : [['', ['hear', ...KEYS, 'spot', 'conduct']], ['Singen', V.length > 1 ? SING : ['help', 'solo']]]; }
  const card = (k) => { const [i, t, d] = PRE[k]; return `<button data-p="${k}" class="${on === k ? 'on' : ''}" aria-pressed="${on === k}">${ico(i)}<b>${t}</b><small>${d}</small></button>`; };
  const sw = (k, t, v) => `<label class="sw"><input type="checkbox" data-c="${k}"${v ? ' checked' : ''}><span>${t}</span></label>`, sel = (k, l, v) => `<select class="oc-sel" data-s="${k}">${l.map(([x, t]) => `<option value="${esc(x)}"${String(x) === String(v) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  const who = () => { const V = mit.voices(), v = mit.voice(), G = mit.group(), m = G.length > 1; if (!V.length) return ''; return sel('voice', [...(m ? [['*', G.map((x) => x.label).join(' + ')]] : []), ...V.map((x) => [x.k, x.label]), ...(V.length > 1 && !lite() ? [['+', 'Mehrere zusammen …']] : [])], m ? '*' : v && v.k); };
  // Profi: singing with feedback without touching tempo, loop or anything else
  const sung = () => (score.mode !== 'sing' ? 'off' : mit.S.own > 0 ? 'help' : 'solo');
  const SUNG = [['off', 'headphones', 'Aus', 'Nur anhören'], ['help', 'mic', 'Mitsingen', 'Deine Stimme klingt mit'], ['solo', 'sing', 'Ohne Hilfe', 'Nur die anderen spielen']];
  function hearMe(k) { if (k === 'off') { if (score.mode === 'sing') setMode('listen'); } else { const S = mit.S; mit.set({ own: k === 'solo' ? 0 : S.own > 0 ? S.own : 1.3, ...(S.lane || S.paint ? {} : { lane: true, paint: true }) }); score.lead = false; setMode('sing'); } draw(); }
  const lev = () => sel('level', Object.entries(LEVELS).map(([k, l]) => [k, l.name]), LEVELS[mit.S.level] ? mit.S.level : 'leicht'), what = () => (LEVELS[mit.S.level] || LEVELS.leicht).what;
  function draw() {
    const easy = simple(); if (float) float(easy); place(); bar0.classList.toggle('ue-easy', easy); root.classList.toggle('easy', easy); how.querySelectorAll('button').forEach((b) => { const x = (b.dataset.h === 'easy') === easy; b.classList.toggle('on', x); b.setAttribute('aria-selected', x); }); const S = mit.S, now = Math.round(tempo());
    ez.innerHTML = `${mit.voices().length > 1 ? `<label class="ue-who"><span>Meine Stimme</span> ${who()}</label>` : ''}${groups().map(([h, L]) => `${h ? `<div class="ue-grp">${h}</div>` : ''}<div class="ue-pre">${L.map(card).join('')}</div>`).join('')}
      ${lite() ? '' : `<label class="ue-who"><span>Genauigkeit<small>${what()}</small></span> ${lev()}</label>`}
      <div class="ue-line ue-tempo"><span>Tempo</span><div class="ue-seg">${SPEED.map(([v, t]) => `<button data-t="${v}" class="${now === v ? 'on' : ''}">${t}</button>`).join('')}</div></div><div class="ue-line">${sw('countIn', 'Einzählen', score.countIn)}${sw('metroScore', 'Metronom', score.metronome)}</div>${lite() ? '' : `<div class="ue-line ue-out"><button class="mini" data-out="#scoreTransBtn">${ico('sharp')} Transponieren …</button><button class="mini" data-out="#scorePdfBtn">${ico('pdf')} Als PDF speichern …</button><button class="mini" data-out="#planBtn">${ico('repeat')} Übe-Plan …</button></div>`}`;
    pro.innerHTML = `<div class="ue-pre ue-sung" role="group" aria-label="Singen mit Rückmeldung">${SUNG.map(([k, i, t, d]) => `<button data-sung="${k}" class="${sung() === k ? 'on' : ''}" aria-pressed="${sung() === k}">${ico(i)}<b>${t}</b><small>${d}</small></button>`).join('')}</div><small class="muted">Cantoro hört über das Mikrofon zu, zeigt beim Singen deinen Ton neben den Noten und sagt am Ende, was getroffen hat.</small><div class="ue-set"><div class="oc-row"><span>Meine Stimme</span> ${who()}</div><div class="oc-row"><span>Sie spielt</span> ${sel('own', [[0, 'nicht mit'], [0.4, 'leise mit'], [1, 'gleich laut mit'], [1.3, 'lauter als die anderen']], S.own)}</div><div class="oc-row"><span>Bewertung</span> ${sel('level', Object.entries(LEVELS).map(([k, l]) => [k, `${l.name} (± ${l.tol} Cent)`]), S.level)}</div>${sw('oct', 'Andere Oktave zählt auch', S.oct)}${sw('lane', 'Tonspur beim Singen zeigen', S.lane)}${sw('paint', 'Noten nach Ergebnis färben', S.paint)}${sw('echo', 'Lautsprecher aus dem Mikrofon herausrechnen', S.echo)}<div class="oc-row"><span>Verzögerung</span> ${sel('lag', [['', 'automatisch'], ...[0, 40, 80, 120, 160, 200, 250, 300, 400].map((v) => [v, v + ' ms'])], S.lag ?? '')}</div><small class="muted ue-st">${esc(mit.state())}</small></div>`; if (fit) fit();
  }
  how.addEventListener('click', (e) => { const b = e.target.closest('[data-h]'); if (!b) return; const same = (settings.ueHow === 'pro') === (b.dataset.h === 'pro'); settings.ueHow = b.dataset.h; save(); draw(); if (how.parentElement !== head) start(same); });
  root.addEventListener('click', (e) => {
    const h = e.target.closest('[data-sung]'); if (h) { if (score.active) score.pause(); hearMe(h.dataset.sung); return; }
    const b = e.target.closest('.ez button'); if (!b) return; if ('out' in b.dataset) { $(b.dataset.out).click(); return; } const d = b.dataset;
    const was = score.active; if (was && !('t' in d)) score.pause(); if (d.p) { on = d.p; PRE[d.p][3](); draw(); if (done) done(); } else if (d.t) { if (+d.t === 100) { check('adaptive', false); check('speedUp', false); } setTempo(+d.t); draw(); } // original means original: nothing makes it faster or slower
  });
  root.addEventListener('change', (e) => { const x = e.target, k = x.dataset.c || x.dataset.s; if (!k) return; if (k === 'voice') { if (x.value === '+') { draw(); mit.choose(draw); } else if (x.value !== '*') { mit.setVoice(x.value); draw(); } } else if (k === 'countIn' || k === 'metroScore') check(k, x.checked); else mit.set({ [k]: x.type === 'checkbox' ? x.checked : k === 'level' ? x.value : x.value === '' ? null : +x.value }); if (k === 'level') draw(); });
  clearInterval(tick); tick = setInterval(() => { if (root.offsetWidth && !simple()) heads(); const s = pro.querySelector('.ue-st'); if (s && s.offsetWidth) { const t = mit.state(); if (s.textContent !== t) s.textContent = t; } }, 700);
  draw(); openSec(settings.ueSec || ''); return { draw, part, mode: () => { on = ''; score.lead = false; draw(); } };
}
