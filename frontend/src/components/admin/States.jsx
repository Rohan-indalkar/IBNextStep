import { IconInbox, IconWifiOff, IconAlert, IconLock, IconRefresh } from './icons';
import Button from '../Button';

export function EmptyState({ title = 'No data found', description, actionLabel, onAction, icon }) {
  return (
    <div className="admin-state">
      <div className="admin-state-icon">{icon || <IconInbox width={24} height={24} />}</div>
      <div className="admin-state-title">{title}</div>
      {description && <div className="admin-state-desc">{description}</div>}
      {actionLabel && onAction && (
        <div style={{ marginTop: 6 }}>
          <Button variant="primary" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
}

// Normalizes an axios/error-interceptor error into a friendly admin-panel
// message per §37 of the brief (401/403/404/400-422/409/500/network).
function resolveErrorState(error) {
  const status = error?.response?.status ?? error?.status;
  if (!status) {
    return {
      title: 'Unable to connect to the server.',
      description: 'Check your internet connection and try again.',
      icon: <IconWifiOff width={22} height={22} />,
    };
  }
  if (status === 403) {
    return {
      title: 'Access denied',
      description: "You don't have permission to view this data.",
      icon: <IconLock width={22} height={22} />,
    };
  }
  if (status === 404) {
    return {
      title: 'Not found',
      description: "The resource you're looking for doesn't exist.",
      icon: <IconAlert width={22} height={22} />,
    };
  }
  if (status === 409) {
    return {
      title: 'Conflict',
      description: error?.message || 'This action conflicts with existing data.',
      icon: <IconAlert width={22} height={22} />,
    };
  }
  if (status === 400 || status === 422) {
    return {
      title: 'Invalid request',
      description: error?.message || 'Please check the submitted data and try again.',
      icon: <IconAlert width={22} height={22} />,
    };
  }
  if (status >= 500) {
    return {
      title: 'Server error',
      description: 'Something went wrong on our end. Please try again shortly.',
      icon: <IconAlert width={22} height={22} />,
    };
  }
  return {
    title: 'Something went wrong',
    description: error?.message || 'Please try again.',
    icon: <IconAlert width={22} height={22} />,
  };
}

export function ErrorState({ error, onRetry }) {
  const { title, description, icon } = resolveErrorState(error);
  return (
    <div className="admin-state">
      <div className="admin-state-icon">{icon}</div>
      <div className="admin-state-title">{title}</div>
      <div className="admin-state-desc">{description}</div>
      {onRetry && (
        <div style={{ marginTop: 6 }}>
          <Button variant="outline" onClick={onRetry}>
            <IconRefresh width={15} height={15} /> Retry
          </Button>
        </div>
      )}
    </div>
  );
}

export function TableSkeleton({ rows = 6, cols = 5 }) {
  return (
    <div style={{ padding: '4px 20px 20px' }}>
      {Array.from({ length: rows }).map((_, r) => (
        <div
          key={r}
          style={{
            display: 'flex',
            gap: 16,
            padding: '12px 0',
            borderBottom: '1px solid var(--color-border)',
          }}
        >
          {Array.from({ length: cols }).map((__, c) => (
            <div key={c} className="admin-skel" style={{ height: 14, flex: c === 0 ? 2 : 1 }} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function KpiSkeleton({ count = 4 }) {
  return (
    <div className="admin-kpi-grid">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="admin-kpi-card">
          <div style={{ width: '100%' }}>
            <div className="admin-skel" style={{ height: 12, width: '60%', marginBottom: 10 }} />
            <div className="admin-skel" style={{ height: 24, width: '40%' }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function CardSkeleton({ height = 220 }) {
  return (
    <div className="admin-card">
      <div className="admin-card-body">
        <div className="admin-skel" style={{ height }} />
      </div>
    </div>
  );
}
