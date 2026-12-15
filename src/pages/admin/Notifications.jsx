import { useCallback, useEffect, useState } from 'react';
import PageHeader from '../../components/admin/PageHeader';
import { ErrorState, EmptyState, CardSkeleton } from '../../components/admin/States';
import Modal from '../../components/admin/Modal';
import Button from '../../components/Button';
import Toast from '../../components/Toast';
import * as notificationApi from '../../api/notificationApi';
import { formatDateTime } from '../../utils/format';
import { IconPlus, IconInbox } from '../../components/admin/icons';

function ComposeModal({ open, onClose, onSuccess }) {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [audience, setAudience] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setTitle('');
      setMessage('');
      setAudience('');
      setError('');
    }
  }, [open]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await notificationApi.composeNotification({ title, message, audience: audience || null });
      onSuccess();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Send Notification"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Sending…' : 'Send'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit}>
        {error && <p className="error-text" style={{ marginBottom: 12 }}>{error}</p>}
        <div className="field">
          <label htmlFor="notifTitle">Title</label>
          <input id="notifTitle" required value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="notifMessage">Message</label>
          <textarea id="notifMessage" rows={4} required value={message} onChange={(e) => setMessage(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="notifAudience">Audience</label>
          <select id="notifAudience" value={audience} onChange={(e) => setAudience(e.target.value)}>
            <option value="">All users</option>
            <option value="STUDENT">Students</option>
            <option value="TRAINER">Trainers</option>
            <option value="HR">HR</option>
            <option value="ADMIN">Admins</option>
          </select>
        </div>
      </form>
    </Modal>
  );
}

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [composeOpen, setComposeOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await notificationApi.getMyNotifications({ page: 0, size: 30 });
      setNotifications(res.data.data.content || []);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleMarkRead(id) {
    try {
      await notificationApi.markNotificationRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    }
  }

  return (
    <div>
      <PageHeader
        title="Notifications"
        subtitle="Broadcast announcements to students, trainers, or HR, and review your own inbox."
        actions={
          <Button variant="primary" onClick={() => setComposeOpen(true)}>
            <IconPlus width={15} height={15} /> Send Notification
          </Button>
        }
      />

      <div className="admin-card">
        <div className="admin-card-head">
          <span className="admin-card-title">Your Inbox</span>
        </div>
        {loading ? (
          <div className="admin-card-body">
            <CardSkeleton height={240} />
          </div>
        ) : error ? (
          <ErrorState error={error} onRetry={load} />
        ) : notifications.length === 0 ? (
          <EmptyState title="No notifications" description="You're all caught up." icon={<IconInbox width={22} height={22} />} />
        ) : (
          <div>
            {notifications.map((n) => (
              <div
                key={n.id}
                className="admin-info-row"
                style={{ alignItems: 'flex-start', padding: '14px 20px', cursor: n.read ? 'default' : 'pointer' }}
                onClick={() => !n.read && handleMarkRead(n.id)}
              >
                <div style={{ display: 'flex', gap: 10 }}>
                  <span className={`admin-notif-dot${n.read ? ' is-read' : ''}`} style={{ marginTop: 6 }} />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{n.title}</div>
                    <div style={{ fontSize: 13, color: 'var(--color-text-muted)', margin: '2px 0' }}>{n.message}</div>
                  </div>
                </div>
                <span style={{ fontSize: 12, color: 'var(--color-text-muted)', whiteSpace: 'nowrap' }}>{formatDateTime(n.createdAt)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <ComposeModal
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        onSuccess={() => {
          setComposeOpen(false);
          setToast({ type: 'success', message: 'Notification sent.' });
          load();
        }}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
