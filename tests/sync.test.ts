import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import yazl from 'yazl';
import type { ReleaseInfo, SyncLogEntry } from '../src/shared/api.js';
import { parseBody, releaseBody, tagFor, type ArchiveMeta, type ArchiveMirror, type MirroredBuild } from '../src/server/archive.js';
import type { GitHubClient } from '../src/server/github.js';
import { ChecksumMismatchError, contentRoot, downloadVerified, extractArchive, installArchive, memberSha256, overlay, pickAsset } from '../src/server/installer.js';
import { loadResolvedLibrary } from '../src/server/library.js';
import { installProbe, pruneLocalBuilds, syncGame, SyncRunner, type SyncDeps, type SyncOptions } from '../src/server/sync.js';
import { Game } from '../src/shared/schema.js';

let dir: string;
beforeEach(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'recomp-sync-'));
});

function zipOf(files: Record<string, string>): Promise<Buffer> {
  const zip = new yazl.ZipFile();
  for (const [name, content] of Object.entries(files)) zip.addBuffer(Buffer.from(content), name);
  zip.end();
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    zip.outputStream.on('data', (c: Buffer) => chunks.push(c));
    zip.outputStream.on('end', () => resolve(Buffer.concat(chunks)));
    zip.outputStream.on('error', reject);
  });
}

const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex');
const read = (...p: string[]) => fs.readFile(path.join(...p), 'utf8');

describe('installer', () => {
  it('picks the Windows asset by regex', () => {
    const assets = [
      { name: 'Game-Linux.tar.gz', size: 1, url: '' },
      { name: 'Game-Windows.zip', size: 1, url: '' },
    ];
    expect(pickAsset(assets, 'windows.*\\.zip$')?.name).toBe('Game-Windows.zip');
    expect(pickAsset(assets, 'macos')).toBeUndefined();
  });

  it('extracts with tar, unwraps a single top folder, and overlays without clobbering preserved files', async () => {
    const archive = path.join(dir, 'a.zip');
    await fs.writeFile(archive, await zipOf({ 'Game/game.exe': 'v2', 'Game/Saves/slot1.sav': 'default', 'Game/data/new.txt': 'n' }));
    const staging = path.join(dir, 'staging');
    await extractArchive(archive, staging);
    const src = await contentRoot(staging);
    expect(path.basename(src)).toBe('Game');

    const game = path.join(dir, 'game');
    await fs.mkdir(path.join(game, 'Saves'), { recursive: true });
    await fs.writeFile(path.join(game, 'Saves', 'slot1.sav'), 'mine');
    await fs.writeFile(path.join(game, 'Worlds.bin'), 'extracted from my ISO');
    const r = await overlay(src, game, ['data/never-there']);
    expect(r).toEqual({ copied: 2, kept: 1 });
    expect(await read(game, 'game.exe')).toBe('v2');
    expect(await read(game, 'Saves', 'slot1.sav')).toBe('mine'); // "saves" is preserved by default, case-insensitively
    expect(await read(game, 'Worlds.bin')).toBe('extracted from my ISO'); // never deleted
  });

  it('installs a bare .exe release as the file itself, and fingerprints it', async () => {
    const exe = path.join(dir, 'PGR2Launcher.exe');
    await fs.writeFile(exe, 'MZ not an archive');
    const game = path.join(dir, 'recomps', 'pgr2');
    await installArchive(exe, game);
    expect(await read(game, 'PGR2Launcher.exe')).toBe('MZ not an archive');
    expect(await memberSha256(exe, 'PGR2Launcher.exe')).toBe(sha(Buffer.from('MZ not an archive')));
  });

  it('keeps an installer with a zip on its end as it is when the game runs that file', async () => {
    // a program followed by a zip: opens as an archive, but it is the installer the setup step runs
    const exe = path.join(dir, 'Strahlender-Installer-x86_64.exe');
    await fs.writeFile(exe, Buffer.concat([Buffer.from('MZ stub '), await zipOf({ 'installer_setup.exe': 'MZ inner' })]));
    const kept = path.join(dir, 'recomps', 'pbd');
    await installArchive(exe, kept, [], true);
    expect(await fs.readdir(kept)).toEqual(['Strahlender-Installer-x86_64.exe']);
    const unpacked = path.join(dir, 'recomps', 'sfx');
    await installArchive(exe, unpacked);   // (a self-extracting launcher whose contents the game runs)
    expect(await fs.readdir(unpacked)).toEqual(['installer_setup.exe']);
  });

  it('refuses a download whose checksum does not match and leaves nothing behind', async () => {
    const fakeFetch = (async () => new Response('tampered')) as typeof fetch;
    const dest = path.join(dir, 'x.zip');
    await expect(downloadVerified('https://x', dest, { expectedSha256: 'a'.repeat(64), fetchImpl: fakeFetch })).rejects.toThrow(
      ChecksumMismatchError,
    );
    expect(await fs.readdir(dir)).toEqual([]);
    const ok = await downloadVerified('https://x', dest, { fetchImpl: (async () => new Response('fine')) as typeof fetch });
    expect(ok.sha256).toBe(sha(Buffer.from('fine')));
  });
});

