// Unpack a Switch package (XCI/XCZ secure partition, or NSP/NSZ) into a folder, turning compressed .ncz files back
// into normal .nca files that hactool can read. No keys needed: an NCZ stores its sections already decrypted, together
// with the AES-CTR key and counter to re-encrypt them.
//
//   node tools/switch-unpack.mjs list    <file.xci|xcz|nsp|nsz>
//   node tools/switch-unpack.mjs extract <file> <outDir> [nameFilter]
//
// Formats: XCI = gamecard header + HFS0 partitions (we take "secure"); NSP = PFS0. NCZ (nicoboss/nsz): the NCA's
// first 0x4000 bytes unchanged, "NCZSECTN" + section table, optional "NCZBLOCK" block table, then zstd data for the
// rest of the NCA.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const fd = (file) => fs.openSync(file, 'r');
function readAt(f, pos, len) {
  const b = Buffer.alloc(len);
  let got = 0;
  while (got < len) {
    const n = fs.readSync(f, b, got, len - got, pos + got);
    if (!n) break;
    got += n;
  }
  return b.subarray(0, got);
}

/** Files of a PFS0 or HFS0 container starting at `base`: [{ name, offset (absolute), size }]. */
function readFs(f, base) {
  const h = readAt(f, base, 16);
  const magic = h.toString('latin1', 0, 4);
  if (magic !== 'PFS0' && magic !== 'HFS0') throw new Error(`no PFS0/HFS0 at 0x${base.toString(16)} (found "${magic}")`);
  const count = h.readUInt32LE(4);
  const strSize = h.readUInt32LE(8);
  const entrySize = magic === 'PFS0' ? 0x18 : 0x40;
  const table = readAt(f, base + 16, count * entrySize + strSize);
  const strings = table.subarray(count * entrySize);
  const dataStart = base + 16 + count * entrySize + strSize;
  const out = [];
  for (let i = 0; i < count; i++) {
    const e = table.subarray(i * entrySize);
    const off = Number(e.readBigUInt64LE(0));
    const size = Number(e.readBigUInt64LE(8));
    const nameOff = e.readUInt32LE(16);
    const name = strings.toString('latin1', nameOff, strings.indexOf(0, nameOff));
    out.push({ name, offset: dataStart + off, size });
  }
  return out;
}

/** The package's game files: an XCI's secure partition, or an NSP's root. */
function entries(file) {
  const f = fd(file);
  try {
    const head = readAt(f, 0x100, 0x40);
    if (head.toString('latin1', 0, 4) === 'HEAD') {
      const rootOffset = Number(head.readBigUInt64LE(0x30)); // gamecard header 0x130: root HFS0 offset
      const parts = readFs(f, rootOffset);
      const secure = parts.find((p) => p.name === 'secure');
      if (!secure) throw new Error(`no secure partition (found ${parts.map((p) => p.name).join(', ')})`);
      return readFs(f, secure.offset);
    }
    return readFs(f, 0);
  } finally {
    fs.closeSync(f);
  }
}

