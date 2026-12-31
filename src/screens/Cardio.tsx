import { useEffect, useState, type FormEvent } from 'react';
import { data, restore, update, useS } from '../engine/store';
import { deleteCardio, saveCardio } from '../engine/edit';
import { fmtShort, isDate, todayStr, uid } from '../engine/dates';
import { bwAt } from '../engine/training';
import { AskWeight } from '../ui/AskWeight';
import { CARDIO, activity, best1k, cardioLine, cardioName, cardioType, distIn, distOut, distText, distUnit, isSpeed, kcal, longestRun, needsEffort, paceUnit, paceValue, parsePace } from '../engine/stats';
import { check, num } from '../engine/validate';
import { dOut, fmtD, hms, parseHMS, unitKm } from '../engine/units';
import { createStore } from '../engine/tiny';
import { xpOf } from '../engine/xp';
import { toast } from '../ui/toast';
import { Bar, Btn, Chart, Choice, Empty, Field, Header, Icon, Seg, Sheet, go, usePaged } from '../ui/kit';
import { RunGoalsForm, runningOn } from './forms';
import { LiveSheet, elapsedSec, live } from './Live';
import type { Cardio, CardioType, Effort } from '../engine/types';

/** Set from other screens to open the log form for a date. */
const intent = createStore<string | null>(null);
export function openCardioLog(date: string) { intent.set(date); go('/cardio'); }

const EMOJI: Record<CardioType, string> = { run: '🏃', walk: '🚶', bike: '🚴', swim: '🏊', hike: '🥾', row: '🚣', rope: '🪢' };
/** One-tap starts. Every other activity is behind More. */
const TILES = Object.keys(EMOJI);

type Prefill = { act: CardioType; km: number; sec: number };
type Part = 'dist' | 'time' | 'pace';
const EFFORT: [Effort, string][] = [['easy', 'Easy'], ['moderate', 'Moderate'], ['hard', 'Hard']];

