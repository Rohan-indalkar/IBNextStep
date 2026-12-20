import { Link, useSearchParams } from 'react-router-dom';
import { useState } from 'react';
import { Award, CalendarDays, ArrowUpRight } from 'lucide-react';
import { Badge, DataState, External, Meter } from '../../components/Flow';
import { list, localDate, pretty, useData, when, words } from '../../utils/workflow';
import AssignmentDetail from './AssignmentDetail';
import Scores from './QuizScores';

const base = '/student/work/';
const avg = (rows, f) => {
  const scores = list(rows).map(f).filter(Number.isFinite);
  return scores.length ? scores.reduce((sum, x) => sum + x, 0) / scores.length : null;
};
const byId = (rows, item) => list(rows).filter((r) => !item || (r.id || r.code) === item);
export function MockList({ rows }) {
  return (
    <div className="flowGrid">
      {rows.length === 0 && (
        <p className="panel">No mock interviews yet. Scheduled sessions appear here.</p>
      )}
      {rows.map((r) => (
        <article className="flowCard" key={r.id}>
          <div className="flowLine">
            <Badge tone={r.status === 'PUBLISHED' ? 'good' : 'calm'}>
              {r.status === 'EVALUATED' ? 'Awaiting feedback' : words(r.status)}
            </Badge>
            <small>{r.minutes} min</small>
          </div>
          <h3>{words(r.type)} interview</h3>
          <p>
            {r.trainer} · {when(r.scheduledAt)}
          </p>
          {r.status === 'SCHEDULED' && (
            <External url={r.link}>
              Join interview <ArrowUpRight size={15} />
            </External>
          )}
          {r.reason && <p>{r.reason}</p>}
          {r.notes && <p>{r.notes}</p>}
          {r.score != null && (
            <>
              <strong className="flowStat">{r.score} / 10</strong>
              {Object.entries(r.scores || {}).map(([key, n]) => (
                <Meter key={key} label={key} value={n * 10} />
              ))}
            </>
          )}
          {['strengths', 'weaknesses', 'suggestions'].map(
            (k) =>
              r[k]?.length > 0 && (
                <div key={k}>
                  <strong>{words(k)}</strong>
                  <p>{r[k].join(' · ')}</p>
                </div>
              ),
          )}
          {r.feedback && <p>{r.feedback}</p>}
        </article>
      ))}
    </div>
  );
}
export function Feedback({ record }) {
  return (
    <div className="flowGrid">
      {[...list(record?.feedback), ...list(record?.english)]
        .sort(
          (a, b) =>
            Date.parse(b.evaluatedAt || b.reviewedAt) - Date.parse(a.evaluatedAt || a.reviewedAt),
        )
        .map((r, i) => (
          <article key={i} className="flowCard">
            <div className="flowLine">
              <Badge>{r.reviewedAt ? 'Communication' : words(r.trainerType)}</Badge>
              <small>{when(r.evaluatedAt || r.reviewedAt)}</small>
            </div>
            {r.trainerName && (
              <h3>
                {r.trainerName} · {r.batch}
              </h3>
            )}
            {r.score != null && (
              <strong className="flowStat">
                {r.score}
                {r.reviewedAt ? '%' : ' / 10'}
              </strong>
            )}
            {r.reviewedAt && (
              <p>
                Fluency {r.fluency} · Grammar {r.grammar} · Listening {r.listening} · Pronunciation{' '}
                {r.pronunciation} (out of 5)
              </p>
            )}
            {r.eligible != null && (
              <Badge tone={r.eligible ? 'good' : 'wait'}>
                {r.eligible ? 'Trainer approved' : 'Needs improvement'}
              </Badge>
            )}
            <p>{r.feedback || r.remarks || 'No additional notes.'}</p>
          </article>
        ))}
      {!record?.feedback?.length && !record?.english?.length && (
        <p className="panel">Your trainer’s feedback will appear here.</p>
      )}
    </div>
  );
}
export function WorkScores({ rows, coding }) {
  return (
    <div className="flowGrid">
      {!rows.length && <p className="panel">No submissions yet.</p>}
      {rows.map((r, i) => (
        <article className="flowCard" key={i}>
          <div className="flowLine">
            <Badge tone={r.status === 'AUTO_SUBMITTED_VIOLATION' ? 'wait' : 'good'}>
              {words(r.status)}
            </Badge>
            <small>{when(r.submittedAt)}</small>
          </div>
          <h3>{r.title}</h3>
          {coding ? (
            <>
              <strong>
                {r.marks ?? 'Pending'} {r.total > 0 ? ' / ' + r.total : ''} marks
              </strong>
              <p>
                Attempt {r.attemptNumber} · {r.passingMarks} to pass
              </p>
              {r.total > 0 && r.marks != null && (
                <Meter
                  label={r.marks >= r.passingMarks ? 'Passed' : 'Needs practice'}
                  value={(100 * r.marks) / r.total}
                />
              )}
            </>
          ) : (
            <>
              <strong>{r.rating != null ? r.rating + ' / 5 rating' : 'Awaiting review'}</strong>
              <p>{r.feedback}</p>
            </>
          )}
        </article>
      ))}
    </div>
  );
}
export function Performance({ record, quizzes, names, student = false }) {
  const [tab, pick] = useState('Quizzes');
  const [params] = useSearchParams();
  const item = params.get('item');
  const scores = {
    Quizzes: avg(
      quizzes,
      (r) => r.percentage ?? (r.totalMarks ? (100 * r.obtainedMarks) / r.totalMarks : null),
    ),
    Coding: avg(record?.coding, (r) =>
      r.total > 0 && r.marks != null ? (100 * r.marks) / r.total : null,
    ),
    Assignments: avg(record?.assignments, (r) => (r.rating != null ? r.rating * 20 : null)),
    Interviews: avg(record?.interviews, (r) => (r.score != null ? r.score * 10 : null)),
    Attendance:
      record?.attendancePercentage ?? avg(record?.attendance, (r) => (r.status === 'ABSENT' ? 0 : 100)),
  };
  const weak = Object.entries(scores)
    .filter(([, v]) => Number.isFinite(v))
    .sort((a, b) => a[1] - b[1])[0];
  const actions = {
    Quizzes: 'quizzes',
    Coding: 'assessments',
    Assignments: 'assignments',
    Interviews: 'mock-interviews',
    Attendance: 'attendance',
  };
  return (
    <>
      <div className="flowBanner">
        <h2>Performance by activity</h2>
        <div className="flowGrid compact">
          {Object.entries(scores).map(([k, n]) => (
            <Meter key={k} label={k} value={n} />
          ))}
        </div>
        <small>
          Average per activity. Assignment ratings use a five-point scale. Coding shows completed
          attempts. Eligibility depends on the drive.
        </small>
        {weak && weak[1] < 100 && (
          <div className="flowActions">
            <Badge tone="wait">
              Review {weak[0].toLowerCase()} · {pretty(weak[1])}%
            </Badge>
            {student && (
              <Link className="flowLink" to={base + actions[weak[0]]}>
                Open {weak[0].toLowerCase()} →
              </Link>
            )}
          </div>
        )}
      </div>
      <div className="flowTabs">
        {[...Object.keys(scores), 'Feedback'].map((k) => (
          <button key={k} className={tab === k ? 'primary' : 'secondary'} onClick={() => pick(k)}>
            {k}
          </button>
        ))}
      </div>
      {tab === 'Quizzes' &&
        (quizzes.length ? (
          student ? (
            <Scores
              rows={[...quizzes].sort((a, b) => Number(b.quizId === item) - Number(a.quizId === item))}
              names={names}
            />
          ) : (
            <ul className="flowList panel">
              {quizzes.map((r, i) => (
                <li key={i}>
                  <Meter label={r.title} value={r.percentage} />
                  <small>{when(r.submittedAt)}</small>
                </li>
              ))}
            </ul>
          )
        ) : (
          <p className="panel">No quiz results yet.</p>
        ))}
      {tab === 'Coding' && <WorkScores rows={list(record?.coding)} coding />}
      {tab === 'Assignments' && <WorkScores rows={list(record?.assignments)} />}
      {tab === 'Interviews' && <MockList rows={list(record?.interviews)} />}
      {tab === 'Feedback' && <Feedback record={record} />}
      {tab === 'Attendance' &&
        (student ? (
          <Link to={base + 'attendance'} className="secondary">
            Open attendance calendar and download report
          </Link>
        ) : (
          <ul className="flowList panel">
            {list(record?.attendance).map((r, i) => (
              <li className="flowLine" key={i}>
                {r.date}
                <Badge tone={r.status === 'ABSENT' ? 'alert' : 'good'}>{words(r.status)}</Badge>
              </li>
            ))}
            {!record?.attendance?.length && <li>No attendance recorded yet.</li>}
          </ul>
        ))}
    </>
  );
}

