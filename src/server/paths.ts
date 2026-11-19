import path from 'node:path';
import type { Game } from '../shared/schema.js';

// Always use win32 semantics: the launcher targets Windows and tests should behave the same everywhere.
const win = path.win32;

export type Env = Record<string, string | undefined>;

export interface Expanded {
  value: string;
  /** Variable names referenced as %NAME% that had no value. Left in place verbatim. */
  missing: string[];
}

/**
 * Expand cmd.exe-style %VAR% references. Lookup is case-insensitive like Windows.
 * `%%` is a literal percent sign. Unknown variables are left as-is and reported.
 */
export function expandEnv(input: string, env: Env = process.env): Expanded {
  const lookup = new Map<string, string>();
  for (const [k, v] of Object.entries(env)) {
    if (v !== undefined) lookup.set(k.toLowerCase(), v);
  }
  const missing: string[] = [];
  const value = input.replace(/%%|%([^%\s]+)%/g, (match, name: string | undefined) => {
    if (name === undefined) return '%';
    const v = lookup.get(name.toLowerCase());
    if (v === undefined) {
      if (!missing.includes(name)) missing.push(name);
      return match;
    }
    return v;
  });
  return { value, missing };
}

export interface PathContext {
  root: string;
  env?: Env;
  /** Store installs by game slug (Steam/GOG), for %GameInstall% */
  installs?: Record<string, string>;
}

/** A game, or just a folder slug (e.g. "_backups"). */
export type GameRef = Pick<Game, 'slug' | 'sharesInstall'> | string;
const dirSlug = (g: GameRef) => (typeof g === 'string' ? g : installSlug(g));

export function gameDir(ctx: PathContext, slug: string): string {
  return win.join(win.resolve(ctx.root), slug);
}

export interface ResolvedPath {
  path: string;
  missingVars: string[];
}

/**
 * Expand env vars plus the launcher's own %GamesDir% (the games folder; %RecompsRoot% is its old name), %GameDir%
 * (this game's folder) and, for store games, %GameInstall% (used for paths and launch args).
 */
export function expandForGame(ctx: PathContext, game: GameRef, s: string): Expanded {
  const install = typeof game === 'string' ? undefined : ctx.installs?.[game.slug];
  return expandEnv(s, {
    ...(ctx.env ?? process.env),
    GamesDir: win.resolve(ctx.root),
    RecompsRoot: win.resolve(ctx.root),
    GameDir: gameDir(ctx, dirSlug(game)),
    ...(install ? { GameInstall: install } : {}),
  });
}

/**
 * Resolve a path from the catalog: expand env vars (plus %GamesDir%, %GameDir%, %GameInstall%),
 * then resolve relative paths against the game's folder `<root>\<slug>`.
 */
export function resolveGamePath(ctx: PathContext, game: GameRef, p: string): ResolvedPath {
  const { value, missing } = expandForGame(ctx, game, p);
  return { path: win.normalize(win.resolve(gameDir(ctx, dirSlug(game)), value)), missingVars: missing };
}

export interface ResolvedGamePaths {
  exe: ResolvedPath;
  workingDir: ResolvedPath;
  saves?: ResolvedPath;
  mods?: ResolvedPath;
  logs?: ResolvedPath;
  game: ResolvedPath;
  cover?: ResolvedPath;
}

/** The folder a game lives in: its own slug, or the game whose install it shares. */
export function installSlug(game: Pick<Game, 'slug' | 'sharesInstall'>): string {
  return game.sharesInstall ?? game.slug;
}

export function resolveAll(ctx: PathContext, game: Game): ResolvedGamePaths {
  const r = (p: string) => resolveGamePath(ctx, game, p);
  const exe = r(game.exePath);
  return {
    exe,
    workingDir: game.workingDir ? r(game.workingDir) : { path: win.dirname(exe.path), missingVars: exe.missingVars },
    saves: game.savesDir ? r(game.savesDir) : undefined,
    mods: game.modsDir ? r(game.modsDir) : undefined,
    logs: game.logsDir ? r(game.logsDir) : undefined,
    game: { path: gameDir(ctx, installSlug(game)), missingVars: [] },
    cover: game.coverImage ? r(game.coverImage) : undefined,
  };
}
