import { segmentSung } from '../js/singcap.js';
let seed = 3; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5);
const fps = 60, frames = [];
let t = 0;
const tone = (m, dur, { vib = 0.3, rms = 0.08, glideFrom = null } = {}) => {
  const n = Math.round(dur * fps);
  for (let i = 0; i < n; i++) {
    const g = glideFrom != null && i < 5 ? glideFrom + (m - glideFrom) * (i / 5) : m;
    const env = i < 3 ? rms * (0.4 + 0.2 * i) : rms;
    frames.push({ t, mf: g + vib * Math.sin(2 * Math.PI * 5.5 * t) + rnd() * 0.08, rms: env * (1 + rnd() * 0.1), clarity: 0.95 });
    t += 1 / fps;
  }
};
const gap = (dur, noise = 0.004) => { const n = Math.round(dur * fps); for (let i = 0; i < n; i++) { frames.push({ t, mf: rnd() > 0.3 ? 60 + rnd() * 30 : null, rms: noise, clarity: 0.5 + rnd() * 0.3 }); t += 1 / fps; } };
gap(0.5);
tone(60, 0.5); tone(62, 0.5, { glideFrom: 60 }); tone(64, 0.95);
gap(0.04, 0.01); // consonant
tone(64, 0.45); // repeated E on a new syllable (dip between)
gap(0.3);
tone(67, 0.06); // blip -> dropped
gap(0.2);
tone(65, 1.0, { vib: 0.45 }); // wide vibrato
gap(0.5);
const r = segmentSung(frames);
if (process.env.DBG) { const g = (await import("../js/singcap.js")).voicedGate(frames); console.log("gate", g); frames.filter((f) => f.t > 2.35 && f.t < 2.6).forEach((f) => console.log(f.t.toFixed(3), f.mf && f.mf.toFixed(2), f.rms.toFixed(3), f.clarity.toFixed(2))); }
const got = r.map((n) => `${n.m}:${(n.off - n.on).toFixed(2)}`).join(' ');
console.log(got);
const ok = r.map((n) => n.m).join(' ') === '60 62 64 64 65';
console.log(ok ? 'ok' : 'FAIL'); process.exit(ok ? 0 : 1);
