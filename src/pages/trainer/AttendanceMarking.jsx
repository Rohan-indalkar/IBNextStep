import { useEffect, useState } from 'react';
import PageHeader from '../../components/admin/PageHeader';
import Button from '../../components/Button';
import * as attendanceApi from '../../api/trainerAttendanceApi';

export default function AttendanceMarking() {
  const [batchId, setBatchId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [students, setStudents] = useState([]);

  useEffect(() => {
    if (!batchId) return;
    attendanceApi
      .getStudentList(batchId, date)
      .then((r) => setStudents(r.data.data || []))
      .catch(() => setStudents([]));
  }, [batchId, date]);

  function togglePresent(idx) {
    const copy = students.slice();
    copy[idx].present = !copy[idx].present;
    setStudents(copy);
  }

  async function save() {
    const payload = students.map((s) => ({ studentId: s.id, present: !!s.present, date }));
    try {
      await attendanceApi.markAttendance({ batchId, attendance: payload });
      // simple feedback
      alert('Saved');
    } catch {}
  }

  return (
    <div>
      <PageHeader title="Mark Attendance" />
      <div className="admin-card">
        <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          <input placeholder="Batch ID" value={batchId} onChange={(e) => setBatchId(e.target.value)} />
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <Button
            onClick={() => {
              if (batchId)
                attendanceApi
                  .getStudentList(batchId, date)
                  .then((r) => setStudents(r.data.data || []))
                  .catch(() => setStudents([]));
            }}
          >
            Load
          </Button>
        </div>

        {students.length === 0 && <div>No students loaded.</div>}
        {students.map((s, idx) => (
          <div
            key={s.id}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              padding: 8,
              borderBottom: '1px solid #eee',
            }}
          >
            <div>{s.name}</div>
            <div>
              <label style={{ marginRight: 8 }}>
                <input type="checkbox" checked={!!s.present} onChange={() => togglePresent(idx)} />{' '}
                Present
              </label>
            </div>
          </div>
        ))}

        <div style={{ marginTop: 12 }}>
          <Button onClick={save} variant="primary">
            Save Attendance
          </Button>
        </div>
      </div>
    </div>
  );
}
