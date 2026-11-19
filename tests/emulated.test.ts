import { describe, expect, it } from 'vitest';
import { autoGames, cleanTitle, titleKey } from '../src/server/emulated.js';
import type { RomFile } from '../src/server/roms.js';
import { Catalog } from '../src/shared/schema.js';

describe('titles from dump names', () => {
  it('drops regions, scene tags, disc numbers and moves ", The"', () => {
    expect(cleanTitle('Legend of Zelda, The - A Link Between Worlds (Europe) (En,Fr,De,Es,It) Decrypted.3ds')).toBe(
      'The Legend of Zelda - A Link Between Worlds',
    );
    expect(cleanTitle('Monster.Hunter.4.Ultimate.EUR.3DS-CONTRAST Decrypted.3ds')).toBe('Monster Hunter 4 Ultimate');
    expect(cleanTitle('Disney\'s A Bug\'s Life [NTSC-U] [SCUS-94288].cue')).toBe("Disney's A Bug's Life");
    expect(cleanTitle('Pokemon Blue - Copy.gb')).toBe('Pokemon Blue');
    expect(cleanTitle('Lion King, The (U).smc')).toBe('The Lion King');
    expect(cleanTitle('Mario Kart - Double Dash!! (USA) ..iso')).toBe('Mario Kart - Double Dash!!');
  });

  it('compares titles across ports: roman numerals, punctuation and port suffixes', () => {
    expect(titleKey('Final Fantasy VII')).toBe(titleKey('Final Fantasy 7'));
    expect(titleKey('Final Fantasy IX (Memoria)')).toBe(titleKey('FINAL FANTASY IX'));
    expect(titleKey('Metroid Prime')).not.toBe(titleKey('Metroid Prime 3 - Corruption'));
  });
});

