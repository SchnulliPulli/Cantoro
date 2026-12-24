// Puts the pages of a scan together and corrects what is certain, away from the page itself so that it never stands still.
import { toScore, withOptions } from './omr.js';
import { unpack } from './scanstore.js';
import { toScoreNet } from './omrscore.js';
import { autoFix } from './plausauto.js';
import { checkText } from './spell.js';
export function build({ rs, opt, lyr, title }) {
  const l = withOptions(rs.map(unpack), opt); if (!lyr) l.forEach((r) => { if (r.text) r.text = { ...r.text, lyr: [] }; });
  return toScore(l, { title });
}
const spans = (r) => { const z = []; toScoreNet([unpack(r)], { spans: z }); return z.map((q) => ({ ...q, st: r.staves.indexOf(q.st) })); };
if (typeof document === 'undefined') self.onmessage = async ({ data: { id, kind, data } }) => {
  try {
    const o = kind === 'score' ? build(data) : kind === 'spans' ? spans(data) : { auto: await autoFix(data.sc, checkText), sc: data.sc };
    self.postMessage({ id, o });
  } catch (e) { self.postMessage({ id, e: String((e && e.stack) || e) }); }
};
