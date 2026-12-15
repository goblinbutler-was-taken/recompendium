import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { Game, RomSpec } from '../shared/schema.js';
import { words } from './art.js';
import { expandForGame, installSlug, resolveGamePath, type PathContext } from './paths.js';

/**
 * Identifies the user's own dumps in <root>\_roms so games can be pointed at them automatically.
 * Nothing here ever leaves the PC: files are only read, hashed, and (when a game needs it) copied locally.
 */

export interface RomFile {
  path: string;
  /** Relative to the ROM folder, for display */
  rel: string;
  /** First folder under the ROM folder it was found in, lower-case (e.g. "ps1"); "" at the top level */
  folder?: string;
  size: number;
  mtimeMs: number;
  /** "n64" | "snes" | "gba" | "gc" | "wii" | "ps2" | "ps4-dump" | "switch-dump" | "xbox" | "unknown" */
  format: string;
  /** SHA-1 of the normalised content (N64 in .z64 byte order, SNES without a copier header), for small files */
  sha1?: string;
  /** Game ID read from the file itself: N64 "NZSE", GBA "AGSE", GC/Wii "GZLE01", PS2 "SCUS-97124", PS4 "CUSA03627" */
  headerId?: string;
  /** Disc revision for GC/Wii; for a Switch 2 .nup, the highest title version inside (the update's); for a Switch NSP/XCI, the version in its file name (v65536...) when there is one */
  revision?: number;
}

export interface RomMatch {
  file: RomFile;
  how: 'sha1' | 'id' | 'name';
}

const ROM_EXTS = new Set([
  '.z64', '.n64', '.v64', '.sfc', '.smc', '.gba', '.gb', '.gbc', '.nes', '.nds', '.3ds', '.cia', '.cso', '.m3u', '.zip', '.7z',
  '.wud', '.wux', '.wua', // Wii U disc images / archives (matched by name)
  '.iso', '.gcm', '.ciso', '.gcz', '.rvz', '.wia', '.wbfs', '.nfs', '.tgc', '.bin', '.cue', '.chd', '.xci', '.xcz', '.nsp', '.nsz', '.pkg',
  '.nup', // Switch 2 decrypted dump package
  '.rsdk', // Sonic Retro Engine data files (Data.rsdk)
]);
const HASH_LIMIT = 128 * 1024 * 1024; // cartridge ROMs; discs are identified by their header instead

async function readAt(file: string, offset: number, length: number): Promise<Buffer> {
  const h = await fs.open(file);
  try {
    const buf = Buffer.alloc(length);
    const { bytesRead } = await h.read(buf, 0, length, offset);
    return buf.subarray(0, bytesRead);
  } finally {
    await h.close();
  }
}

type N64Order = 'z64' | 'n64' | 'v64';

export function n64Order(head: Buffer): N64Order | undefined {
  const magic = head.readUInt32BE(0);
  if (magic === 0x80371240) return 'z64';
  if (magic === 0x40123780) return 'n64';
  if (magic === 0x37804012) return 'v64';
  return undefined;
}

/** Convert any N64 byte order to big-endian .z64, the format every port expects. */
export function toZ64(buf: Buffer): Buffer {
  const order = n64Order(buf);
  if (order === 'z64' || !order) return buf;
  const out = Buffer.from(buf);
  if (order === 'v64') out.swap16();
  else out.swap32();
  return out;
}

/** SNES dumps sometimes carry a 512-byte copier header that breaks hash checks. */
export function stripSnesHeader(buf: Buffer): Buffer {
  return buf.length % 1024 === 512 ? buf.subarray(512) : buf;
}

const ascii = (b: Buffer) => b.toString('latin1').replace(/[^\x20-\x7e]/g, '').trim();

const CD_SYNC = Buffer.from('00ffffffffffffffffffff00', 'hex');

/**
 * Read SYSTEM.CNF from a PlayStation disc image and return its boot serial and console, e.g. "SCUS-97124".
 * Plain 2048-byte ISOs (PS2) and raw 2352-byte .bin tracks (PS1, Mode 1 or Mode 2) both work.
 */
