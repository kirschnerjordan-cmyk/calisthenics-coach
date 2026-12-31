import { useState } from 'react';
import { ask, riskOfEx } from '../engine/waivers';
import { restore, startWorkout, update, useS } from '../engine/store';
import { CATS, exOf, type Cat } from '../engine/library';
import { MAX_ITEMS, MAX_WORKOUTS, addToWorkout, daysOf, deleteWorkout, exercisesByCat, findExercises, myWorkouts, picksOf, saveWorkout, startPick, type Pick } from '../engine/myworkouts';
import { eachOf } from '../engine/sides';
import { toast } from '../ui/toast';
import { Btn, DayPicker, Empty, Field, Header, Icon, IconBtn, Sheet, dayList, go } from '../ui/kit';
import { HowToSheet, Thumb, hasDemo } from '../ui/Demo';
import type { State } from '../engine/types';

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
/** The exercise's picture, or a plain tile for the few moves that have no video yet. */
const Pic = ({ id, onOpen }: { id: string | undefined; onOpen?: () => void }) => (hasDemo(id) ? <Thumb id={id} onOpen={onOpen} /> : <span className="thumb own" aria-hidden="true"><Icon n="home" /></span>);
const unitOf = (S: State, id: string) => (exOf(S, id).t === 'time' ? 's' : 'reps');

/** A small − number + control. Several can sit on one screen. */
function Count({ label, value, min, max, step = 1, unit, onChange }: { label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (v: number) => void }) {
  const set = (v: number) => onChange(Math.min(max, Math.max(min, v)));
  return (
    <div className="count" role="group" aria-label={label}>
      <button type="button" aria-label={`Less: ${label}`} disabled={value <= min} onClick={() => set(value - step)}><Icon n="minus" size={16} /></button>
      <span className="num"><b>{value}</b>{unit ? ` ${unit}` : ''}</span>
      <button type="button" aria-label={`More: ${label}`} disabled={value >= max} onClick={() => set(value + step)}><Icon n="plus" size={16} /></button>
    </div>
  );
}

/** Pick exercises from any section, or search all of them. */
function PickSheet({ chosen, onToggle, onClose }: { chosen: string[]; onToggle: (id: string) => void; onClose: () => void }) {
  const S = useS();
  const [cat, setCat] = useState<Cat>('push');
  const [q, setQ] = useState('');
  const [how, setHow] = useState<string | null>(null);
  const [shown, setShown] = useState(30);
  const found = q.trim() ? findExercises(q) : null;
  const list = found || exercisesByCat()[cat];
  const full = chosen.length >= MAX_ITEMS;
  return (
    <Sheet open onClose={onClose} title="Add exercises">
      <div className="searchbox">
        <Icon n="search" />
        <input className="inp" type="search" aria-label="Search exercises" placeholder="Search exercises" autoComplete="off" maxLength={40} value={q} onChange={e => { setQ(e.target.value); setShown(30); }} />
      </div>
      {!found && <div className="chips pickcats" role="radiogroup" aria-label="Section">
        {CATS.map(c => <button key={c.id} type="button" role="radio" aria-checked={c.id === cat} className={`chip${c.id === cat ? ' on' : ''}`} onClick={() => { setCat(c.id); setShown(30); }}>{c.n}</button>)}
      </div>}
      {full && <p className="note info">A workout holds up to {MAX_ITEMS} exercises. Remove one to add another.</p>}
      {list.length ? <ul className="list liftlist">
        {list.slice(0, shown).map(id => { const on = chosen.includes(id), n = exOf(S, id).n; return (
          <li key={id} className="liftrow">
            <Pic id={id} onOpen={() => setHow(id)} />
            <button type="button" className="liftpick" aria-pressed={on} disabled={!on && full} onClick={() => onToggle(id)}>
              <span className="grow"><b>{n}</b><span className="small muted">{on ? 'In this workout' : 'Tap to add'}</span></span><Icon n={on ? 'check' : 'plus'} size={16} />
            </button>
          </li>
        ); })}
      </ul> : <div className="card"><Empty text={`No exercise called “${q.trim()}”.`} /></div>}
      {list.length > shown && <Btn block onClick={() => setShown(shown + 30)}>Show more</Btn>}
      <Btn kind="pri" block onClick={onClose}>Done{chosen.length ? ` · ${plural(chosen.length, 'exercise')}` : ''}</Btn>
      <HowToSheet id={how} onClose={() => setHow(null)} />
    </Sheet>
  );
}

