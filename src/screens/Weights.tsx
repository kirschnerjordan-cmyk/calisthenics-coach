import { useEffect, useState, type FormEvent } from 'react';
import { restore, update, useS } from '../engine/store';
import { auth } from '../cloud/auth';
import { NO_REFERENCE, sendMoveRequest, youtubeLink } from '../cloud/requests';
import { addDays, fmtShort, isDate, todayStr, uid } from '../engine/dates';
import { deleteWeightLog, liftHistory, liftsLogged, saveWeightLog, setCount, SPLITS, volumeOf } from '../engine/weights';
import { addMyLift, findLift, GEAR, GROUPS, liftHow, liftLine, LIFTS, removeMyLift, searchLifts, type Gear, type Group } from '../engine/lifts';
import { num } from '../engine/validate';
import { wIn, wOut } from '../engine/units';
import { toast } from '../ui/toast';
import { DemoPlayer, PastList, Thumb } from '../ui/Demo';
import { ReferenceBox } from '../ui/Matches';
import { Btn, Chart, Empty, Field, Header, Icon, IconBtn, Sheet, go } from '../ui/kit';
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

/** The moving figure, the written how-to and the person's own history for one lift. */
export function LiftSheet({ name, onClose, onAdd }: { name: string | null; onClose: () => void; onAdd?: (name: string) => void }) {
  const S = useS(), u = S.settings.units;
  const lift = name ? findLift(name) : null;
  const [how, setHow] = useState<{ for: string; steps: string[]; mistakes: string[] } | null>(null);
  useEffect(() => {
    if (!lift) return;
    let live = true;
    void liftHow(lift).then(h => { if (live) setHow({ for: lift.n, ...h }); });
    return () => { live = false; };
  }, [lift]);
  if (!name) return null;
  const past = (S.weights || []).flatMap(l => l.entries.filter(e => e.name.toLowerCase() === name.toLowerCase() || (lift && findLift(e.name) === lift)).map(e => ({ date: l.date, sets: e.sets })))
    .sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 10);
  const one = (s: { reps: number | null; kg: number | null }) => [s.reps != null ? `${s.reps} reps` : '', s.kg != null ? `${wOut(s.kg, u)} ${u.w}` : ''].filter(Boolean).join(' × ');
  const mine = how && lift && how.for === lift.n ? how : null;
  return (
    <Sheet open onClose={onClose} title={name}>
      {lift ? <>
        <p className="small muted">{liftLine(lift)}</p>
        <DemoPlayer id={lift.fig} label={lift.n} similar={!lift.exact} />
        {mine && mine.steps.length > 0 && <details open>
          <summary>How to do it</summary>
          <ol>{mine.steps.map((t, i) => <li key={i}>{t}</li>)}</ol>
          {mine.mistakes.length > 0 && <><p className="small muted">Common mistakes</p><ul>{mine.mistakes.map((t, i) => <li key={i}>{t}</li>)}</ul></>}
        </details>}
      </> : <p className="note info">This is a lift you added yourself, so it has no picture yet. Once we build it, the picture shows up here.</p>}
      <PastList rows={past.map(p => ({ date: p.date, text: p.sets.map(one).join(', ') }))} />
      {onAdd && <div className="actions"><Btn kind="pri" block onClick={() => onAdd(name)}><Icon n="plus" />Add to my session</Btn></div>}
    </Sheet>
  );
}

const PAGE = 40;
/**
 * Search and browse every lift. Tapping the picture opens the how-to; tapping the row calls `onPick`.
 * A lift we don't have can be added by name, and is sent to us so we can build it for everyone.
 */
