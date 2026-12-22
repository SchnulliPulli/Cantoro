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

export function quantiseTake(notes, { beatSec, beatDiv, grid = 12, legato = true, latency = null, hands = false, tapping = true, triplets = true, voices = false } = {}) {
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
  const trip = triplets && beatDiv === 48 && grid <= 24 ? tripletBeats(clusters, beatSec) : new Set();
  const T3 = beatDiv / 3;
  const qOn = (s) => {
    const x = s / secPerDiv;
    // inside a triplet beat only the thirds count (its start and end are the ordinary beats)
    const k = Math.floor(x / beatDiv + 0.12);
    if (trip.has(k)) return Math.max(0, Math.round(x / T3) * T3);
    let best = null;
    for (const l of levels) {
      const c = Math.max(0, Math.round(x / l.step) * l.step);
      const cost = Math.abs(x - c) * secPerDiv + l.pen;
      if (!best || cost < best.cost - 1e-9) best = { c, cost };
    }
    return best.c;
  };
  // all attacks together: every attack its own place, in order, at the lowest total cost – so four fast
  // 16ths stay four 16ths, while a single attack still prefers the beat
  placeAttacks(clusters, { secPerDiv, beatDiv, levels, trip });
  for (let i = 1; i < clusters.length; i++) if (clusters[i].a === clusters[i - 1].a) { clusters[i - 1].notes.push(...clusters[i].notes); clusters.splice(i, 1); i--; }
  // 5. two hands (grand staff): every attack is shared out between the hands, then each hand gets its
  //    own note ends – a held bass note is not cut short by the melody's next attack
  const o = { secPerDiv, beatSec, beatDiv, grid, legato, qOn, tapping, trip, voices };
  if (hands) {
    assignHands(clusters);
    const out = [];
    for (const h of [0, 1]) {
      const cs = clusters.map((c) => ({ ...c, notes: c.notes.filter((n) => n.h === h) })).filter((c) => c.notes.length);
      out.push(...noteEnds(cs, o).map((n) => ({ ...n, h })));
    }
    return out.sort((x, y) => x.a - y.a || x.m - y.m);
  }
  return noteEnds(clusters, o);
}

// mean cost of placing attacks (seconds) on halves, quarters and thirds of the beat
// (at: also the places, in beats)
export function gridCost(ons, beatSec, { triPen = 0.05, at = false } = {}) {
  const cl = [];
  for (const t of [...ons].sort((a, b) => a - b)) { if (!cl.length || t - cl[cl.length - 1].on > 0.07) cl.push({ on: t, notes: [] }); }
  if (!cl.length) return 0;
  const beatDiv = 48, levels = [{ step: 48, pen: 0 }, { step: 24, pen: 0.028 }, { step: 12, pen: 0.06 }];
  const c = placeAttacks(cl, { secPerDiv: beatSec / beatDiv, beatDiv, levels, trip: tripletBeats(cl, beatSec), triPen }) / cl.length;
  return at ? cl.map((q) => ({ on: q.on, b: q.a / beatDiv })) : c;
}
function placeAttacks(clusters, { secPerDiv, beatDiv, levels, trip, triPen = 0.015 }) {
  const T3 = beatDiv / 3, step = levels[levels.length - 1].step;
  const penOf = (c) => { for (const l of levels) if (c % l.step === 0) return l.pen; return 0.2; };
  let prev = null;
  const all = clusters.map((c) => {
    const x = c.on / secPerDiv, set = new Map();
    for (let k = -2; k <= 2; k++) {
      const q = Math.max(0, (Math.round(x / step) + k) * step);
      const b = Math.floor(q / beatDiv);
      if (!trip.has(b) || q % beatDiv === 0) set.set(q, Math.abs(x - q) * secPerDiv + penOf(q));
      const r = Math.max(0, (Math.round(x / T3) + k) * T3);
      if (trip.has(Math.floor(r / beatDiv))) set.set(r, Math.abs(x - r) * secPerDiv + (r % beatDiv ? triPen : 0));
    }
    const cur = [...set].map(([q, cost]) => {
      if (!prev) return { q, cost, from: null };
      let best = null;
      for (const p of prev.list) {
        if (p.q > q) continue;
        // two attacks on one place: only when they were almost together
        const w = p.cost + (p.q === q ? (c.on - prev.on > 0.09 ? 0.5 : 0.03) : 0);
        if (!best || w < best.w) best = { w, p };
      }
      return best ? { q, cost: cost + best.w, from: best.p } : null;
    }).filter(Boolean);
    prev = { on: c.on, list: cur.length ? cur : [{ q: prev.list[prev.list.length - 1].q + step, cost: prev.list[prev.list.length - 1].cost + 1, from: prev.list[prev.list.length - 1] }] };
    return prev;
  });
  let n = prev.list.reduce((a, b) => (b.cost < a.cost ? b : a));
  const total = n.cost;
  for (let i = all.length - 1; i >= 0; i--) { clusters[i].a = n.q; n = n.from; }
  return total;
}

