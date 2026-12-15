import { useAppearance } from '../hooks/useAppearance';
export default function Appearance() {
  const [prefs, set] = useAppearance();
  return (
    <section className="panel stack">
      <div>
        <h2>Appearance</h2>
        <p>Changes are saved on this browser.</p>
      </div>
      <fieldset className="modes">
        <legend>Theme</legend>
        {['light', 'dark', 'system'].map((mode) => (
          <label className={'mode ' + mode} key={mode}>
            <span className="swatch">
              <i />
              <i />
              <i />
            </span>
            <span>
              <input
                type="radio"
                name="theme"
                checked={prefs.mode === mode}
                onChange={() => set({ mode })}
              />
              {mode === 'system' ? 'System' : mode === 'dark' ? 'Dark' : 'Light'}
            </span>
          </label>
        ))}
      </fieldset>
      <div className="formGrid">
        <label>
          Font family
          <select value={prefs.font} onChange={(e) => set({ font: e.target.value })}>
            <option value="system">Inter / System</option>
            <option value="segoe">Segoe UI</option>
            <option value="verdana">Verdana</option>
            <option value="serif">Georgia</option>
            <option value="mono">Consolas</option>
          </select>
        </label>
        <label>
          Text size
          <select value={prefs.size} onChange={(e) => set({ size: e.target.value })}>
            <option value="normal">Default</option>
            <option value="large">Large</option>
            <option value="larger">Extra large</option>
          </select>
        </label>
        <label>
          Accent color
          <select value={prefs.accent} onChange={(e) => set({ accent: e.target.value })}>
            <option value="rose">Rose red</option>
            <option value="indigo">Indigo</option>
            <option value="teal">Teal</option>
          </select>
        </label>
        <label>
          Spacing
          <select value={prefs.density} onChange={(e) => set({ density: e.target.value })}>
            <option value="comfortable">Comfortable</option>
            <option value="compact">Compact</option>
          </select>
        </label>
      </div>
      <div className="selectionSummary">
        <label className="option">
          <input
            type="checkbox"
            checked={prefs.motion}
            onChange={(e) => set({ motion: e.target.checked })}
          />
          Interface animations
        </label>
        <button type="button" className="secondary" onClick={() => set(null)}>
          Restore defaults
        </button>
      </div>
    </section>
  );
}
