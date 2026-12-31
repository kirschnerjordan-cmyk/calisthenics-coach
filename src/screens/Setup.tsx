import { useState } from 'react';
import { update, useS } from '../engine/store';
import { finished, leftOut, pathSkills, skillTree } from '../engine/training';
import { fmtD, hms, unitKm } from '../engine/units';
import { todayStr } from '../engine/dates';
import { LEGAL_VERSION } from '../cloud/auth';
import { Btn, Icon, dayList, go } from '../ui/kit';
import { Thumb } from '../ui/Demo';
import { AbilityForm, AboutForm, GoalsForm, ScheduleForm, goalName, runningOn } from './forms';

const STEPS = ['About you', 'Where you are now', 'Your goals', 'Your week', 'You’re set'];

/** First-time setup: one screen per step, a progress indicator and a way to skip each step. */
export default function Setup({ again = false }: { again?: boolean }) {
  const S = useS();
  const [step, setStep] = useState(0);
  const next = () => { setStep(step + 1); window.scrollTo(0, 0); };
  const skip = <Btn kind="ghost" onClick={next}>Skip for now</Btn>;
  const form = { submit: 'Next', onDone: next, extra: skip };
  const u = S.settings.units;
  return (
    <main className="screen setup" aria-label="Set up your training">
      {again && <div className="row"><Btn small onClick={() => go('/profile')}><Icon n="x" size={16} />Cancel</Btn></div>}
      <div className="steps" role="progressbar" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={step + 1} aria-label={`Step ${step + 1} of ${STEPS.length}`}>
        {STEPS.map((_, i) => <i key={i} className={i <= step ? 'on' : ''} />)}
      </div>
      <p className="eyebrow">Step {step + 1} of {STEPS.length}</p>
      <h1 className="display">{STEPS[step]}</h1>
      {step === 0 && <p className="note info">FlexIQ is general fitness information, not medical advice. If you have a health condition or an injury, or are pregnant, talk to a doctor first. Stop if anything hurts. <a href="#/terms" target="_blank" rel="noopener">Terms</a></p>}
      {step === 0 && <AboutForm {...form} />}
      {step === 1 && <AbilityForm {...form} />}
      {step === 2 && <GoalsForm {...form} />}
      {step === 3 && <ScheduleForm {...form} />}
      {step === 4 && <>
        <h2>Where you start</h2>
        <ul className="list startlist">
          {pathSkills(S).map((k, i) => { const cur = skillTree(S, k).cur; return (
            <li key={k} className="exrow"><Thumb id={cur?.exId} /><span className="grow"><b>{goalName(S, k)}{i === 0 && pathSkills(S).length > 1 ? <span className="tagx current">Main goal</span> : null}{finished(S, k) ? <span className="tagx current">Maintain</span> : null}</b><span className="small muted">{cur ? `First step: ${cur.n}` : finished(S, k) ? 'You can already do every step. Your plan keeps it up.' : 'No steps left to train'}{leftOut(S, k) ? ' · No room this week. Add a training day to fit it in.' : ''}</span></span></li>
          ); })}
        </ul>
        <dl className="card summary">
          <div><dt>Bodyweight days</dt><dd>{dayList(S.calDays, 'None yet')}</dd></div>
          {runningOn(S) && <div><dt>Running</dt><dd>{[S.running.goalKm && `Run ${fmtD(S.running.goalKm, u)}`, S.running.goal1kSec && `1 ${u.d === 'mi' ? 'mile' : 'km'} in ${hms(S.running.goal1kSec * unitKm(u))}`].filter(Boolean).join(' · ') || 'On, no goal yet'}</dd></div>}
          {S.cardioDays.length > 0 && <div><dt>{runningOn(S) ? 'Running days' : 'Cardio days'}</dt><dd>{dayList(S.cardioDays, 'None yet')}</dd></div>}
        </dl>
        <Btn kind="pri" block onClick={() => { update(s => { s.runOn = runningOn(s); s.setupDone = true; s.legal = LEGAL_VERSION; if (!s.logs.length) s.programStart = todayStr(); }); location.hash = again ? '/profile' : '/'; }}>{again ? 'Back to Profile' : 'Go to Home'}</Btn>
      </>}
    </main>
  );
}
