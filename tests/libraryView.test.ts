import { describe, expect, it } from 'vitest';
import type { GameView } from '../src/shared/api.js';
import { LIB_VIEWS, inView } from '../src/web/libraryView.js';

const v = (slug: string, installed: boolean, favorite: boolean, variants?: string[]) =>
  ({ game: { slug }, installed, favorite, variants: variants?.map((s) => ({ slug: s, label: s })) }) as unknown as GameView;

describe('library views', () => {
  const games = [v('installed', true, false), v('starred', false, true), v('neither', false, false), v('both', true, true)];
  const names = (mode: (typeof LIB_VIEWS)[number]['id']) => games.filter((g) => inView(g, mode, games)).map((g) => g.game.slug);

  it('My games = installed or starred (the default), Favorites = starred, All = everything', () => {
    expect(LIB_VIEWS[0]!.id).toBe('mine');
    expect(names('mine')).toEqual(['installed', 'starred', 'both']);
    expect(names('favorites')).toEqual(['starred', 'both']);
    expect(names('all')).toEqual(['installed', 'starred', 'neither', 'both']);
  });

  it("counts a game's tile as yours when you installed or starred another port of it", () => {
    const main = v('oot', false, false, ['oot', 'navi']);
    const navi = v('navi', true, false, ['oot', 'navi']);
    expect(inView(main, 'mine', [main, navi])).toBe(true);
    expect(inView(main, 'favorites', [main, navi])).toBe(false);
  });
});
