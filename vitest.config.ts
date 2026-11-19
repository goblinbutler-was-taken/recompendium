import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Generous timeout: some tests extract real zips with tar, which is slow while the PC is busy.
  test: { include: ['tests/**/*.test.ts'], environment: 'node', testTimeout: 20_000 },
});
