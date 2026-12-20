import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import api from '../api/axiosInstance';
import StatusBadge from '../components/admin/StatusBadge';
import { Loading } from '../components/Loading';
import Quiz from './Quiz';
export default function StudentQuizzes() {
  const [completed, mark] = useState([]);
  const [list, setList] = useState(null),
    [active, select] = useState(null),
    [busy, wait] = useState(null),
    [error, fail] = useState(''),
    [version, reload] = useState(0);
  useEffect(() => {
    let live = true;
    fail('');
    api
      .get('/student/results')
      .then(({ data }) => {
        if (live && Array.isArray(data.data)) mark(data.data.map((r) => r.quizId));
      })
      .catch(() => {
        /* Attempt status is included in the assigned quiz list. */
      });
    api
      .get('/student/quizzes')
      .then((r) => {
        if (live) setList(r.data.data || []);
      })
      .catch((e) => {
        if (live) fail(e.message);
      });
    return () => {
      live = false;
    };
  }, [version]);
  async function start(q) {
    wait(q.id);
    fail('');
    try {
      const res = await api.post('/student/quizzes/' + encodeURIComponent(q.id) + '/start');
      if (!res.data.data?.length) throw Error('This quiz has no questions yet.');
      select({ ...q, questions: res.data.data });
      window.scrollTo(0, 0);
    } catch (e) {
      fail(e.message);
    } finally {
      wait(null);
    }
  }
  const done = (q) => (q.attemptStatus ? q.attemptStatus !== 'IN_PROGRESS' : completed.includes(q.id));
  const item = new URLSearchParams(location.search).get('item');
  if (active)
    return (
      <div className="stack">
        <h1>{active.title}</h1>
        <Quiz
          id={active.id}
          questions={active.questions}
          onDone={() => {
            mark((old) => [...old, active.id]);
            select(null);
            setList(null);
            reload(version + 1);
          }}
        />
      </div>
    );
  return (
    <div className="stack">
      <h1>Quizzes</h1>
      <p>
        During a quiz, switching tabs three times or leaving fullscreen three times ends your attempt.
        Copy, paste and right-click attempts are blocked and logged.
      </p>
      {error && (
        <div role="alert" className="row error-text">
          {error}
          <button className="secondary" onClick={() => reload(version + 1)}>
            Refresh
          </button>
        </div>
      )}
      {!list && !error && <Loading />}
      {list?.length === 0 && <p className="empty">No quizzes assigned yet.</p>}
      <div className="quizGrid">
        {list
          ?.slice()
          .sort((a, b) => Number(b.id === item) - Number(a.id === item))
          .map((q) => (
            <article key={q.id} className="panel stack">
              <div className="row">
                <StatusBadge value={done(q) ? 'COMPLETED' : q.attemptStatus || 'PENDING'} />
                <span className="muted">{q.difficulty}</span>
              </div>
              <h2>{q.title}</h2>
              <p>{q.topic}</p>
              <div className="quizMeta">
                <span>{q.questionCount} questions</span>
                <span>{q.durationMinutes} min</span>
                <span>Pass {q.passingPercentage}%</span>
              </div>
              {done(q) ? (
                <Link
                  className="secondary"
                  to={'/student/work/results?item=' + encodeURIComponent(q.id)}
                >
                  View results
                </Link>
              ) : (
                <button
                  className="primary"
                  disabled={busy !== null}
                  aria-busy={busy === q.id}
                  onClick={() => start(q)}
                >
                  {busy === q.id
                    ? 'Starting…'
                    : q.attemptStatus === 'IN_PROGRESS'
                      ? 'Resume quiz'
                      : 'Start quiz'}
                </button>
              )}
            </article>
          ))}
      </div>
    </div>
  );
}
