// Impressum, data protection, use and licences: one window with four tabs. Who runs the page stands in legal-config.js
import { LEGAL as L, legalReady } from './legal-config.js';
import { canGive } from './spende.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const link = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
const open_ = `<p class="lg-miss">${L.email ? 'Name und Anschrift' : 'Name, Anschrift und E-Mail'} des Betreibers sind hier noch nicht eingetragen.</p>`;
const addr = () => (legalReady() ? `<p>${[L.name, L.street, L.city, L.country].filter(Boolean).map(esc).join('<br>')}</p>` : open_);
const mail = () => `<a href="mailto:${esc(L.email)}">${esc(L.email)}</a>`;
const list = (A) => `<ul>${A.map(([b, t]) => `<li><b>${b}</b>${t}</li>`).join('')}</ul>`;

const impressum = () => `<h3>Angaben gemäß § 5 DDG</h3>${addr()}
  ${L.email ? `<h3>Kontakt</h3><p>E-Mail: ${mail()}${L.phone ? `<br>Telefon: ${esc(L.phone)}` : ''}</p>` : ''}${legalReady() ? `<h3>Verantwortlich für den Inhalt</h3><p>${esc(L.name)}, Anschrift wie oben.</p>` : ''}
  <h3>Art des Angebots</h3><p>Cantoro ist ein privates, nicht kommerzielles Projekt: eine Web-App zum Singen, Üben und Notenschreiben. Es gibt keine kostenpflichtigen Leistungen und keine Werbung.</p>
  <h3>Haftung für Inhalte und Links</h3><p>Die Inhalte wurden mit Sorgfalt erstellt. Eine Gewähr für Richtigkeit, Vollständigkeit und Aktualität gibt es nicht. Für verlinkte Seiten sind ihre Betreiber verantwortlich; werden Rechtsverletzungen bekannt, wird der Link entfernt.</p>
  <h3>Urheberrecht und Marken</h3><p>Programm und Texte dieser Seite sind urheberrechtlich geschützt, soweit unter „Lizenzen“ nichts anderes steht. MobileSheets, MuseScore, capella, IMSLP und andere genannte Namen gehören ihren Inhabern. Cantoro gehört zu keinem dieser Anbieter.</p>`;

const datenschutz = () => `<p>Kurz gesagt: <b>Deine Noten und Einstellungen bleiben auf deinem Gerät.</b> Es gibt kein Konto, keine Cookies, keine Werbung und keine Besucherzählung.</p>
  <h3>1. Verantwortlich</h3>${addr()}${L.email ? `<p>E-Mail: ${mail()}</p>` : ''}
  <h3>2. Aufruf der Seite</h3><p>Die Seite liegt bei <b>GitHub Pages</b> (GitHub Inc., USA). Beim Laden verarbeitet GitHub technisch nötige Daten wie IP-Adresse, Zeitpunkt, Datei und Browser. Der Betreiber von Cantoro bekommt diese Daten nicht. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO (sichere Bereitstellung). Einzelheiten: ${link('https://docs.github.com/de/site-policy/privacy-policies/github-general-privacy-statement', 'Datenschutzerklärung von GitHub')}. Schriften, Klänge und Programmteile liegen auf demselben Server, es wird nichts von Dritten nachgeladen.</p>
  <h3>3. Speicher in deinem Browser</h3><p>Noten, Scans, Notizen, Aufnahmen und Einstellungen liegen im Speicher dieses Browsers und, wenn du es einrichtest, in deinem eigenen Ordner. Das ist für die Funktionen nötig, die du benutzt (§ 25 Abs. 2 Nr. 2 TDDDG).</p>
  <h3>4. Mikrofon und Kamera</h3><p>Nur wenn du sie einschaltest. Töne und Bilder wertet dein Gerät selbst aus. Sie werden nicht verschickt. Das gilt auch für den Gesangscoach: Er misst Mund, Kopf und Schultern im laufenden Bild und speichert davon weder Bilder noch Messpunkte.</p>
  <h3>5. Dienste, die nur du einschaltest</h3>${list([
    ['IMSLP-Suche: ', 'schickt dein Suchwort über den Cloudflare-Dienst dieser App an imslp.org, sonst an wikidata.org. Cloudflare bzw. Wikidata sehen dabei deine IP-Adresse; öffnest du ein Werk, auch imslp.org.'],
    ['Google Drive, Nextcloud, NAS: ', 'Abgleich mit deinem eigenen Speicher, erst nachdem du ihn verbunden hast. Dort gelten die Bedingungen des Anbieters. Bei „Mit Google anmelden“ laufen die Anmeldung und ihre Erneuerung über Cloudflare. Dort wird nichts davon gespeichert, und deine Noten gehen direkt vom Gerät zu Google.'],
    ['Geräte verbinden: ', 'direkt von Gerät zu Gerät, ohne Server dazwischen.'],
  ])}
  ${canGive() ? '<h3>6. Hochgeladene Takte</h3><p>Nur mit deiner Zustimmung: Takte, die du nach einem Scan berichtigst oder bestätigst (auch nach dem Vorschlag einer KI), werden als kleiner Bildausschnitt mit den richtigen Noten zu Cloudflare (Cloudflare Inc., USA) hochgeladen und zum Training der Noten-Erkennung benutzt. Ohne Namen, Titel und ganze Seiten. Liedtext neben den Noten kann im Ausschnitt zu sehen sein. Rechtsgrundlage ist deine Einwilligung (Art. 6 Abs. 1 lit. a DSGVO). Du kannst sie in den Einstellungen für die Zukunft zurücknehmen. Schon hochgeladene Takte lassen sich keiner Person zuordnen.</p>' : ''}
  <h3>${canGive() ? 7 : 6}. Löschen</h3><p>Stücke und Scans löschst du in der App. Alles auf einmal verschwindet, wenn du im Browser die Daten dieser Seite löschst.</p>
  <h3>${canGive() ? 8 : 7}. Deine Rechte</h3><p>Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung, Datenübertragbarkeit und Widerspruch (Art. 15 bis 21 DSGVO). Du kannst dich bei einer Datenschutz-Aufsichtsbehörde beschweren${L.authority ? `, zum Beispiel bei: ${esc(L.authority)}` : ''}.</p>`;

