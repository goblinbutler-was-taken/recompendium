import { createWriteStream } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import yazl from 'yazl';

async function* walk(dir: string): AsyncGenerator<string> {
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else if (entry.isFile()) yield full;
  }
}

function stamp(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

export interface SaveBackup {
  zip: string;
  files: number;
  bytes: number;
}

/** Zip `savesDir` into `<backupsDir>\<slug>\<yyyy-mm-dd_hhmmss>.zip`. */
export async function backupSaves(savesDir: string, backupsDir: string, slug: string, now = new Date()): Promise<SaveBackup> {
  const stat = await fs.stat(savesDir).catch(() => null);
  if (!stat?.isDirectory()) throw new Error(`Saves folder does not exist: ${savesDir}`);

  const outDir = path.join(backupsDir, slug);
  await fs.mkdir(outDir, { recursive: true });
  let zipPath = path.join(outDir, `${stamp(now)}.zip`);
  for (let i = 1; await fs.access(zipPath).then(() => true, () => false); i++) {
    zipPath = path.join(outDir, `${stamp(now)}-${i}.zip`);
  }

  const zip = new yazl.ZipFile();
  let files = 0;
  for await (const file of walk(savesDir)) {
    zip.addFile(file, path.relative(savesDir, file).split(path.sep).join('/'));
    files++;
  }
  zip.end();

  await new Promise<void>((resolve, reject) => {
    const out = createWriteStream(zipPath);
    out.on('close', resolve);
    out.on('error', reject);
    zip.outputStream.on('error', reject).pipe(out);
  });
  return { zip: zipPath, files, bytes: (await fs.stat(zipPath)).size };
}

export async function listSaveBackups(backupsDir: string, slug: string): Promise<{ name: string; path: string; size: number }[]> {
  const dir = path.join(backupsDir, slug);
  const names = await fs.readdir(dir).catch(() => [] as string[]);
  const out = [];
  for (const name of names.filter((n) => n.endsWith('.zip')).sort().reverse()) {
    out.push({ name, path: path.join(dir, name), size: (await fs.stat(path.join(dir, name))).size });
  }
  return out;
}
