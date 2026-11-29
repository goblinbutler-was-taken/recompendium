import fs from 'node:fs/promises';
import path from 'node:path';
import { InstallState as InstallStateSchema, MyGames, UserSettings, type CatalogGame, type Game } from '../shared/schema.js';

/**
 * Your own state, kept in the data folder (%APPDATA%\Recompendium in the app) and never in the catalog:
 * - installs.json: what is installed on this PC, per game;
 * - settings.json: where games go, your ROM folders, auto-update;
 * - my-games.json: games you added yourself.
 * (state.json, with play time and favorites, is handled by StateStore.)
 */

/** The fields an install or update records. */
export const INSTALL_FIELDS = Object.keys(InstallStateSchema.shape) as InstallField[];
export type InstallField = 'installedVersion' | 'installedSha256' | 'installedExeSha256' | 'installedReleaseDate' | 'externalBuild';
export type InstallState = Partial<Pick<Game, InstallField>>;
/** slug -> what is installed on this PC */
export type InstallRecords = Record<string, InstallState>;

export const defaultDataDir = (catalogFile: string) => path.join(path.dirname(catalogFile), 'data');
export const installsFile = (dataDir: string) => path.join(dataDir, 'installs.json');
export const settingsFile = (dataDir: string) => path.join(dataDir, 'settings.json');
export const myGamesFile = (dataDir: string) => path.join(dataDir, 'my-games.json');

/** Thrown for a data file that can't be read; never written over, so nothing in it is lost. */
export class UserDataError extends Error {
  constructor(
    message: string,
    readonly issues: string[],
  ) {
    super(message);
  }
}

// Read-modify-write of one file happens one at a time, so concurrent syncs and loads never drop each other's changes.
const queues = new Map<string, Promise<unknown>>();
function serialized<T>(file: string, fn: () => Promise<T>): Promise<T> {
  const key = path.resolve(file).toLowerCase();
  const next = (queues.get(key) ?? Promise.resolve()).then(fn, fn);
  queues.set(key, next.catch(() => {}));
  return next;
}

async function writeJson(file: string, data: unknown): Promise<void> {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8');
  await fs.rename(tmp, file);
}

/** The file's JSON, or null when it doesn't exist. */
async function readJson(file: string): Promise<unknown> {
  let text: string;
  try {
    text = await fs.readFile(file, 'utf8');
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw new UserDataError(`Could not read ${file}`, [(e as Error).message]);
  }
  try {
    return JSON.parse(text.replace(/^﻿/, ''));
  } catch (e) {
    throw new UserDataError(`${file} is not valid JSON; fix or remove it`, [(e as Error).message]);
  }
}

const issuesOf = (error: { issues: { path: PropertyKey[]; message: string }[] }, what: string) =>
  error.issues.map((i) => `${i.path.map(String).join('.') || what}: ${i.message}`);

export async function readInstalls(dataDir: string): Promise<InstallRecords> {
  const file = installsFile(dataDir);
  const raw = await readJson(file);
  if (raw === null) return {};
  if (typeof raw !== 'object' || Array.isArray(raw)) throw new UserDataError(`${file} must be an object keyed by game slug`, []);
  const out: InstallRecords = {};
  for (const [slug, rec] of Object.entries(raw as Record<string, unknown>)) {
    if (!rec || typeof rec !== 'object') continue;
    const clean: InstallState = {};
    for (const f of INSTALL_FIELDS) {
      const v = (rec as Record<string, unknown>)[f];
      if (typeof v === 'string' && v) clean[f] = v;
    }
    out[slug] = clean;
  }
  return out;
}

/** settings.json, or null when there is none yet (a first run). */
export async function readSettings(dataDir: string): Promise<UserSettings | null> {
  const file = settingsFile(dataDir);
  const raw = await readJson(file);
  if (raw === null) return null;
  const parsed = UserSettings.safeParse(raw);
  if (!parsed.success) throw new UserDataError(`${file} failed validation`, issuesOf(parsed.error, '(settings)'));
  return parsed.data;
}

/** Merge `patch` into settings.json (keys set to undefined are removed) and return the result. */
export function writeSettings(dataDir: string, patch: Partial<UserSettings>): Promise<UserSettings> {
  const file = settingsFile(dataDir);
  return serialized(file, async () => {
    const next: Record<string, unknown> = { ...((await readSettings(dataDir)) ?? {}) };
    for (const [k, v] of Object.entries(patch)) {
      if (v === undefined) delete next[k];
      else next[k] = v;
    }
    const parsed = UserSettings.safeParse(next);
    if (!parsed.success) throw new UserDataError('Those settings are not valid', issuesOf(parsed.error, '(settings)'));
    await writeJson(file, parsed.data);
    return parsed.data;
  });
}

/**
 * Change what installs.json records for one game. Fields set to undefined (or "") are cleared; fields not in `patch`
 * are kept.
 */
export function recordInstall(dataDir: string, slug: string, patch: InstallState): Promise<InstallRecords> {
  const file = installsFile(dataDir);
  return serialized(file, async () => {
    const all = await readInstalls(dataDir);
    const rec: InstallState = { ...all[slug] };
    for (const f of INSTALL_FIELDS) {
      if (!(f in patch)) continue;
      const v = patch[f];
      if (v) rec[f] = v;
      else delete rec[f];
    }
    all[slug] = rec;
    await writeJson(file, all);
    return all;
  });
}

/** Drop games from installs.json (an uninstall). */
export function forgetInstalls(dataDir: string, slugs: string[]): Promise<void> {
  const file = installsFile(dataDir);
  return serialized(file, async () => {
    const all = await readInstalls(dataDir);
    if (!slugs.some((s) => s in all)) return;
    for (const s of slugs) delete all[s];
    await writeJson(file, all);
  });
}

/** The games you added yourself (my-games.json), as written; validated together with the catalog. */
export async function readMyGames(dataDir: string): Promise<unknown[]> {
  const raw = await readJson(myGamesFile(dataDir));
  if (raw === null) return [];
  const games = (raw as { games?: unknown }).games;
  if (!Array.isArray(games)) throw new UserDataError(`${myGamesFile(dataDir)} must look like { "games": [ ... ] }`, []);
  return games;
}

/**
 * Add a game to my-games.json, or replace the one with the same slug there. `check` sees the new list first and can
 * throw to refuse it (nothing is written then). Returns how many games it holds.
 */
export function upsertMyGame(dataDir: string, game: CatalogGame, check?: (games: unknown[]) => Promise<void>): Promise<number> {
  const file = myGamesFile(dataDir);
  return serialized(file, async () => {
    const games = (await readMyGames(dataDir)) as { slug?: unknown }[];
    const idx = games.findIndex((g) => g.slug === game.slug);
    if (idx >= 0) games[idx] = game;
    else games.push(game);
    const parsed = MyGames.safeParse({ games });
    if (!parsed.success) throw new UserDataError('That game is not valid', issuesOf(parsed.error, '(game)'));
    await check?.(games);
    await writeJson(file, { games });
    return games.length;
  });
}