async function psSerial(file: string): Promise<{ serial: string; format: 'ps1' | 'ps2' } | undefined> {
  const head = await readAt(file, 0, 16);
  const raw = head.length === 16 && head.subarray(0, 12).equals(CD_SYNC);
  const RAW = 2352;
  const SECTOR = 2048;
  const dataOff = raw ? (head[15] === 2 ? 24 : 16) : 0;
  const sectorAt = (lba: number) => (raw ? lba * RAW + dataOff : lba * SECTOR);
  // Reads `size` bytes of user data starting at `lba`, skipping the raw sector headers in between.
  const readData = async (lba: number, size: number) => {
    if (!raw) return readAt(file, lba * SECTOR, size);
    const parts: Buffer[] = [];
    for (let i = 0; i * SECTOR < size; i++) parts.push(await readAt(file, sectorAt(lba + i), Math.min(SECTOR, size - i * SECTOR)));
    return Buffer.concat(parts);
  };
  const pvd = await readData(16, SECTOR);
  if (pvd.subarray(1, 6).toString('latin1') !== 'CD001') return undefined;
  const rootLba = pvd.readUInt32LE(156 + 2);
  const rootSize = pvd.readUInt32LE(156 + 10);
  const dir = await readData(rootLba, Math.min(rootSize, 64 * SECTOR));
  for (let off = 0; off < dir.length; ) {
    const len = dir[off]!;
    if (len === 0) {
      off = (Math.floor(off / SECTOR) + 1) * SECTOR; // records never straddle sectors
      continue;
    }
    const nameLen = dir[off + 32]!;
    const name = dir.subarray(off + 33, off + 33 + nameLen).toString('latin1');
    if (/^SYSTEM\.CNF/i.test(name)) {
      const lba = dir.readUInt32LE(off + 2);
      const size = dir.readUInt32LE(off + 10);
      const cnf = (await readData(lba, Math.min(size, 4096))).toString('latin1');
      const m = /BOOT(2?)\s*=\s*cdrom0?:\\?([A-Z]{4})[_-](\d{3})\.(\d{2})/i.exec(cnf);
      return m ? { serial: `${m[2]!.toUpperCase()}-${m[3]}${m[4]}`, format: m[1] ? 'ps2' : 'ps1' } : undefined;
    }
    off += len;
  }
  return undefined;
}

/** GameCube / Wii disc ID from plain, CISO, WBFS, WIA and RVZ images. */
async function discId(file: string, ext: string): Promise<{ id: string; rev: number; format: string } | undefined> {
  const head = await readAt(file, 0, 0x100);
  let base = 0;
  const magic = head.subarray(0, 4).toString('latin1');
  if (magic === 'CISO') base = 0x8000;
  else if (magic === 'WBFS') base = 0x200;
  else if (magic === 'RVZ\x01' || magic === 'WIA\x01') base = 0x58;
  else if (ext === '.gcz') return undefined; // compressed without a plain disc header
  const disc = base ? await readAt(file, base, 0x20) : head;
  const isGc = disc.readUInt32BE(0x1c) === 0xc2339f3d;
  const isWii = disc.readUInt32BE(0x18) === 0x5d1c9ea3;
  if (!isGc && !isWii) return undefined;
  return { id: ascii(disc.subarray(0, 6)), rev: disc[7]!, format: isWii ? 'wii' : 'gc' };
}

/** PS4 param.sfo TITLE_ID, e.g. "CUSA03627". */
export function sfoTitleId(sfo: Buffer): string | undefined {
  if (sfo.length < 20 || sfo.readUInt32BE(0) !== 0x00505346) return undefined;
  const keyTable = sfo.readUInt32LE(8);
  const dataTable = sfo.readUInt32LE(12);
  const count = sfo.readUInt32LE(16);
  for (let i = 0; i < count; i++) {
    const e = 20 + i * 16;
    const keyOff = sfo.readUInt16LE(e);
    const len = sfo.readUInt32LE(e + 4);
    const dataOff = sfo.readUInt32LE(e + 12);
    const keyEnd = sfo.indexOf(0, keyTable + keyOff);
    if (sfo.subarray(keyTable + keyOff, keyEnd).toString('latin1') === 'TITLE_ID') {
      return ascii(sfo.subarray(dataTable + dataOff, dataTable + dataOff + len));
    }
  }
  return undefined;
}

