import { useEffect, useState } from 'react';
import Modal from './Modal';
import Button from '../Button';
import { SearchInput } from './Toolbar';
import { initials } from '../../utils/format';

// users: [{id, firstName, lastName, email}]
// multi: boolean — multi-select (checkboxes) vs single-select (radio)
export default function UserPickerModal({ open, title, users, initialSelectedIds = [], multi = true, loading, submitting, onClose, onConfirm }) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(new Set(initialSelectedIds));

  useEffect(() => {
    if (open) setSelected(new Set(initialSelectedIds));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const filtered = users.filter((u) => {
    const q = query.toLowerCase();
    return !q || `${u.firstName} ${u.lastName} ${u.email}`.toLowerCase().includes(q);
  });

  function toggle(id) {
    if (multi) {
      setSelected((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      });
    } else {
      setSelected(new Set([id]));
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      wide
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button variant="primary" onClick={() => onConfirm(Array.from(selected))} disabled={submitting || selected.size === 0}>
            {submitting ? 'Saving…' : 'Confirm'}
          </Button>
        </>
      }
    >
      <SearchInput value={query} onChange={setQuery} placeholder="Search by name or email…" />
      <div style={{ marginTop: 14, maxHeight: 360, overflowY: 'auto' }}>
        {loading ? (
          <p style={{ fontSize: 13.5, color: 'var(--color-text-muted)' }}>Loading…</p>
        ) : filtered.length === 0 ? (
          <p style={{ fontSize: 13.5, color: 'var(--color-text-muted)' }}>No matches.</p>
        ) : (
          filtered.map((u) => (
            <label
              key={u.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '9px 4px',
                borderBottom: '1px solid var(--color-border)',
                cursor: 'pointer',
              }}
            >
              <input type={multi ? 'checkbox' : 'radio'} checked={selected.has(u.id)} onChange={() => toggle(u.id)} />
              <span className="admin-row-avatar">{initials(u.firstName, u.lastName)}</span>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 700 }}>
                  {u.firstName} {u.lastName}
                </div>
                <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>{u.email}</div>
              </div>
            </label>
          ))
        )}
      </div>
      {multi && <p className="hint-text" style={{ marginTop: 10 }}>{selected.size} selected</p>}
    </Modal>
  );
}
