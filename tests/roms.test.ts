import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { Game } from '../src/shared/schema.js';
import { RomLibrary, dropEmulatorMarkers, gameSetupPending, identifyFile, isQuickSetup, linkDumpInto, matchRom, planRoms, setupMarker, sfoTitleId, stripSnesHeader, toZ64, wrongDump, type RomFile } from '../src/server/roms.js';

let dir: string;
beforeEach(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'recomp-roms-'));
});

const sha1 = (b: Buffer) => createHash('sha1').update(b).digest('hex');

/** A fake big-endian N64 ROM with a game code at 0x3B. */
function n64(code: string, size = 0x1000): Buffer {
  const b = Buffer.alloc(size, 0x11);
  b.writeUInt32BE(0x80371240, 0);
  b.write(code, 0x3b, 'latin1');
  for (let i = 0x40; i < size; i++) b[i] = i & 0xff;
  return b;
}

function iso9660WithSystemCnf(serialLine: string): Buffer {
  const S = 2048;
  const img = Buffer.alloc(S * 24);
  const pvd = 16 * S;
  img[pvd] = 1;
  img.write('CD001', pvd + 1, 'latin1');
  // Root directory record at PVD+156 -> extent at LBA 20, one sector.
  img.writeUInt32LE(20, pvd + 156 + 2);
  img.writeUInt32LE(S, pvd + 156 + 10);
  // One record in the root dir: SYSTEM.CNF;1 at LBA 22.
  const rec = 20 * S;
  const name = 'SYSTEM.CNF;1';
  img[rec] = 33 + name.length + 1;
  img.writeUInt32LE(22, rec + 2);
  img.writeUInt32LE(serialLine.length, rec + 10);
  img[rec + 32] = name.length;
  img.write(name, rec + 33, 'latin1');
  img.write(serialLine, 22 * S, 'latin1');
  return img;
}

