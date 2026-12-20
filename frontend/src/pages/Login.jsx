import InstallApp from '../components/InstallApp';
import { waitForServer } from '../api/axiosInstance';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

import { Journey } from '../components/Journey';
import Logo from '../components/Logo';
import Button from '../components/Button';
import PasswordField from '../components/PasswordField';
import Toast from '../components/Toast';
import { useAuth, ROLE_HOME } from '../context/session';
import * as authApi from '../api/authApi';
import '../styles/login.css';

export default function Login() {
  const { applySession } = useAuth();

  const [mode, setMode] = useState('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotOtp, setForgotOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [waiting, setWaiting] = useState(false);
  useEffect(() => { waitForServer().catch(() => {}); }, []);

  async function ensureReady() {
    setWaiting(true);
    try {
      await waitForServer();
    } finally {
      setWaiting(false);
    }
  }

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  function showToast(type, message) {
    setToast({ type, message });
  }

  function completeLogin(authResponse) {
    if (!authResponse?.token || !ROLE_HOME[authResponse.role])
      throw Error('The server returned an incomplete session. Please sign in again.');
    applySession(authResponse);
    showToast('success', 'Login successful.');
  }

  async function handlePasswordSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await ensureReady();
      const res = await authApi.login({ email: email.trim(), password });
      setPassword('');
      if (res.data.data?.token) {
        completeLogin(res.data.data);
        return;
      }
      if (!res.data.data?.otpRequired)
        throw Error('Sign-in could not be completed. Please try again.');
      setEmail(res.data.data.email || email.trim());
      setOtp('');
      showToast('success', res.data.message || 'OTP sent to your registered email.');
      setMode('otp');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleOtpSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await authApi.verifyLoginOtp({ email, otp });
      completeLogin(res.data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotEmailSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await ensureReady();
      const res = await authApi.forgotPassword({ email: forgotEmail });
      showToast('success', res.data.message || 'OTP sent to your registered email.');
      setMode('forgot-reset');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotResetSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await authApi.resetPassword({ email: forgotEmail, otp: forgotOtp, newPassword });
      showToast('success', res.data.message || 'Password reset successful. Please log in.');
      setEmail(forgotEmail);
      setPassword('');
      setForgotOtp('');
      setNewPassword('');
      setMode('password');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="two-col">
      <Toast toast={toast} onDismiss={() => setToast(null)} />

      <div className="login-side">
        <Journey />
        <motion.h2
          className="login-quote"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15 }}
        >
          Your path to placement
        </motion.h2>
        <motion.p
          className="login-sub"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.3 }}
        >
          Practice, feedback and applications in one workspace.
        </motion.p>
      </div>

      <div className="login-form-side">
        <motion.div
          className="login-card"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >
          <a href="/">
            <Logo />
          </a>
          {waiting && (
            <p role="status" style={{ marginBlock: 16, color: 'var(--color-text-muted)' }}>
              The server is waking up. This may take a few minutes. Keep this page open to continue automatically.
            </p>
          )}
          <AnimatePresence mode="wait">
            {mode === 'password' && (
              <motion.form
                key="password"
                onSubmit={handlePasswordSubmit}
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.2 }}
              >
                <h1 style={{ fontSize: 24, marginBottom: 4 }}>Welcome back</h1>
                <p style={{ color: 'var(--color-text-muted)', marginBottom: 24 }}>
                  Use your institute account. New students can request access from their administrator.
                </p>

                <div className="field">
                  <label htmlFor="email">Email</label>
                  <input
                    id="email"
                    type="email"
                    autoComplete="username"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                </div>
                <PasswordField
                  id="password"
                  label="Password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                />

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 20 }}>
                  <button
                    type="button"
                    disabled={loading}
                    className="link-btn"
                    onClick={() => {
                      setError('');
                      setForgotEmail(email);
                      setMode('forgot-email');
                    }}
                  >
                    Forgot Password?
                  </button>
                </div>

                {error && (
                  <p className="error-text" style={{ marginBottom: 16 }}>
                    {error}
                  </p>
                )}

                <Button type="submit" busy={loading} variant="primary" disabled={loading} style={{ width: '100%' }}>
                  {waiting ? 'Connecting...' : loading ? 'Logging in…' : 'Login'}
                </Button>

                <InstallApp place="login" />
                {/* No backend /register endpoint exists — Register link intentionally omitted, per spec §2. */}
              </motion.form>
            )}

            {mode === 'otp' && (
              <motion.form
                key="otp"
                onSubmit={handleOtpSubmit}
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.2 }}
              >
                <h1 style={{ fontSize: 24, marginBottom: 4 }}>Verify your email</h1>
                <p style={{ color: 'var(--color-text-muted)', marginBottom: 24 }}>
                  Enter the OTP sent to <strong>{email}</strong>
                </p>

                <div className="field">
                  <label htmlFor="otp">One-time code</label>
                  <input
                    id="otp"
                    type="text"
                    inputMode="numeric"
                    required
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="Enter OTP"
                  />
                </div>

                {error && (
                  <p className="error-text" style={{ marginBottom: 16 }}>
                    {error}
                  </p>
                )}

                <Button
                  type="submit" busy={loading}
                  variant="primary"
                  disabled={loading}
                  style={{ width: '100%', marginBottom: 12 }}
                >
                  {loading ? 'Verifying…' : 'Verify & continue'}
                </Button>
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => {
                    setError('');
                    setMode('password');
                  }}
                >
                  ← Back to login
                </button>
              </motion.form>
            )}

            {mode === 'forgot-email' && (
              <motion.form
                key="forgot-email"
                onSubmit={handleForgotEmailSubmit}
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.2 }}
              >
                <h1 style={{ fontSize: 24, marginBottom: 4 }}>Reset your password</h1>
                <p style={{ color: 'var(--color-text-muted)', marginBottom: 24 }}>
                  We'll email you a one-time code to reset it.
                </p>

                <div className="field">
                  <label htmlFor="forgotEmail">Email</label>
                  <input
                    id="forgotEmail"
                    type="email"
                    required
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                </div>

                {error && (
                  <p className="error-text" style={{ marginBottom: 16 }}>
                    {error}
                  </p>
                )}

                <Button
                  type="submit" busy={loading}
                  variant="primary"
                  disabled={loading}
                  style={{ width: '100%', marginBottom: 12 }}
                >
                  {waiting ? 'Connecting...' : loading ? 'Sending…' : 'Send OTP'}
                </Button>
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => {
                    setError('');
                    setMode('password');
                  }}
                >
                  ← Back to login
                </button>
              </motion.form>
            )}

            {mode === 'forgot-reset' && (
              <motion.form
                key="forgot-reset"
                onSubmit={handleForgotResetSubmit}
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.2 }}
              >
                <h1 style={{ fontSize: 24, marginBottom: 4 }}>Enter new password</h1>
                <p style={{ color: 'var(--color-text-muted)', marginBottom: 24 }}>
                  Check <strong>{forgotEmail}</strong> for the code.
                </p>

                <div className="field">
                  <label htmlFor="forgotOtp">One-time code</label>
                  <input
                    id="forgotOtp"
                    type="text"
                    inputMode="numeric"
                    required
                    value={forgotOtp}
                    onChange={(e) => setForgotOtp(e.target.value)}
                    placeholder="Enter OTP"
                  />
                </div>
                <PasswordField
                  id="newPassword"
                  label="New password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 8 characters"
                />

                {error && (
                  <p className="error-text" style={{ marginBottom: 16 }}>
                    {error}
                  </p>
                )}

                <Button
                  type="submit" busy={loading}
                  variant="primary"
                  disabled={loading}
                  style={{ width: '100%', marginBottom: 12 }}
                >
                  {loading ? 'Resetting…' : 'Reset password'}
                </Button>
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => {
                    setError('');
                    setMode('forgot-email');
                  }}
                >
                  ← Back
                </button>
              </motion.form>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  );
}
