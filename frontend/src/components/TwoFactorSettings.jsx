import { useState } from 'react';
import { setTwoFactor } from '../api/profileApi';
import Button from './Button';
import PasswordField from './PasswordField';

export default function TwoFactorSettings({ enabled, onSaved }) {
  const [editing, setEditing] = useState(false);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const action = enabled ? 'Disable' : 'Enable';

  function close() {
    setPassword('');
    setError('');
    setEditing(false);
  }

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await setTwoFactor(!enabled, password);
      onSaved(response.data.data);
      close();
    } catch (err) {
      setError(err.message || 'Unable to update login security. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel stack" aria-labelledby="two-factor-title" style={{ marginTop: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <h2 id="two-factor-title">Two-factor authentication</h2>
        <strong style={{ color: 'var(--color-text-muted)' }}>{enabled ? 'On' : 'Off'}</strong>
      </div>
      <p>
        {enabled
          ? 'After you enter your password, we send a one-time code to your email.'
          : 'You sign in with your email and password. Enable 2FA to require an email code too.'}
      </p>
      {editing ? (
        <form onSubmit={save} className="stack" style={{ maxWidth: 440 }}>
          <PasswordField
            id="two-factor-password"
            label="Confirm your current password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
          />
          {error && <p role="alert" className="error-text">{error}</p>}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <Button type="submit" disabled={busy || !password}>
              {busy ? 'Saving...' : 'Confirm and ' + action.toLowerCase()}
            </Button>
            <Button variant="outline" disabled={busy} onClick={close}>Cancel</Button>
          </div>
        </form>
      ) : (
        <div>
          <Button variant={enabled ? 'outline' : 'primary'} onClick={() => setEditing(true)}>
            {action} 2FA
          </Button>
        </div>
      )}
    </section>
  );
}
