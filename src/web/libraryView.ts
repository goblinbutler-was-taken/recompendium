import type { GameView } from '../shared/api';

/**
 * Library pages (Recomps, PC + mods, Emulation) hold what you installed; everything else is in the Store.
 * A tile stands for every port of its game (`variants`), so installing or starring any of them counts for the tile.
 */

/** The ports a tile stands for (`variants`), or just the game itself. */
export function portsOf(v: GameView, all: GameView[]): GameView[] {
  return v.variants ? all.filter((g) => v.variants!.some((p) => p.slug === g.game.slug)) : [v];
}

/** In your library: a port of it is installed (or a store-bought PC game you own). */
export function owned(v: GameView, all: GameView[]): boolean {
  return portsOf(v, all).some((g) => g.installed);
}

export function starred(v: GameView, all: GameView[]): boolean {
  return portsOf(v, all).some((g) => g.favorite);
}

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
