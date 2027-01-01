// The words in the lane of "Mitsingen": which syllable belongs to which note of the singer's voice, also through repeats,
// and where they stand. A voice without words of its own takes them from the voice that has them at that moment.

const clean = (t) => String(t || '').replace(/ /g, ' ').trim();
/** all verses of an OSMD voice entry: { 1: { t, hy } } */
function verses(ve) {
  const D = ve && ve.LyricsEntries; if (!D) return null; let o = null;
  const add = (k, e) => { const t = clean(e && (e.Text ?? e.text)); if (!t) return; const w = e.Word, n = w && w.Syllables ? w.Syllables.length : 0, at = e.SyllableIndex ?? e.syllableIndex ?? -1; (o || (o = {}))[parseInt(k, 10) || 1] = { t: t.replace(/^\d+\.\s*/, ''), hy: n > 1 ? at < n - 1 : /[-‐]$/.test(t) }; };
  if (D.forEach) D.forEach((k, e) => { add(k, e); }); return o;
}
/** { list: [{ t: start in the player's time, e: until when the note sounds, text, hy }], max: how many verses there are, from: words of another voice } */
export function words(score, verse = 0) {
  const g = score.sing, st = score.steps, out = [], none = { list: [], max: 0, from: false }; if (!g || !st.length) return none;
  const mem = new Map(), of = (n) => { const ve = n.src && n.src.ParentVoiceEntry; if (!ve) return null; if (!mem.has(ve)) mem.set(ve, verses(ve)); return mem.get(ve); };
  // who has words: the own voice, else the other voice of the staff, else the staff next to it with the most of them
  const mine = new Set(), count = new Map(); let own = 0;
  st.forEach((s, i) => { for (const n of s.notes) { if (n.tied || n.cue) continue; if (score.isMine(n, s)) { mine.add(i); if (of(n)) own++; } if (of(n)) count.set(n.staff, (count.get(n.staff) || 0) + 1); } });
  if (!mine.size || !count.size) return none; const alone = own >= Math.max(1, mine.size * 0.12), most = Math.max(...count.values());
  const donor = alone ? g.staff : count.has(g.staff) ? g.staff : [...count].filter(([, n]) => n > most * 0.4).sort((a, b) => Math.abs(a[0] - g.staff) - Math.abs(b[0] - g.staff) || a[0] - b[0])[0][0];
  let max = 1, till = -1; const has = new Map(); // bar → the verses that are written there
  const pick = (s, i) => { const l = s.notes.filter((n) => !n.tied && !n.cue && n.staff === donor && of(n)); if (!l.length) return null; return alone ? l.find((n) => score.isMine(n, s)) || null : l[0]; };
  const lent = (n) => alone && g.v != null && n.v !== g.v; // printed once for both voices: its words are numbered like those of the upper voice
  const P = st.map((s, i) => { const n = pick(s, i); if (n && !lent(n)) { const v = of(n), m = has.get(s.meas) || has.set(s.meas, new Set()).get(s.meas); for (const k in v) { m.add(+k); max = Math.max(max, +k); } } return n; });
  // the words of a lower voice stand further down (its first verse is line 2 or 3)
  const off = Math.min(...[...has.values()].flatMap((m) => [...m]), 99) - 1; if (off > 0 && off < 98) { max -= off; has.forEach((m, k) => has.set(k, new Set([...m].map((q) => q - off)))); } const sh = off > 0 && off < 98 ? off : 0;
  st.forEach((s, i) => { const n = P[i]; if (!n || !lent(n)) return; const m = has.get(s.meas) || has.set(s.meas, new Set()).get(s.meas); for (const k in of(n)) { m.add(+k); max = Math.max(max, +k); } });
  st.forEach((s, i) => {
    for (const n of s.notes) if (score.isMine(n, s)) till = Math.max(till, s.t + n.len * s.spw);
    const n = P[i]; if (!n || (!mine.has(i) && till <= s.t + 0.02)) return; // the own voice is silent here
    const have = has.get(s.meas), want = (s.pass || 1) + verse, k = have.has(want) ? want : have.has((s.pass || 1)) && !verse ? s.pass || 1 : have.has(1) ? 1 : Math.min(...have), x = of(n)[lent(n) ? k : k + sh]; if (!x) return;
    out.push({ t: s.t, e: s.t + n.len * s.spw, text: x.t.replace(/[-‐]$/, ''), hy: x.hy });
  });
  return { list: out, max, from: !alone };
}
/** widths, and how many seconds fit into the lane so that the syllables do not push each other away */
export function fit(list, rate, w, measure, most, least) {
  const need = []; list.forEach((q, i) => { q.w = measure(q.text); const n = list[i + 1]; if (n) { const d = (n.t - q.t) / rate; if (d > 0.02 && d < 3) need.push((q.w + (q.hy ? 11 : 7)) / d); } });
  if (!need.length) return most; need.sort((a, b) => a - b); return Math.max(least, Math.min(most, w / need[Math.floor(need.length * 0.88)]));
}
/** draws the row. x(sec) → px, cur = now in seconds, at the player's tempo */
export function drawWords(g, list, { x, cur, rate, w, y, line, colors }) {
  let lo = 0, hi = list.length; while (lo < hi) { const m = (lo + hi) >> 1; if (list[m].t / rate <= cur + 0.03) lo = m + 1; else hi = m; } const now = lo - 1; // the syllable that sounds
  const nx = [], gap = (q) => (q.hy ? 11 : 7); let end = -1e9, a = Math.max(0, now - 24); const pos = [];
  for (let i = a; i < list.length; i++) { const q = list[i], p = Math.max(x(q.t / rate), end); if (p > w) break; pos.push([q, p, i]); end = p + q.w + gap(q); }
  for (let k = pos.length - 1; k >= 0; k--) { const [q, p, i] = pos[k]; if (i !== now) continue; const next = pos[k + 1]; pos[k][1] = Math.max(p, Math.min(line - q.w / 2, next ? next[1] - q.w - gap(q) : 1e9)); } // a long note keeps its word at the line
  let shown = 0;
  for (let k = 0; k < pos.length; k++) {
    const [q, p, i] = pos[k]; if (p + q.w < 0) continue; const on = i === now && cur < q.e / rate + 0.6; if (i >= now) shown++;
    g.globalAlpha = i < now || (i === now && !on) ? 0.45 : 1; g.fillStyle = on ? colors.on : colors.text; g.fillText(q.text, p, y);
    if (q.hy && pos[k + 1]) { const r = pos[k + 1][1], m = (p + q.w + r) / 2; g.fillRect(m - 2.5, y, 5, 1.5); }
  }
  g.globalAlpha = 1;
  if (!shown || (shown === 1 && now >= 0 && cur > list[now].e / rate + 0.6)) { // a long rest: what comes next
    const L = list.slice(now + 1, now + 9); if (L.length && x(L[0].t / rate) > w) { let s = ''; L.forEach((q) => { s += q.text + (q.hy ? '' : ' '); }); s = 'gleich: ' + s.trim() + ' …'; g.globalAlpha = 0.6; g.fillStyle = colors.text; g.fillText(s, Math.max(line + 10, w - g.measureText(s).width - 10), y); g.globalAlpha = 1; return s; }
  }
  return now >= 0 ? list[now].text : '';
}
