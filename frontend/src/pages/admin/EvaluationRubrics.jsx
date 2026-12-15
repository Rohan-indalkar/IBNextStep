import { useCallback, useEffect, useState } from 'react';
import PageHeader from '../../components/admin/PageHeader';
import { ErrorState, CardSkeleton } from '../../components/admin/States';
import Button from '../../components/Button';
import Toast from '../../components/Toast';
import * as rubricApi from '../../api/rubricApi';
import { formatDateTime, titleCase } from '../../utils/format';
import { IconPlus, IconTrash } from '../../components/admin/icons';

function RubricCard({ rubric, onSave }) {
  const [skills, setSkills] = useState(rubric.skills || []);
  const [newSkill, setNewSkill] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function addSkill() {
    if (!newSkill.trim()) return;
    setSkills((prev) => [...prev, newSkill.trim()]);
    setNewSkill('');
  }

  function removeSkill(idx) {
    setSkills((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleSave() {
    if (skills.length === 0) {
      setError('At least one skill is required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave(rubric.trainerType, skills);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="admin-card">
      <div className="admin-card-head">
        <span className="admin-card-title">{titleCase(rubric.trainerType)} Trainer Rubric</span>
        <span className={`admin-badge ${rubric.customized ? 'success' : 'neutral'}`}>{rubric.customized ? 'Customized' : 'Default'}</span>
      </div>
      <div className="admin-card-body">
        {error && <p className="error-text" style={{ marginBottom: 12 }}>{error}</p>}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
          {skills.map((s, i) => (
            <span key={i} className="admin-tag-chip">
              {s}
              <button onClick={() => removeSkill(i)} aria-label={`Remove ${s}`}>
                <IconTrash width={12} height={12} />
              </button>
            </span>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          <input
            placeholder="Add evaluation skill…"
            value={newSkill}
            onChange={(e) => setNewSkill(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addSkill();
              }
            }}
          />
          <Button variant="outline" onClick={addSkill}>
            <IconPlus width={14} height={14} /> Add
          </Button>
        </div>
        {rubric.updatedAt && (
          <p className="hint-text" style={{ marginBottom: 12 }}>
            Last updated {formatDateTime(rubric.updatedAt)}{rubric.updatedByAdminName ? ` by ${rubric.updatedByAdminName}` : ''}
          </p>
        )}
        <Button variant="primary" onClick={handleSave} disabled={saving}>
          {saving ? 'Saving…' : 'Save Rubric'}
        </Button>
      </div>
    </div>
  );
}

export default function EvaluationRubrics() {
  const [rubrics, setRubrics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await rubricApi.getAllRubrics();
      setRubrics(res.data.data || []);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSave(trainerType, skills) {
    await rubricApi.updateRubric(trainerType, skills);
    setToast({ type: 'success', message: 'Rubric updated.' });
    load();
  }

  return (
    <div>
      <PageHeader title="Evaluation Rubrics" subtitle="Define the skills trainers evaluate students on, by trainer type." />

      {loading ? (
        <div className="admin-grid-2">
          <CardSkeleton height={220} />
          <CardSkeleton height={220} />
        </div>
      ) : error ? (
        <div className="admin-card">
          <ErrorState error={error} onRetry={load} />
        </div>
      ) : rubrics.length === 0 ? (
        <div className="admin-card">
          <ErrorState error={{ message: 'No rubric configuration found.' }} onRetry={load} />
        </div>
      ) : (
        <div className="admin-grid-2">
          {rubrics.map((r) => (
            <RubricCard key={r.trainerType} rubric={r} onSave={handleSave} />
          ))}
        </div>
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
