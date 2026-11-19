// Repack a folder of NCAs (e.g. from switch-unpack.mjs on a merged XCI/XCZ) into one standard NSP per title:
// base game, update, each DLC. Emulators read NSPs, and updates/DLC install from them.
//
//   node tools/switch-repack.mjs <ncaDir> <cnmtDir> <outDir> [namePrefix]
//
// <cnmtDir> holds each title's .cnmt (section 0 of its .cnmt.nca, e.g. `hactool --section0dir`), in subfolders
// named cnmt-<cnmt nca file name without .nca>. A .cnmt lists the NCAs (by id) that make up its title.
import fs from 'node:fs';
import path from 'node:path';

const [ncaDir, cnmtDir, outDir, prefix = 'Title'] = process.argv.slice(2);
const TYPES = { 0x80: 'Base', 0x81: 'Update', 0x82: 'DLC' };

/** A title's content NCA ids from its .cnmt (packaged content meta). */
function readCnmt(file) {
  const b = fs.readFileSync(file);
  const titleId = b.readBigUInt64LE(0).toString(16).padStart(16, '0');
  const version = b.readUInt32LE(8);
  const type = b[12];
  const extSize = b.readUInt16LE(14);
  const count = b.readUInt16LE(16);
  const ids = [];
  for (let i = 0; i < count; i++) {
    const rec = 0x20 + extSize + i * 0x38;
    ids.push({ id: b.subarray(rec + 0x20, rec + 0x30).toString('hex'), type: b[rec + 0x36] });
  }
  return { titleId, version, type, ids };
}

/** Write a PFS0 (NSP) holding `files` ([{ name, path }]), streaming each file's bytes. */
function writePfs0(outFile, files) {
  const names = Buffer.concat(files.map((f) => Buffer.from(f.name + '\0', 'latin1')));
  // Pad the string table so the data starts 0x20-aligned, as other tools do.
  const headerLen = 0x10 + files.length * 0x18 + names.length;
  const strSize = names.length + ((0x20 - (headerLen % 0x20)) % 0x20);
  const header = Buffer.alloc(0x10 + files.length * 0x18 + strSize);
  header.write('PFS0', 0, 'latin1');
  header.writeUInt32LE(files.length, 4);
  header.writeUInt32LE(strSize, 8);
  let dataOff = 0n;
  let nameOff = 0;
  files.forEach((f, i) => {
    const size = BigInt(fs.statSync(f.path).size);
    const e = 0x10 + i * 0x18;
    header.writeBigUInt64LE(dataOff, e);
    header.writeBigUInt64LE(size, e + 8);
    header.writeUInt32LE(nameOff, e + 16);
    dataOff += size;
    nameOff += Buffer.byteLength(f.name, 'latin1') + 1;
  });
  names.copy(header, 0x10 + files.length * 0x18);
  const out = fs.openSync(outFile, 'w');
  try {
    fs.writeSync(out, header);
    const buf = Buffer.alloc(8 << 20);
    for (const f of files) {
      const inp = fs.openSync(f.path, 'r');
      try {
        let n;
        while ((n = fs.readSync(inp, buf, 0, buf.length, null)) > 0) fs.writeSync(out, buf, 0, n);
      } finally {
        fs.closeSync(inp);
      }
    }
  } finally {
    fs.closeSync(out);
  }
}

fs.mkdirSync(outDir, { recursive: true });
const all = fs.readdirSync(ncaDir);
for (const sub of fs.readdirSync(cnmtDir).filter((d) => d.startsWith('cnmt-'))) {
  const dir = path.join(cnmtDir, sub);
  const cnmtFile = fs.readdirSync(dir).find((n) => n.endsWith('.cnmt'));
  if (!cnmtFile) continue;
  const meta = readCnmt(path.join(dir, cnmtFile));
  const cnmtNca = sub.slice('cnmt-'.length) + '.nca';
  const files = [];
  for (const { id, type } of meta.ids) {
    const name = all.find((n) => n === `${id}.nca` || n === `${id}.cnmt.nca`);
    // Delta fragments (type 6) only speed up console patch downloads; packers drop them and nothing needs them.
    if (!name && type === 6) continue;
    if (!name) throw new Error(`${meta.titleId}: NCA ${id} (content type ${type}) is missing from ${ncaDir}`);
    files.push({ name, path: path.join(ncaDir, name) });
  }
  files.push({ name: cnmtNca, path: path.join(ncaDir, cnmtNca) });
  // Updates and DLC carry a ticket + certificate for their titlekey; keep them so emulators can install them.
  for (const n of all.filter((n) => /\.(tik|cert)$/.test(n) && n.startsWith(meta.titleId))) files.push({ name: n, path: path.join(ncaDir, n) });
  const kind = TYPES[meta.type] ?? `type${meta.type}`;
  const out = path.join(outDir, `${prefix} ${kind}${kind === 'Base' ? '' : ` ${meta.titleId.toUpperCase()}`} v${meta.version}.nsp`);
  writePfs0(out, files);
  console.log(`${path.basename(out)}: ${files.length} files`);
}
