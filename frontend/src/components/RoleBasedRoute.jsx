import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/session';

// Wrap a dashboard with this and pass allow={['ADMIN']} etc. — role comes
// only from what verify-login-otp actually returned, never assumed. A
// mismatch here mirrors what the backend would do with a 403, so a
// student hitting /admin/dashboard directly sees the same outcome as if
// their request had been rejected server-side.
export default function RoleBasedRoute({ allow, children }) {
  const { role } = useAuth();

  if (!allow.includes(role)) {
    return <Navigate to="/access-denied" replace />;
  }
  return children;
}
