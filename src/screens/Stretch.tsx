import { useCallback, useEffect, useState } from 'react';
import { data, restore, update, useS } from '../engine/store';
import { ROUTINES, STRETCHES, doseOf, findStretch, minutesOf, routineOf, steps, stretchStreak, type RoutineId } from '../engine/stretch';
import { todayStr, uid } from '../engine/dates';
import { hms } from '../engine/units';
import { xpOf } from '../engine/xp';
import { Bar, Btn, Header, Icon, IconBtn, Seg, go, useNow } from '../ui/kit';
import { toast } from '../ui/toast';
import { stretchDemo } from '../engine/demo';
import { DemoPlayer, Thumb } from '../ui/Demo';
import { confetti } from '../ui/confetti';
import { beep } from './Workout';
import { RoutineSheet } from './RoutineSheet';

/** Marks today as a stretch day. Returns the XP that earned. */
export function markStretched(): number {
  const t = todayStr(), before = xpOf(data.get().S);
  update(s => { if (!s.stretch.includes(t)) s.stretch = [...s.stretch, t].sort().slice(-400); });
  return xpOf(data.get().S) - before;
}

/** A stretch's picture, or a plain icon for the person's own when its name doesn't say what it is. */
export const StretchPic = ({ id, n }: { id: string; n: string }) => { const d = stretchDemo(id, n); return d ? <Thumb id={d.id} /> : <span className="thumb own" aria-hidden="true"><Icon n="stretch" size={24} /></span>; };

function StretchList({ ids }: { ids: string[] }) {
  const S = useS();
  return (
    <ol className="stretchlist">
      {ids.map((id, i) => { const s = findStretch(id, S.myStretches); return s && (
        <li key={`${id}-${i}`}><StretchPic id={id} n={s.n} /><b className="grow">{s.n}</b><span className="muted small num">{doseOf(s)}</span></li>
      ); })}
    </ol>
  );
}

/** The stretching section: the person's own routines, then the daily ones. */
export default function StretchHome() {
  const S = useS();
  const [routine, setRoutine] = useState<RoutineId>('full');
  const [edit, setEdit] = useState<string | null>(null); // routine id, or 'new'
  const close = useCallback(() => setEdit(null), []);
  const streak = stretchStreak(S), done = S.stretch.includes(todayStr());
  const start = (id: string) => go(`/stretch/${id}`);
  const remove = (id: string) => { const prev = update(s => { s.myRoutines = s.myRoutines.filter(r => r.id !== id); }); toast('Routine deleted.', { undo: () => restore(prev) }); };
  return (
    <main className="screen stretch">
      <Header title="Stretch" sub={done ? `Done for today${streak > 1 ? `. ${streak} days in a row.` : '.'}` : streak ? `${streak}-day streak. Keep it going.` : 'Loosen up, or follow the plan you were given.'} />
      <div className="row between"><h2>My routines</h2>{S.myRoutines.length > 0 && <Btn small onClick={() => setEdit('new')}><Icon n="plus" size={16} />New routine</Btn>}</div>
      {!S.myRoutines.length && <section className="card">
        <p className="muted">Got stretches from a trainer or physical therapist? Add them here with your own times or reps.</p>
        <Btn kind="pri" block onClick={() => setEdit('new')}><Icon n="plus" size={16} />New routine</Btn>
      </section>}
      {S.myRoutines.map(r => {
        const count = steps(r.id, S.myRoutines, S.myStretches).length;
        return (
          <section key={r.id} className="card routine" aria-label={r.n}>
            <div className="row between"><div className="grow"><h3>{r.n}</h3><p className="small muted">{count ? `${r.ids.length} ${r.ids.length === 1 ? 'stretch' : 'stretches'} · about ${minutesOf(r.id, S.myRoutines, S.myStretches)} min` : 'No stretches yet'}</p></div>
              <IconBtn n="edit" label={`Edit ${r.n}`} onClick={() => setEdit(r.id)} /><IconBtn n="trash" label={`Delete ${r.n}`} onClick={() => remove(r.id)} /></div>
            <StretchList ids={r.ids} />
            <Btn kind="pri" block disabled={!count} onClick={() => start(r.id)}><Icon n="play" size={16} />Start {r.n}</Btn>
          </section>
        );
      })}
      <h2>Daily stretch</h2>
      <section className="card">
        <Seg label="Routine" value={routine} onChange={setRoutine} options={[['full', `Full · ${minutesOf('full')} min`], ['quick', `Quick · ${minutesOf('quick')} min`]]} />
        <Btn kind="pri" block onClick={() => start(routine)}><Icon n="play" size={16} />Start stretching</Btn>
        <StretchList ids={ROUTINES[routine].ids.filter(id => STRETCHES.some(s => s.id === id))} />
      </section>
      {edit && <RoutineSheet id={edit === 'new' ? null : edit} newId={`r_${uid()}`} onClose={close} />}
    </main>
  );
}

