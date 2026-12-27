// "Als App installieren" on iPhone and iPad: Apple gives no button for it, so the steps are shown with pictures.
const N = navigator, UA = N.userAgent || '';
export const isApple = /iPhone|iPad|iPod/.test(UA) || (/^Mac/.test(N.platform || '') && N.maxTouchPoints > 1);
/** 'safari' or 'chrome' (also Edge and Firefox: the same way) */
export const appleBrowser = /CriOS|EdgiOS|FxiOS/.test(UA) ? 'chrome' : 'safari';
const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const SHARE = svg('<path d="M12 15V3M8 6.5 12 2.5l4 4"/><path d="M8 10H6.5A1.5 1.5 0 0 0 5 11.5v8A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-8a1.5 1.5 0 0 0-1.5-1.5H16"/>');
const HOME = svg('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/>'), OK = svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>');
const WAY = {
  safari: [[SHARE, 'Teilen antippen', 'Am iPhone unten in der Leiste, am iPad oben rechts. Ist kein Teilen-Zeichen zu sehen: zuerst auf ⋯ tippen.'], [HOME, '„Zum Home-Bildschirm“', 'In der Liste etwas nach unten schieben, eventuell erst „Mehr“ antippen.'], [OK, 'Hinzufügen', 'Steht dort „Als Web-App öffnen“, bleibt der Schalter an.']],
  chrome: [[SHARE, 'Teilen antippen', 'Oben rechts in der Adresszeile.'], [HOME, '„Zum Home-Bildschirm“', 'In der Liste etwas nach unten schieben.'], [OK, 'Hinzufügen', 'Fehlt der Punkt, ist iOS älter als 16.4: dann in Safari öffnen.']],
};
/** The steps; which: the browser to start with. pieces: files already in this browser */
export function installGuide({ which = appleBrowser, pieces = 0, backup } = {}) {
  const d = document.createElement('div'); d.className = 'modal in-dlg'; let w = which;
  const draw = () => {
    d.innerHTML = `<div class="modal-card" role="dialog" aria-label="Cantoro als App installieren"><div class="in-h"><img src="icons/icon-192.png" alt="" width="56" height="56"><div><h3>Cantoro als App</h3><p>Startet vom Home-Bildschirm, ohne Browserleiste und auch ohne Internet.</p></div></div>
      <div class="in-w" role="group" aria-label="Browser">${[['safari', 'Safari'], ['chrome', 'Chrome']].map(([k, n]) => `<button type="button" data-w="${k}" aria-pressed="${k === w}">${n}</button>`).join('')}</div>
      <ol class="in-s">${WAY[w].map(([i, t, s]) => `<li><span class="in-i">${i}</span><div><b>${t}</b><small>${s}</small></div></li>`).join('')}</ol>
      ${pieces ? '<p class="in-n"><b>Deine Stücke mitnehmen:</b> Apple trennt App und Browser. Mache hier zuerst eine Sicherung und lies sie in der App unter Einstellungen → Daten wieder ein.</p>' : ''}
      <div class="row-inline end">${pieces && backup ? '<button class="btn" data-b>Sicherung speichern</button>' : ''}<button class="btn primary" data-x>Verstanden</button></div></div>`;
  };
  const key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } }, close = () => { d.remove(); removeEventListener('keydown', key, true); };
  d.onclick = (e) => { const b = e.target.closest('[data-w]'); if (b) { w = b.dataset.w; draw(); d.querySelector(`[data-w=${w}]`).focus(); } else if (e.target.closest('[data-b]')) backup(); else if (e.target === d || e.target.closest('[data-x]')) close(); };
  addEventListener('keydown', key, true); draw(); document.body.append(d); d.querySelector('[data-x]').focus(); return d;
}
