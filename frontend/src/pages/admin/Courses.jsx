import { useEffect, useState } from 'react';
import PageHeader from '../../components/admin/PageHeader';
import Toolbar, { SearchInput } from '../../components/admin/Toolbar';
import DataTable from '../../components/admin/DataTable';
import ActionMenu from '../../components/admin/ActionMenu';
import StatusBadge from '../../components/admin/StatusBadge';
import Modal, { ConfirmDialog } from '../../components/admin/Modal';
import Button from '../../components/Button';
import Toast from '../../components/Toast';
import useDebouncedValue from '../../hooks/useDebouncedValue';
import usePagedResource from '../../hooks/usePagedResource';
import * as courseApi from '../../api/courseApi';
import { formatDate } from '../../utils/format';
import { IconPlus, IconEdit, IconCourse } from '../../components/admin/icons';

function CourseFormModal({ open, mode, course, onClose, onSuccess }) {
  const isEdit = mode === 'edit';
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setName(course?.name || '');
      setDescription(course?.description || '');
      setError('');
    }
  }, [open, course]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const payload = { name, description };
      if (isEdit) await courseApi.updateCourse(course.id, payload);
      else await courseApi.createCourse(payload);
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
      title={isEdit ? 'Edit Course' : 'Add Course'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Saving…' : isEdit ? 'Save changes' : 'Create Course'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit}>
        {error && <p className="error-text" style={{ marginBottom: 12 }}>{error}</p>}
        <div className="field">
          <label htmlFor="courseName">Name</label>
          <input id="courseName" required value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="courseDesc">Description</label>
          <textarea id="courseDesc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
      </form>
    </Modal>
  );
}

