import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { GameView } from '../src/shared/api.js';
import { primaryConsole } from '../src/shared/consoles.js';
import { consolesOf, dumpState, inStore, matchesDump, matchesSearch, owned, portsOf, starred, storeBadge } from '../src/web/libraryView.js';

describe('dump status', () => {
  type Rom = { label: string; match?: object; imported?: boolean; wrong?: object };
  const g = (roms: Rom[]) => ({ roms }) as unknown as GameView;
  it('have / partial / wrong / missing / none, optional parts ignored', () => {
    expect(dumpState(g([]))).toBe('none');
    expect(dumpState(g([{ label: 'Disc 1', match: {} }, { label: 'Disc 2', imported: true }, { label: 'HD pack (optional)' }]))).toBe('have');
    expect(dumpState(g([{ label: 'Disc 1', match: {} }, { label: 'Disc 2' }]))).toBe('partial');
    expect(dumpState(g([{ label: 'Game', wrong: {} }]))).toBe('wrong');
    expect(dumpState(g([{ label: 'Game' }]))).toBe('missing');
  });
  it('the filter: found = have; missing = missing, partial or wrong; games needing none match only "any"', () => {
    const have = g([{ label: 'Game', match: {} }]);
    const none = g([]);
    expect([matchesDump(have, 'have'), matchesDump(have, 'missing'), matchesDump(have, 'any')]).toEqual([true, false, true]);
    expect([matchesDump(g([{ label: 'Game', wrong: {} }]), 'missing'), matchesDump(none, 'have'), matchesDump(none, 'missing'), matchesDump(none, 'any')]).toEqual([true, false, false, true]);
  });
});

const v = (slug: string, installed: boolean, favorite: boolean, variants?: string[]) =>
  ({ game: { slug }, installed, favorite, variants: variants?.map((s) => ({ slug: s, label: s })) }) as unknown as GameView;

describe('library vs store', () => {
  const games = [v('installed', true, false), v('starred', false, true), v('neither', false, false), v('both', true, true)];
  const names = (f: (g: GameView, all: GameView[]) => boolean) => games.filter((g) => f(g, games)).map((g) => g.game.slug);

  it('the library holds installed games; the star filter keeps starred ones', () => {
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

describe('matchesSearch', () => {
  const za = 'Pokémon Legends: Z-A (ZA Recomp) Switch Hexveil404/PokeZ-ARecomp';
  it('ignores accents, punctuation and word order', () => {
    for (const q of ['', '  ', 'pokemon', 'Pokémon', 'pokemon legends', 'legends z-a', 'legends za', 'za legends', 'LEGENDS: Z-A']) expect(matchesSearch(q, za), q).toBe(true);
  });
  it('needs every word', () => {
    expect(matchesSearch('pokemon arceus', za)).toBe(false);
    expect(matchesSearch('zelda', za)).toBe(false);
  });
  it("finds apostrophes typed or not", () => {
    for (const q of ["luigi's mansion", 'luigis mansion', 'luigi mansion']) expect(matchesSearch(q, "Luigi's Mansion 3"), q).toBe(true);
  });
});

describe('console filters', () => {
  it('finds the same Z-A entry for either concrete console', () => {
    const { games } = JSON.parse(fs.readFileSync(new URL('../catalog/games.json', import.meta.url), 'utf8'));
    const entries = games.filter((game: GameView['game']) => game.slug === 'plza');
    expect(entries).toHaveLength(1);
    const game = entries[0] as GameView['game'];
    const tile = { game } as GameView;
    expect(consolesOf(portsOf(tile, [tile]))).toEqual(['Switch', 'Switch 2']);
    expect(primaryConsole(game.console)).toBe('Switch');
    expect(matchesSearch('za', game.title)).toBe(true);
  });

  it('counts a console once even when several versions of a port support it', () => {
    const port = (console: string) => ({ game: { console } }) as GameView;
    expect(consolesOf([port('Switch / Switch 2'), port('Switch 2'), port('PC')])).toEqual(['Switch', 'Switch 2', 'PC']);
  });
});

describe('the Store lists the whole catalog', () => {
  const s = (slug: string, o: Partial<GameView> & { discontinued?: string; store?: object } = {}) =>
    ({ installed: false, installable: true, inCatalog: true, auto: false, ...o, game: { slug, discontinued: o.discontinued, store: o.store } }) as unknown as GameView;

  it('whatever is installed, discontinued, missing its Steam game or has no release', () => {
    const games = [
      s('plain'),
      s('installed', { installed: true }),
      s('gone', { installable: false, discontinued: '2026-12-02: taken down' }),
      s('steam', { installable: false, store: { steam: 1 } }),
      s('manual', { installable: false }),
    ];
    expect(games.filter((g) => inStore(g, games))).toHaveLength(games.length);
    expect(games.map((g) => storeBadge(g, games)?.text)).toEqual([undefined, 'Installed', 'Discontinued', 'Needs the Steam game', 'Manual install']);
  });

  it('but not ROM tiles, other ports of a listed game, or games you added that it cannot install', () => {
    const games = [s('rom', { auto: true }), s('port', { variantOf: 'main' }), s('mine', { inCatalog: false, installable: false }), s('mine2', { inCatalog: false })];
    expect(games.filter((g) => inStore(g, games)).map((g) => g.game.slug)).toEqual(['mine2']);
  });
});
