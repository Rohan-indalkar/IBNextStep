import { Link } from 'react-router-dom';
import { useState } from 'react';
import { Compass, X } from 'lucide-react';

const steps = {
  ADMIN: [
    ['departments', 'Departments'],
    ['courses', 'Courses'],
    ['trainers', 'Add trainers'],
    ['batches', 'Assign trainers to batches'],
    ['students', 'Enroll students'],
    ['hr-users', 'Invite HR'],
  ],
  TRAINER: [
    ['work/batches', 'Check my batches'],
    ['work/attendance', 'Mark attendance'],
    ['work/study-materials', 'Share resources'],
    ['work/assignments', 'Assign work'],
    ['work/student-evaluations', 'Give feedback'],
  ],
  STUDENT: [
    ['work/courses', 'My courses'],
    ['work/study-materials', 'Open materials'],
    ['work/assignments', 'Practice'],
    ['work/results', 'Check progress'],
    ['work/resume', 'Prepare resume'],
    ['work/readiness', 'Check eligibility'],
  ],
  HR: [
    ['work/companies', 'Add company'],
    ['work/placements', 'Publish a drive'],
    ['work/applications', 'Review candidates'],
    ['work/interviews', 'Check schedule'],
    ['work/offers', 'Record offers'],
    ['work/joining', 'Confirm joining'],
  ],
};
export default function GettingStarted({ role, email }) {
  const key = 'guide:' + role + ':' + email;
  const [hidden, hide] = useState(() => localStorage.getItem(key) === 'done');
  function toggle(value) {
    hide(value);
    localStorage.setItem(key, value ? 'done' : 'open');
  }
  if (hidden)
    return (
      <button className="guideToggle" onClick={() => toggle(false)}>
        Show quick guide
      </button>
    );
  return (
    <section className="guideCard" aria-label="Quick guide">
      <div className="flowLine">
        <strong>
          <Compass size={17} /> {role === 'ADMIN' ? 'Set up your institute' : 'Getting started'}
        </strong>
        <button className="icon" aria-label="Dismiss quick guide" onClick={() => toggle(true)}>
          <X size={18} />
        </button>
      </div>
      <ol>
        {steps[role].map(([url, label], i) => (
          <li key={url}>
            <Link to={'/' + role.toLowerCase() + '/' + url}>
              <b>{i + 1}</b>
              {label}
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
