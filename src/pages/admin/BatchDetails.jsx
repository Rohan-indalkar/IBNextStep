import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import StatusBadge from '../../components/admin/StatusBadge';
import { ErrorState, CardSkeleton } from '../../components/admin/States';
import { ConfirmDialog } from '../../components/admin/Modal';
import BatchFormModal from '../../components/admin/BatchFormModal';
import UserPickerModal from '../../components/admin/UserPickerModal';
import TimetableEntryModal from '../../components/admin/TimetableEntryModal';
import BulkImportModal from '../../components/admin/BulkImportModal';
import Button from '../../components/Button';
import Toast from '../../components/Toast';
import useCourseOptions from '../../hooks/useCourseOptions';
import useUsersByRole from '../../hooks/useUsersByRole';
import * as batchApi from '../../api/batchApi';
import { formatDate } from '../../utils/format';
import { IconChevronLeft, IconEdit, IconPlus, IconTrash, IconUpload } from '../../components/admin/icons';

export default function BatchDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { courses } = useCourseOptions();
  const { users: trainers, loading: trainersLoading } = useUsersByRole('TRAINER');
  const { users: students, loading: studentsLoading } = useUsersByRole('STUDENT');

  const [batch, setBatch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [timetable, setTimetable] = useState([]);

  const [editOpen, setEditOpen] = useState(false);
  const [trainerPicker, setTrainerPicker] = useState(null); // 'TECHNICAL' | 'SOFT_SKILL' | null
  const [studentPickerOpen, setStudentPickerOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [timetableOpen, setTimetableOpen] = useState(false);
  const [removeTarget, setRemoveTarget] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [batchRes, timetableRes] = await Promise.all([batchApi.getBatchById(id), batchApi.getBatchTimetable(id)]);
      setBatch(batchRes.data.data);
      setTimetable(timetableRes.data.data || []);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const technicalTrainers = useMemo(() => trainers.filter((t) => t.trainerType === 'TECHNICAL'), [trainers]);
  const softSkillTrainers = useMemo(() => trainers.filter((t) => t.trainerType === 'SOFT_SKILL'), [trainers]);
  const trainerById = useMemo(() => Object.fromEntries(trainers.map((t) => [t.id, t])), [trainers]);
  const studentById = useMemo(() => Object.fromEntries(students.map((s) => [s.id, s])), [students]);
  const assignedStudents = useMemo(
    () => (batch?.studentIds || []).map((sid) => studentById[sid]).filter(Boolean),
    [batch, studentById]
  );

  async function handleTrainerAssign(selectedIds) {
    const trainerId = selectedIds[0];
    setActionLoading(true);
    try {
      const hasExisting = trainerPicker === 'TECHNICAL' ? !!batch.technicalTrainerId : !!batch.softSkillTrainerId;
      if (trainerPicker === 'TECHNICAL') {
        await (hasExisting ? batchApi.changeTechnicalTrainer(id, trainerId) : batchApi.assignTechnicalTrainer(id, trainerId));
      } else {
        await (hasExisting ? batchApi.changeSoftSkillTrainer(id, trainerId) : batchApi.assignSoftSkillTrainer(id, trainerId));
      }
      setToast({ type: 'success', message: 'Trainer assigned.' });
      setTrainerPicker(null);
      load();
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setActionLoading(false);
    }
  }

  async function handleStudentAssign(selectedIds) {
    setActionLoading(true);
    try {
      await batchApi.assignStudentsToBatch(id, selectedIds);
      setToast({ type: 'success', message: 'Students updated.' });
      setStudentPickerOpen(false);
      load();
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setActionLoading(false);
    }
  }

  async function handleRemoveStudent() {
    setActionLoading(true);
    try {
      await batchApi.removeStudentFromBatch(id, removeTarget.id);
      setToast({ type: 'success', message: 'Student removed from batch.' });
      setRemoveTarget(null);
      load();
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setActionLoading(false);
    }
  }

  if (loading) {
    return (
      <div>
        <div className="admin-skel" style={{ height: 20, width: 120, marginBottom: 20 }} />
        <CardSkeleton height={320} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="admin-card">
        <ErrorState error={error} onRetry={load} />
      </div>
    );
  }

  if (!batch) return null;

  return (
    <div>
      <span className="admin-back-link" onClick={() => navigate('/admin/batches')}>
        <IconChevronLeft width={14} height={14} /> Back to Batches
      </span>

      <div className="admin-detail-header">
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 20, fontWeight: 800 }}>{batch.name}</span>
            <StatusBadge value={batch.status} />
          </div>
          <div style={{ fontSize: 13.5, color: 'var(--color-text-muted)' }}>
            {courses.find((c) => c.id === batch.courseId)?.name || 'Course not found'}
          </div>
        </div>
        <Button variant="outline" onClick={() => setEditOpen(true)}>
          <IconEdit width={14} height={14} /> Edit
        </Button>
      </div>

      <div className="admin-grid-2">
        <div>
          <div className="admin-card admin-mb-16">
            <div className="admin-card-head">
              <span className="admin-card-title">Overview</span>
            </div>
            <div className="admin-card-body">
              <div className="admin-info-row">
                <span className="admin-info-label">Start date</span>
                <span className="admin-info-value">{formatDate(batch.startDate)}</span>
              </div>
              <div className="admin-info-row">
                <span className="admin-info-label">End date</span>
                <span className="admin-info-value">{formatDate(batch.endDate)}</span>
              </div>
              <div className="admin-info-row">
                <span className="admin-info-label">Students enrolled</span>
                <span className="admin-info-value">{batch.studentIds?.length || 0}</span>
              </div>
              <div className="admin-info-row">
                <span className="admin-info-label">Created</span>
                <span className="admin-info-value">{formatDate(batch.createdAt)}</span>
              </div>
            </div>
          </div>

          <div className="admin-card admin-mb-16">
            <div className="admin-card-head">
              <span className="admin-card-title">Trainers</span>
            </div>
            <div className="admin-card-body">
              <div className="admin-info-row">
                <span className="admin-info-label">Technical trainer</span>
                <span className="admin-info-value" style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  {batch.technicalTrainerId
                    ? `${trainerById[batch.technicalTrainerId]?.firstName || ''} ${trainerById[batch.technicalTrainerId]?.lastName || ''}`
                    : 'Not assigned'}
                  <Button variant="outline" style={{ padding: '6px 12px', fontSize: 12.5 }} onClick={() => setTrainerPicker('TECHNICAL')}>
                    {batch.technicalTrainerId ? 'Change' : 'Assign'}
                  </Button>
                </span>
              </div>
              <div className="admin-info-row">
                <span className="admin-info-label">Soft skill trainer</span>
                <span className="admin-info-value" style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  {batch.softSkillTrainerId
                    ? `${trainerById[batch.softSkillTrainerId]?.firstName || ''} ${trainerById[batch.softSkillTrainerId]?.lastName || ''}`
                    : 'Not assigned'}
                  <Button variant="outline" style={{ padding: '6px 12px', fontSize: 12.5 }} onClick={() => setTrainerPicker('SOFT_SKILL')}>
                    {batch.softSkillTrainerId ? 'Change' : 'Assign'}
                  </Button>
                </span>
              </div>
            </div>
          </div>

          <div className="admin-card">
            <div className="admin-card-head">
              <span className="admin-card-title">Timetable</span>
              <Button variant="outline" style={{ padding: '7px 14px', fontSize: 12.5 }} onClick={() => setTimetableOpen(true)}>
                <IconPlus width={13} height={13} /> Add Entry
              </Button>
            </div>
            <div className="admin-card-body">
              {timetable.length === 0 ? (
                <p style={{ fontSize: 13.5, color: 'var(--color-text-muted)' }}>No timetable entries yet.</p>
              ) : (
                [...timetable]
                  .sort((a, b) => (a.date > b.date ? 1 : -1))
                  .map((t, i) => (
                    <div key={i} className="admin-info-row">
                      <span className="admin-info-label">{formatDate(t.date)}</span>
                      <span className="admin-info-value">
                        {t.topic} — {trainerById[t.trainerId] ? `${trainerById[t.trainerId].firstName} ${trainerById[t.trainerId].lastName}` : 'Trainer'}
                      </span>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>

        <div className="admin-card">
          <div className="admin-card-head">
            <span className="admin-card-title">Students ({assignedStudents.length})</span>
            <div style={{ display: 'flex', gap: 8 }}>
              <Button variant="outline" style={{ padding: '7px 14px', fontSize: 12.5 }} onClick={() => setBulkOpen(true)}>
                <IconUpload width={13} height={13} /> Import
              </Button>
              <Button variant="outline" style={{ padding: '7px 14px', fontSize: 12.5 }} onClick={() => setStudentPickerOpen(true)}>
                <IconPlus width={13} height={13} /> Manage
              </Button>
            </div>
          </div>
          <div className="admin-card-body" style={{ maxHeight: 520, overflowY: 'auto' }}>
            {studentsLoading ? (
              <p style={{ fontSize: 13.5, color: 'var(--color-text-muted)' }}>Loading students…</p>
            ) : assignedStudents.length === 0 ? (
              <p style={{ fontSize: 13.5, color: 'var(--color-text-muted)' }}>No students assigned yet.</p>
            ) : (
              assignedStudents.map((s) => (
                <div key={s.id} className="admin-info-row">
                  <span className="admin-info-label">
                    {s.firstName} {s.lastName}
                  </span>
                  <span className="admin-info-value" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span style={{ color: 'var(--color-text-muted)', fontWeight: 500 }}>{s.email}</span>
                    <button
                      className="admin-action-trigger"
                      onClick={() => setRemoveTarget(s)}
                      aria-label="Remove student"
                      style={{ color: 'var(--color-danger)' }}
                    >
                      <IconTrash width={14} height={14} />
                    </button>
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <BatchFormModal
        open={editOpen}
        mode="edit"
        batch={batch}
        onClose={() => setEditOpen(false)}
        onSubmit={(payload) => batchApi.updateBatch(id, payload)}
        onSuccess={() => {
          setEditOpen(false);
          setToast({ type: 'success', message: 'Batch updated.' });
          load();
        }}
      />

      <UserPickerModal
        open={!!trainerPicker}
        title={trainerPicker === 'TECHNICAL' ? 'Assign Technical Trainer' : 'Assign Soft Skill Trainer'}
        users={trainerPicker === 'TECHNICAL' ? technicalTrainers : softSkillTrainers}
        initialSelectedIds={
          trainerPicker === 'TECHNICAL' ? [batch.technicalTrainerId].filter(Boolean) : [batch.softSkillTrainerId].filter(Boolean)
        }
        multi={false}
        loading={trainersLoading}
        submitting={actionLoading}
        onClose={() => setTrainerPicker(null)}
        onConfirm={handleTrainerAssign}
      />

      <UserPickerModal
        open={studentPickerOpen}
        title="Manage Batch Students"
        users={students}
        initialSelectedIds={batch.studentIds || []}
        multi
        loading={studentsLoading}
        submitting={actionLoading}
        onClose={() => setStudentPickerOpen(false)}
        onConfirm={handleStudentAssign}
      />

      <TimetableEntryModal
        open={timetableOpen}
        trainers={[batch.technicalTrainerId, batch.softSkillTrainerId].filter(Boolean).map((tid) => trainerById[tid]).filter(Boolean).length
          ? [trainerById[batch.technicalTrainerId], trainerById[batch.softSkillTrainerId]].filter(Boolean)
          : trainers}
        onClose={() => setTimetableOpen(false)}
        onSubmit={(payload) => batchApi.addTimetableEntry(id, payload)}
        onSuccess={() => {
          setTimetableOpen(false);
          setToast({ type: 'success', message: 'Timetable entry added.' });
          load();
        }}
      />

      <BulkImportModal
        open={bulkOpen}
        title="Bulk Import Students"
        onClose={() => {
          setBulkOpen(false);
          load();
        }}
        onImport={(file) => batchApi.bulkImportBatchStudents(id, file)}
      />

      <ConfirmDialog
        open={!!removeTarget}
        title="Remove student from batch?"
        description={`${removeTarget?.firstName} ${removeTarget?.lastName} will no longer be part of "${batch.name}".`}
        confirmLabel="Remove"
        danger
        loading={actionLoading}
        onConfirm={handleRemoveStudent}
        onClose={() => setRemoveTarget(null)}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
