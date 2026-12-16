import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/session';
import { title } from '../../utils/title';
import PageHeader from '../../components/admin/PageHeader';
import { ErrorState, CardSkeleton } from '../../components/admin/States';
import StatusBadge from '../../components/admin/StatusBadge';
import TwoFactorSettings from '../../components/TwoFactorSettings';
import Button from '../../components/Button';
import Toast from '../../components/Toast';
import * as profileApi from '../../api/profileApi';
import { formatDate, initials } from '../../utils/format';
import { IconEdit } from '../../components/admin/icons';

export default function Profile() {
  const { role } = useAuth();
  const base = '/' + role.toLowerCase();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [toast, setToast] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await profileApi.getMyProfile();
      setProfile(res.data.data);
      setFirstName(res.data.data.firstName || '');
      setLastName(res.data.data.lastName || '');
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setSaveError('');
    try {
      if (!firstName.trim() || !lastName.trim()) {
        setSaveError('Enter a first and last name.');
        return;
      }
      await profileApi.updateMyProfile({ firstName: firstName.trim(), lastName: lastName.trim() });
      window.dispatchEvent(
        new CustomEvent('profile-updated', {
          detail: { ...profile, firstName: firstName.trim(), lastName: lastName.trim() },
        }),
      );
      setEditing(false);
      setToast({ type: 'success', message: 'Profile updated.' });
      load();
    } catch (err) {
      setSaveError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <CardSkeleton height={280} />;
  }

  if (error) {
    return (
      <div className="admin-card">
        <ErrorState error={error} onRetry={load} />
      </div>
    );
  }

  if (!profile) return <p>Profile unavailable.</p>;

  return (
    <div>
      <PageHeader title="Profile" subtitle="Your account information." />

      <div className="panel profileBanner">
        <div className="admin-detail-avatar">{initials(profile.firstName, profile.lastName)}</div>
        <div className="identity">
          <div style={{ fontSize: 20, fontWeight: 800 }}>
            {profile.firstName} {profile.lastName}
          </div>
          <div style={{ fontSize: 13.5, color: 'var(--color-text-muted)' }}>{profile.email}</div>
        </div>
        {!editing && (
          <Button variant="outline" onClick={() => setEditing(true)}>
            <IconEdit width={16} height={16} /> Edit profile
          </Button>
        )}
      </div>

      <div className="profileLayout">
        <div className="admin-card">
          <div className="admin-card-head">
            <span className="admin-card-title">{editing ? 'Edit Profile' : 'Account Information'}</span>
          </div>
          <div className="admin-card-body">
            {editing ? (
              <form onSubmit={handleSave}>
                {saveError && (
                  <p className="error-text" style={{ marginBottom: 12 }}>
                    {saveError}
                  </p>
                )}
                <div className="admin-form-grid">
                  <div className="field">
                    <label htmlFor="pFirstName">First name</label>
                    <input
                      id="pFirstName"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="pLastName">Last name</label>
                    <input
                      id="pLastName"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
                  <Button variant="primary" type="submit" disabled={saving}>
                    {saving ? 'Saving…' : 'Save changes'}
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setFirstName(profile.firstName);
                      setLastName(profile.lastName);
                      setSaveError('');
                      setEditing(false);
                    }}
                    disabled={saving}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            ) : (
              <>
                <div className="admin-info-row">
                  <span className="admin-info-label">Email</span>
                  <span className="admin-info-value">{profile.email}</span>
                </div>
                <div className="admin-info-row">
                  <span className="admin-info-label">Role</span>
                  <span className="admin-info-value">
                    <StatusBadge value={profile.role} />
                  </span>
                </div>
                <div className="admin-info-row">
                  <span className="admin-info-label">Status</span>
                  <span className="admin-info-value">
                    <StatusBadge value={profile.status} />
                  </span>
                </div>
                {profile.trainerType && (
                  <div className="admin-info-row">
                    <span className="admin-info-label">Specialization</span>
                    <strong>{title(profile.trainerType.toLowerCase())}</strong>
                  </div>
                )}
                <div className="admin-info-row">
                  <span className="admin-info-label">Joined</span>
                  <span className="admin-info-value">{formatDate(profile.createdAt)}</span>
                </div>
              </>
            )}
          </div>
        </div>

        <section className="panel stack profileLinks">
          <h2>My workspace</h2>
          <Link className="shortcut" to={base + '/dashboard'}>
            Dashboard <span>&rarr;</span>
          </Link>
          <Link className="shortcut" to={base + '/work/notifications'}>
            My inbox <span>&rarr;</span>
          </Link>
          <Link className="shortcut" to={base + '/settings'}>
            Appearance &amp; security <span>&rarr;</span>
          </Link>
          {role === 'TRAINER' && (
            <Link className="shortcut" to={base + '/work/batches'}>
              My batches <span>&rarr;</span>
            </Link>
          )}
          {role === 'STUDENT' && (
            <Link className="shortcut" to={base + '/work/resume'}>
              My resume <span>&rarr;</span>
            </Link>
          )}
        </section>
      </div>
      <TwoFactorSettings
        enabled={profile.twoFactorEnabled}
        onSaved={(updated) => {
          setProfile(updated);
          setToast({ type: 'success', message: updated.twoFactorEnabled
            ? 'Two-factor authentication enabled.' : 'Two-factor authentication disabled.' });
        }}
      />
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
