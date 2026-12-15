import { useSyncExternalStore } from 'react';
const defaults = {
  mode: 'light',
  font: 'system',
  size: 'normal',
  motion: true,
  density: 'comfortable',
  accent: 'rose',
  collapsed: false,
};
const storage = 'ibns.appearance';
const dark = window.matchMedia('(prefers-color-scheme: dark)');
const listeners = new Set();
function read() {
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(storage)) };
  } catch {
    return defaults;
  }
}
let current = read();
function apply() {
  const root = document.documentElement;
  const { mode, font, size, motion, density, accent } = current;
  root.dataset.theme = mode === 'system' ? (dark.matches ? 'dark' : 'light') : mode;
  Object.assign(root.dataset, { font, size, density, accent, motion: motion ? 'on' : 'off' });
  root.style.colorScheme = root.dataset.theme;
  for (const fn of listeners) fn();
}
function update(changes) {
  current = changes ? { ...current, ...changes } : defaults;
  try {
    localStorage.setItem(storage, JSON.stringify(current));
  } catch {
    /* Keep in-memory settings when storage is unavailable. */
  }
  apply();
}
function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
dark.addEventListener('change', apply);
window.addEventListener('storage', (e) => {
  if (e.key === storage || e.key === null) {
    current = read();
    apply();
  }
});
apply();
export function useAppearance() {
  const settings = useSyncExternalStore(subscribe, () => current);
  return [settings, update];
}
