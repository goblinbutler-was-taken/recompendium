/** Launcher pages: native ports (the default), store-bought PC games with mods, and emulators with their games. */
export type Section = 'recomps' | 'pc' | 'emulation';

import type { ConfigFormat, Game, RomProvide } from './schema.js';

export interface PathStatus {
  path: string;
  exists: boolean;
  missingVars: string[];
}

export interface RunningInfo {
  pid: number;
  startedAt: string;
  /** It's the game's one-time setup step, not the game. */
  setup?: boolean;
  /** That setup shows its progress in a console window of its own. */
  windowed?: boolean;
}

/** How a game's last setup run ended (kept while the app runs). */
export interface SetupResult {
  /** Its exit code; null when its window was closed (or it was stopped) before it finished. */
  code: number | null;
  startedAt: string;
  endedAt: string;
  windowed: boolean;
}

export interface PlayStats {
  lastPlayed?: string;
  totalSeconds: number;
  sessions: number;
}

/** One port of a game that has several (`alternativeTo`), as its page compares them. */
export interface Variant {
  slug: string;
  /** The port's name, from "Game (Port)" */
  label: string;
  /** The catalog's one-line comparison (`pitch`) */
  pitch?: string;
  /** The main entry: the catalog's pick when you don't know which to choose */
  recommended: boolean;
  installed: boolean;
  /** GitHub "owner/name", when the port lives there (stars and releases come from it) */
  repo?: string;
}

/** Live numbers for one port (GET /api/games/:slug/variants), cached for hours so they cost almost no requests. */
export interface VariantStats {
  slug: string;
  stars?: number;
  /** Newest release the launcher would install */
  release?: { tag: string; date: string; prerelease: boolean };
}

/** Where the catalog comes from (GET /api/catalog). */
export interface CatalogInfo {
  /** Which catalog the library reads: the fetched copy, the one bundled with the app, or one set by hand (dev / portable). */
  source: 'online' | 'bundled' | 'override';
  games?: number;
  /** When the online copy last changed / was last checked. */
  updatedAt?: string;
  checkedAt?: string;
  /** Why the last check didn't take a new copy (offline, or it needs a newer Recompendium). */
  lastError?: string;
}

/** What uninstalling a game would do (GET /api/games/:slug/uninstall). */
export interface UninstallPlan {
  slug: string;
  /** The folder that is deleted. */
  dir: string;
  exists: boolean;
  bytes: number;
  files: number;
  /** Every game that runs from this folder (ports sharing an install, games run by this emulator): all go back to the Store. */
  games: { slug: string; title: string }[];
  /** Saves and settings inside the folder, zipped to the backups folder first. */
  keep: { slug: string; items: { path: string; as: string }[] }[];
  /** Saves kept outside the folder, which stay where they are. */
  savesElsewhere: string[];
  /** Why it can't be uninstalled right now (empty when it can). */
  blockers: string[];
}

export interface UninstallResult {
  removed: string;
  freed: number;
  backups: string[];
  games: string[];
  /** Files that couldn't be removed (in use, permissions): the folder may be partly left. */
  error?: string;
}

/** Recomp Radar: a project the daily sweep found, and what you decided about it. */
export type RadarStatus = 'new' | 'want' | 'pass' | 'added' | 'held';
export interface RadarItem {
  repo: string;
  url: string;
  stars?: number;
  created?: string;
  pushed?: string;
  owner?: string;
  license?: string | null;
  desc?: string;
  asset?: { tag?: string; name?: string; sizeMB?: number; prerelease?: boolean };
  catalogMatch?: string[];
  firstSeen?: string;
  lastSeen?: string;
  verdict?: 'ok' | 'caution' | 'risky';
  auditNote?: string;
  autoSkipped?: boolean;
  /** GTA VI port race cards (the ops repo's tools/gta-watch.mjs): PortWatch VI's score (0-100) and milestone. */
  race?: { score: number; stage: string; fps: number; tier: string; private?: boolean; nuked?: boolean };
  status: RadarStatus;
  decidedAt?: string;
}
export interface RadarView {
  /** False on a PC where no sweep writes radar-candidates.json: the app then shows no Radar at all. */
  available: boolean;
  lastRun?: { date: string; scanned?: number | null; found?: number; note?: string; error?: string };
  items: RadarItem[];
}

