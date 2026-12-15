import { useState } from 'react';
import Appearance from '../../components/Appearance';
import PageHeader from '../../components/admin/PageHeader';
import Button from '../../components/Button';
import PasswordField from '../../components/PasswordField';
import Toast from '../../components/Toast';
import * as profileApi from '../../api/profileApi';
import { IconLock } from '../../components/admin/icons';

// Only password change is backend-supported (ProfileController.changePassword).
// No fake notification-preference or theme toggles are added here — the
// spec is explicit that unsupported settings must not be invented.
import { useAuth } from '../../context/session';
export default function Settings() {
  const { passwordUpdated } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (newPassword !== confirmPassword) {
      setError("New password and confirmation don't match.");
      return;
    }
    setSubmitting(true);
    try {
      await profileApi.changeMyPassword({ currentPassword, newPassword });
      passwordUpdated();
      setToast({ type: 'success', message: 'Password changed successfully.' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <PageHeader title="Settings" subtitle="Personalize your workspace and manage account security." />

      <Appearance />
      <div className="admin-card admin-mt-16">
        <div className="admin-card-head">
          <span className="admin-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <IconLock width={16} height={16} /> Change Password
          </span>
        </div>
        <div className="admin-card-body">
          <form onSubmit={handleSubmit}>
            {error && (
              <p className="error-text" style={{ marginBottom: 12 }}>
                {error}
              </p>
            )}
            <PasswordField
              id="currentPassword"
              label="Current password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
            <PasswordField
              id="newPassword"
              label="New password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
              required
            />
            <PasswordField
              id="confirmPassword"
              label="Confirm new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              required
            />
            <Button variant="primary" type="submit" disabled={submitting} style={{ marginTop: 6 }}>
              {submitting ? 'Updating…' : 'Update Password'}
            </Button>
          </form>
        </div>
      </div>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
