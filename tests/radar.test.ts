import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { decideRadar, readRadar } from '../src/server/radar.js';

describe('Recomp Radar', () => {
  it("shows the sweep's finds with your decisions, kept in a file of the app's own", async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'radar-'));
    await fs.writeFile(
      path.join(dir, 'radar-candidates.json'),
      '﻿' +
        JSON.stringify({
          lastRun: { date: '2026-11-30', scanned: 400, found: 2 },
          items: {
            'a/old': { repo: 'a/old', url: 'https://github.com/a/old', stars: 50, firstSeen: '2026-11-20' },
            'b/new': { repo: 'b/new', url: 'https://github.com/b/new', stars: 3, firstSeen: '2026-11-30', verdict: 'caution' },
          },
        }),
    );
    let v = await readRadar(dir);
    expect(v.lastRun?.scanned).toBe(400);
    expect(v.items.map((i) => [i.repo, i.status])).toEqual([
      ['b/new', 'new'],
      ['a/old', 'new'],
    ]);
    await decideRadar(dir, 'a/old', 'pass');
    v = await readRadar(dir);
    expect(v.items.find((i) => i.repo === 'a/old')?.status).toBe('pass');
    // The sweep's file is never written by the app.
    expect(JSON.parse((await fs.readFile(path.join(dir, 'radar-candidates.json'), 'utf8')).slice(1)).items['a/old'].status).toBeUndefined();
    await expect(decideRadar(dir, 'a/old', 'maybe' as never)).rejects.toThrow(/status/);
    await fs.rm(dir, { recursive: true });
  });

  it('is switched off, not an error, where no sweep writes its file (every other install)', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'radar-'));
    expect(await readRadar(dir)).toEqual({ available: false, lastRun: undefined, items: [] });
    await fs.writeFile(path.join(dir, 'radar-candidates.json'), '{}');
    expect((await readRadar(dir)).available).toBe(true);
    await fs.rm(dir, { recursive: true });
  });
});
