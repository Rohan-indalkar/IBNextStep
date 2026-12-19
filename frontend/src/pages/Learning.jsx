import { useState, useEffect } from 'react';
import { Download, FileText, RefreshCw, ExternalLink } from 'lucide-react';
import api from '../api/axiosInstance';
import Records from '../components/Records';
const titles = {
  results: 'Results',
  attendance: 'Attendance',
  'study-materials': 'Study materials',
};
const get = async (path) => (await api.get('/student/' + path)).data.data;
function Roll({ data, month }) {
  const [year, m] = month.split('-').map(Number);
  const count = new Date(year, m, 0).getDate();
  return (
    <>
      <div className="row">
        <strong className="rate">
          {data.totalDays ? data.attendancePercentage + '%' : 'No recorded'} attendance
        </strong>
        {['present', 'absent', 'late'].map((k) => (
          <span key={k} className={'tone ' + k.toUpperCase()}>
            {data[k + 'Count']} {k}
          </span>
        ))}
      </div>
      <div className="calendarGrid">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
          <b key={d}>{d}</b>
        ))}
        {Array.from({ length: count }, (_, i) => {
          const entries = data.records.filter((r) => Number(r.date.slice(-2)) === i + 1);
          return (
            <div
              key={i}
              style={i ? {} : { gridColumnStart: new Date(year, m - 1, 1).getDay() + 1 }}
            >
              {i + 1}
              {entries.map((r, j) => (
                <span key={j} className={'tone ' + r.status} title={r.status}>
                  <span>{r.status.toLowerCase()}</span>
                  <b aria-hidden>{r.status[0]}</b>
                </span>
              ))}
            </div>
          );
        })}
      </div>
      {!data.totalDays && <p>No attendance recorded for this month.</p>}
    </>
  );
}
function Scores({ rows, names }) {
  const total = rows.reduce((n, r) => n + r.totalMarks, 0);
  const marks = rows.reduce((n, r) => n + r.obtainedMarks, 0);
  return (
    <>
      <div className="row">
        <strong className="rate">
          {total ? Math.round((100 * marks) / total) + '% overall' : 'Awaiting marks'}
        </strong>
        <span>{rows.length} completed</span>
      </div>
      <div className="learnGrid">
        {rows.map((r, i) => (
          <article className="panel stack" key={r.id || i}>
            <div className="row">
              <strong
                className={
                  'tone ' + (r.pendingManualGrading ? 'LATE' : r.passed ? 'PRESENT' : 'ABSENT')
                }
              >
                {r.pendingManualGrading ? 'Grading' : r.passed ? 'Passed' : 'Needs practice'}
              </strong>
              {r.submittedAt && <small>{new Date(r.submittedAt).toLocaleDateString()}</small>}
            </div>
            <h2>{names[r.quizId] || 'Quiz result ' + (i + 1)}</h2>
            <strong className="rate">
              {r.obtainedMarks} / {r.totalMarks} marks
            </strong>
            <progress value={r.obtainedMarks} max={r.totalMarks || 1} />
            <div className="row">
              <span className="tone PRESENT">{r.correctAnswers} correct</span>
              <span className="tone ABSENT">{r.wrongAnswers} wrong</span>
            </div>
            <details>
              <summary>View details</summary>
              <Records data={r} />
            </details>
          </article>
        ))}
      </div>
    </>
  );
}
function Library({ rows, download }) {
  const [course, choose] = useState('');
  return (
    <>
      <label>
        Course
        <select value={course} onChange={(e) => choose(e.target.value)}>
          <option value="">All courses ({rows.length})</option>
          {[...new Set(rows.map((r) => r.courseName).filter(Boolean))].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <div className="learnGrid">
        {rows
          .filter((r) => !course || course === r.courseName)
          .map((r) => (
            <article key={r.id} className="panel stack">
              <div className="row">
                <strong className="tone resource">
                  <FileText size={16} />
                  {r.contentType}
                </strong>
                <small>{r.difficultyLevel}</small>
              </div>
              <h2>{r.title}</h2>
              <strong>{[r.courseName, r.topic].filter(Boolean).join(' / ')}</strong>
              {r.description && <p>{r.description}</p>}
              {r.files?.map((f) => (
                <button
                  className="secondary fileLink"
                  key={f.fileId}
                  onClick={() =>
                    download(
                      'study-materials/' +
                        encodeURIComponent(r.id) +
                        '/files/' +
                        encodeURIComponent(f.fileId) +
                        '/download',
                      f.fileName,
                    )
                  }
                >
                  <Download size={18} />
                  {f.fileName}
                </button>
              ))}
              {/^https?:\/\//i.test(r.externalUrl) && (
                <a href={r.externalUrl} target="_blank" rel="noreferrer">
                  Open resource <ExternalLink size={16} />
                </a>
              )}
              <small>
                {r.createdByTrainerName} {r.expiryDate && ' - Available until ' + r.expiryDate}
              </small>
            </article>
          ))}
      </div>
    </>
  );
}
export default function Learning({ group }) {
  const [month, setMonth] = useState(() => new Date().toLocaleDateString('sv-SE').slice(0, 7));
  const [version, reload] = useState(0),
    [result, set] = useState(null),
    [error, fail] = useState('');
  const attendance = group === 'attendance';
  const query = '?year=' + month.slice(0, 4) + '&month=' + month.slice(5);
  const path = attendance ? 'attendance/monthly' + query : group;
  useEffect(() => {
    let live = true;
    Promise.all([get(path), path === 'results' ? get('quizzes').catch(() => []) : []])
      .then(([data, list]) => {
        if (live)
          set({
            data,
            names: Object.fromEntries((list || []).map((q) => [q.id, q.title])),
          });
      })
      .catch((e) => {
        if (live) fail(e.message);
      });
    return () => {
      live = false;
    };
  }, [path, version]);
  function refresh() {
    fail('');
    set(null);
    reload((v) => v + 1);
  }
  async function download(url, name) {
    try {
      const { data } = await api.get('/student/' + url, {
        responseType: 'blob',
      });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(data);
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    } catch (e) {
      fail(e.message);
    }
  }
  return (
    <div className="learning stack">
      <header className="row">
        <h1>{titles[group]}</h1>
        <button className="secondary" onClick={refresh}>
          <RefreshCw size={16} /> Refresh
        </button>
      </header>
      {attendance && (
        <div className="row">
          <input
            aria-label="Attendance month"
            type="month"
            value={month}
            onChange={(e) => {
              if (e.target.value) {
                setMonth(e.target.value);
                refresh();
              }
            }}
          />
          <button
            className="secondary"
            onClick={() =>
              download('attendance/monthly/export' + query, 'Attendance-' + month + '.xlsx')
            }
          >
            <Download size={16} /> Monthly report
          </button>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      {!result ? (
        !error && <p role="status">Loading...</p>
      ) : attendance ? (
        <Roll month={month} data={result.data} />
      ) : !result.data?.length ? (
        <p className="panel">
          No{' '}
          {group === 'results'
            ? 'results yet. Completed quizzes will appear here.'
            : 'study materials available yet.'}
        </p>
      ) : group === 'results' ? (
        <Scores rows={result.data} names={result.names} />
      ) : (
        <Library key={version} rows={result.data} download={download} />
      )}
    </div>
  );
}
