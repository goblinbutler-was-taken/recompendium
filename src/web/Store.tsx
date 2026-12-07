import { useMemo, useState } from 'react';
import type { GameView, Section } from '../shared/api';
import { primaryConsole } from '../shared/consoles';
import { DUMP_BADGE, DUMP_FILTERS, consolesOf, dumpState, matchesDump, matchesSearch, owned, portsOf, starred, storeBadge, type DumpFilter } from './libraryView';
import { artUrl, consoleHue } from './ui';

/** The Store: every game in the catalog, as cards to browse. Picking one opens its page to install (or play) it. */
interface Props {
  /** Store tiles: the main entry of every catalog game (see inStore). */
  games: GameView[];
  all: GameView[];
  /** The port a tile shows (your pick, else the recommended one). */
  face: (v: GameView) => GameView;
  selected?: string;
  onOpen: (slug: string) => void;
}

type Sort = 'az' | 'new' | 'console';
const CATEGORIES: { id: Section | 'all'; label: string }[] = [
  { id: 'all', label: 'Everything' },
  { id: 'recomps', label: 'Recomps' },
  { id: 'emulation', label: 'Emulation' },
  { id: 'pc', label: 'PC + mods' },
];

// "Majora's Mask (Zelda 64: Recompiled)" -> the game, then the port
function split(title: string): { name: string; port?: string } {
  const m = /^(.*?)\s*\(([^()]+)\)\s*$/.exec(title);
  return m ? { name: m[1]!, port: m[2] } : { name: title };
}

/** What kind of thing a tile installs, so ports, emulators and PC mods aren't confused in one grid. */
function kindLabel(f: GameView, section: Section): string {
  if (f.game.kind === 'emulator') return 'Emulator';
  if (section === 'emulation') return 'Emulated';
  if (section === 'pc') return 'PC mod';
  return 'Recomp';
}

/** One line about the project (the catalog's pitch; notes are install details, not a description). */
const blurb = (v: GameView): string => v.game.pitch ?? '';

const monogram = (t: string) =>
  t
    .replace(/[^A-Za-z0-9 ]/g, ' ')
    .split(' ')
    .filter((w) => w && !/^(and|the|of|a)$/i.test(w))
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');

