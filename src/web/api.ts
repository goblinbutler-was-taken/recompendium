import type {
  CatalogInfo,
  ConfigResponse,
  DiskInfo,
  GitHubStatus,
  LibraryResponse,
  RadarStatus,
  RadarView,
  SettingsPatch,
  SetupInfo,
  RunningInfo,
  SyncStatus,
  UninstallPlan,
  UninstallResult,
  UpdateStatus,
  VariantStats,
  VerifyResult,
  WizardSuggestion,
} from '../shared/api';
import type { GameInput } from '../shared/schema';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly issues: string[] = [],
    readonly status = 0,
  ) {
    super(message);
  }
}

async function call<T>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(method !== 'GET' ? { 'X-Recompendium': '1' } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const json = (await res.json().catch(() => ({}))) as { error?: string; issues?: string[] };
  if (!res.ok) throw new ApiError(json.error ?? `${res.status} ${res.statusText}`, json.issues, res.status);
  return json as T;
}

const enc = encodeURIComponent;

export const api = {
  library: () => call<LibraryResponse>('GET', '/api/library'),
  setup: () => call<SetupInfo>('GET', '/api/setup'),
  saveSettings: (patch: SettingsPatch) => call<SetupInfo>('PUT', '/api/settings', patch),
  /** Save a GitHub token (checked with GitHub first), or remove it with null. */
  saveToken: (token: string | null) => call<{ ok: true; warning?: string; github: GitHubStatus }>('PUT', '/api/settings/token', { token }),
  disk: (path: string) => call<DiskInfo>('GET', `/api/disk?path=${enc(path)}`),
  launch: (slug: string) => call<RunningInfo & { notes?: string[] }>('POST', `/api/games/${enc(slug)}/launch`),
  openRoms: () => call<{ ok: true; path: string }>('POST', '/api/open-roms'),
  favorite: (slug: string, favorite: boolean) => call<{ ok: true; favorite: boolean }>('POST', `/api/games/${enc(slug)}/favorite`, { favorite }),
  kill: (slug: string) => call<{ ok: true }>('POST', `/api/games/${enc(slug)}/kill`),
  variantStats: (slug: string) => call<VariantStats[]>('GET', `/api/games/${enc(slug)}/variants`),
  open: (slug: string, kind: 'saves' | 'mods' | 'logs' | 'game' | 'exe') =>
    call<{ ok: true; path: string }>('POST', `/api/games/${enc(slug)}/open`, { kind }),
  config: (slug: string, i: number) => call<ConfigResponse>('GET', `/api/games/${enc(slug)}/configs/${i}`),
  saveConfig: (slug: string, i: number, body: { raw?: string; data?: Record<string, unknown> }) =>
    call<{ backup: string | null }>('PUT', `/api/games/${enc(slug)}/configs/${i}`, body),
  restoreConfig: (slug: string, i: number, name: string) =>
    call<{ restored: string; safetyBackup: string | null }>('POST', `/api/games/${enc(slug)}/configs/${i}/restore`, { name }),
  backupSaves: (slug: string) => call<{ zip: string; files: number; bytes: number }>('POST', `/api/games/${enc(slug)}/backup-saves`),
  catalog: () => call<CatalogInfo>('GET', '/api/catalog'),
  catalogRefresh: () => call<CatalogInfo & { outcome: 'updated' | 'unchanged' | 'rejected' | 'failed' | 'off' }>('POST', '/api/catalog/refresh'),
  /** Use a build that's in another folder: links that folder to where the game is expected. */
  locate: (slug: string, path: string) => call<{ link: string; target: string }>('POST', `/api/games/${enc(slug)}/locate`, { path }),
  unlink: (slug: string) => call<{ link: string; target: string }>('POST', `/api/games/${enc(slug)}/unlink`),
  uninstallPlan: (slug: string) => call<UninstallPlan>('GET', `/api/games/${enc(slug)}/uninstall`),
  uninstall: (slug: string) => call<UninstallResult>('POST', `/api/games/${enc(slug)}/uninstall`),
  saveBackups: (slug: string) => call<{ name: string; path: string; size: number }[]>('GET', `/api/games/${enc(slug)}/save-backups`),
  /** Install a game pack (.zip) from a full path; 415 when the zip isn't a pack. */
  installPack: (path: string) => call<{ slug: string; title: string; version?: string }>('POST', '/api/packs', { path }),
  backupAll: () =>
    call<{ backupsDir: string; results: { slug: string; zip?: string; files?: number; error?: string; skipped?: string }[] }>(
      'POST',
      '/api/backup-all',
    ),
  updates: (force = false) => call<UpdateStatus[]>('GET', `/api/updates${force ? '?force=1' : ''}`),
  verify: (fileName: string, sha256: string) => call<VerifyResult>('POST', '/api/verify', { fileName, sha256 }),
  inspect: (exePath: string) => call<WizardSuggestion>('POST', '/api/wizard/inspect', { exePath }),
  /** Adds a game to my-games.json; installedVersion (when you already have it installed) goes to installs.json. */
  addGame: (game: GameInput & { installedVersion?: string }) => call<{ ok: true; count: number }>('POST', '/api/games', game),
  /** Starts a sync (or joins the one already running) and returns its status right away. */
  sync: (slugs: string[], force?: boolean) => call<SyncStatus>('POST', '/api/sync', { slugs, force }),
  syncStatus: () => call<SyncStatus>('GET', '/api/sync'),
  syncPause: () => call<SyncStatus>('POST', '/api/sync/pause', {}),
  syncResume: () => call<SyncStatus>('POST', '/api/sync/resume', {}),
  syncStop: () => call<SyncStatus>('POST', '/api/sync/stop', {}),
  syncSkip: (slug: string) => call<SyncStatus>('POST', '/api/sync/skip', { slug }),
  radar: () => call<RadarView>('GET', '/api/radar'),
  radarDecide: (repo: string, status: RadarStatus) => call<{ ok: true }>('POST', '/api/radar/decide', { repo, status }),
  art: (slugs?: string[], force?: boolean) =>
    call<{ slug: string; kind: string; outcome: string; source?: string; message?: string }[]>('POST', '/api/art', { slugs, force }),
};
