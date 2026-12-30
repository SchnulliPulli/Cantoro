// Metadaten der ausgegebenen Dateien: überall steht Cantoro, und die Dateien bleiben gültig
import assert from 'node:assert/strict';
import { markPng, markJpg, markWav, markSvg, tagMp3, pdfText, FULL } from '../js/herkunft.js';
import { deflateSync, crc32 } from 'node:zlib';
const T = (u) => Buffer.from(u).toString('latin1'), chunk = (k, d) => { const b = Buffer.concat([Buffer.from(k), d]), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(d.length); c.writeUInt32BE(crc32(b)); return Buffer.concat([l, b, c]); };
const h = Buffer.from([0, 0, 0, 1, 0, 0, 0, 1, 8, 0, 0, 0, 0]), png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('IDAT', deflateSync(Buffer.from([0, 0]))), chunk('IEND', Buffer.alloc(0))]);
{ const o = Buffer.from(markPng(new Uint8Array(png))); let i = 8; const K = []; while (i < o.length) { const n = o.readUInt32BE(i); K.push(o.toString('latin1', i + 4, i + 8)); assert.equal(o.readUInt32BE(i + 8 + n), crc32(o.subarray(i + 4, i + 8 + n))); i += 12 + n; } assert.deepEqual(K, ['IHDR', 'tEXt', 'IDAT', 'IEND']); assert.ok(T(o).includes('Software\0' + FULL)); }
{ const j = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 4, 1, 2, 0xff, 0xd9]), o = markJpg(j); assert.deepEqual([...o.slice(0, 10)], [0xff, 0xd8, 0xff, 0xe0, 0, 4, 1, 2, 0xff, 0xfe]); assert.equal(o[10] * 256 + o[11], FULL.length + 2); assert.deepEqual([...o.slice(-2)], [0xff, 0xd9]); }
{ const w = Buffer.alloc(48); w.write('RIFF'); w.writeUInt32LE(40, 4); w.write('WAVEfmt ', 8); w.writeUInt32LE(16, 16); w.write('data', 36); w.writeUInt32LE(4, 40); const o = Buffer.from(markWav(new Uint8Array(w), 'Tür')); assert.equal(o.readUInt32LE(4), o.length - 8); assert.equal(o.toString('latin1', 48, 52), 'LIST'); assert.equal(o.readUInt32LE(52), o.length - 56); assert.ok(o.toString().includes(FULL) && o.toString().includes('Tür')); assert.equal(o.length % 2, 0); }
{ const m = tagMp3('Äpfel'); assert.equal(T(m.slice(0, 3)), 'ID3'); assert.equal(m[6] * 2097152 + m[7] * 16384 + m[8] * 128 + m[9], m.length - 10); assert.ok(T(m).includes(FULL)); }
assert.equal(markSvg('<svg a="1"><g/></svg>'), `<svg a="1"><metadata>${FULL}</metadata><g/></svg>`); assert.equal(pdfText('a (b)'), '(a \\(b\\))'); assert.equal(pdfText('ä'), '<FEFF00e4>');
const other = new Uint8Array([1, 2, 3]); assert.equal(markPng(other), other); assert.equal(markJpg(other), other); assert.equal(markWav(other), other);
console.log('herkunft ok');
