// Empty music paper as a PDF: single staves, piano, choir or lines for words, to be written on with the pen.
export const PAPERS = [['one', 'Einzelne Notenlinien'], ['piano', 'Klavier (2 Zeilen)'], ['choir', 'Chor (4 Zeilen)'], ['song', 'Melodie mit Platz für Text'], ['blank', 'Ganz leer']];
export function paperPdf({ kind = 'one', pages = 1, wide = false, title = '' } = {}) {
  const W = wide ? 842 : 595, H = wide ? 595 : 842, L = 45, R = W - 45, gap = 5.4, st = gap * 4, n = { one: 1, piano: 2, choir: 4, song: 1, blank: 0 }[kind], inner = kind === 'choir' ? 30 : 34, after = { one: 36, piano: 46, choir: 42, song: 60, blank: 0 }[kind];
  const esc = (t) => [...t].map((c) => { const k = c.charCodeAt(0); return k > 255 ? '?' : /[()\\]/.test(c) ? '\\' + c : c; }).join('');
  const page = (first) => {
    let s = '0.6 w 0.25 G\n', y = H - 50; if (first && title) { s += `BT /F1 18 Tf 0 g ${Math.max(L, W / 2 - title.length * 4.6).toFixed(1)} ${H - 58} Td (${esc(title)}) Tj ET\n`; y -= 42; } const h = n * st + (n - 1) * inner; let k = n ? Math.floor((y - 40 + after) / (h + after)) : 0; const more = k > 1 ? (y - 40 - k * h - (k - 1) * after) / (k - 1) : 0;
    for (; k > 0; k--) { for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) { const q = (y - i * (st + inner) - j * gap).toFixed(2); s += `${L} ${q} m ${R} ${q} l S\n`; } if (n > 1) s += `1.2 w ${L} ${y.toFixed(2)} m ${L} ${(y - h).toFixed(2)} l S 0.6 w\n`; y -= h + after + more; }
    return s;
  };
  const O = ['<< /Type /Catalog /Pages 2 0 R >>', '', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'], kids = [];
  for (let i = 0; i < pages; i++) { const s = page(!i); O.push(`<< /Length ${s.length} >>\nstream\n${s}endstream`); O.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R >> >> /Contents ${O.length} 0 R >>`); kids.push(`${O.length} 0 R`); }
  O[1] = `<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${pages} >>`; let t = '%PDF-1.4\n'; const at = []; O.forEach((o, i) => { at.push(t.length); t += `${i + 1} 0 obj\n${o}\nendobj\n`; }); const x = t.length;
  t += `xref\n0 ${O.length + 1}\n0000000000 65535 f \n${at.map((a) => String(a).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${O.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`;
  return Uint8Array.from(t, (c) => c.charCodeAt(0));
}
