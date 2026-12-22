import { useEffect, useState, type FormEvent } from 'react';
import { restore, update, useS } from '../engine/store';
import { deleteCardio, saveCardio } from '../engine/edit';
import { fmtShort, isDate, todayStr, uid } from '../engine/dates';
import { CARDIO, best1k, cardioName, cardioType, longestRun, paceText } from '../engine/stats';
import { check, num } from '../engine/validate';
import { hms, parseHMS } from '../engine/units';
import { createStore } from '../engine/tiny';
import { toast } from '../ui/toast';
import { Bar, Btn, Chart, Empty, Field, Header, Icon, Seg, Sheet, go } from '../ui/kit';
import { RunGoalsForm } from './forms';
import { LiveSheet, elapsedSec, live } from './Live';
import type { Cardio, CardioType } from '../engine/types';

/** Set from other screens to open the log form for a date. */
const intent = createStore<string | null>(null);
export function openCardioLog(date: string) { intent.set(date); go('/cardio'); }

const EMOJI: Record<CardioType, string> = { run: '🏃', walk: '🚶', bike: '🚴', swim: '🏊' };

type Prefill = { act: CardioType; km: number; sec: number };
function LogSheet({ edit, date, pre, onClose }: { edit: Cardio | null; date: string; pre?: Prefill; onClose: () => void }) {
  const [act, setAct] = useState<CardioType>((edit && CARDIO.some(c => c.id === edit.act) ? edit.act : pre?.act || 'run') as CardioType);
  const [day, setDay] = useState(edit?.date || date);
  const [km, setKm] = useState(edit ? String(edit.km) : pre?.km ? String(pre.km) : '');
  const [time, setTime] = useState(edit?.sec ? hms(edit.sec) : pre?.sec ? hms(pre.sec) : '');
  const [note, setNote] = useState(edit?.note || '');
  const [errs, setErrs] = useState<{ day?: string | null; km?: string | null; time?: string | null }>({});
  const sec = parseHMS(time);
  const save = (e: FormEvent) => {
    e.preventDefault();
    const bad = {
      day: !isDate(day) ? 'Choose a date.' : day > todayStr() ? 'The date can’t be in the future.' : null,
      km: check('km', num(km)),
      time: !sec ? 'Enter the time as minutes:seconds, like 7:30.' : check('durSec', sec),
    };
    setErrs(bad);
    if (bad.day || bad.km || bad.time) return;
    update(s => saveCardio(s, { ...(edit || { id: uid() }), date: day, km: num(km)!, sec, act, note: note.trim().slice(0, 200) || undefined }));
    onClose();
  };
  const remove = () => {
    const prev = update(s => deleteCardio(s, edit!.id));
    toast('Cardio session deleted.', { undo: () => restore(prev) });
    onClose();
  };
  return (
    <Sheet open onClose={onClose} title={edit ? 'Edit cardio session' : 'Log cardio'}>
      <form onSubmit={save} noValidate>
        <Seg label="Activity" value={act} onChange={setAct} options={CARDIO.map(c => [c.id, c.n])} />
        <Field label="Date" error={errs.day}>{(id, d) => <input id={id} aria-describedby={d} className="inp" type="date" max={todayStr()} value={day} onChange={e => setDay(e.target.value)} />}</Field>
        <div className="grid2">
          <Field label="Distance (km)" error={errs.km}>{(id, d) => <input id={id} aria-describedby={d} className="inp num" inputMode="decimal" placeholder="1.0" value={km} onChange={e => setKm(e.target.value)} />}</Field>
          <Field label="Duration (min:sec)" error={errs.time}>{(id, d) => <input id={id} aria-describedby={d} className="inp num" inputMode="numeric" placeholder="7:30" value={time} onChange={e => setTime(e.target.value)} />}</Field>
        </div>
        <p className="row between line"><span className="muted">{act === 'bike' ? 'Average speed' : 'Average pace'}</span><b className="num">{paceText(act, num(km) || 0, sec)}</b></p>
        <Field label="Notes" hint="optional">{id => <textarea id={id} className="inp" rows={2} maxLength={200} value={note} onChange={e => setNote(e.target.value)} />}</Field>
        <div className="actions">
          {edit && <Btn kind="danger" onClick={remove}>Delete</Btn>}
          <Btn kind="pri" block type="submit">{edit ? 'Save changes' : 'Save session'}</Btn>
        </div>
      </form>
    </Sheet>
  );
}

function Goals({ onEdit }: { onEdit: () => void }) {
  const S = useS();
  const { goalKm, goal1kSec } = S.running;
  const longest = longestRun(S), best = best1k(S);
  if (!goalKm && !goal1kSec) return <section className="card"><Empty text="Set a running goal to see your progress toward it here." action="Set goals" onAction={onEdit} /></section>;
  const gap = best && goal1kSec ? best.sec - goal1kSec : null;
  return (
    <section className="card">
      <div className="row between"><h2>Running goals</h2><Btn small onClick={onEdit}>Edit</Btn></div>
      {goalKm ? <div className="goal">
        <div className="row between"><span>Longest run</span><b className="num">{longest} of {goalKm} km</b></div>
        <Bar value={longest} max={goalKm} label="Longest run toward the distance goal" />
        {longest >= goalKm && <p className="small ok-text">Goal reached. Raise it to keep building.</p>}
      </div> : null}
      {goal1kSec ? <div className="goal">
        <div className="row between"><span>Best 1 km</span><b className="num">{best ? hms(best.sec) : 'No 1 km run yet'}</b></div>
        <p className="small muted">{gap == null ? `Target ${hms(goal1kSec)}. Run at least 1 km to set a time.` : gap > 0 ? `${hms(gap)} to go to reach ${hms(goal1kSec)}.` : `Target ${hms(goal1kSec)} beaten${gap < 0 ? ` by ${hms(-gap)}` : ''}.`}</p>
      </div> : null}
    </section>
  );
}

