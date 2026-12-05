import { useEffect, useState, type ReactNode } from 'react';
import type { GameView, UpdateStatus } from '../shared/api';
import { status } from './GameList';
import { dumpState } from './libraryView';
import { artUrl, consoleHue, formatClock } from './ui';

/** How a library page shows its games: the list beside a game's page, cover tiles on console shelves, or a folder per console. */
export type LibLayout = 'list' | 'grid' | 'folders';
export const LAYOUTS: { id: LibLayout; label: string; icon: string }[] = [
  { id: 'list', label: 'List', icon: '☰' },
  { id: 'grid', label: 'Grid', icon: '▦' },
  { id: 'folders', label: 'Folders', icon: '▤' },
];
const layoutKey = (page: string) => `layout:${page}`;
export function savedLayout(page: string): LibLayout {
  try {
    const v = localStorage.getItem(layoutKey(page));
    if (v === 'list' || v === 'grid' || v === 'folders') return v;
  } catch {
    // (storage blocked: the default)
  }
  return 'grid';
}
export function saveLayout(page: string, l: LibLayout): void {
  try {
    localStorage.setItem(layoutKey(page), l);
  } catch {
    // (not remembered)
  }
}

export function LayoutSwitch({ value, onChange }: { value: LibLayout; onChange: (l: LibLayout) => void }) {
  return (
    <div className="seg layout-switch" role="group" aria-label="Layout">
      {LAYOUTS.map((l) => (
        <button key={l.id} className={value === l.id ? 'selected' : ''} aria-pressed={value === l.id} title={l.label} onClick={() => onChange(l.id)}>
          <span aria-hidden>{l.icon}</span> <span className="layout-label">{l.label}</span>
        </button>
      ))}
    </div>
  );
}

// "Majora's Mask (Zelda 64: Recompiled)" -> the game, then the port
function split(title: string): { name: string; port?: string } {
  const m = /^(.*?)\s*\(([^()]+)\)\s*$/.exec(title);
  return m ? { name: m[1]!, port: m[2] } : { name: title };
}
const monogram = (t: string) =>
  t
    .replace(/[^A-Za-z0-9 ]/g, ' ')
    .split(' ')
    .filter((w) => w && !/^(and|the|of|a)$/i.test(w))
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');

/** Cover art for a tile: the whole box art over a blurred fill of itself, or a monogram on the console's colour. */
export function TileArt({ v, children }: { v: GameView; children?: ReactNode }) {
  return (
    <span className="store-art">
      {v.hasCover ? (
        <>
          <img className="store-fill" src={artUrl(v, 'cover')} alt="" loading="lazy" aria-hidden />
          <img className="store-cover" src={artUrl(v, 'cover')} alt="" loading="lazy" />
        </>
      ) : (
        <span className="store-mono">{monogram(split(v.game.title).name)}</span>
      )}
      {children}
    </span>
  );
}

interface Props {
  layout: 'grid' | 'folders';
  /** The page's games after search and filters, grouped by console (Emulators first), each group already sorted. */
  groups: { title: string; games: GameView[] }[];
  face: (v: GameView) => GameView;
  isStarred: (v: GameView) => boolean;
  updates: Record<string, UpdateStatus>;
  now: number;
  selected?: string;
  /** The toolbar (search, filters, layout switch) shown above the tiles. */
  toolbar: ReactNode;
  emptyText: string;
  onOpen: (slug: string) => void;
  onPlay: (v: GameView) => void;
  /** Resets the open folder when the page changes. */
  page: string;
}

export function LibraryGrid(p: Props) {
  const [folder, setFolder] = useState<string | null>(null);
  useEffect(() => setFolder(null), [p.page, p.layout]);
  const total = p.groups.reduce((n, g) => n + g.games.length, 0);
  // Folders: the console folders first; a folder opens onto that console's shelf.
  const open = p.layout === 'folders' && folder ? p.groups.find((g) => g.title === folder) : undefined;
  const shelves = p.layout === 'grid' ? p.groups : open ? [open] : [];

  const tile = (g: GameView) => {
    const f = p.face(g);
    const { name, port } = split(f.game.title);
    const s = status(f, p.updates[f.game.slug], p.now);
    const playable = !f.running && (f.paths.exe.exists || f.needsSetup) && !(f.canSync && !f.installed && !f.sharedWith && !f.game.store);
    return (
      <div key={g.game.slug} className={`lib-tile${g.game.slug === p.selected ? ' selected' : ''}${f.running ? ' running' : ''}`} style={{ '--hue': consoleHue(f.game.console) } as React.CSSProperties}>
        <button className="store-card lib-tile-card" onClick={() => p.onOpen(g.game.slug)} aria-label={f.game.title}>
          <TileArt v={f}>
            <span className="store-console">{f.game.console}</span>
            {p.isStarred(g) && <span className="store-star" aria-label="Starred">★</span>}
            {f.running && <span className="tile-live">● {formatClock(f.running.startedAt, p.now)}</span>}
          </TileArt>
          <span className="store-text">
            <span className="store-name">{name}</span>
            {port && <span className="store-port">{port}</span>}
            <span className="tile-status">
              <span className={`sdot sdot-${s.dot}`} aria-hidden />
              {s.text}
              {s.dot !== 'dump' && dumpState(f) === 'have' && <span className="row-dump">· ✓ dump</span>}
            </span>
          </span>
        </button>
        {playable && (
          <div className="tile-play-zone">
          <button className="tile-play" title={`${f.needsSetup ? 'Set up' : 'Play'} ${f.game.title}`} aria-label={`${f.needsSetup ? 'Set up' : 'Play'} ${f.game.title}`} onClick={() => p.onPlay(f)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.6-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
            </svg>
          </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <section className="store lib-grid" aria-label="Games">
      {p.toolbar}
      {total === 0 ? (
        <p className="empty">{p.emptyText}</p>
      ) : p.layout === 'folders' && !open ? (
        <div className="folder-grid">
          {p.groups.map((g) => {
            const covers = g.games.map(p.face).filter((v) => v.hasCover).slice(0, 4);
            const hue = consoleHue(g.title === 'Emulators' ? 'Emulators' : p.face(g.games[0]!).game.console);
            return (
              <button key={g.title} className="folder" style={{ '--hue': hue } as React.CSSProperties} onClick={() => setFolder(g.title)}>
                <span className="folder-tab" aria-hidden />
                <span className={`folder-collage n${covers.length}`} aria-hidden>
                  {covers.length ? covers.map((v) => <img key={v.game.slug} src={artUrl(v, 'cover')} alt="" loading="lazy" />) : <span className="folder-mono">{g.title}</span>}
                </span>
                <span className="folder-label">
                  <span className="folder-name">{g.title}</span>
                  <span className="folder-count">
                    {g.games.length} {g.games.length === 1 ? 'game' : 'games'}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <>
          {open && (
            <nav className="folder-crumbs" aria-label="Folder">
              <button className="ghost" onClick={() => setFolder(null)}>
                ← All consoles
              </button>
              <span className="muted">/</span>
              <strong>{open.title}</strong>
            </nav>
          )}
          {shelves.map((g) => (
            <section key={g.title} className="shelf" aria-label={g.title} style={{ '--hue': consoleHue(g.title === 'Emulators' ? 'Emulators' : p.face(g.games[0]!).game.console) } as React.CSSProperties}>
              {!open && (
                <h2 className="shelf-title">
                  <span>{g.title}</span>
                  <span className="shelf-count">{g.games.length}</span>
                </h2>
              )}
              <div className="store-grid">{g.games.map(tile)}</div>
            </section>
          ))}
        </>
      )}
    </section>
  );
}