describe('archive metadata', () => {
  it('round-trips through the release body and makes safe tags', () => {
    const meta: ArchiveMeta = {
      slug: 'sly1',
      repo: 'theclub654/ProjectCane',
      upstreamTag: 'decompilation',
      upstreamUrl: 'https://github.com/x',
      publishedAt: '2026-10-21T07:59:36Z',
      asset: 'ProjectCane-Windows-x64.rar',
      sha256: 'b'.repeat(64),
      size: 5,
      archivedAt: '2026-10-23T00:00:00Z',
    };
    expect(parseBody(releaseBody(meta))).toEqual(meta);
    expect(parseBody('no metadata')).toBeNull();
    expect(tagFor('jak1', 'v0.3.9')).toBe('archive/jak1/v0.3.9');
    expect(tagFor('x', 'weird tag/name')).toBe('archive/x/weird-tag-name');
  });
});

describe('pruneLocalBuilds', () => {
  it('keeps the newest N, never deletes an un-mirrored archive, and caps _downloads', async () => {
    const root = path.join(dir, 'recomps');
    const make = async (base: string, name: string, publishedAt: string, mirroredTag?: string) => {
      const d = path.join(root, base, 'g', name);
      await fs.mkdir(d, { recursive: true });
      await fs.writeFile(path.join(d, 'release.json'), JSON.stringify({ publishedAt, mirroredTag }));
    };
    await make('_archive', 'v1@2026-01-01', '2026-01-01T00:00:00Z', 'archive/g/v1');
    await make('_archive', 'v2@2026-02-01', '2026-02-01T00:00:00Z'); // not uploaded yet
    await make('_archive', 'v3@2026-03-01', '2026-03-01T00:00:00Z', 'archive/g/v3');
    await make('_archive', 'v4@2026-04-01', '2026-04-01T00:00:00Z', 'archive/g/v4');
    await make('_archive', 'v5@2026-05-01', '2026-05-01T00:00:00Z', 'archive/g/v5');
    await make('_downloads', 'a@2026-01-01', '2026-01-01T00:00:00Z');
    await make('_downloads', 'b@2026-02-01', '2026-02-01T00:00:00Z');
    await make('_downloads', 'c@2026-03-01', '2026-03-01T00:00:00Z');

    const removed = await pruneLocalBuilds(root, 'g', 2);
    expect(removed.map((r) => path.basename(r)).sort()).toEqual(['a@2026-01-01', 'v1@2026-01-01', 'v3@2026-03-01']);
    expect((await fs.readdir(path.join(root, '_archive', 'g'))).sort()).toEqual(['v2@2026-02-01', 'v4@2026-04-01', 'v5@2026-05-01']);
    expect((await fs.readdir(path.join(root, '_downloads', 'g'))).sort()).toEqual(['b@2026-02-01', 'c@2026-03-01']);

    // Without an archive repo (the default) nothing is waiting to be uploaded: old downloads are simply capped.
    await pruneLocalBuilds(root, 'g', 1, () => {}, false);
    expect(await fs.readdir(path.join(root, '_archive', 'g'))).toEqual(['v5@2026-05-01']);
  });
});

