import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from './PageHeader';
import Toolbar, { SearchInput } from './Toolbar';
import DataTable from './DataTable';
import ActionMenu from './ActionMenu';
import StatusBadge from './StatusBadge';
import { ConfirmDialog } from './Modal';
import UserFormModal from './UserFormModal';
import BulkImportModal from './BulkImportModal';
import Button from '../Button';
import Toast from '../Toast';
import useDebouncedValue from '../../hooks/useDebouncedValue';
import usePagedResource from '../../hooks/usePagedResource';
import useDepartmentOptions from '../../hooks/useDepartmentOptions';
import * as userApi from '../../api/userApi';
import { formatDate, initials, titleCase } from '../../utils/format';
import { IconPlus, IconEye, IconEdit, IconRefresh as IconResetKey, IconUpload } from './icons';

export default function UserListPage({ role, title, subtitle, roleLabel, addLabel }) {
  const navigate = useNavigate();
  const { departments } = useDepartmentOptions();

  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query);
  const [page, setPage] = useState(0);
  const pageSize = 10;

  const { items, pageNumber, totalPages, totalElements, loading, error, refetch } = usePagedResource(userApi.searchUsers, {
    query: debouncedQuery,
    role,
    page,
    size: pageSize,
  });

  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState('create');
  const [activeUser, setActiveUser] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null); // { type: 'activate'|'deactivate'|'reset', user }
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [toast, setToast] = useState(null);

  function openCreate() {
    setFormMode('create');
    setActiveUser(null);
    setFormOpen(true);
  }

  function openEdit(user) {
    setFormMode('edit');
    setActiveUser(user);
    setFormOpen(true);
  }

  function handleFormSuccess() {
    setFormOpen(false);
    setToast({ type: 'success', message: formMode === 'edit' ? `${roleLabel} updated.` : `${roleLabel} created.` });
    refetch();
  }

  async function handleConfirm() {
    if (!confirmAction) return;
    setConfirmLoading(true);
    try {
      if (confirmAction.type === 'deactivate') {
        await userApi.deactivateUser(confirmAction.user.id);
        setToast({ type: 'success', message: `${roleLabel} deactivated.` });
      } else if (confirmAction.type === 'activate') {
        await userApi.activateUser(confirmAction.user.id);
        setToast({ type: 'success', message: `${roleLabel} activated.` });
      } else if (confirmAction.type === 'reset') {
        await userApi.resetUserPassword(confirmAction.user.id);
        setToast({ type: 'success', message: 'Temporary password emailed to user.' });
      }
      setConfirmAction(null);
      refetch();
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setConfirmLoading(false);
    }
  }

  const columns = useMemo(
    () => [
      {
        key: 'name',
        header: 'Name',
        render: (u) => (
          <div className="admin-cell-primary">
            <span className="admin-row-avatar">{initials(u.firstName, u.lastName)}</span>
            <div>
              <div className="admin-cell-name">
                {u.firstName} {u.lastName}
              </div>
              <div className="admin-cell-sub">{u.email}</div>
            </div>
          </div>
        ),
      },
      ...(role === 'TRAINER'
        ? [{ key: 'trainerType', header: 'Type', render: (u) => (u.trainerType ? titleCase(u.trainerType) : '—') }]
        : []),
      { key: 'department', header: 'Department', render: (u) => departments.find((d) => d.id === u.departmentId)?.name || '—' },
      { key: 'status', header: 'Status', render: (u) => <StatusBadge value={u.status} /> },
      { key: 'createdAt', header: 'Joined', render: (u) => formatDate(u.createdAt) },
      {
        key: 'actions',
        header: '',
        width: 56,
        render: (u) => (
          <ActionMenu
            actions={[
              { label: 'View', icon: <IconEye width={14} height={14} />, onClick: () => navigate(`/admin/users/${u.id}`, { state: { role } }) },
              { label: 'Edit', icon: <IconEdit width={14} height={14} />, onClick: () => openEdit(u) },
              {
                label: 'Reset password',
                icon: <IconResetKey width={14} height={14} />,
                onClick: () => setConfirmAction({ type: 'reset', user: u }),
              },
              u.status === 'ACTIVE'
                ? {
                    label: 'Deactivate',
                    danger: true,
                    onClick: () => setConfirmAction({ type: 'deactivate', user: u }),
                  }
                : {
                    label: 'Activate',
                    onClick: () => setConfirmAction({ type: 'activate', user: u }),
                  },
            ]}
          />
        ),
      },
    ],
    [role, departments, navigate]
  );

  return (
    <div>
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={
          <>
            <Button variant="outline" onClick={() => setBulkOpen(true)}>
              <IconUpload width={15} height={15} /> Bulk Import
            </Button>
            <Button variant="primary" onClick={openCreate}>
              <IconPlus width={15} height={15} /> {addLabel}
            </Button>
          </>
        }
      />

      <div className="admin-card">
        <Toolbar>
          <SearchInput value={query} onChange={(v) => { setQuery(v); setPage(0); }} placeholder={`Search ${roleLabel.toLowerCase()}s…`} />
        </Toolbar>
        <DataTable
          columns={columns}
          rows={items}
          loading={loading}
          error={error}
          onRetry={refetch}
          getRowKey={(u) => u.id}
          emptyTitle={`No ${roleLabel.toLowerCase()}s found`}
          emptyDescription="Try changing your search."
          emptyAction={{ label: addLabel, onClick: openCreate }}
          pagination={{
            pageNumber,
            totalPages,
            totalElements,
            pageSize,
            onPageChange: setPage,
          }}
        />
      </div>

      <UserFormModal
        open={formOpen}
        mode={formMode}
        role={role}
        roleLabel={roleLabel}
        user={activeUser}
        departments={departments}
        onClose={() => setFormOpen(false)}
        onSuccess={handleFormSuccess}
      />

      <BulkImportModal
        open={bulkOpen}
        title={`Bulk Import ${roleLabel}s`}
        onClose={() => setBulkOpen(false)}
        onImport={(file) => userApi.bulkImportUsers(file)}
      />

      <ConfirmDialog
        open={!!confirmAction}
        title={
          confirmAction?.type === 'deactivate'
            ? `Deactivate ${roleLabel}?`
            : confirmAction?.type === 'activate'
            ? `Activate ${roleLabel}?`
            : 'Reset password?'
        }
        description={
          confirmAction?.type === 'deactivate'
            ? `${confirmAction?.user?.firstName} will lose access immediately. You can reactivate this account later.`
            : confirmAction?.type === 'activate'
            ? `${confirmAction?.user?.firstName} will regain access to their account.`
            : `A new temporary password will be emailed to ${confirmAction?.user?.email}.`
        }
        confirmLabel={confirmAction?.type === 'deactivate' ? 'Deactivate' : confirmAction?.type === 'activate' ? 'Activate' : 'Send'}
        danger={confirmAction?.type === 'deactivate'}
        loading={confirmLoading}
        onConfirm={handleConfirm}
        onClose={() => setConfirmAction(null)}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