async function findChild(dir: string, name: string): Promise<string | undefined> {
  const entries = await fs.readdir(dir).catch(() => [] as string[]);
  const hit = entries.find((e) => e.toLowerCase() === name.toLowerCase());
  return hit ? path.join(dir, hit) : undefined;
}

/** Folder dumps: Switch (exefs + romfs), PS4 (sce_sys/param.sfo), PS3 (PS3_GAME/PARAM.SFO), Wii U (code + content + meta) and Xbox 360 (default.xex). */
async function identifyDir(dir: string): Promise<Pick<RomFile, 'format' | 'headerId'> | undefined> {
  if ((await findChild(dir, 'exefs')) && (await findChild(dir, 'romfs'))) return { format: 'switch-dump' };
  // Switch 2 base\ + updates\<version>\ layout (each holding exefs + romfs), as Pokopia and Fortune's Weave take.
  const base = await findChild(dir, 'base');
  if (base && (await findChild(dir, 'updates')) && (await findChild(base, 'exefs'))) return { format: 'switch-dump' };
  if (await findChild(dir, 'default.xex')) return { format: 'x360-dump' };
  const sceSys = await findChild(dir, 'sce_sys');
  const sfo = sceSys && (await findChild(sceSys, 'param.sfo'));
  if (sfo) return { format: 'ps4-dump', headerId: sfoTitleId(await fs.readFile(sfo)) };
  const ps3Game = await findChild(dir, 'PS3_GAME');
  const ps3Sfo = ps3Game && (await findChild(ps3Game, 'PARAM.SFO'));
  if (ps3Sfo) return { format: 'ps3-dump', headerId: sfoTitleId(await fs.readFile(ps3Sfo)) };
  const meta = (await findChild(dir, 'code')) && (await findChild(dir, 'content')) && (await findChild(dir, 'meta'));
  if (meta) {
    const xml = await findChild(meta, 'meta.xml');
    const code = xml && /<product_code[^>]*>([^<]+)</.exec(await fs.readFile(xml, 'utf8'))?.[1]?.trim();
    return { format: 'wiiu-dump', headerId: code || undefined };
  }
  return undefined;
}

/**
 * Switch title ID from an NSP/NSZ (a PFS0 container). Its ticket is named after the rights ID, whose first 16 hex
 * digits are the title ID: base games end in 000, updates in 800, DLC in 1xxx and up. XCIs are encrypted: no ID.
 */
async function nspTitleId(file: string): Promise<string | undefined> {
  const head = await readAt(file, 0, 16);
  if (head.toString('latin1', 0, 4) !== 'PFS0') return undefined;
  const count = head.readUInt32LE(4);
  const strSize = head.readUInt32LE(8);
  if (count > 4096 || strSize > 1 << 20) return undefined;
  const names = (await readAt(file, 16 + count * 24, strSize)).toString('latin1').split('\0');
  const tik = names.find((n) => /^[0-9a-f]{32}\.tik$/i.test(n));
  if (tik) return tik.slice(0, 16).toUpperCase();
  const meta = names.find((n) => /^[0-9a-f]{16}\.cnmt\.xml$/i.test(n)); // some dumps ship metadata instead
  return meta?.slice(0, 16).toUpperCase();
}

/**
 * Switch 2 .nup package (a decrypted dump in one file): the base program's title ID and the highest title version
 * inside, i.e. the installed update's (v131072 is 1.1.1). Header "NUP\x01", TOC at 0x80, 0x40-byte title records at 0xb0.
 */
