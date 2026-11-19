import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { CACHE_TTL_MS, GitHubBudget, GitHubClient, RateLimitError, compareVersions, parseChecksums, updateState } from '../src/server/github.js';
import { slugify, titleFromFolder } from '../src/server/wizard.js';

const HASH = 'a'.repeat(64);

describe('parseChecksums', () => {
  it('reads sha256sum and BSD formats', () => {
    expect(
      parseChecksums(`${HASH}  Game-Windows.zip\n${'B'.repeat(64)} *dist/Game-Linux.zip\nSHA256 (Game-Mac.zip) = ${'c'.repeat(64)}\njunk`),
    ).toEqual({ 'Game-Windows.zip': HASH, 'Game-Linux.zip': 'b'.repeat(64), 'Game-Mac.zip': 'c'.repeat(64) });
  });
});

describe('compareVersions', () => {
  it('compares numerically and ignores a v prefix', () => {
    expect(compareVersions('v1.2.0', '1.2')).toBe(0);
    expect(compareVersions('1.2.0', 'v1.10.0')).toBe(-1);
    expect(compareVersions('v2.0.0', 'v1.9.9')).toBe(1);
    expect(compareVersions('nightly', 'v1.0')).toBe(-1);
  });
});

describe('updateState', () => {
  const rel = { tag: 'decompilation', publishedAt: '2026-10-21T07:59:36Z' };
  it('uses the publish date for fixed-tag projects', () => {
    expect(updateState('decompilation', '2026-10-01', rel)).toBe('update-available');
    expect(updateState('decompilation', '2026-10-21T07:59:36Z', rel)).toBe('up-to-date');
    expect(updateState('decompilation', undefined, rel)).toBe('up-to-date');
  });
  it('compares versions otherwise', () => {
    expect(updateState('v1.0.0', undefined, { tag: 'v1.2.2', publishedAt: '' })).toBe('update-available');
    expect(updateState(undefined, undefined, { tag: 'v1.2.2', publishedAt: '' })).toBe('unknown-installed');
  });
});