export interface GameView {
  game: Game;
  paths: {
    exe: PathStatus;
    workingDir: PathStatus;
    game: PathStatus;
    saves?: PathStatus;
    mods?: PathStatus;
    logs?: PathStatus;
  };
  configs: { label: string; format: ConfigFormat; path: PathStatus }[];
  hasCover: boolean;
  /** An in-game screenshot is available at /api/games/<slug>/art/snap */
  hasSnap: boolean;
  /** Changes when art files change; append to image URLs as a cache-buster */
  artStamp: number;
  /** repo + asset are set, so the sync can install and update it */
  canSync: boolean;
  /** Recompendium can install it now (a release to download, not discontinued, the store game present). */
  installable: boolean;
  /** Every port of this game, the main entry first, when there is more than one (`alternativeTo`). */
  variants?: Variant[];
  /** Slug of the main entry when this is an alternative port: it has no tile of its own. */
  variantOf?: string;
  /** Title of the game whose install this one shares (it installs and updates through that tile). */
  sharedWith?: string;
  /** The dumps this game needs and what was found in the ROM folder */
  roms: {
    label: string;
    match?: { rel: string; how: 'sha1' | 'id' | 'name'; headerId?: string; format: string };
    /** Found, but a different version than the game accepts (same header ID, unlisted SHA-1) */
    wrong?: { rel: string; headerId?: string };
    /** The game already imported it (its `unless` path exists), so nothing more is needed */
    imported: boolean;
    /** Its one-time setup has run (setup.unless exists); the dump is still handed over at launch */
    setupDone: boolean;
    provide?: RomProvide;
  }[];
  /** No exe yet, but Play runs the game's one-time setup, which creates it */
  needsSetup: boolean;
  /** needsSetup, but for a game that's built already: an update wants its setup to run again. */
  setupAgain: boolean;
  /** Its build isn't where it's expected but may be in another folder: the file name to look for ("Find my game"). */
  locate?: string;
  /** Its build is in another folder, found through a folder link. */
  linked?: { link: string; target: string };
  /** Installed (its fingerprintPath exists) but the exe is built by hand from the notes and isn't there yet. */
  needsBuild?: boolean;
  /** Added automatically from an emulated console's ROM folder (not in games.json) */
  auto: boolean;
  /** In the catalog (not only a game you added, or a tile made from a ROM): the Store always lists it. */
  inCatalog: boolean;
  /** The launcher page it belongs on */
  section: Section;
  /** Human-readable problems: missing exe, unknown env var, ... */
  problems: string[];
  stats: PlayStats;
  running?: RunningInfo;
  /** How its last setup run ended, while the app has been open. */
  lastSetup?: SetupResult;
  /** Its install is on this PC (same check installs and updates use). */
  installed: boolean;
  /** Starred by you; kept in state.json in the data folder. */
  favorite: boolean;
}

/** How update checks stand with GitHub. */
export interface GitHubStatus {
  /** A token is set (Settings, or GITHUB_TOKEN). */
  hasToken: boolean;
  /** A token can be saved here (the app; not the bare dev server). */
  canSaveToken: boolean;
  /** GitHub is refusing requests until resetAt: add a token. */
  limited: boolean;
  resetAt?: string;
}

export interface LibraryResponse {
  /** The games folder. */
  root: string;
  backupsDir: string;
  romDir?: string;
  catalogFile: string;
  dataDir: string;
  /** No games folder chosen yet: show the first-run setup. */
  needsSetup: boolean;
  archiveRepo?: string;
  autoUpdate?: boolean;
  github: GitHubStatus;
  games: GameView[];
  error?: { message: string; issues: string[] };
}

