// Every voice with a sound of its own: ready-made ensembles, places in the room, pizzicato and mute as written.
// In a piece the sound belongs to the staff: s.snd (id of js/audio.js or a SoundFont), s.vol (1 = normal), s.pan (-1 left … 1 right).
import { evLen, VKEY } from './editor.js';
import { isKeys, roleOf } from './choir.js';
import { soundFor } from './sounds.js';
import { extraSounds } from './spielart.js';

export { colour, bow } from './spielart.js';
/** all sounds a piece needs, words: its text (MusicXML or the piece itself) */
export function needed(ids, words) {
  const l = ids.filter(Boolean), xml = typeof words === 'string', t = xml ? (words.match(/<words[^>]*>[^<]*/g) || []).map((x) => x.replace(/<[^>]*>/, '')).join(' \n') : words.parts.flatMap((p) => p.staves.flatMap((s) => VKEY.flatMap((k) => (s[k] || []).map((e) => e.txt || '').filter(Boolean)))).join(' \n');
  l.push(...extraSounds(l, t, xml ? /<tremolo[^>]*>[3-8]/.test(words) : words.parts.some((p) => p.staves.some((s) => VKEY.some((k) => (s[k] || []).some((e) => e.trem >= 3))))));
  if (typeof words === 'string' ? /<unpitched>/.test(words) : words.parts.some((p) => p.staves.some((s) => s.clef === 'perc'))) l.push('drumkit'); return [...new Set(l)];
}
export const ownSounds = (sc) => sc.parts.some((p) => p.staves.some((s) => s.snd || s.pan || (s.vol != null && s.vol !== 1)));

// ---------- ensembles ----------
const HIGH = (l) => (m) => l.find(([from]) => m >= from)[1];
const STR = HIGH([[62, 'violin'], [57, 'viola'], [47, 'cello'], [-99, 'contrabass']]), WOOD = HIGH([[72, 'flute'], [66, 'oboe'], [56, 'clarinet'], [-99, 'bassoon']]), BRASS = HIGH([[64, 'trumpet'], [55, 'horn'], [45, 'trombone'], [-99, 'tuba']]);
export const CASTS = [['name', 'Nach dem Namen'], ['strings', 'Streicher'], ['wood', 'Holzbläser'], ['brass', 'Blechbläser'], ['orch', 'Orchester'], ['choir', 'Chor'], ['app', 'Alle wie eingestellt']];
/** rows: [{ name, mean, keys }] -> a sound for each (null: the sound chosen in the app) */
export function cast(kind, rows) {
  if (kind === 'app') return rows.map(() => null);
  if (kind === 'name') return rows.map((r) => soundFor(r.name) || (r.keys ? 'grand' : null));
  const order = rows.map((r, i) => i).filter((i) => !rows[i].keys && !rows[i].perc).sort((a, b) => rows[b].mean - rows[a].mean), out = rows.map((r) => (r.perc ? null : r.keys ? (kind === 'orch' && order.length ? 'harp' : 'grand') : null));
  order.forEach((i, k) => { const m = rows[i].mean; out[i] = kind === 'choir' ? 'choir' : kind === 'strings' ? STR(m) : kind === 'wood' ? WOOD(m) : kind === 'brass' ? BRASS(m) : [STR, WOOD, STR, BRASS][k % 4](m); });
  if (kind === 'orch' && order.length > 1) out[order[order.length - 1]] = STR(rows[order[order.length - 1]].mean); // the lowest line is bowed
  return out;
}
// where they sit, seen from the listener
const SEAT = { violin: -0.55, viola: 0.2, cello: 0.45, contrabass: 0.65, bass: 0.6, harp: -0.7, piccolo: -0.1, flute: -0.15, recorder: -0.15, oboe: 0.12, englishhorn: 0.18, clarinet: -0.12, bassoon: 0.15, altosax: -0.2, tenorsax: 0.2, horn: -0.4, trumpet: 0.25, mutetrumpet: 0.25, trombone: 0.4, tuba: 0.5, timpani: 0.05, glocken: -0.3, xylophone: -0.35, marimba: -0.35, vibes: -0.3 };
const SING = { Sopran: -0.45, Mezzosopran: -0.3, Alt: -0.15, Tenor: 0.15, Bariton: 0.3, Bass: 0.45 };
export function seats(rows, ids) {
  const n = {}; return rows.map((r, i) => { const id = ids[i]; if (r.keys && id !== 'harp') return 0; const role = roleOf(r.name); let p = (!id || /^(choir|ooh)$/.test(id)) && SING[role] != null ? SING[role] : SEAT[id] || 0; const k = (n[id] = (n[id] || 0) + 1); if (k > 1 && SEAT[id] != null) p += (id === 'violin' ? 0.25 : p > 0 ? -0.12 : 0.12) * (k - 1); return Math.round(Math.max(-0.9, Math.min(0.9, p)) * 100) / 100; });
}
/** the staves of a piece as rows; the two staves of a keyboard are one: [{ name, mean, keys, perc, gis, staves }] */
export function rowsOf(sc, labels = null) {
  const out = []; let gi = 0;
  sc.parts.forEach((p) => { const keys = isKeys(p), row = (st, gis, name) => { let a = 0, b = 0; st.forEach((s) => VKEY.forEach((k) => (s[k] || []).forEach((e) => { if (!e.rest) for (const n of e.n) { const l = evLen(e); a += n.m * l; b += l; } }))); out.push({ name, keys, perc: st.every((s) => s.clef === 'perc'), mean: b ? a / b : 60, gis, staves: st }); };
    if (keys) row(p.staves, p.staves.map((_, i) => gi + i), p.name || 'Klavier'); else p.staves.forEach((s, i) => row([s], [gi + i], p.staves.length > 1 ? (labels && labels[gi + i]) || `${p.name} ${i + 1}` : p.name || 'Stimme')); gi += p.staves.length; });
  return out.filter((r) => !r.perc);
}

