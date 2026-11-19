import { useCallback, useEffect, useState } from 'react';
import type { ConfigResponse } from '../shared/api';
import { ApiError, api } from './api';
import { Modal } from './ui';

type Obj = Record<string, unknown>;

function setIn(obj: Obj, path: string[], value: unknown): Obj {
  const [head, ...rest] = path as [string, ...string[]];
  return { ...obj, [head]: rest.length ? setIn((obj[head] as Obj) ?? {}, rest, value) : value };
}

function Field({ name, value, path, onChange }: { name: string; value: unknown; path: string[]; onChange: (p: string[], v: unknown) => void }) {
  const id = path.join('.');
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    return (
      <fieldset className="cfg-group">
        <legend>{name}</legend>
        {Object.entries(value as Obj).map(([k, v]) => (
          <Field key={k} name={k} value={v} path={[...path, k]} onChange={onChange} />
        ))}
      </fieldset>
    );
  }
  let input;
  if (typeof value === 'boolean') {
    input = <input id={id} type="checkbox" checked={value} onChange={(e) => onChange(path, e.target.checked)} />;
  } else if (typeof value === 'number') {
    input = (
      <input
        id={id}
        type="number"
        step="any"
        value={Number.isFinite(value) ? value : ''}
        onChange={(e) => onChange(path, e.target.value === '' ? 0 : Number(e.target.value))}
      />
    );
  } else if (Array.isArray(value) || value === null || value instanceof Date) {
    // Arrays and odd types: edit as JSON inline.
    input = <JsonInput id={id} value={value} onChange={(v) => onChange(path, v)} />;
  } else {
    input = <input id={id} type="text" value={String(value)} onChange={(e) => onChange(path, e.target.value)} />;
  }
  return (
    <div className="cfg-field">
      <label htmlFor={id}>{name}</label>
      {input}
    </div>
  );
}

function JsonInput({ id, value, onChange }: { id: string; value: unknown; onChange: (v: unknown) => void }) {
  const [text, setText] = useState(JSON.stringify(value));
  const [bad, setBad] = useState(false);
  return (
    <input
      id={id}
      type="text"
      className={bad ? 'invalid' : undefined}
      value={text}
      onChange={(e) => {
        setText(e.target.value);
        try {
          onChange(JSON.parse(e.target.value));
          setBad(false);
        } catch {
          setBad(true);
        }
      }}
    />
  );
}

interface Props {
  slug: string;
  index: number;
  onClose: () => void;
  toast: (msg: string, kind?: 'ok' | 'error') => void;
}

export function ConfigEditor({ slug, index, onClose, toast }: Props) {
  const [cfg, setCfg] = useState<ConfigResponse | null>(null);
  const [mode, setMode] = useState<'form' | 'raw'>('form');
  const [draft, setDraft] = useState<Obj | null>(null);
  const [raw, setRaw] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const c = await api.config(slug, index);
      setCfg(c);
      setDraft(c.data);
      setRaw(c.raw);
      setMode(c.data ? 'form' : 'raw');
      setError(c.parseError ?? null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [slug, index]);
  useEffect(() => void load(), [load]);

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const r = await api.saveConfig(slug, index, mode === 'form' && draft ? { data: draft } : { raw });
      toast(r.backup ? `Saved. Previous version kept as ${r.backup}` : 'Saved (new file, nothing to back up).');
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  const restore = async (name: string) => {
    if (!confirm(`Restore ${name}? The current file will be backed up first.`)) return;
    try {
      await api.restoreConfig(slug, index, name);
      toast(`Restored ${name}`);
      await load();
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  };

  const lossy = cfg && (cfg.format === 'toml' || cfg.format === 'ini');

  return (
    <Modal title={cfg ? `${cfg.label} (${cfg.format.toUpperCase()})` : 'Config'} onClose={onClose} wide>
      {!cfg && !error && <p>Loading…</p>}
      {cfg && (
        <>
          <p className="muted small mono">{cfg.path}</p>
          {!cfg.exists && <p className="warn-text">This file doesn’t exist yet. Most recomps create their config on first launch. Saving here creates it.</p>}
          <div className="row">
            <button className={mode === 'form' ? 'selected' : undefined} disabled={!draft} onClick={() => setMode('form')}>
              Form
            </button>
            <button
              className={mode === 'raw' ? 'selected' : undefined}
              onClick={() => {
                setMode('raw');
              }}
            >
              Raw text
            </button>
            <span className="spacer" />
            <button className="primary" disabled={saving} onClick={save} data-autofocus>
              {saving ? 'Saving…' : 'Validate & save'}
            </button>
          </div>
          {mode === 'form' && lossy && <p className="muted small">Form mode rewrites the file and drops comments. Use Raw text to keep them.</p>}
          {error && <pre className="error-box">{error}</pre>}
          {mode === 'form' && draft ? (
            <div className="cfg-form">
              {Object.entries(draft).map(([k, v]) => (
                <Field key={k} name={k} value={v} path={[k]} onChange={(p, val) => setDraft((d) => setIn(d ?? {}, p, val))} />
              ))}
            </div>
          ) : (
            <textarea className="raw" spellCheck={false} value={raw} onChange={(e) => setRaw(e.target.value)} />
          )}
          <h3>Backups</h3>
          {cfg.backups.length === 0 ? (
            <p className="muted">No backups yet. One is written automatically before every save.</p>
          ) : (
            <ul className="list">
              {cfg.backups.map((b) => (
                <li key={b.name}>
                  <span className="mono">{b.takenAt}</span>
                  <button onClick={() => restore(b.name)}>Restore</button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {!cfg && error && <pre className="error-box">{error}</pre>}
    </Modal>
  );
}
