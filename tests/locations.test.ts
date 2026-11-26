import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { portableDir } from '../src/server/locations.js';

describe('portable copies', () => {
  it('is portable only with a portable.txt next to the exe', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rc-portable-'));
    const exe = path.join(dir, 'Recompendium.exe');
    expect(portableDir(exe)).toBeUndefined();
    fs.writeFileSync(path.join(dir, 'portable.txt'), '');
    expect(portableDir(exe)).toBe(dir);
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
