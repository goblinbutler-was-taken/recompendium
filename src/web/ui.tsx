import { useEffect, useRef, type ReactNode } from 'react';
import { primaryConsole } from '../shared/consoles';

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const el = ref.current;
    const first =
      el?.querySelector<HTMLElement>('[data-autofocus]:not(:disabled)') ??
      el?.querySelector<HTMLElement>('.dialog-body :is(button, input, textarea, select, a[href]):not(:disabled)') ??
      el?.querySelector<HTMLElement>('button');
    first?.focus();
    return () => opener?.focus();
  }, []);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`dialog${wide ? ' wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} data-nav-scope ref={ref}>
        <header className="dialog-head">
          <h2>{title}</h2>
          <button className="ghost" onClick={onClose} aria-label="Close">
            Close <kbd>B</kbd>
          </button>
        </header>
        <div className="dialog-body">{children}</div>
      </div>
    </div>
  );
}

export function artUrl(view: { game: { slug: string }; artStamp: number }, kind: 'cover' | 'snap'): string {
  return `/api/games/${encodeURIComponent(view.game.slug)}/art/${kind}?v=${view.artStamp}`;
}

export function formatAgo(iso?: string): string {
  if (!iso) return 'Never played';
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return 'Played just now';
  if (s < 3600) return `Played ${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `Played ${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 30) return `Played ${Math.floor(s / 86400)}d ago`;
  return `Played ${new Date(iso).toLocaleDateString()}`;
}

export function formatDuration(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  if (h) return `${h}h ${m}m`;
  if (m) return `${m}m`;
  return `${Math.floor(totalSeconds)}s`;
}

export function formatClock(sinceIso: string, now: number): string {
  const s = Math.max(0, Math.floor((now - new Date(sinceIso).getTime()) / 1000));
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
}

/** What the Play button says: a game that's built but has an update to apply isn't waiting for its first setup. */
export const playLabel = (v: { needsSetup: boolean; setupAgain: boolean }) => (!v.needsSetup ? 'Play' : v.setupAgain ? 'Update build' : 'Set up');

/** The toast after Play: the game started, or its one-time setup did (and where to watch it). */
export function launchedMessage(title: string, r: { setup?: boolean; windowed?: boolean }): string {
  if (!r.setup) return `Launched ${title}`;
  return `${title}: one-time setup started. ${r.windowed ? 'Its progress is in the console window that just opened' : 'Its own window shows how it goes'}; you'll get a message here when it ends.`;
}

/** The toast when a setup run ends: what happened and what to do next. */
export function setupEndedMessage(title: string, s: { code: number | null; windowed: boolean }): { msg: string; kind: 'ok' | 'error' } {
  if (s.code === 0) return { msg: `${title}: setup finished. Press Play to start the game.`, kind: 'ok' };
  if (s.code === null) return { msg: `${title}: setup was closed before it finished. Press Play to run it again.`, kind: 'error' };
  return {
    msg: `${title}: setup failed (exit code ${s.code}).${s.windowed ? ' Its window stays open with the reason.' : ''} Press Play to try again once it's fixed.`,
    kind: 'error',
  };
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(2)} GB`;
}

const CONSOLE_HUES: Record<string, number> = { N64: 140, GCN: 265, PS2: 220, X360: 100, GBA: 300, PS1: 0, SNES: 30, PC: 190 };
export function consoleHue(value: string): number {
  const c = primaryConsole(value);
  return CONSOLE_HUES[c.toUpperCase()] ?? [...c].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 360, 7);
}
