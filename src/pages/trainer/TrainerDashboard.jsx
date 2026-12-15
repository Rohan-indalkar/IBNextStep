import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import TrainerLayout from '../../layouts/TrainerLayout';
import PageHeader from '../../components/admin/PageHeader';
import Button from '../../components/Button';
import * as trainerBatchApi from '../../api/trainerBatchApi';

const overviewCards = [
  { key: 'myBatches', label: 'My Batches', description: 'Batches assigned to you' },
  { key: 'activeBatches', label: 'Active Batches', description: 'Ongoing batches' },
  { key: 'totalStudents', label: 'Total Students', description: 'Students across your batches' },
];

export default function TrainerDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadDashboard() {
      try {
        setLoading(true);
        const [statsRes, batchesRes] = await Promise.all([
          trainerBatchApi.stats(),
          trainerBatchApi.myBatches(),
        ]);

        setStats(statsRes.data?.data || null);
        setBatches(batchesRes.data?.data || []);
        setError('');
      } catch (err) {
        console.error(err);
        setError('Unable to load trainer dashboard. Refresh to retry.');
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  return (
    <TrainerLayout>
      <PageHeader
        title="Trainer Overview"
        subtitle="Quick access to your batches, assignments, quizzes, and evaluations."
        actions={
          <Button variant="primary" onClick={() => navigate('/trainer/assignments')}>
            Go to Assignments
          </Button>
        }
      />

      {error && (
        <div className="admin-card" style={{ marginBottom: 24, color: 'var(--color-danger)' }}>
          {error}
        </div>
      )}

      <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', marginBottom: 24 }}>
        {overviewCards.map((card) => (
          <div key={card.key} className="admin-card" style={{ minHeight: 120, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <div className="admin-card-title" style={{ marginBottom: 12 }}>{card.label}</div>
              <p style={{ margin: 0, color: 'var(--color-text-muted)' }}>{card.description}</p>
            </div>
            <div style={{ fontSize: 32, fontWeight: 700, marginTop: 12 }}>
              {loading ? '…' : stats ? stats[card.key] : '—'}
            </div>
          </div>
        ))}
      </div>

      <div className="admin-card" style={{ marginBottom: 24 }}>
        <div className="admin-card-head">
          <span className="admin-card-title">Your Batches</span>
        </div>
        <div className="admin-card-body">
          {loading ? (
            <p>Loading batches...</p>
          ) : batches.length === 0 ? (
            <p>No batches found. Create assignments after batches are available.</p>
          ) : (
            <div style={{ display: 'grid', gap: 12 }}>
              {batches.map((batch) => (
                <div key={batch.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 16, border: '1px solid var(--color-border)', borderRadius: 12, background: 'var(--color-surface)' }}>
                  <div>
                    <div style={{ fontWeight: 700 }}>{batch.name || batch.batchName || 'Untitled batch'}</div>
                    <p style={{ margin: '6px 0 0', color: 'var(--color-text-muted)', fontSize: 13 }}>
                      {batch.courseName ? `${batch.courseName} • ` : ''}
                      {batch.status || batch.batchStatus || 'Active'}
                    </p>
                  </div>
                  <Button variant="secondary" onClick={() => navigate('/trainer/attendance')}>
                    View
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="admin-card">
        <div className="admin-card-head">
          <span className="admin-card-title">Quick Links</span>
        </div>
        <div className="admin-card-body" style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          {[
            { label: 'Assignments', to: '/trainer/assignments' },
            { label: 'Attendance', to: '/trainer/attendance' },
            { label: 'Assessments', to: '/trainer/assessments' },
            { label: 'Quizzes', to: '/trainer/quizzes' },
            { label: 'Study Materials', to: '/trainer/study-materials' },
          ].map((link) => (
            <Button key={link.to} variant="secondary" onClick={() => navigate(link.to)}>
              {link.label}
            </Button>
          ))}
        </div>
      </div>
    </TrainerLayout>
  );
}
