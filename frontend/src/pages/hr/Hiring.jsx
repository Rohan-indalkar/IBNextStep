import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../../api/axiosInstance';
import { Badge, DataState, External, Meter } from '../../components/Flow';
import {
  idFor,
  list,
  localDate,
  useAction,
  useData,
  when,
  words,
  downloadFile,
} from '../../utils/workflow';
import { Timeline } from '../student/Career';
const base = '/hr/work/';
const url = (id) => base + 'applications?item=' + idFor(id);
const active = (t) => ['SCHEDULED', 'RESCHEDULED'].includes(t.status);
export function Metrics({ version, report = false }) {
  const query = useData('/hiring/metrics', version);
  const data = query.data || {};
  const [tip, set] = useState(null);
  const advice = useAction();
  const keys = report
    ? ['applications', 'shortlisted', 'selected', 'offered', 'accepted', 'declined', 'joined']
    : ['applications', 'selected'];
  return (
    <DataState query={query}>
      <section className="flowBanner">
        <strong>All recruitment drives</strong>
        <div className="flowGrid compact">
          {keys.map((k) => (
            <div key={k}>
              <small>{words(k)}</small>
              <div className="flowStat">{data[k] ?? '—'}</div>
            </div>
          ))}
          <Meter label="Selected / applications" value={data.conversion} />
          <Meter label="Joined / offers" value={data.offerToJoin} />
        </div>
        {report && (
          <>
            <div className="flowActions">
              <button
                className="secondary"
                disabled={advice.busy}
                onClick={() =>
                  advice.run(() => api.post('/readiness/placements/recruitment-insights'), '', set)
                }
              >
                {advice.busy ? 'Analyzing…' : 'Recruitment insights'}
              </button>
              <button className="secondary" onClick={query.refresh}>
                Refresh
              </button>
            </div>
            {tip && (
              <p style={{ whiteSpace: 'pre-wrap' }}>
                {tip.guidance} · {tip.source}
              </p>
            )}
            {advice.message}
          </>
        )}
      </section>
    </DataState>
  );
}
export function Calendar({ day, setDay, version }) {
  const start = new Date(day + 'T00:00:00');
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  const query = useData(
    day
      ? '/hiring/interviews?' + new URLSearchParams({ from: start.toISOString(), to: end.toISOString() })
      : null,
    version,
  );
  const rows = list(query.data);
  return (
    <section className="panel stack">
      <div className="flowLine">
        <h2>Interview calendar</h2>
        <label>
          Interview date
          <input
            required
            type="date"
            value={day}
            onChange={(e) => setDay(e.target.value || localDate())}
          />
        </label>
      </div>
      <DataState query={query}>
        <p>
          {rows.length
            ? rows.length + ' active rounds · Local time'
            : 'No active interviews on this date.'}
        </p>
        <ul className="flowList">
          {rows.map((t) => (
            <li key={t.id + t.roundNumber} className="flowLine">
              <div>
                <strong>
                  {when(t.scheduledAt)} · {t.studentName}
                </strong>
                <p>
                  {t.companyName} · {t.placementTitle} · {t.roundType} · {t.durationMinutes} min
                </p>
                <small>{t.venue}</small>
              </div>
              <div className="flowActions">
                <External url={t.meetingLink}>Join</External>
                <Link className="secondary" to={url(t.id)}>
                  Open candidate
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </DataState>
    </section>
  );
}
export function Candidate({ id }) {
  const query = useData('/hr/applications/' + idFor(id));
  const action = useAction();
  const [coverage, set] = useState(null);
  const r = query.data;
  const root = '/hr/applications/' + idFor(id);
  function patch(path, body, text) {
    if (confirm(text + ' for ' + r.studentName + '?'))
      action.run(() => api.patch(root + path, body), 'Candidate updated', query.refresh);
  }
  const canInterview = ['SHORTLISTED', 'INTERVIEW_SCHEDULED'].includes(r?.status);
  const pending = list(r?.rounds).some(active);
  return (
    <div className="workflow stack">
      <Link className="flowLink" to={base + 'applications'}>
        ← All applicants
      </Link>
      {action.message}
      <DataState query={query}>
        {r && (
          <>
            <article className="flowCard">
              <div className="flowLine">
                <h1>{r.studentName}</h1>
                <Badge>{words(r.status)}</Badge>
              </div>
              <p>
                {r.studentEmail} · {r.departmentName}
              </p>
              <h2>
                {r.placementTitle} · {r.companyName}
              </h2>
              <Timeline r={r} />
              {r.rejectionReason && <p>{r.rejectionReason}</p>}
              <div className="flowActions">
                <button
                  className="secondary"
                  disabled={action.busy}
                  onClick={() => action.run(() => api.get(root + '/coverage'), '', set)}
                >
                  Check resume keywords
                </button>
                {r.status === 'APPLIED' && (
                  <button
                    className="primary"
                    disabled={action.busy}
                    onClick={() => patch('/shortlist', {}, 'Confirm shortlist')}
                  >
                    Shortlist
                  </button>
                )}
                {canInterview && !pending && (
                  <button
                    className="primary"
                    disabled={action.busy}
                    onClick={() => patch('/select', {}, 'Confirm selection')}
                  >
                    Select candidate
                  </button>
                )}
                {r.status === 'SELECTED' && (
                  <Link className="secondary" to={base + 'offers?item=' + idFor(id)}>
                    Manage offer
                  </Link>
                )}
              </div>
              {coverage && (
                <p>
                  {coverage.matched?.length} of {coverage.requirements?.length} recognized keywords ·{' '}
                  {coverage.matched?.join(', ')}. Review the full application before deciding.
                </p>
              )}
              {(r.status === 'APPLIED' || canInterview) && (
                <details>
                  <summary>Decline application</summary>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      patch(
                        r.status === 'INTERVIEW_SCHEDULED' ? '/not-select' : '/reject',
                        { reason: e.target.reason.value },
                        'Confirm rejection',
                      );
                    }}
                  >
                    <label>
                      Reason shared with the applicant
                      <input required name="reason" />
                    </label>
                    <button className="secondary" disabled={action.busy}>
                      Confirm rejection
                    </button>
                  </form>
                </details>
              )}
            </article>
            {list(r.rounds).map((t) => {
              const path = '/interview-rounds/' + t.roundNumber;
              return (
                <article className="flowCard" key={t.roundNumber}>
                  <div className="flowLine">
                    <h2>
                      Round {t.roundNumber} · {t.roundType}
                    </h2>
                    <Badge>{words(t.status)}</Badge>
                  </div>
                  <p>
                    {when(t.scheduledAt)} · {t.venue} · {words(t.result)}
                  </p>
                  <p>{t.resultRemarks}</p>
                  {canInterview && active(t) && (
                    <>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const { result, notes } = Object.fromEntries(new FormData(e.currentTarget));
                          if (result === 'cancel')
                            patch(path + '/cancel', { reason: notes }, 'Cancel this interview');
                          else
                            patch(
                              path + '/result',
                              { result, resultRemarks: notes },
                              result === 'QUALIFIED' ? 'Confirm qualification' : 'Reject this candidate',
                            );
                        }}
                      >
                        <label>
                          Decision
                          <select required name="result" defaultValue="">
                            <option value="">Choose a result</option>
                            <option value="QUALIFIED">Qualified</option>
                            <option value="REJECTED">Reject</option>
                            <option value="cancel">Cancel interview</option>
                          </select>
                        </label>
                        <label>
                          Feedback or reason
                          <input required name="notes" />
                        </label>
                        <button className="primary" disabled={action.busy}>
                          Save decision
                        </button>
                      </form>
                      <details>
                        <summary>Change date or venue</summary>
                        <RoundForm round={t} root={root + path + '/reschedule'} after={query.refresh} />
                      </details>
                    </>
                  )}
                </article>
              );
            })}
            {canInterview && !pending && (
              <section className="flowCard">
                <h2>Schedule next interview</h2>
                <RoundForm root={root + '/interview-rounds'} after={query.refresh} />
              </section>
            )}
          </>
        )}
      </DataState>
    </div>
  );
}
function RoundForm({ round, root, after }) {
  const action = useAction();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(e.currentTarget));
        data.durationMinutes = Number(data.durationMinutes);
        data.scheduledAt = new Date(data.scheduledAt).toISOString();
        if (!data.venue && !data.meetingLink) return alert('Enter a venue or meeting link.');
        if (confirm('Notify the student about the interview on ' + when(data.scheduledAt) + '?'))
          action.run(() => api[round ? 'put' : 'post'](root, data), 'Interview saved', after);
      }}
    >
      <div className="flowGrid compact">
        {!round && (
          <label>
            Interview type
            <input required name="roundType" />
          </label>
        )}
        <label>
          Local date and time
          <input required name="scheduledAt" type="datetime-local" />
        </label>
        <label>
          Minutes
          <input
            type="number"
            min="1"
            max="600"
            required
            name="durationMinutes"
            defaultValue={round?.durationMinutes || 30}
          />
        </label>
        <label>
          Venue
          <input name="venue" defaultValue={round?.venue} />
        </label>
        <label>
          Meeting link
          <input name="meetingLink" type="url" defaultValue={round?.meetingLink} />
        </label>
      </div>
      {action.message}
      <button className="primary" disabled={action.busy}>
        {round ? 'Reschedule' : 'Schedule interview'}
      </button>
    </form>
  );
}

