import { useState, useEffect } from 'react';
import api from '../api/axiosInstance';
import Records from '../components/Records';

export default function CodingAttempt({ session, assessment }) {
  const root = '/student/assessments/' + encodeURIComponent(session.assessmentId);
  const [index, move] = useState(session.currentQuestionIndex || 0),
    [q, setQ] = useState(null),
    [drafts, save] = useState(session.drafts || {}),
    [result, setResult] = useState(null),
    [busy, wait] = useState(false),
    [error, fail] = useState(''),
    [done, finish] = useState(false);
  const questions = assessment?.questionIds || [],
    id = questions[index],
    path = root + '/questions/' + encodeURIComponent(id);
  useEffect(() => {
    if (!id) return;
    let active = true;
    api
      .get(path)
      .then((r) => {
        if (active) setQ(r.data.data);
      })
      .catch((e) => {
        if (active) fail(e.message);
      });
    return () => {
      active = false;
    };
  }, [path, id]);
  const languages = q?.allowedLanguages?.length
    ? q.allowedLanguages
    : assessment?.allowedLanguages || [];
  const draft = { language: languages[0], code: '', ...drafts[id] };
  function patch(changes) {
    save({ ...drafts, [id]: { ...draft, ...changes } });
  }
  async function act(action, target) {
    if (
      ['complete', 'submit'].includes(action) &&
      !confirm(action === 'complete' ? 'Finish the entire assessment?' : 'Submit this solution?')
    )
      return;
    wait(true);
    fail('');
    setResult(null);
    try {
      if (action === 'navigate') {
        if (draft.code.trim()) await api.post(path + '/draft', draft);
        await api.post(root + '/navigate', { questionIndex: target });
        setQ(null);
        move(target);
      } else {
        const res =
          action === 'complete'
            ? await api.post(root + '/complete')
            : await api.post(path + '/' + action, { language: draft.language, code: draft.code });
        setResult(res.data.data ?? res.data.message);
        if (action === 'complete') finish(true);
      }
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  if (done) return <Records data={result} />;
  if (!id) return <Records data={session} />;
  return (
    <div className="stack">
      <h2>
        Question {index + 1} of {questions.length}
      </h2>
      {error && <p className="error-text">{error}</p>}
      {q ? (
        <>
          <h2>{q.title}</h2>
          <p className="wrap">{q.problemStatement}</p>
          <details>
            <summary>Input, output and examples</summary>
            <Records data={q} />
          </details>
          <label>
            Language
            <select value={draft.language || ''} onChange={(e) => patch({ language: e.target.value })}>
              {languages.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </label>
          <label>
            Solution
            <textarea
              className="code"
              rows={14}
              spellCheck={false}
              value={draft.code}
              onChange={(e) => patch({ code: e.target.value })}
            />
          </label>
          <div className="row">
            {['draft', 'run', 'submit'].map((a, i) => (
              <button
                key={a}
                disabled={busy || !draft.code.trim()}
                className={i === 1 ? 'primary' : 'secondary'}
                onClick={() => act(a)}
              >
                {['Save draft', 'Run code', 'Submit solution'][i]}
              </button>
            ))}
          </div>
          {busy && <p role="status">Processing…</p>}
          {result && <Records data={result} />}
          <div className="row">
            <button
              className="secondary"
              disabled={busy || index === 0}
              onClick={() => act('navigate', index - 1)}
            >
              Previous
            </button>
            <button
              className="secondary"
              disabled={busy || index + 1 >= questions.length}
              onClick={() => act('navigate', index + 1)}
            >
              Next
            </button>
            <button className="primary" disabled={busy} onClick={() => act('complete')}>
              Finish assessment
            </button>
          </div>
        </>
      ) : (
        !error && <p>Loading question…</p>
      )}
    </div>
  );
}
