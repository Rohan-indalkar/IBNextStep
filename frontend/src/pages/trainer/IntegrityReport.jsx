import { useMemo } from 'react';
import { compareSolutions } from './similarity';
export default function IntegrityReport({ report, who, questions }) {
  const { events, sessions, rows } = report;
  const pairs = useMemo(() => compareSolutions(rows), [rows]);
  return (
    <section className="panel stack">
      <h3>Assessment integrity</h3>
      <p>
        Review the evidence with the student. Camera problems and matching code alone do not
        establish misconduct.
      </p>
      {!events && <p role="alert">Event history unavailable.</p>}
      {sessions.map((s) => {
        const history = events?.filter((e) => e.sessionId === s.id) || [];
        return (
          <details key={s.id}>
            <summary>
              {who(s.studentId)} / Attempt {s.attemptNumber} &middot; {history.length} events{' '}
              {s.needsReview ? ' / Review requested' : ''}
            </summary>
            <p>
              {s.status} &middot; Warning score {s.cheatingScore}
            </p>
            {history.map((e) => (
              <p key={e.id}>
                {new Date(e.occurredAt).toLocaleString()} &middot; {e.type.replaceAll('_', ' ')}
              </p>
            ))}
          </details>
        );
      })}
      <h3>Code similarity ({pairs.length})</h3>
      <small>
        Latest solution per student for the same question and language. Flags 80% or greater overlap
        in normalized token sequences. Programs shorter than 40 tokens are skipped. Shared templates
        can cause matches.
      </small>
      {pairs.map(({ a, b, percent }) => (
        <details key={a.id + '-' + b.id}>
          <summary>
            {percent}% overlap / {who(a.studentId)} and {who(b.studentId)} /{' '}
            {questions.find((q) => q.id === a.questionId)?.title} ({a.language})
          </summary>
          <div className="examGrid">
            {[a, b].map((r) => (
              <div key={r.id}>
                <strong>{who(r.studentId)}</strong>
                <pre>{r.code}</pre>
              </div>
            ))}
          </div>
        </details>
      ))}
    </section>
  );
}
