import React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import { ensureSeeded, requestPersistence } from './lib/seed';
import '@fontsource-variable/inter';
import '@fontsource-variable/space-grotesk';
import './styles.css';

// Updates: the service worker installs new versions silently in the background (it never waits),
// and you see them the next time you open the app. The page never reloads itself, so a tap
// (like Start) or a workout can never be interrupted.
registerSW({
  immediate: true,
  onRegisteredSW(_url, reg) {
    if (!reg) return;
    const check = () => reg.update().catch(() => {});
    setInterval(check, 60 * 60 * 1000);
    document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && check());
  },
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
