import { useState } from 'react';
import Modal from './Modal';
import Button from '../Button';

export default function TimetableEntryModal({ open, trainers, onClose, onSubmit, onSuccess }) {
  const [date, setDate] = useState('');
  const [topic, setTopic] = useState('');
  const [trainerId, setTrainerId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  function reset() {
    setDate('');
    setTopic('');
    setTrainerId('');
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await onSubmit({ date, topic, trainerId });
      reset();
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
      onClose={() => {
        reset();
        onClose();
      }}
      title="Add Timetable Entry"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Adding…' : 'Add Entry'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit}>
        {error && <p className="error-text" style={{ marginBottom: 12 }}>{error}</p>}
        <div className="field">
          <label htmlFor="tteDate">Date</label>
          <input id="tteDate" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="tteTopic">Topic</label>
          <input id="tteTopic" required value={topic} onChange={(e) => setTopic(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="tteTrainer">Trainer</label>
          <select id="tteTrainer" required value={trainerId} onChange={(e) => setTrainerId(e.target.value)}>
            <option value="" disabled>
              Select a trainer
            </option>
            {trainers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.firstName} {t.lastName}
              </option>
            ))}
          </select>
        </div>
      </form>
    </Modal>
  );
}
