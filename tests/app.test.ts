import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildApp, type AppOptions } from '../src/server/app.js';
import { memoryTokens } from '../src/server/tokens.js';

/** A catalog in a temp folder, a data folder beside it, and (unless `gamesDir: null`) a chosen games folder. */
async function setup(catalog: unknown, o: { gamesDir?: string | null; settings?: Record<string, unknown> } & Partial<AppOptions> = {}) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'recompendium-app-'));
  const catalogFile = path.join(dir, 'games.json');
  const dataDir = path.join(dir, 'data');
  await fs.writeFile(catalogFile, JSON.stringify(catalog));
  const gamesDir = o.gamesDir === null ? undefined : (o.gamesDir ?? path.join(dir, 'games'));
  if (gamesDir || o.settings) {
    await fs.mkdir(dataDir, { recursive: true });
    await fs.writeFile(path.join(dataDir, 'settings.json'), JSON.stringify({ ...(gamesDir ? { gamesDir } : {}), ...o.settings }));
  }
  const { gamesDir: _g, settings: _s, ...rest } = o;
  const app = await buildApp({ catalogFile, dataDir, port: 43170, defaultGamesDir: path.join(dir, 'default-games'), ...rest });
  return { app, dir, catalogFile, dataDir, gamesDir: gamesDir ?? '' };
}

const host = { host: '127.0.0.1:43170' };
const write = { ...host, 'x-recompendium': '1' };
const game = (slug: string, extra: Record<string, unknown> = {}) => ({ slug, title: slug.toUpperCase(), console: 'N64', exePath: `${slug}.exe`, ...extra });

