// Puts the pages of a scan together and corrects what is certain, away from the page itself so that it never stands still.
import { onlyRows } from './omrpartitur.js';
import { toScore, withOptions } from './omr.js';
import { unpack } from './scanstore.js';
import { toScoreNet } from './omrscore.js';
import { autoFix } from './plausauto.js';
import { ofFileName } from './meta.js';
import { checkText } from './spell.js';
import { pick, mainSong } from './omrblock.js';
export function build({ rs, opt, lyr, title, song = null }) {
  let l = withOptions(rs.map(unpack), opt); if (song == null) song = mainSong(l); if (song >= 0) l = pick(l, song); if (!lyr) l.forEach((r) => { if (r.text) r.text = { ...r.text, lyr: [] }; });
  const f = ofFileName(title), sc = toScore(l, { title: f.title || title }); if (Object.keys(f).length && sc.scan) sc.scan.src = title; return opt.rows === 'sung' && sc.scan && sc.scan.sung ? onlyRows(sc, sc.scan.sung) : sc; // the name of the file often tells composer and work
}
const spans = (r) => { const z = []; toScoreNet([unpack(r)], { spans: z }); return z.map((q) => ({ ...q, st: r.staves.indexOf(q.st) })); };
if (typeof document === 'undefined') self.onmessage = async ({ data: { id, kind, data } }) => {
  try {
    const o = kind === 'score' ? build(data) : kind === 'spans' ? spans(data) : { auto: await autoFix(data.sc, checkText), sc: data.sc };
    self.postMessage({ id, o });
  } catch (e) { self.postMessage({ id, e: String((e && e.stack) || e) }); }
};