export function Store({ games, all, face, selected, onOpen }: Props) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Section | 'all'>('all');
  const [consoleFilter, setConsoleFilter] = useState('All');
  const [onlyStarred, setOnlyStarred] = useState(false);
  const [hideInstalled, setHideInstalled] = useState(false);
  const [dump, setDump] = useState<DumpFilter>('any');
  const [sort, setSort] = useState<Sort>('az');

  const order = useMemo(() => new Map(all.map((g, i) => [g.game.slug, i])), [all]);
  const inCategory = games.filter((g) => category === 'all' || g.section === category);
  const consoles = useMemo(() => {
    const n = new Map<string, number>();
    // Every console a game has a port for, not only the one its card shows.
    for (const g of inCategory) for (const c of consolesOf(portsOf(g, all))) n.set(c, (n.get(c) ?? 0) + 1);
    return [...n.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [inCategory, all]);
  const shown = inCategory
    .filter((g) => {
      const f = face(g);
      const ports = portsOf(g, all);
      if (consoleFilter !== 'All' && !consolesOf(ports).includes(consoleFilter)) return false;
      if (hideInstalled && owned(g, all)) return false;
      if (onlyStarred && !starred(g, all)) return false;
      if (!matchesDump(f, dump)) return false;
      return matchesSearch(query, ports.map((p) => `${p.game.title} ${p.game.console} ${p.game.repo ?? ''} ${p.game.pitch ?? ''}`).join(' '));
    })
    .sort((a, b) => {
      const fa = face(a), fb = face(b);
      if (sort === 'new') return (order.get(b.game.slug) ?? 0) - (order.get(a.game.slug) ?? 0);
      if (sort === 'console') return primaryConsole(fa.game.console).localeCompare(primaryConsole(fb.game.console)) || fa.game.title.localeCompare(fb.game.title);
      return split(fa.game.title).name.localeCompare(split(fb.game.title).name);
    });

  return (
    <section className="store" aria-label="Store">
      <div className="store-tools">
        <input type="search" placeholder={`Search all ${games.length} games`} value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search the store" />
        <div className="seg" role="group" aria-label="Category">
          {CATEGORIES.map((c) => (
            <button key={c.id} className={category === c.id ? 'selected' : ''} aria-pressed={category === c.id} onClick={() => (setCategory(c.id), setConsoleFilter('All'))}>
              {c.label}
            </button>
          ))}
        </div>
        <button className={`chip${onlyStarred ? ' selected' : ''}`} aria-pressed={onlyStarred} onClick={() => setOnlyStarred(!onlyStarred)} title="Only games you starred">
          ★ Starred
        </button>
        <button className={`chip${hideInstalled ? ' selected' : ''}`} aria-pressed={hideInstalled} onClick={() => setHideInstalled(!hideInstalled)} title="Hide the games you already installed">
          Not installed
        </button>
        <select value={dump} onChange={(e) => setDump(e.target.value as DumpFilter)} aria-label="Dump" title="Whether your ROM folders already hold the dump each game needs">
          {DUMP_FILTERS.map((d) => (
            <option key={d.id} value={d.id}>
              {d.label}
            </option>
          ))}
        </select>
        <label className="store-sort">
          <span className="muted small">Sort</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort">
            <option value="az">A–Z</option>
            <option value="new">Newest in the catalog</option>
            <option value="console">Console</option>
          </select>
        </label>
      </div>
      <div className="store-consoles" role="group" aria-label="Console">
        <button className={`chip${consoleFilter === 'All' ? ' selected' : ''}`} onClick={() => setConsoleFilter('All')}>
          All consoles <span className="muted">{inCategory.length}</span>
        </button>
        {consoles.map(([c, n]) => (
          <button key={c} className={`chip${consoleFilter === c ? ' selected' : ''}`} style={{ '--hue': consoleHue(c) } as React.CSSProperties} onClick={() => setConsoleFilter(c)}>
            {c} <span className="muted">{n}</span>
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <p className="empty">{games.length ? 'Nothing matches. Clear the search or the filters to see every game.' : 'The catalog is empty.'}</p>
      ) : (
        <div className="store-grid">
          {shown.map((g) => {
            const f = face(g);
            const { name, port } = split(f.game.title);
            const state = storeBadge(g, all);
            return (
              <button
                key={g.game.slug}
                className={`store-card${g.game.slug === selected ? ' selected' : ''}`}
                style={{ '--hue': consoleHue(f.game.console) } as React.CSSProperties}
                onClick={() => onOpen(g.game.slug)}
              >
                <span className="store-art">
                  {f.hasCover ? (
                    <>
                      {/* Box art is any shape: the whole cover over a blurred fill of itself. */}
                      <img className="store-fill" src={artUrl(f, 'cover')} alt="" loading="lazy" aria-hidden />
                      <img className="store-cover" src={artUrl(f, 'cover')} alt="" loading="lazy" />
                    </>
                  ) : (
                    <span className="store-mono">{monogram(name)}</span>
                  )}
                  <span className="store-console">{f.game.console}</span>
                  {starred(g, all) && <span className="store-star" aria-label="Starred">★</span>}
                </span>
                <span className="store-text">
                  <span className={`store-kind kind-${g.section}`}>{kindLabel(f, g.section)}</span>
                  <span className="store-name">{name}</span>
                  {port && <span className="store-port">{port}</span>}
                  <span className="store-blurb">{blurb(f)}</span>
                  <span className="store-badges">
                    {state && <span className={`badge ${state.kind}`}>{state.text}</span>}
                    {DUMP_BADGE[dumpState(f)] && <span className={`badge ${DUMP_BADGE[dumpState(f)]!.kind}`}>{DUMP_BADGE[dumpState(f)]!.text}</span>}
                    {g.variants && <span className="badge">{g.variants.length} versions</span>}
                    {f.game.discontinued && state?.text !== 'Discontinued' && <span className="badge warn">Discontinued</span>}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