export function LiftBrowser({ onPick, pickIcon }: { onPick: (name: string) => void; pickIcon: 'chev' | 'plus' }) {
  const S = useS();
  const signedIn = auth.use().status === 'in';
  const [q, setQ] = useState('');
  const [group, setGroup] = useState<Group | 'mine' | null>(null);
  const [gear, setGear] = useState<Gear | null>(null);
  const [shown, setShown] = useState(PAGE);
  const [info, setInfo] = useState<string | null>(null);
  const [ref, setRef] = useState(NO_REFERENCE);
  const [refErr, setRefErr] = useState('');
  const name = q.trim();
  const mineAll = S.myLifts || [];
  const mine = mineAll.filter(m => !name || m.toLowerCase().includes(name.toLowerCase()));
  const hits = group === 'mine' ? [] : searchLifts(q, group, gear);
  const showMine = (group === 'mine' || (!group && !gear && !!name)) ? mine : [];
  const none = name.length >= 3 && !hits.length && !mine.some(m => m.toLowerCase() === name.toLowerCase()) && !findLift(name);
  const reset = (f: () => void) => { f(); setShown(PAGE); };

  const addMissing = () => {
    if (signedIn && ref.link.trim() && !youtubeLink(ref.link)) { setRefErr('That isn’t a YouTube video link. Paste the link to one video, or clear the box.'); return; }
    let added = false;
    update(s => { added = addMyLift(s, name); });
    if (signedIn) void sendMoveRequest(name, 'weights', ref).then(r => toast(r.ok ? `“${name}” added. We’ve been sent it and will work on a picture.` : `“${name}” added to your lifts, but the request didn’t send: ${r.error}`, { error: !r.ok }));
    else toast(added ? `“${name}” added to your lifts.` : `“${name}” is already in your lifts.`);
    setRef(NO_REFERENCE); setRefErr(''); setQ('');
    onPick(name);
  };
  const forget = (m: string) => { const prev = update(s => removeMyLift(s, m)); toast(`“${m}” removed from your lifts.`, { undo: () => restore(prev) }); };

  return (
    <div className="lifts">
      <Field label="Find a lift">{id => <input id={id} className="inp" type="search" maxLength={60} autoComplete="off" placeholder="e.g. bench press, cable, glutes" value={q} onChange={e => reset(() => setQ(e.target.value))} />}</Field>
      <div className="chips" role="group" aria-label="Body part">
        <button type="button" className={`chip${!group ? ' on' : ''}`} aria-pressed={!group} onClick={() => reset(() => setGroup(null))}>All</button>
        {GROUPS.map(([g, n]) => <button key={g} type="button" className={`chip${group === g ? ' on' : ''}`} aria-pressed={group === g} onClick={() => reset(() => setGroup(group === g ? null : g))}>{n}</button>)}
        {mineAll.length > 0 && <button type="button" className={`chip${group === 'mine' ? ' on' : ''}`} aria-pressed={group === 'mine'} onClick={() => reset(() => { setGroup(group === 'mine' ? null : 'mine'); setGear(null); })}>My lifts</button>}
      </div>
      {group !== 'mine' && <div className="chips" role="group" aria-label="Equipment">
        {GEAR.map(([g, n]) => <button key={g} type="button" className={`chip${gear === g ? ' on' : ''}`} aria-pressed={gear === g} onClick={() => reset(() => setGear(gear === g ? null : g))}>{n}</button>)}
      </div>}
      <p className="small muted" role="status">{group === 'mine' ? `${mine.length} of your own` : `${hits.length} ${hits.length === 1 ? 'lift' : 'lifts'}`}</p>
      {(hits.length > 0 || showMine.length > 0) && <ul className="list liftlist">
        {showMine.map(m => (
          <li key={`mine-${m}`} className="liftrow">
            <span className="thumb own" aria-hidden="true"><Icon n="weight" /></span>
            <button type="button" className="liftpick" onClick={() => onPick(m)}><span className="grow"><b>{m}</b><span className="small muted">Your lift · no picture yet</span></span><Icon n={pickIcon} size={16} /></button>
            <IconBtn n="trash" label={`Remove ${m} from my lifts`} onClick={() => forget(m)} />
          </li>
        ))}
        {hits.slice(0, shown).map(l => (
          <li key={l.n} className="liftrow">
            <Thumb id={l.fig} onOpen={pickIcon === 'plus' ? () => setInfo(l.n) : undefined} />
            <button type="button" className="liftpick" onClick={() => onPick(l.n)}><span className="grow"><b>{l.n}</b><span className="small muted">{liftLine(l)}</span></span><Icon n={pickIcon} size={16} /></button>
          </li>
        ))}
      </ul>}
      {hits.length > shown && <Btn block onClick={() => setShown(shown + PAGE)}>Show more</Btn>}
      {none && <section className="card">
        <p className="note info">We don’t have “{name}” yet.</p>
        <p className="small muted">{signedIn ? 'Add it to your lifts and log it now. It is also sent to us, so we can build its picture and how-to for everyone.' : 'Add it to your lifts and log it now. Sign in to send it to us so we can build its picture.'}</p>
        {signedIn && <ReferenceBox value={ref} onChange={r => { setRef(r); setRefErr(''); }} error={refErr} />}
        <Btn kind="pri" block onClick={addMissing}><Icon n="plus" />{signedIn ? `Add “${name}” and send it` : `Add “${name}”`}</Btn>
      </section>}
      {info && <LiftSheet name={info} onClose={() => setInfo(null)} />}
    </div>
  );
}

