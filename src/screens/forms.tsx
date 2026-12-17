import { useState, type FormEvent, type ReactNode } from 'react';
import { update, useS } from '../engine/store';
import { setWeight } from '../engine/edit';
import { skillDef, skillsByDifficulty } from '../engine/library';
import { markDone, skillTree } from '../engine/training';
import { todayStr } from '../engine/dates';
import { check, num } from '../engine/validate';
import { hms, parseHMS } from '../engine/units';
import { Btn, DayPicker, Field } from '../ui/kit';

// The profile questions. First-time setup and Profile both use these same forms, so nothing is asked twice.
interface FormProps { submit: string; onDone: () => void; extra?: ReactNode }
const Actions = ({ submit, extra }: { submit: string; extra?: ReactNode }) => <div className="actions">{extra}<Btn kind="pri" block type="submit">{submit}</Btn></div>;

/** The headline skills offered first. Every other skill is one tap away. */
export const HEADLINE = ['pullup', 'muscleup', 'frontlever', 'planche', 'handstand', 'lsit', 'hspu'];

export function AboutForm({ submit, onDone, extra }: FormProps) {
  const S = useS();
  const [name, setName] = useState(S.profile.name);
  const [kg, setKg] = useState(S.bw.length || S.setupDone ? String(S.profile.weightKg) : '');
  const [cm, setCm] = useState(S.profile.heightCm ? String(S.profile.heightCm) : '');
  const [errs, setErrs] = useState<{ kg?: string | null; cm?: string | null }>({});
  const save = (e: FormEvent) => {
    e.preventDefault();
    const bad = { kg: check('weightKg', num(kg)), cm: cm.trim() ? check('heightCm', num(cm)) : null };
    setErrs(bad);
    if (bad.kg || bad.cm) return;
    update(s => {
      s.profile.name = name.trim().slice(0, 40);
      s.profile.heightCm = cm.trim() ? num(cm) : null;
      if (num(kg) !== s.profile.weightKg || !s.bw.length) setWeight(s, todayStr(), num(kg)!);
    });
    onDone();
  };
  return (
    <form onSubmit={save} noValidate>
      <Field label="Name">{id => <input id={id} className="inp" autoComplete="given-name" maxLength={40} value={name} onChange={e => setName(e.target.value)} />}</Field>
      <Field label="Body weight (kg)" error={errs.kg}>{(id, d) => <input id={id} aria-describedby={d} className="inp num" inputMode="decimal" value={kg} onChange={e => setKg(e.target.value)} />}</Field>
      <Field label="Height (cm)" hint="optional" error={errs.cm}>{(id, d) => <input id={id} aria-describedby={d} className="inp num" inputMode="decimal" value={cm} onChange={e => setCm(e.target.value)} />}</Field>
      <Actions submit={submit} extra={extra} />
    </form>
  );
}

/** Starting level per skill. Levels below the chosen one are marked done. */
export function AbilityForm({ submit, onDone, extra }: FormProps) {
  const S = useS();
  const [lv, setLv] = useState<Record<string, number>>(() => Object.fromEntries(HEADLINE.map(k => { const t = skillTree(S, k); return [k, t.cur ? t.cur.i : t.total]; })));
  const save = (e: FormEvent) => {
    e.preventDefault();
    update(s => HEADLINE.forEach(k => skillTree(s, k).nodes.forEach(n => { if (n.i < lv[k] && n.status !== 'done') markDone(s, k, n.i, 'Set in setup'); })));
    onDone();
  };
  return (
    <form onSubmit={save} noValidate>
      {HEADLINE.map(k => {
        const def = skillDef(S, k)!;
        return (
          <Field key={k} label={def.n}>{id => (
            <select id={id} className="inp" value={lv[k]} onChange={e => setLv({ ...lv, [k]: +e.target.value })}>
              <option value={0}>None yet</option>
              {def.levels.map((l, i) => <option key={i} value={i + 1}>I can do: {l.n}</option>)}
            </select>
          )}</Field>
        );
      })}
      <Actions submit={submit} extra={extra} />
    </form>
  );
}

