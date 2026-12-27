// The beginner mode: only the basic functions are to be seen. Everything stays loaded and works on,
// so switching back is instant. Fixed parts are marked with .pro (css hides them), menus are thinned out here.
let S = null, save = null, after = [];
export const easy = () => !!(S && S.easy);
export const onEasy = (f) => after.push(f);

const OUT = `
  [data-tab=edit]:is(.tab, .bn), #findBtn, .menu-find, #menu [data-tab=arrange], #menu [data-tab=voice], #menu [data-tab=guitar], #menu [data-act=mic], #menu [data-act=stop], #menu [data-act=piano], #menu [data-act=fs], #menu [data-act=help],
  #tab-play .quick .stepper, #tab-play .quick #qScale, #scrollLock, #kbMetro, #helpBtn, #kbPc,
  #dtAdd, #dtMore, #dtSide, #miniBtn, #tab-score .sel-wrap.mode, #measureMapRow,
  #libTabs [data-sec=col], #libFilterBtn, #libWhere, #libFolders,
  #docView [data-a=marks], #docView [data-a=klav], #docView [data-a=use], #docView [data-a=run], #docView [data-a=paste], #docView [data-a=layers], #docView .dv-t[data-t=shape], #docView .dv-t[data-t=pick], #docView .dv-star, #docView .dv-favs`;
// settings a beginner needs; all other rows and whole groups are hidden
const KEEP = '#sLabels, #sNaming, #sStartKeys, #sPlayKeys, #sInst, #sVol, #turnBtn, #sWake, #sTheme, #tourBtn, #newsBtn, #installBtn2, #installRow, #dsBtn, #dsUp, #lgBtn, #dataFolderRow, #sEasy, [data-lite]';
// what stays in the menus. A menu without any of these entries is shown as it is (sorting, choosing a folder …)
const MENU = /^(Singen & Aufführen|Üben|Am Klavier öffnen|In Setliste aufnehmen|Senden|Bearbeiten: Angaben|Löschen|Mit der Kamera scannen|Freie Noten suchen|Übungsstück|Neuer Ordner|Als Blatt Papier|An den Bildschirm angepasst|Noten größer|Noten kleiner|Seite für Seite|Zwei Seiten|Untereinander|Helles Blatt|Dunkel|Sepia)/;
export function thin(items) {
  if (!easy()) return items;
  const L = items.filter((x) => Array.isArray(x) && MENU.test(x[1])); if (!L.length) return items;
  const out = []; let head = null;
  for (const x of items) { if (typeof x === 'string') { if (x !== '-') head = x; } else if (L.includes(x)) { if (head) out.push(head); head = null; out.push(x); } }
  return out;
}
export function setupEasy(settings, saveSettings) {
  S = settings; save = saveSettings;
  document.querySelectorAll(OUT).forEach((e) => e.classList.add('pro'));
  document.querySelectorAll('#menu .menu-sec').forEach((h) => { const l = h.nextElementSibling; if (l && l.children.length && [...l.children].every((x) => x.classList.contains('pro'))) { h.classList.add('pro'); l.classList.add('pro'); } });
  const T = document.getElementById('tab-settings');
  T.querySelectorAll('.srow').forEach((r) => { if (!r.matches(KEEP) && !r.querySelector(KEEP)) r.classList.add('pro'); });
  T.querySelectorAll('.sgroup').forEach((g) => { const R = [...g.querySelectorAll('.srow')]; if (R.every((r) => r.classList.contains('pro'))) g.classList.add('pro'); });
  look();
}
function look() { document.documentElement.classList.toggle('lite', easy()); for (const f of after) f(easy()); }
export function setEasy(on) { S.easy = !!on; save(); look(); }
