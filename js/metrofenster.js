// The metronome while a sheet is open (Noten): a small window over the notes. Everything works at once, also while it runs,
// and is remembered with the piece (V.view: bpm, beats, mshow, mstop, click and mt). settings.metroStd: the way for pieces without a choice.
import { canVibrate } from './tools.js';

export const SOUNDS = [['', 'Klick'], ['wood', 'Holz'], ['soft', 'weich'], ['high', 'hell']];
const SUBS = [[1, 'keine'], [2, 'Achtel (2)'], [3, 'Triolen (3)'], [4, 'Sechzehntel (4)']], num = (v, a, b, d) => { const x = Math.round(+v); return x >= a && x <= b ? x : d; };
/** settings as they come from a file or an older version -> only what is allowed */
export function clean(m = {}, beats = 4) {
  const o = m && typeof m === 'object' ? m : {}, t = o.tr || {}, g = o.gap || {}, acc = Array.isArray(o.acc) ? o.acc : [];
  return { sub: num(o.sub, 1, 4, 1), snd: SOUNDS.some((s) => s[0] === o.snd) ? o.snd : '', vol: o.vol >= 0 && o.vol <= 1.6 ? +o.vol : 1, acc: Array.from({ length: beats }, (_, i) => num(acc[i] ?? NaN, 0, 2, i ? 1 : 2)),
    tr: { on: !!t.on, step: num(t.step, 1, 40, 4), every: num(t.every, 1, 64, 4), target: num(t.target, 20, 300, 120) }, gap: { on: !!g.on, play: num(g.play, 1, 32, 2), mute: num(g.mute, 1, 32, 2) } };
}

