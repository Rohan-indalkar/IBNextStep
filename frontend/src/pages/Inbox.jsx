import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Badge, DataState, Pager } from '../components/Flow';
import { list, useAction, useData, when } from '../utils/workflow';
import api from '../api/axiosInstance';
import { navigation } from '../components/navigation';

function target(n, role) {
  let dest = n.destination;
  if (!dest) {
    if (/resume/i.test(n.title)) dest = role === 'STUDENT' ? 'resume' : 'resumes';
    else if (/attendance/i.test(n.title)) dest = 'attendance';
  }
  if (!dest || !/^[a-z-]+(\?item=[a-zA-Z0-9_-]+)?$/.test(dest)) return null;
  const path = '/' + role.toLowerCase() + '/work/' + dest;
  return navigation(role).some((e) => e.path === path.split('?')[0]) ? path : null;
}

export default function Inbox({ role, preview = false }) {
  const [page, go] = useState(0);
  const [version, sync] = useState(0);
  const query = useData('/notifications/me?page=' + page + '&size=' + (preview ? 4 : 20), version);
  const action = useAction();
  useEffect(() => {
    let timer;
    const update = () => {
      clearTimeout(timer);
      timer = setTimeout(() => sync((v) => v + 1), 600);
    };
    window.addEventListener('inbox-updated', update);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('inbox-updated', update);
    };
  }, []);
  const rows = list(query.data);
  function read(n) {
    if (n.read) return;
    action.run(
      () => api.patch('/notifications/' + encodeURIComponent(n.id) + '/read'),
      '',
      query.refresh,
    );
  }
  return (
    <section className="panel stack">
      <div className="flowLine">
        {preview ? (
          <>
            <h2>Recent notifications</h2>
            <Link className="flowLink" to={'/' + role.toLowerCase() + '/work/notifications'}>
              Open inbox →
            </Link>
          </>
        ) : (
          <>
            <h1>Inbox</h1>
            <button className="secondary" onClick={query.refresh}>
              Refresh
            </button>
          </>
        )}
      </div>
      {action.message}
      <DataState query={query}>
        {!rows.length && <p>Your inbox is empty.</p>}
        <ul className="flowList">
          {rows.map((n) => {
            const path = target(n, role);
            return (
              <li key={n.id} className="stack">
                <div className="flowLine">
                  <strong>{n.title}</strong>
                  {!n.read && <Badge>New</Badge>}
                </div>
                <p>{n.message}</p>
                <div className="flowLine">
                  <small>{when(n.createdAt)}</small>
                  <div className="flowActions">
                    {path && (
                      <Link className="flowLink" onClick={() => read(n)} to={path}>
                        Open →
                      </Link>
                    )}
                    {!n.read && (
                      <button className="secondary" disabled={action.busy} onClick={() => read(n)}>
                        Mark as read
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        {!preview && <Pager page={page} go={go} data={query.data} />}
      </DataState>
    </section>
  );
}