async function nupInfo(file: string): Promise<{ headerId?: string; revision?: number } | undefined> {
  const head = await readAt(file, 0, 0xb0);
  if (head.toString('latin1', 0, 4) !== 'NUP\x01' || head.toString('latin1', 0x80, 0x84) !== 'TOC\x01') return undefined;
  const count = head.readUInt32LE(0x84);
  if (!count || count > 256) return {};
  const recs = await readAt(file, 0xb0, 0x40 * count);
  const titles = Array.from({ length: count }, (_, i) => ({
    id: recs.readBigUInt64LE(0x40 * i).toString(16).toUpperCase().padStart(16, '0'),
    version: recs.readUInt32LE(0x40 * i + 20),
  }));
  const base = titles.find((t) => t.id.endsWith('000')) ?? titles[0]!;
  return { headerId: base.id, revision: Math.max(...titles.map((t) => t.version)) };
}

/**
 * A Switch update's version, when the dump's file name carries it the way dumping tools write it ("...Updatev65536.nsp",
 * "[v131072]"): the version sits in an encrypted part of the file, so the name is all there is without keys. Switch
 * versions are multiples of 65536 (v65536 = the first update), which keeps "v2" or "v1.0.2" in a name from counting.
 */
function switchVersion(file: string): { revision?: number } {
  for (const m of path.basename(file).matchAll(/v(\d{5,10})(?!\d|\.\d)/gi)) {
    const v = Number(m[1]);
    if (v > 0 && v % 65536 === 0) return { revision: v };
  }
  return {};
}

/** The data track a .cue sheet points at (its first FILE line). */
async function cueTrack(cue: string): Promise<string | undefined> {
  const text = await fs.readFile(cue, 'latin1');
  const m = /^\s*FILE\s+"([^"]+)"/im.exec(text) ?? /^\s*FILE\s+(\S+)/im.exec(text);
  return m ? path.resolve(path.dirname(cue), m[1]!) : undefined;
}

export async function identifyFile(file: string, size: number): Promise<Pick<RomFile, 'format' | 'sha1' | 'headerId' | 'revision'>> {
  const ext = path.extname(file).toLowerCase();
  const sha1 = (b: Buffer) => createHash('sha1').update(b).digest('hex');
  if (['.z64', '.n64', '.v64'].includes(ext) && size <= HASH_LIMIT) {
    const rom = toZ64(await fs.readFile(file));
    if (!n64Order(rom)) return { format: 'unknown', sha1: sha1(rom) };
    return { format: 'n64', sha1: sha1(rom), headerId: ascii(rom.subarray(0x3b, 0x3f)) };
  }
  if (['.sfc', '.smc'].includes(ext) && size <= HASH_LIMIT) return { format: 'snes', sha1: sha1(stripSnesHeader(await fs.readFile(file))) };
  if (ext === '.gba' && size <= HASH_LIMIT) {
    const rom = await fs.readFile(file);
    return { format: 'gba', sha1: sha1(rom), headerId: ascii(rom.subarray(0xac, 0xb0)) };
  }
  if (['.gb', '.gbc', '.nes'].includes(ext) && size <= HASH_LIMIT) return { format: ext.slice(1), sha1: sha1(await fs.readFile(file)) };
  if (ext === '.nds') {
    // DS carts run to 512 MB; still small enough to hash once (results are cached).
    const head = await readAt(file, 0, 0x10);
    const headerId = ascii(head.subarray(0x0c, 0x10)) || undefined;
    return { format: 'ds', headerId, ...(size <= 4 * HASH_LIMIT ? { sha1: sha1(await fs.readFile(file)) } : {}) };
  }
  if (ext === '.nsp' || ext === '.nsz') return { format: 'switch', headerId: await nspTitleId(file).catch(() => undefined), ...switchVersion(file) };
  if (ext === '.xci' || ext === '.xcz') return { format: 'switch', ...switchVersion(file) };
  if (ext === '.nup') return { format: 'switch2', ...((await nupInfo(file)) ?? {}) };
  if (ext === '.bin' || ext === '.cue') {
    const track = ext === '.cue' ? await cueTrack(file) : file;
    const ps = track && (await psSerial(track).catch(() => undefined));
    if (ps) return { format: ps.format, headerId: ps.serial };
    return { format: 'unknown' };
  }
  if (['.iso', '.gcm', '.ciso', '.gcz', '.rvz', '.wia', '.wbfs', '.nfs', '.tgc'].includes(ext)) {
    const d = await discId(file, ext).catch(() => undefined);
    if (d) return { format: d.format, headerId: d.id, revision: d.rev };
    if (ext === '.iso') {
      const ps = await psSerial(file).catch(() => undefined);
      if (ps) return { format: ps.format, headerId: ps.serial };
      const x = await readAt(file, 0x10000, 20).catch(() => Buffer.alloc(0));
      if (x.toString('latin1') === 'MICROSOFT*XBOX*MEDIA') return { format: 'xbox' };
    }
  }
  return { format: 'unknown' };
}

