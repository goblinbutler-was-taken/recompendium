import fs from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { Catalog, type Game, type Library } from '../shared/schema.js';
import { defaultGamesDir } from './locations.js';
import { applyPacks } from './packs.js';
import { INSTALL_FIELDS, UserDataError, defaultDataDir, myGamesFile, readInstalls, readMyGames, readSettings, type InstallRecords } from './userdata.js';

export class LibraryError extends Error {
  constructor(
    message: string,
    readonly issues: string[],
  ) {
    super(message);
  }
}

/** Turn zod issues into lines like `games[2] (zelda64).configFiles[0].format: Invalid option ...`. */
export function formatIssues(error: z.ZodError, raw: unknown): string[] {
  const games = (raw as { games?: unknown[] } | null)?.games;
  return error.issues.map((issue) => {
    let where = '';
    issue.path.forEach((seg, i) => {
      if (typeof seg === 'number') {
        where += `[${seg}]`;
        if (i === 1 && issue.path[0] === 'games' && Array.isArray(games)) {
          const slug = (games[seg] as { slug?: unknown } | undefined)?.slug;
          if (typeof slug === 'string') where += ` (${slug})`;
        }
      } else {
        where += where ? `.${String(seg)}` : String(seg);
      }
    });
    return `${where || '(root)'}: ${issue.message}`;
  });
}

function validate(raw: unknown, file: string): Catalog {
  const result = Catalog.safeParse(raw);
  if (!result.success) {
    const issues = formatIssues(result.error, raw);
    throw new LibraryError(`${file} failed validation (${issues.length} problem${issues.length === 1 ? '' : 's'})`, issues);
  }
  return result.data;
}

export function parseCatalog(text: string, file = 'games.json'): Catalog {
  let raw: unknown;
  try {
    raw = JSON.parse(text.replace(/^﻿/, ''));
  } catch (e) {
    throw new LibraryError(`${file} is not valid JSON`, [(e as Error).message]);
  }
  return validate(raw, file);
}

/** Read the catalog. It is never written: it ships inside the app. */
export async function loadCatalog(file: string): Promise<Catalog> {
  let text: string;
  try {
    text = await fs.readFile(file, 'utf8');
  } catch (e) {
    throw new LibraryError(`Could not read ${file}`, [(e as Error).message]);
  }
  return parseCatalog(text, file);
}

/** A data file (installs.json / settings.json / my-games.json) that can't be used is reported like a catalog problem. */
async function userData<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof UserDataError) throw new LibraryError(e.message, e.issues);
    throw e;
  }
}

/** Put this PC's installs into the catalog's games. */
function withInstalls(games: Catalog['games'], installs: InstallRecords): Game[] {
  return games.map((g) => {
    const rec = installs[g.slug] ?? {};
    const game: Game = { ...g };
    for (const f of INSTALL_FIELDS) if (rec[f]) game[f] = rec[f];
    return game;
  });
}

/** The catalog plus your own games (an entry of yours replaces the catalog's one with its slug), validated together. */
export function mergeMyGames(catalog: Catalog, mine: unknown[], file = 'my-games.json'): Catalog {
  if (!mine.length) return catalog;
  const slugs = new Set(mine.map((g) => (g as { slug?: unknown }).slug));
  return validate({ ...catalog, games: [...catalog.games.filter((g) => !slugs.has(g.slug)), ...mine] }, `${file} (your added games)`);
}

export interface LoadOptions {
  /** Wins over settings.json's gamesDir (RECOMPENDIUM_GAMES_DIR). */
  gamesDir?: string;
  /** Used while settings.json has no gamesDir yet (before the first-run setup is done). */
  defaultGamesDir?: string;
}

/**
 * The library: the catalog plus the games you added (my-games.json, an entry there replaces the catalog's one with
 * the same slug), merged with what is installed here (installs.json) and your settings (settings.json).
 */
export async function loadResolvedLibrary(catalogFile: string, dataDir = defaultDataDir(catalogFile), opts: LoadOptions = {}): Promise<Library> {
  const catalog = await loadCatalog(catalogFile);
  const settings = await userData(() => readSettings(dataDir));
  const root = opts.gamesDir ?? settings?.gamesDir ?? opts.defaultGamesDir ?? defaultGamesDir();
  // Game packs dropped into the games folder register themselves before anything reads my-games / installs.
  await applyPacks(path.win32.resolve(root), dataDir, new Set(catalog.games.map((g) => g.slug)));
  const merged = mergeMyGames(catalog, await userData(() => readMyGames(dataDir)), myGamesFile(dataDir));
  const installs = await userData(() => readInstalls(dataDir));
  return {
    ...merged,
    games: withInstalls(merged.games, installs),
    catalogSlugs: catalog.games.map((g) => g.slug),
    root: path.win32.resolve(root),
    romDirs: settings?.romDirs ?? [],
    autoUpdate: settings?.autoUpdate ?? true,
    backupsDir: settings?.backupsDir,
    archiveRepo: settings?.archiveRepo ?? undefined,
    archiveSlugs: settings?.archiveSlugs,
    keepLocalBuilds: settings?.keepLocalBuilds ?? 1,
  };
}

export type { Game };
