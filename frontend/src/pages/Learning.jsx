import { useState, useEffect } from 'react';
import { Download, FileText, RefreshCw, ExternalLink } from 'lucide-react';
import api from '../api/axiosInstance';
import { UnifiedResults } from './student/LearningRecord';
import { useSearchParams } from 'react-router-dom';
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
      {data.totalDays > 0 && (
        <p className="flowNote">
          This month after one more class · Attend:{' '}
          {Math.round(((data.presentCount + data.lateCount + 1) * 100) / (data.totalDays + 1))}% · Miss:{' '}
          {Math.round(((data.presentCount + data.lateCount) * 100) / (data.totalDays + 1))}%. Late counts
          as attended.
        </p>
      )}
      <div className="calendarGrid">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
          <b key={d}>{d}</b>
        ))}
        {Array.from({ length: count }, (_, i) => {
          const entries = data.records.filter((r) => Number(r.date.slice(-2)) === i + 1);
          return (
            <div key={i} style={i ? {} : { gridColumnStart: new Date(year, m - 1, 1).getDay() + 1 }}>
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
function Library({ rows, download }) {
  const [params, set] = useSearchParams();
  const item = params.get('item');
  const [course, choose] = useState(params.get('course') || '');
  const [topic, setTopic] = useState(''),
    [kind, setKind] = useState('');
  const visible = rows.filter(
    (r) =>
      (!item || r.id === item) &&
      (!course || r.courseName === course) &&
      (!kind || r.contentType === kind) &&
      (!topic || r.topic === topic),
  );
  return (
    <>
      {item && (
        <button className="secondary" onClick={() => set({})}>
          Show all materials
        </button>
      )}
      <div className="flowGrid compact">
        <label>
          Course
          <select value={course} onChange={(e) => choose(e.target.value)}>
            <option value="">All courses ({rows.length})</option>
            {[...new Set(rows.map((r) => r.courseName).filter(Boolean))].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        {[
          ['Topic', 'topic', topic, setTopic],
          ['Format', 'contentType', kind, setKind],
        ].map(([label, key, value, update]) => (
          <label key={key}>
            {label}
            <select value={value} onChange={(e) => update(e.target.value)}>
              <option value="">All</option>
              {[...new Set(rows.map((r) => r[key]).filter(Boolean))].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
      {!visible.length && (
        <p>
          No materials match.{' '}
          <button
            className="secondary"
            onClick={() => {
              set({});
              choose('');
              setTopic('');
              setKind('');
            }}
          >
            Clear filters
          </button>
        </p>
      )}
      <div className="learnGrid">
        {visible.map((r) => (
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
    if (path === 'results') return;
    get(path)
      .then((data) => {
        if (live)
          set({
            data,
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
      {group === 'results' ? (
        <UnifiedResults version={version} />
      ) : !result ? (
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
      ) : (
        <Library key={version} rows={result.data} download={download} />
      )}
    </div>
  );
}
