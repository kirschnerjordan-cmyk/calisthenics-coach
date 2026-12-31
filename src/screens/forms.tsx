import { ask, riskOfSkill } from '../engine/waivers';
import { useState, type FormEvent, type ReactNode } from 'react';
import { update, useS } from '../engine/store';
import { setWeight } from '../engine/edit';
import { CATS, skillDef, skillsByDifficulty } from '../engine/library';
import { finished, nextSkill, skillTree } from '../engine/training';
import { applyBaseline, asked, type Answers } from '../engine/baseline';
import { todayStr } from '../engine/dates';
import { check, num } from '../engine/validate';
import { dIn, dOut, fromFtIn, ftIn, hms, parseHMS, r1, unitKm, wIn, wOut } from '../engine/units';
import { Btn, Choice, DayPicker, Field, Seg, Toggle } from '../ui/kit';
import type { State, Units } from '../engine/types';

// The profile questions. First-time setup and Profile both use these same forms, so nothing is asked twice.
interface FormProps { submit: string; onDone: () => void; extra?: ReactNode }
const Actions = ({ submit, extra }: { submit: string; extra?: ReactNode }) => <div className="actions">{extra}<Btn kind="pri" block type="submit">{submit}</Btn></div>;

/** The headline skills offered first. Every other skill is one tap away. */
export const HEADLINE = ['pullup', 'muscleup', 'frontlever', 'planche', 'handstand', 'lsit', 'hspu'];

/** What a goal is called. The pull-up path is "First strict pull-up" until that step is done. */
export function goalName(S: State, k: string): string {
  if (k === 'pullup' && skillTree(S, k).nodes[5]?.status !== 'done') return 'First strict pull-up';
  return skillDef(S, k)?.n || k;
}
/** Running is on from the start unless the person turns it off. Older saves count as on when they have running goals, runs or cardio days. */
export const runningOn = (S: State) => S.runOn ?? (!S.setupDone || !!(S.running.goalKm || S.running.goal1kSec || S.running.runs.length || S.cardioDays.length));

export function AboutForm({ submit, onDone, extra }: FormProps) {
  const S = useS();
  const [u, setU] = useState<Units>(S.settings.units);
  const [name, setName] = useState(S.profile.name);
  const [w, setW] = useState(S.profile.weightKg ? String(wOut(S.profile.weightKg, u)) : '');
  const cm0 = S.profile.heightCm, fi0 = cm0 ? ftIn(cm0) : null;
  const [cm, setCm] = useState(cm0 ? String(r1(cm0)) : '');
  const [ft, setFt] = useState(fi0 ? String(fi0.ft) : ''), [inch, setInch] = useState(fi0 ? String(fi0.inch) : '');
  const [touched, setTouched] = useState({ w: false, h: false });
  const [errs, setErrs] = useState<{ w?: string | null; h?: string | null }>({});
  const optional = S.setupDone && !S.profile.weightKg; // other details can be changed without giving one
  const kg = num(w) == null ? null : wIn(num(w)!, u);
  const height = (units: Units): number | null | undefined => {
    if (units.h === 'cm') return cm.trim() ? num(cm) ?? NaN : null;
    if (!ft.trim() && !inch.trim()) return null;
    const f = num(ft), i = inch.trim() ? num(inch) : 0;
    return f == null || i == null || i >= 12 || i < 0 ? NaN : fromFtIn(f, i);
  };
  // Switching units converts what is already typed.
  const unitW = (x: Units['w']) => { const n = { ...u, w: x }; if (kg != null) setW(String(wOut(kg, n))); setU(n); };
  const unitH = (x: Units['h']) => {
    const h = height(u);
    if (h && isFinite(h)) { if (x === 'cm') setCm(String(r1(h))); else { const f = ftIn(h); setFt(String(f.ft)); setInch(String(f.inch)); } }
    setU({ ...u, h: x });
  };
  const save = (e: FormEvent) => {
    e.preventDefault();
    const h = height(u);
    const bad = { w: optional && !w.trim() ? null : check('weightKg', kg, u), h: h == null ? null : isNaN(h) ? (u.h === 'ft' ? 'Enter feet, and inches from 0 to 11.' : 'Enter a number for height.') : check('heightCm', h, u) };
    setErrs(bad);
    if (bad.w || bad.h) return;
    update(s => {
      s.profile.name = name.trim().slice(0, 40);
      s.settings.units = { ...u };
      if (touched.h || !s.profile.heightCm) s.profile.heightCm = h ?? null;
      if (kg != null && (touched.w || !s.bw.length)) setWeight(s, todayStr(), kg);
    });
    onDone();
  };
  return (
    <form onSubmit={save} noValidate>
      <Field label="Name">{id => <input id={id} className="inp" autoComplete="given-name" maxLength={40} value={name} onChange={e => setName(e.target.value)} />}</Field>
      <Field label={`Body weight (${u.w})`} hint={optional ? 'not set' : undefined} error={errs.w}>{(id, d) => <div className="with-unit">
        <input id={id} aria-describedby={d} className="inp num" inputMode="decimal" value={w} onChange={e => { setW(e.target.value); setTouched({ ...touched, w: true }); }} />
        <Seg label="Weight unit" value={u.w} onChange={unitW} options={[['kg', 'kg'], ['lb', 'lb']]} />
      </div>}</Field>
      <Field label={u.h === 'cm' ? 'Height (cm)' : 'Height (feet and inches)'} hint="optional" error={errs.h}>{(id, d) => <div className="with-unit">
        {u.h === 'cm'
          ? <input id={id} aria-describedby={d} className="inp num" inputMode="decimal" value={cm} onChange={e => { setCm(e.target.value); setTouched({ ...touched, h: true }); }} />
          : <div className="ftin">
            <input id={id} aria-describedby={d} aria-label="Feet" placeholder="ft" className="inp num" inputMode="numeric" value={ft} onChange={e => { setFt(e.target.value); setTouched({ ...touched, h: true }); }} />
            <input aria-label="Inches" placeholder="in" className="inp num" inputMode="numeric" value={inch} onChange={e => { setInch(e.target.value); setTouched({ ...touched, h: true }); }} />
          </div>}
        <Seg label="Height unit" value={u.h} onChange={unitH} options={[['cm', 'cm'], ['ft', 'ft']]} />
      </div>}</Field>
      <Actions submit={submit} extra={extra} />
    </form>
  );
}