/** Build a workout from any exercises, or change one. */
export default function Build({ id }: { id: string | null }) {
  const S = useS();
  const was = id && S.sessions[id]?.mine ? S.sessions[id] : null;
  const [name, setName] = useState(was?.n || '');
  const [picks, setPicks] = useState<Pick[]>(() => (was ? picksOf(S, id!) : []));
  const [days, setDays] = useState<number[]>(() => (was ? daysOf(S, id!) : []));
  const [picking, setPicking] = useState(false);
  const [how, setHow] = useState<string | null>(null);
  const [err, setErr] = useState('');
  if (id && !was) return <main className="screen"><Header title="My workout" back={() => go('/')} /><Empty text="That workout no longer exists." action="Back to Home" onAction={() => go('/')} /></main>;
  const change = (i: number, p: Partial<Pick>) => setPicks(list => list.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const move = (i: number, by: number) => setPicks(list => { const out = [...list]; [out[i], out[i + by]] = [out[i + by], out[i]]; return out; });
  const toggle = (ex: string) => { setErr(''); ask(picks.some(p => p.exId === ex) ? [] : riskOfEx(ex), () => setPicks(list => (list.some(p => p.exId === ex) ? list.filter(p => p.exId !== ex) : list.length >= MAX_ITEMS ? list : [...list, startPick(S, ex)]))); };
  // Days already given to another of the person's workouts.
  const taken = days.filter(d => S.myDays[String(d)] && S.myDays[String(d)] !== id).map(d => S.sessions[S.myDays[String(d)]]?.n).filter(Boolean);
  const save = (start: boolean) => {
    if (!picks.length) { setErr('Add at least one exercise.'); return; }
    let key = '';
    update(s => { key = saveWorkout(s, id, name, picks, days); });
    if (start) { startWorkout(key); go('/workout'); } else { toast(was ? 'Workout saved.' : 'Workout added to My workouts.'); go('/'); }
  };
  const remove = () => { const prev = update(s => deleteWorkout(s, id!)); toast(`${was!.n} deleted.`, { undo: () => restore(prev) }); go('/'); };
  return (
    <main className="screen build">
      <Header title={was ? 'Edit workout' : 'Build a workout'} back={() => go('/')} sub="Pick exercises from any section and put them in your order." />
      <Field label="Workout name" hint="optional">{(fid, d) => <input id={fid} aria-describedby={d} className="inp" maxLength={40} placeholder="e.g. Day 1" value={name} onChange={e => setName(e.target.value)} />}</Field>
      <h2>Exercises<span className="count">{picks.length}</span></h2>
      {picks.length ? <ol className="buildlist">
        {picks.map((p, i) => { const n = exOf(S, p.exId).n, time = unitOf(S, p.exId) === 's'; return (
          <li key={p.exId} className="buildrow">
            <div className="row">
              <Pic id={p.exId} onOpen={() => setHow(p.exId)} />
              <b className="grow">{n}<span className="small muted">{eachOf(p.exId).trim()}</span></b>
              <IconBtn n="up" label={`Move ${n} up`} disabled={i === 0} onClick={() => move(i, -1)} />
              <IconBtn n="x" label={`Remove ${n}`} onClick={() => setPicks(picks.filter((_, j) => j !== i))} />
            </div>
            <div className="row counts">
              <Count label={`Sets of ${n}`} value={p.sets} min={1} max={10} unit={p.sets === 1 ? 'set' : 'sets'} onChange={sets => change(i, { sets })} />
              <Count label={`${time ? 'Seconds' : 'Reps'} of ${n}`} value={p.target} min={time ? 5 : 1} max={time ? 600 : 200} step={time ? 5 : 1} unit={time ? 's' : p.target === 1 ? 'rep' : 'reps'} onChange={target => change(i, { target })} />
            </div>
          </li>
        ); })}
      </ol> : <div className="card"><Empty text="Nothing in this workout yet. Add push-ups from Push, pull-ups from Pull, or anything else you like." /></div>}
      <Btn block onClick={() => setPicking(true)} disabled={picks.length >= MAX_ITEMS}><Icon n="plus" />Add exercises</Btn>
      <DayPicker label="Do it on these days · optional" value={days} onChange={setDays} />
      <p className="small muted">{days.length ? `On ${dayList(days, '')} this workout shows on Home in place of the one from your plan.` : 'With no day picked, your plan stays as it is and you start this workout from Home whenever you like.'}{taken.length ? ` It takes the place of ${[...new Set(taken)].join(' and ')} on the days they share.` : ''}</p>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="actions col">
        <Btn kind="pri" block onClick={() => save(false)}>{was ? 'Save changes' : 'Save workout'}</Btn>
        <Btn block onClick={() => save(true)}>Save and start now</Btn>
        {was && <Btn kind="danger" block onClick={remove}>Delete this workout</Btn>}
      </div>
      {picking && <PickSheet chosen={picks.map(p => p.exId)} onToggle={toggle} onClose={() => setPicking(false)} />}
      <HowToSheet id={how} onClose={() => setHow(null)} />
    </main>
  );
}

/** Home: the person's own workouts, and the way to build one. The planned workouts stay the default. */
export function MyWorkouts() {
  const S = useS();
  const mine = myWorkouts(S);
  return (
    <section aria-label="My workouts">
      <h2>My workouts</h2>
      {mine.length > 0 && <ul className="list liftlist">
        {mine.map(k => { const ses = S.sessions[k], d = daysOf(S, k); return (
          <li key={k} className="liftrow">
            <Pic id={ses.items[0]?.exId} />
            <button type="button" className="liftpick" aria-label={`Start ${ses.n}`} onClick={() => { startWorkout(k); go('/workout'); }}>
              <span className="grow"><b>{ses.n}</b><span className="small muted">{plural(ses.items.length, 'exercise')}{d.length ? ` · ${dayList(d, '')}` : ''}</span></span><Icon n="play" size={16} />
            </button>
            <IconBtn n="edit" label={`Edit ${ses.n}`} onClick={() => go(`/build/${k}`)} />
          </li>
        ); })}
      </ul>}
      {!mine.length && <p className="small muted">Your plan picks your workouts for you. You can also build your own from any exercises.</p>}
      {mine.length < MAX_WORKOUTS && <Btn block onClick={() => go('/build')}><Icon n="plus" />Build a workout</Btn>}
    </section>
  );
}

/** From an exercise anywhere in the app: put it in one of your workouts, or start a new one with it. */
export function AddToWorkout({ exId, onClose }: { exId: string | null; onClose: () => void }) {
  const S = useS();
  if (!exId) return null;
  const mine = myWorkouts(S), n = exOf(S, exId).n;
  const add = (k: string) => { let ok = false; update(s => { ok = addToWorkout(s, k, exId); }); toast(ok ? `${n} added to ${S.sessions[k].n}.` : `${S.sessions[k].n} is full.`, { error: !ok }); onClose(); };
  const fresh = () => { let k = ''; update(s => { k = saveWorkout(s, null, '', [startPick(s, exId)], []); }); onClose(); go(`/build/${k}`); };
  return (
    <Sheet open onClose={onClose} title={`Add ${n} to a workout`}>
      <div className="actions col">
        {mine.map(k => { const has = S.sessions[k].items.some(i => i.exId === exId); return <Btn key={k} block disabled={has} onClick={() => add(k)}>{S.sessions[k].n}{has ? ' · already in it' : ''}</Btn>; })}
        {mine.length < MAX_WORKOUTS && <Btn kind="pri" block onClick={fresh}><Icon n="plus" />New workout with this</Btn>}
      </div>
    </Sheet>
  );
}