describe('ROM identification', () => {
  it('normalises N64 byte orders and reads the game code', async () => {
    const z64 = n64('NZSE');
    const v64 = Buffer.from(z64).swap16();
    const n64le = Buffer.from(z64).swap32();
    expect(toZ64(v64)).toEqual(z64);
    expect(toZ64(n64le)).toEqual(z64);
    await fs.writeFile(path.join(dir, 'mm.v64'), v64);
    const info = await identifyFile(path.join(dir, 'mm.v64'), v64.length);
    expect(info).toEqual({ format: 'n64', sha1: sha1(z64), headerId: 'NZSE' });
  });

  it('strips SNES copier headers before hashing', async () => {
    const rom = Buffer.alloc(4096, 7);
    const withHeader = Buffer.concat([Buffer.alloc(512), rom]);
    expect(stripSnesHeader(withHeader)).toEqual(rom);
    await fs.writeFile(path.join(dir, 'z.smc'), withHeader);
    expect((await identifyFile(path.join(dir, 'z.smc'), withHeader.length)).sha1).toBe(sha1(rom));
  });

  it('reads GBA and GameCube IDs and a PS2 serial', async () => {
    const gba = Buffer.alloc(0x200);
    gba.write('AGSE', 0xac, 'latin1');
    await fs.writeFile(path.join(dir, 'gs.gba'), gba);
    expect((await identifyFile(path.join(dir, 'gs.gba'), gba.length)).headerId).toBe('AGSE');

    const gc = Buffer.alloc(0x400);
    gc.write('GZLE01', 0, 'latin1');
    gc.writeUInt32BE(0xc2339f3d, 0x1c);
    await fs.writeFile(path.join(dir, 'ww.iso'), gc);
    expect(await identifyFile(path.join(dir, 'ww.iso'), gc.length)).toEqual({ format: 'gc', headerId: 'GZLE01', revision: 0 });

    const ps2 = iso9660WithSystemCnf('BOOT2 = cdrom0:\\SCUS_971.98;1\r\nVER = 1.00\r\n');
    await fs.writeFile(path.join(dir, 'sly.iso'), ps2);
    expect(await identifyFile(path.join(dir, 'sly.iso'), ps2.length)).toEqual({ format: 'ps2', headerId: 'SCUS-97198' });
  });

  it('reads a PS1 serial from a raw 2352-byte .bin, directly or through its .cue', async () => {
    const iso = iso9660WithSystemCnf('BOOT = cdrom:\\SLUS_005.61;1\r\nTCB = 4\r\n');
    // Wrap every 2048-byte sector as a raw Mode 2 Form 1 sector: sync, header, subheader, data, EDC/ECC.
    const sectors: Buffer[] = [];
    for (let i = 0; i < iso.length / 2048; i++) {
      const s = Buffer.alloc(2352);
      Buffer.from('00ffffffffffffffffffff00', 'hex').copy(s, 0);
      s[15] = 2;
      iso.copy(s, 24, i * 2048, (i + 1) * 2048);
      sectors.push(s);
    }
    const bin = Buffer.concat(sectors);
    await fs.writeFile(path.join(dir, 'Mega Man X4 (USA).bin'), bin);
    expect(await identifyFile(path.join(dir, 'Mega Man X4 (USA).bin'), bin.length)).toEqual({ format: 'ps1', headerId: 'SLUS-00561' });
    await fs.writeFile(path.join(dir, 'x4.cue'), 'FILE "Mega Man X4 (USA).bin" BINARY\r\n  TRACK 01 MODE2/2352\r\n    INDEX 01 00:00:00\r\n');
    expect((await identifyFile(path.join(dir, 'x4.cue'), 100)).headerId).toBe('SLUS-00561');
    // A .bin that isn't a disc (a BIOS, say) stays unknown.
    await fs.writeFile(path.join(dir, 'gba_bios.bin'), Buffer.alloc(16384, 1));
    expect(await identifyFile(path.join(dir, 'gba_bios.bin'), 16384)).toEqual({ format: 'unknown' });
  });

  it('reads the DS game code and hashes the cart', async () => {
    const nds = Buffer.alloc(0x1000, 3);
    nds.write('POKEMON SS', 0, 'latin1');
    nds.write('IPGE', 0x0c, 'latin1');
    await fs.writeFile(path.join(dir, 'ss.nds'), nds);
    expect(await identifyFile(path.join(dir, 'ss.nds'), nds.length)).toEqual({ format: 'ds', headerId: 'IPGE', sha1: sha1(nds) });
  });

  it('takes a Switch update\'s version from its file name, so an older update is the wrong version', async () => {
    const nsp = async (name: string) => {
      await fs.writeFile(path.join(dir, name), Buffer.alloc(64));
      return identifyFile(path.join(dir, name), 64);
    };
    expect((await nsp('Xenoblade Chronicles 3 Updatev65536.nsp')).revision).toBe(65536);
    expect((await nsp('Zelda BotW Update 01007EF00011E800 v786432.nsp')).revision).toBe(786432);
    expect((await nsp('Game [0100AAAA0000B800][v131072].nsp')).revision).toBe(131072);
    expect((await nsp('Metroid Dread Update210.nsp')).revision).toBeUndefined();
    expect((await nsp('Some Game v1.0.2 rev12345.nsp')).revision).toBeUndefined();

    const spec = { label: 'XC3 update 2.2.1', sha1: [], ids: ['010074F013262800'], names: [], ext: ['nsp'], revision: 720896 };
    const file = (rel: string, revision?: number): RomFile => ({ path: path.join(dir, rel), rel, size: 1, mtimeMs: 0, format: 'switch', headerId: '010074F013262800', revision });
    expect(matchRom(spec as never, [file('old.nsp', 65536)])).toBeUndefined();
    expect(wrongDump(spec as never, [file('old.nsp', 65536)])?.rel).toBe('old.nsp');
    expect(matchRom(spec as never, [file('new.nsp', 720896)])?.how).toBe('id');
    expect(matchRom(spec as never, [file('unnamed.nsp')])?.how).toBe('id'); // no version in the name: taken on its title ID
  });

  it('an update NSP is not the base game, and a format the port cannot read is no match', () => {
    const base = { label: 'MP4 base', sha1: [], ids: ['010019A01E2F2000'], names: ['metroid prime 4'], ext: ['xci', 'nsp'] };
    const sw = (rel: string, headerId?: string): RomFile => ({ path: path.join(dir, rel), rel, size: 1, mtimeMs: 0, format: 'switch', headerId });
    const update = sw('Metroid Prime 4 Beyond [010019A01E2F2800][v131072].nsp', '010019A01E2F2800');
    const xci = sw('Metroid Prime 4 Beyond [010019A01E2F2000].xci');   // (XCIs are encrypted: no header ID, matched by name)
    expect(matchRom(base as never, [update])).toBeUndefined();
    expect(matchRom(base as never, [update, xci])?.file.rel).toBe(xci.rel);
    // the right title as a Switch 2 .nup, for a port that reads XCI/NSP only
    const za = { label: 'Z-A', sha1: [], ids: ['0100F43008C44000'], names: ['legends z-a'], ext: ['xci', 'nsp', 'dir'] };
    const nup: RomFile = { path: path.join(dir, 'za.nup'), rel: 'za.nup', size: 1, mtimeMs: 0, format: 'switch2', headerId: '0100F43008C44000' };
    expect(matchRom(za as never, [nup])).toBeUndefined();
    expect(matchRom({ ...za, ext: ['nup'] } as never, [nup])?.how).toBe('id');
  });

  it('does not take "Xenoblade Chronicles X" for "Xenoblade Chronicles"', () => {
    const spec = { label: 'XC DE', sha1: [], ids: [], names: ['xenoblade chronicles definitive edition'], ext: ['xci'] };
    const file = (rel: string): RomFile => ({ path: path.join(dir, rel), rel, size: 1, mtimeMs: 0, format: 'switch' });
    expect(matchRom(spec as never, [file('Xenoblade Chronicles X Definitive Edition.xci')])).toBeUndefined();
    expect(matchRom(spec as never, [file('Xenoblade Chronicles Definitive Edition.xci')])?.how).toBe('name');
    const x = { ...spec, names: ['xenoblade chronicles x'] };
    expect(matchRom(x as never, [file('Xenoblade Chronicles X Definitive Edition.xci')])?.how).toBe('name');
  });

  it('reads a Switch 2 .nup: base title ID and the update version, so a dump without the update is the wrong version', async () => {
    const nup = (titles: [bigint, number][]) => {
      const b = Buffer.alloc(0xb0 + 0x40 * titles.length);
      b.write('NUP\x01', 0, 'latin1');
      b.write('TOC\x01', 0x80, 'latin1');
      b.writeUInt32LE(titles.length, 0x84);
      titles.forEach(([id, v], i) => (b.writeBigUInt64LE(id, 0xb0 + 0x40 * i), b.writeUInt32LE(v, 0xb0 + 0x40 * i + 20)));
      return b;
    };
    const full = nup([[0x0400486024dec000n, 65536], [0x0400486024dec800n, 131072]]);
    await fs.writeFile(path.join(dir, 'oot.nup'), full);
    const info = await identifyFile(path.join(dir, 'oot.nup'), full.length);
    expect(info).toEqual({ format: 'switch2', headerId: '0400486024DEC000', revision: 131072 });

    const spec = { label: 'OoT', sha1: [], ids: ['0400486024DEC000'], names: [], ext: ['dir', 'nup'], revision: 131072 };
    const file = (rel: string, revision: number): RomFile => ({ path: path.join(dir, rel), rel, size: 1, mtimeMs: 0, format: 'switch2', headerId: '0400486024DEC000', revision });
    expect(matchRom(spec as never, [file('oot.nup', 131072)])?.how).toBe('id');
    expect(matchRom(spec as never, [file('old.nup', 65536)])).toBeUndefined();
    expect(wrongDump(spec as never, [file('old.nup', 65536)])?.rel).toBe('old.nup');
  });

  it('recognises a Switch 2 base + updates folder dump (each with exefs + romfs)', async () => {
    const roms = path.join(dir, 'roms-s2');
    const dump = path.join(roms, 'Pokemon Pokopia');
    for (const d of ['base/exefs', 'base/romfs', 'updates/655360/exefs', 'updates/655360/romfs']) await fs.mkdir(path.join(dump, d), { recursive: true });
    await fs.mkdir(path.join(roms, 'Not A Dump', 'base'), { recursive: true }); // base\ without updates\ is just a folder
    const found = await new RomLibrary(path.join(dir, 'idx-s2.json')).scan(roms);
    expect(found.map((f) => [f.rel, f.format])).toEqual([['Pokemon Pokopia', 'switch-dump']]);
    const spec = { label: 'Pokopia', sha1: [], ids: ['0400A3A01EE4C000'], names: ['pokopia'], ext: ['nup', 'dir'] };
    expect(matchRom(spec, found)?.how).toBe('name');
  });

  it('recognises Wii U and PS3 folder dumps', async () => {
    const roms = path.join(dir, 'roms');
    const wiiu = path.join(roms, 'NSMBU');
    for (const d of ['code', 'content', 'meta']) await fs.mkdir(path.join(wiiu, d), { recursive: true });
    await fs.writeFile(path.join(wiiu, 'meta', 'meta.xml'), '<menu><product_code type="string" length="32">WUP-P-ARPE</product_code></menu>');
    const ps3 = path.join(roms, 'BLUS30001', 'PS3_GAME');
    await fs.mkdir(ps3, { recursive: true });
    const key = Buffer.from('TITLE_ID\0', 'latin1');
    const val = Buffer.from('BLUS30001\0', 'latin1');
    const head = Buffer.alloc(36);
    head.writeUInt32BE(0x00505346, 0);
    head.writeUInt32LE(36, 8);
    head.writeUInt32LE(48, 12);
    head.writeUInt32LE(1, 16);
    head.writeUInt32LE(val.length, 24);
    await fs.writeFile(path.join(ps3, 'PARAM.SFO'), Buffer.concat([head, key, Buffer.alloc(3), val]));
    const found = await new RomLibrary(path.join(dir, 'idx.json')).scan(roms);
    expect(found.map((f) => [f.rel, f.format, f.headerId]).sort()).toEqual([
      ['BLUS30001', 'ps3-dump', 'BLUS30001'],
      ['NSMBU', 'wiiu-dump', 'WUP-P-ARPE'],
    ]);
  });

  it('reads a PS4 TITLE_ID from param.sfo', () => {
    const key = Buffer.from('TITLE_ID\0', 'latin1');
    const val = Buffer.from('CUSA03627\0', 'latin1');
    const head = Buffer.alloc(20 + 16);
    head.writeUInt32BE(0x00505346, 0);
    head.writeUInt32LE(36, 8); // key table
    head.writeUInt32LE(36 + 12, 12); // data table
    head.writeUInt32LE(1, 16);
    head.writeUInt16LE(0, 20);
    head.writeUInt32LE(val.length, 24);
    head.writeUInt32LE(0, 32);
    const sfo = Buffer.concat([head, key, Buffer.alloc(3), val]);
    expect(sfoTitleId(sfo)).toBe('CUSA03627');
  });
});

