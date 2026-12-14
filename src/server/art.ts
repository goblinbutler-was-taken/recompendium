import fs from 'node:fs/promises';
import path from 'node:path';
import { primaryConsole } from '../shared/consoles.js';
import type { Game } from '../shared/schema.js';
import { envToken } from './archive.js';
import { GitHubBudget, RateLimitError } from './github.js';

/** games.json "console" values -> libretro-thumbnails repos (github.com/libretro-thumbnails). */
export const LIBRETRO_SYSTEMS: Record<string, string> = {
  n64: 'Nintendo_-_Nintendo_64',
  gba: 'Nintendo_-_Game_Boy_Advance',
  gb: 'Nintendo_-_Game_Boy',
  gbc: 'Nintendo_-_Game_Boy_Color',
  nes: 'Nintendo_-_Nintendo_Entertainment_System',
  snes: 'Nintendo_-_Super_Nintendo_Entertainment_System',
  gcn: 'Nintendo_-_GameCube',
  gamecube: 'Nintendo_-_GameCube',
  wii: 'Nintendo_-_Wii',
  ds: 'Nintendo_-_Nintendo_DS',
  '3ds': 'Nintendo_-_Nintendo_3DS',
  ps1: 'Sony_-_PlayStation',
  psx: 'Sony_-_PlayStation',
  ps2: 'Sony_-_PlayStation_2',
  ps3: 'Sony_-_PlayStation_3',
  ps4: 'Sony_-_PlayStation_4',
  switch: 'Nintendo_-_Nintendo_Switch',
  psp: 'Sony_-_PlayStation_Portable',
  xbox: 'Microsoft_-_Xbox',
  x360: 'Microsoft_-_Xbox_360',
  'xbox 360': 'Microsoft_-_Xbox_360',
  genesis: 'Sega_-_Mega_Drive_-_Genesis',
  dreamcast: 'Sega_-_Dreamcast',
  saturn: 'Sega_-_Saturn',
};

export type ArtKind = 'boxart' | 'snap';
const FOLDERS: Record<ArtKind, string> = { boxart: 'Named_Boxarts', snap: 'Named_Snaps' };

// Dumps nobody wants on a tile.
const JUNK = /\b(demo|kiosk|beta|proto|prototype|debug|sample|symboliclink|virtual console|competition cart|program|unl)\b/i;
const REGION_RANK = ['usa', 'world', 'usa, europe', 'europe', 'australia', 'japan'];

/** Lower-case words with articles, punctuation and "(...)" tags removed, so "Legend of Zelda, The - X" ~ "The Legend of Zelda: X". */
export function words(name: string): string[] {
  return name
    .replace(/\.png$/i, '')
    .replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // "Pokémon" matches "Pokemon"
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    // libretro writes "&" as "_", so "and" is as meaningless as "the" when matching.
    .filter((w) => w && w !== 'the' && w !== 'a' && w !== 'and');
}

/** Score a thumbnail file name against the wanted title. Higher is better; <= 0 means no match. */
export function scoreName(file: string, wanted: string): number {
  const want = words(wanted);
  const have = words(file);
  if (!want.length || !have.length) return 0;
  const w = new Set(want);
  const h = new Set(have);
  const common = [...w].filter((x) => h.has(x)).length;
  if (common < w.size) return 0; // every wanted word must appear
  let score = 100 - (h.size - common) * 15; // penalise extra words (sequels, spin-offs)
  if (JUNK.test(file)) score -= 60;
  const tags = [...file.matchAll(/\(([^)]*)\)/g)].map((m) => m[1]!.toLowerCase());
  // "(Japan, USA)" counts as USA: take the best-ranked region named in the first tag.
  const regions = (tags[0] ?? '').split(/,\s*/);
  const ranks = regions.map((r) => REGION_RANK.indexOf(r)).filter((i) => i >= 0);
  const rank = ranks.length ? Math.min(...ranks) : -1;
  score += rank === -1 ? 0 : 10 - rank * 2;
  score -= Math.max(0, tags.length - 1) * 2; // "(USA)" beats "(USA) (Rev 1)"
  return score;
}

