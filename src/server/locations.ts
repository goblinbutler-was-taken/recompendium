import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Where things live. The app (src/app) passes its own paths in; these are the defaults for the dev server and CLIs,
 * and they match what the app uses, so both share one data folder.
 */

/** The project folder (or app.asar in a packaged app): same depth from src/server (tsx) and dist/server (built). */
export const appRoot = fileURLToPath(new URL('../../', import.meta.url));

/** The bundled, read-only catalog. RECOMPENDIUM_CATALOG points at another one (e.g. while editing it). */
export const catalogFile = (root = appRoot) => process.env.RECOMPENDIUM_CATALOG ?? path.join(root, 'catalog', 'games.json');

/** The built web UI. */
export const webDir = (root = appRoot) => path.join(root, 'dist', 'web');

/** %APPDATA%\Recompendium (Electron's userData for this app), or RECOMPENDIUM_DATA_DIR. */
export function dataDir(): string {
  if (process.env.RECOMPENDIUM_DATA_DIR) return process.env.RECOMPENDIUM_DATA_DIR;
  const appData = process.env.APPDATA ?? path.join(os.homedir(), 'AppData', 'Roaming');
  return path.join(appData, 'Recompendium');
}

/** The suggested games folder: \Recompendium\Games on the drive the app runs from. */
export function defaultGamesDir(exePath = process.execPath): string {
  const drive = path.win32.parse(path.win32.resolve(exePath)).root || 'C:\\';
  return path.win32.join(drive, 'Recompendium', 'Games');
}

/** RECOMPENDIUM_GAMES_DIR overrides the games folder from settings.json (handy for testing against a scratch folder). */
export const gamesDirOverride = () => process.env.RECOMPENDIUM_GAMES_DIR || undefined;
