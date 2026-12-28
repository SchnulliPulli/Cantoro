// "Neu" in the files: one window with the ways to a new piece, and "Geräte" for everything that is set up once
// (other tablets, pedal, MIDI keyboard).

/** H: { dialog, esc, ico, easy() }; L: [[icon, title, text, action, { big, easy }]] */
export function newMenu(H, L) {
  const items = L.filter((x) => !H.easy() || (x[4] || {}).easy), tile = (x) => `<button type="button" data-n="${L.indexOf(x)}">${H.ico(x[0])}<b>${x[1]}</b><small>${x[2]}</small></button>`;
  const big = items.filter((x) => (x[4] || {}).big), rest = items.filter((x) => !(x[4] || {}).big);
  const d = H.dialog('Neues Stück', `<div class="nw-big">${big.map(tile).join('')}</div><div class="nw-list">${rest.map(tile).join('')}</div>`, () => true);
  d.classList.add('nw-dlg'); d.querySelector('[data-ok]').remove(); d.querySelector('[data-x]').textContent = 'Schließen';
  // the action comes in the same tap: file dialogs and the camera open only then
  d.addEventListener('click', (e) => { const b = e.target.closest('[data-n]'); if (!b) return; d.remove(); L[+b.dataset.n][3](); });
  d.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') d.remove(); }); setTimeout(() => { const b = d.querySelector('.nw-big button'); if (b && matchMedia('(pointer: fine)').matches) b.focus(); }, 40); return d;
}

/** the settings of the MIDI keyboard in a window of their own; the rows are the ones from the settings and go back there */
export function midiWindow(H, list, { supported, connect, connected }) {
  if (!supported) { H.toast('Dieser Browser kann kein MIDI. Am iPhone und iPad geht es nicht, sonst mit Chrome oder Edge.', 4500); return; }
  const home = document.createComment('midi'); list.before(home);
  const d = H.dialog('MIDI-Keyboard', '<p class="muted small">Keyboard mit USB oder Bluetooth verbinden, dann „Verbinden“ antippen. Unten bei „Test“ siehst du, ob die Tasten ankommen.</p><div class="gm-l"></div><p class="muted small">Schalter und Pedale am Keyboard können auch blättern: Geräte → Fußpedal. Ein einzelnes Stück lässt sich per Knopf am Keyboard öffnen: ⋯ am Stück → Bearbeiten → Audio &amp; MIDI.</p>', () => true);
  d.classList.add('gm-dlg'); d.querySelector('.gm-l').append(list); d.querySelector('[data-x]').remove(); d.querySelector('[data-ok]').textContent = 'Fertig';
  new MutationObserver((_, o) => { if (d.isConnected) return; o.disconnect(); home.replaceWith(list); }).observe(document.body, { childList: true });
  if (!connected()) connect();
}

/** MobileSheets: a backup, or the folder in which it keeps its files */
export function msWindow(H, { backup, folder }) {
  const d = H.dialog('Aus MobileSheets übernehmen', `<div class="nw-big two"><button type="button" data-k="b">${H.ico('download')}<b>Sicherung</b><small>.msb oder geteilte .msf: Noten, Angaben, Setlisten und Tonspuren</small></button><button type="button" data-k="f">${H.ico('folder')}<b>Ganzer Ordner</b><small>Der Ordner, in dem MobileSheets seine Dateien speichert</small></button></div>
    <details class="small"><summary>So findest du den Ordner</summary><ol><li>In MobileSheets: Einstellungen → Speicher. Dort steht das MobileSheets-Verzeichnis.</li><li>Schalte dort „Datenbankdatei verfügbar machen“ ein. Dann liegt die Liste mit Titeln, Komponisten und Setlisten im selben Ordner, und Cantoro übernimmt sie mit. Ohne sie kommen nur die Noten.</li><li>Beginnt der Pfad mit <b>Android/data</b>, sperrt Android ihn für alle anderen Apps. Stelle in MobileSheets einen eigenen Ordner ein, zum Beispiel „Dokumente/MobileSheets“, oder nimm die Sicherung.</li></ol></details>`, () => true);
  d.classList.add('nw-dlg'); d.querySelector('[data-ok]').remove(); d.querySelector('[data-x]').textContent = 'Schließen';
  d.addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (!b) return; d.remove(); (b.dataset.k === 'b' ? backup : folder)(); });
}
