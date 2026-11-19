import { createReadStream } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import type { ReleaseInfo } from '../shared/api.js';

/** Metadata stored with every archived build, both in the Release body and as release.json beside the local copy. */
export interface ArchiveMeta {
  slug: string;
  repo: string;
  upstreamTag: string;
  upstreamUrl: string;
  publishedAt: string;
  asset: string;
  sha256: string;
  size: number;
  archivedAt: string;
  /** Release tag on the archive repo, once uploaded */
  mirroredTag?: string;
  /** SHA-256 of the game's exe inside this build, for spotting self-updates */
  exeSha256?: string;
}

export interface MirroredBuild {
  tag: string;
  meta: ArchiveMeta;
  /** API URL of the asset (needs auth for private repos) */
  assetApiUrl: string;
}

const META_RE = /```json archive-meta\n([\s\S]*?)\n```/;

export function tagFor(slug: string, upstreamTag: string): string {
  return `archive/${slug}/${upstreamTag.replace(/[^\w.-]+/g, '-')}`;
}

/**
 * Folder for the local copy: <root>\_archive\<slug>\<tag>@<date>\ (tracked via LFS), or <root>\_downloads\... for
 * games with "archive": false, which stays out of git.
 */
export function localArchiveDir(root: string, slug: string, release: Pick<ReleaseInfo, 'tag' | 'publishedAt'>, archived = true): string {
  return path.join(root, archived ? '_archive' : '_downloads', slug, `${release.tag.replace(/[^\w.-]+/g, '-')}@${release.publishedAt.slice(0, 10)}`);
}

export function releaseBody(meta: ArchiveMeta): string {
  return [
    `Preserved copy of **${meta.repo}** release [${meta.upstreamTag}](${meta.upstreamUrl}), published ${meta.publishedAt}.`,
    '',
    `- Asset: \`${meta.asset}\` (${meta.size} bytes)`,
    `- SHA-256: \`${meta.sha256}\` (verified against the upstream release when downloaded)`,
    '',
    'Uploaded by Recompendium. Contains only the upstream release file, no ROMs or game data.',
    '',
    '```json archive-meta',
    JSON.stringify(meta, null, 2),
    '```',
  ].join('\n');
}

export function parseBody(body: string | null | undefined): ArchiveMeta | null {
  const m = META_RE.exec(body ?? '');
  if (!m) return null;
  try {
    return JSON.parse(m[1]!) as ArchiveMeta;
  } catch {
    return null;
  }
}

/** A GitHub token from the GITHUB_TOKEN environment variable (the app also has one saved in Settings). */
export function envToken(): Promise<string | null> {
  return Promise.resolve(process.env.GITHUB_TOKEN?.trim() || null);
}

interface GhRelease {
  id: number;
  tag_name: string;
  body: string | null;
  upload_url: string;
  assets: { name: string; url: string; digest?: string | null }[];
}

/**
 * Optional (settings.json `archiveRepo`): keeps a copy of every build you install as a Release on your own private repo,
 * so it survives upstream takedowns. Off unless you set it up.
 */
export class ArchiveMirror {
  constructor(
    readonly repo: string,
    private readonly token: string,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  private headers(extra: Record<string, string> = {}): Record<string, string> {
    return {
      Authorization: `Bearer ${this.token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'Recompendium',
      'X-GitHub-Api-Version': '2022-11-28',
      ...extra,
    };
  }

  private async api<T>(method: string, url: string, body?: unknown): Promise<{ status: number; data: T }> {
    const res = await this.fetchImpl(url.startsWith('http') ? url : `https://api.github.com${url}`, {
      method,
      headers: this.headers(body ? { 'Content-Type': 'application/json' } : {}),
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = (res.status === 204 ? null : await res.json().catch(() => null)) as T;
    if (res.status >= 400 && res.status !== 404) {
      throw new Error(`GitHub ${method} ${url} failed: ${res.status} ${(data as { message?: string } | null)?.message ?? ''}`);
    }
    return { status: res.status, data };
  }

  private async releaseByTag(tag: string): Promise<GhRelease | null> {
    const r = await this.api<GhRelease>('GET', `/repos/${this.repo}/releases/tags/${encodeURIComponent(tag)}`);
    return r.status === 404 ? null : r.data;
  }

  /** Every archived build for `slug`, newest upstream publish first. */
  async list(slug: string): Promise<MirroredBuild[]> {
    const out: MirroredBuild[] = [];
    for (let page = 1; ; page++) {
      const { data } = await this.api<GhRelease[]>('GET', `/repos/${this.repo}/releases?per_page=100&page=${page}`);
      for (const r of data ?? []) {
        if (!r.tag_name.startsWith(`archive/${slug}/`)) continue;
        const meta = parseBody(r.body);
        const asset = meta && r.assets.find((a) => a.name === meta.asset);
        if (meta && asset) out.push({ tag: r.tag_name, meta, assetApiUrl: asset.url });
      }
      if (!data || data.length < 100) break;
    }
    return out.sort((a, b) => b.meta.publishedAt.localeCompare(a.meta.publishedAt));
  }

  /**
   * Upload `file` as a Release unless an identical copy is already there. Fixed-tag projects get the
   * publish date appended so each rebuild is kept.
   */
  async mirror(file: string, meta: ArchiveMeta): Promise<{ tag: string; alreadyArchived: boolean }> {
    let tag = tagFor(meta.slug, meta.upstreamTag);
    let existing = await this.releaseByTag(tag);
    const same = (r: GhRelease | null) => !!r && parseBody(r.body)?.sha256 === meta.sha256 && r.assets.some((a) => a.name === meta.asset);
    if (existing && !same(existing)) {
      // A different build under the same upstream tag (fixed or rolling tags): keep both, keyed by content.
      tag = `${tag}@${meta.sha256.slice(0, 12)}`;
      existing = await this.releaseByTag(tag);
    }
    if (same(existing)) return { tag, alreadyArchived: true };

    const release =
      existing ??
      (
        await this.api<GhRelease>('POST', `/repos/${this.repo}/releases`, {
          tag_name: tag,
          name: `${meta.slug} ${meta.upstreamTag} (${meta.publishedAt.slice(0, 10)})`,
          body: releaseBody(meta),
          make_latest: 'false',
        })
      ).data;

    const stat = await fs.stat(file);
    const uploadUrl = `${release.upload_url.replace(/\{.*\}$/, '')}?name=${encodeURIComponent(meta.asset)}`;
    const res = await this.fetchImpl(uploadUrl, {
      method: 'POST',
      headers: this.headers({ 'Content-Type': 'application/octet-stream', 'Content-Length': String(stat.size) }),
      body: Readable.toWeb(createReadStream(file)) as unknown as BodyInit,
      // Required by Node's fetch for streamed request bodies.
      duplex: 'half',
    } as RequestInit);
    if (!res.ok) throw new Error(`Uploading ${meta.asset} to ${this.repo} failed: ${res.status} ${await res.text()}`);
    return { tag, alreadyArchived: false };
  }

  /** Headers for downloading an archived asset through the API (works for private repos). */
  downloadHeaders(): Record<string, string> {
    return { Authorization: `Bearer ${this.token}`, Accept: 'application/octet-stream' };
  }
}
