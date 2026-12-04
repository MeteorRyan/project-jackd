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

// App updates wait until no workout is in progress, so the page never reloads mid-session.
let updateReady = false;
const updateSW = registerSW({
  immediate: true,
  onNeedRefresh() {
    updateReady = true;
    applyUpdateWhenIdle();
  },
  onRegisteredSW(_url, reg) {
    if (reg) setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
  },
});

// Only apply right after launch or while the app is in the background, never while you're using it.
const launchedAt = Date.now();
async function applyUpdateWhenIdle() {
  const atLaunch = Date.now() - launchedAt < 5000;
  if (!updateReady || (!atLaunch && document.visibilityState !== 'hidden')) return;
  if (await getActiveWorkout()) return;
  updateReady = false;
  updateSW(true);
}
document.addEventListener('visibilitychange', applyUpdateWhenIdle);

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
