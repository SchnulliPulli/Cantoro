// Toro, the singing coach: a small bull in a tailcoat (CanTORO). toro(mood) gives his picture as SVG.
// moods: idle, happy, cheer, think, listen, sing, sorry, show (raises the baton)
const INK = '#2b1d1a', HIDE = '#8a5a44', LIGHT = '#a8745a', DARK = '#6d4535', MUZ = '#e9c3ab', HORN = '#f3e6cf', COAT = '#232338', COAT2 = '#2f2f4b';
const arc = (x, up) => `<path d="M${x - 5} ${up ? 53 : 51}q5 ${up ? -6 : 6} 10 0" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" fill="none"/>`;
const eye = (x, dx = 0, dy = 0, r = 4.3) => `<g class="to-eye"><ellipse cx="${x}" cy="52" rx="${r}" ry="${r + 1}" fill="${INK}"/><circle cx="${x + 1.4 + dx}" cy="${50 + dy}" r="1.5" fill="#fff"/></g>`;
const EYES = {
  idle: eye(46) + eye(74), show: eye(46) + eye(74), happy: arc(46, 1) + arc(74, 1), cheer: arc(46, 1) + arc(74, 1), sing: arc(46) + arc(74),
  think: eye(46, 0, -2) + eye(74, 0, -2), listen: arc(46) + arc(74), sorry: eye(46, 0, 1, 3.8) + eye(74, 0, 1, 3.8),
};
const BROW = {
  idle: 'M40 42q6-3 11-1M69 41q6-2 11 1', show: 'M40 42q6-3 11-1M69 41q6-2 11 1', happy: 'M40 42q6-4 11-1M69 41q6-3 11 1', cheer: 'M40 40q6-4 11-1M69 39q6-3 11 1', sing: 'M40 41q6-4 11-2M69 39q6-2 11 2',
  think: 'M40 42q6-2 11 0M69 38q6-4 11 0', listen: 'M40 42q6-3 11-1M69 41q6-2 11 1', sorry: 'M40 43q6-1 11-5M69 38q6 4 11 5',
};
const smile = `<path d="M52 83q8 6 16 0" stroke="${INK}" stroke-width="2.4" stroke-linecap="round" fill="none"/>`;
const MOUTH = {
  idle: smile, show: smile, listen: `<path d="M54 83q6 4 12 0" stroke="${INK}" stroke-width="2.4" stroke-linecap="round" fill="none"/>`, happy: `<path d="M50 81q10 11 20 0z" fill="#7d2f36" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`,
  cheer: `<path d="M49 80q11 15 22 0z" fill="#7d2f36" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><path d="M55 87q5-4 10 0" stroke="#e58a86" stroke-width="3" stroke-linecap="round" fill="none"/>`,
  sing: `<ellipse class="to-mouth" cx="60" cy="84.5" rx="5.5" ry="6.5" fill="#7d2f36" stroke="${INK}" stroke-width="2.2"/>`, think: `<path d="M54 84q7-2 12-1" stroke="${INK}" stroke-width="2.4" stroke-linecap="round" fill="none"/>`, sorry: `<path d="M53 86q7-5 14 0" stroke="${INK}" stroke-width="2.4" stroke-linecap="round" fill="none"/>`,
};
// arm with the baton: hanging, raised or conducting
const ARM = {
  low: `<g class="to-arm"><path d="M93 121q9-6 8-17" stroke="${COAT2}" stroke-width="11" stroke-linecap="round" fill="none"/><path d="M103 99L112 72" stroke="#fffaf0" stroke-width="2.4" stroke-linecap="round"/><circle cx="101" cy="101" r="6" fill="${LIGHT}"/><path d="M97 107q5 3 9 0" stroke="#fff" stroke-width="3.4" stroke-linecap="round" fill="none"/></g>`,
  up: `<g class="to-arm up"><path d="M92 122q13-10 12-28" stroke="${COAT2}" stroke-width="11" stroke-linecap="round" fill="none"/><path d="M105 83L117 51" stroke="#fffaf0" stroke-width="2.4" stroke-linecap="round"/><circle cx="104" cy="86" r="6.2" fill="${LIGHT}"/><path d="M99 93q5 3 10 0" stroke="#fff" stroke-width="3.4" stroke-linecap="round" fill="none"/></g>`,
};
export function toro(mood = 'idle', { label = '' } = {}) {
  const m = EYES[mood] ? mood : 'idle', up = ['show', 'cheer', 'sing'].includes(m);
  return `<svg class="toro t-${m}" viewBox="0 0 120 132" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>
  <g class="to-body"><path d="M44 84h32v18H44z" fill="${DARK}"/><path d="M16 132c0-22 14-33 31-36h26c17 3 31 14 31 36z" fill="${COAT}"/><path d="M47 97l13 35 13-35z" fill="#fff"/><path d="M47 96L36 104l12 28h12zM73 96l11 8-12 28H60z" fill="${COAT2}"/>
    <circle cx="60" cy="118" r="1.6" fill="#b9b9cc"/><circle cx="60" cy="126" r="1.6" fill="#b9b9cc"/>
    <path d="M60 104l-11-6v12zM60 104l11-6v12z" fill="var(--accent, #7468ff)"/><rect x="56.6" y="100.6" width="6.8" height="6.8" rx="2" fill="color-mix(in srgb, var(--accent, #7468ff) 75%, #fff)"/></g>
  ${ARM[up ? 'up' : 'low']}
  <g class="to-head"><path d="M34 33C22 31 12 22 13 8c5 9 13 13 25 14zM86 33c12-2 22-11 21-25-5 9-13 13-25 14z" fill="${HORN}" stroke="#cdb891" stroke-width="1.4" stroke-linejoin="round"/>
    <g class="to-ear"><path d="M33 43C23 36 13 38 9 45c5 8 16 11 25 7z" fill="${HIDE}"/><path d="M30 45c-6-4-12-3-15 0 4 5 10 6 16 4z" fill="${MUZ}" opacity=".8"/></g><path d="M87 43c10-7 20-5 24 2-5 8-16 11-25 7z" fill="${HIDE}"/><path d="M90 45c6-4 12-3 15 0-4 5-10 6-16 4z" fill="${MUZ}" opacity=".8"/>
    <path d="M60 20c20 0 30 12 30 30 0 12-5 20-8 27-3 9-11 16-22 16s-19-7-22-16c-3-7-8-15-8-27 0-18 10-30 30-30z" fill="${HIDE}"/><path d="M60 24c17 0 26 9 27 22-7-9-17-12-27-12s-20 3-27 12c1-13 10-22 27-22z" fill="${LIGHT}" opacity=".55"/>
    <path d="M46 27c3-9 12-12 17-9-2 1-3 2-3 4 5-4 12-2 14 3-4-1-6 0-7 3-7-4-15-5-21-1z" fill="${DARK}"/>
    <ellipse cx="60" cy="77" rx="22" ry="16.5" fill="${MUZ}"/><path d="M51 70q-3 2-1 5M69 70q3 2 1 5" stroke="${DARK}" stroke-width="3.4" stroke-linecap="round" fill="none"/>
    <path d="${BROW[m]}" stroke="${DARK}" stroke-width="3" stroke-linecap="round" fill="none"/>${EYES[m]}${MOUTH[m]}
    ${m === 'happy' || m === 'cheer' ? '<ellipse cx="37" cy="64" rx="5" ry="3" fill="#e58a6f" opacity=".5"/><ellipse cx="83" cy="64" rx="5" ry="3" fill="#e58a6f" opacity=".5"/>' : ''}</g>
  ${m === 'listen' ? '<path class="to-hear" d="M6 34q-5 9 0 18M1 30q-7 13 0 26" stroke="var(--accent, #7468ff)" stroke-width="2.4" stroke-linecap="round" fill="none"/>' : ''}${m === 'think' ? '<g class="to-dots" fill="var(--accent, #7468ff)"><circle cx="98" cy="24" r="2.4"/><circle cx="105" cy="17" r="3"/><circle cx="114" cy="8" r="3.8"/></g>' : ''}</svg>`;
}

