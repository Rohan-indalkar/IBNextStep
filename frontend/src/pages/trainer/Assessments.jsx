import usePagedResource from '../../hooks/usePagedResource';
import * as assessmentApi from '../../api/trainerAssessmentApi';
import PageHeader from '../../components/admin/PageHeader';
import Button from '../../components/Button';
import DataTable from '../../components/admin/DataTable';
import { useNavigate } from 'react-router-dom';

export default function Assessments() {
  const navigate = useNavigate();
  const { items, pageNumber, totalPages, totalElements, loading, error, refetch } = usePagedResource(assessmentApi.listAssessments, { page: 0, size: 20 });

  const columns = [
    { key: 'title', header: 'Title', render: (r) => r.title },
    { key: 'status', header: 'Status', render: (r) => r.status },
    { key: 'questions', header: 'Questions', render: (r) => (r.questions ? r.questions.length : 0) },
    { key: 'actions', header: '', width: 120, render: (r) => <button className="link-btn" onClick={() => navigate(`/trainer/assessments/${r.id}`)}>Open</button> },
  ];

  return (
    <div>
      <PageHeader title="Assessments" subtitle="Create and manage coding assessments." actions={<Button variant="primary" onClick={() => navigate('/trainer/assessments/new')}>New Assessment</Button>} />
      <div className="admin-card">
        <DataTable columns={columns} rows={items} loading={loading} error={error} onRetry={refetch} getRowKey={(r) => r.id} pagination={{ pageNumber, totalPages, totalElements, pageSize: 20, onPageChange: () => {} }} />
      </div>
    </div>
  );
}
