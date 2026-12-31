import { useState } from 'react';
import { useS } from '../engine/store';
import { addDays, dowOf, fmt, todayStr, toStr, parseD } from '../engine/dates';
import { cardioName, cardioType, distText } from '../engine/stats';
import { doneSets, logSets } from '../engine/training';
import { exOf } from '../engine/library';
import { fmtW, hms, repsText } from '../engine/units';
import { findStretch } from '../engine/stretch';
import type { State } from '../engine/types';
import { IconBtn, Sheet } from './kit';

/** Every day with something on it: workouts, cardio and stretches. */
export function activeDays(S: State) {
  const days = new Map<string, { cal: boolean; weights: boolean; cardio: boolean; stretch: boolean }>();
  const at = (d: string) => days.get(d) || days.set(d, { cal: false, weights: false, cardio: false, stretch: false }).get(d)!;
  for (const l of S.weights || []) at(l.date).weights = true;
  for (const l of S.logs) if (logSets(l) > 0) at(l.date).cal = true;
  for (const r of S.running.runs) at(r.date).cardio = true;
  for (const d of S.stretch) at(d).stretch = true;
  return days;
}

const monthStart = (d: string) => d.slice(0, 8) + '01';
function addMonth(first: string, by: number) { const d = parseD(first); d.setMonth(d.getMonth() + by); return toStr(d); }
const WHAT = [['cal', 'Bodyweight'], ['weights', 'Weights'], ['cardio', 'Cardio']] as const;
const STRETCH = [['stretch', 'Stretch']] as const;
const CAL = [['cal', 'Bodyweight']] as const;

/** Training history a month at a time. `only` narrows it to stretches or to bodyweight workouts. Tap a day to see what was done. */
export function HistorySheet({ open, onClose, only }: { open: boolean; onClose: () => void; only?: 'stretch' | 'cal' }) {
  const stretch = only === 'stretch', cal = only === 'cal';
  const S = useS();
  const today = todayStr();
  const [month, setMonth] = useState(() => monthStart(today));
  const [pick, setPick] = useState(today);
  if (!open) return null;
  const days = activeDays(S), kinds = stretch ? STRETCH : cal ? CAL : WHAT;
  const counts = (d: string) => kinds.some(([k]) => days.get(d)?.[k]);
  const first = monthStart([...days.keys()].filter(counts).sort()[0] || today);
  const count = Math.round((parseD(addMonth(month, 1)).getTime() - parseD(month).getTime()) / 864e5);
  const cells = Array.from({ length: count }, (_, i) => addDays(month, i));
  const inMonth = cells.filter(counts).length;
  const move = (by: number) => { const m = addMonth(month, by); setMonth(m); setPick(m.slice(0, 7) === today.slice(0, 7) ? today : m); };
  const logs = S.logs.filter(l => l.date === pick && logSets(l) > 0), gym = cal ? [] : (S.weights || []).filter(l => l.date === pick), runs = cal ? [] : S.running.runs.filter(r => r.date === pick), stretched = S.stretch.includes(pick);
  const moves = S.stretchLog.filter(e => e.date === pick);
  return (
    <Sheet open onClose={onClose} title={stretch ? 'Stretch calendar' : cal ? 'Workout calendar' : 'Your history'}>
      <p className="muted small">{stretch ? 'Every day you stretched. Tap one to see what you did.' : cal ? 'Every day you did a bodyweight workout. Tap one to see your sets.' : 'A week counts toward your streak when you log at least one workout, gym session or cardio session.'}</p>
      <div className="row between calnav">
        <IconBtn n="back" label="Previous month" onClick={() => move(-1)} disabled={month <= first} />
        <span className="center"><b>{fmt(month, { month: 'long', year: 'numeric' })}</b><span className="small muted">{inMonth} {stretch ? 'stretch' : 'training'} {inMonth === 1 ? 'day' : 'days'}</span></span>
        <IconBtn n="chev" label="Next month" onClick={() => move(1)} disabled={month >= monthStart(today)} />
      </div>
      <div className="cal">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <span key={i} className="calh" aria-hidden="true">{d}</span>)}
        {Array.from({ length: dowOf(month) }, (_, i) => <span key={`pad${i}`} />)}
        {cells.map(d => {
          const a = days.get(d), done = kinds.filter(([k]) => a?.[k]);
          return (
            <button key={d} type="button" disabled={d > today} aria-pressed={d === pick} onClick={() => setPick(d)}
              className={`calday${counts(d) ? ' trained' : ''}${d === today ? ' today' : ''}`}
              aria-label={`${fmt(d, { month: 'long', day: 'numeric' })}: ${done.map(x => x[1]).join(', ') || 'nothing logged'}`}>
              <span className="num">{+d.slice(8)}</span>
              <i aria-hidden="true">{done.map(([k]) => <em key={k} className={`dot-${k}`} />)}</i>
            </button>
          );
        })}
      </div>
      {!only && <ul className="calkey small muted">{kinds.map(([k, label]) => <li key={k}><em className={`dot-${k}`} />{label}</li>)}</ul>}
      <section className="calinfo" aria-live="polite">
        <h3>{fmt(pick, { weekday: 'long', month: 'long', day: 'numeric' })}</h3>
        {!stretch && logs.map(l => (
          <div key={l.id} className="line">
            <b>{l.title || 'Workout'}</b>
            {l.entries.filter(e => doneSets(e).length).map((e, i) => (
              <span key={i} className="small muted">{exOf(S, e.exId).n}: {doneSets(e).map(s => (s.reps != null && s.reps !== '' ? repsText(s.reps) : s.sec ? `${s.sec} s` : 'done')).join(', ')}</span>
            ))}
          </div>
        ))}
        {!stretch && gym.map(l => (
          <div key={l.id} className="line">
            <b>{l.title}</b>
            {l.entries.map(e => <span key={e.id} className="small muted">{e.name}: {e.sets.map(s => [s.reps != null ? repsText(s.reps) : '', s.kg != null ? fmtW(s.kg, S.settings.units) : ''].filter(Boolean).join(' × ')).join(', ')}</span>)}
          </div>
        ))}
        {!stretch && runs.map(r => <div key={r.id} className="line"><b>{cardioName(r)}</b><span className="small muted">{[r.km ? distText(cardioType(r), r.km, S.settings.units) : '', r.sec ? hms(r.sec) : ''].filter(Boolean).join(' · ')}</span></div>)}
        {stretch && stretched && <div className="line"><b>Stretched</b>
          {moves.map((e, i) => <span key={i} className="small muted">{findStretch(e.id, S.myStretches)?.n || 'Stretch'}: {e.reps ? `${e.sets} × ${repsText(e.reps)}` : `${e.sets} × ${e.sec} s`}{e.kg ? `, ${fmtW(e.kg, S.settings.units)}` : ''}</span>)}
        </div>}
        {(stretch ? !stretched : !logs.length && !gym.length && !runs.length) && <p className="muted small">Nothing logged.</p>}
      </section>
    </Sheet>
  );
}
