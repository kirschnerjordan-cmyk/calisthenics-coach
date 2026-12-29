import { Header, Icon } from '../ui/kit';
import { pic } from '../ui/Demo';

/** The four kinds of training. Each card opens its own section, in that section's colours. Calisthenics opens the Skills tab. */
export const SECTIONS = [
  { to: '/weights', n: 'Weights', about: 'Gym sessions, your workouts and the exercise library', fig: 'g_bench_press' },
  { to: '/skills', n: 'Calisthenics', about: 'Bodyweight skills, rings, plyometrics and flips, step by step', fig: 'muscle_up' },
  { to: '/cardio', n: 'Cardio', about: 'Run, walk, cycle, swim and more', fig: 'c_run' },
  { to: '/stretch', n: 'Stretching', about: 'Pick a muscle and follow the timer', fig: 'stretch_seatfold' },
];

export default function Train() {
  return (
    <main className="screen">
      <Header title="Train" sub="Pick what you want to do today." />
      <ul className="trainlist">
        {SECTIONS.map(s => (
          <li key={s.to}>
            <a className={`card traincard sec-${s.to.slice(1)}`} href={`#${s.to}`}>
              <img src={pic('thumbs', s.fig)} alt="" width={132} height={96} decoding="async" />
              <span className="grow"><b>{s.n}</b><span className="small muted">{s.about}</span></span>
              <Icon n="chev" />
            </a>
          </li>
        ))}
      </ul>
    </main>
  );
}
