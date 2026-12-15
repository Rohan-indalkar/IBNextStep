import axios from 'axios';

// Matches SecurityConfig.java: every non-/api/auth/** endpoint requires a
// Bearer JWT. Base URL points at the real Spring Boot backend — override
// with VITE_API_BASE_URL in a .env file if it isn't running on localhost:8080.
const axiosInstance = axios.create({
  baseURL:
    (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080').replace(/\/(api\/?)?$/, '') + '/api',
  timeout: 120000,
});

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
    // Emit a global toast event so listeners can show a notification.
    try {
      window.dispatchEvent(new CustomEvent('app-toast', { detail: { message, type: 'error' } }));
    } catch {
      // ignore in non-browser environments
    }
    return Promise.reject({ ...error, message });
  },
);

export default axiosInstance;
