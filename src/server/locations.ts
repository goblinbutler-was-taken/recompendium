import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Where things live. The app (src/app) passes its own paths in; these are the defaults for the dev server and CLIs,
 * and they match what the app uses, so both share one data folder.
 */

/** The project folder (or app.asar in a packaged app): same depth from src/server (tsx) and dist/server (built). */
export const appRoot = fileURLToPath(new URL('../../', import.meta.url));

/**
 * A portable copy: a `portable.txt` next to Recompendium.exe keeps everything in that folder instead of the PC's
 * profile (Data\ for settings and installs, Games\ for the games), and a `catalog.json` there replaces the bundled
 * catalog (a themed edition, e.g. Switch 2 only). Nothing is written outside the folder, so it can be zipped up with
 * its games pre-installed, moved or copied to another PC.
 */
export function portableDir(exePath = process.execPath): string | undefined {
  const dir = path.dirname(exePath);
  return fs.existsSync(path.join(dir, 'portable.txt')) ? dir : undefined;
}

/** The bundled, read-only catalog. RECOMPENDIUM_CATALOG points at another one (e.g. while editing it). */
export const catalogFile = (root = appRoot) => {
  if (process.env.RECOMPENDIUM_CATALOG) return process.env.RECOMPENDIUM_CATALOG;
  const p = portableDir();
  if (p && fs.existsSync(path.join(p, 'catalog.json'))) return path.join(p, 'catalog.json');
  return path.join(root, 'catalog', 'games.json');
};

/** The built web UI. */
export const webDir = (root = appRoot) => path.join(root, 'dist', 'web');

/** %APPDATA%\Recompendium (Electron's userData for this app), or RECOMPENDIUM_DATA_DIR. */
export function dataDir(): string {
  if (process.env.RECOMPENDIUM_DATA_DIR) return process.env.RECOMPENDIUM_DATA_DIR;
  const p = portableDir();
  if (p) return path.join(p, 'Data');
  const appData = process.env.APPDATA ?? path.join(os.homedir(), 'AppData', 'Roaming');
  return path.join(appData, 'Recompendium');
}

/** The suggested games folder: \Recompendium\Games on the drive the app runs from. */
export function defaultGamesDir(exePath = process.execPath): string {
  const drive = path.win32.parse(path.win32.resolve(exePath)).root || 'C:\\';
  return path.win32.join(drive, 'Recompendium', 'Games');
}

/**
 * RECOMPENDIUM_GAMES_DIR overrides the games folder from settings.json (handy for testing against a scratch folder);
 * a portable copy always uses its own Games\ folder.
 */
export const gamesDirOverride = () => {
  if (process.env.RECOMPENDIUM_GAMES_DIR) return process.env.RECOMPENDIUM_GAMES_DIR;
  const p = portableDir();
  return p ? path.join(p, 'Games') : undefined;
};
