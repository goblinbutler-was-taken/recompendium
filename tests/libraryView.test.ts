import { describe, expect, it } from 'vitest';
import type { GameView } from '../src/shared/api.js';
import { owned, portsOf, starred } from '../src/web/libraryView.js';

const v = (slug: string, installed: boolean, favorite: boolean, variants?: string[]) =>
  ({ game: { slug }, installed, favorite, variants: variants?.map((s) => ({ slug: s, label: s })) }) as unknown as GameView;

describe('library vs store', () => {
  const games = [v('installed', true, false), v('starred', false, true), v('neither', false, false), v('both', true, true)];
  const names = (f: (g: GameView, all: GameView[]) => boolean) => games.filter((g) => f(g, games)).map((g) => g.game.slug);

  it('the library holds installed games (the Store has the rest); the star filter keeps starred ones', () => {
    expect(names(owned)).toEqual(['installed', 'both']);
    expect(games.filter((g) => !owned(g, games)).map((g) => g.game.slug)).toEqual(['starred', 'neither']);
    expect(names(starred)).toEqual(['starred', 'both']);
  });

  it("counts a game's tile as installed or starred when another port of it is", () => {
    const main = v('oot', false, false, ['oot', 'navi']);
    const navi = v('navi', true, true, ['oot', 'navi']);
    expect(portsOf(main, [main, navi]).map((g) => g.game.slug)).toEqual(['oot', 'navi']);
    expect(owned(main, [main, navi])).toBe(true);
    expect(starred(main, [main, navi])).toBe(true);
    expect(owned(main, [main])).toBe(false);
  });
});
