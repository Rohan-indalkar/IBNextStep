import { useEffect, useState } from 'react';
import Modal from './Modal';
import Button from '../Button';
import useCourseOptions from '../../hooks/useCourseOptions';

export default function BatchFormModal({
  courses: supplied,
  open,
  mode,
  batch,
  onClose,
  onSuccess,
  onSubmit,
}) {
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

  const [step, setStep] = useState(1);
  useEffect(() => {
    if (open) setStep(1);
  }, [open]);
  const dirty =
    name !== (batch?.name || '') ||
    courseId !== (batch?.courseId || '') ||
    startDate !== (batch?.startDate || '') ||
    endDate !== (batch?.endDate || '');
  function close() {
    if (!submitting && (!dirty || window.confirm('Discard your changes to this batch?'))) onClose();
  }
  async function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim() || !courseId) {
      setError('Enter a batch name and choose a course.');
      setStep(1);
      return;
    }
    setError('');
    if (step === 1 && !isEdit) {
      setStep(2);
      return;
    }
    if (!startDate || !endDate || endDate < startDate) {
      setError('Choose a valid date range.');
      return;
    }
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
      onClose={close}
      title={isEdit ? 'Edit Batch' : 'Add Batch'}
      footer={
        <>
          <Button variant="ghost" onClick={close} disabled={submitting}>
            Cancel
          </Button>
          {!isEdit && step === 2 && (
            <Button variant="ghost" disabled={submitting} onClick={() => setStep(1)}>
              Back
            </Button>
          )}
          <Button variant="primary" form="batchDetails" type="submit" disabled={submitting}>
            {submitting
              ? 'Saving…'
              : isEdit
                ? 'Save changes'
                : step === 1
                  ? 'Continue'
                  : 'Create Batch'}
          </Button>
        </>
      }
    >
      <form id="batchDetails" onSubmit={handleSubmit}>
        {!isEdit && (
          <div className="stepLabel">
            Step {step} of 2 &middot; {step === 1 ? 'Batch details' : 'Schedule'}
            <progress value={step} max={2} />
          </div>
        )}
        {error && (
          <p className="error-text" style={{ marginBottom: 12 }}>
            {error}
          </p>
        )}
        <div className="admin-form-grid">
          {(isEdit || step === 1) && (
            <>
              <div className="field span-2">
                <label htmlFor="batchName">Batch name</label>
                <input
                  id="batchName"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="field span-2">
                <label htmlFor="batchCourse">Course</label>
                <select
                  id="batchCourse"
                  required
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                >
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
            </>
          )}
          {(isEdit || step === 2) && (
            <>
              <div className="field">
                <label htmlFor="startDate">Start date</label>
                <input
                  id="startDate"
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="endDate">End date</label>
                <input
                  id="endDate"
                  min={startDate}
                  type="date"
                  required
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </>
          )}
        </div>
      </form>
    </Modal>
  );
}
