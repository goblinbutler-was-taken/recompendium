import fs from 'node:fs/promises';
import path from 'node:path';
import fastifyStatic from '@fastify/static';
import Fastify, { type FastifyInstance, type FastifyReply } from 'fastify';
import type {
  ConfigResponse,
  DiskInfo,
  GameView,
  VariantStats,
  GitHubStatus,
  LibraryResponse,
  PathStatus,
  Section,
  SetupInfo,
  SettingsPatch,
  UpdateBlocker,
  UpdateStatus,
  VerifyResult,
} from '../shared/api.js';
import { CatalogGame, type Game, type Library } from '../shared/schema.js';
import { backupSaves, listSaveBackups } from './backups.js';
import { ConfigValidationError, listBackups, parseConfig, restoreBackup, saveConfig } from './configs.js';
import { openInExplorer } from './explorer.js';
import { ArtFetcher, imageType, loadArtSources } from './art.js';
import { CACHE_TTL_MS, GitHubBudget, GitHubClient, USER_AGENT, parseChecksums, releaseQuery, updateState } from './github.js';
import { RomLibrary, dropEmulatorMarkers, gameSetupPending, isDkbRecomp, isQuickSetup, matchRom, planRoms, setupMarker, wrongDump, type RomFile } from './roms.js';
import { SyncRunner, defaultMirror, installProbe, type SyncDeps } from './sync.js';
import { LocateError, buildFile, linkedBuild, locatable, locateBuild, unlinkBuild } from './locate.js';
import { LibraryError, loadCatalog, loadResolvedLibrary, mergeMyGames } from './library.js';
import { NotAPackError, installPack } from './packs.js';
import { defaultGamesDir as suggestedGamesDir } from './locations.js';
import { expandForGame, resolveAll, resolveGamePath, type ResolvedPath } from './paths.js';
import { ProcessManager } from './processes.js';
import { StateStore } from './state.js';
import { storeLocator, type Installs } from './stores.js';
import { autoGames, romDirsOf } from './emulated.js';
import { envTokens, looksLikeToken, type TokenStore } from './tokens.js';
import { UserDataError, forgetInstalls, readSettings, recordInstall, upsertMyGame, writeSettings } from './userdata.js';
import { planUninstall, runUninstall } from './uninstall.js';
import { decideRadar, readRadar } from './radar.js';
import type { RadarStatus } from '../shared/api.js';
import { catalogInfo, refreshOnlineCatalog, usableOnlineCatalog } from './catalogOnline.js';
import { inspectExe } from './wizard.js';
import { UpdateActivity } from './updateActivity.js';

declare module 'fastify' {
  interface FastifyInstance {
    updateActivity: UpdateActivity;
  }
}

export interface AppOptions {
  /** The catalog (catalog/games.json): only ever read. */
  catalogFile: string;
  /** Your data folder: settings.json, installs.json, state.json, my-games.json, caches, art. */
  dataDir: string;
  webDir?: string;
  /** The port the server listens on (the Host check follows the real one once it listens). */
  port?: number;
  /** Wins over settings.json's gamesDir (RECOMPENDIUM_GAMES_DIR). */
  gamesDirOverride?: string;
  /** A portable copy (portable.txt next to the exe): its games folder is fixed, and first run only asks for ROM folders. */
  portable?: boolean;
  /** Suggested on first run and used until one is chosen. Default: \Recompendium\Games on this app's drive. */
  defaultGamesDir?: string;
  /** Fill in missing artwork on startup. Off in tests. */
  fetchArtOnStart?: boolean;
  /** The optional GitHub token (the app keeps it encrypted). Default: GITHUB_TOKEN only. */
  tokens?: TokenStore;
  /** Also accept requests through the Vite dev server (npm run dev). */
  devServer?: boolean;
  /** Write the server's warnings and errors here instead of stdout. */
  logFile?: string;
  version?: string;
  /** For tests: replaces the archive mirror (settings.json archiveRepo + token). */
  mirror?: SyncDeps['mirror'];
  /** For tests: replaces fetch for GitHub and art lookups. */
  fetchImpl?: typeof fetch;
  /**
   * Keep the catalog current from the project's public repo (see catalogOnline.ts): the app turns this on unless the
   * catalog was set by hand (RECOMPENDIUM_CATALOG, a portable catalog.json). Off in tests unless asked for.
   */
  onlineCatalog?: boolean;
}

class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

const exists = (p: string) => fs.stat(p).then(() => true, () => false);

async function status(r: ResolvedPath): Promise<PathStatus> {
  return { path: r.path, exists: r.missingVars.length === 0 && (await exists(r.path)), missingVars: r.missingVars };
}

/** An absolute Windows folder path (drive or UNC), normalized. */
function absoluteDir(p: unknown, what: string): string {
  if (typeof p !== 'string' || !p.trim()) throw new HttpError(400, `${what} is empty`);
  const dir = path.win32.normalize(p.trim().replace(/^"|"$/g, ''));
  if (!/^([a-zA-Z]:\\|\\\\[^\\]+\\[^\\]+)/.test(dir)) throw new HttpError(400, `${what} must be a full path like D:\\Games (got "${p}")`);
  return dir.length > 3 ? dir.replace(/\\+$/, '') : dir;
}

const CSP = "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'";

