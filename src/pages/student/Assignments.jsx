import { useState } from 'react';
import PageHeader from '../../components/admin/PageHeader';
import DataTable from '../../components/admin/DataTable';
import { useNavigate } from 'react-router-dom';
import usePagedResource from '../../hooks/usePagedResource';
import * as studentAssignmentApi from '../../api/studentAssignmentApi';
import Pagination from '../../components/Pagination';

export default function Assignments() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);

  const { items, pageNumber, totalPages, totalElements, loading, error, refetch } = usePagedResource(
    studentAssignmentApi.list,
    { search: query, page, size: 20 }
  );

  const columns = [
    { key: 'title', header: 'Title', render: (r) => r.title },
    { key: 'course', header: 'Course', render: (r) => r.courseName || '—' },
    { key: 'batch', header: 'Batch', render: (r) => r.batchName || '—' },
    { key: 'due', header: 'Due', render: (r) => r.dueDate || '—' },
    { key: 'actions', header: '', width: 120, render: (r) => (
      <div style={{ display: 'flex', gap: 8 }}>
        <button className="link-btn" onClick={() => navigate(`/student/assignments/${r.id}`)}>View</button>
      </div>
    )},
  ];

  return (
    <div>
      <PageHeader title="Assignments" subtitle="View and submit your assignments." />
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
