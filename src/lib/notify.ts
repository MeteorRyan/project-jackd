/** Ask once (from a tap) so the rest timer can buzz while the phone is locked. */
export async function askNotificationPermission() {
  try {
    if ('Notification' in window && Notification.permission === 'default') await Notification.requestPermission();
  } catch {
    /* unsupported */
  }
}

/** Only notifies when the app isn't on screen; on screen, the rest timer vibrates itself. */
export async function notifyRestOver() {
  try {
    if (document.visibilityState === 'visible') return;
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const reg = await navigator.serviceWorker?.ready;
    await reg?.showNotification('Rest over', {
      body: 'Time for your next set.',
      tag: 'rest',
      icon: 'icon-192.png',
      badge: 'icon-192.png',
      renotify: true,
      vibrate: [400, 150, 400],
    } as NotificationOptions);
  } catch {
    /* unsupported */
  }
}
