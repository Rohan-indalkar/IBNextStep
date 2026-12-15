import api from './axiosInstance';
export const supported =
  window.isSecureContext &&
  'serviceWorker' in navigator &&
  'PushManager' in window &&
  'Notification' in window;
export async function disconnectPush() {
  if (!supported) return;
  const registration = await navigator.serviceWorker.getRegistration('/');
  const sub = await registration?.pushManager.getSubscription();
  if (sub) {
    try {
      await api.delete('/push/unsubscribe', { params: { endpoint: sub.endpoint } });
    } finally {
      await sub.unsubscribe();
    }
  }
}
