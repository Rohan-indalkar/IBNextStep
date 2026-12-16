import { useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { IconDots, IconClose } from './icons';

export default function ActionMenu({ actions }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef(null);
  const panel = useRef(null);
  const id = useId();

  useLayoutEffect(() => {
    if (!open) return;
    const button = trigger.current;
    const menu = panel.current;
    function position() {
      const rect = button.getBoundingClientRect();
      const width = document.documentElement.clientWidth;
      const height = window.innerHeight;
      if (rect.bottom < 0 || rect.top > height || rect.right < 0 || rect.left > width) {
        setOpen(false);
        return;
      }
      const below = height - rect.bottom - 16;
      const above = rect.top - 16;
      const flip = below < menu.scrollHeight + 2 && above > below;
      menu.style.maxHeight = Math.max(44, flip ? above : below) + 'px';
      menu.style.left = Math.max(10, Math.min(width - 10, rect.right) - menu.offsetWidth) + 'px';
      menu.style.top = (flip ? rect.top - menu.offsetHeight - 6 : rect.bottom + 6) + 'px';
    }
    function dismiss(event) {
      if (!menu.contains(event.target) && !button.contains(event.target)) setOpen(false);
    }
    position();
    menu.querySelector('button')?.focus({ preventScroll: true });
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, true);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
      window.removeEventListener('resize', position);
      window.removeEventListener('scroll', position, true);
    };
  }, [open]);

  function close() {
    setOpen(false);
    trigger.current.focus({ preventScroll: true });
  }

  return (
    <div className="admin-action-menu-wrap" onKeyDown={(e) => {
      if (e.key === 'Escape' && open) close();
    }}>
      <button ref={trigger} type="button" className="admin-action-trigger"
        onClick={() => setOpen(!open)} aria-label="Actions" title="Actions"
        aria-expanded={open} aria-controls={open ? id : undefined}>
        <IconDots width={20} height={20} />
      </button>
      {open && createPortal(
        <div ref={panel} id={id} role="group" aria-label="Row actions" className="admin-action-menu">
          {actions.map((a) => (
            <button type="button" key={a.label} data-action={a.label}
              className={a.danger ? 'is-danger' : ''}
              onClick={() => { close(); a.onClick(); }}>
              <span aria-hidden="true">{a.icon || (a.danger && <IconClose />)}</span>
              {a.label}
            </button>
          ))}
        </div>, document.body)}
    </div>
  );
}