describe('autoGames', () => {
  const f = (p: string, extra: Partial<RomFile> = {}): RomFile => ({
    path: `E:\\roms\\${p}`, rel: p, size: 1, mtimeMs: 1, format: 'unknown', folder: p.split('\\')[0]!.toLowerCase(), ...extra,
  });
  const lib = Catalog.parse({
    emulated: [
      { console: 'PS1', emulator: 'duckstation', folders: ['ps1'], ext: ['cue', 'chd', 'bin'], args: ['-fullscreen', '--', '%ROM%'] },
      { console: 'Switch', emulator: 'eden', folders: ['switch'], ext: ['xci', 'nsp'], args: ['-f', '-g', '%ROM%'] },
    ],
    games: [
      { slug: 'duckstation', title: 'DuckStation', console: 'PS1', exePath: 'duckstation.exe' },
      { slug: 'eden', title: 'Eden', console: 'Switch', exePath: 'eden.exe' },
      { slug: 'ff7', title: 'Final Fantasy VII (7th Heaven)', console: 'PC', artName: 'Final Fantasy VII', exePath: 'x.exe' },
      { slug: 'silenthill', title: 'Silent Hill', console: 'PS1', exePath: 'sh.exe', roms: [{ label: 'SH', names: ['silent hill'], ext: ['bin'] }] },
    ],
  });
  const files = [
    f('ps1\\Chrono Cross (Disc 2)\\Chrono Cross (Disc 2).cue'),
    f('ps1\\Chrono Cross (Disc 1)\\Chrono Cross (Disc 1).cue'),
    f('ps1\\Chrono Cross (Disc 1)\\Chrono Cross (Disc 1).bin'),
    f('ps1\\Castlevania - Symphony of the Night (Track 2).bin'),
    f('ps1\\Final Fantasy 7\\Final Fantasy 7.cue'),
    f('ps1\\Silent Hill (v1.1).bin'),
    f('ps1\\SCPH1001.BIN'),
    f('switch\\Metroid Dread Update210.nsp', { format: 'switch', headerId: '010093801237C800' }),
    f('switch\\Triangle Strategy.xci', { format: 'switch' }),
    f('gba\\Pokemon Emerald.gba'),
  ];

  it('makes one tile per unclaimed game, launched through its emulator', () => {
    const { games, skippedDuplicates } = autoGames(lib, files);
    expect(games.map((g) => [g.slug, g.title])).toEqual([
      ['ps1-chrono-cross', 'Chrono Cross'],
      ['switch-triangle-strategy', 'Triangle Strategy'],
    ]);
    const cc = games[0]!;
    expect(cc.args).toEqual(['-fullscreen', '--', 'E:\\roms\\ps1\\Chrono Cross (Disc 1)\\Chrono Cross (Disc 1).cue']); // disc 1, .cue over .bin
    expect(cc.sharesInstall).toBe('duckstation');
    expect(cc.exePath).toBe('duckstation.exe');
    // Silent Hill's dump is claimed by its port; FF7 has a port under another name; the BIOS, track files and the update are skipped.
    expect(skippedDuplicates.map((s) => s.title)).toEqual(['Final Fantasy 7']);
  });

  it('keeps the emulator tile while a port of the game still waits for its dump', () => {
    const port = (roms: unknown[]) =>
      Catalog.parse({
        emulated: lib.emulated,
        games: [
          ...lib.games.filter((g) => g.slug === 'eden'),
          { slug: 'acnh', title: 'Animal Crossing: New Horizons (ACNHRecomp)', console: 'Switch', artName: 'Animal Crossing: New Horizons', exePath: 'a.exe', roms },
        ],
      });
    const base = { label: 'base', names: ['animal crossing new horizons'], ext: ['xci'] };
    const update = { label: 'update 3.0.2', ids: ['01006F8002326800'], ext: ['nsp'] };
    const xci = f('switch\\Animal Crossing New Horizons.xci', { format: 'switch' });
    // The port needs an update that isn't there: the cart still plays through the emulator.
    expect(autoGames(port([base, update]), [xci]).games.map((g) => g.slug)).toEqual(['switch-animal-crossing-new-horizons']);
    // Everything the port lists is found: one tile for the game, the port's.
    const nsp = f('switch\\ACNH Update.nsp', { format: 'switch', headerId: '01006F8002326800' });
    const done = autoGames(port([base, update]), [xci, nsp]);
    expect(done.games).toEqual([]);
  });

  it('a port hides only the same game on the same console, or a PC version of it', () => {
    const two = Catalog.parse({
      emulated: [{ console: 'SNES', emulator: 'snes9x', folders: ['snes'], ext: ['smc'], args: ['%ROM%'] }],
      games: [
        { slug: 'snes9x', title: 'Snes9x', console: 'SNES', exePath: 's.exe' },
        { slug: 'starfox-s2', title: 'Star Fox (SpaceAnimalsRecomp)', console: 'Switch 2', artName: 'Star Fox', exePath: 'x.exe' },
      ],
    });
    expect(autoGames(two, [f('snes\\Star Fox.smc', { format: 'snes' })]).games.map((g) => g.slug)).toEqual(['snes-star-fox']);
  });

  it('turns folder dumps into tiles when the console lists the "dir" type (Switch 2 exefs + romfs)', () => {
    const s2 = Catalog.parse({
      emulated: [{ console: 'Switch 2', emulator: 'lichii-s2', folders: ['switch2'], ext: ['dir'], args: ['-f', '-g', '%ROM%\\exefs\\main'] }],
      games: [{ slug: 'lichii-s2', title: 'Lichii', console: 'Switch 2', exePath: 'lichii.exe' }],
    });
    const { games } = autoGames(s2, [f('switch2\\The Legend of Zelda Ocarina of Time', { format: 'switch-dump' })]);
    expect(games.map((g) => [g.slug, g.args.at(-1)])).toEqual([
      ['switch-2-the-legend-of-zelda-ocarina-of-time', 'E:\\roms\\switch2\\The Legend of Zelda Ocarina of Time\\exefs\\main'],
    ]);
  });
});
