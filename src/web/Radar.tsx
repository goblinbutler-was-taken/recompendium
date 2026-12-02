import { useEffect, useMemo, useRef, useState } from 'react';
import type { RadarItem, RadarStatus, RadarView } from '../shared/api';
import { api } from './api';
import { Modal } from './ui';

type Tab = RadarStatus | 'all' | 'live';
const TABS: { id: Tab; label: string }[] = [
  { id: 'new', label: 'New' },
  { id: 'want', label: 'Want' },
  { id: 'added', label: 'Added' },
  { id: 'pass', label: 'Passed' },
  { id: 'all', label: 'All' },
];
// The race view: everything not hidden, what you follow, what you hid.
const RACE_TABS: { id: Tab; label: string }[] = [
  { id: 'live', label: 'Race' },
  { id: 'want', label: 'Following' },
  { id: 'pass', label: 'Hidden' },
  { id: 'all', label: 'All' },
];
type Kind = 'recomps' | 'race';
type Sort = 'newest' | 'stars' | 'verdict' | 'name';
const SORTS: { id: Sort; label: string }[] = [
  { id: 'newest', label: 'Newest' },
  { id: 'stars', label: 'Stars' },
  { id: 'verdict', label: 'Safest first' },
  { id: 'name', label: 'Name' },
];
const VERDICT_RANK: Record<string, number> = { ok: 0, caution: 1, risky: 2 };

