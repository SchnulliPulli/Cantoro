// After a scan: what has only one sensible answer is put right without asking (js/plausible.js and js/spell.js
// mark such corrections with auto / sure). Everything that was changed is listed, so that it can be looked up.
import { plausible } from './plausible.js';
import { fromOthers, carry } from './gleich.js';

export async function autoFix(sc, text = null) {
  const list = [], S = sc.scan || (sc.scan = {});
  for (let round = 0; round < 3; round++) {
    let words = []; if (text) try { words = await text(sc); } catch (e) { console.warn('Textprüfung:', e); }
    const go = [...plausible(sc, { max: 999 }).filter((x) => x.fixes[0] && x.fixes[0].auto), ...words.filter((x) => x.fixes[0] && x.fixes[0].sure)];
    if (!go.length) break;
    for (const x of go) {
      try { x.fixes[0].go(sc); list.push({ bar: x.bar, gi: x.gi, v: x.v || 0, ei: x.ei, m: x.m, t: x.type === 'text' ? `„${x.edit ? x.edit.parts.map((p) => p.s).join('-') : ''}“ → „${x.fixes[0].label}“` : x.fixes[0].done || x.fixes[0].label }); } catch (e) { console.warn('Berichtigen:', e); }
      (S.ok || (S.ok = [])).push(x.id);
    }
  }
  let same = []; try { delete S.auto; same = carry(sc, fromOthers(sc)); } catch (e) { console.warn('Gleiche Takte:', e); }
  list.unshift(...same);
  if (list.length) S.auto = list;
  return list;
}
