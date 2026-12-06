// Recompendium's Electron main process: one window over the local web UI, a tray icon, and the server in-process.
import dns from 'node:dns';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { BrowserWindow, Menu, Tray, app, dialog, ipcMain, session, shell, type IpcMainInvokeEvent } from 'electron';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../server/app.js';
import * as where from '../server/locations.js';
import { safeStorageTokens } from './tokens.js';
import type { AppUpdates } from './updates.js';

const PREFERRED_PORT = 43170;
const BACKGROUND = '#0d0e12'; // --bg in the UI, so the window is never white while it loads
/** npm run dev: the UI comes from Vite (hot reload) and the server must sit on the port Vite proxies to. */
const devUrl = process.env.RECOMPENDIUM_DEV_URL;

// Connections try IPv4 first and fall back between address families quickly: on a VPN or network without working
// IPv6, an IPv6 address first in line made downloads hang for the whole connect timeout and fail ("fetch failed").
dns.setDefaultResultOrder('ipv4first');
net.setDefaultAutoSelectFamily(true);

// Same data folder as the dev server and CLIs (%APPDATA%\Recompendium); set before anything reads userData.
app.setPath('userData', where.dataDir());
app.setAppUserModelId('com.recompendium.app');

const root = app.getAppPath(); // the project folder in dev, resources\app.asar when packaged
const asset = (name: string) => path.join(root, 'assets', name);
const dataDir = app.getPath('userData');
const logDir = path.join(dataDir, 'logs');

// A small log next to the server's, since a packaged app has no console.
fs.mkdirSync(logDir, { recursive: true });
const appLog = path.join(logDir, 'app.log');
const log = (level: string, ...args: unknown[]) => {
  const line = `${new Date().toISOString()} ${level} ${args.map((a) => (a instanceof Error ? a.stack : String(a))).join(' ')}\n`;
  try {
    fs.appendFileSync(appLog, line);
  } catch {
    // (nowhere left to report it)
  }
  if (!app.isPackaged) process.stdout.write(line);
};
process.on('uncaughtException', (e) => log('fatal', e));
process.on('unhandledRejection', (e) => log('error', e));

/** Window size and position, and whether the "still in the tray" hint has been shown. */
interface UiState {
  bounds?: Electron.Rectangle;
  maximized?: boolean;
  trayHintShown?: boolean;
}
const uiStateFile = path.join(dataDir, 'window.json');
const uiState: UiState = (() => {
  try {
    return JSON.parse(fs.readFileSync(uiStateFile, 'utf8')) as UiState;
  } catch {
    return {};
  }
})();
const saveUiState = () => {
  try {
    fs.writeFileSync(uiStateFile, JSON.stringify(uiState, null, 2));
  } catch (e) {
    log('warn', 'Could not save window.json', e);
  }
};

/** The preferred port when it's free, otherwise any free one. */
function freePort(preferred: number): Promise<number> {
  const tryPort = (port: number) =>
    new Promise<number>((resolve, reject) => {
      const probe = net.createServer();
      probe.once('error', reject);
      probe.listen({ host: '127.0.0.1', port }, () => {
        const got = (probe.address() as net.AddressInfo).port;
        probe.close(() => resolve(got));
      });
    });
  return tryPort(preferred).catch(() => tryPort(0));
}

let win: BrowserWindow | null = null;
let tray: Tray | null = null;
let server: FastifyInstance | null = null;
let origin = '';
let quitting = false;
let updates: AppUpdates | undefined;

function showWindow(): void {
  if (!win || win.isDestroyed()) return;
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}

/** Only the app's own page may use the bridge in preload.cts. */
function fromOurPage(e: IpcMainInvokeEvent): boolean {
  const url = e.senderFrame?.url ?? '';
  try {
    const o = new URL(url).origin;
    return o === origin || (!!devUrl && o === new URL(devUrl).origin);
  } catch {
    return false;
  }
}

function isOurs(url: string): boolean {
  try {
    const o = new URL(url).origin;
    return o === origin || (!!devUrl && o === new URL(devUrl).origin);
  } catch {
    return false;
  }
}

