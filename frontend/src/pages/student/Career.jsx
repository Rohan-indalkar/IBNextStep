import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BriefcaseBusiness, CalendarDays, CheckCircle2, CircleAlert, Download } from 'lucide-react';
import api from '../../api/axiosInstance';
import { Badge, DataState, External, Pager } from '../../components/Flow';
import { idFor, list, useAction, useData, when, words, downloadFile } from '../../utils/workflow';

const base = '/student/work/';
const nextSteps = {
  Attendance: 'attendance',
  'Quiz Score': 'quizzes',
  'Coding Assessment Score': 'assessments',
  'Mock Interview Score': 'mock-interviews',
  'Student Evaluation': 'evaluations',
  Resume: 'resume',
};

function Eligibility({ job }) {
  const rules = job.eligibility?.rules || job.eligibility?.failedCriteria || [];
  if (job.type === 'OFF_CAMPUS')
    return <small>External application. Follow the employer’s instructions.</small>;
  return (
    <div>
      <div className="flowLine">
        <strong>Drive eligibility</strong>
        <Badge tone={job.eligible ? 'good' : 'wait'}>
          {job.eligible ? 'Eligible' : 'Needs attention'}
        </Badge>
      </div>
      {!rules.length && (
        <p>{job.eligible ? 'No additional requirements.' : 'Check with your trainer for details.'}</p>
      )}
      <ul className="flowList">
        {rules.map((r) => (
          <li key={r.criterion}>
            <div className="flowLine">
              <strong>
                {r.passed ? <CheckCircle2 size={16} /> : <CircleAlert size={16} />} {r.criterion}
              </strong>
              <Badge tone={r.passed ? 'good' : 'wait'}>{r.passed ? 'Met' : 'Review'}</Badge>
            </div>
            <p>
              Required {r.required} · Yours {words(r.current)}
            </p>
            {!r.passed && (
              <div className="flowActions">
                {r.gap > 0 && (
                  <small>
                    Improve by {r.gap} {r.unit === '%' ? 'percentage points' : 'points'}
                  </small>
                )}
                {nextSteps[r.criterion] && (
                  <Link className="flowLink" to={base + nextSteps[r.criterion]}>
                    Open {r.criterion.toLowerCase()} →
                  </Link>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
function Drive({ r, refresh, readiness }) {
  const action = useAction();
  const [plan, setPlan] = useState(null);
  const url = '/student/placements/' + idFor(r.id);
  return (
    <article className="flowCard">
      <div className="flowLine">
        <Badge>{words(r.type)}</Badge>
        <small>{r.companyName}</small>
      </div>
      <h2>{r.title}</h2>
      <p>
        {r.packageLpa != null && r.packageLpa + ' LPA · '}Apply by {when(r.applicationDeadline)}
      </p>
      {r.description && (
        <details>
          <summary>Job description</summary>
          <p style={{ whiteSpace: 'pre-wrap' }}>{r.description}</p>
        </details>
      )}
      <Eligibility job={r} />
      <div className="flowActions">
        {r.pdfFileName && r.pdfDownloadEnabled && (
          <button
            className="secondary"
            disabled={action.busy}
            onClick={() => action.run(() => downloadFile(url + '/pdf', r.pdfFileName), 'Downloaded')}
          >
            <Download size={16} /> Brochure
          </button>
        )}
        {r.type === 'OFF_CAMPUS' ? (
          <External url={r.externalApplyLink}>Employer website ↗</External>
        ) : r.alreadyApplied ? (
          <Link className="secondary" to={base + 'applications'}>
            Track application
          </Link>
        ) : (
          r.applyEnabled &&
          (!readiness ? (
            <button
              className="primary"
              disabled={action.busy}
              onClick={() =>
                confirm('Apply for ' + r.title + ' at ' + r.companyName + '?') &&
                action.run(() => api.post(url + '/apply'), 'Application submitted', refresh)
              }
            >
              Apply now
            </button>
          ) : (
            <Link className="secondary" to={base + 'placements?item=' + idFor(r.id)}>
              Review and apply
            </Link>
          ))
        )}
        {r.applicationDeadline && Date.parse(r.applicationDeadline) < Date.now() && (
          <Badge>Deadline passed</Badge>
        )}
        {r.type === 'CAMPUS' && (
          <button
            className="secondary"
            disabled={action.busy}
            onClick={() =>
              action.run(
                () => api.post('/readiness/placements/' + idFor(r.id) + '/practice-plan'),
                '',
                setPlan,
              )
            }
          >
            Get practice plan
          </button>
        )}
      </div>
      {plan?.advice && (
        <p style={{ whiteSpace: 'pre-wrap' }}>
          {plan.advice.guidance} · {plan.advice.source}
        </p>
      )}
      {action.message}
    </article>
  );
}

export function Timeline({ r }) {
  const stages = [
    ['Applied', r.appliedAt],
    ['Shortlisted', r.shortlistedAt],
    ...list(r.rounds).map((t) => [t.roundType + ' · ' + words(t.status), t.scheduledAt]),
    ['Selected', r.selectedAt],
    ['Offer released', r.offeredAt],
    [words(r.offerResponse), r.respondedAt],
    ['Joined', r.joinedAt],
    ['Not selected', r.rejectedAt],
  ];
  return (
    <ol className="flowSteps">
      {stages
        .filter(([, time]) => time)
        .map(([name, time], i) => (
          <li key={i} className={Date.parse(time) > Date.now() ? 'current' : 'done'}>
            <strong>{name}</strong>
            <br />
            {when(time)}
          </li>
        ))}
    </ol>
  );
}
function Application({ r, refresh }) {
  const action = useAction();
  const url = '/hiring/' + idFor(r.id);
  const final = ['SELECTED', 'NOT_SELECTED', 'REJECTED'].includes(r.status);
  return (
    <article className="flowCard">
      <div className="flowLine">
        <h2>
          {r.placementTitle} · {r.companyName}
        </h2>
        <Badge tone={r.status === 'SELECTED' ? 'good' : 'calm'}>
          {r.joinedAt ? 'Joined' : words(r.offerResponse || (r.offeredAt ? 'Offer received' : r.status))}
        </Badge>
      </div>
      <Timeline r={r} />
      {r.rejectionReason && <p>{r.rejectionReason}</p>}
      {list(r.rounds).map((t) => (
        <div key={t.roundNumber} className="flowLine">
          <span>
            Round {t.roundNumber} · {t.roundType} · {when(t.scheduledAt)} ·{' '}
            {words(t.result === 'PENDING' ? t.status : t.result)} {t.venue}
          </span>
          {!final && ['SCHEDULED', 'RESCHEDULED'].includes(t.status) && (
            <External url={t.meetingLink}>Join meeting</External>
          )}
        </div>
      ))}
      <div className="flowActions">
        {!!r.letterAvailable && (
          <button
            className="secondary"
            disabled={action.busy}
            onClick={() =>
              action.run(() => downloadFile(url + '/letter', 'offer-letter.pdf'), 'Letter downloaded')
            }
          >
            Download offer letter
          </button>
        )}
        {r.offeredAt &&
          !r.joinedAt &&
          !r.offerResponse &&
          ['ACCEPTED', 'DECLINED'].map((v, i) => (
            <button
              key={v}
              disabled={action.busy}
              className={i ? 'secondary' : 'primary'}
              onClick={() => {
                if (
                  confirm(
                    (i ? 'Decline' : 'Accept') +
                      ' the offer from ' +
                      r.companyName +
                      '? This response is final.',
                  )
                )
                  action.run(
                    () => api.post(url + '/response?decision=' + v),
                    'Response recorded',
                    refresh,
                  );
              }}
            >
              {i ? 'Decline' : 'Accept'} offer
            </button>
          ))}
      </div>
      {action.message}
    </article>
  );
}

export default function Career({ group }) {
  const [page, go] = useState(0),
    [params, set] = useSearchParams();
  const item = params.get('item'),
    readiness = group === 'readiness',
    jobs = readiness || group === 'placements';
  const query = useData(
    '/student/placements' +
      (jobs ? (item ? '/' + idFor(item) : '?size=12&page=' + page) : '/applications'),
  );
  const rows =
    jobs && item
      ? query.data
        ? [query.data]
        : []
      : list(query.data).filter((r) => !item || r.id === item);
  const slots = rows
    .filter((r) => r.status === 'INTERVIEW_SCHEDULED')
    .flatMap((r) =>
      list(r.rounds)
        .filter((t) => ['SCHEDULED', 'RESCHEDULED'].includes(t.status))
        .map((t) => ({ ...t, application: r })),
    )
    .sort((a, b) => Date.parse(a.scheduledAt) - Date.parse(b.scheduledAt));
  return (
    <div className="workflow stack">
      <div className="flowLine">
        <h1>
          {
            {
              readiness: 'Placement readiness',
              placements: 'Available jobs',
              applications: 'My applications',
              interviews: 'My interviews',
            }[group]
          }
        </h1>
        <button className="secondary" onClick={() => (item ? set({}) : query.refresh())}>
          {item ? 'Show all' : 'Refresh'}
        </button>
      </div>
      <div className="flowActions">
        {Object.entries({
          readiness: 'Requirements',
          placements: 'Jobs',
          applications: 'Applications',
          interviews: 'Interviews',
        })
          .filter(([k]) => k !== group)
          .map(([k, n]) => (
            <Link key={k} className="secondary" to={base + k}>
              {n}
            </Link>
          ))}
      </div>
      {readiness && (
        <section className="flowBanner">
          <BriefcaseBusiness />
          <strong>Can I apply?</strong>
          <p>
            Each campus drive has its own requirements. These checks use your latest records. Your
            dashboard practice score is separate.
          </p>
          <Link className="flowLink" to="/student/dashboard#mentor">
            Get practice ideas from AI Mentor →
          </Link>
        </section>
      )}
      <DataState query={query}>
        {group === 'interviews' ? (
          <>
            {!slots.length && (
              <p className="panel">
                No active interview rounds. View your applications for past results.
              </p>
            )}
            {slots.map((t) => (
              <article className="flowCard" key={t.application.id + t.roundNumber}>
                <h2>
                  {t.application.companyName} · {t.roundType}
                </h2>
                <strong>
                  <CalendarDays size={16} /> {when(t.scheduledAt)} · {t.durationMinutes || 30} min
                </strong>
                <p>
                  {t.venue} {t.remarks}
                </p>
                <div className="flowActions">
                  <External url={t.meetingLink}>Join interview</External>
                  <Link className="secondary" to={base + 'applications?item=' + idFor(t.application.id)}>
                    Application history
                  </Link>
                </div>
              </article>
            ))}
          </>
        ) : (
          <>
            {!rows.length && (
              <p className="panel">
                {jobs ? 'No published jobs yet.' : 'No applications in this view.'}
              </p>
            )}
            <div className={jobs ? 'flowGrid' : 'stack'}>
              {rows.map((r) =>
                jobs ? (
                  <Drive r={r} key={r.id} refresh={query.refresh} readiness={readiness} />
                ) : (
                  <Application r={r} key={r.id} refresh={query.refresh} />
                ),
              )}
            </div>
            <Pager data={query.data} page={page} go={go} />
          </>
        )}
      </DataState>
    </div>
  );
}
