import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { RunningInfo, SetupResult } from '../shared/api.js';
import type { StateStore } from './state.js';

interface Running {
  child: ChildProcess;
  startedAt: Date;
  setup?: { windowed: boolean };
}

/** A one-time setup step (an importer, a build script) rather than the game itself. */
export interface SetupLaunch {
  /** The game's name, shown in the setup window's title. */
  title: string;
}

/**
 * The environment a game starts with: ours, minus what only makes sense inside Recompendium (Electron's and Node's own
 * switches would change how a game that is itself built on Electron or Node behaves).
 */
export function gameEnv(env: NodeJS.ProcessEnv): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(env)) {
    if (v === undefined || /^ELECTRON_/i.test(k) || /^NODE_OPTIONS$/i.test(k)) continue;
    out[k] = v;
  }
  return out;
}

const SHELLS = ['cmd.exe', 'powershell.exe', 'pwsh.exe'];

/** A Windows exe's subsystem from its PE header: 'console' (a text tool) or 'gui' (opens its own window). */
export async function peSubsystem(file: string): Promise<'console' | 'gui' | undefined> {
  let fh: fs.FileHandle | undefined;
  try {
    fh = await fs.open(file, 'r');
    const dos = Buffer.alloc(64);
    await fh.read(dos, 0, 64, 0);
    if (dos.readUInt16LE(0) !== 0x5a4d) return undefined; // "MZ"
    const pe = dos.readUInt32LE(0x3c);
    const hdr = Buffer.alloc(0x5e);
    const { bytesRead } = await fh.read(hdr, 0, 0x5e, pe);
    if (bytesRead < 0x5e || hdr.readUInt32LE(0) !== 0x4550) return undefined; // "PE\0\0"
    // Signature (4) + COFF header (20) + 68 bytes into the optional header: the same spot for PE32 and PE32+.
    const sub = hdr.readUInt16LE(0x5c);
    return sub === 3 ? 'console' : sub === 2 ? 'gui' : undefined;
  } catch {
    return undefined;
  } finally {
    await fh?.close();
  }
}

/** Setups that print their progress to a console (scripts, command-line tools) get a visible window for it. */
export async function needsConsole(exe: string): Promise<boolean> {
  const ext = path.extname(exe).toLowerCase();
  if (ext === '.bat' || ext === '.cmd' || SHELLS.includes(path.basename(exe).toLowerCase())) return true;
  return (await peSubsystem(exe)) === 'console';
}