function ManageSkillsModal({ open, course, allSkills, onClose, onSuccess, onCreateSkill }) {
  const [selected, setSelected] = useState(new Set());
  const [newSkillName, setNewSkillName] = useState('');
  const [addingSkill, setAddingSkill] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setSelected(new Set(course?.skillIds || []));
      setNewSkillName('');
      setError('');
    }
  }, [open, course]);

  function toggle(skillId) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(skillId)) next.delete(skillId);
      else next.add(skillId);
      return next;
    });
  }

  async function handleAddSkill() {
    if (!newSkillName.trim()) return;
    setAddingSkill(true);
    try {
      await onCreateSkill(newSkillName.trim());
      setNewSkillName('');
    } catch (err) {
      setError(err.message);
    } finally {
      setAddingSkill(false);
    }
  }

  async function handleSubmit() {
    setSubmitting(true);
    setError('');
    try {
      await courseApi.assignSkillsToCourse(course.id, Array.from(selected));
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
      title={`Skills — ${course?.name || ''}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Saving…' : 'Save skills'}
          </Button>
        </>
      }
    >
      {error && <p className="error-text" style={{ marginBottom: 12 }}>{error}</p>}
      <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
        <input
          placeholder="New skill name…"
          value={newSkillName}
          onChange={(e) => setNewSkillName(e.target.value)}
          style={{ flex: 1 }}
        />
        <Button variant="outline" onClick={handleAddSkill} disabled={addingSkill || !newSkillName.trim()}>
          {addingSkill ? 'Adding…' : 'Add to catalog'}
        </Button>
      </div>
      <div style={{ maxHeight: 280, overflowY: 'auto' }}>
        {allSkills.length === 0 ? (
          <p style={{ fontSize: 13.5, color: 'var(--color-text-muted)' }}>No skills in the catalog yet — add one above.</p>
        ) : (
          allSkills.map((s) => (
            <label key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '7px 2px' }}>
              <input type="checkbox" checked={selected.has(s.id)} onChange={() => toggle(s.id)} />
              <span style={{ fontSize: 13.5, fontWeight: 600 }}>{s.name}</span>
            </label>
          ))
        )}
      </div>
    </Modal>
  );
}

export default function Courses() {
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query);
  const [page, setPage] = useState(0);
  const pageSize = 10;

  const { items, pageNumber, totalPages, totalElements, loading, error, refetch } = usePagedResource(courseApi.searchCourses, {
    name: debouncedQuery,
    page,
    size: pageSize,
  });

  const [allSkills, setAllSkills] = useState([]);
  const loadSkills = async () => {
    try {
      const res = await courseApi.listSkills();
      setAllSkills(res.data.data || []);
    } catch {
      setAllSkills([]);
    }
  };
  useEffect(() => {
    loadSkills();
  }, []);

  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState('create');
  const [activeCourse, setActiveCourse] = useState(null);
  const [skillsModalCourse, setSkillsModalCourse] = useState(null);
  const [deactivateTarget, setDeactivateTarget] = useState(null);
  const [deactivateLoading, setDeactivateLoading] = useState(false);
  const [toast, setToast] = useState(null);

  function openCreate() {
    setFormMode('create');
    setActiveCourse(null);
    setFormOpen(true);
  }

  function openEdit(course) {
    setFormMode('edit');
    setActiveCourse(course);
    setFormOpen(true);
  }

  async function handleDeactivate() {
    setDeactivateLoading(true);
    try {
      await courseApi.deactivateCourse(deactivateTarget.id);
      setToast({ type: 'success', message: 'Course deactivated.' });
      setDeactivateTarget(null);
      refetch();
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setDeactivateLoading(false);
    }
  }

  const skillNameById = Object.fromEntries(allSkills.map((s) => [s.id, s.name]));

  const columns = [
    {
      key: 'name',
      header: 'Course',
      render: (c) => (
        <div className="admin-cell-primary">
          <span className="admin-row-avatar">
            <IconCourse width={15} height={15} />
          </span>
          <div className="admin-cell-name">{c.name}</div>
        </div>
      ),
    },
    {
      key: 'skills',
      header: 'Skills',
      render: (c) =>
        (c.skillIds || []).length === 0 ? (
          <span className="admin-table-cell-muted">—</span>
        ) : (
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', maxWidth: 260 }}>
            {c.skillIds.slice(0, 3).map((sid) => (
              <span key={sid} className="admin-badge neutral">
                {skillNameById[sid] || 'Skill'}
              </span>
            ))}
            {c.skillIds.length > 3 && <span className="admin-badge neutral">+{c.skillIds.length - 3}</span>}
          </div>
        ),
    },
    { key: 'status', header: 'Status', render: (c) => <StatusBadge value={c.active ? 'ACTIVE' : 'INACTIVE'} /> },
    { key: 'createdAt', header: 'Created', render: (c) => formatDate(c.createdAt) },
    {
      key: 'actions',
      header: '',
      width: 56,
      render: (c) => (
        <ActionMenu
          actions={[
            { label: 'Edit', icon: <IconEdit width={14} height={14} />, onClick: () => openEdit(c) },
            { label: 'Manage skills', icon: <IconPlus width={14} height={14} />, onClick: () => setSkillsModalCourse(c) },
            ...(c.active ? [{ label: 'Deactivate', danger: true, onClick: () => setDeactivateTarget(c) }] : []),
          ]}
        />
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Courses"
        subtitle="Manage the course catalog and the skills taught in each course."
        actions={
          <Button variant="primary" onClick={openCreate}>
            <IconPlus width={15} height={15} /> Add Course
          </Button>
        }
      />

      <div className="admin-card">
        <Toolbar>
          <SearchInput value={query} onChange={(v) => { setQuery(v); setPage(0); }} placeholder="Search courses…" />
        </Toolbar>
        <DataTable
          columns={columns}
          rows={items}
          loading={loading}
          error={error}
          onRetry={refetch}
          getRowKey={(c) => c.id}
          emptyTitle="No courses found"
          emptyDescription="Try changing your search or add the first course."
          emptyAction={{ label: 'Add Course', onClick: openCreate }}
          pagination={{ pageNumber, totalPages, totalElements, pageSize, onPageChange: setPage }}
        />
      </div>

      <CourseFormModal
        open={formOpen}
        mode={formMode}
        course={activeCourse}
        onClose={() => setFormOpen(false)}
        onSuccess={() => {
          setFormOpen(false);
          setToast({ type: 'success', message: formMode === 'edit' ? 'Course updated.' : 'Course created.' });
          refetch();
        }}
      />

      <ManageSkillsModal
        open={!!skillsModalCourse}
        course={skillsModalCourse}
        allSkills={allSkills}
        onCreateSkill={async (name) => {
          await courseApi.createSkill({ name, description: '' });
          await loadSkills();
        }}
        onClose={() => setSkillsModalCourse(null)}
        onSuccess={() => {
          setSkillsModalCourse(null);
          setToast({ type: 'success', message: 'Skills updated.' });
          refetch();
        }}
      />

      <ConfirmDialog
        open={!!deactivateTarget}
        title="Deactivate Course?"
        description={`"${deactivateTarget?.name}" will be marked inactive and hidden from new batch creation.`}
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
