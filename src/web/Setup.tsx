import { useEffect, useState } from 'react';
import type { DiskInfo, SetupInfo } from '../shared/api';
import { ApiError, api } from './api';
import { bridge } from './bridge';
import { Modal, formatBytes } from './ui';

const TOKEN_URL = 'https://github.com/settings/tokens/new?description=Recompendium';

/** Free space on the games folder's drive, refreshed as you type. */
function useDisk(dir: string): DiskInfo | null {
  const [disk, setDisk] = useState<DiskInfo | null>(null);
  useEffect(() => {
    if (!/^([a-zA-Z]:\\|\\\\)/.test(dir.trim())) return setDisk(null);
    let live = true;
    const t = setTimeout(() => api.disk(dir.trim()).then((d) => live && setDisk(d), () => live && setDisk(null)), 250);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [dir]);
  return disk;
}

interface FormProps {
  info: SetupInfo;
  mode: 'setup' | 'settings';
  appUpdates?: boolean;
  onDone: (info: SetupInfo, notes: string[]) => void;
}

/** The three choices, shared by the first-run screen and Settings: games folder, ROM folders, GitHub token. */
function SettingsForm({ info, mode, appUpdates, onDone }: FormProps) {
  const [gamesDir, setGamesDir] = useState(info.settings.gamesDir ?? info.defaultGamesDir);
  const [romDirs, setRomDirs] = useState<string[]>(info.settings.romDirs);
  const [romInput, setRomInput] = useState('');
  const [autoUpdate, setAutoUpdate] = useState(info.settings.autoUpdate);
  const [autoCheckAppUpdates, setAutoCheckAppUpdates] = useState(info.settings.autoCheckAppUpdates);
  const [token, setToken] = useState('');
  const [github, setGithub] = useState(info.github);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; issues: string[] } | null>(null);
  const disk = useDisk(gamesDir);
  // The first-run screen isn't a dialog, so it focuses its first control itself (keyboard and controller start there).
  useEffect(() => {
    if (mode === 'setup') document.querySelector<HTMLElement>('.setup [data-autofocus]')?.focus();
  }, [mode]);

  const pick = async (title: string, start?: string) => (bridge ? bridge.pickFolder({ title, defaultPath: start }) : null);
  const addRomDir = (dir: string) => {
    const d = dir.trim();
    if (d && !romDirs.some((x) => x.toLowerCase() === d.toLowerCase())) setRomDirs([...romDirs, d]);
    setRomInput('');
  };

  const removeToken = async () => {
    setBusy(true);
    try {
      setGithub((await api.saveToken(null)).github);
    } catch (e) {
      setError({ message: (e as Error).message, issues: [] });
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    setBusy(true);
    setError(null);
    const notes: string[] = [];
    try {
      // The token first: a typo there is the likeliest problem, and nothing else is saved until it's fixed or cleared.
      if (token.trim()) {
        const r = await api.saveToken(token.trim());
        if (r.warning) notes.push(r.warning);
        setGithub(r.github);
        setToken('');
      }
      const pending = romInput.trim() ? [...romDirs, romInput.trim()] : romDirs;
      onDone(await api.saveSettings({
        gamesDir: info.gamesDirFixed ? undefined : gamesDir.trim(),
        romDirs: pending,
        autoUpdate,
        autoCheckAppUpdates: appUpdates ? autoCheckAppUpdates : undefined,
      }), notes);
    } catch (e) {
      setError({ message: (e as Error).message, issues: e instanceof ApiError ? e.issues : [] });
    } finally {
      setBusy(false);
    }
  };

  const free = disk?.freeBytes !== undefined ? `${formatBytes(disk.freeBytes)} free on ${gamesDir.trim().slice(0, 2).toUpperCase()}` : null;
  return (
    <div className="setup-form">
      <section className="setup-step">
        <h2>
          <span className="step-num" aria-hidden>
            1
          </span>
          Where games go
        </h2>
        {info.gamesDirFixed ? (
          <>
            <p className="muted">
              This copy keeps its games next to itself, so the whole folder can be moved or copied as one. Some games build themselves from your copy the
              first time and need tens of GB free on this drive.
            </p>
            <p className="mono">{gamesDir}</p>
            <p className="small muted">{free ?? ''}</p>
          </>
        ) : (
          <>
        <p className="muted">
          Each game you install gets its own folder in here. Pick a drive with room to spare: some games build themselves from your copy and need tens
          of GB.
        </p>
        <div className="setup-row">
          <input className="mono" value={gamesDir} onChange={(e) => setGamesDir(e.target.value)} aria-label="Games folder" spellCheck={false} data-autofocus={!bridge || undefined} />
          {bridge && (
            <button
              data-autofocus
              onClick={async () => {
                const d = await pick('Where should games go?', gamesDir);
                if (d) setGamesDir(d);
              }}
            >
              Browse…
            </button>
          )}
          {gamesDir.trim() !== info.defaultGamesDir && (
            <button className="ghost" onClick={() => setGamesDir(info.defaultGamesDir)} title={info.defaultGamesDir}>
              Use the default
            </button>
          )}
        </div>
        <p className="small muted">
          {free ?? 'Free space shows here once the path is complete.'}
          {disk && !disk.exists && ' The folder will be created.'}
        </p>
          </>
        )}
      </section>

      <section className="setup-step">
        <h2>
          <span className="step-num" aria-hidden>
            2
          </span>
          Your game files <span className="muted small">optional</span>
        </h2>
        <p className="muted">
          Recompendium never downloads games. Add the folders that hold your own dumps (ROMs, disc images, decrypted game folders) and each game finds
          its file by content, whatever it's called. These folders are only read, never changed. You can also drop dumps into the <span className="mono">_roms</span>{' '}
          folder inside the games folder later.
        </p>
        {romDirs.length > 0 && (
          <ul className="list setup-list">
            {romDirs.map((d) => (
              <li key={d}>
                <span className="mono">{d}</span>
                <button className="ghost" onClick={() => setRomDirs(romDirs.filter((x) => x !== d))} aria-label={`Remove ${d}`}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="setup-row">
          {bridge ? (
            <button
              onClick={async () => {
                const d = await pick('A folder with your game files', romDirs.at(-1));
                if (d) addRomDir(d);
              }}
            >
              + Add a folder…
            </button>
          ) : (
            <>
              <input
                className="mono"
                value={romInput}
                placeholder="D:\ROMs"
                aria-label="ROM folder to add"
                onChange={(e) => setRomInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addRomDir(romInput)}
              />
              <button disabled={!romInput.trim()} onClick={() => addRomDir(romInput)}>
                Add
              </button>
            </>
          )}
        </div>
      </section>

      <section className="setup-step">
        <h2>
          <span className="step-num" aria-hidden>
            3
          </span>
          Faster update checks <span className="muted small">optional</span>
        </h2>
        <p className="muted">
          Update checks ask GitHub, which answers 60 requests an hour without an account: plenty for a handful of installed games. A free personal token
          raises that to 5,000. It needs no permissions at all, and it's stored encrypted for your Windows account only.
        </p>
        {github.hasToken ? (
          <div className="setup-row">
            <span className="ok-text">✓ A token is set.</span>
            {github.canSaveToken && (
              <button className="ghost" disabled={busy} onClick={removeToken}>
                Remove it
              </button>
            )}
          </div>
        ) : null}
        {github.canSaveToken ? (
          <>
            <ol className="small muted setup-howto">
              <li>
                <a className="inline-link" href={TOKEN_URL} target="_blank" rel="noreferrer">
                  Open GitHub's new-token page
                </a>{' '}
                (sign in if asked).
              </li>
              <li>Pick an expiration, leave every scope unticked, and press Generate token.</li>
              <li>Copy the token and paste it here.</li>
            </ol>
            <div className="setup-row">
              <input
                type="password"
                className="mono"
                value={token}
                placeholder={github.hasToken ? 'Paste a new token to replace it' : 'ghp_…'}
                aria-label="GitHub token"
                autoComplete="off"
                spellCheck={false}
                onChange={(e) => setToken(e.target.value)}
              />
            </div>
          </>
        ) : (
          !github.hasToken && <p className="small muted">Tokens can be saved in the Recompendium app. Here, set the GITHUB_TOKEN environment variable instead.</p>
        )}
      </section>

      {mode === 'settings' && (
        <section className="setup-step">
          <h2>Automatic updates</h2>
          {appUpdates && (
            <label className="setup-check">
              <input type="checkbox" checked={autoCheckAppUpdates} onChange={(e) => setAutoCheckAppUpdates(e.target.checked)} />
              Automatically check for Recompendium updates
            </label>
          )}
          <label className="setup-check">
            <input type="checkbox" checked={autoUpdate} onChange={(e) => setAutoUpdate(e.target.checked)} />
            Update the games I installed when Recompendium starts and every 6 hours (nothing new is ever installed on its own)
          </label>
          <p className="small muted">
            Your data (settings, installs, play time, favorites, logs) is in <span className="mono">{info.dataDir}</span>
            {bridge && (
              <>
                {' '}
                <button className="ghost" onClick={() => void bridge!.openPath(info.dataDir)}>
                  Open
                </button>
              </>
            )}
          </p>
          <p className="small muted">Recompendium {info.version}</p>
        </section>
      )}

      {error && (
        <pre className="error-box">
          {error.message}
          {error.issues.length > 0 && '\n' + error.issues.join('\n')}
        </pre>
      )}
      <div className="setup-row setup-actions">
        <button className="primary big" disabled={busy || !gamesDir.trim()} onClick={save}>
          {busy ? 'Saving…' : mode === 'setup' ? 'Start browsing' : 'Save'}
        </button>
      </div>
    </div>
  );
}

/** Shown once, before anything else: there is no games folder yet. */
export function FirstRun({ onDone }: { onDone: (notes: string[]) => void }) {
  const [info, setInfo] = useState<SetupInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    api.setup().then(setInfo, (e: Error) => setError(e.message));
  }, []);
  return (
    <main className="setup" data-nav-scope>
      <header className="setup-head">
        <h1>Welcome to Recompendium</h1>
        <p className="muted">
          A home for native PC ports and recompilations of console games. You bring your own copies; it installs the ports you pick, hands them your
          files and keeps them up to date. Three quick choices, and you can change any of them later in Settings.
        </p>
      </header>
      {error && <div className="banner error">Can’t reach Recompendium’s server: {error}</div>}
      {info && <SettingsForm info={info} mode="setup" onDone={(_i, notes) => onDone(notes)} />}
    </main>
  );
}

/** Settings, over the library. */
export function SettingsDialog({ appUpdates, onClose, onSaved }: { appUpdates: boolean; onClose: () => void; onSaved: (notes: string[]) => void }) {
  const [info, setInfo] = useState<SetupInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    api.setup().then(setInfo, (e: Error) => setError(e.message));
  }, []);
  return (
    <Modal title="Settings" onClose={onClose} wide>
      {error && <p className="error-text">{error}</p>}
      {info ? <SettingsForm info={info} mode="settings" appUpdates={appUpdates} onDone={(_i, notes) => onSaved(notes)} /> : !error && <p className="muted">Loading…</p>}
    </Modal>
  );
}