interface IndexEntry extends Omit<RomFile, 'path' | 'rel'> {
  /** Identification version; bump INDEX_VERSION when identifyFile/identifyDir learn new formats so old entries are re-read. */
  v?: number;
}
const INDEX_VERSION = 4;

/** Scans the ROM folder, re-identifying only new or changed files (cached by size + mtime). */
export class RomLibrary {
  private cache: Record<string, IndexEntry> = {};
  private loaded = false;
  private scanning: Promise<RomFile[]> | null = null;

  constructor(private readonly cacheFile: string) {}

  private async load(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    this.cache = await fs.readFile(this.cacheFile, 'utf8').then(JSON.parse, () => ({}));
  }

  /** Scan the launcher's ROM folder plus any extra folders (e.g. an existing collection elsewhere). */
  scan(romDir: string | string[]): Promise<RomFile[]> {
    const dirs = Array.isArray(romDir) ? romDir : [romDir];
    // Concurrent callers (the UI polls) share one scan.
    this.scanning ??= this.doScan(dirs).finally(() => (this.scanning = null));
    return this.scanning;
  }

  private async doScan(romDirs: string[]): Promise<RomFile[]> {
    await this.load();
    const out: RomFile[] = [];
    let changed = false;
    // The first folder is the launcher's own ROM folder (shown relative); extra folders are shown in full.
    let romDir = romDirs[0]!;
    const relOf = (full: string) => (romDir === romDirs[0] ? path.relative(romDir, full) : full);
    const folderOf = (full: string) => { const parts = path.relative(romDir, full).split(path.sep); return parts.length > 1 ? parts[0]!.toLowerCase() : ''; };
    const visit = async (dir: string, depth: number): Promise<void> => {
      const entries = await fs.readdir(dir, { withFileTypes: true }).catch(() => []);
      for (const e of entries) {
        const full = path.join(dir, e.name);
        const st = await fs.stat(full).catch(() => null);
        if (!st) continue;
        const key = full.toLowerCase();
        const hit = this.cache[key];
        const fresh = hit && hit.size === st.size && hit.mtimeMs === st.mtimeMs && hit.v === INDEX_VERSION;
        if (e.isDirectory()) {
          const info = fresh ? hit : await identifyDir(full);
          if (info) {
            if (!fresh) ((this.cache[key] = { size: st.size, mtimeMs: st.mtimeMs, ...info, v: INDEX_VERSION }), (changed = true));
            const { v: _v, ...found } = { size: st.size, mtimeMs: st.mtimeMs, ...info } as IndexEntry;
            out.push({ path: full, rel: relOf(full), folder: folderOf(full), ...found });
          } else if (depth < 3) await visit(full, depth + 1);
        } else if (e.isFile() && ROM_EXTS.has(path.extname(e.name).toLowerCase())) {
          let info: IndexEntry;
          if (fresh) info = hit;
          else {
            // A file still being copied in is locked or incomplete: report it as unknown, but don't remember that.
            const id = await identifyFile(full, st.size).catch(() => null);
            info = { size: st.size, mtimeMs: st.mtimeMs, ...(id ?? { format: 'unknown' }) };
            if (id) ((this.cache[key] = { ...info, v: INDEX_VERSION }), (changed = true));
          }
          const { v: _v, ...found } = info;
          out.push({ path: full, rel: relOf(full), folder: folderOf(full), ...found });
        }
      }
    };
    for (const dir of romDirs) {
      romDir = dir;
      await visit(dir, 0);
    }
    if (changed) {
      await fs.mkdir(path.dirname(this.cacheFile), { recursive: true });
      await fs.writeFile(this.cacheFile, JSON.stringify(this.cache), 'utf8');
    }
    return out;
  }
}

