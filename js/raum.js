// The room the music sounds in: its echo is calculated (no recordings), once when it is chosen. From dry to church.
// t: seconds until it has died away (low, high tones), pre: before the first echo, early: [ms, loudness] of the first walls, wet: how much of it
export const ROOMS = {
  std: { name: 'Kleiner Saal', wet: 1 },
  probe: { name: 'Probenraum', t: [0.7, 0.45], pre: 0.004, early: [[7, 0.5], [11, 0.42], [17, 0.34], [23, 0.26]], wet: 1.1 },
  saal: { name: 'Konzertsaal', t: [2.3, 1.3], pre: 0.022, early: [[21, 0.34], [29, 0.3], [38, 0.27], [47, 0.22], [61, 0.17]], wet: 1.25 },
  kirche: { name: 'Kirche', t: [4.6, 1.9], pre: 0.03, early: [[34, 0.2], [52, 0.2], [71, 0.17], [97, 0.14]], wet: 1.45 },
  dom: { name: 'Dom', t: [7, 2.4], pre: 0.045, early: [[55, 0.13], [88, 0.13], [130, 0.12]], wet: 1.6 },
};
export const roomOf = (k) => ROOMS[k] || ROOMS.std;
/** the echo as samples, left and right. most: the longest that this device can work out in time */
export function impulse(kind, sr, most = 9) {
  const R = roomOf(kind); if (!R.t) return null;
  const T = R.t.map((t) => Math.min(t, most * (t === R.t[0] ? 1 : R.t[1] / R.t[0]))), n = Math.floor(sr * Math.min(most, T[0] * 1.05)), p = Math.floor(R.pre * sr), out = [new Float32Array(n), new Float32Array(n)];
  out.forEach((d, c) => {
    // deep and high tones die away at their own pace; the sound grows darker on its way
    let lo = 0, a = Math.exp(-13.8 / 2 / (T[0] * sr)), b = Math.exp(-13.8 / 2 / (T[1] * sr)), ga = 1, gb = 1; const k = 1 - Math.exp((-2 * Math.PI * 1400) / sr), rise = 0.012 * sr;
    for (let i = p; i < n; i++) { const x = Math.random() * 2 - 1; lo += k * (x - lo); const up = Math.min(1, (i - p) / rise), end = Math.min(1, (n - i) / (0.08 * sr)); d[i] = (lo * 2.1 * ga + (x - lo) * 0.62 * gb) * up * end; ga *= a; gb *= b; }
    R.early.forEach(([ms, g], j) => { const at = Math.round(((ms * (1 + (c ? 0.09 : -0.05) * (j % 2 ? 1 : -1))) / 1000) * sr); for (let i = 0; i < 24 && at + i < n; i++) d[at + i] += (g * 6 * (j % 2 ? -1 : 1) * Math.exp(-i / 5) * (1 - i / 24)); });
  });
  return out;
}
