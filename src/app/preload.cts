// Native pickers, opening paths in Explorer, and app updates.
// Everything else goes through the local server's API like in a browser. (CommonJS: sandboxed preloads can't be ESM.)
import { contextBridge, ipcRenderer, webUtils } from 'electron';
import type { AppUpdateStatus } from '../shared/api.js';

contextBridge.exposeInMainWorld('recompendium', {
  /** Native "choose a folder" dialog; resolves to the folder, or null when cancelled. */
  pickFolder: (opts?: { title?: string; defaultPath?: string }): Promise<string | null> => ipcRenderer.invoke('recompendium:pick-folder', opts ?? {}),
  /** Native "choose a file" dialog (zip: game packs only); resolves to the file, or null when cancelled. */
  pickFile: (opts?: { title?: string; zip?: boolean }): Promise<string | null> => ipcRenderer.invoke('recompendium:pick-file', opts ?? {}),
  /** The full path of a file dropped onto the window (Electron no longer puts it on File itself). */
  pathForFile: (file: File): string => webUtils.getPathForFile(file),
  /** Open a folder in Explorer (a file: its folder, with it selected). Resolves to an error message, or "". */
  openPath: (p: string): Promise<string> => ipcRenderer.invoke('recompendium:open-path', p),
  version: (): Promise<string> => ipcRenderer.invoke('recompendium:version'),
  appUpdateStatus: (): Promise<AppUpdateStatus | undefined> => ipcRenderer.invoke('recompendium:app-update-status'),
  checkAppUpdate: (): Promise<void> => ipcRenderer.invoke('recompendium:check-app-update'),
  installAppUpdate: (): Promise<void> => ipcRenderer.invoke('recompendium:install-app-update'),
  onCheckGameUpdates: (callback: () => void): (() => void) => {
    const listener = () => callback();
    ipcRenderer.on('recompendium:check-game-updates', listener);
    return () => { ipcRenderer.removeListener('recompendium:check-game-updates', listener); };
  },
});
