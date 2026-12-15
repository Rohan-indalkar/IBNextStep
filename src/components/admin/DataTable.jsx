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
  return (
    <div>
      {loading ? (
        <TableSkeleton cols={columns.length} />
      ) : error ? (
        <ErrorState error={error} onRetry={onRetry} />
      ) : rows.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} actionLabel={emptyAction?.label} onAction={emptyAction?.onClick} />
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                {columns.map((c) => (
                  <th key={c.key} style={c.width ? { width: c.width } : undefined}>
                    {c.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={getRowKey(row)}>
                  {columns.map((c) => (
                    <td key={c.key} data-label={c.header}>
                      {c.render ? c.render(row) : row[c.key]}
                    </td>
                  ))}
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
