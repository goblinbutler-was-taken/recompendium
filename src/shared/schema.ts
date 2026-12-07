import { z } from 'zod';

// Hand-edited files often carry "" for "not known yet"; treat that the same as omitting the key.
const optionalPath = z.preprocess((v) => (v === '' ? undefined : v), z.string().optional());

export const configFormats = ['json', 'toml', 'ini', 'txt'] as const;
export const ConfigFormat = z.enum(configFormats);
export type ConfigFormat = z.infer<typeof ConfigFormat>;

export const ConfigFile = z.strictObject({
  label: z.string().min(1),
  path: z.string().min(1),
  format: ConfigFormat,
});
export type ConfigFile = z.infer<typeof ConfigFile>;

export const repoName = z.string().regex(/^[\w.-]+\/[\w.-]+$/, 'repo must look like "owner/name"');

const regexSource = z.string().refine(
  (s) => {
    try {
      new RegExp(s, 'i');
      return true;
    } catch {
      return false;
    }
  },
  { message: 'must be a valid regular expression' },
);

/** How a matched dump is handed to the game at launch. `%ROM%` is the matched file's full path. */
export const RomProvide = z.strictObject({
  /** Extra launch arguments, e.g. ["--dvd", "%ROM%"] */
  args: z.array(z.string()).optional(),
  /** Copy the dump here before launch (game-relative or %ENV% path). N64 is converted to .z64 order, SNES headers stripped. */
  copyTo: z.string().optional(),
  /** Environment variables for the game process, e.g. { "SKATE3_INSTALL_ISO": "%ROM%" } */
  env: z.record(z.string(), z.string()).optional(),
  /**
   * Run this instead of the game until `unless` exists, e.g. a one-time extractor. With its own `unless`, only the
   * setup stops once that path exists (e.g. the exe it builds); args/env/copyTo keep being handed over every launch.
   */
  setup: z.strictObject({ exe: z.string(), args: z.array(z.string()).default([]), unless: z.string().optional() }).optional(),
  /** Skip all of the above once this path exists (the game has already imported its data). */
  unless: z.string().optional(),
});
export type RomProvide = z.infer<typeof RomProvide>;

export const RomSpec = z.strictObject({
  label: z.string().min(1),
  /** Exact dumps (SHA-1 of N64 in .z64 order / SNES without copier header) */
  sha1: z.array(z.string()).default([]),
  /** Header game IDs, prefix-matched: N64 "NZSE", GBA "AGSE", GC/Wii "GZLE01", PS2 "SCUS-97124", PS4 "CUSA03627" */
  ids: z.array(z.string()).default([]),
  /**
   * GameCube/Wii disc revision the game needs (e.g. Melee 1.02 is revision 2), or for a Switch 2 .nup the update
   * version inside (e.g. 131072), or a Switch update's version as dumping tools put it in the file name (v720896);
   * other revisions count as the wrong version
   */
  revision: z.number().int().min(0).optional(),
  /** Fallback: every word of one of these must appear in the file name */
  names: z.array(z.string()).default([]),
  /** Allowed extensions for name matching */
  ext: z.array(z.string()).default([]),
  provide: RomProvide.optional(),
});
export type RomSpec = z.infer<typeof RomSpec>;

