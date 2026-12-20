import { useState, useEffect } from 'react';
import { Check, X, Clock, Undo2, NotebookPen } from 'lucide-react';
import { Ring } from '../../components/MetricGraphs';
const choices = ['PRESENT', 'ABSENT', 'LATE'];
const symbols = [Check, X, Clock];
export default function RollSheet({ students, busy, dirty, onDirty }) {
  const [history, setHistory] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const marks = history.at(-1) || {};
  const status = (s) => marks[s.studentId] || s.status || 'UNMARKED';
  const left = students.filter((s) => status(s) === 'UNMARKED').length;
  const correcting = students.some((s) => s.status);
  function change(next) {
    setHistory((h) => [...h.slice(-49), next]);
    onDirty(true);
  }
  useEffect(() => {
    if (!dirty) return;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  return (
    <>
      <div className="rollOverview">
        <Ring value={students.length - left} total={students.length} label="marked" />
        <div className="stack">
          <div className="row">
            <h2>Class register</h2>
            <small aria-live="polite">
              {left ? left + ' left to mark' : dirty ? 'Ready to save' : 'Attendance recorded'}
            </small>
          </div>
          <div className="rollFilters">
            {['ALL', ...choices, 'UNMARKED'].map((v) => (
              <button
                key={v}
                type="button"
                className={'tone ' + v}
                aria-pressed={filter === v}
                onClick={() => setFilter(v)}
              >
                {v === 'ALL' ? students.length : students.filter((s) => status(s) === v).length}{' '}
                {v.toLowerCase()}
              </button>
            ))}
          </div>
          <div className="row">
            <button
              type="button"
              className="secondary"
              disabled={busy || !left}
              onClick={() => {
                change(
                  Object.fromEntries(
                    students.map((s) => [s.studentId, status(s) === 'UNMARKED' ? 'PRESENT' : status(s)]),
                  ),
                );
                setFilter('ALL');
              }}
            >
              Mark remaining present
            </button>
            <button
              type="button"
              className="secondary"
              disabled={busy || !history.length}
              onClick={() => {
                setHistory((h) => h.slice(0, -1));
                setFilter('ALL');
              }}
            >
              <Undo2 size={16} /> Undo
            </button>
          </div>
        </div>
      </div>
      <input type="hidden" name="action" value={correcting ? 'edit' : 'mark'} />
      <div className="register">
        {filter !== 'ALL' && !students.some((s) => status(s) === filter) && (
          <p>No students in this group. Choose All to see the class.</p>
        )}
        {students.map((s, i) => {
          const name =
            [s.firstName, s.lastName].filter(Boolean).join(' ') || s.email || 'Student ' + (i + 1);
          return (
            <div
              key={s.studentId}
              hidden={filter !== 'ALL' && filter !== status(s)}
              className="registerRow"
            >
              <div className="identity">
                <b aria-hidden="true">{name.slice(0, 1)}</b>
                <div>
                  <strong>{name}</strong>
                  <small>{s.email}</small>
                  {s.monthlyPercentage != null && (
                    <small className={s.monthlyPercentage < 75 ? 'flowBadge wait' : ''}>
                      {s.monthlyPercentage}% this month{s.monthlyPercentage < 75 ? ' · Review' : ''}
                    </small>
                  )}
                </div>
              </div>
              <div className="rollChoices" role="radiogroup" aria-label={name}>
                {choices.map((v, j) => {
                  const Icon = symbols[j];
                  return (
                    <label key={v}>
                      <input
                        name={'status' + i}
                        type="radio"
                        value={v}
                        required
                        disabled={busy}
                        checked={status(s) === v}
                        onChange={() => change({ ...marks, [s.studentId]: v })}
                      />
                      <span className={v}>
                        <Icon size={15} />
                        {v.toLowerCase()}
                      </span>
                    </label>
                  );
                })}
              </div>
              <details>
                <summary>
                  <NotebookPen size={15} /> {s.remarks ? 'Edit note' : 'Note'}
                </summary>
                <input
                  aria-label={'Remarks for ' + name}
                  disabled={busy}
                  onChange={() => onDirty(true)}
                  name={'remarks' + i}
                  defaultValue={s.remarks || ''}
                />
              </details>
            </div>
          );
        })}
      </div>
      {correcting && dirty && (
        <label>
          Reason for correction
          <input
            name="correctionReason"
            placeholder="For example, late check-in confirmed"
            maxLength={240}
            pattern=".*\S.*"
            required
          />
        </label>
      )}
      <div className="row registerFooter">
        <strong>{dirty ? 'Unsaved changes' : correcting ? 'Saved register' : 'New register'}</strong>
        <button className="primary" disabled={busy || !!left || !dirty}>
          {correcting ? 'Save corrections' : 'Save attendance'}
        </button>
      </div>
    </>
  );
}
