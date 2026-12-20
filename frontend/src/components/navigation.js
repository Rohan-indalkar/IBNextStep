// A single route catalogue keeps the drawer, breadcrumb, dock and shortcuts in sync.
const sections = {
  STUDENT: {
    Learning: 'courses study-materials',
    Practice: 'assignments quizzes assessments',
    'My progress': 'attendance results evaluations',
    Career: 'resume mock-interviews readiness',
    Placements: 'placements applications interviews',
    Achievements: 'achievements certificates',
  },
  TRAINER: {
    Classroom: 'batches students courses',
    Attendance: 'attendance attendance-history',
    Resources: 'study-materials',
    Assessments: 'assignments quizzes assessments',
    Interviews: 'mock-interviews',
    Performance: 'student-evaluations progress',
    'Career support': 'resumes readiness',
  },
  HR: {
    Recruitment: 'companies placements applications interviews',
    Outcomes: 'selected offers joining',
    Analytics: 'readiness',
  },
  ADMIN: {
    'User management': '/students /trainers /hr-users',
    Academics: '/departments /courses /batches',
    Evaluation: '/evaluation-rubrics readiness',
    Placements: '/placement-analytics outcomes',
    Communication: '/notifications',
    Certification: 'certificates',
    Reports: '/reports comparison',
    System: '/audit-logs system',
  },
};
const labels = {
  'hr-users': 'HR users',
  'student-evaluations': 'Evaluations',
  assessments: 'Coding assessments',
  readiness: 'Placement readiness',
  'attendance-history': 'History & reports',
  interviews: 'Interview calendar',
  progress: 'Student progress',
  applications: 'Applications',
  selected: 'Selected students',
  offers: 'Offer letters',
  joining: 'Joining status',
  outcomes: 'Hiring outcomes',
  comparison: 'Batch comparison',
  system: 'System health',
  notifications: 'Inbox',
  users: 'Account tools',
  achievements: 'My achievements',
};
const perRole = {
  ADMIN: { readiness: 'Eligibility rules' },
  HR: { placements: 'Placement drives', readiness: 'Recruitment reports' },
  STUDENT: {
    applications: 'My applications',
    placements: 'Available jobs',
    interviews: 'My interviews',
    courses: 'My courses',
  },
  TRAINER: { batches: 'My batches', attendance: 'Mark attendance', resumes: 'Resume reviews' },
};
export function navigation(role) {
  const groups = { '': 'dashboard', ...sections[role], Account: '/profile /settings notifications' };
  return Object.entries(groups).flatMap(([section, list]) =>
    list.split(' ').map((item, index) => {
      const key = item.replace(/^\//, '');
      const path =
        '/' + role.toLowerCase() + (item.startsWith('/') || key === 'dashboard' ? '/' : '/work/') + key;
      const label =
        item === '/notifications'
          ? 'Announcements'
          : perRole[role]?.[key] ||
            labels[key] ||
            (key[0].toUpperCase() + key.slice(1)).replaceAll('-', ' ');
      return { key, label, path, section, heading: index === 0 && section };
    }),
  );
}
