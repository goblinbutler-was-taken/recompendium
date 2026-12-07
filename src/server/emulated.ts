import path from 'node:path';
import { consoleNames } from '../shared/consoles.js';
import { Game, type Library } from '../shared/schema.js';
import { words } from './art.js';
import { matchRom, type RomFile } from './roms.js';

/** Words for comparing titles across ports and dumps: "Final Fantasy VII" ~ "Final Fantasy 7". */
const ROMAN: Record<string, string> = { i: '1', ii: '2', iii: '3', iv: '4', v: '5', vi: '6', vii: '7', viii: '8', ix: '9', x: '10', xi: '11', xii: '12', xiii: '13' };
export function titleKey(title: string): string {
  return words(title.replace(/\s*\([^)]*\)\s*$/, '')) // "(Eden)", "(Memoria)" and other port suffixes
    .map((w) => ROMAN[w] ?? w)
    .join(' ');
}

/** A readable title from a dump's file or folder name: drops regions, revisions, scene tags and "(Disc 1)". */
export function cleanTitle(file: string): string {
  let t = path.basename(file, path.extname(file));
  t = t.replace(/\b(decrypted|nkit)\b|-decrypted\b|\s-\scopy\b/gi, ' ').trim();
  // Scene names ("Monster.Hunter.4.Ultimate.EUR.3DS-CONTRAST") use dots for spaces and end in -GROUP.
  if (!/\s/.test(t) && /\./.test(t)) t = t.replace(/-[A-Za-z0-9]+$/, '').replace(/\./g, ' ').replace(/\b(USA|EUR|JPN|3DS|NDS)\b/g, ' ');
  t = t.replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').replace(/_/g, ' ');
  t = t.replace(/\s+/g, ' ').replace(/[\s.]+$/, '').trim(); // "Mario Kart - Double Dash!! ." -> "Mario Kart - Double Dash!!"
  return t.replace(/^(.*), The(?= - |$)/, 'The $1'); // "Legend of Zelda, The - X" -> "The Legend of Zelda - X"
}

const DISC = /\(\s*dis[ck]\s*(\d+)[^)]*\)/i;
const TRACK = /\(\s*track\s*\d+\s*\)/i;
const NOT_A_GAME = /\bbios\b|^scph\d+|gba_bios|\bfirmware\b/i;

const slugify = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50)
    .replace(/-+$/, '');

export interface AutoResult {
  games: Game[];
  /** Dumps left out because a port of the same game is already in the library */
  skippedDuplicates: { file: string; title: string; port: string }[];
}

/** Every folder scanned for dumps: <games folder>\_roms first, then your ROM folders from Settings. */
export function romDirsOf(lib: Library): string[] {
  return [path.win32.join(lib.root, '_roms'), ...lib.romDirs.map((d) => path.win32.resolve(lib.root, '_roms', d))];
}

/**
 * Tiles for every dump in an emulated console's folder that no game in games.json claims, launched through that
 * console's emulator. Never stored: they're derived from the ROM folders on every load.
 */
export function autoGames(lib: Pick<Library, 'games' | 'emulated'>, files: RomFile[]): AutoResult {
  const explicit = lib.games;
  // A port stands in for a game's emulator tile only once it can be played: every dump it lists is found (a port that
  // lists none counts). One still waiting for its dump, or holding the wrong version (ACNH 1.8.0 where the port needs
  // 3.0.2), leaves the dump you do have playable through the emulator.
  // Ports only stand in for the same game on the same console (or a PC version of it): the Switch 2 Star Fox doesn't
  // replace the SNES one.
  const claimed = new Set<string>();
  const portTitles = new Map<string, { title: string; console: string }>();
  for (const g of explicit) {
    const matches = g.roms.map((spec) => matchRom(spec, files));
    if (!matches.every(Boolean)) continue;
    for (const m of matches) claimed.add(m!.file.path.toLowerCase());
    for (const name of consoleNames(g.console)) {
      for (const title of [g.artName, g.title]) {
        if (title) portTitles.set(`${titleKey(title)}|${name.toLowerCase()}`, { title: g.title, console: name });
      }
    }
  }
  const portOf = (key: string, console: string) => portTitles.get(`${key}|${console.toLowerCase()}`) ?? portTitles.get(`${key}|pc`);

  const taken = new Set(explicit.map((g) => g.slug));
  const out: Game[] = [];
  const skippedDuplicates: AutoResult['skippedDuplicates'] = [];
  for (const cfg of lib.emulated) {
    const emu = explicit.find((g) => g.slug === cfg.emulator);
    if (!emu) continue;
    const folders = new Set(cfg.folders.map((f) => f.toLowerCase()));
    const exts = cfg.ext.map((e) => (e.startsWith('.') ? e : `.${e}`).toLowerCase());
    // One tile per game: group discs and pick the best file type (a .cue over its .bin), then disc 1.
    const groups = new Map<string, { file: RomFile; rank: number; disc: number }>();
    for (const f of files) {
      if (!f.folder || !folders.has(f.folder)) continue;
      // Folder dumps (exefs + romfs, ...) count as the "dir" type, e.g. Switch 2 games dumped as loose folders.
      const ext = f.format.endsWith('-dump') ? '.dir' : path.extname(f.path).toLowerCase();
      const rank = exts.indexOf(ext);
      if (rank < 0 || claimed.has(f.path.toLowerCase())) continue;
      const base = path.basename(f.path);
      if (TRACK.test(base) || NOT_A_GAME.test(base)) continue;
      // Switch updates and DLC aren't games of their own (base games' title IDs end in 000).
      if (f.format === 'switch' && (/\b(update|dlc)\b/i.test(base) || (f.headerId && !/000$/.test(f.headerId)))) continue;
      // Discs live either in the file name or in a per-disc folder ("Chrono Cross (Disc 2)\...").
      const discSrc = DISC.test(base) ? base : path.basename(path.dirname(f.path));
      const disc = Number(DISC.exec(discSrc)?.[1] ?? 1);
      const key = titleKey(cleanTitle(base.replace(DISC, ' ')));
      if (!key) continue;
      const prev = groups.get(key);
      if (!prev || rank < prev.rank || (rank === prev.rank && disc < prev.disc)) groups.set(key, { file: f, rank, disc });
    }
    for (const [key, { file }] of [...groups].sort(([a], [b]) => a.localeCompare(b))) {
      const title = cleanTitle(path.basename(file.path).replace(DISC, ' '));
      const port = portOf(key, cfg.console);
      if (port) {
        skippedDuplicates.push({ file: file.path, title, port: port.title });
        continue;
      }
      let slug = `${slugify(cfg.console)}-${slugify(title)}`;
      for (let n = 2; taken.has(slug); n++) slug = `${slugify(cfg.console)}-${slugify(title)}-${n}`;
      taken.add(slug);
      out.push(
        Game.parse({
          slug,
          title,
          console: cfg.console,
          artName: title,
          exePath: emu.exePath,
          workingDir: emu.workingDir,
          sharesInstall: emu.sharesInstall ?? emu.slug,
          args: cfg.args.map((a) => a.split('%ROM%').join(file.path)),
          env: emu.env,
          // The emulator's BIOS copies and one-time portable setup run for whichever of its games is played first.
          roms: emu.roms,
          setup: emu.setup,
          notes: `Added automatically from ${file.path}. Runs in ${emu.title}; its settings, saves and controllers are shared by every ${cfg.console} game.`,
        }),
      );
    }
  }
  return { games: out, skippedDuplicates };
}
