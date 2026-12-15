import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CatalogInfo, GameView, LibraryResponse, Section, SyncStatus, UpdateStatus } from '../shared/api';
import { consoleNames, primaryConsole } from '../shared/consoles';
import { ApiError, api } from './api';
import { bridge } from './bridge';
import { ConfigEditor } from './ConfigEditor';
import { GameDetail } from './GameDetail';
import { GameList, type SortMode } from './GameList';
import { DUMP_FILTERS, consolesOf, inStore, matchesDump, matchesSearch, owned, portsOf, saveFavoritesOnly, savedFavoritesOnly, starred, type DumpFilter } from './libraryView';
import { LayoutSwitch, LibraryGrid, saveLayout, savedLayout, type LibLayout } from './LibraryGrid';
import { MoreMenu } from './MoreMenu';
import { consoleHue, formatAgo, launchedMessage, setupEndedMessage } from './ui';
import { useNavigation } from './nav';
import { FirstRun, SettingsDialog } from './Setup';
import { Store } from './Store';
import { SyncPanel, isProblem } from './SyncPanel';
import { Verify } from './Verify';
import { Radar, radarNewCount } from './Radar';
import { Wizard } from './Wizard';
import { useAppUpdate } from './AppUpdate';

/** Library pages hold what you installed; the Store holds the whole catalog. */
type Page = Section | 'store';
const PAGES: { id: Page; label: string; empty: string }[] = [
  { id: 'recomps', label: 'Recomps', empty: 'No recomps installed yet.' },
  { id: 'emulation', label: 'Emulation', empty: 'No emulators or emulated games installed yet.' },
  { id: 'pc', label: 'PC + mods', empty: 'No PC games with mods yet.' },
  { id: 'store', label: 'Store', empty: '' },
];

const HINT_KEY = 'hint:star-and-install';
const hintDismissed = () => {
  try {
    return localStorage.getItem(HINT_KEY) === '1';
  } catch {
    return false;
  }
};
const pageFromHash = (): Page => (PAGES.find((p) => `#${p.id}` === window.location.hash)?.id ?? 'recomps');

const byRecent = (a: GameView, b: GameView) =>
  (b.stats.lastPlayed ?? '').localeCompare(a.stats.lastPlayed ?? '') || a.game.title.localeCompare(b.game.title);

// Which port of a game its tile opens (games with `variants`): the one picked last, kept per browser.
const variantKey = (main: string) => `variant:${main}`;
function rememberVariant(main: string, slug: string) {
  try {
    localStorage.setItem(variantKey(main), slug);
  } catch {
    // (private window, storage blocked: the tile just opens the main entry)
  }
}
// With no saved pick, a tile opens the port you installed (when the recommended one isn't installed), so a game you
// installed never hides behind another port's name.
function chosenVariant(g: GameView): string {
  if (!g.variants) return g.game.slug;
  try {
    const saved = localStorage.getItem(variantKey(g.game.slug));
    if (saved && g.variants.some((v) => v.slug === saved)) return saved;
  } catch {
    // (see rememberVariant)
  }
  if (!g.variants[0]?.installed) return g.variants.find((v) => v.installed)?.slug ?? g.game.slug;
  return g.game.slug;
}

type Layer = { kind: 'config'; slug: string; index: number } | { kind: 'wizard' } | { kind: 'verify'; file?: File } | { kind: 'settings' } | { kind: 'radar' };

interface Toast {
  id: number;
  msg: string;
  kind: 'ok' | 'error';
}

