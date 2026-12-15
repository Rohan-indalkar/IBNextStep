import { useContext, useState, useEffect } from 'react';
import { ToastContext } from '../context/alerts';
import api from '../api/axiosInstance';
const key = import.meta.env.VITE_VAPID_PUBLIC_KEY;
import { supported, disconnectPush } from '../api/push';
export default function PushSettings() {
  const [busy, wait] = useState(false),
    [enabled, set] = useState(false),
    [error, fail] = useState(''),
    { show } = useContext(ToastContext);
  useEffect(() => {
    if (supported)
      navigator.serviceWorker
        .getRegistration('/')
        .then((reg) => reg?.pushManager.getSubscription())
        .then((s) => set(!!s))
        .catch((e) => fail(e.message));
  }, []);
  async function toggle() {
    wait(true);
    fail('');
    try {
      if (enabled) await disconnectPush();
      else {
        if ((await Notification.requestPermission()) !== 'granted')
          throw Error('Allow notifications in your browser settings to continue.');
        await navigator.serviceWorker.register('/push.js');
        const reg = await navigator.serviceWorker.ready;
        const bytes = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), (c) =>
          c.charCodeAt(0),
        );
        const sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: bytes,
        });
        try {
          await api.post('/push/subscribe', { endpoint: sub.endpoint, ...sub.toJSON().keys });
        } catch (e) {
          await sub.unsubscribe();
          throw e;
        }
      }
      set(!enabled);
      show(enabled ? 'Notifications disabled' : 'Notifications enabled');
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <section className="panel stack">
      <h2>Browser notifications</h2>
      <p>
        {!supported
          ? 'Use a supported browser on HTTPS or localhost.'
          : !key
            ? 'Push notifications are not configured.'
            : 'Receive alerts on this browser while signed in.'}
      </p>
      {error && <p className="error-text">{error}</p>}
      <div>
        <button
          className="secondary"
          disabled={!supported || !key || busy}
          aria-busy={busy}
          onClick={toggle}
        >
          {enabled ? 'Disable' : 'Enable'} notifications
        </button>
      </div>
    </section>
  );
}
