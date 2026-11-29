import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { clampFutureTimes } from '../src/server/installer.js';

describe('clampFutureTimes', () => {
  it('sets file dates in the future (a zip from a UTC build server) to now and leaves the rest', async () => {
    const d = await fs.mkdtemp(path.join(os.tmpdir(), 'recomp-times-'));
    await fs.mkdir(path.join(d, 'sub'));
    const future = new Date(Date.now() + 7.5 * 3600_000);
    const past = new Date(Date.now() - 86400_000);
    await fs.writeFile(path.join(d, 'CMakeLists.txt'), 'x');
    await fs.writeFile(path.join(d, 'sub', 'a.c'), 'x');
    await fs.writeFile(path.join(d, 'old.txt'), 'x');
    await fs.utimes(path.join(d, 'CMakeLists.txt'), future, future);
    await fs.utimes(path.join(d, 'sub', 'a.c'), future, future);
    await fs.utimes(path.join(d, 'old.txt'), past, past);
    expect(await clampFutureTimes(d)).toBe(2);
    const m = async (p: string) => (await fs.stat(path.join(d, p))).mtimeMs;
    expect(await m('CMakeLists.txt')).toBeLessThanOrEqual(Date.now() + 1000);
    expect(await m('sub/a.c')).toBeLessThanOrEqual(Date.now() + 1000);
    expect(Math.round(await m('old.txt'))).toBe(past.getTime());
  });
});