/** Links to anything else (release pages, the GitHub token page) open in your browser. */
function openOutside(url: string): void {
  if (/^https?:\/\//i.test(url)) void shell.openExternal(url);
}

function createWindow(): BrowserWindow {
  const w = new BrowserWindow({
    title: 'Recompendium',
    width: uiState.bounds?.width ?? 1440,
    height: uiState.bounds?.height ?? 900,
    x: uiState.bounds?.x,
    y: uiState.bounds?.y,
    minWidth: 960,
    minHeight: 600,
    show: false,
    backgroundColor: BACKGROUND,
    icon: asset('icon.ico'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(root, 'dist', 'app', 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });
  w.removeMenu();
  if (uiState.maximized) w.maximize();

  const reveal = () => {
    if (!w.isVisible()) {
      w.show();
      w.focus();
    }
  };
  w.once('ready-to-show', reveal);
  setTimeout(reveal, 4_000); // never leave a launch with no window, even if the page is slow

  w.webContents.setWindowOpenHandler(({ url }) => {
    openOutside(url);
    return { action: 'deny' };
  });
  w.webContents.on('will-navigate', (e, url) => {
    if (isOurs(url)) return;
    e.preventDefault();
    openOutside(url);
  });

  const remember = () => {
    uiState.maximized = w.isMaximized();
    if (!w.isMaximized() && !w.isMinimized()) uiState.bounds = w.getBounds();
  };
  w.on('resized', remember);
  w.on('moved', remember);

  // Closing the window keeps Recompendium in the tray (updates keep running); Quit in the tray menu exits.
  w.on('close', (e) => {
    remember();
    saveUiState();
    if (quitting) return;
    e.preventDefault();
    w.hide();
    if (!uiState.trayHintShown && tray) {
      tray.displayBalloon({
        iconType: 'info',
        title: 'Recompendium is still running',
        content: 'It stays in the tray by the clock. Right-click its icon to quit.',
      });
      uiState.trayHintShown = true;
      saveUiState();
    }
  });
  return w;
}

/** Tray: "Check for updates" updates the games you installed (it never installs anything new). */
async function checkForUpdates(): Promise<void> {
  if (!server) return;
  const port = (server.server.address() as net.AddressInfo).port;
  const res = await server.inject({
    method: 'POST',
    url: '/api/sync',
    headers: { host: `127.0.0.1:${port}`, 'x-recompendium': '1', 'content-type': 'application/json' },
    payload: { force: true },
  });
  showWindow(); // the window shows the progress (or, before setup, where to choose a games folder)
  if (res.statusCode !== 200) log('warn', `Update check: ${res.statusCode} ${res.body}`);
}

function createTray(): Tray {
  const t = new Tray(asset('icon.ico'));
  t.setToolTip('Recompendium');
  t.setContextMenu(
    Menu.buildFromTemplate([
      { label: 'Open Recompendium', click: showWindow },
      { label: 'Check for updates (installed games)', click: () => void checkForUpdates().catch((e) => log('error', e)) },
      { type: 'separator' },
      {
        label: 'Quit',
        click: () => {
          quitting = true;
          app.quit();
        },
      },
    ]),
  );
  t.on('click', showWindow);
  return t;
}

function registerBridge(): void {
  ipcMain.handle('recompendium:pick-folder', async (e, o: { title?: unknown; defaultPath?: unknown } = {}) => {
    if (!fromOurPage(e)) return null;
    const parent = BrowserWindow.fromWebContents(e.sender);
    const opts: Electron.OpenDialogOptions = {
      title: typeof o.title === 'string' ? o.title : 'Choose a folder',
      defaultPath: typeof o.defaultPath === 'string' && o.defaultPath ? o.defaultPath : undefined,
      properties: ['openDirectory', 'createDirectory', 'dontAddToRecent'],
    };
    const r = parent ? await dialog.showOpenDialog(parent, opts) : await dialog.showOpenDialog(opts);
    return r.canceled ? null : (r.filePaths[0] ?? null);
  });
  // A native "choose a file" dialog (game packs are .zip files).
  ipcMain.handle('recompendium:pick-file', async (e, o: { title?: unknown; zip?: unknown } = {}) => {
    if (!fromOurPage(e)) return null;
    const parent = BrowserWindow.fromWebContents(e.sender);
    const opts: Electron.OpenDialogOptions = {
      title: typeof o.title === 'string' ? o.title : 'Choose a file',
      filters: o.zip ? [{ name: 'Game pack (.zip)', extensions: ['zip'] }] : undefined,
      properties: ['openFile', 'dontAddToRecent'],
    };
    const r = parent ? await dialog.showOpenDialog(parent, opts) : await dialog.showOpenDialog(opts);
    return r.canceled ? null : (r.filePaths[0] ?? null);
  });
  // Folders open in Explorer; for a file, Explorer opens its folder with it selected (nothing is ever run).
  ipcMain.handle('recompendium:open-path', async (e, p: unknown) => {
    if (!fromOurPage(e) || typeof p !== 'string' || !path.isAbsolute(p)) return 'Not a full path';
    const st = await fs.promises.stat(p).catch(() => null);
    if (!st) return `Does not exist (yet): ${p}`;
    if (st.isDirectory()) return shell.openPath(p);
    shell.showItemInFolder(p);
    return '';
  });
  ipcMain.handle('recompendium:version', (e) => (fromOurPage(e) ? app.getVersion() : ''));
  ipcMain.handle('recompendium:app-update-status', (e) => (fromOurPage(e) ? updates?.status() : undefined));
  ipcMain.handle('recompendium:check-app-update', (e) => {
    if (fromOurPage(e)) void updates?.check();
  });
  ipcMain.handle('recompendium:install-app-update', (e) => {
    if (fromOurPage(e)) void updates?.install();
  });
}

async function start(): Promise<void> {
  // The page needs no camera, notifications or the like.
  session.defaultSession.setPermissionRequestHandler((_wc, _perm, cb) => cb(false));
  registerBridge();

  const port = devUrl ? Number(process.env.PORT ?? PREFERRED_PORT) : await freePort(PREFERRED_PORT);
  server = await buildApp({
    catalogFile: where.catalogFile(root),
    portable: !!where.portableDir(),
    dataDir,
    webDir: path.join(root, 'dist', 'web'),
    port,
    gamesDirOverride: where.gamesDirOverride(),
    defaultGamesDir: where.defaultGamesDir(process.execPath),
    scheduleAutoUpdate: true,
    tokens: safeStorageTokens(path.join(dataDir, 'github-token.bin')),
    devServer: !!devUrl,
    logFile: path.join(logDir, 'server.log'),
    version: app.getVersion(),
    // Follow the online catalog unless a catalog was chosen by hand (RECOMPENDIUM_CATALOG, a portable catalog.json).
    onlineCatalog: where.catalogFile(root) === path.join(root, 'catalog', 'games.json'),
  });
  await server.listen({ host: '127.0.0.1', port });
  origin = `http://127.0.0.1:${port}`;
  log('info', `Recompendium ${app.getVersion()} serving ${origin} (data: ${dataDir})`);

  if (app.isPackaged && !devUrl && process.platform === 'win32') {
    try {
      const { AppUpdates } = await import('./updates.js');
      updates = new AppUpdates(dataDir, server.updateActivity, () => app.quit(), log);
      updates.start();
    } catch (error) {
      log('error', 'Could not initialize app updates:', error);
    }
  }
  tray = createTray();
  win = createWindow();
  await win.loadURL(devUrl ?? `${origin}/`);
}

if (!app.requestSingleInstanceLock()) {
  // Already running: that instance brings its window forward (second-instance below).
  app.quit();
} else {
  app.on('second-instance', showWindow);
  // Keep running in the tray with the window hidden; only Quit ends the app.
  app.on('window-all-closed', () => {});
  app.on('before-quit', () => {
    quitting = true;
    updates?.stop();
  });
  // Stop the server, then exit. Games keep running: they're started detached (see src/server/processes.ts).
  // The tray icon and window go first so Quit takes effect at once, and the page's open requests are cut instead of
  // waited for: a slow request (a library scan, a GitHub call) used to hold the close until a second Quit.
  let closed = false;
  app.on('will-quit', (e) => {
    if (closed || !server) return;
    e.preventDefault();
    const s = server;
    server = null;
    if (tray && !tray.isDestroyed()) tray.destroy();
    if (win && !win.isDestroyed()) win.destroy();
    s.server.closeAllConnections();
    // app.exit, not a second app.quit: a quit called from inside the first one's will-quit is ignored, which left a
    // windowless process holding the single-instance lock (so the app then wouldn't start again).
    void Promise.race([s.close(), new Promise((r) => setTimeout(r, 2_000))]).finally(() => {
      closed = true;
      app.exit(0);
    });
  });

  app
    .whenReady()
    .then(start)
    .catch((e: Error) => {
      log('fatal', e);
      dialog.showErrorBox('Recompendium could not start', `${e.message}\n\nDetails are in ${appLog}`);
      quitting = true;
      app.exit(1);
    });
}
