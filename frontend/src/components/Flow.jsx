import { pretty } from '../utils/workflow';
export function DataState({ query, children }) {
  if (query.loading)
    return (
      <p className="softLoading" role="status">
        Loading…
      </p>
    );
  if (query.error)
    return (
      <div role="alert" className="flowLine notice">
        <span>{query.error}</span>
        <button className="secondary" onClick={query.refresh}>
          Retry
        </button>
      </div>
    );
  return children;
}
export function Badge({ children, tone = 'calm' }) {
  return <span className={'flowBadge ' + tone}>{children}</span>;
}
export function Meter({ value, label }) {
  if (!Number.isFinite(value)) return <small>{label} · No score yet</small>;
  return (
    <div className="flowMeter">
      <div className="flowLine">
        <span>{label}</span>
        <strong>{pretty(value)}%</strong>
      </div>
      <progress max="100" value={value} aria-label={label} />
    </div>
  );
}
export function Pager({ page, go, data }) {
  if (!(data?.totalPages > 1 || page)) return null;
  return (
    <div className="flowLine">
      <button className="secondary" disabled={!page} onClick={() => go(page - 1)}>
        Previous
      </button>
      <span>
        Page {page + 1} of {data?.totalPages || 1}
      </span>
      <button className="secondary" disabled={page + 1 >= data.totalPages} onClick={() => go(page + 1)}>
        Next
      </button>
    </div>
  );
}
export function External({ url, children }) {
  try {
    const parsed = new URL(url);
    if (!['http:', 'https:'].includes(parsed.protocol)) return null;
    return (
      <a className="secondary" href={parsed.href} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    );
  } catch {
    return null;
  }
}
