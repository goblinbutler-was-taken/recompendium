// npm run art:sources
// Writes catalog/art.json: for every game in catalog/games.json, the direct link of its box art and screenshot, found
// the same way the app searches (libretro-thumbnails, Wikipedia, the project's repo). New installs download those links
// at once instead of searching, which needs many GitHub API calls. Run it with GITHUB_TOKEN set (e.g. from `gh auth
// token`) after adding games. Only the public catalog is read: games you added yourself never go in the file.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { ArtFetcher, type ArtKind, type ArtSources } from './art.js';
import { parseCatalog } from './library.js';
import { catalogFile } from './locations.js';

const file = catalogFile();
const out = path.join(path.dirname(file), 'art.json');
const games = parseCatalog(await fs.readFile(file, 'utf8'), file).games;
const old = (await fs.readFile(out, 'utf8').then(JSON.parse, () => ({}))) as ArtSources;
const art = new ArtFetcher('', path.join(os.tmpdir(), 'recompendium-art-index'));

const sources: ArtSources = {};
let found = 0;
let kept = 0;
for (const g of games) {
  for (const kind of ['boxart', 'snap'] as ArtKind[]) {
    if (kind === 'boxart' && g.coverImage) continue;
    const r = await art.locate(g as Parameters<ArtFetcher['locate']>[0], kind);
    // A failed lookup (rate limit, network) keeps the link from the last run.
    const url = r.url ?? (r.outcome === 'error' ? old[g.slug]?.[kind] : undefined);
    if (r.url) found++;
    else if (url) kept++;
    if (url) (sources[g.slug] ??= {})[kind] = url;
    if (!r.url) console.log(`${r.outcome === 'error' ? 'x' : '!'} [${g.slug}] ${kind}: ${r.message ?? r.outcome}`);
  }
}
const sorted = Object.fromEntries(Object.entries(sources).sort(([a], [b]) => a.localeCompare(b)));
await fs.writeFile(out, `${JSON.stringify(sorted, null, 1)}\n`, 'utf8');
console.log(`${games.length} games: ${found} links found, ${kept} kept from the last run -> ${out}`);
