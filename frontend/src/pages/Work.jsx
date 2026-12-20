import { Loading } from '../components/Loading';
import { threshold } from '../api/catalog.json';
import { lazy, Suspense } from 'react';
import BatchReview from './trainer/BatchReview';
import { useState, useEffect, useRef, useContext, useCallback } from 'react';
import { Navigate, useParams, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/session';
import { ToastContext } from '../context/alerts';
import { available, execute, shape, schema, missing } from '../api/operations';
import { title } from '../utils/title';
import Fields from '../components/Fields';
import Records from '../components/Records';
import Assessments from './Assessments';
import AssignmentDetail from './student/AssignmentDetail';
import StudentQuizzes from './StudentQuizzes';
import Resume from './Resume';

const EMPTY = {};
const names = {
  myNotifications: 'Inbox',
  markAsRead: 'Mark as read',
  myResume: 'My resume',
  verify: 'Verify certificate',
  insights: 'Recruitment insights',
  practice: 'Generate practice plan',
  compare: 'Compare batches',
  review_1: 'English review',
  issue: 'Issue certificate',
  revoke: 'Revoke certificate',
  english: 'English progress',
  timeline: 'Student timeline',
  admission: 'Record admission',
  outcome: 'Record hiring outcome',
};
function label(o) {
  if (o.path === '/trainer/assignments' && o.method === 'post') return 'Create assignment';
  if (o.path === '/trainer/assignments' && o.method === 'get') return 'All assignments';
  if (o.path === '/trainer/assignments/generate-ai') return 'Generate with AI';
  if (o.path === '/student/assignments/{id}') return 'Open assignment';
  if (o.path === '/trainer/students/{studentId}/resume/analyze') return 'Analyze with AI';
  if (o.path === '/trainer/students/{studentId}/resume/review') return 'Send feedback';
  if (o.path === '/trainer/students/{studentId}/resume/auto-review') return 'Apply AI decision';
  if (o.path === '/trainer/resumes/auto-review-all') return 'Review all with AI';
  const last = o.path.split('/').pop(),
    verb = o.id.replace(/_\d+$/, '');
  return (
    names[o.id] ||
    (/^(getOne|get|list|create|update|delete|stats)$/.test(verb)
      ? {
          getOne: 'View details',
          get: 'View details',
          list: 'Browse',
          create: 'Create',
          update: 'Edit',
          delete: 'Delete',
          stats: 'Statistics',
        }[verb] + (/^[a-z]/.test(last) ? ' ' + last.replaceAll('-', ' ') : '')
      : title(verb))
  );
}
export function Work({ group, role, only, initial = EMPTY }) {
  const { show } = useContext(ToastContext);
  const choices = available(role, group).filter((o) => !only || o.path === only);
  const first =
    choices.find(
      (o) =>
        o.method === 'get' &&
        !o.params.some((p) => p.required) &&
        !o.path.includes('export') &&
        !o.path.endsWith('/file'),
    ) || choices[0];
  const dirty = useRef(false);
  useEffect(() => {
    function warn(e) {
      if (dirty.current) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    function leaving(e) {
      const a = e.target.closest('a[href]');
      if (
        !dirty.current ||
        !a ||
        e.defaultPrevented ||
        e.ctrlKey ||
        e.metaKey ||
        a.target ||
        a.pathname === location.pathname
      )
        return;
      if (!confirm('Leave this page and discard your changes?')) {
        e.preventDefault();
        e.stopPropagation();
      } else dirty.current = false;
    }
    window.addEventListener('beforeunload', warn);
    document.addEventListener('click', leaving, true);
    return () => {
      window.removeEventListener('beforeunload', warn);
      document.removeEventListener('click', leaving, true);
    };
  }, []);
  const [op, setOp] = useState(first),
    [args, setArgs] = useState(initial),
    [result, setResult] = useState(),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const request = useRef(0);
  const run = useCallback(
    async (action, values) => {
      const n = ++request.current;
      setError('');
      setBusy(true);
      setResult(undefined);
      try {
        const res = await execute(action, values);
        if (request.current !== n) return;
        dirty.current = false;
        setResult(res);
        if (action.method !== 'get') show(res.message || 'Saved successfully');
      } catch (e) {
        if (request.current === n) setError(e.message);
      } finally {
        if (request.current === n) setBusy(false);
      }
    },
    [show],
  );
  useEffect(() => {
    if (
      first?.method === 'get' &&
      !first.params.some((p) => p.required) &&
      !first.path.includes('export')
    )
      run(first, initial);
  }, [first, initial, run]);
  useEffect(() => {
    if (group !== 'notifications') return;
    const update = () => {
      if (op?.method === 'get' && !dirty.current) run(op, initial);
    };
    window.addEventListener('inbox-updated', update);
    return () => window.removeEventListener('inbox-updated', update);
  }, [op, group, initial, run]);
  if (!op) return <Navigate to="/access-denied" replace />;
  const fields = shape(op),
    data = result?.data;
  function choose(next, record = {}) {
    if (dirty.current && !confirm('Discard your unsaved changes?')) return;
    dirty.current = false;
    const values = {};
    for (const p of next.params) if (record[p.name] != null) values[p.name] = record[p.name];
    if (next.path.includes('{id}'))
      values.id =
        record.id ||
        record.assignmentId ||
        record.assessmentId ||
        record.quizId ||
        record.placementId ||
        record.applicationId;
    if (next.method === 'put' && next.body && record.id) {
      const props = schema(next.body)?.properties || {};
      values.payload = Object.fromEntries(
        Object.keys(props)
          .filter(
            (k) =>
              record[k] != null &&
              !['object', 'array'].includes(props[k].type) &&
              props[k].format !== 'date-time',
          )
          .map((k) => [k, record[k]]),
      );
    }
    if (
      next.method === 'put' &&
      next.mime.includes('multipart') &&
      next.body?.properties?.data &&
      record.id
    ) {
      const properties = schema(next.body.properties.data).properties;
      const data = {};
      for (const key of Object.keys(properties || {})) {
        if (record[key] != null && properties[key].format !== 'date-time') data[key] = record[key];
      }
      values.payload = { data };
    }
    setOp(next);
    setArgs(values);
    setResult(undefined);
    setError('');
    window.scrollTo(0, 0);
    if (next.method === 'get' && next.params.every((p) => !p.required || values[p.name] != null))
      run(next, values);
  }
  function submit(e) {
    e.preventDefault();
    if (missing(fields, args)) {
      setError('Complete the required fields before continuing.');
      return;
    }
    if (
      (op.method === 'delete' ||
        /revoke|auto-review|deactivate|reject|cancel|publish|close|archive/.test(op.path)) &&
      !confirm(label(op) + '?')
    )
      return;
    run(op, args);
  }
  function actions(r) {
    const list = choices.filter(
      (o) =>
        o !== op &&
        o.params.some((p) => p.in === 'path') &&
        o.params.some(
          (p) => r[p.name] || (p.name === 'id' && (r.assignmentId || r.quizId || r.assessmentId)),
        ),
    );
    return (
      <div className="row">
        {list.map((o) => (
          <button key={o.id} className="secondary" onClick={() => choose(o, r)}>
            {label(o)}
          </button>
        ))}
      </div>
    );
  }
  const hasFields = Object.keys(fields.properties).some((key) => !['page', 'size'].includes(key));
  return (
    <div className="stack">
      <h1>{only ? label(op) : group === 'notifications' ? 'Inbox' : title(group)}</h1>
      <section className="panel stack">
        {group === 'resumes' && (
          <p>
            AI approval threshold{' '}
            <strong className="meter">{import.meta.env.VITE_RESUME_THRESHOLD || threshold}/100</strong>{' '}
            Open a resume to analyze it, apply an automatic decision or send your own feedback.
          </p>
        )}
        {choices.length > 1 && (
          <div className="actionBar">
            {choices.slice(0, 4).map((o) => (
              <button
                disabled={busy}
                className={op === o ? 'primary' : 'secondary'}
                key={o.id}
                onClick={() => choose(o)}
              >
                {label(o)}
              </button>
            ))}
            {choices.length > 4 && (
              <select
                aria-label="More actions"
                disabled={busy}
                value={choices.indexOf(op) < 4 ? '' : op.id}
                onChange={(e) => choose(choices.find((o) => o.id === e.target.value))}
              >
                <option disabled value="">
                  More actions
                </option>
                {choices.slice(4).map((o) => (
                  <option value={o.id} key={o.id}>
                    {label(o)}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}
        <form className="stack" key={op.id} onSubmit={submit}>
          {hasFields && (
            <Fields
              op={op}
              field={fields}
              value={args}
              change={(next) => {
                dirty.current = op.method !== 'get';
                setArgs(next);
              }}
            />
          )}
          {error && (
            <p role="alert" className="error-text">
              {error}
            </p>
          )}
          <div className="row">
            <button
              className="primary"
              data-intent={
                op.method === 'delete' || /reject|revoke|deactivate/.test(op.path)
                  ? 'remove'
                  : /generate|auto-review/.test(op.path)
                    ? 'ai'
                    : /approve|submit|complete/.test(op.path)
                      ? 'save'
                      : undefined
              }
              aria-busy={busy}
              disabled={busy}
            >
              {op.method === 'get' && !only ? (hasFields ? 'Show results' : 'Refresh') : label(op)}
            </button>
            {op !== first && (
              <button type="button" className="secondary" disabled={busy} onClick={() => choose(first)}>
                Back to overview
              </button>
            )}
          </div>
        </form>
      </section>
      {busy ? (
        <Loading />
      ) : (
        result && (
          <section className="panel stack" aria-live="polite">
            {data == null ? (
              <p>{result.message || 'Done'}</p>
            ) : op.path === '/student/assignments/{id}' ? (
              <AssignmentDetail assignment={data} />
            ) : (
              <Records data={data} actions={actions} />
            )}
            {data?.totalPages > 1 && (
              <div className="row">
                {[-1, 1].map((d) => (
                  <button
                    key={d}
                    className="secondary"
                    disabled={data.pageNumber + d < 0 || data.pageNumber + d >= data.totalPages}
                    onClick={() => {
                      const v = { ...args, page: data.pageNumber + d };
                      setArgs(v);
                      run(op, v);
                    }}
                  >
                    {d < 0 ? 'Previous' : 'Next'}
                  </button>
                ))}
                <small>
                  Page {data.pageNumber + 1} of {data.totalPages}
                </small>
              </div>
            )}
          </section>
        )
      )}
    </div>
  );
}
export function PublicTool({ health = false }) {
  return (
    <main className="publicTool stack">
      <Link to="/">← IBNextStep</Link>
      {health ? <Work role="STUDENT" group="health" only="/health" /> : <Verify />}
    </main>
  );
}
import Learning from './Learning';
const LearningRecord = lazy(() => import('./student/LearningRecord'));
const Institute = lazy(() => import('./admin/Institute'));
const Verify = lazy(() => import('./admin/Institute').then((m) => ({ default: m.Verify })));
const Inbox = lazy(() => import('./Inbox'));
const ResumeReviews = lazy(() => import('./trainer/ResumeReviews'));
const Collection = lazy(() => import('./Collection'));
const QuizStudio = lazy(() => import('./trainer/QuizStudio'));
const Classroom = lazy(() => import('./trainer/Classroom'));
const Hiring = lazy(() => import('./hr/Hiring'));
const Career = lazy(() => import('./student/Career'));
const Candidate = lazy(() => import('./hr/Hiring').then((m) => ({ default: m.Candidate })));
const Pipeline = lazy(() => import('./Pipeline'));
export default function Module() {
  const { role } = useAuth(),
    { group } = useParams(),
    { pathname, search } = useLocation();
  const item = new URLSearchParams(search).get('item');
  if (
    (role === 'TRAINER' && ['assignments', 'mock-interviews', 'study-materials'].includes(group)) ||
    (role === 'HR' && ['placements', 'companies'].includes(group))
  )
    return <Collection key={group === 'mock-interviews' ? group : group + search} group={group} />;
  if (group === 'resumes' && role === 'TRAINER') return <ResumeReviews key={search} item={item} />;
  if (group === 'quizzes' && role === 'TRAINER') return <QuizStudio />;
  if (group === 'notifications') return <Inbox role={role} />;
  if (role === 'ADMIN' && group === 'users') return <Navigate to="/admin/students" replace />;
  if (role === 'ADMIN' && ['readiness', 'comparison', 'system', 'certificates'].includes(group))
    return <Institute group={group} key={group} />;
  if (
    role === 'TRAINER' &&
    ['batches', 'courses', 'students', 'progress', 'readiness', 'attendance-history'].includes(group)
  )
    return <Classroom key={group} group={group} />;
  if (role === 'STUDENT' && ['placements', 'applications', 'interviews', 'readiness'].includes(group))
    return <Career key={group} group={group} />;
  if (
    (role === 'HR' && ['interviews', 'readiness', 'joining', 'offers', 'selected'].includes(group)) ||
    (role === 'ADMIN' && group === 'outcomes')
  )
    return <Hiring group={group} key={group} />;
  if (role === 'HR' && group === 'applications' && item) return <Candidate key={item} id={item} />;
  if (['auth', 'push', 'profile', 'health', 'dashboard', 'options'].includes(group))
    return <Navigate to="/access-denied" replace />;
  if (
    role === 'STUDENT' &&
    [
      'courses',
      'assignments',
      'evaluations',
      'mock-interviews',
      'certificates',
      'achievements',
    ].includes(group)
  )
    return <LearningRecord key={group} group={group} />;
  if (role === 'STUDENT' && ['results', 'attendance', 'study-materials'].includes(group))
    return (
      <div className="stack">
        <Learning key={group} group={group} />
        {group === 'attendance' && (
          <details className="panel">
            <summary>View attendance for a custom date range</summary>
            <Work role={role} group={group} only="/student/attendance/records" />
          </details>
        )}
      </div>
    );
  if (role === 'HR' && group === 'applications')
    return (
      <div className="stack">
        <Suspense fallback={<p className="softLoading">Loading pipeline...</p>}>
          <Pipeline />
        </Suspense>
      </div>
    );
  if (group === 'assessments' && ['TRAINER', 'STUDENT'].includes(role))
    return <Assessments key={pathname + search} trainer={role === 'TRAINER'} />;
  if (group === 'quizzes' && role === 'STUDENT') return <StudentQuizzes />;
  if (group === 'resume' && role === 'STUDENT') return <Resume />;
  if (role === 'TRAINER' && ['attendance', 'student-evaluations'].includes(group))
    return (
      <div key={pathname} className="stack">
        <BatchReview key={search} attendance={group === 'attendance'} />
        <details className="panel">
          <summary>Reports and additional actions</summary>
          <Work role={role} group={group} />
        </details>
      </div>
    );
  return <Work key={pathname} role={role} group={group} />;
}
