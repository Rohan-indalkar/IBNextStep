import { useState } from 'react';
import PageHeader from '../../components/admin/PageHeader';
import Toolbar, { SearchInput } from '../../components/admin/Toolbar';
import DataTable from '../../components/admin/DataTable';
import useDebouncedValue from '../../hooks/useDebouncedValue';
import usePagedResource from '../../hooks/usePagedResource';
import * as auditLogApi from '../../api/auditLogApi';
import { formatDateTime } from '../../utils/format';

export default function AuditLogs() {
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query);
  const [page, setPage] = useState(0);
  const pageSize = 20;

  const { items, pageNumber, totalPages, totalElements, loading, error, refetch } = usePagedResource(auditLogApi.searchAuditLogs, {
    query: debouncedQuery,
    page,
    size: pageSize,
  });

  const columns = [
    {
      key: 'user',
      header: 'User',
      render: (l) => (
        <div>
          <div className="admin-cell-name">{l.userEmail || '—'}</div>
          <div className="admin-cell-sub">{l.role}</div>
        </div>
      ),
    },
    { key: 'action', header: 'Action', render: (l) => <span className="admin-badge info">{l.action}</span> },
    { key: 'details', header: 'Details', render: (l) => <span className="admin-table-cell-muted">{l.details || '—'}</span> },
    { key: 'ip', header: 'IP Address', render: (l) => l.ipAddress || '—' },
    { key: 'timestamp', header: 'Timestamp', render: (l) => formatDateTime(l.timestamp) },
  ];

  return (
    <div>
      <PageHeader title="Audit Logs" subtitle="Track administrative and system actions across the institute." />

      <div className="admin-card">
        <Toolbar>
          <SearchInput value={query} onChange={(v) => { setQuery(v); setPage(0); }} placeholder="Search by user, action, or details…" />
        </Toolbar>
        <DataTable
          columns={columns}
          rows={items}
          loading={loading}
          error={error}
          onRetry={refetch}
          getRowKey={(l) => l.id}
          emptyTitle="No audit entries found"
          emptyDescription="Try changing your search."
          pagination={{ pageNumber, totalPages, totalElements, pageSize, onPageChange: setPage }}
        />
      </div>
    </div>
  );
}
