// A rehearsal plan: a set list with a day, a beginning and, for every piece, bars and minutes.
// list: { pr: 1, d: 'YYYY-MM-DD', at: 'HH:MM', ort }, item: { a, b: bars as printed, pg: page of a PDF, min }
export const range = (x) => [x.a ? (x.b && x.b !== x.a ? `Takt ${x.a}–${x.b}` : `${x.b ? 'Takt' : 'ab Takt'} ${x.a}`) : '', x.pg ? `Seite ${x.pg}` : ''].filter(Boolean).join(', ');
/** the time of day at which everything begins; '' without a beginning or as soon as a length before it is missing */
export function clock(s) {
  const p = /^(\d\d?):(\d\d)$/.exec(s.at || ''); let t = p ? +p[1] * 60 + +p[2] : NaN; const say = (m) => (isNaN(m) ? '' : `${Math.floor(m / 60) % 24}:${String(m % 60).padStart(2, '0')}`);
  const at = s.items.map((x) => { const q = say(t); t += x.min > 0 ? x.min : NaN; return q; }); return { at, end: say(t) };
}
export const minutes = (s) => s.items.reduce((n, x) => n + (x.min || 0), 0);
export const day = (d) => (/^\d{4}-\d\d-\d\d$/.test(d || '') ? new Date(d + 'T12:00').toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'long' }) : '');
export const head = (s) => [day(s.d), s.at ? s.at + ' Uhr' : '', s.ort].filter(Boolean).join(', ');
/** the plan as text for a message to the choir */
export function text(s, title) {
  const C = clock(s); return [s.name, head(s), '', ...s.items.map((x, i) => `${C.at[i] ? C.at[i] + '  ' : '• '}${x.brk || title(x)}${!x.brk && range(x) ? ', ' + range(x) : ''}${!C.at[i] && x.min ? ` (${x.min} Min.)` : ''}${x.note ? ` – ${x.note}` : ''}`), ...(C.end ? [`${C.end}  Ende`] : [])].filter((x, i) => x || i === 2).join('\n');
}
/** what was typed, as numbers that make sense */
export function tidy({ a, b, pg, min }) { const n = (v, hi) => { const q = Math.round(+String(v).replace(',', '.')); return q > 0 && q <= hi ? q : 0; }; let A = n(a, 9999), B = n(b, 9999); if (!A && B) A = B; if (B && B < A) [A, B] = [B, A]; return { a: A, b: B, pg: n(pg, 999), min: n(min, 600) }; }
