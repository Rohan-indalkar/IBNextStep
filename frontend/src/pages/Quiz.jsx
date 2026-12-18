import { Flag, Timer, CircleCheck } from 'lucide-react';
import { useEffect, useState, useRef } from 'react';
import api from '../api/axiosInstance';
import Records from '../components/Records';
function Countdown({ deadline }) {
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const remaining = Math.max(0, Math.ceil((Date.parse(deadline) - now) / 1000));
  return (
    <strong className="quizClock" data-urgent={remaining <= 60} role="timer">
      <Timer size={18} />
      {remaining
        ? Math.floor(remaining / 60) + ':' + String(remaining % 60).padStart(2, '0')
        : 'Time is up'}
    </strong>
  );
}
export default function Quiz({ id, questions, onDone }) {
  const [flags, flag] = useState([]);
  const refs = useRef([]);
  const [answers, set] = useState(() =>
      Object.fromEntries(
        questions.filter((q) => q.savedAnswer?.length).map((q) => [q.assignmentId, q.savedAnswer]),
      ),
    ),
    [busy, wait] = useState(false),
    [result, finish] = useState(null),
    [note, say] = useState('');
  async function save(final) {
    if (
      final &&
      !confirm(
        count +
          ' answered, ' +
          (questions.length - count) +
          ' unanswered, ' +
          flags.length +
          ' marked for review. Submit for grading?',
      )
    )
      return;
    wait(final ? 'submit' : 'save');
    try {
      const res = await api.post(
        '/student/quizzes/' + encodeURIComponent(id) + (final ? '/submit' : '/autosave'),
        { answers },
      );
      if (final) finish(res.data.data);
      say(res.data.message || 'Saved');
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  if (result)
    return (
      <section className="panel stack">
        <h2 className="quizSuccess">
          <CircleCheck /> Quiz submitted
        </h2>
        <Records data={result} />
        <button className="secondary" onClick={onDone}>
          Back to quizzes
        </button>
      </section>
    );
  const count = questions.filter((q) =>
    answers[q.assignmentId]?.some((v) => String(v).trim()),
  ).length;
  return (
    <div className="stack">
      <div className="quizProgress panel">
        <strong>
          {count} of {questions.length} answered
        </strong>
        {questions[0]?.deadline && <Countdown deadline={questions[0].deadline} />}
        <progress value={count} max={questions.length} />
      </div>
      <div className="questionJump" aria-label="Question navigator">
        {questions.map((q, i) => (
          <button
            type="button"
            key={q.assignmentId}
            aria-label={
              'Go to question ' + (i + 1) + (flags.includes(i) ? ', marked for review' : '')
            }
            data-answered={!!answers[q.assignmentId]?.some((v) => String(v).trim())}
            onClick={() => {
              refs.current[i]?.scrollIntoView({ block: 'start' });
              refs.current[i]?.focus({ preventScroll: true });
            }}
          >
            {i + 1}
            {flags.includes(i) && <Flag size={13} />}
          </button>
        ))}
      </div>
      {questions.map((q, i) => {
        const key = q.assignmentId,
          selected = answers[key] || [],
          multi = q.type === 'MULTIPLE_SELECT';
        return (
          <fieldset
            tabIndex={-1}
            ref={(el) => {
              refs.current[i] = el;
            }}
            className="panel quizQuestion"
            disabled={!!busy}
            key={key}
          >
            <legend>Question {i + 1}</legend>
            <button
              type="button"
              className="reviewFlag"
              aria-pressed={flags.includes(i)}
              onClick={() => flag(flags.includes(i) ? flags.filter((v) => v !== i) : [...flags, i])}
            >
              <Flag size={15} />
              {flags.includes(i) ? 'Marked for review' : 'Mark for review'}
            </button>
            <p className="prompt">{q.questionText}</p>
            <p className="hint-text">
              {q.options?.length
                ? multi
                  ? 'Select all that apply'
                  : 'Select one answer'
                : 'Write your answer'}
            </p>
            {q.options?.length ? (
              q.options.map((text) => (
                <label className="option" key={text}>
                  <input
                    type={multi ? 'checkbox' : 'radio'}
                    name={key}
                    checked={selected.includes(text)}
                    onChange={(e) =>
                      set({
                        ...answers,
                        [key]: multi
                          ? e.target.checked
                            ? [...selected, text]
                            : selected.filter((x) => x !== text)
                          : [text],
                      })
                    }
                  />
                  <span>{text}</span>
                </label>
              ))
            ) : (
              <textarea
                rows={4}
                aria-label="Answer"
                value={selected[0] || ''}
                onChange={(e) => set({ ...answers, [key]: [e.target.value] })}
              />
            )}
          </fieldset>
        );
      })}
      <div className="row">
        <button
          aria-busy={busy === 'save'}
          disabled={!!busy || !Object.keys(answers).length}
          className="secondary"
          onClick={() => save(false)}
        >
          Save progress
        </button>
        <button
          aria-busy={busy === 'submit'}
          disabled={!!busy}
          className="primary"
          onClick={() => save(true)}
        >
          Submit quiz
        </button>
        <span role="status">{note}</span>
      </div>
    </div>
  );
}
