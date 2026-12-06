import { execFile, spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import updater from 'electron-updater';
import type { AppUpdateStatus } from '../shared/api.js';
import { defaultGamesDir, gamesDirOverride, portableDir } from '../server/locations.js';
import type { UpdateActivity } from '../server/updateActivity.js';
import { readSettings } from '../server/userdata.js';
import { containsPath, shouldCheckForAppUpdate, updateMode } from './updatePolicy.js';

const RELEASES = 'https://github.com/goblinbutler-was-taken/recompendium/releases';
const CHECK_INTERVAL = 6 * 60 * 60 * 1_000;
// Same GUID electron-builder derived from com.recompendium.app for earlier NSIS installers.
const INSTALL_KEY = 'HKCU\\Software\\151f87a2-3d8b-5b60-97b7-48564a8db7e6';
const exec = promisify(execFile);
type Log = (level: string, ...args: unknown[]) => void;

async function registeredInstallDirectory(): Promise<string | undefined> {
  const reg = path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'reg.exe');
  try {
    const { stdout } = await exec(reg, ['query', INSTALL_KEY, '/v', 'InstallLocation', '/reg:64'], { windowsHide: true, timeout: 3_000 });
    const location = stdout.match(/^\s*InstallLocation\s+REG_SZ\s+(.+?)\s*$/im)?.[1];
    if (location && path.win32.isAbsolute(location)) return await fs.realpath(location);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT' && (error as { code?: unknown }).code !== 1) throw error;
  }
}

/** Resolve junctions even when the leaf folder has yet to be created. */
async function canonicalPath(dir: string): Promise<string> {
  try {
    return await fs.realpath(dir);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    const parent = path.dirname(dir);
    return parent === dir ? dir : path.join(await canonicalPath(parent), path.basename(dir));
  }
}

class RecompendiumUpdater extends updater.NsisUpdater {
  /** Confirm Windows accepted the verified, silent installer before closing the tray app. */
  startInstaller(): Promise<void> {
    const installer = this.installerPath;
    if (!installer) throw new Error('No verified installer is available.');
    return new Promise((resolve, reject) => {
      // NSIS uses the registered installation folder, waits for this process to exit, then relaunches.
      const child = spawn(installer, ['--updated', '/S', '--force-run'], { detached: true, windowsHide: true, stdio: 'ignore' });
      child.once('error', reject);
      child.once('spawn', () => {
        child.unref();
        resolve();
      });
    });
  }
}

export class AppUpdates {
  private readonly updater = new RecompendiumUpdater();
  private state: AppUpdateStatus = { phase: 'idle' };
  private checking = false;
  private timer?: NodeJS.Timeout;

  constructor(
    private readonly dataDir: string,
    private readonly activity: UpdateActivity,
    private readonly quit: () => void,
    private readonly log: Log,
  ) {
    this.updater.autoDownload = false;
    this.updater.autoInstallOnAppQuit = false;
    this.updater.allowDowngrade = false;
    this.updater.allowPrerelease = false;
    this.updater.disableWebInstaller = true;
    const supportsSystem = this.updater.isUpdateSupported;
    // The library validates SemVer before this hook. GitHub's release flag alone doesn't validate the manifest.
    this.updater.isUpdateSupported = (info) => !info.version.split('+')[0]!.includes('-') && supportsSystem(info);
    this.updater.logger = {
      info: (message) => log('info', 'App update:', message),
      warn: (message) => log('warn', 'App update:', message),
      error: (message) => log('error', 'App update:', message),
    };
    // The library emits errors alongside the rejected check/download promises handled below.
    this.updater.on('error', () => {});
  }

  start(): void {
    void this.check(true);
    this.timer = setInterval(() => void this.check(true), CHECK_INTERVAL);
  }

  stop(): void {
    clearInterval(this.timer);
  }

  status(): AppUpdateStatus {
    return this.state.phase === 'ready' ? { ...this.state, blockers: this.activity.blockers() } : this.state;
  }

  private async installDirectory(): Promise<string | undefined> {
    if (portableDir()) return undefined;
    const exeDirectory = await fs.realpath(path.dirname(process.execPath));
    const registered = await registeredInstallDirectory();
    return updateMode(!!portableDir(), exeDirectory, registered) === 'installer' ? exeDirectory : undefined;
  }

  private reportError(error: unknown): string {
    this.log('error', 'App update:', error);
    const details = String(error);
    if (/checksum|sha512/i.test(details)) return 'The app update failed its integrity check. Try again later.';
    if (/\b429\b|rate limit/i.test(details)) return 'GitHub is limiting app update checks. Try again later.';
    return 'Couldn’t check for or download the app update. Try again later.';
  }

  async check(automatic = false): Promise<void> {
    if (this.checking || this.state.phase === 'ready' || this.state.phase === 'installing') return;
    this.checking = true;
    try {
      if (automatic && !shouldCheckForAppUpdate(true, (await readSettings(this.dataDir))?.autoCheckAppUpdates)) return;
      this.state = { phase: 'checking' };
      const result = await this.updater.checkForUpdates();
      if (!result?.isUpdateAvailable) {
        this.state = { phase: 'current' };
        return;
      }
      const { version } = result.updateInfo;
      const releaseUrl = `${RELEASES}/tag/v${encodeURIComponent(version)}`;
      if (!(await this.installDirectory())) {
        this.state = { phase: 'available', version, releaseUrl };
        return;
      }
      const installers = (result.updateInfo.files ?? []).filter((file) => /\.exe$/i.test(file.url));
      if (!installers.length || installers.some((file) => !/^[A-Za-z0-9+/]{86}==$/.test(file.sha512))) {
        throw new Error('The update manifest is missing a valid SHA512 for the Windows installer.');
      }
      this.state = { phase: 'downloading', version, releaseUrl };
      await this.updater.downloadUpdate();
      this.state = { phase: 'ready', version, releaseUrl, blockers: [] };
    } catch (error) {
      this.state = { phase: 'error', message: this.reportError(error) };
    } finally {
      this.checking = false;
    }
  }

  async install(): Promise<void> {
    const ready = this.state;
    if (ready.phase !== 'ready' || !this.activity.reserve()) return;
    this.state = { phase: 'installing' };
    let installerStarted = false;
    try {
      const installDir = await this.installDirectory();
      if (!installDir) {
        this.state = { phase: 'available', version: ready.version, releaseUrl: ready.releaseUrl };
        return;
      }
      const settings = await readSettings(this.dataDir);
      const gamesDir = gamesDirOverride() ?? settings?.gamesDir ?? defaultGamesDir();
      const protectedFolders = [this.dataDir, gamesDir, settings?.gamesDir, settings?.backupsDir, ...(settings?.romDirs ?? [])];
      for (const folder of protectedFolders) {
        if (folder && (containsPath(installDir, folder) || containsPath(installDir, await canonicalPath(folder)))) {
          this.state = { ...ready, message: 'Recompendium’s install folder contains a data or games folder. Move that folder before restarting to update.' };
          return;
        }
      }
      if (portableDir()) {
        this.state = { phase: 'available', version: ready.version, releaseUrl: ready.releaseUrl };
        return;
      }
      await this.updater.startInstaller();
      installerStarted = true;
      this.quit();
    } catch (error) {
      this.log('error', 'Could not start the app update installer:', error);
      this.state = { ...ready, message: 'Couldn’t start the update installer. Try again later.' };
    } finally {
      if (!installerStarted) this.activity.release();
    }
  }
}
