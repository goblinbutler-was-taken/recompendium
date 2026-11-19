import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { expandForGame, resolveAll } from '../src/server/paths.js';
import { planRoms, setupMarker } from '../src/server/roms.js';
import { steamInstallDir, steamLibraries } from '../src/server/stores.js';
import { Game } from '../src/shared/schema.js';

describe('Steam install lookup', () => {
  it('reads every library from libraryfolders.vdf and finds an app by its manifest', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'recomp-steam-'));
    const steam = path.join(dir, 'Steam');
    const lib2 = path.join(dir, 'SteamLibrary');
    await fs.mkdir(path.join(steam, 'steamapps'), { recursive: true });
    await fs.mkdir(path.join(lib2, 'steamapps'), { recursive: true });
    await fs.writeFile(
      path.join(steam, 'steamapps', 'libraryfolders.vdf'),
      `"libraryfolders"\n{\n\t"0"\n\t{\n\t\t"path"\t\t"${steam.replace(/\\/g, '\\\\')}"\n\t}\n\t"1"\n\t{\n\t\t"path"\t\t"${lib2.replace(/\\/g, '\\\\')}"\n\t}\n}\n`,
    );
    await fs.writeFile(path.join(lib2, 'steamapps', 'appmanifest_377840.acf'), '"AppState"\n{\n\t"appid"\t\t"377840"\n\t"installdir"\t\t"FINAL FANTASY IX"\n}\n');
    const libs = await steamLibraries(steam);
    expect(libs).toEqual([path.win32.normalize(steam), path.win32.normalize(lib2)]);
    expect(await steamInstallDir(377840, libs)).toBe(path.win32.join(lib2, 'steamapps', 'common', 'FINAL FANTASY IX'));
    expect(await steamInstallDir(1, libs)).toBeUndefined();
  });
});

describe('store games', () => {
  const ff9 = Game.parse({
    slug: 'ff9', title: 'FF9', console: 'PS1', exePath: '%GameInstall%\\FF9_Launcher.exe', store: { steam: 377840 },
    setup: { exe: 'Memoria.Patcher.exe', args: ['%GameInstall%'], unless: '%GameInstall%\\Memoria.ini' },
  });

  it('expands %GameInstall% per game, while relative paths stay in the launcher folder', () => {
    const ctx = { root: 'C:\\Recomps', env: {}, installs: { ff9: 'E:\\SteamLibrary\\steamapps\\common\\FINAL FANTASY IX' } };
    const r = resolveAll(ctx, ff9);
    expect(r.exe.path).toBe('E:\\SteamLibrary\\steamapps\\common\\FINAL FANTASY IX\\FF9_Launcher.exe');
    expect(r.game.path).toBe('C:\\Recomps\\ff9');
    expect(expandForGame({ root: 'C:\\Recomps', env: {} }, ff9, '%GameInstall%').missing).toEqual(['GameInstall']); // not installed
  });

  it('runs a game-level setup until its unless path exists, with no dump needed', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'recomp-store-'));
    const install = path.join(dir, 'FF9');
    await fs.mkdir(install, { recursive: true });
    const ctx = { root: path.join(dir, 'recomps'), installs: { ff9: install } };
    const first = await planRoms(ctx, ff9, []);
    expect(first.setup).toEqual({ exe: path.join(dir, 'recomps', 'ff9', 'Memoria.Patcher.exe'), args: [install], gameLevel: true });
    await fs.writeFile(path.join(install, 'Memoria.ini'), '');
    expect((await planRoms(ctx, ff9, [])).setup).toBeUndefined();
    // An update to the launcher-side files asks for the setup again.
    await fs.mkdir(path.join(dir, 'recomps', 'ff9'), { recursive: true });
    await fs.writeFile(setupMarker(ctx, ff9), 'v2\n');
    expect((await planRoms(ctx, ff9, [])).setup?.gameLevel).toBe(true);
  });
});
