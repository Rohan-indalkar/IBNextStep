import api from '../api/axiosInstance';
import '../styles/learning.css';
import '../styles/register.css';
import InstallApp from '../components/InstallApp';
import { MobileActions, Dock, NavIcon } from '../components/WorkspaceTools';
import MentorLauncher from '../components/mentor/MentorLauncher';
import { Suspense, useState, useEffect, useRef } from 'react';
import { Loading } from '../components/Loading';
import { NavLink, Link, Outlet, useLocation, Navigate } from 'react-router-dom';
import { useAuth } from '../context/session';
import { useAppearance } from '../hooks/useAppearance';
import ThemeButton from '../components/ThemeButton';
import { getMyProfile } from '../api/profileApi';
import { initials } from '../utils/format';
import Logo from '../components/Logo';
import * as icons from '../components/admin/icons';

import { title } from '../utils/title';
const menus = {
  ADMIN:
    'students trainers hr-users departments batches courses evaluation-rubrics placement-analytics notifications reports audit-logs work/readiness work/users',
  TRAINER:
    'work/batches work/courses work/attendance work/assignments work/study-materials work/quizzes work/assessments work/mock-interviews work/student-evaluations work/resumes work/readiness',
  STUDENT:
    'work/resume work/placements work/assignments work/attendance work/quizzes work/assessments work/results work/evaluations work/study-materials work/readiness',
  HR: 'work/companies work/placements work/applications work/readiness',
};
const labels = {
  'hr-users': 'HR users',
  users: 'Account tools',
  notifications: 'Inbox',
  'student-evaluations': 'Evaluations',
};
export default function DashboardShell() {
  const { role, email, logout, mustChangePassword } = useAuth(),
    base = '/' + role.toLowerCase(),
    { pathname } = useLocation();
  const [{ collapsed }, setPrefs] = useAppearance();
  const [online, setOnline] = useState(navigator.onLine);
  const [unread, setUnread] = useState(false);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  useEffect(() => {
    if (!online || mustChangePassword || !email) return;
    let live = true,
      client;
    const server = new URL(
      import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080',
      location.origin,
    );
    if (location.protocol === 'https:' && server.protocol !== 'https:') return;
    import('@stomp/stompjs')
      .then(({ Client }) => {
        if (!live) return;
        client = new Client({
          brokerURL: (server.protocol === 'https:' ? 'wss://' : 'ws://') + server.host + '/ws/live',
          reconnectDelay: 15000,
          connectionTimeout: 12000,
          beforeConnect: async () => {
            client.connectHeaders = {
              Authorization: 'Bearer ' + localStorage.getItem('ibns_token'),
            };
          },
          onConnect: () =>
            client.subscribe('/user/queue/notifications', () => {
              if (!live) return;
              setUnread(true);
              window.dispatchEvent(new Event('inbox-updated'));
              window.dispatchEvent(
                new CustomEvent('app-toast', {
                  detail: { type: 'success', message: 'New notification in your inbox' },
                }),
              );
            }),
        });
        client.activate();
      })
      .catch(() => {
        /* Inbox remains available over HTTP. */
      });
    return () => {
      live = false;
      client?.deactivate();
    };
  }, [email, online, mustChangePassword]);
  const inbox = pathname.endsWith('/notifications');
  useEffect(() => {
    if (mustChangePassword || !online || inbox) return;
    const controller = new AbortController();
    api
      .get('/notifications/me?size=20', { signal: controller.signal })
      .then(({ data }) => setUnread(data.data?.content?.some((n) => n.read === false) || false))
      .catch(() => {});
    return () => controller.abort();
  }, [mustChangePassword, online, inbox, email]);
  const [profile, setProfile] = useState(null);
  useEffect(() => {
    let live = true,
      changed = false;
    const onUpdate = (e) => {
      changed = true;
      setProfile(e.detail);
    };
    window.addEventListener('profile-updated', onUpdate);
    if (!mustChangePassword)
      getMyProfile()
        .then((r) => {
          if (live && !changed) setProfile(r.data.data);
        })
        .catch(() => {});
    return () => {
      live = false;
      window.removeEventListener('profile-updated', onUpdate);
    };
  }, [email, mustChangePassword]);
  const [open, toggle] = useState(false),
    menu = useRef(null),
    trigger = useRef(null);
  useEffect(() => {
    toggle(false);
    menu.current.open = false;
    window.scrollTo(0, 0);
  }, [pathname]);
  useEffect(() => {
    function close(e) {
      if (e.key === 'Escape') {
        toggle(false);
        menu.current.open = false;
        trigger.current.focus();
      } else if (e.type === 'click' && !menu.current.contains(e.target)) menu.current.open = false;
    }
    document.addEventListener('keydown', close);
    document.addEventListener('click', close);
    return () => {
      document.removeEventListener('keydown', close);
      document.removeEventListener('click', close);
    };
  }, []);
  if (mustChangePassword && pathname !== base + '/settings')
    return <Navigate to={base + '/settings'} replace />;
  const current = pathname.split('/').at(-1);
  const entries = ('dashboard ' + menus[role] + ' profile settings work/notifications')
    .split(' ')
    .map((item) => {
      const key = item.split('/').at(-1);
      return {
        key,
        path: base + '/' + item,
        label: item === 'notifications' ? 'Announcements' : labels[key] || title(key),
      };
    });
  const page = entries.find((e) => pathname === e.path || pathname.startsWith(e.path + '/'));
  const swipe = {
    onTouchStart: (e) => {
      e.currentTarget.dataset.touch = e.touches[0].clientX;
    },
    onTouchEnd: (e) => {
      if (Number(e.currentTarget.dataset.touch) - e.changedTouches[0].clientX > 80) toggle(false);
    },
  };
  return (
    <div className={'workspace ' + (open ? 'expanded ' : '') + (collapsed ? 'collapsed' : '')}>
      {open && (
        <button className="backdrop" aria-label="Close navigation" onClick={() => toggle(false)} />
      )}
      <aside id="navigation" {...swipe}>
        <button
          className="railArrow"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          onClick={() => setPrefs({ collapsed: !collapsed })}
        >
          <icons.IconChevronLeft width="18" />
        </button>
        <button className="icon drawerClose" aria-label="Close menu" onClick={() => toggle(false)}>
          <icons.IconChevronLeft width="20" />
        </button>
        <Link to={base + '/dashboard'} aria-label="IBNextStep">
          <Logo />
        </Link>
        <small>{role}</small>
        <nav>
          {('dashboard ' + menus[role]).split(' ').map((item) => {
            const key = item.split('/').at(-1),
              name = item === 'notifications' ? 'Announcements' : labels[key] || title(key);
            return (
              <NavLink
                key={item}
                to={base + '/' + item}
                title={name}
                aria-label={name}
                onClick={() => toggle(false)}
              >
                <NavIcon name={key} />
                <span>{name}</span>
              </NavLink>
            );
          })}
        </nav>
        <InstallApp place="side" />
        <NavLink to={base + '/settings'} title="Settings" aria-label="Settings">
          <icons.IconSettings width="21" />
          <span>Settings</span>
        </NavLink>
      </aside>
      <div className="stage">
        <header>
          <button
            ref={trigger}
            aria-controls="navigation"
            aria-expanded={open}
            className="icon toggle"
            aria-label="Toggle navigation"
            onClick={() => toggle(!open)}
          >
            <icons.IconMenu width="24" />
          </button>
          <strong className="trailLabel">
            <Link to={base + '/dashboard'}>{role === 'HR' ? 'HR' : title(role.toLowerCase())}</Link>
            <span> / </span>
            {page?.label || 'Workspace'}
          </strong>
          <ThemeButton />
          <Link className="icon" aria-label="Inbox" to={base + '/work/notifications'}>
            <icons.IconNotification width="22" />
            {unread && !inbox && (
              <span className="inboxDot" role="img" aria-label="Unread notifications" />
            )}
          </Link>
          <details ref={menu}>
            <summary aria-label="Account menu">
              {profile?.firstName
                ? initials(profile.firstName, profile.lastName)
                : email?.slice(0, 2).toUpperCase()}
            </summary>
            <div className="popover">
              <strong>{email}</strong>
              <Link to={base + '/profile'}>My profile</Link>
              <Link to={base + '/settings'}>Settings & appearance</Link>
              <button onClick={logout}>Sign out</button>
            </div>
          </details>
        </header>
        <main>
          {!online && (
            <p role="status" className="notice">
              Offline. Reconnect before saving your work.
            </p>
          )}
          {current === 'dashboard' && (
            <>
              <div className="dayLine">
                <span className="dayDot" />
                {profile?.firstName ? 'Welcome, ' + profile.firstName : 'Your workspace'}
                <span>
                  {new Intl.DateTimeFormat('en', {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                  }).format(new Date())}
                </span>
              </div>
              <MobileActions role={role} entries={entries} />
            </>
          )}
          {mustChangePassword && <p className="notice">Choose a new password before continuing.</p>}
          {role === 'ADMIN' &&
            !pathname.includes('/work/') &&
            [
              'departments',
              'batches',
              'courses',
              'evaluation-rubrics',
              'placement-analytics',
              'notifications',
              'reports',
              'audit-logs',
            ].includes(current) && (
              <Link
                className="more"
                to={base + '/work/' + (current === 'notifications' ? 'announcements' : current)}
              >
                All actions →
              </Link>
            )}
          <Suspense fallback={<Loading />}>
            <Outlet />
          </Suspense>
        </main>
        {!mustChangePassword && !open && <Dock entries={entries} role={role} />}
        {role === 'STUDENT' && !mustChangePassword && <MentorLauncher key={email} />}
      </div>
    </div>
  );
}
