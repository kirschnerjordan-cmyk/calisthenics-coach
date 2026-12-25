import { useState, type FormEvent } from 'react';
import { restore, update, useS } from '../engine/store';
import { addDays, fmtShort, isDate, todayStr, uid } from '../engine/dates';
import { deleteWeightLog, LIFT_NAMES, liftHistory, liftsLogged, saveWeightLog, setCount, SPLITS, volumeOf } from '../engine/weights';
import { num } from '../engine/validate';
import { wIn, wOut } from '../engine/units';
import { toast } from '../ui/toast';
import { Btn, Chart, Empty, Field, Header, Icon, IconBtn, Sheet } from '../ui/kit';
import type { Units, WeightLog } from '../engine/types';

type Set_ = { reps: string; kg: string };
type Row = { id: string; name: string; sets: Set_[] };
type Sheet_ = { edit: WeightLog | null; date: string; title: string; lifts: string[] };

const blankSet = (): Set_ => ({ reps: '', kg: '' });
const blankRow = (name = ''): Row => ({ id: uid(), name, sets: [blankSet(), blankSet(), blankSet()] });

/** Turns a saved log into editable rows, in the person's unit. */
function rowsOf(l: WeightLog, u: Units): Row[] {
  return l.entries.map(e => ({
    id: e.id, name: e.name,
    sets: e.sets.map(s => ({ reps: s.reps == null ? '' : String(s.reps), kg: s.kg == null ? '' : String(wOut(s.kg, u)) })),
  }));
}

/** The log form. Each lift has sets; each set takes reps, weight or both. */
function LogSheet({ s, onClose }: { s: Sheet_; onClose: () => void }) {
  const S = useS(), u = S.settings.units;
  const [day, setDay] = useState(s.edit?.date || s.date);
  const [title, setTitle] = useState(s.edit?.title || s.title);
  const [rows, setRows] = useState<Row[]>(s.edit ? rowsOf(s.edit, u) : s.lifts.length ? s.lifts.map(n => blankRow(n)) : [blankRow()]);
  const [err, setErr] = useState<string | null>(null);
  const [dayErr, setDayErr] = useState<string | null>(null);

  const patchRow = (i: number, p: Partial<Row>) => setRows(rs => rs.map((r, k) => (k === i ? { ...r, ...p } : r)));
  const patchSet = (i: number, j: number, p: Partial<Set_>) => setRows(rs => rs.map((r, k) => (k !== i ? r : { ...r, sets: r.sets.map((x, m) => (m === j ? { ...x, ...p } : x)) })));
  const addSet = (i: number) => setRows(rs => rs.map((r, k) => (k === i ? { ...r, sets: [...r.sets, blankSet()] } : r)));
  const removeSet = (i: number, j: number) => setRows(rs => rs.map((r, k) => (k === i && r.sets.length > 1 ? { ...r, sets: r.sets.filter((_, m) => m !== j) } : r)));
  const removeRow = (i: number) => setRows(rs => rs.filter((_, k) => k !== i));

  const save = (e: FormEvent) => {
    e.preventDefault();
    const dErr = !isDate(day) ? 'Choose a date.' : day > todayStr() ? 'The date can’t be in the future.' : null;
    setDayErr(dErr);
    const entries = [];
    for (const r of rows) {
      const sets = r.sets.map(x => {
        const reps = num(x.reps), kgIn = num(x.kg);
        return { reps, kg: kgIn == null ? null : Math.round(wIn(kgIn, u) * 100) / 100 };
      }).filter(x => x.reps != null || x.kg != null);
      if (!sets.length) continue;
      if (!r.name.trim()) { setErr('Name each lift you logged sets for.'); return; }
      if (sets.some(x => (x.reps != null && (x.reps < 0 || x.reps > 500 || !Number.isInteger(x.reps))) || (x.kg != null && (x.kg < 0 || x.kg > 1000)))) {
        setErr('Reps must be whole numbers up to 500, and weights up to 1,000 kg.'); return;
      }
      entries.push({ id: r.id, name: r.name.trim().slice(0, 40), sets });
    }
    if (!entries.length) { setErr('Log at least one set with reps or weight.'); return; }
    setErr(null);
    if (dErr) return;
    const log: WeightLog = { id: s.edit?.id || uid(), date: day, title: title.trim().slice(0, 40) || 'Gym session', entries };
    update(st => saveWeightLog(st, log));
    onClose();
  };

  const remove = () => {
    const prev = update(st => deleteWeightLog(st, s.edit!.id));
    toast('Gym session deleted.', { undo: () => restore(prev) });
    onClose();
  };

  const unit = u.w;
  return (
    <Sheet open onClose={onClose} title={s.edit ? 'Edit gym session' : 'Log gym session'}>
      <form onSubmit={save} noValidate>
        <Field label="Session" hint="optional">{(id) => <input id={id} className="inp" maxLength={40} placeholder="e.g. Chest & Back" value={title} onChange={e => setTitle(e.target.value)} />}</Field>
        <Field label="Date" error={dayErr}>{(id, d) => <input id={id} aria-describedby={d} className="inp" type="date" max={todayStr()} value={day} onChange={e => setDay(e.target.value)} />}</Field>
        <datalist id="lift-names">{[...new Set([...LIFT_NAMES, ...liftsLogged(S.weights)])].map(n => <option key={n} value={n} />)}</datalist>
        {rows.map((r, i) => (
          <section key={r.id} className="card" aria-label={r.name || `Lift ${i + 1}`}>
            <div className="row between">
              <input className="inp grow" list="lift-names" maxLength={40} placeholder="Lift name" aria-label={`Lift ${i + 1} name`} value={r.name} onChange={e => patchRow(i, { name: e.target.value })} />
              <IconBtn n="trash" label={`Remove lift ${i + 1}`} onClick={() => removeRow(i)} />
            </div>
            <div className="row small muted" aria-hidden="true"><span style={{ width: 28 }}>Set</span><span className="grow">Reps</span><span className="grow">Weight ({unit})</span><span style={{ width: 40 }} /></div>
            {r.sets.map((x, j) => (
              <div key={j} className="row" style={{ marginBottom: 6 }}>
                <span className="num" style={{ width: 28 }}>{j + 1}</span>
                <input className="inp num grow" inputMode="numeric" aria-label={`${r.name || 'Lift'} set ${j + 1} reps`} placeholder="reps" value={x.reps} onChange={e => patchSet(i, j, { reps: e.target.value })} />
                <input className="inp num grow" inputMode="decimal" aria-label={`${r.name || 'Lift'} set ${j + 1} weight in ${unit}`} placeholder={unit} value={x.kg} onChange={e => patchSet(i, j, { kg: e.target.value })} />
                <IconBtn n="x" label={`Remove set ${j + 1}`} onClick={() => removeSet(i, j)} />
              </div>
            ))}
            <Btn small onClick={() => addSet(i)}><Icon n="plus" />Add set</Btn>
          </section>
        ))}
        <Btn block onClick={() => setRows(rs => [...rs, blankRow()])}><Icon n="plus" />Add a lift</Btn>
        {err && <p className="err" role="alert">{err}</p>}
        <div className="actions">
          {s.edit && <Btn kind="danger" onClick={remove}>Delete</Btn>}
          <Btn kind="pri" block type="submit">{s.edit ? 'Save changes' : 'Save session'}</Btn>
        </div>
      </form>
    </Sheet>
  );
}

