import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/session';

// Wrap any dashboard route with this. Backend authorization (via the JWT
// on every request) remains the real source of truth — this just avoids
// flashing a protected page's UI to a logged-out visitor.
export default function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return children;
}
