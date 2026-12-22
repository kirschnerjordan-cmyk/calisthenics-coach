import { useState } from 'react';
import { update, useS } from '../engine/store';
import { skillDef } from '../engine/library';
import { hms } from '../engine/units';
import { todayStr } from '../engine/dates';
import { Btn, Icon, go } from '../ui/kit';
import { AbilityForm, AboutForm, GoalsForm, ScheduleForm } from './forms';

const STEPS = ['About you', 'What you can do now', 'Your goals', 'Your week', 'You’re set'];
const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const days = (d: number[]) => [...d].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(x => DAY[x]).join(', ') || 'None yet';

/** First-time setup: one screen per step, a progress indicator and a way to skip each step. */
export default function Setup({ again = false }: { again?: boolean }) {
  const S = useS();
  const [step, setStep] = useState(0);
  const next = () => { setStep(step + 1); window.scrollTo(0, 0); };
  const skip = <Btn kind="ghost" onClick={next}>Skip for now</Btn>;
  const form = { submit: 'Next', onDone: next, extra: skip };
  const name = (k: string) => (k === 'pullup' ? 'First strict pull-up' : skillDef(S, k)?.n || k);
  return (
    <main className="screen setup" aria-label="Set up your training">
      {again && <div className="row"><Btn small onClick={() => go('/profile')}><Icon n="x" size={16} />Cancel</Btn></div>}
      <div className="steps" role="progressbar" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={step + 1} aria-label={`Step ${step + 1} of ${STEPS.length}`}>
        {STEPS.map((_, i) => <i key={i} className={i <= step ? 'on' : ''} />)}
      </div>
      <p className="eyebrow">Step {step + 1} of {STEPS.length}</p>
      <h1 className="display">{STEPS[step]}</h1>
      {step === 0 && <p className="note info">Goalrep is general fitness information, not medical advice. If you have a health condition or an injury, or are pregnant, talk to a doctor first. Stop if anything hurts. <a href="#/terms" target="_blank" rel="noopener">Terms</a></p>}
      {step === 0 && <AboutForm {...form} />}
      {step === 1 && <AbilityForm {...form} />}
      {step === 2 && <GoalsForm {...form} />}
      {step === 3 && <ScheduleForm {...form} />}
      {step === 4 && <>
        <dl className="card summary">
          <div><dt>Primary goal</dt><dd>{S.skillOrder[0] ? name(S.skillOrder[0]) : 'Not chosen yet'}</dd></div>
          <div><dt>Long-term skills</dt><dd>{S.skillOrder.slice(1).map(name).join(', ') || 'None yet'}</dd></div>
          <div><dt>Running</dt><dd>{[S.running.goalKm && `Run ${S.running.goalKm} km`, S.running.goal1kSec && `1 km in ${hms(S.running.goal1kSec)}`].filter(Boolean).join(' · ') || 'No goal yet'}</dd></div>
          <div><dt>Calisthenics days</dt><dd>{days(S.calDays)}</dd></div>
          <div><dt>Cardio days</dt><dd>{days(S.cardioDays)}</dd></div>
        </dl>
        <Btn kind="pri" block onClick={() => { update(s => { s.setupDone = true; if (!s.logs.length) s.programStart = todayStr(); }); location.hash = again ? '/profile' : '/'; }}>{again ? 'Back to Profile' : 'Go to Home'}</Btn>
      </>}
    </main>
  );
}
