// Minimal ZIP reader (stored + deflate) using the browser's DecompressionStream.

export function isZip(buf) {
  const u8 = new Uint8Array(buf, 0, Math.min(4, buf.byteLength));
  return u8[0] === 0x50 && u8[1] === 0x4b && u8[2] === 0x03 && u8[3] === 0x04;
}

export function decodeText(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (u8[0] === 0xff && u8[1] === 0xfe) return new TextDecoder('utf-16le').decode(u8);
  if (u8[0] === 0xfe && u8[1] === 0xff) return new TextDecoder('utf-16be').decode(u8);
  const head = new TextDecoder('latin1').decode(u8.subarray(0, 200));
  const m = /encoding=["']([\w-]+)["']/i.exec(head);
  let label = m ? m[1].toLowerCase() : 'utf-8';
  try { return new TextDecoder(label).decode(u8); } catch (e) { return new TextDecoder('utf-8').decode(u8); }
}

/** unpacks a stream, but stops at a file made to fill the memory: music and pictures never shrink to a hundredth */
export async function limited(stream, packed) {
  const max = Math.max(1e8, packed * 100), r = stream.getReader(), parts = []; let n = 0;
  for (;;) {
    const { done, value } = await r.read(); if (done) break;
    n += value.length; if (n > max) { r.cancel().catch(() => {}); throw new Error('Diese Datei ist beschädigt oder unsicher: Sie wird beim Entpacken viel zu groß.'); }
    parts.push(value);
  }
  const o = new Uint8Array(n); let q = 0; for (const p of parts) { o.set(p, q); q += p.length; } return o;
}

export function unzip(buf) {
  const u8 = new Uint8Array(buf);
  const dv = new DataView(buf);
  let eocd = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('Keine gültige ZIP-Datei');
  const count = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  const files = new Map();
  const dec = new TextDecoder();
  for (let i = 0; i < count; i++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true);
    const csize = dv.getUint32(p + 20, true);
    const nlen = dv.getUint16(p + 28, true);
    const elen = dv.getUint16(p + 30, true);
    const clen = dv.getUint16(p + 32, true);
    const off = dv.getUint32(p + 42, true);
    const name = dec.decode(u8.subarray(p + 46, p + 46 + nlen));
    p += 46 + nlen + elen + clen;
    files.set(name, { method, csize, off });
  }
  return {
    names: [...files.keys()],
    find(pred) { return this.names.find(pred); },
    async read(name) {
      const f = files.get(name);
      if (!f) throw new Error('Datei fehlt im Archiv: ' + name);
      const ln = dv.getUint16(f.off + 26, true);
      const le = dv.getUint16(f.off + 28, true);
      const start = f.off + 30 + ln + le;
      const data = u8.slice(start, start + f.csize);
      if (f.method === 0) return data;
      if (f.method === 8) {
        if (typeof DecompressionStream === 'undefined') throw new Error('Browser unterstützt kein Entpacken (DecompressionStream). Bitte Browser aktualisieren.');
        const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
        return await limited(stream, data.length);
      }
      throw new Error('Nicht unterstützte ZIP-Kompression: ' + f.method);
    },
    async text(name) { return decodeText(await this.read(name)); },
  };
}
