import { EventEmitter } from 'node:events';
import { describe, expect, it, vi } from 'vitest';

// Capture how games are started without starting anything.
const spawned: { exe: string; args: string[]; opts: Record<string, unknown>; unref: ReturnType<typeof vi.fn> }[] = [];
vi.mock('node:child_process', () => ({
  spawn: (exe: string, args: string[], opts: Record<string, unknown>) => {
    const child = Object.assign(new EventEmitter(), { pid: 4242, unref: vi.fn() });
    spawned.push({ exe, args, opts, unref: child.unref });
    queueMicrotask(() => child.emit('spawn'));
    return child;
  },
}));

const { ProcessManager, gameEnv } = await import('../src/server/processes.js');

const state = { markStarted: async () => {}, recordSession: async () => {} } as never;

describe('starting games', () => {
  it('spawns them detached and unreferenced, so quitting the app never stops a game', async () => {
    const procs = new ProcessManager(state);
    await procs.launch('g', 'C:\\Games\\g\\g.exe', ['--fullscreen'], 'C:\\Games\\g');
    const s = spawned.at(-1)!;
    expect(s.exe).toBe('C:\\Games\\g\\g.exe');
    expect(s.opts).toMatchObject({ detached: true, stdio: 'ignore', cwd: 'C:\\Games\\g' });
    expect(s.unref).toHaveBeenCalled();
    expect(procs.info('g')?.pid).toBe(4242);
    await expect(procs.launch('g', 'x.exe', [], 'C:\\')).rejects.toThrow(/Already running/);
  });

  it("runs .bat/.cmd through Windows' cmd.exe, hidden but NOT detached (a console-less cmd hangs on `echo | findstr`)", async () => {
    await new ProcessManager(state).launch('b', 'C:\\Games\\b\\start.bat', ['x'], 'C:\\Games\\b');
    const s = spawned.at(-1)!;
    expect(s.exe.toLowerCase()).toMatch(/\\system32\\cmd\.exe$/);
    expect(s.args).toEqual(['/d', '/c', 'C:\\Games\\b\\start.bat', 'x']);
    expect(s.opts).toMatchObject({ detached: false, windowsHide: true });
  });

  it('runs PowerShell setup scripts hidden but NOT detached too (a console-less powershell.exe quits at once)', async () => {
    const ps = 'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe';
    await new ProcessManager(state).launch('p', ps, ['-NoProfile', '-File', 'C:\\Games\\p\\build.ps1'], 'C:\\Games\\p');
    const s = spawned.at(-1)!;
    expect(s.exe).toBe(ps);
    expect(s.opts).toMatchObject({ detached: false, windowsHide: true });
  });

  it("hands a game our environment minus Electron's and Node's own switches, plus its own variables", async () => {
    expect(gameEnv({ PATH: 'p', ELECTRON_RUN_AS_NODE: '1', electron_no_attach_console: '1', NODE_OPTIONS: '--inspect', APPDATA: 'a' })).toEqual({ PATH: 'p', APPDATA: 'a' });
    await new ProcessManager(state).launch('e', 'e.exe', [], 'C:\\', { RAC_NO_UPDATE_CHECK: '1' });
    expect((spawned.at(-1)!.opts.env as Record<string, string>).RAC_NO_UPDATE_CHECK).toBe('1');
  });
});
