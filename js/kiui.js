// "KI fragen" in the check after a scan: a numbered picture of the doubtful bars and the request are copied or shared, the answer
// is pasted, compared with the sheet and taken over bar by bar. The app itself talks to nobody. What is computed: js/ki.js
import { request, answer, compare, linesOf } from './ki.js';
import { layout } from './editor.js';
import { frame } from './ausschnitt.js';
import { drawBar } from './barview.js';
import { download } from './tools.js';

const MAX = 12; // a picture with more bars is made too small by the models
export const kOf = (q) => (q.word ? `w${q.gi}:${q.v}:${q.m}:${q.key}:${q.t}` : q.gi + ':' + q.m); // names a place in the piece
let open = null;

// a word: the staff with more room below, where the text is; as far as the word goes in this line
function under(b, q, im, z) {
  const st = b && b.slice(3).find((z) => z[0] === q.gi), f = frame(b, q.gi, im, true); if (!f) return null; const h = st[2] - st[1], line = q.key === 'lyr' ? 0 : +q.key.slice(2) - 1;
  const y = Math.max(0, st[1] - h * 1.2), y1 = Math.min(im.h, st[2] + h * (1.9 + line * 0.7)); const s2 = z && z !== b && z[0] === b[0] && z.slice(3).find((k) => k[0] === q.gi), w = s2 && z[1] > b[1] && Math.abs(s2[1] - st[1]) < h ? Math.min(im.w, z[2]) - f.x : f.w; return { ...f, w, y: Math.round(y), h: Math.round(y1 - y) };
}
// one bar: the piece of the sheet, the neighbours pale
async function cell(g, H, q, x, y, w, h, no = 0) {
  const b = H.sc().scan.bars[q.m], im = b && H.pics()[b[0]], f = q.word ? under(b, q, im, H.sc().scan.bars[q.m2]) : frame(b, q.gi, im), head = no ? 34 : 0; g.fillStyle = '#fff'; g.fillRect(x, y, w, h);
  if (f) {
    const m = f.own ? 0 : Math.round(f.h * 0.28), x0 = Math.max(0, f.x - m), y0 = Math.max(0, f.y), x1 = Math.min(im.w, f.x + f.w + m), y1 = Math.min(im.h, f.y + f.h), k = Math.min(w / (x1 - x0), (h - head) / (y1 - y0), 5), W = (x1 - x0) * k, X = x + (w - W) / 2, Y = y + head + (h - head - (y1 - y0) * k) / 2;
    const p = await H.bitmap(im, x0, y0, x1 - x0, y1 - y0); g.imageSmoothingQuality = 'high'; g.drawImage(p, X, Y, W, (y1 - y0) * k); if (p.close) p.close();
    g.fillStyle = 'rgba(255,255,255,.68)'; g.fillRect(X, Y, (f.x - x0) * k, (y1 - y0) * k); g.fillRect(X + (f.x + f.w - x0) * k, Y, (x1 - f.x - f.w) * k, (y1 - y0) * k);
  }
  if (no) { g.fillStyle = '#111'; g.fillRect(x, y, 44, 32); g.fillStyle = '#fff'; g.font = '700 24px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(no, x + 22, y + 17); g.textAlign = 'left'; g.fillStyle = '#111'; g.font = '600 20px sans-serif'; g.fillText(`${q.word ? 'Text · ' : ''}Takt ${q.bar} · ${q.name}`, x + 54, y + 17, w - 60); g.strokeStyle = '#999'; g.lineWidth = 2; g.strokeRect(x, y, w, h); }
  return !!f;
}
async function sheet(H, items) {
  const cols = items.length > 1 ? 2 : 1, w = cols > 1 ? 740 : 1200, h = cols > 1 ? 360 : 560, c = document.createElement('canvas'), pad = 14; c.width = cols * (w + pad) + pad; c.height = Math.ceil(items.length / cols) * (h + pad) + pad;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); for (let i = 0; i < items.length; i++) await cell(g, H, items[i], pad + (i % cols) * (w + pad), pad + Math.floor(i / cols) * (h + pad), w, h, i + 1); return c;
}