// Sequel markers in file names: 2, 3, 64 is not one (it's part of names like "Mario Kart 64"), so stick to small numbers and roman numerals.
// ("x" too: "Xenoblade Chronicles X" is not "Xenoblade Chronicles", "Mega Man X" is not "Mega Man".)
const SEQUEL = /^(?:[2-9]|1[0-9]|ii|iii|iv|vi|vii|viii|ix|x)$/;
// ...unless the number belongs to the word before it: "Disc 2", "Rev 1", "Track 02".
const NUMBERED = /^(?:disc|disk|cd|dvd|side|rev|revision|v|version|track|part)$/;

/** Best file for a spec: exact SHA-1, then the game ID in the header, then the file name. */
export function matchRom(spec: RomSpec, files: RomFile[]): RomMatch | undefined {
  const sha1s = spec.sha1.map((s) => s.toLowerCase());
  const ids = spec.ids.map((s) => s.toUpperCase());
  const exts = spec.ext.map((e) => (e.startsWith('.') ? e : `.${e}`).toLowerCase());
  let best: { m: RomMatch; score: number } | undefined;
  for (const file of files) {
    // A spec that lists no extensions wants a dump folder (exefs + romfs, a PS4 dump, ...), not some file with the
    // same name (e.g. Link's Awakening DX for GBC must not pass for the Switch remake's folder dump).
    // A dump folder only fits a spec that takes folders: one listing no file types, or listing "dir".
    const extOk = file.format.endsWith('-dump')
      ? exts.length === 0 || exts.includes('.dir')
      : exts.length > 0 && exts.includes(path.extname(file.path).toLowerCase());
    let m: RomMatch | undefined;
    let score = 0;
    const idHit = !!file.headerId && ids.some((id) => file.headerId!.toUpperCase().startsWith(id));
    if (file.sha1 && sha1s.includes(file.sha1)) ((m = { file, how: 'sha1' }), (score = 300));
    // The right title in a form the game can't read (a Switch 2 .nup where the port takes NSP/XCI) is no match.
    else if (idHit && (exts.length === 0 || extOk)) ((m = { file, how: 'id' }), (score = 200));
    // A file that names its own title in its header can't pass for another one by name: an update NSP
    // ("...0800") is not the base game, however much of the name they share.
    else if (file.headerId && ids.length && !idHit) continue;
    else if (extOk && spec.names.length) {
      // Version numbers ("Metroid Dread 2.1.0", "v1.0.2") aren't sequel numbers: drop them before comparing words.
      const base = path.basename(file.path, file.format.endsWith('-dump') ? '' : path.extname(file.path));
      const fileWords = words(base.replace(/\bv?\d+(?:\.\d+)+\b/gi, ' '));
      const have = new Set(fileWords);
      const hit = spec.names.find((n) => {
        const want = words(n);
        // "Donkey Kong Country 2" must not satisfy "donkey kong country": reject sequel numbers the name doesn't have.
        const sequel = fileWords.some((w, i) => SEQUEL.test(w) && !want.includes(w) && !NUMBERED.test(fileWords[i - 1] ?? ''));
        return !sequel && want.every((w) => have.has(w));
      });
      if (hit) ((m = { file, how: 'name' }), (score = 100 - Math.max(0, have.size - words(hit).length)));
    }
    // A file whose SHA-1 is known but isn't one the spec lists is the wrong dump (another revision, a crack or a hack),
    // even when its header ID or name fits: see wrongDump().
    if (m && m.how !== 'sha1' && file.sha1 && sha1s.length) continue;
    // Same for a disc whose revision isn't the one the game needs.
    if (m && m.how !== 'sha1' && spec.revision !== undefined && file.revision !== undefined && file.revision !== spec.revision) continue;
    if (m && extOk) score += 1;
    if (m && (!best || score > best.score)) best = { m, score };
  }
  return best?.m;
}

