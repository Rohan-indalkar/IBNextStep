import { useEffect, useState } from 'react';
import api from '../api/axiosInstance';
const root = '/hr/applications';
const date = (d) => new Date(d).toLocaleDateString('sv-SE');
const stages = [
  'APPLIED',
  'SHORTLISTED',
  'INTERVIEW_SCHEDULED',
  'SELECTED',
  'REJECTED',
  'NOT_SELECTED',
];
export default function Pipeline() {
  const [page, go] = useState(0),
    [version, reload] = useState(0),
    [data, set] = useState(null),
    [error, fail] = useState(''),
    [busy, wait] = useState(false),
    [picked, pick] = useState([]),
    [day, setDay] = useState(() => date(Date.now())),
    [candidate, schedule] = useState(null),
    [coverage, score] = useState({});
  useEffect(() => {
    let live = true;
    api
      .get(root, { params: { page, size: 40 } })
      .then((r) => {
        if (live) set(r.data.data);
      })
      .catch((e) => {
        if (live) fail(e.message);
      });
    return () => {
      live = false;
    };
  }, [page, version]);
  useEffect(() => {
    if (candidate) document.getElementById('schedule-round')?.scrollIntoView({ block: 'center' });
  }, [candidate]);
  const rows = data?.content || [];
  async function change(action) {
    if (busy) return;
    fail('');
    wait(true);
    try {
      await action();
      schedule(null);
      reload((v) => v + 1);
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  function move(row, stage) {
    if (!row || busy) return;
    if (stage === 'SHORTLISTED' && row.status === 'APPLIED') {
      if (confirm('Shortlist ' + row.studentName + '?'))
        change(() => api.patch(root + '/' + row.id + '/shortlist'));
    } else if (stage === 'INTERVIEW_SCHEDULED' && row.status === 'SHORTLISTED') schedule(row);
    else
      fail(
        'Move an applicant to Shortlisted or a shortlisted candidate to Interviews. Other decisions are available in application actions.',
      );
  }
  async function match(r) {
    try {
      const { matched, requirements } = (await api.get(root + '/' + r.id + '/coverage')).data.data;
      score((c) => ({
        ...c,
        [r.id]: requirements.length
          ? matched.length +
            ' of ' +
            requirements.length +
            ' job keywords found. ' +
            matched.join(', ')
          : 'No supported job keywords',
      }));
    } catch (e) {
      score((c) => ({ ...c, [r.id]: e.message }));
    }
  }
  const interviews = rows
    .flatMap((r) =>
      (r.rounds || [])
        .filter((t) => t.scheduledAt && date(t.scheduledAt) === day)
        .map((t) => ({ ...t, name: r.studentName, id: r.id })),
    )
    .sort((a, b) => Date.parse(a.scheduledAt) - Date.parse(b.scheduledAt));
  return (
    <div className="stack">
      <h1>Recruitment pipeline</h1>
      <section className="panel stack">
        <div className="row">
          <h2>Applications</h2>
          <small>
            Page {page + 1} &middot; {rows.length} candidates &middot;{' '}
            {rows.length
              ? Math.round(
                  (100 * rows.filter((r) => r.status === 'SELECTED').length) / rows.length,
                ) + '% selected on this page'
              : 'No selections'}
          </small>
        </div>
        <p>
          Drag an applicant to shortlist, then to interviews. You can also use the buttons on each
          card.
        </p>
        {error && <p role="alert">{error}</p>}
        {!data && !error && <p className="softLoading">Loading applications...</p>}
        <div className="pipes">
          {stages.map((stage) => {
            const list = rows.filter((r) => r.status === stage);
            return (
              <section
                className="stack"
                key={stage}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  move(
                    rows.find((r) => r.id === e.dataTransfer.getData('application/x-candidate')),
                    stage,
                  );
                }}
              >
                <strong>
                  {stage.replaceAll('_', ' ')} ({list.length})
                </strong>
                {list.map((r) => (
                  <article
                    className="panel stack"
                    key={r.id}
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData('application/x-candidate', r.id)}
                  >
                    <b>{r.studentName}</b>
                    <small>
                      {r.placementTitle} / {r.companyName}
                    </small>
                    <button
                      className="secondary"
                      aria-pressed={picked.includes(r.id)}
                      disabled={!picked.includes(r.id) && picked.length >= 3}
                      onClick={() =>
                        pick((p) =>
                          p.includes(r.id) ? p.filter((id) => id !== r.id) : [...p, r.id],
                        )
                      }
                    >
                      {picked.includes(r.id) ? 'Remove comparison' : 'Compare'}
                    </button>
                    {['APPLIED', 'SHORTLISTED'].includes(stage) && (
                      <button
                        className="primary"
                        disabled={busy}
                        onClick={() =>
                          move(r, stage === 'APPLIED' ? 'SHORTLISTED' : 'INTERVIEW_SCHEDULED')
                        }
                      >
                        {stage === 'APPLIED' ? 'Shortlist' : 'Schedule interview'}
                      </button>
                    )}
                  </article>
                ))}
              </section>
            );
          })}
        </div>
        <div className="row">
          {[-1, 1].map((n) => (
            <button
              className="secondary"
              key={n}
              disabled={busy || !data || page + n < 0 || page + n >= (data.totalPages || 1)}
              onClick={() => {
                set(null);
                pick([]);
                schedule(null);
                go(page + n);
              }}
            >
              {n === 1 ? 'Next' : 'Previous'}
            </button>
          ))}
        </div>
      </section>
      {picked.length > 0 && (
        <section className="panel stack">
          <h2>Candidate comparison</h2>
          <small>
            Keyword coverage compares the latest resume with recognized skills in the job
            description. Review the resume before making a decision.
          </small>
          <div className="learnGrid">
            {rows
              .filter((r) => picked.includes(r.id))
              .map((r) => (
                <div className="panel stack" key={r.id}>
                  <b>{r.studentName}</b>
                  <span>
                    {r.departmentName} / {r.placementTitle}
                  </span>
                  <span>
                    {r.rounds?.length || 0} rounds &middot; {r.status}
                  </span>
                  <button className="secondary" onClick={() => match(r)}>
                    Check resume keywords
                  </button>
                  {coverage[r.id]}
                </div>
              ))}
          </div>
        </section>
      )}
      <section className="panel stack">
        <h2>Interview calendar</h2>
        <label>
          Interview date
          <input type="date" value={day} onChange={(e) => setDay(e.target.value)} />
        </label>
        {interviews.length === 0 && (
          <p>No interviews on this date among the applications on this page.</p>
        )}
        {interviews.map((t) => (
          <div key={t.id + t.roundNumber}>
            {new Date(t.scheduledAt).toLocaleTimeString()} &middot; {t.name} / {t.roundType} /{' '}
            {t.status}
          </div>
        ))}
        {candidate && (
          <form
            id="schedule-round"
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              const fields = Object.fromEntries(new FormData(e.currentTarget));
              change(() =>
                api.post(root + '/' + candidate.id + '/interview-rounds', {
                  ...fields,
                  scheduledAt: new Date(day + 'T' + fields.time).toISOString(),
                  durationMinutes: 30,
                  time: undefined,
                }),
              );
            }}
          >
            <h3>Schedule {candidate.studentName}</h3>
            <label>
              Round
              <input required name="roundType" />
            </label>
            <label>
              Time (local)
              <input name="time" type="time" required />
            </label>
            <label>
              Venue
              <input required name="venue" />
            </label>
            <button disabled={busy || !day} className="primary">
              Schedule 30 minutes
            </button>
            <button type="button" className="secondary" onClick={() => schedule(null)}>
              Cancel
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
