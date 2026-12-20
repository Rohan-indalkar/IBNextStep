import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/session';
import Highlights, { Count, MentorTip } from '../components/Highlights';
import api from '../api/axiosInstance';
import { title } from '../utils/title';
import { Loading } from '../components/Loading';
import { StudentDesk } from '../components/ProgressDesk';
import MetricGraphs from '../components/MetricGraphs';
import Inbox from './Inbox';
import { list, when, words, idFor } from '../utils/workflow';
import { External } from '../components/Flow';
import * as icons from '../components/admin/icons';
const config = {
  STUDENT: [
    '/student/dashboard/placements',
    ['appliedCount', 'selectedCount', 'campusOpenCount', 'offCampusOpenCount'],
    ['resume', 'placements', 'results', 'assessments'],
    'upcomingInterviews',
  ],
  HR: [
    '/hr/dashboard/placements',
    ['activeCompanies', 'activePlacementDrives', 'applicationsReceived', 'selected'],
    ['applications', 'companies', 'placements', 'readiness'],
    'nextUpcomingInterviews',
  ],
  TRAINER: [
    '/trainer/batches/stats',
    ['myBatches', 'activeBatches', 'totalStudents'],
    ['attendance', 'student-evaluations', 'assignments', 'resumes'],
    'batches',
  ],
};
export default function Overview() {
  const { role } = useAuth(),
    [url, keys, links, feed] = config[role],
    base = '/' + role.toLowerCase() + '/work/';
  const [state, set] = useState(null),
    [retry, refresh] = useState(0);
  useEffect(() => {
    let live = true;
    const paths = [url, ...(role === 'TRAINER' ? ['/trainer/batches/mine'] : [])];
    set((previous) => previous || []);
    const controller = new AbortController();
    paths.forEach(async (path, index) => {
      let data = null;
      try {
        data = (await api.get(path, { signal: controller.signal, timeout: 20000 })).data.data;
      } catch {
        if (!live) return;
      }
      if (live)
        set((previous) => {
          const next = [...previous];
          next[index] = data;
          return next;
        });
    });
    return () => {
      live = false;
      controller.abort();
    };
  }, [url, retry, role]);
  useEffect(() => {
    let timer;
    function sync() {
      clearTimeout(timer);
      timer = setTimeout(() => refresh((v) => v + 1), 750);
    }
    let lastVisible = Date.now();
    const onVisibility = () => {
      if (document.hidden) lastVisible = Date.now();
      else if (Date.now() - lastVisible > 10000) sync();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('inbox-updated', sync);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('inbox-updated', sync);
    };
  }, []);
  if (state?.[0] === undefined) return <Loading />;
  const [stats, batches] = state;
  if (!stats)
    return (
      <button className="secondary" onClick={() => refresh(retry + 1)}>
        Reload dashboard
      </button>
    );
  const items = role === 'TRAINER' ? batches : stats[feed],
    symbols = [icons.IconPlacement, icons.IconBatch, icons.IconStudents, icons.IconCheck];
  return (
    <div className="stack">
      <Highlights role={role} stats={stats} />
      {role === 'STUDENT' && <StudentDesk />}
      <div className="admin-kpi-grid">
        {keys.map((k, i) => {
          const Icon = symbols[i];
          return (
            <article key={k} className="panel kpi">
              <Icon width="22" />
              <p>{title(k.replace('Count', ''))}</p>
              <strong>
                <Count value={stats[k] ?? '\u2014'} />
              </strong>
            </article>
          );
        })}
      </div>
      {role === 'HR' && (
        <Link className="secondary" to="/hr/work/applications">
          Open recruitment pipeline
        </Link>
      )}
      <MetricGraphs role={role} stats={stats} batches={batches} />
      <div className="split">
        <section className="panel stack">
          <h2>{title(feed)}</h2>
          {items === undefined && role === 'TRAINER' ? (
            <Loading />
          ) : items ? (
            <div className="workflow stack">
              {list(items).map((row, index) =>
                role === 'TRAINER' ? (
                  <Link
                    className="shortcut"
                    key={row.id || index}
                    to={base + 'attendance?batch=' + idFor(row.id)}
                  >
                    {row.name || row.batchName || 'Batch'} · Mark attendance →
                  </Link>
                ) : (
                  <article className="flowCard" key={index}>
                    <strong>
                      {row.companyName} · {row.placementTitle}
                    </strong>
                    <span>
                      {[row.studentName, words(row.roundType), when(row.scheduledAt), row.venue]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                    <div className="flowActions">
                      <Link
                        className="flowLink"
                        to={
                          base +
                          (role === 'HR' && row.applicationId
                            ? 'applications?item=' + idFor(row.applicationId)
                            : 'interviews')
                        }
                      >
                        View interview →
                      </Link>
                      {row.meetingLink && <External url={row.meetingLink}>Join meeting</External>}
                    </div>
                  </article>
                ),
              )}
              {!list(items).length && (
                <p>{role === 'TRAINER' ? 'No batches assigned yet.' : 'No interviews scheduled yet.'}</p>
              )}
            </div>
          ) : (
            <p>Schedule unavailable</p>
          )}
        </section>
        <section className="panel stack">
          <h2>Quick actions</h2>
          {role === 'STUDENT' && <MentorTip />}
          {links.map((l) => (
            <Link key={l} className="shortcut" to={base + l}>
              {title(l)} <span>→</span>
            </Link>
          ))}
        </section>
      </div>
      <Inbox role={role} preview />
    </div>
  );
}
