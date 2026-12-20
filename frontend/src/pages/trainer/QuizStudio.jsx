import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowUp, Sparkles } from 'lucide-react';
import api from '../../api/axiosInstance';
import { Badge, DataState, Meter, Pager } from '../../components/Flow';
import { idFor, list, useAction, useData, when, words } from '../../utils/workflow';
const root = '/trainer/quizzes';
const types = ['MCQ', 'MULTIPLE_SELECT', 'TRUE_FALSE', 'FILL_BLANK', 'SHORT_ANSWER'];
function Create({ batches, done, cancel }) {
  const [ai, mode] = useState(false);
  const action = useAction();
  return (
    <section className="panel stack">
      <div className="flowLine">
        <h2>New quiz</h2>
        <button className="secondary" onClick={cancel}>
          Back to quizzes
        </button>
      </div>
      <div className="flowTabs">
        {['Write questions', 'Generate with AI'].map((v, i) => (
          <button key={v} className={!!i === ai ? 'primary' : 'secondary'} onClick={() => mode(!!i)}>
            {v}
          </button>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const fields = new FormData(e.currentTarget),
            body = Object.fromEntries(fields);
          body.durationMinutes = Number(body.durationMinutes);
          body.passingPercentage = Number(body.passingPercentage);
          body.questionCount = Number(body.questionCount || 1);
          body.questionTypes = ai ? fields.getAll('questionTypes') : types;
          body.prompt = body.prompt || body.topic;
          if (!body.questionTypes.length) return alert('Choose at least one question type.');
          action.run(
            () => api.post(root + (ai ? '/generate' : '/manual'), body),
            'Draft saved',
            (r) => done(r.id),
          );
        }}
      >
        <div className="flowGrid compact">
          <label>
            Batch
            <select required name="batchId">
              <option value="">Choose a batch</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Quiz title
            <input required name="title" maxLength={200} />
          </label>
          <label>
            Topic
            <input required name="topic" maxLength={200} />
          </label>
        </div>
        <div className="flowGrid compact">
          <label>
            Difficulty
            <select name="difficulty">
              {['EASY', 'MEDIUM', 'HARD'].map((d) => (
                <option value={d} key={d}>
                  {words(d)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Duration (minutes)
            <input type="number" name="durationMinutes" required min={1} defaultValue={30} />
          </label>
          <label>
            Pass mark (%)
            <input
              type="number"
              min={0}
              max={100}
              step="0.1"
              name="passingPercentage"
              required
              defaultValue={60}
            />
          </label>
        </div>
        {ai && (
          <>
            <div className="flowGrid compact">
              <label>
                Question count
                <input type="number" name="questionCount" min={1} max={100} required defaultValue={5} />
              </label>
              <label>
                Language
                <input name="language" defaultValue="English" required />
              </label>
            </div>
            <fieldset className="flowActions">
              <legend>Question types</legend>
              {types.map((k) => (
                <label key={k}>
                  <input type="checkbox" name="questionTypes" value={k} defaultChecked={k === 'MCQ'} />
                  {words(k)}
                </label>
              ))}
            </fieldset>
            <label>
              Generation instructions
              <textarea
                name="prompt"
                placeholder="Cover the main concepts and include two applied questions."
              />
            </label>
          </>
        )}
        {action.message}
        <button disabled={action.busy} className="primary">
          {action.busy ? 'Preparing draft…' : ai ? 'Generate draft' : 'Create draft and add questions'}
        </button>
      </form>
    </section>
  );
}
function QuestionForm({ current, save, cancel, busy }) {
  const q = current?.question;
  const [type, choose] = useState(q?.type || 'MCQ');
  const [options, set] = useState(q?.options?.join('\n') || '');
  const answers =
    type === 'TRUE_FALSE'
      ? ['True', 'False']
      : options
          .split('\n')
          .map((v) => v.trim())
          .filter(Boolean);
  const choice = types.slice(0, 3).includes(type);
  return (
    <form
      className="flowCard"
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        const picks = form.getAll('correct');
        if (
          choice &&
          (answers.length < 2 ||
            !picks.length ||
            new Set(answers.map((v) => v.toLowerCase())).size !== answers.length)
        )
          return alert('Enter different options and select the correct answer.');
        save({
          type,
          marks: Number(form.get('marks')),
          difficulty: form.get('difficulty'),
          questionText: form.get('text').trim(),
          options: choice ? answers : [],
          correctAnswer: type === 'MULTIPLE_SELECT' ? null : choice ? picks[0] : form.get('key').trim(),
          correctAnswers: type === 'MULTIPLE_SELECT' ? picks : [],
          explanation: form.get('explanation'),
        });
      }}
    >
      <h2>{q ? 'Edit question' : 'New question'}</h2>
      <div className="flowGrid compact">
        <label>
          Type
          <select value={type} onChange={(e) => choose(e.target.value)}>
            {types.map((k) => (
              <option value={k} key={k}>
                {words(k)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Difficulty
          <select name="difficulty" defaultValue={q?.difficulty || 'EASY'}>
            {['EASY', 'MEDIUM', 'HARD'].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          Marks
          <input required type="number" min={1} max={1000} name="marks" defaultValue={q?.marks || 1} />
        </label>
      </div>
      <label>
        Question
        <textarea name="text" required defaultValue={q?.questionText} />
      </label>
      {choice ? (
        <>
          {type !== 'TRUE_FALSE' && (
            <label>
              Options, one per line
              <textarea required value={options} onChange={(e) => set(e.target.value)} />
            </label>
          )}
          <fieldset>
            <legend>Choose the correct answer{type === 'MULTIPLE_SELECT' ? 's' : ''}</legend>
            {answers.map((a, i) => (
              <label className="quizChoice" key={a + i}>
                <input
                  type={type === 'MULTIPLE_SELECT' ? 'checkbox' : 'radio'}
                  name="correct"
                  value={a}
                  defaultChecked={
                    q?.correctAnswers?.includes(a) || q?.correctAnswer?.toLowerCase() === a.toLowerCase()
                  }
                />
                {a}
              </label>
            ))}
          </fieldset>
        </>
      ) : (
        <label>
          Model answer
          <textarea required name="key" defaultValue={q?.correctAnswer} />
        </label>
      )}
      <label>
        Explanation
        <textarea name="explanation" defaultValue={q?.explanation} />
      </label>
      <div className="flowActions">
        <button className="primary" disabled={busy}>
          Save question
        </button>
        <button type="button" className="secondary" onClick={cancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
function QuizResults({ path, batch }) {
  const report = useData(path + '/analytics');
  const results = useData(path + '/results');
  const roster = useData(batch ? '/trainer/student-evaluations/batch/' + idFor(batch) : null);
  const labels = new Map(list(roster.data?.students).map((s) => [s.studentId, s.studentName]));
  return (
    <section className="panel stack">
      <h2>Results</h2>
      <DataState query={report}>
        <div className="flowGrid compact">
          <Meter label="Pass rate" value={report.data?.passPercentage} />
          <span>
            {report.data?.attemptedCount} attempted · {report.data?.pendingCount} pending
          </span>
        </div>
      </DataState>
      <DataState query={results}>
        <ul className="flowList">
          {list(results.data).map((r, i) => (
            <li key={r.id || i}>
              <Meter label={labels.get(r.studentId) || 'Student ' + (i + 1)} value={r.percentage} />
              <small>
                {when(r.submittedAt)} ·{' '}
                {r.pendingManualGrading ? 'Review pending' : r.passed ? 'Passed' : 'Needs practice'}
              </small>
            </li>
          ))}
        </ul>
        {!list(results.data).length && <p>No submissions yet.</p>}
      </DataState>
    </section>
  );
}
function Editor({ quiz, batch, refresh, close }) {
  const [editing, edit] = useState(null),
    [preview, toggle] = useState(false);
  const action = useAction();
  const path = root + '/' + idFor(quiz.id),
    draft = quiz.status === 'DRAFT';
  const rows = list(quiz.questions);
  function save(call, message) {
    action.run(call, message, () => {
      edit(null);
      refresh();
    });
  }
  function move(i, j) {
    if (i === j || i < 0 || j < 0 || i >= rows.length || j >= rows.length || action.busy) return;
    const arr = rows.map((r) => r.order);
    arr.splice(j, 0, arr.splice(i, 1)[0]);
    save(() => api.put(path + '/order', arr), 'Question order saved');
  }
  return (
    <div className="stack">
      <div className="flowLine">
        <button className="secondary" onClick={close}>
          ← Quizzes
        </button>
        <Badge>{words(quiz.status)}</Badge>
      </div>
      <div className="flowBanner">
        <h2>{quiz.title}</h2>
        <p>
          {batch} · {rows.length} questions · {quiz.durationMinutes} minutes · Pass{' '}
          {quiz.passingPercentage}%
        </p>
        {quiz.status === 'SCHEDULED' && (
          <>
            <p>Scheduled for {when(quiz.scheduledAt)}</p>
            <button
              className="secondary"
              disabled={action.busy}
              onClick={() =>
                confirm('Cancel automatic publication and return to draft?') &&
                save(() => api.put(path + '/schedule'), 'Returned to drafts')
              }
            >
              Cancel schedule
            </button>
          </>
        )}
        {draft && editing === null && !preview && (
          <details>
            <summary>Quiz settings</summary>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = Object.fromEntries(new FormData(e.currentTarget));
                save(
                  () =>
                    api.put(path, {
                      ...f,
                      durationMinutes: Number(f.durationMinutes),
                      passingPercentage: Number(f.passingPercentage),
                    }),
                  'Settings saved',
                );
              }}
            >
              <label>
                Title
                <input required name="title" defaultValue={quiz.title} />
              </label>
              <label>
                Minutes
                <input
                  required
                  type="number"
                  min={1}
                  name="durationMinutes"
                  defaultValue={quiz.durationMinutes}
                />
              </label>
              <label>
                Pass (%)
                <input
                  required
                  type="number"
                  step="0.1"
                  min={0}
                  max={100}
                  name="passingPercentage"
                  defaultValue={quiz.passingPercentage}
                />
              </label>
              <button className="secondary" disabled={action.busy}>
                Save settings
              </button>
            </form>
          </details>
        )}
        <div className="flowActions">
          {draft && !preview && editing === null && (
            <button className="primary" onClick={() => edit('new')}>
              Add question
            </button>
          )}
          {!!rows.length && editing === null && (
            <button className="secondary" onClick={() => toggle(!preview)}>
              {preview ? 'Back to review' : 'Preview as student'}
            </button>
          )}
        </div>
      </div>
      {action.message}
      {editing !== null ? (
        <QuestionForm
          key={editing}
          current={rows.find((q) => q.order === editing)}
          busy={action.busy}
          cancel={() => edit(null)}
          save={(question) =>
            save(
              () =>
                editing === 'new'
                  ? api.post(path + '/questions', { question })
                  : api.put(path + '/questions/' + editing, { question }),
              'Question saved',
            )
          }
        />
      ) : (
        <>
          {preview && <p>Preview only. Students receive randomized questions and options.</p>}
          {rows.map(({ question: q, order }, i) => (
            <article
              key={order}
              className="flowCard"
              draggable={draft && !preview && !action.busy}
              onDragStart={(e) => e.dataTransfer.setData('application/x-quiz-order', String(i))}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const from = e.dataTransfer.getData('application/x-quiz-order');
                if (from !== '' && draft && !preview) move(Number(from), i);
              }}
            >
              <div className="flowLine">
                <h3>
                  {i + 1}. {q.questionText}
                </h3>
                <Badge>{q.marks} marks</Badge>
              </div>
              {list(q.options).map((v, j) => (
                <div key={j}>
                  {String.fromCharCode(65 + j)}. {v}
                </div>
              ))}
              {!preview && (
                <>
                  <p>Answer · {q.correctAnswer || q.correctAnswers?.join(', ')}</p>
                  <small>{q.explanation}</small>
                </>
              )}
              {draft && !preview && (
                <div className="flowActions">
                  <button disabled={action.busy} className="secondary" onClick={() => edit(order)}>
                    Edit
                  </button>
                  <button
                    disabled={action.busy}
                    className="secondary"
                    onClick={() =>
                      confirm('Replace this question using AI?') &&
                      save(
                        () => api.post(path + '/questions/' + order + '/regenerate', {}),
                        'Replacement ready for review',
                      )
                    }
                  >
                    <Sparkles size={16} /> Regenerate
                  </button>
                  <button
                    disabled={!i || action.busy}
                    className="secondary"
                    aria-label="Move up"
                    onClick={() => move(i, i - 1)}
                  >
                    <ArrowUp size={16} />
                  </button>
                  <button
                    disabled={i === rows.length - 1 || action.busy}
                    className="secondary"
                    aria-label="Move down"
                    onClick={() => move(i, i + 1)}
                  >
                    <ArrowDown size={16} />
                  </button>
                  <button
                    disabled={action.busy}
                    className="secondary"
                    onClick={() =>
                      confirm('Delete this question?') &&
                      save(() => api.delete(path + '/questions/' + order), 'Question removed')
                    }
                  >
                    Delete
                  </button>
                </div>
              )}
            </article>
          ))}
          {draft && (
            <div className="panel stack">
              {rows.length > 0 && (
                <>
                  <h2>Release to {batch}</h2>
                  <div className="flowActions">
                    <button
                      className="primary"
                      disabled={action.busy}
                      onClick={() =>
                        confirm('Publish to ' + batch + ' now?') &&
                        save(() => api.post(path + '/publish'), 'Quiz published')
                      }
                    >
                      Publish now
                    </button>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const at = new Date(e.currentTarget.at.value).toISOString();
                        if (confirm('Schedule for ' + when(at) + '?'))
                          save(
                            () => api.put(path + '/schedule', null, { params: { at } }),
                            'Quiz scheduled',
                          );
                      }}
                    >
                      <label>
                        Publish later
                        <input type="datetime-local" required name="at" />
                      </label>
                      <button className="secondary" disabled={action.busy}>
                        Schedule
                      </button>
                    </form>
                  </div>
                </>
              )}
              {!preview && (
                <div className="flowActions">
                  {!!rows.length && (
                    <button
                      className="secondary"
                      disabled={action.busy}
                      onClick={() =>
                        confirm('Replace every question with AI suggestions?') &&
                        save(() => api.post(path + '/regenerate'), 'New questions ready')
                      }
                    >
                      Regenerate all
                    </button>
                  )}
                  <button
                    className="secondary"
                    disabled={action.busy}
                    onClick={() =>
                      confirm('Delete this draft?') &&
                      action.run(() => api.delete(path), 'Draft removed', close)
                    }
                  >
                    Delete draft
                  </button>
                </div>
              )}
            </div>
          )}
          {!draft && !preview && quiz.status !== 'SCHEDULED' && (
            <QuizResults path={path} batch={quiz.batchId} />
          )}
        </>
      )}
    </div>
  );
}

export default function QuizStudio() {
  const [params, set] = useSearchParams(),
    id = params.get('item');
  const [page, go] = useState(0);
  const batches = useData('/trainer/batches/mine');
  const query = useData(
    id === 'new' ? null : root + (id ? '/' + idFor(id) : '?page=' + page + '&size=15'),
  );
  const name = (key) => list(batches.data).find((b) => b.id === key)?.name || 'Assigned batch';
  return (
    <div className="workflow stack">
      <div className="flowLine">
        <h1>Quizzes</h1>
        {!id && (
          <button className="primary" onClick={() => set({ item: 'new' })}>
            Create quiz
          </button>
        )}
      </div>
      {id === 'new' ? (
        <DataState query={batches}>
          <Create batches={list(batches.data)} done={(id) => set({ item: id })} cancel={() => set({})} />
        </DataState>
      ) : (
        <DataState query={query}>
          {id && query.data ? (
            <Editor
              key={id}
              quiz={query.data}
              batch={name(query.data.batchId)}
              refresh={query.refresh}
              close={() => set({})}
            />
          ) : (
            <>
              <div className="flowGrid">
                {list(query.data).map((r) => (
                  <article key={r.id} className="flowCard">
                    <Badge tone={r.status === 'PUBLISHED' ? 'good' : 'calm'}>{words(r.status)}</Badge>
                    <h2>{r.title}</h2>
                    <p>
                      {name(r.batchId)} · {r.questionCount} questions · {r.durationMinutes} min
                    </p>
                    <button className="secondary" onClick={() => set({ item: r.id })}>
                      {r.status === 'DRAFT'
                        ? 'Review draft'
                        : r.status === 'SCHEDULED'
                          ? 'Review schedule'
                          : 'View results'}
                    </button>
                  </article>
                ))}
              </div>
              {!list(query.data).length && (
                <p className="panel">Create your first quiz manually or generate a draft with AI.</p>
              )}
              <Pager page={page} go={go} data={query.data} />
            </>
          )}
        </DataState>
      )}
    </div>
  );
}
