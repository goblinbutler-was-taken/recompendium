import fs from 'node:fs/promises';
import path from 'node:path';
import type { ReleaseAsset, ReleaseInfo, SyncLogEntry, SyncResult, SyncStatus } from '../shared/api.js';
import type { Game, Library } from '../shared/schema.js';
import { ArchiveMirror, envToken, localArchiveDir, type ArchiveMeta, type MirroredBuild } from './archive.js';
import { releaseQuery, updateState, type GitHubClient } from './github.js';
import { AntivirusBlockedError, downloadVerified, installArchive, memberSha256, pickAsset, sha256File } from './installer.js';
import { resolveAll, resolveGamePath, type PathContext, type ResolvedPath } from './paths.js';
import { setupMarker } from './roms.js';
import { pathContext } from './stores.js';
import { recordInstall, type InstallState } from './userdata.js';

export interface SyncDeps {
  /** The data folder: what gets installed is recorded in its installs.json (never in the catalog). */
  dataDir: string;
  library: () => Promise<Library>;
  gh: GitHubClient;
  /** null when no archiveRepo is configured or no GitHub token is available */
  mirror: (lib: Library) => Promise<ArchiveMirror | null>;
  isRunning: (slug: string) => boolean;
  /** Something started from the launcher (a game or a setup build) is running: the queue waits for it. */
  anyRunning?: () => boolean;
  log: (e: Omit<SyncLogEntry, 'at'>) => void;
  fetchImpl?: typeof fetch;
}

export interface SyncOptions {
  slugs?: string[];
  /** Bypass the 6h release cache */
  force?: boolean;
  /**
   * Install the game when it isn't installed. Only the game's own Install button (or `npm run sync -- <slug>`) does
   * that; automatic and bulk syncs only update what is already installed.
   */
  install?: boolean;
}

export const NOT_INSTALLED = 'Not installed; press Install to add it.';

/**
 * Is the launcher's install of a game there? For a store game the exe is the game's (already there), so
 * fingerprintPath names the file the launcher installs instead (e.g. a mod's patcher). A game whose setup builds the
 * exe on your PC has no exe until that has run, which doesn't mean the release is missing: then its setup program
 * (when it ships inside the game folder) shows the install is there.
 */
export async function installProbe(ctx: PathContext, game: Game): Promise<{ probe: ResolvedPath; installed: boolean }> {
  const paths = resolveAll(ctx, game);
  const setupInGame = game.setup ? resolveGamePath(ctx, game, game.setup.exe) : undefined;
  const inGameDir = setupInGame && path.resolve(setupInGame.path).toLowerCase().startsWith(path.resolve(paths.game.path).toLowerCase() + path.sep);
  const probe = game.fingerprintPath
    ? resolveGamePath(ctx, game, game.fingerprintPath)
    : inGameDir && !(await exists(paths.exe.path))
      ? setupInGame!
      : paths.exe;
  // A release the app installed (installs.json has its version) whose folder is still there counts too: games built
  // from a ROM (Evermore, Snap, Ratchet) have neither their exe nor a game-level setup exe until the first build, and
  // without this they were hidden from My games and skipped by every update.
  const installed = (await exists(probe.path)) || (!!game.installedVersion && (await nonEmptyDir(paths.game.path)));
  return { probe, installed };
}

const nonEmptyDir = (p: string) => fs.readdir(p).then((e) => e.length > 0, () => false);

const exists = (p: string) => fs.stat(p).then(() => true, () => false);

/** Node's fetch says only "fetch failed": add the reason underneath (a timeout, a refused connection, DNS). */
export function withCause(e: unknown): string {
  const err = e as Error & { cause?: { code?: string; message?: string; errors?: { code?: string; address?: string }[] } };
  const c = err.cause;
  if (!c) return err.message;
  const tried = c.errors?.map((x) => `${x.address ?? '?'} ${x.code ?? ''}`.trim()).join(', ');
  return `${err.message}: ${c.code ?? ''} ${c.message ?? ''}${tried ? ` [tried ${tried}]` : ''}`.replace(/\s+/g, ' ').trim();
}

interface BlockedBuild {
  asset: string;
  tag: string;
  publishedAt: string;
  at: string;
}