/** GTA VI port race cards (and the old GTA VI search hits) live in their own view: they're a race to follow, not recomps to add. */
export const isRace = (i: RadarItem) => !!i.race || /^\[GTA VI/.test(i.desc ?? '');
/** What waits for a Want / Pass: new recomp finds (the race is followed, not decided). */
export const radarNewCount = (items: RadarItem[]) => items.filter((i) => i.status === 'new' && !isRace(i)).length;
const raceName = (i: RadarItem) => /^\[GTA VI \w+\] ([^:]+):/.exec(i.desc ?? '')?.[1] ?? i.repo;
const raceText = (i: RadarItem) => (i.desc ?? '').replace(/^\[GTA VI \w+\] [^:]+:\s*/, '');

/** Recomp Radar: what the daily GitHub sweep found. Want = add it to the catalog later; Pass = never offered again. */
export function Radar({ onClose, toast, onCount }: { onClose: () => void; toast: (m: string, k?: 'ok' | 'error') => void; onCount?: (n: number) => void }) {
  const [view, setView] = useState<RadarView | null>(null);
  const [kind, setKind] = useState<Kind>('recomps');
  const [tab, setTab] = useState<Tab>('new');
  const [sort, setSort] = useState<Sort>('newest');
  const [q, setQ] = useState('');
  const [cur, setCur] = useState(0);
  const [confirmBulk, setConfirmBulk] = useState(false);
  const [busy, setBusy] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);
  const load = () =>
    api.radar().then(
      (v) => {
        setView(v);
        onCount?.(radarNewCount(v.items));
      },
      (e: Error) => toast(e.message, 'error'),
    );
  useEffect(() => void load(), []);

  const ofKind = useMemo(() => (view?.items ?? []).filter((i) => (kind === 'race') === isRace(i)), [view, kind]);
  const kindNew = useMemo(() => {
    const items = view?.items ?? [];
    return { recomps: radarNewCount(items), race: items.filter((i) => isRace(i) && i.status !== 'pass').length };
  }, [view]);
  const counts = useMemo(() => {
    const c: Record<string, number> = { all: ofKind.length, live: ofKind.filter((i) => i.status !== 'pass').length };
    for (const i of ofKind) c[i.status] = (c[i.status] ?? 0) + 1;
    return c;
  }, [ofKind]);
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = ofKind.filter(
      (i) => (tab === 'all' || i.status === tab || (tab === 'live' && i.status !== 'pass')) && (!needle || `${i.repo} ${i.desc ?? ''} ${i.auditNote ?? ''}`.toLowerCase().includes(needle)),
    );
    const by: Record<Sort, (a: RadarItem, b: RadarItem) => number> = {
      newest: (a, b) => (b.firstSeen ?? '').localeCompare(a.firstSeen ?? '') || (b.stars ?? 0) - (a.stars ?? 0),
      stars: (a, b) => (b.stars ?? 0) - (a.stars ?? 0),
      verdict: (a, b) => (VERDICT_RANK[a.verdict ?? 'ok'] ?? 3) - (VERDICT_RANK[b.verdict ?? 'ok'] ?? 3) || (b.stars ?? 0) - (a.stars ?? 0),
      name: (a, b) => a.repo.localeCompare(b.repo),
    };
    const race = (a: RadarItem, b: RadarItem) => (b.race?.score ?? -1) - (a.race?.score ?? -1) || (b.stars ?? 0) - (a.stars ?? 0);
    return [...list].sort(kind === 'race' ? race : by[sort]);
  }, [ofKind, tab, q, sort, kind]);

  // J / K move the cursor (arrow keys stay the app's own focus navigation). Keep the cursor on the list (deciding an item in New drops it, so the cursor lands on the next one).
  useEffect(() => setCur((c) => Math.min(c, Math.max(0, shown.length - 1))), [shown.length]);
  useEffect(() => {
    setCur(0);
    setConfirmBulk(false);
  }, [kind, tab, sort, q]);
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-i="${cur}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [cur]);

  const decide = async (i: RadarItem, status: RadarStatus) => {
    try {
      await api.radarDecide(i.repo, status);
      setView((v) => {
        if (!v) return v;
        const items = v.items.map((x) => (x.repo === i.repo ? { ...x, status } : x));
        onCount?.(radarNewCount(items));
        return { ...v, items };
      });
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  };
  const passAll = async () => {
    setBusy(true);
    const list = shown.filter((i) => i.status === 'new');
    for (const i of list) await decide(i, 'pass');
    setBusy(false);
    setConfirmBulk(false);
    toast(`Passed ${list.length}`);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.target as HTMLElement)?.closest('input, textarea, select')) return;
      const i = shown[cur];
      const k = e.key.toLowerCase();
      if (k === 'j') setCur((c) => Math.min(c + 1, shown.length - 1));
      else if (k === 'k') setCur((c) => Math.max(c - 1, 0));
      else if (!i) return;
      else if (k === 'w') void decide(i, 'want');
      else if (k === 'p') void decide(i, 'pass');
      else if (k === 'u') void decide(i, 'new');
      else if (k === 'o' || (e.key === 'Enter' && !(e.target as HTMLElement)?.closest('button, a'))) window.open(i.url, '_blank', 'noreferrer');
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shown, cur]);

  const run = view?.lastRun;
  const bulkCount = shown.filter((i) => i.status === 'new').length;
  return (
    <Modal title="Recomp Radar" onClose={onClose} wide>
      <p className="muted small">
        {kind === 'race'
          ? 'The GTA VI port race, from PortWatch VI (checked every 2 hours): each effort with its score out of 100 (playable = 50, the rest is story, rendering, fps and stability). Sources with a public repo are mirrored as text, never run. Follow keeps one in the Want tab; Hide sends it to Passed.'
          : run
            ? run.error
              ? `Last sweep ${run.date} FAILED: ${run.error}`
              : `Last sweep ${run.date}: ${run.scanned ?? '?'} repos looked at, ${run.found ?? 0} new.${run.note ? ` ${run.note}` : ''} Want marks a project to add to the catalog; Pass hides it for good.`
            : 'No sweep has run yet. It runs every morning at 6 (Windows Task Scheduler: "Recomp Radar sweep").'}
      </p>
      <div className="radar-bar">
        <div className="radar-tabs radar-kinds" role="tablist" aria-label="What to show">
          <button role="tab" aria-selected={kind === 'recomps'} className={kind === 'recomps' ? 'selected' : undefined} onClick={() => {
              setKind('recomps');
              setTab('new');
            }}>
            Recomps {kindNew.recomps > 0 && <span className="radar-badge">{kindNew.recomps} new</span>}
          </button>
          <button
            role="tab"
            aria-selected={kind === 'race'}
            className={kind === 'race' ? 'selected' : undefined}
            onClick={() => {
              setKind('race');
              setTab('live');
            }}
          >
            GTA VI race <span className="muted">{kindNew.race}</span>
          </button>
        </div>
      </div>
      <div className="radar-bar">
        <div className="radar-tabs" role="tablist" aria-label="Status">
          {(kind === 'race' ? RACE_TABS : TABS).map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'selected' : undefined} onClick={() => setTab(t.id)}>
              {t.label}{' '}
              <span className="muted">{counts[t.id] ?? 0}</span>
            </button>
          ))}
        </div>
        {kind === 'recomps' && (
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort">
            {SORTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        )}
        <input type="search" placeholder="Filter" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Filter the list" />
      </div>
      <div className="radar-bar radar-hints muted small">
        <span>
          <kbd>J</kbd>/<kbd>K</kbd> move · <kbd>W</kbd> {kind === 'race' ? 'follow' : 'want'} · <kbd>P</kbd> {kind === 'race' ? 'hide' : 'pass'} · <kbd>U</kbd> undo · <kbd>O</kbd> open
        </span>
        {tab === 'new' && bulkCount > 1 && kind === 'recomps' && (
          <span className="radar-bulk">
            {confirmBulk ? (
              <>
                Pass all {bulkCount} shown?{' '}
                <button className="small danger" disabled={busy} onClick={() => void passAll()}>
                  {busy ? 'Passing…' : 'Yes, pass them'}
                </button>{' '}
                <button className="ghost small" disabled={busy} onClick={() => setConfirmBulk(false)}>
                  Cancel
                </button>
              </>
            ) : (
              <button className="ghost small" onClick={() => setConfirmBulk(true)}>
                Pass all {bulkCount} shown
              </button>
            )}
          </span>
        )}
      </div>
      {!view ? (
        <p className="muted">Loading…</p>
      ) : shown.length === 0 ? (
        <p className="muted">{tab === 'new' && kind === 'recomps' ? 'Nothing new. The next sweep runs at 6 AM.' : 'Nothing here.'}</p>
      ) : (
        <ul className="radar-list" ref={listRef}>
          {shown.map((i, n) =>
            kind === 'race' ? (
              <RaceRow key={i.repo} i={i} rank={n + 1} focused={n === cur} index={n} onFocus={() => setCur(n)} decide={decide} />
            ) : (
              <li key={i.repo} data-i={n} onClick={() => setCur(n)} className={`radar-item verdict-${i.verdict ?? 'ok'}${n === cur ? ' focused' : ''}`}>
                <div className="radar-head">
                  <a href={i.url} target="_blank" rel="noreferrer" className="radar-name">
                    {i.repo}
                  </a>
                  <span className={`radar-verdict ${i.verdict ?? 'ok'}`}>{i.verdict ?? 'ok'}</span>
                  {i.autoSkipped && <span className="radar-verdict">auto-skipped</span>}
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
                <Actions i={i} decide={decide} want="Want" pass="Pass" />
              </li>
            ),
          )}
        </ul>
      )}
    </Modal>
  );
}

