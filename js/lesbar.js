// Could the page be read at all? On handwriting the network is unsure of every single head and finds no clefs, on print it is
// not (measured: handwriting 0.34 to 0.49, dense and badly printed pages from 0.61, everything else around 0.9). Then the app
// says so instead of showing wrong notes without a word. Pure functions, test: tests/lesbar.test.mjs
const mid = (a) => (a.length ? [...a].sort((p, q) => p - q)[a.length >> 1] : 0);
// -> '' (fine, or nothing on the page at all), 'small' (picture too small), 'hand' (looks like handwriting), 'bad' (anything else)
export function hardly(r) {
  if (!r || !r.net || !(r.staves || []).length) return '';
  const H = r.staves.flatMap((s) => s.H || []), head = mid(H.map((h) => h.v)), clef = mid(r.staves.map((s) => Math.max(0, ...(s.C || []).filter((c) => c.x < s.left + r.S * 8).map((c) => c.v))));
  if (!((head < 0.5 && clef < 0.5) || (head < 0.55 && clef < 0.3))) return '';
  if (r.full && r.full.w * r.full.h < 4e5) return 'small';
  return H.length >= 12 ? 'hand' : 'bad';
}
const SAY = {
  hand: ['Das sieht nach Handschrift aus', 'Cantoro kann nur gedruckte Noten lesen. Was hier erkannt wurde, stimmt sehr wahrscheinlich nicht. Ansehen und hineinschreiben geht trotzdem: Lege das Blatt mit „Nur als PDF“ in den Dateien ab.'],
  small: ['Das Bild ist zu klein', 'So lassen sich die Noten nicht sicher lesen. Nimm das Bild in voller Größe, ein PDF oder ein neues Foto von nahem.'],
  bad: ['Das Blatt ließ sich kaum lesen', 'Fotografiere es noch einmal: gerade von oben, nah heran und mit gleichmäßigem Licht. Handschrift kann Cantoro nicht lesen.'],
};
// all pages read so far -> { t, s, all } or null. A page with hardly anything on it (a cover) is no trouble while others are fine
export function hint(results) {
  const K = results.map(hardly), n = K.length, some = K.some((k, i) => !k && results[i].staves.length), P = K.map((k, i) => [k, i + 1]).filter(([k]) => k && !(some && k === 'bad'));
  if (!P.length) return null;
  const k = ['hand', 'small', 'bad'].find((q) => P.some(([p]) => p === q)), nr = P.filter(([p]) => p === k).map(([, i]) => i), [t, s] = SAY[k];
  return { t: n > 1 && some ? `Seite ${nr.length > 6 ? nr.slice(0, 6).join(', ') + ' …' : nr.join(', ')}: ${t}` : t, s, k, all: !some };
}
