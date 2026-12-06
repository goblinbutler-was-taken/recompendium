import path from 'node:path';

/** Use Windows path semantics so case, trailing separators, and sibling paths are handled consistently. */
export function containsPath(dir: string, candidate: string): boolean {
  const relative = path.win32.relative(dir, candidate);
  return relative === '' || (!path.win32.isAbsolute(relative) && relative !== '..' && !relative.startsWith('..\\'));
}

export function updateMode(portable: boolean, exeDirectory: string, registeredDirectory?: string): 'installer' | 'manual' {
  return !portable && registeredDirectory && path.win32.relative(exeDirectory, registeredDirectory) === '' ? 'installer' : 'manual';
}

export function shouldCheckForAppUpdate(automatic: boolean, setting: boolean | undefined): boolean {
  return !automatic || setting !== false;
}
