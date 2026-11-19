// npm run art [-- <slug> ...] [--force] [--auto]
// Downloads box art + a screenshot for each game (libretro-thumbnails, Wikipedia, the project's repo) into the data
// folder's art\, the same place the app keeps it. --auto includes the tiles made from your ROM folders.
import path from 'node:path';
import { ArtFetcher } from './art.js';
import { autoGames, romDirsOf } from './emulated.js';
import { loadResolvedLibrary } from './library.js';
import * as where from './locations.js';
import { RomLibrary } from './roms.js';

const dataDir = where.dataDir();
const args = process.argv.slice(2);
const slugs = args.filter((a) => !a.startsWith('--'));

const lib = await loadResolvedLibrary(where.catalogFile(), dataDir, { gamesDir: where.gamesDirOverride() });
// Tiles added automatically for emulated consoles need art too.
if (lib.emulated.length) lib.games.push(...autoGames(lib, await new RomLibrary(path.join(dataDir, 'rom-index.json')).scan(romDirsOf(lib))).games);
const art = new ArtFetcher(path.join(dataDir, 'art'), path.join(dataDir, 'art-index'));
const results = await art.fetchAll(
  lib.games.filter((g) => !slugs.length || slugs.includes(g.slug) || (args.includes('--auto') && g.notes?.startsWith('Added automatically'))),
  args.includes('--force'),
);
for (const r of results) {
  const mark = r.outcome === 'downloaded' || r.outcome === 'present' ? ' ' : r.outcome === 'error' ? 'x' : '!';
  console.log(`${mark} [${r.slug}] ${r.kind}: ${r.outcome}${r.source ? ` ← ${r.source}` : ''}${r.message ? ` (${r.message})` : ''}`);
}
process.exit(results.some((r) => r.outcome === 'error') ? 1 : 0);
