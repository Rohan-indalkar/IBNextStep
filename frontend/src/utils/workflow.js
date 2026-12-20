import { ToastContext } from '../context/alerts';
import { createElement, useContext, useRef, useEffect, useState } from 'react';
import api from '../api/axiosInstance';

export const list = (data) =>
  Array.isArray(data) ? data : Array.isArray(data?.content) ? data.content : [];
export const when = (value) =>
  value && !Number.isNaN(Date.parse(value))
    ? new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
    : 'Not scheduled';
export const words = (value) =>
  String(value || '')
    .toLowerCase()
    .replaceAll('_', ' ')
    .replace(/^./, (c) => c.toUpperCase());
export const localDate = (date = new Date()) => date.toLocaleDateString('sv-SE');
export const idFor = (id) => encodeURIComponent(id);
export const pretty = (n) => (Number.isFinite(n) ? +n.toFixed(1) : '—');
export function useData(path, version = 0) {
  const [state, set] = useState({});
  const [count, bump] = useState(0);
  const refresh = () => bump((n) => n + 1);
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    const signal = controller.signal;
    set((previous) =>
      previous.path === path && previous.data != null
        ? { ...previous, refreshing: true }
        : { path, loading: true },
    );
    api
      .get(path, { signal })
      .then(({ data }) => {
        if (!signal.aborted) set({ path, data: data.data });
      })
      .catch((e) => {
        if (!signal.aborted) set({ path, error: e.message || 'Unable to load this section.' });
      });
    return () => controller.abort();
  }, [path, count, version]);
  return { ...(state.path === path ? state : { loading: !!path }), refresh };
}

export function useAction() {
  const [state, set] = useState({});
  const inFlight = useRef(false);
  const { show } = useContext(ToastContext);
  async function run(action, success, after) {
    if (inFlight.current) return;
    inFlight.current = true;
    set({ busy: true });
    try {
      const response = await action();
      set({ success });
      if (success) show(success);
      after?.(response?.data?.data);
      window.dispatchEvent(new Event('workflow-changed'));
    } catch (e) {
      set({ error: e.message || 'Could not save. Please retry.' });
    } finally {
      inFlight.current = false;
    }
  }
  return {
    busy: !!state.busy,
    run,
    reset: () => set({}),
    message:
      state.error || state.success
        ? createElement(
            'p',
            {
              className: state.error ? 'error-text' : 'flowSuccess',
              role: state.error ? 'alert' : 'status',
            },
            state.error || state.success,
          )
        : null,
  };
}
export async function downloadFile(path, filename) {
  const { data } = await api.get(path, { responseType: 'blob' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(data);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
