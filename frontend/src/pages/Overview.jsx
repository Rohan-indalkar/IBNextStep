import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/session';
import Highlights, { Count, MentorTip } from '../components/Highlights';
import api from '../api/axiosInstance';
import { title } from '../utils/title';
import { Loading } from '../components/Loading';
import { StudentDesk } from '../components/ProgressDesk';
import MetricGraphs from '../components/MetricGraphs';
import Records from '../components/Records';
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
    const paths = [
      url,
      '/notifications/me?size=4',
      ...(role === 'TRAINER' ? ['/trainer/batches/mine'] : []),
    ];
    set([]);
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
  if (state?.[0] === undefined) return <Loading />;
  const [stats, notes, batches] = state;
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
      {role === 'STUDENT' && <StudentDesk />}
      {role === 'HR' && (
        <Link className="secondary" to="/hr/work/applications">
          Open recruitment pipeline and interview calendar
        </Link>
      )}
      <MetricGraphs role={role} stats={stats} batches={batches} />
      <div className="split">
        <section className="panel stack">
          <h2>{title(feed)}</h2>
          {items === undefined && role === 'TRAINER' ? (
            <Loading />
          ) : items ? (
            <Records data={items} />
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
      <section className="panel stack">
        <div className="row">
          <h2>Recent notifications</h2>
          <Link className="moreLink" to={base + 'notifications'}>
            Open inbox →
          </Link>
        </div>
        {notes === undefined ? (
          <Loading />
        ) : notes ? (
          <Records data={notes} />
        ) : (
          <p>Inbox unavailable</p>
        )}
      </section>
      {role !== 'TRAINER' && (
        <details className="panel">
          <summary>All dashboard metrics</summary>
          <Records data={stats} />
        </details>
      )}
    </div>
  );
}
