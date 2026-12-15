import { useAppearance } from '../hooks/useAppearance';
export default function ThemeButton() {
  const [, set] = useAppearance();
  return (
    <button
      type="button"
      className="icon themeSwitch"
      title="Toggle dark mode"
      aria-label="Toggle dark mode"
      onClick={() => set({ mode: document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark' })}
    >
      <svg
        viewBox="0 0 24 24"
        width="21"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path className="moon" d="M21 13a9 9 0 1 1-10-10 7 7 0 0 0 10 10Z" />
        <g className="sun">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1" />
        </g>
      </svg>
    </button>
  );
}