/** One short check of what someone can do today. Follow-up questions appear only when an answer makes them relevant. */
export function AbilityForm({ submit, onDone, extra }: FormProps) {
  const S = useS();
  const [a, setA] = useState<Answers>(S.baseline?.a || {});
  const save = (e: FormEvent) => { e.preventDefault(); update(s => applyBaseline(s, a)); onDone(); };
  return (
    <form onSubmit={save} noValidate>
      <p className="muted lead">Your best guess is fine. We use it to set your starting step for every skill.</p>
      {asked(a).map(q => <Choice key={q.id} label={q.q} hint={q.hint} value={a[q.id]} options={q.opts} onChange={v => setA({ ...a, [q.id]: v })} />)}
      <Actions submit={submit} extra={extra} />
    </form>
  );
}

/** Holds and checks the two running goals. Blank removes a goal. Goals are stored per kilometer whatever the unit. */
export function useRunGoals() {
  const S = useS();
  const [u, setU] = useState<Units>(S.settings.units);
  const show = (units: Units) => ({ dist: S.running.goalKm ? String(dOut(S.running.goalKm, units)) : '', time: S.running.goal1kSec ? hms(S.running.goal1kSec * unitKm(units)) : '' });
  const [dist, setDist] = useState(show(u).dist);
  const [time, setTime] = useState(show(u).time);
  const [errs, setErrs] = useState<{ km?: string | null; time?: string | null }>({});
  const swap = (d: Units['d']) => {
    const n = { ...u, d }, km = num(dist), t = parseHMS(time);
    if (km != null) setDist(String(dOut(dIn(km, u), n)));
    if (t) setTime(hms(t / unitKm(u) * unitKm(n)));
    setU(n);
  };
  const validate = () => {
    const km = num(dist) == null ? null : dIn(num(dist)!, u);
    const bad = { km: dist.trim() ? check('km', km, u) : null, time: time.trim() && !parseHMS(time) ? 'Enter a time like 6:00.' : null };
    setErrs(bad);
    return bad.km || bad.time ? null : { units: u, goalKm: dist.trim() ? km! : undefined, goal1kSec: time.trim() ? parseHMS(time)! / unitKm(u) : undefined };
  };
  const one = u.d === 'mi' ? '1 mile' : '1 km';
  const fields = <>
    <Seg label="Distance unit" value={u.d} onChange={swap} options={[['km', 'Kilometers'], ['mi', 'Miles']]} />
    <div className="grid2">
      <Field label={`Run distance goal (${u.d})`} hint="optional" error={errs.km}>{(id, d) => <input id={id} aria-describedby={d} className="inp num" inputMode="decimal" placeholder={u.d === 'mi' ? '3' : '5'} value={dist} onChange={e => setDist(e.target.value)} />}</Field>
      <Field label={`${one} time goal (min:sec)`} hint="optional" error={errs.time}>{(id, d) => <input id={id} aria-describedby={d} className="inp num" inputMode="numeric" placeholder={u.d === 'mi' ? '9:00' : '6:00'} value={time} onChange={e => setTime(e.target.value)} />}</Field>
    </div>
  </>;
  return { fields, validate };
}