export function bestMatch(files: string[], wanted: string): string | undefined {
  let best: string | undefined;
  let bestScore = 0;
  for (const f of files) {
    const s = scoreName(f, wanted);
    if (s > bestScore || (s === bestScore && best !== undefined && f.length < best.length)) {
      bestScore = s;
      best = f;
    }
  }
  return best;
}

export function systemFor(consoleName: string): string | undefined {
  return LIBRETRO_SYSTEMS[consoleName.trim().toLowerCase()];
}

// Wikimedia asks API clients for a descriptive User-Agent.
// Without a way to reach the project in it, Wikipedia rate-limits (429) after a few dozen lookups.
const USER_AGENT = 'Recompendium/0.5 (desktop game launcher; https://github.com/goblinbutler-was-taken/recompendium)';

/** Wikipedia asked us to slow down: not the same as "no cover", so the art is looked for again later. */
class WikipediaLimitError extends Error {}

/** GitHub API requests art lookups leave for update checks and installs when no token is set. */
const ART_RESERVE = 20;

/** Image type from magic bytes; art files keep a .png name whatever they contain. */
export function imageType(buf: Buffer): 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif' | undefined {
  if (buf.length > 4 && buf.readUInt32BE(0) === 0x89504e47) return 'image/png';
  if (buf.length > 6 && /^GIF8[79]a$/.test(buf.toString('latin1', 0, 6))) return 'image/gif'; // some old covers on Wikipedia
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.length > 12 && buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP') return 'image/webp';
  return undefined;
}

/** Search words for Wikipedia, by games.json console. */
const PLATFORM_NAMES: Record<string, string> = {
  n64: 'Nintendo 64', gcn: 'GameCube', gamecube: 'GameCube', wii: 'Wii', snes: 'Super NES', nes: 'NES', gba: 'Game Boy Advance',
  gb: 'Game Boy', gbc: 'Game Boy Color', ds: 'Nintendo DS', switch: 'Nintendo Switch', ps1: 'PlayStation', ps2: 'PlayStation 2',
  ps3: 'PlayStation 3', ps4: 'PlayStation 4', x360: 'Xbox 360', xbox: 'Xbox', genesis: 'Sega Genesis', pc: '', mobile: '',
};

const VENDORED = /(^|\/)(third_?party|external|extern|deps|vendor|lib|libs|submodules?|tests?|node_modules|packages|documentation~?)\//i;
const REPO_PATTERNS: Record<ArtKind, RegExp[]> = {
  boxart: [/cover|box_?art|boxart|\bbox\b/i, /icon/i, /logo/i, /banner|header|hero/i],
  snap: [/screenshot|screen|snap|gameplay/i, /banner|header|hero/i],
};

/** Pick the project's own art from its repo tree: best name match first, then the bigger image, dark over light. */
export function pickRepoImage(files: { path: string; size: number }[], kind: ArtKind): string | undefined {
  const pngs = files.filter((f) => /\.png$/i.test(f.path) && !VENDORED.test(f.path) && f.size > 2_000 && f.size < 8_000_000);
  for (const re of REPO_PATTERNS[kind]) {
    const hits = pngs.filter((f) => re.test(f.path));
    if (hits.length) {
      hits.sort((a, b) => Number(/light/i.test(a.path)) - Number(/light/i.test(b.path)) || b.size - a.size);
      return hits[0]!.path;
    }
  }
  return undefined;
}

export interface ArtResult {
  slug: string;
  kind: ArtKind;
  outcome: 'downloaded' | 'present' | 'not-found' | 'unsupported' | 'error';
  source?: string;
  message?: string;
}

interface IndexCache {
  fetchedAt: number;
  files: string[];
}

/**
 * catalog/art.json: where each catalog game's art was found, as direct image links (made on the maintainer's PC with
 * `npm run art:sources`). A new install downloads those straight away instead of searching: no GitHub API calls, so
 * no hourly limit, which used to leave most tiles blank on a PC without a GitHub token.
 */
export type ArtSources = Record<string, Partial<Record<ArtKind, string>>>;
export const ART_SOURCES_URL = 'https://raw.githubusercontent.com/goblinbutler-was-taken/recompendium/main/catalog/art.json';
/** Only image hosts the searches themselves use: a link anywhere else in the file is ignored. */
const SOURCE_HOST = /^https:\/\/(raw\.githubusercontent\.com|upload\.wikimedia\.org)\//;

