import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadResolvedLibrary } from '../src/server/library.js';
import { PACK_FILE, installPack, packRootIn } from '../src/server/packs.js';

const TAR = path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'tar.exe');
const game = { slug: 'fefw-s2', title: 'Fire Emblem (pack)', console: 'Switch 2', exePath: 'fefw-launcher.exe', repo: 'o/fefw', asset: 'x', discontinued: 'repo removed' };

async function setup() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'rc-pack-'));
  const games = path.join(dir, 'Games');
  const data = path.join(dir, 'Data');
  await fs.mkdir(games, { recursive: true });
  const catalog = path.join(dir, 'catalog.json');
  await fs.writeFile(catalog, JSON.stringify({ games: [] }));
  // The pack: <slug>\ with the game's files and recompendium-pack.json, zipped.
  const src = path.join(dir, 'src', 'fefw-s2');
  await fs.mkdir(src, { recursive: true });
  await fs.writeFile(path.join(src, 'fefw-launcher.exe'), 'exe');
  await fs.writeFile(path.join(src, PACK_FILE), JSON.stringify({ slug: 'fefw-s2', game, install: { installedVersion: 'v0.1.7' } }));
  const zip = path.join(dir, 'fefw-s2 v0.1.7.zip');
  spawnSync(TAR, ['-a', '-c', '-f', zip, '-C', path.join(dir, 'src'), 'fefw-s2']);
  return { dir, games, data, catalog, zip };
}

describe.runIf(process.platform === 'win32')('game packs', () => {
  it('installs a pack zip into the games folder and registers the game and its version once', async () => {
    const t = await setup();
    expect(await packRootIn(t.zip)).toBe('fefw-s2');
    const r = await installPack(t.zip, t.games, t.data, []);
    expect(r).toEqual({ slug: 'fefw-s2', version: 'v0.1.7' });
    let lib = await loadResolvedLibrary(t.catalog, t.data, { gamesDir: t.games });
    const g = lib.games.find((x) => x.slug === 'fefw-s2');
    expect(g?.title).toBe('Fire Emblem (pack)');
    expect(g?.installedVersion).toBe('v0.1.7');
    expect(await fs.readFile(path.join(t.games, 'fefw-s2', 'fefw-launcher.exe'), 'utf8')).toBe('exe');
    // Applied once: a later update's record isn't overwritten by the old pack file on the next load.
    const installs = path.join(t.data, 'installs.json');
    await fs.writeFile(installs, JSON.stringify({ 'fefw-s2': { installedVersion: 'v0.2.0' } }));
    lib = await loadResolvedLibrary(t.catalog, t.data, { gamesDir: t.games });
    expect(lib.games.find((x) => x.slug === 'fefw-s2')?.installedVersion).toBe('v0.2.0');
    await fs.rm(t.dir, { recursive: true, force: true });
  });

  it('refuses a zip that is not a pack, without extracting it', async () => {
    const t = await setup();
    const other = path.join(t.dir, 'other.zip');
    spawnSync(TAR, ['-a', '-c', '-f', other, '-C', path.join(t.dir, 'src', 'fefw-s2'), 'fefw-launcher.exe']);
    await expect(installPack(other, t.games, t.data, [])).rejects.toThrow(/isn't a Recompendium game pack/);
    expect(await fs.readdir(t.games)).toEqual([]);
    await fs.rm(t.dir, { recursive: true, force: true });
  });
});