function Actions({ i, decide, want, pass }: { i: RadarItem; decide: (i: RadarItem, s: RadarStatus) => Promise<void>; want: string; pass: string }) {
  return (
    <div className="radar-actions">
      {i.status !== 'want' && (
        <button className="primary small" onClick={() => void decide(i, 'want')}>
          {want}
        </button>
      )}
      {i.status !== 'pass' && (
        <button className="small" onClick={() => void decide(i, 'pass')}>
          {pass}
        </button>
      )}
      {i.status !== 'new' && (
        <button className="ghost small" onClick={() => void decide(i, 'new')}>
          Undo ({i.status === 'want' && want === 'Follow' ? 'following' : i.status === 'pass' && pass === 'Hide' ? 'hidden' : i.status})
        </button>
      )}
    </div>
  );
}

function RaceRow({
  i,
  rank,
  index,
  focused,
  onFocus,
  decide,
}: {
  i: RadarItem;
  rank: number;
  index: number;
  focused: boolean;
  onFocus: () => void;
  decide: (i: RadarItem, s: RadarStatus) => Promise<void>;
}) {
  const r = i.race;
  return (
    <li data-i={index} onClick={onFocus} className={`radar-item radar-race${r?.nuked ? ' verdict-risky' : r?.tier === 'tracked' ? '' : ' verdict-caution'}${focused ? ' focused' : ''}`}>
      <div className="radar-head">
        <span className="radar-rank">#{rank}</span>
        <a href={i.url} target="_blank" rel="noreferrer" className="radar-name">
          {raceName(i)}
        </a>
        {r ? (
          <>
            <span className="radar-score" title="PortWatch VI score out of 100">
              <span className="radar-score-bar" style={{ width: `${Math.min(100, r.score)}%` }} />
              <span className="radar-score-n">{r.score}</span>
            </span>
            <span className="radar-verdict">{r.stage}</span>
            {r.fps > 0 && <span className="radar-verdict">{r.fps} fps</span>}
            {r.tier !== 'tracked' && <span className="radar-verdict caution">{r.tier}</span>}
            {r.private && <span className="radar-verdict">private code</span>}
            {r.nuked && <span className="radar-verdict risky">taken down</span>}
          </>
        ) : (
          <span className="radar-verdict">old search hit</span>
        )}
        {!r?.private && <span className="muted small">{i.repo}</span>}
      </div>
      {raceText(i) && <p className="radar-desc">{raceText(i)}</p>}
      {i.auditNote && <p className="muted small">{i.auditNote}</p>}
      <Actions i={i} decide={decide} want="Follow" pass="Hide" />
    </li>
  );
}
