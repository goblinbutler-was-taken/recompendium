import { useState } from 'react';
import type { WizardSuggestion } from '../shared/api';
import { ApiError, api } from './api';
import { Modal } from './ui';

const CONSOLES = ['N64', 'GCN', 'PS2', 'PS1', 'X360', 'GBA', 'SNES', 'Wii', 'PC'];

/** Split "a b \"c d\"" into ["a", "b", "c d"]. */
function splitArgs(s: string): string[] {
  return [...s.matchAll(/"([^"]*)"|(\S+)/g)].map((m) => m[1] ?? m[2]!);
}

export function Wizard({
  root,
  onClose,
  onAdded,
  existingSlugs,
}: {
  root: string;
  onClose: () => void;
  onAdded: () => void;
  existingSlugs: string[];
}) {
  const [exe, setExe] = useState('');
  const [s, setS] = useState<WizardSuggestion | null>(null);
  const [form, setForm] = useState({ title: '', slug: '', console: 'N64', repo: '', args: '', installedVersion: '', notes: '', workingDir: '' });
  const [error, setError] = useState<{ message: string; issues: string[] } | null>(null);
  const [busy, setBusy] = useState(false);

  const inspect = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await api.inspect(exe);
      setS(r);
      setForm((f) => ({
        ...f,
        title: r.title,
        slug: r.slug,
        repo: r.repoCandidates[0]?.repo ?? '',
        installedVersion: r.installedVersion ?? '',
        workingDir: '',
      }));
    } catch (e) {
      setError({ message: (e as Error).message, issues: [] });
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    if (!s) return;
    if (existingSlugs.includes(form.slug) && !confirm(`A game with slug "${form.slug}" exists. Replace it?`)) return;
    setBusy(true);
    setError(null);
    try {
      await api.addGame({
        slug: form.slug,
        title: form.title,
        console: form.console,
        exePath: s.exePath,
        args: splitArgs(form.args),
        workingDir: form.workingDir || undefined,
        repo: form.repo || undefined,
        installedVersion: form.installedVersion || undefined,
        configFiles: [],
        notes: form.notes || undefined,
      });
      onAdded();
    } catch (e) {
      setError({ message: (e as Error).message, issues: e instanceof ApiError ? e.issues : [] });
    } finally {
      setBusy(false);
    }
  };

  const field = (key: keyof typeof form, label: string, placeholder = '') => (
    <div className="cfg-field">
      <label htmlFor={`wiz-${key}`}>{label}</label>
      <input id={`wiz-${key}`} value={form[key]} placeholder={placeholder} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
    </div>
  );

  return (
    <Modal title="Add a game" onClose={onClose} wide>
      <div className="cfg-field">
        <label htmlFor="wiz-exe">Path to the .exe</label>
        <input
          id="wiz-exe"
          data-autofocus
          className="mono"
          value={exe}
          placeholder={`${root}\\zelda64\\Zelda64Recompiled.exe`}
          onChange={(e) => setExe(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && inspect()}
        />
      </div>
      <p className="muted small">Tip: in Explorer, Shift+right-click the exe → “Copy as path”, then paste it here.</p>
      <div className="row">
        <button className="primary" disabled={busy || !exe.trim()} onClick={inspect}>
          Inspect
        </button>
      </div>

      {s && (
        <>
          {!s.exists && <p className="warn-text">No file at that path. You can still add it, but it will show as missing.</p>}
          <div className="cfg-form">
            {field('title', 'Title')}
            {field('slug', 'Slug (its folder name in the games folder)')}
            <div className="cfg-field">
              <label htmlFor="wiz-console">Console</label>
              <input id="wiz-console" list="consoles" value={form.console} onChange={(e) => setForm({ ...form, console: e.target.value })} />
              <datalist id="consoles">
                {CONSOLES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <div className="cfg-field">
              <label htmlFor="wiz-repo">GitHub repo</label>
              <input id="wiz-repo" list="repos" value={form.repo} placeholder="owner/name" onChange={(e) => setForm({ ...form, repo: e.target.value })} />
              <datalist id="repos">
                {s.repoCandidates.map((c) => (
                  <option key={c.repo} value={c.repo}>
                    {c.source === 'known' ? '★ ' : ''}
                    {c.description}
                  </option>
                ))}
              </datalist>
            </div>
            {s.repoCandidates.length > 0 && (
              <ul className="list small">
                {s.repoCandidates.slice(0, 5).map((c) => (
                  <li key={c.repo}>
                    <button className="ghost" onClick={() => setForm({ ...form, repo: c.repo })}>
                      {c.repo}
                    </button>
                    <span className="muted">
                      {c.source === 'known' ? 'known project' : `${c.stars}★`} · {c.description.slice(0, 80)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {field('installedVersion', 'Installed version', 'v1.0.0')}
            {field('args', 'Launch arguments', '--fullscreen')}
            {field('workingDir', 'Working folder (blank = exe folder)', s.workingDir)}
            {field('notes', 'Notes')}
          </div>
          <p className="muted small">
            It's saved to my-games.json in your data folder. Config files, saves/mods/logs folders and a cover image can be added there by hand (same
            fields as the catalog).
          </p>
          <div className="row">
            <button className="primary" disabled={busy || !form.title || !form.slug} onClick={save}>
              Add to my library
            </button>
          </div>
        </>
      )}
      {error && (
        <pre className="error-box">
          {error.message}
          {error.issues.length > 0 && '\n' + error.issues.join('\n')}
        </pre>
      )}
    </Modal>
  );
}
