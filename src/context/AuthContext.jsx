import { useState, useCallback } from 'react';
import { disconnectPush } from '../api/push';
import * as authApi from '../api/authApi';

import { AuthContext } from './session';
export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('ibns_token'));
  const [role, setRole] = useState(() => localStorage.getItem('ibns_role'));
  const [email, setEmail] = useState(() => localStorage.getItem('ibns_email'));
  const [mustChangePassword, setMustChangePassword] = useState(
    () => localStorage.getItem('ibns_must_change_password') === 'true',
  );

  // Called once verify-login-otp returns a real AuthResponse from the
  // backend. Nothing here is invented — token/role/email/mustChangePassword
  // are exactly the fields AuthResponse.java declares.
  const applySession = useCallback((authResponse) => {
    const { token: t, role: r, email: e, mustChangePassword: m } = authResponse;
    localStorage.setItem('ibns_token', t);
    localStorage.setItem('ibns_role', r);
    localStorage.setItem('ibns_email', e);
    localStorage.setItem('ibns_must_change_password', String(Boolean(m)));
    setToken(t);
    setRole(r);
    setEmail(e);
    setMustChangePassword(Boolean(m));
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem('ibns_token');
    localStorage.removeItem('ibns_role');
    localStorage.removeItem('ibns_email');
    localStorage.removeItem('ibns_must_change_password');
    setToken(null);
    setRole(null);
    setEmail(null);
    setMustChangePassword(false);
  }, []);

  const logout = useCallback(async () => {
    try {
      // Real backend logout call — best-effort. Even if it fails (e.g.
      // token already expired), we still clear local state below so the
      // user is never stuck unable to log out.
      await disconnectPush().catch(() => undefined);
      await authApi.logout();
    } catch {
      // intentionally swallowed — see comment above
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const value = {
    token,
    role,
    email,
    mustChangePassword,
    passwordUpdated: () => {
      setMustChangePassword(false);
      localStorage.setItem('ibns_must_change_password', 'false');
    },
    isAuthenticated: Boolean(token && ['ADMIN', 'STUDENT', 'HR', 'TRAINER'].includes(role)),
    applySession,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
