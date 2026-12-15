import { NavLink } from 'react-router-dom';
import Logo from '../Logo';
import {
  IconDashboard,
  IconStudents,
  IconTrainer,
  IconDepartment,
  IconBatch,
  IconCourse,
  IconPlacement,
  IconNotification,
  IconReports,
  IconAudit,
  IconRubric,
  IconProfile,
  IconSettings,
  IconChevronLeft,
} from './icons';

// Every entry here maps to a real ADMIN-authorized backend module found in
// the API inspection (UserController, BatchController, CourseController,
// DepartmentController, AuditLogController, NotificationController,
// ReportController, AdminPlacementAnalyticsController,
// AdminEvaluationRubricController, ProfileController). Companies,
// Placement Drives, Assignments, Attendance, Coding Assessments and Mock
// Interviews are intentionally absent — those live under /api/hr/** and
// /api/trainer/**, which Admin's JWT role can't call.
const NAV_SECTIONS = [
  {
    label: null,
    items: [{ to: '/admin/dashboard', label: 'Dashboard', icon: IconDashboard }],
  },
  {
    label: 'People',
    items: [
      { to: '/admin/students', label: 'Students', icon: IconStudents },
      { to: '/admin/trainers', label: 'Trainers', icon: IconTrainer },
      { to: '/admin/hr-users', label: 'HR Users', icon: IconTrainer },
      { to: '/admin/departments', label: 'Departments', icon: IconDepartment },
    ],
  },
  {
    label: 'Academics',
    items: [
      { to: '/admin/batches', label: 'Batches', icon: IconBatch },
      { to: '/admin/courses', label: 'Courses', icon: IconCourse },
      { to: '/admin/evaluation-rubrics', label: 'Evaluation Rubrics', icon: IconRubric },
    ],
  },
  {
    label: 'Placements',
    items: [{ to: '/admin/placement-analytics', label: 'Placement Analytics', icon: IconPlacement }],
  },
  {
    label: 'Communication',
    items: [{ to: '/admin/notifications', label: 'Notifications', icon: IconNotification }],
  },
  {
    label: 'Insights',
    items: [
      { to: '/admin/reports', label: 'Reports', icon: IconReports },
      { to: '/admin/audit-logs', label: 'Audit Logs', icon: IconAudit },
    ],
  },
  {
    label: 'Account',
    items: [
      { to: '/admin/profile', label: 'Profile', icon: IconProfile },
      { to: '/admin/settings', label: 'Settings', icon: IconSettings },
    ],
  },
];

export default function AdminSidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile }) {
  return (
    <>
      {mobileOpen && <div className="admin-sidebar-overlay" onClick={onCloseMobile} />}
      <aside className={`admin-sidebar${mobileOpen ? ' is-open' : ''}`}>
        <div className="admin-sidebar-head">
          <Logo size="sm" />
          <button
            className="admin-sidebar-collapse-btn"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <IconChevronLeft width={14} height={14} style={{ transform: collapsed ? 'rotate(180deg)' : 'none' }} />
          </button>
        </div>

        <nav className="admin-sidebar-nav">
          {NAV_SECTIONS.map((section, i) => (
            <div key={i}>
              {section.label && <div className="admin-nav-section-label">{section.label}</div>}
              {section.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={onCloseMobile}
                  className={({ isActive }) => `admin-nav-item${isActive ? ' is-active' : ''}`}
                >
                  <item.icon />
                  <span className="admin-nav-label">{item.label}</span>
                  {collapsed && <span className="admin-nav-tooltip">{item.label}</span>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
