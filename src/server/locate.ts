import fs from 'node:fs/promises';
import path from 'node:path';
import type { Game } from '../shared/schema.js';
import { resolveAll, resolveGamePath, type PathContext } from './paths.js';
import { isDkbRecomp, isQuickSetup, setupMarker } from './roms.js';
import { isInside } from './uninstall.js';

/**
 * "Find my game": some projects' own installers let you choose where the built game goes. Recompendium only looks in the
 * place the catalog names, so a game built elsewhere would ask for its setup forever. Finding it puts a folder link
 * (an NTFS junction, no admin needed) where the catalog expects the build. Every catalog path (exe, saves, mods, config)
 * and later updates then work as usual, and nothing of yours is moved or copied.
 */
const win = path.win32;
const exists = (p: string) => fs.stat(p).then(() => true, () => false);
const lstat = (p: string) => fs.lstat(p).catch(() => null);

export class LocateError extends Error {}

/** The file whose absence makes a game ask for its setup, e.g. ...\totk\game\totk.exe. */
export function buildFile(ctx: PathContext, game: Game): string | undefined {
  if (game.store || game.kind === 'emulator' || isQuickSetup(game)) return undefined;
  const unless = game.setup?.unless || game.roms.find((r) => r.provide?.setup?.unless)?.provide?.setup?.unless;
  if (!unless) return undefined;
  const r = resolveGamePath(ctx, game, unless);
  return r.missingVars.length ? undefined : r.path;
}

/** Folders that could be the link, outermost first, each with the build file's path below it. */
function linkPoints(ctx: PathContext, game: Game, file: string): { link: string; tail: string }[] {
  const home = resolveAll(ctx, game).game.path;
  // Built outside the game's own folder (e.g. %LOCALAPPDATA%\X\play\x.exe): only the folder holding the file itself.
  if (!isInside(file, home)) return win.relative(win.parse(file).root, win.dirname(file)) ? [{ link: win.dirname(file), tail: win.basename(file) }] : [];
  const parts = win.relative(home, file).split(win.sep);
  return parts.slice(0, -1).map((_, i) => ({ link: win.join(home, ...parts.slice(0, i + 1)), tail: win.join(...parts.slice(i + 1)) }));
}

/** What to look for when the game can be found by hand: its build isn't there and a folder link could supply it. */
export async function locatable(ctx: PathContext, game: Game): Promise<string | undefined> {
  const file = buildFile(ctx, game);
  return file && linkPoints(ctx, game, file).length && !(await exists(file)) ? win.basename(file) : undefined;
}

/** The folder link a game's build is found through, if there is one. */
export async function linkedBuild(ctx: PathContext, game: Game): Promise<{ link: string; target: string } | undefined> {
  const file = buildFile(ctx, game);
  if (!file) return undefined;
  for (const { link } of linkPoints(ctx, game, file)) {
    if (!(await lstat(link))?.isSymbolicLink()) continue;
    const target = (await fs.readlink(link)).replace(/^\\\\\?\\/, '').replace(/(?<!:)\\$/, '');
    return { link, target };
  }
  return undefined;
}

const same = (a: string, b: string) => win.resolve(a).toLowerCase() === win.resolve(b).toLowerCase();

/** Link the build in `picked` (that folder, a folder right inside it, or one it belongs to) to where it's expected. */
export async function locateBuild(ctx: PathContext, game: Game, picked: string): Promise<{ link: string; target: string }> {
  const file = buildFile(ctx, game);
  const points = file ? linkPoints(ctx, game, file) : [];
  if (!file || !points.length) throw new LocateError(`${game.title} is built in its own folder, so there is nothing to find.`);
  const name = win.basename(file);
  if (await exists(file)) throw new LocateError(`${game.title} is already there: ${file}`);
  if (!/^[a-z]:[\\/]/i.test(picked)) throw new LocateError('Pick a folder on one of this PC\'s drives (a network folder can\'t be linked).');
  const dir = win.resolve(picked);
  if (!(await fs.stat(dir).catch(() => null))?.isDirectory()) throw new LocateError(`${dir} isn't a folder.`);

  const inside = (await fs.readdir(dir, { withFileTypes: true }).catch(() => [])).filter((e) => e.isDirectory()).map((e) => win.join(dir, e.name));
  const roots = [dir, win.dirname(dir), win.dirname(win.dirname(dir)), ...inside];
  let blocked: string | undefined;
  for (const { link, tail } of points) {
    for (const root of roots) {
      const found = win.join(root, tail);
      if (!isInside(found, dir) || !(await exists(found))) continue;
      // Never link a folder into itself, or a whole drive.
      if (same(root, link) || isInside(link, root) || isInside(root, link) || same(root, win.parse(root).root)) continue;
      const there = await lstat(link);
      if (there?.isSymbolicLink()) {
        if (await exists(link)) {
          blocked = link;
          continue;
        }
        await fs.unlink(link); // it points at a folder that's gone (a drive letter that changed, a moved game)
      } else if (there) {
        if (!there.isDirectory() || (await fs.readdir(link)).length) {
          blocked = link;
          continue;
        }
        await fs.rmdir(link); // empty
      }
      await fs.mkdir(win.dirname(link), { recursive: true });
      await fs.symlink(root, link, 'junction');
      if (!(await exists(file))) {
        await fs.unlink(link).catch(() => {});
        throw new LocateError(`Linking ${root} didn't work: ${file} still can't be opened.`);
      }
      await clearOldMarker(ctx, game, file);
      return { link, target: root };
    }
  }
  if (blocked) throw new LocateError(`Found ${name}, but ${blocked} already has files in it. Move or delete that folder first.`);
  throw new LocateError(`There is no ${name} in ${dir}. Pick the folder the game's own installer put the finished game in.`);
}

/** An update asks for a rebuild; a build made after that update already is one. (Bananza records its own version.) */
async function clearOldMarker(ctx: PathContext, game: Game, file: string): Promise<void> {
  const marker = setupMarker(ctx, game);
  const m = await fs.stat(marker).catch(() => null);
  if (m && !isDkbRecomp(game) && (await fs.stat(file)).mtimeMs > m.mtimeMs) await fs.rm(marker, { force: true });
}

/** Remove the link only: the folder it points at stays exactly as it is. */
export async function unlinkBuild(ctx: PathContext, game: Game): Promise<{ link: string; target: string }> {
  const l = await linkedBuild(ctx, game);
  if (!l) throw new LocateError(`${game.title} isn't linked to another folder.`);
  await fs.unlink(l.link);
  return l;
}