export function UnifiedResults({ version }) {
  const record = useData('/student/learning-record', version);
  const summary = useData('/student/results/progress', version);
  const quiz = useData('/student/results', version);
  const titles = useData('/student/quizzes', version);
  const names = Object.fromEntries(list(titles.data).map((q) => [q.id, q.title]));
  return (
    <div className="workflow stack">
      {[record, summary, quiz, titles].map((q, i) => q.error && <DataState key={i} query={q} />)}
      {record.loading || quiz.loading ? (
        <p role="status">Loading performance…</p>
      ) : (
        <Performance
          record={{ ...record.data, ...summary.data }}
          quizzes={list(quiz.data)}
          names={names}
          student
        />
      )}
    </div>
  );
}

function Coursework({ item, rows }) {
  const selected = useData(item ? '/student/assignments/' + encodeURIComponent(item) : null);
  const [filter, set] = useState('All');
  if (item)
    return (
      <>
        <Link className="flowLink" to={base + 'assignments'}>
          ← All assignments
        </Link>
        <DataState query={selected}>
          <section className="panel">
            {selected.data && <AssignmentDetail key={item} assignment={selected.data} />}
          </section>
        </DataState>
      </>
    );
  const visible = rows.filter(
    (r) => filter === 'All' || (filter === 'Submitted') === !!r.submissionStatus,
  );
  return (
    <>
      <div className="flowTabs">
        {['All', 'Pending', 'Submitted'].map((k) => (
          <button className={k === filter ? 'primary' : 'secondary'} key={k} onClick={() => set(k)}>
            {k}
          </button>
        ))}
      </div>
      <div className="flowGrid">
        {visible.map((r) => (
          <article className="flowCard" key={r.assignmentId || r.id}>
            <div className="flowLine">
              <Badge tone={r.submissionStatus ? 'good' : 'wait'}>
                {words(r.submissionStatus || 'Pending')}
              </Badge>
              <small>{r.courseName}</small>
            </div>
            <h2>{r.title}</h2>
            <p>
              {r.topic} · {r.questionCount} questions
            </p>
            <p>Due {when(r.dueDate)}</p>
            {r.rating != null && <strong>{r.rating} / 5</strong>}
            <Link className="secondary" to={'?item=' + encodeURIComponent(r.assignmentId || r.id)}>
              {r.submissionStatus ? 'View submission' : 'Open assignment'}
            </Link>
          </article>
        ))}
      </div>
      {!visible.length && <p className="panel">No assignments in this view.</p>}
    </>
  );
}
const titles = {
  courses: 'My courses',
  assignments: 'Assignments',
  evaluations: 'Evaluations',
  'mock-interviews': 'Mock interviews',
  certificates: 'Certificates',
  achievements: 'My achievements',
};
export default function LearningRecord({ group }) {
  const [params] = useSearchParams(),
    item = params.get('item');
  const path =
    {
      courses: 'courses',
      assignments: 'assignments',
      certificates: 'certificates',
      achievements: 'results',
    }[group] || 'learning-record';
  const query = useData('/student/' + path);
  const rows = list(query.data);
  const awarded = rows.filter((r) => r.passed && !r.pendingManualGrading);
  return (
    <div className="workflow stack">
      <h1>{titles[group]}</h1>
      <DataState query={query}>
        {group === 'assignments' && <Coursework rows={rows} item={item} />}
        {group === 'courses' && (
          <div className="flowGrid">
            {rows.map((b) => (
              <article className="flowCard" key={b.batchId}>
                <Badge>{words(b.status)}</Badge>
                <h2>{b.course}</h2>
                <p>{b.batch}</p>
                <ul className="flowList">
                  {list(b.timetable)
                    .filter((t) => t.date >= localDate())
                    .sort((a, b) => a.date.localeCompare(b.date))
                    .slice(0, 4)
                    .map((t, i) => (
                      <li key={i}>
                        <CalendarDays size={15} /> {t.date} · {t.topic}
                      </li>
                    ))}
                </ul>
                <Link
                  className="secondary"
                  to={base + 'study-materials?course=' + encodeURIComponent(b.course)}
                >
                  Course materials
                </Link>
              </article>
            ))}
            {!rows.length && (
              <p className="panel">
                No courses assigned. Contact your administrator to check your batch.
              </p>
            )}
          </div>
        )}
        {group === 'mock-interviews' && (
          <>
            {item && <Link to={base + group}>Show all interviews</Link>}
            <MockList rows={byId(query.data?.interviews, item)} />
          </>
        )}
        {group === 'evaluations' && <Feedback record={query.data} />}
        {group === 'certificates' && (
          <div className="flowGrid">
            {byId(rows, item).map((r) => (
              <article key={r.code} className="flowCard">
                <Award size={32} />
                <h2>{r.program}</h2>
                <strong>{r.recipient}</strong>
                <Badge tone={r.revokedAt ? 'alert' : 'good'}>{r.revokedAt ? 'Revoked' : 'Valid'}</Badge>
                <p>Issued {when(r.issuedAt)}</p>
                <Link className="secondary" to={'/verify?code=' + encodeURIComponent(r.code)}>
                  Verify certificate
                </Link>
              </article>
            ))}
            {!byId(rows, item).length && <p className="panel">No certificates available.</p>}
          </div>
        )}
        {group === 'achievements' && (
          <div className="flowGrid">
            {[
              ['Quizzes passed', awarded.length],
              ['Perfect scores', awarded.filter((r) => r.percentage === 100).length],
            ].map(([label, n]) => (
              <article className="flowCard" key={label}>
                <Award />
                <strong className="flowStat">{n}</strong>
                <h2>{label}</h2>
              </article>
            ))}
            <Link className="flowCard" to={base + 'certificates'}>
              View certificates →
            </Link>
          </div>
        )}
      </DataState>
    </div>
  );
}
