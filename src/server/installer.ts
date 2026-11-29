import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { ReleaseAsset } from '../shared/api.js';

/** Paths no update may overwrite, on top of a game's own `preserve` list (matched case-insensitively). */
export const DEFAULT_PRESERVE = ['portable.txt', 'user', 'saves'];

export class AntivirusBlockedError extends Error {}
export class ChecksumMismatchError extends Error {}

export function pickAsset(assets: ReleaseAsset[], pattern: string): ReleaseAsset | undefined {
  const re = new RegExp(pattern, 'i');
  return assets.find((a) => re.test(a.name));
}

export async function sha256File(file: string): Promise<string> {
  const hash = createHash('sha256');
  try {
    await pipeline(createReadStream(file), hash);
  } catch (e) {
    throw antivirusAware(e as NodeJS.ErrnoException, file);
  }
  return hash.digest('hex');
}

/** Windows reports files Defender is blocking as a generic I/O failure; a quarantined file simply vanishes. */
function antivirusAware(e: NodeJS.ErrnoException, file: string): Error {
  if (/virus|potentially unwanted/i.test(e.message) || e.code === 'EPERM' || e.code === 'UNKNOWN' || e.code === 'ENOENT') {
    return new AntivirusBlockedError(
      `${path.basename(file)} was blocked by antivirus (Windows Security). Nothing was installed. ` +
        `Check Protection history if you want to allow it; the launcher never adds exclusions.`,
    );
  }
  return e;
}

export interface DownloadOptions {
  headers?: Record<string, string>;
  /** Lower-case sha256 hex the file must match, if one is published. */
  expectedSha256?: string;
  fetchImpl?: typeof fetch;
  onProgress?: (received: number, total: number) => void;
}

/** Stream `url` to `dest`, hashing as it goes. Never leaves a partial or mismatched file at `dest`. */
export async function downloadVerified(url: string, dest: string, opts: DownloadOptions = {}): Promise<{ sha256: string; size: number }> {
  const res = await (opts.fetchImpl ?? fetch)(url, { headers: { 'User-Agent': 'Recompendium', ...opts.headers }, redirect: 'follow' });
  if (!res.ok || !res.body) throw new Error(`Download failed: HTTP ${res.status} for ${url}`);
  const total = Number(res.headers.get('content-length') ?? 0);
  await fs.mkdir(path.dirname(dest), { recursive: true });
  const part = `${dest}.part`;
  const hash = createHash('sha256');
  let received = 0;
  const meter = new Transform({
    transform(chunk: Buffer, _enc, cb) {
      hash.update(chunk);
      received += chunk.length;
      opts.onProgress?.(received, total);
      cb(null, chunk);
    },
  });
  try {
    await pipeline(Readable.fromWeb(res.body as import('node:stream/web').ReadableStream), meter, createWriteStream(part));
  } catch (e) {
    await fs.rm(part, { force: true });
    throw e;
  }
  const sha256 = hash.digest('hex');
  if (opts.expectedSha256 && opts.expectedSha256 !== sha256) {
    await fs.rm(part, { force: true });
    throw new ChecksumMismatchError(`Checksum mismatch for ${path.basename(dest)}: expected ${opts.expectedSha256}, got ${sha256}`);
  }
  await fs.rename(part, dest);
  // Real-time protection acts on the finished file; make sure we can still read it before going further.
  await sha256File(dest);
  return { sha256, size: received };
}

const TAR = process.platform === 'win32' ? path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'tar.exe') : 'tar';

