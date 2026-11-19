import { forwardRef } from 'react';
import type { SyncResult, SyncStatus } from '../shared/api';

const OUTCOME_LABEL: Record<SyncResult['outcome'], string> = {
  installed: 'Installed',
  updated: 'Updated',
  'up-to-date': 'Up to date',
  skipped: 'Skipped',
  blocked: 'Blocked',
  error: 'Error',
};

export const isProblem = (r: SyncResult) => r.outcome === 'blocked' || r.outcome === 'error';

interface Props {
  status: SyncStatus;
  /** Number of games this sync covers, for "2 / 5 done" while it runs. */
  total?: number;
  titles: Record<string, string>;
  /** A dialog is open: shrink to the header + latest line so it covers as little as possible. */
  compact?: boolean;
  onClose: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onSkip: (slug: string) => void;
}

/** Compact progress / results card, fixed bottom-left (toasts live bottom-right). */
export const SyncPanel = forwardRef<HTMLElement, Props>(function SyncPanel({ status, total, titles, compact, onClose, onPause, onResume, onStop, onSkip }, ref) {
  const { running, log, results } = status;
  const queue = status.queue ?? [];
  const waitText = status.waiting === 'paused' ? 'Paused' : status.waiting === 'game-running' ? 'Waiting: a game or setup is running' : null;
  const name = (slug?: string) => (slug ? (titles[slug] ?? slug) : undefined);
  const tail = log.slice(compact ? -1 : -6);
  const problems = results.filter(isProblem).length;
  const state = running ? ' is-running' : problems ? ' has-problems' : '';

  return (
    <section ref={ref} className={`sync-panel${state}${compact ? ' compact' : ''}`} aria-label="Sync status">
      <header className="sync-head">
        {running && <span className="spinner" aria-hidden="true" />}
        <strong className="sync-title" aria-live="polite">
          {running
            ? `${status.paused ? 'Sync paused' : 'Syncing'}${total ? ` · ${Math.min(results.length, total)} / ${total} done` : '…'}`
            : `Sync finished${problems ? ` · ${problems} problem${problems > 1 ? 's' : ''}` : ''}`}
        </strong>
        <button className="ghost small" onClick={onClose} aria-label={running ? 'Hide sync status' : 'Close sync status'}>
          {running ? 'Hide' : 'Close'}
        </button>
      </header>

      {running && !compact && (
        <div className="sync-queue">
          <div className="row">
            {status.paused ? (
              <button className="small primary" onClick={onResume}>
                ▶ Resume
              </button>
            ) : (
              <button className="small" onClick={onPause}>
                ❚❚ Pause
              </button>
            )}
            <button className="small" onClick={onStop} title="Finish the game in progress and drop the rest of the queue">
              ■ Stop after this one
            </button>
            {waitText && <span className="muted small">{waitText}</span>}
          </div>
          {status.currentSlug && (
            <p className="small sync-now">
              Now: <strong>{name(status.currentSlug)}</strong>
            </p>
          )}
          {queue.length > 0 && (
            <ul className="sync-next small">
              {queue.slice(0, 5).map((s) => (
                <li key={s}>
                  <span>{name(s)}</span>
                  <button className="ghost small" onClick={() => onSkip(s)} aria-label={`Skip ${name(s)}`} title="Skip this game">
                    ✕
                  </button>
                </li>
              ))}
              {queue.length > 5 && <li className="muted">+{queue.length - 5} more</li>}
            </ul>
          )}
        </div>
      )}
      {running ? (
        <ol className="sync-log mono">
          {tail.length === 0 && <li className="muted">Starting…</li>}
          {tail.map((e, i) => (
            <li key={`${e.at}-${i}`} className={e.level === 'error' ? 'error-text' : e.level === 'warn' ? 'warn-text' : undefined}>
              {e.slug && <span className="muted">{name(e.slug)}: </span>}
              {e.message}
            </li>
          ))}
        </ol>
      ) : compact ? null : (
        <ul className="sync-results">
          {results.length === 0 && (
            <li className="muted">{log.at(-1)?.message ?? 'Nothing was synced.'}</li>
          )}
          {results.map((r) => (
            <li key={r.slug}>
              <span className={`outcome outcome-${r.outcome}`}>{OUTCOME_LABEL[r.outcome]}</span>
              <span className="sync-result-text">
                <strong>{name(r.slug)}</strong>
                {r.version && <span className="muted"> {r.version}</span>}
                <span className="muted"> · {r.message}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
});