export function App() {
  const appUpdate = useAppUpdate();
  const [lib, setLib] = useState<LibraryResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [updates, setUpdates] = useState<Record<string, UpdateStatus>>({});
  const [checking, setChecking] = useState(false);
  const [filter, setFilter] = useState('All');
  const [page, setPageState] = useState<Page>(pageFromHash);
  // Each page keeps its own console filter; the page lives in the URL (#recomps, #pc, #emulation, #store) so a reload keeps it.
  const setPage = useCallback((p: Page) => {
    setPageState(p);
    setFilter('All');
    history.replaceState(null, '', `#${p}`);
  }, []);
  useEffect(() => {
    const onHash = () => {
      setPageState(pageFromHash());
      setFilter('All');
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const [layers, setLayers] = useState<Layer[]>([]);
  // How many Recomp Radar finds wait for a Want / Pass (shown in the More menu).
  const [radarNew, setRadarNew] = useState(0);
  // Radar is a tool of the PC that runs the sweep: hidden everywhere else.
  const [radarOn, setRadarOn] = useState(false);
  useEffect(() => {
    const check = () =>
      api.radar().then(
        (v) => {
          setRadarOn(v.available);
          setRadarNew(radarNewCount(v.items));
        },
        () => {},
      );
    void check();
    const t = setInterval(check, 30 * 60_000);
    return () => clearInterval(t);
  }, []);
  const [query, setQuery] = useState('');
  // Library pages: only starred games when on (kept per browser).
  const [favoritesOnly, setFavoritesOnlyState] = useState(savedFavoritesOnly);
  const setFavoritesOnly = useCallback((on: boolean) => {
    setFavoritesOnlyState(on);
    saveFavoritesOnly(on);
  }, []);
  // The app's version, shown beside its name.
  const [appVersion, setAppVersion] = useState('');
  useEffect(() => {
    api.setup().then((s) => setAppVersion(s.version), () => undefined);
  }, []);
  // Where the catalog comes from (online copy, built in, or a local file), for the footer.
  const [catalog, setCatalog] = useState<CatalogInfo | null>(null);
  useEffect(() => {
    api.catalog().then(setCatalog, () => undefined);
  }, [lib]);
  // Library pages: by whether your ROM folders hold each game's dump.
  const [dumpFilter, setDumpFilter] = useState<DumpFilter>('any');
  // Each library page has its own layout (list / grid / folders), kept per browser.
  const [layouts, setLayouts] = useState<Partial<Record<Page, LibLayout>>>({});
  const layout: LibLayout = page === 'store' ? 'grid' : (layouts[page] ?? savedLayout(page));
  const setLayout = (l: LibLayout) => {
    saveLayout(page, l);
    setLayouts((s) => ({ ...s, [page]: l }));
  };
  // Grid and folder layouts open a game in a side panel; nothing is open until you pick one.
  const [gridOpen, setGridOpen] = useState<Partial<Record<Page, string>>>({});
  const [sort, setSort] = useState<SortMode>(() => (localStorage.getItem('sort') as SortMode) || 'recent');
  useEffect(() => {
    try {
      localStorage.setItem('sort', sort);
    } catch {
      // (storage blocked: the sort just isn't remembered)
    }
  }, [sort]);
  // The selected game per page (its main entry; a variant pick is remembered separately).
  const [selected, setSelected] = useState<Partial<Record<Page, string>>>({});
  const [variantTick, setVariantTick] = useState(0);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [dragging, setDragging] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [hintHidden, setHintHidden] = useState(hintDismissed);

  const toast = useCallback((msg: string, kind: 'ok' | 'error' = 'ok') => {
    const id = Math.random();
    setToasts((t) => [...t, { id, msg, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === 'error' ? 9000 : 5000);
  }, []);

  const refresh = useCallback(async () => {
    try {
      setLib(await api.library());
      setLoadError(null);
    } catch (e) {
      setLoadError((e as Error).message);
    }
  }, []);

  const checkUpdates = useCallback(
    async (force = false) => {
      setChecking(true);
      try {
        const list = await api.updates(force);
        setUpdates(Object.fromEntries(list.map((u) => [u.slug, u])));
        if (force) {
          // A checked-by-hand update also looks for a newer catalog (new games, fixed entries).
          const cat = await api.catalogRefresh().catch(() => null);
          if (cat) setCatalog(cat);
          if (cat?.outcome === 'updated') {
            toast(`Catalog updated: ${cat.games ?? 'its'} games`);
            await refresh();
          }
          const n = list.filter((u) => u.state === 'update-available').length;
          const limited = list.find((u) => u.state === 'error' && /rate-limiting/.test(u.error ?? ''));
          if (limited) toast(limited.error!, 'error');
          else toast(n ? `${n} update${n > 1 ? 's' : ''} available` : list.some((u) => u.installedVersion) ? 'Your installed games are up to date' : 'Nothing installed to check yet');
        }
      } catch (e) {
        toast(`Update check failed: ${(e as Error).message}`, 'error');
      } finally {
        setChecking(false);
      }
    },
    [toast],
  );

  // Install / update / archive sync. `watching` is set once we've seen a sync running, so its finish
  // (and only its finish) triggers the library refresh and problem toasts.
  const [sync, setSync] = useState<SyncStatus | null>(null);
  const [syncShown, setSyncShown] = useState(false);
  const watching = useRef(false);
  const syncPanelRef = useRef<HTMLElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const syncRunning = !!sync?.running;

  // startedAt of the newest run we know about; undefined until the first status arrives.
  const lastRun = useRef<string | null | undefined>(undefined);

  const onSyncStatus = useCallback(
    (s: SyncStatus) => {
      setSync(s);
      const run = s.startedAt ?? null;
      if (lastRun.current !== undefined && run && run !== lastRun.current) {
        // A run started by another window or client, possibly already finished between polls.
        watching.current = true;
        setSyncShown(true);
      }
      lastRun.current = run;
      if (s.running) {
        watching.current = true;
        return;
      }
      if (!watching.current) return;
      watching.current = false;
      void refresh();
      void checkUpdates();
      const bad = s.results.filter(isProblem);
      if (bad.length) toast(bad.map((r) => `${r.slug} (${r.outcome}): ${r.message}`).join('\n'), 'error');
    },
    [refresh, checkUpdates, toast],
  );

  const startSync = useCallback(
    async (slug: string) => {
      try {
        onSyncStatus(await api.sync([slug], true));
        setSyncShown(true);
      } catch (e) {
        toast(`Couldn’t start sync: ${(e as Error).message}`, 'error');
      }
    },
    [onSyncStatus, toast],
  );

  const hideSync = useCallback(() => {
    // Don't strand keyboard / gamepad focus on a control that's about to disappear.
    if (syncPanelRef.current?.contains(document.activeElement)) actionsRef.current?.querySelector<HTMLButtonElement>('button[aria-haspopup="menu"]')?.focus();
    setSyncShown(false);
  }, []);

  useEffect(() => {
    void refresh();
    void checkUpdates();
    // Another window or client may already have started a game install or update.
    api.syncStatus().then(
      (s) => {
        onSyncStatus(s);
        if (s.running) setSyncShown(true);
      },
      () => {},
    );
  }, [refresh, checkUpdates, onSyncStatus]);

  useEffect(() => bridge?.onCheckGameUpdates(() => void checkUpdates(true)), [checkUpdates]);

  // An update result is about the build that was installed when it was checked. When the installed build changes in
  // any way (an install that had nothing to do, another window, the game's own updater), ask again, so a page never
  // offers the update that was just installed.
  const staleUpdates = useMemo(
    () =>
      (lib?.games ?? [])
        .filter((g) => updates[g.game.slug] && (updates[g.game.slug]!.installedVersion ?? '') !== (g.game.installedVersion ?? ''))
        .map((g) => `${g.game.slug}@${g.game.installedVersion ?? ''}`)
        .join(' '),
    [lib, updates],
  );
  // Once per change: if the two still disagree after a check, asking again wouldn't help.
  const askedFor = useRef('');
  useEffect(() => {
    if (!staleUpdates || checking || askedFor.current === staleUpdates) return;
    askedFor.current = staleUpdates;
    void checkUpdates();
  }, [staleUpdates, checking, checkUpdates]);

  useEffect(() => {
    // Poll faster while an install or update is running.
    const t = setInterval(() => api.syncStatus().then(onSyncStatus, () => {}), syncRunning ? 1500 : 10_000);
    return () => clearInterval(t);
  }, [syncRunning, onSyncStatus]);

  // Clean finishes fade away on their own; anything blocked or failed stays until closed.
  const syncHasProblems = !!sync?.results.some(isProblem);
  useEffect(() => {
    if (!syncShown || syncRunning || syncHasProblems) return;
    const t = setTimeout(hideSync, 20000);
    return () => clearTimeout(t);
  }, [syncShown, syncRunning, syncHasProblems, sync?.finishedAt, hideSync]);

  // A one-time setup that ends (finished, failed, or its window closed) says so, wherever you are in the app.
  const setupsSeen = useRef<Map<string, string> | null>(null);
  useEffect(() => {
    if (!lib) return;
    const first = !setupsSeen.current;
    const seen = (setupsSeen.current ??= new Map());
    for (const g of lib.games) {
      const s = g.lastSetup;
      if (!s || seen.get(g.game.slug) === s.endedAt) continue;
      seen.set(g.game.slug, s.endedAt);
      if (first) continue;
      const { msg, kind } = setupEndedMessage(g.game.title, s);
      toast(msg, kind);
    }
  }, [lib, toast]);

  // Poll so hand edits to your data files and game exits show up; tick the clock while something runs.
  const anyRunning = !!lib?.games.some((g) => g.running);
  useEffect(() => {
    const poll = setInterval(refresh, anyRunning ? 2000 : 5000);
    const tick = anyRunning ? setInterval(() => setNow(Date.now()), 1000) : undefined;
    return () => {
      clearInterval(poll);
      if (tick) clearInterval(tick);
    };
  }, [refresh, anyRunning]);

  // Another port of a game (variantOf) has no tile of its own: the main entry's page switches between them.
  // Library pages hold the tiles you installed (a port of them); the Store holds every game in the catalog.
  const tiles = useMemo(() => lib?.games.filter((g) => !g.variantOf) ?? [], [lib]);
  const storeTiles = useMemo(() => tiles.filter((g) => inStore(g, lib?.games ?? [])), [tiles, lib]);
  const onPage = useMemo(() => (page === 'store' ? [] : tiles.filter((g) => g.section === page && owned(g, lib?.games ?? []))), [tiles, page, lib]);
  const shows = useCallback((g: GameView, all: GameView[]) => !favoritesOnly || starred(g, all), [favoritesOnly]);
  const inViewOnPage = useMemo(() => onPage.filter((g) => shows(g, lib?.games ?? [])), [onPage, shows, lib]);
  const counts = useMemo(
    () =>
      Object.fromEntries(
        PAGES.map((p) => [p.id, p.id === 'store' ? storeTiles.length : tiles.filter((g) => g.section === p.id && owned(g, lib?.games ?? [])).length]),
      ),
    [tiles, storeTiles, lib],
  );
  // Nothing installed yet (a fresh install): open on the Store.
  const hasMine = !!lib?.games.some((g) => g.installed);
  const viewChecked = useRef(false);
  useEffect(() => {
    if (!lib || lib.error || lib.needsSetup || viewChecked.current) return;
    viewChecked.current = true;
    if (!lib.games.some((g) => g.installed)) setPage('store');
  }, [lib, setPage]);
  const consoles = useMemo(
    () => ['All', ...[...new Set(inViewOnPage.flatMap((g) => consolesOf(portsOf(g, lib?.games ?? []))))].sort()],
    [inViewOnPage, lib],
  );
  // A console filter from another view that has no games in this one falls back to all consoles.
  useEffect(() => {
    if (!consoles.includes(filter)) setFilter('All');
  }, [consoles, filter]);
  const push = (l: Layer) => setLayers((s) => [...s, l]);
  const pop = useCallback(() => setLayers((s) => s.slice(0, -1)), []);

  const cycle = useCallback(
    (d: number) => {
      if (layers.length) return;
      setFilter((f) => consoles[(consoles.indexOf(f) + d + consoles.length) % consoles.length]!);
    },
    [consoles, layers.length],
  );
  const cyclePage = useCallback(
    (d: number) => {
      if (layers.length) return;
      const i = PAGES.findIndex((p) => p.id === page);
      setPage(PAGES[(i + d + PAGES.length) % PAGES.length]!.id);
    },
    [page, setPage, layers.length],
  );
  const focusSelectedRow = useCallback(() => {
    (document.querySelector<HTMLElement>('.game-row.selected') ?? document.querySelector<HTMLElement>('.game-row'))?.focus();
  }, []);
  const navHandlers = useMemo(
    () => ({
      // B / Esc closes the top dialog; with none open it steps back from the game page to the list.
      back: () => (layers.length ? pop() : focusSelectedRow()),
      prevTab: () => cycle(-1),
      nextTab: () => cycle(1),
      prevPage: () => cyclePage(-1),
      nextPage: () => cyclePage(1),
      menu: () => layers.length === 0 && push({ kind: 'wizard' }),
    }),
    [pop, cycle, cyclePage, layers.length, focusSelectedRow],
  );
  useNavigation(navHandlers);

  // Game packs: a .zip with one game in it, picked with "Add game pack" or dropped onto the window.
  const [addingPack, setAddingPack] = useState<string | null>(null);
  const addPack = async (file?: string): Promise<'added' | 'not-a-pack' | 'failed' | 'cancelled'> => {
    const p = file ?? (await bridge?.pickFile({ title: 'Choose a game pack (.zip)', zip: true }));
    if (!p) return 'cancelled';
    setAddingPack(p.split('\\').pop() ?? p);
    try {
      const r = await api.installPack(p);
      toast(`Added ${r.title}${r.version ? ` (${r.version})` : ''}`);
      await refresh();
      return 'added';
    } catch (e) {
      if (file && e instanceof ApiError && e.status === 415) return 'not-a-pack';
      toast((e as Error).message, 'error');
      return 'failed';
    } finally {
      setAddingPack(null);
    }
  };
  const addPackRef = useRef(addPack);
  addPackRef.current = addPack;

  // Drag a zip anywhere: a game pack is added, anything else is verified.
  useEffect(() => {
    let depth = 0;
    const hasFiles = (e: DragEvent) => e.dataTransfer?.types.includes('Files');
    const enter = (e: DragEvent) => hasFiles(e) && (depth++, setDragging(true));
    const leave = (e: DragEvent) => hasFiles(e) && --depth <= 0 && ((depth = 0), setDragging(false));
    const over = (e: DragEvent) => hasFiles(e) && e.preventDefault();
    const drop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth = 0;
      setDragging(false);
      const file = e.dataTransfer?.files[0];
      if (!file) return;
      const verify = () => setLayers((s) => [...s.filter((l) => l.kind !== 'verify'), { kind: 'verify', file }]);
      const full = bridge && /\.zip$/i.test(file.name) ? bridge.pathForFile(file) : '';
      if (!full) return verify();
      void addPackRef.current(full).then((r) => r === 'not-a-pack' && verify());
    };
    window.addEventListener('dragenter', enter);
    window.addEventListener('dragleave', leave);
    window.addEventListener('dragover', over);
    window.addEventListener('drop', drop);
    return () => {
      window.removeEventListener('dragenter', enter);
      window.removeEventListener('dragleave', leave);
      window.removeEventListener('dragover', over);
      window.removeEventListener('drop', drop);
    };
  }, []);

  const backupAll = async () => {
    try {
      const r = await api.backupAll();
      const done = r.results.filter((x) => x.zip).length;
      const failed = r.results.filter((x) => x.error);
      toast(`Backed up ${done} game${done === 1 ? '' : 's'} to ${r.backupsDir}`);
      if (failed.length) toast(failed.map((f) => `${f.slug}: ${f.error}`).join('\n'), 'error');
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  };

  // The list: filtered by console and search, grouped by console (emulators first on Emulation), each group sorted
  // by last played or by title. Groups with more games come first.
  // A tile shows the port it opens (its "face"): your pick, else the one you installed, else the recommended one.
  const face = useCallback((g: GameView) => (g.variants && lib?.games.find((x) => x.game.slug === chosenVariant(g))) || g,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lib, variantTick]);
  const shown = inViewOnPage.filter((g) => {
    const f = face(g);
    const matchesConsole = layout === 'folders' || filter === 'All' || consoleNames(f.game.console).includes(filter);
    return matchesConsole && matchesDump(f, dumpFilter) && matchesSearch(query, `${g.game.title} ${f.game.title} ${f.game.console} ${f.game.repo ?? ''}`);
  });
  const order = sort === 'recent' ? byRecent : (a: GameView, b: GameView) => face(a).game.title.localeCompare(face(b).game.title);
  const groups = useMemo(() => {
    const by = new Map<string, GameView[]>();
    for (const g of shown) {
      const f = face(g);
      const categories = f.game.kind === 'emulator' ? ['Emulators']
        : layout === 'folders' ? consoleNames(f.game.console)
        : [filter === 'All' ? primaryConsole(f.game.console) : filter];
      for (const name of categories) by.set(name, [...(by.get(name) ?? []), g]);
    }
    return [...by.entries()]
      .map(([title, games]) => ({ title, games: games.toSorted(order) }))
      .sort((a, b) => Number(b.title === 'Emulators') - Number(a.title === 'Emulators') || b.games.length - a.games.length || a.title.localeCompare(b.title));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown.map((g) => g.game.slug).join(), sort, filter, layout, face, lib]);
  const flat = groups.flatMap((g) => g.games);
  // In the Store nothing is picked until you open a card (it then shows in a panel beside the grid).
  const mainSlug =
    page === 'store'
      ? storeTiles.some((g) => g.game.slug === selected.store) || lib?.games.some((g) => g.game.slug === selected.store)
        ? selected.store
        : undefined
      : layout !== 'list'
        ? flat.some((g) => g.game.slug === gridOpen[page])
          ? gridOpen[page]
          : undefined
        : flat.some((g) => g.game.slug === selected[page])
          ? selected[page]
          : flat[0]?.game.slug;
  const mainView = page === 'store' ? tiles.find((g) => g.game.slug === mainSlug) : flat.find((g) => g.game.slug === mainSlug);
  const detailSlug = mainView ? chosenVariant(mainView) : undefined;
  const detailView = lib?.games.find((g) => g.game.slug === detailSlug);

  // A tile's Play button: start the game (or its one-time setup) without opening its page.
  const playTile = async (v: GameView) => {
    try {
      const r = await api.launch(v.game.slug);
      toast(launchedMessage(v.game.title, r));
      for (const n of r.notes ?? []) toast(n);
    } catch (e) {
      toast((e as Error).message, 'error');
    }
    await refresh();
  };

  // A game's page, in the library's detail pane or the Store's side panel.
  const renderDetail = (dv: GameView) => (
    <GameDetail
      view={dv}
      update={updates[dv.game.slug]}
      now={now}
      archiveRepo={lib?.archiveRepo}
      syncRunning={syncRunning}
      syncingThis={syncRunning && sync?.currentSlug === dv.game.slug}
      queuedThis={syncRunning && !!sync?.queue?.includes(dv.game.slug)}
      onSync={() => startSync(dv.game.slug)}
      onSwitch={(slug) => {
        rememberVariant(dv.variantOf ?? dv.game.slug, slug);
        setVariantTick((n) => n + 1);
      }}
      onEditConfig={(index) => push({ kind: 'config', slug: dv.game.slug, index })}
      onChanged={refresh}
      toast={toast}
      // A tile stands for all ports of its game, so the star goes on the main entry.
      favorite={!!mainView?.favorite}
      onFavorite={async (on) => {
        if (!mainView) return;
        try {
          await api.favorite(mainView.game.slug, on);
          await refresh();
        } catch (e) {
          toast((e as Error).message, 'error');
        }
      }}
    />
  );

  const renderLayer = (l: Layer) => {
    if (l.kind === 'config') return <ConfigEditor slug={l.slug} index={l.index} onClose={pop} toast={toast} />;
    if (l.kind === 'wizard')
      return (
        <Wizard
          root={lib?.root ?? ''}
          existingSlugs={lib?.games.map((g) => g.game.slug) ?? []}
          onClose={pop}
          onAdded={() => {
            pop();
            toast('Added to your library');
            void refresh();
          }}
        />
      );
    if (l.kind === 'settings')
      return (
        <SettingsDialog
          appUpdates={!!appUpdate.status}
          onClose={pop}
          onSaved={(notes) => {
            pop();
            toast('Settings saved');
            for (const n of notes) toast(n);
            void refresh();
          }}
        />
      );
    if (l.kind === 'radar') return <Radar onClose={pop} toast={toast} onCount={setRadarNew} />;
    return <Verify initialFile={l.file} onClose={pop} />;
  };

  const toastList = (
    <div className="toasts" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast-${t.kind}`}>
          {t.msg}
        </div>
      ))}
    </div>
  );

  // First run: choose where games go (and, optionally, ROM folders and a token) before anything else.
  if (lib?.needsSetup) {
    return (
      <div className="app">
        {appUpdate.banner}
        <FirstRun
          onDone={(notes) => {
            for (const n of notes) toast(n);
            // Nothing is installed yet: start in the Store.
            viewChecked.current = true;
            setPage('store');
            void refresh();
          }}
        />
        {toastList}
      </div>
    );
  }

  const dismissHint = () => {
    setHintHidden(true);
    try {
      localStorage.setItem(HINT_KEY, '1');
    } catch {
      // (storage blocked: it shows again next time)
    }
  };

  return (
    <div className="app">
      <div className="page" inert={layers.length > 0}>
      <header className="topbar">
        <h1>
          Recompendium{appVersion && <span className="app-version">v{appVersion}</span>}
        </h1>
        <nav className="pages" aria-label="Pages">
          <kbd className="hint">LT</kbd>
          {PAGES.map((p) => (
            <button key={p.id} className={`page-tab${p.id === page ? ' selected' : ''}`} aria-current={p.id === page ? 'page' : undefined} onClick={() => setPage(p.id)}>
              {p.label} <span className="count">{counts[p.id]}</span>
            </button>
          ))}
          <kbd className="hint">RT</kbd>
        </nav>
        <div className="actions" ref={actionsRef}>
          {syncRunning && <button onClick={() => setSyncShown(true)}>Sync progress</button>}
          <MoreMenu
            items={[
              ...(appUpdate.status ? [{
                label: 'Check for updates',
                disabled: ['checking', 'downloading', 'installing', 'ready'].includes(appUpdate.status.phase),
                title: 'Check for a new version of Recompendium',
                onClick: appUpdate.check,
              }] : []),
              { label: checking ? 'Checking games…' : 'Check for game updates', disabled: checking, title: 'Ask for the newest release of every game you installed', onClick: () => void checkUpdates(true) },
              { label: 'Back up all saves', onClick: () => void backupAll() },
              ...(bridge
                ? [{ label: addingPack ? `Adding ${addingPack}…` : 'Add game pack', disabled: !!addingPack, title: 'Add a game from a Recompendium game pack (.zip). You can also drop the zip onto this window.', onClick: () => void addPack() }]
                : []),
              { label: 'Verify download', onClick: () => push({ kind: 'verify' }) },
              ...(radarOn
                ? [{ label: radarNew ? `Recomp Radar (${radarNew} new)` : 'Recomp Radar', title: 'New recomp projects the daily GitHub sweep found: Want or Pass', onClick: () => push({ kind: 'radar' }) }]
                : []),
            ]}
          />
          <button className="icon-btn" onClick={() => push({ kind: 'settings' })} title="Settings" aria-label="Settings">
            ⚙
          </button>
          <button className="primary" onClick={() => push({ kind: 'wizard' })}>
            + Add game
          </button>
        </div>
      </header>

      {appUpdate.banner}
      {loadError && <div className="banner error">Can’t reach Recompendium’s server: {loadError}</div>}
      {lib?.github.limited && (
        <div className="banner warn">
          GitHub is rate-limiting update checks
          {lib.github.resetAt && ` until ${new Date(lib.github.resetAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}.{' '}
          {lib.github.hasToken ? 'They resume on their own.' : 'Add a free GitHub token in Settings for faster checks.'}{' '}
          {!lib.github.hasToken && (
            <button className="ghost" onClick={() => push({ kind: 'settings' })}>
              Open Settings
            </button>
          )}
        </div>
      )}
      {lib?.error && (
        <div className="banner error">
          <strong>{lib.error.message}</strong>
          <ul>
            {lib.error.issues.map((i) => (
              <li key={i} className="mono">
                {i}
              </li>
            ))}
          </ul>
          <p>This page reloads it automatically once it's fixed.</p>
        </div>
      )}
      {lib && !lib.error && !hasMine && !hintHidden && (
        <div className="banner hint">
          <span>
            <strong>Nothing installed yet.</strong> Browse the <strong>Store</strong>, open a game and press <strong>Install</strong>. Recompendium
            installs the port; the game files come from your own copy.
          </span>
          <button className="ghost" onClick={dismissHint}>
            Got it
          </button>
        </div>
      )}

      {lib && !lib.error && page === 'store' ? (
        <div className={`store-page${detailView ? ' with-detail' : ''}`}>
          <Store games={storeTiles} all={lib.games} face={face} selected={mainSlug} onOpen={(slug) => setSelected((s) => ({ ...s, store: slug }))} />
          {detailView && (
            <aside className="store-drawer" key={detailSlug} aria-label={detailView.game.title}>
              <button className="ghost store-close" onClick={() => setSelected((s) => ({ ...s, store: undefined }))} aria-label="Close">
                ✕
              </button>
              {renderDetail(detailView)}
            </aside>
          )}
        </div>
      ) : lib && !lib.error && onPage.length === 0 ? (
        <main className="empty-page">
          <p className="empty">{PAGES.find((p) => p.id === page)!.empty}</p>
          <button className="primary" onClick={() => setPage('store')}>
            Browse the Store
          </button>
        </main>
      ) : layout !== 'list' ? (
        <div className={`store-page${detailView ? ' with-detail' : ''}`}>
          <LibraryGrid
            layout={layout}
            page={page}
            groups={groups}
            face={face}
            isStarred={(g) => starred(g, lib?.games ?? [])}
            updates={updates}
            now={now}
            selected={mainSlug}
            emptyText={query || filter !== 'All' || favoritesOnly || dumpFilter !== 'any' ? 'No games match.' : 'No favorites here yet. Star a game on its page to add it.'}
            onOpen={(slug) => setGridOpen((s) => ({ ...s, [page]: slug }))}
            onPlay={(v) => void playTile(v)}
            toolbar={
              <>
                <div className="store-tools">
                  <input type="search" placeholder={`Search ${inViewOnPage.length} games`} value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search games" />
                  <button className={`chip${favoritesOnly ? ' selected' : ''}`} aria-pressed={favoritesOnly} onClick={() => setFavoritesOnly(!favoritesOnly)} title="Only games you starred">
                    ★ Starred
                  </button>
                  <select value={dumpFilter} onChange={(e) => setDumpFilter(e.target.value as DumpFilter)} aria-label="Dump" title="Whether your ROM folders hold the dump each game needs">
                    {DUMP_FILTERS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                  <div className="seg" role="group" aria-label="Sort">
                    <button className={sort === 'recent' ? 'selected' : ''} aria-pressed={sort === 'recent'} onClick={() => setSort('recent')}>
                      Recent
                    </button>
                    <button className={sort === 'az' ? 'selected' : ''} aria-pressed={sort === 'az'} onClick={() => setSort('az')}>
                      A–Z
                    </button>
                  </div>
                  <LayoutSwitch value={layout} onChange={setLayout} />
                </div>
                {layout === 'grid' && consoles.length > 2 && (
                  <div className="store-consoles" role="group" aria-label="Console">
                    {consoles.map((c) => (
                      <button
                        key={c}
                        className={`chip${filter === c ? ' selected' : ''}`}
                        style={c === 'All' ? undefined : ({ '--hue': consoleHue(c) } as React.CSSProperties)}
                        onClick={() => setFilter(c)}
                      >
                        {c === 'All' ? 'All consoles' : c}
                      </button>
                    ))}
                  </div>
                )}
              </>
            }
          />
          {detailView && (
            <aside className="store-drawer" key={detailSlug} aria-label={detailView.game.title}>
              <button className="ghost store-close" onClick={() => setGridOpen((s) => ({ ...s, [page]: undefined }))} aria-label="Close">
                ✕
              </button>
              {renderDetail(detailView)}
            </aside>
          )}
        </div>
      ) : (
        <div className="lib">
          <GameList
            layoutSwitch={<LayoutSwitch value={layout} onChange={setLayout} />}
            games={inViewOnPage}
            groups={groups}
            face={face}
            selected={mainSlug}
            updates={updates}
            now={now}
            query={query}
            onQuery={setQuery}
            sort={sort}
            onSort={setSort}
            consoles={consoles}
            filter={filter}
            onFilter={setFilter}
            favoritesOnly={favoritesOnly}
            onFavoritesOnly={setFavoritesOnly}
            dump={dumpFilter}
            onDump={setDumpFilter}
            emptyText="No favorites here yet. Star a game on its page to add it."
            onSelect={(slug) => setSelected((s) => ({ ...s, [page]: slug }))}
            onEnter={() => document.querySelector<HTMLElement>('.gd [data-autofocus]:not(:disabled)')?.focus()}
          />
          <main className="lib-detail" key={detailSlug}>
            {detailView ? renderDetail(detailView) : lib && <p className="empty">No games match.</p>}
          </main>
        </div>
      )}

      <footer className="footer muted small">
        Games folder: <span className="mono">{lib?.root}</span>
        {catalog && (
          <>
            {' '}
            · <span title={catalog.lastError ?? (catalog.checkedAt ? `Checked ${formatAgo(catalog.checkedAt)}` : undefined)}>
              Catalog: {catalog.games ?? '?'} games, {catalog.source === 'online' ? `online${catalog.updatedAt ? `, updated ${formatAgo(catalog.updatedAt)}` : ''}` : catalog.source === 'bundled' ? 'built in' : 'local file'}
            </span>
          </>
        )}{' '}
        · Arrows / D-pad move through the list · A / Enter opens the game · B / Esc goes back · [ ] or LT / RT
        switch page · LB / RB console · Drop a zip anywhere to verify it
      </footer>
      </div>

      {layers.map((l, i) => (
        // Only the top dialog is interactive; lower ones stay visible but inert.
        <div key={`${l.kind}-${i}`} className="layer" inert={i < layers.length - 1}>
          {renderLayer(l)}
        </div>
      ))}

      {syncShown && sync && (
        <SyncPanel
          ref={syncPanelRef}
          status={sync}
          total={sync.running ? sync.results.length + (sync.queue?.length ?? 0) + (sync.currentSlug ? 1 : 0) : sync.results.length}
          titles={Object.fromEntries(lib?.games.map((g) => [g.game.slug, g.game.title]) ?? [])}
          compact={layers.length > 0}
          onClose={hideSync}
          onPause={() => api.syncPause().then(onSyncStatus, (e: Error) => toast(e.message, 'error'))}
          onResume={() => api.syncResume().then(onSyncStatus, (e: Error) => toast(e.message, 'error'))}
          onStop={() => api.syncStop().then(onSyncStatus, (e: Error) => toast(e.message, 'error'))}
          onSkip={(slug) => api.syncSkip(slug).then(onSyncStatus, (e: Error) => toast(e.message, 'error'))}
        />
      )}

      {dragging && <div className="dropzone">Drop to verify SHA-256</div>}

      {toastList}
    </div>
  );
}