/** A file that has the spec's header ID but a SHA-1 the spec doesn't list: the right game, the wrong version. */
export function wrongDump(spec: RomSpec, files: RomFile[]): RomFile | undefined {
  if (!spec.ids.length || (!spec.sha1.length && spec.revision === undefined)) return undefined;
  const sha1s = spec.sha1.map((s) => s.toLowerCase());
  const ids = spec.ids.map((s) => s.toUpperCase());
  const sameGame = (f: RomFile) => !!f.headerId && ids.some((id) => f.headerId!.toUpperCase().startsWith(id));
  const wrongHash = (f: RomFile) => sha1s.length > 0 && !!f.sha1 && !sha1s.includes(f.sha1);
  const wrongRev = (f: RomFile) => spec.revision !== undefined && f.revision !== undefined && f.revision !== spec.revision;
  return files.find((f) => sameGame(f) && (wrongHash(f) || wrongRev(f)));
}

export interface RomPlan {
  args: string[];
  env: Record<string, string>;
  /** Run this instead of the game (first-time import). `gameLevel`: the game's own `setup`, not a dump's. */
  setup?: { exe: string; args: string[]; gameLevel?: boolean };
  notes: string[];
}

/**
 * Marker in the launcher's folder for a game whose `setup` must run again: written when sync updates the files the
 * setup copies or applies (e.g. a drop-in fix), removed when the setup is started.
 */
export function setupMarker(ctx: PathContext, game: Game): string {
  return path.join(resolveGamePath(ctx, game, '.').path, `.setup-pending-${game.slug}`);
}

/** A setup that's a cmd one-liner (make a portable folder, copy a fix in): Play runs it and goes on to the game. */
export function isQuickSetup(game: Game): boolean {
  return !!game.setup && path.win32.basename(game.setup.exe).toLowerCase() === 'cmd.exe';
}

/**
 * An emulator's setup only writes its first settings (a portable folder, a config file), which an update never undoes
 * and running it again would overwrite with the defaults. So updates don't ask for it, and the markers older versions
 * left for the emulator and every game that shares it are removed.
 */
export async function dropEmulatorMarkers(ctx: PathContext, games: Game[]): Promise<number> {
  let n = 0;
  for (const emu of games.filter((g) => g.kind === 'emulator')) {
    const dir = resolveGamePath(ctx, emu, '.').path;
    for (const name of await fs.readdir(dir).catch(() => [] as string[])) {
      if (!name.startsWith('.setup-pending-')) continue;
      await fs.rm(path.join(dir, name), { force: true });
      n++;
    }
  }
  return n;
}

export function isDkbRecomp(game: Game): boolean {
  return game.slug === 'dkb' && game.repo?.toLowerCase() === 'lucas-blip-png/dkb-pc-recomp';
}

/** The game's own setup hasn't finished or must run again after an update. */
export async function gameSetupPending(ctx: PathContext, game: Game): Promise<boolean> {
  if (!game.setup) return false;
  if (!(await exists(resolveGamePath(ctx, game, game.setup.unless).path))) return true;
  const pending = setupMarker(ctx, game);
  if (!isDkbRecomp(game)) return exists(pending);

  // DKB writes the exe before its self-test. Its launcher requires verification
  // of the current compile and translator before offering Play.
  const checkpoint = resolveGamePath(ctx, game, 'game\\dkb-install.json').path;
  try {
    const { release, steps } = JSON.parse(await fs.readFile(checkpoint, 'utf8')) as {
      release?: string;
      steps?: Record<string, { finished?: string }>;
    };
    const verified = steps?.dkb_verify;
    if (!verified || typeof verified !== 'object' || Array.isArray(verified)) return true;
    const finished = verified.finished ?? '';
    if (['compile', 'dkb_translator'].some((name) => (steps?.[name]?.finished ?? '') > finished)) return true;

    // A cancelled GUI run can exit successfully. Keep an explicit update pending
    // until setup records the requested release, including when run outside the app.
    const target = (await fs.readFile(pending, 'utf8').catch(() => '')).trim();
    const version = (tag: string) => tag.replace(/^v/i, '').split('+')[0];
    return !!target && (typeof release !== 'string' || version(release) !== version(target));
  } catch {
    return true;
  }
}