describe('GitHubClient cache', () => {
  it('serves from cache for 6 hours, then refetches; stale cache survives a failure', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'recomp-gh-'));
    let now = 1_000_000;
    let calls = 0;
    let fail = false;
    const fakeFetch = (async (url: string) => {
      calls++;
      if (fail) throw new Error('offline');
      if (url.endsWith('SHA256SUMS.txt')) return new Response(`${HASH}  Game-Windows.zip\n`);
      return Response.json({
        tag_name: 'v1.1.0',
        name: 'v1.1.0',
        html_url: 'https://github.com/o/r/releases/tag/v1.1.0',
        published_at: '2026-01-01T00:00:00Z',
        prerelease: false,
        assets: [
          { name: 'Game-Windows.zip', size: 10, browser_download_url: 'https://x/Game-Windows.zip', digest: `sha256:${'d'.repeat(64)}` },
          { name: 'SHA256SUMS.txt', size: 80, browser_download_url: 'https://x/SHA256SUMS.txt' },
        ],
      });
    }) as typeof fetch;

    const gh = new GitHubClient(path.join(dir, 'cache.json'), fakeFetch, () => now, async () => null);
    const rel = await gh.latestRelease('o/r');
    expect(rel.tag).toBe('v1.1.0');
    expect(rel.checksumAsset?.name).toBe('SHA256SUMS.txt');
    expect(rel.checksums['Game-Windows.zip']).toBe(HASH); // SHA256SUMS wins over the API digest
    expect(calls).toBe(2);

    now += CACHE_TTL_MS - 1;
    await gh.latestRelease('o/r');
    expect(calls).toBe(2);

    // A fresh client reads the cache from disk.
    await new GitHubClient(path.join(dir, 'cache.json'), fakeFetch, () => now, async () => null).latestRelease('o/r');
    expect(calls).toBe(2);

    now += 2;
    fail = true;
    expect((await gh.latestRelease('o/r')).tag).toBe('v1.1.0');
    expect(calls).toBe(3);
  });

  it('with prerelease, takes the newest release of any kind and caches it separately', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'recomp-gh-'));
    const urls: string[] = [];
    const rel = (tag: string, prerelease: boolean) => ({ tag_name: tag, name: tag, html_url: '', published_at: '2026-10-01T00:00:00Z', prerelease, assets: [] });
    const fakeFetch = (async (url: string) => {
      urls.push(url);
      return Response.json(url.endsWith('/latest') ? rel('v1.2.5', false) : [rel('v1.3.0-rc6', true)]);
    }) as typeof fetch;
    const gh = new GitHubClient(path.join(dir, 'cache.json'), fakeFetch, () => 1, async () => null);
    expect((await gh.latestRelease('o/r')).tag).toBe('v1.2.5');
    expect((await gh.latestRelease('o/r', false, { prerelease: true })).tag).toBe('v1.3.0-rc6');
    expect(urls.filter((u) => u.includes('per_page'))).toHaveLength(1);
  });

  it('reads Forgejo and static release.json sources without ever sending the GitHub token', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'recomp-gh-'));
    const seen: { url: string; auth?: string }[] = [];
    const rel = (tag: string) => ({
      tag_name: tag, name: tag, html_url: `https://x/${tag}`, published_at: '2026-11-02T00:32:45Z', prerelease: false,
      assets: [{ name: `emu-${tag}-win_x64.zip`, size: 5, browser_download_url: `https://x/${tag}.zip`, digest: 'sha256:' + 'a'.repeat(64) }],
    });
    const fakeFetch = (async (url: string, init?: RequestInit) => {
      seen.push({ url, auth: (init?.headers as Record<string, string> | undefined)?.Authorization });
      return Response.json(rel(url.includes('stable.') ? 'v0.2.1' : '1.3.352'));
    }) as typeof fetch;
    const gh = new GitHubClient(path.join(dir, 'cache.json'), fakeFetch, () => 1, async () => 'secret-token');
    const ryu = await gh.latestRelease('Ryubing/Canary', false, { source: { forgejo: 'https://git.ryujinx.app/' } });
    expect(ryu.tag).toBe('1.3.352');
    expect(seen[0]!.url).toBe('https://git.ryujinx.app/api/v1/repos/Ryubing/Canary/releases/latest');
    const eden = await gh.latestRelease('eden-emu/eden', false, { source: { json: 'https://stable.eden-emu.dev/latest/release.json' } });
    expect(eden.checksums['emu-v0.2.1-win_x64.zip']).toBe('a'.repeat(64));
    expect(seen.every((s) => !s.auth)).toBe(true);
  });

  it('reads a GitLab release: files linked as uploads in the notes, with the SHA-256 lines found there', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'recomp-gh-'));
    const sum = 'b'.repeat(64);
    const notes = [
      '**Downloads**',
      '- Windows:',
      '  [Power Moon Recomp-0.2.1-windows.zip](/uploads/c2943d662cc803b10ca028c02907c8c5/Power_Moon_Recomp-0.2.1-windows.zip)',
      'SHA-256',
      '```',
      `${sum}  Power Moon Recomp-0.2.1-windows.zip`,
      '```',
    ].join('\n');
    const seen: { url: string; auth?: string }[] = [];
    const fakeFetch = (async (url: string, init?: RequestInit) => {
      seen.push({ url, auth: (init?.headers as Record<string, string> | undefined)?.Authorization });
      if (!url.includes('/releases')) return Response.json({ id: 88379810 });
      return Response.json([
        { tag_name: 'v0.3.0', released_at: '2026-12-01T00:00:00Z', upcoming_release: true, description: '' },
        { tag_name: 'v0.2.1', name: 'Power Moon Recomp 0.2.1', released_at: '2026-11-04T16:59:35Z', description: notes, assets: { links: [] } },
      ]);
    }) as typeof fetch;
    const gh = new GitHubClient(path.join(dir, 'cache.json'), fakeFetch, () => 1, async () => 'secret-token');
    const r = await gh.latestRelease('zz-dev/power-moon-recomp', false, { source: { gitlab: 'https://gitlab.com/' } });
    expect(seen[0]!.url).toBe('https://gitlab.com/api/v4/projects/zz-dev%2Fpower-moon-recomp/releases?per_page=50');
    expect(r.tag).toBe('v0.2.1');
    expect(r.assets).toEqual([
      {
        name: 'Power_Moon_Recomp-0.2.1-windows.zip',
        size: 0,
        url: 'https://gitlab.com/-/project/88379810/uploads/c2943d662cc803b10ca028c02907c8c5/Power_Moon_Recomp-0.2.1-windows.zip',
        digest: `sha256:${sum}`,
      },
    ]);
    expect(r.checksums['Power_Moon_Recomp-0.2.1-windows.zip']).toBe(sum);
    expect(seen[1]!.url).toBe('https://gitlab.com/api/v4/projects/zz-dev%2Fpower-moon-recomp');
    expect(parseChecksums('- `' + sum + '` Power Moon Recomp-0.2.0-windows.zip')['Power Moon Recomp-0.2.0-windows.zip']).toBe(sum);
    expect(seen.every((s) => !s.auth)).toBe(true);
  });

  it('with a tag pattern, skips releases whose tag does not match (test builds, unrelated packages)', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'recomp-gh-'));
    const rel = (tag: string, prerelease: boolean) => ({ tag_name: tag, name: tag, html_url: '', published_at: '2026-11-06T00:00:00Z', prerelease, assets: [] });
    const fakeFetch = (async () =>
      Response.json([rel('branch-fix-oot-blackscreen-1', true), rel('9.0.2-av1-mingw-1', false), rel('daily-20261106', true), rel('daily-20261105', true)])) as typeof fetch;
    const gh = new GitHubClient(path.join(dir, 'cache.json'), fakeFetch, () => 1, async () => null);
    expect((await gh.latestRelease('o/r', false, { prerelease: true, tagPattern: '^daily-\\d{8}$' })).tag).toBe('daily-20261106');
    await expect(gh.latestRelease('o/r', true, { tagPattern: '^daily-\\d{8}$' })).rejects.toThrow(/no recent release/); // dailies are all prereleases
  });
});

