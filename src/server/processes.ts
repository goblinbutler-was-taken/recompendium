import { spawn, type ChildProcess } from 'node:child_process';
import path from 'node:path';
import type { RunningInfo } from '../shared/api.js';
import type { StateStore } from './state.js';

interface Running {
  child: ChildProcess;
  startedAt: Date;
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

export class ProcessManager {
  private running = new Map<string, Running>();

  constructor(private readonly state: StateStore) {}

  anyRunning(): boolean {
    return this.running.size > 0;
  }

  info(slug: string): RunningInfo | undefined {
    const r = this.running.get(slug);
    return r?.child.pid ? { pid: r.child.pid, startedAt: r.startedAt.toISOString() } : undefined;
  }

  /**
   * Spawn detached (its own process group, no handles shared with us) and unref'd, so the game outlives the app:
   * quitting Recompendium never stops a game. Resolves once the OS has started it.
   */
  async launch(slug: string, exe: string, args: string[], cwd: string, env: Record<string, string> = {}): Promise<RunningInfo> {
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
    const isCmd = ['cmd.exe', 'powershell.exe', 'pwsh.exe'].includes(path.basename(exe).toLowerCase());
    const child =
      ext === '.bat' || ext === '.cmd'
        ? spawn(cmdExe, ['/d', '/c', exe, ...args], { ...opts, detached: false, windowsHide: true })
        : spawn(exe, args, isCmd ? { ...opts, detached: false, windowsHide: true } : opts);

    await new Promise<void>((resolve, reject) => {
      child.once('spawn', resolve);
      child.once('error', reject);
    });
    child.unref();

    const startedAt = new Date();
    this.running.set(slug, { child, startedAt });
    await this.state.markStarted(slug, startedAt);
    child.once('exit', () => {
      this.running.delete(slug);
      void this.state.recordSession(slug, startedAt, new Date());
    });
    return { pid: child.pid!, startedAt: startedAt.toISOString() };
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
