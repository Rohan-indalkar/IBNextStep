import { languages } from './trainer/languages';
import { useEffectEvent, useEffect, useState, useRef } from 'react';
import { Plus, Sparkles, Code2, ArrowLeft } from 'lucide-react';
import api from '../api/axiosInstance';
import { Loading } from '../components/Loading';
import Records from '../components/Records';
import SecureAttempt from './SecureAttempt';
import { mobileDevice } from './mobileDevice';
import IntegrityReport from './trainer/IntegrityReport';
import QuestionEditor, { Generator, QuestionView, Languages } from './trainer/QuestionEditor';
import '../styles/assessments.css';

const get = async (path) => (await api.get(path)).data.data;
const date = (value) =>
  new Date(value).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
function local(value) {
  const d = new Date(value);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
function Setup({ item, batches, save }) {
  const [allowed, set] = useState(item?.allowedLanguages || ['JAVA', 'PYTHON3']);
  const [warning, warn] = useState('');
  function submit(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const start = new Date(data.startTime),
      end = new Date(data.endTime);
    if (!data.title.trim() || !allowed.length)
      return warn('Enter a title and choose at least one language.');
    if (end <= start || end <= new Date())
      return warn('Choose an end time after the start and in the future.');
    save({
      ...data,
      title: data.title.trim(),
      ...(!item && { allowedLanguages: allowed }),
      durationMinutes: Number(data.durationMinutes),
      passingMarks: Number(data.passingMarks),
      maxAttempts: Number(data.maxAttempts),
      startTime: start.toISOString(),
      endTime: end.toISOString(),
    });
  }
  return (
    <form className="panel stack" onSubmit={submit}>
      <h2>{item ? 'Edit assessment' : '1. Set up your assessment'}</h2>
      <label>
        Assessment title
        <input required name="title" defaultValue={item?.title} placeholder="Java fundamentals" />
      </label>
      <label>
        Batch
        <select name="batchId" required disabled={!!item} defaultValue={item?.batchId || ''}>
          <option value="">Choose a batch</option>
          {batches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Instructions
        <textarea name="description" defaultValue={item?.description} />
      </label>
      <div className="examGrid">
        <label>
          Starts
          <input
            type="datetime-local"
            required
            name="startTime"
            defaultValue={local(item?.startTime || Date.now())}
          />
        </label>
        <label>
          Ends
          <input
            type="datetime-local"
            required
            name="endTime"
            defaultValue={local(item?.endTime || Date.now() + 86400000)}
          />
        </label>
        {['durationMinutes', 'passingMarks', 'maxAttempts'].map((k, i) => (
          <label key={k}>
            {['Duration (minutes)', 'Pass mark (points)', 'Attempts'][i]}
            <input
              type="number"
              name={k}
              min={i === 1 ? 0 : 1}
              required
              defaultValue={item?.[k] ?? [60, 5, 1][i]}
            />
          </label>
        ))}
      </div>
      <Languages options={Object.keys(languages)} value={allowed} onChange={set} locked={!!item} />
      <small>
        Batch and languages are fixed once the draft is created. Times use your local time zone.
      </small>
      {warning && <p role="alert">{warning}</p>}
      <button className="primary">{item ? 'Save changes' : 'Create draft and add questions'}</button>
    </form>
  );
}
function AttemptAction({ assessment: a, now, start }) {
  const inProgress = a.attemptStatus === 'IN_PROGRESS';
  const expired = now >= Date.parse(a.endTime) || (inProgress && now >= Date.parse(a.attemptDeadline));
  const finished = a.attemptStatus && (!inProgress || expired);
  const retry = finished && !expired && a.attemptsUsed < a.maxAttempts;
  const upcoming = now < Date.parse(a.startTime);
  return (
    <>
      {finished && <strong className="examStatus PUBLISHED">Assessment submitted</strong>}
      {(!finished || retry) && (
        <button className="primary" disabled={mobileDevice() || upcoming || expired} onClick={start}>
          {expired
            ? 'Closed'
            : upcoming
              ? 'Opens ' + date(a.startTime)
              : mobileDevice()
                ? 'Laptop or desktop required'
                : retry
                  ? 'Try again'
                  : inProgress
                    ? 'Resume assessment'
                    : 'Start assessment'}
        </button>
      )}
    </>
  );
}

function Overview({ item, batches }) {
  return (
    <div className="stack">
      <div className="row">
        <strong className={'examStatus ' + item.status}>{item.status}</strong>
        <span>{batches.find((b) => b.id === item.batchId)?.name}</span>
      </div>
      <h2>{item.title}</h2>
      <small>
        {item.questionIds?.length || 0} questions &middot; {item.durationMinutes} min &middot;{' '}
        {item.passingMarks} points to pass &middot; Attempts: {item.maxAttempts}
      </small>
      <small>
        {date(item.startTime)} &ndash; {date(item.endTime)}
      </small>
      <small>{item.allowedLanguages?.map((k) => languages[k]).join(', ')}</small>
      {item.description && <p>{item.description}</p>}
    </div>
  );
}
function Submissions({ report, questions }) {
  const { rows, stats, students, sessions } = report;
  const names = new Map(students.map((s) => [s.studentId, s.studentName]));
  const ids = [...new Set([...sessions, ...rows].map((s) => s.studentId))];
  const who = (id) => names.get(id) || 'Student ' + (ids.indexOf(id) + 1);
  return (
    <section className="stack">
      <h2>Submissions</h2>
      {stats && (
        <div className="panel row">
          <strong>
            Submitted {stats.submittedCount} / {stats.totalStudents}
          </strong>
          <span>Pending {stats.pendingCount}</span>
          <span>Average {Number(stats.averageScore).toFixed(1)}</span>
        </div>
      )}
      {sessions.length > 0 && <IntegrityReport report={report} questions={questions} who={who} />}
      {sessions.map((s) => (
        <div className="panel row" key={s.id}>
          <strong>{who(s.studentId)}</strong> Attempt {s.attemptNumber} &middot; {s.status} &middot;{' '}
          {s.totalMarksAwarded} points
        </div>
      ))}
      {!rows.length && <p>No submitted solutions yet.</p>}
      {rows.map((s) => (
        <details className="panel" key={s.id}>
          <summary>
            {who(s.studentId)} &middot;{' '}
            {questions.find((q) => q.id === s.questionId)?.title || 'Solution'} &middot; {s.status}{' '}
            &middot; {s.marksAwarded} points
          </summary>
          <small>
            {s.language} &middot; {date(s.createdAt)}
          </small>
          <pre>{s.code}</pre>
          {s.compilationOutput && <pre>{s.compilationOutput}</pre>}
        </details>
      ))}
    </section>
  );
}
export default function Assessments({ trainer }) {
  const root = trainer ? '/trainer/assessments' : '/student/assessments';
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    if (trainer) return;
    const timer = setInterval(() => tick(Date.now()), 15000);
    return () => clearInterval(timer);
  }, [trainer]);
  const [page, setPage] = useState(0),
    [data, setData] = useState(null),
    [batches, setBatches] = useState([]);
  const [screen, setScreen] = useState('list'),
    [item, select] = useState(null),
    [questions, setQuestions] = useState([]);
  const [initial, prepare] = useState([]),
    [report, setReport] = useState(null);
  const [error, fail] = useState(''),
    [busy, setBusy] = useState(''),
    [notice, note] = useState('');
  const dirty = useRef(false);
  const path = root + '/' + item?.id;
  const draft = item?.status === 'DRAFT';
  const total = questions.reduce((sum, q) => sum + q.marks, 0);
  const [previewOpen, setPreviewOpen] = useState(false);
  function go(next) {
    setPreviewOpen(false);
    dirty.current = false;
    setScreen(next);
    fail('');
    note('');
    window.scrollTo(0, 0);
  }
  async function run(label, fn) {
    if (busy) return;
    setBusy(label);
    fail('');
    note('');
    try {
      await fn();
    } catch (e) {
      fail(e.message || 'Please try again.');
    } finally {
      setBusy('');
    }
  }
  async function list(index = 0) {
    const [res, groups] = await Promise.all([
      get(root + (trainer ? '?size=12&page=' + index : '')),
      trainer ? get('/trainer/batches/mine') : [],
    ]);
    const linked = new URLSearchParams(window.location.search).get('item');
    const rows = Array.isArray(res) ? [...res] : [];
    if (linked) rows.sort((a, b) => Number(b.id === linked) - Number(a.id === linked));
    setData(trainer ? res : { content: rows });
    setBatches(groups);
    setPage(index);
    select(null);
    go('list');
  }
  const loadInitial = useEffectEvent(() =>
    run('Loading assessments', async () => {
      await list();
      const id = new URLSearchParams(window.location.search).get('item');
      if (trainer && id && /^[a-zA-Z0-9_-]+$/.test(id)) await open({ id });
    }),
  );
  useEffect(() => {
    loadInitial();
    function warn(e) {
      if (dirty.current) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    function leave(e) {
      const link = e.target.closest('a[href]');
      if (
        dirty.current &&
        link &&
        !e.ctrlKey &&
        !e.metaKey &&
        !link.target &&
        !confirm('Leave without saving these changes?')
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    }
    window.addEventListener('beforeunload', warn);
    document.addEventListener('click', leave, true);
    return () => {
      window.removeEventListener('beforeunload', warn);
      document.removeEventListener('click', leave, true);
    };
  }, []);
  async function open(a) {
    const [current, qs] = await Promise.all([
      get(root + '/' + a.id),
      get(root + '/' + a.id + '/questions'),
    ]);
    select(current);
    setQuestions(qs);
    go('view');
  }
  function back() {
    if (dirty.current && !confirm('Discard unsaved changes?')) return;
    if (screen === 'list' || screen === 'view' || screen === 'new' || !trainer)
      run('Loading assessments', () => list(page));
    else go('view');
  }
  async function action(a, kind) {
    const url = root + '/' + a.id;
    if (kind === 'publish') {
      if (!questions.length || total < a.passingMarks || new Date(a.endTime) <= new Date())
        throw Error('Check your questions, passing marks and end date.');
      const batch = batches.find((b) => b.id === a.batchId);
      if (!batch) throw Error('Batch unavailable. Check your batch assignments.');
      if (
        !confirm(
          'Publish "' +
            a.title +
            '" to ' +
            batch.name +
            ' and notify the students? Questions will be locked.',
        )
      )
        return;
    } else if (
      kind !== 'duplicate' &&
      !confirm(
        (kind === 'delete'
          ? 'Permanently delete this draft and its questions'
          : 'Archive this assessment and remove it from student lists') + '?',
      )
    )
      return;
    if (kind === 'delete') await api.delete(url);
    else {
      const next = (await api.post(url + '/' + kind)).data.data;
      if (kind === 'duplicate') {
        await open(next);
        note('Draft copied. Check its dates before publishing.');
        return;
      }
    }
    await list(kind === 'delete' ? 0 : page);
    note(
      kind === 'publish'
        ? 'Published to the selected batch.'
        : kind === 'delete'
          ? 'Draft deleted.'
          : 'Assessment archived.',
    );
  }
  async function detail(q, edit) {
    const tests = await get(root + '/questions/' + q.id + '/test-cases');
    prepare([{ ...q, tests }]);
    go(edit ? 'question' : 'preview');
  }
  async function results(a) {
    if (!trainer) {
      const rows = await get(root + '/' + a.id + '/review');
      select(a);
      setReport({
        rows: rows.filter((r) => !r.runOnly),
        sessions: [],
        students: [],
      });
      go('results');
      return;
    }
    const [rows, sessions, stats, group, events] = await Promise.all([
      get(path + '/submissions'),
      get(path + '/sessions'),
      get(path + '/analytics').catch(() => null),
      get('/trainer/student-evaluations/batch/' + a.batchId).catch(() => null),
      get(path + '/warnings').catch(() => null),
    ]);
    setReport({
      rows: rows.filter((r) => !r.runOnly),
      sessions,
      stats,
      students: group?.students || [],
      events,
    });
    go('results');
  }
  function moveQuestion(from, to) {
    if (from === to || from < 0 || to < 0 || to >= questions.length) return;
    run('Saving question order', async () => {
      const next = [...questions];
      next.splice(to, 0, next.splice(from, 1)[0]);
      await api.put(
        path + '/question-order',
        next.map((q) => q.id),
      );
      setQuestions(next);
    });
  }
  async function saveQuestions(payload) {
    const url = path + '/questions';
    if (screen === 'ai') await api.post(url + '/ai', payload);
    else if (initial[0].id) await api.put(url + '/' + initial[0].id, payload[0]);
    else await api.post(url, payload[0]);
    go('view');
    setQuestions([]);
    await open(item);
    note('Questions saved. Review the draft before publishing.');
  }
  function manage(a) {
    return (
      <div className="row">
        {a.status === 'DRAFT' && screen === 'view' && (
          <button className="secondary" onClick={() => go('edit')}>
            Edit details
          </button>
        )}
        <button className="secondary" onClick={() => run('Copying draft', () => action(a, 'duplicate'))}>
          Duplicate
        </button>
        {a.status !== 'ARCHIVED' && (
          <button className="secondary" onClick={() => run('Archiving', () => action(a, 'archive'))}>
            Archive
          </button>
        )}
        {a.status === 'DRAFT' && (
          <button
            className="secondary examDanger"
            onClick={() => run('Deleting', () => action(a, 'delete'))}
          >
            Delete draft
          </button>
        )}
      </div>
    );
  }

  const listButton = () => (
    <button disabled={!!busy} className="secondary" onClick={back}>
      <ArrowLeft size={16} />{' '}
      {screen === 'view' || !trainer || screen === 'new' ? 'All assessments' : 'Back to assessment'}
    </button>
  );
  return (
    <div className="examStudio stack">
      <div className="row">
        <h1>Assessments</h1>
        {screen !== 'list'
          ? screen !== 'attempt' && listButton()
          : trainer &&
            data && (
              <button className="primary" disabled={!!busy || !batches.length} onClick={() => go('new')}>
                <Plus size={18} />
                New assessment
              </button>
            )}
      </div>
      {notice && (
        <p className="panel" role="status">
          {notice}
        </p>
      )}
      {busy && (
        <div className="examNotice" role="status">
          {busy}...
        </div>
      )}
      {error && (
        <div className="examNotice" role="alert">
          {error}
          {!data && (
            <button className="secondary" onClick={back}>
              Retry
            </button>
          )}
        </div>
      )}
      {!data && !error && <Loading />}
      <fieldset
        className="examBody stack"
        disabled={!!busy}
        onChange={() => {
          if (['new', 'edit', 'question', 'ai'].includes(screen)) dirty.current = true;
        }}
      >
        {screen === 'list' && data && (
          <>
            {trainer && !batches.length && (
              <p>Ask your administrator to assign you a batch before creating an assessment.</p>
            )}
            {!data.content?.length && (
              <div className="panel stack">
                <Code2 size={32} />
                <h2>
                  {trainer ? 'Create your first coding assessment' : 'No assigned assessments yet'}
                </h2>
                <p>
                  {trainer
                    ? 'Choose a batch, write questions or generate them with AI, then review and publish.'
                    : 'Published coding tests for your batch will appear here.'}
                </p>
              </div>
            )}
            {data.content?.map((a) => (
              <article className="panel stack examTile" key={a.id}>
                <Overview
                  item={
                    trainer
                      ? a
                      : {
                          ...a,
                          status:
                            a.attemptStatus &&
                            (a.attemptStatus !== 'IN_PROGRESS' ||
                              now >= Date.parse(a.attemptDeadline) ||
                              now >= Date.parse(a.endTime))
                              ? 'Completed'
                              : now >= Date.parse(a.endTime)
                                ? 'Closed'
                                : a.attemptStatus
                                  ? 'In progress'
                                  : 'Pending',
                        }
                  }
                  batches={batches}
                />
                {trainer ? (
                  <div className="row">
                    <button className="primary" onClick={() => run('Opening assessment', () => open(a))}>
                      {a.status === 'DRAFT' ? 'Open draft' : 'View assessment'}
                    </button>
                    {manage(a)}
                  </div>
                ) : (
                  <div className="row">
                    <AttemptAction
                      assessment={a}
                      now={now}
                      start={() => {
                        select(a);
                        go('attempt');
                      }}
                    />
                    <button
                      className="secondary"
                      onClick={() => run('Loading solutions', () => results(a))}
                    >
                      My submissions
                    </button>
                  </div>
                )}
              </article>
            ))}
            {data.totalPages > 1 && (
              <div className="row">
                {[-1, 1].map((d) => (
                  <button
                    key={d}
                    className="secondary"
                    disabled={page + d < 0 || page + d >= data.totalPages}
                    onClick={() => run('Loading', () => list(page + d))}
                  >
                    {d < 0 ? 'Previous' : 'Next'}
                  </button>
                ))}{' '}
                Page {page + 1} of {data.totalPages}
              </div>
            )}
          </>
        )}
        {['new', 'edit'].includes(screen) && (
          <Setup
            item={item}
            batches={batches}
            save={(payload) =>
              run('Saving draft', async () => {
                const saved = (await (item ? api.put(path, payload) : api.post(root, payload))).data
                  .data;
                select(saved);
                if (!item) setQuestions([]);
                go('view');
              })
            }
          />
        )}
        {screen === 'view' && (
          <>
            <div className="panel stack">
              <Overview item={item} batches={batches} />
              {manage(item)}
              {questions.length > 0 && (
                <details className="stack" onToggle={(e) => setPreviewOpen(e.currentTarget.open)}>
                  <summary>Preview as student</summary>
                  {previewOpen &&
                    questions.map((q, i) => (
                      <article className="examCase stack" key={q.id}>
                        <h3>
                          {i + 1}. {q.title}
                        </h3>
                        <QuestionView
                          q={{
                            ...q,
                            allowedLanguages: q.allowedLanguages || item.allowedLanguages || [],
                            tests: (q.publicTestCases || q.tests || []).filter((t) => !t.hidden),
                          }}
                        />
                      </article>
                    ))}
                </details>
              )}
              <button
                className="secondary"
                onClick={() => run('Loading submissions', () => results(item))}
              >
                View submissions
              </button>
            </div>
            <section className="panel stack">
              <h2>
                {draft ? '2. Add questions' : 'Questions'} ({questions.length})
              </h2>
              {draft && (
                <div className="row">
                  <button
                    className="primary"
                    onClick={() => {
                      prepare([{}]);
                      go('question');
                    }}
                  >
                    <Plus size={18} />
                    Write question
                  </button>
                  <button className="secondary" onClick={() => go('generate')}>
                    <Sparkles size={18} />
                    Generate with AI
                  </button>
                </div>
              )}
              {questions.map((q, i) => (
                <article
                  className="examCase stack"
                  key={q.id}
                  draggable={draft}
                  onDragStart={(e) => e.dataTransfer.setData('application/x-question', q.id)}
                  onDragOver={(e) => draft && e.preventDefault()}
                  onDrop={(e) => {
                    if (draft) {
                      e.preventDefault();
                      moveQuestion(
                        questions.findIndex(
                          (row) => row.id === e.dataTransfer.getData('application/x-question'),
                        ),
                        i,
                      );
                    }
                  }}
                >
                  <strong>
                    {i + 1}. {q.title}
                  </strong>
                  <small>
                    {q.difficulty} &middot; {q.marks} points
                  </small>
                  <div className="row">
                    <button
                      className="secondary"
                      onClick={() => run('Loading test cases', () => detail(q, false))}
                    >
                      View question
                    </button>
                    {draft && (
                      <>
                        <button
                          className="secondary"
                          onClick={() => run('Loading question', () => detail(q, true))}
                        >
                          Edit question
                        </button>
                        <button
                          className="secondary"
                          disabled={!i}
                          onClick={() => moveQuestion(i, i - 1)}
                        >
                          Move up
                        </button>
                        <button
                          className="secondary"
                          disabled={i === questions.length - 1}
                          onClick={() => moveQuestion(i, i + 1)}
                        >
                          Move down
                        </button>
                        <button
                          className="secondary"
                          onClick={() =>
                            run('Generating replacement', async () => {
                              if (
                                !confirm(
                                  'Replace this draft question and its test cases with an AI-generated question?',
                                )
                              )
                                return;
                              await api.post(path + '/questions/' + q.id + '/regenerate', {
                                topic: q.title,
                                language: q.allowedLanguages?.[0] || item.allowedLanguages[0],
                                difficulty: q.difficulty,
                                questionCount: 1,
                              });
                              await open(item);
                            })
                          }
                        >
                          Regenerate with AI
                        </button>
                        <button
                          className="secondary examDanger"
                          onClick={() =>
                            run('Deleting question', async () => {
                              if (!confirm('Delete this question and its tests?')) return;
                              await api.delete(path + '/questions/' + q.id);
                              setQuestions(questions.filter((other) => other.id !== q.id));
                            })
                          }
                        >
                          Delete question
                        </button>
                      </>
                    )}
                  </div>
                </article>
              ))}
            </section>
            {draft && (
              <section className="panel stack">
                <h2>3. Publish to batch</h2>
                <p>
                  {total} points available &middot; {item.passingMarks} required
                </p>
                {!questions.length ? (
                  <p>Add a question with test cases first.</p>
                ) : (
                  total < item.passingMarks && <p>Lower the pass mark or add more points.</p>
                )}
                {Date.parse(item.endTime) <= Date.now() && (
                  <p>Update the closing date in Edit details.</p>
                )}
                <button
                  className="primary"
                  disabled={
                    !questions.length ||
                    total < item.passingMarks ||
                    Date.parse(item.endTime) <= Date.now()
                  }
                  onClick={() => run('Publishing', () => action(item, 'publish'))}
                >
                  Publish and notify students
                </button>
              </section>
            )}
          </>
        )}
        {screen === 'generate' && (
          <Generator
            options={item.allowedLanguages}
            generate={(args) =>
              run('Generating questions and tests', async () => {
                const generated = (await api.post(root + '/questions/generate', args)).data.data;
                if (!generated?.length)
                  throw Error('No questions generated. Try another topic or write a question.');
                prepare(generated);
                go('ai');
                dirty.current = true;
              })
            }
          />
        )}
        {['question', 'ai'].includes(screen) && (
          <QuestionEditor
            initial={initial}
            ai={screen === 'ai'}
            options={item.allowedLanguages}
            save={(payload) => run('Saving questions', () => saveQuestions(payload))}
          />
        )}
        {screen === 'preview' && (
          <section className="panel stack">
            <h2>{initial[0].title}</h2>
            <QuestionView q={initial[0]} />
          </section>
        )}
        {screen === 'results' && (
          <>
            <h2>{item.title}</h2>
            <Submissions report={report} questions={questions} />
            {trainer && (
              <details className="panel">
                <summary>Assessment analytics</summary>
                {report.stats ? <Records data={report.stats} /> : <p>Analytics unavailable.</p>}
              </details>
            )}
          </>
        )}
      </fieldset>
      {screen === 'attempt' && (
        <SecureAttempt
          assessment={item}
          onDone={() => {
            go('list');
            run('Loading assessments', () => list(page));
          }}
        />
      )}
    </div>
  );
}
