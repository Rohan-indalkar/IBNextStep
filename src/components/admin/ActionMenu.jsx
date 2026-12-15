import { useEffect, useRef, useState } from 'react';
import { IconDots } from './icons';

// actions: [{ label, icon, danger, onClick }]
export default function ActionMenu({ actions }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    function onDocClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  return (
    <div className="admin-action-menu-wrap" ref={ref}>
      <button className="admin-action-trigger" onClick={() => setOpen((o) => !o)} aria-label="Actions">
        <IconDots width={16} height={16} />
      </button>
      {open && (
        <div className="admin-action-menu">
          {actions.map((a) => (
            <button
              key={a.label}
              className={a.danger ? 'is-danger' : ''}
              onClick={() => {
                setOpen(false);
                a.onClick();
              }}
            >
              {a.icon}
              {a.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
