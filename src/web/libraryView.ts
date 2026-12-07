import type { GameView } from '../shared/api';
import { consoleNames } from '../shared/consoles';

/**
 * Library pages (Recomps, PC + mods, Emulation) hold what you installed; the Store holds the whole catalog.
 * A tile stands for every port of its game (`variants`), so installing or starring any of them counts for the tile.
 */

const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/**
 * Whether every word of a search is in the text, whatever the accents and punctuation: "pokemon legends za" and
 * "legends z-a" both find "Pokémon Legends: Z-A". An empty search matches everything.
 */
export function matchesSearch(query: string, text: string): boolean {
  const t = plain(text);
  // Punctuation both as a gap ("z-a" -> "z a") and dropped ("z-a" -> "za").
  const hay = `${t.replace(/[^\p{L}\p{N}]+/gu, ' ')} ${t.replace(/[^\p{L}\p{N}\s]+/gu, '')}`;
  return plain(query).replace(/[^\p{L}\p{N}]+/gu, ' ').split(' ').every((w) => hay.includes(w));
}

/** The ports a tile stands for (`variants`), or just the game itself. */
export function portsOf(v: GameView, all: GameView[]): GameView[] {
  return v.variants ? all.filter((g) => v.variants!.some((p) => p.slug === g.game.slug)) : [v];
}

/** Count each console once per tile, including every console supported by a shared port. */
export function consolesOf(ports: GameView[]): string[] {
  return [...new Set(ports.flatMap((port) => consoleNames(port.game.console)))];
}

/** In your library: a port of it is installed (or a store-bought PC game you own). */
export function owned(v: GameView, all: GameView[]): boolean {
  return portsOf(v, all).some((g) => g.installed);
}

/**
 * On the Store page: every game in the catalog, installed or not and installable or not (a badge says which), plus games
 * you added that Recompendium can install. Nothing about your PC may hide a catalog game here; only the filters do.
 */
export function inStore(v: GameView, all: GameView[]): boolean {
  return !v.variantOf && !v.auto && portsOf(v, all).some((g) => g.inCatalog || g.installable);
}

/** The Store badge for a game you have or can't install from here; null for one that just needs its Install button. */
export function storeBadge(v: GameView, all: GameView[]): { text: string; kind: '' | 'ok' | 'warn' } | null {
  const ports = portsOf(v, all);
  if (ports.some((g) => g.installed)) return { text: 'Installed', kind: 'ok' };
  if (ports.some((g) => g.installable)) return null;
  if (ports.every((g) => g.game.discontinued)) return { text: 'Discontinued', kind: 'warn' };
  const shop = ports.find((g) => g.game.store)?.game.store;
  return shop ? { text: `Needs the ${shop.steam ? 'Steam' : 'GOG'} game`, kind: 'warn' } : { text: 'Manual install', kind: 'warn' };
}

export function starred(v: GameView, all: GameView[]): boolean {
  return portsOf(v, all).some((g) => g.favorite);
}

/**
 * Whether your ROM folders hold the dump a game needs: every required part found (`have`), some parts of a multi-part
 * game (`partial`), the right game but a version it refuses (`wrong`), none (`missing`), or the game needs none (`none`:
 * PC games, emulators, store-bought games). Optional parts never count.
 */
export type DumpState = 'have' | 'partial' | 'wrong' | 'missing' | 'none';
export function dumpState(v: GameView): DumpState {
  const need = v.roms.filter((r) => !/optional/i.test(r.label));
  if (!need.length) return 'none';
  const ok = need.filter((r) => r.match || r.imported).length;
  if (ok === need.length) return 'have';
  if (need.some((r) => !r.match && !r.imported && r.wrong)) return 'wrong';
  return ok ? 'partial' : 'missing';
}

/** The dump filter on the Store and library pages. "missing" covers partial and wrong-version dumps too. */
export type DumpFilter = 'any' | 'have' | 'missing';
export const DUMP_FILTERS: { id: DumpFilter; label: string }[] = [
  { id: 'any', label: 'Any dump' },
  { id: 'have', label: '✓ Dump found' },
  { id: 'missing', label: 'Dump missing' },
];
export function matchesDump(v: GameView, f: DumpFilter): boolean {
  if (f === 'any') return true;
  const s = dumpState(v);
  return f === 'have' ? s === 'have' : s === 'missing' || s === 'partial' || s === 'wrong';
}
export const DUMP_BADGE: Record<DumpState, { text: string; kind: '' | 'ok' | 'warn' } | null> = {
  have: { text: '✓ Dump found', kind: 'ok' },
  partial: { text: 'Some discs found', kind: 'warn' },
  wrong: { text: 'Wrong dump version', kind: 'warn' },
  missing: { text: 'Needs a dump', kind: '' },
  none: null,
};

/** Library pages: show only starred games when on. Kept per browser. */
const FAV_KEY = 'favoritesOnly';
export function savedFavoritesOnly(): boolean {
  try {
    return localStorage.getItem(FAV_KEY) === '1';
  } catch {
    return false;
  }
}
export function saveFavoritesOnly(on: boolean): void {
  try {
    localStorage.setItem(FAV_KEY, on ? '1' : '0');
  } catch {
    // (storage blocked: not remembered)
  }
}
