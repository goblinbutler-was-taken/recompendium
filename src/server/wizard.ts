import fs from 'node:fs/promises';
import path from 'node:path';
import type { WizardSuggestion } from '../shared/api.js';
import type { GitHubClient } from './github.js';
import { expandEnv } from './paths.js';

/** Projects we know about, matched by keywords against the folder/exe name. */
export const KNOWN_REPOS: { repo: string; keywords: string[]; description: string }[] = [
  { repo: 'Zelda64Recomp/Zelda64Recomp', keywords: ['zelda64', 'mm', 'majora', 'zelda'], description: "Zelda 64: Recompiled (Majora's Mask)" },
  { repo: 'Rainchus/Donkey-Kong-64-Recompiled', keywords: ['dk64', 'donkeykong', 'rekongpiled'], description: 'DK64 Rekongpiled' },
  { repo: 'open-goal/jak-project', keywords: ['jak', 'opengoal', 'goal'], description: 'OpenGOAL (Jak & Daxter)' },
  { repo: 'open-goal/launcher', keywords: ['opengoal', 'jak'], description: 'OpenGOAL launcher' },
  { repo: 'mchughalex/skate3recomp', keywords: ['skate3', 'skate'], description: 'Skate 3 Recomp' },
  { repo: 'theclub654/ProjectCane', keywords: ['projectcane', 'sly', 'cane'], description: 'ProjectCane (Sly Cooper)' },
  { repo: 'chrissotraidis/bluewake', keywords: ['bluewake', 'windwaker', 'tww'], description: 'BlueWake (Wind Waker)' },
  { repo: 'Shmargus/GSRecomp', keywords: ['gsrecomp', 'goldensun'], description: 'Golden Sun Recompiled' },
];

const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

export function slugify(s: string): string {
  return (
    s
      .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'game'
  );
}

/** "Zelda64Recompiled-v1.2.0-Windows" -> { title: "Zelda64 Recompiled", version: "v1.2.0" } */
export function titleFromFolder(folder: string): { title: string; version?: string } {
  const version = /v?\d+\.\d+(?:\.\d+)*/i.exec(folder)?.[0];
  const cleaned = folder
    .replace(/v?\d+\.\d+(?:\.\d+)*/gi, ' ')
    .replace(/\b(windows|win64|win|x64|x86_64|release|portable)\b/gi, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[-_.]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return { title: cleaned || folder, version };
}

export async function inspectExe(input: string, root: string, gh: GitHubClient): Promise<WizardSuggestion> {
  const exePath = path.win32.normalize(expandEnv(input.trim().replace(/^"|"$/g, '')).value);
  if (!path.win32.isAbsolute(exePath)) {
    throw new Error(`Use a full path, e.g. ${path.win32.join(root, 'zelda64', 'Zelda64Recompiled.exe')}`);
  }
  const exists = await fs.stat(exePath).then((s) => s.isFile(), () => false);

  // Prefer the folder directly under the root (<root>\<folder>\...\game.exe).
  const rel = path.win32.relative(path.win32.resolve(root), exePath);
  const underRoot = !rel.startsWith('..') && !path.win32.isAbsolute(rel) && rel.includes('\\');
  const folder = underRoot ? rel.split('\\')[0]! : path.win32.basename(path.win32.dirname(exePath));
  const { title, version } = titleFromFolder(folder);

  const hay = squash(`${folder} ${path.win32.basename(exePath, '.exe')}`);
  const repoCandidates: WizardSuggestion['repoCandidates'] = KNOWN_REPOS.filter((k) => k.keywords.some((w) => hay.includes(w))).map(
    (k) => ({ repo: k.repo, description: k.description, stars: 0, source: 'known' as const }),
  );
  try {
    for (const r of await gh.searchRepos(`${title} recomp`)) {
      if (!repoCandidates.some((c) => c.repo.toLowerCase() === r.repo.toLowerCase())) repoCandidates.push({ ...r, source: 'search' });
    }
  } catch {
    // Offline or rate-limited: known matches are still useful.
  }

  return {
    exePath,
    exists,
    slug: slugify(folder),
    title,
    workingDir: path.win32.dirname(exePath),
    repoCandidates,
    installedVersion: version,
  };
}
