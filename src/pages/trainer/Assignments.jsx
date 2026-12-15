import { useState } from 'react';
import PageHeader from '../../components/admin/PageHeader';
import Button from '../../components/Button';
import DataTable from '../../components/admin/DataTable';
import { useNavigate } from 'react-router-dom';
import usePagedResource from '../../hooks/usePagedResource';
import * as assignmentApi from '../../api/assignmentApi';
import Pagination from '../../components/Pagination';

export default function Assignments() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const [page, setPage] = useState(0);
  const { items, pageNumber, totalPages, totalElements, loading, error, refetch } = usePagedResource(
    assignmentApi.dashboard,
    { search: query, page, size: 20 }
  );

  const columns = [
    { key: 'title', header: 'Title', render: (r) => r.title },
    { key: 'course', header: 'Course', render: (r) => r.courseName || '—' },
    { key: 'batch', header: 'Batch', render: (r) => r.batchName || '—' },
    { key: 'status', header: 'Status', render: (r) => r.status },
    { key: 'actions', header: '', width: 140, render: (r) => (
      <div style={{ display: 'flex', gap: 8 }}>
        <button className="link-btn" onClick={() => navigate(`/trainer/assignments/${r.id}`)}>View</button>
      </div>
    )},
  ];

  return (
    <div>
      <PageHeader title="Assignments" subtitle="Create, publish, and review student submissions." actions={<Button variant="primary" onClick={() => navigate('/trainer/assignments/new')}>New Assignment</Button>} />
      <div className="admin-card">
        <div style={{ marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <input placeholder="Search assignments…" value={query} onChange={(e) => setQuery(e.target.value)} style={{ width: 300 }} />
        </div>
        <DataTable
          columns={columns}
          rows={items}
          loading={loading}
          error={error}
          onRetry={refetch}
          getRowKey={(r) => r.id}
          pagination={{ pageNumber, totalPages, totalElements, pageSize: 20, onPageChange: (p) => setPage(p) }}
        />
        <Pagination pageNumber={pageNumber} totalPages={totalPages} onPageChange={(p) => setPage(p)} />
      </div>
    </div>
  );
}
