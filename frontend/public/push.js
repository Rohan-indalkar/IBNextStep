self.addEventListener('push', (event) => {
  let data;
  try {
    data = event.data.json();
  } catch {
    data = { body: 'Open your inbox to read the latest update.' };
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'IBNextStep', {
      body: data.body,
      icon: '/favicon.svg',
    }),
  );
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow('/inbox'));
});