describe('matchRom', () => {
  const file = (rel: string, extra: Partial<RomFile>): RomFile => ({ path: `C:\\r\\${rel}`, rel, size: 1, mtimeMs: 1, format: 'n64', ...extra });
  const spec = { label: 'MM', sha1: ['aa'], ids: ['NZSE'], names: ["majora's mask"], ext: ['z64', 'n64', 'v64'] };

  it('prefers SHA-1, then header ID, then name', () => {
    const byName = file("Legend of Zelda - Majora's Mask (beta).z64", {});
    const byId = file('mystery.z64', { headerId: 'NZSE' }); // too big to hash, like a disc
    const exact = file('dump.z64', { sha1: 'aa', headerId: 'NZSE' });
    expect(matchRom(spec, [byName])?.how).toBe('name');
    expect(matchRom(spec, [byName, byId])?.how).toBe('id');
    expect(matchRom(spec, [byName, byId, exact])?.file).toBe(exact);
  });

  it("doesn't hand a sequel's ROM to the original", () => {
    const dkc = { label: 'DKC', sha1: [], ids: [], names: ['donkey kong country'], ext: ['sfc'] };
    const files = [file("Donkey Kong Country 2 - Diddy's Kong Quest (USA).sfc", {}), file('Donkey Kong Country 3 (USA).sfc', {})];
    expect(matchRom(dkc, files)).toBeUndefined();
    expect(matchRom(dkc, [...files, file('Donkey Kong Country (USA) (Rev 2).sfc', {})])?.file.rel).toBe('Donkey Kong Country (USA) (Rev 2).sfc');
    const dkc2 = { ...dkc, names: ['donkey kong country 2'] };
    expect(matchRom(dkc2, files)?.file.rel).toMatch(/Country 2/);
    expect(matchRom({ ...dkc, names: ['mario kart 64'], ext: ['z64'] }, [file('Mario Kart 64 (USA).z64', {})])).toBeDefined();
    // A spec with no extensions wants a dump folder, not a same-named file from another system.
    const las = { label: 'LA', sha1: [], ids: [], names: ["link's awakening"], ext: [] };
    expect(matchRom(las, [file("The Legend of Zelda Link's Awakening DX.gbc", { format: 'gbc' })])).toBeUndefined();
    expect(matchRom(las, [file("Link's Awakening", { format: 'switch-dump' })])?.how).toBe('name');
    // A disc of the wrong revision is the wrong version, not a match.
    const melee = { label: 'Melee 1.02', sha1: [], ids: ['GALE01'], names: [], ext: ['iso', 'ciso'], revision: 2 };
    const rev0 = file('Super Smash Bros. Melee.iso', { format: 'gc', headerId: 'GALE01', revision: 0 });
    const rev2 = file('Melee v1.02.ciso', { format: 'gc', headerId: 'GALE01', revision: 2 });
    expect(matchRom(melee, [rev0, rev2])?.file).toBe(rev2);
    expect(matchRom(melee, [rev0])).toBeUndefined();
    expect(wrongDump(melee, [rev0])).toBe(rev0);
    // A spec that lists file types doesn't take a dump folder, unless it lists "dir" too.
    const soh = { label: 'OoT', sha1: [], ids: [], names: ['ocarina'], ext: ['z64', 'n64'] };
    const oots2 = file('Ocarina of Time', { format: 'switch-dump' });
    expect(matchRom(soh, [oots2])).toBeUndefined();
    expect(matchRom({ ...soh, ext: ['nsp', 'dir'] }, [oots2])?.how).toBe('name');
    // Version numbers aren't sequel numbers either.
    const dread = { label: 'Dread', sha1: [], ids: [], names: ['metroid dread'], ext: [] };
    expect(matchRom(dread, [file('Metroid Dread 2.1.0', { format: 'switch-dump' })])?.how).toBe('name');
    // Disc numbers aren't sequel numbers.
    expect(matchRom({ ...dkc, names: ['lost odyssey'], ext: ['iso'] }, [file('Lost Odyssey (USA) (Disc 3).iso', {})])).toBeDefined();
  });

  it('rejects a name match whose SHA-1 is known to be a different dump', () => {
    expect(matchRom(spec, [file("majoras mask.z64", { sha1: 'cc' })])).toBeUndefined();
    expect(matchRom({ ...spec, ext: ['iso'] }, [file("majoras mask.z64", {})])).toBeUndefined();
  });

  it('reports a dump with the right header ID but an unlisted SHA-1 as the wrong version, not a match', () => {
    const crack = file('DinosaurPlanet.z64', { headerId: 'NZSE', sha1: 'bb' });
    expect(matchRom(spec, [crack])).toBeUndefined();
    expect(wrongDump(spec, [crack])).toBe(crack);
    expect(wrongDump({ ...spec, sha1: [] }, [crack])).toBeUndefined(); // nothing to compare against: it's a plain ID match
    expect(matchRom({ ...spec, sha1: [] }, [crack])?.how).toBe('id');
  });
});

