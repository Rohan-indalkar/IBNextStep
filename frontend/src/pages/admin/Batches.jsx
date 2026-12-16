import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/admin/PageHeader';
import Toolbar, { SearchInput } from '../../components/admin/Toolbar';
import DataTable from '../../components/admin/DataTable';
import ActionMenu from '../../components/admin/ActionMenu';
import StatusBadge from '../../components/admin/StatusBadge';
import { ConfirmDialog } from '../../components/admin/Modal';
import BatchFormModal from '../../components/admin/BatchFormModal';
import Button from '../../components/Button';
import Toast from '../../components/Toast';
import useDebouncedValue from '../../hooks/useDebouncedValue';
import usePagedResource from '../../hooks/usePagedResource';
import useCourseOptions from '../../hooks/useCourseOptions';
import * as batchApi from '../../api/batchApi';
import { formatDate } from '../../utils/format';
import { IconPlus, IconEye, IconEdit, IconBatch } from '../../components/admin/icons';

export default function Batches() {
  const navigate = useNavigate();
  const { courses } = useCourseOptions();
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query);
  const [page, setPage] = useState(0);
  const pageSize = 10;

  const { items, pageNumber, totalPages, totalElements, loading, error, refetch } = usePagedResource(batchApi.searchBatches, {
    name: debouncedQuery,
    page,
    size: pageSize,
  });

  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState('create');
  const [activeBatch, setActiveBatch] = useState(null);
  const [deactivateTarget, setDeactivateTarget] = useState(null);
  const [deactivateLoading, setDeactivateLoading] = useState(false);
  const [toast, setToast] = useState(null);

  function openCreate() {
    setFormMode('create');
    setActiveBatch(null);
    setFormOpen(true);
  }

  function openEdit(batch) {
    setFormMode('edit');
    setActiveBatch(batch);
    setFormOpen(true);
  }

  async function handleDeactivate() {
    setDeactivateLoading(true);
    try {
      await batchApi.deactivateBatch(deactivateTarget.id);
      setToast({ type: 'success', message: 'Batch deactivated.' });
      setDeactivateTarget(null);
      refetch();
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setDeactivateLoading(false);
    }
  }

  const columns = [
    {
      key: 'name',
      header: 'Batch',
      render: (b) => (
        <div className="admin-cell-primary">
          <span className="admin-row-avatar">
            <IconBatch width={15} height={15} />
          </span>
          <div className="admin-cell-name">{b.name}</div>
        </div>
      ),
    },
    { key: 'course', header: 'Course', render: (b) => courses.find((c) => c.id === b.courseId)?.name || '—' },
    { key: 'students', header: 'Students', render: (b) => b.studentIds?.length || 0 },
    { key: 'startDate', header: 'Start', render: (b) => formatDate(b.startDate) },
    { key: 'endDate', header: 'End', render: (b) => formatDate(b.endDate) },
    { key: 'status', header: 'Status', render: (b) => <StatusBadge value={b.status} /> },
    {
      key: 'actions',
      header: '',
      width: 56,
      render: (b) => (
        <ActionMenu
          actions={[
            { label: 'View', icon: <IconEye width={14} height={14} />, onClick: () => navigate(`/admin/batches/${b.id}`) },
            { label: 'Edit', icon: <IconEdit width={14} height={14} />, onClick: () => openEdit(b) },
            ...(b.status === 'ACTIVE'
              ? [{ label: 'Deactivate', danger: true, onClick: () => setDeactivateTarget(b) }]
              : []),
          ]}
        />
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Batches"
        subtitle="Manage training batches, trainers, students and timetables."
        actions={
          <Button variant="primary" onClick={openCreate}>
            <IconPlus width={15} height={15} /> Add Batch
          </Button>
        }
      />

      <div className="admin-card">
        <Toolbar>
          <SearchInput value={query} onChange={(v) => { setQuery(v); setPage(0); }} placeholder="Search batches…" />
        </Toolbar>
        <DataTable
          columns={columns}
          rows={items}
          loading={loading}
          error={error}
          onRetry={refetch}
          getRowKey={(b) => b.id}
          emptyTitle="No batches found"
          emptyDescription="Try changing your search or create the first batch."
          emptyAction={{ label: 'Add Batch', onClick: openCreate }}
          pagination={{ pageNumber, totalPages, totalElements, pageSize, onPageChange: setPage }}
        />
      </div>

      <BatchFormModal
        courses={courses}
        open={formOpen}
        mode={formMode}
        batch={activeBatch}
        onClose={() => setFormOpen(false)}
        onSubmit={(payload) => (formMode === 'edit' ? batchApi.updateBatch(activeBatch.id, payload) : batchApi.createBatch(payload))}
        onSuccess={() => {
          setFormOpen(false);
          setToast({ type: 'success', message: formMode === 'edit' ? 'Batch updated.' : 'Batch created.' });
          refetch();
        }}
      />

      <ConfirmDialog
        open={!!deactivateTarget}
        title="Deactivate Batch?"
        description={`"${deactivateTarget?.name}" will be marked inactive. Students and trainers will stay linked to it for history.`}
        confirmLabel="Deactivate"
        danger
        loading={deactivateLoading}
        onConfirm={handleDeactivate}
        onClose={() => setDeactivateTarget(null)}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