/** One entry of the catalog (catalog/games.json, or a game you added in my-games.json). Describes the game, never your PC. */
export const CatalogGame = z.strictObject({
  slug: z
    .string()
    .regex(/^[a-z0-9][a-z0-9-]*$/, 'slug must be lowercase letters, digits and dashes (it is also the folder name)'),
  title: z.string().min(1),
  /** List every applicable console separated by " / ", with the primary console first. */
  console: z.string().min(1),
  /**
   * Which page the tile is on. Usually derived: "emulator" for emulators (and games launched through one), "pc" for
   * store-bought PC games with mods, otherwise a port. "emulated" is one game running on an emulator built into it
   * (a single-game GBA emulator, a PS4 game on shadPS4's core): it sits on the Emulation page, not with the recomps.
   */
  kind: z.enum(['port', 'pc', 'emulator', 'emulated']).optional(),
  coverImage: optionalPath,
  /** Name used to find box art / screenshots on libretro-thumbnails (defaults to title), e.g. "Donkey Kong 64". */
  artName: optionalPath,
  exePath: z.string().min(1, 'exePath is required'),
  args: z.array(z.string()).default([]),
  /** Environment variables for every launch (and setup run), e.g. { "RAC_NO_UPDATE_CHECK": "1" }. %VAR%s are expanded. */
  env: z.record(z.string(), z.string()).default({}),
  workingDir: optionalPath,
  repo: z.preprocess((v) => (v === '' ? undefined : v), repoName.optional()),
  /** Case-insensitive regex picking the Windows build from a release's assets. Required for installs/updates. */
  asset: z.preprocess((v) => (v === '' ? undefined : v), regexSource.optional()),
  /** A store-bought PC game: where to find its install (exposed as %GameInstall%). Steam is checked before GOG. */
  store: z.strictObject({ steam: z.number().int().positive().optional(), gog: z.string().regex(/^\d+$/).optional() }).optional(),
  /** A one-time step run instead of the game until `unless` exists (e.g. a mod patcher). Needs no dump. */
  setup: z.strictObject({ exe: z.string().min(1), args: z.array(z.string()).default([]), unless: z.string().min(1) }).optional(),
  /**
   * The project is gone upstream (repo deleted, taken down): why and when, e.g. "2026-11-15: the repository was removed".
   * Nothing asks upstream for updates any more; a missing install comes from your archive repo when it holds a build.
   */
  discontinued: z.preprocess((v) => (v === '' ? undefined : v), z.string().min(1).optional()),
  /** Track the newest release even when it's a prerelease (e.g. the only builds with a portable zip are release candidates). */
  prerelease: z.boolean().default(false),
  /**
   * Where releases come from when not GitHub: a Forgejo/Gitea or GitLab instance (`repo` is owner/name there) or a static
   * GitHub-shaped release.json. Projects taken off GitHub (e.g. emulators) host their own.
   */
  source: z
    .strictObject({ forgejo: z.url().optional(), json: z.url().optional(), dolphin: z.enum(['beta', 'dev']).optional(), gitlab: z.url().optional() })
    .refine((s) => [s.forgejo, s.json, s.dolphin, s.gitlab].filter(Boolean).length === 1, { message: 'set exactly one of "forgejo", "json", "dolphin" or "gitlab"' })
    .optional(),
  /** Only consider releases whose tag matches this regex (for feeds that mix in test builds), e.g. "^daily-\\d{8}$". */
  releaseTag: z.preprocess((v) => (v === '' ? undefined : v), regexSource.optional()),
  /** Paths (relative to the game folder) an update must never overwrite, e.g. user data the archive also ships. */
  preserve: z.array(z.string().min(1)).default([]),
  /** Shown after an update is installed, e.g. "re-run the extractor". */
  afterUpdate: z.string().optional(),
  /** Slug of another game whose install this one uses (one port that plays several games, e.g. Pikmin + Pikmin 2). */
  sharesInstall: z.preprocess((v) => (v === '' ? undefined : v), z.string().regex(/^[a-z0-9][a-z0-9-]*$/).optional()),
  /**
   * Slug of the main entry for the same game, when this is another port of it (e.g. NX2navi beside Hookshot). The grid
   * shows one tile, and its page switches between the versions.
   */
  alternativeTo: z.preprocess((v) => (v === '' ? undefined : v), z.string().regex(/^[a-z0-9][a-z0-9-]*$/).optional()),
  /**
   * One line on what sets this port apart from the game's other ports, shown where its versions are compared
   * ("Stable, mods; DS version with the extra dungeons"). The main entry is the recommended one.
   */
  pitch: z.string().max(160).optional(),
  /** false: install and update it, but never copy its builds to an archive repo (e.g. builds that bundle game code). */
  archive: z.boolean().default(true),
  /** File (game-relative) to fingerprint instead of exePath, for games that modify their own exe (Skate 3 patches its icon). */
  fingerprintPath: optionalPath,
  configFiles: z.array(ConfigFile).default([]),
  /** The dumps this game needs, found in your ROM folders */
  roms: z.array(RomSpec).default([]),
  savesDir: optionalPath,
  modsDir: optionalPath,
  logsDir: optionalPath,
  notes: z.string().optional(),
});
export type CatalogGame = z.infer<typeof CatalogGame>;
export type GameInput = z.input<typeof CatalogGame>;

/**
 * What this PC has installed of a game (data\installs.json, written by installs and updates). Never in the catalog.
 */
export const InstallState = z.strictObject({
  installedVersion: optionalPath,
  /** SHA-256 of the installed release file; catches builds re-uploaded under the same tag and date. */
  installedSha256: optionalPath,
  /** SHA-256 of the exe as installed; a different exe later means the game updated itself. */
  installedExeSha256: optionalPath,
  /** Publish time of the installed build. Needed for fixed-tag projects (e.g. ProjectCane's "decompilation"). */
  installedReleaseDate: z.preprocess((v) => (v === '' ? undefined : v), z.iso.datetime({ offset: true }).or(z.iso.date()).optional()),
  /** Set when the exe changed outside the launcher to a build matching no known release (its own updater). */
  externalBuild: optionalPath,
});

/** A catalog entry merged with what this PC has installed of it: what the server works with. */
export const Game = CatalogGame.extend(InstallState.shape);
export type Game = z.infer<typeof Game>;

