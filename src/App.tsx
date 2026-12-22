import { useEffect, useRef, useState } from 'react';
import { auth } from './cloud/auth';
import { useIsAdmin } from './cloud/admin';
import { resetSync, sync } from './cloud/sync';
import { adoptGuestData, data, guestHasData, openStore, prefs } from './engine/store';
import { useGuestCount } from './cloud/guest';
import { AuthScreen, NewPassword } from './screens/Auth';
import Setup from './screens/Setup';
import Home from './screens/Home';
import Skills, { SkillTree } from './screens/Skills';
import CardioScreen from './screens/Cardio';
import Progress from './screens/Progress';
import Profile from './screens/Profile';
import Coach from './screens/Coach';
import Admin from './screens/Admin';
import Workout from './screens/Workout';
import StretchHome, { StretchRun } from './screens/Stretch';
import { LegalScreen, isLegal } from './screens/Legal';
import { Boundary } from './ui/Boundary';
import { Btn, Icon, Skeleton, Toasts, useRoute } from './ui/kit';

const TABS = [
  { to: '/', label: 'Home', icon: 'home' },
  { to: '/skills', label: 'Skills', icon: 'tree' },
  { to: '/cardio', label: 'Cardio', icon: 'cardio' },
  { to: '/stretch', label: 'Stretch', icon: 'stretch' },
  { to: '/progress', label: 'Progress', icon: 'progress' },
];
// Profile opens from the icon at the top of every screen, and Coach Max from its card on Home, so the bar stays at five.

/** Shown only when the server confirms the signed-in account is the admin. */
const ADMIN = { to: '/admin', label: 'Admin', icon: 'chart' };

function TabBar({ route }: { route: string }) {
  const admin = useIsAdmin();
  return (
    <nav className={`tabbar ${admin ? 'six' : 'five'}`} aria-label="Main">
      {(admin ? [...TABS, ADMIN] : TABS).map(t => {
        const on = t.to === '/' ? route === '/' : route.startsWith(t.to);
        return <a key={t.to} href={`#${t.to}`} className={on ? 'on' : ''} aria-current={on ? 'page' : undefined}><Icon n={t.icon} /><span>{t.label}</span></a>;
      })}
    </nav>
  );
}

/** Asked once, right after a guest creates an account. */
function GuestOffer({ onSkip }: { onSkip: () => void }) {
  return (
    <main className="screen setup">
      <h1 className="display">Keep your guest data?</h1>
      <p className="sub">You logged things as a guest on this device. You can move them into your new account, or start with a clean slate.</p>
      <div className="actions col">
        <Btn kind="pri" block onClick={adoptGuestData}>Keep my guest data</Btn>
        <Btn block onClick={onSkip}>Start fresh</Btn>
      </div>
    </main>
  );
}

/** The last part of a route. A malformed link must not crash the app. */
const tail = (s: string) => { try { return decodeURIComponent(s); } catch { return ''; } };

function Screen({ route }: { route: string }) {
  if (route === '/workout') return <Workout />;
  if (route === '/setup') return <Setup again />;
  if (route === '/stretch') return <StretchHome />;
  if (route.startsWith('/stretch/')) return <StretchRun key={route} id={tail(route.slice(9))} />;
  if (route === '/skills') return <Skills />;
  if (route.startsWith('/skills/')) return <SkillTree id={tail(route.slice(8))} />;
  if (route === '/cardio') return <CardioScreen />;
  if (route === '/progress') return <Progress />;
  if (route === '/coach') return <Coach />;
  if (route === '/profile') return <Profile />;
  if (route === '/admin') return <Admin />;
  return <Home />;
}

export default function App() {
  const a = auth.use();
  const { guest } = prefs.use();
  const { who, S } = data.use();
  const sy = sync.use();
  const route = useRoute();
  useGuestCount();
  const [fresh, setFresh] = useState(false);
  const signedIn = a.status === 'in';
  /** The account seen on the last pass, so a sign-in or sign-out (not a reload) returns to Home. */
  const seen = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    if (a.status === 'boot') return;
    if (data.get().who !== a.id) openStore(a.id);
    resetSync(!!a.id);
    setFresh(false);
    if (seen.current !== undefined && seen.current !== a.id && location.hash.length > 2) location.hash = '/';
    seen.current = a.id;
  }, [a.status, a.id]);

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
  else if (!signedIn && !guest) view = <AuthScreen />;
  else if (signedIn && sy.fresh && !fresh && S.updatedAt === 0 && guestHasData()) view = <GuestOffer onSkip={() => setFresh(true)} />;
  else if (signedIn && !S.setupDone) view = <Setup />;
  else view = <><div key={route} className="page"><Screen route={route} /></div>{!['/workout', '/setup'].includes(route) && !route.startsWith('/stretch/') && <TabBar route={route} />}</>;
  return <><Boundary key={route}>{view}</Boundary><Toasts /></>;
}