export default function WeightsScreen() {
  const S = useS();
  const u = S.settings.units;
  const logs = S.weights || [];
  const [sheet, setSheet] = useState<Sheet_ | null>(null);
  const [pick, setPick] = useState('');

  const names = liftsLogged(logs);
  const lift = names.includes(pick) ? pick : names[0] || '';
  const hist = lift ? liftHistory(logs, lift) : [];
  const today = todayStr();
  const weekAgo = addDays(today, -6);
  const thisWeek = logs.filter(l => l.date >= weekAgo && l.date <= today).length;
  const sorted = [...logs].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const show = (kg: number) => `${wOut(kg, u)} ${u.w}`;

  const openNew = (title = 'Gym session', lifts: string[] = []) => setSheet({ edit: null, date: today, title, lifts });

  return (
    <main className="screen acc-weights">
      <Header title="Weights" sub="Gym sessions: sets, reps and weight." />
      <div className="chips" aria-label="Start from a split">
        {SPLITS.map(sp => <button key={sp.name} type="button" className="chip" onClick={() => openNew(sp.name, sp.lifts)}>{sp.name}</button>)}
      </div>
      <div className="actions">
        <Btn block onClick={() => openNew()}><Icon n="plus" />Log a session</Btn>
      </div>

      {logs.length > 0 && <p className="small muted num">{logs.length} sessions · {thisWeek} in the last 7 days</p>}

      {names.length > 0 && <section className="card">
        <div className="row between wrap">
          <h2>Trend</h2>
          <select className="inp" aria-label="Lift shown" value={lift} onChange={e => setPick(e.target.value)}>
            {names.map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
        {hist.length >= 2
          ? <Chart points={hist.map(h => ({ label: fmtShort(h.date), y: wOut(h.kg, u), tip: `${fmtShort(h.date)} · ${show(h.kg)}` }))}
              summary={`${hist.length} sessions of ${lift}. Heaviest load went from ${show(hist[0].kg)} to ${show(hist[hist.length - 1].kg)}.`} />
          : <Empty text={hist.length === 1 ? `One session of ${lift} with weight so far. Log it again to see a trend.` : `No weight logged for ${lift} yet.`} />}
      </section>}

      {logs.length === 0 && <section className="card"><Empty text="No gym sessions logged yet. Start from a split above, or log a session." /></section>}

      {sorted.length > 0 && <>
        <h2>History</h2>
        <ul className="list">
          {sorted.map(l => (
            <li key={l.id}>
              <button type="button" onClick={() => setSheet({ edit: l, date: l.date, title: l.title, lifts: [] })} aria-label={`Edit ${l.title} on ${fmtShort(l.date)}`}>
                <span className="grow">
                  <b>{l.title} · {fmtShort(l.date)}</b>
                  <span className="small muted num">{l.entries.length} lifts · {setCount(l)} sets{volumeOf(l) ? ` · ${Math.round(wOut(volumeOf(l), u)).toLocaleString('en-US')} ${u.w} lifted` : ''}</span>
                </span>
                <Icon n="edit" />
              </button>
            </li>
          ))}
        </ul>
      </>}

      {sheet && <LogSheet key={sheet.edit?.id || `new-${sheet.title}`} s={sheet} onClose={() => setSheet(null)} />}
    </main>
  );
}
