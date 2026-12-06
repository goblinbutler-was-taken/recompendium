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

const { ProcessManager, gameEnv, setupScript, peSubsystem } = await import('../src/server/processes.js');
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const state = {
  markStarted: async () => {},
  recordSession: async () => {},
  trackProcess: async () => {},
  forgetProcess: async () => {},
  liveProcesses: () => new Set(),
} as never;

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

  it('runs a console setup step in a visible window of its own and keeps how it ended', async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'rc-setup-'));
    const procs = new ProcessManager(state, tmp);
    const ps = 'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe';
    const info = await procs.launch('s', ps, ['-NoProfile', '-WindowStyle', 'Hidden', '-File', 'C:\\G\\build.ps1'], 'C:\\G', {}, { title: "Tony Hawk's Underground" });
    expect(info).toMatchObject({ setup: true, windowed: true });
    const s = spawned.at(-1)!;
    expect(s.exe.toLowerCase()).toMatch(/\\system32\\cmd\.exe$/);
    expect(s.args.slice(0, 4)).toEqual(['/d', '/c', 'start', '"Recompendium setup"']);
    expect(s.opts).toMatchObject({ detached: false, windowsHide: true, windowsVerbatimArguments: true });
    const script = (await fs.readdir(tmp)).find((f) => f.endsWith('.cmd'))!;
    const body = await fs.readFile(path.join(tmp, script), 'utf8');
    expect(body).toContain('powershell.exe -NoProfile -File C:\\G\\build.ps1');
    expect(body).not.toMatch(/Hidden/);
    // The window writes the exit code; the game's page and the toast read it.
    const rc = body.match(/> "([^"]+)" echo %RC%/)![1]!;
    await fs.writeFile(rc, '3\r\n');
    const child = (procs as unknown as { running: Map<string, { child: EventEmitter }> }).running.get('s')!.child;
    child.emit('exit', 0);
    await vi.waitFor(() => expect(procs.lastSetup('s')).toMatchObject({ code: 3, windowed: true }));
    expect(procs.info('s')).toBeUndefined();
    expect(await fs.readdir(tmp)).toEqual([]);
    await fs.rm(tmp, { recursive: true });
  });

  it('writes setup batch files that keep arguments literal and cmd one-liners as cmd syntax', () => {
    const lit = setupScript('F:\\Games\\thug\\ProjectUnderground.exe', ['--prepare', '--game=F:\\roms\\xbox\\THUG 100%.iso'], 'THUG', 'C:\\t\\x.rc');
    expect(lit).toContain('F:\\Games\\thug\\ProjectUnderground.exe --prepare "--game=F:\\roms\\xbox\\THUG 100%%.iso"');
    const one = setupScript('C:\\Windows\\System32\\cmd.exe', ['/d', '/c', 'for', '%f', 'in', '(Setup-*.exe)', 'do', '%f', '--dest', 'F:\\My Games\\x'], 'X', 'C:\\t\\x.rc');
    expect(one).toContain('\r\nfor %%f in (Setup-*.exe) do %%f --dest "F:\\My Games\\x"\r\n');
    expect(setupScript('C:\\G\\Setup.cmd', ['-NoLauncher'], 'R & C', 'C:\\t\\x.rc')).toMatch(/title Recompendium - R  C setup[\s\S]*call C:\\G\\Setup\.cmd -NoLauncher/);
  });

  it("reads an exe's subsystem from its PE header", async () => {
    expect(await peSubsystem(path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'cmd.exe'))).toBe('console');
    expect(await peSubsystem(path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'notepad.exe'))).toBe('gui');
    expect(await peSubsystem('C:\\does\\not\\exist.exe')).toBeUndefined();
  });

  it('leaves a GUI setup (its own installer window) as it was, still tracking how it ends', async () => {
    const procs = new ProcessManager(state);
    const gui = path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'notepad.exe');
    expect(await procs.launch('gs', gui, [], 'C:\\', {}, { title: 'G' })).toMatchObject({ setup: true, windowed: false });
    expect(spawned.at(-1)!.opts).toMatchObject({ detached: true });
  });

  it("hands a game our environment minus Electron's and Node's own switches, plus its own variables", async () => {
    expect(gameEnv({ PATH: 'p', ELECTRON_RUN_AS_NODE: '1', electron_no_attach_console: '1', NODE_OPTIONS: '--inspect', APPDATA: 'a' })).toEqual({ PATH: 'p', APPDATA: 'a' });
    await new ProcessManager(state).launch('e', 'e.exe', [], 'C:\\', { RAC_NO_UPDATE_CHECK: '1' });
    expect((spawned.at(-1)!.opts.env as Record<string, string>).RAC_NO_UPDATE_CHECK).toBe('1');
  });
});
