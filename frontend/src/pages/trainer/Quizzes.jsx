import usePagedResource from '../../hooks/usePagedResource';
import * as quizApi from '../../api/trainerQuizApi';
import PageHeader from '../../components/admin/PageHeader';
import Button from '../../components/Button';
import DataTable from '../../components/admin/DataTable';
import { useNavigate } from 'react-router-dom';

export default function Quizzes() {
  const navigate = useNavigate();
  const { items, pageNumber, totalPages, totalElements, loading, error, refetch } = usePagedResource(quizApi.listQuizzes, { page: 0, size: 20 });

  const columns = [
    { key: 'title', header: 'Title', render: (q) => q.title },
    { key: 'status', header: 'Status', render: (q) => q.status },
    { key: 'questions', header: 'Questions', render: (q) => q.questionCount || 0 },
    { key: 'actions', header: '', width: 120, render: (q) => <button className="link-btn" onClick={() => navigate(`/trainer/quizzes/${q.id}`)}>Open</button> },
  ];

  return (
    <div>
      <PageHeader title="Quizzes" subtitle="Create and publish short quizzes for students." actions={<Button variant="primary" onClick={() => navigate('/trainer/quizzes/new')}>Generate Quiz</Button>} />
      <div className="admin-card">
        <DataTable columns={columns} rows={items} loading={loading} error={error} onRetry={refetch} getRowKey={(r) => r.id} pagination={{ pageNumber, totalPages, totalElements, pageSize: 20, onPageChange: () => {} }} />
      </div>
    </div>
  );
}
