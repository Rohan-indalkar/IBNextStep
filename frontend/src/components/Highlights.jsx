import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Sparkles,
  CalendarCheck,
  Briefcase,
  ChartNoAxesCombined,
} from 'lucide-react';

export function Count({ value }) {
  const [number, set] = useState(value);
  useEffect(() => {
    if (
      !Number.isInteger(value) ||
      document.documentElement.dataset.motion === 'off' ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      set(value);
      return;
    }
    let frame;
    const start = performance.now();
    function draw(now) {
      const t = Math.min(1, Math.max(0, (now - start) / 500));
      set(Math.round(value * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return number;
}

const panels = {
  STUDENT: [
    'Placement overview',
    'Explore opportunities',
    'placements',
    Briefcase,
    [
      ['Campus', 'campusOpenCount'],
      ['Off campus', 'offCampusOpenCount'],
      ['Applications', 'appliedCount'],
      ['Selections', 'selectedCount'],
    ],
  ],
  TRAINER: [
    'Training overview',
    'Mark attendance',
    'attendance',
    CalendarCheck,
    [
      ['Assigned batches', 'myBatches'],
      ['Active batches', 'activeBatches'],
    ],
  ],
  HR: [
    'Recruitment pipeline',
    'Review applications',
    'applications',
    Briefcase,
    [
      ['Applications', 'applicationsReceived'],
      ['Shortlisted', 'shortlisted'],
      ['Interviews', 'interviewScheduled'],
      ['Selections', 'selected'],
    ],
  ],
  ADMIN: [
    'Institute overview',
    'View analytics',
    'placement-analytics',
    ChartNoAxesCombined,
    [
      ['Courses', 'totalCourses'],
      ['Active batches', 'activeBatches'],
      ['Live drives', 'activePlacementDrives'],
    ],
  ],
};
export default function Highlights({ role, stats }) {
  const [heading, label, target, Icon, items] = panels[role];
  const base = '/' + role.toLowerCase() + (role === 'ADMIN' ? '/' : '/work/');
  const max = Math.max(1, ...items.map(([, key]) => Number(stats[key]) || 0));
  return (
    <div className="highlights">
      <div className="spotlight">
        <div>
          <Icon size={18} />
          {role === 'STUDENT'
            ? 'Career centre'
            : role === 'HR'
              ? 'Hiring desk'
              : role === 'TRAINER'
                ? 'Teaching desk'
                : 'Administration'}
        </div>
        <h1>{heading}</h1>
        <Link to={base + target}>
          {label}
          <ArrowUpRight size={17} />
        </Link>
        <svg viewBox="0 0 160 140" aria-hidden="true">
          <path
            d="M0 120 Q85 140 122 24 M-6 86 Q64 128 124 20"
            fill="none"
            stroke="currentColor"
            strokeDasharray="3 5"
          />
          <path d="M37 50 143 11 112 100 84 74 61 92 66 65Z" fill="currentColor" />
          <path d="M66 65 143 11 84 74 61 92Z" fill="#912038" opacity=".6" />
        </svg>
      </div>
      <section className="panel chartPanel">
        <h2>
          {role === 'STUDENT'
            ? 'Placement activity'
            : role === 'TRAINER'
              ? 'Batch activity'
              : role === 'HR'
                ? 'Hiring stages'
                : 'Program activity'}
        </h2>
        {items.map(([label, k]) => (
          <div className="track" key={k}>
            <span>{label}</span>
            <i>
              <b style={{ width: (100 * (Number(stats[k]) || 0)) / max + '%' }} />
            </i>
            <strong>{stats[k] ?? '\u2014'}</strong>
          </div>
        ))}
      </section>
    </div>
  );
}
export function MentorTip() {
  return (
    <button className="mentorTip" onClick={() => document.querySelector('.mentor-launch')?.click()}>
      <Sparkles size={22} />
      <span>
        <b>Ask your AI Mentor</b>
        <small>Plan your week or practise an interview</small>
      </span>
      <ArrowUpRight size={19} />
    </button>
  );
}
