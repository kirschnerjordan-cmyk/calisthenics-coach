import { useEffect, useState } from 'react';
import { update, useS } from '../engine/store';
import { ROUTINES, minutesOf, steps, stretchStreak, type RoutineId } from '../engine/stretch';
import { todayStr } from '../engine/dates';
import { hms } from '../engine/units';
import { Bar, Btn, Icon, IconBtn, Seg, go, useNow } from '../ui/kit';
import { toast } from '../ui/toast';
import { DemoPlayer, Thumb } from '../ui/Demo';
import { confetti } from '../ui/confetti';
import { beep } from './Workout';

/** Marks today as a stretch day. */
export function markStretched() {
  const t = todayStr();
  update(s => { if (!s.stretch.includes(t)) s.stretch = [...s.stretch, t].sort().slice(-400); });
}

/** Guided stretch routine: pick full or quick, then each stretch runs on a timer and moves on by itself. */
export default function StretchScreen() {
  const S = useS();
  const [routine, setRoutine] = useState<RoutineId>('full');
  const [idx, setIdx] = useState(-1); // -1: not started; steps.length: finished
  const [end, setEnd] = useState(0);
  const [left, setLeft] = useState<number | null>(null); // ms left while paused
  const list = steps(routine);
  const running = idx >= 0 && idx < list.length;
  const now = useNow(running && left == null);
  const msLeft = left ?? end - now;

  const goTo = (i: number) => {
    if (i >= list.length) { markStretched(); confetti(110); setIdx(list.length); return; }
    setIdx(i); setEnd(Date.now() + list[i].sec * 1000); setLeft(null);
  };
  useEffect(() => {
    if (!running || left != null || msLeft > 0) return;
    if (S.settings.vibrate && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(150);
    if (S.settings.sound) beep();
    goTo(idx + 1);
  }, [msLeft, running, left]);

  const exit = () => {
    // Most of the routine counts as a stretch day.
    if (running && idx >= list.length / 2) { markStretched(); toast('Stretch saved for today.'); }
    go('/');
  };

  if (idx === list.length) return (
    <main className="screen runner">
      <section className="hero done">
        <span className="tag">Stretch done</span>
        <h2 className="display">Nice and loose</h2>
        <p>{stretchStreak(S) > 1 ? `${stretchStreak(S)} days in a row.` : 'Come back tomorrow to start a streak.'}</p>
        <Btn kind="pri" block onClick={() => go('/')}>Back to Home</Btn>
      </section>
    </main>
  );

  if (!running) return (
    <main className="screen runner">
      <div className="runner-top">
        <Btn small onClick={() => go('/')}><Icon n="x" size={16} />Close</Btn>
        <div className="center"><b>Daily stretch</b></div>
        <span />
      </div>
      <Seg label="Routine" value={routine} onChange={setRoutine} options={[['full', `Full · ${minutesOf('full')} min`], ['quick', `Quick · ${minutesOf('quick')} min`]]} />
      <section className="card">
        <ol className="stretchlist">
          {ROUTINES[routine].ids.map(id => { const st = list.find(x => x.s.id === id)!; return (
            <li key={id}><Thumb id={`stretch_${id}`} /><b className="grow">{st.s.n}</b><span className="muted small num">{st.s.sides ? `${st.sec} s each side` : `${st.sec} s`}</span></li>
          ); })}
        </ol>
      </section>
      <Btn kind="pri" block onClick={() => goTo(0)}><Icon n="play" size={16} />Start stretching</Btn>
    </main>
  );

  const step = list[idx], next = list[idx + 1];
  const togglePause = () => { if (left != null) { setEnd(Date.now() + left); setLeft(null); } else setLeft(Math.max(0, end - Date.now())); };
  return (
    <main className="screen runner">
      <div className="runner-top">
        <Btn small onClick={exit}><Icon n="x" size={16} />Exit</Btn>
        <div className="center"><b>{ROUTINES[routine].n}</b><span className="small muted num">{idx + 1} of {list.length}</span></div>
        <IconBtn n={S.settings.sound ? 'sound' : 'mute'} label={S.settings.sound ? 'Turn the timer sound off' : 'Turn the timer sound on'} onClick={() => update(s => { s.settings.sound = !s.settings.sound; })} />
      </div>
      <Bar value={idx} max={list.length} label="Stretches done" />
      <section className="card restcard stretchcard" aria-live="polite">
        <span className="eyebrow">{step.side || 'Hold'}</span>
        <h2 className="display">{step.s.n}</h2>
        <p className="display timer num" role="timer" aria-live="off">{hms(Math.max(0, Math.ceil(msLeft / 1000)))}</p>
        <Bar value={step.sec - msLeft / 1000} max={step.sec} label="Time in this stretch" />
        <DemoPlayer id={`stretch_${step.s.id}`} label={step.s.n} />
        <p>{step.s.cue}</p>
        <div className="grid3">
          <Btn onClick={() => goTo(Math.max(0, idx - 1))} disabled={idx === 0}>Back</Btn>
          <Btn onClick={togglePause}>{left != null ? 'Resume' : 'Pause'}</Btn>
          <Btn kind="pri" onClick={() => goTo(idx + 1)}>{next ? 'Next' : 'Finish'}</Btn>
        </div>
        {next && <p className="muted small">Up next: {next.s.n}{next.side ? `, ${next.side.toLowerCase()}` : ''}</p>}
      </section>
    </main>
  );
}