// beats that are divided into three: three attacks near 0 / ⅓ / ⅔ that fit clearly better than any
// division into halves and quarters. Two attacks (0 + ⅔) only count next to a full triplet, three
// attacks spread over two beats are a quarter triplet.
export function tripletBeats(clusters, beatSec) {
  const per = new Map();
  for (const c of clusters) {
    const x = c.on / beatSec, k = Math.floor(x + 0.12);
    if (k < 0) continue;
    if (!per.has(k)) per.set(k, []);
    per.get(k).push(x - k);
  }
  const fit = (xs, slots) => {
    let cost = 0; const seen = new Set();
    for (const x of xs) {
      let b = null;
      slots.forEach(([p, pen], i) => { const q = Math.abs(x - p) * beatSec + pen; if (!b || q < b.q) b = { q, i }; });
      cost += b.q; if (seen.has(b.i)) cost += 0.08; seen.add(b.i);
    }
    return cost;
  };
  const BIN = [[0, 0], [0.5, 0.028], [0.25, 0.06], [0.75, 0.06], [1, 0]], TRI = [[0, 0], [1 / 3, 0.03], [2 / 3, 0.03], [1, 0]];
  const near = (x, p) => Math.abs(x - p) < 0.13;
  const out = new Set();
  for (const [k, xs] of per) if (xs.length === 3 && near(xs[0], 0) && fit(xs, TRI) + 0.02 < fit(xs, BIN)) out.add(k);
  // quarter triplet: 0 · ⅔ | ⅓
  for (const [k, xs] of per) {
    const nx = per.get(k + 1) || [];
    if (out.has(k) || xs.length !== 2 || nx.length !== 1 || !near(xs[0], 0) || !near(xs[1], 2 / 3) || !near(nx[0], 1 / 3)) continue;
    if (fit(xs, TRI) + fit(nx, TRI) + 0.05 < fit(xs, BIN) + fit(nx, BIN)) { out.add(k); out.add(k + 1); }
  }
  const full = [...out];
  for (const [k, xs] of per) {
    if (out.has(k) || xs.length > 2 || !xs.some((x) => near(x, 1 / 3) || near(x, 2 / 3))) continue;
    if (full.some((f) => Math.abs(f - k) <= 2) && fit(xs, TRI) + 0.015 < fit(xs, BIN)) out.add(k);
  }
  return out;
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

function noteEnds(clusters, { secPerDiv, beatSec, beatDiv, grid, legato, qOn, tapping = true, trip = new Set(), voices = false }) {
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
  const T3 = beatDiv / 3;
  // a key that stays down while others go on playing belongs to a second voice (v: 1); it needs to
  // outlast the next attack clearly – fingers that let go a little late are only legato
  let busy = 0;
  if (voices && holdScale === 1) clusters.forEach((c, i) => {
    const nx = clusters[i + 1];
    if (!nx || c.a < busy) return;
    const held = c.notes.filter((n) => n.off - nx.on >= Math.max(0.28, beatSec * 0.55));
    if (!held.length) return;
    // to the beat it was let go on (or the next attack at that place)
    const off = Math.min(...held.map((n) => n.off)), x = off / secPerDiv;
    const at = clusters.slice(i + 1).find((q) => Math.abs(q.on - off) < Math.max(0.12, beatSec * 0.3));
    let b = at ? at.a : Math.max(nx.a + grid, Math.round(x / beatDiv + 0.15) * beatDiv);
    // held until (almost) the next note of this voice
    const nh = clusters.slice(i + 1).find((q, k, l) => { const y = clusters[i + 2 + k]; return q.on > off - 0.1 && y && q.notes.some((n) => n.off - y.on >= Math.max(0.28, beatSec * 0.55)); });
    if (nh && nh.a > b && nh.on - off < beatSec * 0.7) b = nh.a;
    if (b <= nx.a) return;
    held.forEach((n) => { n.v2 = b; });
    busy = b;
    out.push(...held.map((n) => ({ m: n.m, a: c.a, b, v: 1 })));
  });
  if (out.length) { clusters = clusters.map((c) => ({ ...c, notes: c.notes.filter((n) => n.v2 == null) })).filter((c) => c.notes.length); }
  clusters.forEach((c, i) => {
    const nx = clusters[i + 1];
    for (const n of c.notes) {
      const minLen = trip.has(Math.floor(c.a / beatDiv)) ? T3 : grid;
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
        if (minLen === T3 && c.a % beatDiv) b = Math.min((Math.floor(c.a / beatDiv) + 1) * beatDiv, c.a + Math.max(1, Math.round(len / T3)) * T3);
        else b = c.a + (beats >= 1 && Math.abs(len - beats * beatDiv) < beatDiv * 0.45 ? beats * beatDiv : Math.max(minLen, Math.round(len / grid) * grid));
      }
      b = Math.max(c.a + minLen, b);
      // an end inside a triplet beat lies on its thirds, elsewhere on the grid
      const kb = Math.floor((b - 1) / beatDiv);
      if (trip.has(kb) && b % beatDiv && b % T3) b = Math.max(c.a + T3, Math.round(b / T3) * T3);
      else if (!trip.has(kb) && b % beatDiv && b % grid) b = Math.ceil(b / grid) * grid;
      if (nx) b = Math.min(b, nx.a);
      out.push({ m: n.m, a: c.a, b });
    }
  });
  return out;
}
