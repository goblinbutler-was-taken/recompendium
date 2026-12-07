// npm run sync -- <slug> ... [--force]
// Installs or updates only the named games. Uses the app's data and games folders.
import path from 'node:path';
import { GitHubClient } from './github.js';
import { loadResolvedLibrary } from './library.js';
import * as where from './locations.js';
import { defaultMirror, syncGame, type SyncDeps } from './sync.js';

const dataDir = where.dataDir();
const catalogFile = where.catalogFile();
const args = process.argv.slice(2);
const force = args.includes('--force');
const slugs = args.filter((a) => !a.startsWith('--'));
if (!slugs.length) {
  console.error('Name the games to install or update: npm run sync -- <slug> ...');
  process.exit(1);
}

const deps: SyncDeps = {
  dataDir,
  library: () => loadResolvedLibrary(catalogFile, dataDir, { gamesDir: where.gamesDirOverride() }),
  gh: new GitHubClient(path.join(dataDir, 'github-cache.json')),
  mirror: defaultMirror,
  // The CLI can't see the app's processes; Windows will refuse to overwrite a running exe anyway.
  isRunning: () => false,
  log: (e) => console.log(`${e.level === 'info' ? ' ' : e.level === 'warn' ? '!' : 'x'} ${e.slug ? `[${e.slug}] ` : ''}${e.message}`),
};

const lib = await deps.library();
console.log(`Games folder: ${lib.root}`);
const unknown = slugs.filter((s) => !lib.games.some((g) => g.slug === s));
if (unknown.length) {
  console.error(`Unknown slug(s): ${unknown.join(', ')}`);
  process.exit(1);
}
let failed = 0;
for (const game of lib.games.filter((g) => slugs.includes(g.slug))) {
  const r = await syncGame(deps, lib, game, { force, install: true });
  if (r.outcome === 'error' || r.outcome === 'blocked') failed++;
}
process.exit(failed ? 1 : 0);
