import { useEffect, useState } from 'react';
import PageHeader from '../../components/admin/PageHeader';
import Button from '../../components/Button';
import DataTable from '../../components/admin/DataTable';
import * as trainerBatchApi from '../../api/trainerBatchApi';
import * as attendanceApi from '../../api/trainerAttendanceApi';

export default function Attendance() {
  const [batchId, setBatchId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [students, setStudents] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    trainerBatchApi.myBatches()
      .then((res) => setBatches(res.data.data || []))
      .catch(() => setBatches([]));
  }, []);

  async function loadStudents() {
    if (!batchId) return;
    setLoading(true);
    try {
      const res = await attendanceApi.getStudentList(batchId, date);
      setStudents(res.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const columns = [
    { key: 'name', header: 'Student', render: (s) => `${s.firstName} ${s.lastName}` },
    { key: 'status', header: 'Status', render: (s) => s.status || '—' },
  ];

  return (
    <div>
      <PageHeader title="Attendance" subtitle="Mark and review attendance for your batches." actions={<Button variant="primary" onClick={loadStudents}>Load Students</Button>} />
      <div className="admin-card">
        <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
          <select value={batchId} onChange={(e) => setBatchId(e.target.value)} style={{ padding: 10 }}>
            <option value="">Select batch</option>
            {batches.map((batch) => (
              <option key={batch.id} value={batch.id}>
                {batch.name || batch.batchName || 'Untitled batch'}
              </option>
            ))}
          </select>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>

        <DataTable columns={columns} rows={students} loading={loading} error={null} getRowKey={(r) => r.id} />
      </div>
    </div>
  );
}
