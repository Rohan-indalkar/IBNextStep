import { createContext, useContext } from 'react';
export const AuthContext = createContext(null);

// Role -> dashboard path, using the exact enum values from Role.java
// (ADMIN, HR, TRAINER, STUDENT) — never guessed, never lowercased.
export const ROLE_HOME = {
  ADMIN: '/admin/dashboard',
  HR: '/hr/dashboard',
  TRAINER: '/trainer/dashboard',
  STUDENT: '/student/dashboard',
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