/** First-run setup and the Settings page. */
export interface SetupInfo {
  needsSetup: boolean;
  /** Suggested games folder: \Recompendium\Games on the drive the app runs from. */
  defaultGamesDir: string;
  dataDir: string;
  settings: { gamesDir?: string; romDirs: string[]; autoUpdate: boolean; autoCheckAppUpdates: boolean };
  /** The games folder can't be changed here (a portable copy keeps its games in its own Games folder). */
  gamesDirFixed?: boolean;
  github: GitHubStatus;
  version: string;
}

export interface SettingsPatch {
  gamesDir?: string;
  romDirs?: string[];
  autoUpdate?: boolean;
  autoCheckAppUpdates?: boolean;
}

export type UpdateBlocker = 'game' | 'setup' | 'sync' | 'launch' | 'settings';

export type AppUpdateStatus =
  | { phase: 'idle' | 'checking' | 'current' | 'installing' }
  | { phase: 'error'; message: string }
  | { phase: 'available' | 'downloading'; version: string; releaseUrl: string }
  | { phase: 'ready'; version: string; releaseUrl: string; blockers: UpdateBlocker[]; message?: string };

export interface DiskInfo {
  path: string;
  /** The folder itself exists (free space is that of its drive either way). */
  exists: boolean;
  freeBytes?: number;
  totalBytes?: number;
}

export interface ConfigResponse {
  label: string;
  format: ConfigFormat;
  path: string;
  exists: boolean;
  raw: string;
  /** Structured form model, or null for txt / unparseable files. */
  data: Record<string, unknown> | null;
  parseError?: string;
  backups: { name: string; takenAt: string; size: number }[];
}

export interface ReleaseAsset {
  name: string;
  size: number;
  url: string;
  /** "sha256:<hex>" as published by GitHub, when available */
  digest?: string;
}

export interface ReleaseInfo {
  repo: string;
  tag: string;
  name: string;
  url: string;
  publishedAt: string;
  prerelease: boolean;
  assets: ReleaseAsset[];
  checksumAsset?: { name: string; url: string; text?: string };
  /** lower-case sha256 hex by asset file name, from SHA256SUMS and/or GitHub digests */
  checksums: Record<string, string>;
}

export interface UpdateStatus {
  slug: string;
  repo?: string;
  installedVersion?: string;
  latest?: ReleaseInfo;
  state: 'up-to-date' | 'update-available' | 'unknown-installed' | 'not-installed' | 'no-repo' | 'discontinued' | 'error';
  error?: string;
  /** state "discontinued": the reason from the catalog */
  discontinued?: string;
  fetchedAt?: string;
}

export interface VerifyResult {
  verdict: 'match' | 'mismatch' | 'no-checksum' | 'unknown-file';
  message: string;
  matches: { slug: string; repo: string; tag: string; asset: string; expected: string; source: 'SHA256SUMS' | 'github-digest' }[];
}

export interface SyncLogEntry {
  at: string;
  slug?: string;
  level: 'info' | 'warn' | 'error';
  message: string;
}

export interface SyncResult {
  slug: string;
  outcome: 'installed' | 'updated' | 'up-to-date' | 'skipped' | 'blocked' | 'error';
  message: string;
  version?: string;
  /** Release tag of the preserved copy on your archive repo (only with one set up) */
  archiveTag?: string;
}

export interface SyncStatus {
  running: boolean;
  startedAt?: string;
  finishedAt?: string;
  slugs?: string[];
  log: SyncLogEntry[];
  results: SyncResult[];
  /** Games still to sync, in order. */
  queue?: string[];
  /** The game being synced right now. */
  currentSlug?: string;
  /** Paused by you (resume to continue). */
  paused?: boolean;
  /** Why the queue is holding: you paused it, or a game / setup started from the launcher is running. */
  waiting?: 'paused' | 'game-running';
}

export interface WizardSuggestion {
  exePath: string;
  exists: boolean;
  slug: string;
  title: string;
  workingDir: string;
  repoCandidates: { repo: string; description: string; stars: number; source: 'known' | 'search' }[];
  installedVersion?: string;
}
