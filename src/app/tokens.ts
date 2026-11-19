import fs from 'node:fs/promises';
import { safeStorage } from 'electron';
import { envToken } from '../server/archive.js';
import type { TokenStore } from '../server/tokens.js';

/**
 * The GitHub token from Settings, encrypted with Electron's safeStorage (Windows DPAPI: only your Windows account can
 * decrypt it) in github-token.bin in the data folder. Never written as plain text. GITHUB_TOKEN is used when none is saved.
 */
export function safeStorageTokens(file: string): TokenStore {
  let cached: string | null | undefined;
  return {
    get canSave() {
      return safeStorage.isEncryptionAvailable();
    },
    async get() {
      if (cached === undefined) {
        const blob = await fs.readFile(file).catch(() => null);
        try {
          cached = blob && safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(blob) : null;
        } catch {
          cached = null; // made by another Windows account or PC: ask for it again
        }
      }
      return cached || (await envToken());
    },
    async set(token) {
      if (token === null) {
        await fs.rm(file, { force: true });
        cached = null;
        return;
      }
      if (!safeStorage.isEncryptionAvailable()) throw new Error("Windows can't encrypt the token here, so it wasn't saved.");
      await fs.writeFile(file, safeStorage.encryptString(token));
      cached = token;
    },
  };
}
