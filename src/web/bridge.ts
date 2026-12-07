import type { AppUpdateStatus } from '../shared/api';

/** What the app's preload (src/app/preload.cts) offers the page. Missing when the UI runs in a plain browser (dev). */
export interface RecompendiumBridge {
  pickFolder(opts?: { title?: string; defaultPath?: string }): Promise<string | null>;
  pickFile(opts?: { title?: string; zip?: boolean }): Promise<string | null>;
  pathForFile(file: File): string;
  openPath(path: string): Promise<string>;
  version(): Promise<string>;
  appUpdateStatus(): Promise<AppUpdateStatus | undefined>;
  checkAppUpdate(): Promise<void>;
  installAppUpdate(): Promise<void>;
  onCheckGameUpdates(callback: () => void): () => void;
}

declare global {
  interface Window {
    recompendium?: RecompendiumBridge;
  }
}

export const bridge: RecompendiumBridge | undefined = typeof window !== 'undefined' ? window.recompendium : undefined;