describe('API', () => {
  it('defaults to automatic app checks and saves the app preference independently of game updates', async () => {
    const { app, dataDir } = await setup({ games: [] }, { settings: { autoUpdate: true } });
    const initial = await app.inject({ url: '/api/setup', headers: host });
    expect(initial.json().settings.autoCheckAppUpdates).toBe(true);
    for (const payload of [{}, { slugs: [] }, { slugs: 'test' }]) {
      const bulk = await app.inject({ method: 'POST', url: '/api/sync', headers: write, payload });
      expect(bulk.statusCode).toBe(400);
      expect((await app.inject({ url: '/api/sync', headers: host })).json().running).toBe(false);
    }
    const saved = await app.inject({ method: 'PUT', url: '/api/settings', headers: write, payload: { autoCheckAppUpdates: false } });
    expect(saved.json().settings).toMatchObject({ autoCheckAppUpdates: false, autoUpdate: true });
    expect(JSON.parse(await fs.readFile(path.join(dataDir, 'settings.json'), 'utf8')).autoCheckAppUpdates).toBe(false);
    expect(app.updateActivity.reserve()).toBe(true);
    const launch = await app.inject({ method: 'POST', url: '/api/games/test/launch', headers: write });
    const sync = await app.inject({ method: 'POST', url: '/api/sync', headers: write, payload: { slugs: ['test'] } });
    expect(launch.statusCode).toBe(409);
    expect(sync.statusCode).toBe(409);
    await app.close();
  });

  it('reports validation errors instead of crashing', async () => {
    const { app } = await setup({ games: [{ slug: 'x' }] });
    const body = (await app.inject({ url: '/api/library', headers: host })).json();
    expect(body.error.message).toMatch(/failed validation/);
    expect(body.error.issues).toContain('games[0] (x).title: Invalid input: expected string, received undefined');
  });

  it('resolves game paths under the games folder from settings.json', async () => {
    const { app, gamesDir } = await setup({ games: [game('g')] }, { gamesDir: 'R:\\nowhere' });
    const body = (await app.inject({ url: '/api/library', headers: host })).json();
    expect(body.root).toBe('R:\\nowhere');
    expect(body.backupsDir).toBe('R:\\nowhere\\_backups');
    expect(body.romDir).toBe('R:\\nowhere\\_roms');
    expect(body.games[0].paths.exe).toEqual({ path: `${gamesDir}\\g\\g.exe`, exists: false, missingVars: [] });
    // Not installed yet is not a problem: the page just offers Install.
    expect(body.games[0].installed).toBe(false);
    expect(body.games[0].problems).toEqual([]);
  });

  it('groups the ports of one game: the main entry lists them, the alternative points back at it', async () => {
    const g = (slug: string, title: string, alternativeTo?: string) => ({ slug, title, console: 'Switch 2', exePath: 'a.exe', alternativeTo });
    const { app } = await setup({ games: [{ ...g('oot', 'Ocarina of Time (Hookshot)'), pitch: 'The supported one.' }, g('navi', 'Ocarina of Time (NX2navi)', 'oot'), g('solo', 'Solo')] });
    const body = (await app.inject({ url: '/api/library', headers: host })).json();
    const variants = [
      { slug: 'oot', label: 'Hookshot', pitch: 'The supported one.', recommended: true, installed: false },
      { slug: 'navi', label: 'NX2navi', recommended: false, installed: false },
    ];
    expect(body.games[0].variants).toEqual(variants);
    expect(body.games[0].variantOf).toBeUndefined();
    expect(body.games[1].variants).toEqual(variants);
    expect(body.games[1].variantOf).toBe('oot');
    expect(body.games[2].variants).toBeUndefined();

    const bad = await setup({ games: [g('a', 'A', 'b'), g('b', 'B', 'c'), g('c', 'C'), g('d', 'D', 'nope')] });
    const issues = (await bad.app.inject({ url: '/api/library', headers: host })).json().error.issues;
    expect(issues).toEqual([
      expect.stringMatching(/^games\[0\] \(a\)\.alternativeTo: .*main entry/),
      expect.stringMatching(/^games\[3\] \(d\)\.alternativeTo: .*not a slug/),
    ]);
  });

  it('stars a game, keeps the star in state.json, and says which games are installed', async () => {
    const { app, dir, gamesDir, catalogFile, dataDir } = await setup({ games: [game('a'), game('b')] });
    await fs.mkdir(path.join(gamesDir, 'b'), { recursive: true });
    await fs.writeFile(path.join(gamesDir, 'b', 'b.exe'), 'MZ');
    const games = async () => (await app.inject({ url: '/api/library', headers: host })).json().games as { game: { slug: string }; favorite: boolean; installed: boolean }[];
    expect((await games()).map((g) => [g.game.slug, g.favorite, g.installed])).toEqual([['a', false, false], ['b', false, true]]);

    const res = await app.inject({ method: 'POST', url: '/api/games/a/favorite', headers: write, payload: { favorite: true } });
    expect(res.statusCode).toBe(200);
    expect((await games())[0]!.favorite).toBe(true);
    expect(JSON.parse(await fs.readFile(path.join(dir, 'data', 'state.json'), 'utf8')).games.a.favorite).toBe(true);

    // A fresh start on the same data still has it; unstarring clears it.
    const again = await buildApp({ catalogFile, dataDir, port: 43170 });
    expect((await again.inject({ url: '/api/library', headers: host })).json().games[0].favorite).toBe(true);
    await again.inject({ method: 'POST', url: '/api/games/a/favorite', headers: write, payload: { favorite: false } });
    expect((await again.inject({ url: '/api/library', headers: host })).json().games[0].favorite).toBe(false);

    expect((await app.inject({ method: 'POST', url: '/api/games/nope/favorite', headers: write, payload: { favorite: true } })).statusCode).toBe(404);
    expect((await app.inject({ method: 'POST', url: '/api/games/a/favorite', headers: write, payload: {} })).statusCode).toBe(400);
  });

  it('takes the archive repo and auto-update from settings.json; auto-update defaults to on, the archive to off', async () => {
    const { app } = await setup({ games: [] });
    expect((await app.inject({ url: '/api/library', headers: host })).json()).toMatchObject({ autoUpdate: true });
    expect((await app.inject({ url: '/api/library', headers: host })).json().archiveRepo).toBeUndefined();
    const own = await setup({ games: [] }, { settings: { archiveRepo: 'me/archive', autoUpdate: false } });
    expect((await own.app.inject({ url: '/api/library', headers: host })).json()).toMatchObject({ archiveRepo: 'me/archive', autoUpdate: false });
  });

  it('rejects foreign Host headers and writes without the custom header', async () => {
    const { app } = await setup({ games: [] });
    expect((await app.inject({ url: '/api/library', headers: { host: 'evil.example:43170' } })).statusCode).toBe(403);
    expect((await app.inject({ url: '/api/library', headers: { host: '127.0.0.1:5173' } })).statusCode).toBe(403); // only with devServer
    expect((await app.inject({ method: 'POST', url: '/api/backup-all', headers: host })).statusCode).toBe(403);
    expect((await app.inject({ method: 'POST', url: '/api/backup-all', headers: write })).statusCode).toBe(200);
    const dev = await setup({ games: [] }, { devServer: true });
    expect((await dev.app.inject({ url: '/api/library', headers: { host: '127.0.0.1:5173' } })).statusCode).toBe(200);
  });

  it('edits a config through the API with a .bak and restore', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'recompendium-cfg-'));
    const cfg = path.join(dir, 'graphics.json');
    await fs.writeFile(cfg, '{"api":"d3d12"}');
    const { app } = await setup({ games: [game('g', { configFiles: [{ label: 'Graphics', path: cfg, format: 'json' }] })] });
    const put = await app.inject({ method: 'PUT', url: '/api/games/g/configs/0', headers: write, payload: { data: { api: 'vulkan' } } });
    expect(put.statusCode).toBe(200);
    const got = (await app.inject({ url: '/api/games/g/configs/0', headers: host })).json();
    expect(got.data).toEqual({ api: 'vulkan' });
    expect(got.backups).toHaveLength(1);

    const bad = await app.inject({ method: 'PUT', url: '/api/games/g/configs/0', headers: write, payload: { raw: '{nope' } });
    expect(bad.statusCode).toBe(422);

    await app.inject({ method: 'POST', url: '/api/games/g/configs/0/restore', headers: write, payload: { name: got.backups[0].name } });
    expect(JSON.parse(await fs.readFile(cfg, 'utf8'))).toEqual({ api: 'd3d12' });
  });

  it('only checks updates for installed games', async () => {
    const calls: string[] = [];
    const fetchImpl = (async (url: string) => {
      calls.push(url);
      return Response.json({ tag_name: 'v2', name: 'v2', html_url: '', published_at: '2026-10-01T00:00:00Z', prerelease: false, assets: [] });
    }) as typeof fetch;
    const { app, gamesDir } = await setup({ games: [game('a', { repo: 'o/a', asset: 'zip' }), game('b', { repo: 'o/b', asset: 'zip' })] }, { fetchImpl });
    await fs.mkdir(path.join(gamesDir, 'b'), { recursive: true });
    await fs.writeFile(path.join(gamesDir, 'b', 'b.exe'), 'MZ');
    const list = (await app.inject({ url: '/api/updates', headers: host })).json() as { slug: string; state: string }[];
    expect(list.map((u) => [u.slug, u.state])).toEqual([['a', 'not-installed'], ['b', 'unknown-installed']]);
    expect(calls).toEqual(['https://api.github.com/repos/o/b/releases/latest']);
  });

  it("compares a game's ports: stars and newest release per port, cached", async () => {
    const calls: string[] = [];
    const fetchImpl = (async (url: string) => {
      calls.push(url);
      if (url.endsWith('/releases/latest')) {
        return Response.json({ tag_name: url.includes('o/a') ? 'v1' : 'v2', name: '', html_url: '', published_at: '2026-10-01T00:00:00Z', prerelease: false, assets: [] });
      }
      return Response.json({ full_name: url.split('/repos/')[1], description: '', stargazers_count: url.includes('o/a') ? 12 : 340 });
    }) as typeof fetch;
    const { app } = await setup(
      { games: [game('a', { title: 'X (A)', repo: 'o/a', asset: 'zip' }), game('b', { title: 'X (B)', repo: 'o/b', asset: 'zip', alternativeTo: 'a' }), game('c')] },
      { fetchImpl },
    );
    const get = async (slug: string) => (await app.inject({ url: `/api/games/${slug}/variants`, headers: host })).json();
    const want = [
      { slug: 'a', stars: 12, release: { tag: 'v1', date: '2026-10-01T00:00:00Z', prerelease: false } },
      { slug: 'b', stars: 340, release: { tag: 'v2', date: '2026-10-01T00:00:00Z', prerelease: false } },
    ];
    expect(await get('b')).toEqual(want);
    const n = calls.length;
    expect(await get('a')).toEqual(want);
    expect(calls.slice(n)).toEqual([]); // served from the cache
    expect(await get('c')).toEqual([]);
  });
});

