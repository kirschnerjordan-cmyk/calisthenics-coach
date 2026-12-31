import { useEffect, useRef } from 'react';
import { auth } from './cloud/auth';
import { useIsAdmin } from './cloud/admin';
import { resetSync, sync } from './cloud/sync';
import { data, openStore, prefs } from './engine/store';
import { loadAgreed } from './cloud/waivers';
import { agreed } from './engine/waivers';
import { AskWaiver } from './ui/Waiver';
import { keepLiveFor } from './screens/Live';
import { useGuestCount } from './cloud/guest';
import { AuthScreen, NewPassword } from './screens/Auth';
import Setup from './screens/Setup';
import Home from './screens/Home';
import Skills, { SkillCategory, SkillTree } from './screens/Skills';
import Train, { SECTIONS } from './screens/Train';
import CardioScreen from './screens/Cardio';
import WeightsScreen, { WeightsLibrary } from './screens/Weights';
import Progress from './screens/Progress';
import Profile from './screens/Profile';
import Coach from './screens/Coach';
import Admin from './screens/Admin';
import Workout from './screens/Workout';
import Build from './screens/Build';
import StretchHome, { StretchRun } from './screens/Stretch';
import { LegalScreen, isLegal } from './screens/Legal';
import { Boundary } from './ui/Boundary';
import { Icon, Skeleton, Toasts, useRoute } from './ui/kit';

const TABS = [
  { to: '/', label: 'Home', icon: 'home' },
  { to: '/skills', label: 'Skills', icon: 'tree' },
  { to: '/train', label: 'Train', icon: 'weight' },
  { to: '/progress', label: 'Progress', icon: 'progress' },
  { to: '/coach', label: 'Coach Max', icon: 'bot' },
];
/** Weights, cardio and stretching have no tab of their own, so Train stays lit while someone is in one of them. Skills has its own tab. */
const inTrain = (route: string) => route === '/train' || SECTIONS.some(s => s.to !== '/skills' && route.startsWith(s.to));
// Profile opens from the icon at the top of every screen.

/** Shown only when the server confirms the signed-in account is the admin. */
const ADMIN = { to: '/admin', label: 'Admin', icon: 'chart' };

function TabBar({ route }: { route: string }) {
  const admin = useIsAdmin();
  return (
    <nav className={`tabbar ${admin ? 'six' : 'five'}`} aria-label="Main">
      {(admin ? [...TABS, ADMIN] : TABS).map(t => {
        const on = t.to === '/' ? route === '/' : t.to === '/train' ? inTrain(route) : route.startsWith(t.to);
        return <a key={t.to} href={`#${t.to}`} className={on ? 'on' : ''} aria-current={on ? 'page' : undefined}><Icon n={t.icon} /><span>{t.label}</span></a>;
      })}
    </nav>
  );
}

/** The last part of a route. A malformed link must not crash the app. */
const tail = (s: string) => { try { return decodeURIComponent(s); } catch { return ''; } };

function Screen({ route }: { route: string }) {
  if (route === '/workout') return <Workout />;
  if (route === '/setup') return <Setup again />;
  if (route === '/build') return <Build key={route} id={null} />;
  if (route.startsWith('/build/')) return <Build key={route} id={tail(route.slice(7))} />;
  if (route === '/stretch') return <StretchHome />;
  if (route.startsWith('/stretch/')) return <StretchRun key={route} id={tail(route.slice(9))} />;
  if (route === '/train') return <Train />;
  if (route === '/skills') return <Skills />;
  if (route.startsWith('/skills/in/')) return <SkillCategory key={route} id={tail(route.slice(11))} />;
  if (route.startsWith('/skills/')) return <SkillTree id={tail(route.slice(8))} />;
  if (route === '/cardio') return <CardioScreen />;
  if (route === '/weights') return <WeightsScreen />;
  if (route === '/weights/library') return <WeightsLibrary />;
  if (route === '/progress') return <Progress />;
  if (route === '/coach') return <Coach />;
  if (route === '/profile') return <Profile />;
  if (route === '/admin') return <Admin />;
  return <Home />;
}

export default function App() {
  const a = auth.use();
  const { guest, terms } = prefs.use();
  const { who, S } = data.use();
  const sy = sync.use();
  const route = useRoute();
  useGuestCount();
  const signedIn = a.status === 'in';
  /** The account seen on the last pass, so a sign-in or sign-out (not a reload) returns to Home. */
  const seen = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    if (a.status === 'boot') return;
    if (data.get().who !== a.id) openStore(a.id);
    keepLiveFor(a.id);
    resetSync(!!a.id);
    void loadAgreed();
    if (seen.current !== undefined && seen.current !== a.id && location.hash.length > 2) location.hash = '/';
    seen.current = a.id;
  }, [a.status, a.id]);

  // Looked up again once the connection is back, when the first try could not get through.
  useEffect(() => {
    const again = () => { if (!agreed.get().photos) void loadAgreed(); };
    window.addEventListener('online', again);
    return () => window.removeEventListener('online', again);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const apply = () => {
      const theme = S.settings.theme === 'system' ? (mq.matches ? 'light' : 'dark') : S.settings.theme;
      document.documentElement.dataset.theme = theme;
      document.querySelector('meta[name=theme-color]')?.setAttribute('content', theme === 'light' ? '#f3f4f7' : '#0b0d10');
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [S.settings.theme]);

  // Each tab has its own pair of colours.
  useEffect(() => { document.body.dataset.tab = route.split('/')[1] || 'home'; }, [route]);

  let view;
  if (isLegal(route)) view = <LegalScreen key={route} route={route} />;
  else if (a.status === 'boot' || (signedIn && !a.recovery && (who !== a.id || !sy.ready))) view = <Skeleton />;
  else if (signedIn && a.recovery) view = <NewPassword />;
  else if (!signedIn && !(guest && terms)) view = <AuthScreen />;
  else if (signedIn && !S.setupDone) view = <Setup />;
  else view = <><div key={route} className="page"><Screen route={route} /></div>{!['/workout', '/setup'].includes(route) && !route.startsWith('/stretch/') && <TabBar route={route} />}</>;
  return <><Boundary key={route}>{view}</Boundary><AskWaiver route={route} /><Toasts /></>;
}