/** The catalog: catalog/games.json ships with the app and is only ever read. */
export const Catalog = z
  .strictObject({
    $schema: z.string().optional(),
    /**
     * Emulated consoles: every dump found in one of these console folders (in any ROM folder) that no game above
     * claims gets its own tile, launched through the emulator game `emulator` (a slug in "games").
     */
    emulated: z
      .array(
        z.strictObject({
          console: z.string().min(1),
          emulator: z.string().regex(/^[a-z0-9][a-z0-9-]*$/),
          /** Console folder names under a ROM folder, e.g. ["ps1", "psx"] */
          folders: z.array(z.string().min(1)).min(1),
          /** File types to make tiles for, best first (a .cue wins over its .bin) */
          ext: z.array(z.string().min(1)).min(1),
          /** Emulator arguments; %ROM% is the dump */
          args: z.array(z.string()).default(['%ROM%']),
        }),
      )
      .default([]),
    games: z.array(CatalogGame),
  })
  .superRefine((lib, ctx) => {
    const bySlug = new Map(lib.games.map((g) => [g.slug, g]));
    lib.games.forEach((g, i) => {
      if (!g.sharesInstall) return;
      const owner = bySlug.get(g.sharesInstall);
      const problem = !owner
        ? `sharesInstall "${g.sharesInstall}" is not a slug in this file`
        : owner.sharesInstall
          ? `sharesInstall must point at the game that owns the install, not at "${g.sharesInstall}" (which shares "${owner.sharesInstall}")`
          : owner.slug === g.slug
            ? 'a game cannot share its own install'
            : null;
      if (problem) ctx.addIssue({ code: 'custom', path: ['games', i, 'sharesInstall'], message: problem });
    });
    lib.games.forEach((g, i) => {
      if (!g.alternativeTo) return;
      const main = bySlug.get(g.alternativeTo);
      const problem = !main
        ? `alternativeTo "${g.alternativeTo}" is not a slug in this file`
        : main.alternativeTo
          ? `alternativeTo must point at the main entry, not at "${g.alternativeTo}" (itself an alternative to "${main.alternativeTo}")`
          : main.slug === g.slug
            ? 'a game cannot be an alternative to itself'
            : null;
      if (problem) ctx.addIssue({ code: 'custom', path: ['games', i, 'alternativeTo'], message: problem });
    });
    const seen = new Map<string, number>();
    lib.games.forEach((g, i) => {
      const first = seen.get(g.slug);
      if (first !== undefined) {
        ctx.addIssue({
          code: 'custom',
          path: ['games', i, 'slug'],
          message: `duplicate slug "${g.slug}" (also used by games[${first}])`,
        });
      } else {
        seen.set(g.slug, i);
      }
    });
  });
export type Catalog = z.infer<typeof Catalog>;

/** The games you added yourself (data\my-games.json). Same shape as the catalog; an entry here replaces one with its slug. */
export const MyGames = z.strictObject({ games: z.array(CatalogGame).default([]) });

/**
 * Your settings (data\settings.json). Everything is optional, so older or hand-written files keep working; a missing
 * `gamesDir` is what makes the app show its first-run setup.
 */
export const UserSettings = z.object({
  /** Where games are installed: one folder per game, plus _roms (a ROM folder) and _backups. */
  gamesDir: z.string().min(1).optional(),
  /** Folders scanned for your dumps besides <gamesDir>\_roms. Read only, never changed. */
  romDirs: z.array(z.string().min(1)).optional(),
  /** Legacy preference preserved in settings.json for older app versions. Game updates now require a selection. */
  autoUpdate: z.boolean().optional(),
  /** Check for updates to the launcher itself. Default on. */
  autoCheckAppUpdates: z.boolean().optional(),
  /** Where save backups go (default <gamesDir>\_backups). */
  backupsDir: z.string().min(1).optional(),
  /** Optional: your own repo whose Releases keep a copy of every build you install (needs a token that can write to it). */
  archiveRepo: z.preprocess((v) => (v === '' ? null : v), repoName.nullable().optional()),
  /**
   * Optional: archive only these games' builds to archiveRepo (by slug). Unset: every game's. Builds already archived
   * stay there and still serve as the fallback when a project disappears.
   */
  archiveSlugs: z.array(z.string().min(1)).optional(),
  /** Downloaded release files kept per installed game (default 1, the installed one). */
  keepLocalBuilds: z.number().int().min(1).optional(),
});
export type UserSettings = z.infer<typeof UserSettings>;

/** The catalog merged with your settings and installs: what the server works with. */
export interface Library extends Omit<Catalog, 'games'> {
  games: Game[];
  /** Slugs in the catalog itself, as opposed to games you added (my-games.json). */
  catalogSlugs?: string[];
  /** The games folder (absolute). */
  root: string;
  romDirs: string[];
  autoUpdate: boolean;
  backupsDir?: string;
  archiveRepo?: string;
  /** Only these games are archived (settings.json archiveSlugs); undefined = all. */
  archiveSlugs?: string[];
  keepLocalBuilds: number;
}