/** Work out what to hand the game at launch from the dumps it needs and what's in the ROM folder. */
export async function planRoms(ctx: PathContext, game: Game, files: RomFile[]): Promise<RomPlan> {
  const plan: RomPlan = { args: [], env: {}, notes: [] };
  // A game-level one-time step (e.g. a mod patcher) comes before anything else and needs no dump.
  if (await gameSetupPending(ctx, game)) {
    const sub = (s: string) => expandForGame(ctx, game, s).value;
    plan.setup = { exe: resolveGamePath(ctx, game, game.setup!.exe).path, args: game.setup!.args.map(sub), gameLevel: true };
    plan.notes.push(`First run: ${game.title} setup starts instead of the game. Press Play again when it finishes.`);
    return plan;
  }
  for (const spec of game.roms) {
    const p = spec.provide;
    if (!p) continue;
    if (p.unless && (await exists(resolveGamePath(ctx, game, p.unless).path))) continue;
    const m = matchRom(spec, files);
    if (!m) {
      const wrong = wrongDump(spec, files);
      plan.notes.push(
        wrong
          ? `${wrong.rel} is a different version than the ${spec.label} this game needs, so it wasn't handed over.`
          : `No ${spec.label} found in the ROM folder; the game will ask for it.`,
      );
      continue;
    }
    const sub = (s: string) => expandForGame(ctx, game, s).value.split('%ROM%').join(m.file.path);
    if (p.copyTo) {
      const dest = resolveGamePath(ctx, game, p.copyTo).path;
      if ((await fs.stat(m.file.path).catch(() => null))?.isDirectory()) {
        // An extracted dump (exefs\ + romfs\, 10+ GB): its folders are linked into copyTo, never copied.
        const linked = await linkDumpInto(m.file.path, dest);
        if (linked.length) plan.notes.push(`Linked ${linked.join(', ')} of ${m.file.rel} into ${dest}`);
      } else if (!(await exists(dest))) {
        await copyRom(m.file, dest);
        plan.notes.push(`Copied ${m.file.rel} to ${dest}`);
      }
    }
    if (p.args) plan.args.push(...p.args.map(sub));
    if (p.env) for (const [k, v] of Object.entries(p.env)) plan.env[k] = sub(v);
    if (p.setup && !(p.setup.unless && (await exists(resolveGamePath(ctx, game, p.setup.unless).path)))) {
      plan.setup = { exe: resolveGamePath(ctx, game, p.setup.exe).path, args: p.setup.args.map(sub) };
      plan.notes.push(`First run: ${spec.label} setup starts instead of the game. Press Play again when it finishes.`);
    }
  }
  return plan;
}

const exists = (p: string) => fs.stat(p).then(() => true, () => false);

/**
 * Hand a folder dump to a game that reads it from a folder of its own: each folder at the dump's top (exefs, romfs)
 * becomes an NTFS junction inside `dest` (no admin rights, no copy), and small files are copied. Anything already in
 * `dest` under that name is left alone, so the player's own copy always wins. Returns the names it added.
 */
export async function linkDumpInto(src: string, dest: string): Promise<string[]> {
  await fs.mkdir(dest, { recursive: true });
  const added: string[] = [];
  for (const e of await fs.readdir(src, { withFileTypes: true })) {
    const to = path.join(dest, e.name);
    if (await fs.lstat(to).then(() => true, () => false)) continue;
    if (e.isDirectory()) await fs.symlink(path.join(src, e.name), to, 'junction');
    else if (e.isFile()) await fs.copyFile(path.join(src, e.name), to);
    else continue;
    added.push(e.name);
  }
  return added;
}

/** Copy a dump where a game expects it, normalising N64 byte order / SNES headers to match the destination name. */
export async function copyRom(src: RomFile, dest: string): Promise<void> {
  await fs.mkdir(path.dirname(dest), { recursive: true });
  const ext = path.extname(dest).toLowerCase();
  if (src.format === 'n64' && ext === '.z64') await fs.writeFile(dest, toZ64(await fs.readFile(src.path)));
  else if (src.format === 'snes' && ext === '.sfc') await fs.writeFile(dest, stripSnesHeader(await fs.readFile(src.path)));
  else await fs.copyFile(src.path, dest);
}
