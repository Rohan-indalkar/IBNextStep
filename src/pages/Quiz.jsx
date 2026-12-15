import { useState } from 'react';
import api from '../api/axiosInstance';
import Records from '../components/Records';
export default function Quiz({ id, questions, onDone }) {
  const [answers, set] = useState({}),
    [busy, wait] = useState(false),
    [result, finish] = useState(null),
    [note, say] = useState('');
  async function save(final) {
    if (final && !confirm('Submit this attempt for grading?')) return;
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
        <h2>Quiz submitted</h2>
        <Records data={result} />
        <button className="secondary" onClick={onDone}>
          Back to quizzes
        </button>
      </section>
    );
  const count = questions.filter((q) => answers[q.assignmentId]?.some((v) => String(v).trim())).length;
  return (
    <div className="stack">
      <div className="quizProgress panel">
        <strong>
          {count} of {questions.length} answered
        </strong>
        <progress value={count} max={questions.length} />
      </div>
      {questions.map((q, i) => {
        const key = q.assignmentId,
          selected = answers[key] || [],
          multi = q.type === 'MULTIPLE_SELECT';
        return (
          <fieldset className="panel quizQuestion" disabled={!!busy} key={key}>
            <legend>Question {i + 1}</legend>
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