describe('without a token', () => {
  it('turns GitHub rate-limiting into a friendly message, stops asking until the reset, and keeps serving the cache', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'recomp-gh-'));
    let now = 1_000_000;
    const reset = Math.floor((now + 30 * 60_000) / 1000);
    let calls = 0;
    let limited = false;
    const fakeFetch = (async () => {
      calls++;
      const headers = { 'x-ratelimit-remaining': limited ? '0' : '59', 'x-ratelimit-reset': String(reset) };
      if (limited) return new Response('{"message":"API rate limit exceeded"}', { status: 403, headers });
      return Response.json({ tag_name: 'v1', name: 'v1', html_url: '', published_at: '2026-10-01T00:00:00Z', prerelease: false, assets: [] }, { headers });
    }) as typeof fetch;
    const budget = new GitHubBudget(() => now);
    const gh = new GitHubClient(path.join(dir, 'cache.json'), fakeFetch, () => now, async () => null, budget);
    expect((await gh.latestRelease('o/cached')).tag).toBe('v1');
    expect(budget.remaining).toBe(59);

    limited = true;
    const err = await gh.latestRelease('o/new').catch((e: Error) => e);
    expect(err).toBeInstanceOf(RateLimitError);
    expect((err as Error).message).toMatch(/^GitHub is rate-limiting update checks until .+\. Add a GitHub token in Settings for faster checks\.$/);
    expect(budget.limited()).toBe(true);
    // Until the window resets nothing more is sent; a forced check of a cached repo still answers from the cache.
    const before = calls;
    await expect(gh.latestRelease('o/other')).rejects.toBeInstanceOf(RateLimitError);
    expect((await gh.latestRelease('o/cached', true)).tag).toBe('v1');
    expect(calls).toBe(before);
    expect(budget.low(20)).toBe(true);
    now += 31 * 60_000;
    expect(budget.limited()).toBe(false);
  });

  it('a 403 that is not a rate limit is reported as it is', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'recomp-gh-'));
    const fakeFetch = (async () => new Response('{}', { status: 403, headers: { 'x-ratelimit-remaining': '42' } })) as typeof fetch;
    const gh = new GitHubClient(path.join(dir, 'cache.json'), fakeFetch, () => 1, async () => null);
    await expect(gh.latestRelease('o/r')).rejects.toThrow('GitHub returned 403 for o/r');
  });
});

describe('wizard helpers', () => {
  it('derives title, version and slug from a folder name', () => {
    expect(titleFromFolder('Zelda64Recompiled-v1.2.0-Windows')).toEqual({ title: 'Zelda64 Recompiled', version: 'v1.2.0' });
    expect(titleFromFolder('bluewake')).toEqual({ title: 'bluewake', version: undefined });
    expect(slugify('Zelda64Recompiled-v1.2.0')).toBe('zelda64-recompiled-v1-2-0');
  });
});
