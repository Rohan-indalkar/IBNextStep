import ExecutionResults from '../components/ExecutionResults';
import SolutionEditor from '../components/SolutionEditor';
import { useState, useEffect, useRef } from 'react';
import api from '../api/axiosInstance';
import Records from '../components/Records';

export default function CodingAttempt({ session, assessment, onDone, onFinish }) {
  const [width, resize] = useState(38);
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
  const [draftNote, draftMessage] = useState('');
  const pending = useRef(Promise.resolve());
  const changed = useRef(false);
  const feedback = useRef(null);
  useEffect(() => {
    if (result || error) feedback.current?.scrollIntoView({ block: 'nearest' });
  }, [result, error]);
  useEffect(() => {
    if (!changed.current || busy || done || !draft.code.trim()) return;
    const timer = setTimeout(() => {
      changed.current = false;
      pending.current = pending.current
        .then(() => api.post(path + '/draft', { language: draft.language, code: draft.code }))
        .then(() => {
          if (!changed.current) draftMessage('Draft saved');
        })
        .catch(() => {
          if (!changed.current) draftMessage('Autosave failed. Use Save draft.');
        });
    }, 2200);
    return () => clearTimeout(timer);
  }, [draft.language, draft.code, path, busy, done]);
  function patch(changes) {
    changed.current = true;
    setResult(null);
    fail('');
    draftMessage('Unsaved edits');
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
    // Run and submit don't persist a draft. Keep a pending autosave for the latest edit.
    if (action === 'draft' || action === 'navigate') changed.current = false;
    await pending.current;
    setResult(null);
    try {
      if (action === 'navigate') {
        if (draft.code.trim()) await api.post(path + '/draft', draft);
        await api.post(root + '/navigate', { questionIndex: target });
        setQ(null);
        changed.current = false;
        draftMessage('');
        move(target);
      } else {
        const res =
          action === 'complete'
            ? await api.post(root + '/complete')
            : await api.post(path + '/' + action, { language: draft.language, code: draft.code });
        if (action === 'draft') {
          if (!changed.current) draftMessage('Draft saved');
        } else setResult(res.data.data ?? res.data.message);
        if (action === 'complete') {
          finish(true);
          onFinish?.();
        }
      }
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  if (done)
    return (
      <div className="panel stack">
        <h2>Assessment completed</h2>
        <Records data={result} />
        {onDone && (
          <button className="secondary" onClick={onDone}>
            All assessments
          </button>
        )}
      </div>
    );
  if (!id) return <Records data={session} />;
  return (
    <div className="stack">
      <h2>
        Question {index + 1} of {questions.length}
      </h2>
      {!q && error && (
        <p role="alert" className="error-text">
          {error}
        </p>
      )}
      {q ? (
        <div className="codeLab" style={{ '--problem': width + '%' }}>
          <div className="stack problemPane">
            <h2>{q.title}</h2>
            <p className="wrap">{q.problemStatement}</p>
            <details>
              <summary>Input, output and examples</summary>
              <Records data={q} />
            </details>
            <label className="paneWidth">
              Problem width
              <input
                aria-label="Problem width"
                type="range"
                min="28"
                max="55"
                value={width}
                onChange={(e) => resize(e.target.value)}
              />
            </label>
          </div>
          <div className="stack editorPane">
            <label>
              Language
              <select value={draft.language || ''} onChange={(e) => patch({ language: e.target.value })}>
                {languages.map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            </label>
            <small role="status">{draftNote}</small>
            <SolutionEditor key={id} draft={draft} patch={patch} />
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
            {error && (
              <p ref={feedback} className="error-text" role="alert">
                {error}
              </p>
            )}
            {result && (
              <section
                ref={feedback}
                className="runOutput"
                aria-label="Execution results"
                aria-live="polite"
              >
                <ExecutionResults result={result} />
              </section>
            )}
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
          </div>
        </div>
      ) : (
        !error && <p>Loading question…</p>
      )}
    </div>
  );
}
