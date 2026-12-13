import { HashRouter, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useRef, type ReactNode } from 'react';
import Train from './screens/Train';
import Workout from './screens/Workout';
import { Skills, SkillDetail } from './screens/Skills';
import { RunTab, RunHistory, RunLive } from './screens/Run';
import Progress from './screens/Progress';
import Social from './screens/Social';
import Profile from './screens/Profile';
import { Icon, Toasts } from './ui/kit';

export const TABS: { to: string; label: string; icon: string }[] = [
  { to: '/', label: 'Train', icon: 'train' },
  { to: '/skills', label: 'Skills', icon: 'skills' },
  { to: '/run', label: 'Run', icon: 'run' },
  { to: '/progress', label: 'Progress', icon: 'progress' },
  { to: '/social', label: 'Social', icon: 'social' },
  { to: '/profile', label: 'Profile', icon: 'profile' },
];
const tabIndex = (path: string) => TABS.findIndex(t => (t.to === '/' ? path === '/' : path === t.to));

function TabBar() {
  const { pathname } = useLocation();
  if (pathname === '/workout' || pathname === '/run/live') return null;
  return (
    <nav className="tabbar" aria-label="Main">
      {TABS.map(t => {
        const on = t.to === '/' ? pathname === '/' : pathname.startsWith(t.to);
        return (
          <NavLink key={t.to} to={t.to} className={on ? 'on' : ''} aria-current={on ? 'page' : undefined}>
            {on && <motion.span layoutId="pill" className="pill" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
            <Icon n={t.icon} /><span>{t.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}

/** Swipe left or right on a main tab to move to the next tab. */
function Swipe({ children }: { children: ReactNode }) {
  const nav = useNavigate(); const { pathname } = useLocation(); const st = useRef<{ x: number; y: number; t: number } | null>(null);
  return (
    <div
      onTouchStart={e => { const el = e.target as HTMLElement; if (el.closest('input,select,textarea,[data-noswipe]')) { st.current = null; return; } st.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() }; }}
      onTouchEnd={e => {
        const s = st.current; st.current = null; if (!s) return; const i = tabIndex(pathname); if (i < 0) return;
        const dx = e.changedTouches[0].clientX - s.x, dy = e.changedTouches[0].clientY - s.y;
        if (Math.abs(dx) > 80 && Math.abs(dx) > Math.abs(dy) * 2 && Date.now() - s.t < 600) { const n = i + (dx < 0 ? 1 : -1); if (TABS[n]) nav(TABS[n].to); }
      }}>{children}</div>
  );
}

function Screens() {
  const loc = useLocation();
  return (
    <Swipe>
      <AnimatePresence mode="wait">
        <motion.main key={loc.pathname} className="app" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }}>
          <Routes location={loc}>
            <Route path="/" element={<Train />} />
            <Route path="/workout" element={<Workout />} />
            <Route path="/skills" element={<Skills />} />
            <Route path="/skills/:id" element={<SkillDetail />} />
            <Route path="/run" element={<RunTab />} />
            <Route path="/run/live" element={<RunLive />} />
            <Route path="/run/history" element={<RunHistory />} />
            <Route path="/progress" element={<Progress />} />
            <Route path="/social" element={<Social />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="*" element={<Train />} />
          </Routes>
        </motion.main>
      </AnimatePresence>
    </Swipe>
  );
}

export default function App() {
  return (
    <HashRouter>
      <Screens />
      <TabBar />
      <Toasts />
    </HashRouter>
  );
}
