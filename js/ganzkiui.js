// "Mit KI lesen": the sheet and a long request go to a language model by the user's hand, the MusicXML it answers with is pasted
// or opened here, counted, compared with Cantoro's own reading and opened. The app itself talks to nobody. Computed in js/ganzki.js
import { wholeRequest, xmlOf, counted, beside, askAgain, badText } from './ganzki.js';
import { download } from './tools.js';

let open = null;
/**
 * H: { title, pages: number of pages, files() → Promise<File[]> what is given to the model, own() → Cantoro's reading or null,
 *      parse(text of a MusicXML file) → piece, take(sc, info) , esc, ico, toast }
 */
export function openWhole(H) {
  if (open) open.remove(); const { esc, ico, toast } = H, d = (open = document.createElement('div')), $ = (s) => d.querySelector(s); d.className = 'modal lib-dlg ki-dlg gk-dlg'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Mit KI lesen'); document.body.append(d);
  let files = null, said = '', C = null; const end = () => { d.remove(); if (open === d) open = null; removeEventListener('keydown', esc_, true); }, esc_ = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(); } }; addEventListener('keydown', esc_, true);
  const text = () => wholeRequest({ pages: H.pages, title: H.title, own: H.own() }), touch = matchMedia('(pointer: coarse)').matches, canSend = () => { try { return !!(touch && files && navigator.canShare && navigator.canShare({ files, text: 'x' })); } catch (e) { return false; } };
  const copy = async (t, done) => { try { await navigator.clipboard.writeText(t); toast(done, 2500); } catch (e) { download(new Blob([t], { type: 'text/plain' }), 'Anweisung.txt', 'text/plain'); toast('Kopieren geht hier nicht. Die Anweisung liegt als Datei bei den Downloads.', 3500); } };

  function ask() {
    d.innerHTML = `<div class="modal-card"><h3>Mit KI lesen</h3><p>Eine KI, die Bilder lesen kann, schreibt das ganze Stück ab, zum Beispiel Claude, ChatGPT oder Gemini. Cantoro zählt danach jeden Takt nach${H.own() ? ' und vergleicht ihn mit der eigenen Lesung' : ''}.</p>
      <p class="ki-n"><b>1</b> ${H.pages > 1 ? `Die ${H.pages} Seiten` : 'Das Blatt'} und die Anweisung in den Chat geben</p>
      <div class="ki-b"><button class="btn primary hidden" data-k="send">${ico('share')} An eine App senden</button><button class="btn" data-k="save" disabled>${ico('download')} Blatt speichern</button><button class="btn" data-k="copy">${ico('copy')} Anweisung kopieren</button></div>
      <p class="ki-n"><b>2</b> Die Antwort hier einfügen oder als Datei öffnen</p>
      <textarea rows="4" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Antwort der KI" placeholder="MusicXML hier einfügen. Kommt die Antwort in mehreren Teilen, alle Teile untereinander."></textarea><p class="ki-err hidden" role="alert"></p>
      <div class="ki-b"><button class="btn" data-k="file">${ico('folder')} Datei öffnen</button>${navigator.clipboard && navigator.clipboard.readText ? `<button class="btn" data-k="paste">${ico('paste')} Einfügen</button>` : ''}<button class="btn primary" data-k="read" disabled>${ico('check')} Prüfen</button><input type="file" accept=".musicxml,.xml,.mxl,.txt,text/plain,text/xml,application/xml" multiple hidden></div>
      <p class="muted small">Cantoro schickt selbst nichts ab. Was du weitergibst, sieht der Anbieter der KI. Lange Stücke sprengen oft eine Antwort: Dann mit wenigen Seiten beginnen.${H.own() ? '' : ' Tippst du vorher auf „Noten erkennen“, kann Cantoro beide Lesungen Takt für Takt vergleichen.'}</p>
      <div class="row-inline end"><button class="btn" data-k="x">Schließen</button></div></div>`;
    const T = $('textarea'); T.value = said; T.oninput = () => { said = T.value; $('[data-k=read]').disabled = said.trim().length < 40; $('.ki-err').classList.add('hidden'); }; T.oninput();
    const inp = $('input[type=file]'); inp.onchange = async () => { const l = [...inp.files].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })); inp.value = ''; try { const t = []; for (const f of l) t.push(await H.textOf(f)); T.value = t.join('\n'); T.oninput(); read(); } catch (e) { fail('Diese Datei lässt sich nicht öffnen: ' + e.message); } };
    const have = () => { if (!d.isConnected || !$('[data-k=save]')) return; $('[data-k=save]').disabled = !files; $('[data-k=send]').classList.toggle('hidden', !canSend()); };
    if (files) have(); else H.files().then((l) => { files = l; have(); }).catch((e) => { console.warn('Blatt für die KI:', e); toast('Das Blatt lässt sich gerade nicht bereitstellen: ' + e.message, 3500); });
  }
  const fail = (t) => { const p = $('.ki-err'); if (p) { p.textContent = t; p.classList.remove('hidden'); p.scrollIntoView({ block: 'nearest' }); } };
  function read() {
    try { const c = counted(xmlOf(said)); if (!c.notes) throw new Error('In dieser Datei stehen keine Noten.'); const sc = H.parse(c.xml); C = { c, r: beside(sc, H.own(), c.bad) }; } catch (e) { fail(e.message); return; }
    show();
  }
  function show() {
    const { c, r } = C, line = (ok, t) => `<li class="${ok ? 'ok' : 'no'}">${ico(ok ? 'check' : 'eye')}<span>${t}</span></li>`, cut = (l) => l.slice(0, 6).map(esc).join('<br>') + (l.length > 6 ? `<br>und ${l.length - 6} weitere` : ''), wrong = c.bad.length + r.diff.length;
    d.innerHTML = `<div class="modal-card"><h3>${esc(r.sc.title || H.title || 'Das Stück')}</h3><p>${esc(c.parts.join(', '))} · ${c.bars} Takte · ${c.notes} Noten</p><ul class="gk-l">
      ${c.bad.length ? line(0, `<b>${c.bad.length === 1 ? 'Ein Takt geht nicht auf' : c.bad.length + ' Takte gehen nicht auf'}</b><small>${cut(c.bad.map(badText))}</small>`) : line(1, '<b>Jeder Takt geht auf</b>')}
      ${r.fits ? (r.diff.length ? line(0, `<b>${r.diff.length === 1 ? 'Ein Takt ist' : r.diff.length + ' Takte sind'} anders als in der Lesung von Cantoro</b><small>Danach siehst du jeden davon neben dem Blatt und wählst aus.</small>`) : line(1, '<b>Cantoro hat dasselbe gelesen</b>')) + (r.text ? line(0, `<b>Nicht gleich viele Takte</b><small>${esc(r.text)}${r.only.length ? ` Nur bei der KI: Takt ${r.only.slice(0, 12).join(', ')}.` : ''} Vergleiche dort mit dem Blatt.</small>`) : '') : r.text ? line(0, `<b>Kein Vergleich mit dem Blatt möglich</b><small>${esc(r.text)} Das Stück öffnet sich trotzdem.</small>`) : ''}
      ${c.unsure.length ? line(0, `<b>Hier war sich die KI nicht sicher</b><small>${cut(c.unsure.map((u) => `${u.part}, Takt ${u.no || u.m + 1}${u.text ? ': ' + u.text : ''}`))}</small>`) : ''}</ul>
      ${wrong ? `<p class="muted small">Oft hilft es, die KI noch einmal nachsehen zu lassen. Übernimmst du gleich, ergänzt Cantoro in zu kurzen Takten Pausen und kürzt zu lange.</p>` : ''}
      <div class="row-inline end"><button class="btn" data-k="back">Zurück</button>${wrong ? `<button class="btn" data-k="again">${ico('copy')} Rückfrage kopieren</button>` : ''}<button class="btn primary" data-k="take">${ico('check')} ${r.fits && (r.diff.length || c.bad.length) ? 'Übernehmen und prüfen' : 'Übernehmen'}</button></div></div>`;
  }
  d.onclick = async (e) => {
    if (e.target === d) { if (!said) end(); return; } const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k;
    if (k === 'x') end(); else if (k === 'back') { ask(); } else if (k === 'read') read(); else if (k === 'file') $('input[type=file]').click();
    else if (k === 'copy') copy(text(), 'Die Anweisung ist kopiert.');
    else if (k === 'again') { await copy(askAgain(C.c, C.r.diff), 'Die Rückfrage ist kopiert. Die neue Antwort fügst du hier wieder ein.'); said = ''; ask(); }
    else if (k === 'save') { files.forEach((f) => download(f, f.name, f.type)); toast(files.length > 1 ? 'Die Seiten sind gespeichert.' : 'Das Blatt ist gespeichert.', 2000); }
    else if (k === 'send') { const t = text(); try { await navigator.clipboard.writeText(t); } catch (z) { /* the text goes along anyway */ } try { await navigator.share({ files, text: t }); toast('Fehlt die Anweisung im Chat, füge sie dort ein: Sie ist kopiert.', 4000); } catch (z) { if (z.name !== 'AbortError') toast('Senden geht hier nicht. Speichere das Blatt und kopiere die Anweisung.', 3500); } }
    else if (k === 'paste') { try { const T = $('textarea'), t = await navigator.clipboard.readText(); T.value = T.value.trim() ? T.value + '\n' + t : t; T.oninput(); if (said.trim().length > 40) read(); } catch (z) { fail('Die Zwischenablage ist gesperrt. Halte das Feld gedrückt und wähle „Einfügen“.'); } }
    else if (k === 'take') { const { c, r } = C; b.disabled = true; try { await H.take(r.sc, { ...r, bad: c.bad, xml: c.xml }); end(); } catch (z) { b.disabled = false; console.warn(z); toast('Das Stück ließ sich nicht öffnen: ' + z.message, 4000); } }
  };
  ask(); return end;
}
