import { useState } from 'react';
import { useS } from '../engine/store';
import { addDays, dowOf, fmt, todayStr, toStr, parseD } from '../engine/dates';
import { cardioName, cardioType, distText, weeklyStreak } from '../engine/stats';
import { doneSets, logSets } from '../engine/training';
import { exOf } from '../engine/library';
import { hms } from '../engine/units';
import type { State } from '../engine/types';
import { IconBtn, Sheet } from './kit';

/** Every day with something on it: workouts, cardio and stretches. */
export function activeDays(S: State) {
  const days = new Map<string, { cal: boolean; cardio: boolean; stretch: boolean }>();
  const at = (d: string) => days.get(d) || days.set(d, { cal: false, cardio: false, stretch: false }).get(d)!;
  for (const l of S.logs) if (logSets(l) > 0) at(l.date).cal = true;
  for (const r of S.running.runs) at(r.date).cardio = true;
  for (const d of S.stretch) at(d).stretch = true;
  return days;
}

const monthStart = (d: string) => d.slice(0, 8) + '01';
function addMonth(first: string, by: number) { const d = parseD(first); d.setMonth(d.getMonth() + by); return toStr(d); }
const WHAT = [['cal', 'Calisthenics'], ['cardio', 'Cardio'], ['stretch', 'Stretch']] as const;

/** The whole training history, a month at a time. Tap a day to see what was done. */
export function HistorySheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const S = useS();
  const today = todayStr();
  const [month, setMonth] = useState(() => monthStart(today));
  const [pick, setPick] = useState(today);
  if (!open) return null;
  const days = activeDays(S);
  const first = monthStart([...days.keys()].sort()[0] || today);
  const count = Math.round((parseD(addMonth(month, 1)).getTime() - parseD(month).getTime()) / 864e5);
  const cells = Array.from({ length: count }, (_, i) => addDays(month, i));
  const workouts = S.logs.filter(l => logSets(l) > 0).length + S.running.runs.length;
  const inMonth = cells.filter(d => days.get(d)?.cal || days.get(d)?.cardio).length;
  const move = (by: number) => { const m = addMonth(month, by); setMonth(m); setPick(m.slice(0, 7) === today.slice(0, 7) ? today : m); };
  const logs = S.logs.filter(l => l.date === pick && logSets(l) > 0), runs = S.running.runs.filter(r => r.date === pick), stretched = S.stretch.includes(pick);
  const streak = weeklyStreak(S);
  return (
    <Sheet open onClose={onClose} title="Your history">
      <p className="muted small">{streak} week streak · {workouts} {workouts === 1 ? 'workout' : 'workouts'} in total. A week counts when you log at least one workout or cardio session.</p>
      <div className="row between calnav">
        <IconBtn n="back" label="Previous month" onClick={() => move(-1)} disabled={month <= first} />
        <span className="center"><b>{fmt(month, { month: 'long', year: 'numeric' })}</b><span className="small muted">{inMonth} training {inMonth === 1 ? 'day' : 'days'}</span></span>
        <IconBtn n="chev" label="Next month" onClick={() => move(1)} disabled={month >= monthStart(today)} />
      </div>
      <div className="cal">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <span key={i} className="calh" aria-hidden="true">{d}</span>)}
        {Array.from({ length: dowOf(month) }, (_, i) => <span key={`pad${i}`} />)}
        {cells.map(d => {
          const a = days.get(d), done = WHAT.filter(([k]) => a?.[k]);
          return (
            <button key={d} type="button" disabled={d > today} aria-pressed={d === pick} onClick={() => setPick(d)}
              className={`calday${a?.cal || a?.cardio ? ' trained' : ''}${d === today ? ' today' : ''}`}
              aria-label={`${fmt(d, { month: 'long', day: 'numeric' })}: ${done.map(x => x[1]).join(', ') || 'nothing logged'}`}>
              <span className="num">{+d.slice(8)}</span>
              <i aria-hidden="true">{done.map(([k]) => <em key={k} className={`dot-${k}`} />)}</i>
            </button>
          );
        })}
      </div>
      <ul className="calkey small muted">{WHAT.map(([k, label]) => <li key={k}><em className={`dot-${k}`} />{label}</li>)}</ul>
      <section className="calinfo" aria-live="polite">
        <h3>{fmt(pick, { weekday: 'long', month: 'long', day: 'numeric' })}</h3>
        {logs.map(l => (
          <div key={l.id} className="line">
            <b>{l.title || 'Workout'}</b>
            {l.entries.filter(e => doneSets(e).length).map((e, i) => (
              <span key={i} className="small muted">{exOf(S, e.exId).n}: {doneSets(e).map(s => (s.reps != null && s.reps !== '' ? `${s.reps} reps` : s.sec ? `${s.sec} s` : 'done')).join(', ')}</span>
            ))}
          </div>
        ))}
        {runs.map(r => <div key={r.id} className="line"><b>{cardioName(r)}</b><span className="small muted">{[r.km ? distText(cardioType(r), r.km, S.settings.units) : '', r.sec ? hms(r.sec) : ''].filter(Boolean).join(' · ')}</span></div>)}
        {stretched && <div className="line"><b>Stretch</b></div>}
        {!logs.length && !runs.length && !stretched && <p className="muted small">Nothing logged.</p>}
      </section>
    </Sheet>
  );
}
