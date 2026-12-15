import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/session';
import * as notificationApi from '../../api/notificationApi';
import { formatDateTime, initials } from '../../utils/format';
import { IconMenu, IconNotification, IconLogout, IconProfile, IconSettings } from './icons';

const BREADCRUMB_MAP = {
  dashboard: 'Dashboard',
  students: 'Students',
  trainers: 'Trainers',
  'hr-users': 'HR Users',
  departments: 'Departments',
  batches: 'Batches',
  courses: 'Courses',
  'evaluation-rubrics': 'Evaluation Rubrics',
  'placement-analytics': 'Placement Analytics',
  notifications: 'Notifications',
  reports: 'Reports',
  'audit-logs': 'Audit Logs',
  profile: 'Profile',
  settings: 'Settings',
};

function useBreadcrumb() {
  const location = useLocation();
  const segments = location.pathname.split('/').filter(Boolean); // ['admin', 'students', ':id']
  const key = segments[1];
  const label = BREADCRUMB_MAP[key] || 'Dashboard';
  if (segments.length > 2) return `${label} / Details`;
  return label;
}

export default function AdminTopbar({ onOpenMobileMenu }) {
  const { email, role, logout } = useAuth();
  const navigate = useNavigate();
  const breadcrumb = useBreadcrumb();

  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const profileRef = useRef(null);
  const notifRef = useRef(null);

  useEffect(() => {
    function onDocClick(e) {
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  async function loadNotifications() {
    setNotifLoading(true);
    try {
      const res = await notificationApi.getMyNotifications({ page: 0, size: 20 });
      setNotifications(res.data.data.content || []);
    } catch {
      // Silently ignore — the bell just shows nothing rather than an error banner.
    } finally {
      setNotifLoading(false);
    }
  }

  useEffect(() => {
    loadNotifications();
    // Refresh unread count periodically so the badge stays roughly current.
    const interval = setInterval(loadNotifications, 60000);
    return () => clearInterval(interval);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  async function handleMarkRead(id) {
    try {
      await notificationApi.markNotificationRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    } catch {
      // best-effort
    }
  }

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <header className="admin-topbar">
      <div className="admin-topbar-left">
        <button className="admin-menu-btn" onClick={onOpenMobileMenu} aria-label="Open menu">
          <IconMenu width={18} height={18} />
        </button>
        <span className="admin-breadcrumb">{breadcrumb}</span>
      </div>

      <div className="admin-topbar-right">
        <div style={{ position: 'relative' }} ref={notifRef}>
          <button
            className="admin-icon-btn"
            aria-label="Notifications"
            onClick={() => {
              setNotifOpen((o) => !o);
              setProfileOpen(false);
            }}
          >
            <IconNotification width={19} height={19} />
            {unreadCount > 0 && (
              <span className="admin-badge-dot">{unreadCount > 9 ? '9+' : unreadCount}</span>
            )}
          </button>
          {notifOpen && (
            <div className="admin-notif-panel">
              {notifLoading && notifications.length === 0 ? (
                <div style={{ padding: 18, fontSize: 13, color: 'var(--color-text-muted)' }}>
                  Loading…
                </div>
              ) : notifications.length === 0 ? (
                <div style={{ padding: 18, fontSize: 13, color: 'var(--color-text-muted)' }}>
                  No notifications yet.
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className="admin-notif-item"
                    style={{ cursor: n.read ? 'default' : 'pointer' }}
                    onClick={() => !n.read && handleMarkRead(n.id)}
                  >
                    <span className={`admin-notif-dot${n.read ? ' is-read' : ''}`} />
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 700 }}>{n.title}</div>
                      <div
                        style={{ fontSize: 12.5, color: 'var(--color-text-muted)', margin: '2px 0 4px' }}
                      >
                        {n.message}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>
                        {formatDateTime(n.createdAt)}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        <div style={{ position: 'relative' }} ref={profileRef}>
          <button
            className="admin-profile-btn"
            onClick={() => {
              setProfileOpen((o) => !o);
              setNotifOpen(false);
            }}
          >
            <span className="admin-avatar">{initials(email, '')}</span>
            <span className="admin-profile-btn-text">
              <span className="admin-profile-name">{email}</span>
              <span className="admin-profile-role">{role}</span>
            </span>
          </button>
          {profileOpen && (
            <div className="admin-dropdown">
              <div className="admin-dropdown-header">
                <div style={{ fontSize: 13.5, fontWeight: 700 }}>{email}</div>
                <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>{role}</div>
              </div>
              <button
                className="admin-dropdown-item"
                onClick={() => {
                  setProfileOpen(false);
                  navigate('/admin/profile');
                }}
              >
                <IconProfile width={15} height={15} /> Profile
              </button>
              <button
                className="admin-dropdown-item"
                onClick={() => {
                  setProfileOpen(false);
                  navigate('/admin/settings');
                }}
              >
                <IconSettings width={15} height={15} /> Settings
              </button>
              <button className="admin-dropdown-item is-danger" onClick={handleLogout}>
                <IconLogout width={15} height={15} /> Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
