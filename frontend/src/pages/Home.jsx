import InstallApp from '../components/InstallApp';
import { waitForServer } from '../api/axiosInstance';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Logo from '../components/Logo';
import { IconCourse, IconPlacement, IconRubric } from '../components/admin/icons';
import '../styles/home.css';

const tours = {
  Student: [
    'Plan your next interview',
    'Check your readiness, review feedback and prepare for open roles.',
    ['Practice quizzes', 'AI resume review', 'Track applications'],
  ],
  Trainer: [
    'Guide your next batch',
    'Follow attendance, review submissions and prepare mock interviews.',
    ['Attendance', 'Assignments', 'Student evaluations'],
  ],
  HR: [
    'Follow each application',
    'Coordinate open roles, interviews and selection decisions.',
    ['Companies', 'Placement drives', 'Applications'],
  ],
  Admin: [
    'See the whole institute',
    'Organize departments and training, then review placement trends.',
    ['Manage accounts', 'Manage batches', 'Placement analytics'],
  ],
};
function Tour() {
  const [role, select] = useState('Student');
  const [heading, summary, tasks] = tours[role];
  return (
    <section className="tour" aria-label="Explore workspaces">
      <div>
        <span className="overline">Explore the platform</span>
        <h2>Find your workspace</h2>
        <div className="tourTabs">
          {Object.keys(tours).map((key) => (
            <button key={key} aria-pressed={role === key} onClick={() => select(key)}>
              {key}
            </button>
          ))}
        </div>
        <h3>{heading}</h3>
        <p>{summary}</p>
      </div>
      <div className="tourPreview" key={role}>
        <strong>{role} workspace</strong>
        {tasks.map((task, i) => (
          <Link key={task} to="/login">
            <span>0{i + 1}</span>
            {task}
            <Arrow />
          </Link>
        ))}
      </div>
    </section>
  );
}
const stages = [
  {
    icon: IconCourse,
    name: 'Build your skills',
    short: 'Practice',
    text: 'Practice with quizzes, assignments and coding challenges.',
    tip: 'Try solving a coding problem twice. Compare your approaches and explain which one you would use in an interview.',
  },
  {
    icon: IconRubric,
    name: 'Refine your resume',
    short: 'AI feedback',
    text: 'Use AI feedback to show what you can do.',
    tip: 'Pick a project you are proud of. Describe the problem, the part you built and the result you measured.',
  },
  {
    icon: IconPlacement,
    name: 'Find your next role',
    short: 'Placements',
    text: 'Follow placement drives, applications and interviews.',
    tip: 'Choose a role and match each requirement to a project or experience you can discuss with a recruiter.',
  },
];
const lines = [
  'Build a project you can explain',
  'Practice your interview pitch',
  'Show impact on your resume',
  'Explore new career paths',
  'Turn feedback into your next skill',
  'Prepare for placement drives',
];
function Arrow() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 12h16m-7-7 7 7-7 7" />
    </svg>
  );
}
function Flight({ active, choose }) {
  const stage = useRef();
  function move(e) {
    if (e.pointerType !== 'mouse') return;
    const rect = stage.current.getBoundingClientRect();
    stage.current.style.setProperty(
      '--dx',
      ((e.clientX - rect.left) / rect.width - 0.5) * 24 + 'px',
    );
    stage.current.style.setProperty(
      '--dy',
      ((e.clientY - rect.top) / rect.height - 0.5) * 22 + 'px',
    );
  }
  return (
    <div
      className="flight"
      ref={stage}
      onPointerMove={move}
      onPointerLeave={() => {
        stage.current.style.removeProperty('--dx');
        stage.current.style.removeProperty('--dy');
      }}
    >
      <svg className="sky" viewBox="0 0 700 510" aria-hidden="true">
        <defs>
          <linearGradient id="wing" x1="0" x2=".85" y1="1" y2="0">
            <stop stopColor="#fc525b" />
            <stop offset="1" stopColor="#ff9290" />
          </linearGradient>
          <linearGradient id="fold" x1=".3" y1="1" x2=".85" y2=".1">
            <stop stopColor="#ae102b" />
            <stop offset=".55" stopColor="#e82840" />
            <stop offset="1" stopColor="#ff5960" />
          </linearGradient>
          <linearGradient id="under" x2=".8" y2=".4">
            <stop stopColor="#700d2a" />
            <stop offset="1" stopColor="#da1e39" />
          </linearGradient>
          <linearGradient id="sunlight" x2=".2" y2="1">
            <stop stopColor="#ffc8cb" />
            <stop offset="1" stopColor="#ffe8e8" stopOpacity=".15" />
          </linearGradient>
          <pattern id="gridDots" width="16" height="16" patternUnits="userSpaceOnUse">
            <circle r="1.5" cx="5" cy="5" fill="#ea5969" />
          </pattern>
          <path id="cloud" d="M0 37Q1 15 28 19C41-11 85-5 90 24Q118 19 122 37Z" />
          <path id="spark" d="M0 -16 Q2 -2 14 0Q2 2 0 16Q-2 2 -14 0Q-2 -2 0 -16" />
        </defs>
        <circle cx="392" cy="254" r="202" fill="url(#sunlight)" />
        <g stroke="#ef6772" fill="none" opacity=".3">
          <circle cx="392" cy="254" r="225" />
          <circle cx="392" cy="254" r="248" strokeDasharray="2 8" strokeWidth="2" />
        </g>
        <path fill="url(#gridDots)" opacity=".48" d="M87 156h131v96H87zM543 288h123v126H543z" />
        <g fill="white" className="clouds">
          <use href="#cloud" x="82" y="212" />
          <use href="#cloud" transform="translate(495 274) scale(1.6)" />
          <use href="#cloud" transform="translate(282 397) scale(.86)" />
        </g>
        <g className="glints" fill="#e73951">
          <use href="#spark" x="302" y="86" />
          <use href="#spark" transform="translate(619 195) scale(.75)" />
          <use href="#spark" transform="translate(220 435) scale(.62)" />
        </g>
        <path
          className="trail"
          d="M-86 451C130 494 323 312 214 291C105 270 152 494 362 269"
          fill="none"
          stroke="#e04357"
          strokeWidth="3.5"
          strokeDasharray="9 11"
          strokeLinecap="round"
        />
        <g className="parallax">
          <g className="airplane">
            <path d="M176 198L581 65 374 252Z" fill="url(#wing)" />
            <path d="M328 238L581 65 359 342Z" fill="url(#under)" />
            <path d="M359 342L374 259 581 65Z" fill="#fe8587" />
            <path d="M359 342L374 259 430 280Z" fill="#991631" />
            <path d="M374 259L581 65 500 328Z" fill="url(#fold)" />
            <path d="M176 198L581 65 328 238Z" fill="url(#wing)" />
            <path
              d="M176 198L581 65 374 259 500 328"
              stroke="#ffb0aa"
              strokeWidth="1.6"
              fill="none"
            />
            <path d="M328 238L581 65" stroke="#ffcbc5" strokeWidth="2" />
          </g>
        </g>
      </svg>
      {stages.map(({ icon: Icon, short }, i) => (
        <button
          key={short}
          aria-pressed={active === i}
          onClick={() => choose(i)}
          className={'milestone stop' + i}
        >
          <Icon width="21" />
          {short}
        </button>
      ))}
    </div>
  );
}
export default function Home() {
  useEffect(() => {
    waitForServer().catch(() => {});
  }, []);
  const [active, set] = useState(-1),
    [paused, pause] = useState(false);
  const details = useRef();
  function choose(i) {
    set(i);
    requestAnimationFrame(() =>
      details.current?.scrollIntoView({
        block: 'nearest',
        behavior:
          window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
          document.documentElement.dataset.motion === 'off'
            ? 'instant'
            : 'smooth',
      }),
    );
  }
  return (
    <div className={'welcome' + (paused ? ' still' : '')}>
      <header className="welcomeBar">
        <Logo />
        <nav>
          <Link to="/verify" aria-label="Verify certificate" title="Verify certificate">
            <IconRubric width="19" />
            Verify certificate
          </Link>
          <InstallApp place="home" />
          <Link className="primary" to="/login">
            Sign in <Arrow />
          </Link>
        </nav>
      </header>
      <main>
        <section className="launch">
          <div className="launchCopy">
            <div className="overline">
              <i />
              Institute readiness &amp; placement
            </div>
            <h1>
              From learning
              <br />
              to{' '}
              <em>
                getting hired.
                <svg aria-hidden="true" viewBox="0 0 380 22" preserveAspectRatio="none">
                  <path
                    d="M4 18Q146 -3 375 12"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeWidth="5"
                  />
                </svg>
              </em>
            </h1>
            <p>
              Practice real skills, sharpen your resume with AI and track your applications from the
              first click to the final interview.
            </p>
            <div className="launchActions">
              <Link className="primary" to="/login">
                Open dashboard <Arrow />
              </Link>
              <button type="button" onClick={() => choose(0)}>
                How it works <Arrow />
              </button>
            </div>
          </div>
          <Flight active={active} choose={choose} />
        </section>
        <section className="careerBand" aria-label="Career tips">
          <div className="flow">
            {[0, 1].map((n) => (
              <div className="strip" key={n} aria-hidden={n === 1}>
                {lines.map((text) => (
                  <span key={text}>
                    <b aria-hidden="true">✦</b>
                    {text}
                  </span>
                ))}
              </div>
            ))}
          </div>
          <button
            className="motionToggle"
            type="button"
            aria-label={paused ? 'Resume animations' : 'Pause animations'}
            onClick={() => pause(!paused)}
          >
            <svg width="17" height="17" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path d={paused ? 'M5 2L18 10 5 18Z' : 'M4 3H8V17H4ZM12 3H16V17H12Z'} />
            </svg>
          </button>
        </section>
        <section className="careerSteps" aria-label="How it works" ref={details}>
          {stages.map(({ icon: Icon, name, text }, i) => (
            <button
              key={name}
              type="button"
              aria-expanded={active === i}
              onClick={() => (active === i ? set(-1) : choose(i))}
            >
              <span className="stepMark">
                <Icon width="26" />
              </span>
              <span>
                <strong>{name}</strong>
                <span>{text}</span>
              </span>
              <span aria-hidden="true">{active === i ? '−' : '+'}</span>
            </button>
          ))}
          {active >= 0 && (
            <div className="careerNote" key={active}>
              <strong>Try this</strong>
              <p>{stages[active].tip}</p>
              <Link to="/login">
                Get started <Arrow />
              </Link>
            </div>
          )}
        </section>
        <Tour />
      </main>
      <footer className="studioFooter">
        <Logo />
        <Link to="/verify">Verify certificate</Link>
        <Link to="/login">Sign in</Link>
      </footer>
    </div>
  );
}
