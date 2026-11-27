import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { CatalogGame } from '../shared/schema.js';
import { extractArchive, overlay } from './installer.js';
import { recordInstall, upsertMyGame, type InstallState } from './userdata.js';

const TAR = process.platform === 'win32' ? path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'tar.exe') : 'tar';

/** Lists the zip (nothing is extracted) and returns where its pack file is: "" at the top, "<folder>" one level down. */
export async function packRootIn(zip: string): Promise<string | undefined> {
  const names = await new Promise<string[]>((resolve) => {
    const p = spawn(TAR, ['-tf', zip], { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });
    let out = '';
    p.stdout.on('data', (d: Buffer) => (out += d.toString()));
    p.once('error', () => resolve([]));
    p.once('exit', () => resolve(out.split(/\r?\n/)));
  });
  for (const n of names) {
    const m = /^(?:([^/\\]+)[/\\])?recompendium-pack\.json$/i.exec(n.trim());
    if (m) return m[1] ?? '';
  }
  return undefined;
}

/**
 * Install a game pack from its .zip: unpack it into the games folder's _staging, lay it over `<games folder>\<slug>`
 * (saves and other preserved paths of a game already there are kept, nothing is deleted), then register it.
 */
export async function installPack(
  zip: string,
  gamesDir: string,
  dataDir: string,
  catalog: { slug: string; preserve?: string[] }[],
): Promise<{ slug: string; version?: string }> {
  const root = await packRootIn(zip);
  if (root === undefined) throw new NotAPackError(`${path.basename(zip)} isn't a Recompendium game pack (no ${PACK_FILE} inside).`);
  const staging = path.join(gamesDir, '_staging', `pack-${Date.now()}`);
  try {
    await extractArchive(zip, staging);
    const src = root ? path.join(staging, root) : staging;
    const pack = JSON.parse((await fs.readFile(path.join(src, PACK_FILE), 'utf8')).replace(/^\uFEFF/, '')) as Pack;
    const slug = pack.slug ?? pack.game?.slug ?? root;
    if (!slug || /[\\/:*?"<>|]/.test(slug) || slug.startsWith('.') || slug.startsWith('_')) throw new Error(`The pack names no usable game (slug "${slug}").`);
    delete pack.applied; // a fresh drop always registers its version
    await fs.writeFile(path.join(src, PACK_FILE), JSON.stringify(pack, null, 2) + '\n');
    const preserve = catalog.find((g) => g.slug === slug)?.preserve ?? pack.game?.preserve ?? [];
    await overlay(src, path.join(gamesDir, slug), preserve);
    await applyPacks(gamesDir, dataDir, new Set(catalog.map((g) => g.slug)));
    return { slug, version: pack.install?.installedVersion };
  } finally {
    await fs.rm(staging, { recursive: true, force: true }).catch(() => {});
  }
}

export class NotAPackError extends Error {}

/**
 * Drop-in game packs. A pack is one game's folder, zipped: unzipped into the games folder it lands as
 * `<games folder>\<slug>\`, holding the installed game plus `recompendium-pack.json`:
 *   { "slug": "fefw-s2", "game": { ...catalog entry, only needed when the catalog lacks it }, "install": { installedVersion, ... } }
 * The first library load after it appears adds `game` to my-games.json (unless the catalog has that slug), records
 * `install` in installs.json, and stamps the file with "applied", so a later update of the game isn't undone. Dropping
 * in a newer pack (a fresh file, no "applied") records its version again.
 */
export const PACK_FILE = 'recompendium-pack.json';

interface Pack {
  slug?: string;
  game?: CatalogGame;
  install?: InstallState;
  applied?: string;
}

/** Register the packs dropped into `gamesDir` since the last load. Returns the slugs applied. Bad packs are skipped. */
export async function applyPacks(gamesDir: string, dataDir: string, catalogSlugs: Set<string>): Promise<string[]> {
  const dirs = await fs.readdir(gamesDir, { withFileTypes: true }).catch(() => []);
  const applied: string[] = [];
  for (const d of dirs) {
    if (!d.isDirectory()) continue;
    const file = path.join(gamesDir, d.name, PACK_FILE);
    let pack: Pack;
    try {
      pack = JSON.parse((await fs.readFile(file, 'utf8')).replace(/^﻿/, '')) as Pack;
    } catch {
      continue; // no pack here (or unreadable): an ordinary game folder
    }
    if (pack.applied) continue;
    const slug = pack.slug ?? pack.game?.slug ?? d.name;
    try {
      if (pack.game && !catalogSlugs.has(pack.game.slug)) await upsertMyGame(dataDir, pack.game);
      if (pack.install) await recordInstall(dataDir, slug, pack.install);
      await fs.writeFile(file, JSON.stringify({ ...pack, applied: new Date().toISOString() }, null, 2) + '\n');
      applied.push(slug);
    } catch {
      // An invalid entry is left unapplied (and unstamped) rather than breaking the library.
    }
  }
  return applied;
}
