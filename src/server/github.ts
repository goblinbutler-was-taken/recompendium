import fs from 'node:fs/promises';
import path from 'node:path';
import type { ReleaseAsset, ReleaseInfo } from '../shared/api.js';
import { envToken } from './archive.js';

export const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const ERROR_TTL_MS = 30 * 60 * 1000;

interface CacheEntry {
  fetchedAt: number;
  release?: ReleaseInfo;
  /** Repo facts for comparing a game's ports (`repoStats`) */
  repoInfo?: { stars: number };
  error?: string;
}

type Fetch = typeof fetch;

/** Parse `sha256sum`-style text: "<hex>  name", "<hex> *name", or "SHA256 (name) = <hex>". */
export function parseChecksums(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of text.split(/\r?\n/)) {
    const t = line.trim();
    let m = /^([a-f0-9]{64})\s+\*?(.+)$/i.exec(t);
    if (m) {
      out[path.basename(m[2]!.trim())] = m[1]!.toLowerCase();
      continue;
    }
    m = /^SHA256\s*\((.+)\)\s*=\s*([a-f0-9]{64})$/i.exec(t);
    if (m) {
      out[path.basename(m[1]!.trim())] = m[2]!.toLowerCase();
      continue;
    }
    // A Markdown list in release notes: - `<hash>` <name>
    m = /^[-*]\s*`([a-f0-9]{64})`\s+(.+)$/i.exec(t);
    if (m) out[path.basename(m[2]!.trim())] = m[1]!.toLowerCase();
  }
  return out;
}

function versionParts(v: string): number[] | null {
  const m = /(\d+(?:\.\d+)*)/.exec(v);
  return m ? m[1]!.split('.').map(Number) : null;
}

/** -1 if a < b, 0 if equal, 1 if a > b. Falls back to string equality for non-numeric tags. */
export function compareVersions(a: string, b: string): number {
  const norm = (s: string) => s.trim().replace(/^v/i, '').toLowerCase();
  if (norm(a) === norm(b)) return 0;
  const pa = versionParts(a);
  const pb = versionParts(b);
  if (!pa || !pb) return -1; // different and not comparable: treat the release as newer
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d < 0 ? -1 : 1;
  }
  return 0;
}

/**
 * Decide whether `latest` is newer than what's installed. Fixed-tag projects re-publish under the same tag,
 * so when the tags match we fall back to comparing the release's publish time with installedReleaseDate.
 */
export function updateState(
  installedVersion: string | undefined,
  installedReleaseDate: string | undefined,
  latest: Pick<ReleaseInfo, 'tag' | 'publishedAt'>,
): 'up-to-date' | 'update-available' | 'unknown-installed' {
  if (!installedVersion) return 'unknown-installed';
  const cmp = compareVersions(installedVersion, latest.tag);
  if (cmp < 0) return 'update-available';
  if (cmp === 0 && installedReleaseDate) {
    // A minute of slack so re-saving the exact published timestamp never reads as an update.
    return new Date(latest.publishedAt).getTime() > new Date(installedReleaseDate).getTime() + 60_000 ? 'update-available' : 'up-to-date';
  }
  return 'up-to-date';
}

const CHECKSUM_ASSET_RE = /(sha256|checksum|sha2)/i;

export const USER_AGENT = 'Recompendium';