// ---------- Toro looks in from the edge: a short hint, never while something plays or a sheet is open ----------
let box = null, hideT = 0;
export function hide() { if (!box) return; const b = box; box = null; clearTimeout(hideT); b.classList.remove('in'); setTimeout(() => b.remove(), 320); }
/** act: [text, function]; onOff: called when the hints are not wanted any more */
export function peek({ mood = 'show', text, act, ms = 14000, onOff }) {
  hide(); const d = document.createElement('div'); d.className = 'to-peek'; d.setAttribute('role', 'status');
  d.innerHTML = `<div class="to-bub"><p>${text}</p><div class="row-inline">${act ? `<button class="btn primary" data-t="act">${act[0]}</button>` : ''}<button class="btn" data-t="ok">Alles klar</button>${onOff ? '<button class="to-off" data-t="off">Keine Tipps mehr</button>' : ''}</div></div><button class="to-fig" data-t="ok" aria-label="Toro wegschicken">${toro(mood)}</button>`;
  d.onclick = (e) => { const b = e.target.closest('[data-t]'); if (!b) return; hide(); if (b.dataset.t === 'act') act[1](); else if (b.dataset.t === 'off') onOff(); };
  document.body.appendChild(d); box = d; requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('in'))); hideT = setTimeout(() => { if (box === d) hide(); }, ms); return d;
}
// the first visit to an area in the beginner mode
const GUIDE = {
  sing: ['show', 'Hier liegen deine Noten. Tippe auf ein Stück, dann siehst du nur noch das Blatt.'],
  files: ['show', 'Such dir ein Stück aus. Zum Ausprobieren gibt es fertige Übungsstücke.'],
  score: ['happy', 'Drück auf ▶ und hör zu. Rechts oben stellst du ein, was du üben willst, zum Beispiel deine Stimme.'],
  play: ['idle', 'Suchst du einen Ton? Die Tasten sind beschriftet. Mit den Pfeilen geht es höher und tiefer.'],
};
/** can: () => is this a good moment?; seen: object that remembers what was said */
export function guide(area, seen, { can, save, onOff }) {
  const g = GUIDE[area]; hide(); if (!g || seen[area]) return; setTimeout(() => { if (seen[area] || !can(area)) return; seen[area] = 1; save(); peek({ mood: g[0], text: g[1], onOff }); }, 1400);
}