/**
 * H: { sc(), items(): [{ gi, m, bar, name, msg }] the open bars, the one that is shown first; here: number of bars of the question shown,
 *      pics(), bitmap, esc, ico, toast, save(), take(list of { gi, m, voices, state }) }
 */
export function openKi(H) {
  if (open) open.remove(); const { esc, ico, toast } = H, d = (open = document.createElement('div')); d.className = 'modal lib-dlg ki-dlg'; document.body.append(d);
  const asked = (H.sc().scan.kiAsked ||= []), all = H.items(), here = all.slice(0, Math.min(H.here, MAX)), rest = [...here, ...all.slice(H.here).filter((q) => !asked.includes(kOf(q))), ...all.slice(H.here).filter((q) => asked.includes(kOf(q)))].slice(0, MAX);
  const parts = (l) => { const w = l.filter((q) => q.word).length, t = l.filter((q) => q.small && !q.word).length, b = l.length - w - t, a = [b && (b === 1 ? 'ein Takt' : b + ' Takte'), t && (t === 1 ? 'eine Kleinigkeit' : t + ' Kleinigkeiten'), w && (w === 1 ? 'ein Wort' : w + ' Wörter')].filter(Boolean); return a.length > 1 ? a.slice(0, -1).join(', ') + ' und ' + a[a.length - 1] : a[0]; };
  let many = rest.length > here.length, round = null, blob = null, text = '', no = 0; const touch = matchMedia('(pointer: coarse)').matches, $ = (s) => d.querySelector(s), end = () => { d.remove(); if (open === d) open = null; };
  d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'KI fragen'); d.onclick = (e) => { if (e.target === d) end(); };
  const file = () => new File([blob], 'Cantoro-Takte.png', { type: 'image/png' }), canSend = () => { try { return !!(navigator.canShare && navigator.canShare({ files: [file()], text })); } catch (e) { return false; } };
  // remembered in the piece: the browser may be closed while the user is in the other app
  const sent = () => { const S = H.sc().scan, R = (S.ki ||= []); if (!R.some((r) => r.id === round.id)) { R.unshift(round); R.length = Math.min(R.length, 6); for (const q of round.items) if (!asked.includes(kOf(q))) asked.push(kOf(q)); H.save(); } };
  const copy = async (what) => { try { if (what === 'text') await navigator.clipboard.writeText(text); else await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); return true; } catch (e) { return false; } };

  async function make() {
    const items = many ? rest : here, me = ++no, left = all.length - items.length; $('.ki-what').textContent = `Dabei: ${parts(items)}.${many && left > 0 ? ` Danach ${left === 1 ? 'ist noch eine Stelle' : `sind noch ${left} Stellen`} offen, tippe dafür noch einmal auf „KI fragen“.` : ''}`; round = null; $('[data-s]').disabled = true; d.querySelectorAll('[data-need]').forEach((b) => { b.disabled = true; });
    const c = await sheet(H, items), L = layout(H.sc()); if (me !== no || !d.isConnected) return; const id = Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
    text = request(H.sc(), id, items); blob = await new Promise((ok) => c.toBlob(ok, 'image/png')); if (me !== no || !d.isConnected) return;
    round = { id, items: items.map((q) => (q.word ? { word: true, gi: q.gi, v: q.v, m: q.m, m2: q.m2, key: q.key, t: q.t, text: q.text, ok: q.ok } : { gi: q.gi, m: q.m, was: (linesOf(H.sc(), q.gi, q.m, L) || []).join('|') })) };
    const p = $('.ki-pic'); p.width = c.width; p.height = c.height; p.getContext('2d').drawImage(c, 0, 0); d.querySelectorAll('[data-need]').forEach((b) => { b.disabled = false; }); $('[data-s]').disabled = false; $('[data-k=send]').classList.toggle('hidden', !touch || !canSend());
  }
  function ask() {
    d.innerHTML = `<div class="modal-card"><h3>KI fragen</h3><p>Frage eine KI, die Bilder lesen kann, zum Beispiel Claude, ChatGPT oder Gemini.</p>
      ${here.length && rest.length > here.length ? `<div class="ki-seg" role="group" aria-label="Welche Takte"><button data-k="one" class="${many ? '' : 'on'}">${here.length > 1 ? 'Nur dieser Takt' : 'Nur diese Stelle'}</button><button data-k="many" class="${many ? 'on' : ''}">${rest.length} Stellen auf einmal</button></div>` : ''}
      <p class="muted small ki-what"></p><canvas class="ki-pic" role="img" aria-label="Die Takte, wie die KI sie sieht"></canvas>
      <p class="ki-n"><b>1</b> Bild und Anweisung in den Chat mit der KI geben</p>
      <div class="ki-b"><button class="btn primary hidden" data-k="send" data-need data-s>${ico('share')} An eine App senden</button><button class="btn" data-k="pic" data-need>${ico('image')} Bild kopieren</button><button class="btn" data-k="text" data-need>${ico('copy')} Anweisung kopieren</button><button class="btn" data-k="save" data-need title="Falls sich das Bild nicht einfügen lässt">${ico('download')} Bild speichern</button></div>
      <p class="ki-n"><b>2</b> Die Antwort der KI kopieren und hier einfügen</p>
      <textarea rows="3" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Antwort der KI" placeholder="Antwort hier einfügen"></textarea><p class="ki-err hidden" role="alert"></p>
      <p class="muted small">Cantoro schickt selbst nichts ab. Was du weitergibst, sieht der Anbieter der KI. Auch eine KI verliest sich, darum siehst du vor dem Übernehmen jeden Takt neben dem Blatt.</p>${H.whole ? `<p class="small"><button class="btn sm ghost" data-k="whole">${ico('spark')} Das ganze Stück von der KI lesen lassen …</button></p>` : ''}
      <div class="row-inline end"><button class="btn" data-k="x">Schließen</button>${navigator.clipboard && navigator.clipboard.readText ? `<button class="btn primary" data-k="paste">${ico('paste')} Antwort einfügen</button>` : ''}</div></div>`;
    $('textarea').oninput = (e) => { if (e.target.value.trim().length > 20) read(e.target.value); };
    make().catch((e) => { console.warn('KI:', e); toast('Das Bild der Takte geht gerade nicht: ' + e.message, 4000); });
  }
  const fail = (t) => { const p = $('.ki-err'); if (p) { p.textContent = t; p.classList.remove('hidden'); } };
  function read(t) {
    let a, r; try { a = answer(t); const R = H.sc().scan.ki || []; r = a.id ? [round, ...R].find((q) => q && q.id === a.id) : R[0]; if (!r) throw new Error('Diese Antwort gehört zu einer anderen Anfrage oder zu einem anderen Stück.'); } catch (e) { fail(e.message); return; }
    show(r, compare(H.sc(), r, a));
  }
  function show(r, C) {
    const L = layout(H.sc()), all = H.items(), info = (q) => all.find((z) => kOf(z) === kOf(q)) || H.about(q.gi, q.m, L);
    const word = (z) => (z.state === 'bad' ? z.why : z.state === 'none' ? 'Dazu steht nichts in der Antwort' : z.state === 'unsure' ? 'Die KI ist sich auch nicht sicher' : (z.none ? (z.none === 'next' ? `Hier fehlt nichts: „${z.next}“ steht schon unter der nächsten Note` : 'Bestätigt: Unter dieser Note steht keine Silbe') : z.state === 'same' ? 'Bestätigt: genau wie gelesen' : z.q.word ? (z.old ? `„${z.old}“ wird zu „${z.neu}“` : `Neu: „${z.neu}“`) : 'Geändert') + (z.unsure ? ', aber die KI ist sich nicht sicher' : '') + (z.moved ? '. Du hast den Takt inzwischen selbst geändert' : ''));
    const good = (z) => z.state === 'new' || z.state === 'same', asIs = (z) => (z.q.word ? (z.old ? `Anhaken, wenn „${z.old}“ stimmt` : 'Anhaken, wenn hier kein Text fehlt') : 'Anhaken, wenn der Takt unten schon stimmt'); // without help from the answer: what was read can still be confirmed
    d.innerHTML = `<div class="modal-card"><h3>Antwort der KI</h3><p>${C.list.some(good) ? 'Vergleiche jede Stelle mit dem Blatt. Übernommen wird, was angehakt ist.' : 'Hier hilft die Antwort nicht weiter. Hake an, was trotzdem richtig gelesen ist, oder frage noch einmal.'}</p><div class="ki-l">${C.list.map((z, i) => { const ok = good(z), can = ok || z.can; return `<label class="ki-i ${z.state}"><span class="ki-h"><input type="checkbox" data-i="${i}"${ok ? (z.unsure || z.moved ? '' : ' checked') : can ? '' : ' disabled'}><b>${z.q.word ? 'Text · ' : ''}Takt ${info(z.q).bar} · ${esc(info(z.q).name)}</b><em>${esc(word(z) + (!ok && can ? '. ' + asIs(z) : ''))}</em></span><canvas></canvas>${can ? '<span class="ki-bar"></span>' : ''}${z.note ? `<small>${esc(z.note)}</small>` : ''}</label>`; }).join('')}</div>
      <div class="row-inline end"><button class="btn" data-k="back">Zurück</button><button class="btn primary" data-k="take"></button></div></div>`;
    const n = () => { const k = d.querySelectorAll('.ki-l input:checked').length, b = $('[data-k=take]'); b.disabled = !k; b.textContent = k ? `${k === 1 ? 'Eine Stelle' : k + ' Stellen'} übernehmen` : 'Übernehmen'; }; n(); $('.ki-l').onchange = n;
    $('[data-k=take]').onclick = () => { const l = [...d.querySelectorAll('.ki-l input:checked')].map((b) => C.list[+b.dataset.i]).map((z) => ({ ...z.q, voices: z.voices, state: good(z) ? z.state : 'keep' })); end(); H.take(l); };
    (async () => { for (const [i, z] of C.list.entries()) { const e = d.querySelectorAll('.ki-i')[i]; if (!e) return; const c = e.querySelector('canvas'), q = { ...z.q, ...info(z.q) }; c.width = 640; c.height = 250; if (!(await cell(c.getContext('2d'), H, q, 0, 0, 640, 250))) c.remove(); const b = e.querySelector('.ki-bar'); if (b) drawBar(b, C.sc, { gi: z.q.gi, m: z.q.m, marks: [], alt: true, words: !!z.q.word }); } })().catch((e) => console.warn('KI:', e));
  }
  d.addEventListener('click', async (e) => {
    const b = e.target.closest('button[data-k]'); if (!b) return; const k = b.dataset.k;
    if (k === 'x') end(); else if (k === 'whole') { end(); H.whole(); } else if (k === 'back') ask(); else if (k === 'one' || k === 'many') { many = k === 'many'; d.querySelectorAll('.ki-seg button').forEach((q) => q.classList.toggle('on', q === b)); make().catch((q) => console.warn('KI:', q)); }
    else if (k === 'paste') { let t = ''; try { t = await navigator.clipboard.readText(); } catch (q) { fail('Der Browser gibt die Zwischenablage nicht frei. Tippe lange in das Feld und wähle „Einfügen“.'); return; } if (!t.trim()) { fail('In der Zwischenablage ist kein Text.'); return; } $('textarea').value = t.slice(0, 200000); read(t); }
    else if (round && k === 'send') { const f = file(), t = text; sent(); copy('text'); try { await navigator.share({ files: [f], text: t }); toast('Fehlt die Anweisung im Chat? Sie liegt auch in der Zwischenablage.', 4000); } catch (q) { if (q.name !== 'AbortError') toast('Senden geht hier nicht. Kopiere Bild und Anweisung einzeln.', 3500); } }
    else if (round && k === 'text') { sent(); if (await copy('text')) toast('Anweisung kopiert.', 1500); else { $('textarea').value = text; $('textarea').select(); toast('Bitte von Hand kopieren, sie steht jetzt im Feld.', 3500); } }
    else if (round && k === 'pic') { sent(); if (await copy('pic')) toast('Bild kopiert. Füge es im Chat ein.', 1800); else { download(blob, 'Cantoro-Takte.png', 'image/png'); toast('Kopieren geht hier nicht, das Bild ist gespeichert.', 3000); } }
    else if (round && k === 'save') { sent(); download(blob, 'Cantoro-Takte.png', 'image/png'); }
  });
  ask();
}
