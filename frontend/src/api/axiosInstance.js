import axios from 'axios';

// Matches SecurityConfig.java: every non-/api/auth/** endpoint requires a
// Bearer JWT. Base URL points at the real Spring Boot backend — override
// with VITE_API_BASE_URL in a .env file if it isn't running on localhost:8080.
const axiosInstance = axios.create({
  baseURL:
    (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080').replace(/\/(api\/?)?$/, '') + '/api',
  timeout: 120000,
});

const hosted =
  ['ibnextstep.vercel.app', 'demooooo-rho.vercel.app'].includes(window.location.hostname) &&
  axiosInstance.defaults.baseURL === 'https://ibnextstep.onrender.com/api';
if (hosted && sessionStorage.getItem('ibns_proxy') === 'yes') {
  axiosInstance.defaults.baseURL = '/api';
}

let readyUntil = 0;
let checking;
async function checkServer() {
  const direct = 'https://ibnextstep.onrender.com/api';
  let base = axiosInstance.defaults.baseURL;
  // A cold Spring Boot start plus database initialization can exceed two minutes.
  const deadline = Date.now() + 180000;
  while (Date.now() < deadline && navigator.onLine !== false) {
    try {
      // Only retry read-only probes. Never replay a login or OTP submission.
      const { data } = await axios.get(base + '/health', {
        timeout: Math.min(12000, Math.max(1, deadline - Date.now())),
        params: { t: Date.now() },
      });
      if (data?.data?.app === 'UP' && data.data.mysql === 'UP') {
        axiosInstance.defaults.baseURL = base;
        sessionStorage.setItem('ibns_proxy', base === '/api' ? 'yes' : 'no');
        readyUntil = Date.now() + 60000;
        return;
      }
    } catch {
      // Render can take more than a minute to start after inactivity.
    }
    const remaining = deadline - Date.now();
    if (base === '/api' && remaining > 0 && navigator.onLine !== false) {
      await new Promise((resolve) => setTimeout(resolve, Math.min(3500, remaining)));
    }
    base = base === direct ? '/api' : direct;
  }
  throw new Error(
    navigator.onLine === false
      ? 'You are offline. Reconnect and try again.'
      : 'The sign-in server is taking too long to start. Please try again.',
  );
}

export function waitForServer() {
  if (!hosted || readyUntil > Date.now()) return Promise.resolve();
  checking ??= checkServer().finally(() => {
    checking = null;
  });
  return checking;
}

axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem('ibns_token');
  if (config.data instanceof FormData) config.headers.delete('Content-Type');
  if (token && (!config.url.startsWith('/auth/') || config.url === '/auth/logout')) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    if (axios.isCancel(error) || (status === 404 && error.config?.quiet404))
      return Promise.reject(error);

    const stored = localStorage.getItem('ibns_token');
    let expired = false;
    if (stored && status === 403) {
      try {
        const payload = stored.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
        expired = JSON.parse(atob(payload)).exp * 1000 <= Date.now();
      } catch {
        expired = true;
      }
    }
    if (status === 401 || expired) {
      // Token missing/expired/invalid — the backend is the source of truth
      // on this, not any client-side timer. Clear session and bounce to
      // login, unless we're already there.
      localStorage.removeItem('ibns_token');
      localStorage.removeItem('ibns_role');
      localStorage.removeItem('ibns_email');
      localStorage.removeItem('ibns_must_change_password');
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
      }
    }

    if (
      !expired &&
      status === 403 &&
      !error.config?.url.startsWith('/auth/') &&
      window.location.pathname !== '/access-denied'
    ) {
      // Authenticated but not authorized for this resource — don't clear
      // the session, just route to the explainer page.
      window.location.href = '/access-denied';
    }

    // Normalize the error message so components can just read err.message.
    const message =
      error.response?.data?.message ||
      (status
        ? 'Something went wrong. Please try again.'
        : 'Network error. Please check your connection.');
    if (error.config?.url?.startsWith('/auth/') && error.config.url !== '/auth/logout') {
      if (!status && hosted) {
        readyUntil = 0;
        axiosInstance.defaults.baseURL =
          axiosInstance.defaults.baseURL === '/api' ? 'https://ibnextstep.onrender.com/api' : '/api';
      }
      return Promise.reject({
        ...error,
        message: status
          ? message
          : navigator.onLine === false
            ? 'You are offline. Reconnect and try again.'
            : 'The sign-in server did not respond. Please try again.',
      });
    }
    // Emit a global toast event so listeners can show a notification.
    try {
      window.dispatchEvent(new CustomEvent('app-toast', { detail: { message, type: 'error' } }));
    } catch {
      // ignore in non-browser environments
    }
    return Promise.reject({ ...error, message });
  },
);

// Coalesce only small dashboard reads. Never share a request across logins or cache mutations.
const snapshots = new Map();
let owner;
window.addEventListener('inbox-updated', () => snapshots.clear());
window.addEventListener('workflow-changed', () => snapshots.clear());
export function dashboardRead(path) {
  const identity = localStorage.getItem('ibns_token');
  if (owner !== identity) {
    snapshots.clear();
    owner = identity;
  }
  const cached = snapshots.get(path);
  if (cached && cached.until > Date.now()) return cached.request;
  const entry = { until: Infinity };
  entry.request = axiosInstance
    .get(path)
    .then((r) => {
      entry.until = Date.now() + 10000;
      return r.data.data;
    })
    .catch((error) => {
      if (snapshots.get(path) === entry) snapshots.delete(path);
      throw error;
    });
  snapshots.set(path, entry);
  return entry.request;
}
axiosInstance.interceptors.request.use((config) => {
  if (config.method !== 'get' || !localStorage.getItem('ibns_token')) snapshots.clear();
  return config;
});
export default axiosInstance;