export function RunGoalsForm({ submit, onDone }: FormProps) {
  const goals = useRunGoals();
  const save = (e: FormEvent) => {
    e.preventDefault();
    const g = goals.validate(); if (!g) return;
    update(s => { s.settings.units = { ...s.settings.units, d: g.units.d }; s.running.goalKm = g.goalKm; s.running.goal1kSec = g.goal1kSec; if (g.goalKm || g.goal1kSec) s.runOn = true; });
    onDone();
  };
  return <form onSubmit={save} noValidate>{goals.fields}<Actions submit={submit} /></form>;
}

export function GoalsForm({ submit, onDone, extra }: FormProps) {
  const S = useS();
  const all = skillsByDifficulty(S);
  const [picked, setPicked] = useState<string[]>(S.skillOrder.length ? S.skillOrder.filter(k => skillDef(S, k)) : []); // the first one tapped is the main goal
  const [showAll, setShowAll] = useState(false);
  const [run, setRun] = useState(S.setupDone ? runningOn(S) : S.runOn ?? true);
  const [err, setErr] = useState('');
  const goals = useRunGoals();
  const start = useState(picked)[0];
  const first = all.filter(k => HEADLINE.includes(k) || start.includes(k) || picked.includes(k));
  const chip = (k: string) => <button key={k} type="button" className={`chip${picked.includes(k) ? ' on' : ''}`} aria-pressed={picked.includes(k)} onClick={() => toggle(k)}>{goalName(S, k)}</button>;
  const toggle = (k: string) => { setErr(''); if (picked.includes(k)) setPicked(picked.filter(x => x !== k)); else ask(riskOfSkill(S, k), () => setPicked(p => (p.includes(k) ? p : [...p, k]))); };
  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!picked.length) { setErr('Pick at least one skill.'); return; }
    const g = run ? goals.validate() : { units: null, goalKm: undefined, goal1kSec: undefined }; if (!g) return;
    update(s => {
      s.skillOrder = [...picked]; s.runOn = run;
      s.running.goalKm = g.goalKm; s.running.goal1kSec = g.goal1kSec;
      if (g.units) s.settings.units = { ...s.settings.units, d: g.units.d };
      if (!run && !s.setupDone) s.cardioDays = [];
    });
    onDone();
  };
  return (
    <form onSubmit={save} noValidate>
      <div className="field">
        <span className="lbl" id="lt">Skills you want to learn<span className="hint"> · pick as many as you like</span></span>
        <div className="chips" role="group" aria-labelledby="lt">
          {first.map(chip)}
          {!showAll && <button type="button" className="chip more" onClick={() => setShowAll(true)}>Show all skills</button>}
        </div>
        {showAll && CATS.map(c => { const list = all.filter(k => skillDef(S, k)?.cat === c.id && !first.includes(k)); return (
          <details key={c.id} className="goalcat"><summary>{c.n}<span className="count">{list.length}</span></summary><div className="chips" role="group" aria-label={c.n}>{list.map(chip)}</div></details>
        ); })}
        {err && <p className="err" role="alert">{err}</p>}
      </div>
      {picked.filter(k => finished(S, k)).map(k => { const n = nextSkill({ ...S, skillOrder: picked }, k); return (
        <div key={k} className="card">
          <b>{goalName(S, k)}<span className="tagx current">Maintain</span></b>
          <p className="small muted">You can already do every step. Your plan keeps it up{n ? ', and this is a related skill to learn next:' : '.'}</p>
          {n && <div className="chips"><button type="button" className="chip" onClick={() => toggle(n)}>Add {goalName(S, n)}</button></div>}
        </div>
      ); })}
      {picked.length > 1 && <Choice label="Which one matters most?" hint="your main goal, trained first each week" value={picked[0]} options={picked.map(k => [k, goalName(S, k)] as [string, string])} onChange={k => setPicked([k, ...picked.filter(x => x !== k)])} />}
      <div className="card runbox">
        <Toggle label="Add running" on={run} onChange={setRun} />
        {run ? goals.fields : <p className="small muted">Off. You can turn it on any time in Profile.</p>}
      </div>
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
      <DayPicker label="Bodyweight training days" value={cal} onChange={setCal} />
      {(S.setupDone || runningOn(S)) && <DayPicker label={S.setupDone ? 'Cardio days' : 'Running days'} value={cardio} onChange={setCardio} />}
      <p className="small muted">These sessions take 10 to 15 minutes. If you also lift, keep them off your gym days.</p>
      <Actions submit={submit} extra={extra} />
    </form>
  );
}
