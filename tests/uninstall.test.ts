import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Game } from '../src/shared/schema.js';
import { isInside, planUninstall, runUninstall } from '../src/server/uninstall.js';

const game = (slug: string, extra: Partial<Game> = {}) =>
  ({ slug, title: slug.toUpperCase(), exePath: 'game.exe', configFiles: [], roms: [], args: [], env: {}, ...extra }) as unknown as Game;

describe('uninstall', () => {
  let root: string;
  let backups: string;
  beforeEach(async () => {
    const base = await fs.mkdtemp(path.join(os.tmpdir(), 'recompendium-uninstall-'));
    root = path.join(base, 'games');
    backups = path.join(root, '_backups');
    await fs.mkdir(path.join(root, 'pkb', 'saves'), { recursive: true });
    await fs.writeFile(path.join(root, 'pkb', 'game.exe'), 'x'.repeat(1000));
    await fs.writeFile(path.join(root, 'pkb', 'saves', 'slot1.sav'), 'save');
    await fs.writeFile(path.join(root, 'pkb', 'settings.ini'), 'vsync=1');
  });
  afterEach(async () => fs.rm(path.dirname(root), { recursive: true, force: true }));

  const input = (g: Game, games: Game[], more: { running?: string[]; sync?: boolean } = {}) => ({
    ctx: { root },
    games,
    game: g,
    backupsDir: backups,
    running: (s: string) => !!more.running?.includes(s),
    syncRunning: !!more.sync,
  });

  it('plans the folder, its size, the games sharing it and what to back up', async () => {
    const black = game('pkb', { savesDir: 'saves', configFiles: [{ label: 'Settings', path: 'settings.ini', format: 'ini' }] });
    const white = game('pkw', { sharesInstall: 'pkb' });
    const plan = await planUninstall(input(black, [black, white, game('other')]));
    expect(plan.dir).toBe(path.join(root, 'pkb'));
    expect(plan.files).toBe(3);
    expect(plan.bytes).toBe(1000 + 4 + 7);
    expect(plan.games.map((g) => g.slug)).toEqual(['pkb', 'pkw']);
    expect(plan.keep).toEqual([
      {
        slug: 'pkb',
        items: [
          { path: path.join(root, 'pkb', 'saves'), as: 'saves' },
          { path: path.join(root, 'pkb', 'settings.ini'), as: 'config/settings.ini' },
        ],
      },
    ]);
    expect(plan.blockers).toEqual([]);
  });

  it('refuses while a game from that folder or a sync is running, and for store games', async () => {
    const black = game('pkb');
    const white = game('pkw', { sharesInstall: 'pkb' });
    expect((await planUninstall(input(black, [black, white], { running: ['pkw'] }))).blockers.join()).toMatch(/PKW is running/);
    expect((await planUninstall(input(black, [black], { sync: true }))).blockers.join()).toMatch(/install or update is running/);
    const steam = game('pkb', { store: { steam: 1 } } as Partial<Game>);
    expect((await planUninstall(input(steam, [steam]))).blockers.join()).toMatch(/uninstall it in Steam/);
    await expect(runUninstall(await planUninstall(input(black, [black, white], { running: ['pkb'] })), backups)).rejects.toThrow();
    expect(await fs.stat(path.join(root, 'pkb')).then(() => true)).toBe(true);
  });

  it('zips saves and settings first, then deletes the folder and reports the space freed', async () => {
    const black = game('pkb', { savesDir: 'saves', configFiles: [{ label: 'Settings', path: 'settings.ini', format: 'ini' }] });
    const r = await runUninstall(await planUninstall(input(black, [black])), backups);
    expect(r.freed).toBe(1011);
    expect(r.backups).toHaveLength(1);
    expect(r.backups[0]!.startsWith(path.join(backups, 'pkb'))).toBe(true);
    expect((await fs.stat(r.backups[0]!)).size).toBeGreaterThan(0);
    expect(await fs.stat(path.join(root, 'pkb')).then(() => true, () => false)).toBe(false);
    expect(await fs.stat(root).then(() => true)).toBe(true);
  });

  it('never deletes a folder outside the games folder', async () => {
    expect(isInside(path.join(root, 'pkb'), root)).toBe(true);
    expect(isInside(root, root)).toBe(false);
    expect(isInside(path.join(root, '..', 'elsewhere'), root)).toBe(false);
    const escape = game('..');
    expect((await planUninstall(input(escape, [escape]))).blockers.join()).toMatch(/isn't inside the games folder/);
  });
});