/** Stream one NCZ (at `offset` in `file`) out as a normal, re-encrypted NCA. */
async function nczToNca(file, offset, size, outFile) {
  const f = fd(file);
  const out = fs.openSync(outFile, 'w');
  try {
    // 1. The NCA header (0x4000 bytes) is stored as is.
    fs.writeSync(out, readAt(f, offset, 0x4000));
    let pos = offset + 0x4000;
    const magic = readAt(f, pos, 8).toString('latin1');
    if (magic !== 'NCZSECTN') throw new Error(`not an NCZ (found "${magic}")`);
    const count = Number(readAt(f, pos + 8, 8).readBigUInt64LE(0));
    pos += 16;
    const sections = [];
    for (let i = 0; i < count; i++) {
      const s = readAt(f, pos, 0x40);
      sections.push({
        offset: Number(s.readBigUInt64LE(0)),
        size: Number(s.readBigUInt64LE(8)),
        cryptoType: Number(s.readBigUInt64LE(16)),
        key: Buffer.from(s.subarray(0x20, 0x30)),
        counter: Buffer.from(s.subarray(0x30, 0x40)),
      });
      pos += 0x40;
    }

    // 2. Re-encrypt plaintext as it's written: AES-128-CTR, IV = counter[0..8] + big-endian (ncaOffset / 16).
    let ncaPos = 0x4000;
    const write = (plain) => {
      const buf = Buffer.from(plain);
      const start = ncaPos;
      const end = start + buf.length;
      for (const s of sections) {
        if (s.cryptoType !== 3 && s.cryptoType !== 4) continue; // 3 = CTR, 4 = BKTR (CTR-encrypted too)
        const a = Math.max(start, s.offset);
        const b = Math.min(end, s.offset + s.size);
        if (a >= b) continue;
        const block = Math.floor(a / 16);
        const iv = Buffer.alloc(16);
        s.counter.copy(iv, 0, 0, 8);
        iv.writeBigUInt64BE(BigInt(block), 8);
        const c = crypto.createCipheriv('aes-128-ctr', s.key, iv);
        const skip = a - block * 16; // start mid-block: burn the bytes before `a`
        if (skip) c.update(Buffer.alloc(skip));
        c.update(buf.subarray(a - start, b - start)).copy(buf, a - start);
      }
      fs.writeSync(out, buf);
      ncaPos = end;
    };

    const end = offset + size;
    const next = readAt(f, pos, 8).toString('latin1');
    if (next === 'NCZBLOCK') {
      const bh = readAt(f, pos + 8, 16);
      const blockSize = 2 ** bh[3];
      const blocks = bh.readUInt32LE(4);
      const total = Number(bh.readBigUInt64LE(8));
      const sizes = readAt(f, pos + 24, blocks * 4);
      pos += 24 + blocks * 4;
      for (let i = 0; i < blocks; i++) {
        const csize = sizes.readUInt32LE(i * 4);
        const dsize = i === blocks - 1 ? total - blockSize * (blocks - 1) : blockSize;
        const data = readAt(f, pos, csize);
        pos += csize;
        write(csize < dsize ? zlib.zstdDecompressSync(data) : data);
      }
    } else {
      // One zstd stream to the end of the NCZ.
      const z = zlib.createZstdDecompress();
      const done = new Promise((resolve, reject) => {
        z.on('data', write);
        z.on('end', resolve);
        z.on('error', reject);
      });
      const chunk = 8 << 20;
      for (let p = pos; p < end; p += chunk) {
        const piece = readAt(f, p, Math.min(chunk, end - p));
        if (!z.write(piece)) await new Promise((r) => z.once('drain', r));
      }
      z.end();
      await done;
    }
    return ncaPos;
  } finally {
    fs.closeSync(f);
    fs.closeSync(out);
  }
}

function copyOut(file, offset, size, outFile) {
  const f = fd(file);
  const out = fs.openSync(outFile, 'w');
  try {
    for (let p = 0; p < size; p += 8 << 20) fs.writeSync(out, readAt(f, offset + p, Math.min(8 << 20, size - p)));
  } finally {
    fs.closeSync(f);
    fs.closeSync(out);
  }
}

const [cmd, file, outDir, filter] = process.argv.slice(2);
const list = entries(file);
if (cmd === 'list') {
  for (const e of list) console.log(`${(e.size / 2 ** 20).toFixed(1).padStart(10)} MB  ${e.name}`);
} else if (cmd === 'extract') {
  fs.mkdirSync(outDir, { recursive: true });
  for (const e of list) {
    if (filter && !e.name.includes(filter)) continue;
    if (e.name.endsWith('.ncz')) {
      const target = path.join(outDir, e.name.replace(/\.ncz$/, '.nca'));
      const n = await nczToNca(file, e.offset, e.size, target);
      console.log(`${e.name} -> ${path.basename(target)} (${(n / 2 ** 30).toFixed(2)} GB)`);
    } else {
      copyOut(file, e.offset, e.size, path.join(outDir, e.name));
      console.log(`${e.name} (copied)`);
    }
  }
} else {
  console.error('usage: switch-unpack.mjs list|extract <file> [outDir] [nameFilter]');
  process.exit(2);
}
