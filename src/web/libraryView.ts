import type { GameView } from '../shared/api';

/** Which games the library list shows: yours (installed or starred, the default), only starred ones, or the catalog. */
export const LIB_VIEWS = [
  { id: 'mine', label: 'My games' },
  { id: 'favorites', label: 'Favorites' },
  { id: 'all', label: 'All' },
] as const;
export type LibView = (typeof LIB_VIEWS)[number]['id'];

const KEY = 'libView';

export function savedView(): LibView {
  try {
    const v = localStorage.getItem(KEY);
    if (LIB_VIEWS.some((x) => x.id === v)) return v as LibView;
  } catch {
    // (storage blocked: start on My games)
  }
  return 'mine';
}

/** Whether you ever picked a view (until then a fresh install opens on All). */
export function hasSavedView(): boolean {
  try {
    return LIB_VIEWS.some((x) => x.id === localStorage.getItem(KEY));
  } catch {
    return false;
  }
}

export function saveView(v: LibView): void {
  try {
    localStorage.setItem(KEY, v);
  } catch {
    // (storage blocked: the view just isn't remembered)
  }
}

/**
 * Whether a tile belongs in a view. A tile stands for every port of its game (`variants`), so installing or starring
 * any of them puts the tile in your games.
 */
export function inView(v: GameView, mode: LibView, all: GameView[]): boolean {
  if (mode === 'all') return true;
  const ports = v.variants ? all.filter((g) => v.variants!.some((p) => p.slug === g.game.slug)) : [v];
  return ports.some((g) => g.favorite || (mode === 'mine' && g.installed));
}
