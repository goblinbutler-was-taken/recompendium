import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ArtFetcher, bestMatch, imageType, loadArtSources, pickRepoImage, systemFor, words } from '../src/server/art.js';
import { Game } from '../src/shared/schema.js';

const N64 = [
  'Donkey Kong 64 (Europe) (En,Fr,De,Es).png',
  'Donkey Kong 64 (Japan).png',
  'Donkey Kong 64 (USA) (Demo) (Kiosk).png',
  'Donkey Kong 64 (USA).png',
  "Legend of Zelda, The - Majora's Mask (Europe) (En,Fr,De,Es) (Rev 1) (Debug).png",
  "Legend of Zelda, The - Majora's Mask (Europe) (En,Fr,De,Es).png",
  "Legend of Zelda, The - Majora's Mask (USA) (Demo) (Kiosk).png",
  "Legend of Zelda, The - Majora's Mask (USA) (GameCube).png",
  "Legend of Zelda, The - Majora's Mask (USA).png",
  "Legend of Zelda, The - Majora's Mask - Redux (USA).png",
  'Legend of Zelda, The - Ocarina of Time (USA).png',
  'Golden Sun (USA, Europe).png',
  'Golden Sun - The Lost Age (USA, Europe).png',
];

describe('art matching', () => {
  it('normalises No-Intro names', () => {
    expect(words("Legend of Zelda, The - Majora's Mask (USA).png")).toEqual(['legend', 'of', 'zelda', 'majoras', 'mask']);
    expect(words('Jak & Daxter')).toEqual(['jak', 'daxter']);
    expect(bestMatch(['Sonic _ Knuckles (World) (Beta).png', 'Sonic _ Knuckles (World).png'], 'Sonic & Knuckles')).toBe('Sonic _ Knuckles (World).png');
    expect(words('Pokémon Snap')).toEqual(['pokemon', 'snap']);
  });

  it('prefers the plain USA retail dump over demos, debug builds, re-releases and hacks', () => {
    expect(bestMatch(N64, 'Donkey Kong 64')).toBe('Donkey Kong 64 (USA).png');
    expect(bestMatch(N64, "The Legend of Zelda: Majora's Mask")).toBe("Legend of Zelda, The - Majora's Mask (USA).png");
  });

  it('treats a multi-region USA dump as USA', () => {
    expect(bestMatch(['Super Metroid (Europe) (En,Fr,De).png', 'Super Metroid (Japan, USA) (En,Ja).png'], 'Super Metroid')).toBe(
      'Super Metroid (Japan, USA) (En,Ja).png',
    );
  });

  it("doesn't pick a sequel when the original exists", () => {
    expect(bestMatch(N64, 'Golden Sun')).toBe('Golden Sun (USA, Europe).png');
    expect(bestMatch(N64, 'Golden Sun: The Lost Age')).toBe('Golden Sun - The Lost Age (USA, Europe).png');
  });

  it('returns nothing when a wanted word is missing', () => {
    expect(bestMatch(N64, 'Banjo-Kazooie')).toBeUndefined();
  });

  it('maps console names to libretro sets', () => {
    expect(systemFor('N64')).toBe('Nintendo_-_Nintendo_64');
    expect(systemFor('X360')).toBe('Microsoft_-_Xbox_360');
    expect(systemFor('Atari Jaguar')).toBeUndefined();
  });
});

describe('pickRepoImage', () => {
  const files = [
    { path: 'banner-light.png', size: 140_844 },
    { path: 'banner.png', size: 140_815 },
    { path: 'thirdparty/imgui/logo.png', size: 50_000 },
    { path: 'assets/icons/icon-512.png', size: 90_000 },
    { path: 'docs/screenshots/title.png', size: 400_000 },
  ];
  it('prefers icons for tiles and screenshots for banners, skipping vendored code and light variants', () => {
    expect(pickRepoImage(files, 'boxart')).toBe('assets/icons/icon-512.png');
    expect(pickRepoImage(files, 'snap')).toBe('docs/screenshots/title.png');
    expect(pickRepoImage(files.slice(0, 3), 'boxart')).toBe('banner.png');
    expect(pickRepoImage([{ path: 'src/tiny.png', size: 100 }], 'snap')).toBeUndefined();
  });
});

describe('Wikipedia fallback', () => {
  it('uses the lead image of the best search hit when libretro has nothing', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'recomp-art-'));
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10]);
    const urls: string[] = [];
    const fakeFetch = (async (url: string) => {
      urls.push(url);
      if (url.includes('/git/trees/')) return new Response('{}', { status: 404 });
      // No exact-title article with an image, so it falls back to search; the series page must be ignored.
      if (url.includes('wikipedia.org/w/api.php') && url.includes('titles=')) return Response.json({ query: { pages: { '-1': { title: 'Unicorn Overlord' } } } });
      if (url.includes('wikipedia.org/w/api.php'))
        return Response.json({
          query: {
            pages: {
              '3': { title: 'Vanillaware', index: 1, thumbnail: { source: 'https://upload.wikimedia.org/logo.png' } },
              '1': { title: 'Unicorn Overlord', index: 2, thumbnail: { source: 'https://upload.wikimedia.org/cover.jpg' } },
            },
          },
        });
      return new Response(jpeg);
    }) as typeof fetch;
    const art = new ArtFetcher(path.join(dir, 'art'), path.join(dir, 'cache'), fakeFetch, async () => null);
    const game = Game.parse({ slug: 'unicorn', title: 'Unicorn Overlord', console: 'PS4', exePath: 'x.exe' });
    const r = await art.fetchOne(game, 'boxart');
    expect(r).toMatchObject({ outcome: 'downloaded', source: 'Wikipedia: Unicorn Overlord' });
    expect(decodeURIComponent(urls.find((u) => u.includes('gsrsearch'))!)).toContain('Unicorn Overlord PlayStation 4 video game');
    expect(urls.some((u) => u.includes('logo.png'))).toBe(false);
    expect(imageType(await fs.readFile(path.join(dir, 'art', 'unicorn.png')))).toBe('image/jpeg');
  });
});

