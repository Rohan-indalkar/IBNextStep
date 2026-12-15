import { useNavigate } from 'react-router-dom';
import Logo from '../components/Logo';
import Button from '../components/Button';
import { useAuth, ROLE_HOME } from '../context/session';

export default function AccessDenied() {
  const navigate = useNavigate();
  const { isAuthenticated, role } = useAuth();

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 20,
        padding: 24,
        textAlign: 'center',
      }}
    >
      <Logo />
      <h1 style={{ fontSize: 26 }}>Access Denied</h1>
      <p style={{ color: 'var(--color-text-muted)', maxWidth: 420 }}>
        You don't have permission to view this page. If you think this is a mistake, contact your
        administrator.
      </p>
      <Button
        variant="primary"
        onClick={() =>
          navigate(isAuthenticated ? ROLE_HOME[role] || '/login' : '/login', { replace: true })
        }
      >
        {isAuthenticated ? 'Back to dashboard' : 'Back to login'}
      </Button>
    </div>
  );
}
