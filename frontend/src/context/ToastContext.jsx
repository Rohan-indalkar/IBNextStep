import { useCallback, useMemo, useState, useEffect } from 'react';
import Toast from '../components/Toast';

import { ToastContext } from './alerts';
export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);

  const show = useCallback((message, type = 'success') => setToast({ message, type }), []);
  const clear = useCallback(() => setToast(null), []);

  const value = useMemo(() => ({ show, clear }), [show, clear]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <Toast toast={toast} onDismiss={clear} />
    </ToastContext.Provider>
  );
}

// Listen for global toast events so non-React code (e.g. axios interceptors)
// can trigger user-visible notifications.
export function ToastProviderWithGlobalListener({ children }) {
  const [toast, setToast] = useState(null);

  const show = useCallback((message, type = 'success') => setToast({ message, type }), []);
  const clear = useCallback(() => setToast(null), []);

  const value = useMemo(() => ({ show, clear }), [show, clear]);

  useEffect(() => {
    function handler(e) {
      const { message, type } = e.detail || {};
      if (message) setToast({ message, type: type || 'error' });
    }
    window.addEventListener('app-toast', handler);
    return () => window.removeEventListener('app-toast', handler);
  }, []);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <Toast toast={toast} onDismiss={clear} />
    </ToastContext.Provider>
  );
}

ToastProviderWithGlobalListener.displayName = 'ToastProviderWithGlobalListener';
