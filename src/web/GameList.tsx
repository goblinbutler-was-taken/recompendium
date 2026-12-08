import { useEffect, useRef } from 'react';
import type { GameView, UpdateStatus } from '../shared/api';
import { DUMP_FILTERS, dumpState, type DumpFilter } from './libraryView';
import { artUrl, consoleHue, formatAgo, formatClock } from './ui';

export type SortMode = 'recent' | 'az';

interface Props {
  games: GameView[];
  /** Console groups in display order (already filtered). */
  groups: { title: string; games: GameView[] }[];
  /** The port a tile shows and opens (games with several ports); the tile itself stays the main entry. */
  face?: (v: GameView) => GameView;
  selected?: string;
  updates: Record<string, UpdateStatus>;
  now: number;
  query: string;
  onQuery: (q: string) => void;
  sort: SortMode;
  onSort: (s: SortMode) => void;
  consoles: string[];
  filter: string;
  onFilter: (c: string) => void;
  /** Show only starred games. */
  favoritesOnly: boolean;
  onFavoritesOnly: (on: boolean) => void;
  /** By whether your ROM folders hold the game's dump. */
  dump: DumpFilter;
  onDump: (d: DumpFilter) => void;
  /** The list / grid / folders switch, at the top of the list's tools. */
  layoutSwitch?: React.ReactNode;
  /** Shown when the view and filters leave nothing. */
  emptyText: string;
  /** Row got focus or a click: show its details. */
  onSelect: (slug: string) => void;
  /** Row clicked (or A pressed) while already selected: move into the detail pane. */
  onEnter: () => void;
}

function monogram(title: string): string {
  return title
    .replace(/[^A-Za-z0-9 ]/g, ' ')
    .split(' ')
    .filter((w) => w && !/^(and|the|of|a)$/i.test(w))
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');
}

/** A game's one-line status (dot colour + text), shared by list rows and grid tiles. */
export function status(view: GameView, update: UpdateStatus | undefined, now: number): { dot: string; text: string } {
  if (view.running) return { dot: 'running', text: `${view.running.setup ? 'Setting up' : 'Running'} · ${formatClock(view.running.startedAt, now)}` };
  const ls = view.lastSetup;
  if (ls && ls.code !== 0 && view.needsSetup) return { dot: 'dump', text: ls.code === null ? 'Setup was closed early' : `Setup failed (exit ${ls.code})` };
  if (view.needsBuild) return { dot: 'setup', text: 'Installed · needs a build' };
  if (view.canSync && !view.installed && !view.sharedWith && !view.game.store) return { dot: 'missing', text: 'Not installed' };
  if (!view.paths.exe.exists && !view.needsSetup) return { dot: 'missing', text: view.game.store ? `Install it on ${view.game.store.steam ? 'Steam' : 'GOG'}` : 'Not installed' };
  const d = dumpState(view);
  if (d === 'wrong') return { dot: 'dump', text: 'Wrong dump version' };
  if (d === 'partial') return { dot: 'dump', text: 'Some discs missing' };
  if (d === 'missing') return { dot: 'dump', text: 'Needs a dump' };
  if (update?.state === 'update-available') return { dot: 'update', text: `Update · ${update.latest?.tag ?? ''}` };
  if (view.needsSetup) return { dot: 'setup', text: view.setupAgain ? 'Update needs a rebuild' : 'First Play runs setup' };
  return { dot: 'ok', text: formatAgo(view.stats.lastPlayed) };
}

