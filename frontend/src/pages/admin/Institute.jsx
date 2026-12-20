import { Link, useSearchParams } from 'react-router-dom';
import { useState } from 'react';
import api from '../../api/axiosInstance';
import { Monitor } from './AdminDashboard';
import { Badge, DataState, Meter } from '../../components/Flow';
import { idFor, list, localDate, useAction, useData, when, words } from '../../utils/workflow';

export function Admission({ id }) {
  const query = useData('/readiness/students/' + idFor(id) + '/timeline');
  const action = useAction();
  const entries = list(query.data);
  const admitted = entries.find((e) => e.eventType === 'ADMITTED');
  return (
    <section className="workflow panel stack">
      <h2>Admission and learning history</h2>
      <DataState query={query}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const admittedAt = new Date(e.currentTarget.admitted.value + 'T00:00:00').toISOString();
            if (!admitted || confirm('Correct this student’s admission date?'))
              action.run(
                () => api.put('/readiness/students/' + idFor(id) + '/admission', { admittedAt }),
                'Admission saved',
                query.refresh,
              );
          }}
        >
          <div className="flowLine">
            <label>
              Admission date
              <input
                name="admitted"
                type="date"
                max={localDate()}
                required
                defaultValue={admitted ? localDate(new Date(admitted.eventTime)) : ''}
              />
            </label>
            <button className="secondary" disabled={action.busy}>
              {admitted ? 'Correct date' : 'Record admission'}
            </button>
          </div>
        </form>
        <details>
          <summary>Activity timeline ({entries.length})</summary>
          <ol className="flowList">
            {entries.map((e, i) => (
              <li key={i} className="flowLine">
                <b>{words(e.eventType)}</b>
                <small>{when(e.eventTime)}</small>
              </li>
            ))}
          </ol>
        </details>
      </DataState>
      {action.message}
      <Link className="flowLink" to={'/admin/work/certificates?student=' + idFor(id)}>
        Issue a certificate →
      </Link>
    </section>
  );
}
export function Verify() {
  const [params, set] = useSearchParams();
  const code = params.get('code')?.trim();
  const query = useData(code ? '/readiness/verify/' + idFor(code) : null);
  const result = query.data;
  return (
    <section className="panel stack">
      <h1>Verify certificate</h1>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          set({ code: e.currentTarget.code.value.trim() });
        }}
      >
        <label>
          Certificate code
          <input name="code" defaultValue={code} required maxLength={64} />
        </label>
        <button className="primary">Verify certificate</button>
      </form>
      <DataState query={query}>
        {result && (
          <div className="flowCard">
            <Badge tone={result.status === 'VALID' ? 'good' : 'alert'}>{words(result.status)}</Badge>
            <h2>{result.recipient}</h2>
            <p>{result.program}</p>
            <p>Issued {when(result.issued_at || result.issuedAt)}</p>
          </div>
        )}
      </DataState>
    </section>
  );
}
function Certificates() {
  const [params] = useSearchParams();
  const [batch, choose] = useState(''),
    [page, go] = useState(0);
  const batches = useData('/admin/roster');
  const students = useData(batch ? '/admin/roster?batch=' + idFor(batch) : null);
  const issued = useData('/admin/certificates?page=' + page);
  const action = useAction();
  const rows = list(issued.data);
  const enrollment = list(students.data).filter(
    (s) => !s.code && (!params.get('student') || params.get('student') === s.id),
  );
  function refresh() {
    issued.refresh();
    students.refresh();
  }
  return (
    <>
      <div className="flowLine">
        <h1>Certificates</h1>
        <Link to="/verify" className="secondary">
          Verify a code
        </Link>
      </div>
      <section className="panel stack">
        <h2>Issue a certificate</h2>
        <DataState query={batches}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const studentId = e.currentTarget.student.value;
              if (
                confirm(
                  'Issue a certificate to ' + enrollment.find((s) => s.id === studentId)?.name + '?',
                )
              )
                action.run(
                  () =>
                    api.post('/readiness/certificates', {
                      studentId,
                      batchId: batch,
                      completionConfirmed: true,
                    }),
                  'Certificate issued',
                  () => {
                    go(0);
                    refresh();
                  },
                );
            }}
          >
            <label>
              Batch
              <select value={batch} required onChange={(e) => choose(e.target.value)}>
                <option value="">Choose a batch</option>
                {list(batches.data).map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </label>
            {batch && (
              <DataState query={students}>
                {enrollment.length ? (
                  <fieldset className="stack" key={batch}>
                    <label>
                      Student
                      <select name="student" required defaultValue="">
                        <option value="">Choose a student</option>
                        {enrollment.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name} · {r.email}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      <input type="checkbox" required /> I verified course completion for this student.
                    </label>
                    <button className="primary" disabled={action.busy}>
                      Issue certificate
                    </button>
                  </fieldset>
                ) : (
                  <p>No students available. Check enrollment and previously issued certificates.</p>
                )}
              </DataState>
            )}
          </form>
        </DataState>
        {action.message}
      </section>
      <h2>Certificate register</h2>
      <DataState query={issued}>
        {!rows.length && <p>No certificates issued yet.</p>}
        <div className="flowGrid">
          {rows.slice(0, 30).map((r) => (
            <article className="flowCard" key={r.code}>
              <div className="flowLine">
                <h3>{r.recipient}</h3>
                <Badge tone={r.revokedAt ? 'alert' : 'good'}>{r.revokedAt ? 'Revoked' : 'Valid'}</Badge>
              </div>
              <p>
                {r.program} · {when(r.issuedAt)}
              </p>
              <code>{r.code}</code>
              <div className="flowActions">
                <Link className="secondary" to={'/verify?code=' + idFor(r.code)}>
                  Verify
                </Link>
                {!r.revokedAt && (
                  <button
                    className="secondary"
                    disabled={action.busy}
                    onClick={() => {
                      if (
                        confirm(
                          'Permanently revoke the certificate for ' +
                            r.recipient +
                            ' in ' +
                            r.program +
                            '?',
                        )
                      )
                        action.run(
                          () => api.post('/readiness/certificates/' + idFor(r.code) + '/revoke'),
                          'Certificate revoked',
                          refresh,
                        );
                    }}
                  >
                    Revoke
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
        <div className="flowActions">
          {page > 0 && (
            <button onClick={() => go(page - 1)} className="secondary">
              Previous
            </button>
          )}
          {rows.length > 30 && (
            <button onClick={() => go(page + 1)} className="secondary">
              Next
            </button>
          )}
        </div>
      </DataState>
    </>
  );
}
export default function Institute({ group }) {
  const query = useData(
    group === 'readiness'
      ? '/admin/eligibility-rules'
      : group === 'comparison'
        ? '/readiness/batches'
        : null,
  );
  const data = query.data || {};
  return (
    <div className="workflow stack">
      {group === 'system' && (
        <>
          <h1>System health</h1>
          <Monitor />
          <Link to="/admin/audit-logs" className="flowLink">
            Review audit history →
          </Link>
        </>
      )}
      {group === 'certificates' && <Certificates />}
      {group === 'readiness' && (
        <>
          <h1>Eligibility rules</h1>
          <section className="flowBanner">
            <h2>Default evaluation requirements</h2>
            <p>
              Trainers use these minimums for student evaluations. Individual campus drives have their
              own eligibility rules. Changes to these defaults require a server configuration update.
            </p>
            <DataState query={query}>
              <div className="flowGrid compact">
                {['attendance', 'quizzes', 'coding', 'mock'].map((k) => (
                  <article className="flowCard" key={k}>
                    <b>{k === 'mock' ? 'Mock interview' : words(k)}</b>
                    <strong className="flowStat">
                      {data[k] ?? '—'}
                      {k === 'mock' ? ' / 10' : '%'}
                    </strong>
                  </article>
                ))}
              </div>
            </DataState>
            <Link className="flowLink" to="/admin/evaluation-rubrics">
              Manage evaluation rubrics →
            </Link>
          </section>
        </>
      )}
      {group === 'comparison' && (
        <>
          <div className="flowLine">
            <h1>Batch comparison</h1>
            <Link className="secondary" to="/admin/placement-analytics">
              Department placements
            </Link>
          </div>
          <p>Based on the latest trainer evaluations and communication reviews in each batch.</p>
          <DataState query={query}>
            <div className="flowGrid">
              {!list(data).length && <p>No batches yet.</p>}
              {list(data).map((r) => (
                <article className="flowCard" key={r.id}>
                  <h2>{r.name}</h2>
                  <p>
                    {r.evaluated} of {r.enrolled} evaluated · {r.englishReviewed} communication reviews
                  </p>
                  <Meter label="Quiz" value={r.quizPercent} />
                  <Meter label="Coding" value={r.codingPercent} />
                  <Meter label="Communication" value={r.englishPercent} />
                  {r.rubric != null && <Meter label="Rubric" value={r.rubric * 10} />}
                  <Link className="flowLink" to={'/admin/batches/' + idFor(r.id)}>
                    Open batch →
                  </Link>
                </article>
              ))}
            </div>
          </DataState>
        </>
      )}
    </div>
  );
}
