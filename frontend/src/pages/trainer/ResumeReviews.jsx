import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axiosInstance';
import { available, shape, execute } from '../../api/operations';
import { threshold } from '../../api/catalog.json';
import Fields from '../../components/Fields';
import { Badge, Meter, DataState } from '../../components/Flow';
import { useData, useAction, words, when, list, idFor, downloadFile } from '../../utils/workflow';

const route = '/trainer/work/resumes';
const analyze = available('TRAINER', 'resumes').find((op) => op.id === 'analyze');
function Analysis({ report }) {
  if (!report) return null;
  return (
    <section className="flowBanner">
      <h3>AI review</h3>
      <Meter value={report.overallScore} label="Suggested score" />
      <p>{report.summary}</p>
      {['strengths', 'weaknesses', 'missingSections', 'atsIssues', 'suggestions'].map(
        (key) =>
          list(report[key]).length > 0 && (
            <div key={key}>
              <strong>{words(key.replace(/([A-Z])/g, ' $1'))}</strong>
              <ul>
                {report[key].map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          ),
      )}
    </section>
  );
}
function Review({ id, name }) {
  const base = '/trainer/students/' + idFor(id) + '/resume';
  const query = useData(base),
    action = useAction();
  const [report, set] = useState(null);
  const versions = list(query.data?.versions).slice().reverse(),
    v = versions[0];
  const [draft, edit] = useState({});
  const analysis = report || v?.aiAnalysis;
  function send(e) {
    e.preventDefault();
    if (confirm('Send this decision and feedback to the student?'))
      action.run(
        () => api.post(base + '/review', { ...draft, score: Number(draft.score) }),
        'Feedback sent',
        () => {
          edit({});
          query.refresh();
        },
      );
  }
  return (
    <div className="stack">
      <Link to={route}>← All resumes</Link>
      <DataState query={query}>
        {v ? (
          <>
            <section className="flowCard">
              <div className="flowLine">
                <h2>{name || v.fileName}</h2>
                <Badge>{words(v.status)}</Badge>
              </div>
              <p>
                Version {v.versionNumber} · {when(v.uploadedAt)}
              </p>
              <div className="flowActions">
                <button
                  className="secondary"
                  disabled={action.busy}
                  onClick={() =>
                    action.run(() => downloadFile(base + '/file', v.fileName), 'Download started')
                  }
                >
                  Download resume
                </button>
                <button
                  className="secondary"
                  disabled={action.busy}
                  onClick={() =>
                    action.run(
                      () => api.get(base + '/analyze?refresh=' + !!analysis),
                      'Analysis ready',
                      set,
                    )
                  }
                >
                  {analysis ? 'Refresh analysis' : 'Analyze with AI'}
                </button>
                <button
                  className="secondary"
                  disabled={action.busy}
                  onClick={() => {
                    if (confirm('Apply the AI decision and send it to this student?'))
                      action.run(
                        () => api.post(base + '/auto-review'),
                        'Review processed',
                        query.refresh,
                      );
                  }}
                >
                  Apply AI decision
                </button>
              </div>
              {action.message}
              <Analysis report={analysis} />
            </section>
            <form className="flowCard" onSubmit={send}>
              <h2>Trainer feedback</h2>
              {analysis?.suggestedReviewText && (
                <button
                  type="button"
                  className="secondary"
                  onClick={() =>
                    edit({
                      ...draft,
                      score: analysis.overallScore,
                      suggestions: analysis.suggestedReviewText,
                    })
                  }
                >
                  Use suggested feedback
                </button>
              )}
              <label>
                Score out of 100
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="any"
                  required
                  value={draft.score ?? ''}
                  onChange={(e) => edit({ ...draft, score: e.target.value })}
                />
              </label>
              <label>
                Feedback
                <textarea
                  required
                  rows={4}
                  value={draft.suggestions || ''}
                  onChange={(e) => edit({ ...draft, suggestions: e.target.value })}
                />
              </label>
              <label>
                Decision
                <select
                  required
                  value={draft.status || ''}
                  onChange={(e) => edit({ ...draft, status: e.target.value })}
                >
                  <option value="">Choose a decision</option>
                  <option value="NEEDS_CHANGES">Request changes</option>
                  <option value="APPROVED">Approve</option>
                </select>
              </label>
              <button className="primary" disabled={action.busy}>
                Send feedback
              </button>
            </form>
            <h2>Version history</h2>
            {versions.map((r) => (
              <article className="flowCard" key={r.versionNumber}>
                <strong>
                  Version {r.versionNumber} · {words(r.status)}
                </strong>
                <small>
                  {when(r.uploadedAt)} · {r.fileName}
                </small>
                {r.score != null && <Meter value={r.score} label={r.reviewedByTrainerName || 'Score'} />}
                <p>{r.suggestions}</p>
              </article>
            ))}
          </>
        ) : (
          <p>No resume uploaded yet.</p>
        )}
      </DataState>
    </div>
  );
}
export default function ResumeReviews({ item }) {
  const query = useData('/trainer/resumes'),
    action = useAction();
  const [filter, choose] = useState(''),
    [prompt, toggle] = useState(false),
    [args, change] = useState({}),
    [report, set] = useState(null);
  const rows = list(query.data).filter((r) => r.studentId && (!filter || r.currentStatus === filter));
  return (
    <div className="workflow stack">
      <h1>Resume reviews</h1>
      {item ? (
        <Review id={item} name={rows.find((r) => r.studentId === item)?.studentName} />
      ) : (
        <>
          <section className="flowCard">
            <div className="actionBar flowActions">
              <select aria-label="Review status" value={filter} onChange={(e) => choose(e.target.value)}>
                <option value="">All resumes</option>
                {['PENDING_REVIEW', 'NEEDS_CHANGES', 'APPROVED'].map((k) => (
                  <option key={k} value={k}>
                    {words(k)}
                  </option>
                ))}
              </select>
              <button className="secondary" onClick={() => toggle(!prompt)}>
                Analyze with AI
              </button>
              <button
                className="secondary"
                disabled={action.busy}
                onClick={() => {
                  if (confirm('Automatically review all pending resumes and send decisions?'))
                    action.run(
                      () => api.post('/trainer/resumes/auto-review-all'),
                      'Review finished',
                      query.refresh,
                    );
                }}
              >
                Review all pending with AI
              </button>
            </div>
            <small>
              AI approval threshold · {import.meta.env.VITE_RESUME_THRESHOLD || threshold}/100
            </small>
            {prompt && (
              <form
                className="stack"
                onSubmit={(e) => {
                  e.preventDefault();
                  set(null);
                  action.run(
                    async () => ({ data: await execute(analyze, args) }),
                    'Analysis ready',
                    set,
                  );
                }}
              >
                <Fields field={shape(analyze)} op={analyze} value={args} change={change} />
                <button className="primary" disabled={action.busy}>
                  Analyze resume
                </button>
                <Analysis report={report} />
              </form>
            )}
            {action.message}
          </section>
          <DataState query={query}>
            <div className="flowGrid">
              {rows.map((r) => (
                <article className="flowCard" key={r.studentId}>
                  <Badge>{words(r.currentStatus)}</Badge>
                  <h2>{r.studentName || r.versions?.at(-1)?.fileName}</h2>
                  <small>{when(r.updatedAt || r.createdAt)}</small>
                  <Link className="secondary" to={route + '?item=' + idFor(r.studentId)}>
                    Review resume
                  </Link>
                </article>
              ))}
            </div>
            {!rows.length && <p>No matching resumes yet.</p>}
          </DataState>
        </>
      )}
    </div>
  );
}