/** Builds antivirus removed, per slug. Lives in the (gitignored) game root. */
const blockedFile = (root: string) => path.join(root, '_blocked.json');

async function readBlocked(root: string): Promise<Record<string, BlockedBuild>> {
  return fs.readFile(blockedFile(root), 'utf8').then(JSON.parse, () => ({}));
}

async function setBlocked(root: string, slug: string, entry: BlockedBuild | null): Promise<void> {
  const all = await readBlocked(root);
  if (entry) all[slug] = entry;
  else delete all[slug];
  await fs.mkdir(root, { recursive: true });
  await fs.writeFile(blockedFile(root), JSON.stringify(all, null, 2) + '\n', 'utf8');
}

/**
 * Keep only the newest `keep` downloaded builds of a game. With an archive repo set up (`mirrored`), builds in _archive
 * are only deleted once they're safely in it; otherwise, and for _downloads ("archive": false), they're simply capped.
 */
export async function pruneLocalBuilds(root: string, slug: string, keep: number, log: (msg: string) => void = () => {}, mirrored = true): Promise<string[]> {
  const removed: string[] = [];
  for (const base of ['_archive', '_downloads']) {
    const parent = path.join(root, base, slug);
    const dirs = await fs.readdir(parent, { withFileTypes: true }).catch(() => []);
    const builds = await Promise.all(
      dirs
        .filter((d) => d.isDirectory())
        .map(async (d) => {
          const dir = path.join(parent, d.name);
          const meta = (await fs.readFile(path.join(dir, 'release.json'), 'utf8').then(JSON.parse, () => null)) as ArchiveMeta | null;
          return { dir, publishedAt: meta?.publishedAt ?? '', mirrored: !!meta?.mirroredTag };
        }),
    );
    builds.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
    for (const b of builds.slice(keep)) {
      if (mirrored && base === '_archive' && !b.mirrored) {
        log(`Keeping ${path.basename(b.dir)}: not in the Releases archive yet.`);
        continue;
      }
      await fs.rm(b.dir, { recursive: true, force: true });
      removed.push(b.dir);
      log(`Removed old local build ${path.basename(b.dir)}${mirrored && base === '_archive' ? ' (still in the Releases archive)' : ''}.`);
    }
  }
  return removed;
}

/** The optional archive repo (settings.json `archiveRepo`) needs a token that can write to it. */
export async function defaultMirror(lib: Library, getToken: () => Promise<string | null> = envToken): Promise<ArchiveMirror | null> {
  if (!lib.archiveRepo) return null;
  const token = await getToken().catch(() => null);
  return token ? new ArchiveMirror(lib.archiveRepo, token) : null;
}

function fromMirror(b: MirroredBuild): { release: ReleaseInfo; asset: ReleaseAsset } {
  const asset = { name: b.meta.asset, size: b.meta.size, url: b.assetApiUrl };
  return {
    asset,
    release: {
      repo: b.meta.repo,
      tag: b.meta.upstreamTag,
      name: b.meta.upstreamTag,
      url: b.meta.upstreamUrl,
      publishedAt: b.meta.publishedAt,
      prerelease: false,
      assets: [asset],
      checksums: { [b.meta.asset]: b.meta.sha256 },
    },
  };
}