describe('syncGame', () => {
  async function setup(opts: { installedVersion?: string; exe?: boolean; upstreamDown?: boolean; archived?: MirroredBuild[]; serve?: Buffer; discontinued?: string; setupExe?: string }) {
    const zip = await zipOf({ 'Game/game.exe': 'v2', 'Game/README.txt': 'hi' });
    const release: ReleaseInfo = {
      repo: 'o/game',
      tag: 'v2.0.0',
      name: 'v2.0.0',
      url: 'https://github.com/o/game/releases/tag/v2.0.0',
      publishedAt: '2026-10-01T00:00:00Z',
      prerelease: false,
      assets: [{ name: 'Game-Windows.zip', size: zip.length, url: 'https://dl/Game-Windows.zip' }],
      checksums: { 'Game-Windows.zip': sha(zip) },
    };
    const gamesFile = path.join(dir, 'games.json');
    const dataDir = path.join(dir, 'data');
    await fs.mkdir(dataDir, { recursive: true });
    await fs.writeFile(path.join(dataDir, 'settings.json'), JSON.stringify({ gamesDir: path.join(dir, 'recomps'), archiveRepo: 'me/archive' }));
    if (opts.installedVersion) await fs.writeFile(path.join(dataDir, 'installs.json'), JSON.stringify({ game: { installedVersion: opts.installedVersion } }));
    await fs.writeFile(
      gamesFile,
      JSON.stringify({
        games: [
          {
            slug: 'game',
            title: 'Game',
            console: 'N64',
            exePath: 'game.exe',
            repo: 'o/game',
            asset: 'windows\\.zip$',
            discontinued: opts.discontinued,
            setup: opts.setupExe ? { exe: opts.setupExe, args: [], unless: 'game.exe' } : undefined,
            afterUpdate: 'Re-run the extractor.',
          },
        ],
      }),
    );
    const gameDir = path.join(dir, 'recomps', 'game');
    await fs.mkdir(gameDir, { recursive: true });
    if (opts.exe) await fs.writeFile(path.join(gameDir, 'game.exe'), 'v1');
    if (opts.setupExe) await fs.writeFile(path.join(gameDir, opts.setupExe), 'setup');

    const calls = { fetch: 0, upstream: 0, mirrored: [] as ArchiveMeta[] };
    const log: Omit<SyncLogEntry, 'at'>[] = [];
    const mirror = {
      repo: 'me/archive',
      list: async () => opts.archived ?? [],
      mirror: async (_file: string, meta: ArchiveMeta) => {
        calls.mirrored.push(meta);
        return { tag: tagFor(meta.slug, meta.upstreamTag), alreadyArchived: calls.mirrored.length > 1 };
      },
      downloadHeaders: () => ({ Authorization: 'Bearer t' }),
    } as unknown as ArchiveMirror;
    const deps: SyncDeps = {
      dataDir,
      library: () => loadResolvedLibrary(gamesFile),
      gh: {
        latestRelease: async () => {
          calls.upstream++;
          if (opts.upstreamDown) throw new Error('Repository o/game not found');
          return release;
        },
      } as unknown as GitHubClient,
      mirror: async () => mirror,
      isRunning: () => false,
      log: (e) => log.push(e),
      fetchImpl: (async () => {
        calls.fetch++;
        return new Response(opts.serve ?? zip);
      }) as typeof fetch,
    };
    // The game's own Install / Update button: installs when it's missing.
    const run = async (o: SyncOptions = { install: true }) => {
      const lib = await deps.library();
      return syncGame(deps, lib, lib.games[0]!, o);
    };
    return { run, calls, log, gameDir, gamesFile, zip, release, deps };
  }

  it('downloads, verifies, archives and installs an update, then records the version', async () => {
    const { run, calls, gameDir, gamesFile } = await setup({ installedVersion: 'v1.0.0', exe: true });
    const r = await run();
    expect(r.outcome).toBe('updated');
    expect(r.message).toContain('Re-run the extractor.');
    expect(r.archiveTag).toBe('archive/game/v2.0.0');
    expect(await read(gameDir, 'game.exe')).toBe('v2');
    expect(calls.mirrored).toHaveLength(1);
    const lib = await loadResolvedLibrary(gamesFile);
    expect(lib.games[0]!.installedVersion).toBe('v2.0.0');
    expect(lib.games[0]!.installedReleaseDate).toBe('2026-10-01T00:00:00Z');

    // Second run: nothing to download, archive already there.
    const again = await run();
    expect(again.outcome).toBe('up-to-date');
    expect(calls.fetch).toBe(1);
  });

  it("doesn't re-download a build antivirus removed locally once it's preserved in the archive repo", async () => {
    const { run, calls } = await setup({ installedVersion: 'v1.0.0', exe: true });
    expect((await run()).outcome).toBe('updated');
    const archiveDir = path.join(dir, 'recomps', '_archive', 'game');
    const [build] = await fs.readdir(archiveDir);
    await fs.rm(path.join(archiveDir, build!, 'Game-Windows.zip')); // quarantined
    const again = await run();
    expect(again.outcome).toBe('up-to-date');
    expect(again.message).toMatch(/preserved in archive\/game\/v2\.0\.0/);
    expect(calls.fetch).toBe(1);
  });

  it('leaves shared installs to their owner, and waits while any game on the install is running', async () => {
    const { deps, calls } = await setup({ exe: true });
    const lib = await deps.library();
    const sharer = Game.parse({ slug: 'game2', title: 'Game 2', console: 'N64', exePath: 'game.exe', sharesInstall: 'game' });
    lib.games.push(sharer);
    expect((await syncGame(deps, lib, sharer)).message).toMatch(/with "game"/);
    const busy = { ...deps, isRunning: (slug: string) => slug === 'game2' };
    expect((await syncGame(busy, lib, lib.games[0]!)).message).toMatch(/Running/);
    expect(calls.fetch).toBe(0);
  });

  it('skips a build antivirus already removed unless the sync is forced', async () => {
    const s = await setup({});
    await fs.writeFile(
      path.join(dir, 'recomps', '_blocked.json'),
      JSON.stringify({ game: { asset: 'Game-Windows.zip', tag: 'v2.0.0', publishedAt: s.release.publishedAt, at: '2026-10-23T08:49:27Z' } }),
    );
    const lib = await loadResolvedLibrary(s.gamesFile);
    const deps = s.deps;
    const skipped = await syncGame(deps, lib, lib.games[0]!, { install: true });
    expect(skipped.outcome).toBe('skipped');
    expect(skipped.message).toMatch(/Antivirus removed .* on 2026-10-23/);
    expect(s.calls.fetch).toBe(0);

    const forced = await syncGame(deps, lib, lib.games[0]!, { force: true, install: true });
    expect(forced.outcome).toBe('installed');
    expect(JSON.parse(await fs.readFile(path.join(dir, 'recomps', '_blocked.json'), 'utf8'))).toEqual({});
  });

  it('keeps "archive": false builds out of the archive and the mirror', async () => {
    const s = await setup({});
    const raw = JSON.parse(await fs.readFile(s.gamesFile, 'utf8'));
    raw.games[0].archive = false;
    await fs.writeFile(s.gamesFile, JSON.stringify(raw));
    const lib = await loadResolvedLibrary(s.gamesFile);
    expect((await syncGame(s.deps, lib, lib.games[0]!, { install: true })).outcome).toBe('installed');
    expect(s.calls.mirrored).toHaveLength(0);
    expect(await fs.readdir(path.join(dir, 'recomps'))).not.toContain('_archive');
    expect(await fs.readdir(path.join(dir, 'recomps', '_downloads', 'game'))).toHaveLength(1);
  });

  it('with an archive list (archiveSlugs), archives only the games on it', async () => {
    const s = await setup({});
    const settings = path.join(dir, 'data', 'settings.json');
    const base = JSON.parse(await fs.readFile(settings, 'utf8'));
    await fs.writeFile(settings, JSON.stringify({ ...base, archiveSlugs: ['other'] }));
    let lib = await loadResolvedLibrary(s.gamesFile);
    expect((await syncGame(s.deps, lib, lib.games[0]!, { install: true })).outcome).toBe('installed');
    expect(s.calls.mirrored).toHaveLength(0);
    expect(await fs.readdir(path.join(dir, 'recomps', '_downloads', 'game'))).toHaveLength(1);
    // On the list: archived as before.
    await fs.writeFile(settings, JSON.stringify({ ...base, archiveSlugs: ['game'] }));
    lib = await loadResolvedLibrary(s.gamesFile);
    await syncGame(s.deps, lib, lib.games[0]!, { force: true, install: true });
    expect(s.calls.mirrored).toHaveLength(1);
  });

  it('notices a new build re-uploaded under the same tag and date', async () => {
    const s = await setup({});
    expect((await s.run()).outcome).toBe('installed');
    expect((await loadResolvedLibrary(s.gamesFile)).games[0]!.installedSha256).toBe(sha(s.zip));

    const rebuilt = await zipOf({ 'Game/game.exe': 'v2-hotfix' });
    const deps: SyncDeps = {
      ...s.deps,
      gh: { latestRelease: async () => ({ ...s.release, checksums: { 'Game-Windows.zip': sha(rebuilt) } }) } as unknown as GitHubClient,
      fetchImpl: (async () => new Response(rebuilt)) as typeof fetch,
    };
    const lib = await loadResolvedLibrary(s.gamesFile);
    const r = await syncGame(deps, lib, lib.games[0]!);
    expect(r.outcome).toBe('updated');
    expect(await read(s.gameDir, 'game.exe')).toBe('v2-hotfix');
    expect((await loadResolvedLibrary(s.gamesFile)).games[0]!.installedSha256).toBe(sha(rebuilt));
  });

  it('trusts the exe on disk: records a self-update to the latest release, leaves unknown builds alone', async () => {
    const s = await setup({});
    expect((await s.run()).outcome).toBe('installed');
    const lib0 = await loadResolvedLibrary(s.gamesFile);
    expect(lib0.games[0]!.installedExeSha256).toBe(sha(Buffer.from('v2')));

    // The game's own updater installs v3 behind our back.
    const v3zip = await zipOf({ 'Game/game.exe': 'v3', 'Game/README.txt': 'hi' });
    const v3 = { ...s.release, tag: 'v3.0.0', publishedAt: '2026-10-20T00:00:00Z', assets: [{ ...s.release.assets[0]!, size: v3zip.length }], checksums: { 'Game-Windows.zip': sha(v3zip) } };
    await fs.writeFile(path.join(s.gameDir, 'game.exe'), 'v3');
    const deps: SyncDeps = { ...s.deps, gh: { latestRelease: async () => v3 } as unknown as GitHubClient, fetchImpl: (async () => new Response(v3zip)) as typeof fetch };
    let lib = await loadResolvedLibrary(s.gamesFile);
    const r = await syncGame(deps, lib, lib.games[0]!);
    expect(r.message).toMatch(/updated itself to v3\.0\.0/);
    lib = await loadResolvedLibrary(s.gamesFile);
    expect(lib.games[0]!.installedVersion).toBe('v3.0.0');
    expect(await read(s.gameDir, 'game.exe')).toBe('v3'); // not reinstalled

    // Now it updates itself to a nightly we don't know: recorded as external and not overwritten.
    await fs.writeFile(path.join(s.gameDir, 'game.exe'), 'nightly');
    const r2 = await syncGame(deps, lib, lib.games[0]!);
    expect(r2.outcome).toBe('skipped');
    expect(await read(s.gameDir, 'game.exe')).toBe('nightly');
    expect((await loadResolvedLibrary(s.gamesFile)).games[0]!.externalBuild).toBe(sha(Buffer.from('nightly')));
    // A forced (manual) sync replaces it.
    const r3 = await syncGame(deps, await loadResolvedLibrary(s.gamesFile), (await loadResolvedLibrary(s.gamesFile)).games[0]!, { force: true });
    expect(r3.outcome).toBe('updated');
    expect(await read(s.gameDir, 'game.exe')).toBe('v3');
    expect((await loadResolvedLibrary(s.gamesFile)).games[0]!.externalBuild).toBeUndefined();
  });

  it('installs a missing game', async () => {
    const { run, gameDir } = await setup({});
    expect((await run()).outcome).toBe('installed');
    expect(await read(gameDir, 'README.txt')).toBe('hi');
  });

  it('never installs a missing game from a bulk or automatic sync', async () => {
    const s = await setup({});
    const r = await s.run({ force: true });
    expect(r.outcome).toBe('skipped');
    expect(r.message).toBe('Not installed; press Install to add it.');
    expect(s.calls).toMatchObject({ upstream: 0, fetch: 0 });
    expect(await fs.readdir(s.gameDir)).toEqual([]);
    // The same bulk sync still updates a game that is installed.
    const installed = await setup({ installedVersion: 'v1.0.0', exe: true });
    expect((await installed.run({})).outcome).toBe('updated');
  });

  it('writes what it installed to data/installs.json, never to games.json', async () => {
    const s = await setup({ installedVersion: 'v1.0.0', exe: true });
    const before = JSON.parse(await fs.readFile(s.gamesFile, 'utf8'));
    expect((await s.run()).outcome).toBe('updated');
    expect(JSON.parse(await fs.readFile(s.gamesFile, 'utf8'))).toEqual(before);
    const installs = JSON.parse(await fs.readFile(path.join(dir, 'data', 'installs.json'), 'utf8'));
    expect(installs.game).toMatchObject({ installedVersion: 'v2.0.0', installedReleaseDate: '2026-10-01T00:00:00Z', installedSha256: sha(s.zip) });
  });

  it('keeps keepLocalBuilds local builds', async () => {
    const s = await setup({ installedVersion: 'v1.0.0', exe: true });
    const settings = JSON.parse(await fs.readFile(path.join(dir, 'data', 'settings.json'), 'utf8'));
    await fs.writeFile(path.join(dir, 'data', 'settings.json'), JSON.stringify({ ...settings, keepLocalBuilds: 1 }));
    const old = path.join(dir, 'recomps', '_archive', 'game', 'v1.0.0@2026-01-01');
    await fs.mkdir(old, { recursive: true });
    await fs.writeFile(path.join(old, 'release.json'), JSON.stringify({ publishedAt: '2026-01-01T00:00:00Z', mirroredTag: 'archive/game/v1.0.0' }));
    expect((await s.run()).outcome).toBe('updated');
    expect(await fs.readdir(path.join(dir, 'recomps', '_archive', 'game'))).toHaveLength(1);
  });

  it('falls back to your archive when upstream is gone', async () => {
    const zip = await zipOf({ 'game.exe': 'archived' });
    const archived: MirroredBuild = {
      tag: 'archive/game/v1.5.0',
      assetApiUrl: 'https://api.github.com/repos/me/archive/releases/assets/1',
      meta: {
        slug: 'game',
        repo: 'o/game',
        upstreamTag: 'v1.5.0',
        upstreamUrl: 'https://github.com/o/game/releases/tag/v1.5.0',
        publishedAt: '2026-01-01T00:00:00Z',
        asset: 'Game-Windows.zip',
        sha256: sha(zip),
        size: zip.length,
        archivedAt: '2026-01-02T00:00:00Z',
      },
    };
    const s = await setup({ upstreamDown: true, archived: [archived], serve: zip });
    const r = await s.run();
    expect(r.outcome).toBe('installed');
    expect(r.archiveTag).toBe('archive/game/v1.5.0');
    expect(await read(s.gameDir, 'game.exe')).toBe('archived');
    expect(s.calls.mirrored).toHaveLength(0); // already lives in the archive
    expect(s.log.some((l) => l.level === 'warn' && /using your archived copy/.test(l.message))).toBe(true);
  });

  it('reports an error when upstream is gone and nothing is archived', async () => {
    const { run } = await setup({ upstreamDown: true });
    const r = await run();
    expect(r.outcome).toBe('error');
    expect(r.message).toMatch(/no archived copy/);
  });

  it('keeps the installed build when the newest release has no Windows file at all', async () => {
    const s = await setup({ installedVersion: 'v1.0.0', exe: true });
    s.release.assets = [
      { name: 'Game-2.0.0-android-arm64.apk', size: 1, url: 'https://dl/a.apk' },
      { name: 'Game-darwin.appimage', size: 1, url: 'https://dl/b' },
    ];
    const r = await s.run();
    expect(r.outcome).toBe('skipped');
    expect(r.message).toMatch(/no Windows build.*v1\.0\.0 stays/);
    expect(await read(s.gameDir, 'game.exe')).toBe('v1');
  });

  it('still reports a renamed Windows download as an error', async () => {
    const s = await setup({ installedVersion: 'v1.0.0', exe: true });
    s.release.assets = [{ name: 'Game-2.0.0-win64.7z', size: 1, url: 'https://dl/g.7z' }];
    const r = await s.run();
    expect(r.outcome).toBe('error');
    expect(r.message).toMatch(/renamed or repackaged/);
  });

  it("doesn't reinstall a release whose setup hasn't built the exe yet", async () => {
    const s = await setup({ installedVersion: 'v2.0.0', setupExe: 'Setup.exe' });
    const r = await s.run();
    expect(r.outcome).toBe('up-to-date');
    // Nothing installed over it: the release's game.exe was not unpacked (a download only fills the local archive).
    expect(await fs.stat(path.join(s.gameDir, 'game.exe')).then(() => true, () => false)).toBe(false);
  });

  describe('a discontinued project', () => {
    const gone = '2026-11-15: the repository was removed';

    it('keeps the installed build and never asks upstream', async () => {
      const s = await setup({ installedVersion: 'v1.0.0', exe: true, discontinued: gone });
      const r = await s.run();
      expect(r.outcome).toBe('skipped');
      expect(r.message).toMatch(/Discontinued .*v1\.0\.0 stays as it is/);
      expect(s.calls.upstream).toBe(0);
      expect(s.calls.fetch).toBe(0);
      expect(await read(s.gameDir, 'game.exe')).toBe('v1');
    });

    it('installs from your archive when it is missing', async () => {
      const zip = await zipOf({ 'game.exe': 'archived' });
      const archived: MirroredBuild = {
        tag: 'archive/game/v1.5.0',
        assetApiUrl: 'https://api.github.com/repos/me/archive/releases/assets/1',
        meta: {
          slug: 'game', repo: 'o/game', upstreamTag: 'v1.5.0', upstreamUrl: 'https://github.com/o/game/releases/tag/v1.5.0',
          publishedAt: '2026-01-01T00:00:00Z', asset: 'Game-Windows.zip', sha256: sha(zip), size: zip.length, archivedAt: '2026-01-02T00:00:00Z',
        },
      };
      const s = await setup({ archived: [archived], serve: zip, discontinued: gone });
      const r = await s.run();
      expect(r.outcome).toBe('installed');
      expect(await read(s.gameDir, 'game.exe')).toBe('archived');
      expect(s.calls.upstream).toBe(0);
      expect(s.log.some((l) => l.level === 'warn')).toBe(false);
    });

    it('is skipped, not an error, when it is missing and nothing is archived', async () => {
      const s = await setup({ discontinued: gone });
      const r = await s.run();
      expect(r.outcome).toBe('skipped');
      expect(r.message).toMatch(/no release left to install/);
    });
  });
});