export function GameList(p: Props) {
  const listRef = useRef<HTMLDivElement>(null);
  const pointer = useRef<{ slug: string; wasSelected: boolean } | null>(null);
  // Keep the selected row in view when the selection changes from outside (page switch, filter).
  useEffect(() => {
    listRef.current?.querySelector('.game-row.selected')?.scrollIntoView({ block: 'nearest' });
  }, [p.selected, p.filter, p.sort]);

  return (
    <aside className="lib-list" aria-label="Games">
      <div className="lib-tools">
        {p.layoutSwitch}
        <input type="search" placeholder={`Search ${p.games.length} games`} value={p.query} onChange={(e) => p.onQuery(e.target.value)} aria-label="Search games" />
        <div className="lib-tools-row">
          <select value={p.filter} onChange={(e) => p.onFilter(e.target.value)} aria-label="Console">
            {p.consoles.map((c) => (
              <option key={c} value={c}>
                {c === 'All' ? 'All consoles' : c}
              </option>
            ))}
          </select>
          <select value={p.dump} onChange={(e) => p.onDump(e.target.value as DumpFilter)} aria-label="Dump" title="Whether your ROM folders hold the dump each game needs">
            {DUMP_FILTERS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.label}
              </option>
            ))}
          </select>
          <button
            className={`chip fav-toggle${p.favoritesOnly ? ' selected' : ''}`}
            aria-pressed={p.favoritesOnly}
            title="Show only your starred games"
            onClick={() => p.onFavoritesOnly(!p.favoritesOnly)}
          >
            ★
          </button>
          <div className="seg" role="group" aria-label="Sort">
            <button className={p.sort === 'recent' ? 'selected' : ''} aria-pressed={p.sort === 'recent'} onClick={() => p.onSort('recent')}>
              Recent
            </button>
            <button className={p.sort === 'az' ? 'selected' : ''} aria-pressed={p.sort === 'az'} onClick={() => p.onSort('az')}>
              A–Z
            </button>
          </div>
        </div>
      </div>
      <div className="lib-rows" ref={listRef}>
        {p.groups.length === 0 && <p className="muted lib-empty">{p.query || p.filter !== 'All' || p.favoritesOnly || p.dump !== 'any' ? 'No games match.' : p.emptyText}</p>}
        {p.groups.map((g) => (
          <section key={g.title} className="lib-group" aria-label={g.title}>
            <h2 className="lib-group-title">
              <span>{g.title}</span>
              <span className="muted">{g.games.length}</span>
            </h2>
            {g.games.map((v) => {
              const f = p.face?.(v) ?? v;
              const s = status(f, p.updates[f.game.slug], p.now);
              const sel = v.game.slug === p.selected;
              return (
                <button
                  key={v.game.slug}
                  className={`game-row${sel ? ' selected' : ''}${s.dot === 'missing' ? ' dim' : ''}`}
                  aria-current={sel ? 'true' : undefined}
                  style={{ '--hue': consoleHue(f.game.console) } as React.CSSProperties}
                  // Keyboard / D-pad focus selects as you move; a mouse press decides on click instead, so the focus
                  // that comes with it doesn't count as "already selected" and jump into the game page.
                  onPointerDown={() => (pointer.current = { slug: v.game.slug, wasSelected: sel })}
                  onFocus={() => !sel && pointer.current?.slug !== v.game.slug && p.onSelect(v.game.slug)}
                  onClick={() => {
                    const was = pointer.current?.slug === v.game.slug ? pointer.current.wasSelected : sel;
                    pointer.current = null;
                    if (was) p.onEnter();
                    else p.onSelect(v.game.slug);
                  }}
                >
                  <span className="game-thumb">{f.hasCover ? <img src={artUrl(f, 'cover')} alt="" loading="lazy" /> : <span>{monogram(f.game.title)}</span>}</span>
                  <span className="game-row-text">
                    <span className="game-row-title">{f.game.title}</span>
                    <span className="game-row-sub">
                      <span className={`sdot sdot-${s.dot}`} aria-hidden />
                      {s.text}
                      {s.dot !== 'dump' && dumpState(f) === 'have' && (
                        <span className="row-dump" title="Its dump is in your ROM folders">
                          · ✓ dump
                        </span>
                      )}
                    </span>
                  </span>
                  {v.favorite && (
                    <span className="game-row-star" title="Favorite" aria-label="Favorite">
                      ★
                    </span>
                  )}
                  {v.variants && <span className="game-row-badge">{v.variants.length}</span>}
                </button>
              );
            })}
          </section>
        ))}
      </div>
    </aside>
  );
}
