import { Navigate } from 'react-router-dom';
import { useAuth, ROLE_HOME } from '../context/session';

// Wrap "/" and "/login" with this so a user who's already authenticated
// (e.g. hits back or a bookmark) lands straight on their real dashboard
// instead of seeing the marketing/login screens again.
export default function PublicRoute({ children }) {
  const { isAuthenticated, role } = useAuth();

  if (isAuthenticated) {
    return <Navigate to={ROLE_HOME[role] || '/login'} replace />;
  }
  return children;
}