/** Digits fill in from the right with the colon fixed: 5 → 0:05, 500 → 5:00, 10000 → 1:00:00. Last two digits are seconds, the two before are minutes, anything left is hours. */
export function maskTime(raw: string): string {
  const d = raw.replace(/\D/g, '');
  if (!d) return '';
  const total = (d.length > 4 ? +d.slice(0, -4) * 3600 : 0) + (d.length > 2 ? +d.slice(-4, -2) : 0) * 60 + Math.min(59, +d.slice(-2));
  const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
  const ss = String(s).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/** Every activity as a chip, so nothing is hidden behind a scroll. */
export function ActivityPicker({ value, onChange }: { value: CardioType; onChange: (v: CardioType) => void }) {
  return <Choice label="Activity" value={value} options={CARDIO.map(c => [c.id, c.n] as [string, string])} onChange={onChange} />;
}

/** The log form. Type any two of distance, time and pace, and the third is worked out along with the calories. */
function LogSheet({ edit, date, pre, onClose }: { edit: Cardio | null; date: string; pre?: Prefill; onClose: () => void }) {
  const S = useS(), u = S.settings.units;
  const known = edit && CARDIO.some(c => c.id === edit.act);
  const [act, setAct] = useState<CardioType>(edit ? (known ? edit.act! : edit.act ? 'other' : 'run') : pre?.act || 'run');
  const [name, setName] = useState(edit?.name || (edit?.act && !known ? edit.act : ''));
  const [day, setDay] = useState(edit?.date || date);
  const km0 = edit?.km || pre?.km || 0, sec0 = edit?.sec || pre?.sec || null;
  const [val, setVal] = useState<Record<Part, string>>({ dist: km0 ? String(distOut(act, km0, u)) : '', time: sec0 ? hms(sec0) : '', pace: '' });
  /** The two parts typed most recently. The other one is calculated. */
  const [order, setOrder] = useState<Part[]>(['dist', 'time']);
  const [effort, setEffort] = useState<Effort>(edit?.effort || 'moderate');
  const [note, setNote] = useState(edit?.note || '');
  const [errs, setErrs] = useState<{ day?: string | null; km?: string | null; time?: string | null; name?: string | null }>({});

  const a = activity(act), hasDist = a.dist !== 'none';
  const calc: Part = hasDist ? (['dist', 'time', 'pace'] as Part[]).find(p => !order.includes(p))! : 'pace';
  const typedKm = num(val.dist) == null ? null : distIn(act, num(val.dist)!, u), typedSec = parseHMS(val.time), perKm = parsePace(act, val.pace, u);
  const km = !hasDist ? 0 : calc === 'dist' ? (typedSec && perKm ? typedSec / perKm : null) : typedKm;
  const sec = calc === 'time' ? (typedKm && perKm ? Math.round(typedKm * perKm) : null) : typedSec;
  const shown: Record<Part, string> = {
    dist: calc === 'dist' ? (km ? String(distOut(act, km, u)) : '') : val.dist,
    time: calc === 'time' ? (sec ? hms(sec) : '') : val.time,
    pace: calc === 'pace' ? (paceValue(act, km || 0, sec, u) || '') : val.pace,
  };
  const type = (p: Part, v: string) => {
    // Typing into the calculated box keeps the box filled in last, and the other one becomes the calculated one.
    const next = p === calc ? [order[1], p] : [order.find(x => x !== p)!, p];
    setVal({ ...val, ...(p === calc ? { [order[0]]: '' } : {}), [p]: v }); setOrder(next);
  };
  const swap = (v: CardioType) => {
    // Keep the real distance when the unit changes (km to meters in the pool).
    if (typedKm != null && calc !== 'dist') setVal({ ...val, dist: String(distOut(v, typedKm, u)), pace: isSpeed(v) === isSpeed(act) && paceUnit(v, u) === paceUnit(act, u) ? val.pace : '' });
    if (calc !== 'pace') setOrder(['dist', 'time']);
    setAct(v); setErrs({});
  };
  const burned = kcal({ act, km: km || 0, sec, effort }, bwAt(S, isDate(day) ? day : todayStr()));
  const mine = [...new Set(S.running.runs.filter(r => r.act === 'other' && r.name).map(r => r.name!))].slice(0, 4);
  const save = (e: FormEvent) => {
    e.preventDefault();
    const bad = {
      day: !isDate(day) ? 'Choose a date.' : day > todayStr() ? 'The date can’t be in the future.' : null,
      km: !hasDist || (a.dist === 'opt' && !shown.dist.trim() && !val.pace.trim()) ? null : check('km', km, u),
      time: !sec ? (calc === 'time' ? 'Enter a distance and a pace, or type the time.' : 'Enter the time as minutes:seconds, like 7:30.') : check('durSec', sec),
      name: act === 'other' && !name.trim() ? 'Give it a name, like Tennis.' : null,
    };
    setErrs(bad);
    if (bad.day || bad.km || bad.time || bad.name) return;
    const before = xpOf(data.get().S);
    update(s => saveCardio(s, {
      ...(edit || { id: uid() }), date: day, km: km ? Math.round(km * 1000) / 1000 : 0, sec, act,
      name: act === 'other' ? name.trim().slice(0, 40) : undefined, effort: needsEffort(act) ? effort : undefined, note: note.trim().slice(0, 200) || undefined,
    }));
    const gained = xpOf(data.get().S) - before;
    if (!edit && gained > 0) toast(`Cardio saved. +${gained} XP`);
    onClose();
  };
  const remove = () => {
    const prev = update(s => deleteCardio(s, edit!.id));
    toast('Cardio session deleted.', { undo: () => restore(prev) });
    onClose();
  };
  const box = (p: Part, label: string, placeholder: string, error?: string | null) => (
    <Field label={label} hint={p === calc ? 'calculated' : a.dist === 'opt' && p === 'dist' ? 'optional' : undefined} error={error}>{(id, d) =>
      <input id={id} aria-describedby={d} className={`inp num${p === calc ? ' calc' : ''}`} inputMode={p === 'time' ? 'numeric' : 'decimal'} placeholder={p === calc ? '—' : placeholder} value={shown[p]} onChange={e => type(p, p === 'time' ? maskTime(e.target.value) : e.target.value)} />}</Field>
  );
  return (
    <Sheet open onClose={onClose} title={edit ? 'Edit cardio session' : 'Log cardio'}>
      <form onSubmit={save} noValidate>
        <ActivityPicker value={act} onChange={swap} />
        {act === 'other' && <>
          <Field label="What did you do?" error={errs.name}>{(id, d) => <input id={id} aria-describedby={d} className="inp" maxLength={40} placeholder="e.g. Tennis" value={name} onChange={e => setName(e.target.value)} />}</Field>
          {mine.length > 0 && !name && <div className="chips recent">{mine.map(n => <button key={n} type="button" className="chip" onClick={() => setName(n)}>{n}</button>)}</div>}
        </>}
        <Field label="Date" error={errs.day}>{(id, d) => <input id={id} aria-describedby={d} className="inp" type="date" max={todayStr()} value={day} onChange={e => setDay(e.target.value)} />}</Field>
        {hasDist ? <>
          <p className="small muted lead">Fill in any two. The third is worked out for you.</p>
          <div className="grid3 trio">
            {box('dist', `Distance (${distUnit(act, u)})`, distUnit(act, u) === 'm' || distUnit(act, u) === 'yd' ? '800' : '5', errs.km)}
            {box('time', 'Time (min:sec)', '25:00', errs.time)}
            {box('pace', `${isSpeed(act) ? 'Speed' : 'Pace'} (${paceUnit(act, u)})`, isSpeed(act) ? '20' : '5:30')}
          </div>
        </> : box('time', 'Time (min:sec)', '20:00', errs.time)}
        {needsEffort(act) && <Choice label="How hard was it?" value={effort} options={EFFORT} onChange={setEffort} />}
        <AskWeight why="needed for calories" />
        {S.profile.weightKg && <p className="row between line kcal"><span className="muted">Calories burned <span className="small">(estimate)</span></span><b className="num">{burned ? `~${burned} kcal` : '—'}</b></p>}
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
  const u = S.settings.units, one = u.d === 'mi' ? '1 mile' : '1 km';
  const { goalKm } = S.running, goal1kSec = S.running.goal1kSec && Math.round(S.running.goal1kSec * unitKm(u));
  const longest = longestRun(S), best = best1k(S, unitKm(u));
  // With running switched off (Profile, Goals), the page stays about the cardio the person does and doesn't ask for running goals.
  if (!goalKm && !goal1kSec) return runningOn(S) ? <section className="card"><Empty text="Set a running goal to see your progress toward it here." action="Set goals" onAction={onEdit} /></section> : null;
  const gap = best && goal1kSec ? best.sec - goal1kSec : null;
  return (
    <section className="card">
      <div className="row between"><h2>Running goals</h2><Btn small onClick={onEdit}>Edit</Btn></div>
      {goalKm ? <div className="goal">
        <div className="row between"><span>Longest run</span><b className="num">{dOut(longest, u)} of {fmtD(goalKm, u)}</b></div>
        <Bar value={longest} max={goalKm} label="Longest run toward the distance goal" />
        {longest >= goalKm - 0.003 && <p className="small ok-text">Goal reached. Raise it to keep building.</p>}
      </div> : null}
      {goal1kSec ? <div className="goal">
        <div className="row between"><span>Best {one}</span><b className="num">{best ? hms(best.sec) : `No ${one} run yet`}</b></div>
        <p className="small muted">{gap == null ? `Target ${hms(goal1kSec)}. Run at least ${one} to set a time.` : gap > 0 ? `${hms(gap)} to go to reach ${hms(goal1kSec)}.` : `Target ${hms(goal1kSec)} beaten${gap < 0 ? ` by ${hms(-gap)}` : ''}.`}</p>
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
  const [metric, setMetric] = useState<'km' | 'time' | 'cal'>('km');
  useEffect(() => { if (want) { setSheet({ edit: null, date: want }); intent.set(null); } }, [want]);

  const list = S.running.runs.filter(r => type === 'all' || activity(cardioType(r)).id === type).sort((a, b) => (a.date < b.date ? 1 : -1));
  const burn = (r: Cardio) => kcal(r, bwAt(S, r.date));
  const timed = list.filter(r => (metric === 'km' ? r.km > 0 : metric === 'cal' ? burn(r) : r.sec)).reverse();
  const used = CARDIO.filter(c => S.running.runs.some(r => activity(cardioType(r)).id === c.id));
  const u = S.settings.units;
  const val = (r: Cardio) => (metric === 'km' ? distText(cardioType(r), r.km, u) : metric === 'cal' ? `~${burn(r)} kcal` : hms(r.sec));
  const any = S.running.runs.length > 0;
  const [rows, more] = usePaged(list);
  const log = () => setSheet({ edit: null, date: todayStr() });
  const noun = type === 'all' ? 'sessions' : `${CARDIO.find(c => c.id === type)!.n.toLowerCase()} sessions`;
  return (
    <main className="screen acc-cardio">
      <Header section title="Cardio" sub="Runs, rides, swims and anything else." />
      {!running && <h2>Start a live session</h2>}
      {!running && <div className="acts" role="group" aria-label="Start a live session">
        {TILES.map(activity).map(c => <button key={c.id} type="button" className={`act ${c.id}`} aria-label={`Set up a live ${c.n.toLowerCase()}`} onClick={() => { setPick(c.id); setLiveOpen(true); }}><i aria-hidden="true">{EMOJI[c.id]}</i>{c.n}</button>)}
        <button type="button" className="act" onClick={() => { setPick('other'); setLiveOpen(true); }}><i aria-hidden="true">➕</i>More</button>
      </div>}
      <div className="actions">
        {running && <Btn kind="pri" block onClick={() => { setPick(undefined); setLiveOpen(true); }}><Icon n="play" />In progress · {hms(elapsedSec(running))}</Btn>}
        <Btn block onClick={log}><Icon n="plus" />Log a past session</Btn>
      </div>
      <Goals onEdit={() => setGoals(true)} />
      {S.running.runs.length > 1 ? <section className="card">
        <div className="row between wrap"><h2>Trend</h2><Seg label="Chart metric" value={metric} onChange={setMetric} options={[['km', 'Distance'], ['time', 'Time'], ['cal', 'Calories']]} /></div>
        {used.length > 1 && <div className="chips" role="radiogroup" aria-label="Activity shown">{[{ id: 'all', n: 'All' }, ...used].map(c => <button key={c.id} type="button" role="radio" aria-checked={c.id === type} className={`chip${c.id === type ? ' on' : ''}`} onClick={() => setType(c.id)}>{c.n}</button>)}</div>}
        {metric === 'cal' && !S.profile.weightKg ? <AskWeight why="needed for calories" /> : timed.length === 1
          ? <p className="muted small">One {noun.replace(/s$/, '')} so far. Log another to see your trend.</p>
          : timed.length
          ? <Chart points={timed.map(r => ({ label: fmtShort(r.date), y: metric === 'km' ? dOut(r.km, u) : metric === 'cal' ? burn(r)! : r.sec!, tip: `${fmtShort(r.date)} · ${cardioName(r)} · ${val(r)}` }))}
              summary={timed.length === 1 ? `One session so far: ${val(timed[0])} on ${fmtShort(timed[0].date)}.` : `${timed.length} ${noun} from ${fmtShort(timed[0].date)} to ${fmtShort(timed[timed.length - 1].date)}. ${metric === 'km' ? 'Distance' : metric === 'cal' ? 'Calories' : 'Time'} went from ${val(timed[0])} to ${val(timed[timed.length - 1])}.`} />
          : <Empty text={metric === 'km' ? `No ${noun} with a distance yet.` : `No ${noun} logged yet.`} action={type === 'all' ? undefined : 'Show all activities'} onAction={() => setType('all')} />}
      </section> : !any && <section className="card"><Empty text="No cardio logged yet. Your history starts with the first one, and the trend with the second." /></section>}
      {list.length > 0 && <>
        <h2>History</h2>
        <ul className="list">
          {rows.map(r => (
            <li key={r.id}><button type="button" onClick={() => setSheet({ edit: r, date: r.date })} aria-label={`Edit ${cardioName(r)} on ${fmtShort(r.date)}`}>
              <span className="grow"><b>{cardioName(r)} · {fmtShort(r.date)}</b><span className="small muted num">{cardioLine(S, r)}{r.note ? ` · ${r.note}` : ''}</span></span>
              <Icon n="edit" />
            </button></li>
          ))}
        </ul>
        {more}
      </>}
      {sheet && <LogSheet key={sheet.edit?.id || 'new'} edit={sheet.edit} date={sheet.date} pre={sheet.pre} onClose={() => setSheet(null)} />}
      <LiveSheet open={liveOpen} initial={pick} onClose={() => setLiveOpen(false)} onStop={r => { setLiveOpen(false); setSheet({ edit: null, date: todayStr(), pre: r }); }} />
      <Sheet open={goals} onClose={() => setGoals(false)} title="Running goals">
        <RunGoalsForm submit="Save goals" onDone={() => setGoals(false)} />
      </Sheet>
    </main>
  );
}
