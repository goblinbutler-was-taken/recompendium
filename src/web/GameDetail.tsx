import { useEffect, useState } from 'react';
import type { GameView, UninstallPlan, UpdateStatus, Variant, VariantStats } from '../shared/api';
import { api } from './api';
import { bridge } from './bridge';
import { artUrl, consoleHue, formatAgo, formatBytes, formatClock, formatDuration, launchedMessage, playLabel, setupEndedMessage } from './ui';

interface Props {
  view: GameView;
  update?: UpdateStatus;
  now: number;
  onEditConfig: (index: number) => void;
  onChanged: () => void;
  toast: (msg: string, kind?: 'ok' | 'error') => void;
  archiveRepo?: string;
  /** Any sync is running (only one runs at a time). */
  syncRunning: boolean;
  /** The running sync is on this game right now. */
  syncingThis: boolean;
  /** This game waits in the running sync's queue. */
  queuedThis: boolean;
  onSync: () => void;
  /** Show another port of the same game (`view.variants`) in place of this one. */
  onSwitch: (slug: string) => void;
  /** The tile is starred (the star belongs to the game's main entry, shared by its ports). */
  favorite: boolean;
  onFavorite: (on: boolean) => Promise<void>;
}

function romDetail(r: GameView['roms'][number]): string {
  if (r.imported) return 'Already imported by the game; nothing more needed.';
  if (!r.match && r.wrong) return `${r.wrong.rel} is this game (header ${r.wrong.headerId ?? '?'}) but the wrong version or revision, so the game would refuse it. Replace it with the dump named here.`;
  if (!r.match) return 'Not found in the ROM folder.';
  const how = { sha1: '✓ exact dump (SHA-1 verified)', id: `header ID ${r.match.headerId ?? ''}`, name: 'matched by file name only: check it\'s the right version' }[r.match.how];
  const p = r.provide;
  const next = !p
    ? 'Pick this file when the game asks for it.'
    : p.setup && !r.setupDone
      ? 'First Play runs the importer.'
      : 'Handed to the game automatically when you press Play.';
  return `${r.match.rel} · ${how}. ${next}`;
}

// "Majora's Mask (Zelda 64: Recompiled)" -> the game, then the port
function splitTitle(title: string): { name: string; port?: string } {
  const m = /^(.*?)\s*\(([^()]+)\)\s*$/.exec(title);
  return m ? { name: m[1]!, port: m[2] } : { name: title };
}

