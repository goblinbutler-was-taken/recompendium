import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';

/** Open a folder in Explorer, or select a file in its folder. */
export async function openInExplorer(target: string): Promise<void> {
  const stat = await fs.stat(target).catch(() => null);
  if (!stat) throw new Error(`Does not exist (yet): ${target}`);
  // explorer.exe returns exit code 1 even on success, so don't wait on it.
  const args = stat.isDirectory() ? [target] : [`/select,${target}`];
  spawn('explorer.exe', args, { detached: true, stdio: 'ignore' }).unref();
}
