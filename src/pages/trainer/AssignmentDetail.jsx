import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import PageHeader from '../../components/admin/PageHeader';
import Button from '../../components/Button';
import * as assignmentApi from '../../api/assignmentApi';

export default function AssignmentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [assignment, setAssignment] = useState(null);
  const [submissions, setSubmissions] = useState([]);

  useEffect(() => {
    assignmentApi.getAssignment(id).then((r) => setAssignment(r.data.data)).catch(() => {});
    assignmentApi.submissions(id).then((r) => setSubmissions(r.data.data || [])).catch(() => {});
  }, [id]);

  return (
    <div>
      <PageHeader title={assignment?.title || 'Assignment'} subtitle={assignment?.description} actions={<div><Button onClick={() => navigate(`/trainer/assignments/${id}/edit`)}>Edit</Button><Button onClick={() => navigate('/trainer/assignments')}>Back</Button></div>} />
      <div className="admin-card">
        <h3>Submissions</h3>
        {submissions.length === 0 && <div>No submissions yet.</div>}
        {submissions.map((s) => (
          <div key={s.studentId} style={{ padding: 8, borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontWeight: 600 }}>{s.studentName}</div>
              <div style={{ fontSize: 13 }}>{s.submittedAt}</div>
            </div>
            <div>
              <button className="link-btn" onClick={() => navigate(`/trainer/assignments/${id}/submissions/${s.studentId}`)}>Review</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
