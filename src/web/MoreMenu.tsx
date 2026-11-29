import { useEffect, useRef, useState } from 'react';

export interface MenuItem {
  label: string;
  title?: string;
  disabled?: boolean;
  onClick: () => void;
}

/** A "More" button with a short menu of the less-used actions, so the header keeps only what you use most. */
export function MoreMenu({ items }: { items: MenuItem[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    // Gamepad / keyboard: the first item gets focus.
    ref.current?.querySelector<HTMLElement>('.menu button')?.focus();
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);
  return (
    <div className="more" ref={ref}>
      <button aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)} title="More actions">
        More ▾
      </button>
      {open && (
        <div className="menu" role="menu">
          {items.map((i) => (
            <button
              key={i.label}
              role="menuitem"
              title={i.title}
              disabled={i.disabled}
              onClick={() => {
                setOpen(false);
                i.onClick();
              }}
            >
              {i.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
