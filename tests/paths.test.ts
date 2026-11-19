import { describe, expect, it } from 'vitest';
import { expandEnv, expandForGame, resolveAll, resolveGamePath } from '../src/server/paths.js';
import { Game } from '../src/shared/schema.js';

const env = { LOCALAPPDATA: 'C:\\Users\\me\\AppData\\Local', APPDATA: 'C:\\Users\\me\\AppData\\Roaming' };

describe('expandEnv', () => {
  it('expands %VAR% case-insensitively', () => {
    expect(expandEnv('%LocalAppData%\\DK64Recompiled\\graphics.json', env)).toEqual({
      value: 'C:\\Users\\me\\AppData\\Local\\DK64Recompiled\\graphics.json',
      missing: [],
    });
    expect(expandEnv('%appdata%\\BlueWake', env).value).toBe('C:\\Users\\me\\AppData\\Roaming\\BlueWake');
  });

  it('expands several variables in one string', () => {
    expect(expandEnv('%APPDATA%;%LOCALAPPDATA%', env).value).toBe(`${env.APPDATA};${env.LOCALAPPDATA}`);
  });

  it('leaves unknown variables in place and reports them once', () => {
    expect(expandEnv('%NOPE%\\a\\%NOPE%', env)).toEqual({ value: '%NOPE%\\a\\%NOPE%', missing: ['NOPE'] });
  });

  it('treats %% as a literal percent and ignores lone percent signs', () => {
    expect(expandEnv('100%% done', env).value).toBe('100% done');
    expect(expandEnv('50% off', env).value).toBe('50% off');
  });

  it('does not expand across whitespace', () => {
    expect(expandEnv('% APPDATA %', env)).toEqual({ value: '% APPDATA %', missing: [] });
  });
});

describe('resolveGamePath', () => {
  const ctx = { root: 'C:\\Recomps', env };

  it('resolves relative paths against <root>\\<slug>', () => {
    expect(resolveGamePath(ctx, 'zelda64', 'Zelda64Recompiled.exe').path).toBe('C:\\Recomps\\zelda64\\Zelda64Recompiled.exe');
    expect(resolveGamePath(ctx, 'zelda64', '.\\bin\\..\\game.exe').path).toBe('C:\\Recomps\\zelda64\\game.exe');
  });

  it('keeps absolute paths and expands env vars', () => {
    expect(resolveGamePath(ctx, 'bluewake', '%APPDATA%\\BlueWake\\logs').path).toBe(
      'C:\\Users\\me\\AppData\\Roaming\\BlueWake\\logs',
    );
    expect(resolveGamePath(ctx, 'x', 'D:\\Games\\x.exe').path).toBe('D:\\Games\\x.exe');
  });

  it('provides %RecompsRoot% and %GameDir%', () => {
    expect(resolveGamePath({ root: 'E:\\R', env }, 'jak1', '%RecompsRoot%\\_shared').path).toBe('E:\\R\\_shared');
    expect(resolveGamePath({ root: 'E:\\R', env }, 'jak1', '%GameDir%\\saves').path).toBe('E:\\R\\jak1\\saves');
  });

  it('expands launch args without resolving them as paths', () => {
    expect(expandForGame({ root: 'C:\\Recomps', env }, 'jak1', '--proj-path=%GameDir%\\data').value).toBe(
      '--proj-path=C:\\Recomps\\jak1\\data',
    );
    expect(expandForGame({ root: 'C:\\Recomps', env }, 'jak1', '-boot').value).toBe('-boot');
  });

  it('reports missing vars', () => {
    expect(resolveGamePath(ctx, 'x', '%MISSING%\\a').missingVars).toEqual(['MISSING']);
  });
});

describe('resolveAll', () => {
  it('defaults workingDir to the exe folder', () => {
    const game = Game.parse({ slug: 'g', title: 'G', console: 'N64', exePath: 'bin\\g.exe' });
    const r = resolveAll({ root: 'C:\\Recomps', env }, game);
    expect(r.workingDir.path).toBe('C:\\Recomps\\g\\bin');
    expect(r.saves).toBeUndefined();
  });

  it('resolves a game that shares another game\'s install inside that game\'s folder', () => {
    const game = Game.parse({ slug: 'pikmin2', title: 'P2', console: 'GCN', exePath: 'nectar.exe', sharesInstall: 'pikmin' });
    const r = resolveAll({ root: 'C:\\Recomps', env }, game);
    expect(r.exe.path).toBe('C:\\Recomps\\pikmin\\nectar.exe');
    expect(r.game.path).toBe('C:\\Recomps\\pikmin');
  });
});
