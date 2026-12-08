// Turning a played take (seconds, to a metronome) into note values.
// notes: [{m, on, off}] in seconds from the first beat; beatSec: seconds per beat; beatDiv: divisions
// per beat; grid: finest allowed step in divisions (DIV = 48 per quarter: 12 = 1/16, 24 = 1/8).
// Returns [{m, a, b}] in divisions (a = onset, b = end), ready for the editor.

// typical offset of the attacks against the beat (touch / output latency), or 0
export function takeLatency(notes, beatSec) {
  const errs = notes.map((n) => { const b = n.on / beatSec; return (b - Math.round(b)) * beatSec; }).filter((e) => Math.abs(e) < beatSec * 0.22);
  if (errs.length < 3) return 0;
  const med = errs.sort((a, b) => a - b)[errs.length >> 1];
  return Math.max(-0.15, Math.min(0.15, med));
}

export function quantiseTake(notes, { beatSec, beatDiv, grid = 12, legato = true, latency = null } = {}) {
  if (!notes.length) return [];
  const secPerDiv = beatSec / beatDiv;
  // 1. accidental touches: very short notes right next to another onset (brushing a neighbour key)
  let ns = notes.filter((n) => n.off - n.on >= 0.035 || !notes.some((x) => x !== n && Math.abs(x.on - n.on) < 0.06 && x.off - x.on > n.off - n.on));
  ns = ns.map((n) => ({ ...n })).sort((a, b) => a.on - b.on);
  // 2. systematic latency (touch screen, Bluetooth, audio output): the typical offset of onsets that
  //    are close to a beat is removed, so everything does not land one 16th too late
  const lat = latency != null ? latency : takeLatency(ns, beatSec);
  if (lat) ns.forEach((n) => { n.on -= lat; n.off -= lat; });
  // 3. chords: onsets within ~70 ms are one attack
  const clusters = [];
  for (const n of ns) {
    const c = clusters[clusters.length - 1];
    if (c && n.on - c.on0 < 0.07) c.notes.push(n);
    else clusters.push({ on0: n.on, notes: [n] });
  }
  clusters.forEach((c) => { c.on = c.notes.reduce((a, n) => a + n.on, 0) / c.notes.length; });
  // 4. onsets: the coarsest position that fits (beat > half beat > quarter beat > triplet) –
  //    a slightly early or late quarter stays a quarter instead of becoming 16ths
  const levels = [
    { step: beatDiv, pen: 0 },
    { step: beatDiv / 2, pen: 0.028 },
    { step: beatDiv / 4, pen: 0.06 },
  ].filter((l) => Number.isInteger(l.step) && l.step >= grid);
  if (!levels.length) levels.push({ step: grid, pen: 0 });
  const qOn = (s) => {
    const x = s / secPerDiv;
    let best = null;
    for (const l of levels) {
      const c = Math.max(0, Math.round(x / l.step) * l.step);
      const cost = Math.abs(x - c) * secPerDiv + l.pen;
      if (!best || cost < best.cost - 1e-9) best = { c, cost };
    }
    return best.c;
  };
  clusters.forEach((c) => { c.a = qOn(c.on); });
  // two attacks that land on the same position: keep them apart by one step if they really were apart
  for (let i = 1; i < clusters.length; i++) {
    if (clusters[i].a <= clusters[i - 1].a) {
      if (clusters[i].on - clusters[i - 1].on > 0.09) clusters[i].a = clusters[i - 1].a + grid;
      else { clusters[i - 1].notes.push(...clusters[i].notes); clusters.splice(i, 1); i--; }
    }
  }
  // 5. ends: legato playing – a short gap before the next attack is articulation, not a rest
  const out = [];
  const iois = clusters.slice(1).map((c, i) => c.a - clusters[i].a).sort((x, y) => x - y);
  const medIoi = iois.length ? iois[iois.length >> 1] : 0;
  clusters.forEach((c, i) => {
    const nx = clusters[i + 1];
    for (const n of c.notes) {
      const minLen = grid;
      let b = qOn(n.off);
      if (nx) {
        const gap = nx.on - n.off, ioi = nx.on - c.on;
        if (legato && gap < Math.min(0.7 * ioi, 0.75 * beatSec)) b = nx.a;
        b = Math.min(b, nx.a);
      } else {
        // the last note: round its length to a plain value (beat multiples when close)
        const len = (n.off - c.on) / secPerDiv;
        const beats = Math.round(len / beatDiv);
        if (medIoi && medIoi <= beatDiv && len < 0.75 * beatDiv && len >= 0.4 * medIoi && len < medIoi) { out.push({ m: n.m, a: c.a, b: c.a + medIoi }); continue; }
        b = c.a + (beats >= 1 && Math.abs(len - beats * beatDiv) < beatDiv * 0.45 ? beats * beatDiv : Math.max(minLen, Math.round(len / grid) * grid));
      }
      out.push({ m: n.m, a: c.a, b: Math.max(c.a + minLen, b) });
    }
  });
  return out;
}
