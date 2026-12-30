// Noten: how the notes of a piece without a PDF (MusicXML, MuseScore, capella …) are set on the sheet, changed while looking at it.
// The values are those of the page settings (rec.settings.layout). A sheet fitted to the screen has its own in layout.scr,
// otherwise four bars in a line for the paper would become tiny on a phone.
export const SCR = ['mpl', 'lps', 'sys', 'staff', 'lyr', 'nums', 'names'];
const STEP = [['mpl', 'Takte je Zeile', 0, 12, 1], ['lps', 'Zeilen je Seite', 0, 14, 1], ['sys', 'Zeilenabstand', 0.3, 3, 0.1], ['staff', 'Abstand der Stimmen', 0.5, 2, 0.1], ['lyr', 'Liedtext', 0.6, 1.6, 0.05]];
/** H: ico, fit() fitted to the screen, paper(k), size(v), get() the layout, set(layout), more() all settings */
export function setupForm(root, H) {
  const box = document.createElement('div'); box.className = 'dv-run dv-form hidden'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Noten formatieren'); root.append(box);
  let L = {}, t = 0;
  const val = (k) => { const s = H.fit() ? L.scr || {} : L; return s[k] ?? (k === 'nums' ? '' : k === 'names' ? 'auto' : k === 'mpl' || k === 'lps' ? 0 : 1); };
  const put = (k, v) => { if (H.fit() && SCR.includes(k)) L.scr = { ...L.scr, [k]: v }; else L[k] = v; draw(); clearTimeout(t); t = setTimeout(() => H.set(JSON.parse(JSON.stringify(L))), 350); };
  const word = (k) => { const v = val(k); return k === 'mpl' || k === 'lps' ? v || 'auto' : Math.round(v * 100) + ' %'; };
  const row = (k, name, w) => `<div class="dr-r"><span>${name}</span><button class="mini" data-f="${k}" data-d="-1" aria-label="${name}: weniger">−</button><output>${w}</output><button class="mini" data-f="${k}" data-d="1" aria-label="${name}: mehr">+</button></div>`;
  const pick = (k, name, O) => `<label class="dr-r"><span>${name}</span><select data-s="${k}">${O.map(([v, w]) => `<option value="${v}"${String(val(k)) === v ? ' selected' : ''}>${w}</option>`).join('')}</select></label>`;
  function draw() {
    const fit = H.fit();
    box.innerHTML = `<div class="dr-h"><b class="df-tt">Noten formatieren</b><button class="opts-x" data-x title="Schließen">${H.ico('x')}</button></div>
      <div class="seg df-p"><button data-p="page" class="${fit ? '' : 'on'}">Papierseite</button><button data-p="fit" class="${fit ? 'on' : ''}">Bildschirm füllen</button></div>
      <div class="df-g">${row('size', 'Notengröße', Math.round(H.size() * 100) + ' %')}${STEP.map(([k, n]) => row(k, n, word(k))).join('')}
      ${pick('nums', 'Taktzahlen', [['', 'üblich'], ['sys', 'am Zeilenanfang'], ['all', 'jeder Takt'], ['none', 'keine']])}${pick('names', 'Stimmennamen', [['auto', 'jede Zeile'], ['first', 'nur erste Zeile'], ['none', 'keine']])}
      <label class="sw"><input type="checkbox" data-h${L.hide ? ' checked' : ''}> <span>Pausierende Stimmen ausblenden</span></label></div>
      <div class="row-inline df-e"><button class="btn small" data-r>Zurücksetzen</button><span style="flex:1"></span><button class="btn small" data-m>Alle Einstellungen …</button></div>`;
  }
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const D = b.dataset;
    if ('x' in D) open(false); else if (D.p) { if ((D.p === 'fit') !== H.fit()) { H.paper(D.p); draw(); } } else if ('m' in D) { open(false); H.more(); } else if ('r' in D) { if (H.fit()) delete L.scr; else for (const k of [...SCR, 'hide']) delete L[k]; draw(); H.size(1); H.set(JSON.parse(JSON.stringify(L))); } else if (D.f === 'size') { H.size(H.size() * (D.d > 0 ? 1.1 : 1 / 1.1)); draw(); } else if (D.f) { const [, , lo, hi, st] = STEP.find((q) => q[0] === D.f); let v = val(D.f) + D.d * st; put(D.f, +Math.max(lo, Math.min(hi, v)).toFixed(2)); }
  });
  box.addEventListener('change', (e) => { const x = e.target; if (x.dataset.s) put(x.dataset.s, x.value); else if ('h' in x.dataset) put('hide', x.checked); });
  function open(on = box.classList.contains('hidden')) { box.classList.toggle('hidden', !on); if (on) { L = H.get(); draw(); } return on; }
  return { open, box, shown: () => !box.classList.contains('hidden') };
}
