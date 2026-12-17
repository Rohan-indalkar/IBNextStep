import { lazy, Suspense, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import './mentor.css';

const Chat = lazy(() => import('./Chat'));

export default function MentorLauncher() {
  const [mode, setMode] = useState('closed');
  const { pathname } = useLocation();
  if (/\/(quizzes|assessments)(\/|$)/.test(pathname)) return null;
  return (
    <>
      {mode !== 'closed' && (
        <Suspense
          fallback={
            <div className="mentor-launch" role="status">
              ...
            </div>
          }
        >
          <Chat mode={mode} setMode={setMode} />
        </Suspense>
      )}
      {['closed', 'mini'].includes(mode) && (
        <button
          className="mentor-launch"
          aria-label="Open IBNextStep AI"
          title="Ask IBNextStep AI"
          onClick={() => setMode('open')}
        >
          <Sparkles size={26} aria-hidden="true" />
        </button>
      )}
    </>
  );
}
