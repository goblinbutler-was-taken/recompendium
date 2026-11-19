import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  ConfigValidationError,
  backupFile,
  listBackups,
  parseConfig,
  restoreBackup,
  saveConfig,
  timestamp,
} from '../src/server/configs.js';

let dir: string;
beforeEach(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'recomp-cfg-'));
});

describe('backupFile', () => {
  it('writes <file>.<stamp>.bak beside the file and never overwrites', async () => {
    const file = path.join(dir, 'graphics.json');
    await fs.writeFile(file, '{"a":1}');
    const now = new Date(2026, 9, 23, 14, 5, 9);
    const first = await backupFile(file, now);
    const second = await backupFile(file, now);
    expect(first).toBe('graphics.json.20261023-140509.bak');
    expect(second).toBe('graphics.json.20261023-140509-1.bak');
    expect(await fs.readFile(path.join(dir, first!), 'utf8')).toBe('{"a":1}');
  });

  it('returns null when the file does not exist', async () => {
    expect(await backupFile(path.join(dir, 'nope.json'))).toBeNull();
  });

  it('formats timestamps zero-padded', () => {
    expect(timestamp(new Date(2026, 0, 2, 3, 4, 5))).toBe('20260102-030405');
  });
});

describe('listBackups', () => {
  it('lists only this file’s backups, newest first', async () => {
    const file = path.join(dir, 'general.json');
    await fs.writeFile(file, '{}');
    await backupFile(file, new Date(2026, 0, 1, 0, 0, 0));
    await backupFile(file, new Date(2026, 5, 1, 0, 0, 0));
    await backupFile(file, new Date(2026, 5, 1, 0, 0, 0));
    await fs.writeFile(path.join(dir, 'general.json.old'), '');
    await fs.writeFile(path.join(dir, 'other.json.20260101-000000.bak'), '');
    const names = (await listBackups(file)).map((b) => b.name);
    expect(names).toEqual([
      'general.json.20260601-000000-1.bak',
      'general.json.20260601-000000.bak',
      'general.json.20260101-000000.bak',
    ]);
  });
});

describe('saveConfig + restoreBackup', () => {
  it('backs up before writing, and restore brings the old content back (backing up the current one)', async () => {
    const file = path.join(dir, 'graphics.json');
    await fs.writeFile(file, '{\n    "res": 1080\n}\n');

    const { backup } = await saveConfig(file, 'json', { data: { res: 1440 } });
    expect(backup).toMatch(/^graphics\.json\.\d{8}-\d{6}\.bak$/);
    expect(await fs.readFile(file, 'utf8')).toBe('{\n    "res": 1440\n}\n'); // indent preserved

    const { safetyBackup } = await restoreBackup(file, backup!);
    expect(JSON.parse(await fs.readFile(file, 'utf8'))).toEqual({ res: 1080 });
    expect(safetyBackup).not.toBeNull();
    const safety = await fs.readFile(path.join(dir, safetyBackup!), 'utf8');
    expect(JSON.parse(safety)).toEqual({ res: 1440 });
  });

  it('refuses invalid content and leaves the file and backups untouched', async () => {
    const file = path.join(dir, 'graphics.json');
    await fs.writeFile(file, '{"ok":true}');
    await expect(saveConfig(file, 'json', { raw: '{"ok":' })).rejects.toThrow(ConfigValidationError);
    await expect(saveConfig(file, 'toml', { raw: 'a = = 1' })).rejects.toThrow(ConfigValidationError);
    await expect(saveConfig(file, 'ini', { raw: '[s]\njust words' })).rejects.toThrow(/line 2/);
    expect(await fs.readFile(file, 'utf8')).toBe('{"ok":true}');
    expect(await listBackups(file)).toEqual([]);
  });

  it('round-trips TOML and INI through the form model', async () => {
    const tomlFile = path.join(dir, 'settings.toml');
    await fs.writeFile(tomlFile, '[video]\nwidth = 1280\nvsync = true\n');
    const data = parseConfig('toml', await fs.readFile(tomlFile, 'utf8'))!;
    (data.video as Record<string, unknown>).width = 1920;
    await saveConfig(tomlFile, 'toml', { data });
    expect(parseConfig('toml', await fs.readFile(tomlFile, 'utf8'))).toEqual({ video: { width: 1920, vsync: true } });

    const iniFile = path.join(dir, 'game.ini');
    await fs.writeFile(iniFile, '[Display]\nFullscreen = 0\n');
    const iniData = parseConfig('ini', await fs.readFile(iniFile, 'utf8'))!;
    (iniData.Display as Record<string, unknown>).Fullscreen = '1';
    await saveConfig(iniFile, 'ini', { data: iniData });
    expect(await fs.readFile(iniFile, 'utf8')).toContain('Fullscreen = 1');
  });

  it('saves txt as raw only, and creates the folder if needed', async () => {
    const file = path.join(dir, 'new', 'notes.txt');
    await saveConfig(file, 'txt', { raw: 'anything goes' });
    expect(await fs.readFile(file, 'utf8')).toBe('anything goes');
    await expect(saveConfig(file, 'txt', { data: {} })).rejects.toThrow(/raw text/);
  });

  it('rejects restoring a name that is not one of this file’s backups', async () => {
    const file = path.join(dir, 'a.json');
    await fs.writeFile(file, '{}');
    await expect(restoreBackup(file, '..\\..\\Windows\\win.ini')).rejects.toThrow(/No backup named/);
  });
});
