import fs from 'node:fs/promises';
import path from 'node:path';
import type { CatalogInfo } from '../shared/api.js';
import { parseCatalog } from './library.js';

/**
 * The online catalog: the app fetches catalog/games.json from the project's public repo on start and every few hours,
 * so new games and fixed entries arrive without a new build. A copy that passes this build's schema is kept in the data
 * folder and used from then on; when the fetch fails or a newer catalog needs a newer app, the last good copy (or else
 * the catalog bundled with the app) stays in use.
 */
export const CATALOG_URL = 'https://raw.githubusercontent.com/goblinbutler-was-taken/recompendium/main/catalog/games.json';
export const onlineCatalogFile = (dataDir: string) => path.join(dataDir, 'catalog-online.json');
const metaFile = (dataDir: string) => path.join(dataDir, 'catalog-online.meta.json');


interface Meta {
  etag?: string;
  updatedAt?: string;
  checkedAt?: string;
  lastError?: string;
}

async function readMeta(dataDir: string): Promise<Meta> {
  try {
    return JSON.parse(await fs.readFile(metaFile(dataDir), 'utf8')) as Meta;
  } catch {
    return {};
  }
}
async function writeAtomic(file: string, text: string) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(`${file}.tmp`, text, 'utf8');
  await fs.rename(`${file}.tmp`, file);
}

/** The cached online catalog, if there is one and this build can read it. */
export async function usableOnlineCatalog(dataDir: string): Promise<{ file: string; games: number } | null> {
  const file = onlineCatalogFile(dataDir);
  try {
    return { file, games: parseCatalog(await fs.readFile(file, 'utf8'), file).games.length };
  } catch {
    return null;
  }
}

export type RefreshOutcome = 'updated' | 'unchanged' | 'rejected' | 'failed';

/** Fetch the online catalog; keep it only if it parses and passes this build's schema. */
export async function refreshOnlineCatalog(dataDir: string, fetchImpl: typeof fetch = fetch, url = CATALOG_URL): Promise<RefreshOutcome> {
  const meta = await readMeta(dataDir);
  const now = new Date().toISOString();
  const save = (m: Meta) => writeAtomic(metaFile(dataDir), JSON.stringify(m, null, 2));
  let res: Response;
  try {
    res = await fetchImpl(url, { headers: meta.etag && (await usableOnlineCatalog(dataDir)) ? { 'If-None-Match': meta.etag } : {}, signal: AbortSignal.timeout(20_000) });
  } catch (e) {
    await save({ ...meta, checkedAt: now, lastError: `Couldn't reach GitHub: ${(e as Error).message}` });
    return 'failed';
  }
  if (res.status === 304) {
    await save({ ...meta, checkedAt: now, lastError: undefined });
    return 'unchanged';
  }
  if (!res.ok) {
    await save({ ...meta, checkedAt: now, lastError: `GitHub answered ${res.status}` });
    return 'failed';
  }
  const text = await res.text();
  try {
    parseCatalog(text, 'the online catalog');
  } catch (e) {
    // Most often a newer catalog that needs a newer Recompendium: keep what we have.
    await save({ ...meta, checkedAt: now, lastError: `The online catalog needs a newer Recompendium (${(e as Error).message})` });
    return 'rejected';
  }
  const file = onlineCatalogFile(dataDir);
  const old = await fs.readFile(file, 'utf8').catch(() => null);
  if (old !== text) await writeAtomic(file, text);
  await save({ etag: res.headers.get('etag') ?? undefined, updatedAt: old === text ? meta.updatedAt : now, checkedAt: now });
  return old === text ? 'unchanged' : 'updated';
}

export async function catalogInfo(dataDir: string, source: CatalogInfo['source'], games?: number): Promise<CatalogInfo> {
  const m = await readMeta(dataDir);
  return { source, games, updatedAt: m.updatedAt, checkedAt: m.checkedAt, lastError: m.lastError };
}
