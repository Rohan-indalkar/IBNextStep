import { useEffect, useState } from 'react';
import PageHeader from '../../components/admin/PageHeader';
import Toolbar, { SearchInput } from '../../components/admin/Toolbar';
import DataTable from '../../components/admin/DataTable';
import ActionMenu from '../../components/admin/ActionMenu';
import Modal, { ConfirmDialog } from '../../components/admin/Modal';
import Button from '../../components/Button';
import Toast from '../../components/Toast';
import useDebouncedValue from '../../hooks/useDebouncedValue';
import usePagedResource from '../../hooks/usePagedResource';
import * as departmentApi from '../../api/departmentApi';
import { formatDate } from '../../utils/format';
import { IconPlus, IconEdit, IconTrash, IconDepartment } from '../../components/admin/icons';

function DepartmentFormModal({ open, mode, department, onClose, onSuccess }) {
  const isEdit = mode === 'edit';
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setName(department?.name || '');
      setDescription(department?.description || '');
      setError('');
    }
  }, [open, department]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const payload = { name, description };
      if (isEdit) await departmentApi.updateDepartment(department.id, payload);
      else await departmentApi.createDepartment(payload);
      onSuccess();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit Department' : 'Add Department'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Saving…' : isEdit ? 'Save changes' : 'Create Department'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit}>
        {error && <p className="error-text" style={{ marginBottom: 12 }}>{error}</p>}
        <div className="field">
          <label htmlFor="deptName">Name</label>
          <input id="deptName" required value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="deptDesc">Description</label>
          <textarea id="deptDesc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
      </form>
    </Modal>
  );
}

export default function Departments() {
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query);
  const [page, setPage] = useState(0);
  const pageSize = 10;

  const { items, pageNumber, totalPages, totalElements, loading, error, refetch } = usePagedResource(
    departmentApi.searchDepartments,
    { name: debouncedQuery, page, size: pageSize }
  );

  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState('create');
  const [activeDept, setActiveDept] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [toast, setToast] = useState(null);

  function openCreate() {
    setFormMode('create');
    setActiveDept(null);
    setFormOpen(true);
  }

  function openEdit(dept) {
    setFormMode('edit');
    setActiveDept(dept);
    setFormOpen(true);
  }

  function handleFormSuccess() {
    setFormOpen(false);
    setToast({ type: 'success', message: formMode === 'edit' ? 'Department updated.' : 'Department created.' });
    refetch();
  }

  async function handleDelete() {
    setDeleteLoading(true);
    try {
      await departmentApi.deleteDepartment(deleteTarget.id);
      setToast({ type: 'success', message: 'Department deleted.' });
      setDeleteTarget(null);
      refetch();
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setDeleteLoading(false);
    }
  }

  const columns = [
    {
      key: 'name',
      header: 'Department',
      render: (d) => (
        <div className="admin-cell-primary">
          <span className="admin-row-avatar">
            <IconDepartment width={15} height={15} />
          </span>
          <div className="admin-cell-name">{d.name}</div>
        </div>
      ),
    },
    { key: 'description', header: 'Description', render: (d) => <span className="admin-table-cell-muted">{d.description || '—'}</span> },
    { key: 'createdAt', header: 'Created', render: (d) => formatDate(d.createdAt) },
    {
      key: 'actions',
      header: '',
      width: 56,
      render: (d) => (
        <ActionMenu
          actions={[
            { label: 'Edit', icon: <IconEdit width={14} height={14} />, onClick: () => openEdit(d) },
            { label: 'Delete', icon: <IconTrash width={14} height={14} />, danger: true, onClick: () => setDeleteTarget(d) },
          ]}
        />
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Departments"
        subtitle="Organize students and trainers by academic department."
        actions={
          <Button variant="primary" onClick={openCreate}>
            <IconPlus width={15} height={15} /> Add Department
          </Button>
        }
      />

      <div className="admin-card">
        <Toolbar>
          <SearchInput value={query} onChange={(v) => { setQuery(v); setPage(0); }} placeholder="Search departments…" />
        </Toolbar>
        <DataTable
          columns={columns}
          rows={items}
          loading={loading}
          error={error}
          onRetry={refetch}
          getRowKey={(d) => d.id}
          emptyTitle="No departments found"
          emptyDescription="Try changing your search or add the first department."
          emptyAction={{ label: 'Add Department', onClick: openCreate }}
          pagination={{ pageNumber, totalPages, totalElements, pageSize, onPageChange: setPage }}
        />
      </div>

      <DepartmentFormModal open={formOpen} mode={formMode} department={activeDept} onClose={() => setFormOpen(false)} onSuccess={handleFormSuccess} />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Department?"
        description={`"${deleteTarget?.name}" will be permanently removed. This action may be irreversible.`}
        confirmLabel="Delete"
        danger
        loading={deleteLoading}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