/** The log form. Each lift has sets; each set takes reps, weight or both. */
function LogSheet({ s, onClose }: { s: Sheet_; onClose: () => void }) {
  const S = useS(), u = S.settings.units;
  const [day, setDay] = useState(s.edit?.date || s.date);
  const [title, setTitle] = useState(s.edit?.title || s.title);
  const [rows, setRows] = useState<Row[]>(s.edit ? rowsOf(s.edit, u) : s.lifts.map(n => blankRow(n)));
  const [err, setErr] = useState<string | null>(null);
  const [dayErr, setDayErr] = useState<string | null>(null);
  const [picking, setPicking] = useState(!s.edit && !s.lifts.length);
  const [info, setInfo] = useState<string | null>(null);

  const patchSet = (i: number, j: number, p: Partial<Set_>) => setRows(rs => rs.map((r, k) => (k !== i ? r : { ...r, sets: r.sets.map((x, m) => (m === j ? { ...x, ...p } : x)) })));
  const addSet = (i: number) => setRows(rs => rs.map((r, k) => (k === i ? { ...r, sets: [...r.sets, { ...blankSet(), kg: r.sets[r.sets.length - 1]?.kg || '' }] } : r)));
  const removeSet = (i: number, j: number) => setRows(rs => rs.map((r, k) => (k === i && r.sets.length > 1 ? { ...r, sets: r.sets.filter((_, m) => m !== j) } : r)));
  const removeRow = (i: number) => setRows(rs => rs.filter((_, k) => k !== i));
  const pick = (name: string) => { setRows(rs => (rs.some(r => r.name.toLowerCase() === name.toLowerCase()) ? rs : [...rs, blankRow(name)])); setPicking(false); setErr(null); };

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
      if (sets.some(x => (x.reps != null && (x.reps < 0 || x.reps > 500 || !Number.isInteger(x.reps))) || (x.kg != null && (x.kg < 0 || x.kg > 1000)))) {
        setErr('Reps must be whole numbers up to 500, and weights up to 1,000 kg.'); return;
      }
      entries.push({ id: r.id, name: r.name.trim().slice(0, 60), sets });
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
        {rows.map((r, i) => {
          const lift = findLift(r.name);
          return (
            <section key={r.id} className="card liftcard" aria-label={r.name}>
              <div className="row between">
                {lift ? <Thumb id={lift.fig} onOpen={() => setInfo(r.name)} /> : <span className="thumb own" aria-hidden="true"><Icon n="weight" /></span>}
                <span className="grow"><b>{r.name}</b><span className="small muted">{lift ? liftLine(lift) : 'Your lift'}</span></span>
                <IconBtn n="trash" label={`Remove ${r.name}`} onClick={() => removeRow(i)} />
              </div>
              <div className="row small muted setrow" aria-hidden="true"><span className="setno">Set</span><span className="grow">Reps</span><span className="grow">Weight ({unit})</span><span className="setx" /></div>
              {r.sets.map((x, j) => (
                <div key={j} className="row setrow">
                  <span className="num setno">{j + 1}</span>
                  <input className="inp num grow" inputMode="numeric" aria-label={`${r.name} set ${j + 1} reps`} placeholder="reps" value={x.reps} onChange={e => patchSet(i, j, { reps: e.target.value })} />
                  <input className="inp num grow" inputMode="decimal" aria-label={`${r.name} set ${j + 1} weight in ${unit}`} placeholder={unit} value={x.kg} onChange={e => patchSet(i, j, { kg: e.target.value })} />
                  <IconBtn n="x" label={`Remove set ${j + 1} of ${r.name}`} onClick={() => removeSet(i, j)} />
                </div>
              ))}
              <Btn small onClick={() => addSet(i)}><Icon n="plus" size={16} />Add set</Btn>
            </section>
          );
        })}
        <Btn block onClick={() => setPicking(true)}><Icon n="plus" />Add a lift</Btn>
        {err && <p className="err" role="alert">{err}</p>}
        <div className="actions">
          {s.edit && <Btn kind="danger" onClick={remove}>Delete</Btn>}
          <Btn kind="pri" block type="submit">{s.edit ? 'Save changes' : 'Save session'}</Btn>
        </div>
      </form>
      <Sheet open={picking} onClose={() => setPicking(false)} title="Add a lift"><LiftBrowser onPick={pick} pickIcon="plus" /></Sheet>
      {info && <LiftSheet name={info} onClose={() => setInfo(null)} />}
    </Sheet>
  );
}

