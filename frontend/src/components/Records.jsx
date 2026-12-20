import { Fragment, useState } from 'react';
import StatusBadge from './admin/StatusBadge';
import { title } from '../utils/title';
const secret = /password|token|otpCode|filePath|privateKey|authSecret/i;
const hidden = { test: (key) => secret.test(key) || key === 'id' || /Ids?$/.test(key) };
export function Value({ name = '', value: v }) {
  if (v == null || v === '') return <span className="muted">—</span>;
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  if (typeof v === 'object') return <Records data={v} />;
  if (/status$/i.test(name) && typeof v === 'string') return <StatusBadge value={String(v)} />;
  if (/^https?:\/\//i.test(v))
    return (
      <a className="moreLink" href={v} target="_blank" rel="noreferrer">
        Open link ↗
      </a>
    );
  if (typeof v === 'string' && /^\d{4}-\d\d-\d\dT/.test(v) && Number.isFinite(Date.parse(v)))
    return new Date(v).toLocaleString();
  if (/percentage|overallScore/i.test(name) && Number.isFinite(v))
    return (
      <span className="meter">
        <meter min={0} max={100} value={v} />
        {Math.round(v)}%
      </span>
    );
  return <span className="wrap">{String(v)}</span>;
}
export default function Records({ data, actions }) {
  const [expanded, setExpanded] = useState(null);
  if (!data || typeof data !== 'object') return <Value value={data} />;
  const rows = data.content instanceof Array ? data.content : data;
  if (Array.isArray(rows)) {
    if (!rows.length) return <p className="empty">No records to show yet.</p>;
    if (!rows[0] || typeof rows[0] !== 'object')
      return (
        <ul>
          {rows.map((x, i) => (
            <li key={i}>
              <Value value={x} />
            </li>
          ))}
        </ul>
      );
    const keys = Object.keys(rows[0]).filter(
      (k) =>
        !hidden.test(k) &&
        !/(Id|Path)$/.test(k) &&
        k !== 'id' &&
        rows.some((r) => r?.[k] != null && typeof r[k] !== 'object'),
    );
    const cols = [
      ...new Set(
        [
          'title',
          'name',
          'companyName',
          'studentName',
          'fileName',
          'email',
          'status',
          'currentStatus',
          'message',
          'createdAt',
          ...keys,
        ].filter((k) => keys.includes(k)),
      ),
    ].slice(0, 4);
    if (!cols.length)
      return rows.map((r, i) => (
        <div key={i}>
          <Records data={r} />
          {actions?.(r)}
        </div>
      ));
    return (
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              {cols.map((k) => (
                <th key={k}>{title(k)}</th>
              ))}
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <Fragment key={r.id || i}>
                <tr>
                  {cols.map((k) => (
                    <td key={k} data-label={title(k)}>
                      <Value name={k} value={r[k]} />
                    </td>
                  ))}
                  <td data-label="Details">
                    <button
                      type="button"
                      className="secondary"
                      aria-expanded={expanded === r}
                      onClick={() => setExpanded(expanded === r ? null : r)}
                    >
                      {expanded === r ? 'Close' : 'View'}
                    </button>
                  </td>
                </tr>
                {expanded === r && (
                  <tr className="recordExpanded">
                    <td colSpan={cols.length + 1}>
                      <div className="stack recordContent">
                        {actions?.(r)}
                        <Records data={r} />
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  return (
    <dl className="facts">
      {Object.entries(rows)
        .filter(([k, v]) => v != null && !hidden.test(k))
        .map(([k, v]) => (
          <div key={k} className={typeof v === 'object' ? 'wide' : ''}>
            <dt>{title(k)}</dt>
            <dd>
              <Value name={k} value={v} />
            </dd>
          </div>
        ))}
    </dl>
  );
}
