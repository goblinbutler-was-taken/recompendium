import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { LibraryError, loadResolvedLibrary } from '../src/server/library.js';
import { defaultGamesDir } from '../src/server/locations.js';
import { installsFile, readInstalls, readSettings, recordInstall, settingsFile, writeSettings } from '../src/server/userdata.js';

let dir: string;
let catalogFile: string;
let dataDir: string;
beforeEach(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'recompendium-userdata-'));
  catalogFile = path.join(dir, 'games.json');
  dataDir = path.join(dir, 'data');
  await fs.mkdir(dataDir, { recursive: true });
});

const game = (slug: string, extra: Record<string, unknown> = {}) => ({ slug, title: slug.toUpperCase(), console: 'N64', exePath: `${slug}.exe`, ...extra });
const writeCatalog = (cat: Record<string, unknown>) => fs.writeFile(catalogFile, JSON.stringify(cat, null, 2) + '\n');
const writeSettingsFile = (s: unknown) => fs.writeFile(settingsFile(dataDir), JSON.stringify(s));

describe('installs.json', () => {
  const installed = {
    installedVersion: 'v1.2.0',
    installedReleaseDate: '2026-10-01T00:00:00Z',
    installedSha256: 'a'.repeat(64),
    installedExeSha256: 'b'.repeat(64),
  };

  it('is merged into the catalog games it names', async () => {
    await writeCatalog({ games: [game('a'), game('b')] });
    await fs.writeFile(installsFile(dataDir), JSON.stringify({ a: installed, gone: { installedVersion: 'v9' } }));
    const lib = await loadResolvedLibrary(catalogFile, dataDir);
    expect(lib.games[0]).toMatchObject(installed);
    expect(lib.games[1]!.installedVersion).toBeUndefined();
  });

  it('records changes per game, clearing fields set to undefined, without losing concurrent writes', async () => {
    await recordInstall(dataDir, 'a', { installedVersion: 'v1', externalBuild: 'e'.repeat(64) });
    await recordInstall(dataDir, 'a', { installedSha256: 'd'.repeat(64), externalBuild: undefined });
    expect((await readInstalls(dataDir)).a).toEqual({ installedVersion: 'v1', installedSha256: 'd'.repeat(64) });
    await Promise.all(['b', 'c', 'd'].map((s) => recordInstall(dataDir, s, { installedVersion: `v-${s}` })));
    expect(Object.keys(await readInstalls(dataDir))).toEqual(['a', 'b', 'c', 'd']);
  });

  it('refuses a damaged installs.json instead of overwriting it', async () => {
    await fs.writeFile(installsFile(dataDir), '{ not json');
    await writeCatalog({ games: [game('a')] });
    await expect(loadResolvedLibrary(catalogFile, dataDir)).rejects.toThrow(LibraryError);
    expect(await fs.readFile(installsFile(dataDir), 'utf8')).toBe('{ not json');
  });
});

describe('the games folder (gamesDir)', () => {
  beforeEach(() => writeCatalog({ games: [game('a')] }));

  it('comes from settings.json', async () => {
    await writeSettingsFile({ gamesDir: 'D:\\Recompendium\\Games' });
    expect((await loadResolvedLibrary(catalogFile, dataDir)).root).toBe('D:\\Recompendium\\Games');
  });

  it('an override wins over settings.json', async () => {
    await writeSettingsFile({ gamesDir: 'D:\\Recompendium\\Games' });
    expect((await loadResolvedLibrary(catalogFile, dataDir, { gamesDir: 'E:\\Test' })).root).toBe('E:\\Test');
  });

  it('falls back to the suggested folder while none is chosen (no settings.json, or an older one without gamesDir)', async () => {
    expect((await loadResolvedLibrary(catalogFile, dataDir, { defaultGamesDir: 'F:\\Suggested' })).root).toBe('F:\\Suggested');
    await writeSettingsFile({ romDirs: ['D:\\ROMs'], autoUpdate: false });
    const lib = await loadResolvedLibrary(catalogFile, dataDir, { defaultGamesDir: 'F:\\Suggested' });
    expect(lib).toMatchObject({ root: 'F:\\Suggested', romDirs: ['D:\\ROMs'], autoUpdate: false });
    // With nothing at all, it's \Recompendium\Games on the drive the app runs from.
    expect((await loadResolvedLibrary(catalogFile, dataDir)).root).toBe(defaultGamesDir());
  });

  it('defaults to \\Recompendium\\Games on the drive the app runs from', () => {
    expect(defaultGamesDir('D:\\Apps\\Recompendium\\Recompendium.exe')).toBe('D:\\Recompendium\\Games');
    expect(defaultGamesDir('C:\\Users\\me\\AppData\\Local\\Programs\\recompendium\\Recompendium.exe')).toBe('C:\\Recompendium\\Games');
  });
});

describe('settings.json', () => {
  beforeEach(() => writeCatalog({ games: [game('a')] }));

  it('has sensible defaults: auto-update on, no archive repo, one downloaded build kept', async () => {
    const lib = await loadResolvedLibrary(catalogFile, dataDir);
    expect(lib).toMatchObject({ autoUpdate: true, romDirs: [], keepLocalBuilds: 1 });
    expect(lib.archiveRepo).toBeUndefined();
    expect(await readSettings(dataDir)).toBeNull(); // loading never creates it
  });

  it('is merged by writeSettings, keeping what a patch leaves out', async () => {
    await writeSettings(dataDir, { gamesDir: 'D:\\G', romDirs: ['D:\\ROMs'] });
    await writeSettings(dataDir, { autoUpdate: false });
    expect(await readSettings(dataDir)).toEqual({ gamesDir: 'D:\\G', romDirs: ['D:\\ROMs'], autoUpdate: false });
    await writeSettings(dataDir, { romDirs: undefined });
    expect(await readSettings(dataDir)).toEqual({ gamesDir: 'D:\\G', autoUpdate: false });
    await expect(writeSettings(dataDir, { keepLocalBuilds: 0 })).rejects.toThrow(/not valid/);
  });

  it('reports a bad settings.json as a library problem', async () => {
    await writeSettingsFile({ keepLocalBuilds: 0 });
    await expect(loadResolvedLibrary(catalogFile, dataDir)).rejects.toThrow(/settings\.json/);
  });
});
