import fs from 'node:fs/promises';
import path from 'node:path';
import type { RadarItem, RadarStatus, RadarView } from '../shared/api.js';

/**
 * Recomp Radar: new recomp / native-port projects found on GitHub, for you to mark Want or Pass.
 * Two files in the data folder, so the sweep and the app never write the same one:
 * - radar-candidates.json: written by the sweep script (tools/radar-sweep.ps1 in the ops repo), never by the app.
 *   { lastRun: { date, scanned, found, note }, items: { "<owner>/<repo>": RadarItem } }
 * - radar-decisions.json: written by the app only. { "<owner>/<repo>": { status, decidedAt } }
 */
const CANDIDATES = 'radar-candidates.json';
const DECISIONS = 'radar-decisions.json';
const STATUSES: RadarStatus[] = ['new', 'want', 'pass', 'added', 'held'];

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    return JSON.parse((await fs.readFile(file, 'utf8')).replace(/^﻿/, '')) as T;
  } catch {
    return fallback;
  }
}

type Decisions = Record<string, { status: RadarStatus; decidedAt: string }>;

export async function readRadar(dataDir: string): Promise<RadarView> {
  // Only a PC that runs the sweep has its file; everywhere else Radar stays hidden.
  const available = await fs.access(path.join(dataDir, CANDIDATES)).then(() => true, () => false);
  const cands = await readJson<{ lastRun?: RadarView['lastRun']; items?: Record<string, Omit<RadarItem, 'status'> & { status?: RadarStatus }> }>(
    path.join(dataDir, CANDIDATES),
    {},
  );
  const decisions = await readJson<Decisions>(path.join(dataDir, DECISIONS), {});
  const items: RadarItem[] = Object.values(cands.items ?? {}).map((c) => {
    const d = decisions[c.repo];
    return { ...c, status: d?.status ?? c.status ?? 'new', decidedAt: d?.decidedAt ?? c.decidedAt };
  });
  items.sort((a, b) => (b.firstSeen ?? '').localeCompare(a.firstSeen ?? '') || (b.stars ?? 0) - (a.stars ?? 0));
  return { available, lastRun: cands.lastRun, items };
}

export async function decideRadar(dataDir: string, repo: string, status: RadarStatus): Promise<void> {
  if (!STATUSES.includes(status)) throw new Error(`status must be one of ${STATUSES.join(', ')}`);
  const file = path.join(dataDir, DECISIONS);
  const decisions = await readJson<Decisions>(file, {});
  decisions[repo] = { status, decidedAt: new Date().toLocaleDateString('en-CA') };
  const tmp = `${file}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(decisions, null, 1));
  await fs.rename(tmp, file);
}