/** Bring one game up to date: download + verify the newest build, archive it, and install it if needed. */
export async function syncGame(deps: SyncDeps, lib: Library, game: Game, opts: SyncOptions = {}): Promise<SyncResult> {
  const slug = game.slug;
  const log = (level: SyncLogEntry['level'], message: string) => deps.log({ slug, level, message });
  const result = (outcome: SyncResult['outcome'], message: string, extra: Partial<SyncResult> = {}): SyncResult => {
    log(outcome === 'error' || outcome === 'blocked' ? 'error' : 'info', message);
    return { slug, outcome, message, ...extra };
  };

  if (game.sharesInstall) return result('skipped', `Installed and updated with "${game.sharesInstall}".`);
  if (!game.repo || !game.asset) return result('skipped', 'This entry has no release to install from; see its Notes.');
  if ([game, ...lib.games.filter((g) => g.sharesInstall === slug)].some((g) => deps.isRunning(g.slug))) return result('skipped', 'Running right now; will update next time.');

  const ctx = await pathContext(lib);
  const paths = resolveAll(ctx, game);
  // "Installed?" means the launcher's own files are there (see installProbe), so a sync doesn't download and
  // reinstall the same release every time.
  const { probe, installed: exeExists } = await installProbe(ctx, game);
  // Bulk and automatic syncs never install anything. Reported, not logged: most of a catalog isn't installed.
  if (!exeExists && !opts.install) return { slug, outcome: 'skipped', message: NOT_INSTALLED };
  const mirror = await deps.mirror(lib).catch(() => null);

  // 1. Where does the build come from? Upstream first; your archive if upstream is gone.
  let release: ReleaseInfo;
  let asset: ReleaseAsset;
  let archived: MirroredBuild | undefined;
  try {
    // A discontinued project isn't asked upstream at all: its last build comes from the archive repo.
    if (game.discontinued) throw new Error(`discontinued: ${game.discontinued}`);
    release = await deps.gh.latestRelease(game.repo, opts.force, releaseQuery(game));
    const a = pickAsset(release.assets, game.asset);
    if (!a) {
      // Upstream is there, its newest release just has no file our pattern knows: the project renamed or repackaged
      // its download. Say so instead of quietly reinstalling an archived build as "up to date".
      const files = release.assets.map((x) => x.name).join(', ') || 'none';
      // A release with no Windows file at all (only Linux/Android/macOS builds) is a release we can't use, not a
      // rename: an installed game keeps its build until a Windows one ships.
      if (exeExists && !release.assets.some((x) => /(?:^|[^a-z])win|\.(?:exe|msi)$/i.test(x.name))) {
        return result('skipped', `${release.tag} has no Windows build (its files: ${files}); ${game.installedVersion ?? 'the installed build'} stays until one is released.`);
      }
      return result('error', `${release.tag} has no file matching /${game.asset}/ (its files: ${files}). The project probably renamed or repackaged its download; the catalog entry needs updating.`);
    }
    asset = a;
  } catch (e) {
    if (game.discontinued && exeExists) {
      return result('skipped', `Discontinued (${game.discontinued}). ${game.installedVersion ?? 'The installed build'} stays as it is; no more updates.`);
    }
    const builds = mirror ? await mirror.list(slug).catch(() => []) : [];
    if (!builds[0]) {
      if (game.discontinued) return result('skipped', `Discontinued (${game.discontinued}), so there is no release left to install.`);
      if (!lib.archiveRepo) return result('error', `Couldn't get the latest release: ${withCause(e)}`);
      return result('error', `Upstream unavailable (${withCause(e)}) and no archived copy to fall back on.`);
    }
    archived = builds[0];
    ({ release, asset } = fromMirror(archived));
    if (game.discontinued) log('info', `Discontinued upstream; installing the last archived build ${archived.tag}.`);
    else log('warn', `Upstream unavailable (${(e as Error).message}); using your archived copy ${archived.tag}.`);
  }

  const state = updateState(game.installedVersion, game.installedReleaseDate, release);
  // Some projects swap the zip under the same tag and date (rolling "ci-dev-build" tags); only the hash changes.
  const published = release.checksums[asset.name];
  const rebuilt = state === 'up-to-date' && !!published && !!game.installedSha256 && game.installedSha256 !== published;
  if (rebuilt) log('info', `${release.tag} was re-uploaded with a new build (SHA-256 changed).`);
  const needsInstall = !exeExists || state === 'update-available' || rebuilt;
  if (!needsInstall && state !== 'up-to-date') {
    return result('up-to-date', `Installed version unknown (latest is ${release.tag}). Press Update to reinstall the latest build and track it from then on.`);
  }

  // 2. Make sure a verified local copy exists (this is also the preserved archive).
  // Archived only when the entry allows it and, with an archive list (settings archiveSlugs), when the game is on it.
  const onList = !lib.archiveSlugs || lib.archiveSlugs.includes(slug);
  const dir = localArchiveDir(lib.root, slug, release, game.archive && onList);
  const file = path.join(dir, asset.name);
  const metaFile = path.join(dir, 'release.json');
  const expected = release.checksums[asset.name];

  // Don't re-download a build antivirus already removed on every automatic run; a manual (forced) sync retries it.
  const build = { asset: asset.name, tag: release.tag, publishedAt: release.publishedAt };
  const prior = (await readBlocked(lib.root))[slug];
  if (prior && prior.asset === build.asset && prior.publishedAt === build.publishedAt && !opts.force) {
    return result(
      'skipped',
      `Antivirus removed ${asset.name} on ${prior.at.slice(0, 10)}. Allow it in Windows Security (Protection history), then press Install to retry.`,
    );
  }
  const blocked = async (message: string) => {
    await setBlocked(lib.root, slug, { ...build, at: new Date().toISOString() });
    return result('blocked', message);
  };
  let meta = (await fs.readFile(metaFile, 'utf8').then(JSON.parse, () => null)) as ArchiveMeta | null;
  const haveLocal =
    !!meta &&
    meta.asset === asset.name &&
    (!expected || meta.sha256 === expected) && // an older build re-uploaded under this tag is replaced
    (await fs.stat(file).then((s) => s.size === meta!.size, () => false));
  // The local copy vanished (antivirus usually quarantines it after the fact) but this exact build is already
  // preserved in the archive repo and nothing needs installing: don't fetch it again on every run just to lose it.
  const preservedElsewhere = !!meta?.mirroredTag && meta.asset === asset.name && (!expected || meta.sha256 === expected);
  if (!haveLocal && !needsInstall && preservedElsewhere && !opts.force) {
    return result('up-to-date', `Up to date (${release.tag}). The local copy of ${asset.name} is gone (antivirus?), but it's preserved in ${meta!.mirroredTag}.`, {
      version: release.tag,
      archiveTag: meta!.mirroredTag,
    });
  }
  if (!haveLocal) {
    log('info', `Downloading ${asset.name} (${(asset.size / 1024 ** 2).toFixed(1)} MB) from ${archived ? 'your archive' : game.repo}…`);
    let lastPct = -10;
    try {
      const { sha256, size } = await downloadVerified(asset.url, file, {
        expectedSha256: expected,
        headers: archived && mirror ? mirror.downloadHeaders() : undefined,
        fetchImpl: deps.fetchImpl,
        onProgress: (got, total) => {
          const pct = total ? Math.floor((got / total) * 100) : 0;
          if (pct >= lastPct + 25) {
            lastPct = pct;
            log('info', `Downloading ${asset.name}: ${pct}%`);
          }
        },
      });
      if (!expected) log('warn', `${game.repo} publishes no checksum for ${asset.name}; recorded its SHA-256 (${sha256}) for future checks.`);
      meta = {
        slug,
        repo: release.repo,
        upstreamTag: release.tag,
        upstreamUrl: release.url,
        publishedAt: release.publishedAt,
        asset: asset.name,
        sha256,
        size,
        archivedAt: new Date().toISOString(),
      };
      await fs.writeFile(metaFile, JSON.stringify(meta, null, 2) + '\n', 'utf8');
    } catch (e) {
      if (e instanceof AntivirusBlockedError) return blocked(e.message);
      return result('error', withCause(e));
    }
  } else if (needsInstall) {
    // Re-verify before installing from the cache.
    try {
      if ((await sha256File(file)) !== meta!.sha256) return result('error', `Local archive ${file} no longer matches its recorded SHA-256; delete it and sync again.`);
    } catch (e) {
      return e instanceof AntivirusBlockedError ? blocked(e.message) : result('error', (e as Error).message);
    }
  }

  // 3. Preserve it on your repo (skipped when it came from there).
  let archiveTag: string | undefined = archived?.tag;
  if (!archived && !game.archive) {
    log('info', 'Not archived ("archive": false): kept a local copy outside git only.');
  } else if (!archived && lib.archiveRepo && !onList) {
    log('info', 'Not on your archive list: kept a local copy only.');
  } else if (!archived && lib.archiveRepo) {
    if (!mirror) log('warn', `Can't reach ${lib.archiveRepo}: add a GitHub token that can write to it in Settings. Kept a local copy.`);
    else {
      try {
        const r = await mirror.mirror(file, meta!);
        archiveTag = r.tag;
        if (!r.alreadyArchived) log('info', `Archived to ${lib.archiveRepo} as ${r.tag}.`);
        // Remember it's safe in the Releases archive, so the local copy may be pruned later.
        if (meta!.mirroredTag !== r.tag) {
          meta = { ...meta!, mirroredTag: r.tag };
          await fs.writeFile(metaFile, JSON.stringify(meta, null, 2) + '\n', 'utf8');
        }
      } catch (e) {
        log('warn', `Archiving to ${lib.archiveRepo} failed: ${(e as Error).message}`);
      }
    }
  }

  await pruneLocalBuilds(lib.root, slug, lib.keepLocalBuilds ?? 1, (m) => log('info', m), !!lib.archiveRepo).catch((e: Error) =>
    log('warn', `Couldn't prune old local builds: ${e.message}`),
  );

  // Reality check: games with their own updaters can change behind our back. Trust the exe on disk, not installs.json.
  const fingerprintRel = game.fingerprintPath ?? game.exePath;
  const fingerprintFile = probe.path;
  const currentExe = exeExists ? await sha256File(fingerprintFile).catch(() => undefined) : undefined;
  let replaceExternal = false;
  if (currentExe && game.installedExeSha256 && currentExe !== game.installedExeSha256) {
    let latestExe = meta!.exeSha256;
    if (!latestExe) {
      latestExe = await memberSha256(file, fingerprintRel);
      if (latestExe) {
        meta = { ...meta!, exeSha256: latestExe };
        await fs.writeFile(metaFile, JSON.stringify(meta, null, 2) + '\n', 'utf8');
      }
    }
    if (latestExe === currentExe) {
      await recordInstall(deps.dataDir, slug, {
        installedVersion: release.tag,
        installedReleaseDate: release.publishedAt,
        installedSha256: meta!.sha256,
        installedExeSha256: currentExe,
        externalBuild: undefined,
      });
      return result('up-to-date', `${game.title} updated itself to ${release.tag}; recorded that.`, { version: release.tag, archiveTag });
    }
    if (game.externalBuild !== currentExe) await recordInstall(deps.dataDir, slug, { externalBuild: currentExe });
    if (!opts.force) {
      return result(
        'skipped',
        `The game's files changed outside the launcher (probably its own updater) and don't match ${release.tag}. Left alone; press Install to replace them with ${release.tag}.`,
      );
    }
    replaceExternal = true; // a manual (forced) sync puts the known release back
  }

  if (!needsInstall && !replaceExternal) {
    // Remember which exact build is installed, so later re-uploads and self-updates are noticed.
    const patch: InstallState = {};
    if (!game.installedSha256 && meta) patch.installedSha256 = meta.sha256;
    if (!game.installedExeSha256 && currentExe) patch.installedExeSha256 = currentExe;
    if (Object.keys(patch).length) await recordInstall(deps.dataDir, slug, patch);
    return result('up-to-date', `Up to date (${release.tag}).`, { version: release.tag, archiveTag });
  }

  // 4. Install over the game folder, keeping saves and extracted/generated data.
  try {
    // A release the game runs as it is (its setup exe or its exe is the downloaded file) is never unpacked.
    const isExe = path.extname(asset.name).toLowerCase() === '.exe';
    const assetRe = new RegExp(game.asset!, 'i');
    // (a cmd setup names it by a wildcard: `for %f in (NX2navi-Setup-*.exe) do %f`)
    const globMatches = (arg: string) => {
      const g = arg.replace(/^[("']+|[)"']+$/g, '');
      if (!/\.exe$/i.test(g) || !g.includes('*')) return false;
      return new RegExp(`^${g.split('*').map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*')}$`, 'i').test(asset.name);
    };
    const runsAsset =
      isExe &&
      ([game.setup?.exe, game.exePath].some((p) => !!p && assetRe.test(path.win32.basename(p))) || (game.setup?.args ?? []).some(globMatches));
    const { copied, kept } = await installArchive(file, paths.game.path, game.preserve, runsAsset);
    if (isExe) {
      // A bare installer/program release: drop the superseded versions so a setup that runs "the" installer
      // (e.g. `for %f in (Tool-v*.exe)`) only ever finds the new one.
      const pattern = new RegExp(game.asset!, 'i');
      for (const name of await fs.readdir(paths.game.path).catch(() => [] as string[])) {
        if (name !== asset.name && pattern.test(name)) await fs.rm(path.join(paths.game.path, name), { force: true });
      }
    }
    const installedExe = await sha256File(fingerprintFile).catch(() => undefined);
    await recordInstall(deps.dataDir, slug, {
      installedVersion: release.tag,
      installedReleaseDate: release.publishedAt,
      installedSha256: meta!.sha256,
      installedExeSha256: installedExe,
      externalBuild: undefined,
    });
    if (prior) await setBlocked(lib.root, slug, null);
    // Setups that copy or apply these files into a store game's folder must run again to pick up the update.
    const rerun = exeExists ? [game, ...lib.games.filter((g) => g.sharesInstall === slug)].filter((g) => g.setup) : [];
    for (const g of rerun) await fs.writeFile(setupMarker(ctx, g), `${release.tag}\n`, 'utf8');
    const verb = exeExists ? 'Updated' : 'Installed';
    let message = `${verb} ${release.tag} (${copied} files${kept ? `, kept ${kept} of yours` : ''}).`;
    // A game whose one-time setup builds the exe (from your dump) has none yet: that's expected, Play runs the setup.
    const builtBySetup = !!game.setup || game.roms.some((r) => r.provide?.setup);
    if (!(await exists(paths.exe.path))) message += builtBySetup ? ' Press Play to run its one-time setup.' : ` Warning: ${paths.exe.path} still doesn't exist; check exePath.`;
    if (game.afterUpdate && exeExists) message += ` ${game.afterUpdate}`;
    return result(exeExists ? 'updated' : 'installed', message, { version: release.tag, archiveTag });
  } catch (e) {
    // Real-time protection often acts a moment after the download, so a failed extract may really be a block.
    const avError = await sha256File(file).then(
      () => null,
      (err: Error) => (err instanceof AntivirusBlockedError ? err : null),
    );
    if (avError) {
      // The file is gone or unreadable; don't leave metadata describing an archive we no longer have.
      await fs.rm(dir, { recursive: true, force: true });
      return blocked(avError.message);
    }
    return result('error', `Install failed: ${(e as Error).message}`);
  }
}

/** When a full sync last finished (the launcher's or the nightly CLI's), so opening the launcher can skip a fresh one. */
export const lastSyncFile = (dataDir: string) => path.join(dataDir, 'last-sync.json');

export async function recordSyncFinished(dataDir: string, at = new Date()): Promise<void> {
  await fs.mkdir(dataDir, { recursive: true });
  await fs.writeFile(lastSyncFile(dataDir), JSON.stringify({ finishedAt: at.toISOString() }), 'utf8');
}

export async function lastSyncAt(dataDir: string): Promise<Date | null> {
  const raw = await fs.readFile(lastSyncFile(dataDir), 'utf8').catch(() => null);
  const t = raw ? Date.parse((JSON.parse(raw) as { finishedAt?: string }).finishedAt ?? '') : NaN;
  return Number.isFinite(t) ? new Date(t) : null;
}

/**
 * Runs one sync at a time as a queue of games, one at a time, and keeps a short log for the UI. The queue can be
 * paused, resumed, stopped (the game in progress finishes, the rest is dropped) and have games skipped. It also waits
 * on its own while a game or setup started from the launcher is running, so it never competes with play or a build.
 */
export class SyncRunner {
  private status: SyncStatus = { running: false, log: [], results: [], queue: [], paused: false };
  private current: Promise<SyncResult[]> | null = null;
  private wake: (() => void) | null = null;
  private stoppedEarly = false;
  /** The running sync still takes more games into its queue (false once its queue has run dry). */
  private accepting = false;
  /** Games added to a running sync by their Install button: installed even when that sync only updates. */
  private installSlugs = new Set<string>();

  constructor(
    private readonly deps: Omit<SyncDeps, 'log'>,
    private readonly pollMs = 2000,
    /** Called after a full sync (all games, not a hand-picked few) runs to the end. */
    private readonly onFullSyncDone?: () => Promise<void>,
  ) {}

  get(): SyncStatus {
    return this.status;
  }

  pause(): SyncStatus {
    if (this.status.running) this.status.paused = true;
    return this.status;
  }

  resume(): SyncStatus {
    this.status.paused = false;
    this.wake?.();
    return this.status;
  }

  /** Drop everything still queued; the game being synced right now finishes. */
  stop(): SyncStatus {
    if (this.status.running && this.status.queue?.length) this.stoppedEarly = true;
    this.status.queue = [];
    this.status.paused = false;
    this.wake?.();
    return this.status;
  }

  skip(slug: string): SyncStatus {
    this.status.queue = (this.status.queue ?? []).filter((s) => s !== slug);
    return this.status;
  }

  private waitTick(): Promise<void> {
    return new Promise((resolve) => {
      const t = setTimeout(() => ((this.wake = null), resolve()), this.pollMs);
      this.wake = () => (clearTimeout(t), (this.wake = null), resolve());
    });
  }

  run(opts: SyncOptions = {}): Promise<SyncResult[]> {
    if (this.current) {
      // Games picked while a sync runs (another Install button) join its queue and are installed in turn; once the
      // queue has run dry they start a new sync after this one instead.
      const add = (opts.slugs ?? []).filter((s) => s !== this.status.currentSlug && !this.status.queue?.includes(s));
      if (!add.length) return this.current;
      if (!this.accepting) return this.current.then(() => this.run(opts));
      for (const s of add) {
        this.status.queue!.push(s);
        if (opts.install ?? true) this.installSlugs.add(s);
      }
      // A sync of everything has no slugs (it covers every game); one of picked games lists them all.
      if (this.status.slugs?.length) this.status.slugs = [...new Set([...this.status.slugs, ...add])];
      this.wake?.();
      return this.current;
    }
    this.status = { running: true, startedAt: new Date().toISOString(), log: [], results: [], slugs: opts.slugs, queue: [], paused: false };
    this.stoppedEarly = false;
    this.accepting = true;
    this.installSlugs = new Set();
    const deps: SyncDeps = {
      ...this.deps,
      log: (e) => {
        this.status.log.push({ ...e, at: new Date().toISOString() });
        if (this.status.log.length > 300) this.status.log.shift();
      },
    };
    // Picking games installs them (their Install button); a full sync only updates what is installed.
    const install = opts.install ?? !!opts.slugs?.length;
    this.current = (async () => {
      try {
        const lib = await deps.library();
        // Only games the launcher installs and updates (repo + asset); the rest (emulator tiles made from your ROM
        // folders, store games without a mod, shared installs) have nothing to sync.
        const first = lib.games
          .filter((g) => (opts.slugs?.length ? opts.slugs.includes(g.slug) : g.repo && g.asset && !g.sharesInstall))
          .map((g) => g.slug);
        // (games picked while the library was loading are already waiting in the queue)
        this.status.queue = [...first, ...this.status.queue!.filter((s) => !first.includes(s))];
        while (this.status.queue!.length) {
          // Hold while paused by you, or while something you started from the launcher is running.
          while (this.status.queue!.length && (this.status.paused || deps.anyRunning?.())) {
            this.status.waiting = this.status.paused ? 'paused' : 'game-running';
            await this.waitTick();
          }
          this.status.waiting = undefined;
          const slug = this.status.queue!.shift();
          if (!slug) break;
          const game = lib.games.find((g) => g.slug === slug);
          if (!game) continue;
          this.status.currentSlug = slug;
          this.status.results.push(await syncGame(deps, lib, game, { ...opts, install: install || this.installSlugs.has(slug) }));
          this.status.currentSlug = undefined;
        }
        this.accepting = false;
        if (!opts.slugs?.length && !this.stoppedEarly) await this.onFullSyncDone?.().catch(() => {});
      } catch (e) {
        deps.log({ level: 'error', message: (e as Error).message });
      } finally {
        this.accepting = false;
        this.status.running = false;
        this.status.paused = false;
        this.status.waiting = undefined;
        this.status.currentSlug = undefined;
        this.status.queue = [];
        this.status.finishedAt = new Date().toISOString();
        this.current = null;
      }
      return this.status.results;
    })();
    return this.current;
  }
}