/** Guided routine: each step runs on a timer and moves on by itself. Steps counted in reps wait for a tap. */
export function StretchRun({ id }: { id: string }) {
  const S = useS();
  const list = steps(id, S.myRoutines, S.myStretches);
  const name = routineOf(id, S.myRoutines)?.n || 'Stretch';
  const [idx, setIdx] = useState(0); // list.length: finished
  const [end, setEnd] = useState(() => Date.now() + (list[0]?.sec || 0) * 1000);
  const [left, setLeft] = useState<number | null>(null); // ms left while paused
  const [gained, setGained] = useState(0);
  const running = idx < list.length;
  const step = list[idx];
  const timed = !!step && !step.reps;
  const now = useNow(running && timed && left == null);
  const msLeft = left ?? end - now;

  const goTo = (i: number) => {
    if (i >= list.length) { setGained(markStretched()); confetti(110); setIdx(list.length); return; }
    setIdx(i); setEnd(Date.now() + list[i].sec * 1000); setLeft(null);
  };
  useEffect(() => {
    if (!running || !timed || left != null || msLeft > 0) return;
    if (S.settings.vibrate && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(150);
    if (S.settings.sound) beep();
    goTo(idx + 1);
  }, [msLeft, running, left]);

  const exit = () => {
    // Most of the routine counts as a stretch day.
    if (idx >= list.length / 2) { markStretched(); toast('Stretch saved for today.'); }
    go('/stretch');
  };

  if (!list.length) return <main className="screen runner"><section className="card"><p>That routine has no stretches.</p><Btn block onClick={() => go('/stretch')}>Back to Stretch</Btn></section></main>;
  if (!running) return (
    <main className="screen runner">
      <section className="hero done">
        <span className="tag">Stretch done{gained > 0 ? ` · +${gained} XP` : ''}</span>
        <h2 className="display">Nice and loose</h2>
        <p>{stretchStreak(S) > 1 ? `${stretchStreak(S)} days in a row.` : 'Come back tomorrow to start a streak.'}</p>
        <Btn kind="pri" block onClick={() => go('/')}>Back to Home</Btn>
      </section>
    </main>
  );

  const next = list[idx + 1];
  const demo = stretchDemo(step.s.id, step.s.n);
  const togglePause = () => { if (left != null) { setEnd(Date.now() + left); setLeft(null); } else setLeft(Math.max(0, end - Date.now())); };
  return (
    <main className="screen runner">
      <div className="runner-top">
        <Btn small onClick={exit}><Icon n="x" size={16} />Exit</Btn>
        <div className="center"><b>{name}</b><span className="small muted num">{idx + 1} of {list.length}</span></div>
        <IconBtn n={S.settings.sound ? 'sound' : 'mute'} label={S.settings.sound ? 'Turn the timer sound off' : 'Turn the timer sound on'} onClick={() => update(s => { s.settings.sound = !s.settings.sound; })} />
      </div>
      <Bar value={idx} max={list.length} label="Stretches done" />
      <section className="card restcard stretchcard" aria-live="polite">
        <span className="eyebrow">{[step.side || (step.reps ? 'Reps' : 'Hold'), step.round].filter(Boolean).join(' · ')}</span>
        <h2 className="display">{step.s.n}</h2>
        {timed ? <>
          <p className="display timer num" role="timer" aria-live="off">{hms(Math.max(0, Math.ceil(msLeft / 1000)))}</p>
          <Bar value={step.sec - msLeft / 1000} max={step.sec} label="Time in this stretch" />
        </> : <p className="display timer num">{step.reps} reps</p>}
        {demo && <DemoPlayer key={demo.id} id={demo.id} label={demo.exact ? step.s.n : undefined} similar={demo.exact ? undefined : 'stretch'} />}
        {step.s.cue && <p>{step.s.cue}</p>}
        <div className="grid3">
          <Btn onClick={() => goTo(Math.max(0, idx - 1))} disabled={idx === 0}>Back</Btn>
          {timed ? <Btn onClick={togglePause}>{left != null ? 'Resume' : 'Pause'}</Btn> : <span />}
          <Btn kind="pri" onClick={() => goTo(idx + 1)}>{next ? 'Next' : 'Finish'}</Btn>
        </div>
        {next && <p className="muted small">Up next: {next.s.n}{next.side ? `, ${next.side.toLowerCase()}` : ''}</p>}
      </section>
    </main>
  );
}
