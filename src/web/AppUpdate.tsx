import { useCallback, useEffect, useState } from 'react';
import type { AppUpdateStatus, UpdateBlocker } from '../shared/api';
import { bridge } from './bridge';

const blockerText: Record<UpdateBlocker, string> = {
  game: 'a game to close',
  setup: 'game setup to finish',
  sync: 'the game sync to finish',
  launch: 'a launch in progress',
  settings: 'settings to finish saving',
};

export function useAppUpdate() {
  const [status, setStatus] = useState<AppUpdateStatus>();
  const [dismissed, setDismissed] = useState<AppUpdateStatus['phase']>();
  const [manual, setManual] = useState(false);
  const refresh = useCallback(async () => {
    const next = await bridge?.appUpdateStatus();
    setStatus((prev) => JSON.stringify(prev) === JSON.stringify(next) ? prev : next);
  }, []);
  useEffect(() => {
    if (!bridge) return;
    const poll = () => {
      if (!document.hidden) void refresh().catch(() => {});
    };
    poll();
    const timer = setInterval(poll, 2_000);
    document.addEventListener('visibilitychange', poll);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', poll);
    };
  }, [refresh]);

  const check = () => {
    setManual(true);
    setDismissed(undefined);
    void bridge?.checkAppUpdate().then(refresh).catch(() => {});
  };
  const install = () => void bridge?.installAppUpdate().then(refresh).catch(() => {});
  const visible = status?.phase !== dismissed && (status?.phase !== 'current' || manual);
  return {
    status,
    check,
    banner: visible && status && (
      <AppUpdateBanner status={status} install={install} dismiss={() => setDismissed(status.phase)} />
    ),
  };
}

function AppUpdateBanner({ status, install, dismiss }: { status: AppUpdateStatus; install: () => void; dismiss: () => void }) {
  if (status.phase === 'idle') return null;
  const action = status.phase === 'ready' || status.phase === 'available';
  return (
    <div className="banner app-update">
      <div role="status">
        {status.phase === 'checking' && 'Checking for Recompendium updates…'}
        {status.phase === 'current' && 'Recompendium is up to date.'}
        {status.phase === 'downloading' && `Downloading Recompendium v${status.version}…`}
        {status.phase === 'installing' && 'Restarting Recompendium to install the update…'}
        {status.phase === 'error' && status.message}
        {status.phase === 'available' && <strong>New version available · Recompendium v{status.version}</strong>}
        {status.phase === 'ready' && (
          <>
            <strong>Update ready · Recompendium v{status.version}</strong>
            {status.blockers.length > 0 && <div>Waiting for {status.blockers.map((blocker) => blockerText[blocker]).join(', ')}.</div>}
            {status.message && <div>{status.message}</div>}
          </>
        )}
      </div>
      {action && (
        <a className="inline-link" href={status.releaseUrl} target="_blank" rel="noreferrer">
          {status.phase === 'ready' ? 'Release notes' : 'Open release page'}
        </a>
      )}
      {status.phase === 'ready' && <button disabled={status.blockers.length > 0} onClick={install}>Restart to install</button>}
      {(status.phase === 'error' || status.phase === 'current') && <button className="ghost" onClick={dismiss}>Dismiss</button>}
    </div>
  );
}
