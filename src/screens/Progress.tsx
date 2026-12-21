import { useState, type FormEvent } from 'react';
import { restore, update, useS } from '../engine/store';
import { deleteWeight, setWeight } from '../engine/edit';
import { fmtShort, isDate, todayStr } from '../engine/dates';
import { bestsBySkill, sessionsThisMonth, weeklyStreak, weightSeries } from '../engine/stats';
import { check, num } from '../engine/validate';
import { toast } from '../ui/toast';
import { Btn, Chart, Empty, Field, Header, IconBtn, Sheet, go } from '../ui/kit';

function WeighIn({ onClose }: { onClose: () => void }) {
  const [day, setDay] = useState(todayStr());
  const [kg, setKg] = useState('');
  const [errs, setErrs] = useState<{ day?: string | null; kg?: string | null }>({});
  const save = (e: FormEvent) => {
    e.preventDefault();
    const bad = { day: !isDate(day) || day > todayStr() ? 'Choose today or an earlier date.' : null, kg: check('weightKg', num(kg)) };
    setErrs(bad);
    if (bad.day || bad.kg) return;
    update(s => setWeight(s, day, num(kg)!));
    onClose();
  };
  return (
    <Sheet open onClose={onClose} title="Add a weigh-in">
      <form onSubmit={save} noValidate>
        <div className="grid2">
          <Field label="Date" error={errs.day}>{(id, d) => <input id={id} aria-describedby={d} className="inp" type="date" max={todayStr()} value={day} onChange={e => setDay(e.target.value)} />}</Field>
          <Field label="Body weight (kg)" error={errs.kg}>{(id, d) => <input id={id} aria-describedby={d} className="inp num" inputMode="decimal" value={kg} onChange={e => setKg(e.target.value)} />}</Field>
        </div>
        <Btn kind="pri" block type="submit">Save weigh-in</Btn>
      </form>
    </Sheet>
  );
}

/** The one home for stats. Every number here is computed from the raw logs. */
export default function Progress() {
  const S = useS();
  const [weigh, setWeigh] = useState(false);
  const month = sessionsThisMonth(S), streak = weeklyStreak(S), groups = bestsBySkill(S), bw = weightSeries(S);
  const removeWeight = (date: string) => { const prev = update(s => deleteWeight(s, date)); toast('Weigh-in deleted.', { undo: () => restore(prev) }); };
  return (
    <main className="screen acc-progress">
      <Header title="Progress" sub="Your numbers, worked out from what you logged." />
      <dl className="tiles">
        <div className="card"><dt>Sessions this month</dt><dd className="display num">{month.total}</dd><dd className="small muted">{month.strength} calisthenics · {month.cardio} cardio</dd></div>
        <div className="card"><dt>Weekly streak</dt><dd className="display num">{streak}</dd><dd className="small muted">{streak === 1 ? 'week' : 'weeks'} in a row with a session</dd></div>
      </dl>
      <h2>Personal bests</h2>
      {groups.length ? groups.map(g => (
        <section key={g.name} className="card">
          <h3>{g.name}</h3>
          {g.rows.map(r => (
            <div key={r.m.key} className="row between line">
              <span className="grow">{r.name}<span className="small muted">{r.m.label} · {fmtShort(r.date)}</span></span>
              <b className="num">{r.m.text(r.v)}</b>
            </div>
          ))}
        </section>
      )) : <section className="card"><Empty text="Finish a workout and your best sets show up here." action="Go to today" onAction={() => go('/')} /></section>}
      <div className="row between"><h2>Body weight</h2>{bw.length > 0 && <Btn small onClick={() => setWeigh(true)}>Add weigh-in</Btn>}</div>
      <section className="card">
        {bw.length ? <>
          {bw.length === 1 ? <p className="muted small">Add another weigh-in to see your trend.</p> : <Chart points={bw.map(b => ({ label: fmtShort(b.date), y: b.kg, tip: `${fmtShort(b.date)} · ${b.kg} kg` }))}
            summary={bw.length === 1 ? `One weigh-in so far: ${bw[0].kg} kg on ${fmtShort(bw[0].date)}.` : `${bw.length} weigh-ins from ${fmtShort(bw[0].date)} to ${fmtShort(bw[bw.length - 1].date)}. Weight went from ${bw[0].kg} kg to ${bw[bw.length - 1].kg} kg.`} />}
          {bw.slice(-3).reverse().map(b => (
            <div key={b.date} className="row between line">
              <span>{fmtShort(b.date)}</span><b className="num grow right">{b.kg} kg</b>
              <IconBtn n="trash" label={`Delete the weigh-in from ${fmtShort(b.date)}`} onClick={() => removeWeight(b.date)} />
            </div>
          ))}
        </> : <Empty text="No weigh-ins yet. Add one to start your trend." action="Add weigh-in" onAction={() => setWeigh(true)} />}
      </section>
      {weigh && <WeighIn onClose={() => setWeigh(false)} />}
    </main>
  );
}