/** The newest art list online, else the one bundled with the app, else none. */
export async function loadArtSources(bundled: string, fetchImpl: typeof fetch = fetch, url = ART_SOURCES_URL): Promise<ArtSources> {
  const parse = (text: string): ArtSources | null => {
    try {
      const v = JSON.parse(text.replace(/^﻿/, '')) as unknown;
      return v && typeof v === 'object' && !Array.isArray(v) ? (v as ArtSources) : null;
    } catch {
      return null;
    }
  };
  try {
    const res = await fetchImpl(url, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(15_000) });
    const online = res.ok ? parse(await res.text()) : null;
    if (online) return online;
  } catch {
    // offline: the bundled list
  }
  return parse(await fs.readFile(bundled, 'utf8').catch(() => '')) ?? {};
}

/** Art downloads at once on a first start (each is one image from GitHub's or Wikipedia's CDN). */
const ART_PARALLEL = 6;

const INDEX_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** Finds and downloads box art and screenshots (libretro-thumbnails, Wikipedia, the project's repo) into the data folder's art\. */
export class ArtFetcher {
  private memo = new Map<string, Promise<string[]>>();

  constructor(
    readonly artDir: string,
    private readonly cacheDir: string,
    private readonly fetchImpl: typeof fetch = fetch,
    private readonly getToken: () => Promise<string | null> = envToken,
    private readonly useWikipedia = true,
    /** Shared with the update checks: art never spends the last requests of GitHub's hourly budget. */
    private readonly budget: GitHubBudget = new GitHubBudget(),
    /** catalog/art.json, tried before any search. */
    private readonly sources: () => Promise<ArtSources> = async () => ({}),
  ) {}

  private sourcesMemo?: Promise<ArtSources>;
  private knownSource(slug: string, kind: ArtKind): Promise<string | undefined> {
    this.sourcesMemo ??= this.sources().catch(() => ({}));
    return this.sourcesMemo.then((s) => {
      const url = s[slug]?.[kind];
      return typeof url === 'string' && SOURCE_HOST.test(url) ? url : undefined;
    });
  }

  static fileFor(artDir: string, slug: string, kind: ArtKind): string {
    return path.join(artDir, kind === 'boxart' ? `${slug}.png` : `${slug}-snap.png`);
  }

  private async getJson<T>(url: string): Promise<T> {
    const headers: Record<string, string> = { Accept: 'application/vnd.github+json', 'User-Agent': 'Recompendium' };
    const token = await this.getToken().catch(() => null);
    if (token) headers.Authorization = `Bearer ${token}`;
    if (this.budget.low(token ? 100 : ART_RESERVE)) throw new RateLimitError(this.budget.resetAt);
    const res = await this.fetchImpl(url, { headers });
    this.budget.note(res);
    if (!res.ok) throw new Error(`GitHub returned ${res.status} for ${url}`);
    return (await res.json()) as T;
  }

  /** File names in one folder of a libretro-thumbnails repo (2 API calls, cached for a week). */
  list(system: string, kind: ArtKind): Promise<string[]> {
    const key = `${system}/${FOLDERS[kind]}`;
    let p = this.memo.get(key);
    if (!p) {
      p = this.loadList(system, kind);
      this.memo.set(key, p);
      p.catch(() => this.memo.delete(key));
    }
    return p;
  }

  private async loadList(system: string, kind: ArtKind): Promise<string[]> {
    const cacheFile = path.join(this.cacheDir, `${system}-${FOLDERS[kind]}.json`);
    const cached = (await fs.readFile(cacheFile, 'utf8').then(JSON.parse, () => null)) as IndexCache | null;
    if (cached && Date.now() - cached.fetchedAt < INDEX_TTL_MS) return cached.files;
    type Tree = { tree: { path: string; type: string; mode: string; sha: string }[] };
    const root = await this.getJson<Tree>(`https://api.github.com/repos/libretro-thumbnails/${system}/git/trees/master`);
    const folder = root.tree.find((t) => t.path === FOLDERS[kind] && t.type === 'tree');
    if (!folder) return [];
    const listing = await this.getJson<Tree>(`https://api.github.com/repos/libretro-thumbnails/${system}/git/trees/${folder.sha}`);
    // mode 120000 = git symlink; raw.githubusercontent serves those as a text path, not an image.
    const files = listing.tree.filter((t) => t.type === 'blob' && t.mode !== '120000' && t.path.endsWith('.png')).map((t) => t.path);
    await fs.mkdir(this.cacheDir, { recursive: true });
    await fs.writeFile(cacheFile, JSON.stringify({ fetchedAt: Date.now(), files } satisfies IndexCache), 'utf8');
    return files;
  }

  private async download(url: string, dest: string, label: string): Promise<void> {
    const res = await this.fetchImpl(url, { headers: { 'User-Agent': USER_AGENT } });
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    const buf = Buffer.from(await res.arrayBuffer());
    if (!imageType(buf)) throw new Error(`${label} is not a PNG, JPEG, WebP or GIF image`);
    await fs.mkdir(this.artDir, { recursive: true });
    await fs.writeFile(dest, buf);
  }

  /** The lead image of the game's Wikipedia article: almost always its box art. */
  private async wikipediaImage(game: Game): Promise<{ url: string; page: string } | undefined> {
    const name = game.artName ?? game.title;
    // pilicense=any: box art is non-free (fair use) and is skipped by default.
    const base = 'https://en.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=pageimages&piprop=thumbnail&pithumbsize=600&pilicense=any';
    type Page = { title: string; index?: number; thumbnail?: { source: string } };
    const query = async (params: string): Promise<Page[]> => {
      const res = await this.fetchImpl(`${base}&${params}`, { headers: { 'User-Agent': USER_AGENT } });
      if (res.status === 429) throw new WikipediaLimitError('Wikipedia is rate-limiting lookups; trying again later');
      if (!res.ok) return [];
      const pages = ((await res.json()) as { query?: { pages?: Record<string, Page> } }).query?.pages ?? {};
      return Object.values(pages).sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
    };
    // Only accept an article whose title contains every word of the game's name (no series or console pages).
    const want = words(name);
    const fits = (p: Page) => !!p.thumbnail?.source && want.every((w) => words(p.title).includes(w));
    // 1. The article with exactly that title (redirects followed, e.g. Let's Go Eevee -> Let's Go Pikachu and Eevee).
    let hit = (await query(`titles=${encodeURIComponent(name)}`)).find((p) => p.thumbnail?.source);
    // 2. A search that includes the platform, so remakes resolve to the right edition.
    if (!hit) {
      const console = primaryConsole(game.console);
      const platform = PLATFORM_NAMES[console.toLowerCase()] ?? console;
      hit = (await query(`generator=search&gsrlimit=5&gsrsearch=${encodeURIComponent(`${name} ${platform} video game`)}`)).find(fits);
    }
    return hit ? { url: hit.thumbnail!.source, page: hit.title } : undefined;
  }

  /** The link in catalog/art.json first, then the searches. */
  async fetchOne(game: Game, kind: ArtKind, force = false): Promise<ArtResult> {
    const dest = ArtFetcher.fileFor(this.artDir, game.slug, kind);
    if (!force && (await fs.stat(dest).then(() => true, () => false))) return { slug: game.slug, kind, outcome: 'present' };
    const known = force ? undefined : await this.knownSource(game.slug, kind);
    if (known) {
      try {
        await this.download(known, dest, known);
        return { slug: game.slug, kind, outcome: 'downloaded', source: known };
      } catch {
        // moved or gone: search for it instead
      }
    }
    return this.search(game, kind, dest);
  }

  /** Where the art would come from, without downloading it (for catalog/art.json). */
  async locate(game: Game, kind: ArtKind): Promise<ArtResult & { url?: string }> {
    let url: string | undefined;
    const r = await this.search(game, kind, '', (u) => {
      url = u;
    });
    return { ...r, url };
  }

  /** libretro-thumbnails first (real box art), then Wikipedia's cover, then the project's own repo art. */
  private async search(game: Game, kind: ArtKind, dest: string, onlyLocate?: (url: string) => void): Promise<ArtResult> {
    const download = async (url: string, label: string) => (onlyLocate ? onlyLocate(url) : this.download(url, dest, label));
    const wanted = game.artName ?? game.title;
    const notes: string[] = [];
    try {
      const console = primaryConsole(game.console);
      const system = systemFor(console);
      // A missing or empty set (e.g. the Switch one) just means "try the project's repo instead".
      const match = system ? bestMatch(await this.list(system, kind).catch(() => []), wanted) : undefined;
      if (system && match) {
        const url = `https://raw.githubusercontent.com/libretro-thumbnails/${system}/master/${FOLDERS[kind]}/${encodeURIComponent(match)}`;
        await download(url, match);
        return { slug: game.slug, kind, outcome: 'downloaded', source: `${system}/${FOLDERS[kind]}/${match}` };
      }
      notes.push(system ? `nothing in ${system}/${FOLDERS[kind]} matches "${wanted}"` : `no libretro-thumbnails set for "${console}"`);

      if (kind === 'boxart' && this.useWikipedia) {
        const wiki = await this.wikipediaImage(game).catch((e: unknown) => {
          if (e instanceof WikipediaLimitError) throw e;
          return undefined;
        });
        if (wiki) {
          await download(wiki.url, wiki.page);
          return { slug: game.slug, kind, outcome: 'downloaded', source: `Wikipedia: ${wiki.page}` };
        }
        notes.push('no Wikipedia cover found');
      }

      // ROM hacks and fan translations ("Chrono Trigger - Crimson Echoes") borrow the base game's art.
      const base = wanted.includes(' - ') ? wanted.split(' - ')[0]!.trim() : '';
      if (system && base && words(base).length >= 2) {
        const baseMatch = bestMatch(await this.list(system, kind).catch(() => []), base);
        // Only an exact title: "Zelda no Densetsu" must not pick some other "Zelda no Densetsu - ..." game.
        const same = (a: string, b: string) => words(a).sort().join(' ') === words(b).sort().join(' ');
        if (baseMatch && same(baseMatch, base)) {
          const url = `https://raw.githubusercontent.com/libretro-thumbnails/${system}/master/${FOLDERS[kind]}/${encodeURIComponent(baseMatch)}`;
          await download(url, baseMatch);
          return { slug: game.slug, kind, outcome: 'downloaded', source: `${system}/${FOLDERS[kind]}/${baseMatch} (base game)` };
        }
      }

      // Only GitHub repos can be browsed for images; projects hosted elsewhere skip this step.
      if (game.repo && !game.source) {
        type Tree = { tree: { path: string; type: string; size?: number }[] };
        const tree = await this.getJson<Tree>(`https://api.github.com/repos/${game.repo}/git/trees/HEAD?recursive=1`);
        const pick = pickRepoImage(
          tree.tree.filter((t) => t.type === 'blob').map((t) => ({ path: t.path, size: t.size ?? 0 })),
          kind,
        );
        if (pick) {
          await download(`https://raw.githubusercontent.com/${game.repo}/HEAD/${pick.split('/').map(encodeURIComponent).join('/')}`, pick);
          return { slug: game.slug, kind, outcome: 'downloaded', source: `${game.repo}/${pick}` };
        }
        notes.push(`no suitable image in ${game.repo}`);
      }
      return { slug: game.slug, kind, outcome: 'not-found', message: `${notes.join('; ')}. Set "artName" or "coverImage".` };
    } catch (e) {
      return { slug: game.slug, kind, outcome: 'error', message: (e as Error).message };
    }
  }

  async fetchAll(games: Game[], force = false): Promise<ArtResult[]> {
    // A custom coverImage always wins; only the screenshot is fetched for those games.
    const jobs = games.flatMap((g) => [...(g.coverImage ? [] : [[g, 'boxart'] as const]), [g, 'snap'] as const]);
    const out: ArtResult[] = new Array(jobs.length);
    let next = 0;
    // A few at a time, in list order (starred games first): a first start fills the grid in a minute, not an hour.
    const worker = async () => {
      while (next < jobs.length) {
        const i = next++;
        const [g, kind] = jobs[i]!;
        out[i] = await this.fetchOne(g, kind, force);
      }
    };
    await Promise.all(Array.from({ length: Math.min(ART_PARALLEL, jobs.length) }, worker));
    return out;
  }
}
