// The tools for choosing notes and for what is chosen: a narrow column beside the sheet (left or right), on a phone a row above it.
// Every tool has its own sign; what needs a selection is pale until there is one, so nothing jumps.
const s = (d, o = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${o}>${d}</svg>`;
const N = (x, y, up = true, fill = true) => `<ellipse cx="${x}" cy="${y}" rx="2.9" ry="2.2" transform="rotate(-20 ${x} ${y})" fill="${fill ? 'currentColor' : 'none'}" stroke-width="${fill ? 0 : 1.5}"/><path d="M${up ? x + 2.6 : x - 2.6} ${y}v${up ? -9 : 9}" stroke-width="1.5"/>`, D = 'stroke-dasharray="2.6 2.4"', use = (i) => `<svg class="i" aria-hidden="true"><use href="#i-${i}"/></svg>`;
const staff = (a, b) => [7, 10.5, 13.5, 17].map((y) => `<path d="M${a} ${y}H${b}" stroke-width="1" opacity=".55"/>`).join('');
/** [group, [[id, title, sign, needs a selection]]] */
export const TOOLS = [
  ['Wählen', [
    ['multi', 'Mehrere: Tippen wählt Noten dazu oder ab, über freie Fläche ziehen = Lasso (Strg+Klick)', s(`<rect x="3" y="3" width="18" height="18" rx="3" ${D}/>${N(11, 15)}`)],
    ['range', 'Bereich: Tippen erweitert die Auswahl bis dorthin (Shift+Klick, Shift+←→)', s(`<path d="M7 4H4v16h3M17 4h3v16h-3"/><path d="M8 12h8M13.5 9l3 3-3 3"/>`)],
    ['bar', 'Ganzen Takt in dieser Zeile auswählen (oder Doppelklick auf eine leere Stelle)', s(`${staff(4, 20)}<path d="M4 6v12M20 6v12"/><path d="M8 12h8" stroke-width="4" opacity=".9"/>`)],
    ['meas', 'Ganzen Takt in allen Zeilen auswählen', s('<path d="M4 3v18M20 3v18"/><path d="M8 7h8M8 12h8M8 17h8" stroke-width="3"/>')],
    ['line', 'Ganze Zeile: alle Noten dieser Stimme auswählen', s('<path d="M2.5 12h19" stroke-width="4.5" opacity=".9"/><path d="M4 6h16M4 18h16" stroke-width="1" opacity=".55"/>')],
    ['toEnd', 'Ab hier bis zum Ende dieser Stimme auswählen', s('<path d="M4 7v10"/><path d="M7 12h11" stroke-width="3"/><path d="M21 6v12"/><path d="M14.5 8l4 4-4 4"/>')],
    ['all', 'Alles auswählen (Strg+A)', s('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M7.5 8.5h9M7.5 12h9M7.5 15.5h9" stroke-width="2.2"/>')],
    ['similar', 'Ähnliche Noten auswählen: gleicher Wert, gleicher Ton, mit Text …', s(`${N(7, 18)}${N(17, 18)}<path d="M4 3.5h16" ${D}/>`)],
  ]],
  ['Verschieben', [
    ['stepU', 'Einen Ton der Tonleiter höher (Alt+↑) – oder nach oben ziehen', s('<path d="M12 19V5M6 11l6-6 6 6"/>'), 1],
    ['stepD', 'Einen Ton der Tonleiter tiefer (Alt+↓)', s('<path d="M12 5v14M6 13l6 6 6-6"/>'), 1],
    ['semiU', 'Halbton höher (↑)', '<b>♯</b>', 1], ['semiD', 'Halbton tiefer (↓)', '<b>♭</b>', 1],
    ['octU', 'Oktave höher (Strg+↑)', '<b>8<sup>▴</sup></b>', 1], ['octD', 'Oktave tiefer (Strg+↓)', '<b>8<sub>▾</sub></b>', 1],
    ['left', 'Einen Platz nach links (Alt+←)', s('<path d="M19 12H5M11 6l-6 6 6 6"/>'), 1], ['right', 'Einen Platz nach rechts (Alt+→)', s('<path d="M5 12h14M13 6l6 6-6 6"/>'), 1],
  ]],
  ['Umformen', [
    ['rhythm', 'Rhythmus: die Noten behalten ihre Töne und bekommen einen anderen Rhythmus', s(`<ellipse cx="5.5" cy="18" rx="2.7" ry="2" fill="currentColor" stroke="none"/><ellipse cx="15.5" cy="18" rx="2.7" ry="2" fill="currentColor" stroke="none"/><path d="M8 18V6M18 18V6" stroke-width="1.5"/><path d="M8 6h10" stroke-width="3.2"/><circle cx="21" cy="17" r="1.2" fill="currentColor" stroke="none"/>`)],
    ['repitch', 'Neue Töne: der Rhythmus bleibt, du spielst oder tippst andere Töne', s(`${N(6, 18)}<path d="M13 8h8M18 5l3 3-3 3M13 15h8"/>`)],
    ['durU', 'Notenwerte verdoppeln', '<b>×2</b>', 1], ['durD', 'Notenwerte halbieren', '<b>÷2</b>', 1],
    ['retro', 'Krebs: Reihenfolge umkehren', s('<path d="M4 8h13M13 4l4 4-4 4M20 16H7M11 12l-4 4 4 4"/>'), 1],
    ['inv', 'Umkehrung: Töne an der ersten Note spiegeln', s(`<path d="M3 12h18" ${D}/><path d="M7 9l5-5 5 5M7 15l5 5 5-5"/>`), 1],
    ['stem', 'Hälse umdrehen. Noch einmal: wieder zurück', s(`${N(7, 17)}${N(17, 7, false)}`), 1],
    ['enh', 'Enharmonisch verwechseln, z. B. fis ↔ ges (J)', '<b class="sm">♯/♭</b>', 1],
    ['top', 'Nur die oberste Note jedes Akkords auswählen', s('<ellipse cx="12" cy="6" rx="3.6" ry="2.6" fill="currentColor"/><ellipse cx="12" cy="12.5" rx="3.2" ry="2.3" stroke-width="1.2" opacity=".6"/><ellipse cx="12" cy="18.5" rx="3.2" ry="2.3" stroke-width="1.2" opacity=".6"/>'), 1],
    ['bottom', 'Nur die unterste Note jedes Akkords auswählen', s('<ellipse cx="12" cy="18" rx="3.6" ry="2.6" fill="currentColor"/><ellipse cx="12" cy="11.5" rx="3.2" ry="2.3" stroke-width="1.2" opacity=".6"/><ellipse cx="12" cy="5.5" rx="3.2" ry="2.3" stroke-width="1.2" opacity=".6"/>'), 1],
  ]],
  ['Kopieren', [
    ['copy', 'Kopieren (Strg+C)', use('copy'), 1], ['cut', 'Ausschneiden (Strg+X)', use('cut'), 1], ['paste', 'Einfügen (Strg+V)', use('paste')],
    ['pasteAs', 'Einfügen als …: nur Rhythmus, nur Töne, nur Text, nur Zeichen', s('<path d="M8 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h7"/><rect x="8" y="3" width="6" height="4" rx="1"/><path d="M14 5h2a2 2 0 0 1 2 2v3M17 14v6M14 17h6"/>')],
    ['dup', 'Dahinter verdoppeln (Strg+D)', s('<rect x="3" y="7" width="8" height="10" rx="1.5" fill="currentColor"/><rect x="13" y="7" width="8" height="10" rx="1.5"/>'), 1], ['del', 'Löschen: Die Noten werden zu Pausen (Entf)', use('trash'), 1],
  ]],
];
export const barHtml = () => `<div class="sb-head"><b id="edSelTxt" class="sb-txt" aria-live="polite">Auswahl</b><button class="pbtn" data-sb="clear" title="Auswahl aufheben (Esc)" aria-label="Auswahl aufheben" data-need>${use('x')}</button></div>`
  + TOOLS.map(([g, l]) => `<div class="pal-sec" data-l="${g}">${l.map(([id, t, svg, need]) => `<button class="pbtn" data-sb="${id}" title="${t}" aria-label="${t.split(/[:(]/)[0].trim()}"${id === 'multi' ? ' id="edMulti"' : ''}${need ? ' data-need' : ''}${id === 'pasteAs' ? ' aria-haspopup="menu"' : ''}>${svg}</button>`).join('')}</div>`).join('')
  + `<div class="pal-sec sb-more"><button class="pbtn" data-sb="tools" aria-haspopup="menu" title="Weitere Werkzeuge: Notenkopf und Farbe, Takte teilen, Stimmen verteilen …" aria-label="Weitere Werkzeuge"><b>…</b></button><button class="pbtn sb-side" data-sb="side" title="Leiste auf die andere Seite" aria-label="Leiste auf die andere Seite">${s('<path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4"/>')}</button></div>`;