export default function CardioScreen() {
  const S = useS();
  const want = intent.use();
  const [sheet, setSheet] = useState<{ edit: Cardio | null; date: string; pre?: Prefill } | null>(null);
  const [liveOpen, setLiveOpen] = useState(false);
  const [pick, setPick] = useState<CardioType>();
  const running = live.use();
  const [goals, setGoals] = useState(false);
  const [type, setType] = useState<'all' | CardioType>('all');
  const [metric, setMetric] = useState<'km' | 'time'>('km');
  useEffect(() => { if (want) { setSheet({ edit: null, date: want }); intent.set(null); } }, [want]);

  const list = S.running.runs.filter(r => type === 'all' || cardioType(r) === type).sort((a, b) => (a.date < b.date ? 1 : -1));
  const timed = list.filter(r => metric === 'km' || r.sec).reverse();
  const val = (r: Cardio) => (metric === 'km' ? `${r.km} km` : hms(r.sec));
  const any = S.running.runs.length > 0;
  const log = () => setSheet({ edit: null, date: todayStr() });
  const noun = type === 'all' ? 'sessions' : `${CARDIO.find(c => c.id === type)!.n.toLowerCase()} sessions`;
  return (
    <main className="screen acc-cardio">
      <Header title="Cardio" sub="Runs, walks, rides and swims." />
      {!running && <div className="acts" role="group" aria-label="Start by activity">
        {CARDIO.map(c => <button key={c.id} type="button" className={`act ${c.id}`} aria-label={`Set up a live ${c.n.toLowerCase()}`} onClick={() => { setPick(c.id); setLiveOpen(true); }}><i aria-hidden="true">{EMOJI[c.id]}</i>{c.n}</button>)}
      </div>}
      <div className="actions">
        <Btn kind="pri" block onClick={() => { setPick(undefined); setLiveOpen(true); }}><Icon n="play" />{running ? `In progress · ${hms(elapsedSec(running))}` : 'Start live session'}</Btn>
        <Btn block onClick={log}><Icon n="plus" />Log a past session</Btn>
      </div>
      <Goals onEdit={() => setGoals(true)} />
      {S.running.runs.length > 1 ? <section className="card">
        <div className="row between wrap"><h2>Trend</h2><Seg label="Chart metric" value={metric} onChange={setMetric} options={[['km', 'Distance'], ['time', 'Time']]} /></div>
        <Seg label="Activity shown" value={type} onChange={setType} options={[['all', 'All'], ...CARDIO.map(c => [c.id, c.n] as [CardioType, string])]} />
        {timed.length === 1
          ? <p className="muted small">One {noun.replace(/s$/, '')} so far. Log another to see your trend.</p>
          : timed.length
          ? <Chart points={timed.map(r => ({ label: fmtShort(r.date), y: metric === 'km' ? r.km : r.sec!, tip: `${fmtShort(r.date)} · ${cardioName(r)} · ${val(r)}` }))}
              summary={timed.length === 1 ? `One session so far: ${val(timed[0])} on ${fmtShort(timed[0].date)}.` : `${timed.length} ${noun} from ${fmtShort(timed[0].date)} to ${fmtShort(timed[timed.length - 1].date)}. ${metric === 'km' ? 'Distance' : 'Time'} went from ${val(timed[0])} to ${val(timed[timed.length - 1])}.`} />
          : <Empty text={`No ${noun} logged yet.`} action="Show all activities" onAction={() => setType('all')} />}
      </section> : !any && <section className="card"><Empty text="No cardio logged yet. Your history starts with the first one, and the trend with the second." action="Log a past session" onAction={log} /></section>}
      {list.length > 0 && <>
        <h2>History</h2>
        <ul className="list">
          {list.map(r => (
            <li key={r.id}><button type="button" onClick={() => setSheet({ edit: r, date: r.date })} aria-label={`Edit ${cardioName(r)} on ${fmtShort(r.date)}`}>
              <span className="grow"><b>{cardioName(r)} · {fmtShort(r.date)}</b><span className="small muted num">{r.km} km · {hms(r.sec)} · {paceText(cardioType(r), r.km, r.sec)}{r.note ? ` · ${r.note}` : ''}</span></span>
              <Icon n="edit" />
            </button></li>
          ))}
        </ul>
      </>}
      {sheet && <LogSheet key={sheet.edit?.id || 'new'} edit={sheet.edit} date={sheet.date} pre={sheet.pre} onClose={() => setSheet(null)} />}
      <LiveSheet open={liveOpen} initial={pick} onClose={() => setLiveOpen(false)} onStop={r => { setLiveOpen(false); setSheet({ edit: null, date: todayStr(), pre: r }); }} />
      <Sheet open={goals} onClose={() => setGoals(false)} title="Running goals">
        <RunGoalsForm submit="Save goals" onDone={() => setGoals(false)} />
      </Sheet>
    </main>
  );
}
