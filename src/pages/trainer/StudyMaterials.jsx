import usePagedResource from '../../hooks/usePagedResource';
import * as materialApi from '../../api/studyMaterialApi';
import PageHeader from '../../components/admin/PageHeader';
import Button from '../../components/Button';
import DataTable from '../../components/admin/DataTable';
import { useNavigate } from 'react-router-dom';

export default function StudyMaterials() {
  const navigate = useNavigate();
  const { items, pageNumber, totalPages, totalElements, loading, error, refetch } = usePagedResource(materialApi.searchMaterials, { page: 0, size: 20 });

  const columns = [
    { key: 'title', header: 'Title', render: (m) => m.title },
    { key: 'course', header: 'Course', render: (m) => m.courseName || '—' },
    { key: 'type', header: 'Type', render: (m) => m.contentType || '—' },
    { key: 'status', header: 'Status', render: (m) => m.status },
    { key: 'actions', header: '', width: 140, render: (m) => <div><button className="link-btn" onClick={() => navigate(`/trainer/study-materials/${m.id}/edit`)}>Edit</button></div> },
  ];

  return (
    <div>
      <PageHeader title="Study Materials" subtitle="Upload and manage study resources." actions={<Button variant="primary" onClick={() => navigate('/trainer/study-materials/new')}>Upload</Button>} />
      <div className="admin-card">
        <DataTable columns={columns} rows={items} loading={loading} error={error} onRetry={refetch} getRowKey={(r) => r.id} pagination={{ pageNumber, totalPages, totalElements, pageSize: 20, onPageChange: () => {} }} />
      </div>
    </div>
  );
}
