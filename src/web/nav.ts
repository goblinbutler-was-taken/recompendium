import { useEffect } from 'react';

export type Dir = 'up' | 'down' | 'left' | 'right';

const FOCUSABLE = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** The topmost open dialog, or the page. Navigation never escapes an open dialog. */
function scope(): ParentNode {
  const dialogs = document.querySelectorAll<HTMLElement>('[data-nav-scope]');
  return dialogs[dialogs.length - 1] ?? document;
}

function visible(el: HTMLElement): boolean {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
}

/** Move focus to the nearest focusable element in `dir` (simple spatial navigation). */
export function moveFocus(dir: Dir): void {
  const items = [...scope().querySelectorAll<HTMLElement>(FOCUSABLE)].filter(visible);
  if (!items.length) return;
  const current = document.activeElement as HTMLElement | null;
  if (!current || !items.includes(current)) {
    // Nothing focused yet: start on the selected game in the list rather than the toolbar.
    (items.find((el) => el.matches('.game-row.selected')) ?? items.find((el) => el.classList.contains('game-row')) ?? items[0]!).focus();
    return;
  }
  const c = current.getBoundingClientRect();
  const cx = c.left + c.width / 2;
  const cy = c.top + c.height / 2;
  let best: HTMLElement | null = null;
  let bestScore = Infinity;
  for (const el of items) {
    if (el === current) continue;
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const dx = x - cx;
    const dy = y - cy;
    const main = dir === 'left' ? -dx : dir === 'right' ? dx : dir === 'up' ? -dy : dy;
    if (main <= 4) continue;
    const cross = dir === 'left' || dir === 'right' ? Math.abs(dy) : Math.abs(dx);
    const score = main + cross * 2.5;
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }
  if (best) {
    best.focus();
    best.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  }
}

const isTextEntry = (el: Element | null) =>
  !!el && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !['checkbox', 'radio', 'button'].includes((el as HTMLInputElement).type)) || el.tagName === 'SELECT');

export interface NavHandlers {
  back: () => void;
  prevTab?: () => void;
  nextTab?: () => void;
  /** Switch launcher page: LT / RT, or [ / ] */
  prevPage?: () => void;
  nextPage?: () => void;
  menu?: () => void;
}

/** Keyboard arrows + Xbox controller (standard mapping) navigation. */
export function useNavigation(handlers: NavHandlers): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const map: Record<string, Dir> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
      const dir = map[e.key];
      if (dir && !isTextEntry(document.activeElement)) {
        e.preventDefault();
        moveFocus(dir);
      } else if (e.key === 'Escape') {
        handlers.back();
      } else if ((e.key === '[' || e.key === ']') && !isTextEntry(document.activeElement)) {
        (e.key === '[' ? handlers.prevPage : handlers.nextPage)?.();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handlers]);

  useEffect(() => {
    let frame = 0;
    const prev: boolean[] = [];
    const heldSince: Record<number, number> = {};
    const lastRepeat: Record<number, number> = {};
    const DPAD: Record<number, Dir> = { 12: 'up', 13: 'down', 14: 'left', 15: 'right' };

    const press = (i: number) => {
      // Controller mode (hidden cursor, button hints) only once the pad is actually used; any mouse movement ends it.
      document.body.classList.add('gamepad');
      const dir = DPAD[i];
      if (dir) return moveFocus(dir);
      if (i === 0) (document.activeElement as HTMLElement | null)?.click(); // A
      if (i === 1) handlers.back(); // B
      if (i === 4) handlers.prevTab?.(); // LB
      if (i === 5) handlers.nextTab?.(); // RB
      if (i === 6) handlers.prevPage?.(); // LT
      if (i === 7) handlers.nextPage?.(); // RT
      if (i === 9 || i === 3) handlers.menu?.(); // Start / Y
    };

    const tick = (t: number) => {
      // Browsers hand controller input to any visible page, even one in the background. Only act on it while the
      // launcher window itself has focus, so playing a game never clicks or switches anything here.
      const focused = document.hasFocus();
      const pad = [...(navigator.getGamepads?.() ?? [])].find((p) => p?.connected);
      if (pad) {
        // Fold the left stick into the d-pad buttons.
        const [ax = 0, ay = 0] = pad.axes;
        const pressed = pad.buttons.map((b) => b.pressed);
        if (ay < -0.5) pressed[12] = true;
        if (ay > 0.5) pressed[13] = true;
        if (ax < -0.5) pressed[14] = true;
        if (ax > 0.5) pressed[15] = true;
        // Unfocused: only track what's held, so a button still down when you come back doesn't fire.
        if (!focused) pressed.forEach((down, i) => (prev[i] = down));
        else pressed.forEach((down, i) => {
          if (down && !prev[i]) {
            heldSince[i] = t;
            lastRepeat[i] = t;
            press(i);
          } else if (down && DPAD[i] && t - heldSince[i]! > 400 && t - lastRepeat[i]! > 120) {
            lastRepeat[i] = t; // hold to repeat directions
            press(i);
          }
          prev[i] = down;
        });
      }
      frame = requestAnimationFrame(tick);
    };
    const onMouse = () => document.body.classList.remove('gamepad');
    window.addEventListener('mousemove', onMouse);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('mousemove', onMouse);
    };
  }, [handlers]);
}