/** Extract a .zip/.rar/.7z/.tar.* with the bsdtar that ships with Windows 10+. */
export async function extractArchive(archive: string, destDir: string): Promise<void> {
  await fs.mkdir(destDir, { recursive: true });
  await new Promise<void>((resolve, reject) => {
    const p = spawn(TAR, ['-xf', archive, '-C', destDir], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    p.stderr.on('data', (d: Buffer) => (err += d.toString()));
    p.once('error', reject);
    p.once('exit', (code) => (code === 0 ? resolve() : reject(new Error(`Extracting ${path.basename(archive)} failed: ${err.trim() || `exit ${code}`}`))));
  });
  await clampFutureTimes(destDir);
}

/**
 * Zips store local time without a time zone, so one made on a UTC build server unpacks with dates hours in the future
 * here. Build tools (CMake + Ninja) then see their inputs as newer than every output and never finish ("manifest still
 * dirty"), so dates in the future are set to now. Returns how many files it fixed.
 */
export async function clampFutureTimes(dir: string, now = Date.now()): Promise<number> {
  let fixed = 0;
  const walk = async (d: string): Promise<void> => {
    for (const e of await fs.readdir(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) await walk(p);
      const st = await fs.stat(p).catch(() => null);
      if (st && st.mtimeMs > now + 60_000) {
        await fs.utimes(p, new Date(now), new Date(now)).catch(() => {});
        fixed++;
      }
    }
  };
  await walk(dir);
  return fixed;
}

/**
 * SHA-256 of one file inside an archive (e.g. the game's exe), extracting only that member.
 * `rel` is relative to the install folder, so it may sit under the archive's single top-level folder.
 */
export async function memberSha256(archive: string, rel: string): Promise<string | undefined> {
  const posix = rel.replace(/\\/g, '/');
  const out = path.join(path.dirname(archive), `_member-${Date.now()}`);
  await fs.mkdir(out, { recursive: true });
  try {
    await new Promise<void>((resolve) => {
      const p = spawn(TAR, ['-xf', archive, '-C', out, posix, `*/${posix}`], { windowsHide: true, stdio: 'ignore' });
      p.once('error', () => resolve());
      p.once('exit', () => resolve()); // "not found" for one of the two patterns is expected
    });
    const found = await findFile(out, path.basename(posix));
    if (found) return await sha256File(found);
    // A bare-exe release is itself the file that gets installed.
    return path.basename(archive).toLowerCase() === path.basename(posix).toLowerCase() ? await sha256File(archive) : undefined;
  } finally {
    await fs.rm(out, { recursive: true, force: true });
  }
}

async function findFile(dir: string, name: string): Promise<string | undefined> {
  for (const e of await fs.readdir(dir, { withFileTypes: true }).catch(() => [])) {
    const full = path.join(dir, e.name);
    if (e.isFile() && e.name.toLowerCase() === name.toLowerCase()) return full;
    if (e.isDirectory()) {
      const hit = await findFile(full, name);
      if (hit) return hit;
    }
  }
  return undefined;
}

/** Releases often wrap everything in one top-level folder; install from inside it. */
export async function contentRoot(dir: string): Promise<string> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  return entries.length === 1 && entries[0]!.isDirectory() ? contentRoot(path.join(dir, entries[0]!.name)) : dir;
}

function isPreserved(rel: string, preserve: string[]): boolean {
  const r = rel.split(path.sep).join('/').toLowerCase();
  return preserve.some((p) => {
    const q = p.replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase();
    return r === q || r.startsWith(`${q}/`);
  });
}

/**
 * Copy every file from `src` over `dest`. Files under a preserved path are only written if they don't exist yet,
 * and nothing in `dest` is ever deleted, so saves, extracted game data and generated builds survive updates.
 */
export async function overlay(src: string, dest: string, preserve: string[] = []): Promise<{ copied: number; kept: number }> {
  const keep = [...DEFAULT_PRESERVE, ...preserve];
  let copied = 0;
  let kept = 0;
  async function walk(dir: string): Promise<void> {
    for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
      const from = path.join(dir, entry.name);
      const rel = path.relative(src, from);
      const to = path.join(dest, rel);
      if (entry.isDirectory()) {
        await fs.mkdir(to, { recursive: true });
        await walk(from);
      } else if (entry.isFile()) {
        if (isPreserved(rel, keep) && (await fs.stat(to).then(() => true, () => false))) {
          kept++;
          continue;
        }
        await fs.mkdir(path.dirname(to), { recursive: true });
        await fs.copyFile(from, to);
        copied++;
      }
    }
  }
  await fs.mkdir(dest, { recursive: true });
  await walk(src);
  return { copied, kept };
}

/** Extract `archive` into a staging folder next to `gameDir`, then overlay it onto `gameDir`. */
/**
 * Install a release into gameDir. `keepExe`: the release is a program the game runs as it is (its setup or the game
 * itself), so it is copied, never unpacked, even when it opens as an archive (an installer with its payload zipped
 * onto the end). Without it an .exe is unpacked when it can be (self-extracting launchers) and copied when it can't.
 */
export async function installArchive(archive: string, gameDir: string, preserve: string[] = [], keepExe = false): Promise<{ copied: number; kept: number }> {
  const staging = path.join(path.dirname(gameDir), '_staging', `${path.basename(gameDir)}-${Date.now()}`);
  try {
    try {
      if (keepExe) throw new Error('kept as it is');
      await extractArchive(archive, staging);
    } catch (e) {
      // Some projects release a bare program (a builder or setup exe), not an archive: install the file itself.
      if (path.extname(archive).toLowerCase() !== '.exe') throw e;
      await fs.rm(staging, { recursive: true, force: true });
      await fs.mkdir(staging, { recursive: true });
      await fs.copyFile(archive, path.join(staging, path.basename(archive)));
    }
    return await overlay(await contentRoot(staging), gameDir, preserve);
  } finally {
    await fs.rm(staging, { recursive: true, force: true });
  }
}
