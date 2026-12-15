import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import PageHeader from '../../components/admin/PageHeader';
import Button from '../../components/Button';
import * as assignmentApi from '../../api/assignmentApi';

export default function SubmissionReview() {
  const { id, studentId } = useParams();
  const navigate = useNavigate();
  const [submission, setSubmission] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [marks, setMarks] = useState('');

  useEffect(() => {
    assignmentApi
      .submissionDetail(id, studentId)
      .then((r) => setSubmission(r.data.data))
      .catch(() => {});
  }, [id, studentId]);

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      await assignmentApi.gradeSubmission(id, studentId, { marks: Number(marks), feedback });
      navigate(`/trainer/assignments/${id}`);
    } catch {
      // noop
    }
  }

  return (
    <div>
      <PageHeader
        title={`Submission: ${submission?.studentName || ''}`}
        actions={<Button onClick={() => navigate(-1)}>Back</Button>}
      />
      <div className="admin-card" style={{ maxWidth: 900 }}>
        <div style={{ marginBottom: 12 }}>
          <div>
            <strong>Submitted At</strong>
          </div>
          <div>{submission?.submittedAt || '—'}</div>
        </div>
        <div style={{ marginBottom: 12 }}>
          <div>
            <strong>Files</strong>
          </div>
          {submission?.files?.map((f) => (
            <div key={f.id}>
              <a href={f.url} target="_blank" rel="noreferrer">
                {f.name}
              </a>
            </div>
          ))}
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 12 }}>
            <label>Marks</label>
            <input value={marks} onChange={(e) => setMarks(e.target.value)} />
          </div>
          <div style={{ marginBottom: 12 }}>
            <label>Feedback</label>
            <textarea
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              style={{ width: '100%' }}
            />
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <Button type="submit" variant="primary">
              Save Feedback
            </Button>
            <Button onClick={() => navigate(-1)}>Cancel</Button>
          </div>
        </form>
      </div>
    </div>
  );
}
