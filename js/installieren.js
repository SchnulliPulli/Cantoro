// "Als App installieren": the steps for every system and browser, with pictures. Where the browser offers it, a button does it at once.
const N = navigator, UA = N.userAgent || '';
export const isApple = /iPhone|iPad|iPod/.test(UA) || (/^Mac/.test(N.platform || '') && N.maxTouchPoints > 1);
/** the system and browser of this device */
export const mySystem = isApple ? 'ios' : /Android/.test(UA) ? 'android' : /Mac/.test(N.platform || UA) ? 'mac' : 'pc';
export const myBrowser = /CriOS|EdgiOS|FxiOS/.test(UA) ? 'chrome' : isApple ? 'safari' : /SamsungBrowser/.test(UA) ? 'samsung' : /Firefox/.test(UA) ? 'firefox' : /Edg/.test(UA) ? 'edge' : /Chrome/.test(UA) ? 'chrome' : mySystem === 'mac' ? 'safari' : 'chrome';
const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const SHARE = svg('<path d="M12 15V3M8 6.5 12 2.5l4 4"/><path d="M8 10H6.5A1.5 1.5 0 0 0 5 11.5v8A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-8a1.5 1.5 0 0 0-1.5-1.5H16"/>');
const HOME = svg('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/>'), OK = svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>');
const DOTS = svg('<path d="M12 5.500v.01M12 12v.01M12 18.500v.01" stroke-width="3.200"/>'), DOTSH = svg('<path d="M5.500 12h.01M12 12h.01M18.500 12h.01" stroke-width="3.200"/>'), LINES = svg('<path d="M4 7h16M4 12h16M4 17h16"/>'), BAR = svg('<path d="M12 4H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-1.500M8 20.500h8M17 3.500v7M14 7.800l3 3 3-3"/>'), DOCK = svg('<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 16h.01M12 16h.01M17 16h.01" stroke-width="3"/>');
const FERTIG = [OK, 'Bestätigen', 'Cantoro liegt danach bei deinen Apps.'];
const SYS = [['android', 'Android'], ['ios', 'iPhone, iPad'], ['pc', 'PC'], ['mac', 'Mac']];
// the names in the menus change a little from version to version
const WAY = {
  android: {
    chrome: ['Chrome', [[DOTS, 'Menü ⋮ öffnen', 'Oben rechts.'], [HOME, '„Zum Startbildschirm hinzufügen“', 'Oder „App installieren“, je nach Version.'], [OK, '„Installieren“', 'Cantoro liegt danach bei deinen Apps.']]],
    samsung: ['Samsung', [[LINES, 'Menü ☰ öffnen', 'Unten rechts. Zeigt die Adresszeile ein Installieren-Zeichen, geht auch das.'], [HOME, 'Zum Startbildschirm hinzufügen', 'Manchmal steht das unter „Seite hinzufügen zu“ → „Startbildschirm“.'], FERTIG]],
    edge: ['Edge', [[LINES, 'Menü öffnen', 'Unten in der Leiste.'], [HOME, '„Zum Smartphone hinzufügen“', 'Oder „App installieren“, je nach Version. Eventuell etwas weiterwischen.'], FERTIG]],
    firefox: ['Firefox', [[DOTS, 'Menü ⋮ öffnen', 'Neben der Adresszeile.'], [HOME, '„Zum Startbildschirm hinzufügen“', 'Oder „App installieren“, je nach Version.'], FERTIG]],
  },
  ios: {
    safari: ['Safari', [[SHARE, 'Teilen antippen', 'Am iPhone unten in der Leiste, am iPad oben rechts. Ist kein Teilen-Zeichen zu sehen: zuerst auf ⋯ tippen.'], [HOME, '„Zum Home-Bildschirm“', 'In der Liste etwas nach unten schieben, eventuell erst „Mehr“ antippen.'], [OK, 'Hinzufügen', 'Steht dort „Als Web-App öffnen“, bleibt der Schalter an.']]],
    chrome: ['Chrome und andere', [[SHARE, 'Teilen antippen', 'Oben rechts in der Adresszeile, sonst im Menü ⋯.'], [HOME, '„Zum Home-Bildschirm“', 'In der Liste etwas nach unten schieben.'], [OK, 'Hinzufügen', 'Fehlt der Punkt, ist iOS älter als 16.4: dann in Safari öffnen.']]],
  },
  pc: {
    chrome: ['Chrome', [[BAR, 'Zeichen in der Adresszeile', 'Ganz rechts, ein kleiner Bildschirm mit Pfeil. Fehlt es: Menü ⋮ → „Streamen, speichern und teilen“.'], [OK, '„Installieren“', 'Cantoro bekommt ein eigenes Fenster und steht im Startmenü.']]],
    edge: ['Edge', [[BAR, 'App-Zeichen in der Adresszeile', 'Fehlt es: Menü ⋯ → „Weitere Tools“ → „Apps“ → „Diese Website als App installieren“.'], [OK, '„Installieren“', 'Auf Wunsch gleich an Taskleiste und Startmenü heften.']]],
    firefox: ['Firefox', [[BAR, 'Web-App-Zeichen in der Adresszeile', 'Nur unter Windows, ab Firefox 143.'], [DOCK, 'Zur Taskleiste hinzufügen', 'Unter Linux bietet Firefox das nicht an: dort Chrome oder Edge nehmen.']]],
  },
  mac: {
    safari: ['Safari', [[LINES, 'Menü „Ablage“', 'Oben am Bildschirm, ab macOS 14 (Sonoma).'], [DOCK, '„Zum Dock hinzufügen“', 'Oder über das Teilen-Zeichen.'], [OK, 'Hinzufügen', 'Cantoro startet danach aus dem Dock.']]],
    chrome: ['Chrome', [[BAR, 'Zeichen in der Adresszeile', 'Ganz rechts, ein kleiner Bildschirm mit Pfeil. Fehlt es: Menü ⋮ → „Streamen, speichern und teilen“.'], FERTIG]],
    edge: ['Edge', [[BAR, 'App-Zeichen in der Adresszeile', 'Fehlt es: Menü ⋯ → „Weitere Tools“ → „Apps“.'], FERTIG]],
  },
};
/** The steps; sys, which: system and browser to start with. pieces: files already in this browser. now: the browser can do it by itself */
export function installGuide({ sys = mySystem, which = myBrowser, pieces = 0, backup, now } = {}) {
  const d = document.createElement('div'), from = document.activeElement; d.className = 'modal in-dlg'; let y = sys, w = which;
  const seg = (name, l, on, k) => `<div class="in-w" role="group" aria-label="${name}">${l.map(([v, n]) => `<button type="button" data-${k}="${v}" aria-pressed="${v === on}">${n}</button>`).join('')}</div>`;
  const draw = () => {
    const W = WAY[y]; if (!W[w]) w = Object.keys(W)[0]; const apart = pieces && y === mySystem && (y === 'ios' || (y === 'mac' && w === 'safari')), self = now && y === mySystem && w === myBrowser;
    d.innerHTML = `<div class="modal-card" role="dialog" aria-modal="true" aria-label="Cantoro als App installieren"><div class="in-h"><img src="icons/icon-192.png" alt="" width="56" height="56"><div><h3>Cantoro als App</h3><p>Eigenes Symbol, ohne Browserleiste und auch ohne Internet.</p></div></div>
      ${seg('Gerät', SYS, y, 'y')}${seg('Browser', Object.entries(W).map(([k, v]) => [k, v[0]]), w, 'w')}
      <ol class="in-s">${W[w][1].map(([i, t, s]) => `<li><span class="in-i">${i}</span><div><b>${t}</b><small>${s}</small></div></li>`).join('')}</ol>
      ${apart ? '<p class="in-n"><b>Deine Stücke mitnehmen:</b> Apple trennt App und Browser. Mache hier zuerst eine Sicherung und lies sie in der App unter Einstellungen → Daten wieder ein.</p>' : ''}
      <div class="row-inline end">${apart && backup ? '<button class="btn" data-b>Sicherung speichern</button>' : ''}${self ? '<button class="btn" data-x>Schließen</button><button class="btn primary" data-n>Jetzt installieren</button>' : '<button class="btn primary" data-x>Verstanden</button>'}</div></div>`;
  };
  const close = () => { d.remove(); removeEventListener('keydown', key, true); if (from && from.isConnected) from.focus({ preventScroll: true }); };
  const key = (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); close(); } else if (e.key === 'Tab') { const F = [...d.querySelectorAll('button')], i = F.indexOf(document.activeElement), n = i + (e.shiftKey ? -1 : 1); if (i < 0 || n < 0 || n >= F.length) { e.preventDefault(); F[e.shiftKey ? F.length - 1 : 0].focus(); } }
  };
  d.onclick = (e) => {
    const b = e.target.closest('[data-w], [data-y]');
    if (b) { if (b.dataset.y) { y = b.dataset.y; w = y === mySystem ? myBrowser : ''; } else w = b.dataset.w; draw(); d.querySelector(b.dataset.y ? `[data-y=${y}]` : `[data-w=${w}]`).focus(); } else if (e.target.closest('[data-b]')) backup(); else if (e.target.closest('[data-n]')) { close(); now(); } else if (e.target === d || e.target.closest('[data-x]')) close();
  };
  addEventListener('keydown', key, true); draw(); document.body.append(d); d.querySelector('[data-n], .primary').focus({ preventScroll: true }); return d;
}
