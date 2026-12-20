import { useEffect, useState, useRef } from 'react';
import { list, localDate } from '../utils/workflow';
import { Link } from 'react-router-dom';
import { dashboardRead } from '../api/axiosInstance';
import { Ring } from './MetricGraphs';
import { streamChat } from './mentor/stream';

const names = {
  attendancePercentage: 'Attendance',
  avgQuizPercentage: 'Quizzes',
  avgCodingPercentage: 'Coding',
};
const entries = (m) => Object.entries(names).filter(([key]) => Number.isFinite(m?.[key]));
const day = (d) => new Date(d).toLocaleDateString('sv-SE');
function streak(rows) {
  const days = new Set(rows.filter((r) => r.submittedAt).map((r) => day(r.submittedAt)));
  const d = new Date();
  if (!days.has(day(d))) d.setDate(d.getDate() - 1);
  let count = 0;
  while (days.has(day(d))) {
    count++;
    d.setDate(d.getDate() - 1);
  }
  return count;
}
export function StudentDesk() {
  const [data, set] = useState(null),
    [now, tick] = useState(Date.now),
    [tip, show] = useState(''),
    [busy, wait] = useState(false);
  const controller = useRef(null);
  useEffect(() => {
    let live = true;
    const timer = setInterval(() => tick(Date.now()), 60000);
    Promise.all(
      ['results/progress', 'results', 'assignments', 'assessments', 'courses', 'quizzes'].map((p) =>
        dashboardRead('/student/' + p).catch(() => null),
      ),
    ).then((items) => {
      if (live) set(items);
    });
    return () => {
      live = false;
      clearInterval(timer);
      controller.current?.abort();
    };
  }, []);
  if (!data)
    return (
      <p className="panel softLoading" role="status">
        Loading your progress...
      </p>
    );
  const [metrics, results, assignments, exams, courses, quizzes] = data;
  const classes = list(courses).flatMap((c) =>
    list(c.timetable)
      .filter((t) => t.date === localDate())
      .map((t) => ({ ...t, batch: c.batch })),
  );
  const pending = list(quizzes).filter((q) => !q.attemptStatus || q.attemptStatus === 'IN_PROGRESS');
  const quiz = Array.isArray(results) ? results : [];
  const fields = entries(metrics);
  const score = fields.length
    ? Math.round(fields.reduce((n, [k]) => n + metrics[k], 0) / fields.length)
    : null;
  const tasks = [
    ...(Array.isArray(assignments) ? assignments : [])
      .filter((a) => !a.submissionStatus)
      .map((a) => ({ ...a, to: 'assignments' })),
    ...(Array.isArray(exams) ? exams : [])
      .filter((e) => !e.attemptStatus || e.attemptStatus === 'IN_PROGRESS')
      .map((e) => ({
        ...e,
        to: 'assessments',
        dueDate:
          e.attemptDeadline && Date.parse(e.attemptDeadline) < Date.parse(e.endTime)
            ? e.attemptDeadline
            : e.endTime,
      })),
  ]
    .filter((t) => Date.parse(t.dueDate) > now && (!t.startTime || Date.parse(t.startTime) <= now))
    .sort((a, b) => Date.parse(a.dueDate) - Date.parse(b.dueDate));
  async function recommend() {
    wait(true);
    show('');
    controller.current = new AbortController();
    try {
      await streamChat(
        {
          question:
            'Recommend two short practice tasks based on these scores. ' +
            fields.map(([k, n]) => n + ' ' + metrics[k] + '%').join(', '),
          records: false,
        },
        controller.current.signal,
        (event) => {
          if (event.delta) show((t) => t + event.delta);
        },
      );
    } catch (e) {
      show(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <section className="panel stack">
      <h2>Today and coming up</h2>
      {(!assignments || !exams) && <small>Some deadlines could not be loaded.</small>}
      {classes.map((c, i) => (
        <Link key={i} className="deskTask" to="/student/work/courses">
          <strong>{c.topic}</strong>
          <span>Today · {c.batch}</span>
        </Link>
      ))}
      {!tasks.length &&
        !pending.length &&
        !classes.length &&
        assignments &&
        exams &&
        courses &&
        quizzes && <p>No pending tasks today.</p>}
      {pending.slice(0, 3).map((q) => (
        <Link key={q.id} className="deskTask" to={'/student/work/quizzes?item=' + q.id}>
          <strong>{q.title}</strong>
          <span>
            {q.attemptStatus ? 'Resume quiz' : 'Pending quiz'} · {q.durationMinutes} min
          </span>
        </Link>
      ))}
      {tasks.slice(0, 5).map((t) => {
        const minutes = Math.ceil((Date.parse(t.dueDate) - now) / 60000);
        return (
          <Link
            className="deskTask"
            key={t.to + (t.id || t.assignmentId)}
            to={'/student/work/' + t.to + '?item=' + encodeURIComponent(t.id || t.assignmentId)}
          >
            <strong>{t.title}</strong>
            <span>
              {day(t.dueDate) === day(now) ? 'Today' : day(t.dueDate)} &middot;{' '}
              {Math.floor(minutes / 60)}h {minutes % 60}m left
            </span>
          </Link>
        );
      })}
      <div className="insight" id="mentor">
        <div className="batchRatio">
          <h2>Placement readiness</h2>
          {score === null ? (
            <p>Waiting for scores</p>
          ) : (
            <Ring value={score} total={100} label="practice score" />
          )}
        </div>
        <div className="chartBars">
          {fields.map(([k, n]) => (
            <div className="metricBar" key={k}>
              <span>{n}</span>
              <strong>{metrics[k]}%</strong>
              <i>
                <b style={{ width: Math.min(100, metrics[k]) + '%' }} />
              </i>
            </div>
          ))}
          <small>
            Average of available attendance, quiz and coding percentages. Official eligibility is
            separate.
          </small>
          {fields.length > 0 && (
            <button className="secondary" onClick={recommend} disabled={busy}>
              {busy ? 'Thinking...' : 'Ask AI Mentor for practice ideas'}
            </button>
          )}
          {tip && <p style={{ whiteSpace: 'pre-wrap' }}>{tip}</p>}
        </div>
      </div>
      {Array.isArray(results) && (
        <div className="row">
          <span className="tone resource">{streak(quiz)} day quiz streak</span>
          <span className="tone PRESENT">{quiz.filter((r) => r.passed).length} quizzes passed</span>
          {quiz.some((r) => r.percentage === 100) && (
            <span className="tone LATE">Perfect score earned</span>
          )}
        </div>
      )}
    </section>
  );
}
export function Heatmap({ students, choose }) {
  return (
    <section className="stack">
      <h2>Class performance</h2>
      <small>Amber marks scores below 60% for coaching review. A dash means no score yet.</small>
      <div className="heatGrid">
        <strong>Student</strong>
        <b>Class</b>
        <b>Quiz</b>
        <b>Code</b>
      </div>
      {students.map((s) => (
        <button type="button" key={s.studentId} className="heatGrid" onClick={() => choose(s)}>
          <strong>{s.studentName}</strong>
          {Object.entries(names).map(([key, label]) => (
            <span
              key={key}
              title={label}
              className={'tone ' + (s[key] == null ? '' : s[key] < 60 ? 'LATE' : 'PRESENT')}
            >
              {s[key] == null ? '-' : Math.round(s[key]) + '%'}
            </span>
          ))}
        </button>
      ))}
    </section>
  );
}
export function Coach({ id }) {
  const [summary, set] = useState(''),
    [busy, wait] = useState(false);
  return (
    <section>
      <button
        type="button"
        className="secondary"
        disabled={busy}
        onClick={async () => {
          wait(true);
          try {
            set(
              (
                await api.post(
                  '/trainer/student-evaluations/metrics/' + encodeURIComponent(id) + '/summary',
                )
              ).data.data,
            );
          } catch (e) {
            set(e.message);
          } finally {
            wait(false);
          }
        }}
      >
        {busy ? 'Preparing...' : 'Draft AI coaching note'}
      </button>
      <small> Sends scores only for AI review. Check the draft before use.</small>
      {summary && <p>{summary}</p>}
    </section>
  );
}