/** Quote one argument the way Node (msvcrt) does, and also when cmd would read it as an operator. */
function quoteArg(a: string): string {
  if (a !== '' && !/[\s"&|<>^]/.test(a)) return a;
  let out = '"';
  let slashes = 0;
  for (const ch of a) {
    if (ch === '\\') {
      slashes++;
      continue;
    }
    out += ch === '"' ? '\\'.repeat(slashes * 2 + 1) + '"' : '\\'.repeat(slashes) + ch;
    slashes = 0;
  }
  return out + '\\'.repeat(slashes * 2) + '"';
}

/**
 * The batch file that runs a console setup in its own window: says what it is, runs the step, then closes by itself
 * after success or stays open on failure so its last lines can be read. The exit code goes to `rcFile`.
 */
export function setupScript(exe: string, args: string[], title: string, rcFile: string): string {
  const name = title.replace(/[&|<>^%"!\r\n]/g, '').trim() || 'this game';
  const lower = path.basename(exe).toLowerCase();
  const ext = path.extname(exe).toLowerCase();
  let line: string;
  const flagEnd = args.findIndex((a) => /^\/[ck]$/i.test(a));
  if (lower === 'cmd.exe' && flagEnd >= 0 && args.slice(0, flagEnd).every((a) => /^\/[a-z]$/i.test(a))) {
    // A cmd one-liner (`/d /c for %f in (...) do ...`) runs right in the batch file: cmd syntax stays cmd syntax,
    // only a for-loop's %f has to be written %%f there.
    line = args
      .slice(flagEnd + 1)
      .map((a) => (/\s/.test(a) && !/^".*"$/.test(a) ? quoteArg(a) : a))
      .join(' ')
      .replace(/%%/g, '\0')
      .replace(/%([a-z])(?![a-z0-9_#$@.~-]*%)/gi, '%%$1')
      .replace(/\0/g, '%%');
  } else {
    // A plain program: every argument stays literal (a % in a path must not expand), and a PowerShell script
    // mustn't hide the window it is meant to show its progress in.
    let rest = args;
    if (lower === 'powershell.exe' || lower === 'pwsh.exe') {
      rest = args.filter((a, i) => !(/^-w(indow(style)?)?$/i.test(a) && /^hidden$/i.test(args[i + 1] ?? '')) && !(/^hidden$/i.test(a) && /^-w(indow(style)?)?$/i.test(args[i - 1] ?? '')));
    }
    const cmd = [quoteArg(exe), ...rest.map(quoteArg)].join(' ').replace(/%/g, '%%');
    line = ext === '.bat' || ext === '.cmd' ? `call ${cmd}` : cmd;
  }
  return [
    '@echo off',
    'chcp 65001 > nul',
    `title Recompendium - ${name} setup`,
    `echo Recompendium: one-time setup for ${name}.`,
    'echo This window shows its progress. It closes by itself when the setup is done.',
    'echo.',
    line,
    'set RC=%ERRORLEVEL%',
    `> "${rcFile}" echo %RC%`,
    'echo.',
    'if not "%RC%"=="0" goto failed',
    'echo Setup finished. Press Play in Recompendium to start the game.',
    '"%SystemRoot%\\System32\\timeout.exe" /t 10',
    'exit /b 0',
    ':failed',
    'echo Setup FAILED (exit code %RC%). The lines above say why.',
    'echo Press any key to close this window.',
    'pause > nul',
    'exit /b %RC%',
    '',
  ].join('\r\n');
}

export class ProcessManager {
  private running = new Map<string, Running>();
  private setups = new Map<string, SetupResult>();
  private quickSetups = 0;

  constructor(
    private readonly state: StateStore,
    private readonly tempDir = os.tmpdir(),
  ) {}

  anyRunning(): boolean {
    return this.running.size > 0;
  }

  updateBlockers(): ('game' | 'setup')[] {
    const kinds = this.state.liveProcesses();
    for (const process of this.running.values()) kinds.add(process.setup ? 'setup' : 'game');
    if (this.quickSetups) kinds.add('setup');
    return [...kinds];
  }

  /** Give a normally quick one-liner time to finish, and keep tracking it if it takes longer. */
  runQuickSetup(exe: string, args: string[], cwd: string, timeoutMs: number): Promise<'done' | 'running' | 'failed'> {
    return new Promise((resolve) => {
      const child = spawn(exe, args, { cwd, windowsHide: true, detached: true, stdio: 'ignore' });
      this.quickSetups++;
      const pid = child.pid;
      if (pid) void this.state.trackProcess(pid, 'setup');
      const timer = setTimeout(() => {
        child.unref();
        resolve('running');
      }, timeoutMs);
      const finish = (result: 'done' | 'failed') => {
        clearTimeout(timer);
        this.quickSetups--;
        if (pid) void this.state.forgetProcess(pid);
        resolve(result);
      };
      child.once('error', () => finish('failed'));
      child.once('exit', (code) => finish(code === 0 ? 'done' : 'failed'));
    });
  }

  info(slug: string): RunningInfo | undefined {
    const r = this.running.get(slug);
    if (!r?.child.pid) return undefined;
    return { pid: r.child.pid, startedAt: r.startedAt.toISOString(), ...(r.setup && { setup: true, windowed: r.setup.windowed }) };
  }

  /** How the game's last setup run ended (since the app started), for its page and the "setup finished" message. */
  lastSetup(slug: string): SetupResult | undefined {
    return this.setups.get(slug);
  }

  /**
   * Spawn detached (its own process group, no handles shared with us) and unref'd, so the game outlives the app:
   * quitting Recompendium never stops a game. Resolves once the OS has started it.
   * With `setup`, it's a one-time setup step: a console one (a script, a command-line importer) runs in a visible
   * window that shows its progress, and how it ended is kept for `lastSetup`. It doesn't count as play time.
   */
  async launch(slug: string, exe: string, args: string[], cwd: string, env: Record<string, string> = {}, setup?: SetupLaunch): Promise<RunningInfo> {
    if (this.running.has(slug)) throw new Error('Already running');
    const ext = path.extname(exe).toLowerCase();
    const opts = { cwd, detached: true, stdio: 'ignore' as const, env: { ...gameEnv(process.env), ...env } };
    // Node refuses to spawn .bat/.cmd directly; run those through cmd.exe. Setup steps that are plain cmd.exe
    // one-liners (copy a fix in, make a folder) run hidden too, so no console window flashes up.
    // cmd.exe must NOT be detached: that starts it with no console at all, and then every console tool a script
    // runs (findstr in `echo %CD% | findstr ";"`) opens its own visible console and reads the keyboard instead of
    // the pipe, so the script hangs there forever (Severed Chains). Non-detached + windowsHide gives cmd a console
    // with no window. Whatever the script starts (the game) still outlives the app: node's kill-on-close job only
    // holds the direct child, not its children.
    const cmdExe = path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'cmd.exe');
    // The same goes for PowerShell running a setup script (build.ps1): detached it has no console and quits at once.
    const isCmd = SHELLS.includes(path.basename(exe).toLowerCase());
    let child: ChildProcess;
    let rcFile: string | undefined;
    let script: string | undefined;
    if (setup && (await needsConsole(exe))) {
      // A visible window of its own: `start` gives the step a fresh console, so its output shows there (ours, hidden,
      // has its output going nowhere). The batch file writes the step's exit code to rcFile; closing the window early
      // leaves none.
      const stamp = `${slug.replace(/[^\w-]/g, '_')}-${Date.now()}`;
      script = path.join(this.tempDir, `recompendium-setup-${stamp}.cmd`);
      rcFile = path.join(this.tempDir, `recompendium-setup-${stamp}.rc`);
      await fs.writeFile(script, setupScript(exe, args, setup.title, rcFile), 'utf8');
      const line = ['/d', '/c', 'start', '"Recompendium setup"', '/wait', `"${cmdExe}"`, '/d', '/c', 'call', `"${script}"`];
      child = spawn(cmdExe, line, { ...opts, detached: false, windowsHide: true, windowsVerbatimArguments: true });
    } else {
      child =
        ext === '.bat' || ext === '.cmd'
          ? spawn(cmdExe, ['/d', '/c', exe, ...args], { ...opts, detached: false, windowsHide: true })
          : spawn(exe, args, isCmd ? { ...opts, detached: false, windowsHide: true } : opts);
    }

    try {
      await new Promise<void>((resolve, reject) => {
        child.once('spawn', resolve);
        child.once('error', reject);
      });
    } catch (e) {
      if (script) await fs.rm(script, { force: true });
      throw e;
    }
    child.unref();

    const startedAt = new Date();
    this.running.set(slug, { child, startedAt, ...(setup && { setup: { windowed: !!script } }) });
    const info = this.info(slug)!;
    const tracked = this.state.trackProcess(info.pid, setup ? 'setup' : 'game');
    child.once('exit', (code) => {
      void (async () => {
        try {
          if (setup) {
            let rc: number | null = code;
            if (rcFile) {
              const text = await fs.readFile(rcFile, 'utf8').catch(() => undefined);
              rc = text !== undefined && /^-?\d+/.test(text.trim()) ? parseInt(text.trim(), 10) : null;
              await fs.rm(rcFile, { force: true });
            }
            if (script) await fs.rm(script, { force: true });
            this.setups.set(slug, { code: rc, startedAt: startedAt.toISOString(), endedAt: new Date().toISOString(), windowed: !!script });
          } else {
            await this.state.recordSession(slug, startedAt, new Date());
          }
        } finally {
          this.running.delete(slug);
          await this.state.forgetProcess(info.pid);
        }
      })();
    });
    await Promise.all(setup ? [tracked] : [tracked, this.state.markStarted(slug, startedAt)]);
    return info;
  }

  /** Kill the whole process tree (recomps sometimes spawn helpers). */
  async kill(slug: string): Promise<void> {
    const r = this.running.get(slug);
    if (!r?.child.pid) throw new Error('Not running');
    await new Promise<void>((resolve, reject) => {
      const tk = spawn('taskkill.exe', ['/PID', String(r.child.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true });
      tk.once('error', reject);
      tk.once('exit', (code) => (code === 0 || code === 128 ? resolve() : reject(new Error(`taskkill exited with ${code}`))));
    });
  }
}