describe('first run and settings', () => {
  it('reports needsSetup until a games folder is chosen, and suggests a default', async () => {
    const { app, dir, dataDir } = await setup({ games: [game('a')] }, { gamesDir: null });
    const lib = (await app.inject({ url: '/api/library', headers: host })).json();
    expect(lib.needsSetup).toBe(true);
    // The library still loads (for the catalog), from the suggested folder.
    expect(lib.root).toBe(path.join(dir, 'default-games'));
    const info = (await app.inject({ url: '/api/setup', headers: host })).json();
    expect(info).toMatchObject({ needsSetup: true, defaultGamesDir: path.join(dir, 'default-games'), settings: { romDirs: [], autoUpdate: true }, dataDir });
    // Nothing can be installed before then.
    expect((await app.inject({ method: 'POST', url: '/api/sync', headers: write, payload: { slugs: ['a'] } })).statusCode).toBe(409);

    const chosen = path.join(dir, 'My Games');
    const saved = await app.inject({ method: 'PUT', url: '/api/settings', headers: write, payload: { gamesDir: chosen, romDirs: ['D:\\ROMs', 'd:\\roms', 'E:\\Dumps\\'] } });
    expect(saved.statusCode).toBe(200);
    expect(saved.json()).toMatchObject({ needsSetup: false, settings: { gamesDir: chosen, romDirs: ['D:\\ROMs', 'E:\\Dumps'] } });
    expect((await fs.stat(chosen)).isDirectory()).toBe(true); // created right away
    expect(JSON.parse(await fs.readFile(path.join(dataDir, 'settings.json'), 'utf8'))).toEqual({ gamesDir: chosen, romDirs: ['D:\\ROMs', 'E:\\Dumps'] });
    const after = (await app.inject({ url: '/api/library', headers: host })).json();
    expect(after).toMatchObject({ needsSetup: false, root: chosen });
  });

  it('refuses relative folders and keeps settings it wasnâ€™t given', async () => {
    const { app, dataDir, gamesDir } = await setup({ games: [] }, { settings: { romDirs: ['D:\\ROMs'] } });
    expect((await app.inject({ method: 'PUT', url: '/api/settings', headers: write, payload: { gamesDir: 'games' } })).statusCode).toBe(400);
    expect((await app.inject({ method: 'PUT', url: '/api/settings', headers: write, payload: { romDirs: ['roms'] } })).statusCode).toBe(400);
    expect((await app.inject({ method: 'PUT', url: '/api/settings', headers: write, payload: { autoUpdate: false } })).statusCode).toBe(200);
    expect(JSON.parse(await fs.readFile(path.join(dataDir, 'settings.json'), 'utf8'))).toEqual({ gamesDir, romDirs: ['D:\\ROMs'], autoUpdate: false });
  });

  it('a RECOMPENDIUM_GAMES_DIR-style override wins and needs no setup', async () => {
    const { app } = await setup({ games: [] }, { gamesDir: null, gamesDirOverride: 'Q:\\Elsewhere' });
    expect((await app.inject({ url: '/api/library', headers: host })).json()).toMatchObject({ needsSetup: false, root: 'Q:\\Elsewhere' });
  });

  it('checks a GitHub token with GitHub before saving it, and removes it on request', async () => {
    const tokens = memoryTokens();
    const fetchImpl = (async (_url: string, init?: RequestInit) =>
      new Response('{}', { status: (init?.headers as Record<string, string>).Authorization === 'Bearer ghp_goodgoodgoodgoodgood' ? 200 : 401 })) as typeof fetch;
    const { app } = await setup({ games: [] }, { tokens, fetchImpl });
    const put = (token: unknown) => app.inject({ method: 'PUT', url: '/api/settings/token', headers: write, payload: { token } });
    expect((await put('not a token')).statusCode).toBe(400);
    const wrong = await put('ghp_badbadbadbadbadbadbad');
    expect(wrong.statusCode).toBe(400);
    expect(wrong.json().error).toMatch(/didn't accept/);
    expect(await tokens.get()).toBeNull();
    const ok = await put('ghp_goodgoodgoodgoodgood');
    expect(ok.json()).toMatchObject({ ok: true, github: { hasToken: true, canSaveToken: true } });
    expect(await tokens.get()).toBe('ghp_goodgoodgoodgoodgood');
    expect((await app.inject({ url: '/api/setup', headers: host })).json().github.hasToken).toBe(true);
    await put(null);
    expect(await tokens.get()).toBeNull();
  });

  it('reports free space for a folder that does not exist yet', async () => {
    const { app, dir } = await setup({ games: [] });
    const res = (await app.inject({ url: `/api/disk?path=${encodeURIComponent(path.join(dir, 'not', 'yet'))}`, headers: host })).json();
    expect(res.exists).toBe(false);
    expect(res.freeBytes).toBeGreaterThan(0);
    expect((await app.inject({ url: '/api/disk?path=relative', headers: host })).statusCode).toBe(400);
  });
});

describe('a read-only catalog', () => {
  it('is never written: favorites, settings, added games and installs all go to the data folder', async () => {
    const { app, catalogFile, dataDir } = await setup({ games: [game('a'), game('emu')] });
    const before = await fs.readFile(catalogFile);
    const mtime = (await fs.stat(catalogFile)).mtimeMs;
    await fs.chmod(catalogFile, 0o444); // read-only, like the catalog inside the packaged app
    try {
      expect((await app.inject({ method: 'POST', url: '/api/games/a/favorite', headers: write, payload: { favorite: true } })).statusCode).toBe(200);
      expect((await app.inject({ method: 'PUT', url: '/api/settings', headers: write, payload: { autoUpdate: false } })).statusCode).toBe(200);
      const added = await app.inject({ method: 'POST', url: '/api/games', headers: write, payload: { ...game('mine'), installedVersion: 'v1.0' } });
      expect(added.statusCode).toBe(200);
      // Replacing a catalog entry with your own version of it also stays in your data folder.
      expect((await app.inject({ method: 'POST', url: '/api/games', headers: write, payload: game('a', { title: 'My A' }) })).statusCode).toBe(200);
      // An entry that doesn't fit the catalog is refused before anything is written.
      expect((await app.inject({ method: 'POST', url: '/api/games', headers: write, payload: game('bad', { sharesInstall: 'nope' }) })).statusCode).toBe(422);

      const lib = (await app.inject({ url: '/api/library', headers: host })).json();
      expect(lib.error).toBeUndefined();
      expect(lib.games.map((g: { game: { slug: string; title: string } }) => [g.game.slug, g.game.title])).toEqual([['emu', 'EMU'], ['mine', 'MINE'], ['a', 'My A']]);
      expect(lib.games[1].game.installedVersion).toBe('v1.0');
      expect(JSON.parse(await fs.readFile(path.join(dataDir, 'my-games.json'), 'utf8')).games.map((g: { slug: string }) => g.slug)).toEqual(['mine', 'a']);
      expect(JSON.parse(await fs.readFile(path.join(dataDir, 'installs.json'), 'utf8'))).toEqual({ mine: { installedVersion: 'v1.0' } });
    } finally {
      await fs.chmod(catalogFile, 0o644);
    }
    expect(await fs.readFile(catalogFile)).toEqual(before);
    expect((await fs.stat(catalogFile)).mtimeMs).toBe(mtime);
    expect((await fs.readdir(path.dirname(catalogFile))).filter((n) => n.startsWith('games.json'))).toEqual(['games.json']); // no .bak either
  });
});
