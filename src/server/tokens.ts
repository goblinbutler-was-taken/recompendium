import { envToken } from './archive.js';

/**
 * Where the optional GitHub token lives. The app keeps it encrypted with Electron's safeStorage (Windows DPAPI: only
 * your Windows account can read it), never in plain JSON. Without the app (dev server, CLIs) only GITHUB_TOKEN is read.
 */
export interface TokenStore {
  get(): Promise<string | null>;
  /** Save a token, or remove it with null. */
  set(token: string | null): Promise<void>;
  /** Whether set() can save one here. */
  readonly canSave: boolean;
}

/** GITHUB_TOKEN only; nothing can be saved. */
export const envTokens: TokenStore = {
  get: envToken,
  set: async () => {
    throw new Error('Saving a token needs the Recompendium app. Set the GITHUB_TOKEN environment variable instead.');
  },
  canSave: false,
};

/** In memory, for tests. */
export function memoryTokens(initial: string | null = null): TokenStore {
  let token = initial;
  return {
    get: async () => token,
    set: async (t) => {
      token = t;
    },
    canSave: true,
  };
}

/** A plausible GitHub token: classic (ghp_…), fine-grained (github_pat_…) or another of GitHub's prefixes. */
export const looksLikeToken = (t: string) => /^[A-Za-z0-9_]{20,255}$/.test(t);