const compact = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10_000 ? 0 : 1)}k` : String(n));

/**
 * A game with several ports: one card each, to switch between them and see at a glance which is which (the catalog's
 * pick, its one-line pitch, GitHub stars, how fresh the newest release is, and whether it's installed).
 */
function Versions({ variants, selected, disabled, onSwitch }: { variants: Variant[]; selected: string; disabled: boolean; onSwitch: (slug: string) => void }) {
  const main = variants[0]!.slug;
  const [stats, setStats] = useState<Record<string, VariantStats>>({});
  useEffect(() => {
    let live = true;
    api.variantStats(main).then(
      (list) => live && setStats(Object.fromEntries(list.map((s) => [s.slug, s]))),
      () => undefined, // (offline or rate-limited: the cards just leave the numbers out)
    );
    return () => {
      live = false;
    };
  }, [main]);
  const starsMax = Math.max(0, ...Object.values(stats).map((s) => s.stars ?? 0));
  return (
    <section className="versions" aria-label="Versions of this game">
      <div className="versions-head">
        <h3>Versions</h3>
        <span className="muted small">{variants.length} ports of this game. The recommended one is the catalog's pick.</span>
      </div>
      <div className="versions-grid">
        {variants.map((v) => {
          const s = stats[v.slug];
          const on = v.slug === selected;
          return (
            <button key={v.slug} className={`version${on ? ' selected' : ''}`} aria-pressed={on} disabled={disabled && !on} onClick={() => !on && onSwitch(v.slug)}>
              <span className="version-top">
                <span className="version-name">{v.label}</span>
                {v.recommended && <span className="version-badge">Recommended</span>}
                {v.installed && <span className="version-installed">Installed</span>}
              </span>
              {v.pitch && <span className="version-pitch">{v.pitch}</span>}
              <span className="version-facts">
                {s?.stars !== undefined && (
                  <span title="GitHub stars" className={s.stars === starsMax && starsMax > 0 ? 'most' : undefined}>
                    ★ {compact(s.stars)}
                  </span>
                )}
                {s?.release && (
                  <span title={`Newest release: ${s.release.tag}`}>
                    {s.release.prerelease ? 'Preview' : 'Release'} {formatAgo(s.release.date).replace(/^Played /, '')}
                  </span>
                )}
                {v.repo && <span className="muted">{v.repo}</span>}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

/** The selected game's page, shown beside the library list. */
export function GameDetail({ view, update, now, onEditConfig, onChanged, toast, onSwitch, favorite, onFavorite, ...sync }: Props) {
  const { game, paths, running, stats } = view;
  const [busy, setBusy] = useState(false);
  const [backups, setBackups] = useState<{ name: string; path: string; size: number }[]>([]);

  const refreshBackups = () => {
    if (game.savesDir) api.saveBackups(game.slug).then(setBackups, () => setBackups([]));
  };
  useEffect(refreshBackups, [game.slug, game.savesDir]);

  const act = async (fn: () => Promise<unknown>, ok?: string) => {
    setBusy(true);
    try {
      await fn();
      if (ok) toast(ok);
      onChanged();
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const folder = (kind: 'saves' | 'mods' | 'logs' | 'game', label: string, p?: { exists: boolean; path: string }) => (
    <button
      disabled={!p && kind !== 'game'}
      title={p ? p.path + (p.exists ? '' : ' (does not exist yet)') : `No ${kind} folder is known for this game`}
      aria-label={label}
      onClick={() => act(() => api.open(game.slug, kind))}
      className={p && !p.exists ? 'warn' : undefined}
    >
      {label}
    </button>
  );

  const { name, port } = splitTitle(game.title);
  const playable = paths.exe.exists || view.needsSetup;
  const needsInstall = view.canSync && !view.installed && !view.sharedWith && !game.store;
  return (
    <section className="gd" aria-label={game.title} style={{ '--hue': consoleHue(game.console) } as React.CSSProperties}>
      <header className="gd-hero">
        <div className="gd-hero-bg" aria-hidden>
          {view.hasSnap ? <img src={artUrl(view, 'snap')} alt="" /> : view.hasCover ? <img className="blur" src={artUrl(view, 'cover')} alt="" /> : null}
        </div>
        <div className="gd-hero-content">
          <div className="gd-cover" aria-hidden>
            {view.hasCover ? <img src={artUrl(view, 'cover')} alt="" /> : <span>{name.slice(0, 2).toUpperCase()}</span>}
          </div>
          <div className="gd-title">
            <div className="gd-tags">
              <span className="gd-tag">{game.console}</span>
              {game.kind === 'emulator' && <span className="gd-tag">Emulator</span>}
              {game.discontinued && <span className="gd-tag warn" title={game.discontinued}>Discontinued</span>}
              {game.externalBuild ? <span className="gd-tag">Self-updated build</span> : game.installedVersion && <span className="gd-tag mono">{game.installedVersion}</span>}
            </div>
            <h2>{name}</h2>
            {port && <p className="gd-port">{port}</p>}
            {game.repo && (
              <p className="gd-repo">
                <a className="inline-link" href={repoUrl(game, game.repo, '')} target="_blank" rel="noreferrer" title="The project this port comes from">
                  {game.repo} ↗
                </a>
              </p>
            )}
            <div className="gd-play">
              {running ? (
                <button
                  className="primary big danger"
                  data-autofocus
                  disabled={busy}
                  title={running.setup ? (running.windowed ? 'Its progress is in the console window it opened.' : 'Its own window shows how far it is.') : undefined}
                  onClick={() => act(() => api.kill(game.slug), running.setup ? `Stopped ${game.title}'s setup` : `Stopped ${game.title}`)}
                >
                  ■ {running.setup ? 'Stop setup' : 'Stop'} · {formatClock(running.startedAt, now)}
                </button>
              ) : needsInstall ? (
                // Not downloaded yet: the big button installs it (only the project's files; your ROMs stay where they are).
                <button
                  className="primary big"
                  data-autofocus
                  disabled={sync.syncingThis || sync.queuedThis}
                  title="Download this project's newest release, verify it and install it. Your ROMs aren't touched; Play hands them over later. While another install runs, this one waits its turn."
                  onClick={sync.onSync}
                >
                  ⬇ {sync.syncingThis ? 'Installing…' : sync.queuedThis ? 'Queued' : 'Install'}
                </button>
              ) : (
                <button
                  className="primary big"
                  data-autofocus
                  disabled={busy || !playable}
                  title={playable ? undefined : view.needsBuild ? 'Build the game once first: see Notes' : 'Not installed yet: press Install below'}
                  onClick={() =>
                    act(async () => {
                      const r = await api.launch(game.slug);
                      toast(launchedMessage(game.title, r));
                      for (const n of r.notes ?? []) toast(n);
                    })
                  }
                >
                  ▶ {playLabel(view)}
                </button>
              )}
              <button
                className={`big gd-star${favorite ? ' on' : ''}`}
                aria-pressed={favorite}
                title={favorite ? 'Remove from Favorites' : 'Add to Favorites (always shown in My games)'}
                onClick={() => void onFavorite(!favorite)}
              >
                <span aria-hidden>{favorite ? '★' : '☆'}</span> {favorite ? 'Favorite' : 'Add to favorites'}
              </button>
              <dl className="gd-stats">
                <div>
                  <dt>Last played</dt>
                  <dd>{formatAgo(stats.lastPlayed).replace(/^Played /, '')}</dd>
                </div>
                <div>
                  <dt>Play time</dt>
                  <dd>{formatDuration(stats.totalSeconds)}</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </header>
      <div className="detail gd-body">
        {!running && view.lastSetup && view.lastSetup.code !== 0 && (
          <ul className="problems">
            <li>
              {setupEndedMessage(game.title, view.lastSetup).msg} (ended {formatAgo(view.lastSetup.endedAt).replace(/^Played /, '')})
            </li>
          </ul>
        )}
        {(view.linked || (view.locate && bridge && !needsInstall)) && !running && (
          <section className="gd-card wide" aria-label="Game folder">
            {view.linked ? (
              <div className="row">
                <button disabled={busy} title="Forget that folder. Its files stay exactly as they are." onClick={() => act(() => api.unlink(game.slug), `Unlinked ${view.linked!.target}. Its files weren't touched.`)}>
                  Unlink
                </button>
                <span className="muted small">
                  {view.locate ? 'Was linked to' : 'Uses the game in'} <code>{view.linked.target}</code>
                  {view.locate && `, but ${view.locate} isn't there any more. Unlink it, then find the game again.`}
                </span>
              </div>
            ) : (
              <div className="row">
                <button
                  disabled={busy}
                  onClick={() =>
                    act(async () => {
                      const picked = await bridge!.pickFolder({ title: `The folder with ${view.locate}` });
                      if (!picked) return;
                      const r = await api.locate(game.slug, picked);
                      toast(`Found ${game.title} in ${r.target}.`);
                    })
                  }
                >
                  Find my game…
                </button>
                <span className="muted small">
                  Already set it up in another folder? Pick the folder that has <code>{view.locate}</code>. Nothing is moved or copied.
                </span>
              </div>
            )}
          </section>
        )}
        {view.variants && <Versions variants={view.variants} selected={game.slug} disabled={!!running} onSwitch={onSwitch} />}
        {view.problems.length > 0 && (
          <ul className="problems">
            {view.problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        )}

        {view.roms.length > 0 && (
          <section className="gd-card wide">
            <h3>Game files</h3>
            <ul className="list rom-list">
              {view.roms.map((r) => {
                const state = r.imported ? 'imported' : r.match ? r.match.how : r.wrong ? 'name' : 'missing';
                return (
                  <li key={r.label}>
                    <span className={`rom-dot rom-${state}`} aria-hidden />
                    <span className="rom-label">{r.label}</span>
                    <span className="muted small">{romDetail(r)}</span>
                  </li>
                );
              })}
            </ul>
            <div className="row">
              <button onClick={() => act(() => api.openRoms())}>Open ROM folder</button>
              <span className="muted small">Drop dumps there with any name; they're identified by their contents.</span>
            </div>
          </section>
        )}

        <section className="gd-card">
          <h3>Folders</h3>
          <div className="row">
            {folder('saves', 'Open saves', paths.saves)}
            {folder('mods', 'Open mods', paths.mods)}
            {folder('logs', 'Open logs', paths.logs)}
            {folder('game', 'Open game folder', paths.game)}
          </div>
        </section>

        <section className="gd-card">
          <h3>Config files</h3>
          {game.configFiles.length === 0 ? (
            <p className="muted">None known for this game.</p>
          ) : (
            <div className="row">
              {view.configs.map((c, i) => (
                <button key={i} onClick={() => onEditConfig(i)} title={c.path.path} aria-label={`Edit ${c.label} (${c.format})`} className={c.path.exists ? undefined : 'warn'}>
                  {c.label} <small>{c.format.toUpperCase()}{c.path.exists ? '' : ' · missing'}</small>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="gd-card">
          <h3>Saves backup</h3>
          <div className="row">
            <button
              disabled={busy || !paths.saves}
              onClick={() =>
                act(async () => {
                  const r = await api.backupSaves(game.slug);
                  toast(`Backed up ${r.files} files (${formatBytes(r.bytes)}) → ${r.zip}`);
                  refreshBackups();
                })
              }
            >
              Back up saves now
            </button>
          </div>
          {backups.length > 0 && (
            <ul className="list">
              {backups.slice(0, 5).map((b) => (
                <li key={b.name}>
                  {b.name} <span className="muted">{formatBytes(b.size)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <UpdateBlock view={view} update={update} {...sync} />

        {view.installed && !game.store && <Uninstall view={view} disabled={busy || sync.syncRunning || !!view.running} onChanged={onChanged} toast={toast} />}

        {game.notes && (
          <section className="gd-card wide">
            <h3>Notes</h3>
            <p className="notes">{game.notes}</p>
          </section>
        )}

        <section className="gd-card wide muted small">
          <div>Exe: {paths.exe.path}</div>
          <div>Working dir: {paths.workingDir.path}</div>
          {game.args.length > 0 && <div>Args: {game.args.join(' ')}</div>}
          <div className="row">
            <button
              className="ghost"
              disabled={busy}
              onClick={() =>
                act(async () => {
                  const results = await api.art([game.slug], true);
                  const got = results.filter((r) => r.outcome === 'downloaded');
                  const missing = results.filter((r) => r.outcome !== 'downloaded' && r.outcome !== 'present');
                  if (got.length) toast(`Art updated from ${[...new Set(got.map((r) => r.source?.split('/')[0]))].join(', ')}`);
                  if (missing.length) toast(missing.map((r) => `${r.kind}: ${r.message ?? r.outcome}`).join('\n'), 'error');
                })
              }
            >
              Refresh art
            </button>
            <span>Box art and screenshots come from libretro-thumbnails, Wikipedia or the project's repo.</span>
          </div>
        </section>
      </div>
    </section>
  );
}

/** The project's home: its Forgejo repo, the site hosting its release.json, or GitHub. */
function repoUrl(game: GameView['game'], repo: string, releaseUrl: string): string {
  const host = game.source?.forgejo ?? game.source?.gitlab;
  if (host) return `${host.replace(/\/+$/, '')}/${repo}`;
  if (game.source?.json) return new URL(releaseUrl || game.source.json).origin;
  if (game.source?.dolphin) return 'https://dolphin-emu.org/';
  return `https://github.com/${repo}`;
}

/**
 * Uninstall: deletes the game's folder to free the space (after zipping any saves and settings kept inside it to the
 * backups folder) and forgets the install, so the game goes back to the Store. Your dumps are never touched.
 */
function Uninstall({ view, disabled, onChanged, toast }: { view: GameView; disabled: boolean; onChanged: () => void; toast: Props['toast'] }) {
  const slug = view.game.slug;
  const [plan, setPlan] = useState<UninstallPlan | null>(null);
  const [working, setWorking] = useState(false);
  useEffect(() => setPlan(null), [slug]);
  const ask = async () => {
    setWorking(true);
    try {
      setPlan(await api.uninstallPlan(slug));
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setWorking(false);
    }
  };
  const go = async () => {
    setWorking(true);
    try {
      const r = await api.uninstall(slug);
      const saved = r.backups.length ? ` Saves and settings backed up to ${r.backups.join(', ')}.` : '';
      toast(`Uninstalled ${view.game.title}: freed ${formatBytes(r.freed)}.${saved}`);
      if (r.error) toast(`Some files couldn't be removed: ${r.error}`, 'error');
      setPlan(null);
      onChanged();
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setWorking(false);
    }
  };
  const others = plan?.games.filter((g) => g.slug !== slug) ?? [];
  const kept = plan?.keep.flatMap((k) => k.items) ?? [];
  return (
    <section className="gd-card wide uninstall">
      <h3>Uninstall</h3>
      {!plan ? (
        <div className="row">
          <button className="danger-outline" disabled={disabled || working} onClick={ask}>
            {working ? 'Measuring…' : 'Uninstall…'}
          </button>
          <span className="muted small">Removes the game's files to free the space; it goes back to the Store. Your dumps stay.</span>
        </div>
      ) : (
        <div className="uninstall-confirm">
          <p>
            Deletes <code>{plan.dir}</code>: <strong>{formatBytes(plan.bytes)}</strong> in {plan.files.toLocaleString()} files.
          </p>
          {others.length > 0 && (
            <p className="warn-text">
              Also removes {others.length > 6 ? `${others.length} games` : others.map((g) => g.title).join(', ')}, which run from the same folder.
            </p>
          )}
          {kept.length > 0 ? (
            <p className="muted small">First zips what's yours inside it ({kept.map((k) => k.as.replace(/^config\//, '')).join(', ')}) to the save backups folder.</p>
          ) : (
            <p className="muted small">No saves or settings are kept inside this folder.</p>
          )}
          {plan.savesElsewhere.length > 0 && <p className="muted small">Saves in {plan.savesElsewhere.join(', ')} stay where they are.</p>}
          {plan.blockers.map((b) => (
            <p key={b} className="error-text">
              {b}
            </p>
          ))}
          <div className="row">
            <button className="danger" disabled={working || plan.blockers.length > 0} onClick={go}>
              {working ? 'Uninstalling…' : `Uninstall and free ${formatBytes(plan.bytes)}`}
            </button>
            <button className="ghost" disabled={working} onClick={() => setPlan(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

type SyncProps = Pick<Props, 'archiveRepo' | 'syncRunning' | 'syncingThis' | 'queuedThis' | 'onSync'>;

function UpdateBlock({ view, update, archiveRepo, syncRunning, syncingThis, queuedThis, onSync }: { view: GameView; update?: UpdateStatus } & SyncProps) {
  const { canSync } = view;
  const latest = update?.latest;
  const missing = !view.installed && !view.needsBuild;
  const outdated = update?.state === 'update-available';
  const label = missing ? `Install ${latest?.tag ?? 'the latest build'}` : outdated ? `Update to ${latest?.tag}` : 'Update game';
  return (
    <section className="gd-card">
      <h3>Updates</h3>
      {update?.state === 'error' && <p className="error-text">Couldn’t check {update.repo}: {update.error}</p>}
      {update?.state === 'update-available' && (
        <p className="update-text">
          Update available: {update.installedVersion} → {latest?.tag}
        </p>
      )}
      {update?.state === 'up-to-date' && <p>Up to date ({update.installedVersion}).</p>}
      {update?.state === 'discontinued' && (
        <p>
          Discontinued: {update.discontinued}. {missing ? 'There is no release left to install.' : `${update.installedVersion ?? 'The installed build'} keeps working; no more updates.`}
        </p>
      )}
      {update?.state === 'unknown-installed' && (
        <p>
          Latest is {latest?.tag}.{!(canSync && missing) && ' Press the button below to reinstall it and track its version from then on.'}
        </p>
      )}
      {canSync ? (
        <>
          <div className="row">
            <button
              className={missing || outdated ? 'primary' : undefined}
              disabled={syncingThis || queuedThis}
              onClick={onSync}
              title="Download the newest official release, check its SHA-256, and install it if this game is missing or outdated"
            >
              {syncingThis ? 'Syncing…' : queuedThis ? 'Queued' : label}
            </button>
            {syncRunning && (
              <span className="muted small">{syncingThis ? 'Progress is in the sync panel.' : queuedThis ? 'Waiting its turn in the sync queue.' : 'Another sync is running: this joins its queue.'}</span>
            )}
          </div>
          {archiveRepo && (
            <p className="muted small">
              Every build is preserved in{' '}
              <a className="inline-link mono" href={`https://github.com/${archiveRepo}/releases`} target="_blank" rel="noreferrer">
                {archiveRepo}
              </a>{' '}
              Releases.
            </p>
          )}
        </>
      ) : view.sharedWith ? (
        <p className="muted small">Uses the same install as {view.sharedWith}; it installs and updates from that game's page.</p>
      ) : (
        <p className="muted small">This entry has no release Recompendium can install; its Notes say how to set it up.</p>
      )}
      {latest && update && (
        <>
          <div className="row">
            <a className="button" href={latest.url} target="_blank" rel="noreferrer">
              Open release page ({latest.tag})
            </a>
            <a className="button ghost" href={repoUrl(view.game, update.repo ?? '', latest.url)} target="_blank" rel="noreferrer">
              Repo
            </a>
          </div>
          <p className="muted small">
            Published {new Date(latest.publishedAt).toLocaleDateString()}
            {update.fetchedAt && ` · checked ${new Date(update.fetchedAt).toLocaleTimeString()}`}.
            {canSync && !missing && ' Your installed build stays pinned until you update this game.'}
          </p>
          {latest.checksumAsset ? (
            <details>
              <summary>{latest.checksumAsset.name}</summary>
              <pre className="sums">{latest.checksumAsset.text ?? '(could not fetch)'}</pre>
            </details>
          ) : Object.keys(latest.checksums).length > 0 ? (
            <details>
              <summary>SHA-256 (GitHub-computed asset digests)</summary>
              <pre className="sums">
                {Object.entries(latest.checksums)
                  .map(([n, h]) => `${h}  ${n}`)
                  .join('\n')}
              </pre>
            </details>
          ) : (
            <p className="muted small">This release publishes no checksums.</p>
          )}
        </>
      )}
    </section>
  );
}
