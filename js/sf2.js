// SoundFont reader (SF2 with PCM samples, SF3 with Ogg Vorbis). Works on a Blob and only reads the
// parts it needs, so that a font of several hundred MB does not have to fit into memory.

const G = { startOff: 0, endOff: 1, loopStartOff: 2, loopEndOff: 3, startC: 4, fc: 8, endC: 12, pan: 17, delay: 33, attack: 34, hold: 35, decay: 36, sustain: 37, release: 38, inst: 41, key: 43, vel: 44, loopStartC: 45, atten: 48, loopEndC: 50, coarse: 51, fine: 52, sample: 53, mode: 54, scale: 56, root: 58 };
const DEF = { [G.fc]: 13500, [G.delay]: -12000, [G.attack]: -12000, [G.hold]: -12000, [G.decay]: -12000, [G.release]: -12000, [G.scale]: 100, [G.root]: -1 };
const sec = (tc) => (tc <= -12000 ? 0 : Math.pow(2, tc / 1200));

const text = (dv, at, n) => { let s = ''; for (let i = 0; i < n; i++) { const c = dv.getUint8(at + i); if (!c) break; s += String.fromCharCode(c); } return s.trim(); };
const id4 = (dv, at) => String.fromCharCode(dv.getUint8(at), dv.getUint8(at + 1), dv.getUint8(at + 2), dv.getUint8(at + 3));

export async function openFont(blob) {
  const read = async (a, b) => new DataView(await blob.slice(a, b).arrayBuffer());
  if (blob.size < 12) throw new Error('Die Datei ist leer.');
  const head = await read(0, 12);
  if (id4(head, 0) !== 'RIFF' || id4(head, 8) !== 'sfbk') throw new Error('Das ist keine SoundFont-Datei (SF2 oder SF3).');
  let at = 12, smpl = 0, pdta = null, name = '', major = 2;
  while (at + 8 <= blob.size) {
    const h = await read(at, Math.min(at + 12, blob.size)), len = h.getUint32(4, true);
    const kind = h.byteLength >= 12 ? id4(h, 8) : '';
    if (kind === 'INFO' || kind === 'pdta') {
      const d = await read(at + 12, Math.min(at + 8 + len, blob.size));
      if (kind === 'pdta') pdta = d;
      else for (let p = 0; p + 8 <= d.byteLength;) { const n = d.getUint32(p + 4, true), k = id4(d, p); if (k === 'INAM') name = text(d, p + 8, Math.min(n, d.byteLength - p - 8)); if (k === 'ifil') major = d.getUint16(p + 8, true); p += 8 + n + (n & 1); }
    } else if (kind === 'sdta') {
      for (let p = at + 12; p + 8 <= Math.min(at + 8 + len, blob.size);) { const d = await read(p, p + 8), n = d.getUint32(4, true); if (id4(d, 0) === 'smpl') { smpl = p + 8; break; } p += 8 + n + (n & 1); }
    }
    at += 8 + len;
    // odd chunks should be padded, but some programs forget it
    if (len & 1 && at + 4 <= blob.size && id4(await read(at, at + 4), 0) !== 'LIST') at++;
  }
  if (!pdta || !smpl) throw new Error('Die SoundFont-Datei ist unvollständig.');
  const ck = {};
  for (let p = 0; p + 8 <= pdta.byteLength;) { const n = pdta.getUint32(p + 4, true); ck[id4(pdta, p)] = [p + 8, Math.min(n, pdta.byteLength - p - 8)]; p += 8 + n + (n & 1); }
  for (const k of ['phdr', 'pbag', 'pgen', 'inst', 'ibag', 'igen', 'shdr']) if (!ck[k]) throw new Error('Die SoundFont-Datei ist unvollständig.');
  const u16 = (p) => pdta.getUint16(p, true), i16 = (p) => pdta.getInt16(p, true), u32 = (p) => pdta.getUint32(p, true);
  const count = (k, size) => Math.floor(ck[k][1] / size);

  // the zones of a preset or instrument: a list of generator maps, the global zone merged in
  const bags = (bag, gen, a, b, last) => {
    const out = []; let glob = {};
    for (let i = a; i < b; i++) {
      const g0 = u16(ck[bag][0] + i * 4), g1 = u16(ck[bag][0] + (i + 1) * 4), g = {};
      for (let j = g0; j < g1 && j < count(gen, 4); j++) {
        const p = ck[gen][0] + j * 4, op = u16(p);
        g[op] = op === G.key || op === G.vel ? [pdta.getUint8(p + 2), pdta.getUint8(p + 3)] : op === G.inst || op === G.sample ? u16(p + 2) : i16(p + 2);
      }
      if (g[last] == null) { if (i === a) glob = g; continue; }
      out.push({ ...glob, ...g });
    }
    return out;
  };
  const sampleOf = (i) => {
    const p = ck.shdr[0] + i * 46;
    return { id: i, name: text(pdta, p, 20), start: u32(p + 20), end: u32(p + 24), ls: u32(p + 28), le: u32(p + 32), rate: u32(p + 36), root: pdta.getUint8(p + 40), corr: pdta.getInt8(p + 41), type: u16(p + 44) };
  };
  const presets = [];
  for (let i = 0; i < count('phdr', 38) - 1; i++) {
    const p = ck.phdr[0] + i * 38;
    presets.push({ i, name: text(pdta, p, 20) || `Klang ${i + 1}`, prog: u16(p + 20), bank: u16(p + 22), b0: u16(p + 24), b1: u16(p + 38 + 24) });
  }
  presets.sort((a, b) => a.bank - b.bank || a.prog - b.prog);

  const cut = (a, b) => [Math.max(a[0], b[0]), Math.min(a[1], b[1])];
  function zones(preset) {
    const out = [];
    for (const pz of bags('pbag', 'pgen', preset.b0, preset.b1, G.inst)) {
      const ip = ck.inst[0] + pz[G.inst] * 22;
      for (const iz of bags('ibag', 'igen', u16(ip + 20), u16(ip + 42), G.sample)) {
        const key = cut(pz[G.key] || [0, 127], iz[G.key] || [0, 127]), vel = cut(pz[G.vel] || [0, 127], iz[G.vel] || [0, 127]);
        if (key[0] > key[1] || vel[0] > vel[1]) continue;
        const v = (k) => (iz[k] != null ? iz[k] : DEF[k] || 0) + (pz[k] && k !== G.root && k !== G.mode ? pz[k] : 0);
        const s = sampleOf(iz[G.sample]);
        if (s.type & 0x8000) continue; // ROM sample
        const sf3 = !!(s.type & 0x10), root = v(G.root) >= 0 ? v(G.root) : s.root > 127 ? 60 : s.root;
        const off = v(G.startOff) + v(G.startC) * 32768, n = s.end - s.start;
        out.push({
          key, vel, root, cents: v(G.coarse) * 100 + v(G.fine) + s.corr, scale: v(G.scale),
          smp: { id: s.id, sf3, a: sf3 ? s.start : s.start * 2, b: sf3 ? s.end : s.end * 2, rate: s.rate || 44100, name: s.name },
          off: Math.max(0, off) / (s.rate || 44100),
          loop: (v(G.mode) & 1) === 1, ls: ((sf3 ? s.ls : s.ls - s.start) + v(G.loopStartOff) + v(G.loopStartC) * 32768) / s.rate, le: ((sf3 ? s.le : s.le - s.start) + v(G.loopEndOff) + v(G.loopEndC) * 32768) / s.rate,
          len: sf3 ? 0 : n / s.rate,
          db: -Math.max(0, v(G.atten)) / 10 * 0.4, pan: Math.max(-1, Math.min(1, v(G.pan) / 500)),
          env: [sec(v(G.delay)), sec(v(G.attack)), sec(v(G.hold)), sec(v(G.decay)), Math.max(0, Math.min(144, v(G.sustain) / 10)), sec(v(G.release))].map((x) => Math.round(x * 1e4) / 1e4),
          fc: Math.min(20000, 8.176 * Math.pow(2, v(G.fc) / 1200)),
        });
      }
    }
    return out;
  }
  const bytes = async (smp) => blob.slice(smpl + smp.a, smpl + smp.b).arrayBuffer();
  return { name, major, presets, zones, bytes };
}