describe('planRoms + RomLibrary', () => {
  it("never asks for an emulator's settings step again after an update, for it or the games that share it", async () => {
    const ctx = { root: dir };
    const setup = { exe: '%SystemRoot%\\System32\\cmd.exe', args: ['/d', '/c', 'type nul > %GameDir%\\settings.json'], unless: 'settings.json' };
    const emu = Game.parse({ slug: 'emu', title: 'Emu', console: 'NES', kind: 'emulator', exePath: 'emu.exe', setup });
    const tile = Game.parse({ slug: 'nes-game', title: 'Game', console: 'NES', exePath: 'emu.exe', sharesInstall: 'emu', setup });
    const port = Game.parse({ slug: 'port', title: 'Port', console: 'N64', exePath: 'port.exe', setup: { exe: 'Setup.exe', args: [], unless: 'port.exe' } });
    for (const [d, f] of [['emu', 'settings.json'], ['port', 'port.exe']] as const) {
      await fs.mkdir(path.join(dir, d), { recursive: true });
      await fs.writeFile(path.join(dir, d, f), 'mine');
    }
    const all = [emu, tile, port];
    for (const g of all) await fs.writeFile(setupMarker(ctx, g), 'v2\n');
    expect(await Promise.all(all.map((g) => gameSetupPending(ctx, g)))).toEqual([true, true, true]);
    expect(await dropEmulatorMarkers(ctx, all)).toBe(2);
    expect(await Promise.all(all.map((g) => gameSetupPending(ctx, g)))).toEqual([false, false, true]);
    expect(await fs.readFile(path.join(dir, 'emu', 'settings.json'), 'utf8')).toBe('mine');
    expect(all.map(isQuickSetup)).toEqual([true, true, false]);
  });

  it('resumes Bananza setup until the current build is verified', async () => {
    const { games } = JSON.parse(await fs.readFile(new URL('../catalog/games.json', import.meta.url), 'utf8'));
    const game = Game.parse(games.find((item: { slug: string }) => item.slug === 'dkb'));
    const ctx = { root: dir };
    const out = path.join(dir, 'dkb', 'game');
    const checkpoint = path.join(out, 'dkb-install.json');
    await fs.mkdir(out, { recursive: true });
    await fs.writeFile(path.join(out, 'dkb.exe'), 'built before verification');
    expect(await gameSetupPending(ctx, game)).toBe(true);
    const plan = await planRoms(ctx, game, []);
    expect(plan.setup?.args).toEqual(['--dest', out]);

    const state = {
      release: '0.5.7+old',
      steps: { compile: { finished: '2026-12-06T10:30:00Z' }, dkb_verify: { finished: '2026-12-06T10:29:00Z' } },
    };
    await fs.writeFile(checkpoint, JSON.stringify(state));
    expect(await gameSetupPending(ctx, game)).toBe(true);
    state.steps.dkb_verify.finished = '2026-12-06T10:31:00Z';
    await fs.writeFile(checkpoint, JSON.stringify(state));
    expect(await gameSetupPending(ctx, game)).toBe(false);

    await fs.writeFile(setupMarker(ctx, game), 'v0.6.0\n');
    expect(await gameSetupPending(ctx, game)).toBe(true);
    state.release = '0.6.0+3dacca73';
    await fs.writeFile(checkpoint, JSON.stringify(state));
    expect(await gameSetupPending(ctx, game)).toBe(false);
    expect((await planRoms(ctx, game, [])).setup).toBeUndefined();
  });

  it('copies, passes args and env, honours "unless", and runs setup first', async () => {
    const root = path.join(dir, 'recomps');
    const romDir = path.join(root, '_roms');
    await fs.mkdir(romDir, { recursive: true });
    const z64 = n64('NALE');
    await fs.writeFile(path.join(romDir, 'Super Smash Bros (U).v64'), Buffer.from(z64).swap16());
    const gc = Buffer.alloc(0x400);
    gc.write('GZ2E01', 0, 'latin1');
    gc.writeUInt32BE(0xc2339f3d, 0x1c);
    await fs.writeFile(path.join(romDir, 'tp.iso'), gc);

    // Folder dumps are found by structure and matched by name; files inside them aren't listed separately.
    await fs.mkdir(path.join(romDir, 'Sonic Unleashed (USA)'), { recursive: true });
    await fs.writeFile(path.join(romDir, 'Sonic Unleashed (USA)', 'default.xex'), 'XEX2');
    await fs.writeFile(path.join(romDir, 'Sonic CD Data.rsdk'), 'RSDK');

    const lib = new RomLibrary(path.join(dir, 'idx.json'));
    const files = await lib.scan(romDir);
    expect(files.filter((f) => f.headerId).map((f) => f.headerId).sort()).toEqual(['GZ2E01', 'NALE']);
    expect(files.find((f) => f.format === 'x360-dump')?.rel).toBe('Sonic Unleashed (USA)');
    expect(matchRom({ label: 'CD', sha1: [], ids: [], names: ['sonic cd'], ext: ['rsdk'] }, files)?.file.rel).toBe('Sonic CD Data.rsdk');
    expect(matchRom({ label: 'SU', sha1: [], ids: [], names: ['sonic unleashed'], ext: ['iso', 'dir'] }, files)?.file.format).toBe('x360-dump');
    expect(await lib.scan(romDir)).toEqual(files); // cached

    const ctx = { root };
    const ssb = Game.parse({
      slug: 'battleship', title: 'SSB', console: 'N64', exePath: 'BattleShip.exe',
      roms: [{ label: 'Smash', ids: ['NALE'], provide: { copyTo: 'baserom.us.z64', unless: 'BattleShip.o2r' } }],
    });
    const plan = await planRoms(ctx, ssb, files);
    expect(await fs.readFile(path.join(root, 'battleship', 'baserom.us.z64'))).toEqual(z64); // byte order fixed on copy
    expect(plan.notes[0]).toMatch(/Copied/);
    await fs.writeFile(path.join(root, 'battleship', 'BattleShip.o2r'), '');
    expect((await planRoms(ctx, ssb, files)).notes).toEqual([]); // already imported

    // A folder dump is linked into the game's folder, never copied; the player's own folders win.
    const mh = path.join(romDir, 'switch', 'Monster Hunter Generations Ultimate');
    await fs.mkdir(path.join(mh, 'exefs'), { recursive: true });
    await fs.mkdir(path.join(mh, 'romfs', 'nativeNX'), { recursive: true });
    await fs.writeFile(path.join(mh, 'exefs', 'main'), 'NSO0');
    const mhgu = Game.parse({
      slug: 'mhgu', title: 'MHGU', console: 'Switch', exePath: 'mhgurecomp.exe',
      roms: [{ label: 'MHGU', names: ['monster hunter generations ultimate'], ext: ['dir'], provide: { copyTo: 'data' } }],
    });
    const dumps = await new RomLibrary(path.join(dir, 'idx2.json')).scan(romDir);
    await fs.mkdir(path.join(root, 'mhgu', 'data'), { recursive: true });
    await fs.writeFile(path.join(root, 'mhgu', 'data', 'putexefsromfsfoldershere.txt'), '');
    expect((await planRoms(ctx, mhgu, dumps)).notes[0]).toMatch(/^Linked exefs, romfs of /);
    expect((await fs.lstat(path.join(root, 'mhgu', 'data', 'romfs'))).isSymbolicLink()).toBe(true);
    expect(await fs.readFile(path.join(root, 'mhgu', 'data', 'exefs', 'main'), 'utf8')).toBe('NSO0');
    expect((await planRoms(ctx, mhgu, dumps)).notes).toEqual([]); // already there
    expect(await linkDumpInto(mh, path.join(root, 'mhgu', 'data'))).toEqual([]);

    const tp = Game.parse({
      slug: 'dusklight', title: 'TP', console: 'GCN', exePath: 'dusklight.exe',
      roms: [{ label: 'TP', ids: ['GZ2'], provide: { args: ['--dvd', '%ROM%'], env: { DISC: '%ROM%' } } }],
    });
    const tpPlan = await planRoms(ctx, tp, files);
    expect(tpPlan.args).toEqual(['--dvd', path.join(romDir, 'tp.iso')]);
    expect(tpPlan.env).toEqual({ DISC: path.join(romDir, 'tp.iso') });

    const jak = Game.parse({
      slug: 'jak1', title: 'Jak', console: 'PS2', exePath: 'gk.exe',
      roms: [{ label: 'Jak ISO', ids: ['SCUS-97124'], provide: { setup: { exe: 'extractor.exe', args: ['%ROM%', '--extract'] }, unless: 'data\\iso_data\\jak1' } }],
    });
    const missing = await planRoms(ctx, jak, files);
    expect(missing.setup).toBeUndefined();
    expect(missing.notes[0]).toMatch(/No Jak ISO found/);

    // setup.unless stops only the setup: the dump is still passed to the game it built.
    const built = Game.parse({
      slug: 'tp2', title: 'TP build', console: 'GCN', exePath: 'build\\tp.exe',
      roms: [{ label: 'TP', ids: ['GZ2'], provide: { args: ['%ROM%'], setup: { exe: 'setup.exe', unless: 'build\\tp.exe' } } }],
    });
    expect((await planRoms(ctx, built, files)).setup?.exe).toBe(path.join(root, 'tp2', 'setup.exe'));
    await fs.mkdir(path.join(root, 'tp2', 'build'), { recursive: true });
    await fs.writeFile(path.join(root, 'tp2', 'build', 'tp.exe'), '');
    const after = await planRoms(ctx, built, files);
    expect(after.setup).toBeUndefined();
    expect(after.args).toEqual([path.join(romDir, 'tp.iso')]);
  });
});
