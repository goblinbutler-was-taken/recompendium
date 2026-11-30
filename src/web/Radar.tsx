import { useEffect, useMemo, useState } from 'react';
import type { RadarItem, RadarStatus, RadarView } from '../shared/api';
import { api } from './api';
import { Modal } from './ui';

const TABS: { id: RadarStatus | 'all'; label: string }[] = [
  { id: 'new', label: 'New' },
  { id: 'want', label: 'Want' },
  { id: 'added', label: 'Added' },
  { id: 'pass', label: 'Passed' },
  { id: 'all', label: 'All' },
];

/** Recomp Radar: what the daily GitHub sweep found. Want = add it to the catalog later; Pass = never offered again. */
export function Radar({ onClose, toast, onCount }: { onClose: () => void; toast: (m: string, k?: 'ok' | 'error') => void; onCount?: (n: number) => void }) {
  const [view, setView] = useState<RadarView | null>(null);
  const [tab, setTab] = useState<RadarStatus | 'all'>('new');
  const [q, setQ] = useState('');
  const load = () =>
    api.radar().then(
      (v) => {
        setView(v);
        onCount?.(v.items.filter((i) => i.status === 'new').length);
      },
      (e: Error) => toast(e.message, 'error'),
    );
  useEffect(() => void load(), []);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: view?.items.length ?? 0 };
    for (const i of view?.items ?? []) c[i.status] = (c[i.status] ?? 0) + 1;
    return c;
  }, [view]);
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (view?.items ?? []).filter(
      (i) => (tab === 'all' || i.status === tab) && (!needle || `${i.repo} ${i.desc ?? ''} ${i.auditNote ?? ''}`.toLowerCase().includes(needle)),
    );
  }, [view, tab, q]);

  const decide = async (i: RadarItem, status: RadarStatus) => {
    try {
      await api.radarDecide(i.repo, status);
      setView((v) => v && { ...v, items: v.items.map((x) => (x.repo === i.repo ? { ...x, status } : x)) });
      onCount?.((view?.items ?? []).filter((x) => (x.repo === i.repo ? status : x.status) === 'new').length);
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  };

  const run = view?.lastRun;
  return (
    <Modal title="Recomp Radar" onClose={onClose} wide>
      <p className="muted small">
        {run
          ? run.error
            ? `Last sweep ${run.date} FAILED: ${run.error}`
            : `Last sweep ${run.date}: ${run.scanned ?? '?'} repos looked at, ${run.found ?? 0} new.${run.note ? ` ${run.note}` : ''}`
          : 'No sweep has run yet. It runs every morning at 6 (Windows Task Scheduler: "Recomp Radar sweep").'}{' '}
        Want marks a project to add to the catalog; Pass hides it for good.
      </p>
      <div className="radar-bar">
        <div className="radar-tabs" role="tablist">
          {TABS.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'selected' : undefined} onClick={() => setTab(t.id)}>
              {t.label} <span className="muted">{counts[t.id] ?? 0}</span>
            </button>
          ))}
        </div>
        <input type="search" placeholder="Filter" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Filter the list" />
      </div>
      {!view ? (
        <p className="muted">Loading…</p>
      ) : shown.length === 0 ? (
        <p className="muted">{tab === 'new' ? 'Nothing new. The next sweep runs at 6 AM.' : 'Nothing here.'}</p>
      ) : (
        <ul className="radar-list">
          {shown.map((i) => (
            <li key={i.repo} className={`radar-item verdict-${i.verdict ?? 'ok'}`}>
              <div className="radar-head">
                <a href={i.url} target="_blank" rel="noreferrer" className="radar-name">
                  {i.repo}
                </a>
                <span className={`radar-verdict ${i.verdict ?? 'ok'}`}>{i.verdict ?? 'ok'}</span>
                <span className="muted small">
                  ★ {i.stars ?? 0} · created {i.created ?? '?'} · seen {i.firstSeen ?? '?'}
                  {i.license && i.license !== 'NOASSERTION' ? ` · ${i.license}` : ' · no license'}
                </span>
              </div>
              {i.desc && <p className="radar-desc">{i.desc}</p>}
              {i.auditNote && <p className="muted small">{i.auditNote}</p>}
              <p className="muted small">
                {i.asset?.name ? `${i.asset.name}${i.asset.sizeMB ? ` (${i.asset.sizeMB} MB)` : ''}${i.asset.prerelease ? ', prerelease' : ''}` : 'no Windows build'}
                {i.catalogMatch?.length ? ` · may be a version of: ${i.catalogMatch.join(', ')}` : ''}
              </p>
              <div className="radar-actions">
                {i.status !== 'want' && (
                  <button className="primary small" onClick={() => void decide(i, 'want')}>
                    Want
                  </button>
                )}
                {i.status !== 'pass' && (
                  <button className="small" onClick={() => void decide(i, 'pass')}>
                    Pass
                  </button>
                )}
                {i.status !== 'new' && (
                  <button className="ghost small" onClick={() => void decide(i, 'new')}>
                    Undo ({i.status})
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
