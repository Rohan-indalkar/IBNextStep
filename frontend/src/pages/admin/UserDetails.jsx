import { Admission } from './Institute';
import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import StatusBadge from '../../components/admin/StatusBadge';
import { ErrorState, CardSkeleton } from '../../components/admin/States';
import { ConfirmDialog } from '../../components/admin/Modal';
import UserFormModal from '../../components/admin/UserFormModal';
import Button from '../../components/Button';
import Toast from '../../components/Toast';
import useDepartmentOptions from '../../hooks/useDepartmentOptions';
import * as userApi from '../../api/userApi';
import { formatDate, initials, titleCase } from '../../utils/format';
import { IconChevronLeft, IconEdit, IconRefresh as IconResetKey } from '../../components/admin/icons';

const ROLE_ROUTES = { STUDENT: '/admin/students', TRAINER: '/admin/trainers', HR: '/admin/hr-users' };
const ROLE_LABELS = { STUDENT: 'Student', TRAINER: 'Trainer', HR: 'HR User' };

export default function UserDetails() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { departments } = useDepartmentOptions();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editOpen, setEditOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await userApi.getUserById(id);
      setUser(res.data.data);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const roleForBack = location.state?.role || user?.role;
  const backTo = ROLE_ROUTES[roleForBack] || '/admin/dashboard';
  const roleLabel = ROLE_LABELS[user?.role] || 'User';

  async function handleConfirm() {
    if (!confirmAction) return;
    setConfirmLoading(true);
    try {
      if (confirmAction.type === 'deactivate') {
        await userApi.deactivateUser(user.id);
        setToast({ type: 'success', message: `${roleLabel} deactivated.` });
      } else if (confirmAction.type === 'activate') {
        await userApi.activateUser(user.id);
        setToast({ type: 'success', message: `${roleLabel} activated.` });
      } else if (confirmAction.type === 'reset') {
        await userApi.resetUserPassword(user.id);
        setToast({ type: 'success', message: 'Temporary password emailed to user.' });
      }
      setConfirmAction(null);
      load();
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setConfirmLoading(false);
    }
  }

  if (loading) {
    return (
      <div>
        <div className="admin-skel" style={{ height: 20, width: 120, marginBottom: 20 }} />
        <CardSkeleton height={320} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="admin-card">
        <ErrorState error={error} onRetry={load} />
      </div>
    );
  }

  if (!user) return null;

  return (
    <div>
      <span className="admin-back-link" onClick={() => navigate(backTo)}>
        <IconChevronLeft width={14} height={14} /> Back to {ROLE_LABELS[user.role] || 'Users'}s
      </span>

      <div className="admin-detail-header">
        <div className="admin-detail-avatar">{initials(user.firstName, user.lastName)}</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 20, fontWeight: 800 }}>
            {user.firstName} {user.lastName}
          </div>
          <div style={{ fontSize: 13.5, color: 'var(--color-text-muted)' }}>{user.email}</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Button variant="outline" onClick={() => setEditOpen(true)}>
            <IconEdit width={14} height={14} /> Edit
          </Button>
          <Button variant="outline" onClick={() => setConfirmAction({ type: 'reset' })}>
            <IconResetKey width={14} height={14} /> Reset Password
          </Button>
          {user.status === 'ACTIVE' ? (
            <Button variant="primary" onClick={() => setConfirmAction({ type: 'deactivate' })}>
              Deactivate
            </Button>
          ) : (
            <Button variant="primary" onClick={() => setConfirmAction({ type: 'activate' })}>
              Activate
            </Button>
          )}
        </div>
      </div>

      <div className="admin-grid-2">
        <div className="admin-card">
          <div className="admin-card-head">
            <span className="admin-card-title">Account Information</span>
          </div>
          <div className="admin-card-body">
            <div className="admin-info-row">
              <span className="admin-info-label">Role</span>
              <span className="admin-info-value">
                <StatusBadge value={user.role} />
              </span>
            </div>
            <div className="admin-info-row">
              <span className="admin-info-label">Status</span>
              <span className="admin-info-value">
                <StatusBadge value={user.status} />
              </span>
            </div>
            {user.role === 'TRAINER' && (
              <div className="admin-info-row">
                <span className="admin-info-label">Trainer type</span>
                <span className="admin-info-value">
                  {user.trainerType ? titleCase(user.trainerType) : '—'}
                </span>
              </div>
            )}
            <div className="admin-info-row">
              <span className="admin-info-label">Department</span>
              <span className="admin-info-value">
                {departments.find((d) => d.id === user.departmentId)?.name || '—'}
              </span>
            </div>
            <div className="admin-info-row">
              <span className="admin-info-label">Joined</span>
              <span className="admin-info-value">{formatDate(user.createdAt)}</span>
            </div>
          </div>
        </div>

        <div className="admin-card">
          <div className="admin-card-head">
            <span className="admin-card-title">Contact</span>
          </div>
          <div className="admin-card-body">
            <div className="admin-info-row">
              <span className="admin-info-label">Email</span>
              <span className="admin-info-value">{user.email}</span>
            </div>
          </div>
        </div>
      </div>

      {user.role === 'STUDENT' && <Admission id={id} />}
      <UserFormModal
        open={editOpen}
        mode="edit"
        role={user.role}
        roleLabel={roleLabel}
        user={user}
        departments={departments}
        onClose={() => setEditOpen(false)}
        onSuccess={() => {
          setEditOpen(false);
          setToast({ type: 'success', message: `${roleLabel} updated.` });
          load();
        }}
      />

      <ConfirmDialog
        open={!!confirmAction}
        title={
          confirmAction?.type === 'deactivate'
            ? `Deactivate ${roleLabel}?`
            : confirmAction?.type === 'activate'
              ? `Activate ${roleLabel}?`
              : 'Reset password?'
        }
        description={
          confirmAction?.type === 'deactivate'
            ? `${user.firstName} will lose access immediately. This may be reversed later.`
            : confirmAction?.type === 'activate'
              ? `${user.firstName} will regain access to their account.`
              : `A new temporary password will be emailed to ${user.email}.`
        }
        confirmLabel={
          confirmAction?.type === 'deactivate'
            ? 'Deactivate'
            : confirmAction?.type === 'activate'
              ? 'Activate'
              : 'Send'
        }
        danger={confirmAction?.type === 'deactivate'}
        loading={confirmLoading}
        onConfirm={handleConfirm}
        onClose={() => setConfirmAction(null)}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