function Outcome({ r, refresh, admin }) {
  const action = useAction();
  const eligible = !r.joinedAt && r.offerResponse !== 'DECLINED';
  const urlBase = '/hiring/' + idFor(r.id);
  return (
    <article className="flowCard">
      <div className="flowLine">
        <h2>{r.studentName}</h2>
        <Badge tone={r.offerResponse === 'DECLINED' ? 'alert' : 'good'}>
          {r.joinedAt
            ? 'Joined'
            : r.offerResponse
              ? words(r.offerResponse)
              : r.offeredAt
                ? 'Offer released'
                : 'Selected'}
        </Badge>
      </div>
      <p>
        {r.companyName} · {r.placementTitle}
      </p>
      <Timeline r={r} />
      <div className="flowActions">
        {!admin && (
          <Link className="secondary" to={url(r.id)}>
            Candidate profile
          </Link>
        )}
        {!!r.letterAvailable && (
          <button
            className="secondary"
            disabled={action.busy}
            onClick={() =>
              action.run(
                () => downloadFile(urlBase + '/letter', 'offer-letter.pdf'),
                'Letter downloaded',
              )
            }
          >
            Download letter
          </button>
        )}
      </div>
      {eligible && !r.letterAvailable && !r.offerResponse && (
        <details>
          <summary>Release offer letter</summary>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const file = new FormData(e.currentTarget);
              if (
                confirm('Release this PDF to ' + r.studentName + '? The letter cannot be replaced here.')
              )
                action.run(() => api.post(urlBase + '/letter', file), 'Letter released', refresh);
            }}
          >
            <label>
              Offer letter (PDF, up to 5 MB)
              <input type="file" accept="application/pdf" required name="file" />
            </label>
            <button className="primary" disabled={action.busy}>
              Send letter
            </button>
          </form>
        </details>
      )}
      {eligible && (
        <details>
          <summary>{r.offeredAt ? 'Confirm joining' : 'Record an existing offer'}</summary>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const at = new Date(e.currentTarget.when.value).toISOString();
              const data = { offeredAt: r.offeredAt || at, joinedAt: r.offeredAt ? at : null };
              if (
                confirm(
                  (r.offeredAt ? 'Confirm joining' : 'Record offer') + ' for ' + r.studentName + '?',
                )
              )
                action.run(
                  () => api.put('/readiness/applications/' + idFor(r.id) + '/outcome', data),
                  'Outcome saved',
                  refresh,
                );
            }}
          >
            {r.offeredAt && !r.offerResponse && (
              <label>
                <input type="checkbox" required /> Acceptance was confirmed outside the app
              </label>
            )}
            <label>
              {r.offeredAt ? 'Joined' : 'Offered'} at (local time)
              <input type="datetime-local" required name="when" />
            </label>
            <button className="primary" disabled={action.busy}>
              Save outcome
            </button>
          </form>
        </details>
      )}
      {action.message}
    </article>
  );
}
export default function Hiring({ group }) {
  const [day, setDay] = useState(localDate),
    [page, go] = useState(0),
    [params, set] = useSearchParams();
  const item = params.get('item');
  const query = useData(
    ['interviews', 'readiness'].includes(group)
      ? null
      : '/hiring/outcomes?' + new URLSearchParams({ page, view: group, item: item || '' }),
  );
  const rows = list(query.data);
  if (group === 'interviews')
    return (
      <div className="workflow stack">
        <h1>Interviews</h1>
        <Calendar day={day} setDay={setDay} />
      </div>
    );
  if (group === 'readiness')
    return (
      <div className="workflow stack">
        <h1>Recruitment reports</h1>
        <Metrics report />
      </div>
    );
  return (
    <div className="workflow stack">
      <div className="flowLine">
        <h1>
          {
            {
              selected: 'Selected students',
              offers: 'Offer letters',
              joining: 'Joining status',
              outcomes: 'Hiring outcomes',
            }[group]
          }
        </h1>
        {item && (
          <button className="secondary" onClick={() => set({})}>
            Show all
          </button>
        )}
      </div>
      <DataState query={query}>
        {!rows.length && <p className="panel">No candidates in this stage.</p>}
        <div className="flowGrid">
          {rows.slice(0, 30).map((r) => (
            <Outcome key={r.id} r={r} admin={group === 'outcomes'} refresh={query.refresh} />
          ))}
        </div>
        <div className="flowActions">
          {page > 0 && (
            <button className="secondary" onClick={() => go(page - 1)}>
              Previous
            </button>
          )}
          {rows.length > 30 && (
            <button className="secondary" onClick={() => go(page + 1)}>
              Next
            </button>
          )}
        </div>
      </DataState>
    </div>
  );
}