// ---------- the window ----------
/** H: { rows: [{ name, mean, keys, snd, vol, pan }], esc, ico, options(sel) -> <option>…, volume: show the loudness, play(id, mean), change(rows), title, note } */
export function openOrchestra(H) {
  const { esc, ico, rows } = H, d = document.createElement('div'); let room = rows.some((r) => r.pan);
  d.className = 'modal ln-dlg or-dlg'; d.tabIndex = -1; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Klang der Stimmen');
  const place = () => { const P = room ? seats(rows, rows.map((r) => r.snd)) : null; rows.forEach((r, i) => { r.pan = P ? P[i] : 0; }); };
  const draw = () => {
    const y = d.querySelector('.ln-in') ? d.querySelector('.ln-in').scrollTop : 0;
    d.innerHTML = `<div class="modal-card"><header><h3>Klang der Stimmen</h3><button class="tbtn" data-x title="Schließen (Esc)" aria-label="Schließen">${ico('x')}</button></header><div class="ln-in"><div class="or-cast" role="group" aria-label="Fertige Besetzungen">${CASTS.map(([k, n]) => `<button class="mini" data-cast="${k}">${n}</button>`).join('')}</div>
      ${rows.map((r, i) => `<div class="ln-row or-row${H.volume ? '' : ' few'}"><b title="${esc(r.name)}">${esc(r.name)}</b><button class="mini" data-play="${i}" title="Klang anhören" aria-label="Klang von ${esc(r.name)} anhören">${ico('play')}</button><select data-i="${i}" aria-label="Klang ${esc(r.name)}"><option value="">Wie eingestellt</option>${H.options(r.snd)}</select>${H.volume ? `<label class="or-v" title="Lautstärke">${ico('volume')}<input type="range" min="0" max="150" step="5" value="${Math.round((r.vol ?? 1) * 100)}" data-v="${i}" aria-label="Lautstärke ${esc(r.name)}"><output>${Math.round((r.vol ?? 1) * 100)} %</output></label>` : ''}</div>`).join('')}
      ${H.room ? `<label class="srow"><span>Raum <small class="muted">So klingt es dort, wo ihr spielt. Wie stark, steht in den Einstellungen unter „Hall“.</small></span><select data-hall aria-label="Raum">${H.room.all.map(([k, n]) => `<option value="${k}"${k === H.room.now() ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>` : ''}
      <label class="srow sw ln-both"><span>Im Raum verteilen <small class="muted">Jede Stimme klingt von ihrem Platz, wie auf der Bühne. Am besten mit Kopfhörern.</small></span><input type="checkbox" data-room${room ? ' checked' : ''}></label>${H.note ? `<p class="muted small">${esc(H.note)}</p>` : ''}</div><div class="ln-f"><button class="btn primary" data-x>Fertig</button></div></div>`;
    rows.forEach((r, i) => { d.querySelector(`select[data-i="${i}"]`).value = r.snd || ''; }); d.querySelector('.ln-in').scrollTop = y;
  };
  const go = () => { if (room) place(); H.change(rows); }, shut = () => d.remove();
  d.addEventListener('click', (e) => {
    if (e.target === d || e.target.closest('[data-x]')) return shut(); const c = e.target.closest('[data-cast]'), p = e.target.closest('[data-play]');
    if (c) { cast(c.dataset.cast, rows).forEach((id, i) => { rows[i].snd = id; }); go(); draw(); const b = d.querySelector(`[data-cast="${c.dataset.cast}"]`); b.focus({ preventScroll: true }); } if (p) H.play(rows[+p.dataset.play].snd, rows[+p.dataset.play].mean);
  });
  d.addEventListener('change', (e) => { const t = e.target; if (t.dataset.hall != null) { H.room.set(t.value); H.play(rows[0].snd, rows[0].mean); } else if (t.dataset.i != null) { rows[+t.dataset.i].snd = t.value || null; go(); H.play(t.value || null, rows[+t.dataset.i].mean); } else if (t.dataset.room != null) { room = t.checked; place(); H.change(rows); } else if (t.dataset.v != null) go(); });
  d.addEventListener('input', (e) => { const t = e.target; if (t.dataset.v != null) { rows[+t.dataset.v].vol = t.value / 100; t.nextElementSibling.textContent = t.value + ' %'; } });
  d.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); shut(); } e.stopPropagation(); });
  draw(); document.body.append(d); d.focus({ preventScroll: true }); return d;
}
