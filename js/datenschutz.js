// The privacy notice: shown once, right after the welcome, later under Einstellungen → Datenschutz.
import { canGive, gives, asked, decide } from './spende.js';

const TEIL = [
  ['Auf deinem Gerät', 'Noten, Scans, Notizen, Aufnahmen und Einstellungen liegen nur im Speicher dieses Browsers und, wenn du es einrichtest, in deinem eigenen Ordner oder deiner eigenen Cloud. Es gibt kein Konto, keine Werbung, keine Besucherzählung und keine Cookies.'],
  ['Mikrofon und Kamera', 'Nur wenn du sie einschaltest. Töne und Bilder werden auf dem Gerät ausgewertet und nirgends hingeschickt.'],
  ['Verbindungen nach außen', 'Die Seite liegt bei GitHub Pages; GitHub sieht beim Laden wie jeder Anbieter die IP-Adresse. Die Suche in IMSLP läuft über Cloudflare oder wikidata.org, aber nur, wenn du suchst. Google Drive, Nextcloud oder ein NAS werden nur benutzt, wenn du sie verbindest. „Geräte verbinden“ geht direkt von Gerät zu Gerät.'],
  ['Löschen', 'Stücke und Scans löschst du in der App. Alles auf einmal verschwindet, wenn du im Browser die Daten dieser Seite löschst.'],
];
export function privacy({ first = false, onDone = () => {} } = {}) {
  const old = document.getElementById('dsDlg'); if (old) old.remove();
  const d = document.createElement('div'), up = canGive(); d.id = 'dsDlg'; d.className = 'modal lib-dlg ds-dlg'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Datenschutz');
  d.innerHTML = `<div class="modal-card"><h3><svg class="i"><use href="#i-lock"/></svg> Datenschutz</h3>
    <p><b>Deine Noten und Einstellungen bleiben auf deinem Gerät.</b> Kein Konto, keine Werbung, keine Besucherzählung.${up ? ' Nur eine Sache kann hochgeladen werden, und die entscheidest du hier:' : ''}</p>
    ${up ? `<label class="sw ds-up">${first ? '' : `<input type="checkbox" ${gives() ? 'checked' : ''}>`}<div><b>Beim Verbessern der Noten-Erkennung helfen</b><small>Takte, die du nach einem Scan berichtigst oder bestätigst, werden im Hintergrund hochgeladen: ein kleiner Bildausschnitt mit diesem Takt und die richtigen Noten dazu, bis etwa eine Notenzeile darüber und darunter. Keine ganzen Seiten und keine Angaben zu dir oder zum Stück; nur was direkt an den Noten steht, etwa Liedtext, kann im Ausschnitt zu sehen sein. Damit wird die Erkennung trainiert. Gespeichert wird bei Cloudflare; dort ist beim Hochladen technisch die IP-Adresse sichtbar, sie wird nicht mit abgelegt. Jederzeit abschaltbar unter Einstellungen → Datenschutz.</small></div></label>` : ''}
    <details><summary>Alle Einzelheiten</summary>${TEIL.map(([h, t]) => `<h4>${h}</h4><p>${t}</p>`).join('')}${up ? '<h4>Hochgeladene Takte</h4><p>Hochgeladen wird erst, nachdem du hier zugestimmt hast. Rechtsgrundlage ist deine Einwilligung; du kannst sie für die Zukunft jederzeit zurücknehmen. Weil kein Name dabei steht, lassen sich schon hochgeladene Takte später keiner Person mehr zuordnen. Schalte es aus, wenn auf deinen Blättern etwas steht, das niemand sehen soll.</p>' : ''}<p><button type="button" class="btn" data-legal>Impressum und Datenschutzerklärung</button></p></details>
    <div class="row-inline end">${up && first ? '<button class="btn" data-no>Nein, nichts hochladen</button>' : ''}<button class="btn primary" data-ok>${up ? (first ? 'Ja, ich helfe mit' : 'Speichern') : 'Verstanden'}</button></div></div>`;
  document.body.appendChild(d); const box = d.querySelector('.ds-up input'), end = (v) => { decide(v); d.remove(); onDone(); };
  d.querySelector('[data-ok]').onclick = () => end(up && (first || !!(box && box.checked))); const no = d.querySelector('[data-no]'); if (no) no.onclick = () => end(false);
  d.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape' && !first) { d.remove(); onDone(); } if (e.key === 'Tab') { const F = [...d.querySelectorAll('input, summary, button')], i = F.indexOf(document.activeElement), n = e.shiftKey ? i - 1 : i + 1; if (n < 0 || n >= F.length) { e.preventDefault(); F[(n + F.length) % F.length].focus(); } } });
  if (!first) d.onclick = (e) => { if (e.target === d) d.remove(); };
  d.querySelector('[data-legal]').onclick = () => import('./legal.js').then((m) => m.legal('datenschutz'));
  d.querySelector('[data-ok]').focus({ preventScroll: true }); return d;
}
/** before the tour and the news; resolves when the notice has been answered */
export const privacyFirst = () => new Promise((ok) => { if (asked()) ok(false); else privacy({ first: true, onDone: () => ok(true) }); });
