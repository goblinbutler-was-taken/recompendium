import fs from 'node:fs/promises';
import path from 'node:path';
import * as ini from 'ini';
import * as toml from 'smol-toml';
import type { ConfigFormat } from '../shared/schema.js';

export type ConfigData = Record<string, unknown>;

export class ConfigValidationError extends Error {}

function pad(n: number, w = 2): string {
  return String(n).padStart(w, '0');
}

export function timestamp(d = new Date()): string {
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

const BAK_RE = /^\.(\d{8}-\d{6})(?:-(\d+))?\.bak$/;

/**
 * Copy `file` to `<file>.<yyyymmdd-hhmmss>.bak` beside it. Returns the backup's file name,
 * or null if there was nothing to back up.
 */
export async function backupFile(file: string, now = new Date()): Promise<string | null> {
  try {
    await fs.access(file);
  } catch {
    return null;
  }
  const base = `${file}.${timestamp(now)}`;
  for (let i = 0; ; i++) {
    const candidate = i === 0 ? `${base}.bak` : `${base}-${i}.bak`;
    try {
      // COPYFILE_EXCL: never overwrite an earlier backup taken in the same second.
      await fs.copyFile(file, candidate, fs.constants.COPYFILE_EXCL);
      return path.basename(candidate);
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e;
    }
  }
}

export interface BackupEntry {
  name: string;
  /** ISO-ish local timestamp parsed from the name */
  takenAt: string;
  size: number;
}

/** Backups of `file`, newest first. */
export async function listBackups(file: string): Promise<BackupEntry[]> {
  const dir = path.dirname(file);
  const base = path.basename(file);
  let names: string[];
  try {
    names = await fs.readdir(dir);
  } catch {
    return [];
  }
  const out: (BackupEntry & { seq: number })[] = [];
  for (const name of names) {
    if (!name.startsWith(base)) continue;
    const m = BAK_RE.exec(name.slice(base.length));
    if (!m) continue;
    const s = m[1]!;
    const stat = await fs.stat(path.join(dir, name));
    out.push({
      name,
      takenAt: `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)} ${s.slice(9, 11)}:${s.slice(11, 13)}:${s.slice(13, 15)}`,
      size: stat.size,
      seq: Number(m[2] ?? 0),
    });
  }
  out.sort((a, b) => (a.takenAt === b.takenAt ? b.seq - a.seq : a.takenAt < b.takenAt ? 1 : -1));
  return out.map(({ seq: _seq, ...rest }) => rest);
}

/**
 * Restore a named backup over `file`. The current file is backed up first so a restore can be undone.
 * Only names returned by listBackups for this file are accepted.
 */
export async function restoreBackup(file: string, backupName: string): Promise<{ restored: string; safetyBackup: string | null }> {
  const backups = await listBackups(file);
  if (!backups.some((b) => b.name === backupName)) {
    throw new Error(`No backup named "${backupName}" for ${file}`);
  }
  const safetyBackup = await backupFile(file);
  await fs.copyFile(path.join(path.dirname(file), backupName), file);
  return { restored: backupName, safetyBackup };
}

export function parseConfig(format: ConfigFormat, text: string): ConfigData | null {
  const clean = text.replace(/^﻿/, '');
  try {
    switch (format) {
      case 'json': {
        const v: unknown = JSON.parse(clean);
        if (v === null || typeof v !== 'object' || Array.isArray(v)) {
          throw new Error('top-level value must be an object to use the form editor');
        }
        return v as ConfigData;
      }
      case 'toml':
        return toml.parse(clean) as ConfigData;
      case 'ini':
        return ini.parse(clean) as ConfigData;
      case 'txt':
        return null;
    }
  } catch (e) {
    throw new ConfigValidationError(`Invalid ${format.toUpperCase()}: ${(e as Error).message}`);
  }
}

function detectIndent(text: string): string | number {
  const m = /^[ \t]+(?=")/m.exec(text);
  return m ? m[0] : 2;
}

export function serializeConfig(format: ConfigFormat, data: ConfigData, original = ''): string {
  switch (format) {
    case 'json':
      return JSON.stringify(data, null, detectIndent(original)) + '\n';
    case 'toml':
      return toml.stringify(data) + '\n';
    case 'ini':
      return ini.stringify(data, { whitespace: / = /.test(original) });
    case 'txt':
      throw new Error('txt files can only be saved as raw text');
  }
}

/** INI parsing accepts nearly anything; at least reject lines that are neither sections, pairs nor comments. */
function strictIniCheck(text: string): void {
  text.split(/\r?\n/).forEach((line, i) => {
    const t = line.trim();
    if (!t || t.startsWith(';') || t.startsWith('#') || /^\[[^\]]+\]$/.test(t) || t.includes('=')) return;
    throw new ConfigValidationError(`Invalid INI on line ${i + 1}: "${t}" is not a [section], key=value or comment`);
  });
}

export function validateConfigText(format: ConfigFormat, text: string): void {
  if (format === 'ini') strictIniCheck(text);
  parseConfig(format, text);
}

export interface SaveRequest {
  raw?: string;
  data?: ConfigData;
}

/** Validate, write a timestamped .bak of the current file, then write the new content. */
export async function saveConfig(file: string, format: ConfigFormat, req: SaveRequest): Promise<{ backup: string | null }> {
  let text: string;
  if (req.raw !== undefined) {
    text = req.raw;
  } else if (req.data !== undefined) {
    const original = await fs.readFile(file, 'utf8').catch(() => '');
    text = serializeConfig(format, req.data, original);
  } else {
    throw new Error('Nothing to save');
  }
  validateConfigText(format, text);
  const backup = await backupFile(file);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, text, 'utf8');
  return { backup };
}
