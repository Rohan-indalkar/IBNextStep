import { useEffect, useState } from 'react';
import Modal from './Modal';
import Button from '../Button';
import * as userApi from '../../api/userApi';

// role is fixed per page (Students/Trainers/HR Users each call this with a
// constant role) — CreateUserRequest.role is set from that, never guessed.
export default function UserFormModal({ open, mode, role, roleLabel, user, departments, onClose, onSuccess }) {
  const isEdit = mode === 'edit';
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [trainerType, setTrainerType] = useState('TECHNICAL');
  const [departmentId, setDepartmentId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setFirstName(user?.firstName || '');
      setLastName(user?.lastName || '');
      setEmail(user?.email || '');
      setTrainerType(user?.trainerType || 'TECHNICAL');
      setDepartmentId(user?.departmentId || '');
      setError('');
    }
  }, [open, user]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (isEdit) {
        const payload = { firstName, lastName, departmentId: departmentId || null };
        if (role === 'TRAINER') payload.trainerType = trainerType;
        await userApi.updateUser(user.id, payload);
      } else {
        const payload = { firstName, lastName, email, role, departmentId: departmentId || null };
        if (role === 'TRAINER') payload.trainerType = trainerType;
        await userApi.createUser(payload);
      }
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
      title={isEdit ? `Edit ${roleLabel}` : `Add ${roleLabel}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Saving…' : isEdit ? 'Save changes' : `Create ${roleLabel}`}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit}>
        {error && <p className="error-text" style={{ marginBottom: 12 }}>{error}</p>}
        <div className="admin-form-grid">
          <div className="field">
            <label htmlFor="firstName">First name</label>
            <input id="firstName" required value={firstName} onChange={(e) => setFirstName(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="lastName">Last name</label>
            <input id="lastName" required value={lastName} onChange={(e) => setLastName(e.target.value)} />
          </div>
          <div className="field span-2">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              required
              value={email}
              disabled={isEdit}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
            />
            {isEdit && <span className="hint-text">Email can't be changed after account creation.</span>}
          </div>
          {role === 'TRAINER' && (
            <div className="field">
              <label htmlFor="trainerType">Trainer type</label>
              <select id="trainerType" value={trainerType} onChange={(e) => setTrainerType(e.target.value)}>
                <option value="TECHNICAL">Technical</option>
                <option value="SOFT_SKILL">Soft Skill</option>
              </select>
            </div>
          )}
          <div className="field">
            <label htmlFor="departmentId">Department</label>
            <select id="departmentId" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
              <option value="">— None —</option>
              {(departments || []).map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        {!isEdit && <p className="hint-text">Login credentials will be emailed to this address automatically.</p>}
      </form>
    </Modal>
  );
}
