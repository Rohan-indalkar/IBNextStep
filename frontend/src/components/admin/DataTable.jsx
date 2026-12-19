import { useState } from 'react';
import { ArrowDownUp, ArrowUp, ArrowDown } from 'lucide-react';
import { TableSkeleton, EmptyState, ErrorState } from './States';
import Pagination from './Pagination';

// columns: [{ key, header, render?: (row) => node, cell?: (row) => node }]
export default function DataTable({
  columns,
  rows,
  loading,
  error,
  onRetry,
  getRowKey,
  emptyTitle = 'No records found',
  emptyDescription = 'Try changing your search or filter.',
  emptyAction,
  pagination,
}) {
  const [expanded, expand] = useState(null);
  const [sort, setSort] = useState(null);
  const sorted = sort
    ? [...rows].sort(
        (a, b) =>
          sort.order *
          String(a[sort.key] ?? '').localeCompare(String(b[sort.key] ?? ''), undefined, {
            numeric: true,
            sensitivity: 'base',
          }),
      )
    : rows;
  function heading(c) {
    const active = sort?.key === c.key;
    const sortable =
      c.header &&
      rows.length > 1 &&
      rows.some((r) => ['string', 'number'].includes(typeof r[c.key]));
    const Icon = !active ? ArrowDownUp : sort.order === 1 ? ArrowUp : ArrowDown;
    return (
      <th
        key={c.key}
        aria-sort={active ? (sort.order === 1 ? 'ascending' : 'descending') : undefined}
        style={c.width ? { width: c.width } : undefined}
      >
        {sortable ? (
          <button
            className="sortHeading"
            title="Sort this page"
            onClick={() =>
              setSort(active && sort.order === -1 ? null : { key: c.key, order: active ? -1 : 1 })
            }
          >
            {c.header}
            <Icon size={14} />
          </button>
        ) : (
          c.header
        )}
      </th>
    );
  }
  return (
    <div>
      {loading ? (
        <TableSkeleton cols={columns.length} />
      ) : error ? (
        <ErrorState error={error} onRetry={onRetry} />
      ) : rows.length === 0 ? (
        <EmptyState
          title={emptyTitle}
          description={emptyDescription}
          actionLabel={emptyAction?.label}
          onAction={emptyAction?.onClick}
        />
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>{columns.map(heading)}</tr>
            </thead>
            <tbody>
              {sorted.map((row) => (
                <tr
                  key={getRowKey(row)}
                  className={expanded === getRowKey(row) ? 'recordOpen' : 'recordClosed'}
                >
                  {columns.map((c, index) => (
                    <td
                      key={c.key}
                      data-label={c.header}
                      className={
                        columns.length > 4 &&
                        index >= 2 &&
                        index < columns.length - 1 &&
                        !/action/i.test(c.key)
                          ? 'recordExtra'
                          : undefined
                      }
                    >
                      {c.render ? c.render(row) : row[c.key]}
                    </td>
                  ))}
                  {columns.length > 4 && (
                    <td className="recordToggle">
                      <button
                        type="button"
                        aria-expanded={expanded === getRowKey(row)}
                        onClick={() => expand(expanded === getRowKey(row) ? null : getRowKey(row))}
                      >
                        {expanded === getRowKey(row) ? 'Fewer details' : 'More details'}
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!loading && !error && rows.length > 0 && pagination && <Pagination {...pagination} />}
    </div>
  );
}
