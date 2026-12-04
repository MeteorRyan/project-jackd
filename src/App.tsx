import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { IconChart, IconHistory, IconSettings, IconToday } from './components/Icons';
import ExerciseDetail from './screens/ExerciseDetail';
import History from './screens/History';
import HistoryDetail from './screens/HistoryDetail';
import LiveWorkout from './screens/LiveWorkout';
import RoutineEditor from './screens/RoutineEditor';
import Settings from './screens/Settings';
import Today from './screens/Today';
import Volume from './screens/Volume';

const tabs = [
  { to: '/', label: 'Today', icon: <IconToday /> },
  { to: '/history', label: 'History', icon: <IconHistory /> },
  { to: '/volume', label: 'Volume', icon: <IconChart /> },
  { to: '/settings', label: 'Settings', icon: <IconSettings /> },
];

export default function App() {
  const { pathname } = useLocation();
  const showTabs = !pathname.startsWith('/workout');
  return (
    <div className={showTabs ? 'app with-tabs' : 'app'}>
      <Routes>
        <Route path="/" element={<Today />} />
        <Route path="/workout" element={<LiveWorkout />} />
        <Route path="/history" element={<History />} />
        <Route path="/history/:id" element={<HistoryDetail />} />
        <Route path="/exercise/:id" element={<ExerciseDetail />} />
        <Route path="/volume" element={<Volume />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/settings/routine/:id" element={<RoutineEditor />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {showTabs && (
        <nav className="tabbar">
          {tabs.map((t) => (
            <NavLink key={t.to} to={t.to} end={t.to === '/'} className="tab">
              {t.icon}
              <span>{t.label}</span>
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  );
}
