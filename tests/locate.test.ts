import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { linkedBuild, locatable, locateBuild, unlinkBuild } from '../src/server/locate.js';
import { gameSetupPending, setupMarker } from '../src/server/roms.js';
import { planUninstall, runUninstall } from '../src/server/uninstall.js';
import { Game } from '../src/shared/schema.js';

let dir: string;
beforeEach(async () => (dir = await fs.mkdtemp(path.join(os.tmpdir(), 'recomp-locate-'))));
afterEach(() => fs.rm(dir, { recursive: true, force: true }));

const there = (p: string) => fs.stat(p).then(() => true, () => false);
async function put(file: string, text = 'x') {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, text);
}
const game = (unless: string, extra: object = {}) =>
  Game.parse({ slug: 'totk', title: 'TotK', console: 'Switch', exePath: unless, savesDir: 'game\\profile', setup: { exe: 'Setup.exe', args: [], unless }, ...extra });

describe('finding a game built in another folder', () => {
  const setup = async (unless = 'game\\totk.exe', built = 'totk.exe') => {
    const ctx = { root: path.join(dir, 'Recomps') };
    const mine = path.join(dir, 'Games', 'TotK');
    await put(path.join(ctx.root, 'totk', 'Setup.exe'));
    await put(path.join(mine, built));
    await put(path.join(mine, 'profile', 'save.sav'), 'my save');
    return { ctx, mine, g: game(unless) };
  };

  it('links the picked folder where the catalog expects the build, and nothing moves', async () => {
    const { ctx, mine, g } = await setup();
    expect(await locatable(ctx, g)).toBe('totk.exe');
    expect(await gameSetupPending(ctx, g)).toBe(true);
    const link = path.join(ctx.root, 'totk', 'game');
    expect(await locateBuild(ctx, g, mine)).toEqual({ link, target: mine });
    expect(await gameSetupPending(ctx, g)).toBe(false);
    expect(await locatable(ctx, g)).toBeUndefined();
    expect(await linkedBuild(ctx, g)).toEqual({ link, target: mine });
    expect(await fs.readFile(path.join(link, 'profile', 'save.sav'), 'utf8')).toBe('my save');
    await expect(locateBuild(ctx, g, mine)).rejects.toThrow(/already there/);
  });

  it('accepts the folder above the game', async () => {
    const { ctx, mine, g } = await setup();
    expect((await locateBuild(ctx, g, path.dirname(mine))).target).toBe(mine);
  });

  it('links the whole game when its exe is in a subfolder, even if that subfolder was picked', async () => {
    const { ctx, mine, g } = await setup('game\\bin\\totk.exe', 'bin\\totk.exe');
    expect(await locateBuild(ctx, g, path.join(mine, 'bin'))).toEqual({ link: path.join(ctx.root, 'totk', 'game'), target: mine });
  });

  it('refuses a folder without the game, and one that would hide files already in place', async () => {
    const { ctx, mine, g } = await setup();
    await expect(locateBuild(ctx, g, path.join(mine, 'profile'))).rejects.toThrow(/no totk\.exe/);
    await expect(locateBuild(ctx, g, path.join(dir, 'nowhere'))).rejects.toThrow(/isn't a folder/);
    await expect(locateBuild(ctx, g, '\\\\server\\share')).rejects.toThrow(/network/);
    const keep = path.join(ctx.root, 'totk', 'game', 'half-extracted.bin');
    await put(keep);
    await expect(locateBuild(ctx, g, mine)).rejects.toThrow(/already has files/);
    expect(await there(keep)).toBe(true);
  });

  it('replaces an empty folder or a link to a folder that is gone', async () => {
    const { ctx, mine, g } = await setup();
    const link = path.join(ctx.root, 'totk', 'game');
    await fs.mkdir(link);
    await locateBuild(ctx, g, mine);
    const moved = path.join(dir, 'Elsewhere');
    await fs.rename(mine, moved);
    expect(await locatable(ctx, g)).toBe('totk.exe');
    expect((await locateBuild(ctx, g, moved)).target).toBe(moved);
  });

  it('offers nothing for a game built in its own folder, a store game, an emulator or a quick step', async () => {
    const ctx = { root: dir };
    expect(await locatable(ctx, game('totk.exe'))).toBeUndefined();
    expect(await locatable(ctx, game('game\\totk.exe', { store: { steam: 1 } }))).toBeUndefined();
    expect(await locatable(ctx, game('game\\totk.exe', { kind: 'emulator' }))).toBeUndefined();
    expect(await locatable(ctx, game('x', { setup: { exe: '%SystemRoot%\\System32\\cmd.exe', args: [], unless: 'user\\x' } }))).toBeUndefined();
  });

  it('keeps asking for a rebuild only when the build is older than the update', async () => {
    const { ctx, mine, g } = await setup();
    await put(setupMarker(ctx, g), 'v2\n');
    await fs.utimes(path.join(mine, 'totk.exe'), new Date(2020, 0), new Date(2020, 0));
    await locateBuild(ctx, g, mine);
    expect(await gameSetupPending(ctx, g)).toBe(true);
    await unlinkBuild(ctx, g);
    await fs.utimes(path.join(mine, 'totk.exe'), new Date(Date.now() + 60_000), new Date(Date.now() + 60_000));
    await locateBuild(ctx, g, mine);
    expect(await gameSetupPending(ctx, g)).toBe(false);
  });

  it('unlinking and uninstalling leave your folder alone; uninstalling still backs up the saves', async () => {
    const { ctx, mine, g } = await setup();
    const save = path.join(mine, 'profile', 'save.sav');
    await locateBuild(ctx, g, mine);
    await unlinkBuild(ctx, g);
    expect(await there(save)).toBe(true);
    expect(await linkedBuild(ctx, g)).toBeUndefined();
    await expect(unlinkBuild(ctx, g)).rejects.toThrow(/isn't linked/);

    await locateBuild(ctx, g, mine);
    const plan = await planUninstall({ ctx, games: [g], game: g, backupsDir: path.join(dir, 'backups'), running: () => false, syncRunning: false });
    const r = await runUninstall(plan, path.join(dir, 'backups'));
    expect(r.error).toBeUndefined();
    expect(r.backups).toHaveLength(1);
    expect(await there(path.join(ctx.root, 'totk'))).toBe(false);
    expect(await fs.readFile(save, 'utf8')).toBe('my save');
    expect(await there(path.join(mine, 'totk.exe'))).toBe(true);
  });
});
