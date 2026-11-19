import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { Catalog } from '../src/shared/schema.js';
import { formatIssues } from '../src/server/library.js';

// The catalog that ships with the app.
const file = path.join(import.meta.dirname, '..', 'catalog', 'games.json');
const raw = JSON.parse(fs.readFileSync(file, 'utf8'));

describe('catalog/games.json', () => {
  it('validates against the schema', () => {
    const result = Catalog.safeParse(raw);
    expect(result.success ? [] : formatIssues(result.error, raw)).toEqual([]);
    expect(raw.games.length).toBeGreaterThan(100);
  });

  it("describes games, not anyone's PC", () => {
    // Per-user state lives in the data folder (installs.json, settings.json); the schema refuses these keys too.
    for (const key of ['root', 'archiveRepo', 'autoUpdate', 'romDirs', 'keepLocalBuilds', 'backupsDir']) expect(raw).not.toHaveProperty(key);
    const perUser = ['installedVersion', 'installedReleaseDate', 'installedSha256', 'installedExeSha256', 'externalBuild'];
    expect(raw.games.filter((g: Record<string, unknown>) => perUser.some((k) => k in g)).map((g: { slug: string }) => g.slug)).toEqual([]);
    // No paths on anybody's own drives (C:\ProgramData and similar documented locations are fine), and no notes about one PC.
    const text = JSON.stringify(raw);
    expect(text).not.toMatch(/\b[D-Z]:\\\\/);
    expect(text).not.toMatch(/\\\\Users\\\\[^%\\]/i);
    expect(text).not.toMatch(/i9-9900K|Neither ROM folder|your (dump|ROM|copy|PC) (is|fits|matches)|scratchpad|archive repo private/i);
  });

  it('points every audit reference at a report in docs/audits', () => {
    const audits = new Set(fs.readdirSync(path.join(import.meta.dirname, '..', 'docs', 'audits')));
    const refs = new Set<string>();
    for (const g of raw.games) for (const m of String(g.notes ?? '').matchAll(/docs\/audits\/([\w-]+\.md)/g)) refs.add(m[1]!);
    expect(refs.size).toBeGreaterThan(10);
    expect([...refs].filter((r) => !audits.has(r))).toEqual([]);
  });

  it('only uses the path variables the launcher knows', () => {
    // %GamesDir% (the games folder), %GameDir% (this game's folder), %GameInstall% (a store game's install) and Windows' own.
    const used = new Set<string>();
    for (const g of raw.games) {
      const { notes: _n, afterUpdate: _a, ...fields } = g;
      for (const m of JSON.stringify(fields).matchAll(/%([A-Za-z][\w()]*)%/g)) used.add(m[1]!.toLowerCase());
    }
    const known = ['gamesdir', 'recompsroot', 'gamedir', 'gameinstall', 'rom', 'appdata', 'localappdata', 'userprofile', 'programdata', 'systemdrive', 'systemroot', 'windir', 'temp', 'public', 'programfiles', 'programfiles(x86)', 'homedrive', 'homepath', 'comspec', 'onedrive', 'f'];
    expect([...used].filter((v) => !known.includes(v))).toEqual([]);
  });
});
