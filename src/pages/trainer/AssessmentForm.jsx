import { useEffect, useState, useContext } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import PageHeader from '../../components/admin/PageHeader';
import Button from '../../components/Button';
import * as assessmentApi from '../../api/trainerAssessmentApi';
import * as trainerBatchApi from '../../api/trainerBatchApi';
import { ToastContext } from '../../context/alerts';

const languageOptions = ['JAVA', 'PYTHON3', 'CPP', 'C', 'JAVASCRIPT'];

export default function AssessmentForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { show } = useContext(ToastContext);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [batchId, setBatchId] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [passingMarks, setPassingMarks] = useState(50);
  const [maxAttempts, setMaxAttempts] = useState(1);
  const [allowedLanguages, setAllowedLanguages] = useState(['JAVA']);

  useEffect(() => {
    trainerBatchApi
      .myBatches()
      .then((res) => setBatches(res.data.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!id) return;
    assessmentApi
      .getAssessment(id)
      .then((res) => {
        const data = res.data.data;
        setTitle(data.title || '');
        setDescription(data.description || '');
        setBatchId(data.batchId || '');
        setDurationMinutes(data.durationMinutes || 60);
        setStartTime(data.startTime ? new Date(data.startTime).toISOString().slice(0, 16) : '');
        setEndTime(data.endTime ? new Date(data.endTime).toISOString().slice(0, 16) : '');
        setPassingMarks(data.passingMarks ?? 50);
        setMaxAttempts(data.maxAttempts || 1);
        setAllowedLanguages(data.allowedLanguages || ['JAVA']);
      })
      .catch(() => {});
  }, [id]);

  const toggleLanguage = (lang) => {
    setAllowedLanguages((current) =>
      current.includes(lang) ? current.filter((item) => item !== lang) : [...current, lang],
    );
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    const payload = {
      title,
      description,
      batchId,
      durationMinutes: Number(durationMinutes),
      startTime: startTime ? new Date(startTime).toISOString() : null,
      endTime: endTime ? new Date(endTime).toISOString() : null,
      passingMarks: Number(passingMarks),
      maxAttempts: Number(maxAttempts),
      allowedLanguages,
    };

    try {
      if (id) {
        await assessmentApi.updateAssessment(id, payload);
        show('Assessment updated successfully', 'success');
      } else {
        await assessmentApi.createAssessment(payload);
        show('Assessment created successfully', 'success');
      }
      navigate('/trainer/assessments');
    } catch {
      show('Save failed. Check required fields.', 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <PageHeader
        title={id ? 'Edit Assessment' : 'New Assessment'}
        subtitle="Create a timed coding assessment for your batch."
        actions={<Button onClick={() => navigate('/trainer/assessments')}>Back</Button>}
      />
      <div className="admin-card" style={{ maxWidth: 860 }}>
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 12 }}>
            <label>Title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              style={{ width: '100%' }}
              required
            />
          </div>
          <div style={{ marginBottom: 12 }}>
            <label>Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              style={{ width: '100%' }}
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
            <div>
              <label>Batch</label>
              <select value={batchId} onChange={(e) => setBatchId(e.target.value)} required>
                <option value="">Select batch</option>
                {batches.map((batch) => (
                  <option key={batch.id} value={batch.id}>
                    {batch.name || batch.batchName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label>Duration (minutes)</label>
              <input
                type="number"
                min="1"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                required
              />
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
            <div>
              <label>Start time</label>
              <input
                type="datetime-local"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
              />
            </div>
            <div>
              <label>End time</label>
              <input
                type="datetime-local"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
              />
            </div>
          </div>
          <div
            style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 12 }}
          >
            <div>
              <label>Passing marks</label>
              <input
                type="number"
                min="0"
                value={passingMarks}
                onChange={(e) => setPassingMarks(e.target.value)}
                required
              />
            </div>
            <div>
              <label>Max attempts</label>
              <input
                type="number"
                min="1"
                value={maxAttempts}
                onChange={(e) => setMaxAttempts(e.target.value)}
                required
              />
            </div>
            <div>
              <label>Allowed languages</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
                {languageOptions.map((lang) => (
                  <label key={lang} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <input
                      type="checkbox"
                      checked={allowedLanguages.includes(lang)}
                      onChange={() => toggleLanguage(lang)}
                    />
                    {lang}
                  </label>
                ))}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <Button type="submit" variant="primary" disabled={loading}>
              {loading ? 'Saving…' : 'Save Assessment'}
            </Button>
            <Button onClick={() => navigate('/trainer/assessments')}>Cancel</Button>
          </div>
        </form>
      </div>
    </div>
  );
}