describe('SyncRunner queue', () => {
  // Upstream is 'offline' and nothing is archived, so each game finishes at once (as an error): all the queue logic needs.
  async function runner(anyRunning: () => boolean = () => false) {
    const d = await fs.mkdtemp(path.join(os.tmpdir(), 'recomp-queue-'));
    const gamesFile = path.join(d, 'games.json');
    const games = ['a', 'b', 'c'].map((s) => ({ slug: s, title: s.toUpperCase(), console: 'N64', exePath: `${s}.exe`, repo: `o/${s}`, asset: 'x' }));
    await fs.writeFile(gamesFile, JSON.stringify({ games }));
    const dataDir = path.join(d, 'data');
    return new SyncRunner(
      { dataDir, library: () => loadResolvedLibrary(gamesFile, dataDir, { gamesDir: path.join(d, 'recomps') }), gh: { latestRelease: async () => { throw new Error('offline'); } } as unknown as GitHubClient, mirror: async () => null, isRunning: () => false, anyRunning },
      5,
    );
  }
  const tick = () => new Promise((r) => setTimeout(r, 30));

  it('runs every game in order', async () => {
    const r = await runner();
    const results = await r.run();
    expect(results.map((x) => x.slug)).toEqual(['a', 'b', 'c']);
    expect(r.get().running).toBe(false);
  });

  it('a full sync skips games that are not installed; picking a game installs it', async () => {
    const r = await runner();
    const all = await r.run();
    expect(all.map((x) => [x.outcome, x.message])).toEqual(Array(3).fill(['skipped', 'Not installed; press Install to add it.']));
    // (upstream is offline in this runner, so an attempted install ends in an error)
    const picked = await r.run({ slugs: ['b'] });
    expect(picked.map((x) => [x.slug, x.outcome])).toEqual([['b', 'error']]);
    expect((await r.run({ install: false, slugs: ['b'] }))[0]!.outcome).toBe('skipped');
  });

  it('holds while paused, and continues on resume', async () => {
    const r = await runner();
    r.run();
    r.pause();
    await tick();
    expect(r.get().waiting).toBe('paused');
    expect(r.get().results.length).toBeLessThan(3);
    r.resume();
    await vi.waitFor(() => expect(r.get().running).toBe(false));
    expect(r.get().results).toHaveLength(3);
  });

  it('waits while a game or setup is running', async () => {
    let busy = true;
    const r = await runner(() => busy);
    const done = r.run();
    await tick();
    expect(r.get().waiting).toBe('game-running');
    expect(r.get().results).toHaveLength(0);
    busy = false;
    expect((await done).map((x) => x.slug)).toEqual(['a', 'b', 'c']);
  });

  it('a game picked while a sync runs joins its queue and is installed in turn', async () => {
    let busy = true;
    const r = await runner(() => busy);
    const done = r.run({ slugs: ['a'] });
    await tick();
    r.run({ slugs: ['c'] });
    r.run({ slugs: ['a'] }); // already queued: no second copy
    expect(r.get().queue).toEqual(['a', 'c']);
    expect(r.get().slugs).toEqual(['a', 'c']);
    busy = false;
    // Both are attempted as installs (upstream is offline here, so each ends in an error rather than "not installed").
    expect((await done).map((x) => [x.slug, x.outcome])).toEqual([['a', 'error'], ['c', 'error']]);
  });

  it('a game picked into a full sync is installed, not skipped as "not installed"', async () => {
    let busy = true;
    const r = await runner(() => busy);
    const done = r.run();
    await tick();
    r.skip('b');
    r.skip('c');
    r.run({ slugs: ['c'] });
    busy = false;
    expect((await done).map((x) => [x.slug, x.outcome])).toEqual([['a', 'skipped'], ['c', 'error']]);
  });

  it('a game picked after the queue ran dry starts a new sync once this one ends', async () => {
    const r = await runner();
    const first = r.run({ slugs: ['a'] });
    const second = r.run({ slugs: ['b'] });
    await first;
    expect((await second).map((x) => x.slug)).toEqual(expect.arrayContaining(['b']));
  });

  it('skips a queued game, and stop drops the rest', async () => {
    let busy = true;
    const r = await runner(() => busy);
    const done = r.run();
    await tick();
    r.skip('b');
    expect(r.get().queue).toEqual(['a', 'c']);
    r.stop();
    busy = false;
    expect(await done).toEqual([]);
  });
});
describe('installProbe', () => {
  const game = (extra: object = {}) => Game.parse({ slug: 'ever', title: 'E', console: 'SNES', exePath: 'build\\E.exe', repo: 'o/e', asset: 'x', ...extra });
  it('counts a release the app installed whose exe is only built later (Evermore, Snap)', async () => {
    const ctx = { root: dir };
    expect((await installProbe(ctx, game({ installedVersion: 'v1.0.0' }))).installed).toBe(false); // no folder yet
    await fs.mkdir(path.join(dir, 'ever'), { recursive: true });
    await fs.writeFile(path.join(dir, 'ever', 'Evertopia.exe'), 'x');
    expect((await installProbe(ctx, game())).installed).toBe(false); // files but no install record
    expect((await installProbe(ctx, game({ installedVersion: 'v1.0.0' }))).installed).toBe(true);
  });
});