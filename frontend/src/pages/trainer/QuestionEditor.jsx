import { useState } from 'react';
import { Sparkles, Trash2 } from 'lucide-react';
import { languages } from './languages';
const emptyCase = () => ({ input: '', expectedOutput: '' });
const levels = ['EASY', 'MEDIUM', 'HARD'];
export function Languages({ options, value, onChange, locked }) {
  return (
    <fieldset className="examLanguages" disabled={locked}>
      <legend>Allowed languages</legend>
      {options.map((k) => (
        <label key={k}>
          <input
            type="checkbox"
            checked={value.includes(k)}
            onChange={(e) =>
              onChange(e.target.checked ? [...value, k] : value.filter((l) => l !== k))
            }
          />
          {languages[k]}
        </label>
      ))}
    </fieldset>
  );
}
export function Generator({ options, generate }) {
  return (
    <form
      className="stack panel"
      onSubmit={(e) => {
        e.preventDefault();
        const args = Object.fromEntries(new FormData(e.currentTarget));
        generate({ ...args, topic: args.topic.trim(), questionCount: Number(args.questionCount) });
      }}
    >
      <h2>Generate coding questions</h2>
      <label>
        Topic
        <input required name="topic" pattern=".*\S.*" placeholder="e.g. Arrays and loops" />
      </label>
      <div className="examGrid">
        <label>
          Language
          <select name="language">
            {options.map((k) => (
              <option key={k} value={k}>
                {languages[k]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Difficulty
          <select name="difficulty">
            {levels.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <label>
          Questions
          <input name="questionCount" required type="number" min="1" max="20" defaultValue="1" />
        </label>
      </div>
      <p>Review the generated questions and check the expected outputs before saving.</p>
      <button className="primary">
        <Sparkles size={18} />
        Generate questions
      </button>
    </form>
  );
}
export function QuestionView({ q }) {
  return (
    <div className="stack">
      <p>{q.problemStatement}</p>
      {['inputFormat', 'outputFormat', 'constraints'].map(
        (k, i) =>
          q[k] && (
            <p key={k}>
              <strong>{['Input', 'Output', 'Constraints'][i]}</strong> {q[k]}
            </p>
          ),
      )}
      <small>
        {q.allowedLanguages.map((l) => languages[l]).join(', ')} &middot; {q.timeLimitSeconds}s
        &middot; {q.memoryLimitMb} MB
      </small>
      {q.examples?.map((ex, i) => (
        <pre key={i}>
          Example {i + 1}: {ex.input} &rarr; {ex.output} {ex.explanation}
        </pre>
      ))}
      {q.tests.map((t, i) => (
        <pre key={i}>
          {t.hidden ? 'Hidden' : 'Public'} test {i + 1}
          {'\n'}Input: {t.input}
          {'\n'}Expected: {t.expectedOutput}
        </pre>
      ))}
    </div>
  );
}
function clean(q, options) {
  const tests = q.tests ?? [
    ...(q.publicTestCases || []),
    ...(q.hiddenTestCases || []).map((t) => ({ ...t, hidden: true })),
  ];
  const allowed = q.allowedLanguages?.filter((l) => options.includes(l));
  return {
    ...q,
    title: q.title || '',
    problemStatement: q.problemStatement || '',
    difficulty: q.difficulty || 'EASY',
    marks: q.marks || 10,
    timeLimitSeconds: q.timeLimitSeconds || 2,
    memoryLimitMb: q.memoryLimitMb || 256,
    allowedLanguages: allowed?.length ? allowed : options,
    tests: tests.some((t) => !t.hidden) ? tests : [emptyCase(), ...tests],
  };
}
export default function QuestionEditor({ initial, options, save, ai }) {
  const [list, set] = useState(() => initial.map((q) => clean(q, options)));
  const [message, warn] = useState('');
  function submit(e) {
    e.preventDefault();
    if (
      list.some(
        (q) =>
          !q.title.trim() ||
          !q.problemStatement.trim() ||
          !q.allowedLanguages.length ||
          !q.tests.some((t) => !t.hidden) ||
          q.tests.some((t) => !t.input?.trim() || !t.expectedOutput?.trim()),
      )
    )
      return warn(
        'Each question needs a title, problem, language and at least one public test. Fill in every input and expected output.',
      );
    const payload = list.map((q) => {
      const cases = (hidden) =>
        q.tests
          .filter((t) => Boolean(t.hidden) === hidden)
          .map(({ input, expectedOutput }) => ({ input, expectedOutput }));
      return {
        title: q.title.trim(),
        problemStatement: q.problemStatement,
        inputFormat: q.inputFormat,
        outputFormat: q.outputFormat,
        constraints: q.constraints,
        examples: q.examples || [],
        marks: Number(q.marks),
        difficulty: q.difficulty,
        timeLimitSeconds: Number(q.timeLimitSeconds),
        memoryLimitMb: Number(q.memoryLimitMb),
        allowedLanguages: q.allowedLanguages,
        publicTestCases: cases(false),
        hiddenTestCases: cases(true),
      };
    });
    save(payload);
  }
  return (
    <form className="stack" onSubmit={submit}>
      <h2>
        {ai ? 'Review generated questions' : initial[0].id ? 'Edit question' : 'Write a question'}
      </h2>
      {list.map((q, i) => {
        const patch = (change) => set(list.map((v, j) => (i === j ? { ...q, ...change } : v)));
        const bind = (k) => ({
          value: q[k] ?? '',
          onChange: (e) => patch({ [k]: e.target.value }),
        });
        return (
          <section key={i} className="panel stack">
            <div className="row">
              <strong>
                Question {i + 1} of {list.length}
              </strong>
              {list.length > 1 && (
                <button
                  type="button"
                  className="secondary"
                  onClick={() => set(list.filter((_, j) => i !== j))}
                >
                  Remove question
                </button>
              )}
            </div>
            <label>
              Question title
              <input required {...bind('title')} />
            </label>
            <label>
              Problem statement
              <textarea required rows={4} {...bind('problemStatement')} />
            </label>
            <div className="examGrid">
              <label>
                Difficulty
                <select {...bind('difficulty')}>
                  {levels.map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
              </label>
              <label>
                Marks
                <input type="number" required min="1" {...bind('marks')} />
              </label>
              <label>
                Time limit (seconds)
                <input type="number" required min="1" {...bind('timeLimitSeconds')} />
              </label>
              <label>
                Memory (MB)
                <input type="number" required min="16" {...bind('memoryLimitMb')} />
              </label>
              <label>
                Input format
                <textarea {...bind('inputFormat')} />
              </label>
              <label>
                Output format
                <textarea {...bind('outputFormat')} />
              </label>
            </div>
            <label>
              Constraints
              <textarea {...bind('constraints')} />
            </label>
            {q.examples?.map((ex, j) => (
              <div className="examGrid" key={j}>
                {['input', 'output', 'explanation'].map((k) => (
                  <label key={k}>
                    Example {j + 1} {k}
                    <textarea
                      value={ex[k] || ''}
                      onChange={(e) =>
                        patch({
                          examples: q.examples.map((x, n) =>
                            n === j ? { ...ex, [k]: e.target.value } : x,
                          ),
                        })
                      }
                    />
                  </label>
                ))}
              </div>
            ))}
            <Languages
              options={options}
              value={q.allowedLanguages}
              onChange={(allowedLanguages) => patch({ allowedLanguages })}
            />
            <h3>Test cases</h3>
            <small>Students can see public examples. Hidden cases are for grading.</small>
            {q.tests.map((t, j) => {
              const update = (change) =>
                patch({ tests: q.tests.map((v, n) => (n === j ? { ...v, ...change } : v)) });
              return (
                <div key={j} className="examCase">
                  <div className="row">
                    <strong>Test {j + 1}</strong>
                    <label>
                      <input
                        type="checkbox"
                        checked={!!t.hidden}
                        onChange={(e) => update({ hidden: e.target.checked })}
                      />{' '}
                      Hidden
                    </label>
                    {q.tests.length > 1 && (
                      <button
                        type="button"
                        className="secondary"
                        aria-label={'Remove test ' + (j + 1)}
                        onClick={() => patch({ tests: q.tests.filter((_, n) => n !== j) })}
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                  <div className="examGrid">
                    {['input', 'expectedOutput'].map((k) => (
                      <label key={k}>
                        {k === 'input' ? 'Test input' : 'Expected output'}
                        <textarea
                          required
                          value={t[k] ?? ''}
                          onChange={(e) => update({ [k]: e.target.value })}
                        />
                      </label>
                    ))}
                  </div>
                </div>
              );
            })}
            <button
              className="secondary"
              type="button"
              onClick={() => patch({ tests: [...q.tests, emptyCase()] })}
            >
              + Add test case
            </button>
          </section>
        );
      })}
      {message && <p role="alert">{message}</p>}
      <button className="primary">
        {ai ? 'Save ' + list.length + ' to draft' : 'Save question'}
      </button>
    </form>
  );
}
