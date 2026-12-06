import { describe, expect, it } from 'vitest';
import { containsPath, shouldCheckForAppUpdate, updateMode } from '../src/app/updatePolicy.js';
import { UpdateActivity } from '../src/server/updateActivity.js';
import type { UpdateBlocker } from '../src/shared/api.js';

describe('app update policy', () => {
  const installDir = 'C:\\Apps\\Recompendium';

  it('requires an NSIS registration for the executable’s own folder', () => {
    expect(updateMode(false, installDir, 'c:\\apps\\recompendium\\')).toBe('installer');
    expect(updateMode(false, installDir)).toBe('manual');
    expect(updateMode(false, 'C:\\Downloads\\Recompendium', installDir)).toBe('manual');
    expect(updateMode(true, installDir, installDir)).toBe('manual');
  });

  it('protects folders within the installation without confusing them with siblings', () => {
    expect(containsPath(installDir, installDir)).toBe(true);
    expect(containsPath(installDir, 'c:\\apps\\RECOMPENDIUM\\Games')).toBe(true);
    expect(containsPath(installDir, 'C:\\Apps\\RecompendiumGames')).toBe(false);
    expect(containsPath(installDir, 'D:\\Games')).toBe(false);
  });

  it('honors the automatic check setting while keeping manual checks available', () => {
    expect(shouldCheckForAppUpdate(true, undefined)).toBe(true);
    expect(shouldCheckForAppUpdate(true, true)).toBe(true);
    expect(shouldCheckForAppUpdate(true, false)).toBe(false);
    expect(shouldCheckForAppUpdate(false, false)).toBe(true);
  });
});

describe('app update activity', () => {
  it.each<UpdateBlocker>(['game', 'setup', 'sync'])('waits for %s before reserving the restart', (work) => {
    const blockers = [work];
    const activity = new UpdateActivity(() => blockers);
    expect(activity.blockers()).toEqual([work]);
    expect(activity.reserve()).toBe(false);
    blockers.pop();
    expect(activity.reserve()).toBe(true);
  });

  it('holds a launch reservation across async preparation and refuses new work during a restart', () => {
    const activity = new UpdateActivity(() => []);
    const end = activity.begin('launch')!;
    expect(activity.blockers()).toEqual(['launch']);
    expect(activity.reserve()).toBe(false);
    end();
    expect(activity.reserve()).toBe(true);
    expect(activity.begin('launch')).toBeUndefined();
    expect(activity.begin('setup')).toBeUndefined();
    expect(activity.begin('settings')).toBeUndefined();
    activity.release();
    expect(activity.begin('launch')).toBeTypeOf('function');
  });
});
