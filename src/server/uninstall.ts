import { createWriteStream } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import yazl from 'yazl';
import type { UninstallPlan, UninstallResult } from '../shared/api.js';
import type { Game } from '../shared/schema.js';
import { installSlug, resolveAll, resolveGamePath, type PathContext } from './paths.js';

const win = path.win32;

/** `child` is somewhere under `parent` (and not `parent` itself). */
export function isInside(child: string, parent: string): boolean {
  const rel = win.relative(win.resolve(parent), win.resolve(child));
  return !!rel && !rel.startsWith('..') && !win.isAbsolute(rel);
}

async function* walk(dir: string): AsyncGenerator<{ file: string; size: number }> {
  const entries = await fs.readdir(dir, { withFileTypes: true }).catch(() => []);
  for (const e of entries) {
    const full = win.join(dir, e.name);
    if (e.isDirectory()) yield* walk(full);
    else if (e.isFile()) yield { file: full, size: (await fs.stat(full).catch(() => ({ size: 0 }))).size };
  }
}

export async function folderSize(dir: string): Promise<{ bytes: number; files: number }> {
  let bytes = 0;
  let files = 0;
  for await (const f of walk(dir)) {
    bytes += f.size;
    files++;
  }
  return { bytes, files };
}

/** What a game keeps of yours inside its folder (its saves folder, its config files), with each one's name in the zip. */
type Keep = UninstallPlan['keep'][number];

const exists = (p: string) => fs.stat(p).then(() => true, () => false);

export interface PlanInput {
  ctx: PathContext;
  games: Game[];
  game: Game;
  backupsDir: string;
  /** Slugs with a running process. */
  running: (slug: string) => boolean;
  syncRunning: boolean;
}

export async function planUninstall({ ctx, games, game, backupsDir, running, syncRunning }: PlanInput): Promise<UninstallPlan> {
  const home = installSlug(game);
  const dir = resolveAll(ctx, game).game.path;
  const sharing = games.filter((g) => installSlug(g) === home);
  const blockers: string[] = [];
  if (game.store) blockers.push(`${game.title} is a ${game.store.steam ? 'Steam' : 'GOG'} game: uninstall it in ${game.store.steam ? 'Steam' : 'GOG Galaxy'}.`);
  if (!isInside(dir, ctx.root)) blockers.push(`Its folder (${dir}) isn't inside the games folder, so it isn't removed from here.`);
  if (isInside(backupsDir, dir) || win.resolve(backupsDir) === win.resolve(dir)) blockers.push('The save backups folder is inside this game folder.');
  const live = sharing.filter((g) => running(g.slug));
  if (live.length) blockers.push(`${live.map((g) => g.title).join(', ')} ${live.length > 1 ? 'are' : 'is'} running: close it first.`);
  if (syncRunning) blockers.push('An install or update is running: wait for it to finish.');

  const keep: Keep[] = [];
  const savesElsewhere: string[] = [];
  for (const g of sharing) {
    const p = resolveAll(ctx, g);
    const items: Keep['items'] = [];
    if (p.saves && (await exists(p.saves.path))) {
      if (isInside(p.saves.path, dir)) items.push({ path: p.saves.path, as: 'saves' });
      else if (!savesElsewhere.includes(p.saves.path)) savesElsewhere.push(p.saves.path);
    }
    for (const c of g.configFiles) {
      const f = resolveGamePath(ctx, g, c.path).path;
      if (isInside(f, dir) && (await exists(f))) items.push({ path: f, as: `config/${win.basename(f)}` });
    }
    if (items.length) keep.push({ slug: g.slug, items });
  }
  const there = await exists(dir);
  const size = there ? await folderSize(dir) : { bytes: 0, files: 0 };
  return {
    slug: game.slug,
    dir,
    exists: there,
    ...size,
    games: sharing.map((g) => ({ slug: g.slug, title: g.title })),
    keep,
    savesElsewhere,
    blockers,
  };
}

function stamp(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

/** Zip what a game keeps into `<backupsDir>\<slug>\<stamp>-uninstall.zip`. */
export async function backupKeep(k: Keep, backupsDir: string, now = new Date()): Promise<string> {
  const outDir = win.join(backupsDir, k.slug);
  await fs.mkdir(outDir, { recursive: true });
  let zipPath = win.join(outDir, `${stamp(now)}-uninstall.zip`);
  for (let i = 1; await exists(zipPath); i++) zipPath = win.join(outDir, `${stamp(now)}-uninstall-${i}.zip`);
  const zip = new yazl.ZipFile();
  for (const it of k.items) {
    const st = await fs.stat(it.path);
    if (st.isDirectory()) {
      for await (const f of walk(it.path)) zip.addFile(f.file, `${it.as}/${win.relative(it.path, f.file).split(win.sep).join('/')}`);
    } else zip.addFile(it.path, it.as);
  }
  zip.end();
  await new Promise<void>((resolve, reject) => {
    const out = createWriteStream(zipPath);
    out.on('close', resolve);
    out.on('error', reject);
    zip.outputStream.on('error', reject).pipe(out);
  });
  return zipPath;
}

/** Back up what the plan keeps, then delete the folder. Never deletes anything if a backup fails. */
export async function runUninstall(plan: UninstallPlan, backupsDir: string): Promise<UninstallResult> {
  if (plan.blockers.length) throw new Error(plan.blockers.join(' '));
  const backups: string[] = [];
  for (const k of plan.keep) backups.push(await backupKeep(k, backupsDir));
  const res: UninstallResult = { removed: plan.dir, freed: 0, backups, games: plan.games.map((g) => g.slug) };
  if (!plan.exists) return res;
  try {
    await fs.rm(plan.dir, { recursive: true, force: true, maxRetries: 3, retryDelay: 300 });
    res.freed = plan.bytes;
  } catch (e) {
    const left = await folderSize(plan.dir);
    res.freed = Math.max(0, plan.bytes - left.bytes);
    res.error = `${(e as Error).message} (${left.files} files left in ${plan.dir})`;
  }
  return res;
}
