import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { catalogInfo, onlineCatalogFile, refreshOnlineCatalog, usableOnlineCatalog } from '../src/server/catalogOnline.js';

const good = (n = 1) => JSON.stringify({ games: Array.from({ length: n }, (_, i) => ({ slug: `g${i}`, title: `G${i}`, console: 'N64', exePath: 'g.exe' })) });
const respond = (status: number, body = '', etag?: string) =>
  (async () => new Response(status === 304 ? null : body, { status, headers: etag ? { etag } : {} })) as unknown as typeof fetch;

describe('online catalog', () => {
  let dataDir: string;
  beforeEach(async () => {
    dataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'recomp-catalog-'));
  });

  it('keeps a valid catalog and reports it updated, then unchanged', async () => {
    expect(await refreshOnlineCatalog(dataDir, respond(200, good(3), '"a"'))).toBe('updated');
    expect(await usableOnlineCatalog(dataDir)).toEqual({ file: onlineCatalogFile(dataDir), games: 3 });
    expect(await refreshOnlineCatalog(dataDir, respond(304))).toBe('unchanged');
    expect(await refreshOnlineCatalog(dataDir, respond(200, good(3)))).toBe('unchanged');
    expect((await catalogInfo(dataDir, 'online', 3)).lastError).toBeUndefined();
  });

  it('sends the etag back once it has a usable copy', async () => {
    await refreshOnlineCatalog(dataDir, respond(200, good(), '"v1"'));
    let sent: HeadersInit | undefined;
    await refreshOnlineCatalog(dataDir, (async (_u: string, init?: RequestInit) => ((sent = init?.headers), new Response(null, { status: 304 }))) as unknown as typeof fetch);
    expect(sent).toEqual({ 'If-None-Match': '"v1"' });
  });

  it('rejects a catalog this build cannot read and keeps the last good copy', async () => {
    await refreshOnlineCatalog(dataDir, respond(200, good(2)));
    expect(await refreshOnlineCatalog(dataDir, respond(200, JSON.stringify({ games: [{ slug: 'x', newField: true }] })))).toBe('rejected');
    expect(await refreshOnlineCatalog(dataDir, respond(200, 'not json'))).toBe('rejected');
    expect((await usableOnlineCatalog(dataDir))?.games).toBe(2);
    expect((await catalogInfo(dataDir, 'online')).lastError).toMatch(/newer Recompendium/);
  });

  it('survives being offline or a server error', async () => {
    const offline = (async () => {
      throw new Error('getaddrinfo ENOTFOUND');
    }) as unknown as typeof fetch;
    expect(await refreshOnlineCatalog(dataDir, offline)).toBe('failed');
    expect(await refreshOnlineCatalog(dataDir, respond(500))).toBe('failed');
    expect(await usableOnlineCatalog(dataDir)).toBeNull();
    expect((await catalogInfo(dataDir, 'bundled')).lastError).toMatch(/500/);
  });
});
