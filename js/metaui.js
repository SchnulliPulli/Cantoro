// The form with the details of a piece: in the save dialog, in the files and under "Stück".
import { FIELDS, people, factLine } from './meta.js';
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const one = (v) => ([k, l, h]) => `<label class="srow">${l} <input data-meta="${k}" maxlength="200" value="${esc(v[k])}"${h ? ` placeholder="${esc(h)}"` : ''}${k === 'composer' || k === 'arranger' ? ' list="metaWho"' : ''}></label>`;
export function form(v, { all = false, skip = [], facts = null } = {}) {
  const F = FIELDS.filter((f) => !skip.includes(f[0])), n = all ? F.length : 3, more = F.slice(n), some = more.some((f) => v[f[0]]);
  return `${facts ? `<p class="meta-facts">${factLine(facts).map((t) => `<span>${esc(t)}</span>`).join('')}</p>` : ''}<div class="meta-f">${F.slice(0, n).map(one(v)).join('')}</div>${more.length ? `<details class="meta-more"${some ? ' open' : ''}><summary>Weitere Angaben</summary><div class="meta-f">${more.map(one(v)).join('')}</div></details>` : ''}<datalist id="metaWho">${people().map((p) => `<option value="${esc(p)}">`).join('')}</datalist>`;
}
export const read = (box) => Object.fromEntries([...box.querySelectorAll('[data-meta]')].map((i) => [i.dataset.meta, i.value.trim()]));
