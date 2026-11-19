// Inspect a .nup package (a decrypted Switch 2 dump, as written by the Switch 2 dumpers/emulators): completeness,
// titles (id, version), and each title's exefs\main build ID. Layout per Hookshot's nx2/nup.py.
//
//   node tools/nup-info.mjs <file.nup>
import fs from 'node:fs';
import zlib from 'node:zlib';

const file = process.argv[2];
const f = fs.openSync(file, 'r');
const read = (pos, len) => {
  const b = Buffer.alloc(len);
  const n = fs.readSync(f, b, 0, len, pos);
  return b.subarray(0, n);
};

const h = read(0, 0x80);
if (h.toString('latin1', 0, 4) !== 'NUP\x01') throw new Error(`not a NUP package (magic ${JSON.stringify(h.toString('latin1', 0, 4))})`);
const declared = Number(h.readBigUInt64LE(0x40));
const actual = fs.fstatSync(f).size;
console.log(`size: ${(actual / 2 ** 20).toFixed(0)} MB on disk, header says ${(declared / 2 ** 20).toFixed(0)} MB -> ${actual >= declared ? 'complete' : 'INCOMPLETE'}`);

const t = read(0x80, 0x30);
if (t.toString('latin1', 0, 4) !== 'TOC\x01') throw new Error('no TOC at 0x80');
const nt = t.readUInt32LE(4);
const nd = Number(t.readBigUInt64LE(8));
const nf = Number(t.readBigUInt64LE(16));
const soff = Number(t.readBigUInt64LE(24));
const ssz = Number(t.readBigUInt64LE(32));
const stringsAt = 0x80 + soff;
const meta = read(0, stringsAt + ssz);
const strings = meta.subarray(stringsAt);
const dirsAt = 0x80 + 0x30 + 0x40 * nt;
const filesAt = dirsAt + 24 * nd;
const kidsAt = filesAt + 80 * nf;
const name = (o, l) => strings.toString('utf8', o, o + l);
const dir = (i) => ({ name: name(meta.readUInt32LE(dirsAt + 24 * i), meta.readUInt32LE(dirsAt + 24 * i + 4)), first: meta.readUInt32LE(dirsAt + 24 * i + 8), count: meta.readUInt32LE(dirsAt + 24 * i + 12) });
const fileRec = (i) => {
  const at = filesAt + 80 * i;
  return { name: name(meta.readUInt32LE(at), meta.readUInt32LE(at + 4)), size: Number(meta.readBigUInt64LE(at + 8)), offset: Number(meta.readBigUInt64LE(at + 16)), stored: Number(meta.readBigUInt64LE(at + 24)), codec: meta[at + 64] };
};
const children = (d) => Array.from({ length: d.count }, (_, k) => meta.readUInt32LE(kidsAt + 4 * (d.first + k)));

for (let i = 0; i < nt; i++) {
  const o = 0xb0 + 0x40 * i;
  const id = meta.readBigUInt64LE(o).toString(16).toUpperCase().padStart(16, '0');
  const exefs = meta.readUInt32LE(o + 12);
  const version = meta.readUInt32LE(o + 20);
  let mainInfo = 'no exefs';
  if (exefs < nd) {
    const kids = children(dir(exefs)).filter((k) => k >= nd).map((k) => fileRec(k - nd));
    const main = kids.find((k) => k.name === 'main');
    if (main) {
      let data = read(main.offset, Math.min(main.stored || main.size, 64 << 20));
      if (main.codec === 1 || data.readUInt32LE(0) === 0xfd2fb528) data = zlib.zstdDecompressSync(read(main.offset, main.stored || main.size));
      mainInfo = `main ${data.toString('latin1', 0, 4)} build ID ${data.subarray(0x40, 0x50).toString('hex').toUpperCase()}`;
    } else mainInfo = `exefs files: ${kids.map((k) => k.name).join(', ')}`;
  }
  console.log(`title ${id} version ${version}: ${mainInfo}`);
}
fs.closeSync(f);