export async function buildApp(opts: AppOptions): Promise<FastifyInstance> {
  const app = Fastify({ logger: opts.logFile ? { level: 'warn', file: opts.logFile } : { level: 'warn' } });
  const tokens = opts.tokens ?? envTokens;
  const version = opts.version ?? process.env.npm_package_version ?? 'dev';
  const defaultGamesDir = opts.defaultGamesDir ?? suggestedGamesDir();
  const state = new StateStore(path.join(opts.dataDir, 'state.json'));
  await state.load();
  const procs = new ProcessManager(state);
  const budget = new GitHubBudget();
  const gh = new GitHubClient(path.join(opts.dataDir, 'github-cache.json'), opts.fetchImpl, Date.now, () => tokens.get(), budget);
  const sync = new SyncRunner({
    dataDir: opts.dataDir,
    library: () => library(),
    gh,
    mirror: opts.mirror ?? ((lib) => defaultMirror(lib, () => tokens.get())),
    isRunning: (slug) => !!procs.info(slug),
    anyRunning: () => procs.anyRunning(),
  });
  const updateActivity = new UpdateActivity(() => {
    const active: UpdateBlocker[] = procs.updateBlockers();
    if (sync.get().running) active.push('sync');
    return active;
  });
  app.decorate('updateActivity', updateActivity);

  const updateInProgress = () => new HttpError(409, 'Recompendium is restarting to install an update.');
  function during<T, R>(task: Parameters<UpdateActivity['begin']>[0], handler: (req: T) => Promise<R>) {
    return async (req: T): Promise<R> => {
      const end = updateActivity.begin(task);
      if (!end) throw updateInProgress();
      try {
        return await handler(req);
      } finally {
        end();
      }
    };
  }

  // The catalog the library reads: the online copy once there is a good one, else the bundled (or hand-set) file.
  let onlineCatalog = opts.onlineCatalog ? await usableOnlineCatalog(opts.dataDir) : null;
  const catalogPath = () => onlineCatalog?.file ?? opts.catalogFile;
  const refreshCatalog = async () => {
    const outcome = await refreshOnlineCatalog(opts.dataDir, opts.fetchImpl ?? fetch);
    if (outcome === 'updated') onlineCatalog = await usableOnlineCatalog(opts.dataDir);
    return outcome;
  };
  if (opts.onlineCatalog) {
    const first = setTimeout(() => void refreshCatalog().catch(() => {}), 5_000);
    const every = setInterval(() => void refreshCatalog().catch(() => {}), 6 * 3600_000);
    app.addHook('onClose', async () => {
      clearTimeout(first);
      clearInterval(every);
    });
  }

  // Your dumps: identified by hash / header / name and handed to games at launch.
  const roms = new RomLibrary(path.join(opts.dataDir, 'rom-index.json'));
  const romDirOf = (lib: Library) => path.win32.join(lib.root, '_roms');

  // Box art and screenshots are downloaded into the data folder: art\<slug>.png and art\<slug>-snap.png.
  const artDir = path.join(opts.dataDir, 'art');
  const art = new ArtFetcher(artDir, path.join(opts.dataDir, 'art-index'), opts.fetchImpl, () => tokens.get(), true, budget, () =>
    loadArtSources(path.join(path.dirname(opts.catalogFile), 'art.json'), opts.fetchImpl),
  );
  const existing = async (p: string) => ((await exists(p)) ? p : undefined);
  // An explicit coverImage wins over fetched box art.
  const coverFile = async (game: Game, explicit?: string) =>
    (explicit && game.coverImage ? await existing(explicit) : undefined) ?? (await existing(ArtFetcher.fileFor(artDir, game.slug, 'boxart')));
  const artInfo = async (game: Game, explicit?: string) => {
    const mtime = (p?: string) => (p ? fs.stat(p).then((s) => s.mtimeMs, () => 0) : Promise.resolve(0));
    const cover = await coverFile(game, explicit);
    const snap = await existing(ArtFetcher.fileFor(artDir, game.slug, 'snap'));
    // Changes whenever art is replaced, so the UI can bust the browser cache.
    return { hasCover: !!cover, hasSnap: !!snap, artStamp: Math.round((await mtime(cover)) + (await mtime(snap))) };
  };

  /** No games folder chosen yet (settings.json has no gamesDir): the UI shows its first-run setup. */
  // A portable copy has its games folder already, but still shows first run once (no settings.json yet) for ROM folders.
  const needsSetup = async () => {
    const s = await readSettings(opts.dataDir).catch(() => null);
    return opts.portable ? !s : !opts.gamesDirOverride && !s?.gamesDir;
  };

  const githubStatus = async (): Promise<GitHubStatus> => ({
    hasToken: await gh.hasToken(),
    canSaveToken: tokens.canSave,
    limited: budget.limited(),
    resetAt: budget.limited() ? budget.resetAt?.toISOString() : undefined,
  });

  if (opts.fetchArtOnStart) {
    // Fill in missing art once per start, starred games first; cheap when everything is already there.
    const first = setTimeout(() => void library().then((lib) => art.fetchAll(lib.games.toSorted((a, b) => Number(state.isFavorite(b.slug)) - Number(state.isFavorite(a.slug)))), () => {}), 2_000);
    app.addHook('onClose', async () => {
      clearTimeout(first);
    });
  }

  // The port actually listened on (a free one is picked when the preferred port is taken).
  const listenPort = () => {
    const a = app.server.address();
    return a && typeof a === 'object' ? a.port : (opts.port ?? 43170);
  };
  const hostAllowed = (host: string) => {
    const port = listenPort();
    if (host === `127.0.0.1:${port}` || host === `localhost:${port}`) return true;
    return !!opts.devServer && (host === '127.0.0.1:5173' || host === 'localhost:5173');
  };

  // Defend the localhost API against other websites: reject foreign Host headers (DNS rebinding) and
  // require a custom header on writes, which a cross-origin page can't send without a CORS preflight we never approve.
  app.addHook('onRequest', async (req, reply) => {
    if (!req.url.startsWith('/api/')) return;
    if (!hostAllowed(req.headers.host ?? '')) return reply.code(403).send({ error: 'Forbidden host' });
    if (req.method !== 'GET' && req.headers['x-recompendium'] !== '1') {
      return reply.code(403).send({ error: 'Missing X-Recompendium header' });
    }
  });
  app.addHook('onSend', async (_req, reply, payload) => {
    if (String(reply.getHeader('content-type') ?? '').startsWith('text/html')) reply.header('Content-Security-Policy', CSP);
    return payload;
  });

  app.setErrorHandler((err: Error & { statusCode?: number }, _req, reply) => {
    if (err instanceof HttpError) return reply.code(err.status).send({ error: err.message });
    if (err instanceof ConfigValidationError) return reply.code(422).send({ error: err.message });
    if (err instanceof LibraryError || err instanceof UserDataError) return reply.code(422).send({ error: err.message, issues: err.issues });
    const code = err.statusCode && err.statusCode < 500 ? err.statusCode : 500;
    if (code === 500) app.log.error(err);
    return reply.code(code).send({ error: err.message });
  });

  // Where store-bought games are installed, per loaded library (for %GameInstall%).
  const installsOf = new WeakMap<Library, Installs>();
  const autoSlugs = new Set<string>();
  let markersCleaned = false;
  async function library(): Promise<Library> {
    const lib = await loadResolvedLibrary(catalogPath(), opts.dataDir, { gamesDir: opts.gamesDirOverride, defaultGamesDir });
    installsOf.set(lib, await storeLocator.locate(lib.games));
    // Emulated consoles: a tile for every unclaimed dump in their folders (never stored).
    if (lib.emulated.length) {
      const auto = autoGames(lib, await roms.scan(romDirsOf(lib)));
      for (const g of auto.games) autoSlugs.add(g.slug);
      lib.games.push(...auto.games);
    }
    if (!markersCleaned) {
      markersCleaned = true;
      await dropEmulatorMarkers({ root: lib.root, installs: installsOf.get(lib) }, lib.games);
    }
    return lib;
  }
  const ctxOf = (lib: Library) => ({ root: lib.root, installs: installsOf.get(lib) });
  const backupsDirOf = (lib: Library) =>
    lib.backupsDir ? resolveGamePath(ctxOf(lib), '_backups', lib.backupsDir).path : path.win32.join(lib.root, '_backups');

  /**
   * Which page a tile belongs on: emulators and everything launched through one (automatic ROM tiles, games that
   * share an emulator's install) on Emulation; store-bought PC games on PC + mods; ports on Recomps.
   */
  function sectionOf(lib: Library, game: Game, depth = 0): Section {
    if (autoSlugs.has(game.slug) || game.kind === 'emulator' || game.kind === 'emulated' || lib.emulated.some((e) => e.emulator === game.slug)) return 'emulation';
    const owner = game.sharesInstall && depth < 3 ? lib.games.find((g) => g.slug === game.sharesInstall) : undefined;
    if (owner) return sectionOf(lib, owner, depth + 1);
    if (game.kind === 'pc' || game.store) return 'pc';
    return 'recomps';
  }

  /** The ports of one game (`alternativeTo`), the main entry first. */
  function portsOf(lib: Library, game: Game): { main: Game; all: Game[] } | undefined {
    const main = lib.games.find((g) => g.slug === (game.alternativeTo ?? game.slug) && !g.alternativeTo);
    if (!main) return undefined;
    const all = [main, ...lib.games.filter((g) => g.alternativeTo === main.slug)];
    return all.length < 2 ? undefined : { main, all };
  }

  /** The ports of one game, labelled by the port's name from "Game (Port)", for its page to compare. */
  async function variantsOf(lib: Library, game: Game): Promise<Pick<GameView, 'variants' | 'variantOf'>> {
    const ports = portsOf(lib, game);
    if (!ports) return {};
    const label = (g: Game) => /\(([^()]+)\)\s*$/.exec(g.title)?.[1] ?? g.title;
    const variants = await Promise.all(
      ports.all.map(async (g) => ({
        slug: g.slug,
        label: label(g),
        pitch: g.pitch,
        recommended: g.slug === ports.main.slug,
        installed: await isInstalled(lib, g).catch(() => false),
        repo: g.repo && !g.source ? g.repo : undefined,
      })),
    );
    return { variants, variantOf: game.slug === ports.main.slug ? undefined : ports.main.slug };
  }

  async function findGame(slug: string) {
    const lib = await library();
    const game = lib.games.find((g) => g.slug === slug);
    if (!game) throw new HttpError(404, `No game with slug "${slug}"`);
    return { lib, game, paths: resolveAll(ctxOf(lib), game) };
  }

  const isInstalled = async (lib: Library, game: Game) => !(game.store && !installsOf.get(lib)?.[game.slug]) && (await installProbe(ctxOf(lib), game)).installed;

  /**
   * Recompendium can install it right now: it downloads from a release (its own, or the game whose install it shares),
   * isn't discontinued, isn't a tile made from a ROM in your folders, and, for a Steam/GOG game, the game itself is
   * installed (only the mod comes from here). The Store lists the others too, with a badge that says why.
   */
  function installableHere(lib: Library, game: Game, storeMissing: boolean): boolean {
    if (game.discontinued || autoSlugs.has(game.slug) || storeMissing) return false;
    const owner = game.sharesInstall ? lib.games.find((g) => g.slug === game.sharesInstall) : game;
    return !!(owner?.repo && owner.asset && !owner.discontinued);
  }

  async function view(lib: Library, game: Game, romFiles: RomFile[] = []): Promise<GameView> {
    const r = resolveAll(ctxOf(lib), game);
    const romStatus = await Promise.all(
      game.roms.map(async (spec) => {
        const m = matchRom(spec, romFiles);
        const wrong = m ? undefined : wrongDump(spec, romFiles);
        const unless = spec.provide?.unless;
        const setupUnless = spec.provide?.setup?.unless;
        const setupDone = setupUnless ? await exists(resolveGamePath(ctxOf(lib), game, setupUnless).path) : false;
        return {
          setupDone,
          label: spec.label,
          match: m ? { rel: m.file.rel, how: m.how, headerId: m.file.headerId, format: m.file.format } : undefined,
          wrong: wrong ? { rel: wrong.rel, headerId: wrong.headerId } : undefined,
          imported: unless ? await exists(resolveGamePath(ctxOf(lib), game, unless).path) : false,
          provide: spec.provide,
        };
      }),
    );
    const opt = async (p?: ResolvedPath) => (p ? status(p) : undefined);
    const [exe, workingDir, gameDir, saves, mods, logs] = await Promise.all([
      status(r.exe),
      status(r.workingDir),
      status(r.game),
      opt(r.saves),
      opt(r.mods),
      opt(r.logs),
    ]);
    const configs = await Promise.all(
      game.configFiles.map(async (c) => ({ label: c.label, format: c.format, path: await status(resolveGamePath(ctxOf(lib), game, c.path)) })),
    );
    const problems: string[] = [];
    const missingVars = new Set([exe, workingDir, saves, mods, logs, ...configs.map((c) => c.path)].flatMap((p) => p?.missingVars ?? []));
    if (missingVars.size) problems.push(`Unknown environment variable(s): ${[...missingVars].map((v) => `%${v}%`).join(', ')}`);
    // Games built on your PC (e.g. from your disc) have no exe until their one-time setup has run.
    const storeMissing = !!game.store && !installsOf.get(lib)?.[game.slug];
    // A quick step on a game that's there already isn't worth a "Set up": Play runs it and starts the game.
    const pending = (await gameSetupPending(ctxOf(lib), game)) && !(exe.exists && isQuickSetup(game));
    const needsSetup = !storeMissing && (pending || (!exe.exists && romStatus.some((s) => s.provide?.setup && !s.imported && !s.setupDone)));
    const built = buildFile(ctxOf(lib), game);
    // A kit that builds the game by hand (no setup step the launcher can run): installed once its fingerprint file
    // is there, playable once the build has made the exe.
    const kitInstalled = !!game.fingerprintPath && !game.store && (await status(resolveGamePath(ctxOf(lib), game, game.fingerprintPath))).exists;
    const needsBuild = !exe.exists && !needsSetup && kitInstalled;
    const installed = !storeMissing && (await installProbe(ctxOf(lib), game)).installed;
    if (storeMissing) problems.push(`Needs the game itself: install it from ${game.store!.steam ? 'Steam' : 'GOG'} first, then come back here.`);
    else if (needsBuild) problems.push('Installed, but the game isn\'t built yet: follow the build steps in Notes once, then Play works.');
    // A game that isn't installed yet just shows its Install button; a missing exe is only a problem once it is.
    else if (!exe.exists && !needsSetup && installed) problems.push(`Executable not found: ${exe.path}`);
    else if (!workingDir.exists && !needsSetup && installed) problems.push(`Working folder not found: ${workingDir.path}`);
    return {
      game,
      paths: { exe, workingDir, game: gameDir, saves, mods, logs },
      configs,
      ...(await artInfo(game, r.cover?.path)),
      canSync: !!(game.repo && game.asset),
      installable: installableHere(lib, game, storeMissing),
      sharedWith: game.sharesInstall && lib.games.find((g) => g.slug === game.sharesInstall)?.title,
      ...(await variantsOf(lib, game)),
      roms: romStatus,
      needsSetup,
      setupAgain: needsSetup && !!built && (await exists(built)),
      // Not for tiles made from a ROM, or a game that shares another one's install (that one's page has it).
      locate: needsSetup && !game.sharesInstall ? await locatable(ctxOf(lib), game) : undefined,
      linked: game.sharesInstall ? undefined : await linkedBuild(ctxOf(lib), game),
      needsBuild,
      auto: autoSlugs.has(game.slug),
      inCatalog: lib.catalogSlugs?.includes(game.slug) ?? false,
      section: sectionOf(lib, game),
      problems,
      stats: state.stats(game.slug),
      running: procs.info(game.slug),
      lastSetup: procs.lastSetup(game.slug),
      installed,
      favorite: state.isFavorite(game.slug),
    };
  }

  app.get('/api/library', async (): Promise<LibraryResponse> => {
    const base = { catalogFile: catalogPath(), dataDir: opts.dataDir, needsSetup: await needsSetup(), github: await githubStatus() };
    try {
      const lib = await library();
      const romFiles = await roms.scan(romDirsOf(lib));
      return {
        ...base,
        root: lib.root,
        backupsDir: backupsDirOf(lib),
        romDir: romDirOf(lib),
        archiveRepo: lib.archiveRepo,
        autoUpdate: lib.autoUpdate,
        games: await Promise.all(lib.games.map((g) => view(lib, g, romFiles))),
      };
    } catch (e) {
      if (!(e instanceof LibraryError)) throw e;
      return { ...base, root: '', backupsDir: '', games: [], error: { message: e.message, issues: e.issues } };
    }
  });

  // First-run setup and Settings.
  async function setupInfo(): Promise<SetupInfo> {
    const s = await readSettings(opts.dataDir).catch(() => null);
    return {
      needsSetup: await needsSetup(),
      defaultGamesDir,
      dataDir: opts.dataDir,
      settings: {
        gamesDir: opts.gamesDirOverride ?? s?.gamesDir,
        romDirs: s?.romDirs ?? [],
        autoUpdate: s?.autoUpdate ?? true,
        autoCheckAppUpdates: s?.autoCheckAppUpdates ?? true,
      },
      gamesDirFixed: !!opts.gamesDirOverride,
      github: await githubStatus(),
      version,
    };
  }
  app.get('/api/setup', setupInfo);

  app.put<{ Body: SettingsPatch | undefined }>('/api/settings', during('settings', async (req) => {
    const body = req.body ?? {};
    const patch: Record<string, unknown> = {};
    // (A fixed games folder, portable or RECOMPENDIUM_GAMES_DIR, isn't stored: it would only mislead later.)
    if (body.gamesDir !== undefined && !opts.gamesDirOverride) {
      const dir = absoluteDir(body.gamesDir, 'The games folder');
      // Made now, so a folder that can't be created (no such drive, no permission) is reported here and not at install time.
      await fs.mkdir(dir, { recursive: true }).catch((e: Error) => {
        throw new HttpError(400, `Can't use ${dir} as the games folder: ${e.message}`);
      });
      patch.gamesDir = dir;
    }
    if (body.romDirs !== undefined) {
      if (!Array.isArray(body.romDirs)) throw new HttpError(400, 'romDirs must be a list of folders');
      const dirs = body.romDirs.map((d) => absoluteDir(d, 'A ROM folder'));
      patch.romDirs = dirs.filter((d, i) => dirs.findIndex((x) => x.toLowerCase() === d.toLowerCase()) === i);
    }
    if (body.autoUpdate !== undefined) {
      if (typeof body.autoUpdate !== 'boolean') throw new HttpError(400, 'autoUpdate must be true or false');
      patch.autoUpdate = body.autoUpdate;
    }
    if (body.autoCheckAppUpdates !== undefined) {
      if (typeof body.autoCheckAppUpdates !== 'boolean') throw new HttpError(400, 'autoCheckAppUpdates must be true or false');
      patch.autoCheckAppUpdates = body.autoCheckAppUpdates;
    }
    await writeSettings(opts.dataDir, patch);
    return setupInfo();
  }));

  app.put<{ Body: { token?: unknown } | undefined }>('/api/settings/token', async (req) => {
    const raw = req.body?.token;
    if (raw === null || raw === '') {
      await tokens.set(null);
      return { ok: true, github: await githubStatus() };
    }
    if (typeof raw !== 'string' || !looksLikeToken(raw.trim())) throw new HttpError(400, "That doesn't look like a GitHub token (they start with ghp_ or github_pat_).");
    const token = raw.trim();
    // Ask GitHub before saving, so a typo is caught here. /rate_limit doesn't count against the limit.
    let warning: string | undefined;
    try {
      const res = await (opts.fetchImpl ?? fetch)('https://api.github.com/rate_limit', {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'User-Agent': USER_AGENT },
      });
      if (res.status === 401) throw new HttpError(400, "GitHub didn't accept that token. Check that it was copied whole and hasn't expired.");
      if (!res.ok) warning = `GitHub answered ${res.status}; the token was saved anyway.`;
    } catch (e) {
      if (e instanceof HttpError) throw e;
      warning = `Couldn't reach GitHub to check the token (${(e as Error).message}); it was saved anyway.`;
    }
    await tokens.set(token);
    return { ok: true, warning, github: await githubStatus() };
  });

  app.get<{ Querystring: { path?: string } }>('/api/disk', async (req): Promise<DiskInfo> => {
    const dir = absoluteDir(req.query.path, 'The folder');
    // Free space is the drive's: ask the nearest folder that exists.
    let probe = dir;
    while (!(await exists(probe)) && path.win32.dirname(probe) !== probe) probe = path.win32.dirname(probe);
    const st = await fs.statfs(probe).catch(() => null);
    return {
      path: dir,
      exists: probe === dir,
      freeBytes: st ? st.bavail * st.bsize : undefined,
      totalBytes: st ? st.blocks * st.bsize : undefined,
    };
  });

  /** `versioned`: the URL carries the art's stamp (?v=), which changes with the image, so the browser may keep it for good. */
  const sendImage = async (reply: FastifyReply, file: string, versioned = false) => {
    const buf = await fs.readFile(file);
    // Fetched art keeps a .png name even when it's a JPEG/WebP (e.g. Wikipedia covers), so trust the bytes first.
    const ext = path.extname(file).toLowerCase();
    const type = imageType(buf) ?? { '.gif': 'image/gif' }[ext];
    if (!type) throw new HttpError(415, `Unsupported image type ${ext}`);
    return reply.type(type).header('Cache-Control', versioned ? 'public, max-age=31536000, immutable' : 'no-cache').send(buf);
  };

  // Art requests come in dozens at a time (a page of tiles, a folder's collage): they share one library load for a few
  // seconds instead of each reloading the catalog and rescanning the ROM folders.
  let artLib: { at: number; lib: Promise<Library> } | null = null;
  const libraryForArt = () => {
    if (!artLib || Date.now() - artLib.at > 15_000) artLib = { at: Date.now(), lib: library() };
    return artLib.lib;
  };

  app.get<{ Params: { slug: string; kind: string }; Querystring: { v?: string } }>('/api/games/:slug/art/:kind', async (req, reply) => {
    const lib = await libraryForArt().catch(() => ((artLib = null), library()));
    const game = lib.games.find((g) => g.slug === req.params.slug);
    if (!game) throw new HttpError(404, `No game with slug "${req.params.slug}"`);
    const paths = resolveAll(ctxOf(lib), game);
    const kind = req.params.kind;
    if (kind !== 'cover' && kind !== 'snap') throw new HttpError(404, 'Unknown art kind');
    const file = kind === 'cover' ? await coverFile(game, paths.cover?.path) : await existing(ArtFetcher.fileFor(artDir, game.slug, 'snap'));
    if (!file) throw new HttpError(404, `No ${kind} image`);
    return sendImage(reply, file, !!req.query.v);
  });

  // Game packs: a .zip with one game's folder (see packs.ts), installed from a file the user picked or dropped.
  app.post<{ Body: { path?: unknown } | undefined }>('/api/packs', during('setup', async (req) => {
    const zip = req.body?.path;
    if (typeof zip !== 'string' || !path.win32.isAbsolute(zip)) throw new HttpError(400, 'path must be the full path of a .zip');
    if (!(await exists(zip))) throw new HttpError(404, `${zip} doesn't exist`);
    const lib = await library();
    try {
      const r = await installPack(zip, lib.root, opts.dataDir, lib.games);
      const title = (await library()).games.find((g) => g.slug === r.slug)?.title ?? r.slug;
      return { ...r, title };
    } catch (e) {
      if (e instanceof NotAPackError) throw new HttpError(415, e.message);
      throw e;
    }
  }));

  app.post<{ Body: { slugs?: string[]; force?: boolean } | undefined }>('/api/art', async (req) => {
    const lib = await library();
    const games = lib.games.filter((g) => !req.body?.slugs?.length || req.body.slugs.includes(g.slug));
    return art.fetchAll(games, req.body?.force);
  });

  app.post<{ Params: { slug: string } }>('/api/games/:slug/launch', during('launch', async (req) => {
    const { lib, game, paths } = await findGame(req.params.slug);
    const args = game.args.map((a) => expandForGame(ctxOf(lib), game, a).value);
    if (paths.exe.missingVars.length) throw new HttpError(400, `Unknown env var %${paths.exe.missingVars[0]}% in exePath`);
    // Hand the game its dump from the ROM folders (args / copy / env), or run its one-time importer first.
    let plan = await planRoms(ctxOf(lib), game, await roms.scan(romDirsOf(lib)));
    // A game-level setup that's a hidden cmd one-liner (make a portable folder, copy a fix in) usually finishes in a
    // moment: wait for it and start the game in the same Play. Longer ones (installers) keep running on their own.
    const setupNotes: string[] = [];
    if (plan.setup?.gameLevel && isQuickSetup(game)) {
      const outcome = await procs.runQuickSetup(plan.setup.exe, plan.setup.args, paths.game.path, 20_000);
      if (outcome === 'done') {
        await fs.rm(setupMarker(ctxOf(lib), game), { force: true });
        setupNotes.push(`Ran ${game.title}'s one-time setup first.`);
        plan = await planRoms(ctxOf(lib), game, await roms.scan(romDirsOf(lib)));
      } else if (outcome === 'running') {
        return { notes: [`${game.title}'s one-time setup is still running (it may be waiting for you). Press Play again when it finishes.`] };
      }
    }
    // A game built by its setup has no exe until that has run; setup itself runs from the game folder.
    const cwd = plan.setup && !(await exists(paths.workingDir.path)) ? paths.game.path : paths.workingDir.path;
    if (!plan.setup && !(await exists(paths.exe.path))) {
      // Most often a game whose setup builds the exe from a dump that isn't in the ROM folder yet.
      throw new HttpError(400, plan.notes.length ? plan.notes.join(' ') : `Executable not found: ${paths.exe.path}`);
    }
    if (!(await exists(cwd))) throw new HttpError(400, `Working folder not found: ${cwd}`);
    const env = {
      ...Object.fromEntries(Object.entries(game.env).map(([k, v]) => [k, expandForGame(ctxOf(lib), game, v).value])),
      ...plan.env,
    };
    try {
      const info = plan.setup
        ? await procs.launch(game.slug, plan.setup.exe, plan.setup.args, cwd, env, { title: game.title })
        : await procs.launch(game.slug, paths.exe.path, [...args, ...plan.args], cwd, env);
      if (isDkbRecomp(game) ? !plan.setup : plan.setup?.gameLevel) {
        await fs.rm(setupMarker(ctxOf(lib), game), { force: true });
      }
      // A setup run gets one clear message (the UI shows it) instead of "First run: … setup starts" notes.
      const notes = plan.setup ? [...setupNotes, ...plan.notes.filter((n) => !n.startsWith('First run:'))] : [...setupNotes, ...plan.notes];
      return { ...info, notes };
    } catch (e) {
      throw new HttpError(500, `Could not start ${game.title}: ${(e as Error).message}`);
    }
  }));

  app.get('/api/roms', async () => {
    const lib = await library();
    return { dir: romDirOf(lib), files: await roms.scan(romDirsOf(lib)) };
  });

  app.post<{ Params: { slug: string }; Body: { favorite?: unknown } | undefined }>('/api/games/:slug/favorite', async (req) => {
    const favorite = req.body?.favorite;
    if (typeof favorite !== 'boolean') throw new HttpError(400, 'favorite must be true or false');
    const { game } = await findGame(req.params.slug);
    await state.setFavorite(game.slug, favorite);
    return { ok: true, favorite };
  });

  // Stars and the newest release of each port of a game, for its page's comparison. Cached (6 h), and skipped when
  // the request budget runs low, so a field can come back empty.
  app.get<{ Params: { slug: string } }>('/api/games/:slug/variants', async (req): Promise<VariantStats[]> => {
    const { lib, game } = await findGame(req.params.slug);
    const ports = portsOf(lib, game);
    if (!ports) return [];
    return Promise.all(
      ports.all.map(async (g): Promise<VariantStats> => {
        if (!g.repo || !g.asset) return { slug: g.slug };
        const [stats, rel] = await Promise.all([
          g.source ? undefined : gh.repoStats(g.repo),
          gh.latestRelease(g.repo, false, releaseQuery(g)).catch(() => gh.peek(g.repo!, releaseQuery(g))),
        ]);
        return {
          slug: g.slug,
          stars: stats?.stars,
          release: rel ? { tag: rel.tag, date: rel.publishedAt, prerelease: rel.prerelease } : undefined,
        };
      }),
    );
  });

  app.post<{ Params: { slug: string } }>('/api/games/:slug/kill', async (req) => {
    await procs.kill(req.params.slug);
    return { ok: true };
  });

  app.post('/api/open-roms', async () => {
    const dir = romDirOf(await library());
    await fs.mkdir(dir, { recursive: true });
    await openInExplorer(dir);
    return { ok: true, path: dir };
  });

  const folderKinds = ['saves', 'mods', 'logs', 'game', 'exe'] as const;
  app.post<{ Params: { slug: string }; Body: { kind: string } }>('/api/games/:slug/open', async (req) => {
    const { paths } = await findGame(req.params.slug);
    const kind = req.body?.kind as (typeof folderKinds)[number];
    if (!folderKinds.includes(kind)) throw new HttpError(400, `kind must be one of ${folderKinds.join(', ')}`);
    const target = kind === 'exe' ? paths.workingDir : paths[kind];
    if (!target) throw new HttpError(400, `No ${kind} folder is known for this game`);
    await openInExplorer(target.path).catch((e: Error) => {
      throw new HttpError(404, e.message);
    });
    return { ok: true, path: target.path };
  });

  async function configTarget(slug: string, index: string) {
    const { lib, game } = await findGame(slug);
    const cfg = game.configFiles[Number(index)];
    if (!cfg) throw new HttpError(404, `No config file #${index} for ${slug}`);
    const resolved = resolveGamePath(ctxOf(lib), game, cfg.path);
    if (resolved.missingVars.length) throw new HttpError(400, `Unknown env var %${resolved.missingVars[0]}% in ${cfg.path}`);
    return { cfg, file: resolved.path };
  }

  app.get<{ Params: { slug: string; i: string } }>('/api/games/:slug/configs/:i', async (req): Promise<ConfigResponse> => {
    const { cfg, file } = await configTarget(req.params.slug, req.params.i);
    const raw = await fs.readFile(file, 'utf8').catch(() => null);
    let data: ConfigResponse['data'] = null;
    let parseError: string | undefined;
    if (raw !== null) {
      try {
        data = parseConfig(cfg.format, raw);
      } catch (e) {
        parseError = (e as Error).message;
      }
    }
    return { label: cfg.label, format: cfg.format, path: file, exists: raw !== null, raw: raw ?? '', data, parseError, backups: await listBackups(file) };
  });

  app.put<{ Params: { slug: string; i: string }; Body: { raw?: string; data?: Record<string, unknown> } }>(
    '/api/games/:slug/configs/:i',
    async (req) => {
      const { cfg, file } = await configTarget(req.params.slug, req.params.i);
      return saveConfig(file, cfg.format, req.body ?? {});
    },
  );

  app.post<{ Params: { slug: string; i: string }; Body: { name: string } }>('/api/games/:slug/configs/:i/restore', async (req) => {
    const { file } = await configTarget(req.params.slug, req.params.i);
    return restoreBackup(file, req.body?.name ?? '').catch((e: Error) => {
      throw new HttpError(400, e.message);
    });
  });

  app.post<{ Params: { slug: string } }>('/api/games/:slug/backup-saves', async (req) => {
    const { lib, game, paths } = await findGame(req.params.slug);
    if (!paths.saves) throw new HttpError(400, `No saves folder is known for ${game.title}`);
    return backupSaves(paths.saves.path, backupsDirOf(lib), game.slug).catch((e: Error) => {
      throw new HttpError(400, e.message);
    });
  });

  app.get<{ Params: { slug: string } }>('/api/games/:slug/save-backups', async (req) => {
    const { lib, game } = await findGame(req.params.slug);
    return listSaveBackups(backupsDirOf(lib), game.slug);
  });

  app.post('/api/backup-all', async () => {
    const lib = await library();
    const results = [];
    for (const game of lib.games) {
      const saves = resolveAll(ctxOf(lib), game).saves;
      if (!saves) {
        results.push({ slug: game.slug, skipped: 'no savesDir' });
        continue;
      }
      // Only games you have: an uninstalled game has no saves to back up.
      if (!(await exists(saves.path))) {
        results.push({ slug: game.slug, skipped: 'no saves yet' });
        continue;
      }
      try {
        results.push({ slug: game.slug, ...(await backupSaves(saves.path, backupsDirOf(lib), game.slug)) });
      } catch (e) {
        results.push({ slug: game.slug, error: (e as Error).message });
      }
    }
    return { backupsDir: backupsDirOf(lib), results };
  });

  // Uninstall: what would go (the game's folder, its size, every tile that runs from it, what gets backed up first)...
  async function uninstallPlan(slug: string) {
    const { lib, game } = await findGame(slug);
    const plan = await planUninstall({
      ctx: ctxOf(lib),
      games: lib.games,
      game,
      backupsDir: backupsDirOf(lib),
      running: (s) => !!procs.info(s),
      syncRunning: sync.get().running,
    });
    return { lib, plan };
  }
  // "Find my game": link a build that's in another folder to where the catalog expects it (see locate.ts), or undo that.
  const relink = async (slug: string, change: (lib: Library, game: Game) => Promise<{ link: string; target: string }>) => {
    const { lib, game } = await findGame(slug);
    if (procs.info(game.slug)) throw new HttpError(409, `${game.title} is running: close it first.`);
    if (sync.get().running) throw new HttpError(409, 'An install or update is running: wait for it to finish.');
    try {
      return await change(lib, game);
    } catch (e) {
      if (e instanceof LocateError) throw new HttpError(400, e.message);
      throw e;
    }
  };
  app.post<{ Params: { slug: string }; Body: { path?: unknown } | undefined }>('/api/games/:slug/locate', during('setup', async (req) => {
    const picked = req.body?.path;
    if (typeof picked !== 'string' || !picked.trim()) throw new HttpError(400, 'path must be a folder');
    return relink(req.params.slug, (lib, game) => locateBuild(ctxOf(lib), game, picked.trim()));
  }));
  app.post<{ Params: { slug: string } }>('/api/games/:slug/unlink', during('setup', async (req) => relink(req.params.slug, (lib, game) => unlinkBuild(ctxOf(lib), game))));

  app.get<{ Params: { slug: string } }>('/api/games/:slug/uninstall', async (req) => (await uninstallPlan(req.params.slug)).plan);

  // ...and doing it: saves and settings inside the folder are zipped to the backups folder, then the folder is deleted
  // and the install forgotten, so the game is back in the Store. The ROM folders are never touched.
  app.post<{ Params: { slug: string } }>('/api/games/:slug/uninstall', async (req) => {
    const { lib, plan } = await uninstallPlan(req.params.slug);
    if (plan.blockers.length) throw new HttpError(409, plan.blockers.join(' '));
    const result = await runUninstall(plan, backupsDirOf(lib));
    await forgetInstalls(opts.dataDir, result.games);
    return result;
  });

  async function updateStatus(lib: Library, game: Game, force: boolean): Promise<UpdateStatus> {
    if (!game.repo) return { slug: game.slug, state: 'no-repo' };
    if (game.discontinued) return { slug: game.slug, repo: game.repo, installedVersion: game.installedVersion, state: 'discontinued', discontinued: game.discontinued };
    // Only what you installed is checked: the catalog is long and GitHub allows 60 requests an hour without a token.
    if (!(await isInstalled(lib, game))) return { slug: game.slug, repo: game.repo, state: 'not-installed', latest: await gh.peek(game.repo, releaseQuery(game)) };
    try {
      const latest = await gh.latestRelease(game.repo, force, releaseQuery(game));
      const state = updateState(game.installedVersion, game.installedReleaseDate, latest);
      return { slug: game.slug, repo: game.repo, installedVersion: game.installedVersion, latest, state, fetchedAt: gh.cachedAt(game.repo) };
    } catch (e) {
      return { slug: game.slug, repo: game.repo, installedVersion: game.installedVersion, state: 'error', error: (e as Error).message };
    }
  }

  app.get<{ Querystring: { force?: string } }>('/api/updates', async (req) => {
    const lib = await library();
    const force = req.query.force === '1';
    // Sequential keeps us polite with GitHub's rate limit.
    const out: UpdateStatus[] = [];
    for (const g of lib.games) out.push(await updateStatus(lib, g, force));
    return out;
  });

  app.post<{ Body: { fileName: string; sha256: string } }>('/api/verify', async (req): Promise<VerifyResult> => {
    const sha = String(req.body?.sha256 ?? '').toLowerCase();
    const fileName = path.basename(String(req.body?.fileName ?? ''));
    if (!/^[a-f0-9]{64}$/.test(sha)) throw new HttpError(400, 'sha256 must be 64 hex chars');
    const lib = await library();
    const matches: VerifyResult['matches'] = [];
    const sameName: VerifyResult['matches'] = [];
    let nameKnownNoSum = false;
    for (const game of lib.games) {
      if (!game.repo) continue;
      // Installed and starred games may ask GitHub; the rest only count when their release is already known.
      const ask = state.isFavorite(game.slug) || (await isInstalled(lib, game));
      const rel = ask ? await gh.latestRelease(game.repo, false, releaseQuery(game)).catch(() => null) : await gh.peek(game.repo, releaseQuery(game));
      if (!rel) continue;
      const fromSums = rel.checksumAsset?.text ? parseChecksums(rel.checksumAsset.text) : {};
      for (const [asset, expected] of Object.entries(rel.checksums)) {
        const m = { slug: game.slug, repo: rel.repo, tag: rel.tag, asset, expected, source: (fromSums[asset] ? 'SHA256SUMS' : 'github-digest') as 'SHA256SUMS' | 'github-digest' };
        if (expected === sha) matches.push(m);
        else if (asset === fileName) sameName.push(m);
      }
      if (rel.assets.some((a) => a.name === fileName) && !rel.checksums[fileName]) nameKnownNoSum = true;
    }
    if (matches.length) {
      const m = matches[0]!;
      return { verdict: 'match', matches, message: `Matches ${m.asset} from ${m.repo} ${m.tag} (${m.source}). The file is byte-identical to the official release.` };
    }
    if (sameName.length) {
      return {
        verdict: 'mismatch',
        matches: sameName,
        message: `Does NOT match the published checksum for ${fileName}. It may be a different version, a corrupt download, or a modified file. Re-download from the release page.`,
      };
    }
    if (nameKnownNoSum) {
      return { verdict: 'no-checksum', matches: [], message: `${fileName} is a release asset, but the release publishes no checksum to compare against.` };
    }
    return {
      verdict: 'unknown-file',
      matches: [],
      message: `No known release asset matches this hash or file name. Only the latest release of each installed or starred game (and any release already looked up) is checked: star the game and try again.`,
    };
  });

  // Where the catalog comes from, and a manual "check for a newer catalog" (also run by Check for updates).
  const catalogNow = async () =>
    catalogInfo(opts.dataDir, onlineCatalog ? 'online' : opts.onlineCatalog ? 'bundled' : 'override', onlineCatalog?.games ?? (await loadCatalog(catalogPath()).catch(() => null))?.games.length);
  app.get('/api/catalog', catalogNow);
  app.post('/api/catalog/refresh', async () => {
    if (!opts.onlineCatalog) return { outcome: 'off', ...(await catalogNow()) };
    return { outcome: await refreshCatalog(), ...(await catalogNow()) };
  });

  // Recomp Radar (see radar.ts): the sweep's finds, and your Want / Pass.
  app.get('/api/radar', async () => readRadar(opts.dataDir));
  app.post<{ Body: { repo?: unknown; status?: unknown } | undefined }>('/api/radar/decide', async (req) => {
    const { repo, status } = req.body ?? {};
    if (typeof repo !== 'string' || !/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new HttpError(400, 'repo must look like owner/name');
    try {
      await decideRadar(opts.dataDir, repo, status as RadarStatus);
    } catch (e) {
      throw new HttpError(400, (e as Error).message);
    }
    return { ok: true };
  });

  app.get('/api/sync', async () => sync.get());
  app.post('/api/sync/pause', async () => sync.pause());
  app.post('/api/sync/resume', async () => sync.resume());
  app.post('/api/sync/stop', async () => sync.stop());
  app.post<{ Body: { slug: string } }>('/api/sync/skip', async (req) => sync.skip(String(req.body?.slug ?? '')));

  // Only install or update games explicitly selected by the user.
  app.post<{ Body: { slugs?: string[]; force?: boolean; install?: boolean } | undefined }>('/api/sync', async (req) => {
    if (await needsSetup()) throw new HttpError(409, 'Choose a games folder first (Settings).');
    if (updateActivity.installing) throw updateInProgress();
    const slugs = req.body?.slugs;
    if (!Array.isArray(slugs) || !slugs.length || slugs.some((slug) => typeof slug !== 'string' || !slug.trim())) {
      throw new HttpError(400, 'Choose a game to install or update from its page.');
    }
    void sync.run({ slugs, force: req.body?.force, install: req.body?.install });
    return sync.get();
  });

  app.post<{ Body: { exePath: string } }>('/api/wizard/inspect', async (req) => {
    const lib = await library();
    return inspectExe(String(req.body?.exePath ?? ''), lib.root, gh).catch((e: Error) => {
      throw new HttpError(400, e.message);
    });
  });

  // A game you add yourself goes to my-games.json in your data folder; the catalog is never written.
  app.post<{ Body: Record<string, unknown> | undefined }>('/api/games', async (req) => {
    const { installedVersion, ...entry } = req.body ?? {};
    const parsed = CatalogGame.safeParse(entry);
    if (!parsed.success) {
      throw new LibraryError('Game is invalid', parsed.error.issues.map((i) => `${i.path.join('.') || '(game)'}: ${i.message}`));
    }
    // Refused before anything is written when the catalog and your games don't fit together (e.g. sharesInstall pointing nowhere).
    const count = await upsertMyGame(opts.dataDir, parsed.data, async (games) => void mergeMyGames(await loadCatalog(catalogPath()), games));
    if (typeof installedVersion === 'string' && installedVersion) await recordInstall(opts.dataDir, parsed.data.slug, { installedVersion });
    return { ok: true, count };
  });

  if (opts.webDir && (await exists(opts.webDir))) {
    await app.register(fastifyStatic, { root: opts.webDir });
    app.setNotFoundHandler((req, reply: FastifyReply) => {
      if (req.url.startsWith('/api/')) return reply.code(404).send({ error: 'Not found' });
      return reply.sendFile('index.html');
    });
  }

  return app;
}