/** GitHub is refusing requests until `resetAt`. The message says what to do about it. */
export class RateLimitError extends Error {
  constructor(readonly resetAt?: Date) {
    super(
      `GitHub is rate-limiting update checks${resetAt ? ` until ${resetAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}. ` +
        'Add a GitHub token in Settings for faster checks.',
    );
  }
}

/**
 * What GitHub's API said about our request budget, shared by everything that calls it (update checks, art lookups):
 * 60 requests an hour without a token, 5,000 with one.
 */
export class GitHubBudget {
  remaining?: number;
  resetAt?: Date;
  private limitedUntil = 0;

  constructor(private readonly now: () => number = Date.now) {}

  /** Read the rate-limit headers of an api.github.com response. */
  note(res: Response): void {
    const remaining = res.headers.get('x-ratelimit-remaining');
    const reset = res.headers.get('x-ratelimit-reset');
    if (remaining !== null && remaining !== '') this.remaining = Number(remaining);
    if (reset) this.resetAt = new Date(Number(reset) * 1000);
    if ((res.status === 403 || res.status === 429) && (this.remaining === 0 || res.status === 429)) {
      this.limitedUntil = this.resetAt?.getTime() ?? this.now() + 15 * 60_000;
    }
  }

  /** GitHub refused us and the window hasn't reset yet. */
  limited(): boolean {
    return this.now() < this.limitedUntil;
  }

  /** Fewer than `reserve` requests are left in this window (kept for update checks and installs). */
  low(reserve: number): boolean {
    if (this.limited()) return true;
    if (this.remaining === undefined || !this.resetAt || this.resetAt.getTime() < this.now()) return false;
    return this.remaining < reserve;
  }
}

export class GitHubClient {
  private cache: Record<string, CacheEntry> = {};

  constructor(
    private readonly cacheFile: string,
    private readonly fetchImpl: Fetch = fetch,
    private readonly now: () => number = Date.now,
    /** Optional token source (Settings, or GITHUB_TOKEN): raises the limit from 60 to 5,000 requests an hour. */
    private readonly getToken: () => Promise<string | null> = envToken,
    readonly budget: GitHubBudget = new GitHubBudget(now),
  ) {}

  /** Whether a token is set; asked on every request, so a token added in Settings counts at once. */
  async hasToken(): Promise<boolean> {
    return !!(await this.getToken().catch(() => null));
  }

  private async headers(accept = 'application/vnd.github+json'): Promise<Record<string, string>> {
    const h: Record<string, string> = { Accept: accept, 'User-Agent': USER_AGENT, 'X-GitHub-Api-Version': '2022-11-28' };
    // Unauthenticated works with the 6h cache; a token makes room for many installed games.
    const token = await this.getToken().catch(() => null);
    if (token) h.Authorization = `Bearer ${token}`;
    return h;
  }

  // One read, shared: lookups that start together all wait for it, so none of them writes an entry into a cache that
  // the read then replaces.
  private loading?: Promise<void>;
  private loadCache(): Promise<void> {
    this.loading ??= (async () => {
      try {
        this.cache = { ...(JSON.parse(await fs.readFile(this.cacheFile, 'utf8')) as Record<string, CacheEntry>), ...this.cache };
      } catch {
        // no cache yet (or unreadable): start empty
      }
    })();
    return this.loading;
  }

  private async saveCache(): Promise<void> {
    await fs.mkdir(path.dirname(this.cacheFile), { recursive: true });
    await fs.writeFile(this.cacheFile, JSON.stringify(this.cache, null, 2), 'utf8');
  }

  cachedAt(repo: string): string | undefined {
    const e = this.cache[repo.toLowerCase()];
    return e ? new Date(e.fetchedAt).toISOString() : undefined;
  }

  /**
   * Newest stable release (or, with `prerelease`, the newest release of any kind). With `tagPattern`, the newest
   * release whose tag matches it, for feeds that mix in test builds or unrelated packages. `source` reads the
   * release from somewhere other than GitHub (projects pushed off it by takedowns).
   */
  async latestRelease(repo: string, force = false, query: ReleaseQuery = {}): Promise<ReleaseInfo> {
    const { prerelease = false, tagPattern, source } = query;
    await this.loadCache();
    const key = this.keyOf(repo, query);
    const hit = this.cache[key];
    if (hit && !force) {
      const age = this.now() - hit.fetchedAt;
      if (hit.release && age < CACHE_TTL_MS) return hit.release;
      if (hit.error && age < ERROR_TTL_MS) throw new Error(hit.error);
    }
    try {
      const release = source?.forgejo || source?.json || source?.dolphin || source?.gitlab ? await this.fetchElsewhere(repo, query) : await this.fetchLatest(repo, prerelease, tagPattern);
      this.cache[key] = { fetchedAt: this.now(), release };
      await this.saveCache();
      return release;
    } catch (e) {
      const message = (e as Error).message;
      // Keep serving a stale success rather than an error (e.g. offline or rate-limited).
      if (hit?.release) return hit.release;
      // GitHub's own answers (404, no matching release) are remembered for a while; a network failure (fetch throws a
      // TypeError: offline, VPN reconnecting, a timeout) is not, so the next try really asks again.
      if (!(e instanceof RateLimitError) && !(e instanceof TypeError)) {
        this.cache[key] = { fetchedAt: this.now(), error: message };
        await this.saveCache();
      }
      throw e;
    }
  }

  /**
   * A repo's star count, cached like releases (6 h; a failure for an hour). Only for showing a game's ports side by
   * side, so it never spends the last of the request budget and quietly gives up instead of throwing.
   */
  async repoStats(repo: string): Promise<{ stars: number } | undefined> {
    await this.loadCache();
    const key = `${repo.toLowerCase()}#repo`;
    const hit = this.cache[key];
    const age = hit ? this.now() - hit.fetchedAt : Infinity;
    if (hit?.repoInfo && age < CACHE_TTL_MS) return hit.repoInfo;
    if (hit?.error && age < ERROR_TTL_MS) return hit.repoInfo;
    if (this.budget.low(20)) return hit?.repoInfo;
    try {
      const { status, body } = await this.getJson(`https://api.github.com/repos/${repo}`);
      if (status !== 200) throw new Error(`GitHub answered ${status} for ${repo}`);
      const repoInfo = { stars: (body as GhRepo).stargazers_count };
      this.cache[key] = { fetchedAt: this.now(), repoInfo };
      await this.saveCache();
      return repoInfo;
    } catch (e) {
      if (!(e instanceof RateLimitError)) {
        this.cache[key] = { fetchedAt: this.now(), repoInfo: hit?.repoInfo, error: (e as Error).message };
        await this.saveCache();
      }
      return hit?.repoInfo;
    }
  }

  /** The cached latest release, if any, without asking GitHub (for lookups that mustn't spend the request budget). */
  async peek(repo: string, query: ReleaseQuery = {}): Promise<ReleaseInfo | undefined> {
    await this.loadCache();
    return this.cache[this.keyOf(repo, query)]?.release;
  }

  private keyOf(repo: string, { prerelease = false, tagPattern, source }: ReleaseQuery): string {
    return (
      repo.toLowerCase() +
      (prerelease ? '#pre' : '') +
      (tagPattern ? `#tag:${tagPattern}` : '') +
      (source?.gitlab ? `#gitlab:${source.gitlab}` : source?.forgejo ? `#forgejo:${source.forgejo}` : source?.json ? `#json:${source.json}` : source?.dolphin ? `#dolphin:${source.dolphin}` : '')
    );
  }

  private async getJson(url: string): Promise<{ status: number; body: unknown }> {
    if (this.budget.limited()) throw new RateLimitError(this.budget.resetAt);
    const res = await this.fetchImpl(url, { headers: await this.headers() });
    this.budget.note(res);
    if (res.status === 429 || (res.status === 403 && this.budget.limited())) throw new RateLimitError(this.budget.resetAt);
    return { status: res.status, body: res.status === 204 ? null : await res.json() };
  }

  private async fetchLatest(repo: string, prerelease = false, tagPattern?: string): Promise<ReleaseInfo> {
    if (tagPattern) {
      const re = new RegExp(tagPattern, 'i');
      const list = await this.getJson(`https://api.github.com/repos/${repo}/releases?per_page=50`);
      if (list.status === 404) throw new Error(`Repository ${repo} not found`);
      if (list.status !== 200) throw new Error(`GitHub returned ${list.status} for ${repo}`);
      const hit = (list.body as GhRelease[]).find((r) => re.test(r.tag_name) && (prerelease || !r.prerelease));
      if (!hit) throw new Error(`${repo} has no recent release with a tag matching /${tagPattern}/`);
      return this.toReleaseInfo(repo, hit);
    }
    let { status, body } = prerelease ? { status: 404, body: null } : await this.getJson(`https://api.github.com/repos/${repo}/releases/latest`);
    if (status === 404) {
      // No non-prerelease release; fall back to the newest release of any kind.
      const list = await this.getJson(`https://api.github.com/repos/${repo}/releases?per_page=1`);
      if (list.status === 404) throw new Error(`Repository ${repo} not found`);
      const first = (list.body as unknown[])[0];
      if (!first) throw new Error(`${repo} has no releases`);
      ({ status, body } = { status: 200, body: first });
    }
    if (status !== 200) throw new Error(`GitHub returned ${status} for ${repo}`);
    return this.toReleaseInfo(repo, body as GhRelease);
  }

  /**
   * A release from a Forgejo/Gitea instance (same JSON shape as GitHub's), a GitLab instance, or a static GitHub-shaped release.json.
   * Never sends the GitHub token: these are other people's servers.
   */
  private async fetchElsewhere(repo: string, query: ReleaseQuery): Promise<ReleaseInfo> {
    const { prerelease = false, tagPattern, source } = query;
    const get = async (url: string) => {
      const res = await this.fetchImpl(url, { headers: { Accept: 'application/json', 'User-Agent': USER_AGENT } });
      if (!res.ok) throw new Error(`${new URL(url).host} returned ${res.status} for ${repo}`);
      return res.json() as Promise<unknown>;
    };
    if (source?.json) return this.toReleaseInfo(repo, (await get(source.json)) as GhRelease);
    if (source?.dolphin) {
      // Dolphin's own update API: { shortrev, date, artifacts: [{ system, url }] }. No sizes or hashes are published.
      const d = (await get(`https://dolphin-emu.org/update/latest/${source.dolphin}`)) as { shortrev: string; date: string; artifacts: { url: string }[] };
      return this.toReleaseInfo(repo, {
        tag_name: d.shortrev,
        name: `Dolphin ${d.shortrev}`,
        html_url: 'https://dolphin-emu.org/download/',
        published_at: d.date,
        prerelease: source.dolphin === 'dev',
        assets: d.artifacts.map((a) => ({ name: decodeURIComponent(a.url.split('/').pop()!), size: 0, browser_download_url: a.url, digest: null })),
      });
    }
    if (source?.gitlab) {
      // GitLab: releases list newest first. Files are either release links or, more often for small projects, uploads
      // linked from the release notes ("[name](/uploads/<hash>/<file>)"), with SHA-256 lines in the notes themselves.
      const host = source.gitlab.replace(/\/+$/, '');
      const re = tagPattern ? new RegExp(tagPattern, 'i') : null;
      type GlRelease = { tag_name: string; name?: string; description?: string; released_at: string; upcoming_release?: boolean; _links?: { self?: string }; assets?: { links?: { name: string; url: string; direct_asset_url?: string }[] } };
      const list = (await get(`${host}/api/v4/projects/${encodeURIComponent(repo)}/releases?per_page=50`)) as GlRelease[];
      const hit = list.find((r) => !r.upcoming_release && (!re || re.test(r.tag_name)));
      if (!hit) throw new Error(`${repo} has no recent release${tagPattern ? ` with a tag matching /${tagPattern}/` : ''}`);
      const notes = hit.description ?? '';
      const sums = parseChecksums(notes);
      const assets = (hit.assets?.links ?? []).map((l) => ({ name: l.name, url: l.direct_asset_url ?? l.url, shown: l.name }));
      const uploads = [...notes.matchAll(/\[([^\]]+)\]\((\/uploads\/[0-9a-f]{32}\/([^)\s]+))\)/g)];
      if (uploads.length) {
        // An upload downloads from /-/project/<numeric id>/uploads/...; the path under the project's name answers 404.
        const { id } = (await get(`${host}/api/v4/projects/${encodeURIComponent(repo)}`)) as { id: number };
        for (const m of uploads) assets.push({ name: decodeURIComponent(m[3]!), url: `${host}/-/project/${id}${m[2]}`, shown: m[1]!.trim() });
      }
      return this.toReleaseInfo(repo, {
        tag_name: hit.tag_name,
        name: hit.name || hit.tag_name,
        html_url: hit._links?.self ?? `${host}/${repo}/-/releases/${hit.tag_name}`,
        published_at: hit.released_at,
        prerelease: false,
        // The notes name a file by its link text ("Power Moon Recomp-0.2.1-windows.zip"), the upload by its file name.
        assets: assets.map((a) => {
          const sum = sums[a.name] ?? sums[a.shown];
          return { name: a.name, size: 0, browser_download_url: a.url, digest: sum ? `sha256:${sum}` : null };
        }),
      });
    }
    const api = `${source!.forgejo!.replace(/\/+$/, '')}/api/v1/repos/${repo}/releases`;
    if (!prerelease && !tagPattern) return this.toReleaseInfo(repo, (await get(`${api}/latest`)) as GhRelease);
    const re = tagPattern ? new RegExp(tagPattern, 'i') : null;
    const hit = ((await get(`${api}?limit=50`)) as GhRelease[]).find((r) => (!re || re.test(r.tag_name)) && (prerelease || !r.prerelease));
    if (!hit) throw new Error(`${repo} has no recent release${tagPattern ? ` with a tag matching /${tagPattern}/` : ''}`);
    return this.toReleaseInfo(repo, hit);
  }

  private async toReleaseInfo(repo: string, r: GhRelease): Promise<ReleaseInfo> {
    const assets: ReleaseAsset[] = r.assets.map((a) => ({
      name: a.name,
      size: a.size,
      url: a.browser_download_url,
      digest: a.digest ?? undefined,
    }));
    const checksums: Record<string, string> = {};
    for (const a of assets) {
      if (a.digest?.startsWith('sha256:')) checksums[a.name] = a.digest.slice(7).toLowerCase();
    }
    let checksumAsset: ReleaseInfo['checksumAsset'];
    const sumAsset = r.assets.find((a) => CHECKSUM_ASSET_RE.test(a.name) && a.size < 1_000_000);
    if (sumAsset) {
      checksumAsset = { name: sumAsset.name, url: sumAsset.browser_download_url };
      try {
        const res = await this.fetchImpl(sumAsset.browser_download_url, { headers: { 'User-Agent': USER_AGENT } });
        if (res.ok) {
          checksumAsset.text = await res.text();
          // A published SHA256SUMS wins over GitHub's computed digest if they ever disagree.
          Object.assign(checksums, parseChecksums(checksumAsset.text));
        }
      } catch {
        // Listing the asset is still useful even if we couldn't read it.
      }
    }
    return {
      repo,
      tag: r.tag_name,
      name: r.name || r.tag_name,
      url: r.html_url,
      publishedAt: r.published_at,
      prerelease: r.prerelease,
      assets,
      checksumAsset,
      checksums,
    };
  }

  async searchRepos(query: string): Promise<{ repo: string; description: string; stars: number }[]> {
    const q = encodeURIComponent(`${query} in:name,description`);
    const { status, body } = await this.getJson(`https://api.github.com/search/repositories?q=${q}&sort=stars&per_page=5`);
    if (status !== 200) return [];
    return (body as { items: GhRepo[] }).items.map((i) => ({
      repo: i.full_name,
      description: i.description ?? '',
      stars: i.stargazers_count,
    }));
  }
}

export interface ReleaseQuery {
  prerelease?: boolean;
  tagPattern?: string;
  source?: { forgejo?: string; json?: string; dolphin?: 'beta' | 'dev'; gitlab?: string };
}

/** How to find a game's newest release, from its games.json fields. */
export function releaseQuery(game: { prerelease?: boolean; releaseTag?: string; source?: ReleaseQuery['source'] }): ReleaseQuery {
  return { prerelease: game.prerelease, tagPattern: game.releaseTag, source: game.source };
}

interface GhRelease {
  tag_name: string;
  name: string | null;
  html_url: string;
  published_at: string;
  prerelease: boolean;
  assets: { name: string; size: number; browser_download_url: string; digest?: string | null }[];
}

interface GhRepo {
  full_name: string;
  description: string | null;
  stargazers_count: number;
}
