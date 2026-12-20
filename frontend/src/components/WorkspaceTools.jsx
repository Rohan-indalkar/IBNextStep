import { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  GraduationCap,
  CalendarDays,
  Users,
  BookOpen,
  ClipboardCheck,
  MessageSquare,
  UserRound,
  Compass,
  Search,
  X,
  ArrowUpRight,
  BriefcaseBusiness,
  FileText,
  Building2,
  Award,
  BarChart3,
  NotebookPen,
  Code2,
  FolderOpen,
  Bell,
  Settings,
  ChartNoAxesCombined,
} from 'lucide-react';

const icons = {
  interviews: CalendarDays,
  certificates: Award,
  achievements: Award,
  offers: FileText,
  selected: Users,
  joining: ClipboardCheck,
  progress: BarChart3,
  comparison: BarChart3,
  'attendance-history': CalendarDays,
  evaluations: ChartNoAxesCombined,
  'student-evaluations': ChartNoAxesCombined,
  dashboard: LayoutDashboard,
  students: GraduationCap,
  trainers: Users,
  batches: CalendarDays,
  courses: BookOpen,
  assignments: NotebookPen,
  attendance: ClipboardCheck,
  quizzes: ClipboardCheck,
  assessments: Code2,
  results: Award,
  'study-materials': FolderOpen,
  placements: BriefcaseBusiness,
  applications: FileText,
  companies: Building2,
  departments: Building2,
  resume: FileText,
  resumes: FileText,
  'mock-interviews': MessageSquare,
  readiness: ChartNoAxesCombined,
  profile: UserRound,
  settings: Settings,
  notifications: Bell,
  'hr-users': Users,
  reports: BarChart3,
  'placement-analytics': BarChart3,
};
export function NavIcon({ name }) {
  const Icon = icons[name] || Compass;
  return <Icon size={20} strokeWidth={1.8} aria-hidden="true" />;
}

export function WorkspaceSearch({ entries }) {
  const modal = useRef(null),
    navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [active, select] = useState(0);
  const matches = entries.filter((e) => e.label.toLowerCase().includes(query.trim().toLowerCase()));
  function open() {
    if (document.querySelector('dialog[open],.admin-modal,.quizQuestion,.codeLab')) return;
    select(0);
    setQuery('');
    modal.current.showModal();
  }
  useEffect(() => {
    const keys = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        open();
      }
    };
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  }, []);
  useEffect(() => {
    modal.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' });
  }, [active, query]);
  function go(item) {
    if (item) {
      modal.current.close();
      navigate(item.path);
    }
  }
  return (
    <>
      <button type="button" className="jumpKey" onClick={open} aria-label="Search workspace">
        <Search size={18} />
        <span>Find a page</span>
        <kbd>Ctrl K</kbd>
      </button>
      <dialog
        className="jumpDialog"
        ref={modal}
        aria-label="Search pages"
        onClick={(e) => {
          if (e.target === modal.current) modal.current.close();
        }}
      >
        <div>
          <div className="jumpInput">
            <Search size={20} />
            <input
              autoFocus
              placeholder="Search your workspace"
              aria-label="Search pages"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                select(0);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') go(matches[active]);
                if (matches.length && ['ArrowUp', 'ArrowDown'].includes(e.key)) {
                  e.preventDefault();
                  select((active + (e.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length);
                }
              }}
            />
            <button className="icon" aria-label="Close search" onClick={() => modal.current.close()}>
              <X size={19} />
            </button>
          </div>
          <div role="listbox" aria-label="Pages">
            {!matches.length && <p>No matching pages. Try a shorter name.</p>}
            {matches.map((e, i) => (
              <button role="option" aria-selected={i === active} key={e.path} onClick={() => go(e)}>
                <NavIcon name={e.key} />
                {e.label}
                <ArrowUpRight size={16} />
              </button>
            ))}
          </div>
        </div>
      </dialog>
    </>
  );
}

export function MobileActions({ role, entries }) {
  const actions = {
    ADMIN: ['students', 'trainers', 'courses', 'reports'],
    TRAINER: ['attendance', 'quizzes', 'assessments', 'student-evaluations'],
    STUDENT: ['quizzes', 'study-materials', 'results', 'readiness'],
    HR: ['applications', 'companies', 'placements', 'readiness'],
  };
  return (
    <nav className="phoneActions" aria-label="Dashboard shortcuts">
      {actions[role].map((key) => {
        const item = entries.find((entry) => entry.key === key);
        return (
          <NavLink key={key} to={item.path}>
            <NavIcon name={key} />
            {{
              'study-materials': 'Learn',
              'student-evaluations': 'Review',
              assessments: 'Coding',
              readiness: role === 'HR' ? 'Reports' : 'Progress',
              applications: 'Applicants',
              attendance: 'Roll call',
              placements: 'Drives',
            }[key] || item.label}
          </NavLink>
        );
      })}
    </nav>
  );
}

export function Dock({ entries, role }) {
  const links = {
    ADMIN: ['students', 'batches', 'placement-analytics'],
    STUDENT: ['assignments', 'results', 'placements'],
    TRAINER: ['batches', 'attendance', 'assignments'],
    HR: ['applications', 'companies', 'placements'],
  };
  return (
    <nav className="bottomDock" aria-label="Quick navigation">
      {['dashboard', ...links[role], 'profile'].map((key) => {
        const item = entries.find((e) => e.key === key);
        return (
          item && (
            <NavLink key={key} to={item.path}>
              <NavIcon name={key} />
              <span>
                {{
                  dashboard: 'Home',
                  assignments: 'Tasks',
                  assessments: 'Tests',
                  placements: 'Jobs',
                  'placement-analytics': 'Trends',
                  applications: 'Applicants',
                  companies: 'Firms',
                  attendance: 'Roll call',
                }[key] || item.label}
              </span>
            </NavLink>
          )
        );
      })}
    </nav>
  );
}
