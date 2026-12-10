// Turning a played take (seconds, to a metronome) into note values.
// notes: [{m, on, off}] in seconds from the first beat; beatSec: seconds per beat; beatDiv: divisions
// per beat; grid: finest allowed step in divisions (DIV = 48 per quarter: 12 = 1/16, 24 = 1/8).
// Returns [{m, a, b}] in divisions (a = onset, b = end), ready for the editor.

// typical offset of the attacks against the beat (touch / output latency), or 0
export function takeLatency(notes, beatSec) {
  const errs = notes.map((n) => { const b = n.on / beatSec; return (b - Math.round(b)) * beatSec; }).filter((e) => Math.abs(e) < beatSec * 0.22);
  if (errs.length < 3) return 0;
  const med = errs.sort((a, b) => a - b)[errs.length >> 1];
  return Math.max(-0.2, Math.min(0.2, med));
}

export function quantiseTake(notes, { beatSec, beatDiv, grid = 12, legato = true, latency = null, hands = false, tapping = true } = {}) {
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
  // 5. two hands (grand staff): every attack is shared out between the hands, then each hand gets its
  //    own note ends – a held bass note is not cut short by the melody's next attack
  if (hands) {
    assignHands(clusters);
    const out = [];
    for (const h of [0, 1]) {
      const cs = clusters.map((c) => ({ ...c, notes: c.notes.filter((n) => n.h === h) })).filter((c) => c.notes.length);
      out.push(...noteEnds(cs, { secPerDiv, beatSec, beatDiv, grid, legato, qOn, tapping }).map((n) => ({ ...n, h })));
    }
    return out.sort((x, y) => x.a - y.a || x.m - y.m);
  }
  return noteEnds(clusters, { secPerDiv, beatSec, beatDiv, grid, legato, qOn, tapping });
}

// which hand plays which note of every attack: each hand covers at most ~a ninth, and the hands move
// smoothly (running centre of each hand) – instead of a hard split at middle C
export function assignHands(clusters) {
  let rh = 67, lh = 50;
  for (const c of clusters) {
    const ps = [...c.notes].sort((a, b) => a.m - b.m);
    let best = null;
    for (let k = 0; k <= ps.length; k++) {
      const L = ps.slice(0, k), R = ps.slice(k);
      const span = (xs) => (xs.length ? xs[xs.length - 1].m - xs[0].m : 0);
      if (span(L) > 14 || span(R) > 14) continue;
      let cost = 0;
      for (const n of L) cost += Math.abs(n.m - lh) + Math.max(0, n.m - 64) * 1.5;
      for (const n of R) cost += Math.abs(n.m - rh) + Math.max(0, 55 - n.m) * 1.5;
      if (!best || cost < best.cost) best = { cost, k };
    }
    if (!best) best = { k: ps.findIndex((n) => n.m >= 60) < 0 ? ps.length : ps.findIndex((n) => n.m >= 60) };
    ps.forEach((n, i) => { n.h = i < best.k ? 1 : 0; });
    const mean = (xs) => xs.reduce((a, n) => a + n.m, 0) / xs.length;
    const L = ps.slice(0, best.k), R = ps.slice(best.k);
    if (R.length) rh = rh * 0.6 + mean(R) * 0.4;
    if (L.length) lh = lh * 0.6 + mean(L) * 0.4;
    if (rh - lh < 7) { const mid = (rh + lh) / 2; rh = mid + 3.5; lh = mid - 3.5; }
  }
}

function noteEnds(clusters, { secPerDiv, beatSec, beatDiv, grid, legato, qOn, tapping = true }) {
  // ends: legato playing – a short gap before the next attack is articulation, not a rest
  const out = [];
  const iois = clusters.slice(1).map((c, i) => c.a - clusters[i].a).sort((x, y) => x - y);
  const medIoi = iois.length ? iois[iois.length >> 1] : 0;
  // how long this player holds the keys: on a touch screen notes are often only tapped. A player who
  // taps every note short is not playing rests – their typical hold counts as a full note
  const ratios = [];
  clusters.forEach((c, i) => { const nx = clusters[i + 1]; if (nx) for (const n of c.notes) ratios.push(Math.min(1, (n.off - c.on) / Math.max(0.05, nx.on - c.on))); });
  ratios.sort((x, y) => x - y);
  // (a recording: the sound is held as long as it was heard – no tapping correction)
  const medR = tapping && ratios.length >= 3 ? ratios[ratios.length >> 1] : 1;
  const holdScale = medR < 0.7 ? 0.9 / Math.max(0.12, medR) : 1;
  clusters.forEach((c, i) => {
    const nx = clusters[i + 1];
    for (const n of c.notes) {
      const minLen = grid;
      const held = Math.min((n.off - c.on) * holdScale, nx ? nx.on - c.on : Infinity);
      let b = qOn(c.on + held);
      if (nx) {
        const gap = nx.on - c.on - held, ioi = nx.on - c.on;
        // a tapping player (keys only touched) can't show a short rest: only a clear silence of more
        // than a beat counts – a quarter tapped before a long gap is more often a half note than quarter + rest
        const rest = !legato || (gap >= (medR < 0.35 ? 1.25 : 0.45) * beatSec && gap >= 0.3 * ioi);
        if (!rest) b = nx.a;
        // a short (staccato) note before a rest still gets a plain value: up to a beat, at most half the way
        else b = Math.max(b, c.a + Math.min(beatDiv, Math.floor((nx.a - c.a) / 2 / grid) * grid));
        b = Math.min(b, nx.a);
      } else {
        // the last note: round its length to a plain value (beat multiples when close)
        const len = held / secPerDiv;
        const beats = Math.round(len / beatDiv);
        if (medIoi && medIoi <= beatDiv && len < 0.75 * beatDiv && len >= 0.4 * medIoi && len < medIoi) { out.push({ m: n.m, a: c.a, b: c.a + medIoi }); continue; }
        b = c.a + (beats >= 1 && Math.abs(len - beats * beatDiv) < beatDiv * 0.45 ? beats * beatDiv : Math.max(minLen, Math.round(len / grid) * grid));
      }
      out.push({ m: n.m, a: c.a, b: Math.max(c.a + minLen, b) });
    }
  });
  return out;
}