/** Opens the log form from the library with one lift already in it. */
let pending: string | null = null;

/** Every lift, to search and browse. */
export function WeightsLibrary() {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <main className="screen acc-weights">
      <Header title="Lift library" sub={`${LIFTS.length} lifts. Each one has a moving figure, the muscles it works and a how-to.`} back={() => go('/weights')} />
      <LiftBrowser onPick={setOpen} pickIcon="chev" />
      <LiftSheet name={open} onClose={() => setOpen(null)} onAdd={n => { pending = n; setOpen(null); go('/weights'); }} />
    </main>
  );
}

const FEATURED = ['g_bench_press', 'g_squat', 'g_deadlift', 'g_lat_pulldown'];

export default function WeightsScreen() {
  const S = useS();
  const u = S.settings.units;
  const logs = S.weights || [];
  const [sheet, setSheet] = useState<Sheet_ | null>(null);
  const [pick, setPick] = useState('');
  const today = todayStr();
  useEffect(() => { if (pending) { setSheet({ edit: null, date: todayStr(), title: 'Gym session', lifts: [pending] }); pending = null; } }, []);

  const names = liftsLogged(logs);
  const lift = names.includes(pick) ? pick : names[0] || '';
  const hist = lift ? liftHistory(logs, lift) : [];
  const weekAgo = addDays(today, -6);
  const thisWeek = logs.filter(l => l.date >= weekAgo && l.date <= today).length;
  const sorted = [...logs].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const show = (kg: number) => `${wOut(kg, u)} ${u.w}`;

  const openNew = (title = 'Gym session', lifts: string[] = []) => setSheet({ edit: null, date: today, title, lifts });

  return (
    <main className="screen acc-weights">
      <Header title="Weights" sub="Gym sessions: sets, reps and weight." />
      <h2>Start a session</h2>
      <div className="chips" role="group" aria-label="Start from a split">
        {SPLITS.map(sp => <button key={sp.name} type="button" className="chip" onClick={() => openNew(sp.name, sp.lifts)}>{sp.name}</button>)}
      </div>
      <div className="actions">
        <Btn kind="pri" block onClick={() => openNew()}><Icon n="plus" />Log a session</Btn>
      </div>

      <section className="card">
        <h2>Lift library</h2>
        <p className="muted small">{LIFTS.length} lifts with a moving figure, the muscles worked and a how-to. Can’t find one? Add it and it is sent to us to build.</p>
        <div className="libpics" aria-hidden="true">{FEATURED.map(id => <Thumb key={id} id={id} />)}</div>
        <Btn block onClick={() => go('/weights/library')}><Icon n="search" />Browse the library</Btn>
      </section>

      {logs.length > 0 && <p className="small muted num">{logs.length} {logs.length === 1 ? 'session' : 'sessions'} · {thisWeek} in the last 7 days</p>}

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

      {sorted.length > 0 && <>
        <h2>History</h2>
        <ul className="list">
          {sorted.map(l => (
            <li key={l.id}>
              <button type="button" onClick={() => setSheet({ edit: l, date: l.date, title: l.title, lifts: [] })} aria-label={`Edit ${l.title} on ${fmtShort(l.date)}`}>
                <span className="grow">
                  <b>{l.title} · {fmtShort(l.date)}</b>
                  <span className="small muted num">{l.entries.length} {l.entries.length === 1 ? 'lift' : 'lifts'} · {setCount(l)} sets{volumeOf(l) ? ` · ${Math.round(wOut(volumeOf(l), u)).toLocaleString('en-US')} ${u.w} lifted` : ''}</span>
                </span>
                <Icon n="edit" />
              </button>
            </li>
          ))}
        </ul>
      </>}

      {sheet && <LogSheet key={sheet.edit?.id || `new-${sheet.title}-${sheet.lifts.join()}`} s={sheet} onClose={() => setSheet(null)} />}
    </main>
  );
}
