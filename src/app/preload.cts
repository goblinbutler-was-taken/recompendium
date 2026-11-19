// The only bridge between the page and the app: a native folder picker, opening a folder in Explorer, and the version.
// Everything else goes through the local server's API like in a browser. (CommonJS: sandboxed preloads can't be ESM.)
import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('recompendium', {
  /** Native "choose a folder" dialog; resolves to the folder, or null when cancelled. */
  pickFolder: (opts?: { title?: string; defaultPath?: string }): Promise<string | null> => ipcRenderer.invoke('recompendium:pick-folder', opts ?? {}),
  /** Open a folder in Explorer (a file: its folder, with it selected). Resolves to an error message, or "". */
  openPath: (p: string): Promise<string> => ipcRenderer.invoke('recompendium:open-path', p),
  version: (): Promise<string> => ipcRenderer.invoke('recompendium:version'),
});