export function RunGoalFields({ km, setKm, time, setTime, errs }: { km: string; setKm: (v: string) => void; time: string; setTime: (v: string) => void; errs: { km?: string | null; time?: string | null } }) {
  return (
    <div className="grid2">
      <Field label="Run distance goal (km)" hint="optional" error={errs.km}>{(id, d) => <input id={id} aria-describedby={d} className="inp num" inputMode="decimal" placeholder="1" value={km} onChange={e => setKm(e.target.value)} />}</Field>
      <Field label="1 km time goal (min:sec)" hint="optional" error={errs.time}>{(id, d) => <input id={id} aria-describedby={d} className="inp num" inputMode="numeric" placeholder="6:00" value={time} onChange={e => setTime(e.target.value)} />}</Field>
    </div>
  );
}
/** Holds and checks the two running goals. Blank removes a goal. */
export function useRunGoals() {
  const S = useS();
  const [km, setKm] = useState(S.running.goalKm ? String(S.running.goalKm) : '');
  const [time, setTime] = useState(S.running.goal1kSec ? hms(S.running.goal1kSec) : '');
  const [errs, setErrs] = useState<{ km?: string | null; time?: string | null }>({});
  const validate = () => {
    const bad = { km: km.trim() ? check('km', num(km)) : null, time: time.trim() && !parseHMS(time) ? 'Enter a time like 6:00.' : null };
    setErrs(bad);
    return bad.km || bad.time ? null : { goalKm: km.trim() ? num(km)! : undefined, goal1kSec: time.trim() ? parseHMS(time)! : undefined };
  };
  return { fields: <RunGoalFields km={km} setKm={setKm} time={time} setTime={setTime} errs={errs} />, validate };
}

export function RunGoalsForm({ submit, onDone }: FormProps) {
  const goals = useRunGoals();
  const save = (e: FormEvent) => {
    e.preventDefault();
    const g = goals.validate(); if (!g) return;
    update(s => { s.running.goalKm = g.goalKm; s.running.goal1kSec = g.goal1kSec; });
    onDone();
  };
  return <form onSubmit={save} noValidate>{goals.fields}<Actions submit={submit} /></form>;
}

export function GoalsForm({ submit, onDone, extra }: FormProps) {
  const S = useS();
  const all = skillsByDifficulty(S);
  const [primary, setPrimary] = useState(S.skillOrder[0] || 'pullup');
  const [more, setMore] = useState<string[]>(S.skillOrder.slice(1));
  const [showAll, setShowAll] = useState(false);
  const goals = useRunGoals();
  const shown = (showAll ? all : all.filter(k => HEADLINE.includes(k) || more.includes(k))).filter(k => k !== primary);
  const save = (e: FormEvent) => {
    e.preventDefault();
    const g = goals.validate(); if (!g) return;
    update(s => { s.skillOrder = [primary, ...more.filter(k => k !== primary)]; s.running.goalKm = g.goalKm; s.running.goal1kSec = g.goal1kSec; });
    onDone();
  };
  return (
    <form onSubmit={save} noValidate>
      <Field label="Primary goal">{id => (
        <select id={id} className="inp" value={primary} onChange={e => setPrimary(e.target.value)}>
          {all.map(k => <option key={k} value={k}>{k === 'pullup' ? 'First strict pull-up' : skillDef(S, k)!.n}</option>)}
        </select>
      )}</Field>
      <div className="field">
        <span className="lbl" id="lt">Long-term skills<span className="hint"> · optional</span></span>
        <div className="chips" role="group" aria-labelledby="lt">
          {shown.map(k => {
            const on = more.includes(k);
            return <button key={k} type="button" className={`chip${on ? ' on' : ''}`} aria-pressed={on} onClick={() => setMore(on ? more.filter(x => x !== k) : [...more, k])}>{skillDef(S, k)!.n}</button>;
          })}
          {!showAll && <button type="button" className="chip" onClick={() => setShowAll(true)}>Show all skills</button>}
        </div>
      </div>
      {goals.fields}
      <Actions submit={submit} extra={extra} />
    </form>
  );
}

export function ScheduleForm({ submit, onDone, extra }: FormProps) {
  const S = useS();
  const [cal, setCal] = useState(S.calDays);
  const [cardio, setCardio] = useState(S.cardioDays);
  const save = (e: FormEvent) => {
    e.preventDefault();
    update(s => { s.calDays = cal; s.cardioDays = cardio; });
    onDone();
  };
  return (
    <form onSubmit={save} noValidate>
      <DayPicker label="Calisthenics days" value={cal} onChange={setCal} />
      <DayPicker label="Cardio days" value={cardio} onChange={setCardio} />
      <p className="small muted">Keep calisthenics off your gym days. Sessions take 10 to 15 minutes.</p>
      <Actions submit={submit} extra={extra} />
    </form>
  );
}
