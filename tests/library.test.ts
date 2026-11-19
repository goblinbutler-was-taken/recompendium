import { describe, expect, it } from 'vitest';
import { LibraryError, loadCatalog, mergeMyGames, parseCatalog } from '../src/server/library.js';

const valid = {
  games: [
    {
      slug: 'dk64',
      title: 'DK64 Rekongpiled',
      console: 'N64',
      exePath: 'DK64Recompiled.exe',
      repo: 'Rainchus/Donkey-Kong-64-Recompiled',
      configFiles: [{ label: 'Graphics', path: '%LocalAppData%\\DK64Recompiled\\graphics.json', format: 'json' }],
      savesDir: '',
    },
  ],
};

function issuesOf(fn: () => unknown): string[] {
  try {
    fn();
  } catch (e) {
    if (e instanceof LibraryError) return e.issues;
    throw e;
  }
  throw new Error('expected LibraryError');
}

describe('parseCatalog', () => {
  it('accepts a valid catalog and fills defaults', () => {
    const cat = parseCatalog(JSON.stringify(valid));
    expect(cat.games[0]!.args).toEqual([]);
    expect(cat.games[0]!.savesDir).toBeUndefined(); // "" means unset
    expect(parseCatalog('\uFEFF{"games":[]}').emulated).toEqual([]); // BOM tolerated
  });

  it('reports JSON syntax errors', () => {
    expect(() => parseCatalog('{ "games": [ }')).toThrow(/not valid JSON/);
  });

  it('names the game by index and slug in issue paths', () => {
    const bad = structuredClone(valid) as any;
    bad.games[0].configFiles[0].format = 'yaml';
    delete bad.games[0].exePath;
    const issues = issuesOf(() => parseCatalog(JSON.stringify(bad)));
    expect(issues).toHaveLength(2);
    expect(issues.some((i) => i.startsWith('games[0] (dk64).exePath:'))).toBe(true);
    expect(issues.some((i) => i.startsWith('games[0] (dk64).configFiles[0].format:'))).toBe(true);
  });

  it('rejects bad slugs, bad repos and unknown keys', () => {
    const bad = structuredClone(valid) as any;
    bad.games[0].slug = 'DK 64';
    bad.games[0].repo = 'not-a-repo';
    bad.games[0].exepath = 'typo.exe';
    const issues = issuesOf(() => parseCatalog(JSON.stringify(bad)));
    expect(issues.find((i) => i.includes('.slug:'))).toMatch(/lowercase/);
    expect(issues.find((i) => i.includes('.repo:'))).toMatch(/owner\/name/);
    expect(issues.find((i) => i.includes('exepath'))).toBeDefined();
  });

  it('refuses what only describes one PC: installed versions and per-user settings belong in the data folder', () => {
    const withInstall = structuredClone(valid) as any;
    withInstall.games[0].installedVersion = 'v1.0.0';
    expect(issuesOf(() => parseCatalog(JSON.stringify(withInstall)))[0]).toMatch(/installedVersion/);
    for (const key of ['root', 'archiveRepo', 'autoUpdate', 'romDirs', 'keepLocalBuilds']) {
      expect(issuesOf(() => parseCatalog(JSON.stringify({ ...valid, [key]: 'x' })))[0]).toContain(key);
    }
  });

  it('rejects duplicate slugs', () => {
    const dup = { games: [valid.games[0], valid.games[0]] };
    expect(issuesOf(() => parseCatalog(JSON.stringify(dup)))).toEqual(['games[1] (dk64).slug: duplicate slug "dk64" (also used by games[0])']);
  });

  it('checks that sharesInstall points at a game that owns its install', () => {
    const g = (slug: string, sharesInstall?: string) => ({ slug, title: slug, console: 'GCN', exePath: 'a.exe', sharesInstall });
    expect(parseCatalog(JSON.stringify({ games: [g('a'), g('b', 'a')] })).games[1]!.sharesInstall).toBe('a');
    const issues = issuesOf(() => parseCatalog(JSON.stringify({ games: [g('a'), g('b', 'a'), g('c', 'b'), g('d', 'nope'), g('e', 'e')] })));
    expect(issues).toEqual([
      expect.stringMatching(/^games\[2\] \(c\)\.sharesInstall: .*owns the install/),
      expect.stringMatching(/^games\[3\] \(d\)\.sharesInstall: .*not a slug/),
      expect.stringMatching(/^games\[4\] \(e\)\.sharesInstall: /),
    ]);
  });
});

describe('mergeMyGames', () => {
  it('appends your games, replaces a catalog entry with yours, and validates them together', () => {
    const cat = parseCatalog(JSON.stringify(valid));
    const merged = mergeMyGames(cat, [{ ...valid.games[0], title: 'Mine' }, { slug: 'x', title: 'X', console: 'PC', exePath: 'x.exe', sharesInstall: 'dk64' }]);
    expect(merged.games.map((g) => [g.slug, g.title])).toEqual([['dk64', 'Mine'], ['x', 'X']]);
    expect(() => mergeMyGames(cat, [{ slug: 'y', title: 'Y', console: 'PC', exePath: 'y.exe', sharesInstall: 'nope' }])).toThrow(LibraryError);
  });
});

describe('loadCatalog', () => {
  it('gives a clear error for a missing file', async () => {
    await expect(loadCatalog('Z:\\definitely\\missing\\games.json')).rejects.toThrow(/Could not read/);
  });
});
