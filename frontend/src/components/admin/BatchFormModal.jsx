import { useEffect, useState } from 'react';
import Modal from './Modal';
import Button from '../Button';
import useCourseOptions from '../../hooks/useCourseOptions';

export default function BatchFormModal({ courses: supplied, open, mode, batch, onClose, onSuccess, onSubmit }) {
  const isEdit = mode === 'edit';
  const options = useCourseOptions(open && !supplied);
  const courses = supplied ?? options.courses;
  const [name, setName] = useState('');
  const [courseId, setCourseId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setName(batch?.name || '');
      setCourseId(batch?.courseId || '');
      setStartDate(batch?.startDate || '');
      setEndDate(batch?.endDate || '');
      setError('');
    }
  }, [open, batch]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await onSubmit({ name, courseId, startDate, endDate });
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
      title={isEdit ? 'Edit Batch' : 'Add Batch'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Saving…' : isEdit ? 'Save changes' : 'Create Batch'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit}>
        {error && <p className="error-text" style={{ marginBottom: 12 }}>{error}</p>}
        <div className="admin-form-grid">
          <div className="field span-2">
            <label htmlFor="batchName">Batch name</label>
            <input id="batchName" required value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="field span-2">
            <label htmlFor="batchCourse">Course</label>
            <select id="batchCourse" required value={courseId} onChange={(e) => setCourseId(e.target.value)}>
              <option value="" disabled>
                Select a course
              </option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="startDate">Start date</label>
            <input id="startDate" type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="endDate">End date</label>
            <input id="endDate" type="date" required value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
        </div>
      </form>
    </Modal>
  );
}
