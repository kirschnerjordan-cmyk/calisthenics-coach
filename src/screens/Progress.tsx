import { HistorySheet } from '../ui/History';
import { useState, type FormEvent } from 'react';
import { restore, update, useS } from '../engine/store';
import { deleteWeight, setWeight } from '../engine/edit';
import { fmtShort, isDate, todayStr } from '../engine/dates';
import { bestsBySkill, sessionsThisMonth, weightSeries } from '../engine/stats';
import { check, num } from '../engine/validate';
import { fmtW, wIn, wOut } from '../engine/units';
import { toast } from '../ui/toast';
import { HowToSheet, Thumb } from '../ui/Demo';
import { Photos } from '../ui/Photos';
import { Btn, Chart, Empty, Field, Header, Icon, IconBtn, Sheet, go } from '../ui/kit';

function WeighIn({ onClose }: { onClose: () => void }) {
  const u = useS().settings.units;
  const [day, setDay] = useState(todayStr());
  const [kg, setKg] = useState('');
  const [errs, setErrs] = useState<{ day?: string | null; kg?: string | null }>({});
  const save = (e: FormEvent) => {
    e.preventDefault();
    const bad = { day: !isDate(day) || day > todayStr() ? 'Choose today or an earlier date.' : null, kg: check('weightKg', num(kg) == null ? null : wIn(num(kg)!, u), u) };
    setErrs(bad);
    if (bad.day || bad.kg) return;
    update(s => setWeight(s, day, wIn(num(kg)!, u)));
    onClose();
  };
  return (
    <Sheet open onClose={onClose} title="Add a weigh-in">
      <form onSubmit={save} noValidate>
        <div className="grid2">
          <Field label="Date" error={errs.day}>{(id, d) => <input id={id} aria-describedby={d} className="inp" type="date" max={todayStr()} value={day} onChange={e => setDay(e.target.value)} />}</Field>
          <Field label={`Body weight (${u.w})`} error={errs.kg}>{(id, d) => <input id={id} aria-describedby={d} className="inp num" inputMode="decimal" value={kg} onChange={e => setKg(e.target.value)} />}</Field>
        </div>
        <Btn kind="pri" block type="submit">Save weigh-in</Btn>
      </form>
    </Sheet>
  );
}

/** The one home for stats. Every number here is computed from the raw logs. */
export default function Progress() {
  const S = useS();
  const u = S.settings.units;
  const [weigh, setWeigh] = useState(false);
  const [history, setHistory] = useState(false);
  const [how, setHow] = useState<string | null>(null);
  const month = sessionsThisMonth(S), groups = bestsBySkill(S), bw = weightSeries(S);
  const removeWeight = (date: string) => { const prev = update(s => deleteWeight(s, date)); toast('Weigh-in deleted.', { undo: () => restore(prev) }); };
  return (
    <main className="screen acc-progress">
      <Header title="Progress" sub="Your numbers, worked out from what you logged." />
      <dl className="tiles">
        <div className="card"><dt>Sessions this month</dt><dd className="display num">{month.total}</dd><dd className="small muted">{month.strength} bodyweight · {month.weights} weights · {month.cardio} cardio</dd></div>
        <div className="card tappable"><dt>History</dt><dd className="display"><Icon n="chart" size={32} /></dd><dd className="small muted">Open your calendar ›</dd><button type="button" className="cover" aria-label="See your history" onClick={() => setHistory(true)} /></div>
      </dl>
      <h2>Personal bests</h2>
      {groups.length ? groups.map(g => (
        <section key={g.name} className="card">
          <h3>{g.name}</h3>
          {g.rows.map(r => (
            <div key={r.m.key} className="row between line">
              <Thumb id={r.exId} onOpen={() => setHow(r.exId)} />
              <span className="grow">{r.name}<span className="small muted">{r.m.label} · {fmtShort(r.date)}</span></span>
              <b className="num">{r.m.text(r.v)}</b>
            </div>
          ))}
        </section>
      )) : <section className="card"><Empty text="Finish a workout and your best sets show up here." action="Go to today" onAction={() => go('/')} /></section>}
      <div className="row between"><h2>Body weight</h2>{bw.length > 0 && <Btn small onClick={() => setWeigh(true)}>Add weigh-in</Btn>}</div>
      <section className="card">
        {bw.length ? <>
          {bw.length === 1 ? <p className="muted small">Add another weigh-in to see your trend.</p> : <Chart points={bw.map(b => ({ label: fmtShort(b.date), y: wOut(b.kg, u), tip: `${fmtShort(b.date)} · ${fmtW(b.kg, u)}` }))}
            summary={bw.length === 1 ? `One weigh-in so far: ${fmtW(bw[0].kg, u)} on ${fmtShort(bw[0].date)}.` : `${bw.length} weigh-ins from ${fmtShort(bw[0].date)} to ${fmtShort(bw[bw.length - 1].date)}. Weight went from ${fmtW(bw[0].kg, u)} to ${fmtW(bw[bw.length - 1].kg, u)}.`} />}
          {bw.slice(-3).reverse().map(b => (
            <div key={b.date} className="row between line">
              <span>{fmtShort(b.date)}</span><b className="num grow right">{fmtW(b.kg, u)}</b>
              <IconBtn n="trash" label={`Delete the weigh-in from ${fmtShort(b.date)}`} onClick={() => removeWeight(b.date)} />
            </div>
          ))}
        </> : <Empty text="No weigh-ins yet. Add one to start your trend." action="Add weigh-in" onAction={() => setWeigh(true)} />}
      </section>
      <h2>Physique photos and videos</h2>
      <Photos group="body" />
      {history && <HistorySheet open onClose={() => setHistory(false)} />}
      <HowToSheet id={how} onClose={() => setHow(null)} />
      {weigh && <WeighIn onClose={() => setWeigh(false)} />}
    </main>
  );
}