export function setupMetro({ root, V, metro, bpm, beats, hush, start, settings, save, ico, toast, changed }) {
  const box = document.createElement('div'); box.className = 'dv-run dv-metro hidden'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Metronom einstellen'); root.appendChild(box);
  const std = () => settings.metroStd || {}, mine = () => clean(V.view.mt || std(), beats()), show = () => V.view.mshow ?? std().mshow ?? '', put = (x) => { V.saveView({ mt: { ...mine(), ...x } }); apply(); };
  // hands the settings over to the metronome; it may be running
  function apply() { const m = mine(); metro.setBeats(beats()); metro.accents = m.acc.slice(); metro.subdiv = m.sub; metro.sound = m.snd; metro.vol = m.vol; metro.gap = m.gap; const t = metro.trainer; metro.trainer = m.tr; if (t.on && !m.tr.on && metro.running) metro.setBpm(bpm()); metro.mode(show()); }
  const opt = (L, v) => L.map(([k, t]) => `<option value="${k}"${String(k) === String(v) ? ' selected' : ''}>${t}</option>`).join('');
  function draw() {
    const m = mine(), v = V.view, B = beats(), n = (k, x, a, b, t) => `<input type="number" inputmode="numeric" data-m="${k}" min="${a}" max="${b}" value="${x}" aria-label="${t}">`;
    box.innerHTML = `<div class="dr-h"><button class="btn primary" data-m="go">${ico(metro.running ? 'pause' : 'play')} <span>${metro.running ? 'Stopp' : 'Start'}</span></button><b class="dm-t">Metronom</b><button class="opts-x" data-m="x" title="Schließen">${ico('x')}</button></div>
      <div class="dr-r dm-bpm"><span>Tempo</span><button class="mini" data-d="-1" aria-label="langsamer">−</button>${n('bpm', bpm(), 20, 300, 'Schläge pro Minute')}<button class="mini" data-d="1" aria-label="schneller">+</button><input type="range" data-m="slide" min="30" max="220" value="${bpm()}" aria-label="Tempo"><button class="mini" data-m="tap" title="Im Takt antippen">Tippen</button></div>
      <div class="dr-r"><span>Takt</span><select data-m="beats" aria-label="Schläge je Takt">${opt(Array.from({ length: 12 }, (_, i) => [i + 1, i + 1]), B)}</select><small class="muted">Schläge</small><select data-m="sub" aria-label="Unterteilung">${opt(SUBS, m.sub)}</select></div>
      <div class="dr-r"><span>Betonung</span><div class="dm-acc">${m.acc.map((a, i) => `<button data-i="${i}" data-a="${a}" title="Schlag ${i + 1}: ${['stumm', 'normal', 'betont'][a]}" aria-label="Schlag ${i + 1}: ${['stumm', 'normal', 'betont'][a]}">${i + 1}</button>`).join('')}</div></div>
      <div class="dr-r"><span>Schlag</span><select data-m="mshow" aria-label="Metronom hören, fühlen oder sehen">${opt([['', 'hören'], ...(canVibrate() ? [['both', 'hören und vibrieren'], ['vib', 'nur vibrieren']] : []), ['see', 'nur sehen'], ['edge', 'Rand leuchtet']], show())}</select><select data-m="snd" aria-label="Klang">${opt(SOUNDS, m.snd)}</select></div>
      <div class="dr-r"><span>Lautstärke</span><input type="range" data-m="vol" min="0" max="160" value="${Math.round(m.vol * 100)}" aria-label="Lautstärke"><output>${Math.round(m.vol * 100)} %</output></div>
      <div class="dr-r"><span>Hört auf</span><select data-m="mstop" aria-label="Metronom hört auf">${opt([['', 'nie'], [1, 'nach 1 Takt'], [2, 'nach 2 Takten'], [4, 'nach 4 Takten'], [8, 'nach 8 Takten']], v.mstop || '')}</select></div>
      <div class="dr-r"><span>Mitlaufen</span><select data-m="click" aria-label="Metronom beim Mitlaufen">${opt([['', 'ohne Metronom'], ['in', 'nur einzählen'], ['on', 'ganz durch']], v.click || '')}</select></div>
      <div class="dr-r dm-x"><label class="sw"><input type="checkbox" data-m="tr"${m.tr.on ? ' checked' : ''}> <span>Schneller werden</span></label>${m.tr.on ? `<div>alle ${n('every', m.tr.every, 1, 64, 'Takte')} Takte ${n('step', m.tr.step, 1, 40, 'Schläge mehr')} mehr, bis ${n('target', m.tr.target, 20, 300, 'Zieltempo')}</div>` : ''}</div>
      <div class="dr-r dm-x"><label class="sw"><input type="checkbox" data-m="gap"${m.gap.on ? ' checked' : ''}> <span>Stumme Takte</span></label>${m.gap.on ? `<div>${n('play', m.gap.play, 1, 32, 'Takte hörbar')} hörbar, ${n('mute', m.gap.mute, 1, 32, 'Takte stumm')} stumm</div>` : ''}</div>
      <div class="dr-r"><button class="mini" data-m="std">Für alle Stücke so</button><small class="muted">Tempo und Takt bleiben je Stück</small></div>`;
  }
  const tempo = (v, all = true) => { V.saveView({ bpm: Math.max(20, Math.min(300, Math.round(v) || 90)) }); metro.setBpm(V.view.bpm); if (all) { box.querySelector('[data-m=bpm]').value = V.view.bpm; box.querySelector('[data-m=slide]').value = V.view.bpm; } changed(); };
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const a = b.dataset.m;
    if (b.dataset.d) tempo(bpm() + +b.dataset.d); else if (b.dataset.i) { const acc = mine().acc; acc[+b.dataset.i] = (acc[+b.dataset.i] + 2) % 3; put({ acc }); draw(); }
    else if (a === 'x') close(); else if (a === 'go') { if (metro.running) hush(); else start(); sync(); } else if (a === 'tap') tempo(metro.tap());
    else if (a === 'std') { settings.metroStd = { ...mine(), acc: [], mshow: show() }; save(); toast('Gilt jetzt für alle Stücke, bei denen du nichts Eigenes eingestellt hast.', 3000); }
  });
  box.addEventListener('input', (e) => { const x = e.target, a = x.dataset.m; if (a === 'slide') { tempo(+x.value, false); box.querySelector('[data-m=bpm]').value = x.value; } if (a === 'vol') { x.nextElementSibling.textContent = x.value + ' %'; metro.vol = x.value / 100; } });
  box.addEventListener('change', (e) => {
    const x = e.target, a = x.dataset.m, m = mine(); if (!a || a === 'slide') return;
    if (a === 'bpm') tempo(+x.value); else if (a === 'beats') { V.saveView({ beats: +x.value }); put({}); } else if (a === 'mshow') { V.saveView({ mshow: x.value }); apply(); } else if (a === 'mstop') V.saveView({ mstop: +x.value || null }); else if (a === 'click') V.saveView({ click: x.value || null });
    else if (a === 'sub') put({ sub: +x.value }); else if (a === 'snd') put({ snd: x.value }); else if (a === 'vol') put({ vol: x.value / 100 }); else if (a === 'tr') put({ tr: { ...m.tr, on: x.checked, target: m.tr.target > bpm() ? m.tr.target : Math.min(300, bpm() + 20) } }); else if (a === 'gap') put({ gap: { ...m.gap, on: x.checked } }); else if (/^(every|step|target)$/.test(a)) put({ tr: { ...m.tr, [a]: +x.value } }); else if (/^(play|mute)$/.test(a)) put({ gap: { ...m.gap, [a]: +x.value } });
    draw(); changed();
  });
  const sync = () => { if (box.classList.contains('hidden')) return; const b = box.querySelector('[data-m=go]'), on = metro.running ? 'Stopp' : 'Start'; if (b.lastElementChild.textContent !== on) b.innerHTML = `${ico(metro.running ? 'pause' : 'play')} <span>${on}</span>`; };
  const open = () => { if (V.perf) return; root.querySelectorAll('.dv-run').forEach((x) => { if (x !== box) x.classList.add('hidden'); }); draw(); box.classList.remove('hidden'); }, close = () => box.classList.add('hidden');
  // long press or right click on a metronome button, a tap on the running dots
  let t = 0, held = false; const isB = (e) => e.target.closest && e.target.closest('[data-a=metro], [data-q=metro]');
  root.addEventListener('pointerdown', (e) => { clearTimeout(t); held = false; if (isB(e) && !e.button) t = setTimeout(() => { held = true; open(); }, 480); }, true);
  for (const k of ['pointerup', 'pointercancel', 'pointerleave']) root.addEventListener(k, (e) => { if (k !== 'pointerleave' || e.target.matches('[data-a=metro], [data-q=metro]')) clearTimeout(t); }, true);
  root.addEventListener('click', (e) => { if (held && isB(e)) { e.stopPropagation(); e.preventDefault(); } held = false; }, true);
  root.addEventListener('contextmenu', (e) => { if (!isB(e)) return; e.preventDefault(); e.stopPropagation(); clearTimeout(t); open(); }, true);
  return { apply, open, close, sync, get on() { return !box.classList.contains('hidden'); } };
}
