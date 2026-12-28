// Unpacking: whole files come out as they went in, a file that only fills the memory is refused.  node tests/zip.test.mjs
import { deflateRawSync } from 'node:zlib'; import { unzip } from '../js/zip.js';
const pack = (raw) => {
  const c = deflateRawSync(raw, { level: 9 }), n = Buffer.from('a.xml'), l = Buffer.alloc(30), d = Buffer.alloc(46), e = Buffer.alloc(22);
  l.writeUInt32LE(0x04034b50); l.writeUInt16LE(8, 8); l.writeUInt16LE(5, 26); d.writeUInt32LE(0x02014b50); d.writeUInt16LE(8, 10); d.writeUInt32LE(c.length, 20); d.writeUInt16LE(5, 28);
  e.writeUInt32LE(0x06054b50); e.writeUInt16LE(1, 10); e.writeUInt32LE(35 + c.length, 16); const b = Buffer.concat([l, n, c, d, n, e]); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
};
const soll = (ok, t) => { if (!ok) { console.error('FEHL', t); process.exit(1); } console.log('ok', t); };
const text = '<note>ä</note>'.repeat(50000); soll(await unzip(pack(Buffer.from(text))).text('a.xml') === text, 'Text kommt ganz heraus');
const big = await unzip(pack(Buffer.alloc(6e7))).read('a.xml'); soll(big.length === 6e7, 'große, leere Seite geht noch');
let m = ''; try { await unzip(pack(Buffer.alloc(2.5e8))).read('a.xml'); } catch (e) { m = e.message; } soll(/viel zu groß/.test(m), 'Datei, die nur den Speicher füllt, wird abgelehnt');
