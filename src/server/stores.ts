import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { Game } from '../shared/schema.js';

const win = path.win32;

/** Read one value from the Windows registry with reg.exe (no native modules). */
function regValue(key: string, name: string): Promise<string | undefined> {
  return new Promise((resolve) => {
    execFile('reg.exe', ['query', key, '/v', name], { windowsHide: true }, (err, stdout) => {
      if (err) return resolve(undefined);
      const m = new RegExp(`^\\s*${name}\\s+REG_\\w+\\s+(.*)$`, 'im').exec(stdout);
      resolve(m?.[1]?.trim());
    });
  });
}

/** Steam library folders: Steam's own folder plus every "path" in libraryfolders.vdf. */
export async function steamLibraries(steamRoot?: string): Promise<string[]> {
  const root = steamRoot ?? (await regValue('HKCU\\Software\\Valve\\Steam', 'SteamPath'))?.replace(/\//g, '\\') ?? 'C:\\Program Files (x86)\\Steam';
  const libs = [win.normalize(root)];
  const vdf = await fs.readFile(win.join(root, 'steamapps', 'libraryfolders.vdf'), 'utf8').catch(() => '');
  for (const m of vdf.matchAll(/"path"\s+"([^"]+)"/g)) libs.push(win.normalize(m[1]!.replace(/\\\\/g, '\\')));
  return [...new Set(libs.map((l) => l.toLowerCase()))].map((l) => libs.find((x) => x.toLowerCase() === l)!);
}

/** Install folder of a Steam app, from its appmanifest in whichever library holds it. */
export async function steamInstallDir(appId: number, libraries: string[]): Promise<string | undefined> {
  for (const lib of libraries) {
    const acf = await fs.readFile(win.join(lib, 'steamapps', `appmanifest_${appId}.acf`), 'utf8').catch(() => '');
    const dir = /"installdir"\s+"([^"]+)"/.exec(acf)?.[1];
    if (dir) return win.join(lib, 'steamapps', 'common', dir);
  }
  return undefined;
}

/** Install folder of a GOG game, as recorded by GOG Galaxy / the GOG installers. */
export async function gogInstallDir(gameId: string): Promise<string | undefined> {
  for (const key of [`HKLM\\SOFTWARE\\WOW6432Node\\GOG.com\\Games\\${gameId}`, `HKLM\\SOFTWARE\\GOG.com\\Games\\${gameId}`]) {
    const p = await regValue(key, 'path');
    if (p) return win.normalize(p);
  }
  return undefined;
}

export type Installs = Record<string, string>;

/** Path context for a library: its root plus where its store games are installed. */
export async function pathContext(lib: { root: string; games: Pick<Game, 'slug' | 'store'>[] }): Promise<{ root: string; installs: Installs }> {
  return { root: lib.root, installs: await storeLocator.locate(lib.games) };
}

/**
 * Where each store-bought game is installed (slug → folder), for %GameInstall%.
 * Steam wins over GOG when both are set and installed. Cached briefly: the UI asks often, installs change rarely.
 */
export class StoreLocator {
  private cached: { at: number; key: string; installs: Installs } | null = null;

  constructor(
    private readonly ttlMs = 30_000,
    private readonly now = () => Date.now(),
  ) {}

  async locate(games: Pick<Game, 'slug' | 'store'>[]): Promise<Installs> {
    const withStore = games.filter((g) => g.store?.steam || g.store?.gog);
    const key = JSON.stringify(withStore.map((g) => [g.slug, g.store]));
    if (this.cached && this.cached.key === key && this.now() - this.cached.at < this.ttlMs) return this.cached.installs;
    const installs: Installs = {};
    if (withStore.length) {
      const libraries = withStore.some((g) => g.store?.steam) ? await steamLibraries() : [];
      for (const g of withStore) {
        const dir = (g.store?.steam ? await steamInstallDir(g.store.steam, libraries) : undefined) ?? (g.store?.gog ? await gogInstallDir(g.store.gog) : undefined);
        if (dir) installs[g.slug] = dir;
      }
    }
    this.cached = { at: this.now(), key, installs };
    return installs;
  }
}

export const storeLocator = new StoreLocator();
