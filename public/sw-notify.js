// Loaded into the generated service worker. Tapping the "Rest over" notification reopens the app.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const client = list[0];
      return client ? client.focus() : self.clients.openWindow('./#/workout');
    }),
  );
});