describe('catalog/art.json', () => {
  it('downloads the listed link straight away, with no GitHub API call, and ignores links to other hosts', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'recomp-art-'));
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const urls: string[] = [];
    const fakeFetch = (async (url: string) => {
      urls.push(url);
      if (url.includes('api.github.com')) return new Response('{}', { status: 403 });
      return new Response(png);
    }) as typeof fetch;
    const sources = {
      dk64: { boxart: 'https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Nintendo_64/master/Named_Boxarts/Donkey%20Kong%2064%20(USA).png' },
      evil: { boxart: 'https://example.com/x.png' },
    };
    const art = new ArtFetcher(path.join(dir, 'art'), path.join(dir, 'cache'), fakeFetch, async () => null, false, undefined, async () => sources);
    const dk = Game.parse({ slug: 'dk64', title: 'Donkey Kong 64', console: 'N64', exePath: 'x.exe' });
    expect(await art.fetchOne(dk, 'boxart')).toMatchObject({ outcome: 'downloaded', source: sources.dk64.boxart });
    expect(urls).toEqual([sources.dk64.boxart]);
    const evil = Game.parse({ slug: 'evil', title: 'Nothing Like It', console: 'PC', exePath: 'x.exe' });
    await art.fetchOne(evil, 'boxart');
    expect(urls.some((u) => u.includes('example.com'))).toBe(false);
  });

  it('prefers the online list and falls back to the bundled one', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'recomp-art-'));
    const bundled = path.join(dir, 'art.json');
    await fs.writeFile(bundled, JSON.stringify({ a: { boxart: 'https://upload.wikimedia.org/a.jpg' } }));
    const online = (async () => Response.json({ b: { snap: 'https://upload.wikimedia.org/b.jpg' } })) as unknown as typeof fetch;
    const offline = (async () => {
      throw new Error('offline');
    }) as unknown as typeof fetch;
    expect(Object.keys(await loadArtSources(bundled, online))).toEqual(['b']);
    expect(Object.keys(await loadArtSources(bundled, offline))).toEqual(['a']);
    expect(await loadArtSources(path.join(dir, 'missing.json'), offline)).toEqual({});
  });
});

describe('ArtFetcher', () => {
  it('lists once, downloads the best match, skips symlinks and keeps existing art', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'recomp-art-'));
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const urls: string[] = [];
    const fakeFetch = (async (url: string) => {
      urls.push(url);
      if (url.endsWith('/git/trees/master')) return Response.json({ tree: [{ path: 'Named_Boxarts', type: 'tree', mode: '040000', sha: 'abc' }, { path: 'Named_Snaps', type: 'tree', mode: '040000', sha: 'def' }] });
      if (url.endsWith('/git/trees/abc') || url.endsWith('/git/trees/def'))
        return Response.json({
          tree: [
            { path: 'Donkey Kong 64 (USA) - Link.png', type: 'blob', mode: '120000', sha: '1' },
            { path: 'Donkey Kong 64 (USA).png', type: 'blob', mode: '100644', sha: '2' },
          ],
        });
      return new Response(png);
    }) as typeof fetch;
    const art = new ArtFetcher(path.join(dir, 'art'), path.join(dir, 'cache'), fakeFetch, async () => null, false);
    const game = Game.parse({ slug: 'dk64', title: 'DK64 Rekongpiled', artName: 'Donkey Kong 64', console: 'N64', exePath: 'x.exe' });

    const results = await art.fetchAll([game]);
    expect(results.map((r) => r.outcome)).toEqual(['downloaded', 'downloaded']);
    expect(results[0]!.source).toBe('Nintendo_-_Nintendo_64/Named_Boxarts/Donkey Kong 64 (USA).png');
    expect(urls.some((u) => u.includes('Link'))).toBe(false);
    expect(await fs.readFile(path.join(dir, 'art', 'dk64.png'))).toEqual(png);
    expect(await fs.readFile(path.join(dir, 'art', 'dk64-snap.png'))).toEqual(png);

    const again = await art.fetchAll([game]);
    expect(again.map((r) => r.outcome)).toEqual(['present', 'present']);
  });

  it('refuses non-PNG responses', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'recomp-art-'));
    const fakeFetch = (async (url: string) =>
      url.includes('/git/trees/master')
        ? Response.json({ tree: [{ path: 'Named_Boxarts', type: 'tree', mode: '040000', sha: 'a' }] })
        : url.includes('/git/trees/')
          ? Response.json({ tree: [{ path: 'Donkey Kong 64 (USA).png', type: 'blob', mode: '100644', sha: '2' }] })
          : new Response('../other/file.png')) as typeof fetch;
    const art = new ArtFetcher(path.join(dir, 'art'), path.join(dir, 'cache'), fakeFetch, async () => null, false);
    const game = Game.parse({ slug: 'dk64', title: 'Donkey Kong 64', console: 'N64', exePath: 'x.exe' });
    const r = await art.fetchOne(game, 'boxart');
    expect(r.outcome).toBe('error');
    expect(r.message).toMatch(/not a PNG/);
  });
});
