/** What the app's preload (src/app/preload.cts) offers the page. Missing when the UI runs in a plain browser (dev). */
export interface RecompendiumBridge {
  pickFolder(opts?: { title?: string; defaultPath?: string }): Promise<string | null>;
  openPath(path: string): Promise<string>;
  version(): Promise<string>;
}

declare global {
  interface Window {
    recompendium?: RecompendiumBridge;
  }
}

export const bridge: RecompendiumBridge | undefined = typeof window !== 'undefined' ? window.recompendium : undefined;