const nutzung = () => list([
  ['Privates Projekt. ', 'Funktionen können sich ändern oder Fehler haben. Es gibt keinen Anspruch darauf, dass die Seite immer erreichbar ist.'],
  ['Eigene Sicherung. ', 'Deine Daten liegen nur bei dir. Lege unter Einstellungen → Daten regelmäßig eine Sicherung an.'],
  ['Konzerte. ', 'Probiere dein Programm vorher auf demselben Gerät aus und nimm für wichtige Auftritte Noten auf Papier mit.'],
  ['Stimme. ', 'Übungen und Rückmeldungen ersetzen weder Gesangsunterricht noch ärztlichen Rat. Höre auf, wenn etwas weh tut oder du heiser wirst.'],
  ['Noten anderer. ', 'Lade, scanne und teile nur Noten, bei denen du das darfst. Verantwortlich für deine Dateien bist du.'],
  ['Erkannte Noten. ', 'Die Noten-Erkennung macht Fehler. Prüfe das Ergebnis, bevor du damit probst.'],
  ['Haftung. ', 'Unbeschränkt bei Vorsatz und grober Fahrlässigkeit sowie bei Schäden an Leben, Körper oder Gesundheit. Im Übrigen ist sie ausgeschlossen, soweit das Gesetz es zulässt.'],
]);

const lizenzen = () => list([
  ['OpenSheetMusicDisplay', ' (Notenbild), © PhonicScore, BSD-3-Clause'],
  ['PDF.js', ' (PDF anzeigen), © Mozilla, Apache 2.0'],
  ['pdf-lib', ' (PDF schreiben), © Andrew Dillon, MIT'],
  ['TensorFlow.js', ' (neuronale Netze ausführen), © Google, Apache 2.0'],
  ['MediaPipe', ' (Gesicht und Schultern im Gesangscoach), © The MediaPipe Authors, Google, Apache 2.0'],
  ['Basic Pitch', ' (Aufnahme in Noten), © Spotify, Apache 2.0'],
  ['Tesseract und Tesseract.js', ' (Texterkennung), Apache 2.0'],
  ['LAME / lamejs', ' (MP3 schreiben), LGPL'],
  ['jsQR', ', Apache 2.0, und <b>QR Code Generator</b>, © Kazuhiko Arase, MIT'],
  ['Salamander Grand Piano V3', ' (Klavierklang), © Alexander Holm, CC BY 3.0, verkleinert'],
  ['MuseScore_General', ' (Instrumente), MIT, einzeln entnommen und verkleinert'],
  ['wordfreq', ' (Wortlisten für Liedtexte), © Robyn Speer, Daten CC BY-SA 4.0, gekürzt und ergänzt'],
]) + `<p>Die vollständigen Lizenztexte liegen bei den Dateien im ${link('https://github.com/studio-toro/Cantoro', 'Quelltext auf GitHub')}. Die Netze der Noten-Erkennung sind eigene Entwicklungen.</p>`;

const TABS = [['impressum', 'Impressum', impressum], ['datenschutz', 'Datenschutz', datenschutz], ['nutzung', 'Nutzung', nutzung], ['lizenzen', 'Lizenzen', lizenzen]];
export function legal(tab = 'impressum') {
  const old = document.getElementById('lgDlg'); if (old) old.remove();
  const from = document.activeElement, d = document.createElement('div'); d.id = 'lgDlg'; d.className = 'modal lib-dlg np-dlg lg-dlg'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Rechtliches');
  d.innerHTML = `<div class="modal-card"><div class="ns-h"><h3>Rechtliches</h3><button class="icon-btn" data-x aria-label="Schließen" title="Schließen"><svg class="i"><use href="#i-x"/></svg></button></div>
    <div class="ns-tabs" role="tablist">${TABS.map(([k, t]) => `<button type="button" role="tab" data-t="${k}">${t}</button>`).join('')}</div><div class="np lg" tabindex="0"></div></div>`;
  const box = d.querySelector('.lg'), show = (k) => {
    d.querySelectorAll('[data-t]').forEach((b) => { const on = b.dataset.t === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    box.innerHTML = TABS.find((t) => t[0] === k)[2]() + `<p class="lg-st">Stand: ${esc(L.updated)}</p>`; box.scrollTop = 0;
  };
  const end = () => { d.remove(); if (from && from.isConnected) from.focus({ preventScroll: true }); };
  d.onclick = (e) => { const b = e.target.closest('[data-t]'); if (b) show(b.dataset.t); else if (e.target === d || e.target.closest('[data-x]')) end(); };
  d.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') end(); });
  document.body.appendChild(d); show(TABS.some((t) => t[0] === tab) ? tab : 'impressum'); d.querySelector('[data-x]').focus({ preventScroll: true }); return d;
}