// bytes of a sample → AudioBuffer
export async function decodeSample(ctx, smp, buf) {
  if (smp.sf3 || smp.file) return new Promise((ok, err) => ctx.decodeAudioData(buf, ok, () => err(new Error('Dieser Browser kann die komprimierten Klänge (SF3) nicht lesen – bitte eine SF2-Datei nehmen.'))));
  const n = Math.max(1, buf.byteLength >> 1), dv = new Int16Array(buf, 0, buf.byteLength >> 1);
  const ab = ctx.createBuffer(1, n, Math.max(8000, Math.min(96000, smp.rate))), d = ab.getChannelData(0);
  for (let i = 0; i < dv.length; i++) d[i] = dv[i] / 32768;
  return ab;
}

// when a preset is too big for the memory of the device: one velocity layer, then every second sample
export function thin(zones, maxSeconds) {
  const size = (zs) => { const seen = new Map(); zs.forEach((z) => seen.set(z.smp.id, z.len || 4)); return [...seen.values()].reduce((a, b) => a + b, 0); };
  if (size(zones) <= maxSeconds) return { zones, thinned: false };
  let zs = zones.filter((z) => z.vel[0] <= 88 && z.vel[1] >= 88).map((z) => ({ ...z, vel: [0, 127] }));
  if (!zs.length) zs = zones;
  while (size(zs) > maxSeconds) {
    const keys = [...new Set(zs.map((z) => z.key[0]))].sort((a, b) => a - b);
    if (keys.length < 6) break;
    const drop = new Set(keys.filter((_, i) => i % 2)), kept = zs.filter((z) => !drop.has(z.key[0]));
    kept.forEach((z, i) => { const nx = keys.find((k) => k > z.key[0] && !drop.has(k)); kept[i] = { ...z, key: [z.key[0], nx != null ? nx - 1 : 127] }; });
    zs = kept;
  }
  return { zones: zs, thinned: true };
}
