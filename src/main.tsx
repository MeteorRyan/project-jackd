import React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import { ensureSeeded, requestPersistence } from './lib/seed';
import { getActiveWorkout } from './lib/workouts';
import '@fontsource-variable/inter';
import '@fontsource-variable/space-grotesk';
import './styles.css';

// Updates: the service worker installs new versions silently in the background (it never waits).
// The page switches to the new version right away only if the app has just opened and no workout
// is running; otherwise you get it the next time you open the app. A workout is never interrupted.
const launchedAt = Date.now();
registerSW({
  immediate: true,
  onRegisteredSW(_url, reg) {
    if (!reg) return;
    const check = () => reg.update().catch(() => {});
    setInterval(check, 60 * 60 * 1000);
    document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && check());
  },
});

const hadController = !!navigator.serviceWorker?.controller;
navigator.serviceWorker?.addEventListener('controllerchange', async () => {
  if (!hadController) return; // first install: nothing to refresh
  if (Date.now() - launchedAt > 15_000 || (await getActiveWorkout())) return;
  location.reload();
});

ensureSeeded().then(() => {
  requestPersistence();
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <HashRouter>
        <App />
      </HashRouter>
    </React.StrictMode>,
  );
});
