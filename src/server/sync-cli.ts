// npm run sync [-- <slug> ...] [--force]
// With no slug: updates the games that are installed (never installs new ones). With slugs: installs those games if
// missing, or updates them. Uses the app's data folder and games folder (set them up in the app first).
import path from 'node:path';
import { GitHubClient } from './github.js';
import { loadResolvedLibrary } from './library.js';
import * as where from './locations.js';
import { NOT_INSTALLED, defaultMirror, recordSyncFinished, syncGame, type SyncDeps } from './sync.js';

const dataDir = where.dataDir();
const catalogFile = where.catalogFile();
const args = process.argv.slice(2);
const force = args.includes('--force');
const slugs = args.filter((a) => !a.startsWith('--'));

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
let notInstalled = 0;
for (const game of lib.games.filter((g) => !slugs.length || slugs.includes(g.slug))) {
  // Naming a game installs it; a run over everything only updates what is installed.
  const r = await syncGame(deps, lib, game, { force, install: slugs.length > 0 });
  if (r.outcome === 'error' || r.outcome === 'blocked') failed++;
  if (r.message === NOT_INSTALLED) notInstalled++;
}
if (notInstalled) console.log(`  Skipped ${notInstalled} game(s) that aren't installed (npm run sync -- <slug> installs one).`);
// A full run counts as the app's update check too: opening it right after won't check everything again.
if (!slugs.length) await recordSyncFinished(dataDir);
process.exit(failed ? 1 : 0);
